// Proceso principal de Onyx Client.
const { app, BrowserWindow, ipcMain, shell, dialog, nativeImage, clipboard, safeStorage } = require('electron');
// OnyxGuard (Windows): la captura moderna de ventanas (WGC) hace que Windows pinte un borde amarillo alrededor
// del juego mientras se le mira. Con estas dos funciones apagadas, Chromium usa la captura clásica, sin borde.
if (process.platform === 'win32') app.commandLine.appendSwitch('disable-features', 'AllowWgcWindowCapturer,AllowWgcScreenCapturer');
const path = require('path');
const fs = require('fs');
const os = require('os');

const { config, gameRoot, isPlaceholder } = require('./config');
const { JsonStore, DEFAULT_SETTINGS } = require('./store');
const log = require('./logger');
require('./net').install({ log }); // «fetch failed» → qué web falló y qué hacer (y un reintento)
const accounts = require('./accounts');
const skins = require('./skins');
const discord = require('./discord');
const presence = require('./presence');
const data = require('./data');
const instances = require('./instances');
const panel = require('./panel');
// Launchers de marca: cada recompilación lleva versión propia (Onyx 1.8.8 → 1.8.8037) para que llegue como
// actualización; al jugador se le enseña la de Onyx («1.8.8»), que es la de las novedades
// (con la X.Y.0 el número queda corto: 1.9.0 → 1.9.31, y también es la 1.9.0)
const shownVersion = () => { const v = app.getVersion(); const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v); return m && config.brand ? `${m[1]}.${m[2]}.${Math.floor(Number(m[3]) / 1000)}` : v; };
const referrals = require('./referrals');
const report = require('./report');

// Un launcher de marca tiene su propia carpeta de ajustes y cuentas
if (config.brand) app.setPath('userData', path.join(app.getPath('appData'), config.appName || `onyx-${config.brand.id}`));
// Onyx Client usa la carpeta de siempre: así nadie pierde cuentas ni ajustes
else app.setPath('userData', path.join(app.getPath('appData'), 'Onyx Client'));
const userData = app.getPath('userData');
const ROOT = gameRoot();
log.init(path.join(userData, 'logs'));
const settingsStore = new JsonStore(path.join(userData, 'settings.json'), DEFAULT_SETTINGS);

// Aceleración por hardware (se aplica al reiniciar)
if (settingsStore.get().hardwareAcceleration === false) app.disableHardwareAcceleration();

if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null;
let gameLogBuffer = [];
let lastCrash = null; // el último cierre con error: su informe (crash-reports/) va en «Enviar informe»
let lastFriendsAddr = null; // dirección de «Jugar con amigos» de esta partida
let lastPlayed = null; // última instancia lanzada (para los informes)

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function createWindow() {
  const isMac = process.platform === 'darwin';
  win = new BrowserWindow({
    width: 1120,
    height: 680,
    minWidth: 960,
    minHeight: 600,
    show: false,
    frame: false,
    titleBarStyle: isMac ? 'hidden' : undefined,
    trafficLightPosition: isMac ? { x: 16, y: 18 } : undefined,
    backgroundColor: '#000000',
    title: config.appName || 'Onyx Client',
    icon: path.join(__dirname, '..', 'renderer', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  });
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { try { require('./capture').destroy(); } catch { /* nada */ } }); // la ventana oculta de OnyxGuard no deja cerrar el launcher
  win.on('maximize', () => send('window:state', { maximized: true }));
  win.on('unmaximize', () => send('window:state', { maximized: false }));
  // Los enlaces externos se abren en el navegador
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });

