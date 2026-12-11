/**
 * GAME DATA VIEW LOGIC
 * High-performance tactical comparison matrix with sticky control hub.
 * Optimized for zero-latency selection and smooth animated data transitions.
 * Dynamic Falloff Model integration based on projectile physics.
 */

// --- STATE & CONFIGURATION ---
let selection1 = { name: null, icon: null, parts: [] };
let selection2 = { name: null, icon: null, parts: [] };
let chartInstances = {};
let isInitialized = false;
const transitionDuration = 150; // Milliseconds for animations

// Register Datalabels plugin
if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
}

// --- CUSTOM PLUGINS ---
// Vertical crosshair logic for the falloff chart
const verticalLinePlugin = {
    id: 'verticalLine',
    afterDraw: (chart) => {
        if (chart.canvas.id !== 'falloffChart') return;
        const tooltip = chart.tooltip;
        if (tooltip?.opacity > 0 && tooltip.dataPoints?.[0]) {
            const { ctx, chartArea: { top, bottom } } = chart;
            const x = tooltip.dataPoints[0].element.x;
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([5, 5]);
            ctx.moveTo(x, top);
            ctx.lineTo(x, bottom);
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(234, 179, 8, 0.4)';
            ctx.stroke();
            ctx.restore();
        }
    }
};
Chart.register(verticalLinePlugin);

// High-Fidelity Colors
const selection1Colors = ['rgba(234, 179, 8, 0.85)', 'rgba(251, 146, 60, 0.85)', 'rgba(239, 68, 68, 0.85)', 'rgba(245, 158, 11, 0.85)', 'rgba(249, 115, 22, 0.85)'];
const selection1Border = '#EAB308';
const selection2Colors = ['rgba(59, 130, 246, 0.85)', 'rgba(34, 211, 238, 0.85)', 'rgba(74, 222, 128, 0.85)', 'rgba(96, 165, 250, 0.85)','rgba(52, 211, 153, 0.85)'];
const selection2Border = '#3B82F6';

const infoFields = ['class', 'subclass', 'type', 'units', 'overheat_max', 'overheat_rate', 'cooling_rate', 'overheat_cooldown', 'buildup', 'buildup_freq', 'status_strength', 'status_duration', 'loudness', 'noise_range', 'mags_spare', 'calibre', 'velocity', 'mass', 'drag', 'gravity', 'penetration_slowdown', 'notes'];
const apFields = ['ap_direct', 'ap_slight', 'ap_large', 'ap_extreme'];
const radiusFields = ['inner_radius', 'outer_radius', 'stagger_radius'];
const forceFields = ['demolition', 'stagger', 'push'];
const handlingFields = ['spread_h', 'spread_v', 'recoil_h', 'recoil_v', 'ergonomics', 'sway'];

// --- PHYSICS ENGINE ---
const RHO = 1.2; // Air density

function calculateK(mass_g, drag, q_mm) {
    const mass = parseFloat(mass_g);
    const d = parseFloat(drag);
    const q = parseFloat(q_mm);
    if (!mass || isNaN(mass) || mass <= 0) return 0;
    const m_kg = mass / 1000;
    const r_m = (q / 2) / 1000;
    const Area = Math.PI * r_m * r_m;
    return (0.5 * RHO * Area * (d || 0.0)) / m_kg;
}

function getDamageMultiplierAt(dist, K) {
    if (K === 0) return 1.0;
    return 1 - 0.75 * (1 - Math.exp(-2 * K * dist));
}

// --- UI COMPONENT GENERATORS ---

// --- INFO TABLE FIELD GROUPS ---
const INFO_GROUPS = [
    { label: 'Identity',      icon: 'fa-tag',             fields: ['class', 'subclass', 'type', 'units'] },
    { label: 'Overheat',      icon: 'fa-temperature-high',fields: ['overheat_max', 'overheat_rate', 'cooling_rate', 'overheat_cooldown'] },
    { label: 'Status Effect', icon: 'fa-biohazard',       fields: ['buildup', 'buildup_freq', 'status_strength', 'status_duration'] },
    { label: 'Acoustics',     icon: 'fa-volume-high',     fields: ['loudness', 'noise_range'] },
    { label: 'Logistics',     icon: 'fa-boxes-stacked',   fields: ['mags_spare'] },
    { label: 'Ballistics',    icon: 'fa-circle-dot',      fields: ['calibre', 'velocity', 'mass', 'drag', 'gravity', 'penetration_slowdown'] },
    { label: 'Notes',         icon: 'fa-scroll',          fields: ['notes'] }
];

