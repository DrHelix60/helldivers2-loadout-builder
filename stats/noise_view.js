/**
 * NOISE PROFILES VIEW (yellow theme)
 *   NOISE PROFILES  — items table (Muzzle + Impact ranges) + enemies hearing table.
 *   NOISE MAP        — left: item dropdown + settings + enemy list; right: contour graph.
 * impact_noise_range semantics:  number = impact of that range | '-' or '0' = no impact | ''/NULL = missing.
 */
const Y = '#eab308';
const COG = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 512 512%22 fill=%22%236b7280%22%3E%3Cpath d=%22M495 328l-46-27c4-15 4-31 0-46l46-27c5-3 8-10 5-16-11-33-30-63-54-87-4-4-11-5-16-2l-46 27c-12-10-25-17-40-23V57c0-6-4-11-10-13-35-7-70-7-104 0-6 2-10 7-10 13v49c-15 6-28 13-40 23l-46-27c-5-3-12-2-16 2-24 24-43 54-54 87-3 6 0 13 5 16l46 27c-4 15-4 31 0 46l-46 27c-5 3-8 10-5 16 11 33 30 63 54 87 4 4 11 5 16 2l46-27c12 10 25 17 40 23v49c0 6 4 11 10 13 35 7 70 7 104 0 6-2 10-7 10-13v-49c15-6 28-13 40-23l46 27c5 3 12 2 16-2 24-24 43-54 54-87 3-6 0-13-5-16zM256 336a80 80 0 110-160 80 80 0 010 160z%22/%3E%3C/svg%3E";
const CATEGORIES = ['all', 'primary', 'secondary', 'grenade', 'stratagem', 'armour', 'human'];
const CAT_ORDER = ['primary', 'secondary', 'grenade', 'stratagem', 'armour', 'misc'];
const FACTIONS = ['bugs', 'bots', 'squids'];

let noiseData = [], enemyHearing = { bugs: [], bots: [], squids: [] }, allItems = [];
let activeCategory = 'all', sortState = { key: null, order: 'asc' };
let enemyFaction = 'bugs', graphFaction = 'bugs', graphItem = null;
let impactDistance = 30, playerPos = 30, graphMode = 'muzzle', activeCase = 'ALL';
let zoomK = 1, panX = 0, panY = 0, sliderMovers = {}, graphData = null;
let animate = false, animRAF = 0, animGeom = null;

function impactInfo(raw) {
    if (raw === null || raw === undefined) return { missing: true, value: 0 };
    const s = String(raw).trim();
    if (s === '') return { missing: true, value: 0 };
    if (s === '-') return { missing: false, value: 0, none: true };
    const n = parseFloat(s);
    if (isNaN(n)) return { missing: true, value: 0 };
    return { missing: false, value: n, none: n === 0 };
}
const escq = s => (s || '').replace(/"/g, '&quot;');
function impactRaw(it){ for (const k of ['impact_range','impact_noise','impact_noise_range']) { if (it && it[k] !== undefined) return it[k]; } return null; }
// tri-state cell classifier: '' / null => missing (unknown), '-'/'--' => na (confirmed N/A), else value
function nz(raw){ if (raw==null) return {state:'missing',num:null,txt:''}; const t=String(raw).trim(); if (t==='') return {state:'missing',num:null,txt:''}; if (t==='-'||t==='--') return {state:'na',num:null,txt:t}; const n=parseFloat(t); return isNaN(n) ? {state:'value',num:null,txt:t} : {state:'value',num:n,txt:t}; }
// Effective impact footprint. Prefer a stated impact_noise; else fall back to the shape params
// (circle => spread+shell halo; line => length x width capsule + shell). r is the reach used for detection.
function impactReach(it){
    const imp = nz(impactRaw(it));
    if (imp.state==='value' && imp.num>0) return { missing:false, r:imp.num, kind:'point', from:'impact' };
    const shape = (nz(it&&it.impact_shape).txt||'').toLowerCase();
    const shell = nz(it&&it.shell_noise).num || 0;
    const spread = nz(it&&it.impact_spread).num, length = nz(it&&it.impact_length).num, width = nz(it&&it.impact_width).num;
    if (shape==='circle' && spread!=null) return { missing:false, r:spread+shell, kind:'circle', spread, shell, from:'shape' };
    if (shape==='line'   && length!=null) return { missing:false, r:length/2+shell, kind:'line', length, width:width||0, shell, from:'shape' };
    if (imp.state==='na') return { missing:false, r:0, kind:'none', from:'na' };   // confirmed no impact, no shape
    return { missing:true, r:0, kind:'missing', from:'missing' };
}
// Draw the impact footprint at a centre. circle => landing disc + shell halo; line => walk rect + shell capsule.
function shapeSVG(cx, cy, reach, sc, col){
    if (reach.kind==='circle'){ const sr=(reach.spread||0)*sc, hr=((reach.spread||0)+(reach.shell||0))*sc;
        return `<circle cx="${cx}" cy="${cy}" r="${hr.toFixed(1)}" fill="${col}" fill-opacity="0.05" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 4"/><circle cx="${cx}" cy="${cy}" r="${sr.toFixed(1)}" fill="${col}" fill-opacity="0.12" stroke="${col}" stroke-width="1"/>`; }
    if (reach.kind==='line'){ const halfL=(reach.length/2)*sc, halfW=((reach.width||0)/2)*sc, sh=(reach.shell||0)*sc;
        return `<rect x="${(cx-halfL-sh).toFixed(1)}" y="${(cy-halfW-sh).toFixed(1)}" width="${(reach.length*sc+2*sh).toFixed(1)}" height="${((reach.width||0)*sc+2*sh).toFixed(1)}" rx="${(halfW+sh).toFixed(1)}" fill="${col}" fill-opacity="0.05" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 4"/><rect x="${(cx-halfL).toFixed(1)}" y="${(cy-halfW).toFixed(1)}" width="${(reach.length*sc).toFixed(1)}" height="${((reach.width||0)*sc).toFixed(1)}" rx="${Math.min(halfW,8).toFixed(1)}" fill="${col}" fill-opacity="0.12" stroke="${col}" stroke-width="1"/>`; }
    return `<circle cx="${cx}" cy="${cy}" r="${(reach.r*sc).toFixed(1)}" fill="${col}" fill-opacity="0.05" stroke="${col}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
}
function txtCell(raw){ const z=nz(raw); if(z.state==='missing')return '<span class=\"text-red-500 font-bold text-[9px]\">MISSING</span>'; if(z.state==='na')return '<span class="text-gray-600">—</span>'; return `<span class="text-gray-300 uppercase">${z.txt}</span>`; }
function dimCell(raw){ const z=nz(raw); if(z.state==='missing')return '<span class=\"text-red-500 font-bold text-[9px]\">MISSING</span>'; if(z.state==='na')return '<span class="text-gray-600">—</span>'; return z.num!=null ? `<span class="text-sky-400">${z.num}m</span>` : `<span class="text-gray-300">${z.txt}</span>`; }
// TEMP text-match for area barrages (real data now lives in impact_shape/spread/length/width).
function barrageProfile(item){ const n=((item&&item.name)||'').toLowerCase();
    if (n.includes('walking barrage')) return { kind:'walking', width:45, length:125, shells:8 };
    if (n.includes('barrage')) return { kind:'area', width:45, length:0, shells:8 };
    return null; }

function injectStyles() {
    if (document.getElementById('noise-view-styles')) return;
    const st = document.createElement('style'); st.id = 'noise-view-styles';
    st.textContent = `
        #noise-view [class*="scroll"]::-webkit-scrollbar { width: 4px; height: 4px; }
        #noise-view [class*="scroll"]::-webkit-scrollbar-track { background: rgba(0,0,0,0.4); }
        #noise-view [class*="scroll"]::-webkit-scrollbar-thumb { background: ${Y}; }
        #noise-view .n-card { background: #000; border: 1px solid #1f2937; border-radius: 8px; }
        #noise-view .ctl-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.16em; color: #6b7280; display: block; margin-bottom: 4px; }
        #graph-item-btn { display: flex; align-items: center; gap: 8px; width: 100%; }
        #graph-item-panel { position: absolute; z-index: 9999; top: 0; left: calc(100% + 8px); width: 760px; max-width: 92vw; max-height: 70vh; overflow-y: auto;
            background: #050505; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px; box-shadow: 0 0 60px rgba(0,0,0,0.95); padding: 6px; }
        #graph-item-panel .gi-cat { font-size: 8px; font-weight: 900; letter-spacing: 0.18em; text-transform: uppercase; color: ${Y}; padding: 8px 8px 4px; position: sticky; top: -6px; background: #050505; }
        #graph-item-panel .gi-opt { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; padding: 6px 4px; border-radius: 5px; cursor: pointer; }
        #graph-item-panel .gi-opt { background: #000; } #graph-item-panel .gi-opt:hover { background: rgba(255,255,255,0.09); }
        #graph-item-panel .gi-opt.gi-disabled { cursor: not-allowed; opacity: 0.4; position: relative; }
        #graph-item-panel .gi-opt.gi-disabled:hover { background: #000; }
        #graph-item-panel .gi-opt.gi-disabled::after { content: ''; position: absolute; inset: 3px; pointer-events: none; background: linear-gradient(to top right, transparent calc(50% - 1px), rgba(239,68,68,0.9) calc(50% - 1px), rgba(239,68,68,0.9) calc(50% + 1px), transparent calc(50% + 1px)); }
        #graph-item-panel .gi-opt img { width: 22px; height: 22px; object-fit: contain; flex-shrink: 0; }
        #graph-item-panel .gi-opt span { font-size: 9px; color: #e5e7eb; text-transform: uppercase; line-height: 1.15; }
        #noise-tooltip { position: fixed; z-index: 100000; pointer-events: none; opacity: 0; transition: opacity 0.1s; background: linear-gradient(180deg,#0d0d0d,#050505);
            border: 1px solid rgba(234,179,8,0.5); border-radius: 8px; padding: 10px 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.9); min-width: 160px; }
        #noise-tooltip.show { opacity: 1; }
        #noise-tooltip .nt-head { display: flex; align-items: center; gap: 8px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 6px; margin-bottom: 6px; }
        #noise-tooltip .nt-head img { width: 26px; height: 26px; object-fit: contain; }
        #noise-tooltip .nt-name { font-size: 11px; font-weight: 900; color: #fff; text-transform: uppercase; }
        #noise-tooltip .nt-row { display: flex; justify-content: space-between; gap: 16px; font-size: 10px; font-family: 'JetBrains Mono', monospace; }
        #noise-tooltip .nt-row span:first-child { color: #9ca3af; text-transform: uppercase; }
        #noise-graph-svg text { font-family: 'JetBrains Mono', monospace; }
        #noise-graph-svg.rings-focus .enemy-ico { opacity: 0.12; }
        #noise-graph-svg.rings-focus .enemy-ico.on-ring { opacity: 1; }
        #noise-graph-svg .ico-label { opacity: 0; transition: opacity 0.16s ease; pointer-events: none; }
        #noise-graph-svg .enemy-ico.on-ring .ico-label { opacity: 1; }
        #noise-graph-svg .ring-hit { cursor: help; }
        #noise-graph-svg .enemy-ico.anim-glow rect { stroke:#fff !important; stroke-width:1.4 !important; }
        #noise-graph-svg .enemy-ico.anim-glow { filter: drop-shadow(0 0 3px rgba(255,255,255,0.9)); }
        #noise-view .anim-pulse { pointer-events:none; }`;
    document.head.appendChild(st);
}

