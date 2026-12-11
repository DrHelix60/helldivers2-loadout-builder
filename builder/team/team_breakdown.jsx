/**
 * team_breakdown.jsx
 * Extracted Team Breakdown panel showing squad contribution metrics.
 * Fixes: Added a bulletproof `getVal` helper to prevent NaN widths and disappearing bars on faction switch.
 */

const TeamBreakdown = ({ isTeamMode, teamStats }) => {
    // Maps index to explicit keys as an ultimate fallback
    const DATA_KEYS = ['light', 'medium', 'heavy', 'survival', 'utility', 'control', 'tactical'];
    const LABELS = ['AL','AM','AH','SURV','UTIL','CTRL','TAC'];

    // Bulletproof extraction: checks arrays and objects, guarantees a valid number return
    const getVal = (c, i) => {
        if (!c) return 0;
        if (c.metrics && c.metrics[i] !== undefined) return Number(c.metrics[i]) || 0;
        if (c.data && c.data[i] !== undefined) return Number(c.data[i]) || 0;
        if (c[DATA_KEYS[i]] !== undefined) return Number(c[DATA_KEYS[i]]) || 0;
        return 0;
    };

    return (
        <div className={`absolute inset-0 transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'} flex flex-col`}>
            <div className="p-2 border-b border-white/5 shrink-0 flex justify-between items-center">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500">Team Breakdown</span>
            </div>
            <div className="flex-grow overflow-y-auto thin-scrollbar p-2 space-y-3">
                {teamStats && teamStats.summedMetrics ? (
                    LABELS.map((label, idx) => {
                        const boostedTotal = teamStats.summedMetrics[idx] || 0;
                        
                        // Calculate raw total mathematically safely
                        const rawTotal = (teamStats.contributionData || []).reduce((acc, c) => acc + getVal(c, idx), 0);

                        return (
                            <div key={label} className="space-y-1">
                                <div className="flex justify-between items-end">
                                    <span className="text-[9px] font-black text-slate-600 uppercase">{label}</span>
                                    <span className="font-mono text-[10px] text-white">{boostedTotal.toFixed(1)}</span>
                                </div>
                                <div className="h-4 bg-slate-900 rounded-[3px] overflow-hidden flex gap-[1px]">
                                    {teamStats.contributionData && teamStats.contributionData.map((c, ci) => {
                                        const val = getVal(c, idx);
                                        
                                        // Ignore empty contributions to prevent rendering 0px divs
                                        if (val <= 0 || rawTotal <= 0) return null;
                                        
                                        // Guaranteed valid percentage
                                        const pct = (val / rawTotal) * 100;
                                        
                                        return (
                                            <div 
                                                key={ci} 
                                                style={{ width: `${pct}%`, backgroundColor: c.color }} 
                                                className="h-full relative flex items-center justify-center group/bar transition-all duration-500 ease-out"
                                                title={`${c.name || 'Loadout'}: ${pct.toFixed(0)}%`}
                                            >
                                                {pct >= 6 && (
                                                    <span className="text-[9px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] leading-none tracking-tight">
                                                        {pct.toFixed(0)}%
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <p className="text-[9px] text-slate-700 uppercase tracking-widest text-center pt-6">No squad data</p>
                )}
            </div>
        </div>
    );
};

window.TeamBreakdown = TeamBreakdown;