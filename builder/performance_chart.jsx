/**
 * performance_chart.jsx
 * Interactive stacked column chart visualising individual item performance contributions.
 * 
 * PERF V6: 
 *  - Desktop: :hover on chart reveals stacked breakdown (CSS only, no JS)
 *  - Desktop: hover on pieces/legend highlights specific slot via data-attribute
 *  - Mobile: legend tap TOGGLES slot selection (shows stacked + highlights slot)
 *  - Mobile: pieces have ZERO event handlers (legend drives all interaction)
 *  - CSS data-attribute highlighting = 1 DOM mutation instead of 63
 */

window.SLOT_COLORS = {
    primary: '#3b82f6',
    secondary: '#10b981',
    grenade: '#f59e0b',
    strat1: '#ef4444',
    strat2: '#ec4899',
    strat3: '#a855f7',
    strat4: '#8b5cf6',
    armour: '#6366f1',
    booster: '#14b8a6'
};

const PERF_CHART_STYLES = `
/* Default: solid bars visible, stacked hidden */
.pc-root .pc-solid { opacity: 1; }
.pc-root .pc-stack { opacity: 0; pointer-events: none; }

/* DESKTOP: hovering the chart reveals stacked breakdown (CSS-only, no JS) */
.pc-root:not([data-mobile]):hover .pc-solid { opacity: 0; }
.pc-root:not([data-mobile]):hover .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: stacked only shown when a slot is actively selected via legend tap */
.pc-root[data-mobile][data-hover-slot] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-hover-slot] .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: tapping a bar also reveals stacked breakdown */
.pc-root[data-mobile][data-show-stack] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-show-stack] .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: tapping a bar shows stacked breakdown without slot highlighting */
.pc-root[data-mobile][data-show-stack] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-show-stack] .pc-stack { opacity: 1; pointer-events: auto; }

/* Slot highlighting (works on both desktop and mobile when data-hover-slot is set) */
.pc-root[data-hover-slot] .pc-piece { opacity: 0.15; filter: brightness(0.5); }
.pc-root[data-hover-slot] .pc-legend { opacity: 0.3; }
.pc-root[data-hover-slot] .pc-legend { border-bottom-color: transparent !important; }
${Object.keys(window.SLOT_COLORS).map(slot => `
.pc-root[data-hover-slot="${slot}"] .pc-piece[data-slot="${slot}"] { opacity: 1; filter: none; }
.pc-root[data-hover-slot="${slot}"] .pc-legend[data-slot="${slot}"] { opacity: 1; border-bottom-color: var(--legend-color) !important; }
`).join('')}

/* DESKTOP: smooth transitions on all elements */
.pc-root:not([data-mobile]) .pc-piece,
.pc-root:not([data-mobile]) .pc-legend,
.pc-root:not([data-mobile]) .pc-solid,
.pc-root:not([data-mobile]) .pc-stack { transition: opacity 0.3s, filter 0.3s, border-bottom-color 0.3s; }

/* MOBILE: only legend gets transitions, pieces switch instantly (saves ~70 transition listeners) */
.pc-root[data-mobile] .pc-legend { transition: opacity 0.2s, border-bottom-color 0.2s; }
.pc-root[data-mobile] .pc-solid,
.pc-root[data-mobile] .pc-stack { transition: opacity 0.15s; }

/* MOBILE: legend hidden by default, revealed when breakdown is active */
.pc-root[data-mobile] .pc-legend-row { opacity: 0; pointer-events: none; transition: opacity 0.15s; }
.pc-root[data-mobile][data-show-stack] .pc-legend-row,
.pc-root[data-mobile][data-hover-slot] .pc-legend-row { opacity: 1; pointer-events: auto; }
`;

