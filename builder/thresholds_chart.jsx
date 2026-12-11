/**
 * thresholds_chart.jsx
 * Visualises loadout firepower against scenario min/safe thresholds 
 * using a 3-column double-ring concentric doughnut layout.
 * Tooltip: Explains threat scaling relative to NORMAL, Mult values, and linear penalty curve.
 * Performance: 60FPS number ticker via direct DOM manipulation, tabular-nums, throttled writes.
 */

window.ThresholdsChart = ({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction }) => {
    const isMobile = window.innerWidth < 768;
    const data = React.useMemo(() => window.CalcEngine.getThresholds(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction), [loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction]);

    // Pre-calculate target values
    const targetData = React.useMemo(() => {
        if (!data) return null;
        const classes = [
            { id: 'Light', color: '#eab308' }, // Yellow
            { id: 'Medium', color: '#f97316' }, // Orange
            { id: 'Heavy', color: '#ef4444' }   // Red
        ];

        const chartData = classes.map(cls => {
            const lVal = data.loadoutFP[cls.id]?.val || 0;
            const scale = window.T.divide(data.currentMetrics[cls.id], data.normalMetrics[cls.id], 'Scale').val;
            const caseMax = data.baselineAndMultipliers.allocations[cls.id].val; // this case's max FP for the class
            // MIN = this case's max FP for the class x its scale vs NORMAL; SAFE = a 1.25x buffer over it.
            const min = caseMax * scale;
            const safe = min * 1.25;
            // A class absent from this scenario (no enemies of it → min 0) can't penalise you;
            // give it a neutral 1.0x and exclude it from the average below.
            const present = min > 0;
            const penalty = !present ? 1.0 : (lVal <= min ? 0.5 : lVal >= safe ? 1.0 : 0.5 + (0.5 * ((lVal - min) / (safe - min))));

            const innerProgress = min > 0 ? Math.min(1, lVal / min) : 0;
            const outerProgress = (lVal > min && (safe - min) > 0) ? Math.min(1, (lVal - min) / (safe - min)) : 0;

            // --- ADVANCED SOLO/MAX ITEM MATH ---
            // 1. Calculate how much FP exactly one "perfect" item (5.0 vs all) contributes to this class
            const currClsVal = data.currentMetrics[cls.id].val;
            const currTotalVal = data.currentMetrics.Total.val;
            const maxItemContrib = currTotalVal > 0 ? 15.0 * (currClsVal / currTotalVal) : 0;
            
            // 2. Divide Min/Safe thresholds by one max item's contribution
            const maxedItemsMin = maxItemContrib > 0 ? min / maxItemContrib : 0;
            const maxedItemsSafe = maxItemContrib > 0 ? safe / maxItemContrib : 0;
            
            // 3. Scale back up to a 0-5 format to show what a single item would need base
            const soloMin = maxedItemsMin * 5.0;
            const soloSafe = maxedItemsSafe * 5.0;

            return {
                ...cls,
                lVal, caseMax, min, safe, penalty, present, innerProgress, outerProgress, scale,
                maxedItemsMin, soloMin, soloSafe
            };
        });

        // Average only over classes actually present in the scenario — absent classes
        // (no enemies of that type) carry no penalty and must not drag the average down.
        const presentClasses = chartData.filter(c => c.present);
        const avgPenalty = presentClasses.length
            ? presentClasses.reduce((acc, c) => acc + c.penalty, 0) / presentClasses.length
            : 1.0;

        return { chartData, avgPenalty };
    }, [data]);

    // Returns hex color — used by RAF to write style.color (avoids Tailwind JIT className thrash)
    const getPenaltyColor = (p) => {
        if (p >= 1.0) return '#10b981';
        if (p > 0.5) return '#f97316';
        return '#ef4444';
    };

    // --- NUMBER ANIMATION TICKER (Optimised via Refs instead of State) ---
    const valRefs = React.useRef({});
    const displayValsRef = React.useRef({
        avgPenalty: 1.0,
        Light_lVal: 0, Light_penalty: 1.0,
        Medium_lVal: 0, Medium_penalty: 1.0,
        Heavy_lVal: 0, Heavy_penalty: 1.0
    });

    React.useEffect(() => {
        if (!targetData) return;

        const targets = {
            avgPenalty: targetData.avgPenalty,
            Light_lVal: targetData.chartData[0].lVal, Light_penalty: targetData.chartData[0].penalty,
            Medium_lVal: targetData.chartData[1].lVal, Medium_penalty: targetData.chartData[1].penalty,
            Heavy_lVal: targetData.chartData[2].lVal, Heavy_penalty: targetData.chartData[2].penalty
        };

        // PERF: Early exit if values haven't actually changed to prevent redundant animation loops
        let needsAnimation = false;
        for (let key in targets) {
            if (Math.abs(targets[key] - displayValsRef.current[key]) > 0.01) {
                needsAnimation = true;
                break;
            }
        }
        if (!needsAnimation) return;

        let startTime = null;
        let startVals = { ...displayValsRef.current };
        
        const duration = isMobile ? 300 : 600; // Animation duration in ms
        let animationFrameId;

        const animate = (timestamp) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            
            // easeOutQuart for a fast start and smooth deceleration
            const easeOut = 1 - Math.pow(1 - progress, 4);

            const nextVals = {};
            for (let key in targets) {
                nextVals[key] = startVals[key] + (targets[key] - startVals[key]) * easeOut;
            }
            
            displayValsRef.current = nextVals;

            // Update DOM directly bypassing React reconciliation WITH THROTTLING
            const avgStr = nextVals.avgPenalty.toFixed(2) + 'x';
            if (valRefs.current.avgPenaltyText && valRefs.current.avgPenaltyText.textContent !== avgStr) {
                valRefs.current.avgPenaltyText.textContent = avgStr;
            }
            
            // PERF: Write style.color (1 CSS property) instead of className (triggers Tailwind JIT + full style recalc)
            if (valRefs.current.avgPenaltyContainer) {
                valRefs.current.avgPenaltyContainer.style.color = getPenaltyColor(nextVals.avgPenalty);
            }

            ['Light', 'Medium', 'Heavy'].forEach(id => {
                if (valRefs.current[`${id}_lVal`]) {
                    const lValStr = nextVals[`${id}_lVal`].toFixed(1);
                    if (valRefs.current[`${id}_lVal`].textContent !== lValStr) {
                        valRefs.current[`${id}_lVal`].textContent = lValStr;
                    }
                }
                if (valRefs.current[`${id}_penalty`]) {
                    const penStr = nextVals[`${id}_penalty`].toFixed(2) + 'x';
                    if (valRefs.current[`${id}_penalty`].textContent !== penStr) {
                        valRefs.current[`${id}_penalty`].textContent = penStr;
                    }
                    valRefs.current[`${id}_penalty`].style.color = getPenaltyColor(nextVals[`${id}_penalty`]);
                }
            });

            if (progress < 1) {
                animationFrameId = window.requestAnimationFrame(animate);
            }
        };

        animationFrameId = window.requestAnimationFrame(animate);
        return () => window.cancelAnimationFrame(animationFrameId);
    }, [targetData]);

    if (!data || !targetData) return <div className="h-full flex items-center justify-center text-white/5 italic text-[10px] uppercase tracking-widest bg-black">Awaiting Scenario Data...</div>;

    // Calculate total scenario scale relative to normal
    const overallScale = (data.currentMetrics?.Total?.val && data.normalMetrics?.Total?.val) 
        ? data.currentMetrics.Total.val / data.normalMetrics.Total.val 
        : 1.0;

    // --- TOOLTIP GENERATOR ---
    const tooltipHtml = `
        <style>
            @media (min-width: 768px) { #app-tooltip { max-width: 400px !important; width: 400px; } }
            .thresh-grid { display: grid; grid-template-columns: auto repeat(3, 1fr); gap: 4px 8px; font-size: 10px; }
            .thresh-grid .hdr { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #fff; border-bottom: 1px solid #1f2937; padding-bottom: 3px; }
            .thresh-grid .val { font-family: 'Inter', sans-serif; font-variant-numeric: tabular-nums; text-align: center; }
        </style>
        <div class="flex flex-col h-full w-full" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-balance-scale text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-medium text-yellow-500 uppercase text-[13px] tracking-widest leading-tight">Threat Scaling</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${selectedCaseName || 'NORMAL'} vs NORMAL</div>
                </div>
            </div>
            
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1">

                <p class="text-[10px] text-gray-400 leading-snug">Every scenario case is measured relative to <b class="text-white">NORMAL</b>. The <b>Mult</b> column shows how much harder each enemy class is compared to NORMAL — for example, a Mult of 1.60x for Light means 60% more light-class threat pressure in this case.</p>

                <div class="thresh-grid">
                    <div class="hdr">Class</div>
                    <div class="hdr" style="text-align:center">Mult</div>
                    <div class="hdr" style="text-align:center;color:#eab308">Min FP</div>
                    <div class="hdr" style="text-align:center;color:#10b981">Safe FP</div>
                    ${targetData?.chartData.map(c => `
                        <div class="font-bold tracking-wider" style="color: ${c.color}">${c.id}</div>
                        <div class="val ${c.scale > 1.05 ? 'text-red-400' : c.scale < 0.95 ? 'text-emerald-400' : 'text-gray-400'}">${c.scale.toFixed(2)}x</div>
                        <div class="val text-yellow-500">${c.min.toFixed(1)}</div>
                        <div class="val text-emerald-500">${c.safe.toFixed(1)}</div>
                    `).join('')}
                </div>
                
                <div class="bg-white/5 rounded p-2 border border-white/5 text-[10px] text-gray-400 leading-snug space-y-1.5">
                    <p><b class="text-white">Mult</b> — how this class's threat compares to NORMAL; the Min/Safe thresholds are scaled by it. Above 1.0 = more dangerous enemies of that class (higher bar), below 1.0 = fewer or weaker.</p>
                    <p><b class="text-yellow-500">Min FP</b> — the class's max FP for this case (every item maxed vs its enemies), multiplied by its Mult vs NORMAL.</p>
                    <p><b class="text-emerald-500">Safe FP</b> — a <b>1.25x</b> buffer over Min, giving margin for missed shots or overlapping threats.</p>
                </div>

                <div class="border-t border-gray-800 pt-2 space-y-1.5">
                    <p class="text-[10px] text-gray-400 leading-snug"><b class="text-white">Penalties:</b> If your firepower falls below Min, a penalty scales linearly from 1.0x down to 0.5x. At or below Min the penalty floors at 0.5x. At or above Safe, the penalty is 1.0x (no penalty). This penalty is averaged across all three classes and applied to your total firepower score.</p>
                    ${selectedCaseName && selectedCaseName.toUpperCase() !== 'NORMAL' ? `
                        <p class="text-[10px] text-yellow-600/80 italic leading-snug pt-1.5 border-t border-gray-800/50">
                            <b>${selectedCaseName}</b> scales to approximately 
                            <b style="color:${targetData.chartData[0].color}">${targetData.chartData[0].scale.toFixed(2)}x</b> Light, 
                            <b style="color:${targetData.chartData[1].color}">${targetData.chartData[1].scale.toFixed(2)}x</b> Medium, and 
                            <b style="color:${targetData.chartData[2].color}">${targetData.chartData[2].scale.toFixed(2)}x</b> Heavy 
                            threat vs NORMAL — on average <b>${overallScale.toFixed(2)}x</b> total threat mass. Each class's Min is its max FP scaled by that Mult; Safe is 1.25x Min.
                        </p>
                    ` : `
                        <p class="text-[10px] text-gray-500 italic leading-snug pt-1.5 border-t border-gray-800/50">
                            NORMAL is the baseline scenario. Select a different case to see how threat pressure scales per class.
                        </p>
                    `}
                </div>
            </div>
        </div>
    `;

    return (
        <div 
            className="w-full h-full p-4 bg-black flex flex-col relative group/chart min-w-0 cursor-crosshair font-sans"
            style={{ fontFamily: "'Inter', sans-serif" }}
            data-tooltip-html={tooltipHtml}
            onClick={(e) => {
                e.stopPropagation();
                if (window.innerWidth < 768 && window.setMobileTooltip) {
                    window.setMobileTooltip(tooltipHtml);
                }
            }}
            onTouchStart={(e) => {
                e.stopPropagation();
                if (window.innerWidth < 768 && window.setMobileTooltip) {
                    window.setMobileTooltip(tooltipHtml);
                }
            }}
        >
            
            {/* Title & Average Penalty */}
            <div className="absolute top-3 left-3 flex flex-col z-10 pointer-events-none">
                <span className="text-[10px] uppercase tracking-widest text-white/50 font-sans">
                    Firepower Thresholds
                </span>
                <div 
                    ref={el => valRefs.current.avgPenaltyContainer = el}
                    className="text-[11px] tabular-nums font-black mt-0.5 flex items-center gap-1"
                    style={{ color: getPenaltyColor(displayValsRef.current.avgPenalty) }}
                >
                    <span>AVG PENALTY:</span>
                    <span ref={el => valRefs.current.avgPenaltyText = el}>{displayValsRef.current.avgPenalty.toFixed(2)}x</span>
                </div>
            </div>
            
            <div className="flex-grow flex flex-col justify-end w-full h-full pt-10 pb-1 min-w-0 pointer-events-none">
                {/* Top Section: Doughnut Grid Container */}
                <div className="flex-grow flex flex-row items-center justify-center gap-1 w-full min-w-0">
                    {targetData.chartData.map(c => {
                        // Ring geometry perfectly touching: 45 - 5 = 40 (Outer Inner Edge). 35 + 5 = 40 (Inner Outer Edge)
                        const rInner = 35;
                        const rOuter = 45;
                        const cInner = 2 * Math.PI * rInner;
                        const cOuter = 2 * Math.PI * rOuter;

                        return (
                            <div key={c.id} className="flex flex-col items-center justify-center min-w-0 flex-1">
                                
                                {/* Class Label */}
                                <div className="text-[10px] font-black uppercase tracking-widest text-white/70 truncate" style={{ color: c.color }}>
                                    Anti-{c.id}
                                </div>
                                
                                {/* Double-Ring Doughnut Area - Automatically scales its visual size so it never breaks the grid */}
                                <div className="relative w-full max-w-[120px] aspect-square flex items-center justify-center my-2">
                                    <svg viewBox="0 0 120 120" className={`w-full h-full transform -rotate-90 ${isMobile ? '' : 'drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]'}`}>
                                        {/* Tracks (Dark empty backgrounds) */}
                                        <circle cx="60" cy="60" r={rInner} fill="transparent" stroke="#111" strokeWidth="10" />
                                        <circle cx="60" cy="60" r={rOuter} fill="transparent" stroke="#111" strokeWidth="10" />
                                        
                                        {/* Inner Fill (Progress to Min) */}
                                        <circle cx="60" cy="60" r={rInner} fill="transparent" stroke={c.color} strokeWidth="10" 
                                            strokeDasharray={`${c.innerProgress * cInner} ${cInner}`} 
                                            style={{ transition: isMobile ? 'stroke-dasharray 0.3s ease-out' : 'stroke-dasharray 0.7s ease-out' }} />
                                            
                                        {/* Outer Fill (Progress from Min to Safe) */}
                                        <circle cx="60" cy="60" r={rOuter} fill="transparent" stroke={c.color} strokeWidth="10" 
                                            strokeDasharray={`${c.outerProgress * cOuter} ${cOuter}`} 
                                            style={{ transition: isMobile ? 'stroke-dasharray 0.3s ease-out' : 'stroke-dasharray 0.7s ease-out 0.1s' }} />
                                    </svg>
                                    
                                    {/* Central Value */}
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none mt-0.5">
                                        <span ref={el => valRefs.current[`${c.id}_lVal`] = el} className="text-xl tabular-nums font-black text-white">
                                            {displayValsRef.current[`${c.id}_lVal`].toFixed(1)}
                                        </span>
                                    </div>
                                </div>
                                
                                {/* Naked Threshold Benchmark Display */}
                                <div className="flex flex-col items-center gap-0.5">
                                    <div className="flex items-center gap-2 text-[14px] tabular-nums tracking-widest">
                                        <span className="text-gray-500 uppercase font-black text-[10px]">Min:</span>
                                        <span className="text-yellow-500 font-bold">{c.min.toFixed(1)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-[14px] tabular-nums tracking-widest">
                                        <span className="text-gray-500 uppercase font-black text-[10px]">Safe:</span>
                                        <span className="text-emerald-500 font-bold">{c.safe.toFixed(1)}</span>
                                    </div>
                                </div>

                            </div>
                        );
                    })}
                </div>

                {/* Bottom Section: Consolidated Penalties Row */}
                <div className="w-full flex flex-col shrink-0 border-t border-white/5 pt-1.5 mt-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-white/50 text-center mb-1">
                        Penalties
                    </span>
                    <div className="flex flex-row items-center justify-center gap-1 w-full">
                        {targetData.chartData.map(c => (
                            <div 
                                key={c.id} 
                                ref={el => valRefs.current[`${c.id}_penalty`] = el}
                                className="flex-1 text-center tabular-nums font-bold text-[14px]"
                                style={{ color: getPenaltyColor(displayValsRef.current[`${c.id}_penalty`]) }}
                            >
                                {displayValsRef.current[`${c.id}_penalty`].toFixed(2)}x
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </div>
    );
};