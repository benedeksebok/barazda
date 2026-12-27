const { app, BrowserWindow, Menu, ipcMain, shell } = require('electron');
const path = require('node:path');

if (!app.requestSingleInstanceLock()) app.quit(); // két példány felülírná egymás mentését
// Teljes képernyőn a macOS rétegei (overlay) miatt a képkockák egy része késve jelent meg, és szaggatott a görgetés; ablakban nem.
if (process.platform === 'darwin') app.commandLine.appendSwitch('disable-mac-overlays');
let win, typing = false, hu = false;
const fullscreen = () => { if (win) win.setFullScreen(!win.isFullScreen()); };
ipcMain.on('fullscreen', fullscreen);
ipcMain.on('typing', (e, on) => { typing = on; if (win) win.webContents.setIgnoreMenuShortcuts(on); });
ipcMain.on('lang', (e, l) => { hu = l === 'hu'; menu(); });
ipcMain.on('quit', () => app.quit()); // az oldal a bezáráskor még elmenti az állást
function open() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 980, minHeight: 640, backgroundColor: '#c9dcef', title: 'Barázda', autoHideMenuBar: true, show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.cjs'), additionalArguments: ['--barazda-version=' + app.getVersion()] },
  });
  win.webContents.on('before-input-event', (e, i) => { // F (Macen Fn+F és Ctrl+Cmd+F is): teljes képernyő be és ki, a menüben is
    if (typing || i.type !== 'keyDown' || i.key.toLowerCase() !== 'f' || i.alt || i.meta !== i.control || i.meta && process.platform !== 'darwin') return;
    e.preventDefault(); if (!i.isAutoRepeat) fullscreen();
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, '..', 'web', 'index.html'));
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
function menu() {
  const mac = process.platform === 'darwin', t = (en, m) => hu ? m : en, about = { role: 'about', label: t('About Barázda', 'A Barázda névjegye') }, quit = { role: 'quit', label: t('Quit', 'Kilépés') };
  // az alapértelmezett Ctrl+Cmd+F mellé a macOS egy második Full Screen pontot is betenne, ezért itt az F szerepel
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ label: 'Barázda', submenu: [about, { type: 'separator' }, { role: 'hide', label: t('Hide', 'Elrejtés') }, { type: 'separator' }, quit] }] : []),
    { label: t('View', 'Nézet'), submenu: [{ role: 'togglefullscreen', label: t('Full Screen', 'Teljes képernyő'), accelerator: 'F' }, ...(app.isPackaged ? [] : [{ role: 'reload' }, { role: 'toggleDevTools' }]), ...(mac ? [] : [{ type: 'separator' }, quit])] },
    ...(mac ? [] : [{ label: t('Help', 'Súgó'), submenu: [about] }]),
  ]));
}
app.whenReady().then(() => {
  app.setAboutPanelOptions({ applicationName: 'Barázda', applicationVersion: app.getVersion(), version: '', copyright: '© Benedek Sebők' }); // névjegy; a verziószám a package.json-ból jön
  menu(); open(); app.on('activate', () => { if (!win) open(); });
});
app.on('window-all-closed', () => app.quit());
