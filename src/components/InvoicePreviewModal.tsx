import React, { useEffect, useState } from 'react';
import { FileDown, FileText, Printer, X } from 'lucide-react';
import { PrinterInfo, SaleInvoice } from '../types';

interface InvoicePreviewModalProps {
  invoice: SaleInvoice | null;
  printPdfEnabled?: boolean;
  onClose: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function formatRs(value: number): string {
  return (
    Number(value || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' Rs.'
  );
}

function formatUnitPrice(value: number): string {
  return Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatInvoiceDateDisplay(invoice: SaleInvoice): string {
  if (invoice.dateTime) return invoice.dateTime;
  if (invoice.date && invoice.date.includes('-')) {
    const [yyyy, mm, dd] = invoice.date.split('-');
    return `${mm}/${dd}/${yyyy}`;
  }
  return invoice.date || '';
}

const InvoiceSheet: React.FC<{ invoice: SaleInvoice; forPrint?: boolean }> = ({
  invoice,
  forPrint = false,
}) => {
  const displayDate = formatInvoiceDateDisplay(invoice);
  const salesmanName = invoice.salesmanName || 'Zia';
  const salesmanCell = invoice.salesmanCell || '03432255999';

  return (
    <div
      className={`bg-white text-[#111827] font-sans flex flex-col justify-between ${
        forPrint
          ? 'min-h-[258mm] w-full p-0'
          : 'min-h-[980px] w-full p-8 sm:p-10 shadow-sm'
      }`}
    >
      <div>
        {/* Centered Header */}
        <div className="text-center pt-1 pb-6">
          <h2 className="text-[22px] font-bold tracking-tight text-[#111827] uppercase leading-tight">
            ZAFAR SONS PHARMACY SERVICES
          </h2>
          <p className="text-[11px] text-[#374151] mt-1 leading-snug">
            Shop No89/C Jamia Masjid Bazar Near Tariq Pharmacy, HAROONABAD
          </p>
          <p className="text-[11px] text-[#374151] mt-0.5 leading-snug tabular-nums">
            0300-8560833, 0333-6317211
          </p>
        </div>

        {/* Two-Column Details Section (No Divider Lines) */}
        <div className="grid grid-cols-12 gap-4 items-start mt-1 mb-8 text-[11.5px] leading-[1.55] text-[#111827]">
          {/* Left Column: Customer Details */}
          <div className="col-span-7 pr-4">
            <div className="text-[12.5px] font-bold uppercase text-[#111827]">
              {(invoice.customer.name || '').toUpperCase()}
            </div>
            <div className="uppercase text-[#111827] mt-0.5">
              {(invoice.customer.address || '').toUpperCase()}
            </div>
            <div className="mt-0.5 tabular-nums">
              <span>CNIC: {invoice.customer.cnic || '—'}</span>
              <span className="ml-3">Ntn#: {invoice.customer.ntn || '—'}</span>
            </div>
            <div className="mt-0.5">
              Licence#: {invoice.customer.license || '—'}
            </div>
            <div className="mt-0.5 tabular-nums">
              Expiry: {invoice.customer.licenseExpiry || '—'}
            </div>
          </div>

          {/* Right Column: Invoice & Company License Details */}
          <div className="col-span-5">
            <table className="w-full border-collapse text-[11.5px] leading-[1.55]">
              <tbody>
                <tr>
                  <td className="font-bold text-[#111827] pr-3 py-0.5 whitespace-nowrap w-[105px]">
                    Inv. #.:
                  </td>
                  <td className="font-bold text-[#111827] py-0.5 tabular-nums">
                    {invoice.invoiceNo}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold text-[#111827] pr-3 py-0.5 whitespace-nowrap">
                    Date:
                  </td>
                  <td className="text-[#111827] py-0.5 tabular-nums">
                    {displayDate}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold text-[#111827] pr-3 py-0.5 whitespace-nowrap">
                    Salesman:
                  </td>
                  <td className="text-[#111827] py-0.5">{salesmanName}</td>
                </tr>
                <tr>
                  <td className="font-bold text-[#111827] pr-3 py-0.5 whitespace-nowrap">
                    Cell #:
                  </td>
                  <td className="text-[#111827] py-0.5 tabular-nums">
                    {salesmanCell}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold text-[#111827] pr-3 py-0.5 whitespace-nowrap">
                    Licence No.:
                  </td>
                  <td className="text-[#111827] py-0.5 tabular-nums">
                    03-311-0032-106112D
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Items Table (Clean Borderless Columns) */}
        <div className="w-full">
          <table className="w-full border-collapse text-[11.5px] text-[#111827]">
            <thead>
              <tr className="text-left font-bold text-[#111827]">
                <th className="py-2 pr-3 font-bold">Description</th>
                <th className="py-2 px-2 text-center font-bold whitespace-nowrap">
                  Batch No.
                </th>
                <th className="py-2 px-2 text-right font-bold whitespace-nowrap">
                  Quantity
                </th>
                <th className="py-2 px-2 text-right font-bold whitespace-nowrap">
                  Unit Price
                </th>
                <th className="py-2 px-2 text-center font-bold whitespace-nowrap">
                  Taxes
                </th>
                <th className="py-2 pl-2 text-right font-bold whitespace-nowrap">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line, idx) => (
                <tr key={`${line.itemId}-${idx}`}>
                  <td className="py-2.5 pr-3 align-top text-[#111827]">
                    {line.name}
                  </td>
                  <td className="py-2.5 px-2 text-center align-top text-[#111827] tabular-nums">
                    {line.batch === '—' ? '' : line.batch}
                  </td>
                  <td className="py-2.5 px-2 text-right align-top text-[#111827] tabular-nums">
                    {line.qty}
                  </td>
                  <td className="py-2.5 px-2 text-right align-top text-[#111827] tabular-nums">
                    {formatUnitPrice(line.rate)}
                  </td>
                  <td className="py-2.5 px-2 text-center align-top text-[#111827] tabular-nums">
                    {line.taxes && line.taxes > 0 ? formatUnitPrice(line.taxes) : ''}
                  </td>
                  <td className="py-2.5 pl-2 text-right align-top text-[#111827] tabular-nums whitespace-nowrap">
                    {formatRs(line.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Right-Aligned Subtotal & Total */}
          <div className="flex justify-end mt-3">
            <div className="w-[260px] text-[11.5px] text-[#111827]">
              <div className="flex items-center justify-between py-2 border-t border-[#9CA3AF]">
                <span className="font-bold">Subtotal</span>
                <span className="font-bold tabular-nums">
                  {formatRs(invoice.grandTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-b border-[#9CA3AF]">
                <span className="font-bold">Total</span>
                <span className="font-bold tabular-nums">
                  {formatRs(invoice.grandTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Section */}
        <div className="mt-5 text-[11.5px] text-[#111827]">
          <div className="text-right">for ZAFAR SONS PHARMACY SERVICES</div>
          <div className="mt-3 text-left">Customer acceptance:</div>
        </div>

        {/* Warranty Section */}
        <div className="mt-7 text-[11px] leading-[1.48] text-[#111827]">
          <div className="font-bold">
            WARRANTY under section 23 (1)(i) of the Drug Act 1976.
          </div>
          <p className="mt-1">
            I MUZAMIL HUSSAIN ZAFAR, being a person resident in Pakistan carrying on
            business at Shop No89/C Jamia Masjid Bazar Near Tariq Pharmacy
            HAROONABAD under the name ZAFAR SONS PHARMACY SERVICES and being an
            authorised agent of the drugs, do hereby give this warranty that the
            drugs sold by us do not contravene in any way the provisions of section
            23 of the drug act 1976.
          </p>
          <div className="font-bold mt-2.5">
            Note: For dated item we must be informed six months prior to expiry.
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="pt-8 grid grid-cols-3 items-center text-[10.5px] text-[#4B5563]">
        <div className="text-left">Zafar Sons Pharmacy Services</div>
        <div className="text-center">Powered By: Grafino Studio</div>
        <div className="text-right">Page 1 of 1</div>
      </div>
    </div>
  );
};

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  printPdfEnabled = true,
  onClose,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [selectedPrinter, setSelectedPrinter] = useState<string>('');

  useEffect(() => {
    if (!invoice) return;
    if (window.electronAPI?.getPrinters) {
      window.electronAPI
        .getPrinters()
        .then((list) => {
          if (Array.isArray(list)) {
            setPrinters(list);
          }
        })
        .catch(() => {
          setPrinters([]);
        });
    }
  }, [invoice]);

  if (!invoice) return null;

  const handlePrint = async () => {
    if (!printPdfEnabled) {
      onToast('Module restricted by Grafino Studio', 'error');
      return;
    }
    if (window.electronAPI?.printInvoice) {
      setBusy(true);
      const res = await window.electronAPI.printInvoice(
        selectedPrinter
          ? { deviceName: selectedPrinter }
          : { useSystemDialog: true }
      );
      setBusy(false);
      if (res.success) {
        onToast(`Invoice #${invoice.invoiceNo} sent to printer.`);
      } else if (res.error && !res.error.toLowerCase().includes('cancel')) {
        onToast(`Print failed: ${res.error}`, 'error');
      }
      return;
    }

    window.print();
  };

  const handleSavePDF = async () => {
    if (!printPdfEnabled) {
      onToast('Module restricted by Grafino Studio', 'error');
      return;
    }
    if (window.electronAPI?.saveInvoicePdf) {
      setBusy(true);
      const res = await window.electronAPI.saveInvoicePdf(
        `Invoice_${invoice.invoiceNo}.pdf`
      );
      setBusy(false);
      if (res.success) {
        onToast(`Saved Invoice_${invoice.invoiceNo}.pdf successfully!`);
      } else if (!res.canceled && res.error) {
        onToast(`PDF export failed: ${res.error}`, 'error');
      }
      return;
    }

    onToast(
      `Invoice #${invoice.invoiceNo} ready! Choose "Save as PDF" in the print dialog.`
    );
    window.print();
  };

  return (
    <>
      {/* Screen Preview Modal */}
      <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3 sm:p-6 overflow-y-auto">
        <div className="bg-[#F8FAFC] rounded-2xl border border-[#DBEAFE] shadow-2xl w-full max-w-4xl my-auto overflow-hidden flex flex-col max-h-[92vh]">
          {/* Top Action Bar */}
          <div className="px-5 py-3.5 bg-white border-b border-[#DBEAFE] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
              <FileText className="w-4 h-4 text-[#1D4ED8]" />
              <span>A4 Invoice Preview &mdash; #{invoice.invoiceNo}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <label
                  htmlFor="invoice-printer-select"
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  Select Printer:
                </label>
                <select
                  id="invoice-printer-select"
                  value={selectedPrinter}
                  onChange={(e) => setSelectedPrinter(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-semibold text-[#0F172A] max-w-[240px]"
                >
                  <option value="">Windows Print Dialog (Choose Printer)</option>
                  {printers.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.displayName || p.name}
                      {p.isDefault ? ' (Default)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handlePrint}
                className="px-4 py-2 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={handleSavePDF}
                className="px-4 py-2 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 disabled:opacity-60 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Save as PDF</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                title="Close Preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Preview Body */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-200/70">
            <div className="max-w-[210mm] mx-auto bg-white shadow-md">
              <InvoiceSheet invoice={invoice} />
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Unclipped A4 Print Portal (visible only during @media print / printToPDF) */}
      <div id="print-only-sheet" className="hidden">
        <InvoiceSheet invoice={invoice} forPrint />
      </div>
    </>
  );
};
