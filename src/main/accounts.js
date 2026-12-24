// Gestión de cuentas: Microsoft (premium) y offline.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { JsonStore, encrypt, decrypt } = require('./store');
const MS = require('./auth/microsoft');
const { config, isPlaceholder } = require('./config');
const log = require('./logger');

let store, home = null;
function init(userData) {
  store = new JsonStore(path.join(userData, 'accounts.json'), { accounts: [], active: null });
  home = path.dirname(userData); // donde están las carpetas de los demás launchers (Onyx Client, los de marca…)
  for (const a of store.get().accounts) if (a.type !== 'msa' && a.skinKey) shareKey(a.name, a.skinKey);
}

// UUID offline estándar: md5("OfflinePlayer:" + nombre), versión 3
function offlineUuid(name) {
  const h = crypto.createHash('md5').update('OfflinePlayer:' + name).digest();
  h[6] = (h[6] & 0x0f) | 0x30;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.toString('hex');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

function publicView(a) {
  if (!a) return null;
  return {
    id: a.id, type: a.type, name: a.name, uuid: a.uuid,
    skin: a.skin || null, skinVariant: a.skinVariant || 'classic',
    capes: a.capes || [], localSkin: a.localSkin || null
  };
}

function list() {
  const d = store.get();
  return { accounts: d.accounts.map(publicView), active: d.active };
}

function active() {
  const d = store.get();
  return d.accounts.find(a => a.id === d.active) || d.accounts[0] || null;
}

function upsert(acc) {
  const d = store.get();
  const i = d.accounts.findIndex(a => a.id === acc.id);
  if (i >= 0) d.accounts[i] = { ...d.accounts[i], ...acc }; else d.accounts.push(acc);
  d.active = acc.id;
  store.replace(d);
  return publicView(acc);
}

function applyProfile(acc, profile) {
  const skin = (profile.skins || []).find(s => s.state === 'ACTIVE') || (profile.skins || [])[0];
  acc.name = profile.name;
  acc.uuid = formatUuid(profile.id);
  acc.skin = skin ? skin.url : null;
  acc.skinVariant = skin && skin.variant ? skin.variant.toLowerCase() : 'classic';
  acc.capes = (profile.capes || []).map(c => ({ id: c.id, url: c.url, alias: c.alias, active: c.state === 'ACTIVE' }));
}

function formatUuid(id) {
  const x = id.replace(/-/g, '');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

// mode 'browser' (por defecto): navegador del sistema. mode 'window': ventana dentro del launcher.
async function loginMicrosoft(BrowserWindow, parent, { mode = 'browser', openExternal, lang, onCode } = {}) {
  if (isPlaceholder(config.microsoftClientId)) {
    throw new MS.AuthError('no_client', 'Falta el Client ID de Azure en onyx.config.json (mira la GUIA.md, paso 3).');
  }
  const r = mode === 'browser' && openExternal
    ? await MS.browserLogin(openExternal, config.microsoftClientId, { lang, onCode })
    : await MS.interactiveLogin(BrowserWindow, parent, config.microsoftClientId);
  const ms = await MS.exchangeCode(config.microsoftClientId, r.code, r.verifier, r.redirectUri);
  const mc = await MS.minecraftFromMs(ms.access_token);
  const acc = {
    id: 'msa-' + mc.profile.id,
    type: 'msa',
    msRefresh: encrypt(ms.refresh_token),
    mcToken: encrypt(mc.accessToken),
    mcExpires: mc.expiresAt
  };
  applyProfile(acc, mc.profile);
  log.info('Cuenta Microsoft añadida', acc.name);
  return upsert(acc);
}

function addOffline(name) {
  name = String(name || '').trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
    throw new MS.AuthError('bad_name', 'El nombre debe tener 3-16 caracteres: letras, números o _');
  }
  const acc = { id: 'off-' + name.toLowerCase(), type: 'offline', name, uuid: offlineUuid(name) };
  return upsert(acc);
}

// Devuelve la cuenta con un token de Minecraft válido (renovándolo si hace falta).
async function ensureFresh(id) {
  const d = store.get();
  const acc = d.accounts.find(a => a.id === (id || d.active));
  if (!acc) throw new MS.AuthError('no_account', 'No hay ninguna cuenta activa');
  if (acc.type !== 'msa') return { ...acc };
  let token = decrypt(acc.mcToken);
  if (!token || !acc.mcExpires || acc.mcExpires - Date.now() < 10 * 60e3) {
    const refresh = decrypt(acc.msRefresh);
    if (!refresh) throw new MS.AuthError('relogin', 'Vuelve a iniciar sesión con Microsoft');
    const ms = await MS.refreshMs(config.microsoftClientId, refresh);
    const mc = await MS.minecraftFromMs(ms.access_token);
    acc.msRefresh = encrypt(ms.refresh_token || refresh);
    acc.mcToken = encrypt(mc.accessToken);
    acc.mcExpires = mc.expiresAt;
    applyProfile(acc, mc.profile);
    store.replace(d);
    token = mc.accessToken;
  }
  return { ...acc, accessToken: token };
}

async function refreshProfile(id) {
  const acc = await ensureFresh(id);
  if (acc.type !== 'msa') return publicView(acc);
  const profile = await MS.getProfile(acc.accessToken);
  const d = store.get();
  const real = d.accounts.find(a => a.id === acc.id);
  applyProfile(real, profile);
  store.replace(d);
  return publicView(real);
}

function setActive(id) {
  const d = store.get();
  if (d.accounts.find(a => a.id === id)) { d.active = id; store.replace(d); }
  return list();
}

function remove(id) {
  const d = store.get();
  const gone = d.accounts.find(a => a.id === id);
  if (gone && gone.type !== 'msa' && gone.skinKey) shareKey(gone.name, gone.skinKey); // si la vuelve a añadir, sigue siendo suya
  d.accounts = d.accounts.filter(a => a.id !== id);
  if (d.active === id) d.active = d.accounts[0] ? d.accounts[0].id : null;
  store.replace(d);
  return list();
}

function setLocalSkin(id, localSkin) {
  const d = store.get();
  const acc = d.accounts.find(a => a.id === id);
  if (acc) { acc.localSkin = localSkin; store.replace(d); }
  return publicView(acc);
}

// Clave secreta de una cuenta no premium para su skin en los servidores (Onyx Skins).
// Solo la conocen los launchers de este PC: así nadie más puede cambiar la skin de ese nombre.
// Se comparte entre ellos (Onyx Client y los de marca): quien cambia de launcher sigue siendo el mismo jugador.
const KEY_RE = /^[a-f0-9]{48}$/;
const lower = (n) => String(n || '').toLowerCase();
const sharedFile = () => path.join(home, 'onyx-keys.json');
function sharedKeys() {
  try { const j = JSON.parse(fs.readFileSync(sharedFile(), 'utf8')); return j && typeof j.keys === 'object' && j.keys ? j.keys : {}; } catch { return {}; }
}
function shareKey(name, key) {
  if (!home || !KEY_RE.test(key || '')) return;
  try {
    const keys = sharedKeys(), k = lower(name), list = Array.isArray(keys[k]) ? keys[k] : [];
    if (list[0] === key) return;
    keys[k] = [key, ...list.filter(x => x !== key)].slice(0, 8);
    const tmp = sharedFile() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ v: 1, keys })); fs.renameSync(tmp, sharedFile());
  } catch (e) { log.warn('No se pudo compartir la clave de la cuenta:', e.message); }
}
// Las claves de ese nombre que hay en este PC: las compartidas y las que guardó otro launcher (aunque esté desinstalado)
function keysInPc(name) {
  if (!home) return [];
  const k = lower(name), out = [];
  for (const x of sharedKeys()[k] || []) out.push(x);
  let dirs = [];
  try { dirs = fs.readdirSync(home, { withFileTypes: true }).filter(d => d.isDirectory()); } catch { /* nada */ }
  for (const d of dirs) {
    const f = path.join(home, d.name, 'accounts.json');
    try {
      if (!fs.existsSync(f) || fs.statSync(f).size > 5e6) continue;
      const list = JSON.parse(fs.readFileSync(f, 'utf8')).accounts;
      for (const a of Array.isArray(list) ? list : []) if (a && a.type === 'offline' && lower(a.name) === k) out.push(a.skinKey);
    } catch { /* no es de un launcher */ }
  }
  return [...new Set(out)].filter(x => KEY_RE.test(x || ''));
}
function skinKeyOf(id) {
  const d = store.get();
  const acc = d.accounts.find(a => a.id === id);
  if (!acc) return null;
  if (!acc.skinKey) {
    acc.skinKey = (acc.type !== 'msa' && keysInPc(acc.name)[0]) || crypto.randomBytes(24).toString('hex');
    store.replace(d);
    if (acc.type !== 'msa') shareKey(acc.name, acc.skinKey);
  }
  return acc.skinKey;
}
// Prueba con la clave de la cuenta y, si el panel dice que el nombre es de otro, con las demás de este PC
async function withSkinKey(id, run) {
  const own = skinKeyOf(id), acc = getRaw(id);
  try { return await run(own); } catch (e) {
    if (e.code !== 'taken' || !acc || acc.type === 'msa') throw e;
    for (const key of keysInPc(acc.name)) {
      if (key === own) continue;
      try {
        const r = await run(key);
        const d = store.get(), a = d.accounts.find(x => x.id === id);
        if (a) { a.skinKey = key; store.replace(d); }
        shareKey(acc.name, key);
        log.info(`[cuentas] ${acc.name}: se usa la clave que tenía en otro launcher`);
        return r;
      } catch (e2) { if (e2.code !== 'taken') throw e2; }
    }
    throw e;
  }
}
function getRaw(id) { return store.get().accounts.find(a => a.id === id) || null; }

module.exports = { init, list, active, loginMicrosoft, addOffline, ensureFresh, refreshProfile, setActive, remove, setLocalSkin, skinKeyOf, withSkinKey, getRaw, offlineUuid, publicView };
