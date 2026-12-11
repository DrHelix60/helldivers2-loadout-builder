/*
 * armour_passive_stats.js  (replaces siege_modifiers_view.js)
 *
 * Shows the per-item stat changes applied by the three reload/ammo armour passives:
 *   - Siege-Ready:          primaries reload ÷1.3; ALL weapons ammo +20% (mags-spare band table),
 *                           except GP-20 Ultimatum and underbarrel weapons.
 *   - Reinforced Epaulettes: primaries reload ÷1.3 (+melee, not shown here).
 *   - True Grit:            support weapons reload ÷1.3; ergonomics +20.
 *
 * Data: fetch_stats.php?action=armour_passives  — first item_stats row per item (main mode),
 * joined to items for the support_weapon flag + slot type. Includes items with missing data.
 *
 * Mechanics sourced from helldivers.wiki.gg (Siege-Ready / Reinforced Epaulettes / True Grit).
 */

const LOADING_HTML = `
    <div class="flex flex-col justify-center items-center p-12 h-full">
        <div class="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p class="text-gray-500 text-xs mt-3 uppercase tracking-widest">Loading passive data...</p>
    </div>`;

const RELOAD_DIVISOR = 1.3;                 // 30% faster = ÷1.3
// Uptime modifier: how much the 30% reload buff improves effective fire uptime.
// R = reload time / mag-dump time; M = (1 + R) / (1 + 0.7R). Higher R (long reload,
// quick dump) => bigger benefit. Approaches 1/0.7 = 1.43x as R -> infinity.
function uptimeModifier(reload, magSize, rpm) {
    const rl = parseFloat(reload), mg = parseFloat(magSize), rp = parseFloat(rpm);
    if (isNaN(rl) || isNaN(mg) || isNaN(rp) || rp <= 0 || rl <= 0) return null;
    const dump = mg / (rp / 60);
    if (dump <= 0) return null;
    const R = rl / dump;
    return { R, M: (1 + R) / (1 + 0.7 * R) };
}
const ERGO_BONUS = 20;                      // True Grit +20 ergonomics
const AMMO_EXCLUDE = ['GP-20 ULTIMATUM'];   // Siege ammo bonus does not apply

// Siege ammo: spare-mags band -> extra mags (wiki table). ceil(spare/5) reproduces +1/+2/+3/+4.
function siegeExtraMags(magsSpare) {
    const m = parseFloat(magsSpare);
    if (isNaN(m) || m <= 0) return 0;
    if (m <= 5)  return 1;
    if (m <= 10) return 2;
    if (m <= 15) return 3;
    return 4;
}

const num = (v) => { const f = parseFloat(v); return isNaN(f) ? null : f; };
const present = (v) => v != null && v !== '' && String(v).trim() !== '-';

// ── the three passives ────────────────────────────────────────────────────────
const PASSIVES = {
    siege: {
        name: 'Siege-Ready',
        icon: 'siege_ready.png',
        blurb: 'Reloads primaries 30% faster (reload &amp; tactical). Increases ammo capacity of all weapons by 20% (except the GP-20 Ultimatum and underbarrel weapons). Does not affect weapon backpacks.',
        // which items to include: reload column = all primaries; ammo column = all weapons.
        includes: () => true,   // show everything, columns decide relevance
    },
    epaulettes: {
        name: 'Reinforced Epaulettes',
        icon: 'reinforced_epaulettes.png',
        blurb: 'Reloads primaries 30% faster (reload &amp; tactical). Also +20% melee damage and a 50% chance to avoid grievous limb injury (not shown here).',
        includes: (it) => (it.slot || '').toLowerCase() === 'primary',
    },
    truegrit: {
        name: 'True Grit',
        icon: 'true_grit.png',
        blurb: 'Reloads support weapons 30% faster (reload &amp; tactical; not assisted reloads). Increases weapon ergonomics by 20 points, reducing drag on weapon movement.',
        includes: (it) => String(it.support_weapon) === '1' || it.support_weapon === 1,
    },
};