window.PerformanceMetricsChart = React.memo(({ metrics, loadout, isMobile }) => {
    const chartRef = React.useRef(null);
    const activeSlotRef = React.useRef(null);

    const setHover = React.useCallback((slot) => {
        if (!chartRef.current) return;
        if (slot) {
            chartRef.current.dataset.hoverSlot = slot;
            delete chartRef.current.dataset.showStack; // slot highlight overrides bar tap
        } else {
            delete chartRef.current.dataset.hoverSlot;
        }
        activeSlotRef.current = slot;
    }, []);

    const toggleSlot = React.useCallback((slot) => {
        setHover(activeSlotRef.current === slot ? null : slot);
    }, [setHover]);

    const toggleStack = React.useCallback(() => {
        if (!chartRef.current) return;
        if (chartRef.current.dataset.showStack) {
            delete chartRef.current.dataset.showStack;
        } else {
            chartRef.current.dataset.showStack = '';
            delete chartRef.current.dataset.hoverSlot;
            activeSlotRef.current = null;
        }
    }, []);

    const categories = React.useMemo(() => [
        { id: 'Light', label: 'Light', val: metrics.totals.Light.val, color: '#eab308' },
        { id: 'Medium', label: 'Medium', val: metrics.totals.Medium.val, color: '#f97316' },
        { id: 'Heavy', label: 'Heavy', val: metrics.totals.Heavy.val, color: '#ef4444' },
        { id: 'survival', label: 'Surv', val: metrics.extraTotals.survival.val, color: '#22c55e' },
        { id: 'utility', label: 'Util', val: metrics.extraTotals.utility.val, color: '#3b82f6' },
        { id: 'control', label: 'Ctrl', val: metrics.extraTotals.control.val, color: '#ec4899' },
        { id: 'tactical', label: 'Tact', val: metrics.extraTotals.tactical.val, color: '#a855f7' }
    ], [metrics]);

    // Full derivation tooltip: firepower (per-enemy chain) OR extra metric (base × mod chain).
    const buildFpTooltip = (p) => {
        const d = p.detail; if (!d) return null;
        const f2 = (n)=>(n==null||isNaN(n))?'–':(+n).toFixed(2);
        const f3 = (n)=>(n==null||isNaN(n))?'–':(+n).toFixed(3);
        const row = (l,r,rc)=>`<div style="display:flex;justify-content:space-between;gap:10px;font-size:10px;padding:1px 0;min-width:0"><span style="color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${l}</span><span style="flex-shrink:0;font-variant-numeric:tabular-nums;color:${rc||'#fff'};white-space:nowrap">${r}</span></div>`;
        const head = `<div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid #333;padding-bottom:4px;margin-bottom:5px">
                <span style="width:9px;height:9px;border-radius:2px;background:${p.color};flex-shrink:0"></span>
                <span style="font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#fff">${p.name}</span>
                <span style="margin-left:auto;font-size:9px;color:#9ca3af;text-transform:uppercase">${p.catLabel||p.catId}</span></div>`;
        // shared "item modifiers" block
        const modsBlock = `
            <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Item modifiers ×${f3(d.totalMod)}</div>
                ${row('Sustain (LU×AE×HN)', `${f2(d.lu)}×${f2(d.ae)}×${f2(d.hn)} = ×${f2(d.sustain)}`)}
                ${row('Reload', `×${f2(d.reload)}`)}
                ${row('Conditions', `×${f2(d.conditions)}`)}
                ${d.classMod!=null && d.classMod!==1 ? row('Class modifier', `×${f2(d.classMod)}`) : ''}
            </div>`;

        if (d.kind === 'tactical') {
            const t = d.tactical || { objs:[], rawSum:0, maxPot:0, scaled:0 };
            const objRows = t.objs.length ? t.objs.map(o =>
                `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;padding:1px 0;min-width:0;opacity:${o.score>0?1:0.45}">
                    <span style="color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;min-width:0;max-width:52%">${o.objective}</span>
                    <span style="flex:0 0 auto;font-variant-numeric:tabular-nums;white-space:nowrap">${f2(o.score)}<span style="color:#6b7280">×</span><span style="color:#f0abfc">${f2(o.weight)}</span><span style="color:#6b7280">=</span><span style="color:${p.color}">${f2(o.weighted)}</span></span>
                </div>`).join('')
                : `<div style="font-size:10px;color:#6b7280;font-style:italic">No objectives in this scenario.</div>`;
            return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
                ${head}
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Per objective: item score (0–5) × objective weight</div>
                <div style="max-height:150px;overflow-y:auto">${objRows}</div>
                ${row('Sum of weighted tactical scores', f2(t.rawSum), '#fff')}
                ${row('Max potential (all objectives)', f2(t.maxPot), '#6b7280')}
                ${modsBlock}
                ${row('Weighted tactical scores × item mods', f2(t.rawSum * d.totalMod), '#fff')}
                <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                        <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af">Contribution</span>
                        <span style="font-size:14px;font-weight:800;color:${p.color};font-variant-numeric:tabular-nums">${f2(d.factored)}</span>
                    </div>
                    <div style="font-size:9px;color:#6b7280;margin-top:2px;line-height:1.4">(weighted scores ${f2(t.rawSum)} ÷ max ${f2(t.maxPot)}) × 5 × item mods ${f3(d.totalMod)}</div>
                </div>
            </div>`;
        }
        if (d.kind === 'extra') {
            return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
                ${head}
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Base × metric weight</div>
                ${row(`Base ${p.catLabel||p.catId} (0–5)`, f2(d.base))}
                ${row('Metric weight', `×${f2(d.metricMod)}`)}
                ${row('= Modded', f2(d.base*d.metricMod), p.color)}
                ${modsBlock}
                <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;align-items:center">
                    <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af">Contribution</span>
                    <span style="font-size:14px;font-weight:800;color:${p.color};font-variant-numeric:tabular-nums">${f2(d.factored)}</span></div>
            </div>`;
        }

        // firepower: show EVERY enemy in the class (incl. base 0)
        const enemies = (d.enemies||[]);
        const enemyRows = enemies.length ? enemies.map(e => {
            const zero = !(e.base>0);
            return `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;padding:1px 0;opacity:${zero?0.45:1};min-width:0">
                <span style="color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;min-width:0;max-width:50%">${e.enemy}</span>
                <span style="flex:0 0 auto;font-variant-numeric:tabular-nums;white-space:nowrap">${f2(e.base)}<span style="color:#6b7280">×</span><span style="color:#f0abfc">${f2(e.weight)}</span><span style="color:#6b7280">=</span><span style="color:${p.color}">${f2(e.rawFp)}</span></span></div>`;
        }).join('') : `<div style="font-size:10px;color:#6b7280;font-style:italic">No ${p.catLabel||p.catId} enemies in this scenario.</div>`;

        return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
            ${head}
            <div style="font-size:8px;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px"><span style="color:#6b7280">Per enemy: </span><span style="color:#fff">base score (0–5)</span><span style="color:#6b7280"> × </span><span style="color:#f0abfc">enemy weight</span><span style="color:#6b7280"> = </span><span style="color:${p.color}">weighted score</span></div>
            <div style="max-height:150px;overflow-y:auto">${enemyRows}</div>
            ${row('Sum of weighted base scores', f2(d.rawWeightedSum), '#fff')}
            ${modsBlock}
            ${(() => {
                const max = d.maxWeightedSum || 0;
                const eff = max > 0 ? (d.rawWeightedSum / max) * 100 : 0;
                const ec = eff>=66?'#22c55e':eff>=33?'#eab308':'#ef4444';
                return `
                <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                    <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Class effectiveness vs ${p.catLabel||p.catId}</div>
                    ${row('Max possible (5.0 vs all)', f2(max), '#6b7280')}
                    <div style="display:flex;align-items:center;gap:8px;padding:2px 0">
                        <span style="font-size:9px;color:#9ca3af;letter-spacing:.02em;flex-shrink:0">Class effectiveness</span>
                        <div style="flex:1;min-width:0;height:7px;border-radius:9999px;background:rgba(255,255,255,0.06);overflow:hidden">
                            <div style="height:100%;border-radius:9999px;width:${Math.min(100,Math.max(0,eff)).toFixed(1)}%;background:${ec}"></div>
                        </div>
                        <span style="font-size:12px;font-weight:800;color:${ec};font-variant-numeric:tabular-nums;flex-shrink:0">${eff.toFixed(0)}%</span>
                    </div>
                    <div style="font-size:9px;color:#6b7280;margin-top:1px;line-height:1.4">${f2(d.rawWeightedSum)} ÷ ${f2(max)} = ${eff.toFixed(0)}%</div>
                    ${eff > 100 ? `<div style="font-size:8px;color:#22c55e;line-height:1.4;margin-top:1px">Over 100% — a conditional effect (booster / armour passive) has boosted this item past the normal 5.0-vs-all maximum.</div>` : ''}
                </div>`;
            })()}
            <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Scale to 15</div>
                ${row('Scale factor', `15 ÷ (max FP ${f2(d.maxFp)}) = ×${f3(d.scale)}`)}
                <div style="font-size:8px;color:#6b7280;line-height:1.4">Max FP = ${d.enemyCount} active enemies × 5.0 (perfect score vs every enemy).</div>
            </div>
            <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
                    <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af;flex-shrink:0">Contribution</span>
                    <span style="font-variant-numeric:tabular-nums;text-align:right"><span style="font-size:15px;font-weight:800;color:${p.color}">${f2(d.result)}</span><span style="font-size:9px;color:#6b7280"> / ${f2(d.maxClassFp)} max</span></span>
                </div>
                <div style="font-size:9px;color:#6b7280;margin-top:2px;line-height:1.4">sum of weighted base scores ${f2(d.rawWeightedSum * d.totalMod)} × scale ${f3(d.scale)} = ${f2(d.rawWeightedSum * d.totalMod * d.scale)}</div>
            </div>
        </div>`;
    };

    const allPieces = React.useMemo(() => {
        const map = {};
        categories.forEach(cat => {
            map[cat.id] = (metrics.itemBreakdown || []).map(ib => ({
                name: ib.name,
                slot: ib.slot,
                val: ib[cat.id] || 0,
                color: window.SLOT_COLORS[ib.slot] || '#ffffff',
                detail: (ib.detail && ib.detail[cat.id]) || null,
                catId: cat.id,
                catLabel: cat.label,
                barTotal: cat.val
            })).filter(p => p.val > 0.01);
        });
        return map;
    }, [metrics, categories]);

    const { maxY, ticks } = React.useMemo(() => {
        const maxVal = Math.max(...categories.map(c => c.val));
        const my = Math.max(25, Math.ceil(maxVal / 5) * 5);
        const t = [];
        for (let i = 0; i <= my; i += 5) t.push(i);
        return { maxY: my, ticks: t };
    }, [categories]);

    const chartTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 380px !important; width: 380px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-chart-column text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Performance Metrics</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Contribution Breakdown</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <p>Your loadout is broken down into 7 different metrics. These are the product of assigning base scores to every enemy for each item (from 0-5.0 max score per enemy) and multiplying by enemy weights, item factors and active condition modifiers.</p>
                <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 mt-2 bg-white/5 p-2 rounded-sm border border-white/10">
                    <span class="text-[#eab308] font-bold tracking-wider uppercase text-[10px]">Light:</span> <span>Effectiveness against light targets.</span>
                    <span class="text-[#f97316] font-bold tracking-wider uppercase text-[10px]">Med:</span> <span>Effectiveness against medium targets.</span>
                    <span class="text-[#ef4444] font-bold tracking-wider uppercase text-[10px]">Heavy:</span> <span>Effectiveness against heavy targets.</span>
                    <span class="text-[#22c55e] font-bold tracking-wider uppercase text-[10px]">Survival:</span> <span>Damage resistance, healing, and self-preservation.</span>
                    <span class="text-[#3b82f6] font-bold tracking-wider uppercase text-[10px]">Utility:</span> <span>Resupplies, healing, transport, and squad-wide assistance.</span>
                    <span class="text-[#ec4899] font-bold tracking-wider uppercase text-[10px]">Control:</span> <span>Staggers, stuns, automated defences, ongoing area denial effects, mobility disruption.</span>
                    <span class="text-[#a855f7] font-bold tracking-wider uppercase text-[10px]">Tactical:</span> <span>Objective clearing speed, utility, and mobility.</span>
                </div>
                <div class="border-t border-gray-800 pt-3 mt-1">
                    <p class="text-[10px] text-yellow-600/80 italic leading-snug">Use this graph to clearly identify which specific items are carrying your loadout's performance and where your critical weaknesses lie. Combine this breakdown with the <b>Firepower Thresholds</b> chart to determine exactly how much more firepower you need to add to specific metrics to meet your Min or Safe requirements.</p>
                </div>
            </div>
        </div>
    `;

    return (
        <div 
            ref={chartRef}
            className="pc-root w-full h-full relative bg-black"
            data-mobile={isMobile ? '' : undefined}
            onMouseLeave={() => !isMobile && setHover(null)}
        >
            <style>{PERF_CHART_STYLES}</style>

            {/* Background Tooltip Overlay */}
            <div 
                className="absolute inset-0 z-0 cursor-help"
                data-tooltip-html={chartTooltipHtml}
                onClick={(e) => {
                    if (isMobile) { setHover(null); if (chartRef.current) delete chartRef.current.dataset.showStack; if (window.setMobileTooltip) window.setMobileTooltip(chartTooltipHtml); }
                }}
                onTouchStart={(e) => {
                    if (isMobile && window.setMobileTooltip) window.setMobileTooltip(chartTooltipHtml);
                }}
            ></div>

            {/* Title */}
            <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 font-sans z-10 pointer-events-none">
                Performance Metrics
            </div>

            {/* Loadout Legend — hidden on mobile until breakdown is shown */}
            <div className="pc-legend-row absolute top-2 right-2 z-30 flex items-center gap-[2px] pointer-events-auto">
                {Object.entries(window.SLOT_COLORS).map(([slot, color]) => {
                    const item = loadout[slot];
                    if (!item) return null;
                    return (
                        <div 
                            key={slot}
                            data-slot={slot}
                            onMouseEnter={() => !isMobile && setHover(slot)}
                            onMouseLeave={() => !isMobile && setHover(null)}
                            onClick={(e) => { if (isMobile) { e.stopPropagation(); toggleSlot(slot); } }}
                            className="pc-legend relative cursor-pointer p-1 rounded"
                            style={{ '--legend-color': color, borderBottom: `2px solid ${color}` }}
                        >
                            {item.icon ? (
                                <img src={`../common/icons/${item.icon}`} className="w-4 h-4 object-contain drop-shadow-md" alt={item.item} onError={(e) => e.target.style.display='none'} />
                            ) : (
                                <div className="w-4 h-4 shrink-0 rounded-sm" style={{ backgroundColor: color }}></div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Chart Area */}
            <div className="absolute inset-0 pt-20 pb-8 pl-10 pr-6 flex font-sans pointer-events-none">
                
                {/* Y Axis Grid & Labels */}
                <div className="absolute inset-y-8 left-0 w-full z-0 pointer-events-none">
                    {ticks.slice().reverse().map(tick => {
                        const bottomPct = (tick / maxY) * 100;
                        return (
                            <div key={tick} className="absolute w-full border-t border-white/5 flex items-center" style={{ bottom: `${bottomPct}%`, left: '24px' }}>
                                <span className="absolute -left-6 text-[9px] text-white/30 -translate-y-1/2">{tick}</span>
                            </div>
                        );
                    })}
                </div>

                {/* Columns */}
                <div className="w-full h-full flex justify-around items-end z-10 pl-2 pointer-events-none">
                    {categories.map(cat => {
                        const pieces = allPieces[cat.id] || [];
                        const heightPct = maxY > 0 ? (cat.val / maxY) * 100 : 0;

                        return (
                            <div key={cat.id} className="relative flex flex-col items-center justify-end w-12 h-full z-10 pointer-events-none">
                                
                                <div className="w-full relative overflow-visible pointer-events-auto" style={{ height: `${heightPct}%`, transition: isMobile ? 'height 0.15s ease-out' : 'height 0.5s ease-out' }}>
                                    
                                    {/* Solid Bar — visible by default, tap on mobile to show breakdown */}
                                    <div 
                                        className="pc-solid absolute inset-0 w-full h-full flex items-center justify-center"
                                        style={{ backgroundColor: cat.color }}
                                        onClick={(e) => { if (isMobile) { e.stopPropagation(); toggleStack(); } }}
                                    >
                                        <span className="text-[10px] text-white absolute pointer-events-none z-20">
                                            {cat.val > 0 ? cat.val.toFixed(2) : ''}
                                        </span>
                                    </div>
                                    
                                    {/* Stacked Pieces — shown on desktop hover or mobile legend tap */}
                                    <div className="pc-stack absolute inset-0 w-full h-full flex flex-col justify-end">
                                        {pieces.map((p, i) => {
                                            const piecePct = cat.val > 0 ? (p.val / cat.val) * 100 : 0;
                                            return (
                                                <div 
                                                    key={i}
                                                    data-slot={p.slot}
                                                    {...(p.detail ? { 'data-tooltip-html': buildFpTooltip(p) } : { title: `${p.name || p.slot}: ${p.val.toFixed(2)}` })}
                                                    {...(!isMobile ? {
                                                        onMouseEnter: () => setHover(p.slot),
                                                        onMouseLeave: () => setHover(null)
                                                    } : {})}
                                                    className="pc-piece w-full relative cursor-crosshair border-b border-black/20 last:border-0"
                                                    style={{ height: `${piecePct}%`, backgroundColor: p.color }}
                                                >
                                                    <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] text-white pointer-events-none z-20">
                                                        {p.val > 0.01 ? p.val.toFixed(2) : ''}
                                                    </span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                    
                                </div>
                                
                                {/* X Axis Category Label */}
                                <div className="absolute -bottom-6 w-20 text-center text-[9px] uppercase tracking-widest text-white/30 truncate mt-2 pointer-events-none">
                                    {cat.label}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>
    );
});