app.whenReady().then(() => {
  // Red: DNS seguro (que la compañía de internet no cambie la dirección de las webs) y avisos de fallos al panel
  const net = require('./net');
  net.secureDns({ log }).catch(() => {});
  // Fabric y Quilt de reserva desde el panel (en España los días de fútbol se bloquean IPs de Cloudflare)
  { const b = panel.base(); if (b) { const { addMirror } = require('./game/download');
    addMirror('https://meta.fabricmc.net/', `${b}/mirror/fabric-meta/`); addMirror('https://maven.fabricmc.net/', `${b}/mirror/fabric-maven/`);
    addMirror('https://meta.quiltmc.org/', `${b}/mirror/quilt-meta/`); addMirror('https://maven.quiltmc.org/repository/release/', `${b}/mirror/quilt-maven/`); } }
  net.setReporter((info) => { const b = panel.base(); if (!b) return null; return fetch(`${b}/api/l/neterr`, { method: 'POST', onyxNoReport: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...info, version: app.getVersion(), os: process.platform }), signal: AbortSignal.timeout(10000) }); });
  if (process.platform === 'win32') app.setAppUserModelId(config.brand ? `site.onyxclient.brand.${config.brand.id}` : 'com.onyxstudios.client');
  accounts.init(userData);
  skins.init(userData);
  data.init(userData);
  panel.init(userData);
  if (config.brand) brandInfo().catch(() => {}); // pronto: lo último del panel (studio, «solo sus instancias»...)
  instances.init(ROOT);
  // Mods bajo llave: la llave la protege el sistema (Windows/macOS) para que no sirva en otro ordenador
  try {
    if (safeStorage.isEncryptionAvailable()) {
      require('./vault').setProtector({
        protect: (k) => safeStorage.encryptString(k.toString('base64')),
        unprotect: (buf) => Buffer.from(safeStorage.decryptString(buf), 'base64')
      });
    }
  } catch (e) { log.warn('[mods bajo llave] Sin llave del sistema:', e.message); }
  // Lo que se quedó abierto (apagón, el launcher se cerró con el juego…) vuelve bajo llave
  instances.lockLeftovers().catch(e => log.warn('[mods bajo llave]', e.message));
  log.info(`${config.appName || 'Onyx Client'} ${app.getVersion()} en ${os.type()} ${os.release()} ${process.arch}${config.brand ? ` (marca ${config.brand.id})` : ''}`);
  // Un launcher de marca apoya a su studio desde el principio (referido)
  if (config.brand && config.brand.studio && !settingsStore.get().referral) {
    settingsStore.set({ referral: { code: config.brand.studio.toUpperCase(), name: config.brand.studioName || config.appName, studio: config.brand.studio, linkedAt: Date.now(), sent: false, auto: true } });
  }
  createWindow();
  // Lo que cambie en el panel (lista manual, staff, instancias públicas...) aparece solo:
  // cada minuto y cada vez que vuelves a la ventana del launcher
  setInterval(() => kickPanelSync(), 60e3);
  // Uso del launcher (anónimo): un número al azar de esta instalación, versión, sistema e idioma
  const sayHello = () => {
    let s = settingsStore.get();
    if (!/^[a-f0-9]{32}$/.test(s.installId || '')) s = settingsStore.set({ installId: require('crypto').randomBytes(16).toString('hex') });
    panel.hello({ install: s.installId, version: app.getVersion(), platform: process.platform, lang: s.language, brand: config.brand ? config.brand.id : null }).catch(() => {});
  };
  setTimeout(sayHello, 5000);
  setInterval(sayHello, 12 * 3600e3);
  win.on('focus', () => kickPanelSync());
  const st = settingsStore.get();
  presence.init({
    clientId: isPlaceholder(config.discordClientId) ? null : config.discordClientId,
    version: shownVersion(),
    githubRepo: isPlaceholder(config.githubRepo) ? null : config.githubRepo,
    discordInvite: isPlaceholder(config.discordInvite) ? null : config.discordInvite,
    lang: st.language,
    enabled: st.discordPresence !== false,
    log
  });
});

app.on('before-quit', () => presence.shutdown());

app.on('window-all-closed', () => { app.quit(); });

// Cuenta activa para hablar con el panel (el token de Minecraft se pide solo si hace falta)
function panelAccount() {
  const a = accounts.active();
  if (!a) return null;
  return { id: a.id, type: a.type, name: a.name, uuid: a.uuid, skinKey: a.type === 'msa' ? null : accounts.skinKeyOf(a.id), getToken: () => accounts.ensureFresh(a.id).then(x => x.accessToken) };
}

// Onyx Skins: la skin de una cuenta no premium se sube al panel para verse en los servidores
function syncOfflineSkin(id) {
  const raw = id ? accounts.getRaw(id) : null;
  if (!raw || raw.type === 'msa') return Promise.resolve();
  const ls = raw.localSkin && raw.localSkin.data;
  const skin = ls ? { png: ls.replace(/^data:image\/png;base64,/, ''), variant: raw.localSkin.variant === 'slim' ? 'slim' : 'classic' } : null;
  return accounts.withSkinKey(raw.id, key => panel.syncSkin({ id: raw.id, type: raw.type, name: raw.name, skinKey: key }, key, skin))
    .catch(e => log.warn('[skins] No se pudo subir la skin al panel:', e.message));
}

// Trae del panel las instancias nuevas sin hacer esperar a la interfaz
let panelSyncing = null;
// Instancias siempre al día: de una en una, en segundo plano, sin molestar
let bgRunning = false;
async function bgFreshen() {
  if (bgRunning) return;
  const settings = settingsStore.get();
  if (settings.autoUpdateInstances === false) return;
  const ids = instances.staleIds();
  if (!ids.length) return;
  bgRunning = true;
  try {
    const account = await accounts.ensureFresh().catch(() => null);
    for (const id of ids) {
      if (settingsStore.get().autoUpdateInstances === false) break;
      const name = (instances.get(id) || {}).name || id;
      log.info(`[al día] Actualizando ${name} en segundo plano`);
      send('instances:bg', { id, state: 'updating', done: 0, total: 0 });
      let last = 0;
      try {
        const changed = await instances.freshen(id, {
          account, settings,
          progress: (p) => { const t = Date.now(); if (p.total && t - last > 400) { last = t; send('instances:bg', { id, state: 'updating', stage: p.stage, done: p.done, total: p.total }); } }
        });
        send('instances:bg', { id, state: changed ? 'done' : 'idle', list: instances.list() });
      } catch (e) {
        log.warn(`[al día] ${name}: ${e.message}`);
        send('instances:bg', { id, state: 'error' });
      }
    }
  } finally { bgRunning = false; }
}
setInterval(() => bgFreshen().catch(() => {}), 30 * 60e3); // y cada media hora

