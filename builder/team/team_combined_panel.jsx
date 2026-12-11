/**
 * team_combined_panel.jsx
 * Handles the Combined Radar chart and the dynamic Recommended Team Firepower UI.
 * Firepower thresholds are now displayed using concentric doughnut charts.
 * Updated: Synced doughnut design, styling, and performance optimizations with the main builder.
 */

const { useMemo } = React;

const TeamCombinedPanel = ({ stats, isFlipped, setIsFlipped, combinedCtx, summedCtx, dbData, caseName }) => {
    
    // Self-contained threshold calculation (bypasses team_engine.jsx)
    const teamThresholds = useMemo(() => {
        if (!dbData || !caseName || !window.CalcEngine || !window.CalcEngine.getScenarioBaselines) return null;
        
        const baselines = window.CalcEngine.getScenarioBaselines(dbData.enemy_cases, caseName, dbData.enemy_map);
        if (!baselines || !baselines.allocations || !baselines.multipliers) return null;

        const thresholds = { Light: {}, Medium: {}, Heavy: {} };
        ['Light', 'Medium', 'Heavy'].forEach(cls => {
            const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
            const safe = min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5);
            
            // Multiply by 4 for squad target
            thresholds[cls] = {
                min: min * 4,
                safe: safe * 4
            };
        });
        return thresholds;
    }, [dbData, caseName]);

    return (
        <div className="flex flex-col h-full bg-black min-h-0 relative z-10 group/flip">
            
            {/* HEADER */}
            <div className="flex justify-between items-center px-4 py-2 border-b border-[#222] shrink-0 bg-[#050505]">
                <div className="flex items-center gap-2">
                    <i className={`fas fa-${isFlipped ? 'bullseye text-indigo-500' : 'radar text-blue-500'}`}></i>
                    <h3 className="text-[10px] font-black uppercase tracking-widest text-white">
                        {isFlipped ? 'Squad Firepower Targets' : 'Combined Squad Output'}
                    </h3>
                </div>
                <button 
                    onClick={() => setIsFlipped(!isFlipped)}
                    className="text-[10px] uppercase font-bold tracking-widest text-gray-500 hover:text-white transition-colors flex items-center gap-1 bg-white/5 hover:bg-white/10 px-2 py-1 rounded"
                >
                    <i className="fas fa-sync-alt"></i> Flip View
                </button>
            </div>

            {/* CONTENT AREA */}
            <div className="relative flex-grow overflow-hidden">
                
                {/* FRONT FACE (RADAR CHART) */}
                <div className={`absolute inset-0 transition-transform duration-500 ease-in-out flex flex-col min-h-0 ${isFlipped ? '-translate-x-full' : 'translate-x-0'}`}>
                    <div className="flex-grow relative p-4 min-h-0">
                        <canvas ref={combinedCtx} className="w-full h-full"></canvas>
                    </div>
                </div>

                {/* BACK FACE (DOUGHNUTS) */}
                <div className={`absolute inset-0 transition-transform duration-500 ease-in-out bg-black flex flex-col justify-end pb-4 pt-10 overflow-y-auto custom-scrollbar ${isFlipped ? 'translate-x-0' : 'translate-x-full'}`}>
                    
                    {!teamThresholds ? (
                        <div className="m-auto text-xs text-gray-600 uppercase tracking-widest italic font-bold">Awaiting Target Data...</div>
                    ) : (
                        <div className="flex-grow flex flex-row items-center justify-center gap-1 w-full min-w-0">
                            {['Light', 'Medium', 'Heavy'].map((cls, idx) => {
                                const current = stats?.summedMetrics?.[idx] || 0;
                                const { min, safe } = teamThresholds[cls];
                                
                                const innerProgress = min > 0 ? Math.min(1, current / min) : 0;
                                const outerProgress = (current > min && (safe - min) > 0) ? Math.min(1, (current - min) / (safe - min)) : 0;
                                
                                const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';
                                
                                // Matches the exact geometry of the main builder's thresholds chart
                                const rInner = 35;
                                const rOuter = 45;
                                const cInner = 2 * Math.PI * rInner;
                                const cOuter = 2 * Math.PI * rOuter;

                                return (
                                    <div key={cls} className="flex flex-col items-center justify-center min-w-0 flex-1">
                                        
                                        {/* Class Label */}
                                        <div className="text-[10px] font-black uppercase tracking-widest truncate text-white/70" style={{ color }}>
                                            Anti-{cls}
                                        </div>
                                        
                                        {/* Double-Ring Doughnut Area */}
                                        <div className="relative w-full max-w-[120px] aspect-square flex items-center justify-center my-2">
                                            <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90 drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                                                {/* Tracks (Dark empty backgrounds) */}
                                                <circle cx="60" cy="60" r={rInner} fill="transparent" stroke="#111" strokeWidth="10" />
                                                <circle cx="60" cy="60" r={rOuter} fill="transparent" stroke="#111" strokeWidth="10" />
                                                
                                                {/* Inner Fill (Progress to Min) */}
                                                <circle cx="60" cy="60" r={rInner} fill="transparent" stroke={color} strokeWidth="10" 
                                                    strokeDasharray={`${innerProgress * cInner} ${cInner}`} 
                                                    className="transition-[stroke-dasharray] duration-700 ease-out" />
                                                    
                                                {/* Outer Fill (Progress from Min to Safe) */}
                                                <circle cx="60" cy="60" r={rOuter} fill="transparent" stroke={color} strokeWidth="10" 
                                                    strokeDasharray={`${outerProgress * cOuter} ${cOuter}`} 
                                                    className="transition-[stroke-dasharray] duration-700 ease-out delay-100" />
                                            </svg>
                                            
                                            {/* Central Value */}
                                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-0.5">
                                                <span className="text-xl font-mono tabular-nums font-black text-white">
                                                    {current.toFixed(1)}
                                                </span>
                                            </div>
                                        </div>
                                        
                                        {/* Naked Threshold Benchmark Display */}
                                        <div className="flex flex-col items-center gap-0.5">
                                            <div className="flex items-center gap-2 text-[14px] font-mono tabular-nums tracking-widest">
                                                <span className="text-gray-500 uppercase font-black text-[10px]">Min:</span>
                                                <span className="text-yellow-500 font-bold">{min.toFixed(1)}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-[14px] font-mono tabular-nums tracking-widest">
                                                <span className="text-gray-500 uppercase font-black text-[10px]">Safe:</span>
                                                <span className="text-emerald-500 font-bold">{safe.toFixed(1)}</span>
                                            </div>
                                        </div>

                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

window.TeamCombinedPanel = TeamCombinedPanel;