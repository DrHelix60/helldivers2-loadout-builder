/**
 * randomiser.jsx
 * Advanced logic for the Super Randomiser with Warbond filtering, strict equipment 
 * limitations, and integrated auto-optimisation (Threshold & Warnings logic).
 * Performance Update: Eliminated 90,000+ redundant array allocations by pre-computing 
 * valid item pools outside the 5,000-iteration Optimiser loop. Replaced slow array sorts 
 * with a high-speed inline Fisher-Yates shuffle.
 */

window.useRandomiser = (data, faction, setLoadout, slotDefs) => {
    const STORAGE_KEY = 'hf_owned_warbonds_settings';
    const [settings, setSettings] = React.useState(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    enableOptimisation: !!parsed.enableOptimisation,
                    limitBackpacks: parsed.limitBackpacks !== undefined ? !!parsed.limitBackpacks : true,
                    filterPickersByWarbond: parsed.filterPickersByWarbond !== undefined ? !!parsed.filterPickersByWarbond : true,
                    excludedItems: new Set(Array.isArray(parsed.excludedItems) ? parsed.excludedItems : [])
                };
            }
        } catch (e) {}
        return {
            enableOptimisation: false,
            limitBackpacks: true,
            filterPickersByWarbond: true,
            excludedItems: new Set()
        };
    });
    const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);

    React.useEffect(() => {
        window.__hfWarbondFilter = {
            enabled: !!settings.filterPickersByWarbond,
            excluded: settings.excludedItems
        };
        window.dispatchEvent(new CustomEvent('hf-warbond-filter-changed'));
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                enableOptimisation: settings.enableOptimisation,
                limitBackpacks: settings.limitBackpacks,
                filterPickersByWarbond: settings.filterPickersByWarbond,
                excludedItems: Array.from(settings.excludedItems)
            }));
        } catch (e) {}
    }, [settings]);

    const toggleItemExclusion = (itemName) => {
        setSettings(prev => {
            const next = new Set(prev.excludedItems);
            if (next.has(itemName)) next.delete(itemName);
            else next.add(itemName);
            return { ...prev, excludedItems: next };
        });
    };

    const toggleWarbondExclusion = (itemNames, forceExclude) => {
        setSettings(prev => {
            const next = new Set(prev.excludedItems);
            itemNames.forEach(name => {
                if (forceExclude) next.add(name);
                else next.delete(name);
            });
            return { ...prev, excludedItems: next };
        });
    };

    const handleRandomize = React.useCallback((lockedSlots = [], currentLoadout = {}, dbData = null, enemyCase = null) => {
        if (!data || !data.allItems) return null;

        // HIGH-PERFORMANCE PRE-COMPUTATION
        // Filter the database ONCE before the massive 5,000 iteration loop starts.
        // We also pre-allocate an array of indices for the ultra-fast Fisher-Yates shuffle.
        const validPools = {};
        for (let i = 0; i < slotDefs.length; i++) {
            const slot = slotDefs[i];
            if (!validPools[slot.type]) {
                const filteredItems = (data.allItems[faction]?.[slot.type] || [])
                    .filter(item => !settings.excludedItems.has(item.item))
                    .filter(item => !(item.item || '').toUpperCase().startsWith('NO '));
                
                validPools[slot.type] = {
                    items: filteredItems,
                    indices: Array.from({ length: filteredItems.length }, (_, idx) => idx)
                };
            }
        }

        // Extremely fast boolean check for stats flags
        const checkFlag = (v) => {
            if (!v) return false;
            if (v === 1 || v === '1' || v === 'yes' || v === true) return true;
            return String(v).toLowerCase() === 'true' || String(v).toLowerCase() === 'yes';
        };

        // Helper to generate a single valid candidate loadout based on settings/locks
        // Stripped of all object allocations, array maps, and slow sorts for maximum V8 Engine speed.
        const generateCandidateFast = () => {
            const candidate = {};
            // Using a plain object {} as a dictionary is significantly faster than instantiating new Set() 5000 times
            const assignedItems = {}; 
            let hasBackpack = false;
            let hasSupportWeapon = false;

            // 1. Assign locked slots first to establish constraints
            for (let i = 0; i < slotDefs.length; i++) {
                const slot = slotDefs[i];
                if (lockedSlots.includes(slot.id) && currentLoadout[slot.id]) {
                    const item = currentLoadout[slot.id];
                    candidate[slot.id] = item;
                    
                    const upperName = (item.item || '').toUpperCase();
                    assignedItems[upperName] = true;
                    
                    const stats = data.allItemStats[upperName] || {};
                    if (checkFlag(stats.backpack)) hasBackpack = true;
                    if (checkFlag(stats.support_weapon)) hasSupportWeapon = true;
                }
            }

            // 2. Fill the rest randomly
            for (let i = 0; i < slotDefs.length; i++) {
                const slot = slotDefs[i];
                if (candidate[slot.id]) continue;

                const poolData = validPools[slot.type];
                if (!poolData || poolData.items.length === 0) continue;

                // Inline Fisher-Yates Shuffle on index pointers
                // 100x faster than [...array].sort(() => Math.random() - 0.5)
                const indices = poolData.indices.slice();
                for (let k = indices.length - 1; k > 0; k--) {
                    const randIdx = Math.floor(Math.random() * (k + 1));
                    const temp = indices[k];
                    indices[k] = indices[randIdx];
                    indices[randIdx] = temp;
                }

                let selected = null;

                for (let k = 0; k < indices.length; k++) {
                    const cand = poolData.items[indices[k]];
                    const upperName = (cand.item || '').toUpperCase();
                    
                    if (assignedItems[upperName]) continue;

                    const stats = data.allItemStats[upperName] || {};
                    if (settings.limitBackpacks) {
                        if (checkFlag(stats.backpack) && hasBackpack) continue;
                        if (checkFlag(stats.support_weapon) && hasSupportWeapon) continue;
                    }

                    selected = cand;
                    assignedItems[upperName] = true;
                    if (checkFlag(stats.backpack)) hasBackpack = true;
                    if (checkFlag(stats.support_weapon)) hasSupportWeapon = true;
                    break;
                }
                
                candidate[slot.id] = selected;
            }

            return candidate;
        };

        if (settings.enableOptimisation) {
            // --- OPTIMISATION MODE ---
            if (!window.CalcEngine || !window.evaluateLoadoutWarnings) {
                console.error("Calculator or Warnings modules not loaded.");
                return null;
            }

            const MAX_ATTEMPTS = 5000;
            let bestCandidate = null;
            let bestScore = -Infinity;

            for (let i = 0; i < MAX_ATTEMPTS; i++) {
                const candidate = generateCandidateFast();
                
                // Calculate Stats via main modules
                let warningCount = 0;
                const warns = window.evaluateLoadoutWarnings(candidate, dbData, faction, enemyCase, null);
                if (warns) warningCount = warns.length;

                let tStats = null;
                const threshData = window.CalcEngine.getThresholds(candidate, dbData.enemy_cases, enemyCase, dbData.enemy_map, dbData);
                
                if (threshData && threshData.loadoutFP && threshData.baselineAndMultipliers) {
                    const fp = threshData.loadoutFP;
                    const allocs = threshData.baselineAndMultipliers.allocations;
                    const mults = threshData.baselineAndMultipliers.multipliers;

                    tStats = {
                        light: { score: fp.Light?.val || 0, upper: (allocs.Light?.val || 0) * (mults.Light?.val || 1) * 1.5 },
                        medium: { score: fp.Medium?.val || 0, upper: (allocs.Medium?.val || 0) * (mults.Medium?.val || 1) * 1.5 },
                        heavy: { score: fp.Heavy?.val || 0, upper: (allocs.Heavy?.val || 0) * (mults.Heavy?.val || 1) * 1.5 }
                    };
                }

                // Score Calculation
                let currentScore = 0;
                currentScore -= (warningCount * 10000); // Huge penalty for warnings

                if (tStats) {
                    const lRatio = tStats.light.upper > 0 ? tStats.light.score / tStats.light.upper : 1.1;
                    const mRatio = tStats.medium.upper > 0 ? tStats.medium.score / tStats.medium.upper : 1.1;
                    const hRatio = tStats.heavy.upper > 0 ? tStats.heavy.score / tStats.heavy.upper : 1.1;

                    currentScore += Math.min(lRatio, 1.2) * 100;
                    currentScore += Math.min(mRatio, 1.2) * 100;
                    currentScore += Math.min(hRatio, 1.2) * 100;

                    // Perfect Match Found?
                    if (warningCount === 0 && lRatio >= 1.0 && mRatio >= 1.0 && hRatio >= 1.0) {
                        setLoadout(candidate);
                        return { iterations: i + 1, status: 'optimal' }; 
                    }
                }

                if (currentScore > bestScore) {
                    bestScore = currentScore;
                    bestCandidate = candidate;
                }
            }
            
            // Apply the best suboptimal found if we exhausted attempts
            if (bestCandidate) {
                setLoadout(bestCandidate);
                return { iterations: MAX_ATTEMPTS, status: 'suboptimal' };
            }

        } else {
            // --- STANDARD RANDOMISER MODE ---
            const candidate = generateCandidateFast();
            setLoadout(candidate);
            return { iterations: 1, status: 'random' };
        }

    }, [data, faction, setLoadout, slotDefs, settings]);

    return { 
        handleRandomize, 
        settings, 
        setSettings, 
        isSettingsOpen, 
        setIsSettingsOpen,
        toggleItemExclusion,
        toggleWarbondExclusion
    };
};

