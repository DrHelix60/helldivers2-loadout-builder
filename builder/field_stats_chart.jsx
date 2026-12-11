/**
 * field_stats_chart.jsx
 * Visualises the raw 0-5 field performance scores of loadout items against each enemy.
 * Updated: Added structural bounds checking inside render loops to prevent crashes 
 * during faction swaps where the animated state length temporarily mismatches the 
 * live enemy array length.
 */

// Move static constants outside the component so they don't reallocate on every render
const SLOT_COLORS = {
    primary: '#3b82f6',   // Blue
    secondary: '#10b981', // Emerald
    grenade: '#f59e0b',   // Amber
    strat1: '#ef4444',    // Red
    strat2: '#8b5cf6',    // Violet
    strat3: '#ec4899',    // Pink
    strat4: '#06b6d4',    // Cyan
    armour: '#f97316',    // Orange
    booster: '#a855f7'    // Purple
};

const DETAILED_MAX_Y = 5;
const GRID_PERCENTS = [0, 20, 40, 60, 80, 100];
const FS_EXCLUDE_KEYS = ['id', 'item', 'item_part', 'class', 'subclass', 'icon', 'type', 'tier', 'cost', 'warbond', 'category', 'ap_direct', 'ap_slight', 'ap_large', 'ap_extreme', 'damage', 'durability_damage', 'noise_range'];

// --- OPTIMISED TWEEN HOOK ---
// Uses refs for interpolation, single setState per frame (was 2 per frame = 120 re-renders per animation)
const useTweenedData = (targetScores, targetMaxY, duration = 1000) => {
    const scoresRef = React.useRef(targetScores);
    const maxYRef = React.useRef(targetMaxY);
    const [tick, setTick] = React.useState(0);
    const rafRef = React.useRef();

    React.useEffect(() => {
        // Snap instantly if data shape changes (e.g. swapping factions)
        if (!targetScores || !scoresRef.current || scoresRef.current.length !== targetScores.length) {
            scoresRef.current = targetScores;
            maxYRef.current = targetMaxY;
            setTick(t => t + 1);
            return;
        }

        const startTime = performance.now();
        const startScores = [...scoresRef.current];
        const startMaxY = maxYRef.current;

        const animate = (time) => {
            let progress = (time - startTime) / duration;
            if (progress > 1) progress = 1;
            const ease = 1 - Math.pow(1 - progress, 4);

            scoresRef.current = startScores.map((val, i) => val + ((targetScores[i] || 0) - val) * ease);
            maxYRef.current = startMaxY + (targetMaxY - startMaxY) * ease;

            // Single setState triggers one re-render per frame (not two)
            setTick(t => t + 1);

            if (progress < 1) {
                rafRef.current = requestAnimationFrame(animate);
            }
        };

        rafRef.current = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(rafRef.current);
    }, [targetScores, targetMaxY]);

    return { animatedScores: scoresRef.current, animatedMaxY: maxYRef.current };
};


