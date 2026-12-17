import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, PackagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { MedicineItem, PurchaseLineItem, PurchaseRecord } from '../types';
import { DEFAULT_SUPPLIER, formatPKR, getTodayISO } from '../storage';

interface PurchaseScreenProps {
  nextPurchaseNo: number;
  items: MedicineItem[];
  savedPurchases: PurchaseRecord[];
  onSavePurchase: (purchase: PurchaseRecord) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const PurchaseScreen: React.FC<PurchaseScreenProps> = ({
  nextPurchaseNo,
  items,
  savedPurchases,
  onSavePurchase,
  onToast,
}) => {
  const [subTab, setSubTab] = useState<'new' | 'history'>('new');
  const [purchaseNoInput, setPurchaseNoInput] = useState<string>(String(nextPurchaseNo));
  const [supplier, setSupplier] = useState(DEFAULT_SUPPLIER);
  const [purchaseDate, setPurchaseDate] = useState(getTodayISO());

  useEffect(() => {
    setPurchaseNoInput(String(nextPurchaseNo));
  }, [nextPurchaseNo]);

  // Item search state
  const [itemSearch, setItemSearch] = useState('');
  const [itemDropdownOpen, setItemDropdownOpen] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null);
  const [lineQty, setLineQty] = useState('100');
  const [lineBatch, setLineBatch] = useState('');
  const [lineExpiry, setLineExpiry] = useState('2028-06');
  const [lineRate, setLineRate] = useState('');

  const [lines, setLines] = useState<PurchaseLineItem[]>([]);
  const [historySearch, setHistorySearch] = useState('');

