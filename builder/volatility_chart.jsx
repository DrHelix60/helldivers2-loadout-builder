/**
 * volatility_chart.jsx
 * Visualises loadout Surge Power (X) and Danger (Y) using a 0-100% Quadrant Scatter Plot.
 * Defines 4 Tactical Playstyles: Hazardous, Indiscriminate, Stable, and Surgical.
 * Optimised: Removed redundant font import, memoized brackets/tooltip, fixed SVG transform units,
 * replaced font-mono with tabular-nums for Inter consistency.
 */

// Static bracket configs outside component to avoid re-creation
const SURGE_BRACKETS = [
    { max: 15, color: '#3b82f6', name: 'Minimal', desc: 'Low burst power. Struggles with enemy reinforcement calls; more support focused than assault focused. Minimal area saturation.' },
    { max: 30, color: '#22c55e', name: 'Measured', desc: 'Moderate burst power. Handles routine enemy reinforcement calls and can assault small bases. Limited area saturation.' },
    { max: 40, color: '#eab308', name: 'Above Average', desc: 'Strong burst power. Deals with regular enemy reinforcement calls and assaults small to medium bases consistently. Covers a modest area.' },
    { max: 50, color: '#f97316', name: 'Aggressive', desc: 'Very strong burst power. Efficiently clears heavier enemy reinforcement waves and assaults medium to large bases. Saturates a wide area.' },
    { max: 60, color: '#ef4444', name: 'Saturation', desc: 'Extreme burst power. Wipes out large bases and superbases with minimal effort. Saturates a large area of terrain.' },
    { max: Infinity, color: '#7f1d1d', name: 'Apocalyptic', desc: 'Overwhelming burst power. Instantly clears the heaviest enemy reinforcement waves and superbases, saturating hundreds of square metres of terrain with democracy.' }
];

const DANGER_BRACKETS = [
    { max: 15, color: '#3b82f6', name: 'Safe', desc: 'Near-zero friendly fire and self-damage risk.' },
    { max: 30, color: '#22c55e', name: 'Controlled', desc: 'Low friendly fire and self-damage risk. Slightly increased stim usage, negligible reinforcement loss, minimal effect on mission time. Little coordination required.' },
    { max: 40, color: '#eab308', name: 'Accidental', desc: 'Moderate friendly fire and self-damage risk. Increased stim usage and occasional reinforcement loss; mission time may lengthen. Some positioning awareness helps.' },
    { max: 50, color: '#f97316', name: 'Hazardous', desc: 'Significant friendly fire and self-damage risk. Expect much higher stim usage, regular reinforcement loss, longer mission times, and disruption. Careful positioning needed.' },
    { max: 60, color: '#ef4444', name: 'Volatile', desc: 'Severe friendly fire and self-damage risk. Heavily increased stim usage and major reinforcement depletion, noticeably extending mission time. Active hindrance to team coordination without discipline.' },
    { max: Infinity, color: '#7f1d1d', name: 'Catastrophic', desc: 'Maximum friendly fire and self-damage risk. Extreme stim usage and reinforcement depletion, significantly extending mission time. Demands extremely careful coordination, stratagem timing and positioning to stay viable.' }
];

const getBracket = (val, brackets) => brackets.find(b => val < b.max) || brackets[brackets.length - 1];

// Meaningful data ceiling: the top bracket begins ~60-70%, so the axis caps here rather than 100.
// THRESHOLD is the surge/danger value that separates "high" from "low" (raise it to make the quadrants unequal).
const THRESHOLD = 35;