// --- DATA STATE SEMANTICS ---
//   '--' or '-'  => stat does NOT apply to this item (N/A)
//   empty / null => missing data, yet to be determined
//   '0' (or 0)   => a real value of zero
//   anything else => a real value
function classifyValue(raw) {
    if (raw === null || raw === undefined) return 'missing';
    const s = String(raw).trim();
    if (s === '') return 'missing';
    if (s === '--' || s === '-') return 'na';
    return 'value';
}

// Each raw field's input box lives on exactly one chart (prevents duplicate inputs).
const FIELD_INPUT_CHART = {
    base:'damageChart', durable:'damageChart',
    mag_size:'magSizeChart',
    rpm:'rpmChart',
    reload:'reloadChart', tactical_reload:'reloadChart',
    ap_direct:'apChart', ap_slight:'apChart', ap_large:'apChart', ap_extreme:'apChart',
    inner_radius:'radiusChart', outer_radius:'radiusChart', stagger_radius:'radiusChart',
    demolition:'forceChart', stagger:'forceChart', push:'forceChart',
    mass:'falloffChart', drag:'falloffChart', calibre:'falloffChart',
    spread_h:'handlingChart', spread_v:'handlingChart', recoil_h:'handlingChart', recoil_v:'handlingChart', ergonomics:'handlingChart', sway:'handlingChart',
    buildup:'dpsChart', buildup_freq:'dpsChart'
};
const CHART_INPUT_FIELDS = {};
Object.entries(FIELD_INPUT_CHART).forEach(([f, id]) => { (CHART_INPUT_FIELDS[id] = CHART_INPUT_FIELDS[id] || []).push(f); });

// A field was empty (missing) in the DB for this part -> it gets a chart input box.
function isChartFieldMissing(part, field) {
    if (part && part.__missing && Object.prototype.hasOwnProperty.call(part.__missing, field)) return !!part.__missing[field];
    return classifyValue(part ? part[field] : undefined) === 'missing';
}

// Rebuild the "enter missing value" inputs under each chart. Typing feeds the part and
// recalculates the charts live; the inputs themselves are not rebuilt on keystroke (focus kept).
function updateChartMissingInputs() {
    const visParts = [
        ...selection1.parts.filter(p => p.visible).map(p => ({ p, sel: 1 })),
        ...selection2.parts.filter(p => p.visible).map(p => ({ p, sel: 2 }))
    ];
    Object.keys(chartConfigs).forEach(id => {
        const host = document.getElementById('chart-missing-' + id);
        if (!host) return;
        const fields = CHART_INPUT_FIELDS[id] || [];
        const items = [];
        visParts.forEach(({ p, sel }) => fields.forEach(f => { if (isChartFieldMissing(p, f)) items.push({ p, sel, f }); }));
        if (items.length === 0) { host.innerHTML = ''; host.classList.add('hidden'); return; }
        host.classList.remove('hidden');
        host.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'flex items-center gap-1.5 px-4 pt-2 pb-1 text-[9px] font-black uppercase tracking-widest text-red-400';
        head.innerHTML = '<i class="fas fa-triangle-exclamation text-red-500"></i> Missing — enter to plot';
        host.appendChild(head);
        const grid = document.createElement('div');
        grid.className = 'grid grid-cols-1 gap-1 px-4 pb-3';
        items.forEach(({ p, sel, f }) => {
            const row = document.createElement('div');
            row.className = 'flex items-center gap-2 flex-wrap';
            const dot = sel === 1 ? 'bg-amber-500' : 'bg-blue-500';
            row.innerHTML =
                '<span class="w-1.5 h-1.5 rounded-full ' + dot + ' flex-shrink-0"></span>' +
                '<span class="text-[9px] text-gray-500 uppercase" title="' + p.item_part + '">' + p.item_part + '</span>' +
                '<span class="text-[9px] text-gray-400 uppercase">' + f.replace(/_/g, ' ') + '</span>';
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'missing-data-input flex-shrink-0';
            input.style.width = '72px';
            input.placeholder = 'value';
            input.value = (p[f] === null || p[f] === undefined) ? '' : p[f];
            input.addEventListener('input', (e) => { p[f] = e.target.value; updateCharts(); updateInfoTable(); });
            row.appendChild(input);
            grid.appendChild(row);
        });
        host.appendChild(grid);
    });
}