function injectStyles() {
    if (document.getElementById('apstat-styles')) return;
    const style = document.createElement('style');
    style.id = 'apstat-styles';
    style.textContent = `
        #apstat-view, #apstat-view th, #apstat-view td { font-family: 'Inter', sans-serif; }
        #apstat-scroll::-webkit-scrollbar { width: 4px; }
        #apstat-scroll::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
        #apstat-scroll::-webkit-scrollbar-thumb { background: var(--color-amber); }
        .apstat-row td { height: 40px; padding: 4px 12px !important; }
        .apstat-tab { cursor:pointer; }
        .apstat-tab.active { color:#000; background:var(--color-amber); font-weight:800; }
        .apstat-na { color:#4b5563; }
        .apstat-up { color:#22c55e; }
    `;
    document.head.appendChild(style);
}

function cell(v) {
    if (!present(v)) return '<span class="apstat-na">&mdash;</span>';
    return String(v);
}

// Build the table for a given passive key.
let LAST_RECS = [];
function renderTable(items, passiveKey) {
    const P = PASSIVES[passiveKey];
    const rows = items.filter(P.includes);

    // Column set differs per passive.
    const showAmmo = passiveKey === 'siege';
    const showErgo = passiveKey === 'truegrit';
    const isPrimaryReload = passiveKey === 'siege' || passiveKey === 'epaulettes';

    const arrow = (k) => SORT.key === k ? (SORT.dir === 1 ? ' \u25b2' : ' \u25bc') : '';
    const th = (k, label, align) => `<th class="text-${align} text-[10px] !py-1 uppercase cursor-pointer select-none hover:text-white apstat-sort" data-sort="${k}">${label}${arrow(k)}</th>`;
    const header = `
        <tr class="text-gray-500 border-b border-gray-800">
            ${th('name','Weapon','left')}
            ${th('reload','Reload','center')}
            ${th('newReload','New Reload','center')}
            ${th('tac','Tac. Reload','center')}
            ${th('newTac','New Tac.','center')}
            ${th('modifier','Uptime x','center')}
            ${th('dpsMult','DPS x','center')}
            ${showAmmo ? th('magsSpare','Spare Mags','center') + th('extra','+ Ammo','center') : ''}
            ${showErgo ? th('ergo','Ergo','center') + th('newErgo','New Ergo','center') : ''}
        </tr>`;

    // Build sortable records first (so derived columns sort correctly), then order by SORT.
    const recs = rows.map(it => {
        const reload = num(it.reload), tac = num(it.tactical_reload), ergo = num(it.ergonomics);
        const reloadApplies0 = isPrimaryReload ? (it.slot || '').toLowerCase() === 'primary' : (String(it.support_weapon) === '1');
        const nr = (reloadApplies0 && reload != null) ? reload / RELOAD_DIVISOR : null;
        const nt = (reloadApplies0 && tac != null) ? tac / RELOAD_DIVISOR : null;
        const excl = AMMO_EXCLUDE.includes((it.item || '').toUpperCase());
        const ex = (showAmmo && !excl) ? siegeExtraMags(it.mags_spare) : 0;
        const ne = (showErgo && ergo != null) ? ergo + ERGO_BONUS : null;
        const um = reloadApplies0 ? uptimeModifier(it.reload, it.mag_size, it.rpm) : null;
        // Sustained DPS (accounts for reload): damage-per-mag / (dump + reload). New uses reload/1.3.
        let dpsOld = null, dpsNew = null, dpsMult = null;
        const dmgBase = num(it.base), dUnits = num(it.units) || 1, dMag = num(it.mag_size), dRpm = num(it.rpm), dRel = num(it.reload);
        if (reloadApplies0 && dmgBase != null && dMag && dRpm && dRpm > 0 && dRel != null && dRel > 0) {
            const dump = dMag / (dRpm / 60);
            const dmgPerMag = dmgBase * dUnits * dMag;
            if (dump + dRel > 0) {
                dpsOld = dmgPerMag / (dump + dRel);
                dpsNew = dmgPerMag / (dump + dRel / RELOAD_DIVISOR);
                dpsMult = dpsOld > 0 ? dpsNew / dpsOld : null;
            }
        }
        return { it, name:(it.item||''), reload, tac, ergo, newReload:nr, newTac:nt, magsSpare:num(it.mags_spare), extra:ex, newErgo:ne, excluded:excl,
                 ratio: um ? um.R : null, modifier: um ? um.M : null, dpsOld, dpsNew, dpsMult };
    });
    const dir = SORT.dir;
    const gv = (r, k) => {
        switch(k){
            case 'name': return r.name.toLowerCase();
            case 'reload': return r.reload; case 'newReload': return r.newReload;
            case 'tac': return r.tac; case 'newTac': return r.newTac;
            case 'magsSpare': return r.magsSpare; case 'extra': return r.extra;
            case 'ergo': return r.ergo; case 'newErgo': return r.newErgo;
            case 'modifier': return r.modifier;
            case 'dpsMult': return r.dpsMult;
            default: return r.name.toLowerCase();
        }
    };
    recs.sort((a,b) => {
        const va = gv(a, SORT.key), vb = gv(b, SORT.key);
        // nulls always sort to the bottom regardless of direction
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (va < vb) return -1 * dir;
        if (va > vb) return 1 * dir;
        return 0;
    });

    LAST_RECS = recs;
    const body = recs.map(rec => {
        const it = rec.it;
        const reload = rec.reload, tac = rec.tac, ergo = rec.ergo;
        const newReload = rec.newReload, newTac = rec.newTac, excluded = rec.excluded, extra = rec.extra, newErgo = rec.newErgo;

        return `
            <tr class="apstat-row hover:bg-white/5 transition-colors border-b border-gray-900" data-name="${(it.item||'').toLowerCase()}">
                <td class="text-left">
                    <div class="flex items-center gap-2">
                        <img src="../common/icons/${it.icon || 'default.png'}" class="w-6 h-6 object-contain shrink-0" onerror="this.style.opacity=0.15">
                        <span class="text-[11px] uppercase text-white truncate">${it.item}</span>
                    </div>
                </td>
                <td class="text-center font-mono text-[11px] text-gray-300">${cell(reload != null ? reload.toFixed(2) : null)}</td>
                <td class="text-center font-mono text-[11px] ${newReload!=null?'apstat-up':''}">${newReload != null ? newReload.toFixed(2) : '<span class="apstat-na">&mdash;</span>'}</td>
                <td class="text-center font-mono text-[11px] text-gray-300">${cell(tac != null ? tac.toFixed(2) : null)}</td>
                <td class="text-center font-mono text-[11px] ${newTac!=null?'apstat-up':''}">${newTac != null ? newTac.toFixed(2) : '<span class="apstat-na">&mdash;</span>'}</td>
                <td class="text-center font-mono text-[11px] ${rec.modifier!=null?'apstat-up':''}">${rec.modifier != null ? 'x'+rec.modifier.toFixed(3) : '<span class="apstat-na">&mdash;</span>'}</td>
                <td class="text-center font-mono text-[11px] ${rec.dpsMult!=null?'apstat-up':''}">${rec.dpsMult != null ? 'x'+rec.dpsMult.toFixed(3) : '<span class="apstat-na">&mdash;</span>'}</td>
                ${showAmmo ? `
                    <td class="text-center font-mono text-[11px] text-gray-300">${cell(present(it.mags_spare) ? it.mags_spare : null)}</td>
                    <td class="text-center font-mono text-[11px] ${extra>0?'apstat-up':''}">${excluded ? '<span class="apstat-na">n/a</span>' : (extra>0 ? '+'+extra : '<span class="apstat-na">&mdash;</span>')}</td>
                ` : ''}
                ${showErgo ? `
                    <td class="text-center font-mono text-[11px] text-gray-300">${cell(ergo != null ? ergo : null)}</td>
                    <td class="text-center font-mono text-[11px] ${newErgo!=null?'apstat-up':''}">${newErgo != null ? newErgo : '<span class="apstat-na">&mdash;</span>'}</td>
                ` : ''}
            </tr>`;
    }).join('');

    return `
        <div class="text-[11px] text-gray-400 leading-snug mb-2 p-2 border border-gray-800 rounded" style="background:#000">${P.blurb}</div>
        <div class="overflow-y-auto" id="apstat-scroll" style="max-height:60vh;background:#000">
            <table class="w-full">
                <thead class="sticky top-0 bg-black z-10">${header}</thead>
                <tbody>${body || '<tr><td class="text-gray-600 text-xs p-4">No weapons for this passive.</td></tr>'}</tbody>
            </table>
        </div>`;
}

