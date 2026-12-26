const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('node:path');

if (!app.requestSingleInstanceLock()) app.quit(); // két példány felülírná egymás mentését
let win;
const fullscreen = () => { if (win) win.setFullScreen(!win.isFullScreen()); };
ipcMain.on('fullscreen', fullscreen);
ipcMain.on('quit', () => app.quit()); // az oldal a bezáráskor még elmenti az állást
function open() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 980, minHeight: 640, backgroundColor: '#c9dcef', title: 'Barázda', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.cjs'), additionalArguments: ['--barazda-version=' + app.getVersion()] },
  });
  win.webContents.on('before-input-event', (e, i) => { // F (Macen Fn+F és Ctrl+Cmd+F is): teljes képernyő be és ki, a menüben is
    if (i.type !== 'keyDown' || i.key.toLowerCase() !== 'f' || i.alt || i.meta !== i.control || i.meta && process.platform !== 'darwin') return;
    e.preventDefault(); if (!i.isAutoRepeat) fullscreen();
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, '..', 'web', 'index.html'));
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  const mac = process.platform === 'darwin', about = { role: 'about', label: 'About Barázda' };
  app.setAboutPanelOptions({ applicationName: 'Barázda', applicationVersion: app.getVersion(), version: '', copyright: '© Benedek Sebők' }); // névjegy; a verziószám a package.json-ból jön
  // az alapértelmezett Ctrl+Cmd+F mellé a macOS egy második Full Screen pontot is betenne, ezért itt az F szerepel
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: 'Barázda', submenu: [about, { type: 'separator' }, { role: 'hide', label: 'Hide' }, { type: 'separator' }, { role: 'quit', label: 'Quit' }] }] : []),
    { label: 'View', submenu: [{ role: 'togglefullscreen', label: 'Full Screen', accelerator: 'F' }, ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }]), ...(mac ? [] : [{ type: 'separator' }, { role: 'quit', label: 'Quit' }])] },
    ...(mac ? [] : [{ label: 'Help', submenu: [about] }]),
  ]));
  open(); app.on('activate', () => { if (!win) open(); });
});
app.on('window-all-closed', () => app.quit());