function getLoudnessColor(l) { l = (l || '').toLowerCase();
    if (l.includes('extremely')) return 'text-red-500'; if (l.includes('very')) return 'text-yellow-400';
    if (l.includes('loud')) return 'text-yellow-600'; if (l.includes('quiet')) return 'text-emerald-500'; return 'text-gray-500'; }
const getLoudnessBg = l => getLoudnessColor(l).replace('text-', 'bg-');
function getWidthPercent(r) { const v = parseFloat((r ?? '0').toString().replace(/[^0-9.]/g, '')); return Math.min(100, (isNaN(v) ? 0 : v) * 2); }
function noiseBg(v){ v = parseFloat(v) || 0; return v < 17.5 ? 'bg-green-500' : v < 31 ? 'bg-yellow-500' : v < 47 ? 'bg-orange-500' : 'bg-red-500'; }
// value cell with an in-cell magnitude bar (missing => MISSING, '-' => dash, number => coloured bar)
function barTd(raw, valColor){ const z = nz(raw);
    if (z.state === 'missing') return `<td class="text-right px-3 text-[10px] font-mono"><span class="text-red-500">MISSING</span></td>`;
    if (z.state === 'na') return `<td class="text-right px-3 text-[10px] font-mono"><span class="text-gray-600">—</span></td>`;
    if (z.num == null) return `<td class="text-right px-3 text-[10px] font-mono"><span class="text-gray-300">${z.txt}</span></td>`;
    return `<td class="text-right px-3 relative overflow-hidden"><div class="absolute inset-y-1 left-0 ${noiseBg(z.num)} rounded-r opacity-30" style="width:${getWidthPercent(z.num)}%"></div><span class="relative text-sm font-mono" style="color:${valColor}">${z.num}m</span></td>`; }
function hmColor(m) { const v = parseFloat(m) || 1; if (v >= 1.3) return 'text-red-500'; if (v >= 1.1) return 'text-yellow-400'; if (v <= 0.8) return 'text-emerald-500'; return 'text-gray-300'; }

function wireSlider(id, onSelect) {
    const el = document.getElementById(id); if (!el) return;
    const move = (opt) => { if (!opt) return; const hl = el.querySelector('.slider-highlight'), sr = el.getBoundingClientRect(), tr = opt.getBoundingClientRect();
        if (hl && tr.width) { hl.style.width = `${tr.width}px`; hl.style.transform = `translateX(${tr.left - sr.left}px)`; }
        el.querySelectorAll('.slider-option').forEach(o => o.classList.toggle('active', o === opt)); };
    el.querySelectorAll('.slider-option').forEach(o => o.onclick = () => { move(o); onSelect(o.dataset.val); });
    sliderMovers[id] = () => move(el.querySelector('.slider-option.active') || el.querySelector('.slider-option'));
    requestAnimationFrame(sliderMovers[id]);
}

