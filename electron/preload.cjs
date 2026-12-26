// A játék gombjai ezen át érik el az ablakot: teljes képernyő és verziószám.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('shell', {
  version: (process.argv.find(a => a.startsWith('--barazda-version=')) || '').split('=')[1] || '',
  fullscreen: () => ipcRenderer.send('fullscreen'), quit: () => ipcRenderer.send('quit'),
});
