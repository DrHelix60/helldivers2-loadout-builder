/**
 * ENEMY STATS VIEW
 *
 * Faction toggle -> enemy picker -> every part of that enemy with every column
 * from the `enemy_stats` table, rendered dynamically.
 *
 * Data source (injected by stats.php):
 *   window.preloadedEnemyStats : { faction -> { enemy -> [ part row, ... ] } }
 *   window.enemyStatsList      : { faction -> [ { enemy, icon }, ... ] }
 * Faction keys are lowercase: 'bugs' | 'bots' | 'squids'.
 */

const FACTIONS = [
    { key: 'bugs',   label: 'BUGS',   icon: 'bugs.png'   },
    { key: 'bots',   label: 'BOTS',   icon: 'bots.png'   },
    { key: 'squids', label: 'SQUIDS', icon: 'squids.png' },
];

// Columns not shown as data cells: internal id, the selection context (faction/enemy),
// and icon (rendered inside the Part cell). Everything else is shown dynamically.
const HIDDEN_COLS = ['id', 'faction', 'enemy', 'icon'];

let currentFaction = 'bugs';
let currentEnemy = null;
let pickerOpen = false;

// Data is loaded once from the AJAX endpoint (fetch_stats.php?action=enemy_stats),
// matching how every other view on this page loads its data.
let STATS = {};   // faction -> enemy -> [ part rows ]
let LIST  = {};   // faction -> [ {enemy, icon} ]
let REACT = {};   // lowercased enemy name -> { threshold, interrupt, stagger, duration }
let loaded = false;

const getStats = () => STATS;
const getList  = () => LIST;

const humanize = (k) => String(k).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const pretty   = (s) => String(s || '').replace(/_/g, ' ');
const cellText = (v) => (v === null || v === undefined || String(v).trim() === '') ? '\u2014' : String(v);
const esc = (v) => String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// Enemy dropdown icon comes from the enemy NAME (e.g. ../common/icons/fleshmob.png), not the part icon.
const enemyIcon = (name) => '../common/icons/' + String(name || '').toLowerCase().replace(/\s+/g,'_') + '.png';
const NA_ = '<span class="es-na">\u2014</span>';
// Data cell: blank => MISSING DATA (red); a stored '-' stays a dash; comma values render every slot
// so empty slots are visible (fixes "3 numbers instead of 4").
const dataCell = (v) => {
    const s = (v === null || v === undefined) ? '' : String(v).trim();
    if (s === '') return '<span class="es-missing">MISSING DATA</span>';
    if (s === '-' || s === '--') return NA_;
    if (s.indexOf(',') !== -1) {
        return '<span class="es-csv">' + s.split(',').map(x => x.trim()).map(x =>
            x === '' ? '<span class="es-slot">&middot;</span>'
            : (x === '-' || x === '--') ? NA_
            : esc(x)
        ).join('<span class="es-comma">, </span>') + '</span>';
    }
    return esc(s);
};

