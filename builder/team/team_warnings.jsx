/**
 * team_warnings.jsx
 * Renders active team-level warnings derived from combined squad loadouts + stats.
 *
 * Receives pre-computed warning data from team_engine via team_view — no
 * calculation logic lives here.
 *
 * Props:
 *   warnings  {Array}   Array of { id, label, description, severity }
 *                       severity: 'critical' | 'warning' | 'info'
 */

window.TeamWarningsPanel = ({ warnings = [] }) => {
    const baseFont = { fontFamily: '"Inter", sans-serif' };

    // Severity styling
    const SEVERITY = {
        critical: { border: 'border-red-500/70',    text: 'text-red-400',    icon: 'fa-triangle-exclamation', bg: 'bg-red-500/10'    },
        warning:  { border: 'border-amber-500/70',  text: 'text-amber-400',  icon: 'fa-exclamation-circle',   bg: 'bg-amber-500/10'  },
        info:     { border: 'border-blue-500/50',   text: 'text-blue-400',   icon: 'fa-circle-info',          bg: 'bg-blue-500/10'   },
    };

    const getSeverityStyles = (sev) => SEVERITY[sev] || SEVERITY.warning;

    return (
        <div className="flex-1 panel-default !bg-black !p-0 border-white/5 flex flex-col min-h-0 overflow-hidden" style={baseFont}>

            {/* Header */}
            <div className="px-3 py-2 bg-slate-900/30 border-b border-white/5 shrink-0 flex items-center gap-2">
                <div className="w-1 h-4 bg-amber-500/70 shrink-0"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Team Warnings</span>
                {warnings.length > 0 && (
                    <span className="ml-auto text-[8px] font-black text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded-sm">
                        {warnings.length}
                    </span>
                )}
            </div>

            {/* Content */}
            <div className="flex-grow overflow-y-auto thin-scrollbar p-2 space-y-1.5">
                {warnings.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full pt-6 gap-1.5 text-center">
                        <i className="fas fa-circle-check text-slate-800 text-2xl"></i>
                        <p className="text-[8px] text-slate-700 uppercase tracking-widest">No active warnings</p>
                    </div>
                ) : warnings.map((w, wi) => {
                    const s = getSeverityStyles(w.severity);
                    return (
                        <div key={w.id || wi} className={`p-2 bg-slate-950/60 border-l-2 rounded-r-sm ${s.border}`}>
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <div className={`w-4 h-4 rounded-sm flex items-center justify-center shrink-0 ${s.bg}`}>
                                    <i className={`fas ${s.icon} text-[8px] ${s.text}`}></i>
                                </div>
                                <span className={`text-[9px] font-black uppercase tracking-wide ${s.text}`}>
                                    {w.label}
                                </span>
                            </div>
                            {w.description && (
                                <p className="text-[9px] text-slate-500 leading-snug pl-[22px]">
                                    {w.description}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};