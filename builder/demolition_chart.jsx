/**
 * demolition_chart.jsx
 * Plots a loadout's demolition capability, per item PART, against faction objective
 * demolition thresholds.
 *
 *  - Every item_stats part of an item is plotted as its own bar (e.g. a grenade
 *    launcher's Projectile and Explosion parts are separate bars) grouped over a
 *    single item icon.
 *  - Grid, thresholds and bars all live in one shared plot area so structure
 *    thresholds line up exactly with item bars.
 *  - Y axis is drawn in increments of 10.
 *  - Structures immune to demolition force (stored as demolition >= 99, the
 *    "infinite" sentinel) can be destroyed by damage only. They are shown in a
 *    separate "Damage-Only" top band rather than plotted at 99, so the numeric
 *    axis keeps its resolution.
 */

window.DemolitionChart = ({ loadout, dbData, faction }) => {
    const [hoveredSlot, setHoveredSlot] = React.useState(null);

    const currentFaction = (faction || 'bugs').toLowerCase();
    const INFINITE_DEMO = 99; // demolition >= this === indestructible-by-force sentinel

    // --- 1. Loadout items, each with ALL of its parts ---
    const findAllParts = (itemNameUpper) => {
        // Preferred: full per-item part list (keyed by UPPER item name).
        const grouped = dbData?.item_stats_parts;
        if (grouped && Array.isArray(grouped[itemNameUpper])) return grouped[itemNameUpper];
        // Fallback: flat array or first-row-per-item map (older payloads).
        const table = dbData?.item_stats;
        if (!table) return [];
        const rows = Array.isArray(table) ? table : Object.values(table);
        return rows.filter(r => (r.item || r.name || '').toUpperCase() === itemNameUpper);
    };

    const activeItems = Object.entries(loadout).map(([slotKey, baseItem]) => {
        if (!baseItem) return null;
        const itemName = (baseItem.item || '').toUpperCase();
        const partRows = findAllParts(itemName);

        // One bar per part that actually has a demolition value.
        let parts = partRows.map(r => {
            const v = parseFloat(r.demolition);
            const ir = parseFloat(r.inner_radius), or = parseFloat(r.outer_radius);
            const pname = (r.item_part || r.item || baseItem.item);
            // A part delivers EXPLOSIVE demolition if it has a blast radius (or is named as an explosion).
            const explosive = (ir > 0) || (or > 0) || /explos|blast/i.test(pname);
            return { part: pname, demolition: isNaN(v) ? 0 : v, explosive };
        }).filter(p => p.demolition > 0);

        // Fallback to the loadout item's own demolition if item_stats had no demo parts.
        if (parts.length === 0) {
            const v = parseFloat(baseItem.demolition);
            if (!isNaN(v) && v > 0) parts = [{ part: baseItem.item, demolition: v, explosive: (baseItem.is_explosive == 1 || baseItem.is_explosive === true || baseItem.is_explosive === 'yes') }];
        }

        return {
            name: baseItem.item,
            icon: baseItem.icon || (partRows[0] && partRows[0].icon) || 'default.png',
            type: baseItem.type || (partRows[0] && partRows[0].type) || 'Asset',
            slot: slotKey,
            parts
        };
    }).filter(Boolean);

    // --- 2. Objectives for this faction, split into finite vs indestructible ---
    const factionObjectives = (dbData?.objectives || []).filter(o =>
        (o.faction || '').toLowerCase() === currentFaction &&
        parseFloat(o.demolition) > 0
    );
    const finiteObjectives   = factionObjectives.filter(o => parseFloat(o.demolition) <  INFINITE_DEMO);
    const infiniteObjectives = factionObjectives.filter(o => parseFloat(o.demolition) >= INFINITE_DEMO);

    const thresholdMap = {};
    finiteObjectives.forEach(o => {
        const val = parseFloat(o.demolition);
        (thresholdMap[val] = thresholdMap[val] || []).push(o);
    });
    const thresholds = Object.keys(thresholdMap).map(Number).sort((a, b) => a - b);

    // --- 3. Y scale (finite data only) drawn in tens ---
    const maxObjectiveDemo = thresholds.length ? Math.max(...thresholds) : 0;
    const allPartDemos = activeItems.flatMap(i => i.parts.map(p => p.demolition));
    const maxItemDemo = allPartDemos.length ? Math.max(...allPartDemos) : 0;
    const rawMax = Math.max(maxObjectiveDemo, maxItemDemo, 10);
    const maxY = Math.ceil((rawMax + 6) / 10) * 10; // headroom for value labels
    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);

    // Shared plot-area geometry (px). Grid, thresholds and bars all use this box.
    const PLOT = { top: 74, bottom: 44, left: 44, right: 16 };
    const plotStyle = { top: PLOT.top + 'px', bottom: PLOT.bottom + 'px', left: PLOT.left + 'px', right: PLOT.right + 'px' };

    const hasHP = (obj) => obj.hp && String(obj.hp).trim() !== '' && String(obj.hp) !== '0';

    // --- TOOLTIPS ---
    const chartTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 320px !important; width: 320px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-bomb text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Demolition</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Structural Damage</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <p>Each bar is one PART of an item (e.g. a launcher's projectile and its explosion are separate bars) grouped over a single item icon. Bars are plotted against this faction's objective demolition thresholds.</p>
                <p>Standard demolition targets sit on the left (red); targets that also have an HP value on the right (blue). Structures immune to demolition force are shown in the <span class="text-purple-400">Damage-Only (∞)</span> band at the top &mdash; destroy them with damage, not demolition.</p>
                <div class="border-t border-gray-800 pt-3 mt-1">
                    <span class="text-yellow-500/80 uppercase tracking-widest text-[9px] block mb-2 font-bold">${currentFaction} Objectives</span>
                    <div class="space-y-1">
                        ${thresholds.map(t => `
                            <div class="flex items-center gap-2 mb-1 bg-black/40 p-1.5 rounded border border-white/5">
                                <span class="font-sans font-bold text-red-400 text-[12px] w-6 text-right shrink-0">${t}</span>
                                <div class="flex gap-1 shrink-0 border-l border-white/10 pl-2">
                                    ${thresholdMap[t].map(o => `<img src="../common/icons/${o.icon}" class="w-4 h-4 object-contain" />`).join('')}
                                </div>
                                <span class="text-gray-400 text-[9px] uppercase tracking-wider ml-1">${thresholdMap[t].map(o => o.objective.replace(/_/g, ' ')).join(', ')}</span>
                            </div>
                        `).join('') || '<div class="text-gray-600 italic text-[10px] py-1">No objectives recorded.</div>'}
                        ${infiniteObjectives.length ? `
                            <div class="flex items-center gap-2 mb-1 bg-black/40 p-1.5 rounded border border-purple-500/20">
                                <span class="font-sans font-bold text-purple-400 text-[12px] w-6 text-right shrink-0">∞</span>
                                <div class="flex gap-1 shrink-0 border-l border-white/10 pl-2">
                                    ${infiniteObjectives.map(o => `<img src="../common/icons/${o.icon}" class="w-4 h-4 object-contain" />`).join('')}
                                </div>
                                <span class="text-gray-400 text-[9px] uppercase tracking-wider ml-1">damage only</span>
                            </div>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;

    // A structure flagged demo_expl can only be brought down by an explosive part.
    const needsExplosive = (o) => o && (o.demo_expl == 1 || o.demo_expl === true || o.demo_expl === 'yes' || o.demo_expl === '1');

    const destroyableList = (part) => {
        const demo = part.demolition;
        const list = finiteObjectives.filter(o => parseFloat(o.demolition) <= demo && (!needsExplosive(o) || part.explosive));
        if (!list.length) return '<span class="text-[10px] text-red-500/80 italic py-1 block">No structural damage capability.</span>';
        return list.map(o => `
            <div class="bg-white/5 border border-white/10 rounded px-1.5 py-1 text-[9px] uppercase tracking-wider flex items-center gap-1.5 text-gray-300 shadow-sm">
                <img src="../common/icons/${o.icon}" class="w-3.5 h-3.5 object-contain" />
                ${o.objective.replace(/_/g, ' ')}
            </div>`).join('');
    };

    const getPartTooltipHtml = (item, part, color) => `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 280px !important; width: 280px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-2 shrink-0">
                <div class="w-5 h-5 rounded-sm shrink-0 border border-white/20 shadow-md" style="background-color: ${color}"></div>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">${item.name}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${part.part.replace(/_/g, ' ')}</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[10px]">Component</span>
                    <span class="flex items-center gap-1.5 ${part.explosive ? 'text-orange-400' : 'text-gray-300'} text-[11px] font-bold uppercase tracking-wider">${part.explosive ? '<i class="fas fa-bomb text-[10px]"></i> Explosive' : 'Projectile'}</span>
                </div>
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[10px]">Demolition Force</span>
                    <span class="font-sans font-bold text-white text-[14px]">${part.demolition}</span>
                </div>
                <div>
                    <span class="text-gray-500 uppercase tracking-widest text-[9px] block mb-1.5">Can Destroy (${currentFaction}):</span>
                    <div class="flex flex-wrap gap-1.5">${destroyableList(part)}</div>
                </div>
            </div>
        </div>
    `;

    const getBottomIconTooltipHtml = (item) => `
        <div class="flex flex-col font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="font-normal text-white uppercase text-[12px] tracking-widest leading-tight">${item.name}</div>
            <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${item.type}</div>
            <div class="mt-1.5 space-y-0.5">
                ${item.parts.length ? item.parts.map(p => `
                    <div class="flex items-center justify-between gap-4 text-[9px]">
                        <span class="text-gray-400 uppercase tracking-wider">${p.part.replace(/_/g, ' ')}</span>
                        <span class="font-sans font-bold text-yellow-500">${p.demolition}</span>
                    </div>`).join('')
                : '<div class="text-[9px] text-gray-600 italic">No demolition value</div>'}
            </div>
        </div>
    `;

    const getObjectiveTooltipHtml = (obj, kind) => {
        const accent = kind === 'structural' ? 'text-blue-400' : kind === 'infinite' ? 'text-purple-400' : 'text-red-400';
        const label  = kind === 'structural' ? 'Structural Target' : kind === 'infinite' ? 'Damage-Only (immune to demolition)' : 'Demolition Target';
        const forceVal = kind === 'infinite' ? '∞' : obj.demolition;
        return `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 240px !important; width: 240px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <img src="../common/icons/${obj.icon}" class="w-6 h-6 object-contain" />
                <div class="flex flex-col justify-center">
                    <div class="font-normal ${accent} uppercase text-[12px] tracking-widest leading-tight">${obj.objective.replace(/_/g, ' ')}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${label}</div>
                </div>
            </div>
            <div class="space-y-1.5 text-[11px] text-gray-400">
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">Required Force</span>
                    <span class="font-sans font-bold ${accent} text-[13px]">${forceVal}</span>
                </div>
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">HP</span>
                    <span class="font-sans font-bold text-white text-[13px]">${obj.hp || '---'}</span>
                </div>
                <div class="flex justify-between items-end">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">Armour</span>
                    <span class="font-sans font-bold text-yellow-500 text-[11px]">${obj.armour || '---'}</span>
                </div>
            </div>
            ${needsExplosive(obj) ? `
            <div class="flex items-center gap-1.5 mt-2 pt-2 border-t border-orange-500/20 text-orange-400 shrink-0">
                <i class="fas fa-bomb text-[10px]"></i>
                <span class="text-[9px] uppercase tracking-widest font-bold">Explosive damage req.</span>
            </div>` : ''}
        </div>`;
    };

    const mobile = (html) => { if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(html); };

    return (
        <div
            className="w-full h-full relative flex flex-col group/chart bg-black cursor-crosshair font-sans font-normal"
            style={{ fontFamily: "'Inter', sans-serif", isolation: 'isolate' }}
            onMouseLeave={() => setHoveredSlot(null)}
            data-tooltip-html={chartTooltipHtml}
            onClick={() => mobile(chartTooltipHtml)}
            onTouchStart={() => mobile(chartTooltipHtml)}
        >
            {/* Title */}
            <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 z-50 pointer-events-none">
                Demolition
            </div>

            {/* Damage-Only (∞) band — above the numeric axis */}
            {infiniteObjectives.length > 0 && (
                <div className="absolute flex items-center gap-2 z-30" style={{ top: '44px', left: PLOT.left + 'px', right: PLOT.right + 'px' }}>
                    <span className="text-[12px] font-bold text-purple-400 leading-none">∞</span>
                    <span className="text-[8px] text-gray-500 uppercase tracking-widest">Damage-Only</span>
                    <div className="flex gap-1.5 pointer-events-auto">
                        {infiniteObjectives.map(obj => (
                            <div
                                key={obj.id || obj.objective}
                                data-tooltip-html={getObjectiveTooltipHtml(obj, 'infinite')}
                                className="w-6 h-6 bg-black border border-purple-500/40 cursor-help hover:border-purple-400 transition-colors rounded-[2px] overflow-hidden"
                                onClick={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'infinite')); }}
                                onTouchStart={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'infinite')); }}
                            >
                                <img src={`../common/icons/${obj.icon}`} className="w-full h-full object-contain" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* SHARED PLOT AREA — one coordinate system for grid, thresholds and bars */}
            <div className="absolute" style={plotStyle}>

                {/* Grid lines every 10 */}
                {ticks.map(tick => (
                    <div key={`tick-${tick}`} className="absolute left-0 right-0 border-t border-white/5" style={{ bottom: `${(tick / maxY) * 100}%` }}>
                        <span className="absolute -translate-y-1/2 text-[9px] text-white/25 font-sans" style={{ left: '-30px', top: 0 }}>{tick}</span>
                    </div>
                ))}

                {/* Threshold lines (finite objectives) */}
                {thresholds.map(t => {
                    const standardObjs   = thresholdMap[t].filter(obj => !hasHP(obj));
                    const structuralObjs = thresholdMap[t].filter(obj => hasHP(obj));
                    return (
                        <div key={`thresh-${t}`} className="absolute left-0 right-0 border-t border-red-500/30 border-dashed" style={{ bottom: `${(t / maxY) * 100}%` }}>
                            <span className="absolute -translate-y-1/2 text-[9px] text-red-500/70 font-bold" style={{ left: '-30px', top: 0 }}>{t}</span>

                            {standardObjs.length > 0 && (
                                <div className="absolute bottom-1 left-2 flex gap-1.5 pointer-events-auto">
                                    {standardObjs.map(obj => (
                                        <div key={obj.id || obj.objective} className="relative">
                                            <div
                                                data-tooltip-html={getObjectiveTooltipHtml(obj, 'standard')}
                                                className="w-6 h-6 bg-black border border-red-500/40 cursor-help hover:border-red-400 transition-colors rounded-[2px] overflow-hidden"
                                                onClick={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'standard')); }}
                                                onTouchStart={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'standard')); }}
                                            >
                                                <img src={`../common/icons/${obj.icon}`} className="w-full h-full object-contain" />
                                            </div>
                                            {needsExplosive(obj) && <i className="fas fa-bomb absolute -top-1 -right-1 text-[8px] text-orange-400 pointer-events-none" title="Requires explosive damage"></i>}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {structuralObjs.length > 0 && (
                                <div className="absolute bottom-1 right-2 flex gap-1.5 pointer-events-auto">
                                    {structuralObjs.map(obj => (
                                        <div key={obj.id || obj.objective} className="relative">
                                            <div
                                                data-tooltip-html={getObjectiveTooltipHtml(obj, 'structural')}
                                                className="w-6 h-6 bg-black border border-blue-500/40 cursor-help hover:border-blue-400 transition-colors rounded-[2px] overflow-hidden"
                                                onClick={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'structural')); }}
                                                onTouchStart={(e) => { e.stopPropagation(); mobile(getObjectiveTooltipHtml(obj, 'structural')); }}
                                            >
                                                <img src={`../common/icons/${obj.icon}`} className="w-full h-full object-contain" />
                                            </div>
                                            {needsExplosive(obj) && <i className="fas fa-bomb absolute -top-1 -right-1 text-[8px] text-orange-400 pointer-events-none" title="Requires explosive damage"></i>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* Bars — one group of part-bars per item, sharing the plot baseline */}
                <div className={`absolute inset-0 flex justify-around items-end pointer-events-none transition-all ${hoveredSlot ? 'z-40' : 'z-[15]'}`}>
                    {activeItems.map((item, i) => {
                        const color = window.SLOT_COLORS?.[item.slot] || '#fff';
                        const isDimmed = hoveredSlot && hoveredSlot !== item.slot;
                        return (
                            <div key={i} className="relative flex flex-col items-center justify-end h-full" style={{ minWidth: '34px' }}>
                                {/* part bars */}
                                <div className="flex items-end justify-center gap-0.5 h-full w-full">
                                    {item.parts.map((part, pi) => (
                                        <div key={pi} className="relative flex items-end justify-center h-full">
                                            <div
                                                className={`relative w-3 transition-all duration-300 cursor-crosshair border border-black/20 hover:brightness-125 pointer-events-auto shadow-lg ${isDimmed ? 'opacity-20 grayscale' : 'opacity-100'}`}
                                                style={{
                                                    height: `${Math.max(0, (part.demolition / maxY) * 100)}%`,
                                                    minHeight: '2px',
                                                    backgroundColor: color,
                                                    transform: 'translateZ(50px)'
                                                }}
                                                data-tooltip-html={getPartTooltipHtml(item, part, color)}
                                                onMouseEnter={() => setHoveredSlot(item.slot)}
                                                onMouseLeave={() => setHoveredSlot(null)}
                                                onClick={(e) => { e.stopPropagation(); mobile(getPartTooltipHtml(item, part, color)); }}
                                                onTouchStart={(e) => { e.stopPropagation(); mobile(getPartTooltipHtml(item, part, color)); }}
                                            >
                                                <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white pointer-events-none">
                                                    {part.demolition}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* single item icon below the group */}
                                <div
                                    className={`absolute pointer-events-auto cursor-help transition-all ${isDimmed ? 'opacity-20 grayscale' : 'opacity-100'}`}
                                    style={{ top: '100%', marginTop: '10px', transform: 'translateZ(50px)' }}
                                    data-tooltip-html={getBottomIconTooltipHtml(item)}
                                    onMouseEnter={() => setHoveredSlot(item.slot)}
                                    onMouseLeave={() => setHoveredSlot(null)}
                                    onClick={(e) => { e.stopPropagation(); mobile(getBottomIconTooltipHtml(item)); }}
                                    onTouchStart={(e) => { e.stopPropagation(); mobile(getBottomIconTooltipHtml(item)); }}
                                >
                                    <img src={`../common/icons/${item.icon}`} className="w-6 h-6 object-contain" />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};