// Red hazard banner above the info table, shown when the item has any missing fields.
function getMissingBanner() {
    let el = document.getElementById('game-data-missing-banner');
    if (el) return el;
    const table = document.querySelector('.info-table');
    const card  = table ? table.closest('.terminal-card') : null;
    const wrap  = table ? table.closest('.overflow-x-auto') : null;
    if (!card || !wrap) return null;
    el = document.createElement('div');
    el.id = 'game-data-missing-banner';
    el.className = 'hidden';
    el.innerHTML =
        '<div class="flex items-start gap-3 px-4 py-3 bg-red-950/40 border-y border-red-800/40">' +
            '<i class="fas fa-triangle-exclamation text-red-500 text-lg mt-0.5"></i>' +
            '<div class="text-left">' +
                '<p class="text-[11px] font-black uppercase tracking-wider text-red-400">Missing data for this item</p>' +
                '<p class="text-[10px] text-gray-400 mt-1 leading-relaxed">Cells marked <span class="text-red-500 font-bold">MISSING</span> have no value in the database yet. Where a chart needs one, an input box appears under that chart above — type it in and the charts recalculate. If you have a source for the missing data, please drop it in the <a href="../feedback/" class="text-amber-500 underline hover:text-amber-400">feedback page</a> — thanks.</p>' +
            '</div>' +
        '</div>';
    card.insertBefore(el, wrap);
    return el;
}

function updateInfoTable() {
    const tableBody   = document.getElementById('info-table-body');
    const tableHeader = document.querySelector('.info-table thead tr');
    if (!tableBody || !tableHeader) return;

    const allParts = [
        ...selection1.parts.filter(p => p.visible),
        ...selection2.parts.filter(p => p.visible)
    ];

    // Header
    tableHeader.innerHTML = `
        <th class="sticky left-0 bg-gray-950 p-3 text-left text-[10px] text-gray-500 uppercase font-black tracking-widest border-r border-gray-800 min-w-[160px]"
            style="font-family:'Inter',sans-serif;">Attribute</th>`;

    allParts.forEach(part => {
        const isS2   = selection2.parts.some(p => p === part);
        const accent = isS2 ? 'text-blue-400' : 'text-amber-500';
        const th     = document.createElement('th');
        th.className = 'text-center p-2 border-l border-gray-800 min-w-[130px]';
        th.innerHTML = `
            <div class="flex flex-col items-center gap-1 py-1">
                <img src="../common/icons/${part.icon}" class="h-7 w-7 object-contain"
                     onerror="this.src='../common/icons/default.png'">
                <span class="text-[9px] font-semibold uppercase leading-tight whitespace-normal text-center w-28 ${accent}"
                      style="font-family:'Inter',sans-serif;">${part.item_part}</span>
            </div>`;
        tableHeader.appendChild(th);
    });

    // Body: grouped sections
    tableBody.innerHTML = '';
    let hasMissing = false;

    INFO_GROUPS.forEach(group => {
        const relevant = group.fields.some(f =>
            allParts.some(p => {
                const c = classifyValue(p[f]);
                return c === 'value' || c === 'missing';
            })
        );
        if (!relevant && allParts.length > 0) return;

        // Section header row
        const sectionRow = document.createElement('tr');
        sectionRow.className = 'bg-gray-950/80 border-t-2 border-gray-800';
        sectionRow.innerHTML = `
            <td colspan="${allParts.length + 1}" class="px-3 py-1.5">
                <div class="flex items-center gap-2">
                    <i class="fas ${group.icon} text-amber-500/60 text-[9px]"></i>
                    <span class="text-[9px] font-black uppercase tracking-[0.2em] text-amber-500/60"
                          style="font-family:'Inter',sans-serif;">${group.label}</span>
                </div>
            </td>`;
        tableBody.appendChild(sectionRow);

        // Data rows
        group.fields.forEach(field => {
            const label   = field.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            const isNotes = field === 'notes';
            const tr      = document.createElement('tr');
            tr.className  = 'border-b border-gray-800/30 hover:bg-white/[0.03] transition-colors';

            const labelTd = document.createElement('td');
            labelTd.className   = 'sticky left-0 bg-[var(--color-surface)] px-3 py-2 text-[10px] text-gray-500 font-medium uppercase tracking-wide border-r border-gray-800/50 whitespace-nowrap';
            labelTd.style.fontFamily = "'Inter', sans-serif";
            labelTd.textContent = label;
            tr.appendChild(labelTd);

            allParts.forEach(part => {
                const cls = classifyValue(part[field]);
                const td  = document.createElement('td');
                td.className = [
                    'text-[11px] px-3 py-2 border-l border-gray-800/30 font-normal',
                    isNotes
                        ? 'text-left whitespace-normal leading-snug min-w-[220px]'
                        : 'text-center whitespace-nowrap'
                ].join(' ');
                td.style.fontFamily = "'Inter', sans-serif";
                if (cls === 'missing') {
                    hasMissing = true;
                    td.innerHTML = '<span class="text-red-500 font-bold text-[9px] tracking-widest">MISSING</span>';
                } else if (cls === 'na') {
                    td.className += ' text-gray-700';
                    td.textContent = '—';
                } else {
                    td.className += isNotes ? ' text-gray-400' : ' text-white';
                    td.textContent = part[field];
                }
                tr.appendChild(td);
            });
            tableBody.appendChild(tr);
        });
    });

    const banner = getMissingBanner();
    if (banner) banner.classList.toggle('hidden', !hasMissing);

    if (allParts.length === 0) {
        const emptyRow = document.createElement('tr');
        emptyRow.innerHTML = `
            <td colspan="1" class="p-8 text-center text-gray-700 text-[10px] uppercase tracking-widest"
                style="font-family:'Inter',sans-serif;">Select items above to populate the matrix.</td>`;
        tableBody.appendChild(emptyRow);
    }
}

