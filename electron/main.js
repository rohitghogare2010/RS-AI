const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const os = require('os');
const { exec, spawn } = require('child_process');
const fs = require('fs');

let mainWindow;
const isDev = !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    },
    icon: path.join(__dirname, '../public/icon.png'),
    show: false
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// ============================================
// IPC HANDLERS - System Info
// ============================================

ipcMain.handle('system:getInfo', async () => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  
  return {
    platform: os.platform(),
    arch: os.arch(),
    hostname: os.hostname(),
    type: os.type(),
    release: os.release(),
    cpus: os.cpus(),
    totalMemory: totalMem,
    freeMemory: freeMem,
    usedMemory: usedMem,
    uptime: os.uptime()
  };
});

ipcMain.handle('system:getUptime', async () => {
  return os.uptime();
});

ipcMain.handle('system:getMemory', async () => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  return {
    total: totalMem,
    free: freeMem,
    used: totalMem - freeMem,
    usagePercent: Math.round(((totalMem - freeMem) / totalMem) * 100)
  };
});

// ============================================
// IPC HANDLERS - App Launcher
// ============================================

ipcMain.handle('apps:list', async () => {
  return getInstalledApps();
});

ipcMain.handle('apps:launch', async (event, appName) => {
  return launchApp(appName);
});

ipcMain.handle('apps:openUrl', async (event, url) => {
  return shell.openExternal(url);
});

// ============================================
// IPC HANDLERS - File System
// ============================================

ipcMain.handle('fs:readDir', async (event, dirPath) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    return entries.map(entry => ({
      name: entry.name,
      isDirectory: entry.isDirectory(),
      isFile: entry.isFile(),
      path: path.join(dirPath, entry.name)
    }));
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('fs:readFile', async (event, filePath) => {
  try {
    const content = await fs.promises.readFile(filePath, 'utf-8');
    return { content };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('fs:getHomeDir', async () => {
  return os.homedir();
});

ipcMain.handle('fs:getDesktopDir', async () => {
  return path.join(os.homedir(), 'Desktop');
});

ipcMain.handle('fs:getDocumentsDir', async () => {
  return path.join(os.homedir(), 'Documents');
});

ipcMain.handle('fs:getDownloadsDir', async () => {
  return path.join(os.homedir(), 'Downloads');
});

// ============================================
// IPC HANDLERS - Settings
// ============================================

ipcMain.handle('settings:get', async (event, key) => {
  const settingsPath = path.join(app.getPath('userData'), 'settings.json');
  try {
    const data = await fs.promises.readFile(settingsPath, 'utf-8');
    const settings = JSON.parse(data);
    return key ? settings[key] : settings;
  } catch {
    return key ? null : {};
  }
});

ipcMain.handle('settings:set', async (event, key, value) => {
  const settingsPath = path.join(app.getPath('userData'), 'settings.json');
  try {
    let settings = {};
    try {
      const data = await fs.promises.readFile(settingsPath, 'utf-8');
      settings = JSON.parse(data);
    } catch {}
    settings[key] = value;
    await fs.promises.writeFile(settingsPath, JSON.stringify(settings, null, 2));
    return { success: true };
  } catch (error) {
    return { error: error.message };
  }
});

// ============================================
// Helper Functions
// ============================================

function getInstalledApps() {
  return [
    { name: 'Calculator', command: 'calc.exe', icon: '🧮' },
    { name: 'Notepad', command: 'notepad.exe', icon: '📝' },
    { name: 'File Explorer', command: 'explorer.exe', icon: '📁' },
    { name: 'Command Prompt', command: 'cmd.exe', icon: '💻' },
    { name: 'PowerShell', command: 'powershell.exe', icon: '⚡' },
    { name: 'Settings', command: 'ms-settings:', icon: '⚙️' },
    { name: 'Control Panel', command: 'control.exe', icon: '🎛️' },
    { name: 'Task Manager', command: 'taskmgr.exe', icon: '📊' }
  ];
}

function launchApp(appName) {
  return new Promise((resolve) => {
    const commands = {
      'Calculator': 'calc.exe',
      'Notepad': 'notepad.exe',
      'File Explorer': 'explorer.exe',
      'Command Prompt': 'cmd.exe',
      'PowerShell': 'powershell.exe',
      'Settings': 'ms-settings:',
      'Control Panel': 'control.exe',
      'Task Manager': 'taskmgr.exe'
    };

    const command = commands[appName];
    if (!command) {
      resolve({ success: false, error: 'Unknown app' });
      return;
    }

    try {
      if (process.platform === 'win32') {
        exec(`start "" "${command}"`, (error) => {
          if (error) {
            resolve({ success: false, error: error.message });
          } else {
            resolve({ success: true });
          }
        });
      } else {
        spawn(command, [], { shell: true, detached: true });
        resolve({ success: true });
      }
    } catch (error) {
      resolve({ success: false, error: error.message });
    }
  });
}

// ============================================
// Window Controls
// ============================================

ipcMain.on('window:minimize', () => {
  mainWindow?.minimize();
});

ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow?.maximize();
  }
});

ipcMain.on('window:close', () => {
  mainWindow?.close();
});