function injectStyles() {
    if (document.getElementById('enemy-stats-styles')) return;
    const style = document.createElement('style');
    style.id = 'enemy-stats-styles';
    style.textContent = `
        #enemy-view, #enemy-view th, #enemy-view td, #enemy-view input { font-family: 'Inter', sans-serif; }
        .es-table { width: 100%; border-collapse: collapse; background: #000; }
        .es-th {
            background: #0a0a0a; color: var(--color-amber, #EAB308);
            font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.05em;
            padding: 10px 12px; border-bottom: 1px solid #1f2937; border-right: 1px solid #1f2937;
            white-space: nowrap; text-align: center; position: sticky; top: 0; z-index: 5;
        }
        .es-cell {
            font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #e2e8f0;
            text-align: center; padding: 0 12px; height: 46px; white-space: nowrap;
            border-bottom: 1px solid #1f2937; border-right: 1px solid #1f2937;
        }
        .es-th.es-part-col, .es-cell.es-part-col {
            position: sticky; left: 0; z-index: 6; text-align: left;
            box-shadow: 2px 0 5px rgba(0,0,0,0.3);
        }
        .es-th.es-part-col { z-index: 7; }
        .es-cell.es-part-col { background: rgba(0,0,0,0.95); backdrop-filter: blur(8px); }
        .es-row:hover .es-cell { background: rgba(255,255,255,0.03); }
        .es-missing { color: #ef4444; font-weight: 800; font-size: 9px; letter-spacing: 0.06em; }
        .es-na { color: #475569; }
        .es-csv .es-slot { color: #64748b; }
        .es-comma { color: #64748b; }
        .es-react-wrap { flex-shrink: 0; }
        .es-rt-title { font-size: 8px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.12em; color: var(--color-amber, #EAB308); margin-bottom: 3px; }
        .es-rt { border-collapse: collapse; font-family: 'JetBrains Mono', monospace; font-size: 9px; }
        .es-rt th, .es-rt td { border: 1px solid #1f2937; padding: 1px 6px; text-align: center; color: #cbd5e1; height: 18px; }
        .es-rt th { color: #64748b; font-weight: 700; background: #0a0a0a; }
        .es-rt .es-rt-tier { text-align: left; color: #94a3b8; text-transform: uppercase; font-size: 8px; }
        .es-rt .es-missing { font-size: 7px; letter-spacing: 0; }
        .es-picker-list::-webkit-scrollbar { width: 4px; }
        .es-picker-list::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
        .es-picker-list::-webkit-scrollbar-thumb { background: var(--color-amber, #EAB308); }
    `;
    document.head.appendChild(style);
}

function render() {
    const container = document.getElementById('enemy-view');
    if (!container) return;
    injectStyles();

    container.innerHTML = `
        <div class="terminal-card !p-6 space-y-6">
            <div class="flex flex-col md:flex-row md:items-center gap-6 border-b border-gray-800 pb-4">
                <div class="tab-header-container !py-0 !gap-4" id="es-faction-toggle">
                    ${FACTIONS.map(f => `
                        <div class="tab-title es-faction-btn ${f.key === currentFaction ? 'active' : 'inactive'}" data-faction="${f.key}">
                            <img src="../common/icons/${f.icon}" alt="${f.label}">
                            <h2 class="text-sm font-black uppercase tracking-tight">${f.label}</h2>
                        </div>`).join('')}
                </div>

                <div class="relative w-full md:w-72" id="es-picker">
                    <div id="es-picker-btn" class="flex items-center justify-between w-full h-12 px-3 bg-[#0a0a0a] border border-gray-700 rounded cursor-pointer hover:bg-[#1a1a1a] transition-colors">
                        <div class="flex items-center gap-3 overflow-hidden">
                            <div id="es-picker-icon" class="w-7 h-7 flex-shrink-0 flex items-center justify-center bg-gray-900 rounded border border-gray-800"></div>
                            <span id="es-picker-label" class="text-sm font-bold uppercase text-white truncate">Select Enemy...</span>
                        </div>
                        <i class="fas fa-chevron-down text-xs text-gray-600 ml-2"></i>
                    </div>
                    <div id="es-picker-list" class="hidden es-picker-list absolute mt-1 w-full bg-black border border-gray-700 rounded shadow-xl max-h-72 overflow-y-auto z-50">
                        <div class="p-2 sticky top-0 z-20 bg-black border-b border-gray-800">
                            <input id="es-picker-search" type="text" placeholder="Search..." class="w-full bg-gray-900 text-white text-xs p-2 rounded border border-gray-700 focus:border-amber-500 outline-none">
                        </div>
                        <div id="es-picker-options"></div>
                    </div>
                </div>

                <div id="es-react" class="es-react-wrap"></div>
            </div>

            <div id="es-table-container" class="overflow-x-auto custom-scroll"></div>
        </div>
    `;

    wireFactionToggle();
    wirePicker();

    const list = getList()[currentFaction] || [];
    currentEnemy = list.length ? list[0].enemy : null;
    renderPickerOptions('');
    updatePickerButton();
    renderTable();
}

