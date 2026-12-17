import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  DatabaseBackup,
  Download,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  LicenseMode,
  ModuleAccessConfig,
  PharmacyDatabase,
  SoftwareLockConfig,
} from '../types';
import {
  getDefaultLockConfig,
  getDefaultModuleAccess,
  getTodayISO,
  isSoftwareCurrentlyLocked,
  parseBackupJSON,
} from '../storage';

const DEV_EMAIL_DIGEST =
  'c1c69c0117534578223b7b0d9b9b7599b6dd0dc8a879039eb55165ffc8340fd3';
const DEV_PASS_DIGEST =
  '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';

function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const maxWord = Math.pow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += '\x80';
  while ((ascii.length % 64) - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function computeSha256Hex(input: string): Promise<string> {
  if (window.crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(input);
      const buffer = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback to pure JS implementation
    }
  }
  return sha256Fallback(unescape(encodeURIComponent(input)));
}

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = (len: number) =>
    Array.from({ length: len }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join('');
  return `GS-ZSP-${block(4)}-${block(4)}-${block(4)}`;
}

function getRemainingDaysText(expiryDate: string): {
  label: string;
  expired: boolean;
} | null {
  if (!expiryDate) return null;
  const today = new Date(getTodayISO() + 'T00:00:00');
  const exp = new Date(expiryDate + 'T00:00:00');
  const diffMs = exp.getTime() - today.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: `Expired ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} ago`,
      expired: true,
    };
  }
  if (diffDays === 0) {
    return { label: 'Expires today', expired: false };
  }
  return {
    label: `${diffDays} day${diffDays === 1 ? '' : 's'} remaining`,
    expired: false,
  };
}

// ---------------------------------------------------------------------------
// 1. HIDDEN DEVELOPER LOGIN MODAL
// ---------------------------------------------------------------------------
interface DeveloperLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
}