function updateCharts() {
    const chartIds = Object.keys(chartConfigs);

    chartIds.forEach(id => {
        const chart = chartInstances[id];
        if (!chart) return;

        const newDatasets = [];
        const isLineChart = chart.config.type === 'line';
        
        selection1.parts.filter(p => p.visible).forEach((part, i) => {
            newDatasets.push({
                label: part.item_part,
                data: chart.canvas.chartConfig.dataFunc(part),
                backgroundColor: selection1Colors[i % selection1Colors.length],
                borderColor: selection1Border,
                borderWidth: isLineChart ? 2 : 0,
                pointRadius: 0 
            });
        });

        selection2.parts.filter(p => p.visible).forEach((part, i) => {
            newDatasets.push({
                label: part.item_part,
                data: chart.canvas.chartConfig.dataFunc(part),
                backgroundColor: selection2Colors[i % selection2Colors.length],
                borderColor: selection2Border,
                borderWidth: isLineChart ? 2 : 0,
                pointRadius: 0
            });
        });

        chart.data.datasets = newDatasets;
        chart.update('none'); 
    });
}

function initCombinedControls() {
    const container = document.getElementById('comparison-panels-container');
    if (!container) return;
    
    container.className = "grid grid-cols-1 lg:grid-cols-2 gap-[2px] sticky top-[5px] lg:top-[60px] z-[40] shadow-2xl shadow-black/80 overflow-visible";
    container.innerHTML = '';

    [1, 2].forEach(num => {
        const colorClass = num === 1 ? 'amber-500' : 'blue-500';
        const panel = document.createElement('div');
        panel.id = `control-panel-${num}`;
        panel.className = `terminal-card !p-3 border-${colorClass}/20 flex flex-col gap-2 overflow-visible`;
        
        panel.innerHTML = `
            <div id="dropdown-container-${num}" class="relative w-full"></div>
            <div class="mt-1 space-y-1">
                <div class="flex items-center justify-between text-[8px] font-black text-gray-600 uppercase tracking-widest px-1">
                    <span>Active Components</span>
                    <span>Visibility</span>
                </div>
                <div class="grid grid-cols-1 gap-0.5 max-h-48 overflow-y-auto custom-scroll pr-1" id="parts-container-${num}">
                    <div class="h-12 flex items-center justify-center text-gray-800 font-mono text-[9px] uppercase tracking-widest">Awaiting Item ${num}</div>
                </div>
            </div>`;
        
        container.appendChild(panel);
        createCompactDropdown(`dropdown-container-${num}`, num);
    });
    isInitialized = true;
}

