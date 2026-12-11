/**
 * team_mobile_layout.jsx
 * Mobile view for the Squad Analyser.
 */

const { useState, useEffect, useRef, useMemo } = React;

const TeamMobileLayout = (props) => {
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
    const FACTIONS = ['bugs', 'bots', 'squids'];

    const { setIsTeamMode, setFaction, setCaseName } = props;
    const [isFlipped, setIsFlipped] = useState(false);
    const [activeModal, setActiveModal] = useState(null);
    const [chartPage, setChartPage] = useState(0);
    const [effectsTab, setEffectsTab] = useState(0);
    const scrollRef = useRef(null);
    const effectsScrollRef = useRef(null);

    const {
        teamLoadouts, isLoadoutPanelOpen, setIsLoadoutPanelOpen, showMsg,
        savedLoadouts, deleteLoadout, renameLoadout, changeFaction, reorderLoadout,
        stats, teamConditionsData, teamWarningsData,
        handleSlotClick, handleLoadoutSelect, handleShare
    } = window.useTeamEngine(props);

    const combinedCtx = useRef(null);
    const summedCtx = useRef(null);
    const slotRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
    const chartInstances = useRef(null);

    const factionOptions = FACTIONS.map(f => ({ label: f.toUpperCase(), value: f, icon: `${f}.png` }));
    const caseOptions = useMemo(() => {
        return [...new Set((props.dbData?.enemy_cases || []).map(c => c.case_name))].sort().map(n => ({
            label: n, value: n, icon: (props.dbData?.enemy_cases.find(c => c.case_name === n && c.icon) || {}).icon || null
        }));
    }, [props.dbData?.enemy_cases]);
    const currentCaseNameStr = props.caseName || 'NORMAL';
    const displayCaseIcon = (caseOptions.find(c => c.value === props.caseName) || {}).icon || `${currentCaseNameStr.toLowerCase().replace(/ /g, '_')}.png`;

    const teamThresholds = useMemo(() => {
        if (!props.dbData || !props.caseName || !window.CalcEngine?.getScenarioBaselines) return null;
        const baselines = window.CalcEngine.getScenarioBaselines(props.dbData.enemy_cases, props.caseName, props.dbData.enemy_map);
        if (!baselines?.allocations || !baselines?.multipliers) return null;
        const t = {};
        ['Light', 'Medium', 'Heavy'].forEach(cls => {
            const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
            t[cls] = { min: min * 4, safe: min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5) * 4 };
        });
        return t;
    }, [props.dbData, props.caseName]);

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

    const handleChartScroll = () => { const el = scrollRef.current; if (el) setChartPage(Math.round(el.scrollLeft / el.clientWidth)); };
    const handleEffectsScroll = () => { const el = effectsScrollRef.current; if (el) setEffectsTab(Math.round(el.scrollLeft / el.clientWidth)); };

    const condCount = teamConditionsData?.length || 0;
    const warnCount = teamWarningsData?.length || 0;
    const hasEffects = condCount + warnCount > 0;

    // Render condition items matching main builder style
    const renderConditions = () => (
        <div className="space-y-4 px-2 py-2">
            {teamConditionsData?.map(c => (
                <div key={c.id} className="flex items-start gap-2">
                    <i className="fas fa-bolt text-yellow-500 text-sm mt-0.5 w-5 text-center"></i>
                    <div>
                        <h4 className="text-yellow-500 text-[14px] uppercase tracking-tighter leading-none">{c.label}</h4>
                        {c.description && <p className="text-gray-400 text-[12px] leading-snug mt-1">{c.description}</p>}
                        {c.modifier && <span className="text-[10px] text-white/40 mt-0.5 block">{c.modifier}</span>}
                    </div>
                </div>
            ))}
            {condCount === 0 && (
                <div className="flex flex-col items-center justify-center py-4 opacity-20">
                    <i className="fas fa-bolt text-2xl mb-1 text-white"></i>
                    <p className="text-[10px] uppercase text-white">No conditions active</p>
                </div>
            )}
        </div>
    );

    // Render warning items matching main builder style
    const renderWarnings = () => (
        <div className="space-y-4 px-2 py-2">
            {teamWarningsData?.map((w, i) => {
                const color = w.severity === 'critical' ? 'text-red-500' : 'text-orange-500';
                return (
                    <div key={w.id || i} className="flex items-start gap-2">
                        <i className={`fas fa-exclamation-triangle ${color} text-sm mt-0.5 w-5 text-center`}></i>
                        <div>
                            <h4 className={`${color} text-[14px] uppercase tracking-tighter leading-none`}>{w.label}</h4>
                            {w.description && <p className="text-gray-400 text-[12px] leading-snug mt-1">{w.description}</p>}
                        </div>
                    </div>
                );
            })}
            {warnCount === 0 && (
                <div className="flex flex-col items-center justify-center py-4 opacity-20">
                    <i className="fas fa-check-circle text-2xl mb-1 text-white"></i>
                    <p className="text-[10px] uppercase text-white">No warnings</p>
                </div>
            )}
        </div>
    );

    return (
        <div className="flex flex-col h-full w-full bg-[#050505] text-white overflow-hidden select-none relative" style={{ fontFamily: '"Inter", sans-serif' }}>
            
            {showMsg && (
                <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] bg-amber-500 text-black px-6 py-3 font-normal text-[10px] tracking-widest shadow-2xl">
                    <i className="fas fa-check mr-2"></i>{showMsg}
                </div>
            )}

            {/* Main scroll area — ends above sticky effects + footer */}
            <div className="flex-grow overflow-y-auto custom-scrollbar-minimal p-3 flex flex-col gap-3 pb-4">
                
                {/* Stat bar */}
                <div className="flex gap-2 shrink-0">
                    {[['FP', stats?.teamFirepower, 'text-amber-400'], ['SUP', stats?.teamSupport, 'text-cyan-400'], ['PWR', stats?.teamPower, 'text-white']].map(([l, v, c]) => (
                        <div key={l} className="flex-1 flex items-center justify-between bg-white/[0.03] border border-white/5 px-3 py-2">
                            <span className="text-[9px] uppercase text-white/40 tracking-wider">{l}</span>
                            <span className={`text-sm font-normal tabular-nums ${c}`}>{(v || 0).toFixed(1)}</span>
                        </div>
                    ))}
                </div>

                {/* Swipable: radar + breakdown */}
                <div className="relative w-full aspect-square min-h-[280px] shrink-0">
                    <div ref={scrollRef} onScroll={handleChartScroll} className="flex overflow-x-auto snap-x snap-mandatory h-full" style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
                        <div className="w-full h-full flex-shrink-0 snap-center relative bg-black border border-white/5 rounded-sm" onClick={() => setIsFlipped(f => !f)}>
                            <canvas ref={combinedCtx} className={`absolute inset-0 w-full h-full p-2 transition-opacity duration-300 ${isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'}`} />
                            <canvas ref={summedCtx} className={`absolute inset-0 w-full h-full p-2 transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />
                        </div>
                        <div className="w-full h-full flex-shrink-0 snap-center bg-black border border-white/5 rounded-sm p-3 overflow-y-auto relative">
                            {window.TeamBreakdown ? <window.TeamBreakdown isTeamMode={true} teamStats={stats} /> : null}
                        </div>
                    </div>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                        {[0, 1].map(p => <div key={p} className={`w-1.5 h-1.5 rounded-full transition-colors ${chartPage === p ? 'bg-white' : 'bg-white/20'}`} />)}
                    </div>
                </div>

                {/* Thresholds — single black card */}
                {teamThresholds && (
                    <div className="shrink-0 bg-black border border-white/5 rounded-sm p-3">
                        <div className="flex flex-row items-center justify-center gap-2 w-full">
                            {['Light', 'Medium', 'Heavy'].map((cls, idx) => {
                                const current = stats?.summedMetrics?.[idx] || 0;
                                const { min, safe } = teamThresholds[cls];
                                const innerP = min > 0 ? Math.min(1, current / min) : 0;
                                const outerP = (current > min && (safe - min) > 0) ? Math.min(1, (current - min) / (safe - min)) : 0;
                                const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';
                                const rI = 35, rO = 45, cI = 2 * Math.PI * rI, cO = 2 * Math.PI * rO;
                                return (
                                    <div key={cls} className="flex flex-col items-center flex-1">
                                        <div className="text-[10px] uppercase tracking-widest text-white/70" style={{ color }}>Anti-{cls}</div>
                                        <div className="relative w-full max-w-[85px] aspect-square flex items-center justify-center my-1">
                                            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                                                <circle cx="60" cy="60" r={rI} fill="transparent" stroke="#111" strokeWidth="10" />
                                                <circle cx="60" cy="60" r={rO} fill="transparent" stroke="#111" strokeWidth="10" />
                                                <circle cx="60" cy="60" r={rI} fill="transparent" stroke={color} strokeWidth="10" strokeDasharray={`${innerP * cI} ${cI}`} className="transition-all duration-700" />
                                                <circle cx="60" cy="60" r={rO} fill="transparent" stroke={color} strokeWidth="10" strokeDasharray={`${outerP * cO} ${cO}`} className="transition-all duration-700 delay-100" />
                                            </svg>
                                            <span className="absolute text-base font-normal tabular-nums text-white">{current.toFixed(1)}</span>
                                        </div>
                                        <div className="flex flex-col items-center gap-[2px] w-full px-2 text-[9px] tabular-nums">
                                            <div className="flex justify-between w-full"><span className="text-white/30 uppercase">Min</span><span className="text-yellow-500">{min.toFixed(1)}</span></div>
                                            <div className="flex justify-between w-full"><span className="text-white/30 uppercase">Safe</span><span className="text-emerald-500">{safe.toFixed(1)}</span></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Squad Slots */}
                <div className="grid grid-cols-2 gap-2 shrink-0">
                    {[0, 1, 2, 3].map(i => {
                        const isFilled = !!teamLoadouts[i];
                        return (
                            <div key={i} onClick={() => handleSlotClick(i)}
                                className={`group relative flex flex-col p-3 rounded-sm cursor-pointer transition-all border shadow-md overflow-hidden ${isFilled ? 'bg-black border-white/10' : 'bg-black border-dashed border-white/10'}`}
                                style={{ minHeight: '180px' }}>
                                <div className={`absolute inset-0 flex flex-col items-center justify-center text-slate-600 transition-opacity duration-300 ${isFilled ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                                    <i className="fas fa-plus text-2xl mb-3 text-slate-700"></i>
                                    <span className="text-[10px] font-normal uppercase tracking-widest text-center leading-tight">Assign<br/>Loadout {i + 1}</span>
                                </div>
                                <div className={`flex flex-col h-full w-full transition-opacity duration-300 ${isFilled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                                    <div className="flex items-center gap-2 pb-2 border-b border-white/5 shrink-0">
                                        <div className="w-2 h-2 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }}></div>
                                        <span className="text-[11px] font-normal uppercase tracking-wider text-white">{teamLoadouts[i]?.name || ''}</span>
                                    </div>
                                    <div className="w-full aspect-square mt-2 relative shrink-0">
                                        <canvas ref={slotRefs[i]} className="absolute inset-0 w-full h-full" />
                                    </div>
                                    <div className="flex flex-wrap justify-center gap-1.5 mt-3 shrink-0 bg-black py-1.5 rounded-sm">
                                        {teamLoadouts[i]?.items?.map((it, idx) => (
                                            <img key={idx} src={`../common/icons/${it.icon}`} className="w-6 h-6 object-contain" />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

            </div>

            {/* Sticky effects panel + footer — fixed at bottom */}
            <div className="shrink-0 flex flex-col z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.8)]">
                
                {/* Swipable effects panel */}
                {hasEffects && (
                    <div className="bg-black border-t border-white/5">
                        <div className="flex items-center gap-4 px-3 py-1.5 border-b border-white/5">
                            {[
                                { label: 'Conditions', count: condCount, glow: 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]', dimGlow: 'bg-white/15' },
                                { label: 'Warnings', count: warnCount, glow: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]', dimGlow: 'bg-white/15' }
                            ].map((tab, i) => (
                                <button key={i} onClick={() => { setEffectsTab(i); effectsScrollRef.current?.scrollTo({ left: i * effectsScrollRef.current.clientWidth, behavior: 'smooth' }); }} className="flex items-center gap-1.5">
                                    <div className={`w-2 h-2 rounded-full transition-all duration-500 ${effectsTab === i ? tab.glow : tab.dimGlow}`} />
                                    <span className={`text-[9px] uppercase tracking-widest transition-colors duration-300 ${effectsTab === i ? 'text-white/80' : 'text-white/25'}`}>{tab.label}</span>
                                    {tab.count > 0 && <span className={`text-[8px] px-1 py-0.5 rounded-sm transition-colors ${effectsTab === i ? 'text-white/70 bg-white/10' : 'text-white/30 bg-white/5'}`}>{tab.count}</span>}
                                </button>
                            ))}
                        </div>
                        <div ref={effectsScrollRef} onScroll={handleEffectsScroll} className="flex overflow-x-auto snap-x snap-mandatory" style={{ scrollbarWidth: 'none', maxHeight: '140px' }}>
                            <div className="w-full flex-shrink-0 snap-center overflow-y-auto custom-scrollbar-minimal" style={{ maxHeight: '140px' }}>
                                {renderConditions()}
                            </div>
                            <div className="w-full flex-shrink-0 snap-center overflow-y-auto custom-scrollbar-minimal" style={{ maxHeight: '140px' }}>
                                {renderWarnings()}
                            </div>
                        </div>
                    </div>
                )}

                {/* Footer nav */}
                <div className="w-full bg-black flex p-[2px] gap-[2px] border-t border-[#222]">
                    <button onClick={() => setActiveModal('faction')} className="flex-1 bg-black hover:bg-[#111] transition-colors text-gray-300 border border-gray-800 h-[40px] text-[10px] uppercase font-normal tracking-widest flex items-center justify-center gap-2 rounded-sm relative px-6">
                        <img src={`../common/icons/${props.faction}.png`} className="w-4 h-4 object-contain" />
                        <span>{props.faction}</span>
                        <i className="fas fa-caret-down text-gray-600 absolute right-2"></i>
                    </button>
                    <button onClick={() => setActiveModal('case')} className="flex-1 bg-black hover:bg-[#111] transition-colors text-gray-300 border border-gray-800 h-[40px] text-[10px] uppercase font-normal tracking-widest flex items-center justify-center gap-2 rounded-sm relative px-6">
                        <img src={`../common/icons/${displayCaseIcon}`} className="w-4 h-4 object-contain" onError={(e) => e.target.style.display='none'} />
                        <span>{currentCaseNameStr}</span>
                        <i className="fas fa-caret-down text-gray-600 absolute right-2"></i>
                    </button>
                </div>
                <div className="w-full bg-[#050505] border-t border-[#222] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex gap-2">
                    <button onClick={() => setIsTeamMode(false)} className="flex-[3] h-10 bg-cyan-900/20 text-cyan-400 hover:bg-cyan-900/40 rounded-sm flex items-center justify-center border border-cyan-900/50 transition-colors">
                        <i className="fas fa-arrow-left mr-2"></i>
                        <span className="text-[11px] font-normal uppercase tracking-widest">Builder</span>
                    </button>
                    <button onClick={handleShare} className="flex-1 h-10 bg-amber-900/20 text-amber-500 hover:bg-amber-900/40 rounded-sm flex items-center justify-center border border-amber-900/50 transition-colors">
                        <i className="fas fa-share-alt text-sm"></i>
                    </button>
                </div>
            </div>

            {/* Bottom sheet modal */}
            {activeModal && (
                <div className="fixed inset-0 z-[100] bg-black/80 flex items-end backdrop-blur-sm" onClick={() => setActiveModal(null)}>
                    <div className="w-full h-auto max-h-[75vh] bg-[#0a0a0a] border-t border-white/10 rounded-t-xl p-4 flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,1)]" onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4 shrink-0">
                            <h3 className="text-[11px] font-normal uppercase tracking-[0.2em] text-yellow-500">{activeModal === 'faction' ? 'SELECT FACTION' : 'SELECT SCENARIO'}</h3>
                            <button onClick={() => setActiveModal(null)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"><i className="fas fa-times text-xs text-white/70"></i></button>
                        </div>
                        <div className="flex-grow overflow-y-auto custom-scrollbar-minimal pb-4">
                            <div className="grid grid-cols-3 gap-2">
                                {activeModal === 'faction' && factionOptions.map(opt => (
                                    <div key={opt.value} onClick={() => { setFaction?.(opt.value); setActiveModal(null); }} className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${props.faction === opt.value ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black border-[#222] hover:bg-white/5'}`}>
                                        <img src={`../common/icons/${opt.icon}`} className="w-10 h-10 object-contain mb-2" />
                                        <span className="text-[10px] uppercase text-center font-normal tracking-widest text-gray-300">{opt.label}</span>
                                    </div>
                                ))}
                                {activeModal === 'case' && caseOptions.map(opt => (
                                    <div key={opt.value} onClick={() => { setCaseName?.(opt.value); setActiveModal(null); }} className={`flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${props.caseName === opt.value ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black border-[#222] hover:bg-white/5'}`}>
                                        <img src={`../common/icons/${opt.icon || `${opt.label.toLowerCase().replace(/ /g, '_')}.png`}`} className="w-8 h-8 object-contain mb-2 drop-shadow-md" onError={(e) => e.target.style.display='none'} />
                                        <span className="text-[9px] uppercase text-center font-normal tracking-widest text-gray-300 break-words w-full px-1">{opt.label}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {window.LoadoutPanel && ReactDOM.createPortal(
                <window.LoadoutPanel isOpen={isLoadoutPanelOpen} onClose={() => setIsLoadoutPanelOpen(false)} savedLoadouts={props.savedLoadouts} onSelect={handleLoadoutSelect} onDelete={props.deleteLoadout} onRename={props.renameLoadout} changeFaction={props.changeFaction} onReorder={props.reorderLoadout} />,
                document.body
            )}
        </div>
    );
};

window.TeamMobileLayout = TeamMobileLayout;