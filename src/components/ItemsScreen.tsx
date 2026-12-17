import React, { useMemo, useRef, useState } from 'react';
import { Barcode, Pencil, Pill, Search, Trash2 } from 'lucide-react';
import { MedicineItem } from '../types';
import { formatPKR } from '../storage';

interface ItemsScreenProps {
  items: MedicineItem[];
  onSaveItem: (item: Omit<MedicineItem, 'id' | 'unit' | 'batch' | 'expiry'>, editId?: number) => void;
  onDeleteItem: (id: number) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const ItemsScreen: React.FC<ItemsScreenProps> = ({
  items,
  onSaveItem,
  onDeleteItem,
  onToast,
}) => {
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [purchaseRate, setPurchaseRate] = useState('');
  const [saleRate, setSaleRate] = useState('');
  const [openingStock, setOpeningStock] = useState('0');
  const [search, setSearch] = useState('');

  const purchRateRef = useRef<HTMLInputElement>(null);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q)
    );
  }, [items, search]);

  const resetForm = () => {
    setEditId(null);
    setName('');
    setBarcode('');
    setPurchaseRate('');
    setSaleRate('');
    setOpeningStock('0');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      onToast('Medicine name is required.', 'error');
      return;
    }

    onSaveItem(
      {
        name: trimmedName,
        barcode: barcode.trim(),
        purchaseRate: Math.max(0, Number(purchaseRate) || 0),
        saleRate: Math.max(0, Number(saleRate) || 0),
        stock: Math.max(0, Math.floor(Number(openingStock) || 0)),
      },
      editId ?? undefined
    );
    resetForm();
  };

  const startEdit = (item: MedicineItem) => {
    setEditId(item.id);
    setName(item.name);
    setBarcode(item.barcode);
    setPurchaseRate(String(item.purchaseRate));
    setSaleRate(String(item.saleRate));
    setOpeningStock(String(item.stock));
  };

  const handleBarcodeKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Barcode scanners often send Enter after scanning; move focus smoothly instead of premature submit
    if (e.key === 'Enter') {
      e.preventDefault();
      purchRateRef.current?.focus();
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
          Add Items (Medicines)
        </h1>
        <p className="text-sm text-slate-500">
          Register medicines with barcode, opening stock (Pcs), and default Pcs rates for fast billing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1D4ED8] mb-4 flex items-center gap-2">
            {editId ? <Pencil className="w-4 h-4" /> : <Pill className="w-4 h-4" />}
            <span>{editId ? 'Edit Medicine' : 'Add New Medicine'}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Item / Medicine Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Panadol 500mg"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Barcode (Optional)
              </label>
              <div className="relative">
                <Barcode className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  onKeyDown={handleBarcodeKeyDown}
                  placeholder="Scan or type barcode..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Unit
                </label>
                <input
                  type="text"
                  value="Pcs"
                  readOnly
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] text-[#1D4ED8] font-bold text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {editId ? 'Current Stock (Pcs)' : 'Opening Stock (Pcs)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={openingStock}
                  onChange={(e) => setOpeningStock(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Purchase Rate (PKR)
                </label>
                <input
                  ref={purchRateRef}
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={purchaseRate}
                  onChange={(e) => setPurchaseRate(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Sale Rate (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={saleRate}
                  onChange={(e) => setSaleRate(e.target.value)}
                  placeholder="0"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold tabular-nums"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-sm transition cursor-pointer"
              >
                {editId ? 'Update Medicine' : 'Save Medicine'}
              </button>
              {editId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 py-2.5 rounded-xl border border-[#DBEAFE] text-slate-600 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Live Searchable Items Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#DBEAFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item name or barcode..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-medium"
              />
            </div>
            <span className="text-xs font-bold text-[#1D4ED8] tabular-nums">
              {filteredItems.length} Medicines
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider border-b border-[#DBEAFE]">
                  <th className="py-3 px-4">Medicine Name</th>
                  <th className="py-3 px-4">Barcode</th>
                  <th className="py-3 px-4 text-center">Stock (Pcs)</th>
                  <th className="py-3 px-4 text-right">Purch. Rate</th>
                  <th className="py-3 px-4 text-right">Sale Rate</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                      No medicines match your search.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-bold text-[#0F172A]">{item.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                        {item.barcode || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#1D4ED8] tabular-nums">
                        {item.stock.toLocaleString()} Pcs
                      </td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">
                        {formatPKR(item.purchaseRate)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#0F172A] tabular-nums">
                        {formatPKR(item.saleRate)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="p-1.5 rounded-lg text-[#1D4ED8] hover:bg-[#EFF6FF] transition cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
                          title="Delete"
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
        </div>
      </div>
    </section>
  );
};
