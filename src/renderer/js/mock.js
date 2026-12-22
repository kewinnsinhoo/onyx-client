// Solo para previsualizar la interfaz en un navegador normal (sin Electron).
// Dentro del launcher real "window.onyx" ya existe y este archivo no hace nada.
(function () {
  if (window.onyx) return;
  const q = new URLSearchParams(location.search);
  const wait = (v, ms = 120) => new Promise(r => setTimeout(() => r(v), ms));
  const SK = 'assets/default-skin.png';
  const ALT = q.get('alt') || SK;
  let settings = {
    language: q.get('lang') || 'es', theme: q.get('theme') || 'onyx', memoryMb: 8192, windowWidth: '1920', windowHeight: '1080',
    fastDownload: true, afterLaunch: 'minimize', updateChannel: 'stable', hardwareAcceleration: true, onboarded: !q.get('onboard'),
    referral: q.get('noref') ? null : { code: 'ONYX', name: 'Onyx Studios', logo: null, linkedAt: Date.parse('2026-10-21') }, discord: null
  };
  const loggedOut = q.get('login') === '1' || q.get('onboard') === '1';
  let onyxWorn = q.get('worn') || null;
  const mockLook = { frame: q.get('frame') || null, bg: q.get('bg') || null };
  const mockDc = { linked: !!q.get('dclinked') };
  const mockSpin = { next: q.get('spun') ? Date.now() + 5 * 3600e3 : null, recent: q.get('spun') ? [{ at: Date.now() - 864e5, kind: 'frame', id: 'neon', rarity: 'rare' }, { at: Date.now() - 2 * 864e5, kind: null, id: null, rarity: null }, { at: Date.now() - 3 * 864e5, kind: 'cape', id: 'galaxy', rarity: 'legendary' }] : [] };
  const accounts = loggedOut ? [] : [
    { id: 'msa-1', type: 'msa', name: 'Kewinsinho', uuid: 'x', skin: SK, skinVariant: 'classic', capes: [] },
    { id: 'off-2', type: 'offline', name: 'Invitado', uuid: 'y', skin: null }
  ];
  const instances = q.get('empty') ? [] : [
    { id: 'survival-onyx', name: 'IGNITE EXTREMO 3', studio: { name: 'Onyx Studios' }, description: 'IGNITE EXTREMO 3 es una serie de supervivencia extrema donde cada día el mundo se vuelve más peligroso. Los participantes deberán completar misiones, proteger sus refugios y sobrevivir con vidas limitadas.\n\nEl azufre se extiende, los monstruos evolucionan y poderosos jefes comienzan a despertar.', minecraft: '1.21.1', loader: { type: 'fabric', version: '0.16.5' }, premium: false, guard: true, addedAt: Date.now() - 1e8, lastPlayed: Date.now() - 4e6, playTime: 5.4e6, server: { address: 'play.onyx.gg' },
      source: 'panel', category: 'Serie', banner: q.get('look') ? '../../web/img/arte-3.webp' : null, logo: q.get('look') ? 'assets/logo-wordmark.png' : null,
      look: q.get('look') ? { accent: '#f59e0b', playColor: '#ea580c', vignette: true, snow: true, music: { url: 'x.mp3', volume: 30, loop: true }, sponsor: { name: 'HostNova', url: 'https://example.com' } } : {},
      schedule: q.get('soon') ? { opensAt: Date.now() + 2 * 864e5, predownload: true } : null,
      newsSeen: Date.now() - 3 * 864e5,
      news: [
        { id: 'n3', at: Date.now() - 2 * 3600e3, text: '¡Temporada 2 ya está aquí!\n- Mapa nuevo con 3 biomas\n- Evento PvP el sábado a las 20:00\n- Arreglado el lag del spawn' },
        { id: 'n2', at: Date.now() - 5 * 3600e3, text: '', auto: { added: ['create-0.5.1', 'farmers-delight-1.5'], updated: ['sodium-0.6.0'], removed: ['optifine-hd'], config: 2 } },
        { id: 'n1', at: Date.now() - 6 * 864e5, text: 'Bienvenidos a IGNITE EXTREMO 3. Lee las normas en Discord.' }
      ] },
    { id: 'torneo', name: q.get('pre') ? 'dedsafio' : 'Torneo PvP', category: q.get('pre') ? 'Serie' : 'Torneo', studio: { name: 'Onyx Studios', logo: q.get('pre') ? 'assets/logo-wordmark.png' : null }, banner: q.get('pre') ? '../../web/img/arte-3.webp' : null, schedule: q.get('pre') ? { predownload: true } : null, minecraft: '1.8.9', loader: { type: 'vanilla' }, premium: false, addedAt: Date.now() - 3e8, state: 'locked', lockedMessage: 'Volvemos a las 18:00', source: 'panel', staff: !!q.get('staff'), playTime: 2.1e6 },
    { id: 'eventos', name: 'Eventos Onyx', description: '', minecraft: '1.20.4', loader: { type: 'vanilla' }, premium: true, addedAt: Date.now() - 2e8 }
  ];
  if (q.get('dc') && instances[0]) instances[0].discord = { label: 'Nova Extremo', invite: 'https://discord.gg/F9NhbZpEhr' };
  window.onyx = {
    platform: q.get('platform') || 'win32',
    win: { minimize: wait, maximize: wait, close: wait, onState: () => () => {} },
    app: {
      info: () => wait({ name: q.get('brand') ? 'Nova Launcher' : 'Onyx Client', studio: 'Onyx Studios', version: '1.9.0', core: '1.0.0', build: 2026, platform: q.get('platform') || 'win32', totalMemMb: 15 * 1024, discordInvite: 'https://discord.gg/x', githubRepo: 'onyx/onyx-client', gameDir: 'C:\\Users\\Kewin\\AppData\\Roaming\\.onyxclient',
        brand: q.get('brand') ? { id: 'nova', name: 'Nova Launcher', studio: 'nova-estudios', studioName: 'Nova Estudios', accent: q.get('brand') === 'white' ? '#ffffff' : '#f59e0b', accent2: q.get('brand') === 'white' ? '#000000' : '#ea580c', tagline: 'Los eventos de Nova', logo: q.get('blogo') || null, background: '../../web/img/arte-2.webp', web: 'https://nova.gg', store: null, onlyStudio: true, gone: q.get('gone') ? { name: 'Nova Launcher', studio: 'Nova Estudios' } : null } : null }),
      quit: wait, openExternal: wait, openPath: wait, showItem: wait, relaunch: wait, clearCache: wait
    },
    settings: { get: () => wait({ ...settings }), set: (p) => { settings = { ...settings, ...p }; return wait({ ...settings }); } },
    updater: { check: () => wait(q.get('upd') ? { status: 'downloaded', version: '1.8.2' } : { status: 'latest' }, Number(q.get('splash') || 400)), install: () => wait(q.get('upd') ? { ok: false, reason: q.get('upd') } : { ok: true }), page: () => wait('https://onyxclient.site/download.html'), onEvent: () => () => {} },
    accounts: {
      list: () => wait({ accounts: [...accounts], active: accounts[0] ? accounts[0].id : null }),
      loginMicrosoft: () => wait(null, q.get('mswait') ? 600000 : 300), cancelLogin: wait, reopenLogin: wait, addOffline: (n) => { accounts.push({ id: 'off-' + n, type: 'offline', name: n, uuid: 'z' }); return wait({ name: n }); }, setActive: wait, remove: wait, refresh: wait
    },
    discord: { link: () => wait({ username: 'kewin' }), unlink: wait, presence: wait },
    crash: { fix: wait },
    skins: {
      library: () => wait([{ id: 'a', name: 'Hoodie blanco', variant: 'classic', data: ALT }, { id: 'b', name: 'Onyx', variant: 'slim', data: SK }]),
      libraryAdd: wait, libraryRemove: wait, lookup: (n) => wait({ name: n, skin: ALT, variant: 'classic' }), dataUrl: wait,
      pickFile: wait, validate: wait, apply: wait, setCape: wait, screenshot: wait
    },
    profile: (() => { let pub = { public: !!q.get('pub'), url: 'https://onyxclient.site/u/Kewinsinho' }; return { card: () => wait(null, 300), getPublic: () => wait(pub), setPublic: (on) => { pub = { ...pub, public: !!on }; return wait(pub); } }; })(),
    badges: (() => {
      const now = Date.now(), D = 864e5;
      const b = (id, cat, icon, rarity, name, desc, earned, extra = {}) => ({ id, cat, icon, rarity, name, desc, earned, at: earned ? now - (extra.ago || 3) * D : undefined, ...extra });
      const list = [
        b('hours-1', 'time', 'clock', 'common', 'Primer paso', 'Juega 1 hora', true, { ago: 40 }),
        b('hours-10', 'time', 'clock', 'common', 'Calentando', 'Juega 10 horas', true, { ago: 20 }),
        b('hours-100', 'time', 'clock', 'rare', 'Veterano', 'Juega 100 horas', false, { progress: { cur: 64.5, max: 100, unit: 'h' } }),
        b('hours-500', 'time', 'clock', 'epic', 'Leyenda viva', 'Juega 500 horas', false, { progress: { cur: 64.5, max: 500, unit: 'h' } }),
        b('hours-1000', 'time', 'crown', 'legendary', 'Inmortal', 'Juega 1000 horas', false, { progress: { cur: 64.5, max: 1000, unit: 'h' } }),
        b('streak-7', 'streak', 'flame', 'rare', 'Racha de 7', 'Juega 7 días seguidos', true, { ago: 6 }),
        b('streak-30', 'streak', 'flame', 'epic', 'Imparable', 'Juega 30 días seguidos', false, { progress: { cur: 12, max: 30, unit: 'd' } }),
        b('explorer-5', 'explore', 'compass', 'common', 'Explorador', 'Juega 5 instancias distintas', false, { progress: { cur: 3, max: 5, unit: 'i' } }),
        b('explorer-15', 'explore', 'compass', 'rare', 'Trotamundos', 'Juega 15 instancias distintas', false, { progress: { cur: 3, max: 15, unit: 'i' } }),
        b('fair-50', 'fair', 'shield', 'epic', 'Juego limpio', 'Juega 50 horas con OnyxGuard sin ninguna sanción', true, { ago: 2 }),
        b('pioneer', 'seniority', 'rocket', 'legendary', 'Pionero', 'Empezaste a jugar con Onyx antes de 2027', true, { ago: 50 }),
        b('anniversary', 'seniority', 'cake', 'epic', 'Aniversario', 'Un año jugando con Onyx', false, { progress: { cur: 52, max: 365, unit: 'd' } }),
        b('supporter', 'community', 'heart', 'common', 'Apoyo a un studio', 'Elige el studio que te trajo a Onyx', true, { ago: 30 }),
        b('studio-staff', 'special', 'badge', 'rare', 'Staff de studio', 'Eres staff de una instancia', false),
        b('kopi-beta', 'special', 'flask', 'epic', 'Beta tester', 'Ayudaste a probar Onyx antes que nadie', true, { ago: 45 }),
        b('kopi-team', 'special', 'sparkles', 'legendary', 'Equipo Onyx', 'Forma parte del equipo de Onyx', false),
        b('ev:final', 'event', 'calendar', 'epic', 'Gran final IGNITE', 'Jugaste el evento mientras estaba en marcha', true, { studio: 'Onyx Studios', color: '#ff5ec4', ago: 1 }),
        b('sb:campeon', 'studio', 'trophy', 'legendary', 'Campeón de IGNITE 3', 'Ganó la final del evento', true, { custom: true, studio: 'Onyx Studios', ago: 0.1 }),
        b('sb:superviviente', 'studio', 'skull', 'epic', 'Superviviente', '10 horas en IGNITE EXTREMO 3', false, { custom: true, studio: 'Onyx Studios', progress: { cur: 7.5, max: 10, unit: 'h' } }),
        b('night-owl', 'secret', 'moon', 'rare', 'Noctámbulo', 'Juega entre las 3 y las 5 de la madrugada', true, { secret: true, ago: 4 }),
        b('early-bird', 'secret', 'sunrise', 'rare', 'Madrugador', 'Juega entre las 5 y las 7 de la mañana', false, { secret: true })
      ];
      let showcase = ['sb:campeon', 'pioneer', 'fair-50'];
      return {
        list: () => wait({ badges: list, showcase, facts: { hours: 64.5, streak: 12, instances: 3 } }),
        showcase: (ids) => { showcase = ids; return wait({ ok: true, showcase }); }
      };
    })(),
    streams: (() => {
      let ch = { channels: { twitch: 'kewinsinho', tiktok: 'kew.mc', kick: '' }, manual: [] };
      const live = q.get('nolive') ? [] : [
        { platform: 'twitch', handle: 'onyxstudio', official: true, title: 'FINAL de IGNITE EXTREMO 3 · día 30', viewers: 4812, thumb: '../../web/img/arte-3.webp', url: 'https://www.twitch.tv/onyxstudio' },
        { platform: 'kick', handle: 'streamerana', name: 'StreamerAna', title: 'Sobreviviendo al día 30 sin vidas', viewers: 318, thumb: '../../web/img/arte-1.webp', url: 'https://kick.com/streamerana' },
        { platform: 'tiktok', handle: 'leo.mc', name: 'LeoKick', title: '', viewers: 95, thumb: null, manual: true, url: 'https://www.tiktok.com/@leo.mc/live' }
      ];
      return {
        channels: () => wait(ch),
        save: (c) => { ch = { ...ch, channels: { ...ch.channels, ...c } }; return wait(ch); },
        markLive: (pl, on) => { ch = { ...ch, manual: on ? [pl] : [] }; return wait(ch); },
        live: (id) => wait(id === 'survival-onyx' ? live : [])
      };
    })(),
    dcRole: {
      get: () => wait(mockDc.linked ? { linked: true, id: '1', name: 'Gamer Nova', avatar: null } : { linked: false }),
      link: () => { setTimeout(() => { mockDc.linked = true; }, 2500); return wait({ ok: true }); },
      unlink: () => { mockDc.linked = false; return wait({ ok: true }); }
    },
    spin: {
      get: () => wait({ ready: !mockSpin.next || Date.now() >= mockSpin.next, next: mockSpin.next, now: Date.now(), odds: [['none', 45], ['rare', 42], ['epic', 10], ['legendary', 3]], left: 31, total: 38, recent: mockSpin.recent }),
      go: () => {
        const tier = q.get('spin') || 'legendary';
        const prizes = { legendary: { kind: 'cape', id: 'phoenix', rarity: 'legendary' }, epic: { kind: 'frame', id: 'fire', rarity: 'epic' }, rare: { kind: 'bg', id: 'sakura', rarity: 'rare' }, none: null };
        const prize = prizes[tier];
        mockSpin.next = Date.now() + 9 * 3600e3 + 1234e3;
        mockSpin.recent.unshift({ at: Date.now(), kind: prize && prize.kind, id: prize && prize.id, rarity: prize && prize.rarity });
        return wait({ ok: true, tier, prize, next: mockSpin.next }, 300);
      }
    },
    looks: {
      get: () => wait({ owned: { frame: ['none', 'silver', ...(q.get('frames') || 'neon,fire,creator').split(',').filter(Boolean)], bg: ['none', 'night', ...(q.get('bgs') || 'galaxy,throne').split(',').filter(Boolean)] }, worn: { ...mockLook } }),
      wear: (look) => { Object.assign(mockLook, look); return wait({ ok: true, worn: { ...mockLook } }); }
    },
    capes: {
      mine: () => wait({ owned: (q.has('capes') ? q.get('capes') : 'kopi,fire').split(',').filter(Boolean), worn: onyxWorn }),
      wear: (id) => { onyxWorn = id || null; return wait({ ok: true, worn: onyxWorn }); }
    },
    data: {
      get: (n) => wait(n === 'creators.json' ? [
        { name: 'Kewinsinho', handle: '@kewinn', skin: SK, socials: { instagram: 'https://instagram.com', discord: 'https://discord.com', x: 'https://x.com' } },
        { name: 'Luis Enrique', handle: '@enriqueqq', skin: ALT, socials: { instagram: 'https://instagram.com', discord: 'https://discord.com', tiktok: 'https://tiktok.com' } }
      ] : n === 'notifications.json' ? [
        { title: '¡Bienvenido a Onyx Client!', author: 'Onyx Studios', kind: 'success', date: '2026-10-26T09:55:00Z' },
        { title: 'Nueva instancia de eventos disponible', author: 'Onyx Studios', kind: 'success', date: '2026-10-21T14:58:00Z' }
      ] : null),
      terms: () => fetch('terms/es.md').then(r => r.text()).catch(() => '# Términos')
    },
    instances: {
      list: () => wait(instances), get: (id) => wait(instances.find(i => i.id === id)), redeem: () => wait(null, 300).then(() => { throw new Error('Código no válido o caducado'); }),
      remove: wait, setMemory: wait, seenNews: (id) => { const i = instances.find(x => x.id === id); if (i) i.newsSeen = Date.now(); return wait(i); }, setPerfMode: (id, on) => { const i = instances.find(x => x.id === id); if (i) i.perfMode = !!on; return wait(i); }, setFriendsMode: (id, on) => { const i = instances.find(x => x.id === id); if (i) i.friendsMode = !!on; return wait(i); }, onFriends: (cb) => { window.__friends = cb; return () => {}; }, play: q.get('dc') ? () => new Promise((_, ko) => setTimeout(() => { const code = mockDc.linked ? q.get('dc') : 'discord_link'; if (mockDc.linked && q.get('dc') === 'ok') return _(); ko(Object.assign(new Error({ discord_link: 'Esta instancia es para quienes tienen el rol «{label}» en Discord. Vincula tu Discord para jugar.', discord_role: 'Necesitas el rol «{label}» en Discord para jugar.', discord_guild: 'Para jugar tienes que estar en el servidor de Discord del evento.' }[code] || code), { code, vars: { label: 'Nova Extremo', invite: 'https://discord.gg/F9NhbZpEhr' } })); }, 400)) : q.get('net') ? () => new Promise((_, ko) => setTimeout(() => ko(Object.assign(new Error('No se pudo conectar con {host}: la conexión se cortó. Puede ser el antivirus, una VPN o el firewall. Prueba a desactivarlos un momento.'), { code: 'net', vars: { host: 'sessionserver.mojang.com' } })), 600)) : wait, stop: wait, onProgress: (cb) => { window.__progress = cb; return () => {}; }, onChanged: () => () => {}, sync: wait,
      status: () => wait({ online: 0, max: 100 }, 600), wipe: wait, update: () => wait(null, 800), importPack: () => wait(12)
    },
    game: { log: () => wait('[12:00:01] [Render thread/INFO]: Setting user: Kewinsinho\n[12:00:02] [Render thread/WARN]: Ejemplo de aviso\n'), onLog: () => () => {} },
    preport: {
      online: () => wait(['ElRayo', 'Luna_MC', 'Pixel', 'Steve_Pro', 'Mia_2010']),
      shots: () => wait([{ path: '/s/1.png', name: '2026-11-21_08.31.12.png', time: Date.now() - 6e5, url: '../../web/img/arte-3.webp' }, { path: '/s/2.png', name: '2026-11-21_08.12.40.png', time: Date.now() - 25e5, url: '../../web/img/arte-1.webp' }]),
      send: () => wait({ ok: true, id: 'x', shot: true }, 600)
    },
    gallery: { list: () => wait([]), remove: wait, open: wait, copy: wait },
    referrals: {
      ranking: () => wait([{ code: 'NEXO', name: 'NexoStudio', players: 56 }, { code: 'ONYX', name: 'Onyx Studios', players: 36 }, { code: 'CRUX', name: 'Crux Network', players: 29 }]),
      link: (c) => wait({ code: c, name: 'Onyx Studios', linkedAt: Date.now() })
    },
    report: { send: () => wait({ sent: true }, 500) }
  };
})();
