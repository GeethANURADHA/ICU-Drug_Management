import './polyfill.ts';
import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { 
  initDatabase, 
  closeDatabase, 
  createSchema, 
  seedInitialData, 
  handleDatabaseAction,
  addAuditLog
} from './database.ts';
import { 
  getBackupDirectory, 
  runDailyBackup, 
  backupDatabaseFile, 
  restoreDatabaseFile 
} from './backup.ts';

// ES module support
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

process.env.APP_ROOT = path.join(__dirname, '..');

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron');
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST;

let win: BrowserWindow | null = null;
const dbPath = path.join(app.getPath('userData'), 'icu_drug_management.db');

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC || '', 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    show: false,
  });

  win.maximize();
  win.setMenu(null);

  win.on('ready-to-show', () => {
    win?.show();
  });

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
    win = null;
  }
});

// App initialization sequence
app.whenReady().then(async () => {
  try {
    // 1. Setup local database
    await initDatabase(dbPath);
    await createSchema();
    await seedInitialData();

    // 2. Setup backup directory and run daily backup
    getBackupDirectory();
    await runDailyBackup();
    
    console.log(`SQLite Database successfully loaded at: ${dbPath}`);
  } catch (err) {
    console.error('Fatal database initialization error:', err);
  }

  // 3. Launch UI
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// ---------- Register IPC Event Handlers ----------

// 1. Unified Database Actions (Queries, inserts, updates, transactions)
ipcMain.handle('db-action', async (_, { action, payload }) => {
  try {
    const result = await handleDatabaseAction(action, payload);
    
    // Automatically trigger daily CSV backup update upon any successful drug issue transaction
    if (action === 'drug-issue' && result && result.success) {
      runDailyBackup().catch((err) => {
        console.error('Auto daily backup failed during drug-issue:', err);
      });
    }
    return result;
  } catch (err: any) {
    console.error(`Error executing action ${action}:`, err);
    return { success: false, message: err.message || 'Execution error' };
  }
});

// 2. Fetch Daily Backup Directory Path
ipcMain.handle('db-backup-path', () => {
  try {
    return getBackupDirectory();
  } catch (err: any) {
    return `Error: ${err.message}`;
  }
});

// 3. Manual Database Backup
ipcMain.handle('db-backup-manual', async (_, { username }) => {
  if (!win) return { success: false, message: 'Main window not initialized' };

  const defaultName = `icu_drug_management_backup_${new Date().toISOString().split('T')[0]}.db`;
  const result = await dialog.showSaveDialog(win, {
    title: 'Backup ICU Drug Management Database',
    defaultPath: path.join(app.getPath('desktop'), defaultName),
    filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }]
  });

  if (result.canceled || !result.filePath) {
    return { success: false, message: 'Backup cancelled by user' };
  }

  try {
    await backupDatabaseFile(dbPath, result.filePath);
    await addAuditLog(username, 'Manual Backup', `Database backed up to ${result.filePath}`);
    return { success: true, path: result.filePath };
  } catch (err: any) {
    console.error('Manual backup failed:', err);
    return { success: false, message: err.message || 'File copy operation failed' };
  }
});

// 4. Safe Database Restore
ipcMain.handle('db-restore-manual', async (_, { username }) => {
  if (!win) return { success: false, message: 'Main window not initialized' };

  const result = await dialog.showOpenDialog(win, {
    title: 'Restore ICU Drug Management Database',
    properties: ['openFile'],
    filters: [{ name: 'SQLite Database', extensions: ['db', 'sqlite'] }]
  });

  if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
    return { success: false, message: 'Restore cancelled by user' };
  }

  const sourcePath = result.filePaths[0];

  try {
    // A. Temporarily close existing database connection to release file lock
    await closeDatabase();

    // B. Copy new file and execute schema/data check
    await restoreDatabaseFile(dbPath, sourcePath);

    // C. Re-initialize database connection
    await initDatabase(dbPath);

    await addAuditLog(username, 'Manual Restore', `Database successfully restored from ${sourcePath}`);
    return { success: true, path: sourcePath };
  } catch (err: any) {
    console.error('Manual restore failed, rolling back:', err);
    
    // D. Re-initialize database connection in case of failure to maintain system availability
    try {
      await initDatabase(dbPath);
    } catch (reinitErr) {
      console.error('Database re-initialization failed during rollback:', reinitErr);
    }

    return { success: false, message: err.message || 'Database restore failed or file was invalid.' };
  }
});

// Basic IPC to test connection
ipcMain.handle('ping', () => 'pong');
