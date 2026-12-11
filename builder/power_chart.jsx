/**
 * power_chart.jsx
 * Interactive Vertical Stacked Bar chart visualising Total Power (Firepower vs Support).
 * Updated: Enforced strict layout boundaries (`shrink-0 flex-none`) on the bar container 
 * to completely eliminate layout-jitter/flickering on hover. Swept all font-mono classes to Inter.
 * Performance Update: Added `tabular-nums` to stop text-width layout thrashing during animation, 
 * implemented strict DOM write-throttling, and optimized CSS transitions.
 */

window.PowerMetricsChart = ({ metrics }) => {
    const [hoverState, setHoverState] = React.useState('none'); // 'none', 'fp', 'supp'

    const targetFp = metrics.totalFirepower.val || 0;
    const targetSupp = metrics.totalSupport.val || 0;
    const targetTotal = metrics.totalPower.val || 0;

    // --- NUMBER ANIMATION TICKER (Optimised via Refs instead of State) ---
    const valRefs = React.useRef({});
    const displayValsRef = React.useRef({
        fp: targetFp,
        supp: targetSupp,
        total: targetTotal
    });

    // Sync hover state to a ref so the animation frame can read it without triggering re-renders
    const hoverStateRef = React.useRef(hoverState);
    React.useEffect(() => {
        hoverStateRef.current = hoverState;
    }, [hoverState]);

    React.useEffect(() => {
        // PERF: Early exit if values haven't actually changed to prevent redundant animation loops
        if (
            Math.abs(targetFp - displayValsRef.current.fp) < 0.01 &&
            Math.abs(targetSupp - displayValsRef.current.supp) < 0.01 &&
            Math.abs(targetTotal - displayValsRef.current.total) < 0.01
        ) {
            return;
        }

        let startTime = null;
        let startVals = { ...displayValsRef.current };
        const duration = 600; // Animation duration in ms
        let animationFrameId;

        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            
            // easeOutQuart for a fast start and smooth deceleration
            const easeOut = 1 - Math.pow(1 - progress, 4);

            const nextVals = {
                fp: startVals.fp + (targetFp - startVals.fp) * easeOut,
                supp: startVals.supp + (targetSupp - startVals.supp) * easeOut,
                total: startVals.total + (targetTotal - startVals.total) * easeOut
            };

            displayValsRef.current = nextVals;

            const fpStr = nextVals.fp.toFixed(1);
            const suppStr = nextVals.supp.toFixed(1);
            const totalStr = nextVals.total.toFixed(1);

            // PERF: Only update DOM if the string actually changes to prevent micro-reflows
            if (valRefs.current.fpText && targetFp > 0) {
                if (valRefs.current.fpText.textContent !== fpStr) valRefs.current.fpText.textContent = fpStr;
            }
            if (valRefs.current.suppText && targetSupp > 0) {
                if (valRefs.current.suppText.textContent !== suppStr) valRefs.current.suppText.textContent = suppStr;
            }

            if (valRefs.current.centerText) {
                let centerStr = totalStr;
                if (hoverStateRef.current === 'fp') {
                    centerStr = `${fpStr} / ${totalStr}`;
                } else if (hoverStateRef.current === 'supp') {
                    centerStr = `${suppStr} / ${totalStr}`;
                }
                
                if (valRefs.current.centerText.textContent !== centerStr) {
                    valRefs.current.centerText.textContent = centerStr;
                }
            }

            if (progress < 1) {
                animationFrameId = window.requestAnimationFrame(animate);
            }
        };

        animationFrameId = window.requestAnimationFrame(animate);
        return () => window.cancelAnimationFrame(animationFrameId);
    }, [targetFp, targetSupp, targetTotal]);

    // Dynamic Y-Axis Scaling (Base 80, expands in steps of 10) based on actual target to maintain stable layout
    const maxY = Math.max(80, Math.ceil(targetTotal / 10) * 10);
    const totalHeightPct = maxY > 0 ? (targetTotal / maxY) * 100 : 0;
    
    // Internal ratios for the stacked segments using target values
    const pct_fp = targetTotal > 0 ? (targetFp / targetTotal) * 100 : 0;
    const pct_supp = targetTotal > 0 ? (targetSupp / targetTotal) * 100 : 0;

    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);

    // Define Sub-slices mapped back to the logic engine outputs
    const rawFpSegments = [
        { id: 'Light', val: metrics.totals.Light.val, exactColor: '#eab308' }, // Yellow
        { id: 'Medium', val: metrics.totals.Medium.val, exactColor: '#f97316' }, // Orange
        { id: 'Heavy', val: metrics.totals.Heavy.val, exactColor: '#ef4444' }  // Red
    ];
    
    // Apply Penalty Ratio scaling to FP segments so they visibly fit inside the penalized FP total
    const rawFpTotal = rawFpSegments.reduce((sum, seg) => sum + seg.val, 0);
    const penaltyRatio = rawFpTotal > 0 ? (targetFp / rawFpTotal) : 1;
    const lostFp = Math.max(0, rawFpTotal - targetFp);
    const fpSegments = rawFpSegments.map(seg => ({ ...seg, val: seg.val * penaltyRatio }));
    
    const suppSegments = [
        { id: 'Surv', val: metrics.extraTotals.survival.val, exactColor: '#22c55e' }, // Green
        { id: 'Util', val: metrics.extraTotals.utility.val, exactColor: '#3b82f6' }, // Blue
        { id: 'Ctrl', val: metrics.extraTotals.control.val, exactColor: '#ec4899' }, // Pink
        { id: 'Tact', val: metrics.extraTotals.tactical.val, exactColor: '#a855f7' }  // Purple
    ];

    // Dynamic Central Text Control using the cached ref values (to avoid jumping on hover re-renders)
    let centerLine1 = displayValsRef.current.total.toFixed(1);
    let centerLine2 = "TOTAL POWER";
    let sizeClass = "text-6xl text-white";

    if (hoverState === 'fp') {
        centerLine1 = `${displayValsRef.current.fp.toFixed(1)} / ${displayValsRef.current.total.toFixed(1)}`;
        centerLine2 = "FIREPOWER / TOTAL POWER";
        sizeClass = "text-4xl text-red-500";
    } else if (hoverState === 'supp') {
        centerLine1 = `${displayValsRef.current.supp.toFixed(1)} / ${displayValsRef.current.total.toFixed(1)}`;
        centerLine2 = "SUPPORT / TOTAL POWER";
        sizeClass = "text-4xl text-sky-400";
    }

    // --- TOOLTIP GENERATOR ---
    const _ip = (metrics.interp) || { classes: {}, tactical: {} };
    const CLS_C = { Light:'#eab308', Medium:'#f97316', Heavy:'#ef4444' };

    // Per-class "% above min" — big coloured lines. Non-judgemental (never "weak").
    const classLines = ['Light','Medium','Heavy'].map(cls => {
        const ci = _ip.classes[cls]; if (!ci) return '';
        const cc = CLS_C[cls];
        const overMin = ci.min > 0 ? Math.round((ci.value/ci.min - 1) * 100) : (ci.value>0?100:0);
        const txt = overMin >= 0 ? `+${overMin}% above min` : `${Math.abs(overMin)}% below min`;
        // green >= safe · yellow within min–safe · red below min
        const tc = ci.status === 'safe' ? '#22c55e' : (ci.status === 'min' ? '#eab308' : '#ef4444');
        return `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:2px 0">
            <span style="font-size:12px;color:${cc};text-transform:uppercase;letter-spacing:.06em;font-weight:700">${cls}</span>
            <span style="font-size:13px;font-weight:800;color:${tc};font-variant-numeric:tabular-nums">${txt}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:#6b7280;font-variant-numeric:tabular-nums;margin-top:-2px">
            <span>your ${ci.value.toFixed(1)}</span><span>min ${ci.min.toFixed(1)} · safe ${ci.safe.toFixed(1)}</span>
        </div>`;
    }).join('');

    const tacPct = (_ip.tactical && _ip.tactical.pct != null) ? Math.round(_ip.tactical.pct) : null;

    const powerTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 300px !important; width: 300px; } }</style>
        <div style="width:100%;box-sizing:border-box;overflow:hidden;font-family:'Inter',sans-serif;font-weight:400">
            <div style="display:flex;align-items:center;gap:8px;border-bottom:1px solid #1f2937;padding-bottom:6px;margin-bottom:8px">
                <i class="fas fa-bolt" style="color:#eab308;font-size:15px"></i>
                <div style="font-size:13px;color:#eab308;text-transform:uppercase;letter-spacing:.15em;font-weight:600">Total Power</div>
                <div style="margin-left:auto;font-size:20px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums">${targetTotal.toFixed(1)}</div>
            </div>

            <div style="font-size:11px;color:#cbd5e1;line-height:1.7">
                <div style="display:flex;justify-content:space-between"><span>Firepower <span style="color:#6b7280">(Light + Med + Heavy)</span></span><span style="color:#f87171;font-weight:700;font-variant-numeric:tabular-nums">${targetFp.toFixed(1)}</span></div>
                <div style="display:flex;justify-content:space-between"><span>Support <span style="color:#6b7280">(Surv + Util + Ctrl + Tact)</span></span><span style="color:#38bdf8;font-weight:700;font-variant-numeric:tabular-nums">${targetSupp.toFixed(1)}</span></div>
            </div>

            ${tacPct!=null ? `<div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px;display:flex;justify-content:space-between;align-items:baseline">
                <span style="font-size:12px;color:#a855f7;text-transform:uppercase;letter-spacing:.06em;font-weight:700">Tactical</span>
                <span style="font-size:13px;font-weight:800;color:${tacPct>=66?'#22c55e':tacPct>=33?'#eab308':'#60a5fa'};font-variant-numeric:tabular-nums">${tacPct}% objective clearing</span>
            </div>` : ''}

            <div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Scenario penalty</div>
                <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:#9ca3af">Modifier applied</span><span style="color:${penaltyRatio < 1 ? '#fb923c':'#22c55e'};font-variant-numeric:tabular-nums">${penaltyRatio.toFixed(2)}×</span></div>
                <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:#9ca3af">Firepower lost</span><span style="color:#f87171;font-variant-numeric:tabular-nums">-${lostFp.toFixed(1)}</span></div>
            </div>

            <div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px">
                <p style="font-size:9px;color:#9ca3af;line-height:1.5;margin:0"><b style="color:#cbd5e1">Total Power = Firepower + Support.</b> Firepower is your Light, Medium and Heavy anti-enemy scores; Support is Survival, Utility, Control and Tactical. Aim to reach the recommended minimum in the classes you'll face — there's no single "good" number, and skill and teamwork aren't modelled.</p>
            </div>
        </div>
    `;

    return (
        <div className="w-full h-full relative flex flex-row items-center justify-between bg-black p-4 group/chart pt-10 pb-8 font-sans" style={{ fontFamily: "'Inter', sans-serif" }}>
            
            {/* Title */}
            <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 z-10 pointer-events-none">
                Power
            </div>

            {/* LEFT AREA: Vertical Stacked Bar (shrink-0 flex-none prevents the layout jitter) */}
            <div className="relative h-full w-28 shrink-0 flex-none ml-6 flex items-end justify-center pb-4">
                
                {/* Background Y-Axis Grid & Labels */}
                <div className="absolute top-0 bottom-4 left-0 w-full pointer-events-none z-0">
                    {ticks.map(tick => (
                        <div key={tick} className="absolute w-full border-t border-white/10" style={{ bottom: `${(tick / maxY) * 100}%` }}>
                            <span className="absolute -left-6 transform -translate-y-1/2 text-[9px] text-white/30 font-sans">
                                {tick}
                            </span>
                        </div>
                    ))}
                </div>

                {/* Actual Sizing Container for the Bar */}
                <div 
                    className="relative w-14 flex flex-col-reverse rounded bg-[#111] shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden ring-1 ring-white/5 transition-all duration-700 ease-out z-10"
                    style={{ height: `${totalHeightPct}%` }}
                    onMouseLeave={() => setHoverState('none')}
                >
                    
                    {/* Firepower Section (Bottom) */}
                    <div 
                        className="w-full relative flex flex-col-reverse transition-[height] duration-500 ease-out cursor-crosshair"
                        style={{ height: `${pct_fp}%` }}
                        onMouseEnter={() => setHoverState('fp')}
                    >
                        {/* Base Solid Overlay */}
                        <div className={`absolute inset-0 bg-[#991b1b] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hoverState === 'fp' ? 'opacity-0' : 'opacity-100'} ${hoverState === 'supp' ? 'brightness-50 opacity-60' : ''}`}>
                            <span ref={el => valRefs.current.fpText = el} className={`text-[12px] tabular-nums font-sans font-bold text-white drop-shadow-md transition-opacity duration-300 ${hoverState === 'none' ? 'opacity-100' : 'opacity-0'}`}>
                                {targetFp > 0 ? displayValsRef.current.fp.toFixed(1) : ''}
                            </span>
                        </div>
                        
                        {/* Stacked Sub-Slices */}
                        <div className={`absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hoverState === 'fp' ? 'opacity-100' : 'opacity-0'}`}>
                            {fpSegments.map((seg, i) => {
                                const hPct = targetFp > 0 ? (seg.val / targetFp) * 100 : 0;
                                return (
                                    <div 
                                        key={i} 
                                        className="w-full relative border-t border-black/30 first:border-t-0 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden" 
                                        style={{ height: `${hPct}%`, backgroundColor: seg.exactColor }}
                                        title={`${seg.id}: ${seg.val.toFixed(1)}`}
                                    >
                                        {hPct > 10 && <span className="text-[10px] tabular-nums font-sans text-white font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none">{seg.val.toFixed(1)}</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Support Section (Top) */}
                    <div 
                        className="w-full relative flex flex-col-reverse transition-[height] duration-500 ease-out cursor-crosshair"
                        style={{ height: `${pct_supp}%` }}
                        onMouseEnter={() => setHoverState('supp')}
                    >
                        {/* Base Solid Overlay */}
                        <div className={`absolute inset-0 bg-[#38bdf8] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hoverState === 'supp' ? 'opacity-0' : 'opacity-100'} ${hoverState === 'fp' ? 'brightness-50 opacity-60' : ''}`}>
                            <span ref={el => valRefs.current.suppText = el} className={`text-[12px] tabular-nums font-sans font-bold text-white drop-shadow-md transition-opacity duration-300 ${hoverState === 'none' ? 'opacity-100' : 'opacity-0'}`}>
                                {targetSupp > 0 ? displayValsRef.current.supp.toFixed(1) : ''}
                            </span>
                        </div>

                        {/* Stacked Sub-Slices */}
                        <div className={`absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hoverState === 'supp' ? 'opacity-100' : 'opacity-0'}`}>
                            {suppSegments.map((seg, i) => {
                                const hPct = targetSupp > 0 ? (seg.val / targetSupp) * 100 : 0;
                                return (
                                    <div 
                                        key={i} 
                                        className="w-full relative border-t border-black/30 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden" 
                                        style={{ height: `${hPct}%`, backgroundColor: seg.exactColor }}
                                        title={`${seg.id}: ${seg.val.toFixed(1)}`}
                                    >
                                        {hPct > 10 && <span className="text-[10px] tabular-nums font-sans text-white font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none">{seg.val.toFixed(1)}</span>}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                </div>
            </div>

            {/* RIGHT AREA: Central Typography Display (min-w-0 prevents flex blowout) */}
            <div 
                className="flex-grow flex flex-col items-center justify-center h-full transition-all duration-300 cursor-help min-w-0"
                data-tooltip-html={powerTooltipHtml}
                onClick={(e) => {
                    e.stopPropagation();
                    if (window.innerWidth < 768 && window.setMobileTooltip) {
                        window.setMobileTooltip(powerTooltipHtml);
                    }
                }}
                onTouchStart={(e) => {
                    e.stopPropagation();
                    if (window.innerWidth < 768 && window.setMobileTooltip) {
                        window.setMobileTooltip(powerTooltipHtml);
                    }
                }}
            >
                <div ref={el => valRefs.current.centerText = el} className={`font-sans tabular-nums transition-all duration-300 tracking-tighter drop-shadow-md text-center ${sizeClass}`}>
                    {centerLine1}
                </div>
                <div className="text-[10px] font-sans uppercase tracking-[0.3em] text-white/40 mt-1 transition-all duration-300 text-center max-w-[150px] leading-relaxed">
                    {centerLine2}
                </div>
            </div>
            
            {/* Dynamic Legend / Base Legend */}
            <div className="absolute bottom-3 left-0 w-full flex justify-center gap-5 transition-opacity duration-300 pointer-events-none">
                {hoverState === 'none' && (
                    <>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#991b1b]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Firepower</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#38bdf8]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Support</span></div>
                    </>
                )}
                {hoverState === 'fp' && (
                    <>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#eab308]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Light</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#f97316]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Medium</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#ef4444]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Heavy</span></div>
                    </>
                )}
                {hoverState === 'supp' && (
                    <>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#22c55e]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Surv</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#3b82f6]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Team</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#ec4899]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">CC</span></div>
                        <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-[#a855f7]"></div><span className="text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest">Tact</span></div>
                    </>
                )}
            </div>
        </div>
    );
};