window.FieldStatsChart = ({ loadout, dbData, faction, selectedCaseName, isMobile }) => {
    const [isDetailedView, setIsDetailedView] = React.useState(false);   // total/average curve shown by default (both desktop + mobile)
    const [hoveredItem, setHoveredItem] = React.useState(null);
    const [hoveredEnemyIdx, setHoveredEnemyIdx] = React.useState(null);

    // --- HEAVY DATA PROCESSING (MEMOIZED) ---
    const parsedData = React.useMemo(() => {
        const loadoutRows = dbData?.loadout_items || [];
        const allColumns = Object.keys(loadoutRows[0] || {});
        const enemyMap = dbData?.enemy_map || {};
        const enemyIcons = dbData?.enemy_icons || {};
        const enemyCases = dbData?.enemy_cases || [];
        
        // Get stat_group keys that exist as columns in the scores table
        const validEnemyKeys = Object.keys(enemyMap).filter(k => allColumns.includes(k));

        // Filter by current case's is_enabled row
        let enabledGroups = new Set(validEnemyKeys);
        if (selectedCaseName && enemyCases.length > 0) {
            const enabledRow = enemyCases.find(r => r.case_name === selectedCaseName && r.factor === 'is_enabled');
            if (enabledRow) {
                enabledGroups = new Set(validEnemyKeys.filter(k => enabledRow[k] == 1));
            }
        }

        const enemies = validEnemyKeys
            .filter(k => enabledGroups.has(k))
            .map(k => {
                const iconData = enemyIcons[k];
                return {
                    key: k,
                    name: iconData?.name || k.replace(/_/g, ' '),
                    icon: iconData?.icon || `${k.toLowerCase()}.png`,
                    cls: (enemyMap[k] || '').toString().toLowerCase()   // light / medium / heavy
                };
            })
            .sort((a, b) => {   // group on the x-axis: light -> medium -> heavy
                const order = { light: 0, medium: 1, heavy: 2 };
                const ra = order[a.cls] !== undefined ? order[a.cls] : 3;
                const rb = order[b.cls] !== undefined ? order[b.cls] : 3;
                return ra - rb;
            });

        const chartData = [];
        if (loadoutRows.length > 0) {
            Object.entries(loadout).forEach(([slot, loadItem]) => {
                if (!loadItem || !loadItem.item) return;
                const itemNameUpper = loadItem.item.toUpperCase();
                const matches = loadoutRows.filter(r => (r.item || '').toUpperCase() === itemNameUpper);
                
                if (matches.length > 0) {
                    const scores = enemies.map(e => {
                        const vals = matches.map(m => parseFloat(m[e.key])).filter(v => !isNaN(v));
                        return vals.length > 0 ? Math.max(...vals) : 0;
                    });
                    
                    chartData.push({
                        slot,
                        name: loadItem.item,
                        icon: loadItem.icon || matches.find(m => m.icon)?.icon,
                        color: SLOT_COLORS[slot] || '#ffffff',
                        scores
                    });
                }
            });
        }

        const totalScores = enemies.map((_, i) => chartData.reduce((sum, item) => sum + item.scores[i], 0));
        const maxTotalScore = Math.max(...totalScores, 0);
        const totalMaxY = Math.max(45, Math.ceil(maxTotalScore / 5) * 5);

        return { enemies, chartData, targetTotalScores: totalScores, targetTotalMaxY: totalMaxY };
    }, [loadout, dbData, selectedCaseName]); 

    // Apply the physics tween strictly to the "Total" view array
    const { enemies, chartData, targetTotalScores, targetTotalMaxY } = parsedData;
    const { animatedScores: totalScores, animatedMaxY: totalMaxY } = useTweenedData(targetTotalScores, targetTotalMaxY, 1000);
    
    const currentMaxY = isDetailedView ? DETAILED_MAX_Y : totalMaxY;

    // Map an enemy index to an x% inside a slightly inset band (3%..97%) so the first and
    // last enemy icons/points aren't shaved off at the plot edges by the container's overflow.
    const X_INSET = 3;
    const xAt = (i) => enemies.length > 1 ? X_INSET + (i / (enemies.length - 1)) * (100 - 2 * X_INSET) : 50;

    // Merge contiguous same-class enemy regions into blocks (for background bands + labels).
    const classBlocks = (() => {
        const regions = enemies.map((en, i) => {
            const here = xAt(i);
            const prev = i > 0 ? xAt(i - 1) : here;
            const next = i < enemies.length - 1 ? xAt(i + 1) : here;
            const left = i === 0 ? 0 : (prev + here) / 2;
            const right = i === enemies.length - 1 ? 100 : (here + next) / 2;
            return { cls: en.cls, left, right };
        });
        const blocks = [];
        regions.forEach(r => {
            const last = blocks[blocks.length - 1];
            if (last && last.cls === r.cls) last.right = r.right;
            else blocks.push({ cls: r.cls, left: r.left, right: r.right });
        });
        return blocks;
    })();

    // --- TOOLTIP BUILDERS ---
    const getTooltip = (item, enemyIdx) => `
        <div class="flex flex-col font-sans" style="width: 220px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 ${enemyIdx !== null ? 'border-b border-white/10 pb-2 mb-2' : ''}">
                <img src="../common/icons/${item.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';" />
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">${item.name}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Base Score</div>
                </div>
            </div>
            ${enemyIdx !== null && enemies[enemyIdx] ? `
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Vs ${enemies[enemyIdx].name}</span>
                    <span class="text-white font-mono font-bold">${item.scores[enemyIdx] !== undefined ? item.scores[enemyIdx].toFixed(1) : '0.0'} / 5.0</span>
                </div>
            ` : ''}
        </div>
    `;

    const getTotalTooltip = (enemyIdx) => `
        <div class="flex flex-col font-sans" style="width: 220px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 ${enemyIdx !== null ? 'border-b border-white/10 pb-2 mb-2' : ''}">
                <div class="w-6 h-6 flex items-center justify-center bg-white/10 rounded-sm border border-white/20">
                    <i class="fas fa-layer-group text-white text-xs"></i>
                </div>
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">Total Loadout</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Combined Base Score</div>
                </div>
            </div>
            ${enemyIdx !== null && enemies[enemyIdx] ? `
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Vs ${enemies[enemyIdx].name}</span>
                    <span class="text-white font-mono font-bold">${totalScores[enemyIdx] !== undefined ? totalScores[enemyIdx].toFixed(1) : '0.0'} / ${(totalMaxY || 45).toFixed(1)}</span>
                </div>
            ` : ''}
        </div>
    `;

    return (
        <div 
            className="w-full h-full relative flex flex-col bg-black overflow-hidden select-none" 
            style={{ isolation: 'isolate', fontFamily: "'Inter', sans-serif" }}
            data-tooltip-html={`<div style="width:230px;font-family:'Inter',sans-serif;margin:-8px;padding:4px">
                <div style="font-size:11px;font-weight:800;color:#eab308;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">Base Scores</div>
                <p style="font-size:10px;color:#9ca3af;line-height:1.5;margin:0">This chart shows only each item's base score (0 to 5) against every enemy. It excludes the limited-use factor, ammo economy, and handling considerations. Those are applied elsewhere in the full power calculation.</p>
            </div>`}
            onMouseEnter={() => { if (!isMobile) setIsDetailedView(true); }}
            onMouseLeave={() => { if (!isMobile) { setIsDetailedView(false); setHoveredItem(null); setHoveredEnemyIdx(null); } }}
        >
            {/* 1. Header & Labels */}
            <div className="absolute top-3 left-3 text-[10px] uppercase tracking-[0.4em] text-white/20 z-50 pointer-events-none">
                Field Stats
            </div>
            <div className="absolute left-4 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none whitespace-nowrap transition-all duration-300">
                {isDetailedView ? 'Base Score (Individual)' : 'Base Score (Total)'}
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none">
                Enemies
            </div>

            {/* Icon Legend (Top Right) */}
            <div className="absolute top-2 right-4 flex items-center gap-1 z-50 pointer-events-auto">
                {chartData.map((item) => {
                    const isHovered = hoveredItem === item.name;
                    const isDimmed = hoveredItem && !isHovered;
                    return (
                        <div 
                            key={`legend-${item.slot}`}
                            className="relative cursor-help p-1 transition-all duration-300 rounded"
                            style={{
                                opacity: isDimmed ? 0.3 : 1,
                                backgroundColor: isHovered ? `${item.color}15` : 'transparent',
                                borderBottom: `2px solid ${isHovered ? item.color : 'transparent'}`
                            }}
                            onMouseEnter={() => setHoveredItem(item.name)}
                            onMouseLeave={() => setHoveredItem(null)}
                            data-tooltip-html={`<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px; color: ${item.color};" class="text-[11px] font-bold uppercase tracking-widest drop-shadow-md">${item.name}</div>`}
                        >
                            <img 
                                src={`../common/icons/${item.icon}`} 
                                className="w-4 h-4 object-contain transition-transform duration-300"
                                style={{ transform: isHovered ? 'scale(1.15)' : 'scale(1)' }}
                                alt={item.name}
                                onError={(e) => { e.target.onerror = null; e.target.src = '../common/icons/empty.png'; }} 
                            />
                        </div>
                    );
                })}
            </div>

            {/* 2. Grid Layer */}
            <div className="absolute inset-0 pt-16 pb-14 pl-16 pr-14 z-10 pointer-events-none">
                <div className="w-full h-full border-l border-b border-white/20 relative">
                    {GRID_PERCENTS.map((percent, index) => {
                        const tickVal = (percent / 100) * currentMaxY;
                        return (
                            <div key={index} className={`absolute w-full ${percent === 0 ? '' : 'border-t border-white/5'}`} style={{ bottom: `${percent}%` }}>
                                <span className="absolute -left-12 text-[9px] text-white/30 -translate-y-1/2 w-10 text-right font-mono transition-colors duration-300">
                                    {tickVal.toFixed(1).replace('.0', '')}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 3. Hardware-Accelerated SVG Layer */}
            <div className="absolute inset-0 pt-16 pb-14 pl-16 pr-14 z-20 pointer-events-none">
                <div className="w-full h-full relative">
                    
                    <svg width="100%" height="100%" className="overflow-visible absolute inset-0 pointer-events-none">

                        {/* CLASS BACKGROUND BANDS — tint each class block */}
                        <g>
                            {classBlocks.map((b, bi) => {
                                const COL = { light: 'rgba(234,179,8,0.10)', medium: 'rgba(249,115,22,0.10)', heavy: 'rgba(239,68,68,0.10)' };
                                return COL[b.cls] ? <rect key={`band-${bi}`} x={`${b.left}%`} y="0%" width={`${Math.max(0, b.right - b.left)}%`} height="100%" fill={COL[b.cls]} /> : null;
                            })}
                        </g>

                        {/* TOTAL LINE VISUAL (Math-Driven Animation) */}
                        <g style={{ opacity: isDetailedView ? 0 : 1, transition: 'opacity 0.3s ease' }}>
                            {totalScores.map((score, i) => {
                                if (i === 0) return null;
                                const prevEnemy = enemies[i-1];
                                const currEnemy = enemies[i];

                                // SAFETY CHECK: Prevent crash if animating during faction swap
                                if (!prevEnemy || !currEnemy) return null;

                                const x1 = xAt(i - 1);
                                const x2 = xAt(i);

                                const totY1 = 100 - ((totalScores[i-1] / totalMaxY) * 100);
                                const totY2 = 100 - ((score / totalMaxY) * 100);

                                return (
                                    <line 
                                        key={`tot-line-${prevEnemy.key}-${currEnemy.key}`}
                                        x1={`${x1}%`} y1={`${totY1}%`} x2={`${x2}%`} y2={`${totY2}%`}
                                        stroke="#ffffff" strokeWidth="1.5"
                                        strokeLinecap="round"
                                        // Intentionally no coordinate CSS transitions here. It morphs via React ticks.
                                    />
                                );
                            })}
                        </g>

                        {/* DETAILED LINE VISUALS (Static / Snap) */}
                        {chartData.map((item) => {
                            const isHovered = hoveredItem === item.name;
                            const isDimmed = hoveredItem && !isHovered;
                            
                            const lineOpacity = isDetailedView ? (isHovered ? 1 : (isDimmed ? 0.1 : 0.4)) : 0;
                            const lineWidth = isDetailedView ? (isHovered ? 2 : 1) : 1;

                            return (
                                <g key={`group-lines-${item.slot}`}>
                                    {item.scores.map((score, i) => {
                                        if (i === 0) return null;
                                        const prevEnemy = enemies[i-1];
                                        const currEnemy = enemies[i];
                                        
                                        if (!prevEnemy || !currEnemy) return null;

                                        const x1 = xAt(i - 1);
                                        const x2 = xAt(i);

                                        const detY1 = 100 - ((item.scores[i-1] / DETAILED_MAX_Y) * 100);
                                        const detY2 = 100 - ((score / DETAILED_MAX_Y) * 100);

                                        return (
                                            <line 
                                                key={`line-${item.slot}-${prevEnemy.key}-${currEnemy.key}`}
                                                x1={`${x1}%`} y1={`${detY1}%`} x2={`${x2}%`} y2={`${detY2}%`}
                                                stroke={item.color} strokeWidth={lineWidth} opacity={lineOpacity}
                                                strokeLinecap="round"
                                                style={{ transition: 'opacity 0.3s ease, stroke-width 0.3s ease' }}
                                            />
                                        );
                                    })}
                                </g>
                            );
                        })}

                        {/* DOTS LAYER (Detailed View - Static/Snap) */}
                        {chartData.map((item) => {
                            const isHovered = hoveredItem === item.name;
                            const isDimmed = hoveredItem && !isHovered;
                            const dotOpacity = isDetailedView ? (isDimmed ? 0.15 : 1) : 0;

                            return (
                                <g key={`group-dots-${item.slot}`}>
                                    {item.scores.map((score, i) => {
                                        const enemy = enemies[i];
                                        if (!enemy) return null;

                                        const x = xAt(i);
                                        const detY = 100 - ((score / DETAILED_MAX_Y) * 100);

                                        return (
                                            <circle 
                                                key={`dot-${item.slot}-${enemy.key}`}
                                                cx={`${x}%`} cy={`${detY}%`}
                                                r={isHovered ? 4 : 2.5}
                                                fill={item.color}
                                                opacity={dotOpacity}
                                                style={{ transition: 'opacity 0.3s ease, r 0.3s ease' }}
                                            />
                                        );
                                    })}
                                </g>
                            );
                        })}

                        {/* DOTS LAYER (Total View - Math Driven) */}
                        <g>
                            {totalScores.map((score, i) => {
                                const enemy = enemies[i];
                                if (!enemy) return null;

                                const x = xAt(i);
                                const totY = 100 - ((score / totalMaxY) * 100);

                                return (
                                    <circle 
                                        key={`tot-dot-${enemy.key}`}
                                        cx={`${x}%`} cy={`${totY}%`}
                                        r={3}
                                        fill="#ffffff"
                                        style={{ opacity: isDetailedView ? 0 : 1, transition: 'opacity 0.3s ease' }}
                                    />
                                );
                            })}
                        </g>

                    </svg>

                    {/* CLASS LABELS — large vertical white text centred on each class block */}
                    {classBlocks.map((b, bi) => (['light','medium','heavy'].includes(b.cls) ? (
                        <div key={`clslbl-${bi}`}
                            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center pointer-events-none select-none z-10"
                            style={{ left: `${(b.left + b.right) / 2}%` }}>
                            <span className="text-white/15 font-black uppercase tracking-[0.25em] whitespace-nowrap"
                                  style={{ fontSize: '2.4rem', fontFamily: 'Inter, sans-serif' }}>
                                {b.cls}
                            </span>
                        </div>
                    ) : null))}

                    {/* 4. Invisible HTML Hitbox Overlay */}
                    <div className="absolute inset-0 z-40 pointer-events-none">
                        
                        {/* Total View Hitboxes */}
                        {totalScores.map((score, i) => {
                            const enemy = enemies[i];
                            if (!enemy) return null;

                            const x = xAt(i);
                            const y = 100 - ((score / totalMaxY) * 100);
                            return (
                                <div 
                                    key={`hit-tot-${enemy.key}`}
                                    className="absolute w-10 h-10 transform -translate-x-1/2 -translate-y-1/2 cursor-help"
                                    style={{ 
                                        left: `${x}%`, top: `${y}%`, 
                                        pointerEvents: !isDetailedView ? 'auto' : 'none' 
                                    }}
                                    onMouseEnter={() => setHoveredEnemyIdx(i)}
                                    onMouseLeave={() => setHoveredEnemyIdx(null)}
                                    data-tooltip-html={getTotalTooltip(i)}
                                />
                            );
                        })}

                        {/* Detailed View Hitboxes */}
                        {chartData.map((item) => (
                            item.scores.map((score, i) => {
                                const enemy = enemies[i];
                                if (!enemy) return null;

                                const x = xAt(i);
                                const y = 100 - ((score / DETAILED_MAX_Y) * 100);
                                return (
                                    <div 
                                        key={`hit-det-${item.slot}-${enemy.key}`}
                                        className="absolute w-8 h-8 transform -translate-x-1/2 -translate-y-1/2 cursor-help"
                                        style={{ 
                                            left: `${x}%`, top: `${y}%`, 
                                            pointerEvents: isDetailedView ? 'auto' : 'none' 
                                        }}
                                        onMouseEnter={() => { setHoveredItem(item.name); setHoveredEnemyIdx(i); }}
                                        onMouseLeave={() => { setHoveredItem(null); setHoveredEnemyIdx(null); }}
                                        data-tooltip-html={getTooltip(item, i)}
                                    />
                                );
                            })
                        ))}
                    </div>

                </div>
            </div>

            {/* 5. X-Axis Enemy Icons Band */}
            <div 
                className="absolute bottom-0 left-0 right-0 h-14 pl-16 pr-14 z-50 pointer-events-auto"
                onMouseEnter={() => {
                    // Force the chart to collapse back to the Total view when inspecting the axis
                    setIsDetailedView(false);
                    setHoveredItem(null);
                    setHoveredEnemyIdx(null);
                }}
                onMouseLeave={() => { if (!isMobile) setIsDetailedView(true); }}
            >
                <div className="w-full h-full relative">
                    {enemies.length === 0 ? (
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-white/10 font-normal">Awaiting Faction Data</div>
                    ) : enemies.map((enemy, i) => {
                        const x = xAt(i);
                        return (
                            <div 
                                key={`enemy-${enemy.key}`} 
                                className="absolute top-1/2 flex items-center justify-center cursor-help"
                                style={{ 
                                    left: `${x.toFixed(2)}%`, transform: 'translate(-50%, -50%)',
                                    transition: 'left 0.4s cubic-bezier(0.25, 1, 0.5, 1)' 
                                }}
                                data-tooltip-html={`<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;" class="text-[12px] text-yellow-500 font-bold uppercase tracking-widest">${enemy.name.toUpperCase()}</div>`}
                            >
                                <img 
                                    src={`../common/icons/${enemy.icon}`} 
                                    className="w-6 h-6 object-contain transition-transform hover:scale-125 filter drop-shadow-md" 
                                    alt={enemy.name} 
                                    onError={(e) => { e.target.onerror = null; e.target.src = '../common/icons/empty.png'; }} 
                                />
                            </div>
                        );
                    })}
                </div>
            </div>

        </div>
    );
};