function updatePartVisibilityLists() {
    [1, 2].forEach(num => {
        const selection = num === 1 ? selection1 : selection2;
        const partsList = document.getElementById(`parts-container-${num}`);
        if (!partsList || !selection.name) return;

        const colorClass = num === 1 ? 'amber-500' : 'blue-500';
        partsList.innerHTML = '';
        
        selection.parts.forEach(part => {
            const row = document.createElement('label');
            row.className = "flex items-center justify-between p-1 rounded bg-black/40 border border-gray-800/30 hover:border-white/20 cursor-pointer transition-all";
            row.innerHTML = `
                <div class="flex items-center gap-2 overflow-hidden">
                    <div class="w-1 h-1 rounded-full bg-${colorClass} flex-shrink-0"></div>
                    <span class="text-[10px] font-medium text-gray-400 uppercase leading-none whitespace-normal">${part.item_part}</span>
                </div>
                <input type="checkbox" class="part-toggle form-checkbox h-3 w-3 rounded bg-gray-900 border-gray-700 text-${colorClass} focus:ring-${colorClass}" ${part.visible ? 'checked' : ''}>
            `;
            row.querySelector('input').addEventListener('change', (e) => {
                part.visible = e.target.checked;
                updateUI();
            });
            partsList.appendChild(row);
        });
    });
}

function updateUI() {
    if (!isInitialized) initCombinedControls();
    updatePartVisibilityLists();
    updateInfoTable();
    updateCharts();
    updateChartMissingInputs();
}

// --- CALCULATION LOGIC ---

function calculateDps(details) {
    const base = parseFloat(details.base) || 0;
    const durable = parseFloat(details.durable) || 0;
    const projectiles = parseFloat(details.projectiles) || 1;
    const rpm = parseFloat(details.rpm) || 0;
    const magSize = parseFloat(details.mag_size) || 0;
    const reload = parseFloat(details.reload) || 0;
    const buildup = parseFloat(details.buildup) || 0;
    const buildupFreq = (details.buildup_freq || '').toLowerCase();

    const baseDps = (base * projectiles) * (rpm / 60);
    const durableDps = (durable * projectiles) * (rpm / 60);

    // Reload/sustained DPS (RDPS) depends on reload, and on buildup when buildup_freq applies.
    // If those inputs are MISSING (empty in the DB) we do NOT fabricate them as 0 -- the RDPS
    // bars stay unplotted and the reload/buildup input boxes let the user supply them. A real 0,
    // or an N/A "--" (a weapon that genuinely does not reload), still computes normally.
    // (Base/Dura DPS above are burst DPS -- damage x fire-rate -- and never use reload, which is
    //  why an item with no reload still shows those two bars.)
    const reloadMissing  = classifyValue(details.reload) === 'missing';
    const buildupApplies = (buildupFreq === 'reload' || buildupFreq === 'shot');
    const buildupMissing = buildupApplies && classifyValue(details.buildup) === 'missing';

    let baseRdps = 0, durableRdps = 0;
    if (rpm > 0 && magSize > 0 && !reloadMissing && !buildupMissing) {
        const timeToEmpty = magSize / (rpm / 60);
        let totalCycleTime = timeToEmpty + reload;
        if (buildupFreq === 'reload') totalCycleTime += buildup;
        else if (buildupFreq === 'shot') totalCycleTime += (buildup * magSize);

        if (totalCycleTime > 0) {
            baseRdps = ((base * projectiles) * magSize) / totalCycleTime;
            durableRdps = ((durable * projectiles) * magSize) / totalCycleTime;
        }
    }
    return [Math.round(baseDps), Math.round(durableDps), Math.round(baseRdps), Math.round(durableRdps)];
}

// --- CHART INITIALIZATION ---

