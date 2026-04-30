const { contextBridge, ipcRenderer } = require('electron');

// Expose safe APIs to the renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // System Info
  getSystemInfo: () => ipcRenderer.invoke('system:getInfo'),
  getUptime: () => ipcRenderer.invoke('system:getUptime'),
  getMemory: () => ipcRenderer.invoke('system:getMemory'),
  
  // Apps
  listApps: () => ipcRenderer.invoke('apps:list'),
  launchApp: (appName) => ipcRenderer.invoke('apps:launch', appName),
  openUrl: (url) => ipcRenderer.invoke('apps:openUrl', url),
  
  // File System
  readDir: (dirPath) => ipcRenderer.invoke('fs:readDir', dirPath),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
  getHomeDir: () => ipcRenderer.invoke('fs:getHomeDir'),
  getDesktopDir: () => ipcRenderer.invoke('fs:getDesktopDir'),
  getDocumentsDir: () => ipcRenderer.invoke('fs:getDocumentsDir'),
  getDownloadsDir: () => ipcRenderer.invoke('fs:getDownloadsDir'),
  
  // Settings
  getSetting: (key) => ipcRenderer.invoke('settings:get', key),
  setSetting: (key, value) => ipcRenderer.invoke('settings:set', key, value),
  
  // Window Controls
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close')
});