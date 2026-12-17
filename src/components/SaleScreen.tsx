import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Eye,
  FileDown,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { Customer, MedicineItem, SaleInvoice, SaleLineItem } from '../types';
import { formatPKR, getTodayISO } from '../storage';

interface SaleScreenProps {
  nextInvoiceNo: number;
  items: MedicineItem[];
  customers: Customer[];
  savedInvoices: SaleInvoice[];
  onQuickAddCustomer: (customer: Omit<Customer, 'id'>) => Customer;
  onSaveInvoice: (invoice: SaleInvoice, mode: 'print' | 'pdf') => void;
  onOpenInvoicePreview: (invoice: SaleInvoice, autoAction?: 'print' | 'pdf') => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const SaleScreen: React.FC<SaleScreenProps> = ({
  nextInvoiceNo,
  items,
  customers,
  savedInvoices,
  onQuickAddCustomer,
  onSaveInvoice,
  onOpenInvoicePreview,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'create' | 'recent'>('create');
  const [invoiceNoInput, setInvoiceNoInput] = useState<string>(String(nextInvoiceNo));
  const [saleDate, setSaleDate] = useState<string>(getTodayISO());
  const [salesmanName, setSalesmanName] = useState<string>('Zia');
  const [salesmanCell, setSalesmanCell] = useState<string>('03432255999');

  useEffect(() => {
    setInvoiceNoInput(String(nextInvoiceNo));
  }, [nextInvoiceNo]);

  // Customer picker state
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerDropdownOpen, setCustomerDropdownOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const customerWrapperRef = useRef<HTMLDivElement>(null);

  // Quick Add Customer Modal state
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [qName, setQName] = useState('');
  const [qLicense, setQLicense] = useState('');
  const [qLicenseExpiry, setQLicenseExpiry] = useState('');
  const [qAddress, setQAddress] = useState('');
  const [qNtn, setQNtn] = useState('');
  const [qCnic, setQCnic] = useState('');
  const [qPhone, setQPhone] = useState('');

  // Item / Barcode picker state
  const [itemSearch, setItemSearch] = useState('');
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [lineQty, setLineQty] = useState('10');
  const [lineBatch, setLineBatch] = useState('');
  const [lineExpiry, setLineExpiry] = useState('');
  const [lineRate, setLineRate] = useState('');

  const itemWrapperRef = useRef<HTMLDivElement>(null);
  const itemSearchRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  // Invoice line items
  const [lines, setLines] = useState<SaleLineItem[]>([]);

  // Recent invoices search
  const [recentSearch, setRecentSearch] = useState('');

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        customerWrapperRef.current &&
        !customerWrapperRef.current.contains(e.target as Node)
      ) {
        setCustomerDropdownOpen(false);
      }
      if (
        itemWrapperRef.current &&
        !itemWrapperRef.current.contains(e.target as Node)
      ) {
        setItemDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const matchingCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.license.toLowerCase().includes(q) ||
        c.ntn.toLowerCase().includes(q) ||
        (c.cnic || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const matchingItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q)
    );
  }, [items, itemSearch]);

  const filteredRecentInvoices = useMemo(() => {
    const q = recentSearch.trim().toLowerCase();
    if (!q) return savedInvoices;
    return savedInvoices.filter(
      (inv) =>
        String(inv.invoiceNo).includes(q) ||
        inv.customer.name.toLowerCase().includes(q) ||
        inv.date.includes(q)
    );
  }, [savedInvoices, recentSearch]);

  const selectCustomer = (cust: Customer) => {
    setSelectedCustomerId(cust.id);
    setCustomerSearch(cust.name);
    setCustomerDropdownOpen(false);
  };

  const clearSelectedCustomer = () => {
    setSelectedCustomerId(null);
    setCustomerSearch('');
  };

  const handleQuickCustomerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qName.trim() || !qLicense.trim() || !qAddress.trim()) {
      onToast('Company Name, License No., and Address are required.', 'error');
      return;
    }

    const created = onQuickAddCustomer({
      name: qName.trim(),
      license: qLicense.trim(),
      licenseExpiry: qLicenseExpiry.trim() || '—',
      address: qAddress.trim(),
      ntn: qNtn.trim() || '—',
      cnic: qCnic.trim() || '—',
      phone: qPhone.trim() || '—',
    });

    setQName('');
    setQLicense('');
    setQLicenseExpiry('');
    setQAddress('');
    setQNtn('');
    setQCnic('');
    setQPhone('');
    setQuickModalOpen(false);
    selectCustomer(created);
  };

  const selectItem = (item: MedicineItem) => {
    setSelectedItemId(item.id);
    setItemSearch(item.name);
    setLineBatch(item.batch && item.batch !== '—' ? item.batch : '');
    setLineExpiry(item.expiry && item.expiry !== '—' ? item.expiry : '');
    setLineRate(String(item.saleRate));
    setItemDropdownOpen(false);
    setTimeout(() => {
      qtyInputRef.current?.focus();
      qtyInputRef.current?.select();
    }, 0);
  };

  const handleItemSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = itemSearch.trim().toLowerCase();
      if (!q) return;
      const exactBarcode = items.find(
        (i) => i.barcode && i.barcode.toLowerCase() === q
      );
      if (exactBarcode) {
        selectItem(exactBarcode);
        return;
      }
      if (matchingItems.length === 1) {
        selectItem(matchingItems[0]);
      }
    }
  };

  const addLineItem = () => {
    const item = items.find((i) => i.id === selectedItemId);
    if (!item) {
      onToast('Please search and select a medicine first.', 'error');
      itemSearchRef.current?.focus();
      return;
    }

    const qty = Math.floor(Number(lineQty));
    const rate = Number(lineRate);
    const batch = lineBatch.trim() || '—';
    const expiry = lineExpiry.trim() || '—';

    if (!qty || qty <= 0) {
      onToast('Enter a valid quantity in Pcs.', 'error');
      return;
    }

    if (Number.isNaN(rate) || rate < 0) {
      onToast('Enter a valid sale rate.', 'error');
      return;
    }

    const alreadyInBill = lines
      .filter((l) => l.itemId === item.id)
      .reduce((sum, l) => sum + l.qty, 0);

    if (qty + alreadyInBill > item.stock) {
      const remaining = Math.max(0, item.stock - alreadyInBill);
      onToast(
        `Note: Only ${remaining} Pcs in stock for ${item.name} (added anyway).`,
        'error'
      );
    }

    setLines((prev) => [
      ...prev,
      {
        itemId: item.id,
        name: item.name,
        batch,
        expiry,
        qty,
        rate,
        amount: qty * rate,
      },
    ]);

    setSelectedItemId(null);
    setItemSearch('');
    setLineQty('10');
    setLineBatch('');
    setLineExpiry('');
    setLineRate('');
    itemSearchRef.current?.focus();
  };

  const removeLine = (index: number) => {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const totalPcs = useMemo(
    () => lines.reduce((sum, l) => sum + l.qty, 0),
    [lines]
  );

  const grandTotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.amount, 0),
    [lines]
  );

  const buildInvoicePayload = (): SaleInvoice | null => {
    if (!selectedCustomer) {
      onToast('Please select or add a Customer Company first.', 'error');
      return null;
    }
    if (lines.length === 0) {
      onToast('Please add at least one medicine to the bill.', 'error');
      return null;
    }

    const parsedInvoiceNo = Math.floor(Number(invoiceNoInput));
    const finalInvoiceNo =
      !Number.isNaN(parsedInvoiceNo) && parsedInvoiceNo > 0
        ? parsedInvoiceNo
        : nextInvoiceNo;

    const now = new Date();
    const chosenDate = saleDate || getTodayISO();
    const [yyyy, mm, dd] = chosenDate.split('-');
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const formattedDateTime = `${mm}/${dd}/${yyyy} ${pad2(now.getHours())}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;

    return {
      invoiceNo: finalInvoiceNo,
      date: chosenDate,
      dateTime: formattedDateTime,
      salesmanName: salesmanName.trim() || 'Zia',
      salesmanCell: salesmanCell.trim() || '03432255999',
      customer: { ...selectedCustomer },
      lines: lines.map((l) => ({ ...l })),
      totalPcs,
      grandTotal,
    };
  };

  const handleManualPreview = () => {
    const draftInvoice = buildInvoicePayload();
    if (!draftInvoice) return;
    onOpenInvoicePreview(draftInvoice);
  };

  const handleSaveAndExport = (mode: 'print' | 'pdf') => {
    const invoice = buildInvoicePayload();
    if (!invoice) return;

    onSaveInvoice(invoice, mode);

    // Reset form for next invoice
    setLines([]);
    clearSelectedCustomer();
    setSaleDate(getTodayISO());
  };

  return (
    <section className="space-y-6">
      {/* Top Title & Tab Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Sale Invoice
          </h1>
          <p className="text-sm text-slate-500">
            Create wholesale customer bill, enter batch &amp; expiry, and print or save PDF.
          </p>
        </div>

        <div className="inline-flex bg-white border border-[#DBEAFE] rounded-xl p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('create')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'create'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            New Invoice
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recent')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'recent'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            Recent Invoices ({savedInvoices.length})
          </button>
        </div>
      </div>

      {subTab === 'create' ? (
        <div className="space-y-5">
          {/* Invoice Meta + Customer Search Card */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
              {/* Numeric-only Invoice # (Auto or Manual) */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Invoice # (Auto / Manual)
                </label>
                <input
                  type="number"
                  min="1"
                  value={invoiceNoInput}
                  onChange={(e) => setInvoiceNoInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-[#1D4ED8] font-extrabold text-sm tabular-nums"
                />
              </div>

              {/* Date */}
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={saleDate}
                  onChange={(e) => setSaleDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium"
                />
              </div>

              {/* Searchable Customer Input */}
              <div className="md:col-span-5 relative" ref={customerWrapperRef}>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Search Customer Company *
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoComplete="off"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setSelectedCustomerId(null);
                      setCustomerDropdownOpen(true);
                    }}
                    onFocus={() => setCustomerDropdownOpen(true)}
                    placeholder="Type customer name, license, phone, CNIC, or NTN..."
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
                  />
                </div>

                {customerDropdownOpen && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-[#DBEAFE] rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {matchingCustomers.length === 0 ? (
                      <div className="p-3 text-xs text-slate-400 text-center">
                        No customer found. Click &ldquo;+ Add New Customer&rdquo;.
                      </div>
                    ) : (
                      matchingCustomers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectCustomer(c)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-[#EFF6FF] transition block cursor-pointer"
                        >
                          <div className="text-sm font-bold text-[#0F172A]">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Lic: {c.license} &bull; CNIC: {c.cnic || '—'} &bull; NTN:{' '}
                            {c.ntn || '—'} &bull; {c.phone || '—'}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* + Add New Customer Popup Trigger */}
              <div className="md:col-span-2">
                <button
                  type="button"
                  onClick={() => setQuickModalOpen(true)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#EFF6FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white border border-[#DBEAFE] font-bold text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New Customer</span>
                </button>
              </div>
            </div>

            {/* Salesman & Cell # Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-4 pt-1">
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Salesman
                </label>
                <input
                  type="text"
                  value={salesmanName}
                  onChange={(e) => setSalesmanName(e.target.value)}
                  placeholder="Zia"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Salesman Cell #
                </label>
                <input
                  type="text"
                  value={salesmanCell}
                  onChange={(e) => setSalesmanCell(e.target.value)}
                  placeholder="03432255999"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium tabular-nums"
                />
              </div>
            </div>

            {/* Selected Customer Summary Bar */}
            {selectedCustomer && (
              <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
                  <span className="font-extrabold text-sm text-[#1D4ED8] flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" />
                    <span>{selectedCustomer.name}</span>
                  </span>
                  <span className="text-slate-600">
                    <strong>License:</strong> {selectedCustomer.license}
                  </span>
                  <span className="text-slate-600">
                    <strong>Expiry:</strong> {selectedCustomer.licenseExpiry || '—'}
                  </span>
                  <span className="text-slate-600">
                    <strong>NTN:</strong> {selectedCustomer.ntn || '—'}
                  </span>
                  <span className="text-slate-600">
                    <strong>CNIC:</strong> {selectedCustomer.cnic || '—'}
                  </span>
                  <span className="text-slate-600">
                    <strong>Address:</strong> {selectedCustomer.address}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearSelectedCustomer}
                  className="text-xs font-bold text-slate-500 hover:text-red-600 transition cursor-pointer"
                >
                  Change
                </button>
              </div>
            )}
          </div>

          {/* Add Medicine / Item Row Card */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] mb-3.5 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span>Add Medicine to Bill (in Pcs)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              {/* Searchable Medicine / Barcode */}
              <div className="lg:col-span-4 relative" ref={itemWrapperRef}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Search Medicine or Barcode
                </label>
                <input
                  ref={itemSearchRef}
                  type="text"
                  autoComplete="off"
                  value={itemSearch}
                  onChange={(e) => {
                    setItemSearch(e.target.value);
                    setSelectedItemId(null);
                    setItemDropdownOpen(true);
                  }}
                  onFocus={() => setItemDropdownOpen(true)}
                  onKeyDown={handleItemSearchKeyDown}
                  placeholder="Type medicine name or scan barcode..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium"
                />

                {itemDropdownOpen && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-[#DBEAFE] rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                    {matchingItems.length === 0 ? (
                      <div className="p-3 text-xs text-slate-400 text-center">
                        No medicine found. Add it in &ldquo;Add Items&rdquo;.
                      </div>
                    ) : (
                      matchingItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectItem(item)}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-[#EFF6FF] transition flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#0F172A]">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Barcode: {item.barcode || '—'} &bull; Batch:{' '}
                              {item.batch || '—'}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap tabular-nums ${
                              item.stock > 0
                                ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                                : 'bg-red-50 text-red-600'
                            }`}
                          >
                            {item.stock} Pcs
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Qty (Pcs) */}
              <div className="lg:col-span-1">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Qty (Pcs)
                </label>
                <input
                  ref={qtyInputRef}
                  type="number"
                  min="1"
                  value={lineQty}
                  onChange={(e) => setLineQty(e.target.value)}
                  className="w-full px-2.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-bold text-center tabular-nums"
                />
              </div>

              {/* Manual Batch # */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Batch No. (Manual)
                </label>
                <input
                  type="text"
                  value={lineBatch}
                  onChange={(e) => setLineBatch(e.target.value)}
                  placeholder="e.g. B-402"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium"
                />
              </div>

              {/* Manual Expiry Date */}
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Expiry (MM/YYYY)
                </label>
                <input
                  type="text"
                  value={lineExpiry}
                  onChange={(e) => setLineExpiry(e.target.value)}
                  placeholder="e.g. 2028-11"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm tabular-nums"
                />
              </div>

              {/* Sale Rate */}
              <div className="lg:col-span-1">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Rate
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={lineRate}
                  onChange={(e) => setLineRate(e.target.value)}
                  placeholder="0"
                  className="w-full px-2.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold text-right tabular-nums"
                />
              </div>

              {/* Add to Bill Button */}
              <div className="lg:col-span-2">
                <button
                  type="button"
                  onClick={addLineItem}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add to Bill</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Invoice Items Table + Totals */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider border-b border-[#DBEAFE]">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Medicine Name</th>
                    <th className="py-3 px-4">Batch No.</th>
                    <th className="py-3 px-4">Expiry</th>
                    <th className="py-3 px-4 text-center">Qty (Pcs)</th>
                    <th className="py-3 px-4 text-right">Rate (PKR)</th>
                    <th className="py-3 px-4 text-right">Amount (PKR)</th>
                    <th className="py-3 px-4 text-center">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {lines.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-slate-400 text-sm"
                      >
                        No medicines added yet. Search a medicine above and click{' '}
                        <strong>+ Add to Bill</strong>.
                      </td>
                    </tr>
                  ) : (
                    lines.map((line, idx) => (
                      <tr key={`${line.itemId}-${idx}`} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 text-slate-500 font-semibold tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#0F172A]">
                          {line.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">
                          {line.batch}
                        </td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums">
                          {line.expiry}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-bold text-xs tabular-nums">
                            {line.qty} Pcs
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700 tabular-nums">
                          {line.rate.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-extrabold text-[#0F172A] tabular-nums">
                          {line.amount.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => removeLine(idx)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Totals & Action Buttons */}
            <div className="p-5 bg-[#F8FAFC] border-t border-[#DBEAFE] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Total Quantity
                  </div>
                  <div className="text-lg font-extrabold text-[#0F172A] tabular-nums">
                    {totalPcs} Pcs
                  </div>
                </div>
                <div className="h-8 w-px bg-[#DBEAFE] hidden sm:block" />
                <div>
                  <div className="text-xs font-semibold text-slate-500">Subtotal</div>
                  <div className="text-lg font-bold text-slate-700 tabular-nums">
                    {formatPKR(grandTotal)}
                  </div>
                </div>
                <div className="h-8 w-px bg-[#DBEAFE] hidden sm:block" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    Grand Total
                  </div>
                  <div className="text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                    {formatPKR(grandTotal)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleManualPreview}
                  className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#F8FAFC] text-slate-600 border border-[#DBEAFE] font-semibold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  title="Inspect invoice before saving"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAndExport('pdf')}
                  className="px-5 py-3 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-sm transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Save as PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveAndExport('print')}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-md transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Save &amp; Print</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* SUB-TAB B: RECENT INVOICES */
        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DBEAFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Saved Sale Invoices
              </h2>
              <span className="text-xs text-slate-500">
                Click View / Print or PDF to re-open any past bill
              </span>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={recentSearch}
                onChange={(e) => setRecentSearch(e.target.value)}
                placeholder="Search invoice # or customer..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-medium"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider border-b border-[#DBEAFE]">
                  <th className="py-3 px-5">Invoice #</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Customer Company</th>
                  <th className="py-3 px-5 text-center">Total Pcs</th>
                  <th className="py-3 px-5 text-right">Grand Total</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecentInvoices.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-400 text-sm"
                    >
                      No saved invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredRecentInvoices.map((inv) => (
                    <tr key={inv.invoiceNo} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 px-5 font-extrabold text-[#1D4ED8] tabular-nums">
                        {inv.invoiceNo}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                        {inv.date}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-[#0F172A]">
                        {inv.customer.name}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-bold text-xs tabular-nums">
                          {inv.totalPcs} Pcs
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-extrabold text-[#0F172A] tabular-nums">
                        {formatPKR(inv.grandTotal)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => onOpenInvoicePreview(inv)}
                          className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white font-bold text-xs transition inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>View / Print</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* POPUP MODAL: QUICK ADD NEW CUSTOMER */}
      {quickModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-4">
          <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1D4ED8] flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>Add New Customer</span>
              </h3>
              <button
                type="button"
                onClick={() => setQuickModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickCustomerSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Customer / Company Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={qName}
                  onChange={(e) => setQName(e.target.value)}
                  placeholder="e.g., Khyber Pharmacy"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    License No. *
                  </label>
                  <input
                    type="text"
                    required
                    value={qLicense}
                    onChange={(e) => setQLicense(e.target.value)}
                    placeholder="e.g., 03-311-0032-080734M"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    License Expiry
                  </label>
                  <input
                    type="text"
                    value={qLicenseExpiry}
                    onChange={(e) => setQLicenseExpiry(e.target.value)}
                    placeholder="e.g., 14/10/2028"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={qPhone}
                  onChange={(e) => setQPhone(e.target.value)}
                  placeholder="e.g., 0300-1234567"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Address *
                </label>
                <input
                  type="text"
                  required
                  value={qAddress}
                  onChange={(e) => setQAddress(e.target.value)}
                  placeholder="e.g., Saddar Road, Peshawar"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    NTN
                  </label>
                  <input
                    type="text"
                    value={qNtn}
                    onChange={(e) => setQNtn(e.target.value)}
                    placeholder="e.g., 17301-4455667-1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    CNIC
                  </label>
                  <input
                    type="text"
                    value={qCnic}
                    onChange={(e) => setQCnic(e.target.value)}
                    placeholder="e.g., 17301-1234567-1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setQuickModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DBEAFE] text-slate-600 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-sm shadow-sm cursor-pointer"
                >
                  Save &amp; Select
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
