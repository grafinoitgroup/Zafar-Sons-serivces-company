export type ScreenId = 'home' | 'sale' | 'purchase' | 'items' | 'inventory' | 'customers';

export interface MedicineItem {
  id: number;
  name: string;
  barcode: string;
  unit: 'Pcs';
  purchaseRate: number;
  saleRate: number;
  stock: number;
  batch: string;
  expiry: string;
}

export interface Customer {
  id: number;
  name: string;
  license: string;
  licenseExpiry: string;
  address: string;
  ntn: string;
  cnic: string;
  phone: string;
}

export interface SaleLineItem {
  itemId: number;
  name: string;
  batch: string;
  expiry: string;
  qty: number;
  rate: number;
  taxes?: number;
  amount: number;
}

export interface SaleInvoice {
  invoiceNo: number;
  date: string;
  dateTime?: string;
  salesmanName?: string;
  salesmanCell?: string;
  customer: Customer;
  lines: SaleLineItem[];
  totalPcs: number;
  grandTotal: number;
}

export interface PurchaseLineItem {
  itemId: number;
  name: string;
  batch: string;
  expiry: string;
  qty: number;
  rate: number;
  total: number;
}

export interface PurchaseRecord {
  purchaseNo: number;
  date: string;
  supplier: string;
  lines: PurchaseLineItem[];
  totalPcs: number;
  grandTotal: number;
}

export type LicenseMode = 'lifetime' | 'subscription' | 'trial' | 'suspended';

export interface ModuleAccessConfig {
  sale: boolean;
  purchase: boolean;
  items: boolean;
  inventory: boolean;
  customers: boolean;
  printPdf: boolean;
  backupRestore: boolean;
}

export interface SoftwareLockConfig {
  isLocked: boolean;
  licenseMode: LicenseMode;
  clientName: string;
  licenseKey: string;
  lockMessage: string;
  contactNumber: string;
  autoLockDate: string;
  trialMaxInvoices: number;
}

export interface PharmacyDatabase {
  version: number;
  items: MedicineItem[];
  customers: Customer[];
  invoices: SaleInvoice[];
  purchases: PurchaseRecord[];
  nextSaleInvoiceNo: number;
  nextPurchaseInvoiceNo: number;
  lockConfig?: SoftwareLockConfig;
  moduleAccess?: ModuleAccessConfig;
}

export interface PrinterInfo {
  name: string;
  displayName?: string;
  description?: string;
  status?: number;
  isDefault?: boolean;
}

export interface PrintInvoiceOptions {
  useSystemDialog?: boolean;
  deviceName?: string;
}

export interface ElectronAPI {
  isElectron: boolean;
  loadDatabase: () => Promise<{ exists: boolean; data: PharmacyDatabase | null; error?: string }>;
  saveDatabase: (data: PharmacyDatabase) => Promise<{ success: boolean; filePath?: string; error?: string }>;
  getPrinters: () => Promise<PrinterInfo[]>;
  printInvoice: (options?: PrintInvoiceOptions) => Promise<{ success: boolean; error?: string }>;
  saveInvoicePdf: (defaultFileName: string) => Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  exportBackup: (jsonString: string, defaultFileName: string) => Promise<{ success: boolean; canceled?: boolean; filePath?: string; error?: string }>;
  importBackup: () => Promise<{ success: boolean; canceled?: boolean; content?: string; filePath?: string; error?: string }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