window.VolatilityChart = React.memo(({ metrics }) => {
    if (!metrics) return null;

    const surge = metrics.playstyle.surge_power.pct || 0;
    const danger = metrics.playstyle.danger.pct || 0;
    // Axis caps at 70% normally; expands to 100% if either value exceeds 70 so the point stays on-chart.
    const MAX_SCALE = (surge > 70 || danger > 70) ? 100 : 70;
    const VOL_TICKS = Array.from({ length: Math.floor(MAX_SCALE / 10) + 1 }, (_, i) => i * 10);
    const posOf = (v) => (Math.max(0, Math.min(MAX_SCALE, v)) / MAX_SCALE) * 100; // data value -> SVG %
    const xPct = posOf(surge);
    const yPct = 100 - posOf(danger);
    const divX = posOf(THRESHOLD);   // vertical divider (surge threshold)
    const divY = 100 - divX;         // horizontal divider (danger threshold; y is inverted)

    const surgeData = React.useMemo(() => getBracket(surge, SURGE_BRACKETS), [surge]);
    const dangerData = React.useMemo(() => getBracket(danger, DANGER_BRACKETS), [danger]);

    const tooltipHtml = React.useMemo(() => `
        <div class="flex flex-col h-full w-full" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-bolt text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-medium text-yellow-500 uppercase text-[13px] tracking-widest leading-tight">Volatility Analysis</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Tactical Metrics</div>
                </div>
            </div>
            
            <div class="space-y-4 overflow-y-auto custom-scrollbar-minimal pr-1">
                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Surge Power</span>
                        <span class="text-[12px] text-white" style="font-variant-numeric: tabular-nums">${surge.toFixed(1)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">The burst output a loadout can put out in a short engagement. Higher means faster kills and stronger base assaults.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${surge}%; background-color: ${surgeData.color}"></div>
                    </div>
                    <div class="text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${surgeData.color}">${surgeData.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${surgeData.desc}</div>
                </div>

                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Danger</span>
                        <span class="text-[12px] text-white" style="font-variant-numeric: tabular-nums">${danger.toFixed(1)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">The risk a loadout poses to your own squad from friendly-fire, self-damage and area-effect overlap.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${danger}%; background-color: ${dangerData.color}"></div>
                    </div>
                    <div class="text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${dangerData.color}">${dangerData.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${dangerData.desc}</div>
                </div>

            </div>
        </div>
    `, [surge, danger, surgeData, dangerData]);

    return (
        <div 
            className="w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair overflow-hidden"
            style={{ fontFamily: "'Inter', sans-serif" }}
            onClick={() => { if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(tooltipHtml); }}
            onTouchStart={() => { if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(tooltipHtml); }}
            data-tooltip-html={tooltipHtml}
        >
            {/* Title */}
            <div className="absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 z-20 pointer-events-none">
                Volatility Metrics
            </div>

            {/* Bounding Box for SVG & Axes */}
            <div className="absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex min-h-0 min-w-0 pointer-events-none">
                
                {/* Y-Axis Labels */}
                <div className="absolute inset-y-10 left-0 w-10 pr-2 text-[8px] text-white/50 tabular-nums z-10">
                    {VOL_TICKS.map(val => (
                        <span key={`y-${val}`} className="absolute right-2 -translate-y-1/2" style={{ top: `${100 - posOf(val)}%` }}>{val}</span>
                    ))}
                </div>

                {/* Y-Axis Title */}
                <div className="absolute inset-y-10 left-0 flex items-center justify-center z-10 w-4">
                    <span className="transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase">
                        Danger (%)
                    </span>
                </div>

                {/* Main SVG Container */}
                <div className="relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0">
                    
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
                        
                        {/* Tinted Quadrant Backgrounds */}
                        <rect x="0" y="0" width={divX} height={divY} fill="rgba(239, 68, 68, 0.03)" />
                        <rect x={divX} y="0" width={100 - divX} height={divY} fill="rgba(249, 115, 22, 0.03)" />
                        <rect x="0" y={divY} width={divX} height={100 - divY} fill="rgba(34, 197, 94, 0.03)" />
                        <rect x={divX} y={divY} width={100 - divX} height={100 - divY} fill="rgba(59, 130, 246, 0.03)" />

                        {/* Grid Lines */}
                        {VOL_TICKS.map(val => { const gp = posOf(val); return (
                            <React.Fragment key={val}>
                                <line x1={gp} y1="0" x2={gp} y2="100" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
                                <line x1="0" y1={gp} x2="100" y2={gp} stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
                            </React.Fragment>
                        ); })}

                        {/* Mid-point crosshair */}
                        <line x1={divX} y1="0" x2={divX} y2="100" stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />
                        <line x1="0" y1={divY} x2="100" y2={divY} stroke="rgba(255,255,255,0.15)" strokeWidth="1" strokeDasharray="2 2" vectorEffect="non-scaling-stroke" />

                        {/* Drop lines to point — CSS transitions on SVG attributes */}
                        <line x1={xPct} y1="100" x2={xPct} y2={yPct} stroke={surgeData.color} strokeWidth="1.2" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" style={{ transition: 'x1 0.7s ease-out, x2 0.7s ease-out, y2 0.7s ease-out' }} />
                        <line x1="0" y1={yPct} x2={xPct} y2={yPct} stroke={dangerData.color} strokeWidth="1.2" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" style={{ transition: 'y1 0.7s ease-out, x2 0.7s ease-out, y2 0.7s ease-out' }} />
                    </svg>

                    {/* Cross Marker — HTML overlay with percentage positioning for smooth CSS transitions */}
                    <div 
                        className="absolute pointer-events-none z-10 transition-all duration-700 ease-out"
                        style={{ left: `${xPct}%`, top: `${yPct}%`, transform: 'translate(-50%, -50%)' }}
                    >
                        {/* Cross */}
                        <div className="relative w-3 h-3">
                            <div className="absolute top-1/2 left-0 w-full h-[2.5px] bg-white rounded-full -translate-y-1/2"></div>
                            <div className="absolute left-1/2 top-0 h-full w-[2.5px] bg-white rounded-full -translate-x-1/2"></div>
                        </div>
                    </div>

                    {/* Value Label — separate so it doesn't get squished by the cross centering */}
                    <div 
                        className="absolute pointer-events-none z-10 transition-all duration-700 ease-out"
                        style={{ left: `${xPct}%`, top: `${yPct}%`, transform: 'translate(-50%, calc(-100% - 8px))' }}
                    >
                        <div className="bg-black/85 rounded px-1.5 py-0.5 text-[9px] text-white whitespace-nowrap tabular-nums">
                            {surge.toFixed(0)}% S / {danger.toFixed(0)}% D
                        </div>
                    </div>

                    {/* Quadrant Labels — centred in each (possibly unequal) quadrant */}
                    <div className="absolute inset-0 opacity-80 pointer-events-none overflow-hidden">
                        <span className="absolute text-[9px] uppercase tracking-tighter text-[#ef4444] whitespace-nowrap" style={{ left: `${divX / 2}%`, top: `${divY / 2}%`, transform: 'translate(-50%,-50%) rotate(-12deg)' }}>Hazardous</span>
                        <span className="absolute text-[9px] uppercase tracking-tighter text-[#f97316] whitespace-nowrap" style={{ left: `${divX + (100 - divX) / 2}%`, top: `${divY / 2}%`, transform: 'translate(-50%,-50%) rotate(-12deg)' }}>Indiscriminate</span>
                        <span className="absolute text-[9px] uppercase tracking-tighter text-[#22c55e] whitespace-nowrap" style={{ left: `${divX / 2}%`, top: `${divY + (100 - divY) / 2}%`, transform: 'translate(-50%,-50%) rotate(-12deg)' }}>Stable</span>
                        <span className="absolute text-[9px] uppercase tracking-tighter text-[#3b82f6] whitespace-nowrap" style={{ left: `${divX + (100 - divX) / 2}%`, top: `${divY + (100 - divY) / 2}%`, transform: 'translate(-50%,-50%) rotate(-12deg)' }}>Surgical</span>
                    </div>

                    {/* X-Axis Labels */}
                    <div className="absolute top-full left-0 w-full text-[8px] text-white/50 tabular-nums h-4 mt-1">
                        {VOL_TICKS.map(val => (
                            <span key={`x-${val}`} className="absolute top-0 -translate-x-1/2" style={{ left: `${posOf(val)}%` }}>{val}</span>
                        ))}
                    </div>

                    {/* X-Axis Title */}
                    <div className="absolute top-full mt-5 left-0 w-full flex justify-center">
                        <span className="text-[8px] text-gray-500 tracking-widest uppercase">
                            Surge Power (%)
                        </span>
                    </div>

                </div>
            </div>
        </div>
    );
});