function kickPanelSync(force = false) {
  if (panelSyncing || !panel.enabled()) return;
  const acc = panelAccount();
  if (!acc) return;
  const prev = instances.list();
  const before = JSON.stringify(prev.map(i => [i.id, i.name, i.state, i.banner, i.icon]));
  panelSyncing = instances.syncPanel(acc, { force })
    .then((list) => {
      if (JSON.stringify(list.map(i => [i.id, i.name, i.state, i.banner, i.icon])) !== before) {
        const removed = prev.filter(p => !list.some(i => i.id === p.id)).map(p => p.name);
        send('instances:changed', { list, removed });
        if (removed.length) checkBrandGone().catch(() => {});
      }
      bgFreshen(); // lo que el studio cambió, se descarga ya en segundo plano
      return sendPendingReferral(acc);
    })
    .catch((e) => log.warn('[panel]', e.message))
    .finally(() => { panelSyncing = null; });
}

// El referido elegido antes de tener cuenta se envía al panel en cuanto la hay
async function sendPendingReferral(acc) {
  const r = settingsStore.get().referral;
  if (!r || r.sent || !r.studio || !acc || !panel.enabled()) return;
  try { await panel.referral(acc, r.studio); settingsStore.set({ referral: { ...r, sent: true } }); }
  catch (e) { if (e.code !== 'offline') settingsStore.set({ referral: { ...r, sent: true } }); }
}

// Launcher de marca: lo que viene dentro del programa + lo último que el studio cambió en el panel
// (colores, logo, fondo y enlaces se actualizan sin tener que reinstalar)
let brandLive = null;
async function brandInfo() {
  const b = config.brand;
  const file = path.join(userData, 'brand-live.json');
  if (!brandLive) { try { brandLive = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { brandLive = {}; } }
  if (panel.enabled() && !brandLive._fresh) {
    const r = await Promise.race([panel.publicGet(`brands/${b.id}`), new Promise(res => setTimeout(() => res(null), 4000))]);
    // El studio se borró: se recuerda (también sin internet) hasta que el panel diga lo contrario
    if (r && r.gone) { brandLive = { ...brandLive, gone: { name: String(r.gone.name || ''), studio: String(r.gone.studio || '') } }; try { fs.writeFileSync(file, JSON.stringify(brandLive)); } catch { /* nada */ } }
    if (r && r.brand) { brandLive = { ...r.brand, _fresh: true }; try { fs.writeFileSync(file, JSON.stringify(r.brand)); } catch { /* nada */ } }
  }
  const L = brandLive || {};
  const pick = (k) => (L[k] !== undefined && L[k] !== null && L[k] !== '' ? L[k] : b[k]);
  const studio = L.studio || b.studio || null, onlyStudio = pick('onlyStudio') !== false;
  instances.setBrand({ studio, onlyStudio });
  return {
    id: b.id, name: config.appName, studio, studioName: pick('studioName'),
    accent: pick('accent'), accent2: pick('accent2'), tagline: pick('tagline') || '',
    logo: (/^https:/.test(L.logo || '') ? L.logo : b.logo) || null,
    background: (/^https:/.test(L.background || '') ? L.background : b.background) || null,
    discord: pick('discord'), web: pick('web'), store: pick('store'),
    onlyStudio, gone: L.gone || null
  };
}
// Con el launcher abierto: ¿sigue existiendo el studio? (cada 10 min y si desaparece una instancia)
async function checkBrandGone() {
  if (!config.brand || (brandLive && brandLive.gone)) return;
  if (brandLive) brandLive._fresh = false;
  const b = await brandInfo();
  if (b.gone) send('brand:gone', b.gone);
}
if (config.brand) setInterval(() => checkBrandGone().catch(() => {}), 10 * 60e3);

// ---------- utilidades IPC ----------
function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (e) {
      log.error(`[${channel}]`, e);
      return { ok: false, error: e.message || String(e), code: e.code, vars: e.vars, removed: !!e.removed };
    }
  });
}

