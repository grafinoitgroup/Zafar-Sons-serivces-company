import {
  InvoiceElementConfig,
  InvoiceSettings,
  LicenseMode,
  ModuleAccessConfig,
  PharmacyDatabase,
  SoftwareLockConfig,
  TextAlignment,
} from './types';

const STORAGE_KEY = 'zafar_sons_pharmacy_db_v1';

export const DEFAULT_SUPPLIER = 'M.K.B Pharma, Hayatabad, Peshawar';

export function getDefaultModuleAccess(): ModuleAccessConfig {
  return {
    sale: true,
    purchase: true,
    items: true,
    inventory: true,
    customers: true,
    printPdf: true,
    backupRestore: true,
  };
}

export function getDefaultInvoiceSettings(): InvoiceSettings {
  return {
    defaultPrinter: '',
    companyTitle: {
      text: 'ZAFAR SONS PHARMACY SERVICES',
      fontSize: 22,
      bold: true,
      align: 'center',
    },
    companyAddress: {
      text: 'Shop No89/C Jamia Masjid Bazar Near Tariq Pharmacy, HAROONABAD',
      fontSize: 11,
      bold: false,
      align: 'center',
    },
    companyPhones: {
      text: '0300-8560833, 0333-6317211',
      fontSize: 11,
      bold: false,
      align: 'center',
    },
    companyLicenseNo: {
      text: '03-311-0032-106112D',
      fontSize: 11.5,
      bold: false,
      align: 'left',
    },
    customerBlock: {
      text: 'CNIC: | Ntn#: | Licence#: | Expiry:',
      fontSize: 11.5,
      bold: false,
      align: 'left',
    },
    invoiceDetailsLabels: {
      text: 'Inv. #.: | Date: | Salesman: | Cell #: | Licence No.:',
      fontSize: 11.5,
      bold: true,
      align: 'left',
    },
    tableHeadings: {
      text: 'Description | Batch No. | Quantity | Unit Price | Taxes | Amount',
      fontSize: 11.5,
      bold: true,
      align: 'left',
    },
    tableRows: {
      text: 'Rs.',
      fontSize: 11.5,
      bold: false,
      align: 'left',
    },
    subtotalTotalLabels: {
      text: 'Subtotal | Total',
      fontSize: 11.5,
      bold: true,
      align: 'right',
    },
    signatureText: {
      text: 'for ZAFAR SONS PHARMACY SERVICES | Customer acceptance:',
      fontSize: 11.5,
      bold: false,
      align: 'right',
    },
    warrantyHeading: {
      text: 'WARRANTY under section 23 (1)(i) of the Drug Act 1976.',
      fontSize: 11,
      bold: true,
      align: 'left',
    },
    warrantyBody: {
      text: 'I MUZAMIL HUSSAIN ZAFAR, being a person resident in Pakistan carrying on business at Shop No89/C Jamia Masjid Bazar Near Tariq Pharmacy HAROONABAD under the name ZAFAR SONS PHARMACY SERVICES and being an authorised agent of the drugs, do hereby give this warranty that the drugs sold by us do not contravene in any way the provisions of section 23 of the drug act 1976.',
      fontSize: 11,
      bold: false,
      align: 'left',
    },
    noteLine: {
      text: 'Note: For dated item we must be informed six months prior to expiry.',
      fontSize: 11,
      bold: true,
      align: 'left',
    },
    footerText: {
      text: 'Powered By: Grafino Studio',
      fontSize: 10.5,
      bold: false,
      align: 'center',
    },
  };
}

function normalizeElementConfig(
  raw: unknown,
  fallback: InvoiceElementConfig
): InvoiceElementConfig {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const r = raw as Record<string, unknown>;
  const validAligns: TextAlignment[] = ['left', 'center', 'right'];
  const parsedSize = Number(r.fontSize);
  return {
    text: typeof r.text === 'string' ? r.text : fallback.text,
    fontSize:
      Number.isFinite(parsedSize) && parsedSize >= 6 && parsedSize <= 48
        ? parsedSize
        : fallback.fontSize,
    bold: typeof r.bold === 'boolean' ? r.bold : fallback.bold,
    align: validAligns.includes(r.align as TextAlignment)
      ? (r.align as TextAlignment)
      : fallback.align,
  };
}

