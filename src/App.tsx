import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  Customer,
  InvoiceSettings,
  MedicineItem,
  ModuleAccessConfig,
  PharmacyDatabase,
  PurchaseRecord,
  SaleInvoice,
  ScreenId,
  SoftwareLockConfig,
} from './types';
import {
  getDefaultInvoiceSettings,
  getDefaultLockConfig,
  getDefaultModuleAccess,
  getInitialDatabase,
  isSoftwareCurrentlyLocked,
  loadDatabase,
  saveDatabase,
} from './storage';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { SaleScreen } from './components/SaleScreen';
import { PurchaseScreen } from './components/PurchaseScreen';
import { ItemsScreen } from './components/ItemsScreen';
import { InventoryScreen } from './components/InventoryScreen';
import { CustomersScreen } from './components/CustomersScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { InvoicePreviewModal, InvoiceSheet } from './components/InvoicePreviewModal';
import { BackupRestoreModal } from './components/BackupRestoreModal';
import {
  DeveloperControlCenter,
  DeveloperLoginModal,
  SoftwareLockOverlay,
} from './components/DeveloperModals';

interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
}

export default function App() {
  const [db, setDb] = useState<PharmacyDatabase>(() => getInitialDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [previewInvoice, setPreviewInvoice] = useState<SaleInvoice | null>(null);
  const [directPrintInvoice, setDirectPrintInvoice] = useState<SaleInvoice | null>(null);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [devLoginOpen, setDevLoginOpen] = useState(false);
  const [devSessionActive, setDevSessionActive] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, type: 'success' | 'error' = 'success') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, text, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  // Hydrate from Electron JSON file or localStorage on mount
  useEffect(() => {
    let active = true;
    loadDatabase().then((loaded) => {
      if (active) {
        setDb(loaded);
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes whenever db updates after initial load
  useEffect(() => {
    if (!hydrated) return;
    saveDatabase(db);
  }, [db, hydrated]);

  const moduleAccess = db.moduleAccess || getDefaultModuleAccess();
  const lockConfig = db.lockConfig || getDefaultLockConfig();
  const invoiceSettings = db.invoiceSettings || getDefaultInvoiceSettings();
  const isLocked = isSoftwareCurrentlyLocked(lockConfig, db.invoices.length);
  const activePrintInvoice = previewInvoice || directPrintInvoice;

  // If currently viewing a module that gets disabled, return to Home
  useEffect(() => {
    if (
      activeScreen !== 'home' &&
      activeScreen !== 'settings' &&
      moduleAccess[activeScreen as keyof ModuleAccessConfig] === false
    ) {
      setActiveScreen('home');
    }
  }, [activeScreen, moduleAccess]);

  const handleOpenScreen = (screen: ScreenId) => {
    if (
      screen !== 'home' &&
      screen !== 'settings' &&
      moduleAccess[screen as keyof ModuleAccessConfig] === false
    ) {
      showToast('Module restricted by Grafino Studio', 'error');
      return;
    }
    setActiveScreen(screen);
  };

  // -------------------------------------------------------------------------
  // Medicine CRUD Handlers
  // -------------------------------------------------------------------------
  const handleSaveItem = (
    payload: Omit<MedicineItem, 'id' | 'unit' | 'batch' | 'expiry'>,
    editId?: number
  ) => {
    if (editId) {
      setDb((prev) => ({
        ...prev,
        items: prev.items.map((it) =>
          it.id === editId
            ? {
                ...it,
                name: payload.name,
                barcode: payload.barcode,
                purchaseRate: payload.purchaseRate,
                saleRate: payload.saleRate,
                stock: payload.stock,
              }
            : it
        ),
      }));
      showToast(`Updated "${payload.name}"`);
    } else {
      const newItem: MedicineItem = {
        id: Date.now(),
        name: payload.name,
        barcode: payload.barcode,
        unit: 'Pcs',
        purchaseRate: payload.purchaseRate,
        saleRate: payload.saleRate,
        stock: payload.stock,
        batch: '—',
        expiry: '—',
      };
      setDb((prev) => ({
        ...prev,
        items: [newItem, ...prev.items],
      }));
      showToast(`Added "${payload.name}" to Medicines`);
    }
  };

  const handleDeleteItem = (id: number) => {
    setDb((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== id),
    }));
    showToast('Medicine removed.');
  };

  // -------------------------------------------------------------------------
  // Customer CRUD Handlers
  // -------------------------------------------------------------------------
  const handleSaveCustomer = (
    payload: Omit<Customer, 'id'>,
    editId?: number
  ) => {
    if (editId) {
      setDb((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === editId ? { ...c, ...payload } : c
        ),
      }));
      showToast(`Updated "${payload.name}"`);
    } else {
      const newCust: Customer = {
        id: Date.now(),
        ...payload,
      };
      setDb((prev) => ({
        ...prev,
        customers: [newCust, ...prev.customers],
      }));
      showToast(`Customer "${payload.name}" saved!`);
    }
  };

  const handleQuickAddCustomer = (payload: Omit<Customer, 'id'>): Customer => {
    const newCust: Customer = {
      id: Date.now(),
      ...payload,
    };
    setDb((prev) => ({
      ...prev,
      customers: [newCust, ...prev.customers],
    }));
    showToast(`Customer "${newCust.name}" added & selected!`);
    return newCust;
  };

  const handleDeleteCustomer = (id: number) => {
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
    showToast('Customer deleted.');
  };

  // -------------------------------------------------------------------------
  // Sale Invoice Save + Stock Deduction + Print / PDF
  // -------------------------------------------------------------------------
  const handleSaveInvoice = (invoice: SaleInvoice, mode: 'print' | 'pdf') => {
    setDb((prev) => {
      const deductedByItemId = new Map<number, number>();
      invoice.lines.forEach((line) => {
        deductedByItemId.set(
          line.itemId,
          (deductedByItemId.get(line.itemId) || 0) + line.qty
        );
      });

      const updatedItems = prev.items.map((item) => {
        const qtyToDeduct = deductedByItemId.get(item.id);
        if (!qtyToDeduct) return item;
        return {
          ...item,
          stock: Math.max(0, item.stock - qtyToDeduct),
        };
      });

      const nextNo =
        invoice.invoiceNo >= prev.nextSaleInvoiceNo
          ? invoice.invoiceNo + 1
          : prev.nextSaleInvoiceNo;

      return {
        ...prev,
        items: updatedItems,
        invoices: [invoice, ...prev.invoices],
        nextSaleInvoiceNo: nextNo,
      };
    });

    showToast(`Invoice #${invoice.invoiceNo} saved & stock deducted!`);

    if (!moduleAccess.printPdf) {
      showToast('Print & Save PDF restricted by Grafino Studio', 'error');
      return;
    }

    setDirectPrintInvoice(invoice);

    if (mode === 'print') {
      setTimeout(async () => {
        if (window.electronAPI?.printInvoice) {
          const res = await window.electronAPI.printInvoice({
            deviceName: invoiceSettings.defaultPrinter,
            useSystemDialog: !invoiceSettings.defaultPrinter,
          });
          if (res.success) {
            showToast(`Invoice #${invoice.invoiceNo} sent to printer.`);
          } else if (
            res.error &&
            !res.error.toLowerCase().includes('cancel')
          ) {
            showToast(`Print failed: ${res.error}`, 'error');
          }
        } else {
          window.print();
        }
      }, 150);
    } else if (mode === 'pdf') {
      setTimeout(async () => {
        if (window.electronAPI?.saveInvoicePdf) {
          const res = await window.electronAPI.saveInvoicePdf(
            `Invoice_${invoice.invoiceNo}.pdf`
          );
          if (res.success) {
            showToast(`Saved Invoice_${invoice.invoiceNo}.pdf!`);
          } else if (!res.canceled && res.error) {
            showToast(`PDF export failed: ${res.error}`, 'error');
          }
        } else {
          showToast(
            `Invoice #${invoice.invoiceNo} ready! Choose "Save as PDF" in the print dialog.`
          );
          window.print();
        }
      }, 150);
    }
  };

  // -------------------------------------------------------------------------
  // Purchase Save + Stock Addition + History Log
  // -------------------------------------------------------------------------
  const handleSavePurchase = (purchase: PurchaseRecord) => {
    setDb((prev) => {
      const updatedItems = prev.items.map((item) => {
        const matchingLines = purchase.lines.filter(
          (l) => l.itemId === item.id
        );
        if (matchingLines.length === 0) return item;

        const addedQty = matchingLines.reduce((sum, l) => sum + l.qty, 0);
        const latestLine = matchingLines[matchingLines.length - 1];

        return {
          ...item,
          stock: item.stock + addedQty,
          purchaseRate: latestLine.rate,
          batch:
            latestLine.batch && latestLine.batch !== '—'
              ? latestLine.batch
              : item.batch,
          expiry:
            latestLine.expiry && latestLine.expiry !== '—'
              ? latestLine.expiry
              : item.expiry,
        };
      });

      const nextNo =
        purchase.purchaseNo >= prev.nextPurchaseInvoiceNo
          ? purchase.purchaseNo + 1
          : prev.nextPurchaseInvoiceNo;

      return {
        ...prev,
        items: updatedItems,
        purchases: [purchase, ...prev.purchases],
        nextPurchaseInvoiceNo: nextNo,
      };
    });

    showToast(`Purchase #${purchase.purchaseNo} saved! Inventory stock updated.`);
  };

  // -------------------------------------------------------------------------
  // Backup Restore, Lock Config, Module Access & Factory Reset
  // -------------------------------------------------------------------------
  const handleRestoreDatabase = (restored: PharmacyDatabase) => {
    setDb(restored);
    showToast('Database restored successfully from JSON backup!');
  };

  const handleUpdateLockConfig = (nextConfig: SoftwareLockConfig) => {
    setDb((prev) => ({
      ...prev,
      lockConfig: nextConfig,
    }));
  };

  const handleUpdateModuleAccess = (nextAccess: ModuleAccessConfig) => {
    setDb((prev) => ({
      ...prev,
      moduleAccess: nextAccess,
    }));
  };

  const handleSaveInvoiceSettings = (nextSettings: InvoiceSettings) => {
    setDb((prev) => ({
      ...prev,
      invoiceSettings: nextSettings,
    }));
  };

  const handleFactoryReset = () => {
    setDb((prev) => ({
      version: 1,
      items: [],
      customers: [],
      invoices: [],
      purchases: [],
      nextSaleInvoiceNo: 1001,
      nextPurchaseInvoiceNo: 1,
      lockConfig: prev.lockConfig || getDefaultLockConfig(),
      moduleAccess: prev.moduleAccess || getDefaultModuleAccess(),
      invoiceSettings: prev.invoiceSettings || getDefaultInvoiceSettings(),
    }));
    setActiveScreen('home');
    showToast('All application data cleared.');
  };

  // Dedicated Full-Screen Developer Control Center View
  if (devSessionActive) {
    return (
      <>
        <DeveloperControlCenter
          db={db}
          onUpdateModuleAccess={handleUpdateModuleAccess}
          onUpdateLockConfig={handleUpdateLockConfig}
          onRestoreDatabase={handleRestoreDatabase}
          onFactoryReset={handleFactoryReset}
          onExitDeveloperSession={() => {
            setDevSessionActive(false);
            setActiveScreen('home');
          }}
          onToast={showToast}
        />

        {/* Toast Notification Container */}
        <div className="no-print fixed bottom-5 right-5 z-[70] flex flex-col gap-2 pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center gap-3 bg-white border border-[#DBEAFE] shadow-lg rounded-xl px-4 py-3 text-sm font-semibold text-[#0F172A]"
            >
              {toast.type === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
              )}
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] print:bg-white print:min-h-0">
      <Header
        activeScreen={activeScreen}
        backupEnabled={moduleAccess.backupRestore !== false}
        onGoHome={() => setActiveScreen('home')}
        onOpenBackup={() => setBackupModalOpen(true)}
        onRestrictedBackup={() =>
          showToast('Module restricted by Grafino Studio', 'error')
        }
      />

      <main className="no-print flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeScreen === 'home' && (
          <HomeDashboard
            moduleAccess={moduleAccess}
            onOpenScreen={handleOpenScreen}
            onRestrictedClick={() =>
              showToast('Module restricted by Grafino Studio', 'error')
            }
          />
        )}

        {activeScreen === 'sale' && moduleAccess.sale !== false && (
          <SaleScreen
            nextInvoiceNo={db.nextSaleInvoiceNo}
            items={db.items}
            customers={db.customers}
            savedInvoices={db.invoices}
            onQuickAddCustomer={handleQuickAddCustomer}
            onSaveInvoice={handleSaveInvoice}
            onOpenInvoicePreview={(inv) => {
              if (!moduleAccess.printPdf) {
                showToast('Module restricted by Grafino Studio', 'error');
                return;
              }
              setPreviewInvoice(inv);
            }}
            onToast={showToast}
          />
        )}

        {activeScreen === 'purchase' && moduleAccess.purchase !== false && (
          <PurchaseScreen
            nextPurchaseNo={db.nextPurchaseInvoiceNo}
            items={db.items}
            savedPurchases={db.purchases}
            onSavePurchase={handleSavePurchase}
            onToast={showToast}
          />
        )}

        {activeScreen === 'items' && moduleAccess.items !== false && (
          <ItemsScreen
            items={db.items}
            onSaveItem={handleSaveItem}
            onDeleteItem={handleDeleteItem}
            onToast={showToast}
          />
        )}

        {activeScreen === 'inventory' && moduleAccess.inventory !== false && (
          <InventoryScreen items={db.items} />
        )}

        {activeScreen === 'customers' && moduleAccess.customers !== false && (
          <CustomersScreen
            customers={db.customers}
            onSaveCustomer={handleSaveCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onToast={showToast}
          />
        )}

        {activeScreen === 'settings' && (
          <SettingsScreen
            invoiceSettings={invoiceSettings}
            onSaveSettings={handleSaveInvoiceSettings}
            onToast={showToast}
          />
        )}
      </main>

      {isLocked && (
        <SoftwareLockOverlay
          lockConfig={lockConfig}
          invoiceCount={db.invoices.length}
        />
      )}

      {/* Subtle Copyright Footer (Hidden on A4 Print, accessible on Lock Screen) */}
      <footer className="no-print relative z-50 h-10 flex items-center justify-center border-t border-[#DBEAFE]/70 bg-white/80 text-xs text-slate-400">
        <span
          onClick={() => setDevLoginOpen(true)}
          className="select-none cursor-default"
        >
          Powered By: Grafino Studio &copy; All Rights Reserved
        </span>
      </footer>

      <InvoicePreviewModal
        invoice={previewInvoice}
        invoiceSettings={invoiceSettings}
        printPdfEnabled={moduleAccess.printPdf !== false}
        onClose={() => setPreviewInvoice(null)}
        onToast={showToast}
      />

      {/* Dedicated Unclipped A4 Print Portal (for Direct Print, Direct PDF & Preview Print) */}
      {activePrintInvoice && (
        <div id="print-only-sheet" className="hidden invoice-print-wrapper">
          <InvoiceSheet
            invoice={activePrintInvoice}
            settings={invoiceSettings}
            forPrint
          />
        </div>
      )}

      <BackupRestoreModal
        open={backupModalOpen}
        db={db}
        onRestore={handleRestoreDatabase}
        onClose={() => setBackupModalOpen(false)}
        onToast={showToast}
      />

      <DeveloperLoginModal
        open={devLoginOpen}
        onClose={() => setDevLoginOpen(false)}
        onAuthenticated={() => {
          setDevLoginOpen(false);
          setDevSessionActive(true);
        }}
      />

      {/* Toast Notification Container */}
      <div className="no-print fixed bottom-12 right-5 z-[70] flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 bg-white border border-[#DBEAFE] shadow-lg rounded-xl px-4 py-3 text-sm font-semibold text-[#0F172A]"
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
