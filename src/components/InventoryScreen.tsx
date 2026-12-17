import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search, XCircle } from 'lucide-react';
import { MedicineItem } from '../types';
import { formatPKR } from '../storage';

interface InventoryScreenProps {
  items: MedicineItem[];
}

export const InventoryScreen: React.FC<InventoryScreenProps> = ({ items }) => {
  const [search, setSearch] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.barcode.toLowerCase().includes(q) ||
        (i.batch || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  const totalPcs = useMemo(
    () => items.reduce((sum, item) => sum + item.stock, 0),
    [items]
  );

  const lowStockCount = useMemo(
    () => items.filter((item) => item.stock <= 50).length,
    [items]
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
          Live Inventory
        </h1>
        <p className="text-sm text-slate-500">
          Real-time medicine stock in Pcs, automatically updated by Purchases (+) and Sales (-).
        </p>
      </div>

      {/* Summary Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#DBEAFE] border-l-4 border-l-[#1D4ED8] p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Items
          </div>
          <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
            {items.length}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#DBEAFE] border-l-4 border-l-[#2563EB] p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Pcs in Stock
          </div>
          <div className="text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
            {totalPcs.toLocaleString()} Pcs
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-[#DBEAFE] border-l-4 border-l-amber-500 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Low / Out of Stock
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
            {lowStockCount} Items
          </div>
        </div>
      </div>

      {/* Search + Inventory Table */}
      <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#DBEAFE]">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Medicine Name, Barcode, or Batch No..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#1D4ED8] text-white text-xs font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Item Name</th>
                <th className="py-3.5 px-4">Barcode</th>
                <th className="py-3.5 px-4">Latest Batch</th>
                <th className="py-3.5 px-4">Expiry</th>
                <th className="py-3.5 px-4 text-center">Available Stock</th>
                <th className="py-3.5 px-4 text-right">Purch. Rate</th>
                <th className="py-3.5 px-4 text-right">Sale Rate</th>
                <th className="py-3.5 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 text-sm">
                    No inventory items match your search.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isOut = item.stock === 0;
                  const isLow = item.stock > 0 && item.stock <= 50;
                  const rowBg = isOut
                    ? 'bg-red-50/40 hover:bg-red-50/70'
                    : isLow
                      ? 'bg-amber-50/40 hover:bg-amber-50/70'
                      : 'hover:bg-[#F8FAFC]';

                  return (
                    <tr key={item.id} className={rowBg}>
                      <td className="py-3.5 px-4 font-bold text-[#0F172A]">{item.name}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 font-mono">
                        {item.barcode || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        {item.batch || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                        {item.expiry || '—'}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-center font-extrabold tabular-nums ${
                          isOut
                            ? 'text-red-600'
                            : isLow
                              ? 'text-amber-700'
                              : 'text-[#1D4ED8]'
                        }`}
                      >
                        {item.stock.toLocaleString()} Pcs
                      </td>
                      <td className="py-3.5 px-4 text-right text-slate-600 tabular-nums">
                        {formatPKR(item.purchaseRate)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#0F172A] tabular-nums">
                        {formatPKR(item.saleRate)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 whitespace-nowrap">
                            <XCircle className="w-3 h-3" />
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 whitespace-nowrap">
                            <AlertTriangle className="w-3 h-3" />
                            Low Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#EFF6FF] text-[#1D4ED8] whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" />
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
