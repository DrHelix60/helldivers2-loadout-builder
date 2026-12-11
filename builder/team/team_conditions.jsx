/**
 * team_conditions.jsx
 * Renders active team-level conditions derived from the combined squad loadouts.
 *
 * Receives pre-computed condition data from team_engine via team_view — no
 * calculation logic lives here.
 *
 * Props:
 *   conditions  {Array}   Array of { id, label, description, icon, color, modifier }
 */

window.TeamConditionsPanel = ({ conditions = [] }) => {
    const baseFont = { fontFamily: '"Inter", sans-serif' };

    // Icon map — extend as new conditions are added
    const CONDITION_ICONS = {
        shielded:        'fa-shield-alt',
        fire_support:    'fa-fire',
        coordinated:     'fa-crosshairs',
        reinforced:      'fa-shield',
        overloaded:      'fa-bolt',
        default:         'fa-circle-check',
    };

    // Accent colour map
    const CONDITION_COLORS = {
        shielded:     { border: 'border-cyan-500/60',  text: 'text-cyan-400',  bg: 'bg-cyan-500/10'  },
        fire_support: { border: 'border-orange-500/60',text: 'text-orange-400',bg: 'bg-orange-500/10' },
        default:      { border: 'border-slate-600/60', text: 'text-slate-400', bg: 'bg-slate-500/10'  },
    };

    const getIcon   = (id) => CONDITION_ICONS[id]  || CONDITION_ICONS.default;
    const getColors = (id) => CONDITION_COLORS[id] || CONDITION_COLORS.default;

    return (
        <div className="flex-1 panel-default !bg-black !p-0 border-white/5 flex flex-col min-h-0 overflow-hidden" style={baseFont}>

            {/* Header */}
            <div className="px-3 py-2 bg-slate-900/30 border-b border-white/5 shrink-0 flex items-center gap-2">
                <div className="w-1 h-4 bg-cyan-500/70 shrink-0"></div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white">Team Conditions</span>
                {conditions.length > 0 && (
                    <span className="ml-auto text-[8px] font-black text-cyan-400 bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 rounded-sm">
                        {conditions.length}
                    </span>
                )}
            </div>

            {/* Content */}
            <div className="flex-grow overflow-y-auto thin-scrollbar p-2 space-y-1.5">
                {conditions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full pt-6 gap-1.5 text-center">
                        <i className="fas fa-shield-halved text-slate-800 text-2xl"></i>
                        <p className="text-[8px] text-slate-700 uppercase tracking-widest">No active conditions</p>
                    </div>
                ) : conditions.map((cond) => {
                    const colors = getColors(cond.id);
                    const icon   = getIcon(cond.id);
                    return (
                        <div key={cond.id} className={`p-2 bg-slate-950/60 border-l-2 rounded-r-sm ${colors.border}`}>
                            {/* Label row with icon */}
                            <div className="flex items-center gap-1.5 mb-0.5">
                                <div className={`w-4 h-4 rounded-sm flex items-center justify-center shrink-0 ${colors.bg}`}>
                                    <i className={`fas ${icon} text-[8px] ${colors.text}`}></i>
                                </div>
                                <span className={`text-[9px] font-black uppercase tracking-wide ${colors.text}`}>
                                    {cond.label}
                                </span>
                                {cond.modifier && (
                                    <span className="ml-auto text-[8px] font-mono text-slate-500 shrink-0">
                                        {cond.modifier}
                                    </span>
                                )}
                            </div>
                            {/* Description */}
                            {cond.description && (
                                <p className="text-[9px] text-slate-500 leading-snug pl-[22px]">
                                    {cond.description}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};