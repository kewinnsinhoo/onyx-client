// Discord vinculado al launcher, para instancias que piden un rol de un servidor de Discord (eventos).
//
// 1. El launcher pide un enlace (POST /api/l/discord/link) y lo abre en el navegador.
// 2. /auth/link?t=… lleva a Discord (identify + guilds.members.read) y vuelve por /auth/callback
//    (la misma dirección que el inicio de sesión del panel: no hay que tocar nada en Discord).
// 3. Al pulsar Jugar, si la instancia pide un rol (data.access.discord = { guild, role, label, invite }),
//    el panel pregunta a Discord con el permiso del jugador si está en ese servidor y tiene ese rol.
// Los permisos de Discord del jugador se guardan cifrados (AES-GCM) y solo sirven para eso.
import { json, fail, now, randomToken, sha256 } from './util.js';

const SCOPES = 'identify guilds.members.read';
const LINK_MS = 10 * 60e3;
const OK_CACHE = 5 * 60e3, NO_CACHE = 20e3; // lo que dijo Discord vale un rato (Discord limita las preguntas)
export const SNOWFLAKE = /^\d{17,21}$/;

// ---------------------------------------------------------------- cifrado de los permisos
async function key(env) {
  const raw = new TextEncoder().encode('kopi-discord-links:' + (env.DISCORD_CLIENT_SECRET || env.DISCORD_CLIENT_ID || 'dev'));
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', raw), 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export async function sealLink(env, obj) { return seal(env, obj); } // (para las pruebas)
async function seal(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(env), new TextEncoder().encode(JSON.stringify(obj))));
  return b64(iv) + '.' + b64(ct);
}
async function unseal(env, s) {
  try {
    const [iv, ct] = String(s).split('.');
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await key(env), unb64(ct))));
  } catch { return null; }
}

const dfetch = (env, url, init) => (env.DISCORD_FETCH || fetch)(url, init);

// ---------------------------------------------------------------- launcher
export async function launcherDiscord(env, P, parts, m, origin) {
  if (parts[0] !== 'discord') return null;
  if (!parts[1] && m === 'GET') {
    const l = await env.DB.prepare('SELECT discord_id, discord_name, avatar, linked_at FROM discord_links WHERE player_key = ?').bind(P.key).first();
    return json(l ? { linked: true, id: l.discord_id, name: l.discord_name, avatar: l.avatar, at: l.linked_at } : { linked: false });
  }
  if (!parts[1] && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM discord_links WHERE player_key = ?').bind(P.key).run();
    return json({ ok: true });
  }
  if (parts[1] === 'link' && m === 'POST') {
    if (!env.DISCORD_CLIENT_ID) fail(500, 'config', 'Falta DISCORD_CLIENT_ID');
    const t = randomToken(24);
    await env.DB.prepare('INSERT INTO discord_link_starts (token_hash, player_key, player_name, created_at) VALUES (?, ?, ?, ?)').bind(await sha256(t), P.key, P.name, now()).run();
    await env.DB.prepare('DELETE FROM discord_link_starts WHERE created_at < ?').bind(now() - LINK_MS).run();
    return json({ url: `${origin}/auth/link?t=${t}` });
  }
  return null;
}

// /auth/link?t=… → a Discord (guarda en una cookie a quién vincular)
export async function authLink(env, u, redirectUri, cookie) {
  const t = u.searchParams.get('t') || '';
  const row = /^[A-Za-z0-9_-]{20,64}$/.test(t) && await env.DB.prepare('SELECT player_name, created_at FROM discord_link_starts WHERE token_hash = ?').bind(await sha256(t)).first();
  if (!row || now() - row.created_at > LINK_MS) return page('Este enlace ya caducó', 'Vuelve al launcher y pulsa otra vez «Vincular Discord».', false);
  const state = randomToken(16);
  const target = 'https://discord.com/oauth2/authorize?' + new URLSearchParams({
    client_id: env.DISCORD_CLIENT_ID, response_type: 'code', redirect_uri: redirectUri, scope: SCOPES, state, prompt: 'consent'
  });
  return new Response(null, { status: 302, headers: [['Location', target], ['Set-Cookie', cookie('onyx_oauth', JSON.stringify({ state, link: t }), { maxAge: 600 })]] });
}