// Build/refresh the Chart.js horizontal bar for the active chart mode.
function buildChart(passiveKey) {
    if (typeof Chart === 'undefined') return;
    const canvas = document.getElementById('apstat-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (apChart) { apChart.destroy(); apChart = null; }
    const noLabels = (typeof ChartDataLabels === 'undefined');

    if (CHART_MODE === 'reload') {
        // ensure the canvas exists (bar mode may have replaced inner HTML); rerender provides it fresh
        if (!document.getElementById('apstat-chart')) return;
        // reset any bar-mode sizing/scroll on the container + canvas
        const outerR = document.getElementById('apstat-chart-outer');
        const innerR = document.getElementById('apstat-chart-inner');
        if (outerR) { outerR.style.overflowY = 'hidden'; outerR.style.height = '560px'; }
        if (innerR) { innerR.style.height = '100%'; innerR.style.minHeight = '100%'; }
        // Scatter on the theoretical uptime-modifier curve, with staggered vertical sticks + item icons.
        const dots = LAST_RECS.filter(r => r.ratio != null && r.modifier != null)
                              .map((r, i) => ({ x: r.ratio, y: r.modifier, name: r.name, icon: r.it.icon }));
        // curve must span the full data range — support weapons can have R well above 10.
        const maxR = Math.max(10, ...dots.map(d => d.x)) * 1.1;
        const steps = 240;
        const curve = Array.from({ length: steps + 1 }, (_, i) => { const R = (i / steps) * maxR; return { x: R, y: (1 + R) / (1 + 0.7 * R) }; });

        // Hover-flash plugin: only the dot under the cursor sprouts a stick + icon + name.
        const stickPlugin = {
            id: 'stickIconsHover',
            afterDatasetsDraw(chart) {
                const active = chart.getActiveElements ? chart.getActiveElements() : [];
                if (!active.length) return;
                const meta = chart.getDatasetMeta(1);
                const g = chart.ctx;
                active.forEach(a => {
                    if (a.datasetIndex !== 1) return;   // only weapon dots
                    const el = meta.data[a.index]; const d = dots[a.index]; if (!el || !d) return;
                    const px = el.x, py = el.y, len = 46, tipY = py - len, sz = 22;
                    g.save();
                    g.strokeStyle = 'rgba(226,232,240,0.8)'; g.lineWidth = 1.2;
                    g.beginPath(); g.moveTo(px, py); g.lineTo(px, tipY); g.stroke();
                    // icon box
                    const img = getIcon(d.icon);
                    g.fillStyle = '#0a0a0a'; g.strokeStyle = 'rgba(226,232,240,0.6)'; g.lineWidth = 1;
                    g.fillRect(px - sz/2, tipY - sz, sz, sz); g.strokeRect(px - sz/2, tipY - sz, sz, sz);
                    if (img && img.complete && img.naturalWidth) { try { g.drawImage(img, px - sz/2 + 1, tipY - sz + 1, sz - 2, sz - 2); } catch(e){} }
                    // name label above the icon
                    g.font = "bold 10px Inter, sans-serif"; g.textAlign = 'center'; g.fillStyle = '#e5e7eb';
                    const tw = g.measureText(d.name).width;
                    g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(px - tw/2 - 4, tipY - sz - 16, tw + 8, 14);
                    g.fillStyle = '#e5e7eb'; g.fillText(d.name, px, tipY - sz - 5);
                    g.restore();
                });
            }
        };

        apChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [
                    { label: 'Theoretical curve', type: 'line', data: curve, borderColor: 'rgba(56,189,248,0.5)', borderWidth: 1.5, pointRadius: 0, fill: false, tension: 0.1 },
                    { label: 'Weapons', data: dots, backgroundColor: '#22c55e', pointRadius: 4, pointHoverRadius: 6 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                interaction: { mode: 'nearest', intersect: true },
                layout: { padding: { top: 20 } },
                plugins: {
                    legend: { display: false },
                    datalabels: { display: false },
                    tooltip: { callbacks: { label: c => c.raw.name ? `${c.raw.name}: x${c.raw.y.toFixed(3)} (R=${c.raw.x.toFixed(2)})` : `x${c.parsed.y.toFixed(3)}` } }
                },
                scales: {
                    x: { title: { display: true, text: 'Reload time / fire duration (R)', color: '#6b7280', font: { size: 9 } }, min: 0, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6b7280', font: { size: 8 } } },
                    y: { title: { display: true, text: 'Uptime modifier (x)', color: '#6b7280', font: { size: 9 } }, min: 1, max: 1.45, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#6b7280', font: { size: 8 } } }
                }
            },
            plugins: [stickPlugin].concat(noLabels ? [] : [ChartDataLabels])
        });
        return;
    }

    // ── DPS / ergo / ammo: rendered as an HTML row list (icon + full name + proportional bar) ──
    const modeCfg = {
        dps:  { label: 'Sustained DPS gain %', color: '#22c55e',
                val: r => (r.dpsMult != null) ? (r.dpsMult - 1) * 100 : null,
                fmt: v => '+' + v.toFixed(1) + '%' },
        ergo: { label: 'Ergonomics gain %', color: '#06b6d4',
                val: r => (r.ergo && r.ergo > 0 && r.newErgo != null) ? ((r.newErgo - r.ergo) / r.ergo) * 100 : null,
                fmt: v => '+' + v.toFixed(0) + '%' },
        ammo: { label: 'Ammo capacity gain %', color: '#eab308',
                val: r => (r.magsSpare && r.magsSpare > 0 && r.extra > 0) ? (r.extra / r.magsSpare) * 100 : null,
                fmt: v => '+' + v.toFixed(0) + '%' },
    };
    const cfg = modeCfg[CHART_MODE] || modeCfg.ergo;
    const recs = LAST_RECS.map(r => ({ name: r.name, v: cfg.val(r), icon: r.it.icon })).filter(p => p.v != null)
                          .sort((a, b) => b.v - a.v);   // biggest gain first
    const maxV = recs.length ? Math.max(...recs.map(r => r.v)) : 1;

    // Render into the inner div as HTML rows. This handles icons + full names + bars with no canvas clipping.
    const inner = document.getElementById('apstat-chart-inner');
    const outer = document.getElementById('apstat-chart-outer');
    if (outer) { outer.style.overflowY = 'auto'; outer.style.overflowX = 'hidden'; outer.style.height = '560px'; }
    if (!inner) return;
    inner.style.height = 'auto';
    inner.style.minHeight = '0';
    inner.innerHTML = `
        <div class="text-[10px] uppercase tracking-widest mb-2 px-1" style="color:${cfg.color}">${cfg.label}</div>
        <div class="flex flex-col gap-[3px]">
            ${recs.map(r => `
                <div class="flex items-center gap-2" style="min-height:26px">
                    <img src="../common/icons/${r.icon || 'default.png'}" class="w-5 h-5 object-contain shrink-0" onerror="this.style.opacity=0.15">
                    <span class="text-[11px] text-gray-200 shrink-0" style="width:300px;white-space:normal;word-break:break-word;line-height:1.25" title="${r.name}">${r.name}</span>
                    <div class="flex-grow flex items-center gap-2 min-w-0">
                        <div class="h-4 rounded-sm" style="width:${maxV>0?(r.v/maxV*100):0}%;min-width:2px;background:${cfg.color}"></div>
                        <span class="text-[10px] font-mono shrink-0" style="color:${cfg.color}">${cfg.fmt(r.v)}</span>
                    </div>
                </div>`).join('')}
        </div>`;
    if (apChart) { apChart.destroy(); apChart = null; }   // no Chart.js instance in HTML mode
}

function chartToggle(passiveKey) {
    // which modes are relevant for this passive
    const modes = [{ id:'reload', label:'Uptime' }, { id:'dps', label:'DPS' }];
    if (passiveKey === 'siege') modes.push({ id:'ammo', label:'Ammo' });
    if (passiveKey === 'truegrit') modes.push({ id:'ergo', label:'Ergo' });
    if (!modes.find(m => m.id === CHART_MODE)) CHART_MODE = 'reload';
    return `<div class="flex gap-1 mb-2">${modes.map(m => `
        <button class="apstat-cmode text-[9px] uppercase tracking-widest px-2 py-1 rounded border border-gray-800 ${CHART_MODE===m.id?'bg-sky-500 text-black font-bold':'bg-gray-900 text-gray-400'}" data-cmode="${m.id}">${m.label}</button>`).join('')}</div>`;
}

function renderTabs(activeKey) {
    return `
        <div class="flex gap-1 mb-2">
            ${Object.keys(PASSIVES).map(k => `
                <button class="apstat-tab ${k===activeKey?'active':''} text-[10px] uppercase tracking-widest px-3 py-2 rounded border border-gray-800 bg-gray-900 text-gray-300"
                        data-passive="${k}">
                    <img src="../common/icons/${PASSIVES[k].icon}" class="w-4 h-4 inline-block mr-1 align-middle" onerror="this.style.display='none'">${PASSIVES[k].name}
                </button>`).join('')}
        </div>`;
}

// Explanation shown above the chart, depending on the active chart mode.
function chartExplainer() {
    if (CHART_MODE === 'dps') {
        return `<div class="border border-gray-800 rounded p-2 mb-2 text-[10px] text-gray-400 leading-relaxed" style="background:#000">
            <div class="text-[10px] text-emerald-400 uppercase tracking-widest mb-1">Sustained DPS gain</div>
            Damage output over a full fire-then-reload cycle:
            <div class="my-1 font-mono text-[10px] text-gray-300">DPS = (damage per mag) / (fire time + reload time)</div>
            The faster reload shrinks the reload time, so <span class="text-emerald-400">sustained DPS rises</span> over a prolonged
            engagement. This is <span class="text-gray-300">not</span> a change to burst DPS or fire rate &mdash; only to how much you
            fire vs reload over time. The % gain matches the uptime multiplier; weapons with long reloads relative to their mag dump gain most.
        </div>`;
    }
    if (CHART_MODE === 'reload') {
        return `<div class="border border-gray-800 rounded p-2 mb-2 text-[10px] text-gray-400 leading-relaxed" style="background:#000">
            <div class="text-[10px] text-sky-400 uppercase tracking-widest mb-1">Uptime modifier</div>
            A 30% faster reload helps some weapons far more than others. The gain depends on how long a weapon's
            reload is <span class="text-gray-300">relative to how long it takes to empty a magazine</span>:
            <div class="my-1 font-mono text-[10px] text-gray-300">
                R = T<sub>reload</sub> / T<sub>dump</sub>,&nbsp;&nbsp; T<sub>dump</sub> = mag size ÷ (RPM/60)<br>
                Uptime modifier&nbsp; M = (1 + R) / (1 + 0.7·R)
            </div>
            A high R (long reload, quick mag dump) means the buff removes a bigger share of your downtime, so
            <span class="text-emerald-400">weapons higher up the curve benefit most</span>. The gain approaches
            <span class="text-gray-300">×1.43</span> (1 ÷ 0.7) at the extreme. Each dot is a weapon on the theoretical curve.
        </div>`;
    }
    if (CHART_MODE === 'ammo') {
        return `<div class="border border-gray-800 rounded p-2 mb-2 text-[10px] text-gray-400 leading-relaxed" style="background:#000">
            <div class="text-[10px] text-amber-400 uppercase tracking-widest mb-1">Ammo capacity</div>
            Siege-Ready adds spare mags banded by count: <span class="text-gray-300">≤5 → +1, 6–10 → +2, 11–15 → +3, ≥16 → +4</span>.
            The chart shows each weapon's <span class="text-amber-400">% ammo gain</span> (extra mags ÷ current spare) &mdash; a weapon on the low end of a band gains the biggest relative boost. Does not apply to the GP-20 Ultimatum or underbarrel weapons.
        </div>`;
    }
    return `<div class="border border-gray-800 rounded p-2 mb-2 text-[10px] text-gray-400 leading-relaxed" style="background:#000">
        <div class="text-[10px] text-cyan-400 uppercase tracking-widest mb-1">Ergonomics</div>
        True Grit adds a flat <span class="text-gray-300">+20 ergonomics</span>. The chart shows each weapon's
        <span class="text-cyan-400">% ergonomics gain</span> (+20 ÷ current ergo) &mdash; <span class="text-cyan-400">heavy, low-ergonomics weapons gain the most</span> proportionally, snapping between targets far faster.
    </div>`;
}

const ICON_CACHE = {};
function getIcon(file) {
    if (!file) return null;
    if (ICON_CACHE[file]) return ICON_CACHE[file];
    const img = new Image();
    img.src = '../common/icons/' + file;
    ICON_CACHE[file] = img;
    return img;
}

let ALL_ITEMS = [];
let ACTIVE = 'siege';
let SORT = { key: 'name', dir: 1 };   // dir: 1 asc, -1 desc
let CHART_MODE = 'reload';   // reload | ergo | ammo
let apChart = null;

function rerender(container) {
    const tableHtml = renderTable(ALL_ITEMS, ACTIVE);   // also fills LAST_RECS
    container.innerHTML = `
        <div id="apstat-view" class="w-full max-w-full px-4 py-3">
            <div class="flex items-center gap-2 mb-2">
                <span class="text-sm font-black uppercase tracking-widest text-white">Armour Passive Stat Changes</span>
            </div>
            ${renderTabs(ACTIVE)}
            <div class="grid grid-cols-1 lg:grid-cols-[55%_45%] gap-3 w-full">
                <div id="apstat-body">${tableHtml}</div>
                <div class="flex flex-col">
                    ${chartToggle(ACTIVE)}
                    <div id="apstat-chart-outer" class="border border-gray-800 rounded" style="height:560px;position:relative;background:#000;overflow-x:hidden;overflow-y:auto">
                        <div id="apstat-chart-inner" style="position:relative;padding:8px;min-height:100%;width:100%;box-sizing:border-box;overflow:hidden">
                            <canvas id="apstat-chart" style="max-width:100%"></canvas>
                        </div>
                    </div>
                    ${chartExplainer()}
                </div>
            </div>
        </div>`;
    container.querySelectorAll('.apstat-tab').forEach(btn => {
        btn.addEventListener('click', () => { ACTIVE = btn.dataset.passive; rerender(container); });
    });
    container.querySelectorAll('.apstat-sort').forEach(thEl => {
        thEl.addEventListener('click', () => {
            const k = thEl.dataset.sort;
            if (SORT.key === k) SORT.dir = -SORT.dir; else { SORT.key = k; SORT.dir = (k === 'name') ? 1 : -1; }
            rerender(container);
        });
    });
    container.querySelectorAll('.apstat-cmode').forEach(btn => {
        btn.addEventListener('click', () => { CHART_MODE = btn.dataset.cmode; rerender(container); });
    });
    buildChart(ACTIVE);
}

export async function load() {
    const container = document.getElementById('siege-view');   // reuses the existing view container
    if (!container) return;
    injectStyles();
    container.innerHTML = LOADING_HTML;
    try {
        const res = await fetch('fetch_stats.php?action=armour_passives');
        const data = await res.json();
        if (data && data.error) throw new Error(data.error);
        ALL_ITEMS = Array.isArray(data) ? data : [];
        rerender(container);
    } catch (e) {
        container.innerHTML = `<div class="p-6 text-red-400 text-xs">Failed to load armour passive data: ${e.message}</div>`;
    }
}