export function getDefaultLockConfig(): SoftwareLockConfig {
  return {
    isLocked: false,
    licenseMode: 'lifetime',
    clientName: 'Zafar Sons Pharmacy Services',
    licenseKey: 'GS-ZSP-2026-FULL-8841',
    lockMessage: 'Software license suspended. Please contact Grafino Studio.',
    contactNumber: '',
    autoLockDate: '',
    trialMaxInvoices: 50,
  };
}

export function isSoftwareCurrentlyLocked(
  lockConfig?: SoftwareLockConfig,
  invoiceCount = 0
): boolean {
  if (!lockConfig) return false;
  if (lockConfig.isLocked || lockConfig.licenseMode === 'suspended') return true;
  if (lockConfig.autoLockDate && getTodayISO() > lockConfig.autoLockDate) {
    return true;
  }
  if (
    lockConfig.licenseMode === 'trial' &&
    lockConfig.trialMaxInvoices > 0 &&
    invoiceCount >= lockConfig.trialMaxInvoices
  ) {
    return true;
  }
  return false;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatPKR(value: number): string {
  return 'PKR ' + Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 });
}

export function getInitialDatabase(): PharmacyDatabase {
  return {
    version: 1,
    items: [
      {
        id: 1,
        name: 'Panadol 500mg',
        barcode: '8964000100112',
        unit: 'Pcs',
        purchaseRate: 210,
        saleRate: 240,
        stock: 450,
        batch: 'B-9104',
        expiry: '2028-11',
      },
      {
        id: 2,
        name: 'Augmentin 625mg',
        barcode: '8964000100228',
        unit: 'Pcs',
        purchaseRate: 320,
        saleRate: 365,
        stock: 220,
        batch: 'B-8421',
        expiry: '2028-05',
      },
      {
        id: 3,
        name: 'Risek 40mg',
        barcode: '8964000100334',
        unit: 'Pcs',
        purchaseRate: 360,
        saleRate: 410,
        stock: 35,
        batch: 'B-7712',
        expiry: '2027-09',
      },
      {
        id: 4,
        name: 'Arinac Forte',
        barcode: '8964000100440',
        unit: 'Pcs',
        purchaseRate: 230,
        saleRate: 265,
        stock: 310,
        batch: 'B-8890',
        expiry: '2028-08',
      },
      {
        id: 5,
        name: 'Calpol Syrup',
        barcode: '8964000100556',
        unit: 'Pcs',
        purchaseRate: 145,
        saleRate: 175,
        stock: 18,
        batch: 'B-6120',
        expiry: '2027-12',
      },
    ],
    customers: [
      {
        id: 1,
        name: 'Al-Shifa Medical Store',
        license: 'DL-PES-4421',
        licenseExpiry: '14/10/2028',
        address: 'Dabgari Gardens, Peshawar',
        ntn: '42101-8891234-1',
        cnic: '17301-8891234-1',
        phone: '0300-5123401',
      },
      {
        id: 2,
        name: 'Khyber Care Pharmacy',
        license: 'DL-PES-7782',
        licenseExpiry: '30/06/2028',
        address: 'Phase 3, Hayatabad, Peshawar',
        ntn: '17301-5543219-3',
        cnic: '17301-5543219-3',
        phone: '0333-9182734',
      },
      {
        id: 3,
        name: 'Rehman Medicine Center',
        license: 'DL-CHR-1109',
        licenseExpiry: '31/12/2027',
        address: 'Main Bazar, Charsadda',
        ntn: '17101-3321987-5',
        cnic: '17101-3321987-5',
        phone: '0345-9021145',
      },
    ],
    invoices: [],
    purchases: [],
    nextSaleInvoiceNo: 1001,
    nextPurchaseInvoiceNo: 1,
    lockConfig: getDefaultLockConfig(),
    moduleAccess: getDefaultModuleAccess(),
    invoiceSettings: getDefaultInvoiceSettings(),
  };
}

