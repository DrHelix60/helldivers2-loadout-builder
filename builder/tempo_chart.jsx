/**
 * tempo_chart.jsx
 * Visualises the loadout's Operational Profile using a precision grid chart.
 * X-Axis (Bottom): Loadout Tempo 0-100% with coloured zone blocks
 * Y-Axis (Left): Avg Noise, auto-scaling (0-80m default, expands to fit louder loadouts)
 * Updated: Streamlined individual item tooltips to be compact, showing only the 
 * item's icon and precise Noise/Tempo numbers without the bulky text descriptions.
 */

window.TempoChart = ({ metrics, loadout, dbData }) => {
    const [isHovered, setIsHovered] = React.useState(false);

    if (!metrics) return null;

    const activeItems = Object.values(loadout).filter(Boolean);
    
    // Data-state semantics (match the stats page): '--'/'-' = N/A, empty/null = missing, 0 = real zero.
    const classify = (raw) => {
        if (raw === null || raw === undefined) return 'missing';
        const t = String(raw).trim();
        if (t === '') return 'missing';
        if (t === '--' || t === '-') return 'na';
        return 'value';
    };

    // --- 1. DATA EXTRACTION — noise is now an emit-and-reach profile ---
    //   muzzle  = noise_range   (the shot, at the player)
    //   impact  = impact_noise  (downrange where the round lands)
    //   shell   = shell_noise + area extent  (blast / AoE; barrages use ONLY this + spread)
    //   All reaches are in metres and — per the note — assume the impact lands 0m from you.
    const chartData = activeItems.map(i => {
        const itemName = (i.item || '').toUpperCase();

        let statObj = null;
        if (dbData && dbData.item_stats) {
            statObj = Array.isArray(dbData.item_stats)
                ? dbData.item_stats.find(r => (r.item || '').toUpperCase() === itemName)
                : dbData.item_stats[Object.keys(dbData.item_stats).find(k => k.toUpperCase() === itemName)];
        }
        const g = (k) => (statObj && k in statObj && statObj[k] != null) ? statObj[k] : (i[k] !== undefined ? i[k] : null);
        const vNum = (raw) => classify(raw) === 'value' ? parseFloat(raw) : null;

        const muzzle = vNum(g('noise_range'));
        const impact = vNum(g('impact_noise'));
        const shellN = vNum(g('shell_noise'));
        const shape  = String(g('impact_shape') || '').toLowerCase();
        const spread = vNum(g('spread'));
        const length = vNum(g('length'));
        const width  = vNum(g('width'));
        // Two impact models, either/or:
        //   POINT — muzzle + impact noise (the attack strikes a point).
        //   AREA  — a shell-noise radius over a footprint: a circle (radius = spread) or a
        //           rectangle (length x width). Max reach = footprint extent (from centre) + shell.
        // Two impact models, either/or:
        //   POINT — muzzle + impact noise (attack strikes a point); max = the louder of the two.
        //   AREA  — a shell-noise radius over a footprint. MAX NOISE RANGE = footprint extent + shell:
        //             circle    → spread radius   (e.g. 50 + 40 = 90m)
        //             rectangle → spread length   (e.g. 125 + 40 = 165m; width is descriptive only)
        const isArea = shellN != null;
        const isRect = shape === 'line' || shape === 'rect' || shape === 'rectangle' || (length != null && width != null);
        const areaExtent = isArea ? (isRect ? (length != null ? length : 0) : (spread != null ? spread : 0)) : null;
        const totalReach = isArea ? shellN + (areaExtent || 0) : null;
        const model = isArea ? 'area' : 'point';

        // Every item is ONE point at its max noise range (loudest reach = the detection range).
        const pointVals = isArea ? (totalReach != null ? [totalReach] : []) : [muzzle, impact].filter(v => v != null);
        const itemType = (i.type || '').toLowerCase();
        const isNoiseExempt = itemType === 'armour' || itemType === 'armor' || itemType === 'booster';
        const noiseMax = isNoiseExempt ? null : (pointVals.length ? Math.max(...pointVals) : null);

        // state across the three noise fields: value if any real number, else N/A vs missing
        const noiseRaws = [g('noise_range'), g('impact_noise'), g('shell_noise')];
        const noiseState = isNoiseExempt ? 'na'
            : noiseMax != null ? 'value'
            : (noiseRaws.some(r => classify(r) === 'na') ? 'na' : 'missing');

        const rawTempo = i.tempo; // weighted composite, pre-merged from item_factors by the server
        const tempoState = classify(rawTempo);
        const tempo = tempoState === 'value' ? parseFloat(rawTempo) : null;

        const missingBits = [];
        if (noiseState === 'missing') missingBits.push('noise');
        if (tempoState === 'missing') missingBits.push('tempo');
        const naBits = [];
        if (noiseState === 'na') naBits.push('noise');
        if (tempoState === 'na') naBits.push('tempo');

        return {
            name: i.item,
            icon: i.icon,
            slot: Object.keys(loadout).find(k => loadout[k]?.item === i.item),
            muzzle, impact, shellN, totalReach, shape, spread, length, width, areaExtent, isArea, isRect, model,
            factors: { mobility: i.mobility_factor, cooldown: i.cooldown_factor, reload: i.reload_factor, call_in: i.call_in_factor, rpm: i.rpm_factor, fuse: i.fuse_factor, ergo: i.ergo_factor },
            noiseMax, noise: noiseMax, tempo, noiseState, tempoState, missingBits, naBits, isNoiseExempt,
            plottable: (noiseMax !== null && tempo !== null)
        };
    });

    const plotted      = chartData.filter(d => d.plottable);
    const noiseKnown   = chartData.filter(d => d.noiseMax !== null);   // real value incl 0
    const missingItems = chartData.filter(d => d.missingBits.length > 0);
    const naOnlyItems  = chartData.filter(d => d.missingBits.length === 0 && d.naBits.length > 0);

    // --- 2. METRICS & AXES SCALING (over each item's LOUDEST reach = detection range) ---
    const avgNoise = noiseKnown.length > 0 ? noiseKnown.reduce((sum, d) => sum + d.noiseMax, 0) / noiseKnown.length : 0;
    const loadoutMaxNoise = noiseKnown.length > 0 ? Math.max(...noiseKnown.map(d => d.noiseMax)) : 0;

    // Noise axis — 0–80m by default, and auto-expands upward when the loudest item's
    // reach exceeds 80m so loud loadouts (barrages, vehicles) aren't clamped to the ceiling.
    const NOISE_FLOOR = 80;
    const noiseAxisTarget = loadoutMaxNoise / 4; // aim for ~4 tick intervals
    const axisStepChoices = [20, 40, 50, 100, 200, 250, 500];
    const noiseTickStep = loadoutMaxNoise <= NOISE_FLOOR
        ? 20
        : (axisStepChoices.find(s => s >= noiseAxisTarget) || 1000);
    const yMaxNoise = loadoutMaxNoise <= NOISE_FLOOR
        ? NOISE_FLOOR
        : Math.ceil((loadoutMaxNoise + noiseTickStep * 0.5) / noiseTickStep) * noiseTickStep;
    const mapY = (val) => Math.max(0, Math.min(100, 100 - (val / yMaxNoise) * 100));

    // Section Definitions, Colors, and Tactical Descriptions
    const noiseZones = [
        {name: 'GHOST', min: 0, max: 20, color: '#3b82f6', desc: 'One of the quietest builds you can run. The loadout likely has little to no loud destructive stratagems like barrages, so you make very little noise.'},       // Blue
        {name: 'LOW', min: 20, max: 40, color: '#22c55e', desc: 'Mostly quiet gear. You\'ll typically only alert the odd enemy or a single patrol very close by.'}, // Green
        {name: 'AUDIBLE', min: 40, max: 60, color: '#eab308', desc: 'A normal amount of noise. Firing will usually alert one or two nearby patrols.'},      // Yellow
        {name: 'LOUD', min: 60, max: 80, color: '#f97316', desc: 'Several loud items in the loadout. You\'ll regularly alert nearby patrols and small outposts as you fight.'},        // Orange
        {name: 'ELEPHANTINE', min: 80, max: Math.max(100, yMaxNoise), color: '#ef4444', desc: 'A very loud loadout. These typically carry loud vehicles heard from very far away, orbitals with large impact-spread areas, or other loud destructive items. Sustained fire will alert whole bases and pull enemies from a long way off.'} // Red
    ];

    const tempoZones = [
        {name: 'SLOW', min: 0, max: 15, color: '#3b82f6', desc: 'A slow loadout. Typically low mobility and traversal speed, slow weapon reloads and low RPM, sluggish ergonomics, long pre-fire delays before weapons start firing, and stratagems with long cooldowns. Heavy armour is likely.'},         // Blue
        {name: 'MEDIUM', min: 15, max: 30, color: '#22c55e', desc: 'A moderate pace on average. Movement speed, reload times, RPM, ergonomics, pre-fire delays, and stratagem cooldowns are all around average.'},      // Green
        {name: 'FAST', min: 30, max: 45, color: '#eab308', desc: 'A quick loadout on average. Typically good mobility, faster reloads and higher RPM, responsive ergonomics, short pre-fire delays, and shorter stratagem cooldowns.'},        // Yellow
        {name: 'AGGRESSIVE', min: 45, max: 60, color: '#f97316', desc: 'A high-pace loadout. Typically low cooldowns, quick ergonomics and fast reloads with minimal pre-fire delay, often with vehicles or mobility items boosting the overall pace.'},  // Orange
        {name: 'BLITZKRIEG', min: 60, max: 100, color: '#ef4444', desc: 'An extremely fast loadout. Top-end mobility and traversal, rapid reloads and high RPM, fast ergonomics, almost no pre-fire delay, and very short cooldowns. Often driven by vehicles or mobility items, with light armour likely.'}  // Red
    ];

    // Axis Ticks — noise ticks follow the (possibly expanded) axis; tempo ticks stay fixed 0–100%
    const yTicks = [];
    for (let t = 0; t <= yMaxNoise + 0.001; t += noiseTickStep) yTicks.push(Math.round(t));
    if (yTicks[yTicks.length - 1] !== yMaxNoise) yTicks.push(yMaxNoise);

    const xTicks = [0, 15, 30, 45, 60, 100];
    const yGridLines = yTicks.filter(t => t > 0 && t < yMaxNoise); // horizontal noise gridlines
    const xGridLines = [10, 20, 30, 40, 50, 60];                   // vertical tempo gridlines

    // Current Loadout Position
    const loadoutTempoPct = Math.min(100, Math.max(0, metrics.playstyle.tempo.pct || 0));
    const avgX = loadoutTempoPct;
    const avgY = mapY(avgNoise);

    // Identify active zones for dynamic line colouring
    const activeNoiseZone = noiseZones.find(z => avgNoise >= z.min && avgNoise <= z.max) || noiseZones[noiseZones.length - 1];
    const activeTempoZone = tempoZones.find(z => avgX >= z.min && avgX <= z.max) || tempoZones[tempoZones.length - 1];

    // --- 3. SCATTER PLOT POINTS ---
    const pts = plotted.map((d) => {
        const x = Math.min(100, Math.max(0, (d.tempo / 5) * 100)); // Normalize tempo (0-5) to 0-100%
        const y = mapY(d.noise);
        return { x, y, ...d };
    });

    // --- 4. TOOLTIP GENERATORS ---
    const noisePct = Math.min(100, (avgNoise / yMaxNoise) * 100);
    const maxNoisePct = Math.min(100, (loadoutMaxNoise / yMaxNoise) * 100);
    const maxNoiseZone = noiseZones.find(z => loadoutMaxNoise >= z.min && loadoutMaxNoise <= z.max) || noiseZones[noiseZones.length - 1];
    const tempoPct = avgX;

    const chartTooltipHtml = `
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-satellite-dish text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Operational Profile</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Combat Signature</div>
                </div>
            </div>
            
            <div class="space-y-4 overflow-y-auto custom-scrollbar-minimal pr-1">
                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Noise Reach</span>
                        <span class="text-[11px] font-mono"><span class="text-white">avg ${avgNoise.toFixed(1)}m</span> <span class="text-gray-600">&middot;</span> <span style="color:${maxNoiseZone.color}">max ${loadoutMaxNoise.toFixed(1)}m</span></span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">How loud the loadout's items are and how far you'll typically alert enemies. Averaged from each item's noise reach in metres; louder items (barrages, big explosions, vehicles) push it up. Higher means more patrols and bases drawn to you. Armour and boosters make no noise and are excluded.</p>
                    <div class="relative h-1.5 w-full bg-white/5 rounded-full mb-2">
                        <div class="h-full rounded-full transition-all duration-1000" style="width: ${noisePct}%; background-color: ${activeNoiseZone.color}"></div>
                        <div class="absolute -top-0.5 w-[2px] h-2.5 rounded bg-white" style="left: ${maxNoisePct}%" title="max"></div>
                    </div>
                    <div class="text-[8px] text-gray-500 uppercase tracking-widest mb-1.5">scale 0&ndash;${yMaxNoise}m</div>
                    <div class="text-white text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${activeNoiseZone.color}">${activeNoiseZone.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${activeNoiseZone.desc}</div>
                </div>

                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Loadout Tempo</span>
                        <span class="text-[12px] font-mono text-white">${avgX.toFixed(0)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">How fast the loadout plays overall — mobility, traversal speed, weapon reloads, fire rate, ergonomics and stratagem cooldowns, combined into a 0&ndash;100% pace rating. Higher means a quicker, more mobile kit; it says nothing about damage.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${tempoPct}%; background-color: ${activeTempoZone.color}"></div>
                    </div>
                    <div class="text-white text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${activeTempoZone.color}">${activeTempoZone.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${activeTempoZone.desc}</div>
                </div>
            </div>
        </div>
    `;

    const FACTOR_LABELS = { mobility: 'Mobility', cooldown: 'Cooldown', reload: 'Reload', call_in: 'Call-in', rpm: 'Fire rate', fuse: 'Fuse', ergo: 'Ergonomics' };
    const getItemTooltipHtml = (p) => {
        const f = (n) => n == null ? '\u2014' : (Math.round(n * 10) / 10) + 'm';
        const n0 = (n) => n == null ? '\u2014' : String(Math.round(n * 10) / 10);
        const color = window.SLOT_COLORS ? (window.SLOT_COLORS[p.slot] || '#60a5fa') : '#60a5fa';
        const row = (label, val, c) => `<div class="flex justify-between items-center text-[11px] mt-1"><span class="text-gray-500 uppercase text-[9px]">${label}</span><span class="font-mono" style="color:${c || '#e5e7eb'}">${val}</span></div>`;

        let body = '', breakdown = '';
        if (p.model === 'area') {
            const shapeStr = p.isRect ? `Rectangle \u00b7 ${n0(p.length)}\u00d7${n0(p.width)}m` : `Circle \u00b7 radius ${f(p.spread)}`;
            body = row('Impact model', 'Area')
                 + row('Footprint', shapeStr)
                 + row('Shell noise', f(p.shellN))
                 + row(p.isRect ? 'Spread length' : 'Spread radius', f(p.areaExtent));
            breakdown = p.isRect ? `${n0(p.length)} length + ${n0(p.shellN)} shell` : `${n0(p.spread)} radius + ${n0(p.shellN)} shell`;
        } else {
            body = row('Impact model', 'Point')
                 + row('Muzzle noise', f(p.muzzle))
                 + row('Impact noise', f(p.impact));
        }

        // tempo factor bars — non-null factors, most-limiting (lowest) first
        const factorEntries = Object.entries(p.factors || {})
            .map(([k, v]) => ({ label: FACTOR_LABELS[k] || k, val: (v == null || v === '') ? null : parseFloat(v) }))
            .filter(e => e.val != null && !isNaN(e.val))
            .sort((a, b) => a.val - b.val);
        const factorBars = factorEntries.length ? `
            <div class="mt-2 pt-2 border-t border-white/10">
                <div class="text-[8px] text-gray-500 uppercase tracking-widest mb-1">Tempo factors</div>
                ${factorEntries.map(e => `
                    <div class="flex items-center gap-1.5 mb-0.5">
                        <span class="text-[8px] text-gray-400 uppercase tracking-wide w-14 shrink-0">${e.label}</span>
                        <div class="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${Math.max(0, Math.min(100, e.val * 100))}%;background:${color}"></div></div>
                        <span class="text-[8px] font-mono text-gray-300 w-6 text-right shrink-0">${Math.round(e.val * 100) / 100}</span>
                    </div>`).join('')}
            </div>` : '';

        return `
            <div class="flex flex-col font-sans" style="width: 240px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
                <div class="flex items-center gap-3 border-b border-white/10 pb-2 mb-2">
                    <img src="../common/icons/${p.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';" />
                    <div class="flex flex-col min-w-0">
                        <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-tight break-words">${p.name}</div>
                        <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Noise / Tempo Data</div>
                    </div>
                </div>
                ${body}
                <div class="flex justify-between items-center text-[11px] mt-2 pt-2 border-t border-white/10">
                    <span class="text-gray-400 uppercase text-[9px]">Max noise range</span>
                    <span class="font-mono font-bold text-white">${f(p.noiseMax)}${breakdown ? ` <span class='text-gray-500 font-normal text-[9px]'>(${breakdown})</span>` : ''}</span>
                </div>
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Tempo rating</span>
                    <span class="font-mono font-bold" style="color:${color}">${p.x.toFixed(0)}%</span>
                </div>
                ${factorBars}
                <div class="text-[8px] text-gray-500 leading-snug mt-2 pt-1.5 border-t border-white/10">Assumes the item's impact lands 0m from the player; distance to target isn't accounted for.</div>
            </div>
        `;
    };

    const dataIssueTooltipHtml = (missingItems.length || naOnlyItems.length) ? `
        <div class="flex flex-col font-sans" style="width: 250px; font-family: 'Inter', sans-serif;">
            <div class="flex items-center gap-2 border-b border-gray-800 pb-2 mb-2">
                <i class="fas fa-triangle-exclamation text-red-500"></i>
                <div class="font-bold text-red-400 uppercase text-[12px] tracking-widest">Missing Data</div>
            </div>
            <p class="text-[10px] text-gray-400 leading-snug mb-2">Items with no noise and/or tempo value aren't plotted, and missing noise is left out of the average. Armour and boosters are excluded from noise entirely, so they never affect the noise score.</p>
            <div class="space-y-1">
                ${missingItems.map(d => `
                    <div class="flex items-center justify-between gap-2 text-[10px]">
                        <span class="text-gray-300 uppercase tracking-wide">${d.name}</span>
                        <span class="text-red-400 font-mono uppercase whitespace-nowrap">${d.missingBits.join(' + ')} missing</span>
                    </div>`).join('')}
                ${naOnlyItems.map(d => `
                    <div class="flex items-center justify-between gap-2 text-[10px]">
                        <span class="text-gray-400 uppercase tracking-wide">${d.name}</span>
                        <span class="text-gray-500 font-mono uppercase whitespace-nowrap">${d.isNoiseExempt ? 'noise ignored (armour/booster)' : 'no ' + d.naBits.join('/') + ' profile'}</span>
                    </div>`).join('')}
            </div>
        </div>
    ` : '';

    return (
        <div 
            className="w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair overflow-hidden font-sans font-normal"
            style={{ fontFamily: "'Inter', sans-serif" }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={() => {
                if (window.innerWidth < 768 && window.setMobileTooltip) {
                    window.setMobileTooltip(chartTooltipHtml);
                }
            }}
            onTouchStart={() => {
                setIsHovered(true);
                if (window.innerWidth < 768 && window.setMobileTooltip) {
                    window.setMobileTooltip(chartTooltipHtml);
                }
            }}
            data-tooltip-html={chartTooltipHtml}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap');
                .vol-label { font-weight: 400 !important; font-family: 'Inter', sans-serif !important; }
            `}</style>

            {/* Overall Title */}
            <div className="absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 font-sans z-30 pointer-events-none vol-label">
                Operational Profile
            </div>

            {/* Top Right Legend (Active Zones with Values, No Borders/Background) */}
            <div className="absolute top-2 right-3 flex flex-col items-end gap-1.5 z-30 pointer-events-none">
                <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-white/50 uppercase tracking-widest font-sans">Noise</span>
                    <span className="text-[10px] font-medium flex items-center gap-1.5" style={{ color: activeNoiseZone.color }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                        {activeNoiseZone.name} ({avgNoise.toFixed(1)}m)
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-white/50 uppercase tracking-widest font-sans">Tempo</span>
                    <span className="text-[10px] font-medium flex items-center gap-1.5" style={{ color: activeTempoZone.color }}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
                        {activeTempoZone.name} ({avgX.toFixed(0)}%)
                    </span>
                </div>
                {missingItems.length > 0 && (
                    <div
                        className="pointer-events-auto mt-0.5"
                        data-tooltip-html={dataIssueTooltipHtml}
                        onClick={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml); }}
                        onTouchStart={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml); }}
                    >
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-950/60 border border-red-800/50 cursor-help hover:border-red-500 transition-colors">
                            <i className="fas fa-triangle-exclamation text-red-500 text-[9px]"></i>
                            <span className="text-[8px] font-bold uppercase tracking-wider text-red-400">{missingItems.length} Missing Data</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Strict Bounding Box for SVG & Axes (Matches Range & Volatility Charts) */}
            <div className="absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex font-sans min-h-0 min-w-0 z-10 pointer-events-none">
                
                {/* Y-Axis Labels */}
                <div className="absolute inset-y-10 left-0 w-10 flex flex-col justify-between items-end pr-2 text-[8px] text-white/50 font-mono z-10">
                    {[...yTicks].reverse().map(t => (
                        <span key={`yt-${t}`} className="vol-label leading-none">{t}</span>
                    ))}
                </div>

                {/* Y-Axis Title */}
                <div className="absolute inset-y-10 left-0 flex items-center justify-center z-10 w-4">
                    <span className="transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase vol-label">
                        Noise Reach (m) <span className="ml-1 opacity-50 font-sans">➔</span>
                    </span>
                </div>
                
                {/* Main Graphing Container */}
                <div className="relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0">
                    
                    {/* Y-Axis Coloured Blocks (Moved inside to anchor to the axis line) */}
                    <div className="absolute top-0 bottom-0 pointer-events-auto" style={{ right: '100%', width: '4px' }}>
                        {noiseZones.map(z => {
                            const h = ((Math.min(z.max, yMaxNoise) - z.min) / yMaxNoise) * 100;
                            if (h <= 0) return null;
                            const bottom = (z.min / yMaxNoise) * 100;
                            return <div key={z.name} className="absolute w-full" style={{ bottom: `${bottom}%`, height: `${h}%`, backgroundColor: z.color, opacity: 0.8 }} />
                        })}
                    </div>

                    {/* X-Axis Coloured Blocks (Moved inside to anchor to the axis line) */}
                    <div className="absolute left-0 right-0 pointer-events-auto" style={{ top: '100%', height: '4px' }}>
                        {tempoZones.map(z => {
                            const w = z.max - z.min;
                            return <div key={z.name} className="absolute h-full" style={{ left: `${z.min}%`, width: `${w}%`, backgroundColor: z.color, opacity: 0.8 }} />
                        })}
                    </div>

                    {/* 1. SVG Grid, Lines, and Data Background */}
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
                        
                        {/* Internal Gridlines extending from blocks */}
                        {yGridLines.map(tick => (
                            <line key={`y-grid-${tick}`} x1="0" y1={mapY(tick)} x2="100" y2={mapY(tick)} stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                        ))}
                        {xGridLines.map(tick => (
                            <line key={`x-grid-${tick}`} x1={tick} y1="0" x2={tick} y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                        ))}

                        {/* Drop lines mapping to respective axes colored by active zone */}
                        {noiseKnown.length > 0 && (
                            <>
                                {/* Noise line: Point to left Y-axis */}
                                <line x1="0" y1={avgY} x2={avgX} y2={avgY} stroke={activeNoiseZone.color} strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
                                {/* Tempo line: Point to bottom X-axis */}
                                <line x1={avgX} y1="100" x2={avgX} y2={avgY} stroke={activeTempoZone.color} strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
                            </>
                        )}
                    </svg>

                    {/* --- BACKGROUND ZONE LABELS ON CHART --- */}
                    <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0">
                        {/* Horizontal Noise Labels (Aligned Left) */}
                        {noiseZones.map(z => {
                            const h = ((Math.min(z.max, yMaxNoise) - z.min) / yMaxNoise) * 100;
                            if (h <= 0) return null;
                            const bottom = (z.min / yMaxNoise) * 100;
                            const yCenter = bottom + (h / 2);
                            const isActive = z.name === activeNoiseZone.name;
                            
                            return (
                                <div key={`bg-nz-${z.name}`} className="absolute left-3 transform translate-y-1/2" style={{ bottom: `${yCenter}%` }}>
                                    <span 
                                        className={`text-[9px] uppercase tracking-widest whitespace-nowrap transition-all duration-300 vol-label ${isActive ? 'text-white opacity-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.4)]' : 'text-white/20'}`} 
                                    >
                                        {z.name}
                                    </span>
                                </div>
                            );
                        })}

                        {/* Vertical Tempo Labels (Aligned Bottom, Reading Upwards) */}
                        {tempoZones.map(z => {
                            const w = z.max - z.min;
                            const xCenter = z.min + (w / 2);
                            const isActive = z.name === activeTempoZone.name;
                            
                            return (
                                <div key={`bg-tz-${z.name}`} className="absolute bottom-4 transform -translate-x-1/2" style={{ left: `${xCenter}%` }}>
                                    <span 
                                        className={`text-[9px] uppercase tracking-widest whitespace-nowrap transition-all duration-300 block vol-label ${isActive ? 'text-white opacity-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.4)]' : 'text-white/20'}`} 
                                        style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                                    >
                                        {z.name}
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* X-Axis Labels */}
                    <div className="absolute top-full left-0 w-full font-mono text-[8px] text-white/50 h-4 mt-2">
                        {xTicks.map(t => (
                            <span key={`xt-${t}`} className="absolute top-0 -translate-x-1/2 vol-label leading-none" style={{ left: `${t}%` }}>
                                {t}
                            </span>
                        ))}
                    </div>

                    {/* X-Axis Title */}
                    <div className="absolute top-full mt-6 left-0 w-full flex justify-center pointer-events-none">
                        <span className="text-[8px] text-gray-500 tracking-widest uppercase vol-label">
                            Loadout Tempo (%) <span className="ml-1 opacity-50 font-sans">➔</span>
                        </span>
                    </div>

                    {/* 2. Interactive HTML DOM Layer for Points & Markers */}
                    <div className="absolute inset-0 w-full h-full pointer-events-none z-20">
                        
                        {/* Each item is a single point at its max noise range. Fades in on hover. */}
                        {pts.map((p, i) => {
                            const color = window.SLOT_COLORS ? (window.SLOT_COLORS[p.slot] || '#fff') : '#fff';
                            const itemHtml = getItemTooltipHtml(p);
                            return (
                                <div
                                    key={`item-${i}`}
                                    className={`absolute w-2.5 h-2.5 rounded-full border border-black shadow-[0_0_4px_rgba(0,0,0,0.8)] transform -translate-x-1/2 -translate-y-1/2 hover:scale-150 hover:z-50 transition-all duration-300 cursor-help ${isHovered ? 'opacity-100 pointer-events-auto' : 'opacity-0 scale-50 pointer-events-none'}`}
                                    style={{ left: `${p.x}%`, top: `${mapY(p.noiseMax)}%`, backgroundColor: color }}
                                    onClick={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(itemHtml); }}
                                    onTouchStart={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(itemHtml); }}
                                    data-tooltip-html={itemHtml}
                                ></div>
                            );
                        })}

                        {/* Plot Loadout Average Marker (The Cross - Always visible) */}
                        {noiseKnown.length > 0 && (
                            <div 
                                className="absolute transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none transition-all duration-500 ease-out" 
                                style={{ left: `${avgX}%`, top: `${avgY}%` }}
                            >
                                {/* The Cross */}
                                <svg width="14" height="14" viewBox="0 0 16 16" className="drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]">
                                    <path d="M 8 2 L 8 14 M 2 8 L 14 8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
                                </svg>
                            </div>
                        )}

                    </div>
                </div>

            </div>
        </div>
    );
};