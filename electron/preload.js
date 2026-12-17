const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  loadDatabase: () => ipcRenderer.invoke('db:load'),
  saveDatabase: (data) => ipcRenderer.invoke('db:save', data),
  getPrinters: () => ipcRenderer.invoke('get-printers'),
  printInvoice: (options) => ipcRenderer.invoke('print-invoice', options),
  saveInvoicePdf: (defaultFileName) =>
    ipcRenderer.invoke('save-invoice-pdf', defaultFileName),
  exportBackup: (jsonString, defaultFileName) =>
    ipcRenderer.invoke('backup:export', jsonString, defaultFileName),
  importBackup: () => ipcRenderer.invoke('backup:import'),
});