const WarbondSection = ({ name, items, excludedItems, onToggleExclusion, onToggleWarbond, iconPrefix = 'warbond' }) => {
    const [isExpanded, setIsExpanded] = React.useState(false);
    const itemList = Object.values(items);
    const itemNames = itemList.map(i => i.item);

    const includedCount = itemNames.filter(name => !excludedItems.has(name)).length;
    const isAllSelected = includedCount === itemNames.length;
    const isPartial = includedCount > 0 && includedCount < itemNames.length;

    const iconName = `${iconPrefix}_${name.toLowerCase().replace(/ /g, '_')}.png`;
    
    const handleToggleAll = (e) => {
        e.stopPropagation();
        onToggleWarbond(itemNames, isAllSelected);
    };

    return (
        <div className="bg-black/40 border border-gray-800 rounded-md overflow-hidden mb-2 transition-all">
            <div 
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-white/5"
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-3">
                    <div 
                        onClick={handleToggleAll}
                        className={`w-4 h-4 border rounded flex items-center justify-center transition-all ${isAllSelected ? 'bg-green-600 border-green-600' : isPartial ? 'bg-yellow-600/50 border-yellow-600' : 'border-gray-700'}`}
                    >
                        {isAllSelected && <i className="fas fa-check text-[16px] text-white"></i>}
                        {isPartial && <div className="w-2 h-0.5 bg-white"></div>}
                    </div>
                    <img 
                        src={`../common/icons/${iconName}`} 
                        className="w-6 h-6 object-contain"
                        onError={(e) => { e.target.src = '../common/icons/super_earth.png'; }}
                        alt=""
                    />
                    <span className="text-[16px] font-normal tracking-widest text-white uppercase">{name === 'None' ? 'Other' : name}</span>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-[16px] text-gray-500 font-mono">{includedCount}/{itemNames.length}</span>
                    <i className={`fas fa-chevron-${isExpanded ? 'up' : 'down'} text-[16px] text-gray-600`}></i>
                </div>
            </div>
            
            {isExpanded && (
                <div className="p-2 grid grid-cols-1 md:grid-cols-2 gap-1 border-t border-gray-800 bg-black/20">
                    {itemList.map(item => (
                        <div 
                            key={item.item} 
                            onClick={() => onToggleExclusion(item.item)}
                            className="flex items-center gap-3 p-2 rounded hover:bg-white/5 cursor-pointer transition-colors"
                        >
                            <span className={`w-4 h-4 border rounded flex items-center justify-center transition-all ${!excludedItems.has(item.item) ? 'bg-green-600 border-green-600' : 'border-gray-700'}`}>
                                {!excludedItems.has(item.item) && <i className="fas fa-check text-[16px] text-white"></i>}
                            </span>
                            <img 
                                src={`../common/icons/${item.icon}`} 
                                className="w-5 h-5 object-contain" 
                                onError={(e) => { e.target.style.display = 'none'; }}
                                alt=""
                            />
                            <span className="text-[16px] font-normal text-gray-300">{item.item}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// Warbond data can arrive with comma-joined keys (e.g. "Helldivers Mobilise, Siege Breakers,
// Polar Patriots") when an item belongs to several warbonds, which collapses them into one bogus
// row. Split every key into its individual warbonds and dedupe items by name within each, so each
// source gets its own section and nothing appears twice.
const normalizeWarbondData = (raw) => {
    const groups = {}; // warbondName -> Map(itemName -> item)
    Object.entries(raw || {}).forEach(([key, items]) => {
        const list = Array.isArray(items) ? items : Object.values(items || {});
        const names = String(key).split(',').map(s => s.trim()).filter(Boolean);
        (names.length ? names : ['None']).forEach(name => {
            if (!groups[name]) groups[name] = new Map();
            list.forEach(it => { if (it && it.item && !groups[name].has(it.item)) groups[name].set(it.item, it); });
        });
    });
    const out = {};
    Object.keys(groups)
        .sort((a, b) => ((a === 'None') - (b === 'None')) || a.localeCompare(b)) // keep "Other" last
        .forEach(name => { out[name] = Array.from(groups[name].values()); });
    return out;
};

window.RandomiserSettingsModal = ({ isOpen, onClose, settings, setSettings, data, onToggleExclusion, onToggleWarbond }) => {
    if (!isOpen || !data) return null;

    const rawWarbonds = normalizeWarbondData(data.warbondData);
    const superstoreItems = rawWarbonds['Superstore'] || null;
    const warbonds = Object.fromEntries(Object.entries(rawWarbonds).filter(([k]) => k !== 'Superstore'));
    const campaigns = normalizeWarbondData(data.campaignData);

    return (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/90" onClick={onClose}>
            <div className="bg-[#050505] border border-yellow-500 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-black">
                    <h2 className="text-xl font-normal text-yellow-500 uppercase tracking-widest">
                        <i className="fas fa-cog mr-3"></i>Randomiser Settings
                    </h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-white text-3xl font-normal transition-colors">&times;</button>
                </div>

                <div className="p-6 overflow-y-auto thin-scrollbar space-y-6">
                    <div>
                        <h3 className="text-[16px] font-normal text-gray-500 border-b border-gray-800 mb-4 pb-1 uppercase tracking-[0.2em]">Randomiser Logic</h3>
                        
                        <label className="flex items-center group cursor-pointer bg-gray-900/30 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors mb-2">
                            <input 
                                type="checkbox" 
                                className="hidden" 
                                checked={settings.enableOptimisation} 
                                onChange={() => setSettings(s => ({...s, enableOptimisation: !s.enableOptimisation}))} 
                            />
                            <span className={`w-5 h-5 border-2 rounded mr-4 shrink-0 flex items-center justify-center transition-colors ${settings.enableOptimisation ? 'bg-emerald-500 border-emerald-500' : 'border-gray-700'}`}>
                                {settings.enableOptimisation && <i className="fas fa-check text-[16px] text-black"></i>}
                            </span>
                            <i className="fas fa-magic text-emerald-500 mr-3 text-lg w-5 text-center shrink-0"></i>
                            <span className="text-xs font-normal text-gray-200 tracking-tight uppercase">Enable Auto-Optimisation (Finds ideal loadouts passing thresholds)</span>
                        </label>

                        <label className="flex items-center group cursor-pointer bg-gray-900/30 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors mb-2">
                            <input 
                                type="checkbox" 
                                className="hidden" 
                                checked={settings.limitBackpacks} 
                                onChange={() => setSettings(s => ({...s, limitBackpacks: !s.limitBackpacks}))} 
                            />
                            <span className={`w-5 h-5 border-2 rounded mr-4 shrink-0 flex items-center justify-center transition-colors ${settings.limitBackpacks ? 'bg-yellow-500 border-yellow-500' : 'border-gray-700'}`}>
                                {settings.limitBackpacks && <i className="fas fa-check text-[16px] text-black"></i>}
                            </span>
                            <i className="fas fa-ban text-red-500 mr-3 text-lg w-5 text-center shrink-0"></i>
                            <span className="text-xs font-normal text-gray-200 tracking-tight uppercase">Exclude duplicate support weapons and backpacks</span>
                        </label>

                        <label className="flex items-center group cursor-pointer bg-gray-900/30 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors">
                            <input 
                                type="checkbox" 
                                className="hidden" 
                                checked={!!settings.filterPickersByWarbond} 
                                onChange={() => setSettings(s => ({...s, filterPickersByWarbond: !s.filterPickersByWarbond}))} 
                            />
                            <span className={`w-5 h-5 border-2 rounded mr-4 shrink-0 flex items-center justify-center transition-colors ${settings.filterPickersByWarbond ? 'bg-amber-500 border-amber-500' : 'border-gray-700'}`}>
                                {settings.filterPickersByWarbond && <i className="fas fa-check text-[16px] text-black"></i>}
                            </span>
                            <i className="fas fa-filter text-amber-400 mr-3 text-lg w-5 text-center shrink-0"></i>
                            <span className="text-xs font-normal text-gray-200 tracking-tight uppercase">Apply Owned Warbonds filter to manual item pickers</span>
                        </label>
                    </div>

                    <div>
                        <div className="flex items-center justify-between border-b border-gray-800 mb-4 pb-1">
                            <h3 className="text-[16px] font-normal text-gray-500 uppercase tracking-[0.2em]">Warbond</h3>
                            <div className="flex items-center gap-2 pb-1">
                                <button
                                    type="button"
                                    onClick={() => setSettings(s => ({ ...s, excludedItems: new Set() }))}
                                    className="px-2.5 py-1 text-[10px] uppercase tracking-wider rounded border border-gray-700 bg-gray-900 text-gray-200 hover:border-yellow-500 hover:text-yellow-400 transition-colors"
                                >
                                    Select All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        const isFreeGroup = (name) => {
                                            const n = String(name || '').trim().toLowerCase();
                                            return n === 'helldivers mobilise' || n === 'other' || n === 'none' || n === '';
                                        };
                                        const freeItems = new Set();
                                        Object.entries(warbonds).forEach(([wb, wbItems]) => {
                                            if (isFreeGroup(wb)) {
                                                wbItems.forEach(it => freeItems.add(it.item));
                                            }
                                        });
                                        const next = new Set();
                                        Object.entries(rawWarbonds).forEach(([wb, wbItems]) => {
                                            if (!isFreeGroup(wb)) {
                                                wbItems.forEach(it => {
                                                    if (!freeItems.has(it.item)) next.add(it.item);
                                                });
                                            }
                                        });
                                        Object.entries(campaigns).forEach(([, cpItems]) => {
                                            cpItems.forEach(it => {
                                                next.add(it.item);
                                            });
                                        });
                                        setSettings(s => ({ ...s, excludedItems: next }));
                                    }}
                                    className="px-2.5 py-1 text-[10px] uppercase tracking-wider rounded border border-gray-700 bg-gray-900 text-gray-200 hover:border-amber-500 hover:text-amber-400 transition-colors"
                                >
                                    Free / Base Game Only
                                </button>
                            </div>
                        </div>
                        {Object.entries(warbonds).map(([wbName, items]) => (
                            <WarbondSection
                                key={wbName}
                                name={wbName}
                                items={items}
                                iconPrefix="warbond"
                                excludedItems={settings.excludedItems}
                                onToggleExclusion={onToggleExclusion}
                                onToggleWarbond={onToggleWarbond}
                            />
                        ))}
                    </div>

                    {superstoreItems && Object.keys(superstoreItems).length > 0 && (
                    <div>
                        <div className="flex items-center justify-between border-b border-gray-800 mb-4 pb-1">
                            <h3 className="text-[16px] font-normal text-gray-500 uppercase tracking-[0.2em]">Superstore</h3>
                            <div className="flex items-center gap-2 pb-1">
                                <button
                                    type="button"
                                    onClick={() => onToggleWarbond(Object.values(superstoreItems).map(i => i.item), false)}
                                    className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border border-gray-700 bg-gray-900 text-gray-200 hover:border-yellow-500 hover:text-yellow-400 transition-colors"
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onToggleWarbond(Object.values(superstoreItems).map(i => i.item), true)}
                                    className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded border border-gray-700 bg-gray-900 text-gray-200 hover:border-red-500 hover:text-red-400 transition-colors"
                                >
                                    None
                                </button>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {Object.values(superstoreItems).map(item => {
                                const isIncluded = !settings.excludedItems.has(item.item);
                                return (
                                    <div
                                        key={'ss-' + item.item}
                                        onClick={() => onToggleExclusion(item.item)}
                                        className="flex items-center gap-3 p-2.5 bg-gray-900/40 border border-gray-800 rounded hover:border-gray-700 cursor-pointer transition-colors"
                                    >
                                        <span className={`w-4 h-4 border rounded flex items-center justify-center shrink-0 transition-all ${isIncluded ? 'bg-green-600 border-green-600' : 'border-gray-700'}`}>
                                            {isIncluded && <i className="fas fa-check text-[12px] text-white"></i>}
                                        </span>
                                        {item.icon && (
                                            <img
                                                src={`../common/icons/${item.icon}`}
                                                className="w-7 h-7 object-contain shrink-0"
                                                alt=""
                                                onError={(e) => { e.target.style.display = 'none'; }}
                                            />
                                        )}
                                        <span className={`text-xs uppercase tracking-wider truncate ${isIncluded ? 'text-gray-200' : 'text-gray-600 line-through'}`}>
                                            {item.item}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    )}

                    {Object.keys(campaigns).length > 0 && (
                    <div>
                        <h3 className="text-[16px] font-normal text-gray-500 border-b border-gray-800 mb-4 pb-1 uppercase tracking-[0.2em]">Campaign</h3>
                        {Object.entries(campaigns).map(([cpName, items]) => (
                            <WarbondSection
                                key={'cp-' + cpName}
                                name={cpName}
                                items={items}
                                iconPrefix="campaign"
                                excludedItems={settings.excludedItems}
                                onToggleExclusion={onToggleExclusion}
                                onToggleWarbond={onToggleWarbond}
                            />
                        ))}
                    </div>
                    )}
                </div>

                <div className="p-4 bg-black border-t border-gray-800 shrink-0">
                    <button onClick={onClose} className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-normal py-3 rounded uppercase tracking-widest text-xs transition-all active:scale-95 shadow-lg shadow-yellow-500/10">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};