const chartConfigs = {
    damageChart: { labels: ['Base (Proj)', 'Durable (Proj)', 'Base (Sum)', 'Durable (Sum)'], dataFunc: d => [parseFloat(d.base)||0, parseFloat(d.durable)||0, (parseFloat(d.base)||0)*(parseFloat(d.projectiles)||1), (parseFloat(d.durable)||0)*(parseFloat(d.projectiles)||1)] },
    magSizeChart: { labels: ['Magazine Size'], dataFunc: d => [parseFloat(d.mag_size) || 0] },
    rpmChart: { labels: ['RPM'], dataFunc: d => [parseFloat(d.rpm) || 0] },
    reloadChart: { labels: ['Reload', 'Tactical'], dataFunc: d => [parseFloat(d.reload) || 0, parseFloat(d.tactical_reload) || 0] },
    apChart: { labels: ['0-25°', '25-60°', '60-80°', '>80°'], dataFunc: d => apFields.map(f => parseFloat(d[f]) || 0), options: { scales: { y: { max: 10 } } } },
    radiusChart: { labels: ['Inner', 'Outer', 'Stagger'], dataFunc: d => radiusFields.map(f => parseFloat(d[f]) || 0) },
    forceChart: { labels: ['Demo', 'Stagger', 'Push'], dataFunc: d => forceFields.map(f => parseFloat(d[f]) || 0) },
    
    // UPDATED: HIGH FIDELITY PHYSICS FALLOFF (0-300m, 0.5m steps)
    falloffChart: { 
        type: 'line', 
        labels: Array.from({length: 601}, (_, i) => `${(i * 0.5).toFixed(1)}m`), 
        dataFunc: d => {
            const K = calculateK(d.mass, d.drag, d.calibre);
            return Array.from({length: 601}, (_, i) => {
                const dist = i * 0.5;
                return parseFloat(getDamageMultiplierAt(dist, K).toFixed(4));
            });
        },
        options: { 
            interaction: { mode: 'index', intersect: false },
            elements: { line: { tension: 0.2 } }, 
            scales: { 
                y: { 
                    min: 0, 
                    max: 1.0, 
                    ticks: { callback: v => `${(v * 100).toFixed(0)}%` } 
                },
                x: {
                    ticks: {
                        autoSkip: false, 
                        maxRotation: 0,
                        minRotation: 0,
                        callback: function(val, index) {
                            const meters = index * 0.5;
                            if (Math.abs(meters % 25) < 0.001) {
                                return meters + 'm';
                            }
                            return '';
                        }
                    }
                }
            },
            plugins: {
                datalabels: { display: false }
            }
        } 
    },
    
    handlingChart: { labels: ['Spread (H)', 'Spread (V)', 'Recoil (H)', 'Recoil (V)', 'Ergo', 'Sway'], dataFunc: d => handlingFields.map(f => parseFloat(d[f]) || 0) },
    dpsChart: { labels: ['Base DPS', 'Dura DPS', 'Base RDPS', 'Dura RDPS'], dataFunc: calculateDps },
};

function createCharts() {
    const container = document.getElementById('charts-container');
    if (!container) return;
    
    container.innerHTML = '<div class="grid grid-cols-1 md:grid-cols-2 gap-[2px]" id="charts-grid"></div>';
    const grid = document.getElementById('charts-grid');

    const cssVars = getComputedStyle(document.documentElement);
    const tickColor = cssVars.getPropertyValue('--color-text-secondary').trim() || '#94a3b8';

    Object.keys(chartConfigs).forEach(id => {
        const config = chartConfigs[id];
        const wrapper = document.createElement('div');
        // REMOVED INTERNAL PADDING (!p-0)
        wrapper.className = "terminal-card !p-0 transition-all duration-200 shadow-lg group";
        wrapper.style.backgroundColor = '#000';
        
        const title = id.replace('Chart', '').replace(/([A-Z])/g, ' $1').trim().toUpperCase();
        wrapper.innerHTML = `
            <div class="flex items-center gap-2 mb-4 border-b border-gray-800 pb-2 p-4">
                <i class="fas fa-chart-line text-gray-600 text-[10px]"></i>
                <h4 class="text-[10px] font-black tracking-[0.2em] text-gray-500 group-hover:text-amber-500 transition-colors">${title}</h4>
            </div>
            <div class="h-64"><canvas id="${id}"></canvas></div>
            <div class="chart-missing hidden border-t border-gray-800/50 mt-1" id="chart-missing-${id}"></div>`;
        grid.appendChild(wrapper);

        const ctx = wrapper.querySelector('canvas').getContext('2d');
        
        const finalOptions = {
            responsive: true, 
            maintainAspectRatio: false,
            animation: { duration: transitionDuration },
            // UPDATED LEFT PADDING TO 25
            layout: { padding: { left: 25, right: 10, top: 0, bottom: 5 } },
            ...config.options,
            scales: {
                y: { 
                    beginAtZero: true,
                    grace: config.type === 'line' ? '0%' : '20%',
                    grid: { color: 'rgba(255,255,255,0.03)' }, 
                    ticks: { font: { size: 9, family: 'Inter' }, color: tickColor }, 
                    ...(config.options?.scales?.y || {}) 
                },
                x: { 
                    grid: { display: false }, 
                    ticks: { font: { size: 9, family: 'Inter' }, color: tickColor }, 
                    ...(config.options?.scales?.x || {}) 
                }
            },
            plugins: {
                legend: { display: false }, 
                datalabels: {
                    display: (context) => config.type !== 'line',
                    color: '#fff',
                    anchor: 'end',
                    align: 'top',
                    offset: 4,
                    font: { family: 'Inter', size: 9, weight: 'bold' },
                    formatter: (val) => val === 0 ? '' : val,
                    ...(config.options?.plugins?.datalabels || {})
                },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(0,0,0,0.95)',
                    padding: 10,
                    titleFont: { size: 10, family: 'Inter', weight: 'bold' },
                    bodyFont: { size: 10, family: 'Inter' },
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderWidth: 1,
                    callbacks: {
                        label: (context) => {
                            let label = context.dataset.label || '';
                            if (label) label += ': ';
                            if (context.parsed.y !== null) {
                                if (id === 'falloffChart') {
                                    label += (context.parsed.y * 100).toFixed(2) + '% Efficiency';
                                } else {
                                    label += context.parsed.y;
                                }
                            }
                            return label;
                        }
                    },
                    ...(config.options?.plugins?.tooltip || {})
                },
                ...(config.options?.plugins || {})
            }
        };

        finalOptions.plugins.legend = { display: false };

        chartInstances[id] = new Chart(ctx, {
            type: config.type || 'bar',
            data: { labels: config.labels, datasets: [] },
            options: finalOptions
        });
        chartInstances[id].canvas.chartConfig = config;
    });
}