// ---------------- ITEMS TABLE ----------------
function renderNoiseTable(data) {
    const c = document.getElementById('noise-data-container'); if (!c) return;
    if (!data || !data.length) { c.innerHTML = `<div class="h-[600px] flex items-center justify-center text-gray-600 uppercase text-[10px] tracking-widest">No signatures.</div>`; return; }
    const ff = document.getElementById('feet-first-toggle')?.checked ?? false;
    const rows = data.map(item => {
        const name = item.name || '', cls = item['class'] || '', loud = item.loudness || '', icon = item.icon || 'default.png';
        const range = item.range != null ? item.range : 0, isHuman = Boolean(item.is_human);
        const ow = getWidthPercent(range), rn = parseFloat(range) || 0, imp = impactInfo(impactRaw(item)), rz = nz(item.range);
        const dr = (ff && isHuman) ? rn / 2 : rn, dw = (ff && isHuman) ? ow / 2 : ow;
        let muzTd;
        if (rz.state === 'missing') muzTd = `<td class="text-right px-3 text-[10px] font-mono"><span class="text-red-500">MISSING</span></td>`;
        else if (rz.state === 'na') muzTd = `<td class="text-right px-3 text-[10px] font-mono"><span class="text-gray-600">—</span></td>`;
        else muzTd = `<td class="text-right px-3 relative overflow-hidden"><div class="noise-bar absolute inset-y-1 left-0 ${noiseBg(dr)} rounded-r opacity-30 transition-all duration-500" style="width:${dw}%" data-orig-width="${ow}"></div><div class="relative flex flex-col items-end"><span class="text-sm text-white radius-val font-mono">${dr}m</span>${isHuman ? `<span class="text-[8px] text-yellow-500 reduced-indicator ${ff ? '' : 'hidden'}">(-50%)</span>` : ''}</div></td>`;
        return `<tr class="noise-row group hover:bg-white/5" data-name="${name.toLowerCase()}" data-is-human="${isHuman}" data-range="${rn}" data-impact="${imp.value}">
            <td class="text-center px-2 md:px-3"><div class="w-10 h-10 md:w-12 md:h-12 mx-auto flex items-center justify-center overflow-hidden"><img src="../common/icons/${icon}" class="h-full w-full object-contain group-hover:scale-110 transition-transform" onerror="this.onerror=null;this.src='${COG}'"></div></td>
            <td class="px-3"><div class="flex flex-col"><span class="text-xs uppercase text-white leading-tight">${name || '—'}</span><span class="text-[9px] text-gray-500 uppercase tracking-tighter">${cls}</span></div></td>
            <td class="text-center px-3"><span class="text-[9px] uppercase tracking-widest ${getLoudnessColor(loud)}">${loud || '—'}</span></td>
            ${muzTd}
            ${barTd(impactRaw(item), '#38bdf8')}
            <td class="text-center px-3 text-[10px]">${txtCell(item.impact_shape)}</td>
            ${barTd(item.shell_noise, '#38bdf8')}
            <td class="text-right px-3 text-[10px] font-mono">${dimCell(item.impact_spread)}</td>
            <td class="text-right px-3 text-[10px] font-mono">${dimCell(item.impact_length)}</td>
            <td class="text-right px-3 text-[10px] font-mono">${dimCell(item.impact_width)}</td></tr>`;
    }).join('');
    c.innerHTML = `<div class="h-full overflow-auto noise-scroll"><table class="ministry-table w-full min-w-[800px]" id="noise-main-table">
        <thead class="sticky top-0 z-30 bg-black/95 backdrop-blur-md border-b border-gray-800">
            <tr>
                <th colspan="5"></th>
                <th colspan="5" style="border-bottom:2px solid #38bdf8;text-align:center;font-size:8px;font-weight:700;letter-spacing:0.2em;color:#38bdf8;text-transform:uppercase;padding:3px 4px 4px;">Area Noise Model</th>
            </tr>
            <tr>
                <th class="w-14 md:w-16"></th>
                <th class="text-left cursor-pointer hover:text-white sort-trigger select-none" data-sort="name">Item <i class="fas fa-sort ml-1 opacity-30"></i></th>
                <th class="text-center">Class</th>
                <th class="text-right cursor-pointer hover:text-white sort-trigger select-none" data-sort="range">Muzzle Noise <i class="fas fa-sort ml-1 opacity-30"></i></th>
                <th class="text-right cursor-pointer hover:text-white sort-trigger select-none" data-sort="impact">Impact Noise <i class="fas fa-sort ml-1 opacity-30"></i></th>
                <th class="text-center">Shape</th>
                <th class="text-right">Shell Noise</th>
                <th class="text-right">Spread</th>
                <th class="text-right">Length</th>
                <th class="text-right">Width</th>
            </tr></thead>
        <tbody class="divide-y divide-gray-900">${rows}</tbody></table></div>`;
    attachSortListeners();
    if (sortState.key) { const th = c.querySelector(`.sort-trigger[data-sort="${sortState.key}"]`); if (th) { th.dataset.order = sortState.order; const i = th.querySelector('i'); if (i) i.className = `fas fa-sort-${sortState.order === 'asc' ? 'up' : 'down'} ml-1 text-white opacity-100`; } }
}
function attachSortListeners() {
    const table = document.getElementById('noise-main-table'); if (!table) return;
    const trs = table.querySelectorAll('.sort-trigger');
    trs.forEach(th => th.addEventListener('click', () => {
        const key = th.dataset.sort, order = th.dataset.order === 'asc' ? 'desc' : 'asc'; th.dataset.order = order; sortState = { key, order };
        trs.forEach(o => { if (o !== th) { o.dataset.order = ''; const i = o.querySelector('i'); if (i) i.className = 'fas fa-sort ml-1 opacity-30'; } });
        const icon = th.querySelector('i'); if (icon) icon.className = `fas fa-sort-${order === 'asc' ? 'up' : 'down'} ml-1 text-white opacity-100`;
        const tb = table.querySelector('tbody'); const num = key === 'range' || key === 'impact';
        Array.from(tb.querySelectorAll('tr')).sort((a, b) => { const va = num ? (parseFloat(a.dataset[key]) || 0) : (a.dataset.name || ''), vb = num ? (parseFloat(b.dataset[key]) || 0) : (b.dataset.name || '');
            return order === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1); }).forEach(r => tb.appendChild(r));
    }));
}
function applyFeetFirstLogic() {
    const on = document.getElementById('feet-first-toggle')?.checked ?? false;
    document.querySelectorAll('.noise-row[data-is-human="true"]').forEach(row => {
        const orig = parseFloat(row.dataset.range) || 0, bar = row.querySelector('.noise-bar'), origW = parseFloat(bar?.dataset.origWidth ?? 0), val = row.querySelector('.radius-val'), ind = row.querySelector('.reduced-indicator');
        if (val) val.textContent = on ? `${orig / 2}m` : `${orig}m`; if (ind) ind.classList.toggle('hidden', !on); if (bar) bar.style.width = `${on ? origW / 2 : origW}%`; });
}
function applyFilters() {
    const term = (document.getElementById('noise-search')?.value || '').toLowerCase();
    renderNoiseTable(noiseData.filter(item => { const nm = (item.name || '').toLowerCase();
        const ok = activeCategory === 'all' || (activeCategory === 'human' ? Boolean(item.is_human) : item.filter_cat === activeCategory); return nm.includes(term) && ok; }));
}

// ---------------- ENEMIES TABLE ----------------
function renderEnemyTable() {
    const c = document.getElementById('enemy-hearing-container'); if (!c) return;
    const list = enemyHearing[enemyFaction] || [];
    const rows = list.map(e => `<tr class="hover:bg-white/5"><td class="px-3 py-1.5"><div class="flex items-center gap-2"><img src="../common/icons/${e.icon || 'default.png'}" class="w-6 h-6 object-contain flex-shrink-0" onerror="this.onerror=null;this.src='${COG}'"><span class="text-[11px] text-white uppercase leading-tight">${e.enemy}</span></div></td>
        <td class="px-3 py-1.5 text-right"><span class="font-mono text-sm font-bold ${hmColor(e.hearing_mult)}">${(+e.hearing_mult).toFixed(2)}x</span></td></tr>`).join('');
    c.innerHTML = `<div class="h-full overflow-y-auto noise-scroll"><table class="w-full"><thead class="sticky top-0 z-20 bg-black/95 backdrop-blur-md border-b border-gray-800"><tr>
        <th class="text-left px-3 py-2 text-[9px] uppercase tracking-widest text-yellow-500">Enemy</th><th class="text-right px-3 py-2 text-[9px] uppercase tracking-widest text-yellow-500">Hearing</th></tr></thead>
        <tbody class="divide-y divide-gray-900">${rows || '<tr><td class="p-8 text-center text-gray-600 text-[10px] uppercase tracking-widest" colspan="2">No hearing data</td></tr>'}</tbody></table></div>`;
}