// ---------- ventana / app ----------
handle('win:minimize', () => win.minimize());
handle('win:maximize', () => (win.isMaximized() ? win.unmaximize() : win.maximize()));
handle('win:close', () => win.close());
handle('app:quit', () => app.quit());
handle('app:info', async () => ({
  name: config.appName || 'Onyx Client',
  studio: config.studioName || 'Onyx Studios',
  brand: config.brand ? await brandInfo() : null,
  version: shownVersion(),
  core: '1.0.0',
  build: new Date().getFullYear(),
  platform: process.platform,
  arch: process.arch,
  totalMemMb: Math.floor(os.totalmem() / 1048576),
  discordInvite: isPlaceholder(config.discordInvite) ? null : config.discordInvite,
  githubRepo: isPlaceholder(config.githubRepo) ? null : config.githubRepo,
  dataConnected: !!data.baseUrl(),
  msConfigured: !isPlaceholder(config.microsoftClientId),
  discordConfigured: !isPlaceholder(config.discordClientId),
  packaged: app.isPackaged
}));
handle('app:openExternal', (url) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); });
// Protección de mods: el launcher NUNCA abre la carpeta del juego ni la de una instancia.
// Solo se puede abrir la de registros del launcher (para mandar un fallo).
handle('app:openPath', (kind) => {
  if (kind !== 'logs') throw new Error('Esta carpeta está protegida');
  const p = path.join(userData, 'logs');
  fs.mkdirSync(p, { recursive: true });
  return shell.openPath(p);
});
// Donde el launcher guarda imágenes. La carpeta del nombre antiguo se renombra sola (con todo lo que tenga dentro)
function picturesDir() {
  const dir = path.join(app.getPath('pictures'), 'Onyx Client'), old = path.join(app.getPath('pictures'), 'Kopi Client');
  try { if (!config.brand && !fs.existsSync(dir) && fs.existsSync(old)) fs.renameSync(old, dir); } catch { /* en uso: se crea la nueva */ }
  return dir;
}
// Solo las imágenes que guarda el launcher (Imágenes/Onyx Client), nunca archivos de las instancias
handle('app:showItem', (p) => {
  const dir = picturesDir();
  const full = path.resolve(String(p || ''));
  if (!full.startsWith(dir + path.sep)) throw new Error('Esta carpeta está protegida');
  shell.showItemInFolder(full);
});
handle('app:relaunch', () => { app.relaunch(); app.exit(0); });
handle('app:clearCache', async () => {
  await win.webContents.session.clearCache();
  fs.rmSync(path.join(userData, 'cache'), { recursive: true, force: true });
  return true;
});

// ---------- ajustes ----------
handle('settings:get', () => settingsStore.get());
handle('settings:set', (patch) => {
  const s = settingsStore.set(patch);
  presence.configure({ lang: s.language, enabled: s.discordPresence !== false });
  return s;
});

// ---------- actualizaciones ----------
const updater = require('./updater');
handle('updater:check', () => updater.check({ channel: settingsStore.get().updateChannel, send, log }));
handle('updater:install', () => updater.install({ log }));
handle('updater:page', () => (config.brand ? `${config.panelUrl || 'https://panel.onyxclient.site'}/l/${config.brand.id}` : 'https://onyxclient.site/download.html'));

// ---------- cuentas ----------
handle('accounts:list', () => accounts.list());
handle('accounts:loginMicrosoft', (mode) => accounts.loginMicrosoft(BrowserWindow, win, {
  mode: mode === 'window' ? 'window' : 'browser',
  openExternal: (url) => shell.openExternal(url),
  lang: settingsStore.get().language,
  // Al volver del navegador, traer el launcher al frente
  onCode: () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } }
}).then((r) => { setTimeout(() => kickPanelSync(true), 300); return r; }));
handle('accounts:cancelLogin', () => require('./auth/microsoft').cancelBrowserLogin());
handle('accounts:reopenLogin', () => require('./auth/microsoft').reopenBrowserLogin());
handle('accounts:addOffline', async (name) => { const r = await accounts.addOffline(name); setTimeout(() => kickPanelSync(true), 300); return r; });
handle('accounts:setActive', async (id) => { const r = await accounts.setActive(id); setTimeout(() => kickPanelSync(true), 300); return r; });
handle('accounts:remove', (id) => accounts.remove(id));
handle('accounts:refresh', (id) => accounts.refreshProfile(id));

