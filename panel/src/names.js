// De quién es un nombre no premium.
// Cada launcher guarda una clave secreta por cuenta; el panel solo conoce su huella. Sin esa clave nadie puede
// cambiarle la skin, la capa, el perfil o la ruleta a otro. Un nombre puede tener varias claves (su dueño usa
// dos launchers o dos PC): una clave nueva se acepta si llega desde la misma conexión con la que el dueño ya entró.
import { fail, json, now, sha256, playerKey, NAME_RE } from './util.js';
import { audit } from './onyx.js';

const SAME_NET_MS = 30 * 864e5; // la conexión del dueño vale 30 días
const REFRESH_MS = 12 * 3600e3; // para no escribir en la base de datos cada vez

// La conexión, sin guardar la IP: solo una huella. En IPv6 cuenta la red de casa (los 4 primeros bloques).
export async function netHash(ip) {
  if (!ip) return null;
  let net = String(ip);
  if (net.includes(':')) {
    const [a, b] = net.split('::');
    const left = a ? a.split(':') : [], right = b ? b.split(':') : [];
    const full = net.includes('::') ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right] : left;
    net = full.slice(0, 4).map(x => x.toLowerCase().replace(/^0+(?=.)/, '')).join(':');
  }
  return sha256('onyx-net:' + net);
}

// Comprueba la clave y devuelve su huella (o falla con «taken»)
// claim: false = solo reconocer (al entrar): un nombre libre no se queda reservado por abrir el launcher
export async function ownName(env, P, key, { claim = true } = {}) {
  const secret = String(key || '');
  if (secret.length < 24 || secret.length > 128) fail(400, 'key', 'Falta la clave de la cuenta');
  const owner = await sha256('kopi-skin:' + secret);
  const old = (await env.DB.prepare(`SELECT owner_hash FROM skins WHERE name_key = ?1 UNION SELECT owner_hash FROM cape_worn WHERE player_key = ?1 UNION SELECT owner_hash FROM look_worn WHERE player_key = ?1`)
    .bind(P.key).all()).results.map(r => r.owner_hash).filter(Boolean);
  const keys = (await env.DB.prepare('SELECT owner_hash, net_hash, seen_at FROM name_keys WHERE player_key = ?').bind(P.key).all()).results;
  const mine = keys.find(k => k.owner_hash === owner);
  const net = await netHash(P.ip), t = now();
  const free = !old.length && !keys.length;
  const known = !!mine || old.includes(owner);
  const sameNet = !!net && keys.some(k => k.net_hash === net && k.seen_at > t - SAME_NET_MS);
  if (!free && !known && !sameNet) fail(403, 'taken', 'Este nombre lo usa otro jugador');
  if (free && !claim) return owner;
  if (!mine || (net && mine.net_hash !== net) || mine.seen_at < t - REFRESH_MS) {
    await env.DB.prepare(`INSERT INTO name_keys (player_key, owner_hash, net_hash, seen_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(player_key, owner_hash) DO UPDATE SET net_hash = COALESCE(excluded.net_hash, name_keys.net_hash), seen_at = excluded.seen_at`).bind(P.key, owner, net, t).run();
  }
  return owner;
}

// Creador: soltar un nombre (el jugador cambió de PC o perdió su clave). Conserva su skin, capas y perfil;
// el próximo launcher que entre con ese nombre se queda con él.
export async function releaseName(c, name) {
  if (!NAME_RE.test(String(name || ''))) fail(400, 'name', 'Ese nombre de Minecraft no es válido');
  const k = playerKey(name), { env } = c;
  await env.DB.batch([
    env.DB.prepare("UPDATE skins SET owner_hash = '' WHERE name_key = ?").bind(k),
    env.DB.prepare('UPDATE cape_worn SET owner_hash = NULL WHERE player_key = ?').bind(k),
    env.DB.prepare('UPDATE look_worn SET owner_hash = NULL WHERE player_key = ?').bind(k),
    env.DB.prepare('DELETE FROM name_keys WHERE player_key = ?').bind(k)
  ]);
  await audit(env, c.user, null, 'name.release', String(name));
  return json({ ok: true });
}
