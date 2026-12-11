/**
 * warnings.jsx
 * Centralised engine for generating tactical warnings and the UI component for displaying them.
 * Updated: Warning details to 14px darker off-white, yellow highlighting active, forced triangle icons.
 */

// --- WARNING EVALUATION LOGIC ---

window.evaluateLoadoutWarnings = (loadout, dbData, faction, selectedCase, chartStats) => {
    const warnings = [];
    
    // Safety Check
    if (!loadout || !dbData) return warnings;

    // 1. EXTRACT VALID ITEMS
    const validItems = Object.values(loadout).filter(obj => 
        obj && obj.item && !obj.item.toUpperCase().startsWith('NO ')
    );

    if (validItems.length === 0) return warnings;

    // Helper: DB flags can arrive as 'yes', 1, '1', or true depending on PHP casting
    const isYes = (v) => v === 'yes' || v === 'Yes' || v == 1 || v === true;

    // 2. DUPLICATE ITEM CHECK
    const itemCounts = {};
    validItems.forEach(obj => {
        const name = obj.item;
        itemCounts[name] = (itemCounts[name] || 0) + 1;
    });

    for (const name in itemCounts) {
        if (itemCounts[name] > 1) {
            warnings.push({
                title: "Duplicate Equipment",
                message: `[${name}] selected multiple times. Multi-carry not permitted.`,
                type: "red"
            });
        }
    }

    // 3. EQUIPMENT CHECKS
    let backpackCount = 0;
    let supportWeaponCount = 0;
    let disposableCount = 0;
    let exosuitCount = 0;
    
    const backpackItems = [];
    const supportItems = [];

    validItems.forEach(item => {
        const upperName = item.item.toUpperCase();
        
        if (isYes(item.backpack)) {
            backpackCount++;
            backpackItems.push(item.item);
        }
        if (upperName.includes('EXOSUIT')) exosuitCount++;
        
        if (isYes(item.support_weapon)) {
            if (isYes(item.disposable)) {
                disposableCount++;
            } else {
                supportWeaponCount++;
                supportItems.push(item.item);
            }
        }
    });

    if (backpackCount > 1) {
        warnings.push({
            title: "Backpack Overload",
            message: `You can only wear one backpack. Responsible items: [${backpackItems.join(', ')}].`,
            type: "red"
        });
    }

    if (exosuitCount > 1) {
        warnings.push({
            title: "Multiple Exosuits",
            message: "Standard mission regulations strictly permit only one Exosuit per loadout.",
            type: "red"
        });
    }

    if (supportWeaponCount > 1) {
        warnings.push({
            title: "Multiple Support Weapons",
            message: `You have multiple non-disposable support weapons selected. Items: [${supportItems.join(', ')}].`,
            type: "red"
        });
    }

    if (supportWeaponCount > 0 && disposableCount > 0) {
        warnings.push({
            title: "Redundant Support Weapon",
            message: "You have a disposable support weapon alongside a standard one. Ensure this is intentional.",
            type: "orange"
        });
    }

    // 4. PERFORMANCE & FACTION CHECKS
    
    // Short Range Check
    let shortRangeScore = 0;
    validItems.forEach(item => {
        let sr = parseFloat(item.short_range || dbData?.item_metrics?.[item.item]?.short_range || 0);
        if (!isNaN(sr)) shortRangeScore += sr;
    });

    const shortRangePct = (shortRangeScore / 45) * 100;
    if (shortRangePct > 0 && shortRangePct < 25) {
        warnings.push({
            title: "Low Short-Range Power",
            message: `Short-range effectiveness is quite low (${shortRangePct.toFixed(0)}%). You may struggle significantly in close quarters.`,
            type: "orange"
        });
    }

    // Dynamic Keys based on Faction
    let spawnerKey, spawnerName, spawnerTarget;
    let eliteKey, eliteName;

    if (faction === 'bugs') {
        spawnerKey = 'hole'; spawnerName = 'Bug Holes'; spawnerTarget = 4;
        eliteKey = 'stalker'; eliteName = 'Stalkers';
    } else if (faction === 'bots') {
        spawnerKey = 'fabricator'; spawnerName = 'Fabricators'; spawnerTarget = 3;
        eliteKey = 'gunship'; eliteName = 'Gunships';
    } else {
        spawnerKey = 'ground_ships_body'; spawnerName = 'Ground Ships'; spawnerTarget = 3;
        eliteKey = 'stingray'; eliteName = 'Stingrays';
    }

    // Spawner Destruction Check
    let spawnerScore = 0;
    const spawnerContributors = [];
    validItems.forEach(item => {
        let score = parseFloat(item[spawnerKey] || 0);
        if (score > 0) {
            spawnerScore += score;
            spawnerContributors.push(item.item);
        }
    });

    if (spawnerScore < spawnerTarget) {
        warnings.push({
            title: `Poor ${spawnerName} Destruction`,
            message: `Total Score: ${spawnerScore.toFixed(1)}. Only [${spawnerContributors.join(', ') || 'None'}] provide demolition. Recommended: ${spawnerTarget.toFixed(1)}+.`,
            type: "orange"
        });
    }

    // Elite Defence Check
    let eliteScore = 0;
    const eliteContributors = [];
    validItems.forEach(item => {
        let score = parseFloat(item[eliteKey] || 0);
        if (score > 0) {
            eliteScore += score;
            eliteContributors.push(item.item);
        }
    });

    const eliteTarget = 3;
    if (eliteScore < eliteTarget) {
        warnings.push({
            title: `Weakness: ${eliteName}`,
            message: `Total Base Score: ${eliteScore.toFixed(1)} — need ${eliteTarget.toFixed(1)}+ to reliably counter them. Sources: [${eliteContributors.join(', ') || 'None'}].`,
            type: "orange"
        });
    }

    return warnings;
};

