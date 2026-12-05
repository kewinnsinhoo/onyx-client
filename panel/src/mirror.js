// Copia de reserva de Fabric y Quilt para el launcher.
//   GET /mirror/<fuente>/<ruta>   (fuente: fabric-meta, fabric-maven, quilt-meta, quilt-maven)
// Para jugadores que no llegan a esas webs: en España, los días de fútbol algunas compañías bloquean IPs de
// Cloudflare (bloqueos de LaLiga) y meta.fabricmc.net deja de contestar aunque el internet vaya bien.
// Solo sirve esas webs y solo listas de versiones o archivos de librerías: no se puede usar para nada más.
const UP = {
  'fabric-meta': 'https://meta.fabricmc.net/',
  'fabric-maven': 'https://maven.fabricmc.net/',
  'quilt-meta': 'https://meta.quiltmc.org/',
  'quilt-maven': 'https://maven.quiltmc.org/repository/release/'
};
const SAFE = /^[A-Za-z0-9._+\-/]{1,300}$/;

export async function mirror(req, ctx, rest) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Método no permitido', { status: 405 });
  const cut = rest.indexOf('/');
  const key = cut > 0 ? rest.slice(0, cut) : '';
  const path = cut > 0 ? rest.slice(cut + 1) : '';
  const base = UP[key];
  const meta = key.endsWith('-meta');
  const ok = base && SAFE.test(path) && !path.split('/').some(x => x === '' || x === '.' || x === '..')
    && (meta ? /^v[23]\/versions\//.test(path) : /\.(jar|pom|json|sha1|md5|module)$/.test(path));
  if (!ok) return new Response('No encontrado', { status: 404 });

  const ttl = meta ? 600 : 30 * 86400; // listas: 10 min · archivos de librerías: no cambian
  const cache = typeof caches !== 'undefined' && caches.default;
  const ck = new Request(`https://onyx-cache.local/mirror/${key}/${path}`);
  if (cache) { const hit = await cache.match(ck); if (hit) return hit; }

  let up;
  try { up = await fetch(base + path, { headers: { 'User-Agent': 'KopiPanel/1.0 (mirror)' } }); }
  catch { return new Response('La web original no contesta', { status: 502 }); }
  if (!up.ok) return new Response('No disponible', { status: up.status === 404 || up.status === 400 ? up.status : 502 });
  const body = await up.arrayBuffer();
  if (body.byteLength > 20 * 1024 * 1024) return new Response('Demasiado grande', { status: 502 });
  const res = new Response(body, {
    headers: {
      'Content-Type': up.headers.get('content-type') || (meta ? 'application/json' : 'application/octet-stream'),
      'Cache-Control': `public, max-age=${ttl}`
    }
  });
  if (cache) { const put = cache.put(ck, res.clone()); if (ctx && ctx.waitUntil) ctx.waitUntil(put); else await put; }
  return res;
}