// --- DROPDOWN ENGINE ---

function createCompactDropdown(containerId, num) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const selection = num === 1 ? selection1 : selection2;
    const colorClass = num === 1 ? 'amber-500' : 'blue-400';
    
    container.innerHTML = `
        <button class="dropdown-toggle w-full h-16 flex items-center justify-between bg-black border border-gray-800 rounded px-3 text-left hover:border-${colorClass} transition-all group">
            <div class="flex items-center gap-3 overflow-hidden">
                <div class="w-10 h-10 flex-shrink-0 flex items-center justify-center selection-icon-target">
                    ${selection.icon ? `<img src="../common/icons/${selection.icon}" class="h-10 w-10 object-contain">` : '<i class="fas fa-link text-gray-700 text-xl"></i>'}
                </div>
                <span class="text-[17px] font-medium text-white uppercase tracking-widest whitespace-normal leading-tight selection-name-target">
                    ${selection.name || `ITEM ${num}`}
                </span>
            </div>
            <i class="fas fa-chevron-down text-[12px] text-gray-700 group-hover:text-white"></i>
        </button>
        <div class="dropdown-panel hidden opacity-0 fixed z-[5000] border border-gray-800 bg-black shadow-2xl rounded overflow-x-hidden transition-opacity duration-150">
            <div class="p-2 bg-gray-950 border-b border-gray-800">
                <input type="text" class="search-input w-full bg-black border border-gray-700 rounded px-2 py-1.5 text-[10px] font-mono text-white focus:border-${colorClass} outline-none transition-all" placeholder="FILTER ASSETS...">
            </div>
            <div class="options-list grid grid-cols-2 lg:grid-cols-3 max-h-[60vh] overflow-y-auto custom-scroll p-1 gap-1 bg-black/40"></div>
        </div>`;

    const toggle = container.querySelector('.dropdown-toggle');
    const panel = container.querySelector('.dropdown-panel');
    const search = container.querySelector('.search-input');
    const list = container.querySelector('.options-list');

    // Position the fixed dropdown relative to the toggle button
    const positionPanel = () => {
        const rect = toggle.getBoundingClientRect();
        panel.style.top = (rect.bottom + 4) + 'px';
        panel.style.left = rect.left + 'px';
        panel.style.width = rect.width + 'px';
    };

    const itemsData = window.itemsDataList || []; 

    const fragment = document.createDocumentFragment();
    itemsData.forEach(item => {
        const div = document.createElement('div');
        div.className = "dropdown-option-item min-h-[56px] p-2 rounded bg-black/60 border border-gray-900 hover:border-amber-500/50 cursor-pointer flex flex-row items-center gap-3 group transition-all";
        div.dataset.itemName = item.item.toLowerCase();
        div.innerHTML = `
            <div class="w-10 h-10 flex-shrink-0 flex items-center justify-center relative">
                <i class="fas fa-microchip text-gray-700 text-xl absolute fallback-icon"></i>
                <img src="../common/icons/${item.icon}" 
                     class="w-full h-full object-contain transition-transform group-hover:scale-110 relative z-10 asset-icon" 
                     onload="this.previousElementSibling.style.display='none'"
                     onerror="this.style.display='none'">
            </div>
            <span class="text-[14px] font-medium text-white uppercase leading-tight whitespace-normal text-left">${item.item}</span>`;
        
        div.addEventListener('click', (e) => {
            e.stopPropagation();
            const rawParts = window.preloadedItemDetails[item.item] || [];
            const parts = rawParts.map(p => {
                const __missing = {};
                Object.keys(p).forEach(k => { __missing[k] = classifyValue(p[k]) === 'missing'; });
                return { ...p, visible: true, __missing };
            });
            const target = num === 1 ? selection1 : selection2;
            target.name = item.item;
            target.icon = item.icon;
            target.parts = parts;
            container.querySelector('.selection-name-target').textContent = target.name;
            container.querySelector('.selection-icon-target').innerHTML = `<img src="../common/icons/${target.icon}" class="h-10 w-10 object-contain">`;
            closeDropdown(panel);
            updateUI();
        });
        fragment.appendChild(div);
    });
    list.appendChild(fragment);

    const openDropdown = (p) => {
        positionPanel();
        p.classList.remove('hidden');
        p.offsetHeight; 
        p.classList.add('opacity-100');
        p.classList.remove('opacity-0');
        search.focus();
    };

    const closeDropdown = (p) => {
        p.classList.add('opacity-0');
        p.classList.remove('opacity-100');
        setTimeout(() => { if (p.classList.contains('opacity-0')) p.classList.add('hidden'); }, 150);
    };

    toggle.onclick = (e) => {
        e.stopPropagation();
        const isHidden = panel.classList.contains('hidden');
        document.querySelectorAll('.dropdown-panel').forEach(p => { if (p !== panel) closeDropdown(p); });
        if (isHidden) openDropdown(panel);
        else closeDropdown(panel);
    };

    // Close on scroll since fixed panel doesn't move with sticky container
    window.addEventListener('scroll', () => {
        if (!panel.classList.contains('hidden')) closeDropdown(panel);
    }, { passive: true });

    search.onclick = (e) => e.stopPropagation();
    search.oninput = (e) => {
        const term = e.target.value.toLowerCase();
        list.querySelectorAll('.dropdown-option-item').forEach(opt => {
            opt.style.display = opt.dataset.itemName.includes(term) ? 'flex' : 'none'; 
        });
    };
}