  const itemWrapperRef = useRef<HTMLDivElement>(null);
  const itemSearchRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        itemWrapperRef.current &&
        !itemWrapperRef.current.contains(e.target as Node)
      ) {
        setItemDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const matchingItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q)
    );
  }, [items, itemSearch]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return savedPurchases;
    return savedPurchases.filter(
      (p) =>
        String(p.purchaseNo).includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.date.includes(q) ||
        p.lines.some(
          (l) =>
            l.name.toLowerCase().includes(q) ||
            l.batch.toLowerCase().includes(q)
        )
    );
  }, [savedPurchases, historySearch]);

  const selectItem = (item: MedicineItem) => {
    setSelectedItemId(item.id);
    setItemSearch(item.name);
    setLineRate(String(item.purchaseRate));
    setLineBatch(item.batch && item.batch !== '—' ? item.batch : '');
    setLineExpiry(item.expiry && item.expiry !== '—' ? item.expiry : '2028-06');
    setItemDropdownOpen(false);
    setTimeout(() => {
      qtyInputRef.current?.focus();
      qtyInputRef.current?.select();
    }, 0);
  };

  const handleItemKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      onToast('Please search and select an item first.', 'error');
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
      onToast('Enter a valid purchase rate.', 'error');
      return;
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
        total: qty * rate,
      },
    ]);

    setSelectedItemId(null);
    setItemSearch('');
    setLineQty('100');
    setLineBatch('');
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
    () => lines.reduce((sum, l) => sum + l.total, 0),
    [lines]
  );

  const handleSavePurchase = () => {
    if (!supplier.trim()) {
      onToast('Please enter a supplier / pharma company name.', 'error');
      return;
    }
    if (lines.length === 0) {
      onToast('Add at least one medicine to save purchase.', 'error');
      return;
    }

    const parsedPurchNo = Math.floor(Number(purchaseNoInput));
    const finalPurchaseNo =
      !Number.isNaN(parsedPurchNo) && parsedPurchNo > 0
        ? parsedPurchNo
        : nextPurchaseNo;

    const record: PurchaseRecord = {
      purchaseNo: finalPurchaseNo,
      date: purchaseDate || getTodayISO(),
      supplier: supplier.trim(),
      lines: lines.map((l) => ({ ...l })),
      totalPcs,
      grandTotal,
    };

    onSavePurchase(record);
    setLines([]);
    setPurchaseDate(getTodayISO());
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Purchase (Stock In)
          </h1>
          <p className="text-sm text-slate-500">
            Record incoming medicine stock from M.K.B Pharma or any supplier in Pcs.
          </p>
        </div>

        <div className="inline-flex bg-white border border-[#DBEAFE] rounded-xl p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('new')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'new'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            New Purchase
          </button>
          <button
            type="button"
            onClick={() => setSubTab('history')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'history'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            Purchase History ({savedPurchases.length})
          </button>
        </div>
      </div>

      {subTab === 'new' ? (
        <div className="space-y-5">
          {/* Purchase Meta Card */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Purchase # (Auto / Manual)
                </label>
                <input
                  type="number"
                  min="1"
                  value={purchaseNoInput}
                  onChange={(e) => setPurchaseNoInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-[#1D4ED8] font-extrabold text-sm tabular-nums"
                />
              </div>

              <div className="md:col-span-7">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Supplier / Pharma Company *
                </label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
                />
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Purchase Date
                </label>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium"
                />
              </div>
            </div>
          </div>

          {/* Add Purchase Item Row */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] mb-3.5 flex items-center gap-2">
              <PackagePlus className="w-4 h-4" />
              <span>Add Medicine to Purchase Bill</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              {/* Search Item by Name or Barcode */}
              <div className="lg:col-span-4 relative" ref={itemWrapperRef}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Search Item (Name or Barcode)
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
                  onKeyDown={handleItemKeyDown}
                  placeholder="Type medicine name or barcode..."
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
                              Barcode: {item.barcode || '—'}
                            </div>
                          </div>
                          <span className="text-xs font-bold text-[#1D4ED8] whitespace-nowrap tabular-nums">
                            Stock: {item.stock} Pcs
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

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

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Batch No. (Manual)
                </label>
                <input
                  type="text"
                  value={lineBatch}
                  onChange={(e) => setLineBatch(e.target.value)}
                  placeholder="e.g. B-9901"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-medium"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Expiry Date
                </label>
                <input
                  type="text"
                  value={lineExpiry}
                  onChange={(e) => setLineExpiry(e.target.value)}
                  placeholder="e.g. 2028-06"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm tabular-nums"
                />
              </div>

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

              <div className="lg:col-span-2">
                <button
                  type="button"
                  onClick={addLineItem}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Item</span>
                </button>
              </div>
            </div>
          </div>

          {/* Current Purchase Bill Table */}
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
                    <th className="py-3 px-4 text-right">Purchase Rate</th>
                    <th className="py-3 px-4 text-right">Total (PKR)</th>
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
                        No items in this purchase bill yet. Search an item above and
                        click <strong>+ Add Item</strong>.
                      </td>
                    </tr>
                  ) : (
                    lines.map((l, idx) => (
                      <tr key={`${l.itemId}-${idx}`} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 text-slate-500 font-semibold tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-bold text-[#0F172A]">
                          {l.name}
                        </td>
                        <td className="py-3 px-4 text-slate-600 font-medium">
                          {l.batch}
                        </td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums">
                          {l.expiry}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-bold text-xs tabular-nums">
                            +{l.qty} Pcs
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right text-slate-700 tabular-nums">
                          {l.rate.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-extrabold text-[#0F172A] tabular-nums">
                          {l.total.toLocaleString()}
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

            <div className="p-5 bg-[#F8FAFC] border-t border-[#DBEAFE] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Total Stock In
                  </div>
                  <div className="text-lg font-extrabold text-[#0F172A] tabular-nums">
                    +{totalPcs} Pcs
                  </div>
                </div>
                <div className="h-8 w-px bg-[#DBEAFE] hidden sm:block" />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                    Purchase Grand Total
                  </div>
                  <div className="text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                    {formatPKR(grandTotal)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSavePurchase}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Save Purchase &amp; Update Stock</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* PURCHASE HISTORY LOG */
        <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DBEAFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                Purchase History Log
              </h2>
              <span className="text-xs text-slate-500">
                All stock-in records added to inventory
              </span>
            </div>
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search purchase #, supplier, medicine, batch..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-medium"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider border-b border-[#DBEAFE]">
                  <th className="py-3 px-5">Purchase #</th>
                  <th className="py-3 px-5">Date</th>
                  <th className="py-3 px-5">Supplier</th>
                  <th className="py-3 px-5">Items &amp; Batches</th>
                  <th className="py-3 px-5 text-center">Total Pcs</th>
                  <th className="py-3 px-5 text-right">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-slate-400 text-sm"
                    >
                      No purchase records logged yet.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((p) => (
                    <tr key={p.purchaseNo} className="hover:bg-[#F8FAFC]">
                      <td className="py-3.5 px-5 font-extrabold text-[#1D4ED8] tabular-nums">
                        {p.purchaseNo}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 tabular-nums">
                        {p.date}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-[#0F172A]">
                        {p.supplier}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-600">
                        {p.lines
                          .map(
                            (l) =>
                              `${l.name} (${l.qty} Pcs · Batch: ${l.batch})`
                          )
                          .join(', ')}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] font-bold text-xs tabular-nums">
                          +{p.totalPcs} Pcs
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right font-extrabold text-[#0F172A] tabular-nums">
                        {formatPKR(p.grandTotal)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