// ---------- discord ----------
// Abre la vinculación de Discord: en el navegador normal o, si Chrome avisa de «Sitio peligroso», en una ventana
// del launcher (que no usa esa lista de Google). La ventana se cierra sola al terminar.
let dcWin = null;
function openDiscordLink(url, inApp) {
  if (!inApp) return shell.openExternal(url);
  if (dcWin && !dcWin.isDestroyed()) { dcWin.loadURL(url); return dcWin.focus(); }
  dcWin = new BrowserWindow({
    width: 520, height: 800, parent: win || undefined, autoHideMenuBar: true, title: 'Discord', backgroundColor: '#1e1f22',
    webPreferences: { partition: 'persist:discord-link', sandbox: true, contextIsolation: true, nodeIntegration: false }
  });
  dcWin.webContents.setWindowOpenHandler(({ url: u }) => { if (/^https:/.test(u)) shell.openExternal(u); return { action: 'deny' }; });
  dcWin.webContents.on('did-finish-load', () => {
    const u = dcWin && !dcWin.isDestroyed() ? dcWin.webContents.getURL() : '';
    const b = panel.base();
    if (b && u.startsWith(b + '/auth/callback')) setTimeout(() => { if (dcWin && !dcWin.isDestroyed()) dcWin.close(); }, 1600);
  });
  dcWin.on('closed', () => { dcWin = null; });
  dcWin.loadURL(url);
}
// Se vincula en el navegador normal del jugador (donde ya tiene Discord abierto) a través del panel:
// la misma vinculación sirve para el estado de Discord y para las instancias con rol de Discord.
handle('discord:link', async (opts) => {
  const inApp = !!(opts && opts.inApp);
  const acc = panelAccount();
  if (!acc || !panel.enabled()) { // sin panel: la ventana de antes
    const d = await discord.link(BrowserWindow, win);
    settingsStore.set({ discord: d });
    return d;
  }
  const before = await panel.discordStatus(acc).catch(() => ({}));
  const r = await panel.discordLink(acc);
  if (!r || !/^https:\/\//.test(r.url)) throw new Error('El panel de Onyx no respondió bien. Inténtalo más tarde.');
  openDiscordLink(r.url, inApp);
  const t0 = Date.now();
  while (Date.now() - t0 < 4 * 60e3) {
    await new Promise(ok => setTimeout(ok, 2000));
    const st = await panel.discordStatus(acc).catch(() => null);
    if (st && st.linked && (st.at !== before.at || st.id !== before.id)) {
      const d = { id: st.id, username: st.name, globalName: st.name, avatar: st.avatar || null, linkedAt: Date.now() };
      settingsStore.set({ discord: d });
      return d;
    }
  }
  throw new Error('No terminaste de vincular Discord en el navegador. Inténtalo otra vez.');
});
handle('discord:unlink', () => { settingsStore.set({ discord: null }); return true; });
// La interfaz avisa de la sección en la que estás (para el estado de Discord)
handle('discord:presence', (section, id) => {
  const inst = id ? instances.get(id) : null;
  presence.menu(String(section || 'home'), inst ? inst.name : undefined);
});

// ---------- skins ----------
handle('skins:library', () => skins.libraryList());
handle('skins:libraryAdd', (entry) => skins.libraryAdd(entry));
handle('skins:libraryRemove', (id) => skins.libraryRemove(id));
handle('skins:lookup', (name) => skins.lookupPlayer(name));
handle('skins:dataUrl', (url) => skins.toDataUrl(url));
handle('skins:pickFile', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elige tu skin', filters: [{ name: 'PNG', extensions: ['png'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  const buf = fs.readFileSync(r.filePaths[0]);
  skins.validateSkin(buf);
  return { name: path.basename(r.filePaths[0], '.png'), data: 'data:image/png;base64,' + buf.toString('base64') };
});
handle('skins:validate', (dataUrl) => {
  skins.validateSkin(Buffer.from(String(dataUrl).replace(/^data:image\/png;base64,/, ''), 'base64'));
  return true;
});
// Aplica una skin: { data (data URL) | url, variant }
handle('skins:apply', async ({ data: dataUrl, url, variant }) => {
  const acc = await accounts.ensureFresh();
  if (acc.type !== 'msa') {
    // Cuentas offline: la skin solo se ve en el launcher.
    const local = dataUrl || (url ? await skins.toDataUrl(url) : null);
    const view = accounts.setLocalSkin(acc.id, local ? { data: local, variant } : null);
    syncOfflineSkin(acc.id); // y en los servidores con Onyx Skins
    return view;
  }
  if (dataUrl) await skins.uploadSkin(acc.accessToken, Buffer.from(dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64'), variant);
  else if (url) await skins.setSkinFromUrl(acc.accessToken, url, variant);
  else {
    // Solo cambiar el modelo (clásico/slim) de la skin actual
    await skins.setSkinFromUrl(acc.accessToken, acc.skin, variant);
  }
  return accounts.refreshProfile(acc.id);
});
handle('skins:setCape', async (capeId) => {
  const acc = await accounts.ensureFresh();
  if (acc.type !== 'msa') throw new Error('Las capas necesitan una cuenta de Microsoft');
  await skins.setCape(acc.accessToken, capeId);
  return accounts.refreshProfile(acc.id);
});
// Capas de Onyx (regaladas desde el panel): cuáles tiene la cuenta activa y cuál lleva puesta
handle('capes:mine', async () => {
  const acc = panelAccount();
  if (!acc || !panel.enabled()) return { owned: [], worn: null };
  return panel.onyxCapes(acc);
});
handle('capes:wear', async (id) => {
  const acc = panelAccount();
  if (!acc) throw new Error('Inicia sesión para continuar');
  return accounts.withSkinKey(acc.id, key => panel.wearOnyxCape(acc, key, id));
});
// Marcos y fondos de perfil: cuáles tiene la cuenta activa y cuáles lleva puestos
handle('looks:get', async () => {
  const acc = panelAccount();
  if (!acc || !panel.enabled()) return { owned: { frame: ['none', 'silver'], bg: ['none', 'night'] }, worn: { frame: null, bg: null } };
  return panel.looks(acc);
});
handle('looks:wear', async (look) => {
  const acc = panelAccount();
  if (!acc) throw new Error('Inicia sesión para continuar');
  const pick = {};
  for (const k of ['frame', 'bg']) if (look && k in look) pick[k] = look[k] == null ? null : String(look[k]).slice(0, 40);
  return accounts.withSkinKey(acc.id, key => panel.wearLook(acc, key, pick));
});
// Ruleta diaria (tz: minutos respecto a UTC del jugador, para saber cuándo empieza su día)
const tzNow = () => -new Date().getTimezoneOffset();
handle('spin:get', async () => {
  const acc = panelAccount();
  if (!acc || !panel.enabled()) return null;
  return panel.spinState(acc, tzNow());
});
handle('spin:go', async () => {
  const acc = panelAccount();
  if (!acc) throw new Error('Inicia sesión para continuar');
  return accounts.withSkinKey(acc.id, key => panel.spinGo(acc, key, tzNow()));
});
// Discord vinculado: para instancias que piden un rol de Discord (eventos)
handle('dcrole:get', async () => {
  const acc = panelAccount();
  if (!acc || !panel.enabled()) return { linked: false };
  const st = await panel.discordStatus(acc);
  // Vinculado para el rol: también sirve para el estado de Discord de Ajustes
  if (st && st.linked && !settingsStore.get().discord) settingsStore.set({ discord: { id: st.id, username: st.name, globalName: st.name, avatar: st.avatar || null, linkedAt: Date.now() } });
  return st;
});
handle('dcrole:link', async (opts) => {
  const acc = panelAccount();
  if (!acc) throw new Error('Inicia sesión para continuar');
  const r = await panel.discordLink(acc);
  if (r && /^https:\/\//.test(r.url)) openDiscordLink(r.url, !!(opts && opts.inApp));
  return { ok: true };
});
handle('dcrole:unlink', async () => {
  const acc = panelAccount();
  if (!acc) throw new Error('Inicia sesión para continuar');
  return panel.discordUnlink(acc);
});
// Directos: los canales del jugador (Twitch, TikTok, Kick) y quién está emitiendo una instancia
const streamAcc = () => { const a = panelAccount(); if (!a || !panel.enabled()) throw new Error('Inicia sesión para continuar'); return a; };
handle('streams:channels', async () => { const a = panelAccount(); return a && panel.enabled() ? panel.streamChannels(a) : { channels: { twitch: '', tiktok: '', kick: '' }, manual: [] }; });
handle('streams:save', async (ch) => panel.saveChannels(streamAcc(), ch || {}));
handle('streams:markLive', async (platform, on) => panel.markLive(streamAcc(), platform, on));
handle('streams:live', async (id) => { const a = panelAccount(); return a && panel.enabled() ? panel.liveOf(a, id).catch(() => []) : []; });
// Perfil público en la web
handle('profile:public', async () => { const a = panelAccount(); return a && panel.enabled() ? panel.publicProfile(a) : null; });
handle('profile:setPublic', async (on) => panel.setPublicProfile(streamAcc(), on));
// Insignias
handle('badges:list', async () => { const a = panelAccount(); return a && panel.enabled() ? panel.badges(a) : null; });
handle('badges:showcase', async (ids) => panel.setShowcase(streamAcc(), Array.isArray(ids) ? ids.slice(0, 3) : []));
// Perfil: la tarjeta como imagen (se guarda en Imágenes/Onyx Client y, si se pide, se copia)
handle('profile:card', async (rect, copy) => {
  const img = await win.webContents.capturePage({ x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) });
  if (copy) { clipboard.writeImage(img); return null; }
  const dir = picturesDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `perfil-${Date.now()}.png`);
  fs.writeFileSync(file, img.toPNG());
  shell.showItemInFolder(file);
  return file;
});
handle('skins:screenshot', async (rect) => {
  const img = await win.webContents.capturePage(rect ? {
    x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height)
  } : undefined);
  const dir = picturesDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `skin-${Date.now()}.png`);
  fs.writeFileSync(file, img.toPNG());
  shell.showItemInFolder(file);
  return file;
});

