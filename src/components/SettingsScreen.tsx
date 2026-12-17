import React, { useEffect, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eye,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
} from 'lucide-react';
import {
  InvoiceElementConfig,
  InvoiceSettings,
  PrinterInfo,
  SaleInvoice,
  TextAlignment,
} from '../types';
import { getDefaultInvoiceSettings } from '../storage';
import { InvoiceSheet } from './InvoicePreviewModal';

interface SettingsScreenProps {
  invoiceSettings: InvoiceSettings;
  onSaveSettings: (nextSettings: InvoiceSettings) => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

type EditableElementKey = Exclude<keyof InvoiceSettings, 'defaultPrinter'>;

interface ElementFieldMeta {
  key: EditableElementKey;
  label: string;
  hint?: string;
  multiline?: boolean;
}

const ELEMENT_FIELDS: ElementFieldMeta[] = [
  {
    key: 'companyTitle',
    label: 'Company Title',
  },
  {
    key: 'companyAddress',
    label: 'Company Address',
  },
  {
    key: 'companyPhones',
    label: 'Company Phones',
  },
  {
    key: 'companyLicenseNo',
    label: 'Company Licence No.',
  },
  {
    key: 'customerBlock',
    label: 'Customer Block (Name, Address, CNIC/NTN, Licence#, Expiry)',
    hint: '4 labels separated by | (e.g. CNIC: | Ntn#: | Licence#: | Expiry:)',
  },
  {
    key: 'invoiceDetailsLabels',
    label: 'Invoice Details Labels',
    hint: '5 labels separated by | (Inv. #. | Date | Salesman | Cell # | Licence No.)',
  },
  {
    key: 'tableHeadings',
    label: 'Table Headings',
    hint: '6 headings separated by | (Description | Batch No. | Quantity | Unit Price | Taxes | Amount)',
  },
  {
    key: 'tableRows',
    label: 'Table Rows (Item Size, Bold, Alignment & Currency)',
    hint: 'Text sets currency suffix (e.g. Rs.)',
  },
  {
    key: 'subtotalTotalLabels',
    label: 'Subtotal & Total Labels',
    hint: '2 labels separated by | (Subtotal | Total)',
  },
  {
    key: 'signatureText',
    label: 'Signature Text',
    hint: '2 lines separated by | (Company signature | Customer acceptance)',
  },
  {
    key: 'warrantyHeading',
    label: 'Warranty Heading (Drug Act 1976)',
  },
  {
    key: 'warrantyBody',
    label: 'Warranty Body Text (Drug Act 1976)',
    multiline: true,
  },
  {
    key: 'noteLine',
    label: 'Note Line',
  },
  {
    key: 'footerText',
    label: 'Footer Text',
    hint: 'Center text (or Left | Center | Right separated by |)',
  },
];

const SAMPLE_PREVIEW_INVOICE: SaleInvoice = {
  invoiceNo: 7392,
  date: '2026-12-13',
  dateTime: '12/13/2026 18:28:52',
  salesmanName: 'Zia',
  salesmanCell: '03432255999',
  customer: {
    id: 1,
    name: 'NAEEM MEDICINE COMPANY',
    address: 'EID GAH ROAD, HAROONABAD',
    cnic: '31104-1163017-9',
    ntn: '3281813-7',
    license: '03-311-0032-080734M',
    licenseExpiry: '14/10/2028',
    phone: '0300-8560833',
  },
  lines: [
    {
      itemId: 1,
      name: '[045] CIPROBID 250 MG TAB',
      batch: '081',
      expiry: '2028-10',
      qty: 30,
      rate: 211.65,
      amount: 6349.5,
    },
    {
      itemId: 2,
      name: '[018] LEOQUIN 250MG TAB',
      batch: '133',
      expiry: '2028-06',
      qty: 20,
      rate: 261.39,
      amount: 5227.8,
    },
  ],
  totalPcs: 50,
  grandTotal: 11577.3,
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  invoiceSettings,
  onSaveSettings,
  onToast,
}) => {
  const [draft, setDraft] = useState<InvoiceSettings>(() => invoiceSettings);
  const [printers, setPrinters] = useState<PrinterInfo[]>([]);
  const [loadingPrinters, setLoadingPrinters] = useState(false);

  useEffect(() => {
    setDraft(invoiceSettings);
  }, [invoiceSettings]);

  const loadPrinters = async () => {
    if (!window.electronAPI?.getPrinters) return;
    setLoadingPrinters(true);
    try {
      const list = await window.electronAPI.getPrinters();
      setPrinters(Array.isArray(list) ? list : []);
    } catch {
      setPrinters([]);
    } finally {
      setLoadingPrinters(false);
    }
  };

  useEffect(() => {
    loadPrinters();
  }, []);

  const updateElement = (
    key: EditableElementKey,
    patch: Partial<InvoiceElementConfig>
  ) => {
    setDraft((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        ...patch,
      },
    }));
  };

  const handleSave = () => {
    onSaveSettings(draft);
    onToast('Printer & invoice settings saved!');
  };

  const handleReset = () => {
    const defaults = getDefaultInvoiceSettings();
    setDraft(defaults);
    onSaveSettings(defaults);
    onToast('Invoice & printer settings reset to defaults.');
  };

  const alignments: { value: TextAlignment; icon: React.ReactNode; label: string }[] = [
    { value: 'left', icon: <AlignLeft className="w-3.5 h-3.5" />, label: 'Left' },
    { value: 'center', icon: <AlignCenter className="w-3.5 h-3.5" />, label: 'Center' },
    { value: 'right', icon: <AlignRight className="w-3.5 h-3.5" />, label: 'Right' },
  ];

  return (
    <section className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-slate-500">
            Configure your default printer and customize A4 invoice text, font sizes, bold weight, and alignment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#DBEAFE] font-bold text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset to Default</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-xs sm:text-sm shadow-sm transition flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Printer & Invoice Elements Editor */}
        <div className="xl:col-span-7 space-y-6">
          {/* 1. Printer Settings Card */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-2">
                <Printer className="w-4 h-4" />
                <span>Printer Settings</span>
              </h2>
              {window.electronAPI?.getPrinters && (
                <button
                  type="button"
                  onClick={loadPrinters}
                  disabled={loadingPrinters}
                  className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${loadingPrinters ? 'animate-spin' : ''}`}
                  />
                  <span>Refresh Printers</span>
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="settings-default-printer"
                className="block text-xs font-bold text-slate-600 mb-1.5"
              >
                Default Printer (Used directly by Save &amp; Print)
              </label>
              <select
                id="settings-default-printer"
                value={draft.defaultPrinter}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultPrinter: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold text-[#0F172A]"
              >
                <option value="">Windows Print Dialog (Ask every time)</option>
                {printers.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.displayName || p.name}
                    {p.isDefault ? ' (Windows Default)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1.5">
                When a specific printer is selected, clicking <strong>Save &amp; Print</strong> sends the invoice directly without opening a preview popup.
              </p>
            </div>
          </div>

          {/* 2. Invoice Text, Font Size, Bold & Alignment Editor */}
          <div className="bg-white rounded-2xl border border-[#DBEAFE] p-5 shadow-xs space-y-4">
            <div className="border-b border-[#DBEAFE] pb-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-2">
                <Sliders className="w-4 h-4" />
                <span>Invoice Text, Font Size, Bold &amp; Alignment Editor</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Changes apply immediately to the live preview and are used for Print, Save as PDF, and Preview once saved.
              </p>
            </div>

            <div className="divide-y divide-[#DBEAFE]/70">
              {ELEMENT_FIELDS.map((field) => {
                const val = draft[field.key];
                return (
                  <div key={field.key} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-[#0F172A]">
                          {field.label}
                        </div>
                        {field.hint && (
                          <div className="text-[11px] text-slate-500">
                            {field.hint}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Text Input */}
                    {field.multiline ? (
                      <textarea
                        rows={3}
                        value={val.text}
                        onChange={(e) =>
                          updateElement(field.key, { text: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-medium text-[#0F172A]"
                      />
                    ) : (
                      <input
                        type="text"
                        value={val.text}
                        onChange={(e) =>
                          updateElement(field.key, { text: e.target.value })
                        }
                        className="w-full px-3.5 py-2 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-xs font-semibold text-[#0F172A]"
                      />
                    )}

                    {/* Controls Row: Font Size (px), Bold (Yes/No), Alignment */}
                    <div className="flex flex-wrap items-center gap-3 pt-0.5">
                      {/* Font Size */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          Size (px):
                        </span>
                        <input
                          type="number"
                          min="6"
                          max="48"
                          step="0.5"
                          value={val.fontSize}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (!Number.isNaN(n)) {
                              updateElement(field.key, {
                                fontSize: Math.min(48, Math.max(6, n)),
                              });
                            }
                          }}
                          className="w-16 px-2 py-1 rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 text-xs font-bold text-center tabular-nums"
                        />
                      </div>

                      {/* Bold Toggle (Yes / No) */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          Bold:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateElement(field.key, { bold: !val.bold })
                          }
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                            val.bold
                              ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                              : 'bg-[#F8FAFC] text-slate-600 border-[#DBEAFE] hover:bg-[#EFF6FF]'
                          }`}
                        >
                          <Bold className="w-3 h-3" />
                          <span>{val.bold ? 'Yes' : 'No'}</span>
                        </button>
                      </div>

                      {/* Alignment */}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          Align:
                        </span>
                        <div className="inline-flex rounded-lg border border-[#DBEAFE] bg-[#F8FAFC] p-0.5">
                          {alignments.map((al) => {
                            const active = val.align === al.value;
                            return (
                              <button
                                key={al.value}
                                type="button"
                                onClick={() =>
                                  updateElement(field.key, { align: al.value })
                                }
                                title={al.label}
                                className={`px-2 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                                  active
                                    ? 'bg-[#1D4ED8] text-white'
                                    : 'text-slate-600 hover:text-[#1D4ED8]'
                                }`}
                              >
                                {al.icon}
                                <span>{al.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#DBEAFE] flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#DBEAFE] font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Mini Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-20">
          <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xs overflow-hidden">
            <div className="px-4 py-3 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1D4ED8] flex items-center gap-2">
                <Eye className="w-4 h-4" />
                <span>Live Mini Preview (A4)</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Sample #7392
              </span>
            </div>

            <div className="p-3 bg-slate-100 overflow-hidden">
              <div className="mx-auto w-full overflow-x-auto">
                <div
                  className="bg-white origin-top-left"
                  style={{
                    width: '760px',
                    transform: 'scale(0.62)',
                    transformOrigin: 'top left',
                    marginBottom: '-360px',
                  }}
                >
                  <InvoiceSheet invoice={SAMPLE_PREVIEW_INVOICE} settings={draft} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