// --- INITIALIZATION ---

export function init() {
    // Inject scoped styles once
    if (!document.getElementById('game-data-view-styles')) {
        const style = document.createElement('style');
        style.id = 'game-data-view-styles';
        style.textContent = `
            /* Inter as base font for all game data view elements */
            #game-view, #game-view th, #game-view td,
            #comparison-panels-container, #charts-container,
            .info-table, .info-table th, .info-table td { font-family: 'Inter', sans-serif; }

            /* Sticky label column on the info table */
            .info-table td:first-child,
            .info-table th:first-child { background: var(--color-surface); }

            /* Scrollbars */
            .custom-scroll::-webkit-scrollbar { width: 4px; height: 4px; }
            .custom-scroll::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
            .custom-scroll::-webkit-scrollbar-thumb { background: var(--color-amber); border-radius: 0; }

            /* Missing-data inputs (under charts) */
            .missing-data-input {
                box-sizing: border-box;
                background: rgba(239,68,68,0.08);
                border: 1px dashed rgba(239,68,68,0.55);
                border-radius: 3px;
                color: #fca5a5;
                font-family: 'JetBrains Mono', monospace;
                font-size: 11px; text-align: center;
                padding: 2px 6px; outline: none;
                transition: border-color .15s, background .15s, color .15s;
            }
            .missing-data-input:focus { border-color: var(--color-amber); background: rgba(245,158,11,0.10); color: #fde68a; }
            .missing-data-input::placeholder { color: rgba(239,68,68,0.45); font-style: italic; }
        `;
        document.head.appendChild(style);
    }

    const tableContainer = document.querySelector('.info-table')?.parentElement;
    if (tableContainer) tableContainer.classList.add('custom-scroll');

    createCharts();
    initCombinedControls();
    updateUI();
    
    document.addEventListener('click', () => {
        document.querySelectorAll('.dropdown-panel').forEach(p => {
            if (!p.classList.contains('hidden')) {
                p.classList.add('opacity-0');
                p.classList.remove('opacity-100');
                setTimeout(() => p.classList.add('hidden'), 150);
            }
        });
    });
}