// ---------- datos (repo de GitHub) ----------
handle('data:get', async (name) => {
  if (!/^[a-z0-9_-]+\.json$/i.test(name)) throw new Error('Nombre no válido');
  if (name === 'notifications.json') return notifications();
  return data.getJson(name, { fallback: null });
});

// Avisos de la campana: los del panel (de Onyx y de los studios de tus instancias) + los de onyx-data
async function notifications() {
  const base = await data.getJson('notifications.json', { fallback: [] }).catch(() => []);
  const list = Array.isArray(base) ? base : (base && base.items) || [];
  if (!panel.enabled()) return list;
  const studios = [...new Set(instances.list().map(i => i.studio && i.studio.id).filter(Boolean))];
  const r = await panel.publicGet('notices' + (studios.length ? '?studios=' + encodeURIComponent(studios.join(',')) : ''));
  const fromPanel = r && Array.isArray(r.notices) ? r.notices : [];
  return [...fromPanel, ...list];
}
handle('data:terms', async (lang) => {
  const local = (l) => { try { return fs.readFileSync(path.join(__dirname, '..', 'renderer', 'terms', `${l}.md`), 'utf8'); } catch { return null; } };
  const remote = await data.getText(`terms/${lang}.md`, '') || await data.getText('terms/es.md', '');
  return remote || local(lang) || local('es') || '';
});