// --- UI COMPONENT ---

window.WarningsPanel = ({ warnings }) => {
    // Dynamically highlights any text injected inside square brackets [like this] to yellow
    const renderMessage = (text) => {
        if (!text) return null;
        return text.split(/\[(.*?)\]/g).map((part, i) => {
            if (i % 2 === 1) {
                return <span key={i} className="text-yellow-400">{part}</span>;
            }
            return <span key={i}>{part}</span>;
        });
    };

    return (
        <div className="flex flex-col h-full overflow-y-auto custom-scrollbar bg-black p-[1px] font-sans" style={{ fontFamily: '"Inter", sans-serif' }}>
            <div className="border-b border-[#222] pb-1 mb-1 text-gray-400 tracking-widest uppercase text-[10px] w-full text-left">
                Active Warnings
            </div>
            
            {!warnings || warnings.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full opacity-20">
                    <i className="fas fa-check-circle text-3xl mb-2 text-white"></i>
                    <p className="text-[10px] uppercase text-white mt-2">Optimal Configuration</p>
                </div>
            ) : (
                <div className="space-y-4 px-1 mt-1">
                    {warnings.map((w, idx) => {
                        const colorClass = w.type === 'red' ? 'text-red-500' : 'text-orange-500';
                        // Forced to hazard triangle
                        const icon = 'fa-exclamation-triangle';
                        
                        return (
                            <div key={idx} className="flex items-start gap-3 animate-in slide-in-from-bottom-2 duration-300">
                                <i className={`fas ${icon} ${colorClass} mt-1 text-sm`}></i>
                                <div>
                                    <h4 className={`${colorClass} text-[18px] uppercase tracking-tighter leading-none mb-1.5`}>{w.title}</h4>
                                    {/* 14px darker off-white for description, highlighting brackets yellow */}
                                    <p className="text-gray-400 text-[14px] leading-tight font-sans">{renderMessage(w.message)}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};