// ---------------- ITEM DROPDOWN ----------------
function renderItemDropdownButton() {
    const btn = document.getElementById('graph-item-btn'); if (!btn) return; const it = findItem(graphItem);
    btn.innerHTML = it ? `<img src="../common/icons/${it.icon || 'default.png'}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='${COG}'"><span class="text-[11px] text-white uppercase">${it.name}</span><i class="fas fa-chevron-down text-[10px] text-gray-600 ml-auto"></i>`
        : `<span class="text-[11px] text-gray-500 uppercase">Select item…</span><i class="fas fa-chevron-down text-[10px] text-gray-600 ml-auto"></i>`;
}
function buildItemPanel() {
    const panel = document.getElementById('graph-item-panel'); if (!panel) return;
    const src = allItems.length ? allItems : noiseData;
    const byCat = {};
    src.forEach(i => { let cat = (i.type || i.filter_cat || 'misc').toLowerCase().trim(); if (cat === 'armor') cat = 'armour'; (byCat[cat] = byCat[cat] || []).push(i); });
    const cols = ['primary', 'secondary', 'grenade', 'stratagem', 'armour', 'booster'];
    panel.innerHTML = `<div style="position:sticky;top:-6px;z-index:5;background:#050505;padding:2px 2px 6px;margin-bottom:2px;"><input id="graph-item-search" type="text" placeholder="Search items…" autocomplete="off" style="width:100%;background:#000;border:1px solid #374151;border-radius:5px;padding:6px 9px;color:#fff;font-size:11px;outline:none;"></div><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:6px;">` + cols.map(cat => {
        const l = (byCat[cat] || []).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
        return `<div><div class="gi-cat">${cat}</div>` + l.map(i => {
            const has = (nz(i.range).num || 0) > 0 || impactReach(i).r > 0;
            const dn = (i.name || '').toLowerCase().replace(/"/g, '&quot;');
            return `<div class="gi-opt${has ? '' : ' gi-disabled'}" data-name="${dn}"${has ? ` data-item="${escq(i.name)}"` : ''} title="${escq(i.name)}${has ? '' : ' — no noise data'}"><img src="../common/icons/${i.icon || 'default.png'}" onerror="this.onerror=null;this.src='${COG}'"><span>${i.name}</span></div>`;
        }).join('') + `</div>`;
    }).join('') + `</div>`;
    panel.querySelectorAll('.gi-opt[data-item]').forEach(o => o.onclick = (e) => { e.stopPropagation(); graphItem = o.dataset.item; renderItemDropdownButton(); panel.classList.add('hidden'); renderGraph(); renderEnemyList(); });
    const search = document.getElementById('graph-item-search');
    if (search) search.addEventListener('input', () => {
        const q = search.value.toLowerCase().trim();
        panel.querySelectorAll('.gi-opt').forEach(o => { o.style.display = (!q || (o.dataset.name || '').includes(q)) ? '' : 'none'; });
        panel.querySelectorAll('.gi-cat').forEach(cat => { const col = cat.parentElement; const vis = Array.from(col.querySelectorAll('.gi-opt')).some(o => o.style.display !== 'none'); cat.style.display = vis ? '' : 'none'; });
    });
}

function findItem(name) { return allItems.find(i => i.name === name) || noiseData.find(i => i.name === name); }
function caseEnemies() { return enemyHearing[graphFaction] || []; }

// ---------------- ENEMY LIST (left column) ----------------
function renderEnemyList() {
    const wrap = document.getElementById('noise-enemy-list'); if (!wrap) return;
    const item = findItem(graphItem);
    const enemies = caseEnemies().filter(e => (parseFloat(e.hearing_mult) || 0) > 0);
    if (!item || !enemies.length) { wrap.innerHTML = '<div class="text-gray-600 text-[10px] uppercase tracking-widest p-3 text-center">No enemies for this selection.</div>'; return; }
    const muzzle = parseFloat(item.range) || 0, imp = impactInfo(item.impact_range), pos = playerPos, D = impactDistance, mode = graphMode;
    const rows = enemies.map(e => {
        const m = parseFloat(e.hearing_mult) || 1, mR = muzzle * m, iR = imp.value * m;
        let det = false; if (pos > 0) { if (mode === 'muzzle') det = mR >= pos; else if (mode === 'impact') det = imp.value > 0 && iR >= pos; else det = mR >= pos || (imp.value > 0 && Math.abs(pos - D) <= iR); }
        const dot = pos > 0 ? `<span class="inline-block w-2 h-2 rounded-full flex-shrink-0" style="background:${det ? '#ef4444' : '#22c55e'}"></span>` : '';
        return `<div class="flex items-center gap-2 px-2 py-1.5 border-b border-gray-900">${dot}
            <img src="../common/icons/${e.icon || 'default.png'}" class="w-6 h-6 object-contain flex-shrink-0" onerror="this.onerror=null;this.src='${COG}'">
            <span class="text-[11px] text-white uppercase flex-grow leading-tight">${e.enemy}</span>
            <span class="font-mono text-[11px] font-bold flex-shrink-0" style="color:${Y}">${mR.toFixed(1)}m</span>
            ${imp.value > 0 ? `<span class="font-mono text-[11px] font-bold text-sky-400 flex-shrink-0 w-12 text-right">${iR.toFixed(1)}m</span>` : ''}</div>`;
    }).join('');
    wrap.innerHTML = `<div class="flex items-center gap-2 px-2 py-1.5 text-[8px] uppercase tracking-widest text-gray-500 border-b border-gray-800">
        <span class="flex-grow">Enemy · hears at</span><span style="color:${Y}">Muzzle</span>${imp.value > 0 ? '<span class="text-sky-400 w-12 text-right">Impact</span>' : ''}</div>
        <div class="flex-1 min-h-0 overflow-y-auto noise-scroll">${rows}</div>`;
}

// ---------------- CONTOUR GRAPH ----------------
function tooltipEl() { let t = document.getElementById('noise-tooltip'); if (!t) { t = document.createElement('div'); t.id = 'noise-tooltip'; document.body.appendChild(t); } return t; }
function renderItemComponents() {
    const el = document.getElementById('noise-item-components'); if (!el) return;
    const it = findItem(graphItem); if (!it) { el.innerHTML=''; return; }
    const miss = '<span class="text-red-500">MISSING</span>', na = '<span class="text-gray-600">—</span>';
    const fmtN = (raw, col) => { const z=nz(raw); return z.state==='missing'?miss:z.state==='na'?na:`<span style="color:${col||'#38bdf8'}">${z.num!=null?z.num+'m':z.txt}</span>`; };
    const fmtT = (raw) => { const z=nz(raw); return z.state==='missing'?miss:z.state==='na'?na:`<span class="text-gray-300 uppercase">${z.txt}</span>`; };
    const tile = (label, valHTML)=>`<div class="bg-black/40 border border-gray-800 rounded p-1.5 text-center"><div class="text-[7px] uppercase tracking-widest text-gray-500 mb-1 leading-none">${label}</div><div class="text-sm font-bold font-mono leading-none">${valHTML}</div></div>`;
    el.innerHTML = `<div class="flex items-center gap-2 px-1 pb-1"><span class="text-[8px] uppercase tracking-widest text-gray-500">Noise components</span></div>
        <div class="grid grid-cols-3 gap-1.5">
            ${tile('Muzzle', fmtN(it.range, Y))}${tile('Impact', fmtN(impactRaw(it)))}${tile('Shell', fmtN(it.shell_noise))}
            ${tile('Shape', fmtT(it.impact_shape))}${tile('Spread', fmtN(it.impact_spread))}${tile('Length', fmtN(it.impact_length))}
            ${tile('Width', fmtN(it.impact_width))}
        </div>`;
}

function renderGraph() {
    const container = document.getElementById('noise-graph-container'); if (!container) return;
    renderItemComponents();
    const item = findItem(graphItem);
    const enemies = caseEnemies().filter(e => (parseFloat(e.hearing_mult) || 0) > 0);
    const empty = (m) => { container.innerHTML = `<div class="h-[560px] flex items-center justify-center text-gray-600 uppercase text-[10px] tracking-widest">${m}</div>`; };
    if (!item) return empty('Select an item to plot.');
    const mz = nz(item.range), muzzleMissing = mz.state === 'missing', muzzle = mz.num != null ? mz.num : 0;
    const reach = impactReach(item), impact = reach.r;
    if (!enemies.length) return empty('No detection data for this selection.');
    const mode = graphMode, pos = playerPos, D = impactDistance;
    if (mode === 'muzzle') { if (muzzleMissing) return empty('MISSING DATA — muzzle noise not set for this item.'); if (muzzle <= 0) return empty('This item makes no muzzle noise.'); }
    if (mode === 'impact') { if (reach.missing) return empty('MISSING DATA — impact noise not set for this item.'); if (reach.r <= 0) return empty('This item has no impact noise.'); }
    if (mode === 'combined' && muzzleMissing && reach.missing) return empty('MISSING DATA — no noise data for this item.');

    const data = enemies.map((e, i) => { const m = parseFloat(e.hearing_mult) || 1;
        return { i, enemy: e.enemy, icon: e.icon, mult: m, muzzleR: muzzle * m, impactR: impact * m, angle: (i * (2 * Math.PI / enemies.length)) - Math.PI / 2 }; });

    const S = 620, pad = 30;
    const grad = (cx, cy, sc) => `<defs><radialGradient id="noise-bg-grad" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${62.5 * sc}" spreadMethod="pad">
        <stop offset="0" stop-color="#22c55e"/><stop offset="0.20" stop-color="#22c55e"/><stop offset="0.28" stop-color="#eab308"/><stop offset="0.44" stop-color="#eab308"/>
        <stop offset="0.52" stop-color="#f97316"/><stop offset="0.68" stop-color="#f97316"/><stop offset="0.76" stop-color="#ef4444"/><stop offset="0.92" stop-color="#ef4444"/>
        <stop offset="1" stop-color="#991b1b"/></radialGradient></defs><rect x="${-S}" y="${-S}" width="${3 * S}" height="${3 * S}" fill="url(#noise-bg-grad)" opacity="0.35"/>`;
    const gridR = (cx, cy, maxR, sc) => { let g = ''; for (let m = 10; m <= maxR + 5; m += 10) { const rr = m * sc; g += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="rgba(255,255,255,0.045)" stroke-width="1"/>`; if (m % 20 === 0) g += `<text x="${cx + 3}" y="${cy - rr + 10}" fill="#3a3a3a" font-size="8">${m}m</text>`; } return g; };
    const tipOf = d => `data-name="${escq(d.enemy)}" data-icon="${escq(d.icon || '')}" data-muz="${d.muzzleR.toFixed(1)}" data-imp="${impact > 0 ? d.impactR.toFixed(1) : ''}" data-mult="${d.mult.toFixed(2)}"`;
    // icon counter-scales with zoom (stays constant size -> spreads out as you zoom in)
    const icon = (x, y, d, stroke, dash, sz, ring) => `<g class="enemy-ico" data-idx="${d.i}" data-ring="${ring}" data-cx="${x}" data-cy="${y}" transform="translate(${x} ${y}) scale(${1 / zoomK})" ${tipOf(d)}>
        <rect x="${-sz / 2 - 2}" y="${-sz / 2 - 2}" width="${sz + 4}" height="${sz + 4}" rx="3" fill="#0a0a0a" stroke="${stroke}" stroke-width="1" ${dash ? 'stroke-dasharray="3 2"' : ''}/>
        <image href="../common/icons/${d.icon || 'default.png'}" x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" onerror="this.setAttribute('href','${COG}')"/>
        <text class="ico-label" x="${sz / 2 + 5}" y="4" font-size="12" fill="#fff" style="paint-order:stroke;stroke:#000;stroke-width:3;stroke-linejoin:round;">${escq(d.enemy)}</text></g>`;

    let inner;
    if (mode !== 'combined') {
        // EMIT-AND-REACH: item at centre emits a fixed noise ring; enemies sit at their physical
        // distance / hearing-mult (a keener ear sits proportionally closer). Detected = inside the noise ring.
        const isImp = mode === 'impact', noise = isImp ? impact : muzzle, accent = isImp ? '#38bdf8' : Y;
        const dist = pos > 0 ? pos : 30, cx = S / 2, cy = S / 2;
        const eOf = d => dist / (d.mult || 1);
        const maxR = Math.max(noise, ...data.map(eOf), 1) * 1.15, sc = (S - 2 * pad) / (2 * maxR);
        let rings = '', icos = ''; data.forEach(d => { const er = eOf(d), rr = er * sc, ex = cx + rr * Math.cos(d.angle), ey = cy + rr * Math.sin(d.angle);
            const det = er <= noise + 0.001, sk = det ? '#ef4444' : '#22c55e';
            rings += `<line x1="${cx}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="${det ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.07)'}" stroke-width="1"/>`;
            icos += icon(ex, ey, d, sk, isImp, 22, mode); });
        const nr = noise * sc;
        const shapeMode = isImp && reach.from === 'shape';
        const ringLabel = !isImp ? `${noise}m muzzle noise` : reach.kind === 'line' ? `${reach.length}×${reach.width||0}m walk +${reach.shell}m shell` : reach.kind === 'circle' ? `${reach.spread}m spread +${reach.shell}m shell` : `${noise}m impact noise`;
        const noiseRing = (shapeMode ? shapeSVG(cx, cy, reach, sc, accent) : `<circle cx="${cx}" cy="${cy}" r="${nr}" fill="${accent}" fill-opacity="0.05" stroke="${accent}" stroke-width="1.5" stroke-dasharray="5 4"/>`) + `<text x="${cx}" y="${(cy - nr - 6).toFixed(1)}" text-anchor="middle" fill="${accent}" font-size="10">${ringLabel}</text><text x="${cx}" y="${cy + 30}" text-anchor="middle" fill="#6b7280" font-size="9">enemies @ ${dist}m</text>`;
        const centre = `<rect x="${cx - 18}" y="${cy - 18}" width="36" height="36" rx="4" fill="#000" stroke="${accent}" stroke-width="2"/><image href="../common/icons/${item.icon || 'default.png'}" x="${cx - 14}" y="${cy - 14}" width="28" height="28"/>`;
        animGeom = { combined:false, mode, px:cx, py:cy, sc, srcR: nr, enemies: data.map(d=>({idx:d.i, rpx:eOf(d)*sc})) };
        inner = `<g id="noise-zoom-layer" transform="translate(${panX} ${panY}) scale(${zoomK})">${gridR(cx, cy, maxR, sc)}${noiseRing}${rings}${icos}${centre}</g>`;
    } else {
        // OPTION A — two real emitters. Muzzle noise from the player, impact noise from the landing
        // point D away (toward the enemies). Enemies are `dist` from you, so |dist - D| from the impact.
        // Shown against BOTH sources at (distance-to-source / hearing-mult); a fixed noise ring per source.
        const hasImp = impact > 0, dist = pos > 0 ? pos : 30, dImp = Math.abs(dist - D);
        const muzReach = Math.max(muzzle, ...data.map(d => dist / (d.mult || 1)), 1);
        const impReach = hasImp ? Math.max(impact, ...data.map(d => dImp / (d.mult || 1)), 1) : 0;
        const eX = muzReach + D + impReach, eY = 2 * Math.max(muzReach, impReach), sc = (S - 2 * pad) / Math.max(eX, eY, 1);
        const px = pad + muzReach * sc, py = S / 2, ix = px + D * sc, iy = S / 2;
        let mg = '', ig = '', mgi = '', igi = '';
        data.forEach(d => {
            const emr = dist / (d.mult || 1), mr = emr * sc, dM = emr <= muzzle + 0.001, ex = px + mr * Math.cos(d.angle), ey = py + mr * Math.sin(d.angle);
            mg += `<line x1="${px}" y1="${py}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${dM ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.06)'}" stroke-width="1"/>`;
            mgi += icon(ex, ey, d, dM ? '#ef4444' : '#22c55e', false, 22, 'muzzle');
            if (hasImp) { const eir = dImp / (d.mult || 1), ir = eir * sc, dI = eir <= impact + 0.001, irx = ix + ir * Math.cos(d.angle), iry = iy + ir * Math.sin(d.angle);
                ig += `<line x1="${ix}" y1="${iy}" x2="${irx.toFixed(1)}" y2="${iry.toFixed(1)}" stroke="${dI ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.06)'}" stroke-width="1"/>`;
                igi += icon(irx, iry, d, dI ? '#ef4444' : '#22c55e', true, 20, 'impact'); }
        });
        const mnr = muzzle * sc, inr = hasImp ? impact * sc : 0;
        const impLabel = reach.kind === 'line' ? `${reach.length}×${reach.width||0}m +${reach.shell}m` : reach.kind === 'circle' ? `${reach.spread}m +${reach.shell}m` : `${impact}m impact`;
        const impVis = !hasImp ? '' : ((reach.from === 'shape')
            ? shapeSVG(ix, iy, reach, sc, '#38bdf8') + `<text x="${ix}" y="${(iy - inr - 6).toFixed(1)}" text-anchor="middle" fill="#38bdf8" font-size="10">${impLabel}</text>`
            : `<circle cx="${ix}" cy="${iy}" r="${inr.toFixed(1)}" fill="#38bdf8" fill-opacity="0.05" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${ix}" y="${(iy - inr - 6).toFixed(1)}" text-anchor="middle" fill="#38bdf8" font-size="10">${impact}m impact</text>`);
        const rings = `<circle cx="${px}" cy="${py}" r="${mnr.toFixed(1)}" fill="${Y}" fill-opacity="0.05" stroke="${Y}" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${px}" y="${(py - mnr - 6).toFixed(1)}" text-anchor="middle" fill="${Y}" font-size="10">${muzzle}m muzzle</text>` + impVis;
        const path = hasImp ? `<line x1="${px}" y1="${py}" x2="${ix}" y2="${iy}" stroke="rgba(56,189,248,0.6)" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${((px + ix) / 2).toFixed(1)}" y="${py - 8}" text-anchor="middle" fill="#38bdf8" font-size="9">throw ${D}m</text>` : '';
        const centre = `<rect x="${px - 18}" y="${py - 18}" width="36" height="36" rx="4" fill="#000" stroke="${Y}" stroke-width="2"/><image href="../common/icons/${item.icon || 'default.png'}" x="${px - 14}" y="${py - 14}" width="28" height="28"/>${hasImp ? `<rect x="${ix - 5}" y="${iy - 5}" width="10" height="10" fill="#38bdf8" transform="rotate(45 ${ix} ${iy})"/>` : ''}<text x="${px}" y="${(py + muzReach * sc + 16).toFixed(1)}" text-anchor="middle" fill="#6b7280" font-size="9">enemies @ ${dist}m</text>`;
        animGeom = { combined:true, px, py, ix, iy, sc, muzzleSrcR: mnr, impactSrcR: inr, singleR: inr, shellR: (reach.shell || 0) * sc, barrage: barrageProfile(item), enemies: data.map(d=>({idx:d.i, mRpx:(dist/(d.mult||1))*sc, iRpx:(dImp/(d.mult||1))*sc})) };
        inner = `<g id="noise-zoom-layer" transform="translate(${panX} ${panY}) scale(${zoomK})">${gridR(px, py, muzReach, sc)}${path}<g class="muzzle-group">${mg}${mgi}</g><g class="impact-group">${ig}${igi}</g>${rings}${centre}</g>`;
    }
    graphData = { data, impact };
    container.innerHTML = `<div class="relative">
        <div class="absolute top-2 right-2 z-10 flex gap-2">
            <button id="graph-animate-btn" class="text-[9px] uppercase tracking-widest border rounded px-2 py-1 ${animate ? 'text-black bg-yellow-500 border-yellow-500' : 'text-gray-400 bg-black/70 border-gray-700 hover:border-yellow-500'}"><i class="fas fa-satellite-dish mr-1"></i>Animate</button>
            <button id="graph-zoom-reset" class="text-[9px] uppercase tracking-widest text-gray-400 bg-black/70 border border-gray-700 rounded px-2 py-1 hover:border-yellow-500">Reset view</button>
        </div>
        <svg id="noise-graph-svg" viewBox="0 0 ${S} ${S}" class="w-full block" style="aspect-ratio:1/1;max-height:calc(100vh - 150px);background:#000;border-radius:8px;cursor:grab;touch-action:none;">${inner}</svg></div>`;
    wireGraphHover(); wireGraphZoomPan();
    const ab = document.getElementById('graph-animate-btn'); if (ab) ab.onclick = () => { animate = !animate; renderGraph(); };
    stopAnim(); if (animate) startAnim();
}
// ---------------- NOISE ANIMATION (looping pulses + barrage shells) ----------------
function stopAnim() {
    if (animRAF) cancelAnimationFrame(animRAF); animRAF = 0;
    const svg = document.getElementById('noise-graph-svg'); if (!svg) return;
    svg.querySelectorAll('.anim-pulse').forEach(e => e.remove());
    svg.querySelectorAll('.enemy-ico.anim-glow').forEach(g => g.classList.remove('anim-glow'));
}
function startAnim() {
    const svg = document.getElementById('noise-graph-svg'), layer = document.getElementById('noise-zoom-layer');
    if (!svg || !layer || !animGeom) return;
    const G = animGeom, NS = 'http://www.w3.org/2000/svg';
    const mk = (a) => { const e = document.createElementNS(NS, 'circle'); e.setAttribute('class', 'anim-pulse'); for (const k in a) e.setAttribute(k, a[k]); layer.appendChild(e); return e; };
    const setGlow = (idx, ring, on) => { const g = svg.querySelector(`.enemy-ico[data-idx="${idx}"][data-ring="${ring}"]`); if (g) g.classList.toggle('anim-glow', on); };
    const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2);
    const muzP = mk({ cx: G.px, cy: G.py, r: 0, fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0 });
    let impP = null, ball = null, shells = [];
    const bar = G.combined ? G.barrage : null;
    if (G.combined) {
        ball = mk({ cx: G.px, cy: G.py, r: 4.5, fill: '#fff', stroke: 'none', opacity: 0 });
        if (bar) { const n = bar.shells || 8, len = bar.length || 0, wid = bar.width || 0;
            for (let i = 0; i < n; i++) { let cx, cy;
                if (bar.kind === 'walking') { const along = i * (len / n) + Math.random() * (len / n), perp = (Math.random() - 0.5) * wid; cx = G.ix + along * G.sc; cy = G.iy + perp * G.sc; }
                else { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * (wid / 2); cx = G.ix + Math.cos(a) * r * G.sc; cy = G.iy + Math.sin(a) * r * G.sc; }
                shells.push({ el: mk({ cx, cy, r: 0, fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.5, opacity: 0 }) }); }
        } else impP = mk({ cx: G.ix, cy: G.iy, r: 0, fill: 'none', stroke: '#38bdf8', 'stroke-width': 2, opacity: 0 });
    }
    const P = G.combined ? { m0: 150, m1: 900, tv0: 150, tv1: 750, i0: 750, i1: bar ? 2750 : 1650, end: bar ? 3850 : 2650 } : { m0: 150, m1: 1100, end: 2400 };
    const shellR = Math.max(4, G.shellR || 20);
    let cycleStart = null;
    const frame = (now) => {
        if (cycleStart === null) cycleStart = now;
        let t = now - cycleStart;
        if (t >= P.end) { cycleStart = now; t = 0; svg.querySelectorAll('.enemy-ico.anim-glow').forEach(g => g.classList.remove('anim-glow')); shells.forEach(sh => sh.el.setAttribute('opacity', 0)); }
        const muzMax = G.combined ? G.muzzleSrcR : G.srcR, muzRing = G.combined ? 'muzzle' : G.mode;
        if (t < P.m0) muzP.setAttribute('opacity', 0);
        else { const p = ease((t - P.m0) / (P.m1 - P.m0)), r = p * muzMax; muzP.setAttribute('r', r.toFixed(1)); muzP.setAttribute('opacity', (t < P.m1 ? 0.85 * (1 - p * 0.45) : 0.14).toFixed(2));
            G.enemies.forEach(e => { const rr = G.combined ? e.mRpx : e.rpx; if (r >= rr) setGlow(e.idx, muzRing, true); }); }
        if (G.combined) {
            if (t >= P.tv0 && t < P.tv1) { const p = (t - P.tv0) / (P.tv1 - P.tv0); ball.setAttribute('cx', (G.px + (G.ix - G.px) * p).toFixed(1)); ball.setAttribute('cy', (G.py + (G.iy - G.py) * p).toFixed(1)); ball.setAttribute('opacity', 1); } else ball.setAttribute('opacity', 0);
            if (bar) {
                const span = P.i1 - P.i0, dur = 520;
                shells.forEach((sh, i) => { const st = P.i0 + i * ((span - dur) / (shells.length - 1 || 1)), lt = t - st;
                    if (lt >= 0 && lt < dur) { const p = ease(lt / dur); sh.el.setAttribute('r', (p * shellR).toFixed(1)); sh.el.setAttribute('opacity', (0.9 * (1 - p)).toFixed(2)); }
                    else if (t < P.i0 || t >= P.end) sh.el.setAttribute('opacity', 0); });
                if (t >= P.i1) { const fp = (G.singleR || 0) + (G.shellR || 0); G.enemies.forEach(e => { if (e.iRpx <= fp) setGlow(e.idx, 'impact', true); }); }
            } else if (impP) {
                if (t < P.i0) impP.setAttribute('opacity', 0);
                else { const p = ease((t - P.i0) / (P.i1 - P.i0)), r = p * G.impactSrcR; impP.setAttribute('r', r.toFixed(1)); impP.setAttribute('opacity', (t < P.i1 ? 0.85 * (1 - p * 0.45) : 0.14).toFixed(2));
                    G.enemies.forEach(e => { if (r >= e.iRpx) setGlow(e.idx, 'impact', true); }); }
            }
        }
        animRAF = requestAnimationFrame(frame);
    };
    animRAF = requestAnimationFrame(frame);
}
function wireGraphHover() {
    const svg = document.getElementById('noise-graph-svg'); if (!svg) return; const tip = tooltipEl();
    const mg = svg.querySelector('.muzzle-group'), ig = svg.querySelector('.impact-group');
    const posTip = (e) => { tip.style.left = (e.clientX + 16) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; };
    svg.querySelectorAll('.enemy-ico').forEach(g => {
        g.addEventListener('mouseenter', () => { if (svg.classList.contains('rings-focus')) return;
            tip.innerHTML = `<div class="nt-head"><img src="../common/icons/${g.dataset.icon || 'default.png'}" onerror="this.onerror=null;this.src='${COG}'"><span class="nt-name">${g.dataset.name}</span></div>
                <div class="nt-row"><span>Hearing</span><span style="color:${Y}">${g.dataset.mult}x</span></div><div class="nt-row"><span>Muzzle</span><span style="color:${Y}">${g.dataset.muz}m</span></div>${g.dataset.imp ? `<div class="nt-row"><span>Impact</span><span style="color:#38bdf8">${g.dataset.imp}m</span></div>` : ''}`;
            tip.classList.add('show'); });
        g.addEventListener('mousemove', posTip);
        g.addEventListener('mouseleave', () => { if (!svg.classList.contains('rings-focus')) tip.classList.remove('show'); });
        // click an enemy on a ring -> isolate that ring's group, dim the other
        if (mg && ig) g.addEventListener('click', (e) => { e.stopPropagation(); const inM = mg.contains(g);
            mg.setAttribute('opacity', inM ? '1' : '0.15'); ig.setAttribute('opacity', inM ? '0.15' : '1'); });
    });
    // hover a ring line -> grey other icons, reveal on-ring icons + their name labels, subtle glow
    const radOf = (d, ring) => ring === 'impact' ? d.impactR : d.muzzleR;
    svg.querySelectorAll('.ring-hit').forEach(r => {
        r.addEventListener('mouseenter', () => {
            const ring = r.dataset.ring, r0 = radOf(graphData.data[+r.dataset.idx], ring), col = ring === 'impact' ? '#38bdf8' : Y;
            const onIdx = new Set(graphData.data.filter(d => Math.abs(radOf(d, ring) - r0) < 0.05).map(d => d.i));
            svg.querySelectorAll(`.enemy-ico[data-ring="${ring}"]`).forEach(g => { if (onIdx.has(+g.dataset.idx)) g.classList.add('on-ring'); });
            svg.classList.add('rings-focus');
            const rl = svg.querySelector(`.ring-line[data-idx="${r.dataset.idx}"][data-ring="${ring}"]`);
            if (rl) { rl.setAttribute('stroke', col); rl.setAttribute('stroke-width', '1.5'); rl.style.filter = `drop-shadow(0 0 2px ${col})`; }
        });
        r.addEventListener('mouseleave', () => {
            svg.querySelectorAll('.enemy-ico.on-ring').forEach(g => g.classList.remove('on-ring'));
            svg.querySelectorAll('.ring-line').forEach(rl => { rl.setAttribute('stroke', rl.dataset.base); rl.setAttribute('stroke-width', '1'); rl.style.filter = ''; });
            svg.classList.remove('rings-focus');
        });
    });
    // click empty space -> clear group isolation
    svg.addEventListener('click', (e) => { if (e.target.closest('.enemy-ico') || e.target.closest('.ring-hit')) return;
        if (mg) mg.setAttribute('opacity', '1'); if (ig) ig.setAttribute('opacity', '1'); });
}