// La vuelta de Discord cuando era para vincular (la llama authCallback si la cookie trae «link»)
export async function linkCallback(env, u, saved, redirectUri) {
  if (u.searchParams.get('error')) return page('No se vinculó', 'Cancelaste en Discord. Puedes volver a intentarlo desde el launcher.', false);
  if (!saved.state || saved.state !== u.searchParams.get('state')) return page('Algo no cuadra', 'Vuelve al launcher y pulsa otra vez «Vincular Discord».', false);
  const th = await sha256(String(saved.link || ''));
  const start = await env.DB.prepare('SELECT player_key, player_name, created_at FROM discord_link_starts WHERE token_hash = ?').bind(th).first();
  if (!start || now() - start.created_at > LINK_MS) return page('Este enlace ya caducó', 'Vuelve al launcher y pulsa otra vez «Vincular Discord».', false);
  const tokRes = await dfetch(env, 'https://discord.com/api/oauth2/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET || '', grant_type: 'authorization_code', code: u.searchParams.get('code') || '', redirect_uri: redirectUri })
  });
  if (!tokRes.ok) return page('Discord no respondió', 'Inténtalo otra vez en un momento.', false);
  const tok = await tokRes.json();
  const meRes = await dfetch(env, 'https://discord.com/api/users/@me', { headers: { Authorization: `Bearer ${tok.access_token}` } });
  if (!meRes.ok) return page('Discord no respondió', 'Inténtalo otra vez en un momento.', false);
  const me = await meRes.json();
  const avatar = me.avatar ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=64` : null;
  const secret = await seal(env, { a: tok.access_token, r: tok.refresh_token, e: now() + (Number(tok.expires_in) || 604800) * 1000 });
  await env.DB.prepare(`INSERT INTO discord_links (player_key, player_name, discord_id, discord_name, avatar, secret, roles, linked_at) VALUES (?, ?, ?, ?, ?, ?, '{}', ?)
    ON CONFLICT(player_key) DO UPDATE SET player_name = excluded.player_name, discord_id = excluded.discord_id, discord_name = excluded.discord_name,
    avatar = excluded.avatar, secret = excluded.secret, roles = '{}', linked_at = excluded.linked_at`)
    .bind(start.player_key, start.player_name, String(me.id), String(me.global_name || me.username || 'Discord').slice(0, 40), avatar, secret, now()).run();
  await env.DB.prepare('DELETE FROM discord_link_starts WHERE token_hash = ?').bind(th).run();
  return page('¡Discord vinculado!', `Tu cuenta de Discord «${me.global_name || me.username}» ya está unida a ${start.player_name} en Kopi. Ya puedes cerrar esta pestaña y volver al launcher.`, true);
}

// Una página sencilla (el jugador la ve en su navegador)
function page(title, text, ok) {
  const e = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const body = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)} · Kopi</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(60% 60% at 50% 0,#3b1a52,#0b0710 70%);font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#f4eefa}
.c{max-width:420px;margin:24px;padding:34px 30px;border-radius:22px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);text-align:center;box-shadow:0 30px 80px -30px #000}
.i{width:64px;height:64px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;font-size:32px;background:${ok ? 'linear-gradient(135deg,#5865f2,#8b5cf6)' : 'rgba(255,255,255,.08)'}}
h1{margin:0 0 10px;font-size:22px}p{margin:0;color:#c9bdd8;line-height:1.55}</style></head>
<body><div class="c"><div class="i">${ok ? '✓' : '!'}</div><h1>${e(title)}</h1><p>${e(text)}</p></div></body></html>`;
  return new Response(body, { status: ok ? 200 : 400, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Set-Cookie': 'onyx_oauth=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax' } });
}

// ---------------------------------------------------------------- ¿tiene el rol?
async function freshToken(env, link) {
  const s = await unseal(env, link.secret);
  if (!s) return null;
  if (s.e > now() + 60e3) return s.a;
  const r = await dfetch(env, 'https://discord.com/api/oauth2/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.DISCORD_CLIENT_ID, client_secret: env.DISCORD_CLIENT_SECRET || '', grant_type: 'refresh_token', refresh_token: s.r })
  });
  if (!r.ok) return null;
  const tok = await r.json();
  await env.DB.prepare('UPDATE discord_links SET secret = ? WHERE player_key = ?')
    .bind(await seal(env, { a: tok.access_token, r: tok.refresh_token || s.r, e: now() + (Number(tok.expires_in) || 604800) * 1000 }), link.player_key).run();
  return tok.access_token;
}

// → { ok: true } | { ok: false, reason: 'discord_link' | 'discord_relink' | 'discord_guild' | 'discord_role' | 'discord_busy', label, invite }
export async function discordCheck(env, playerKey, cfg) {
  const info = { label: cfg.label || null, invite: cfg.invite || null };
  const link = await env.DB.prepare('SELECT * FROM discord_links WHERE player_key = ?').bind(playerKey).first();
  if (!link) return { ok: false, reason: 'discord_link', ...info };
  let cache = {};
  try { cache = JSON.parse(link.roles || '{}'); } catch { /* nada */ }
  const c = cache[cfg.guild];
  const has = (roles) => roles.includes(cfg.role);
  if (c && ((c.in && has(c.roles) && now() - c.at < OK_CACHE) || now() - c.at < NO_CACHE)) {
    if (!c.in) return { ok: false, reason: 'discord_guild', ...info };
    return has(c.roles) ? { ok: true } : { ok: false, reason: 'discord_role', ...info };
  }
  const token = await freshToken(env, link);
  if (!token) return { ok: false, reason: 'discord_relink', ...info };
  const r = await dfetch(env, `https://discord.com/api/users/@me/guilds/${cfg.guild}/member`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 401) return { ok: false, reason: 'discord_relink', ...info };
  if (r.status === 429) {
    if (c && c.in && has(c.roles)) return { ok: true }; // Discord pide esperar: vale lo último que supimos
    return { ok: false, reason: 'discord_busy', ...info };
  }
  let entry;
  if (r.status === 404 || r.status === 403) entry = { in: false, roles: [], at: now() };
  else if (r.ok) { const m = await r.json(); entry = { in: true, roles: (m.roles || []).map(String), at: now() }; }
  else return { ok: false, reason: 'discord_busy', ...info };
  cache[cfg.guild] = entry;
  await env.DB.prepare('UPDATE discord_links SET roles = ? WHERE player_key = ?').bind(JSON.stringify(cache), playerKey).run();
  if (!entry.in) return { ok: false, reason: 'discord_guild', ...info };
  return has(entry.roles) ? { ok: true } : { ok: false, reason: 'discord_role', ...info };
}