function normalizeDatabase(raw: unknown): PharmacyDatabase | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.items) || !Array.isArray(obj.customers)) {
    return null;
  }

  const items = obj.items.map((it) => {
    const item = it as Record<string, unknown>;
    return {
      id: Number(item.id) || Date.now() + Math.floor(Math.random() * 1000),
      name: String(item.name || '').trim(),
      barcode: String(item.barcode || '').trim(),
      unit: 'Pcs' as const,
      purchaseRate: Number(item.purchaseRate) || 0,
      saleRate: Number(item.saleRate) || 0,
      stock: Math.max(0, Number(item.stock) || 0),
      batch: String(item.batch || '—'),
      expiry: String(item.expiry || '—'),
    };
  });

  const customers = obj.customers.map((c) => {
    const cust = c as Record<string, unknown>;
    return {
      id: Number(cust.id) || Date.now() + Math.floor(Math.random() * 1000),
      name: String(cust.name || '').trim(),
      license: String(cust.license || '').trim(),
      licenseExpiry: String(cust.licenseExpiry || '—').trim() || '—',
      address: String(cust.address || '').trim(),
      ntn: String(cust.ntn || '—').trim() || '—',
      cnic: String(cust.cnic || '—').trim() || '—',
      phone: String(cust.phone || '—').trim() || '—',
    };
  });

  const invoices = Array.isArray(obj.invoices) ? obj.invoices : [];
  const purchases = Array.isArray(obj.purchases) ? obj.purchases : [];

  const maxInvNo = invoices.reduce((max, inv) => {
    const n = Number((inv as Record<string, unknown>).invoiceNo) || 0;
    return n > max ? n : max;
  }, 1000);

  const maxPurchNo = purchases.reduce((max, p) => {
    const n = Number((p as Record<string, unknown>).purchaseNo) || 0;
    return n > max ? n : max;
  }, 0);

  const nextSaleInvoiceNo = Math.max(Number(obj.nextSaleInvoiceNo) || 1001, maxInvNo + 1);
  const nextPurchaseInvoiceNo = Math.max(Number(obj.nextPurchaseInvoiceNo) || 1, maxPurchNo + 1);

  const rawLock = (obj.lockConfig || {}) as Record<string, unknown>;
  const defaultLock = getDefaultLockConfig();
  const validModes: LicenseMode[] = ['lifetime', 'subscription', 'trial', 'suspended'];
  const parsedMode = validModes.includes(rawLock.licenseMode as LicenseMode)
    ? (rawLock.licenseMode as LicenseMode)
    : rawLock.isLocked
      ? 'suspended'
      : 'lifetime';

  const lockConfig: SoftwareLockConfig = {
    isLocked: Boolean(rawLock.isLocked),
    licenseMode: parsedMode,
    clientName:
      typeof rawLock.clientName === 'string' && rawLock.clientName.trim()
        ? rawLock.clientName
        : defaultLock.clientName,
    licenseKey:
      typeof rawLock.licenseKey === 'string' && rawLock.licenseKey.trim()
        ? rawLock.licenseKey
        : defaultLock.licenseKey,
    lockMessage:
      typeof rawLock.lockMessage === 'string' && rawLock.lockMessage.trim()
        ? rawLock.lockMessage
        : defaultLock.lockMessage,
    contactNumber:
      typeof rawLock.contactNumber === 'string' ? rawLock.contactNumber : '',
    autoLockDate:
      typeof rawLock.autoLockDate === 'string' ? rawLock.autoLockDate : '',
    trialMaxInvoices:
      Number(rawLock.trialMaxInvoices) > 0
        ? Math.floor(Number(rawLock.trialMaxInvoices))
        : defaultLock.trialMaxInvoices,
  };

  const rawModules = (obj.moduleAccess || {}) as Record<string, unknown>;
  const moduleAccess: ModuleAccessConfig = {
    sale: rawModules.sale !== false,
    purchase: rawModules.purchase !== false,
    items: rawModules.items !== false,
    inventory: rawModules.inventory !== false,
    customers: rawModules.customers !== false,
    printPdf: rawModules.printPdf !== false,
    backupRestore: rawModules.backupRestore !== false,
  };

  const rawInvoiceSettings = (obj.invoiceSettings || {}) as Record<string, unknown>;
  const defaultInv = getDefaultInvoiceSettings();
  const invoiceSettings: InvoiceSettings = {
    defaultPrinter:
      typeof rawInvoiceSettings.defaultPrinter === 'string'
        ? rawInvoiceSettings.defaultPrinter
        : defaultInv.defaultPrinter,
    companyTitle: normalizeElementConfig(
      rawInvoiceSettings.companyTitle,
      defaultInv.companyTitle
    ),
    companyAddress: normalizeElementConfig(
      rawInvoiceSettings.companyAddress,
      defaultInv.companyAddress
    ),
    companyPhones: normalizeElementConfig(
      rawInvoiceSettings.companyPhones,
      defaultInv.companyPhones
    ),
    companyLicenseNo: normalizeElementConfig(
      rawInvoiceSettings.companyLicenseNo,
      defaultInv.companyLicenseNo
    ),
    customerBlock: normalizeElementConfig(
      rawInvoiceSettings.customerBlock,
      defaultInv.customerBlock
    ),
    invoiceDetailsLabels: normalizeElementConfig(
      rawInvoiceSettings.invoiceDetailsLabels,
      defaultInv.invoiceDetailsLabels
    ),
    tableHeadings: normalizeElementConfig(
      rawInvoiceSettings.tableHeadings,
      defaultInv.tableHeadings
    ),
    tableRows: normalizeElementConfig(
      rawInvoiceSettings.tableRows,
      defaultInv.tableRows
    ),
    subtotalTotalLabels: normalizeElementConfig(
      rawInvoiceSettings.subtotalTotalLabels,
      defaultInv.subtotalTotalLabels
    ),
    signatureText: normalizeElementConfig(
      rawInvoiceSettings.signatureText,
      defaultInv.signatureText
    ),
    warrantyHeading: normalizeElementConfig(
      rawInvoiceSettings.warrantyHeading,
      defaultInv.warrantyHeading
    ),
    warrantyBody: normalizeElementConfig(
      rawInvoiceSettings.warrantyBody,
      defaultInv.warrantyBody
    ),
    noteLine: normalizeElementConfig(
      rawInvoiceSettings.noteLine,
      defaultInv.noteLine
    ),
    footerText: normalizeElementConfig(
      rawInvoiceSettings.footerText,
      defaultInv.footerText
    ),
  };

  return {
    version: 1,
    items,
    customers,
    invoices: invoices as PharmacyDatabase['invoices'],
    purchases: purchases as PharmacyDatabase['purchases'],
    nextSaleInvoiceNo,
    nextPurchaseInvoiceNo,
    lockConfig,
    moduleAccess,
    invoiceSettings,
  };
}

export async function loadDatabase(): Promise<PharmacyDatabase> {
  if (window.electronAPI?.isElectron) {
    try {
      const res = await window.electronAPI.loadDatabase();
      if (res.exists && res.data) {
        const normalized = normalizeDatabase(res.data);
        if (normalized) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          } catch {
            // ignore quota errors
          }
          return normalized;
        }
      }
    } catch {
      // fallback to localStorage
    }
  }

  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      const normalized = normalizeDatabase(JSON.parse(cached));
      if (normalized) return normalized;
    }
  } catch {
    // ignore parse errors
  }

  const initial = getInitialDatabase();
  await saveDatabase(initial);
  return initial;
}

export async function saveDatabase(db: PharmacyDatabase): Promise<void> {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore localStorage errors
  }

  if (window.electronAPI?.isElectron) {
    try {
      await window.electronAPI.saveDatabase(db);
    } catch {
      // ignore IPC errors
    }
  }
}

export function parseBackupJSON(jsonString: string): PharmacyDatabase | null {
  try {
    const parsed = JSON.parse(jsonString);
    return normalizeDatabase(parsed);
  } catch {
    return null;
  }
}