function wireFactionToggle() {
    document.querySelectorAll('#es-faction-toggle .es-faction-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const fac = btn.dataset.faction;
            if (fac === currentFaction) return;
            currentFaction = fac;
            document.querySelectorAll('#es-faction-toggle .es-faction-btn').forEach(b => {
                const on = b.dataset.faction === fac;
                b.classList.toggle('active', on);
                b.classList.toggle('inactive', !on);
            });
            const list = getList()[currentFaction] || [];
            currentEnemy = list.length ? list[0].enemy : null;
            renderPickerOptions('');
            updatePickerButton();
            closePicker();
            renderTable();
        });
    });
}

function wirePicker() {
    const btn = document.getElementById('es-picker-btn');
    const search = document.getElementById('es-picker-search');
    if (btn) btn.addEventListener('click', (e) => { e.stopPropagation(); togglePicker(); });
    if (search) {
        search.addEventListener('click', (e) => e.stopPropagation());
        search.addEventListener('input', (e) => renderPickerOptions(e.target.value));
    }
    document.addEventListener('click', () => { if (pickerOpen) closePicker(); });
}

function togglePicker() { pickerOpen ? closePicker() : openPicker(); }

function openPicker() {
    pickerOpen = true;
    const l = document.getElementById('es-picker-list');
    if (l) l.classList.remove('hidden');
    const s = document.getElementById('es-picker-search');
    if (s) { s.value = ''; renderPickerOptions(''); s.focus(); }
}

function closePicker() {
    pickerOpen = false;
    const l = document.getElementById('es-picker-list');
    if (l) l.classList.add('hidden');
}

function renderPickerOptions(filter) {
    const wrap = document.getElementById('es-picker-options');
    if (!wrap) return;
    const q = (filter || '').toLowerCase();
    const list = (getList()[currentFaction] || []).filter(e => e.enemy.toLowerCase().includes(q));

    wrap.innerHTML = list.length ? list.map(e => `
        <div class="es-picker-opt flex items-center gap-3 p-2 hover:bg-[#262626] cursor-pointer border-b border-[#111] last:border-0" data-enemy="${e.enemy}">
            <img src="${enemyIcon(e.enemy)}" onerror="this.onerror=null;this.src='../common/icons/empty.png'" class="w-6 h-6 object-contain opacity-80">
            <span class="text-xs text-gray-300 uppercase font-medium">${pretty(e.enemy)}</span>
        </div>`).join('')
        : `<div class="p-3 text-center text-gray-600 text-[10px] uppercase tracking-widest">No enemies</div>`;

    wrap.querySelectorAll('.es-picker-opt').forEach(opt => {
        opt.addEventListener('click', (ev) => {
            ev.stopPropagation();
            currentEnemy = opt.dataset.enemy;
            updatePickerButton();
            closePicker();
            renderTable();
        });
    });
}

function updatePickerButton() {
    const label = document.getElementById('es-picker-label');
    const iconWrap = document.getElementById('es-picker-icon');
    const meta = (getList()[currentFaction] || []).find(e => e.enemy === currentEnemy);
    if (label) label.textContent = currentEnemy ? pretty(currentEnemy) : 'Select Enemy...';
    if (iconWrap) iconWrap.innerHTML = currentEnemy
        ? `<img src="${enemyIcon(currentEnemy)}" onerror="this.onerror=null;this.src='../common/icons/empty.png'" class="w-full h-full object-contain p-0.5">`
        : `<i class="fas fa-skull text-gray-700 text-xs"></i>`;
}

