/**
 * team_view.jsx
 * Desktop rendering layer for the Squad Analyser.
 * Layout: left (radar + thresholds + power chart) | center (2x2 slots) | right (conditions/warnings full height)
 */

const { useState, useEffect, useRef, useMemo } = React;

// Inline team power chart — same visual pattern as main builder power_chart.jsx
const TeamPowerBar = ({ stats }) => {
    const [hover, setHover] = useState('none');

    const fp = stats?.teamFirepower || 0;
    const sup = stats?.teamSupport || 0;
    const total = stats?.teamPower || 0;
    const m = stats?.summedMetrics || Array(7).fill(0);

    const maxY = Math.max(80, Math.ceil(total / 10) * 10);
    const totalPct = maxY > 0 ? (total / maxY) * 100 : 0;
    const fpPct = total > 0 ? (fp / total) * 100 : 0;
    const supPct = total > 0 ? (sup / total) * 100 : 0;

    const fpSegs = [
        { id: 'Light', val: m[0], color: '#eab308' },
        { id: 'Medium', val: m[1], color: '#f97316' },
        { id: 'Heavy', val: m[2], color: '#ef4444' }
    ];
    const supSegs = [
        { id: 'Surv', val: m[3], color: '#22c55e' },
        { id: 'Util', val: m[4], color: '#3b82f6' },
        { id: 'Ctrl', val: m[5], color: '#ec4899' },
        { id: 'Tact', val: m[6], color: '#a855f7' }
    ];

    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);

    const centerVal = hover === 'fp' ? fp : hover === 'sup' ? sup : total;
    const centerLabel = hover === 'fp' ? 'FIREPOWER' : hover === 'sup' ? 'SUPPORT' : 'TOTAL POWER';
    const centerSize = hover === 'none' ? 'text-4xl' : 'text-3xl';

    const renderSegs = (segs, parentVal) => (
        <div className={`absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hover === (parentVal === fp ? 'fp' : 'sup') ? 'opacity-100' : 'opacity-0'}`}>
            {segs.map((seg, i) => {
                const pct = parentVal > 0 ? (seg.val / parentVal) * 100 : 0;
                return (
                    <div key={i} className="w-full relative border-t border-black/30 first:border-t-0 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden"
                        style={{ height: `${pct}%`, backgroundColor: seg.color }} title={`${seg.id}: ${seg.val.toFixed(1)}`}>
                        {pct > 12 && <span className="text-[9px] tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none">{seg.val.toFixed(1)}</span>}
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="flex-grow flex min-h-[120px] relative bg-black border border-white/5 rounded-sm overflow-hidden">
            {/* Y-axis labels */}
            <div className="relative w-6 shrink-0 pt-4 pb-6">
                {ticks.slice().reverse().map(tick => (
                    <div key={tick} className="absolute w-full" style={{ bottom: `${(tick / maxY) * 100}%` }}>
                        <span className="absolute right-0 text-[8px] text-white/20 -translate-y-1/2">{tick}</span>
                    </div>
                ))}
            </div>
            {/* Bar column */}
            <div className="relative w-20 shrink-0 flex flex-col items-center pt-4 pb-6 ml-1">
                {/* Grid lines */}
                <div className="absolute inset-y-4 inset-x-0 z-0 pointer-events-none">
                    {ticks.map(tick => (
                        <div key={tick} className="absolute w-full border-t border-white/5" style={{ bottom: `${(tick / maxY) * 100}%` }}></div>
                    ))}
                </div>
                {/* Stacked bar */}
                <div className="relative w-full flex flex-col-reverse rounded bg-[#111] overflow-hidden ring-1 ring-white/5 transition-all duration-700 z-10 mt-auto"
                    style={{ height: `${totalPct}%` }} onMouseLeave={() => setHover('none')}>
                    {/* FP (bottom) — darker red */}
                    <div className="w-full relative flex flex-col-reverse transition-[height] duration-500 cursor-crosshair"
                        style={{ height: `${fpPct}%` }} onMouseEnter={() => setHover('fp')}>
                        <div className={`absolute inset-0 bg-[#7f1d1d] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hover === 'fp' ? 'opacity-0' : 'opacity-100'} ${hover === 'sup' ? 'brightness-50 opacity-60' : ''}`}>
                            {fp > 0 && hover === 'none' && <span className="text-[10px] tabular-nums text-white drop-shadow-md">{fp.toFixed(1)}</span>}
                        </div>
                        {renderSegs(fpSegs, fp)}
                    </div>
                    {/* Support (top) — darker blue */}
                    <div className="w-full relative flex flex-col-reverse transition-[height] duration-500 cursor-crosshair"
                        style={{ height: `${supPct}%` }} onMouseEnter={() => setHover('sup')}>
                        <div className={`absolute inset-0 bg-[#1e3a5f] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hover === 'sup' ? 'opacity-0' : 'opacity-100'} ${hover === 'fp' ? 'brightness-50 opacity-60' : ''}`}>
                            {sup > 0 && hover === 'none' && <span className="text-[10px] tabular-nums text-white drop-shadow-md">{sup.toFixed(1)}</span>}
                        </div>
                        {renderSegs(supSegs, sup)}
                    </div>
                </div>
            </div>
            <div className="flex-grow flex flex-col items-center justify-center min-w-0">
                <div className={`tabular-nums tracking-tighter text-white transition-all duration-300 ${centerSize}`}>{centerVal.toFixed(1)}</div>
                <div className="text-[9px] uppercase tracking-[0.2em] text-white/40 mt-0.5">{centerLabel}</div>
            </div>
            {/* Legend */}
            <div className="absolute bottom-1.5 left-0 w-full flex justify-center gap-3 pointer-events-none">
                {hover === 'none' && <>
                    <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm bg-[#7f1d1d]"></div><span className="text-[8px] text-white/50 uppercase tracking-widest">FP</span></div>
                    <div className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm bg-[#1e3a5f]"></div><span className="text-[8px] text-white/50 uppercase tracking-widest">Sup</span></div>
                </>}
                {hover === 'fp' && fpSegs.map(s => (
                    <div key={s.id} className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm" style={{ backgroundColor: s.color }}></div><span className="text-[8px] text-white/50 uppercase tracking-widest">{s.id.charAt(0)}</span></div>
                ))}
                {hover === 'sup' && supSegs.map(s => (
                    <div key={s.id} className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-sm" style={{ backgroundColor: s.color }}></div><span className="text-[8px] text-white/50 uppercase tracking-widest">{s.id}</span></div>
                ))}
            </div>
        </div>
    );
};

const TeamView = ({ faction = 'bugs', caseName = 'Normal', dbData, isVisible = true, onLoadIntoBuilder, onStatsChange, ...rest }) => {
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
    const [isFlipped, setIsFlipped] = useState(false);

    const {
        teamLoadouts, isLoadoutPanelOpen, setIsLoadoutPanelOpen, showMsg,
        savedLoadouts, deleteLoadout, renameLoadout, changeFaction, reorderLoadout,
        stats, teamConditionsData, teamWarningsData,
        handleSlotClick, handleLoadoutSelect
    } = window.useTeamEngine({ faction, caseName, dbData, isVisible, onLoadIntoBuilder, onStatsChange, ...rest });

    const combinedCtx = useRef(null);
    const summedCtx = useRef(null);
    const slotRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
    const chartInstances = useRef(null);

    const teamThresholds = useMemo(() => {
        if (!dbData || !caseName || !window.CalcEngine?.getScenarioBaselines) return null;
        const baselines = window.CalcEngine.getScenarioBaselines(dbData.enemy_cases, caseName, dbData.enemy_map);
        if (!baselines?.allocations || !baselines?.multipliers) return null;
        const t = {};
        ['Light', 'Medium', 'Heavy'].forEach(cls => {
            const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
            t[cls] = { min: min * 4, safe: min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5) * 4 };
        });
        return t;
    }, [dbData, caseName]);

    useEffect(() => {
        if (!window.TeamChartEngine) return;
        if (chartInstances.current) window.TeamChartEngine.destroy(chartInstances.current);
        chartInstances.current = window.TeamChartEngine.init({ combined: combinedCtx.current, summed: summedCtx.current, slots: slotRefs.map(r => r.current) });
        if (stats) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
        return () => { if (chartInstances.current) { window.TeamChartEngine.destroy(chartInstances.current); chartInstances.current = null; } };
    }, []);

    useEffect(() => {
        if (window.TeamChartEngine && stats && chartInstances.current) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
    }, [stats, teamLoadouts]);

    return (
        <div className="flex flex-col h-full w-full bg-[#080808] text-white overflow-hidden select-none relative" style={{ fontFamily: '"Inter", sans-serif' }}>
            {showMsg && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[9999] bg-amber-500 text-black px-6 py-3 font-normal text-[10px] tracking-widest border border-black/20 shadow-2xl">
                    <i className="fas fa-satellite-dish mr-2"></i>{showMsg}
                </div>
            )}

            <div className="flex-grow flex gap-2 p-2 overflow-hidden">
                
                {/* LEFT: Radar + thresholds + power chart */}
                <div className="w-[320px] shrink-0 flex flex-col min-h-0 overflow-hidden">
                    <div className="flex-grow bg-black p-2 flex flex-col min-h-0 border border-white/5 overflow-y-auto custom-scrollbar gap-1">

                        {/* Radar — flush, compact */}
                        <div className="relative min-h-[220px] -mx-2 shrink-0 cursor-pointer" onClick={() => setIsFlipped(f => !f)}>
                            <canvas ref={combinedCtx} className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} />
                            <canvas ref={summedCtx} className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />
                        </div>

                        {/* Thresholds — single card */}
                        {teamThresholds && (
                            <div className="shrink-0 bg-black border border-white/5 rounded-sm p-2 -mx-0.5">
                                <div className="flex flex-row items-center justify-center gap-1 w-full">
                                    {['Light', 'Medium', 'Heavy'].map((cls, idx) => {
                                        const current = stats?.summedMetrics?.[idx] || 0;
                                        const { min, safe } = teamThresholds[cls];
                                        const innerP = min > 0 ? Math.min(1, current / min) : 0;
                                        const outerP = (current > min && (safe - min) > 0) ? Math.min(1, (current - min) / (safe - min)) : 0;
                                        const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';
                                        const rI = 28, rO = 38, cI = 2 * Math.PI * rI, cO = 2 * Math.PI * rO;
                                        return (
                                            <div key={cls} className="flex flex-col items-center flex-1">
                                                <div className="text-[9px] uppercase tracking-widest text-white/70" style={{ color }}>Anti-{cls}</div>
                                                <div className="relative w-full max-w-[76px] aspect-square flex items-center justify-center">
                                                    <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                                                        <circle cx="50" cy="50" r={rI} fill="transparent" stroke="#111" strokeWidth="8" />
                                                        <circle cx="50" cy="50" r={rO} fill="transparent" stroke="#111" strokeWidth="8" />
                                                        <circle cx="50" cy="50" r={rI} fill="transparent" stroke={color} strokeWidth="8" strokeDasharray={`${innerP * cI} ${cI}`} className="transition-[stroke-dasharray] duration-700" />
                                                        <circle cx="50" cy="50" r={rO} fill="transparent" stroke={color} strokeWidth="8" strokeDasharray={`${outerP * cO} ${cO}`} className="transition-[stroke-dasharray] duration-700 delay-100" />
                                                    </svg>
                                                    <span className="absolute text-sm font-normal tabular-nums text-white">{current.toFixed(1)}</span>
                                                </div>
                                                <div className="flex flex-col items-center text-[9px] tabular-nums -mt-0.5">
                                                    <span><span className="text-white/30 uppercase">Min </span><span className="text-yellow-500">{min.toFixed(1)}</span></span>
                                                    <span><span className="text-white/30 uppercase">Safe </span><span className="text-emerald-500">{safe.toFixed(1)}</span></span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Power chart — fills remaining space */}
                        <TeamPowerBar stats={stats} />
                    </div>
                </div>

                {/* CENTER: 2x2 Squad Slots — vertical icons */}
                <div className="flex-grow grid grid-cols-2 grid-rows-2 gap-2 min-h-0 overflow-hidden">
                    {[0, 1, 2, 3].map(i => {
                        const isFilled = !!teamLoadouts[i];
                        return (
                            <div key={i} onClick={() => handleSlotClick(i)}
                                className={`group relative flex flex-col p-3 cursor-pointer transition-all border min-h-0 overflow-hidden rounded-sm ${isFilled ? 'bg-black border-white/10 hover:border-white/30' : 'bg-black border-dashed border-white/5 hover:border-amber-500/50'}`}>
                                <div className={`absolute inset-0 flex flex-col items-center justify-center text-slate-700 transition-opacity duration-300 ${isFilled ? 'opacity-0 pointer-events-none' : 'opacity-100 group-hover:text-amber-500/60'}`}>
                                    <i className="fas fa-plus text-xl mb-2"></i>
                                    <span className="text-[9px] font-normal uppercase tracking-tighter text-center">Assign Loadout {i + 1}</span>
                                </div>
                                <div className={`flex flex-col h-full w-full transition-opacity duration-300 ${isFilled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                                    <div className="flex items-center gap-2 pb-2 border-b border-white/5 shrink-0">
                                        <div className="w-2 h-2 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }}></div>
                                        <span className="text-[10px] font-normal uppercase tracking-tight text-white">{teamLoadouts[i]?.name || ''}</span>
                                    </div>
                                    <div className="flex flex-grow min-h-0 mt-1">
                                        <div className="flex flex-col gap-1 pr-2 shrink-0 py-1">
                                            {teamLoadouts[i]?.items?.map((it, idx) => (
                                                <img key={idx} src={`../common/icons/${it.icon}`} className="w-7 h-7 object-contain" title={it.item || it.name} />
                                            ))}
                                        </div>
                                        <div className="flex-grow min-h-0 min-w-0">
                                            <canvas ref={slotRefs[i]} style={{ width: '100%', height: '100%' }} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* RIGHT: Conditions (top) + Warnings (bottom) — full height */}
                <div className="w-[200px] shrink-0 flex flex-col bg-black min-h-0 border-l border-[#222] shadow-[-8px_0_20px_rgba(0,0,0,0.8)]">
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col">
                        <div className="border-b border-[#222] pb-1 mb-1 px-2 pt-2 text-gray-400 tracking-widest uppercase text-[10px] shrink-0">Active Conditions</div>
                        <div className="flex-grow overflow-y-auto custom-scrollbar px-1">
                            {teamConditionsData?.length > 0 ? (
                                <div className="space-y-4 px-1 mt-1">
                                    {teamConditionsData.map(c => (
                                        <div key={c.id} className="flex items-start gap-2">
                                            <i className="fas fa-bolt text-yellow-500 text-sm mt-0.5 w-5 text-center shrink-0"></i>
                                            <div>
                                                <h4 className="text-yellow-500 text-[14px] uppercase tracking-tighter leading-none">{c.label}</h4>
                                                {c.description && <p className="text-gray-400 text-[12px] leading-snug mt-1">{c.description}</p>}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full opacity-20 py-6">
                                    <i className="fas fa-bolt text-3xl mb-2 text-white"></i>
                                    <p className="text-[10px] uppercase text-white">No conditions active</p>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col border-t border-[#222]">
                        <div className="border-b border-[#222] pb-1 mb-1 px-2 pt-2 text-gray-400 tracking-widest uppercase text-[10px] shrink-0">Active Warnings</div>
                        <div className="flex-grow overflow-y-auto custom-scrollbar px-1">
                            {teamWarningsData?.length > 0 ? (
                                <div className="space-y-4 px-1 mt-1">
                                    {teamWarningsData.map((w, i) => {
                                        const color = w.severity === 'critical' ? 'text-red-500' : 'text-orange-500';
                                        return (
                                            <div key={w.id || i} className="flex items-start gap-2">
                                                <i className={`fas fa-exclamation-triangle ${color} text-sm mt-0.5 w-5 text-center shrink-0`}></i>
                                                <div>
                                                    <h4 className={`${color} text-[14px] uppercase tracking-tighter leading-none`}>{w.label}</h4>
                                                    {w.description && <p className="text-gray-400 text-[12px] leading-snug mt-1">{w.description}</p>}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center h-full opacity-20 py-6">
                                    <i className="fas fa-check-circle text-3xl mb-2 text-white"></i>
                                    <p className="text-[10px] uppercase text-white">Optimal Configuration</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>

            {window.LoadoutPanel && ReactDOM.createPortal(
                <window.LoadoutPanel isOpen={isLoadoutPanelOpen} onClose={() => setIsLoadoutPanelOpen(false)} savedLoadouts={savedLoadouts} onSelect={handleLoadoutSelect} onDelete={deleteLoadout} onRename={renameLoadout} changeFaction={changeFaction} onReorder={reorderLoadout} />,
                document.body
            )}
        </div>
    );
};

window.TeamView = TeamView;