function wireGraphZoomPan() {
    const svg = document.getElementById('noise-graph-svg'), layer = document.getElementById('noise-zoom-layer'); if (!svg || !layer) return; const S = 620;
    const apply = () => { layer.setAttribute('transform', `translate(${panX} ${panY}) scale(${zoomK})`);
        svg.querySelectorAll('.enemy-ico').forEach(g => g.setAttribute('transform', `translate(${g.dataset.cx} ${g.dataset.cy}) scale(${1 / zoomK})`)); };
    svg.addEventListener('wheel', (e) => { e.preventDefault(); const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * S, my = (e.clientY - r.top) / r.height * S;
        const f = e.deltaY < 0 ? 1.12 : 1 / 1.12, nk = Math.min(8, Math.max(0.5, zoomK * f)); panX = mx - (mx - panX) * (nk / zoomK); panY = my - (my - panY) * (nk / zoomK); zoomK = nk; apply(); }, { passive: false });
    let drag = false, sx, sy, spx, spy;
    svg.addEventListener('mousedown', (e) => { if (e.target.closest('.enemy-ico')) return; drag = true; svg.style.cursor = 'grabbing'; sx = e.clientX; sy = e.clientY; spx = panX; spy = panY; });
    const end = () => { drag = false; svg.style.cursor = 'grab'; }; svg.addEventListener('mouseup', end); svg.addEventListener('mouseleave', end);
    svg.addEventListener('mousemove', (e) => { if (!drag) return; const r = svg.getBoundingClientRect(); panX = spx + (e.clientX - sx) / r.width * S; panY = spy + (e.clientY - sy) / r.height * S; apply(); });
    const reset = document.getElementById('graph-zoom-reset'); if (reset) reset.onclick = () => { zoomK = 1; panX = 0; panY = 0; apply(); };
}