export const DeveloperLoginModal: React.FC<DeveloperLoginModalProps> = ({
  open,
  onClose,
  onAuthenticated,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setEmail('');
    setPassword('');
    setError('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setError('');

    const [emailDigest, passDigest] = await Promise.all([
      computeSha256Hex(email.trim().toLowerCase()),
      computeSha256Hex(password),
    ]);

    setVerifying(false);

    if (emailDigest === DEV_EMAIL_DIGEST && passDigest === DEV_PASS_DIGEST) {
      setEmail('');
      setPassword('');
      setError('');
      onAuthenticated();
    } else {
      setEmail('');
      setPassword('');
      setError('Access Denied');
    }
  };

  return (
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4">
      <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="px-6 py-4 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1D4ED8] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Developer Access</span>
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4" autoComplete="off">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              autoFocus
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 text-center">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-xl border border-[#DBEAFE] text-slate-600 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying}
              className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
            >
              Authenticate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. FULL-SCREEN DEVELOPER CONTROL CENTER
// ---------------------------------------------------------------------------
type DevTabId = 'modules' | 'license' | 'system';

interface DeveloperControlCenterProps {
  db: PharmacyDatabase;
  onUpdateModuleAccess: (nextAccess: ModuleAccessConfig) => void;
  onUpdateLockConfig: (nextConfig: SoftwareLockConfig) => void;
  onRestoreDatabase: (restoredDb: PharmacyDatabase) => void;
  onFactoryReset: () => void;
  onExitDeveloperSession: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

const MODULE_CONTROLS: {
  key: keyof ModuleAccessConfig;
  title: string;
  description: string;
}[] = [
  {
    key: 'sale',
    title: 'Sale Module',
    description: 'Create wholesale invoices, select customers, and manage recent bills.',
  },
  {
    key: 'purchase',
    title: 'Purchase Module',
    description: 'Record stock incoming from M.K.B Pharma and update batch inventory.',
  },
  {
    key: 'items',
    title: 'Add Items Module',
    description: 'Register, edit, and delete medicine catalog records and barcodes.',
  },
  {
    key: 'inventory',
    title: 'Inventory Module',
    description: 'View live medicine stock counts in Pcs and low-stock highlights.',
  },
  {
    key: 'customers',
    title: 'Add Customer Module',
    description: 'Manage wholesale customer companies, licenses, NTN, and CNIC.',
  },
  {
    key: 'printPdf',
    title: 'Print & Save PDF',
    description: 'Allow printing A4 invoices and exporting PDF files.',
  },
  {
    key: 'backupRestore',
    title: 'Backup & Restore',
    description: 'Allow client users to export or restore JSON data backups from header.',
  },
];

const LICENSE_MODES: {
  id: LicenseMode;
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'lifetime',
    title: 'Full Lifetime',
    subtitle: 'Unrestricted permanent license without invoice caps.',
  },
  {
    id: 'subscription',
    title: 'Time-Limited Subscription',
    subtitle: 'Active until the configured License Expiry Date.',
  },
  {
    id: 'trial',
    title: 'Trial (Invoice Limit)',
    subtitle: 'Automatically locks once created invoices reach the trial limit.',
  },
  {
    id: 'suspended',
    title: 'Suspended / Locked',
    subtitle: 'Immediately suspends access to all client modules.',
  },
];

export const DeveloperControlCenter: React.FC<DeveloperControlCenterProps> = ({
  db,
  onUpdateModuleAccess,
  onUpdateLockConfig,
  onRestoreDatabase,
  onFactoryReset,
  onExitDeveloperSession,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<DevTabId>('modules');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lockConfig = db.lockConfig || getDefaultLockConfig();
  const moduleAccess = db.moduleAccess || getDefaultModuleAccess();

  const [licenseMode, setLicenseMode] = useState<LicenseMode>(lockConfig.licenseMode);
  const [clientName, setClientName] = useState(lockConfig.clientName);
  const [licenseKey, setLicenseKey] = useState(lockConfig.licenseKey);
  const [lockMessage, setLockMessage] = useState(lockConfig.lockMessage);
  const [contactNumber, setContactNumber] = useState(lockConfig.contactNumber);
  const [autoLockDate, setAutoLockDate] = useState(lockConfig.autoLockDate);
  const [trialMaxInvoices, setTrialMaxInvoices] = useState(
    String(lockConfig.trialMaxInvoices || 50)
  );

  const [pendingRestore, setPendingRestore] = useState<PharmacyDatabase | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setLicenseMode(lockConfig.licenseMode);
    setClientName(lockConfig.clientName);
    setLicenseKey(lockConfig.licenseKey);
    setLockMessage(lockConfig.lockMessage);
    setContactNumber(lockConfig.contactNumber);
    setAutoLockDate(lockConfig.autoLockDate);
    setTrialMaxInvoices(String(lockConfig.trialMaxInvoices || 50));
  }, [lockConfig]);

  const isLocked = isSoftwareCurrentlyLocked(lockConfig, db.invoices.length);
  const isDateExpired =
    Boolean(lockConfig.autoLockDate) && getTodayISO() > lockConfig.autoLockDate;
  const isTrialLimitHit =
    lockConfig.licenseMode === 'trial' &&
    lockConfig.trialMaxInvoices > 0 &&
    db.invoices.length >= lockConfig.trialMaxInvoices;

  const remainingDays = getRemainingDaysText(autoLockDate);

  const handleToggleModule = (key: keyof ModuleAccessConfig) => {
    const updated = {
      ...moduleAccess,
      [key]: !moduleAccess[key],
    };
    onUpdateModuleAccess(updated);
    onToast(
      `${MODULE_CONTROLS.find((m) => m.key === key)?.title} ${
        updated[key] ? 'enabled' : 'disabled'
      }.`
    );
  };

  const handleSetAllModules = (enabled: boolean) => {
    onUpdateModuleAccess({
      sale: enabled,
      purchase: enabled,
      items: enabled,
      inventory: enabled,
      customers: enabled,
      printPdf: enabled,
      backupRestore: enabled,
    });
    onToast(
      enabled
        ? 'All modules and features enabled.'
        : 'All modules and features restricted.'
    );
  };

  const handleToggleKillSwitch = () => {
    const nextLocked = !isLocked;
    const nextMode: LicenseMode = nextLocked
      ? 'suspended'
      : licenseMode === 'suspended'
        ? 'lifetime'
        : licenseMode;

    setLicenseMode(nextMode);
    if (!nextLocked && isDateExpired) {
      setAutoLockDate('');
    }

    onUpdateLockConfig({
      isLocked: nextLocked,
      licenseMode: nextMode,
      clientName: clientName.trim() || 'Zafar Sons Pharmacy Services',
      licenseKey: licenseKey.trim() || generateLicenseKey(),
      lockMessage:
        lockMessage.trim() ||
        'Software license suspended. Please contact Grafino Studio.',
      contactNumber: contactNumber.trim(),
      autoLockDate: !nextLocked && isDateExpired ? '' : autoLockDate,
      trialMaxInvoices: Math.max(1, Math.floor(Number(trialMaxInvoices) || 50)),
    });

    onToast(
      nextLocked
        ? 'Software locked immediately.'
        : 'Software unlocked successfully.'
    );
  };

  const handleSaveLicenseSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const shouldLock = licenseMode === 'suspended';
    onUpdateLockConfig({
      isLocked: shouldLock,
      licenseMode,
      clientName: clientName.trim() || 'Zafar Sons Pharmacy Services',
      licenseKey: licenseKey.trim() || generateLicenseKey(),
      lockMessage:
        lockMessage.trim() ||
        'Software license suspended. Please contact Grafino Studio.',
      contactNumber: contactNumber.trim(),
      autoLockDate,
      trialMaxInvoices: Math.max(1, Math.floor(Number(trialMaxInvoices) || 50)),
    });
    onToast('License configuration saved.');
  };

  const handleExportBackup = async () => {
    const fileName = `ZafarSons_FullBackup_${getTodayISO()}.json`;
    const jsonString = JSON.stringify(db, null, 2);

    if (window.electronAPI?.isElectron) {
      const res = await window.electronAPI.exportBackup(jsonString, fileName);
      if (res.success) {
        onToast('Full backup saved successfully!');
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

  const licenseStatusLabel = lockConfig.isLocked || lockConfig.licenseMode === 'suspended'
    ? 'Suspended / Locked'
    : isDateExpired
      ? 'Expired Lock'
      : isTrialLimitHit
        ? 'Trial Limit Reached'
        : lockConfig.licenseMode === 'trial'
          ? 'Trial Active'
          : lockConfig.licenseMode === 'subscription'
            ? 'Subscription Active'
            : 'Lifetime Active';

  return (
    <div className="no-print min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Control Center Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#DBEAFE] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] flex items-center justify-center text-white shadow-sm shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="truncate">
              <div className="font-extrabold text-base text-[#0F172A] tracking-tight truncate">
                Grafino Studio &mdash; Developer Control Center
              </div>
              <div className="text-xs text-slate-500 truncate">
                {lockConfig.clientName} &bull; {licenseStatusLabel}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitDeveloperSession}
            className="px-4 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white font-bold text-xs sm:text-sm shadow-sm transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Exit &amp; Lock Developer Session</span>
          </button>
        </div>
      </header>

      {/* Main Layout: Left Sidebar + Content Area */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#DBEAFE] p-3 shadow-xs space-y-1.5">
          <div className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            Control Panels
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('modules')}
            className={`w-full text-left px-3.5 py-3 rounded-xl font-bold text-sm transition flex items-center gap-3 cursor-pointer ${
              activeTab === 'modules'
                ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]'
                : 'text-slate-600 hover:bg-[#F8FAFC]'
            }`}
          >
            <Sliders className="w-4 h-4 shrink-0" />
            <span>Module Control</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('license')}
            className={`w-full text-left px-3.5 py-3 rounded-xl font-bold text-sm transition flex items-center gap-3 cursor-pointer ${
              activeTab === 'license'
                ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]'
                : 'text-slate-600 hover:bg-[#F8FAFC]'
            }`}
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>License Manager</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('system')}
            className={`w-full text-left px-3.5 py-3 rounded-xl font-bold text-sm transition flex items-center gap-3 cursor-pointer ${
              activeTab === 'system'
                ? 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#DBEAFE]'
                : 'text-slate-600 hover:bg-[#F8FAFC]'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" />
            <span>System &amp; Data</span>
          </button>

          {/* Live Status Card in Sidebar */}
          <div className="mt-4 pt-4 border-t border-[#DBEAFE] px-3 pb-2 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Runtime Lock Status
            </div>
            <div
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
                isLocked
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              }`}
            >
              {isLocked ? (
                <Lock className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Unlock className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>{licenseStatusLabel}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Panel */}
        <section className="lg:col-span-9 space-y-6">
          {/* TAB 1: MODULE ACCESS CONTROL */}
          {activeTab === 'modules' && (
            <div className="bg-white rounded-2xl border border-[#DBEAFE] p-6 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DBEAFE]">
                <div>
                  <h2 className="text-xl font-extrabold text-[#0F172A]">
                    Module Access Control
                  </h2>
                  <p className="text-sm text-slate-500 mt-0.5">
                    Enable or restrict individual modules and tools across the desktop app.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSetAllModules(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-xs cursor-pointer"
                  >
                    Enable All
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetAllModules(false)}
                    className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs cursor-pointer"
                  >
                    Restrict All
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#DBEAFE]/70">
                {MODULE_CONTROLS.map((mod) => {
                  const enabled = moduleAccess[mod.key];
                  return (
                    <div
                      key={mod.key}
                      className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-bold text-sm text-[#0F172A] flex items-center gap-2">
                          <span>{mod.title}</span>
                          {!enabled && (
                            <span className="text-[11px] font-bold text-red-600">
                              (Restricted)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {mod.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => handleToggleModule(mod.key)}
                        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                          enabled ? 'bg-[#1D4ED8]' : 'bg-slate-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                            enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: LICENSE MANAGER */}
          {activeTab === 'license' && (
            <div className="space-y-6">
              {/* Master Kill Switch Banner */}
              <div className="bg-white rounded-2xl border border-[#DBEAFE] p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
                    {isLocked ? (
                      <Lock className="w-5 h-5 text-red-600" />
                    ) : (
                      <Unlock className="w-5 h-5 text-emerald-600" />
                    )}
                    <span>Master Software Kill Switch</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Immediately lock or unlock the entire software for the client.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleKillSwitch}
                  className={`px-5 py-3 rounded-xl font-bold text-sm shadow-sm transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                    isLocked
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {isLocked ? (
                    <>
                      <Unlock className="w-4 h-4" />
                      <span>Unlock Software Now</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Lock Software Now</span>
                    </>
                  )}
                </button>
              </div>

              {/* License Mode & Details Form */}
              <form
                onSubmit={handleSaveLicenseSettings}
                className="bg-white rounded-2xl border border-[#DBEAFE] p-6 shadow-xs space-y-6"
              >
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A] mb-3">
                    License Mode
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {LICENSE_MODES.map((m) => {
                      const active = licenseMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setLicenseMode(m.id)}
                          className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? 'bg-[#EFF6FF] border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                              : 'bg-[#F8FAFC] border-[#DBEAFE] hover:bg-white'
                          }`}
                        >
                          <div className="font-bold text-sm text-[#0F172A]">
                            {m.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {m.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Client & Key */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#DBEAFE]">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      Client Name
                    </label>
                    <input
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      License Key
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={licenseKey}
                        onChange={(e) => setLicenseKey(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-mono font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => setLicenseKey(generateLicenseKey())}
                        className="px-3.5 py-2.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Generate Key</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expiry Date + Trial Limit + Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      License Expiry Date
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={autoLockDate}
                        onChange={(e) => setAutoLockDate(e.target.value)}
                        className="flex-1 px-3 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm tabular-nums"
                      />
                      {autoLockDate && (
                        <button
                          type="button"
                          onClick={() => setAutoLockDate('')}
                          className="px-2.5 py-2 rounded-xl border border-[#DBEAFE] text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {remainingDays && (
                      <div
                        className={`text-xs font-bold mt-1.5 ${
                          remainingDays.expired ? 'text-red-600' : 'text-[#1D4ED8]'
                        }`}
                      >
                        {remainingDays.label}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      Trial Max Invoices
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={trialMaxInvoices}
                      onChange={(e) => setTrialMaxInvoices(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm font-bold tabular-nums"
                    />
                    <div className="text-xs text-slate-500 mt-1.5 tabular-nums">
                      Used: {db.invoices.length} / {trialMaxInvoices || 50} invoices
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">
                      Support Contact Number
                    </label>
                    <input
                      type="text"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="e.g., 0300-0000000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm tabular-nums"
                    />
                  </div>
                </div>

                {/* Custom Lock Message */}
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    Custom Lock Screen Message
                  </label>
                  <input
                    type="text"
                    value={lockMessage}
                    onChange={(e) => setLockMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#DBEAFE] bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] text-sm"
                  />
                </div>

                <div className="flex justify-end pt-2 border-t border-[#DBEAFE]">
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:brightness-105 text-white font-bold text-sm shadow-sm cursor-pointer"
                  >
                    Save License Configuration
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 3: SYSTEM & DATA */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              {/* Live Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div className="bg-white rounded-2xl border border-[#DBEAFE] p-4 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">
                    Total Invoices
                  </div>
                  <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
                    {db.invoices.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#DBEAFE] p-4 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">
                    Total Purchases
                  </div>
                  <div className="text-2xl font-extrabold text-[#0F172A] mt-1 tabular-nums">
                    {db.purchases.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#DBEAFE] p-4 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">
                    Total Items
                  </div>
                  <div className="text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
                    {db.items.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#DBEAFE] p-4 shadow-xs">
                  <div className="text-xs font-bold text-slate-500">
                    Total Customers
                  </div>
                  <div className="text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
                    {db.customers.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#DBEAFE] p-4 shadow-xs col-span-2 sm:col-span-1">
                  <div className="text-xs font-bold text-slate-500">
                    License Status
                  </div>
                  <div
                    className={`text-sm font-extrabold mt-2 ${
                      isLocked ? 'text-red-600' : 'text-emerald-600'
                    }`}
                  >
                    {licenseStatusLabel}
                  </div>
                </div>
              </div>

              {/* Backup / Restore / Factory Reset */}
              <div className="bg-white rounded-2xl border border-[#DBEAFE] p-6 shadow-xs space-y-5">
                <div>
                  <h2 className="text-lg font-extrabold text-[#0F172A] flex items-center gap-2">
                    <DatabaseBackup className="w-5 h-5 text-[#1D4ED8]" />
                    <span>Database Backup, Restore &amp; Reset</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Export complete offline records or perform a clean factory reset.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="py-3 px-4 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Full Backup (JSON)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSelectBackupFile}
                    className="py-3 px-4 rounded-xl bg-[#EFF6FF] hover:bg-blue-100 text-[#1D4ED8] border border-[#DBEAFE] font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Restore Backup (JSON)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="py-3 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Factory Reset / Clear All</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>

                {pendingRestore && (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                    <div className="text-xs text-amber-900">
                      <strong>Confirm Restore:</strong> Replace current records with{' '}
                      {pendingRestore.items.length} items,{' '}
                      {pendingRestore.customers.length} customers,{' '}
                      {pendingRestore.invoices.length} invoices, and{' '}
                      {pendingRestore.purchases.length} purchases?
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        className="px-3.5 py-2 rounded-lg bg-white border border-amber-200 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreDatabase(pendingRestore);
                          setPendingRestore(null);
                        }}
                        className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Confirm Restore</span>
                      </button>
                    </div>
                  </div>
                )}

                {confirmReset && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-red-900">
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Factory Reset Confirmation:</strong> This will
                        permanently clear all medicines, customers, sale invoices,
                        and purchase history.
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3.5 py-2 rounded-lg bg-white border border-red-200 text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFactoryReset();
                          setConfirmReset(false);
                        }}
                        className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Yes, Clear All Data
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. FULL-SCREEN SOFTWARE LOCK OVERLAY
// ---------------------------------------------------------------------------
interface SoftwareLockOverlayProps {
  lockConfig: SoftwareLockConfig;
  invoiceCount: number;
}

export const SoftwareLockOverlay: React.FC<SoftwareLockOverlayProps> = ({
  lockConfig,
  invoiceCount,
}) => {
  const isDateExpired =
    Boolean(lockConfig.autoLockDate) && getTodayISO() > lockConfig.autoLockDate;
  const isTrialLimitHit =
    lockConfig.licenseMode === 'trial' &&
    lockConfig.trialMaxInvoices > 0 &&
    invoiceCount >= lockConfig.trialMaxInvoices;

  const reasonLabel = lockConfig.isLocked || lockConfig.licenseMode === 'suspended'
    ? 'License Suspended'
    : isDateExpired
      ? 'Subscription Expired'
      : isTrialLimitHit
        ? `Trial Limit Reached (${invoiceCount}/${lockConfig.trialMaxInvoices} Invoices)`
        : 'Application Locked';

  return (
    <div className="no-print fixed inset-0 bottom-10 z-40 bg-[#F8FAFC]/98 backdrop-blur-sm flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl border border-[#DBEAFE] shadow-xl max-w-md w-full p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div className="text-xs font-extrabold uppercase tracking-wider text-red-600">
          {reasonLabel}
        </div>
        <h2 className="text-xl font-extrabold text-[#0F172A]">
          {lockConfig.clientName || 'Zafar Sons Pharmacy Services'}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lockConfig.lockMessage ||
            'Software license suspended. Please contact Grafino Studio.'}
        </p>
        {lockConfig.contactNumber && (
          <div className="pt-2 text-xs font-bold text-[#1D4ED8] tabular-nums">
            Support Contact: {lockConfig.contactNumber}
          </div>
        )}
      </div>
    </div>
  );
};
