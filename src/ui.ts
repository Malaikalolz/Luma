import { TEMPLATES, tornado, Fmt, V, Result } from './calc';
const $ = (id: string) => document.getElementById(id)!;
const COL = ['#ff2b7d', '#2b7fc4', '#b7791f'];
let ti = 0, preset = 'base', v: V = {}, res: Result;
const bad: Record<string, string> = {};
const T = () => TEMPLATES[ti];
const defaults = () => Object.fromEntries(T().fields.map(f => [f.k, f.d])) as V;
const money = (n: number) => (n < 0 ? '−$' : '$') + (Math.abs(n) >= 1e6 ? (Math.abs(n) / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e4 ? (Math.abs(n) / 1e3).toFixed(1) + 'k' : Math.round(Math.abs(n)).toLocaleString('en-US'));
const fmt = (n: number, k: Fmt) => k === 'usd' ? money(n) : k === 'pct' ? n.toFixed(1) + '%' : k === 'x' ? n.toFixed(1) + '×' : k === 'mo' ? Math.round(n * 10) / 10 + ' mo' : String(Math.round(n));

// URL state uses only letters, digits and hyphens: m = minus, d = decimal point.
function save() {
  const h = ['s' + ti, preset, ...T().fields.map(f => String(v[f.k]).replace('-', 'm').replace('.', 'd'))].join('-');
  try { history.replaceState(null, '', '#' + h); } catch {}
}
function load() {
  const p = location.hash.slice(1).split('-'), i = Number(p[0]?.slice(1));
  ti = p[0]?.[0] === 's' && TEMPLATES[i] ? i : 0;
  v = defaults(); preset = 'base';
  if (p[0]?.[0] === 's' && p.length === T().fields.length + 2) {
    preset = ['base', 'bull', 'bear'].includes(p[1]) ? p[1] : 'base';
    T().fields.forEach((f, j) => { const n = Number(p[j + 2].replace('m', '-').replace('d', '.')); if (n >= f.min && n <= f.max) v[f.k] = n; });
  }
}
function rail() {
  for (const k in bad) delete bad[k];
  ($('tpl') as HTMLSelectElement).value = String(ti);
  $('rail').innerHTML = ['Drivers', 'Macro and rates'].map(g => `<h2>${g}</h2>` + T().fields.filter(f => f.g === g).map(f =>
    `<div class="f"><label for="n-${f.k}">${f.label}</label><span class="n">${f.unit === '$' ? '$' : ''}<input type="number" id="n-${f.k}" data-k="${f.k}" min="${f.min}" max="${f.max}" step="any" value="${v[f.k]}">${f.unit === '%' ? '%' : ''}</span><input type="range" aria-label="${f.label}" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v[f.k]}"></div>`).join('')).join('') + `<p class="dim">${T().fixed}</p>`;
}
function chart() {
  const s = res.series, n = s[0].values.length - 1, all = s.flatMap(x => x.values);
  const lo = Math.min(0, ...all), hi = Math.max(1, ...all);
  const W = Math.max(320, $('chart').clientWidth), H = 300;
  const x = (i: number) => 58 + i / n * (W - 70), y = (q: number) => 12 + (hi - q) / (hi - lo) * (H - 40);
  let o = '';
  for (let i = 0; i <= 4; i++) { const q = lo + (hi - lo) * i / 4; o += `<path class="gl" d="M58 ${y(q)}H${W - 12}"/><text x="52" y="${y(q) + 4}" text-anchor="end">${money(q)}</text>`; }
  for (let i = 0; i <= 5; i++) { const m = Math.round(n * i / 5); o += `<text x="${x(m)}" y="${H - 8}" text-anchor="${i === 5 ? 'end' : 'middle'}">${m} mo</text>`; }
  s.forEach((l, j) => o += `<path fill="none" stroke="${COL[j]}" stroke-width="2.5" d="M${l.values.map((q, i) => x(i).toFixed(1) + ' ' + y(q).toFixed(1)).join('L')}"/>`);
  const mk = res.mark;
  if (mk) o += `<path stroke="#fff" stroke-dasharray="4 4" d="M${x(mk.i)} 12V${H - 28}"/><circle cx="${x(mk.i)}" cy="${y(s[0].values[mk.i])}" r="5" fill="#fff"/><text class="mk" x="${x(mk.i) + (mk.i > n * .6 ? -8 : 8)}" y="24" text-anchor="${mk.i > n * .6 ? 'end' : 'start'}">${mk.label}, month ${mk.i}</text>`;
  $('chart').innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${s.map(a => a.name).join(', ')} over ${n} months">${o}<path id="cur" stroke="#ffb0c0"/></svg>`;
  $('legend').innerHTML = s.map((l, j) => `<span><i style="background:${COL[j]}"></i>${l.name}</span>`).join('');
  const svg = $('chart').firstElementChild as SVGElement;
  svg.onpointermove = e => {
    const i = Math.max(0, Math.min(n, Math.round((e.clientX - svg.getBoundingClientRect().left - 58) / (W - 70) * n)));
    $('cur').setAttribute('d', `M${x(i)} 12V${H - 28}`);
    const t = $('tip'); t.hidden = false; t.style.left = Math.min(x(i) + 12, W - 250) + 'px';
    t.innerHTML = `<b>Month ${i}</b>` + s.map((l, j) => `<div style="color:${COL[j]}">${l.name}: ${money(l.values[i])}</div>`).join('');
  };
  svg.onpointerleave = () => { $('tip').hidden = true; $('cur').removeAttribute('d'); };
}
function draw() {
  const errs = Object.values(bad);
  $('err').textContent = errs.join(' '); $('err').hidden = !errs.length;
  $('out').classList.toggle('stale', errs.length > 0);
  ['base', 'bull', 'bear'].forEach(p => $(p).setAttribute('aria-pressed', String(p === preset)));
  ($('csv') as HTMLButtonElement).disabled = ($('json') as HTMLButtonElement).disabled = errs.length > 0;
  if (errs.length) return;
  res = T().run(v);
  const base = T().run(defaults());
  chart();
  $('kpis').innerHTML = res.kpis.map((k, i) => {
    const b = base.kpis[i], d = k.value - b.value;
    let note = 'Same as base', c = '';
    if (k.text || b.text) { if ((k.text ?? fmt(k.value, k.fmt)) !== (b.text ?? fmt(b.value, b.fmt))) note = 'Base: ' + (b.text ?? fmt(b.value, b.fmt)); }
    else if (Math.abs(d) > .05) { note = (d > 0 ? '+' : '−') + (k.fmt === 'pct' ? Math.abs(d).toFixed(1) + ' pts' : fmt(Math.abs(d), k.fmt)) + ' vs base'; c = k.up ? (d * k.up > 0 ? 'good' : 'badv') : ''; }
    return `<div class="kpi"><span>${k.label}</span><strong>${k.text ?? fmt(k.value, k.fmt)}</strong><small class="${c}">${note}</small></div>`;
  }).join('');
  const tr = tornado(T(), v), max = Math.max(...tr.map(r => Math.max(Math.abs(r.lo), Math.abs(r.hi))), 1e-9);
  const bar = (q: number, cls: string) => `<i class="${cls}" style="${q < 0 ? 'right' : 'left'}:50%;width:${Math.abs(q) / max * 50}%"></i>`;
  $('torTitle').textContent = `What moves ${res.scoreName}: each input ±10%`;
  $('tor').innerHTML = tr.map(r => `<div class="row"><span>${r.label}</span><div class="track">${bar(r.lo, 'lo')}${bar(r.hi, 'hi')}</div><em>${fmt(Math.max(Math.abs(r.lo), Math.abs(r.hi)), res.scoreFmt)}</em></div>`).join('');
  $('note').textContent = Math.abs(tr[0].hi - tr[0].lo) < 1e-6 ? 'No input moves the result at these values. Try a less extreme scenario.' : `Biggest lever: ${tr[0].label.toLowerCase()}. A 10% change moves ${res.scoreName} by up to ${fmt(Math.max(Math.abs(tr[0].lo), Math.abs(tr[0].hi)), res.scoreFmt)}.`;
  $('trap').textContent = res.trap;
  save();
}
async function download(ext: 'csv' | 'json') {
  const rows = [['month', ...res.series.map(s => s.name)], ...res.series[0].values.map((_, i) => [i, ...res.series.map(s => Math.round(s.values[i] * 100) / 100)])];
  const data = ext === 'csv' ? rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n') : JSON.stringify({ template: T().id, preset, inputs: v, kpis: res.kpis, series: res.series }, null, 2);
  const filename = `luma-${T().id}-${preset}.${ext}`;
  try {
    const c = (window as any).claude;
    if (c) { const d = await c.use('downloads'); if (!d) throw 0; await d.save({ filename, data }); }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); }
  } catch { $('msg').textContent = 'The file was not saved.'; }
}
$('tpl').innerHTML = TEMPLATES.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
$('tpl').onchange = e => { ti = +(e.target as HTMLSelectElement).value; v = defaults(); preset = 'base'; rail(); draw(); };
['base', 'bull', 'bear'].forEach(p => $(p).onclick = () => {
  const d = defaults(); // presets change only the scenario assumptions, not your own numbers
  for (const k in T().bull) v[k] = d[k];
  if (p !== 'base') Object.assign(v, p === 'bull' ? T().bull : T().bear);
  preset = p; rail(); draw();
});
$('reset').onclick = () => { v = defaults(); preset = 'base'; rail(); draw(); };
$('csv').onclick = () => download('csv');
$('json').onclick = () => download('json');
$('rail').oninput = e => {
  const el = e.target as HTMLInputElement, f = T().fields.find(x => x.k === el.dataset.k)!, n = el.value === '' ? NaN : +el.value;
  if (!(n >= f.min && n <= f.max)) bad[f.k] = `${f.label}: enter a number from ${f.min} to ${f.max}.`;
  else { delete bad[f.k]; v[f.k] = n; $('rail').querySelectorAll<HTMLInputElement>(`[data-k="${f.k}"]`).forEach(o => { if (o !== el) o.value = String(n); }); }
  el.setAttribute('aria-invalid', String(f.k in bad));
  draw();
};
onhashchange = onresize = null;
addEventListener('hashchange', () => { load(); rail(); draw(); });
addEventListener('resize', draw);
load(); rail(); draw();
