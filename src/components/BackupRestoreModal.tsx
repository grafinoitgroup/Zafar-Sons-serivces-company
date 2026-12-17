import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Upload,
  X,
} from 'lucide-react';
import { PharmacyDatabase } from '../types';
import { getTodayISO, parseBackupJSON } from '../storage';

interface BackupRestoreModalProps {
  open: boolean;
  db: PharmacyDatabase;
  onRestore: (restoredDb: PharmacyDatabase) => void;
  onClose: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export const BackupRestoreModal: React.FC<BackupRestoreModalProps> = ({
  open,
  db,
  onRestore,
  onClose,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingRestore, setPendingRestore] = useState<PharmacyDatabase | null>(null);

  if (!open) return null;

  const handleExportBackup = async () => {
    const fileName = `ZafarSons_Backup_${getTodayISO()}.json`;
    const jsonString = JSON.stringify(db, null, 2);

    if (window.electronAPI?.isElectron) {
      const res = await window.electronAPI.exportBackup(jsonString, fileName);
      if (res.success) {
        onToast('Backup saved successfully!');
      } else if (!res.canceled && res.error) {
        onToast(`Backup failed: ${res.error}`, 'error');
      }
      return;
    }

    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onToast(`Downloaded ${fileName}`);
  };

  const handleSelectBackupFile = async () => {
    if (window.electronAPI?.isElectron) {
      const res = await window.electronAPI.importBackup();
      if (res.canceled) return;
      if (!res.success || !res.content) {
        onToast(res.error || 'Could not read backup file.', 'error');
        return;
      }
      const parsed = parseBackupJSON(res.content);
      if (!parsed) {
        onToast('Invalid backup JSON file format.', 'error');
        return;
      }
      setPendingRestore(parsed);
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBackupJSON(text);
      if (!parsed) {
        onToast('Invalid backup JSON file format.', 'error');
        return;
      }
      setPendingRestore(parsed);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestore(pendingRestore);
    setPendingRestore(null);
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-6 py-4 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1D4ED8] flex items-center gap-2">
            <DatabaseBackup className="w-4 h-4" />
            <span>Backup &amp; Restore Data (JSON)</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              setPendingRestore(null);
              onClose();
            }}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Current Local Data Summary */}
          <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DBEAFE]">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Current Offline Records
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <div className="text-slate-500">Medicines</div>
                <div className="font-extrabold text-[#0F172A] text-base tabular-nums">
                  {db.items.length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Customers</div>
                <div className="font-extrabold text-[#0F172A] text-base tabular-nums">
                  {db.customers.length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Sale Bills</div>
                <div className="font-extrabold text-[#1D4ED8] text-base tabular-nums">
                  {db.invoices.length}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Purchases</div>
                <div className="font-extrabold text-[#1D4ED8] text-base tabular-nums">
                  {db.purchases.length}
                </div>
              </div>
            </div>
          </div>

          {/* 1-Click Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleExportBackup}
              className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Save Backup (.json)</span>
            </button>

            <button
              type="button"
              onClick={handleSelectBackupFile}
              className="py-3 px-4 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Restore from (.json)</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Restore Confirmation Box */}
          {pendingRestore && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm">
                    Ready to restore backup file
                  </div>
                  <p className="mt-0.5 text-amber-800">
                    This will replace your current local records with{' '}
                    <strong>{pendingRestore.items.length} medicines</strong>,{' '}
                    <strong>{pendingRestore.customers.length} customers</strong>,{' '}
                    <strong>{pendingRestore.invoices.length} invoices</strong>, and{' '}
                    <strong>{pendingRestore.purchases.length} purchases</strong>.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmRestore}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirm Restore</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
