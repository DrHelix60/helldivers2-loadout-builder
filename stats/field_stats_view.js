/**
 * FIELD STATS VIEW
 * - Faction tables kept in DOM (content-visibility) for instant switching.
 * - Search + type filter: a single CSS rule (one style parse, no per-row DOM writes).
 * - Sorting: sort data in JS, re-render the active table (lazy for the others).
 * - Column show/hide: per-column CSS (data-col), a corner toggle on each header,
 *   and a checkbox panel (no persistence — resets each session).
 * - Text selection disabled on the table so cursor-drag pans instead of highlighting.
 */

const TYPES = ['primary', 'secondary', 'grenade', 'stratagem', 'armour', 'booster'];

let currentFaction = 'bugs';
let sortCol = null, sortDir = 'desc';
let searchTerm = '';
let dataStore = {};                 // faction -> {headers, rows}
let renderedKey = {};               // faction -> sort key currently in the DOM
let hiddenCols = new Set();         // header names (reset each session, no persistence)
let enabledTypes = new Set(TYPES);

const cssEscape = s => String(s).replace(/["\\]/g, '\\$&');
const escapeAttr = s => (s || '').toLowerCase().replace(/"/g, '&quot;');

// --- STYLES ---
function injectStyles() {
    if (document.getElementById('field-stats-styles')) return;
    const style = document.createElement('style');
    style.id = 'field-stats-styles';
    style.textContent = `
        #field-stats-table-container,
        #field-stats-table-container th,
        #field-stats-table-container td,
        #field-stats-search { font-family: 'Inter', sans-serif; }

        /* Disable text selection so drag pans the table instead of highlighting cells. */
        #field-stats-table-container { -webkit-user-select: none; -moz-user-select: none; user-select: none; }

        .field-stats-cell {
            padding: 0 !important; border-bottom: 1px solid #1f2937; border-right: 1px solid #1f2937;
            text-align: center; font-family: 'JetBrains Mono', monospace; font-size: 13px;
            font-weight: 400; color: #e2e8f0; height: 48px; min-width: 110px;
        }
        .item-sticky-col {
            position: sticky; left: 0; z-index: 10; background: rgba(0,0,0,0.95); backdrop-filter: blur(8px);
            padding: 0 8px !important; border-bottom: 1px solid #1f2937; border-right: 1px solid #1f2937;
            box-shadow: 2px 0 5px rgba(0,0,0,0.3);
        }
        .field-stats-row:hover { background: rgba(255,255,255,0.03); }

        .faction-table-wrap { content-visibility: hidden; }
        .faction-table-wrap.active { content-visibility: visible; }

        ${TYPES.map(t => `#field-stats-table-container.fs-hide-${t} .field-stats-row[data-type="${t}"] { display: none !important; }`).join('\n        ')}

        /* Sortable / toggleable headers */
        .fs-th { position: sticky; top: 0; cursor: pointer; user-select: none; }
        .fs-th:hover { color: #fff; }
        .fs-th .fs-sort-ind { color: var(--color-amber, #f59e0b); font-size: 9px; margin-left: 3px; }
        .fs-col-hide {
            position: absolute; top: 2px; right: 2px; width: 14px; height: 14px; line-height: 13px;
            text-align: center; font-size: 11px; color: #4b5563; cursor: pointer; border-radius: 3px;
        }
        .fs-col-hide:hover { color: #fff; background: rgba(239,68,68,0.35); }

        /* Controls bar */
        #fs-controls .fs-chip {
            font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; padding: 4px 9px;
            border-radius: 4px; border: 1px solid #374151; color: #6b7280; background: #000; cursor: pointer; white-space: nowrap;
        }
        #fs-controls .fs-chip.active { color: #000; background: var(--color-amber, #f59e0b); border-color: var(--color-amber, #f59e0b); font-weight: 800; }
        #fs-controls .fs-btn {
            font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; padding: 5px 11px; border-radius: 4px;
            border: 1px solid #374151; color: #d1d5db; background: #000; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap;
        }
        #fs-controls .fs-btn:hover { border-color: var(--color-amber, #f59e0b); color: #fff; }

        /* Column panel */
        #fs-col-panel { position: fixed; inset: 0; z-index: 99999; display: none; align-items: center; justify-content: center; padding: 16px; }
        #fs-col-panel.open { display: flex; }
        #fs-col-panel .fs-backdrop { position: absolute; inset: 0; background: rgba(0,0,0,0.8); backdrop-filter: blur(4px); }
        #fs-col-panel .fs-box {
            position: relative; width: 100%; max-width: 440px; max-height: 80vh; background: #0a0a0a; border: 1px solid #333;
            border-radius: 12px; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 20px 60px rgba(0,0,0,0.7);
        }
        #fs-col-panel .fs-box header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #1f2937; }
        #fs-col-panel .fs-box h3 { font-size: 12px; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; color: var(--color-amber, #f59e0b); }
        #fs-col-panel .fs-list { overflow-y: auto; padding: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 2px; }
        @media (max-width: 480px) { #fs-col-panel .fs-list { grid-template-columns: 1fr; } }
        #fs-col-panel label { display: flex; align-items: center; gap: 8px; padding: 7px 9px; font-size: 11px; color: #d1d5db; text-transform: uppercase; letter-spacing: 0.04em; cursor: pointer; border-radius: 5px; }
        #fs-col-panel label:hover { background: rgba(255,255,255,0.05); }
        #fs-col-panel input[type=checkbox] { accent-color: var(--color-amber, #f59e0b); width: 14px; height: 14px; cursor: pointer; }
        #fs-col-panel footer { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid #1f2937; }
        #fs-col-panel footer button { flex: 1; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; padding: 8px; border-radius: 6px; border: 1px solid #374151; background: #000; color: #d1d5db; cursor: pointer; }
        #fs-col-panel footer button:hover { border-color: var(--color-amber, #f59e0b); color: #fff; }

        #field-stats-table-container::-webkit-scrollbar { width: 4px; height: 4px; }
        #field-stats-table-container::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
        #field-stats-table-container::-webkit-scrollbar-thumb { background: var(--color-amber, #f59e0b); border-radius: 0; }
    `;
    document.head.appendChild(style);
}

function styleTagById(id) {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
    return el;
}

// --- COLOUR HELPERS (memoised) ---
const colorCache = new Map();
function lerpColor(a, b, t) {
    const ar = a >> 16, ag = (a >> 8) & 0xff, ab = a & 0xff, br = b >> 16, bg = (b >> 8) & 0xff, bb = b & 0xff;
    return `rgb(${Math.round(ar+t*(br-ar))},${Math.round(ag+t*(bg-ag))},${Math.round(ab+t*(bb-ab))})`;
}
function getCellBg(header, value) {
    const key = `${header}:${value}`;
    if (colorCache.has(key)) return colorCache.get(key);
    const val = parseFloat(value);
    let result = 'rgba(55,65,81,0.4)';
    if (!isNaN(val)) {
        if (['limited_use','ammo_economy','handling'].includes(header)) {
            const stops = [[0.5,0x8B0000],[0.6,0xFF0000],[0.7,0xFFA500],[0.8,0xFFFF00],[0.9,0x008000],[1.0,0x808080]];
            for (let i = 0; i < stops.length - 1; i++) {
                if (val >= stops[i][0] && val <= stops[i+1][0]) { const t = (val-stops[i][0])/(stops[i+1][0]-stops[i][0]); result = lerpColor(stops[i][1], stops[i+1][1], t); break; }
            }
        } else {
            const stops = [[0,0x808080],[1,0x9ACD32],[2,0x008000],[3,0xFFFF00],[4,0xFFA500],[5,0xFF0000]];
            const lo = stops.find(s => s[0] === Math.floor(val)), hi = stops.find(s => s[0] === Math.ceil(val));
            if (lo && hi) result = lerpColor(lo[1], hi[1], val - Math.floor(val));
        }
    }
    colorCache.set(key, result);
    return result;
}

// --- DRAG TO SCROLL (desktop mouse; mobile uses native touch scroll) ---
function makeDraggable(el) {
    let down = false, sx, sy, sl, st;
    el.style.cursor = 'grab';
    el.addEventListener('mousedown', e => {
        if (e.target.closest('input,button,a,.fs-col-hide,.fs-th')) return;
        down = true; el.style.cursor = 'grabbing';
        sx = e.pageX - el.offsetLeft; sy = e.pageY - el.offsetTop; sl = el.scrollLeft; st = el.scrollTop;
    });
    const end = () => { down = false; el.style.cursor = 'grab'; };
    el.addEventListener('mouseleave', end);
    el.addEventListener('mouseup', end);
    el.addEventListener('mousemove', e => {
        if (!down) return; e.preventDefault();
        el.scrollLeft = sl - (e.pageX - el.offsetLeft - sx) * 1.5;
        el.scrollTop  = st - (e.pageY - el.offsetTop  - sy) * 1.5;
    });
}

// --- SORT ---
function sortRows(rows, col, dir) {
    if (!col) return rows;
    const sign = dir === 'asc' ? 1 : -1;
    const out = [...rows];
    out.sort((a, b) => {
        const an = parseFloat(a[col]), bn = parseFloat(b[col]);
        const aN = isNaN(an), bN = isNaN(bn);
        if (aN && bN) return String(a[col] ?? '').localeCompare(String(b[col] ?? '')) * sign;
        if (aN) return 1;   // missing / -- always last
        if (bN) return -1;
        return (an - bn) * sign;
    });
    return out;
}

// --- BUILD TABLE HTML ---
function buildHTML(headers, rows) {
    const isMobile = window.innerWidth < 768;
    const colW = isMobile ? '80px' : '140px';

    const sorted = sortCol === 'item' ? sortRows(rows, 'item', sortDir)
                 : sortCol ? sortRows(rows, sortCol, sortDir) : rows;

    const itemArrow = sortCol === 'item' ? (sortDir === 'asc' ? '▲' : '▼') : '';
    const head = headers.map(h => {
        const arrow = sortCol === h ? (sortDir === 'asc' ? '▲' : '▼') : '';
        return `<th class="fs-th sticky top-0 z-20 bg-gray-900 p-3 border-b border-r border-gray-800
                   font-normal text-center text-[9px] uppercase tracking-tighter text-gray-400 whitespace-nowrap"
            data-col="${escapeAttr(h)}" style="min-width:110px;">
            <span class="fs-th-label">${h.replace(/_/g, ' ')}</span><span class="fs-sort-ind">${arrow}</span>
            <span class="fs-col-hide" data-hide-col="${escapeAttr(h)}" title="Hide column">&times;</span>
        </th>`;
    }).join('');

    const body = sorted.map(row => {
        const name = row.item || '';
        const type = (row.type || '').toLowerCase();
        const cells = headers.map(h =>
            `<td class="field-stats-cell" data-col="${escapeAttr(h)}" style="background-color:${getCellBg(h, row[h])}">${row[h] ?? '--'}</td>`
        ).join('');
        return `<tr class="field-stats-row" data-item-name="${escapeAttr(name)}" data-type="${type}">
            <td class="item-sticky-col" style="width:${colW};min-width:${colW};">
                <div class="flex items-center gap-2 py-1">
                    <div class="w-7 h-7 md:w-8 md:h-8 flex-shrink-0 flex items-center justify-center overflow-hidden">
                        <img src="../common/icons/${row.icon || 'default.png'}" class="w-full h-full object-contain" onerror="this.src='../common/icons/default.png'"/>
                    </div>
                    <div class="flex flex-col text-left overflow-hidden">
                        <span class="font-normal text-[10px] md:text-xs text-white uppercase whitespace-normal leading-tight">${name.toUpperCase()}</span>
                        <span class="text-[8px] text-gray-500 leading-none mt-0.5">${row.type || 'N/A'}</span>
                    </div>
                </div>
            </td>${cells}</tr>`;
    }).join('');

    return `<table class="w-full text-left border-collapse">
        <thead><tr>
            <th class="fs-th sticky left-0 top-0 z-30 bg-gray-950 p-3 border-b border-r border-gray-800
                        font-normal uppercase text-[10px] tracking-widest text-amber-500 whitespace-normal leading-tight"
                data-col="item" style="width:${colW};min-width:${colW};">
                <span class="fs-th-label">Item</span><span class="fs-sort-ind">${itemArrow}</span>
            </th>
            ${head}
        </tr></thead>
        <tbody>${body}</tbody>
    </table>`;
}

function sortKey() { return sortCol ? `${sortCol}:${sortDir}` : 'default'; }

function renderFaction(f) {
    const d = dataStore[f];
    if (!d) return;
    const wrap = document.getElementById(`faction-table-${f}`);
    if (!wrap) return;
    wrap.innerHTML = buildHTML(d.headers, d.rows);
    renderedKey[f] = sortKey();
}
function ensureRendered(f) { if (renderedKey[f] !== sortKey()) renderFaction(f); }

// --- FILTER CSS (search + type combined) ---
function applyRowFilter() {
    const el = styleTagById('field-stats-search-style');
    if (!searchTerm) { el.textContent = ''; return; }
    el.textContent = `.faction-table-wrap.active .field-stats-row { display: none; }
        .faction-table-wrap.active .field-stats-row[data-item-name*="${cssEscape(searchTerm)}"] { display: table-row; }`;
}

function resetView() {
    sortCol = null; sortDir = 'desc'; searchTerm = '';
    hiddenCols.clear();
    enabledTypes = new Set(TYPES);
    const search = document.getElementById('field-stats-search'); if (search) search.value = '';
    renderFaction(currentFaction);
    ['bugs','bots','squids'].forEach(f => { if (f !== currentFaction) renderedKey[f] = null; });
    applyColFilter(); applyTypeFilter(); applyRowFilter(); syncTypeChips();
    const panel = document.getElementById('fs-col-panel');
    if (panel) panel.querySelectorAll('[data-col-cb]').forEach(x => x.checked = true);
}

// --- COLUMN HIDE CSS ---
function applyColFilter() {
    const el = styleTagById('field-stats-col-style');
    el.textContent = [...hiddenCols].map(c => `#field-stats-table-container [data-col="${cssEscape(c)}"] { display: none !important; }`).join('\n');
}

// --- SEARCH (debounced) ---
let searchTimer = null;
function applySearch(raw) {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { searchTerm = (raw || '').toLowerCase().trim(); applyRowFilter(); }, 110);
}

// --- SORT HANDLER ---
function onSort(col) {
    if (sortCol === col) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
    else { sortCol = col; sortDir = 'desc'; }
    renderFaction(currentFaction);                 // re-render active now
    ['bugs','bots','squids'].forEach(f => { if (f !== currentFaction) renderedKey[f] = null; }); // others: lazy
    applyColFilter();                               // re-assert hidden cols on fresh DOM
}

// --- FACTION SWITCH ---
function switchFaction(faction) {
    if (faction === currentFaction) { ensureRendered(faction); return; }
    currentFaction = faction;
    ['bugs','bots','squids'].forEach(f => document.getElementById(`faction-table-${f}`)?.classList.toggle('active', f === faction));
    ensureRendered(faction);
    // Rebuild the column toggle panel for this faction's columns; re-apply visibility.
    const d = dataStore[faction];
    if (d) buildColPanel(d.headers);
    applyColFilter();
    applyRowFilter();
}

// --- TYPE FILTER ---
function applyTypeFilter() {
    const c = document.getElementById('field-stats-table-container');
    if (c) TYPES.forEach(t => c.classList.toggle(`fs-hide-${t}`, !enabledTypes.has(t)));
}
function toggleType(t) {
    const c = document.getElementById('field-stats-table-container');
    if (enabledTypes.has(t)) { enabledTypes.delete(t); c && c.classList.add(`fs-hide-${t}`); }
    else { enabledTypes.add(t); c && c.classList.remove(`fs-hide-${t}`); }
    syncTypeChips();
}
function syncTypeChips() {
    document.querySelectorAll('#fs-controls [data-type-toggle]').forEach(c => c.classList.toggle('active', enabledTypes.has(c.dataset.typeToggle)));
}

// --- COLUMN PANEL ---
function buildColPanel(headers) {
    // Rebuild each time (faction switch changes the column set). Remove any existing panel first.
    const existing = document.getElementById('fs-col-panel');
    if (existing) existing.remove();
    const panel = document.createElement('div');
    panel.id = 'fs-col-panel';
    panel.innerHTML = `
        <div class="fs-backdrop" data-close="1"></div>
        <div class="fs-box">
            <header><h3>Toggle Columns</h3><button data-close="1" style="color:#6b7280;font-size:16px;">&times;</button></header>
            <div class="fs-list">
                ${headers.map(h => `<label><input type="checkbox" data-col-cb="${escapeAttr(h)}" ${hiddenCols.has(h) ? '' : 'checked'}><span>${h.replace(/_/g,' ')}</span></label>`).join('')}
            </div>
            <footer>
                <button data-col-all="show">Show all</button>
                <button data-col-all="hide">Hide all</button>
            </footer>
        </div>`;
    document.body.appendChild(panel);
    panel.addEventListener('click', e => {
        if (e.target.closest('[data-close]')) { panel.classList.remove('open'); return; }
        const cb = e.target.closest('[data-col-cb]');
        if (cb) { const c = cb.dataset.colCb; if (cb.checked) hiddenCols.delete(c); else hiddenCols.add(c); applyColFilter(); return; }
        const all = e.target.closest('[data-col-all]');
        if (all) {
            if (all.dataset.colAll === 'show') hiddenCols.clear(); else headers.forEach(h => hiddenCols.add(h));
            applyColFilter();
            panel.querySelectorAll('[data-col-cb]').forEach(x => x.checked = !hiddenCols.has(x.dataset.colCb));
        }
    });
}
function openColPanel() {
    const panel = document.getElementById('fs-col-panel');
    if (!panel) return;
    panel.querySelectorAll('[data-col-cb]').forEach(x => x.checked = !hiddenCols.has(x.dataset.colCb));
    panel.classList.add('open');
}

// --- CONTROLS BAR ---
function buildControls(container) {
    if (document.getElementById('fs-controls')) return;
    const bar = document.createElement('div');
    bar.id = 'fs-controls';
    bar.className = 'flex flex-wrap items-center gap-x-3 gap-y-2 pb-3';
    bar.innerHTML = `
        <span class="text-[9px] uppercase tracking-widest text-gray-500 mr-1">Types</span>
        ${TYPES.map(t => `<button class="fs-chip ${enabledTypes.has(t) ? 'active' : ''}" data-type-toggle="${t}">${t}</button>`).join('')}
        <span class="mx-1 w-px h-4 bg-gray-800"></span>
        <button class="fs-btn" id="fs-columns-btn"><i class="fas fa-table-columns text-[10px]"></i> Columns</button>
        <button class="fs-btn" id="fs-reset-btn"><i class="fas fa-rotate-left text-[10px]"></i> Reset</button>
    `;
    container.parentElement.insertBefore(bar, container);
    bar.addEventListener('click', e => {
        const chip = e.target.closest('[data-type-toggle]');
        if (chip) { toggleType(chip.dataset.typeToggle); return; }
        if (e.target.closest('#fs-columns-btn')) openColPanel();
        if (e.target.closest('#fs-reset-btn')) resetView();
    });
}

function showError(msg) {
    const c = document.getElementById('field-stats-table-container');
    if (c) c.innerHTML = `<div class="p-12 text-center"><i class="fas fa-triangle-exclamation text-red-500 text-2xl mb-4"></i>
        <p class="text-red-400 text-xs uppercase mb-2 tracking-widest">Database Link Failure</p>
        <p class="text-gray-500 text-[10px] font-mono">${msg}</p></div>`;
}
async function fetchFaction(faction) {
    const res = await fetch(`fetch_stats.php?action=field_stats&faction=${faction}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
}

// --- INIT ---
export async function init() {
    injectStyles();
    const container = document.getElementById('field-stats-table-container');
    if (!container) return;

    container.style.maxHeight = 'calc(100vh - 350px)';
    container.classList.add('overflow-auto', 'relative');
    container.innerHTML = `<div class="flex flex-col justify-center items-center p-12 h-full">
        <i class="fas fa-cog fa-spin text-amber-500 mb-4 text-3xl"></i>
        <p class="text-[10px] text-amber-500 tracking-[0.3em] animate-pulse uppercase">Loading All Faction Data...</p></div>`;

    let bugs, bots, squids;
    try { [bugs, bots, squids] = await Promise.all([fetchFaction('bugs'), fetchFaction('bots'), fetchFaction('squids')]); }
    catch (err) { showError(err.message); return; }

    dataStore = { bugs, bots, squids };
    renderedKey = { bugs: null, bots: null, squids: null };

    container.innerHTML = `
        <div id="faction-table-bugs"   class="faction-table-wrap active"></div>
        <div id="faction-table-bots"   class="faction-table-wrap"></div>
        <div id="faction-table-squids" class="faction-table-wrap"></div>`;

    ['bugs','bots','squids'].forEach(renderFaction);

    buildControls(container);
    buildColPanel(bugs.headers);
    applyColFilter();
    applyTypeFilter();
    applyRowFilter();
    makeDraggable(container);

    // Delegated header clicks: sort, or hide-column via the corner ×.
    container.addEventListener('click', e => {
        const hide = e.target.closest('.fs-col-hide');
        if (hide) { e.stopPropagation(); const c = hide.dataset.hideCol; hiddenCols.add(c); applyColFilter(); return; }
        const th = e.target.closest('.fs-th[data-col]');
        if (th) onSort(th.dataset.col);
    });

    // Faction tabs
    const btns = document.querySelectorAll('.field-tab-btn');
    btns.forEach(btn => btn.onclick = () => {
        btns.forEach(b => b.classList.replace('active', 'inactive'));
        btn.classList.replace('inactive', 'active');
        switchFaction(btn.dataset.faction);
    });

    // Search
    const search = document.getElementById('field-stats-search');
    if (search) search.oninput = e => applySearch(e.target.value);
}