// ---------- instancias ----------
handle('instances:list', () => { kickPanelSync(); return instances.list(); });
handle('instances:sync', () => { kickPanelSync(true); return true; });
handle('instances:get', (id) => instances.get(id));
handle('instances:redeem', (code) => instances.redeem(code, panelAccount()));
handle('instances:remove', (id, del) => instances.remove(id, del));
handle('instances:setMemory', (id, mb) => instances.setMemory(id, mb));
handle('instances:seenNews', (id) => instances.seenNews(id));
handle('instances:setPerfMode', (id, on) => instances.setPerfMode(id, on));
handle('instances:setFriendsMode', (id, on) => instances.setFriendsMode(id, on));
handle('instances:stop', (id) => instances.stop(id));
handle('instances:status', (id) => instances.serverStatus(id));
handle('instances:wipe', (id) => instances.wipe(id));
handle('instances:update', (id) => instances.update(id, {
  settings: settingsStore.get(),
  account: panelAccount(),
  progress: (p) => send('instances:progress', { id, ...p, updating: true })
}).finally(() => send('instances:progress', { id, stage: 'exited', updating: true })));
handle('instances:importPack', async (id) => {
  const r = await dialog.showOpenDialog(win, { title: 'Instalar desde .onyxpack', filters: [{ name: 'Onyx Pack', extensions: ['onyxpack', 'zip'] }], properties: ['openFile'] });
  if (r.canceled || !r.filePaths[0]) return null;
  return instances.importPack(id, r.filePaths[0]);
});
handle('instances:play', async (id, opts) => {
  const settings = settingsStore.get();
  const account = await accounts.ensureFresh();
  syncOfflineSkin(account.id); // la skin no premium, lista para los servidores con Onyx Skins
  gameLogBuffer = [];
  lastFriendsAddr = null;
  lastPlayed = id;
  playStartedAt = Date.now();
  presence.launching(instances.get(id));
  let v;
  try {
    v = await instances.play(id, {
      account, settings, launcherVersion: app.getVersion(),
      join: opts && opts.join,
      progress: (p) => send('instances:progress', { id, ...p }),
      onLog: (text) => {
        // Jugar con amigos: el mundo se abrió por internet → la dirección para tus amigos
        const addr = require('./friends').addressIn(text);
        if (addr && addr !== lastFriendsAddr) {
          lastFriendsAddr = addr;
          try { clipboard.writeText(addr); } catch { /* nada */ }
          send('instances:friends', { id, address: addr });
          log.info(`[amigos] Mundo abierto: ${addr}`);
        }
        gameLogBuffer.push(text);
        if (gameLogBuffer.length > 2000) gameLogBuffer.splice(0, gameLogBuffer.length - 2000);
        send('game:log', text);
      },
      onStart: () => {
        send('instances:progress', { id, stage: 'running' });
        presence.playing(instances.get(id));
        const after = settings.afterLaunch;
        if (after === 'minimize') win.minimize();
        else if (after === 'hide') win.hide();
        else if (after === 'close') setTimeout(() => app.quit(), 1500);
      },
      onExit: (code, info) => {
        info = info || {};
        // Arreglo de cierres: si el juego se cerró con un error, qué pasó y qué hacer
        let crash = null;
        try {
          crash = require('./crash').diagnose({
            code, log: gameLogBuffer.join(''), gameDir: info.gameDir, startedAt: playStartedAt,
            memoryMb: info.memoryMb, totalMemMb: Math.round(require('os').totalmem() / 1048576),
            customJava: !!settings.javaPath, jvmArgs: settings.jvmArgs, perfMode: info.perfMode, stopped: info.stopped, kicked: info.kicked
          });
          if (crash) { log.warn(`[cierre] ${id}: ${crash.kind} ${JSON.stringify(crash.vars)}`); lastCrash = { file: crash.file, at: Date.now() }; }
        } catch (e) { log.warn('[cierre] No se pudo revisar el cierre:', e.message); }
        // Rendimiento: el resumen de la partida, para el panel del studio
        if (info.perf && info.play) {
          try {
            const p = info.perf.finish({ crash });
            log.info(`[rendimiento] ${id}: carga ${p.loadMs ? Math.round(p.loadMs / 1000) + ' s' : '?'}, memoria ${p.memPeakMb || '?'} MB de ${p.memAllocMb} MB, PC ${p.ramMb} MB`);
            panel.sendPerf(account, info.play, p).catch(e => log.warn('[rendimiento] No se pudo enviar:', e.message));
          } catch (e) { log.warn('[rendimiento]', e.message); }
        }
        if (lastFriendsAddr) { lastFriendsAddr = null; send('instances:friends', { id, address: null }); }
        send('instances:progress', { id, stage: 'exited', code, kicked: !!info.kicked, kickWhy: info.kickWhy || null, crash });
        presence.stopped();
        if (win && !win.isVisible()) win.show();
        log.info(`Instancia ${id} cerrada con código ${code}`);
      }
    });
  } catch (e) {
    presence.stopped();
    throw e;
  }
  return v;
});
handle('game:log', () => gameLogBuffer.join(''));
let playStartedAt = 0;
// Arreglo de cierres: cambiar los ajustes que dieron problemas
handle('crash:fix', (id, fix) => {
  fix = fix || {};
  if (fix.type === 'java' || fix.type === 'jvmargs') {
    settingsStore.set(fix.type === 'java' ? { javaPath: '' } : { jvmArgs: '' }); // Java automático / sin argumentos raros
    return true;
  }
  return false;
});

