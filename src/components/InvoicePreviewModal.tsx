import React, { useEffect, useState } from 'react';
import { FileDown, FileText, Printer, X } from 'lucide-react';
import { InvoiceSettings, PrinterInfo, SaleInvoice } from '../types';
import { getDefaultInvoiceSettings } from '../storage';

interface InvoicePreviewModalProps {
  invoice: SaleInvoice | null;
  invoiceSettings?: InvoiceSettings;
  printPdfEnabled?: boolean;
  onClose: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

function splitPipeLabels(raw: string, defaults: string[]): string[] {
  const parts = (raw || '').split('|').map((s) => s.trim());
  return defaults.map((def, idx) => (parts[idx] ? parts[idx] : def));
}

function formatAmountWithCurrency(value: number, currencySuffix: string): string {
  const formatted = Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const suffix = currencySuffix.trim();
  return suffix ? `${formatted} ${suffix}` : formatted;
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

export interface InvoiceSheetProps {
  invoice: SaleInvoice;
  settings?: InvoiceSettings;
  forPrint?: boolean;
}

export const InvoiceSheet: React.FC<InvoiceSheetProps> = ({
  invoice,
  settings,
  forPrint = false,
}) => {
  const cfg = settings || getDefaultInvoiceSettings();
  const displayDate = formatInvoiceDateDisplay(invoice);
  const salesmanName = invoice.salesmanName || 'Zia';
  const salesmanCell = invoice.salesmanCell || '03432255999';

  const [cnicLabel, ntnLabel, custLicLabel, expiryLabel] = splitPipeLabels(
    cfg.customerBlock.text,
    ['CNIC:', 'Ntn#:', 'Licence#:', 'Expiry:']
  );

  const [invLabel, dateLabel, salesmanLabel, cellLabel, compLicLabel] =
    splitPipeLabels(cfg.invoiceDetailsLabels.text, [
      'Inv. #.:',
      'Date:',
      'Salesman:',
      'Cell #:',
      'Licence No.:',
    ]);

  const [
    colDesc,
    colBatch,
    colQty,
    colUnitPrice,
    colTaxes,
    colAmount,
  ] = splitPipeLabels(cfg.tableHeadings.text, [
    'Description',
    'Batch No.',
    'Quantity',
    'Unit Price',
    'Taxes',
    'Amount',
  ]);

  const currencySuffix = cfg.tableRows.text || 'Rs.';

  const [subtotalLabel, totalLabel] = splitPipeLabels(
    cfg.subtotalTotalLabels.text,
    ['Subtotal', 'Total']
  );

  const [sigForCompany, sigCustomerAccept] = splitPipeLabels(
    cfg.signatureText.text,
    ['for ZAFAR SONS PHARMACY SERVICES', 'Customer acceptance:']
  );

  const footerRawParts = (cfg.footerText.text || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  const footerLeft =
    footerRawParts.length >= 3
      ? footerRawParts[0]
      : 'Zafar Sons Pharmacy Services';
  const footerCenter =
    footerRawParts.length >= 3
      ? footerRawParts[1]
      : footerRawParts[0] || 'Powered By: Grafino Studio';
  const footerRight =
    footerRawParts.length >= 3 ? footerRawParts[2] : 'Page 1 of 1';

  const useUniformHeadAlign = cfg.tableHeadings.align !== 'left';
  const useUniformRowAlign = cfg.tableRows.align !== 'left';
  const useUniformSigAlign = cfg.signatureText.align !== 'right';

  return (
    <div
      className={`invoice-paper bg-white text-[#111827] font-sans flex flex-col justify-between ${
        forPrint
          ? 'min-h-[258mm] w-full p-0 border-0 shadow-none'
          : 'min-h-[980px] w-full p-8 sm:p-10'
      }`}
    >
      <div>
        {/* Centered / Customizable Header */}
        <div className="pt-1 pb-6">
          <h2
            className="tracking-tight text-[#111827] uppercase leading-tight"
            style={{
              fontSize: `${cfg.companyTitle.fontSize}px`,
              fontWeight: cfg.companyTitle.bold ? 700 : 400,
              textAlign: cfg.companyTitle.align,
            }}
          >
            {cfg.companyTitle.text}
          </h2>
          <p
            className="text-[#374151] mt-1 leading-snug"
            style={{
              fontSize: `${cfg.companyAddress.fontSize}px`,
              fontWeight: cfg.companyAddress.bold ? 700 : 400,
              textAlign: cfg.companyAddress.align,
            }}
          >
            {cfg.companyAddress.text}
          </p>
          <p
            className="text-[#374151] mt-0.5 leading-snug tabular-nums"
            style={{
              fontSize: `${cfg.companyPhones.fontSize}px`,
              fontWeight: cfg.companyPhones.bold ? 700 : 400,
              textAlign: cfg.companyPhones.align,
            }}
          >
            {cfg.companyPhones.text}
          </p>
        </div>

        {/* Two-Column Details Section (No Divider Lines) */}
        <div className="grid grid-cols-12 gap-4 items-start mt-1 mb-8 leading-[1.55] text-[#111827]">
          {/* Left Column: Customer Details */}
          <div
            className="col-span-7 pr-4"
            style={{
              fontSize: `${cfg.customerBlock.fontSize}px`,
              fontWeight: cfg.customerBlock.bold ? 700 : 400,
              textAlign: cfg.customerBlock.align,
            }}
          >
            <div
              className="font-bold uppercase text-[#111827]"
              style={{
                fontSize: `${Math.max(10, cfg.customerBlock.fontSize + 1)}px`,
              }}
            >
              {(invoice.customer.name || '').toUpperCase()}
            </div>
            <div className="uppercase text-[#111827] mt-0.5">
              {(invoice.customer.address || '').toUpperCase()}
            </div>
            <div className="mt-0.5 tabular-nums">
              <span>
                {cnicLabel} {invoice.customer.cnic || '—'}
              </span>
              <span className="ml-3">
                {ntnLabel} {invoice.customer.ntn || '—'}
              </span>
            </div>
            <div className="mt-0.5">
              {custLicLabel} {invoice.customer.license || '—'}
            </div>
            <div className="mt-0.5 tabular-nums">
              {expiryLabel} {invoice.customer.licenseExpiry || '—'}
            </div>
          </div>

          {/* Right Column: Invoice & Company License Details */}
          <div className="col-span-5">
            <table
              className="w-full border-collapse leading-[1.55]"
              style={{
                fontSize: `${cfg.invoiceDetailsLabels.fontSize}px`,
                textAlign: cfg.invoiceDetailsLabels.align,
              }}
            >
              <tbody>
                <tr>
                  <td
                    className="text-[#111827] pr-3 py-0.5 whitespace-nowrap w-[105px]"
                    style={{
                      fontWeight: cfg.invoiceDetailsLabels.bold ? 700 : 400,
                    }}
                  >
                    {invLabel}
                  </td>
                  <td className="font-bold text-[#111827] py-0.5 tabular-nums">
                    {invoice.invoiceNo}
                  </td>
                </tr>
                <tr>
                  <td
                    className="text-[#111827] pr-3 py-0.5 whitespace-nowrap"
                    style={{
                      fontWeight: cfg.invoiceDetailsLabels.bold ? 700 : 400,
                    }}
                  >
                    {dateLabel}
                  </td>
                  <td className="text-[#111827] py-0.5 tabular-nums">
                    {displayDate}
                  </td>
                </tr>
                <tr>
                  <td
                    className="text-[#111827] pr-3 py-0.5 whitespace-nowrap"
                    style={{
                      fontWeight: cfg.invoiceDetailsLabels.bold ? 700 : 400,
                    }}
                  >
                    {salesmanLabel}
                  </td>
                  <td className="text-[#111827] py-0.5">{salesmanName}</td>
                </tr>
                <tr>
                  <td
                    className="text-[#111827] pr-3 py-0.5 whitespace-nowrap"
                    style={{
                      fontWeight: cfg.invoiceDetailsLabels.bold ? 700 : 400,
                    }}
                  >
                    {cellLabel}
                  </td>
                  <td className="text-[#111827] py-0.5 tabular-nums">
                    {salesmanCell}
                  </td>
                </tr>
                <tr>
                  <td
                    className="text-[#111827] pr-3 py-0.5 whitespace-nowrap"
                    style={{
                      fontWeight: cfg.invoiceDetailsLabels.bold ? 700 : 400,
                    }}
                  >
                    {compLicLabel}
                  </td>
                  <td
                    className="text-[#111827] py-0.5 tabular-nums"
                    style={{
                      fontSize: `${cfg.companyLicenseNo.fontSize}px`,
                      fontWeight: cfg.companyLicenseNo.bold ? 700 : 400,
                      textAlign: cfg.companyLicenseNo.align,
                    }}
                  >
                    {cfg.companyLicenseNo.text}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Items Table (Clean Borderless Columns) */}
        <div className="w-full">
          <table className="w-full border-collapse text-[#111827]">
            <thead>
              <tr
                className="text-[#111827]"
                style={{
                  fontSize: `${cfg.tableHeadings.fontSize}px`,
                  fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                }}
              >
                <th
                  className="py-2 pr-3"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'left',
                  }}
                >
                  {colDesc}
                </th>
                <th
                  className="py-2 px-2 whitespace-nowrap"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'center',
                  }}
                >
                  {colBatch}
                </th>
                <th
                  className="py-2 px-2 whitespace-nowrap"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'right',
                  }}
                >
                  {colQty}
                </th>
                <th
                  className="py-2 px-2 whitespace-nowrap"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'right',
                  }}
                >
                  {colUnitPrice}
                </th>
                <th
                  className="py-2 px-2 whitespace-nowrap"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'center',
                  }}
                >
                  {colTaxes}
                </th>
                <th
                  className="py-2 pl-2 whitespace-nowrap"
                  style={{
                    fontWeight: cfg.tableHeadings.bold ? 700 : 400,
                    textAlign: useUniformHeadAlign ? cfg.tableHeadings.align : 'right',
                  }}
                >
                  {colAmount}
                </th>
              </tr>
            </thead>
            <tbody
              style={{
                fontSize: `${cfg.tableRows.fontSize}px`,
                fontWeight: cfg.tableRows.bold ? 700 : 400,
              }}
            >
              {invoice.lines.map((line, idx) => (
                <tr key={`${line.itemId}-${idx}`}>
                  <td
                    className="py-2.5 pr-3 align-top text-[#111827]"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'left',
                    }}
                  >
                    {line.name}
                  </td>
                  <td
                    className="py-2.5 px-2 align-top text-[#111827] tabular-nums"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'center',
                    }}
                  >
                    {line.batch === '—' ? '' : line.batch}
                  </td>
                  <td
                    className="py-2.5 px-2 align-top text-[#111827] tabular-nums"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'right',
                    }}
                  >
                    {line.qty}
                  </td>
                  <td
                    className="py-2.5 px-2 align-top text-[#111827] tabular-nums"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'right',
                    }}
                  >
                    {formatUnitPrice(line.rate)}
                  </td>
                  <td
                    className="py-2.5 px-2 align-top text-[#111827] tabular-nums"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'center',
                    }}
                  >
                    {line.taxes && line.taxes > 0 ? formatUnitPrice(line.taxes) : ''}
                  </td>
                  <td
                    className="py-2.5 pl-2 align-top text-[#111827] tabular-nums whitespace-nowrap"
                    style={{
                      textAlign: useUniformRowAlign ? cfg.tableRows.align : 'right',
                    }}
                  >
                    {formatAmountWithCurrency(line.amount, currencySuffix)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Right-Aligned Subtotal & Total */}
          <div className="flex justify-end mt-3">
            <div
              className="w-[260px] text-[#111827]"
              style={{
                fontSize: `${cfg.subtotalTotalLabels.fontSize}px`,
                fontWeight: cfg.subtotalTotalLabels.bold ? 700 : 400,
              }}
            >
              <div className="flex items-center justify-between py-2 border-t border-[#9CA3AF]">
                <span style={{ textAlign: cfg.subtotalTotalLabels.align }}>
                  {subtotalLabel}
                </span>
                <span className="tabular-nums">
                  {formatAmountWithCurrency(invoice.grandTotal, currencySuffix)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-[#9CA3AF]">
                <span style={{ textAlign: cfg.subtotalTotalLabels.align }}>
                  {totalLabel}
                </span>
                <span className="tabular-nums">
                  {formatAmountWithCurrency(invoice.grandTotal, currencySuffix)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Section */}
        <div
          className="mt-5 text-[#111827]"
          style={{
            fontSize: `${cfg.signatureText.fontSize}px`,
            fontWeight: cfg.signatureText.bold ? 700 : 400,
          }}
        >
          <div
            style={{
              textAlign: useUniformSigAlign ? cfg.signatureText.align : 'right',
            }}
          >
            {sigForCompany}
          </div>
          <div
            className="mt-3"
            style={{
              textAlign: useUniformSigAlign ? cfg.signatureText.align : 'left',
            }}
          >
            {sigCustomerAccept}
          </div>
        </div>

        {/* Warranty Section */}
        <div className="mt-7 leading-[1.48] text-[#111827]">
          <div
            style={{
              fontSize: `${cfg.warrantyHeading.fontSize}px`,
              fontWeight: cfg.warrantyHeading.bold ? 700 : 400,
              textAlign: cfg.warrantyHeading.align,
            }}
          >
            {cfg.warrantyHeading.text}
          </div>
          <p
            className="mt-1"
            style={{
              fontSize: `${cfg.warrantyBody.fontSize}px`,
              fontWeight: cfg.warrantyBody.bold ? 700 : 400,
              textAlign: cfg.warrantyBody.align,
            }}
          >
            {cfg.warrantyBody.text}
          </p>
          <div
            className="mt-2.5"
            style={{
              fontSize: `${cfg.noteLine.fontSize}px`,
              fontWeight: cfg.noteLine.bold ? 700 : 400,
              textAlign: cfg.noteLine.align,
            }}
          >
            {cfg.noteLine.text}
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div
        className="pt-8 grid grid-cols-3 items-center text-[#4B5563]"
        style={{
          fontSize: `${cfg.footerText.fontSize}px`,
          fontWeight: cfg.footerText.bold ? 700 : 400,
        }}
      >
        <div className="text-left">{footerLeft}</div>
        <div style={{ textAlign: cfg.footerText.align }}>{footerCenter}</div>
        <div className="text-right">{footerRight}</div>
      </div>
    </div>
  );
};

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  invoice,
  invoiceSettings,
  printPdfEnabled = true,
  onClose,
  onToast,
}) => {
  const [busy, setBusy] = useState(false);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [selectedPrinter, setSelectedPrinter] = useState<string>(
    invoiceSettings?.defaultPrinter || ''
  );

  useEffect(() => {
    setSelectedPrinter(invoiceSettings?.defaultPrinter || '');
  }, [invoiceSettings?.defaultPrinter, invoice]);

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
          ? { deviceName: selectedPrinter, useSystemDialog: false }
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
                <option value="">Windows Print Dialog (Ask every time)</option>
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
            <InvoiceSheet invoice={invoice} settings={invoiceSettings} />
          </div>
        </div>
      </div>
    </div>
  );
};
