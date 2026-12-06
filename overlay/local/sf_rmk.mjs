// Parser local para portales SAP SuccessFactors RMK (careers.bhp.com, jobs.fcx.com, ...)
// con filtro de ubicación en origen (el proveedor nativo no reenvía ?locationsearch=).
// Uso: node local/sf_rmk.mjs --origin https://careers.bhp.com --location Chile [--q texto] [--max 300]
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const origin = new URL(arg('--origin')).origin;
const loc = arg('--location', '');
const q = arg('--q', '');
const max = Number(arg('--max', 300));
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const jobs = [], seen = new Set();
for (let start = 0; start < max;) {
  const url = `${origin}/tile-search-results/?startrow=${start}&q=${encodeURIComponent(q)}&locationsearch=${encodeURIComponent(loc)}`;
  let html = '';
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(20000) });
    html = await r.text();
  } catch (e) { console.error(`sf_rmk: ${url}: ${e.message}`); break; }
  const tiles = html.split(/<li class="job-tile /).slice(1);
  if (!tiles.length) break;
  for (const t of tiles) {
    const path = (t.match(/data-url="([^"]+)"/) || [])[1];
    const title = (t.match(/class="jobTitle-link[^"]*"[^>]*>([^<]+)</) || [])[1];
    if (!path || !title) continue;
    const full = new URL(decode(path), origin).href;
    if (seen.has(full)) continue;
    seen.add(full);
    jobs.push({ title: decode(title), url: full });
  }
  start += tiles.length;
}
// La búsqueda por ubicación del portal es difusa: se lee la ubicación real de cada aviso (schema.org).
async function locate(job) {
  try {
    const r = await fetch(job.url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(15000) });
    const h = await r.text();
    const get = (k) => (h.match(new RegExp(`itemprop="${k}"[^>]*content="([^"]*)"`)) || [])[1];
    const parts = [get('addressLocality'), get('addressRegion'), get('addressCountry'), get('streetAddress')].filter(Boolean).map(decode);
    job.location = [...new Set(parts)].join(', ') || undefined;
  } catch { /* sin ubicación: el filtro de ubicación de scan.mjs decide */ }
}
for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(locate));
console.log(JSON.stringify({ jobs }));
