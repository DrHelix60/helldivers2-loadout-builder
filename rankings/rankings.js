/**
 * rankings.js
 * Client-side logic for rankings.php.
 * Depends on: window.T (t-shim.js), window.CalcEngine (calc.jsx) — both loaded before this.
 */

// ── MODULE-LEVEL HELPERS & CONSTANTS ────────────────────────────────────────

const FACTIONS = [
    { key: 'bugs',   label: 'Bugs' },
    { key: 'bots',   label: 'Bots' },
    { key: 'squids', label: 'Squids' },
];

const TYPE_COLORS = ['#FBBF24','#34D399','#60A5FA','#F87171','#A78BFA','#F472B6','#FB923C','#A3E635','#2DD4BF'];

/** Escape a string for safe HTML insertion. */
function escHtml(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/** Format a number to 2 decimal places. */
function fmt(v) { return parseFloat(v).toFixed(2); }

/** Derive an icon path from a case name: "PREDATOR STRAIN" → predator_strain.png */
function caseIcon(name) {
    return `../common/icons/${name.toLowerCase().replace(/\s+/g, '_')}.png`;
}

// ── MAIN ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {

    // Guard: both engine globals must be present
    if (!window.CalcEngine || !window.T) {
        const banner = document.getElementById('error-banner');
        banner.textContent = 'CalcEngine failed to load. Check that ../builder/calc.jsx is accessible.';
        banner.classList.remove('hidden');
        document.getElementById('loading-overlay').style.display = 'none';
        return;
    }

    // ── FETCH ────────────────────────────────────────────────────────────────
    let allData = {};
    try {
        document.getElementById('loading-label').textContent = 'Loading Data...';
        const res = await fetch('fetch_rankings.php');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const payload = await res.json();
        if (payload.error) throw new Error(payload.error);
        allData = payload;
    } catch (err) {
        console.error('Rankings fetch failed:', err);
        document.getElementById('error-banner').classList.remove('hidden');
        document.getElementById('loading-overlay').style.display = 'none';
        return;
    }

    // ── DERIVE TYPE LIST (union across all factions, sorted) ─────────────────
    const allTypes = [...new Set(
        FACTIONS.flatMap(f => allData[f.key].loadout_items.map(i => i.type))
    )].filter(Boolean).sort();

    // ── BUILD TYPE FILTER CHECKBOXES ─────────────────────────────────────────
    const filterContainer = document.getElementById('filter-container');
    allTypes.forEach(type => {
        const label = document.createElement('label');
        label.innerHTML = `<input type="checkbox" class="type-filter" value="${escHtml(type)}" checked><span>${escHtml(type)}</span>`;
        filterContainer.appendChild(label);
    });

    // ── STATE ────────────────────────────────────────────────────────────────
    let rankingsChart  = null;
    let currentSort    = { column: 'power', direction: 'desc' };
    let currentFaction = 'bugs';
    let currentCase    = 'NORMAL';
    let currentView    = 'list';
    let currentMetric  = 'power';
    let zoomLevel      = 1;
    let panX           = null; // null = unset; reset on metric/faction/case change
    let isDragging     = false;
    let lastDragX      = 0;
    let currentDetailItem = null; // item name shown in the slide-over panel, or null
    let detailScope       = 'all'; // 'all' = rank vs every item; 'type' = rank vs same-type items

    // Memoised scores: `${faction}|${caseName}` → scored item array
    const rankingsCache = {};

    Chart.defaults.font.family = "'Inter', sans-serif";

    // ── IMAGE PRELOAD (deduplicated) ─────────────────────────────────────────
    const itemImages = {};
    FACTIONS.forEach(f => {
        allData[f.key].loadout_items.forEach(item => {
            if (item.icon && !itemImages[item.icon]) {
                const img = new Image(24, 24);
                // On error, remove from cache so pointStyle falls back to 'circle'
                img.onerror = () => { delete itemImages[item.icon]; };
                img.src = `../common/icons/${item.icon}`;
                itemImages[item.icon] = img;
            }
        });
    });

    // ── SLIDER COMPONENT ─────────────────────────────────────────────────────
    function initSlider(containerId, callback) {
        const slider = document.getElementById(containerId);
        if (!slider) return;
        const highlight = slider.querySelector('.slider-highlight');
        const opts      = slider.querySelectorAll('.slider-option');

        const move = (t, silent = false) => {
            const r = t.getBoundingClientRect(), pr = slider.getBoundingClientRect();
            highlight.style.width     = `${r.width}px`;
            highlight.style.transform = `translateX(${r.left - pr.left - 2}px)`;
            opts.forEach(o => o.classList.toggle('active', o === t));
            if (!silent) callback(t);
        };

        opts.forEach(o => o.addEventListener('click', () => move(o)));

        const active = slider.querySelector('.slider-option.active');
        if (active) {
            const wait = () => active.getBoundingClientRect().width > 0 ? move(active, true) : requestAnimationFrame(wait);
            wait();
        }

        window.addEventListener('resize', () => {
            const cur = slider.querySelector('.slider-option.active');
            if (cur) move(cur, true);
        });
    }

    // ── CASE NAMES ───────────────────────────────────────────────────────────
    function getCaseNames(faction) {
        return [...new Set(allData[faction].enemy_cases.map(r => r.case_name))]
            .sort((a, b) => a === 'NORMAL' ? -1 : b === 'NORMAL' ? 1 : a.localeCompare(b));
    }

    // ── BUILD CASE SELECTOR (desktop slider + keeps mobile in sync) ──────────
    function buildCaseSelector(faction) {
        const wrapper = document.getElementById('case-selector-wrapper');
        const cases   = getCaseNames(faction);

        wrapper.innerHTML = `
            <div class="slider-container" id="case-slider">
                <div class="slider-highlight"></div>
                ${cases.map(c => `
                    <div class="slider-option${c === currentCase ? ' active' : ''}" data-case="${escHtml(c)}">
                        <img src="${escHtml(caseIcon(c))}" alt="" onerror="this.style.display='none'">
                        ${escHtml(c)}
                    </div>`).join('')}
            </div>`;

        initSlider('case-slider', opt => {
            if (opt.dataset.case === currentCase) return;
            currentCase = opt.dataset.case;
            panX = null;
            syncMobileControls();
            currentView === 'list' ? updateTable() : updateGraph();
            refreshDetail();
        });

        buildMobileCasePanel();
        syncMobileControls();
    }

    // ── CALCULATE RANKINGS ───────────────────────────────────────────────────
    /**
     * Runs CalcEngine.getMetrics on each item as a single-item pseudo-loadout.
     * All modifiers applied: sustain (lu×ae×hn), reload, support weights
     * (survival×1.5, utility×0.6, control×0.9, tactical×1.0), tactical objective
     * score, and the doughnut firepower penalty. ConditionEngine absent → neutral
     * 1.0 condition modifiers, correct for a baseline ranking.
     * Results are memoised per faction|case.
     */
    function calculateRankings(faction, caseName) {
        const key = `${faction}|${caseName}`;
        if (rankingsCache[key]) return rankingsCache[key];

        const data   = allData[faction];
        const dbData = { objective_factors: data.objective_factors };
        const results = [];

        for (const item of data.loadout_items) {
            const result = window.CalcEngine.getMetrics(
                { s1: item }, data.enemy_cases, caseName, data.enemy_map, dbData
            );
            if (!result) continue;

            results.push({
                item:      item.item,
                type:      item.type,
                icon:      item.icon,
                light:     result.totals.Light.val,
                medium:    result.totals.Medium.val,
                heavy:     result.totals.Heavy.val,
                firepower: result.totals.Light.val + result.totals.Medium.val + result.totals.Heavy.val,
                support:   result.totalSupport.val,
                power:     result.totals.Light.val + result.totals.Medium.val + result.totals.Heavy.val + result.totalSupport.val,
            });
        }

        rankingsCache[key] = results;
        return results;
    }

    // ── ITEM DETAIL PANEL ──────────────────────────────────────────────────────
    // Clicking a list row slides a panel in from the right showing where the item
    // places (Light/Med/Heavy/Firepower/Support/Power) within the SELECTED faction
    // + case only. Re-ranks live when faction/case changes while open.
    const DETAIL_METRICS = [
        { key: 'light',     label: 'Light'     },
        { key: 'medium',    label: 'Medium'    },
        { key: 'heavy',     label: 'Heavy'     },
        { key: 'firepower', label: 'Firepower' },
        { key: 'support',   label: 'Support'   },
        { key: 'power',     label: 'Power'     },
    ];

    function rankIn(list, name, metric) {
        const sorted = list.slice().sort((a, b) => b[metric] - a[metric]);
        return { rank: sorted.findIndex(x => x.item === name) + 1, total: sorted.length };
    }

    // Rank-number text colour by placement band.
    function rankTier(rank) {
        if (rank === 1) return 'rank-gold';    // gold
        if (rank === 2) return 'rank-silver';  // silver
        if (rank === 3) return 'rank-bronze';  // bronze
        if (rank <= 5)  return 'rank-tier4';   // 4–5   emerald
        if (rank <= 10) return 'rank-tier6';   // 6–10  blue
        if (rank <= 20) return 'rank-tier11';  // 11–20 violet
        return '';                             // 21+   default
    }

    function highlightDetailRow() {
        document.querySelectorAll('#rankings-tbody tr').forEach(tr =>
            tr.classList.toggle('row-selected', tr.dataset.item === currentDetailItem)
        );
    }

    function openDetail(name) {
        const all = calculateRankings(currentFaction, currentCase);
        const it  = all.find(x => x.item === name);
        if (!it) return;
        currentDetailItem = name;

        const factionLabel = (FACTIONS.find(f => f.key === currentFaction) || {}).label || currentFaction;
        const inType = all.filter(x => x.type === it.type);
        const scopeList = detailScope === 'type' ? inType : all;
        const scopeFoot = detailScope === 'type'
            ? `Placement among ${scopeList.length} ${escHtml(it.type)} items for this faction &amp; case.`
            : `Placement among all ${all.length} items for this faction &amp; case.`;

        const rowsHtml = DETAIL_METRICS.map(m => {
            const o = rankIn(scopeList, name, m.key);
            const medal = rankTier(o.rank);
            const pct = o.total > 1 ? Math.round(((o.total - o.rank) / (o.total - 1)) * 100) : 100;
            return `
                <div class="metric-row${m.key === 'power' ? ' metric-row-power' : ''}">
                    <div class="metric-top">
                        <span class="metric-label">${m.label}</span>
                        <span class="metric-val">${fmt(it[m.key])}</span>
                    </div>
                    <div class="metric-rankline">
                        <span class="metric-rank ${medal}">#${o.rank}</span>
                        <span class="metric-of">of ${o.total}</span>
                    </div>
                    <div class="metric-bar"><div class="metric-bar-fill" style="width:${pct}%"></div></div>
                </div>`;
        }).join('');

        const panel = document.getElementById('detail-panel');
        panel.setAttribute('aria-hidden', 'false');
        panel.innerHTML = `
            <div class="detail-head">
                <img src="../common/icons/${escHtml(it.icon)}" class="detail-icon" onerror="this.style.opacity='0.2'">
                <div class="detail-title">
                    <div class="detail-name">${escHtml(it.item)}</div>
                    <div class="detail-type">${escHtml(it.type)}</div>
                </div>
                <button class="detail-close" id="detail-close" aria-label="Close">&times;</button>
            </div>
            <div class="detail-sub">
                <img src="../common/icons/${escHtml(currentFaction)}.png" onerror="this.style.display='none'">
                <span>${escHtml(factionLabel)}</span>
                <span class="detail-sub-sep">&middot;</span>
                <img src="${escHtml(caseIcon(currentCase))}" onerror="this.style.display='none'">
                <span>${escHtml(currentCase)}</span>
            </div>
            <div class="detail-scope">
                <button class="scope-btn${detailScope === 'all' ? ' active' : ''}" data-scope="all">All items</button>
                <button class="scope-btn${detailScope === 'type' ? ' active' : ''}" data-scope="type">${escHtml(it.type)} only</button>
            </div>
            <div class="detail-metrics">${rowsHtml}</div>
            <div class="detail-foot">${scopeFoot}</div>`;

        document.getElementById('detail-close').addEventListener('click', closeDetail);
        panel.querySelectorAll('.scope-btn').forEach(b => b.addEventListener('click', () => {
            detailScope = b.dataset.scope;
            openDetail(currentDetailItem); // re-rank in the chosen scope
        }));
        panel.classList.add('open');
        highlightDetailRow();
    }

    function closeDetail() {
        currentDetailItem = null;
        const panel = document.getElementById('detail-panel');
        panel.classList.remove('open');
        panel.setAttribute('aria-hidden', 'true');
        highlightDetailRow();
    }

    // Re-rank the open panel for the current faction/case (called after a switch).
    function refreshDetail() { if (currentDetailItem) openDetail(currentDetailItem); }

    // ── FILTERED DATA ────────────────────────────────────────────────────────
    function getFilteredData() {
        const selected   = new Set([...document.querySelectorAll('.type-filter:checked')].map(cb => cb.value));
        const searchTerm = document.getElementById('search-input').value.toLowerCase();
        return calculateRankings(currentFaction, currentCase).filter(item =>
            selected.has(item.type) && (!searchTerm || item.item.toLowerCase().includes(searchTerm))
        );
    }

    // ── TABLE VIEW ───────────────────────────────────────────────────────────
    function updateTable() {
        const tbody = document.getElementById('rankings-tbody');
        const data  = getFilteredData().slice().sort((a, b) => {
            let va = a[currentSort.column], vb = b[currentSort.column];
            if (!isNaN(va)) { va = parseFloat(va); vb = parseFloat(vb); }
            if (va < vb) return currentSort.direction === 'asc' ? -1 : 1;
            if (va > vb) return currentSort.direction === 'asc' ?  1 : -1;
            return 0;
        });

        const frag = document.createDocumentFragment();
        data.forEach((item, i) => {
            const rankClass = i === 0 ? 'rank-gold' : i === 1 ? 'rank-silver' : i === 2 ? 'rank-bronze' : '';
            const tr = document.createElement('tr');
            tr.className = 'ranking-row' + (item.item === currentDetailItem ? ' row-selected' : '');
            tr.dataset.item = item.item;
            tr.innerHTML = `
                <td class="text-center font-black ${rankClass}">${i + 1}</td>
                <td class="item-col">
                    <div class="flex items-center gap-2 md:gap-4 overflow-hidden">
                        <img src="../common/icons/${escHtml(item.icon)}" class="item-icon-list flex-shrink-0" onerror="this.style.opacity='0.2'">
                        <div class="min-w-0 flex-grow">
                            <div class="font-semibold text-white text-sm leading-tight mb-0.5 item-name-text">${escHtml(item.item)}</div>
                            <div class="text-[9px] text-gray-500 uppercase tracking-tight">${escHtml(item.type)}</div>
                        </div>
                    </div>
                </td>
                <td class="text-center text-[11px] text-gray-500">${fmt(item.light)}</td>
                <td class="text-center text-[11px] text-gray-500">${fmt(item.medium)}</td>
                <td class="text-center text-[11px] text-gray-500">${fmt(item.heavy)}</td>
                <td class="text-center font-bold text-[11px]">${fmt(item.firepower)}</td>
                <td class="text-center font-bold text-[11px] text-blue-400/70">${fmt(item.support)}</td>
                <td class="text-center text-amber-500 font-black text-[11px]">${fmt(item.power)}</td>`;
            frag.appendChild(tr);
        });

        tbody.innerHTML = '';
        tbody.appendChild(frag);
    }

    // ── GRAPH VIEW ───────────────────────────────────────────────────────────
    function updateGraph() {
        const data      = getFilteredData();
        const typeMap   = new Map(allTypes.map((type, i) => [type, i]));
        const tooltipEl = document.getElementById('graph-tooltip');

        const datasets = allTypes.map((type, idx) => {
            const typeData = data
                .filter(item => item.type === type)
                .map(item => ({ x: parseFloat(item[currentMetric]), y: typeMap.get(type), item }));
            return {
                label: type, data: typeData, showLine: false,
                borderColor:      TYPE_COLORS[idx % TYPE_COLORS.length],
                pointRadius: 10,  pointHoverRadius: 14,
                pointStyle: typeData.map(d => { const img = itemImages[d.item.icon]; return (img && img.complete && img.naturalWidth > 0) ? img : 'circle'; })
            };
        }).filter(ds => ds.data.length > 0);

        const values    = data.map(item => parseFloat(item[currentMetric]));
        const minVal    = values.length ? Math.min(...values, 0)  : 0;
        const maxVal    = values.length ? Math.max(...values, 20) : 20;
        const dataRange = maxVal - minVal;

        if (panX === null) panX = minVal + dataRange / 2;
        const range = dataRange / zoomLevel;
        let xMin = panX - range / 2, xMax = panX + range / 2;
        if (xMin < minVal - 2) { xMin = minVal - 2; xMax = xMin + range; }
        if (xMax > maxVal + 2) { xMax = maxVal + 2; xMin = xMax - range; }

        const axisFont = { family: "'Inter', sans-serif", weight: 'bold', size: 10 };
        const tickFont = { family: "'Inter', sans-serif", size: 9 };

        if (rankingsChart) {
            rankingsChart.data.datasets        = datasets;
            rankingsChart.options.scales.x.min = xMin;
            rankingsChart.options.scales.x.max = xMax;
            rankingsChart.update(zoomLevel === 1 ? { duration: 800 } : 'none');
            return;
        }

        const ctx = document.getElementById('rankings-chart').getContext('2d');
        rankingsChart = new Chart(ctx, {
            type: 'scatter',
            data: { datasets },
            options: {
                responsive: true, maintainAspectRatio: false,
                layout: { padding: { left: 40, right: 40, top: 10, bottom: 10 } },
                events: ['mousemove','mouseout','click','mousedown','mouseup','touchstart','touchmove','touchend'],
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        enabled: false,
                        external({ tooltip }) {
                            if (tooltip.opacity === 0 || isDragging) { tooltipEl.style.opacity = 0; return; }
                            if (!tooltip.dataPoints?.length) return;
                            const item = tooltip.dataPoints[0].raw.item;
                            tooltipEl.innerHTML = `
                                <div class="flex items-center gap-4 mb-4 border-b border-gray-800 pb-3">
                                    <img src="../common/icons/${escHtml(item.icon)}" class="h-10 w-10 bg-black border border-gray-700 rounded p-1 shadow-lg" onerror="this.style.opacity='0.2'">
                                    <div>
                                        <div class="font-black text-white uppercase text-sm leading-tight">${escHtml(item.item)}</div>
                                        <div class="text-[9px] text-amber-500 font-bold tracking-widest">${escHtml(item.type)}</div>
                                    </div>
                                </div>
                                <div class="space-y-1.5 text-[10px]">
                                    <div class="flex justify-between gap-12"><span class="text-gray-500">LIGHT:</span><span class="text-white font-bold">${fmt(item.light)}</span></div>
                                    <div class="flex justify-between gap-12"><span class="text-gray-500">MEDIUM:</span><span class="text-white font-bold">${fmt(item.medium)}</span></div>
                                    <div class="flex justify-between gap-12"><span class="text-gray-500">HEAVY:</span><span class="text-white font-bold">${fmt(item.heavy)}</span></div>
                                    <div class="h-px bg-gray-800 my-1"></div>
                                    <div class="flex justify-between gap-12"><span class="text-gray-400">FIREPOWER:</span><span class="text-white font-bold">${fmt(item.firepower)}</span></div>
                                    <div class="flex justify-between gap-12"><span class="text-gray-400">SUPPORT:</span><span class="text-blue-400 font-bold">${fmt(item.support)}</span></div>
                                    <div class="flex justify-between gap-12"><span class="text-amber-500 font-black text-xs">POWER:</span><span class="text-amber-500 font-black text-xs">${fmt(item.power)}</span></div>
                                </div>`;
                            const pos = rankingsChart.canvas.getBoundingClientRect();
                            let xPos = pos.left + window.scrollX + tooltip.caretX + 20;
                            let yPos = pos.top  + window.scrollY + tooltip.caretY - 100;
                            requestAnimationFrame(() => {
                                const tw = tooltipEl.offsetWidth, th = tooltipEl.offsetHeight;
                                if (xPos + tw > window.innerWidth)               xPos = pos.left + window.scrollX + tooltip.caretX - tw - 20;
                                if (yPos + th > window.innerHeight + window.scrollY) yPos = window.innerHeight + window.scrollY - th - 10;
                                if (yPos < window.scrollY)                       yPos = window.scrollY + 10;
                                tooltipEl.style.left = xPos + 'px';
                                tooltipEl.style.top  = yPos + 'px';
                                tooltipEl.style.opacity = 1;
                            });
                        }
                    }
                },
                scales: {
                    x: { min: xMin, max: xMax, title: { display: true, text: 'RATING INTENSITY', color: '#444', font: axisFont }, grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#666', font: tickFont } },
                    y: { ticks: { color: '#666', stepSize: 1, font: tickFont, callback: v => allTypes[v] ?? '' }, grid: { color: 'rgba(255,255,255,0.03)' }, min: -0.5, max: allTypes.length - 0.5 }
                }
            }
        });

        // Pan handlers — registered once on chart creation
        const startPan = clientX => {
            if (zoomLevel === 1) return;
            isDragging = true; lastDragX = clientX;
            ctx.canvas.style.cursor = 'grabbing';
            tooltipEl.style.opacity = 0;
        };
        const movePan = (clientX, e) => {
            if (!isDragging || zoomLevel === 1) return;
            if (e.cancelable) e.preventDefault();
            const w = rankingsChart.chartArea.right - rankingsChart.chartArea.left;
            panX -= ((clientX - lastDragX) / w) * (rankingsChart.scales.x.max - rankingsChart.scales.x.min);
            lastDragX = clientX;
            updateGraph();
        };
        const endPan = () => { isDragging = false; if (ctx.canvas) ctx.canvas.style.cursor = 'pointer'; };

        ctx.canvas.addEventListener('mousedown',  e => startPan(e.clientX));
        ctx.canvas.addEventListener('mousemove',  e => movePan(e.clientX, e));
        ctx.canvas.addEventListener('mouseleave', () => { tooltipEl.style.opacity = 0; });
        ctx.canvas.addEventListener('touchstart', e => startPan(e.touches[0].clientX), { passive: false });
        ctx.canvas.addEventListener('touchmove',  e => movePan(e.touches[0].clientX, e), { passive: false });
        ctx.canvas.addEventListener('touchend',  endPan);
        window.addEventListener('mouseup', endPan);
    }

    // ── MOBILE DROPDOWNS ─────────────────────────────────────────────────────

    function syncMobileControls() {
        document.getElementById('mobile-faction-icon').src = `../common/icons/${currentFaction}.png`;
        document.getElementById('mobile-faction-label').textContent = currentFaction.toUpperCase();
        const icon = document.getElementById('mobile-case-icon');
        icon.src = caseIcon(currentCase);
        icon.style.display = '';
        document.getElementById('mobile-case-label').textContent = currentCase;
    }

    function buildMobileFactionPanel() {
        const panel = document.getElementById('mobile-faction-panel');
        panel.innerHTML = FACTIONS.map(f => `
            <button class="mobile-dd-option${currentFaction === f.key ? ' active' : ''}" data-faction="${f.key}">
                <img src="../common/icons/${f.key}.png" alt="" onerror="this.style.display='none'">
                ${f.label}
            </button>`).join('');
        panel.querySelectorAll('.mobile-dd-option').forEach(btn => {
            btn.addEventListener('click', () => {
                closeMobileDropdowns();
                if (btn.dataset.faction === currentFaction) return;
                document.querySelectorAll('#faction-tabs .tab-title').forEach(t => {
                    t.classList.toggle('active',   t.dataset.faction === btn.dataset.faction);
                    t.classList.toggle('inactive', t.dataset.faction !== btn.dataset.faction);
                });
                currentFaction = btn.dataset.faction;
                currentCase = getCaseNames(currentFaction)[0] ?? 'NORMAL';
                buildCaseSelector(currentFaction);
                panX = null;
                currentView === 'list' ? updateTable() : updateGraph();
                refreshDetail();
            });
        });
    }

    function buildMobileCasePanel() {
        const panel = document.getElementById('mobile-case-panel');
        panel.innerHTML = getCaseNames(currentFaction).map(c => `
            <button class="mobile-dd-option${c === currentCase ? ' active' : ''}" data-case="${escHtml(c)}">
                <img src="${escHtml(caseIcon(c))}" alt="" onerror="this.style.display='none'">
                ${escHtml(c)}
            </button>`).join('');
        panel.querySelectorAll('.mobile-dd-option').forEach(btn => {
            btn.addEventListener('click', () => {
                closeMobileDropdowns();
                if (btn.dataset.case === currentCase) return;
                currentCase = btn.dataset.case;
                document.querySelectorAll('#case-slider .slider-option').forEach(o =>
                    o.classList.toggle('active', o.dataset.case === currentCase)
                );
                syncMobileControls();
                panX = null;
                currentView === 'list' ? updateTable() : updateGraph();
                refreshDetail();
            });
        });
    }

    function closeMobileDropdowns() {
        document.querySelectorAll('.mobile-dd-btn').forEach(btn => {
            btn.classList.remove('open');
            btn.querySelector('.dd-chevron').style.transform = '';
        });
        document.querySelectorAll('.mobile-dd-panel').forEach(p => p.classList.remove('open'));
    }

    function toggleMobileDropdown(btnId, panelId, buildFn) {
        const btn   = document.getElementById(btnId);
        const panel = document.getElementById(panelId);
        const wasOpen = panel.classList.contains('open');
        closeMobileDropdowns();
        if (!wasOpen) { buildFn(); btn.classList.add('open'); panel.classList.add('open'); }
    }

    // ── EVENT LISTENERS ──────────────────────────────────────────────────────

    // Faction slider (block switcher)
    initSlider('faction-slider', (opt) => {
        currentFaction = opt.dataset.faction;
        currentCase = getCaseNames(currentFaction)[0] ?? 'NORMAL';
        buildCaseSelector(currentFaction);
        panX = null;
        currentView === 'list' ? updateTable() : updateGraph();
        refreshDetail();
    });

    // View slider (block switcher)
    initSlider('view-slider', (opt) => {
        const target = opt.dataset.view;
        if (target === currentView) return;
        document.getElementById(currentView + '-view').classList.add('hidden');
        document.getElementById(target + '-view').classList.remove('hidden');
        currentView = target;
        currentView === 'list' ? updateTable() : updateGraph();
    });

    // Column sort
    document.querySelectorAll('.sortable-header').forEach(header => {
        header.addEventListener('click', () => {
            const col = header.dataset.sort;
            currentSort.direction = (currentSort.column === col && currentSort.direction === 'desc') ? 'asc' : 'desc';
            currentSort.column = col;
            document.querySelectorAll('.sortable-header').forEach(h => h.classList.remove('asc', 'desc', 'th-highlight'));
            header.classList.add(currentSort.direction, 'th-highlight');
            updateTable();
        });
    });

    // Zoom slider
    document.getElementById('zoom-slider').addEventListener('input', e => {
        zoomLevel = parseFloat(e.target.value);
        if (zoomLevel === 1) panX = null;
        updateGraph();
    });

    // Metric slider
    initSlider('metric-slider', opt => { currentMetric = opt.dataset.metric; panX = null; updateGraph(); });

    // Type filters & search
    document.getElementById('filter-container').addEventListener('change', () => currentView === 'list' ? updateTable() : updateGraph());
    document.getElementById('search-input').addEventListener('input',      () => currentView === 'list' ? updateTable() : updateGraph());

    // Item detail slide-over — click a list row to open; backdrop or Esc to close
    document.getElementById('rankings-tbody').addEventListener('click', e => {
        const tr = e.target.closest('tr[data-item]');
        if (!tr) return;
        if (tr.dataset.item === currentDetailItem) closeDetail();  // click again to close
        else openDetail(tr.dataset.item);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDetail(); });

    // Any click inside the panel is handled internally and must never reach the
    // outside-close handler below. Attached to the panel element (it persists even
    // though its inner HTML is rebuilt on every open), so re-rendered controls like
    // the scope toggle can't accidentally trip the close.
    document.getElementById('detail-panel').addEventListener('click', e => e.stopPropagation());

    // Click anywhere neutral on the main page closes the panel. Only an actual
    // interactive control keeps it open: a list row (swaps items), a slider option /
    // sortable header / filter / search / mobile control (they do their own thing and
    // re-rank the open panel). Empty areas — including the spacers around the view
    // slider — are NOT protected, so they close it.
    const KEEP_OPEN = 'tr[data-item], .slider-option, .sortable-header, .mobile-dd-btn, .mobile-dd-panel, input, select, button, label, a';
    document.addEventListener('click', e => {
        if (!document.getElementById('detail-panel').classList.contains('open')) return;
        if (e.target.closest(KEEP_OPEN)) return;
        closeDetail();
    });

    // Mobile drop-up buttons
    document.getElementById('mobile-faction-btn').addEventListener('click', e => { e.stopPropagation(); toggleMobileDropdown('mobile-faction-btn', 'mobile-faction-panel', buildMobileFactionPanel); });
    document.getElementById('mobile-case-btn').addEventListener('click',    e => { e.stopPropagation(); toggleMobileDropdown('mobile-case-btn',    'mobile-case-panel',    buildMobileCasePanel);    });
    document.addEventListener('click', closeMobileDropdowns);

    // ── INITIAL RENDER ───────────────────────────────────────────────────────
    document.getElementById('loading-label').textContent = 'Calculating Rankings...';
    buildCaseSelector(currentFaction);
    currentCase = getCaseNames(currentFaction)[0] ?? 'NORMAL';
    document.getElementById('loading-overlay').style.display = 'none';
    updateTable();
});