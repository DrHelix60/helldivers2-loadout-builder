/**
 * sustain_chart.jsx
 * Visualises Limited Use, Ammo Economy, and Handling factors, along with their 
 * combined Sustain Multiplier.
 * Updated: Deeply integrated with ConditionEngine to dynamically detect active 
 * loadout synergies (e.g. Supply Pack, Peak Physique) and adjust the specific 
 * sustain factors BEFORE calculating the final multiplier and rendering the chart.
 */

window.SustainChart = ({ loadout, dbData, faction }) => {
    const [isDetailedView, setIsDetailedView] = React.useState(false);
    const [hoveredEntity, setHoveredEntity] = React.useState(null);

    // --- 1. METRIC DEFINITIONS & DESCRIPTIONS ---
    const METRICS = [
        { 
            key: 'limited_use', 
            name: 'Limited Use', 
            color: '#f59e0b', // Amber
            icon: 'fa-hourglass-half',
            description: "How available the item is throughout a mission. 1.0 means always ready. Lower values mean long cooldowns or limited charges reduce your effective uptime — e.g. 0.80 means 20% of the time you're waiting."
        }, 
        { 
            key: 'ammo_economy', 
            name: 'Ammo Economy', 
            color: '#10b981', // Emerald
            icon: 'fa-boxes-stacked',
            description: "How long your ammo lasts before you need a resupply. 1.0 means you rarely run dry. Lower values mean you burn through ammo fast — e.g. 0.80 means roughly 20% of your combat time is spent without ammunition."
        }, 
        { 
            key: 'handling', 
            name: 'Handling', 
            color: '#06b6d4', // Cyan
            icon: 'fa-crosshairs',
            description: "How efficiently you can use the item under pressure. 1.0 means perfect accuracy and ergonomics. Lower values account for recoil, slow ADS, or awkward deployment — e.g. 0.80 means roughly 20% of your damage is lost to handling difficulty."
        }
    ];

    const maxY = 1.0;
    const ticks = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0];

    // --- 2. DYNAMIC SYNERGY & BUFF SCANNING ---
    // Leverage the central ConditionEngine to avoid hardcoding logic
    const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction) : { flags: {} };
    const flags = conditions.flags;

    // Generic fallback scanner for future-proofing DB-driven multiplier columns
    const activeBuffs = [];
    Object.entries(loadout).forEach(([equippedSlot, equippedItem]) => {
        if (!equippedItem || !equippedItem.item) return;
        METRICS.forEach(m => {
            const multKey = `${m.key}_mult`;
            if (equippedItem[multKey] && !isNaN(parseFloat(equippedItem[multKey]))) {
                activeBuffs.push({
                    source: equippedItem.item,
                    targetSlot: equippedItem.buff_target_slot ? equippedItem.buff_target_slot.toLowerCase() : 'all',
                    stat: m.key,
                    multiplier: parseFloat(equippedItem[multKey])
                });
            }
        });
    });

    // --- 3. DATA EXTRACTION & MODIFICATION ---
    const loadoutRows = dbData?.loadout_items || [];
    const chartData = [];

    if (loadoutRows.length > 0) {
        Object.entries(loadout).forEach(([slot, loadItem]) => {
            if (!loadItem || !loadItem.item) return;
            const itemNameUpper = loadItem.item.toUpperCase();
            
            const matches = loadoutRows.filter(r => (r.item || '').toUpperCase() === itemNameUpper);
            
            if (matches.length > 0) {
                // A. Extract Base Values (pre-merged by server)
                const extractBase = (key) => {
                    const vals = matches.map(r => parseFloat(r[key])).filter(v => !isNaN(v));
                    return vals.length > 0 ? Math.max(...vals) : 1.0;
                };

                let baseLu = extractBase('limited_use');
                let baseAe = extractBase('ammo_economy');
                let baseHn = extractBase('handling');

                // B. Identify Item Architecture
                const type = (loadItem.type || '').toLowerCase();
                const checkFlag = (v) => v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
                const isSupportWeapon = checkFlag(loadItem.support_weapon);
                const hasBackpack = checkFlag(loadItem.backpack);
                const isSupportWithoutBackpack = type === 'stratagem' && isSupportWeapon && !hasBackpack;

                // C. Apply ConditionEngine Flags (Synergies dynamically boost the specific stats)
                if (flags.peakPhysique && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
                    baseHn = 1.0; // Normalised handling
                }
                if (flags.supplyPack && ['primary', 'secondary', 'grenade'].includes(type)) {
                    baseAe = 1.0; // Ammo constraints neutralised
                }
                if (flags.siegeReady && (type === 'primary' || type === 'secondary' || isSupportWithoutBackpack)) {
                    baseAe = (1.0 + baseAe) / 2.0; // Ammo economy scaled upwards
                }

                // D. Apply Generic DB Multipliers (if any exist on the item)
                let luMult = 1.0, aeMult = 1.0, hnMult = 1.0;
                activeBuffs.forEach(buff => {
                    if (buff.targetSlot === 'all' || buff.targetSlot === slot.toLowerCase()) {
                        if (buff.stat === 'limited_use') luMult *= buff.multiplier;
                        if (buff.stat === 'ammo_economy') aeMult *= buff.multiplier;
                        if (buff.stat === 'handling') hnMult *= buff.multiplier;
                    }
                });

                // Final clamp to ensure no metric exceeds perfect 100% efficiency
                chartData.push({
                    slot,
                    name: loadItem.item,
                    metrics: {
                        limited_use: Math.min(1.0, baseLu * luMult),
                        ammo_economy: Math.min(1.0, baseAe * aeMult),
                        handling: Math.min(1.0, baseHn * hnMult)
                    }
                });
            }
        });
    }

    // --- 4. AVERAGE CALCULATION & MULTIPLIER ---
    const averages = METRICS.map(m => {
        if (chartData.length === 0) return 0;
        const sum = chartData.reduce((acc, item) => acc + item.metrics[m.key], 0);
        return sum / chartData.length;
    });

    const sustainMultiplier = chartData.length > 0 ? (averages[0] * averages[1] * averages[2]) : 0;

    // Combine standard metrics with the new Sustain Multiplier for rendering
    const DISPLAY_BARS = [
        ...METRICS.map((m, i) => ({ ...m, value: averages[i], isMultiplier: false, index: i })),
        {
            key: 'sustain_multiplier',
            name: 'Sustain Multiplier',
            color: '#eab308', // Solid Gold/Yellow
            icon: 'fa-bolt',
            value: sustainMultiplier,
            description: "Your loadout's overall combat uptime. Calculated by multiplying the averages of Limited Use, Ammo Economy, and Handling. A value of 0.900 means your loadout operates at 90% efficiency — the remaining 10% is lost to cooldowns, ammo shortages, and handling penalties.",
            isMultiplier: true
        }
    ];

    // --- 5. DYNAMIC TEXT ANALYSIS ---
    let sustainTitle = "Awaiting Data";
    let sustainDesc = "Deploy assets into loadout slots to calculate sustain metrics.";
    let titleColor = "text-white/40";

    if (chartData.length > 0) {
        const perc = (sustainMultiplier * 100).toFixed(1);
        if (sustainMultiplier >= 0.95) {
            sustainTitle = "High Endurance";
            titleColor = "text-[#10b981]"; // Emerald
            sustainDesc = `This loadout can survive extended engagements with ${perc}% optimal uptime. Ammunition and cooldown limits will rarely throttle your combat effectiveness. Excellent for protracted firefights.`;
        } else if (sustainMultiplier >= 0.90) {
            sustainTitle = "Medium Endurance";
            titleColor = "text-[#f59e0b]"; // Amber
            sustainDesc = `Indicates reliable combat uptime (${perc}%). You may occasionally experience downtime waiting for cooldowns or searching for ammunition during heavy sustained firefights.`;
        } else {
            sustainTitle = "Low Endurance";
            titleColor = "text-[#ef4444]"; // Red
            sustainDesc = `Warns of an ammo-hungry or heavily restricted build (${perc}% uptime). You will frequently run dry or wait on long cooldowns. Trigger discipline and careful stratagem pacing is essential.`;
        }
    }

    // --- 6. TOOLTIP BUILDER ---
    const getBarTooltip = (bar) => `
        <div class="flex flex-col font-sans" style="width: 250px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 border-b border-white/10 pb-2 mb-2">
                <div class="w-1.5 h-8 rounded-full" style="background-color: ${bar.color}"></div>
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">${bar.isMultiplier ? 'Overall Factor' : 'Loadout Average'}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">${bar.name}</div>
                </div>
            </div>
            <div class="flex justify-between items-center text-[11px] mb-2 border-b border-white/5 pb-2">
                <span class="text-gray-500 uppercase text-[9px]">Modified Index</span>
                <span class="text-white font-bold">${bar.value.toFixed(3)} / 1.000</span>
            </div>
            <div class="text-[10px] text-gray-300 leading-snug">
                ${bar.description}
            </div>
        </div>
    `;

    return (
        <div 
            className="w-full h-full relative flex flex-col bg-black overflow-hidden select-none font-sans" 
            style={{ isolation: 'isolate', fontFamily: "'Inter', sans-serif" }}
            onMouseEnter={() => setIsDetailedView(true)}
            onMouseLeave={() => { setIsDetailedView(false); setHoveredEntity(null); }}
            onClick={(e) => { 
                // Only toggle on mobile if tapping empty space (not a bar hitbox or interactive element)
                if (window.innerWidth < 768 && !e.target.closest('[data-hitbox]')) {
                    setIsDetailedView(prev => !prev); 
                }
            }}
        >
            {/* 1. Header & Labels */}
            <div className="absolute top-3 left-3 text-[10px] uppercase tracking-[0.4em] text-white/20 z-50 pointer-events-none">
                Sustain Index
            </div>
            {/* Mobile: Compact multiplier readout */}
            <div className={`md:hidden absolute top-2 right-3 z-50 pointer-events-none text-right`}>
                <div className="text-2xl tabular-nums font-bold tracking-tight text-white">
                    {chartData.length > 0 ? sustainMultiplier.toFixed(3) : '—'}
                </div>
                <div className={`text-[8px] uppercase tracking-widest ${titleColor}`}>{sustainTitle}</div>
            </div>
            <div className="absolute left-4 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none whitespace-nowrap transition-all duration-300">
                {isDetailedView ? 'Individual Factors' : 'Combined Multiplier'}
            </div>

            {/* 2. Grid Layer (Left 62% on desktop, full width on mobile) */}
            <div className="absolute inset-0 pt-16 pb-14 pl-16 md:right-[38%] z-10 pointer-events-none">
                <div className="w-full h-full border-l border-b border-white/20 relative">
                    {ticks.map((tick, index) => (
                        <div key={index} className={`absolute w-full ${index === 0 ? '' : 'border-t border-white/5'}`} style={{ bottom: `${(tick / maxY) * 100}%` }}>
                            <span className="absolute -left-12 text-[9px] text-white/30 -translate-y-1/2 w-10 text-right transition-colors duration-300">
                                {tick.toFixed(1)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* 3. Bar Plotting Layer (Left 62% on desktop, full width on mobile) */}
            <div className="absolute inset-0 pt-16 pb-14 pl-16 md:right-[38%] z-20 pointer-events-none">
                <div className="w-full h-full relative">
                    
                    {DISPLAY_BARS.map((bar) => {
                        const hPerc = (bar.value / maxY) * 100;
                        const isHovered = hoveredEntity === `bar_${bar.key}`;
                        const isDimmed = hoveredEntity && !isHovered;
                        const formattedValue = bar.value.toFixed(3);

                        // Determine position and visibility based on view state
                        let targetLeft = '50%';
                        let targetOpacity = 1;
                        let targetScaleX = 1;

                        if (bar.isMultiplier) {
                            targetLeft = '50%';
                            targetOpacity = !isDetailedView ? (isDimmed ? 0.3 : 0.9) : 0;
                            targetScaleX = !isDetailedView ? 1 : 1.5;
                        } else {
                            // Target positions for the 3 individual bars
                            const positions = [20, 50, 80];
                            targetLeft = isDetailedView ? `${positions[bar.index]}%` : '50%';
                            targetOpacity = isDetailedView ? (isDimmed ? 0.3 : 0.9) : 0;
                            targetScaleX = isDetailedView ? 1 : 0.5;
                        }

                        return (
                            <div 
                                key={`bar-wrapper-${bar.key}`} 
                                className="absolute top-0 bottom-0 pointer-events-none z-30 transition-all duration-300 ease-in-out" 
                                style={{ left: targetLeft }}
                            >
                                {/* Visible Bar with Centered Data Label */}
                                <div 
                                    className="absolute bottom-0 rounded-t-sm flex items-center justify-center overflow-hidden transition-all duration-300 ease-in-out"
                                    style={{ 
                                        width: '44px',
                                        height: `${hPerc}%`,
                                        backgroundColor: bar.color,
                                        opacity: targetOpacity,
                                        transform: `translateX(-50%) scaleX(${targetScaleX})`,
                                        boxShadow: isHovered ? `0 0 20px ${bar.color}40` : 'none'
                                    }}
                                >
                                    {/* Only show label if bar is tall enough and currently visible */}
                                    {hPerc > 10 && targetOpacity > 0.1 && (
                                        <span className="text-white font-bold text-[10px] drop-shadow-md select-none tracking-wider">
                                            {formattedValue}
                                        </span>
                                    )}
                                </div>

                                {/* Hitbox for Tooltips */}
                                <div 
                                    data-hitbox="true"
                                    className="absolute bottom-0 w-16 -translate-x-1/2 cursor-help"
                                    style={{ 
                                        height: '100%', 
                                        pointerEvents: targetOpacity > 0.5 ? 'auto' : 'none' 
                                    }}
                                    onMouseEnter={() => setHoveredEntity(`bar_${bar.key}`)}
                                    onMouseLeave={() => setHoveredEntity(null)}
                                    data-tooltip-html={getBarTooltip(bar)}
                                    onClick={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(getBarTooltip(bar)); }}
                                    onTouchStart={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(getBarTooltip(bar)); }}
                                />
                            </div>
                        );
                    })}

                </div>
            </div>

            {/* 4. X-Axis Metric Labels (Full width on mobile, left 62% on desktop) */}
            <div className="absolute bottom-0 left-0 right-0 md:right-[38%] h-14 pl-16 z-50 pointer-events-none">
                <div className="w-full h-full relative">
                    {DISPLAY_BARS.map((bar) => {
                        let targetLeft = '50%';
                        let targetOpacity = 1;

                        if (bar.isMultiplier) {
                            targetLeft = '50%';
                            targetOpacity = !isDetailedView ? 1 : 0;
                        } else {
                            const positions = [20, 50, 80];
                            targetLeft = isDetailedView ? `${positions[bar.index]}%` : '50%';
                            targetOpacity = isDetailedView ? 1 : 0;
                        }

                        return (
                            <div 
                                key={`metric-label-${bar.key}`} 
                                className="absolute top-1/2 flex flex-col items-center justify-center pointer-events-none transition-all duration-300 ease-in-out"
                                style={{ 
                                    left: targetLeft, 
                                    transform: `translate(-50%, -50%)`,
                                    opacity: targetOpacity 
                                }}
                            >
                                <i className={`fas ${bar.icon} text-[12px] mb-1`} style={{ color: bar.color }}></i>
                                <span className="text-[8px] uppercase tracking-widest whitespace-nowrap text-white/50">{bar.name}</span>
                            </div>
                        );
                    })}
                    
                    {chartData.length === 0 && (
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-white/10">
                            Awaiting Faction Data
                        </div>
                    )}
                </div>
            </div>

            {/* 5. Right-Hand Textual Analysis Panel (Hidden on mobile) */}
            <div 
                className="hidden md:flex absolute inset-0 pt-16 pb-14 left-[62%] pr-8 flex-col justify-center z-30 pointer-events-none transition-opacity duration-300 ease-in-out"
                style={{ opacity: hoveredEntity ? 0.3 : 1 }} // Dims slightly only when a tooltip is active to reduce noise
            >
                <div className="border-l border-white/10 pl-6 flex flex-col">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1">Overall Sustain</span>
                    
                    {/* Big Number */}
                    <div className="text-5xl text-white tracking-tighter drop-shadow-lg mb-2 flex items-baseline gap-1">
                        {chartData.length > 0 ? sustainMultiplier.toFixed(3) : "0.000"}
                        {chartData.length > 0 && <span className="text-sm font-bold text-white/30 uppercase tracking-widest">IDX</span>}
                    </div>

                    {/* Dynamic Title */}
                    <div className={`text-xs font-bold uppercase tracking-widest mb-2 ${titleColor} drop-shadow-sm`}>
                        {sustainTitle}
                    </div>

                    {/* Dynamic Description */}
                    <div className="text-[11px] text-gray-400 leading-relaxed max-w-xs pr-2">
                        {sustainDesc}
                    </div>
                </div>
            </div>

        </div>
    );
};