function updateModeUI() {
    const w = document.getElementById('impact-dist-wrap'); if (w) w.style.display = graphMode === 'combined' ? '' : 'none';
    const t = document.getElementById('player-pos-title'); if (t) t.textContent = 'Enemy Distance';
}
function switchSubtab(name) {
    document.getElementById('noise-subview-table')?.classList.toggle('hidden', name !== 'table');
    document.getElementById('noise-subview-graph')?.classList.toggle('hidden', name !== 'graph');
    if (name === 'graph') { if (!graphItem) { const f = (allItems.length ? allItems : noiseData).find(i => (parseFloat(i.range) || 0) > 0); graphItem = f ? f.name : null; renderItemDropdownButton(); }
        ['graph-faction-slider', 'graph-mode-slider'].forEach(id => sliderMovers[id] && sliderMovers[id]()); updateModeUI(); renderGraph(); renderEnemyList(); }
}

export async function load() {
    const container = document.getElementById('noise-view'); if (!container) return; injectStyles();
    const facSlider = (id) => `<div class="slider-container !bg-black/60 !border-gray-800 min-w-max" id="${id}"><div class="slider-highlight !bg-yellow-500"></div>
        ${FACTIONS.map(f => `<div class="slider-option ${f === 'bugs' ? 'active' : ''} !px-3 !py-1 !text-[9px] flex items-center gap-1.5" data-val="${f}"><img src="../common/icons/${f}.png" class="w-3.5 h-3.5 object-contain">${f}</div>`).join('')}</div>`;

    container.innerHTML = `
        <div class="flex justify-center mb-4"><div class="slider-container !bg-black/60 !border-gray-800 w-max" id="noise-subtab-slider"><div class="slider-highlight !bg-yellow-500"></div>
            <div class="slider-option active !px-4 !py-1.5 !text-[10px]" data-val="table"><i class="fas fa-table-list mr-1"></i> Noise Profiles</div>
            <div class="slider-option !px-4 !py-1.5 !text-[10px]" data-val="graph"><i class="fas fa-circle-nodes mr-1"></i> Noise Map</div></div></div>

        <div id="noise-subview-table">
            <div class="n-card !py-2 !px-4 flex flex-wrap items-center gap-3 mb-4">
                <div class="flex items-center gap-2 flex-shrink-0 border-r border-gray-800 pr-3"><i class="fas fa-sliders-h text-yellow-500 text-[10px]"></i><h2 class="text-[10px] font-black uppercase tracking-[0.2em] text-white">Filters</h2></div>
                <div class="overflow-x-auto flex-grow"><div class="slider-container !bg-black/60 !border-gray-800 min-w-max" id="noise-cat-slider"><div class="slider-highlight !bg-yellow-500"></div>
                    ${CATEGORIES.map(cat => `<div class="slider-option ${cat === 'all' ? 'active' : ''} !px-3 !py-1 !text-[9px]" data-val="${cat}">${cat === 'human' ? '<i class="fas fa-shoe-prints mr-1"></i>' : ''}${cat}</div>`).join('')}</div></div>
                <label class="flex items-center gap-2 cursor-pointer group bg-black/40 border border-gray-800 rounded px-3 py-1.5 hover:border-yellow-500 flex-shrink-0"><input type="checkbox" id="feet-first-toggle" class="h-3 w-3 rounded bg-gray-900 border-gray-700 text-yellow-500"><span class="text-[9px] font-black uppercase text-gray-500 group-hover:text-yellow-500 whitespace-nowrap">Feet First</span></label>
                <div class="relative w-full md:w-44"><input type="text" id="noise-search" placeholder="FILTER ITEMS..." class="bg-black border border-gray-800 rounded px-3 py-1.5 pl-8 text-[10px] text-white focus:border-yellow-500 outline-none w-full"><i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-700 text-[9px]"></i></div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:h-[calc(100vh-205px)] lg:min-h-0">
                <div class="lg:col-span-2 n-card !p-0 overflow-hidden flex flex-col min-h-0"><div id="noise-data-container" class="flex-1 min-h-0"><div class="h-full flex flex-col items-center justify-center"><i class="fas fa-signal fa-spin text-yellow-500 mb-4 text-3xl"></i><p class="text-[10px] text-yellow-500 tracking-[0.3em] animate-pulse uppercase">Calibrating...</p></div></div></div>
                <div class="lg:col-span-1 n-card !p-0 overflow-hidden flex flex-col min-h-0"><div class="flex items-center gap-2 p-2 border-b border-gray-800 flex-wrap"><span class="text-[9px] uppercase tracking-widest text-gray-500 mr-1">Hearing</span>${facSlider('enemy-faction-slider')}</div><div id="enemy-hearing-container" class="flex-grow min-h-0"></div></div>
            </div>
        </div>

        <div id="noise-subview-graph" class="hidden"><div class="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-150px)] lg:min-h-0">
            <div class="w-full lg:w-[300px] flex-shrink-0 space-y-3 lg:flex lg:flex-col lg:min-h-0">
                <div class="n-card p-3 space-y-3">
                    <div><div class="relative"><button id="graph-item-btn" class="bg-black border border-gray-700 rounded px-3 py-2 hover:border-yellow-500"></button><div id="graph-item-panel" class="hidden"></div></div></div>
                    <div id="noise-item-components"></div>
                    <div><div class="slider-container !bg-black/60 !border-gray-800 min-w-max" id="graph-mode-slider"><div class="slider-highlight !bg-yellow-500"></div>
                        <div class="slider-option active !px-3 !py-1 !text-[9px]" data-val="muzzle">Muzzle</div><div class="slider-option !px-3 !py-1 !text-[9px]" data-val="impact">Impact</div><div class="slider-option !px-3 !py-1 !text-[9px]" data-val="combined">Combined</div></div></div>
                    <div>${facSlider('graph-faction-slider')}</div>
                    <div id="impact-dist-wrap" style="display:none;"><div class="flex items-center justify-between"><span class="ctl-label !mb-0">Impact Distance</span><span class="text-[10px] font-mono text-sky-400" id="impact-dist-label">${impactDistance}m</span></div><input type="range" id="graph-impact-dist" min="0" max="120" value="${impactDistance}" class="w-full accent-sky-500 mt-1"></div>
                    <div><div class="flex items-center justify-between"><span class="ctl-label !mb-0" id="player-pos-title">Enemy Distance</span><span class="text-[10px] font-mono text-white" id="player-pos-label">30m</span></div><input type="range" id="graph-player-pos" min="5" max="150" value="30" class="w-full accent-white mt-1"></div>
                </div>
                <div class="n-card p-2 lg:flex-1 lg:min-h-0 flex flex-col"><div id="noise-enemy-list" class="flex-1 min-h-0 flex flex-col"></div></div>
            </div>
            <div class="w-full lg:flex-1 n-card p-3 lg:h-full lg:min-h-0"><div id="noise-graph-container"><div class="h-[560px] flex items-center justify-center text-gray-600 uppercase text-[10px] tracking-widest">Loading...</div></div></div>
        </div></div>`;

    container.querySelectorAll('#noise-subtab-slider .slider-option').forEach(() => {});
    wireSlider('noise-subtab-slider', switchSubtab);
    wireSlider('noise-cat-slider', (v) => { activeCategory = v; applyFilters(); });
    wireSlider('enemy-faction-slider', (v) => { enemyFaction = v; renderEnemyTable(); });
    wireSlider('graph-faction-slider', (v) => { graphFaction = v; renderGraph(); renderEnemyList(); });
    wireSlider('graph-mode-slider', (v) => { graphMode = v; updateModeUI(); renderGraph(); renderEnemyList(); });
    updateModeUI();

    document.getElementById('noise-search')?.addEventListener('input', applyFilters);
    document.getElementById('feet-first-toggle')?.addEventListener('change', applyFeetFirstLogic);
    const itemBtn = document.getElementById('graph-item-btn'), itemPanel = document.getElementById('graph-item-panel');
    itemBtn?.addEventListener('click', (e) => { e.stopPropagation(); const willShow = itemPanel?.classList.contains('hidden'); itemPanel?.classList.toggle('hidden'); if (willShow) { const si = document.getElementById('graph-item-search'); if (si) { si.value = ''; si.dispatchEvent(new Event('input')); setTimeout(() => si.focus(), 0); } } });
    itemPanel?.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => itemPanel?.classList.add('hidden'));
    document.getElementById('graph-impact-dist')?.addEventListener('input', (e) => { impactDistance = parseInt(e.target.value, 10) || 0; const l = document.getElementById('impact-dist-label'); if (l) l.textContent = `${impactDistance}m`; renderGraph(); renderEnemyList(); });
    document.getElementById('graph-player-pos')?.addEventListener('input', (e) => { playerPos = parseInt(e.target.value, 10) || 5; const l = document.getElementById('player-pos-label'); if (l) l.textContent = `${playerPos}m`; renderGraph(); renderEnemyList(); });

    try {
        const [n, eh, ai] = await Promise.all([
            fetch('fetch_stats.php?action=noise_data').then(r => r.json()),
            fetch('fetch_stats.php?action=enemy_hearing').then(r => r.json()),
            fetch('fetch_stats.php?action=all_items').then(r => r.json()).catch(() => [])
        ]);
        if (n.error) throw new Error(n.error);
        noiseData = Array.isArray(n) ? n : [];
        enemyHearing = (eh && !eh.error) ? eh : { bugs: [], bots: [], squids: [] };
        allItems = (Array.isArray(ai) ? ai : []).map(r => ({
            name: r.name != null ? r.name : r.item,
            range: r.range != null ? r.range : r.noise_range,
            impact_range: r.impact_range != null ? r.impact_range : (r.impact_noise != null ? r.impact_noise : r.impact_noise_range),
            impact_shape: r.impact_shape, impact_spread: r.impact_spread, impact_length: r.impact_length, impact_width: r.impact_width, shell_noise: r.shell_noise,
            icon: r.icon,
            type: (r.type || r.filter_cat || '').toString()
        })).filter(r => r.name);
        applyFilters(); renderEnemyTable(); buildItemPanel();
        const f = (allItems.length ? allItems : noiseData).find(i => (parseFloat(i.range) || 0) > 0); graphItem = f ? f.name : null; renderItemDropdownButton();
    } catch (e) {
        console.error('Noise load error:', e);
        const dc = document.getElementById('noise-data-container'); if (dc) dc.innerHTML = `<div class="h-[600px] flex flex-col items-center justify-center"><i class="fas fa-triangle-exclamation text-red-500 text-2xl mb-4"></i><p class="text-red-400 text-xs uppercase tracking-widest mb-1">Database Link Failure</p><p class="text-gray-600 text-[10px] font-mono">${e.message}</p></div>`;
    }
}