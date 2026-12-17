const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
}

let mainWindow = null;

function getDataFilePath() {
  return path.join(app.getPath('userData'), 'zafar-sons-pharmacy-data.json');
}

function createMainWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'Zafar Sons Pharmacy Services',
    backgroundColor: '#F8FAFC',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  const devUrl = process.env.ELECTRON_DEV_URL;
  if (!app.isPackaged && devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ---------------------------------------------------------------------------
// Offline Local JSON Database Persistence
// ---------------------------------------------------------------------------
ipcMain.handle('db:load', async () => {
  try {
    const filePath = getDataFilePath();
    if (!fs.existsSync(filePath)) {
      return { exists: false, data: null };
    }
    const raw = fs.readFileSync(filePath, 'utf-8');
    return { exists: true, data: JSON.parse(raw) };
  } catch (error) {
    return { exists: false, data: null, error: error.message };
  }
});

ipcMain.handle('db:save', async (_event, payload) => {
  try {
    const filePath = getDataFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempPath = `${filePath}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(payload, null, 2), 'utf-8');
    fs.renameSync(tempPath, filePath);
    return { success: true, filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ---------------------------------------------------------------------------
// Native Printing, Printer Discovery & A4 PDF Export
// ---------------------------------------------------------------------------
ipcMain.handle('get-printers', async (event) => {
  try {
    return await event.sender.getPrintersAsync();
  } catch {
    return [];
  }
});

ipcMain.handle('print-invoice', async (event, options = {}) => {
  return new Promise((resolve) => {
    const useSystemDialog = Boolean(options && options.useSystemDialog);
    const deviceName = options && options.deviceName ? String(options.deviceName) : '';

    const printOptions =
      !useSystemDialog && deviceName
        ? {
            silent: true,
            printBackground: true,
            deviceName,
            pageSize: 'A4',
          }
        : {
            silent: false,
            printBackground: true,
            pageSize: 'A4',
          };

    event.sender.print(printOptions, (success, failureReason) => {
      if (success) {
        resolve({ success: true });
      } else {
        resolve({ success: false, error: failureReason || 'Print canceled' });
      }
    });
  });
});

ipcMain.handle('save-invoice-pdf', async (event, defaultFileName) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  try {
    const safeName = (defaultFileName || 'Invoice.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
    const result = await dialog.showSaveDialog(win, {
      title: 'Save Invoice as PDF',
      defaultPath: path.join(app.getPath('documents'), safeName),
      filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
    });

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true };
    }

    const pdfData = await event.sender.printToPDF({
      pageSize: 'A4',
      printBackground: true,
      margins: {
        top: 0.4,
        bottom: 0.4,
        left: 0.4,
        right: 0.4,
      },
    });

    await fs.promises.writeFile(result.filePath, pdfData);
    return { success: true, filePath: result.filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// ---------------------------------------------------------------------------
// Backup & Restore JSON Dialogs
// ---------------------------------------------------------------------------
ipcMain.handle('backup:export', async (event, jsonString, defaultFileName) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  try {
    const safeName = (defaultFileName || 'ZafarSons_Backup.json').replace(/[^a-zA-Z0-9._-]/g, '_');
    const result = await dialog.showSaveDialog(win, {
      title: 'Save Database Backup (JSON)',
      defaultPath: path.join(app.getPath('documents'), safeName),
      filters: [{ name: 'JSON Backup File', extensions: ['json'] }],
    });

    if (result.canceled || !result.filePath) {
      return { success: false, canceled: true };
    }

    fs.writeFileSync(result.filePath, jsonString, 'utf-8');
    return { success: true, filePath: result.filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('backup:import', async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender) || mainWindow;
  try {
    const result = await dialog.showOpenDialog(win, {
      title: 'Restore Database Backup (JSON)',
      defaultPath: app.getPath('documents'),
      filters: [{ name: 'JSON Backup File', extensions: ['json'] }],
      properties: ['openFile'],
    });

    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { success: false, canceled: true };
    }

    const content = fs.readFileSync(result.filePaths[0], 'utf-8');
    return { success: true, content, filePath: result.filePaths[0] };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