function renderReactTable() {
    const el = document.getElementById('es-react');
    if (!el) return;
    // Always shown. Blank slots => MISSING DATA; a stored '-' stays a dash (N/A).
    const R = REACT[String(currentEnemy || '').toLowerCase()] || {};
    const sp = (str) => { const a = String(str == null ? '' : str).split(',').map(x => x.trim()); return [0,1,2,3].map(i => a[i] !== undefined ? a[i] : ''); };
    const th = sp(R.threshold), it = sp(R.interrupt), st = sp(R.stagger), du = sp(R.duration);
    const MISS = '<span class="es-missing">MISSING DATA</span>';
    const NA = '<span class="es-na">\u2014</span>';
    const cell  = (v) => v === '' ? MISS : (v === '-' || v === '--') ? NA : esc(v);
    const bcell = (v) => v === '' ? MISS : (v === '-' || v === '--') ? NA : v === '1' ? 'Yes' : v === '0' ? 'No' : esc(v);
    const tiers = ['Light','Medium','Heavy','Massive'];
    const rows = tiers.map((t,i)=>`<tr><td class="es-rt-tier">${t}</td><td>${cell(th[i])}</td><td>${bcell(it[i])}</td><td>${bcell(st[i])}</td><td>${cell(du[i])}</td></tr>`).join('');
    el.innerHTML = `<div class="es-rt-title">Reactions</div><table class="es-rt"><thead><tr><th></th><th>Threshold</th><th>Interrupt</th><th>Stagger</th><th>Duration</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderTable() {
    renderReactTable();
    const container = document.getElementById('es-table-container');
    if (!container) return;

    const parts = ((getStats()[currentFaction] || {})[currentEnemy]) || [];

    if (!currentEnemy || parts.length === 0) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-16 text-gray-700">
                <i class="fas fa-ghost text-3xl mb-3 opacity-30"></i>
                <span class="text-[11px] uppercase tracking-widest">No stats recorded for this enemy</span>
            </div>`;
        return;
    }

    // Dynamic columns straight from the DB row keys; Part leads (with icon), rest follow in order.
    const cols = Object.keys(parts[0]).filter(k => !HIDDEN_COLS.includes(k));

    const thead = `<thead><tr>
        ${cols.map((c, i) => `<th class="es-th ${i === 0 ? 'es-part-col' : ''}">${humanize(c)}</th>`).join('')}
    </tr></thead>`;

    const tbody = `<tbody>
        ${parts.map(p => `
            <tr class="es-row">
                ${cols.map((c, i) => {
                    if (i === 0) {
                        return `<td class="es-cell es-part-col">
                            <div class="flex items-center gap-2">
                                <img src="../common/icons/${p.icon || 'empty.png'}" onerror="this.onerror=null;this.src='../common/icons/empty.png'" class="w-6 h-6 object-contain flex-shrink-0">
                                <span class="uppercase text-[12px] tracking-tight text-white">${pretty(cellText(p[c]))}</span>
                            </div>
                        </td>`;
                    }
                    return `<td class="es-cell">${dataCell(p[c])}</td>`;
                }).join('')}
            </tr>`).join('')}
    </tbody>`;

    container.innerHTML = `<table class="es-table">${thead}${tbody}</table>`;
}

export async function init() {
    const container = document.getElementById('enemy-view');
    if (!container) return;
    injectStyles();

    if (!loaded) {
        container.innerHTML = `
            <div class="flex flex-col items-center justify-center py-20 text-gray-600">
                <i class="fas fa-circle-notch fa-spin text-2xl mb-3 text-amber-500/70"></i>
                <span class="text-[11px] uppercase tracking-widest">Loading enemy stats...</span>
            </div>`;
        try {
            const res  = await fetch('fetch_stats.php?action=enemy_stats');
            const data = await res.json();
            if (data && data.error) throw new Error(data.error);
            STATS = (data && data.grouped) || {};
            LIST  = (data && data.list) || {};
            REACT = (data && data.react) || {};
            loaded = true;
        } catch (e) {
            container.innerHTML = `
                <div class="flex flex-col items-center justify-center py-20 text-red-500/80">
                    <i class="fas fa-triangle-exclamation text-2xl mb-3"></i>
                    <span class="text-[11px] uppercase tracking-widest">Failed to load enemy stats</span>
                    <span class="text-[10px] text-gray-600 mt-1 font-mono">${(e && e.message) || 'network error'}</span>
                </div>`;
            return;
        }
    }
    render();
}