// ---------- galería ----------
handle('gallery:list', () => instances.screenshots().map(s => ({ ...s, url: 'file://' + s.path.replace(/\\/g, '/') })));
handle('gallery:delete', (p) => {
  const shots = instances.screenshots().map(s => s.path);
  if (!shots.includes(p)) throw new Error('Archivo no permitido');
  fs.unlinkSync(p);
  return true;
});
const isShot = (p) => instances.screenshots().some(s => s.path === p);
// Abre la captura con el visor de fotos (solo capturas: nunca otros archivos de la instancia)
handle('gallery:open', (p) => { if (!isShot(p)) throw new Error('Archivo no permitido'); return shell.openPath(p); });
handle('gallery:copy', (p) => { if (!isShot(p)) throw new Error('Archivo no permitido'); clipboard.writeImage(nativeImage.createFromPath(p)); return true; });

// ---------- reportes de jugadores ----------
// Las capturas F2 recientes de esa instancia (para elegir una como prueba)
handle('preport:shots', (id) => {
  const dir = path.join('instances', String(id || ''), 'screenshots');
  return instances.screenshots().filter(s => s.path.includes(path.sep + dir + path.sep) && s.time > Date.now() - 3 * 864e5).slice(0, 8)
    .map(s => ({ path: s.path, name: s.name, time: s.time, url: 'file://' + s.path.replace(/\\/g, '/') }));
});
handle('preport:online', async (id) => { const a = panelAccount(); return a && panel.enabled() ? panel.onlineIn(a, id).catch(() => []) : []; });
handle('preport:send', async (r) => {
  const acc = streamAcc();
  const body = { instance: String(r && r.instance || ''), target: String(r && r.target || '').trim(), reason: r && r.reason, text: String(r && r.text || '').slice(0, 500) };
  // la imagen: una captura F2 de esa instancia o una del juego ahora mismo
  let jpeg = null;
  if (r && r.shot === 'now') jpeg = await instances.captureNow(body.instance).catch(() => null);
  else if (r && r.shot && isShot(r.shot) && r.shot.includes(path.sep + path.join('instances', body.instance, 'screenshots') + path.sep)) {
    let img = nativeImage.createFromPath(r.shot);
    if (!img.isEmpty()) {
      if (img.getSize().width > 1600) img = img.resize({ width: 1600, quality: 'good' });
      for (const q of [85, 72, 60, 45]) { jpeg = img.toJPEG(q); if (jpeg.length <= 1.4 * 1024 * 1024) break; }
    }
  }
  const res = await panel.preport(acc, body);
  let shot = false;
  if (jpeg && jpeg.length <= 1.5 * 1024 * 1024) { try { await panel.preportShot(acc, res.id, jpeg); shot = true; } catch (e) { log.warn('[reportes] La captura no se subió:', e.message); } }
  return { ok: true, id: res.id, shot };
});

// ---------- referidos ----------
handle('referrals:ranking', (period) => referrals.ranking(period));
handle('referrals:link', async (code) => {
  if (settingsStore.get().referral) throw new Error('Ya apoyas a un estudio');
  const acc = panelAccount();
  const r = await referrals.link(code, acc);
  settingsStore.set({ referral: r });
  return r;
});

// ---------- informes ----------
handle('report:send', async (message) => {
  let screenshot = null;
  // JPEG: pesa mucho menos que PNG y cabe de sobra en Discord
  try { screenshot = (await win.webContents.capturePage()).toJPEG(85); } catch { /* nada */ }
  const acc = accounts.active();
  const playing = lastPlayed ? (instances.get(lastPlayed) || {}).name : null;
  const status = report.statusInfo(app, acc, instances.list().length, playing);
  const pacc = panel.enabled() ? panelAccount() : null;
  const toPanel = pacc ? (data) => panel.sendReport(pacc, data) : null;
  // El informe de error de Minecraft, si el juego se cerró hace poco (dice la causa de verdad)
  let crashReport = '';
  if (lastCrash && lastCrash.file && Date.now() - lastCrash.at < 60 * 60e3) {
    try { crashReport = fs.readFileSync(lastCrash.file, 'utf8').slice(0, 30000); } catch { /* nada */ }
  }
  const gameLog = require('./crash').plainLog(gameLogBuffer.join('')).slice(-20000);
  return report.send({ message, screenshot, status, gameLog, crashReport, toPanel }, path.join(userData, 'reports'))
    .then((r) => { if (!r.sent && r.dir) shell.openPath(r.dir); return r; });
});

// Icono de la app para notificaciones (si existe)
try { nativeImage.createFromPath(path.join(__dirname, '..', 'renderer', 'assets', 'icon.png')); } catch { /* nada */ }
