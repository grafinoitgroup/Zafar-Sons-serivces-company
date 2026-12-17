import React, { useMemo, useState } from 'react';
import { Building2, Pencil, Search, Trash2 } from 'lucide-react';
import { Customer } from '../types';

interface CustomersScreenProps {
  customers: Customer[];
  onSaveCustomer: (customer: Omit<Customer, 'id'>, editId?: number) => void;
  onDeleteCustomer: (id: number) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const CustomersScreen: React.FC<CustomersScreenProps> = ({
  customers,
  onSaveCustomer,
  onDeleteCustomer,
  onToast,
}) => {
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [license, setLicense] = useState('');
  const [licenseExpiry, setLicenseExpiry] = useState('');
  const [address, setAddress] = useState('');
  const [ntn, setNtn] = useState('');
  const [cnic, setCnic] = useState('');
  const [phone, setPhone] = useState('');
  const [search, setSearch] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.license.toLowerCase().includes(q) ||
        c.ntn.toLowerCase().includes(q) ||
        (c.cnic || '').toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const resetForm = () => {
    setEditId(null);
    setName('');
    setLicense('');
    setLicenseExpiry('');
    setAddress('');
    setNtn('');
    setCnic('');
    setPhone('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !license.trim() || !address.trim()) {
      onToast('Company Name, License No., and Address are required.', 'error');
      return;
    }

    onSaveCustomer(
      {
        name: name.trim(),
        license: license.trim(),
        licenseExpiry: licenseExpiry.trim() || '—',
        address: address.trim(),
        ntn: ntn.trim() || '—',
        cnic: cnic.trim() || '—',
        phone: phone.trim() || '—',
      },
      editId ?? undefined
    );
    resetForm();
  };

  const startEdit = (customer: Customer) => {
    setEditId(customer.id);
    setName(customer.name);
    setLicense(customer.license);
    setLicenseExpiry(
      customer.licenseExpiry === '—' ? '' : (customer.licenseExpiry || '')
    );
    setAddress(customer.address);
    setNtn(customer.ntn === '—' ? '' : customer.ntn);
    setCnic(customer.cnic === '—' ? '' : (customer.cnic || ''));
    setPhone(customer.phone === '—' ? '' : customer.phone);
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
          Add Customer
        </h1>
        <p className="text-sm text-slate-500">
          Save customer companies with License No., Address, NTN, CNIC, and Phone Number for instant invoice selection.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Customer Form */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#1D4ED8] mb-4 flex items-center gap-2">
            {editId ? <Pencil className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
            <span>{editId ? 'Edit Customer Company' : 'New Customer Company'}</span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                Customer / Company Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Al-Shifa Medical Store"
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
                  value={license}
                  onChange={(e) => setLicense(e.target.value)}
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
                  value={licenseExpiry}
                  onChange={(e) => setLicenseExpiry(e.target.value)}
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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g., 0300-5123401"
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
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g., Dabgari Gardens, Peshawar"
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
                  value={ntn}
                  onChange={(e) => setNtn(e.target.value)}
                  placeholder="e.g., 42101-8891234-1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  CNIC
                </label>
                <input
                  type="text"
                  value={cnic}
                  onChange={(e) => setCnic(e.target.value)}
                  placeholder="e.g., 17301-1234567-1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-sm transition cursor-pointer"
              >
                {editId ? 'Update Customer' : 'Save Customer'}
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

        {/* Searchable Customers Table */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#DBEAFE] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, license, NTN, CNIC, or phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-medium"
              />
            </div>
            <span className="text-xs font-bold text-[#1D4ED8] tabular-nums">
              {filteredCustomers.length} Customers
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider border-b border-[#DBEAFE]">
                  <th className="py-3 px-4">Company Name</th>
                  <th className="py-3 px-4">License No.</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">NTN</th>
                  <th className="py-3 px-4">CNIC</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredCustomers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 text-sm">
                      No customers match your search.
                    </td>
                  </tr>
                ) : (
                  filteredCustomers.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-bold text-[#0F172A]">{c.name}</td>
                      <td className="py-3 px-4 text-xs font-semibold text-[#1D4ED8]">
                        <div>{c.license}</div>
                        {c.licenseExpiry && c.licenseExpiry !== '—' && (
                          <div className="text-[11px] font-normal text-slate-500 tabular-nums">
                            Exp: {c.licenseExpiry}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                        {c.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                        {c.ntn || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                        {c.cnic || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">{c.address}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="p-1.5 rounded-lg text-[#1D4ED8] hover:bg-[#EFF6FF] transition cursor-pointer"
                          title="Edit"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomer(c.id)}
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
