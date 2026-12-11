/**
 * item_persistence.jsx
 * Handles session-based persistence for loadout selections.
 * Synchronizes the current loadout state with sessionStorage under the 
 * key 'helldivers-builder-selections'.
 * Fixes: Re-aligned the function arguments to correctly map all 9 incoming variables 
 * from calc_engine.jsx, allowing the scenario Case Dropdown to save and restore.
 */

window.usePersistence = (loadout, setLoadout, faction, setFaction, selectedCaseName, setSelectedCaseName, dbData, loading, hasParsedUrl) => {
    const SESSION_KEY = 'helldivers-builder-selections';
    const [hasRestored, setHasRestored] = React.useState(false);

    // --- 1. RESTORE ON INITIAL LOAD ---
    React.useEffect(() => {
        // We only attempt restoration once per session load:
        // - Data must be loaded (loading is false and dbData has items)
        // - We haven't already completed restoration in this session
        if (!loading && dbData?.loadout_items?.length > 0 && !hasRestored) {
            
            // Safety check: If there's a share link, it MUST take priority.
            // We mark as restored instantly so we start saving the shared loadout instead.
            const urlParams = new URLSearchParams(window.location.search);
            if (urlParams.has('v') || urlParams.has('teamdata')) {
                setHasRestored(true);
                return;
            }
            
            const savedData = sessionStorage.getItem(SESSION_KEY);
            if (savedData) {
                try {
                    const { faction: savedFaction, selections, caseName } = JSON.parse(savedData);

                    // Ensure Factions Sync First
                    if (savedFaction && savedFaction !== faction) {
                        setFaction(savedFaction);
                        // Let the state update finish, the component will re-render, and this effect will fire again safely.
                        return; 
                    }

                    // Restore the Scenario / Case Dropdown
                    if (caseName && setSelectedCaseName) {
                        // Make sure the case actually exists in the current faction database before committing it
                        const validCases = dbData.enemy_cases ? dbData.enemy_cases.map(c => c.case_name) : [];
                        if (validCases.includes(caseName)) {
                            setSelectedCaseName(caseName);
                        }
                    }

                    // Restore Equipment Selections
                    if (selections && typeof selections === 'object') {
                        const restoredLoadout = { ...loadout };
                        let matchCount = 0;

                        Object.entries(selections).forEach(([slotId, itemName]) => {
                            const itemObj = dbData.loadout_items.find(i => (i.item || '').toUpperCase() === (itemName || '').toUpperCase());
                            if (itemObj) {
                                restoredLoadout[slotId] = itemObj;
                                matchCount++;
                            }
                        });

                        if (matchCount > 0) {
                            setLoadout(restoredLoadout);
                        }
                    }
                } catch (e) {
                    console.warn("Persistence Restore Error:", e);
                }
            }
            
            // Mark as restored so we don't keep overwriting user changes with session data
            setHasRestored(true);
        }
    }, [loading, dbData, hasRestored, faction, setFaction, loadout, setLoadout, setSelectedCaseName]);

    // --- 2. SAVE ON CHANGES ---
    React.useEffect(() => {
        // Only save after the initial restoration check has finished to avoid saving empty states
        if (loading || !hasRestored) return;

        const simplifiedSelections = {};
        Object.keys(loadout).forEach(slotId => {
            if (loadout[slotId]?.item) {
                simplifiedSelections[slotId] = loadout[slotId].item;
            }
        });

        const dataToSave = {
            faction,
            caseName: selectedCaseName, // Captures case selections securely
            selections: simplifiedSelections,
            updatedAt: Date.now()
        };

        sessionStorage.setItem(SESSION_KEY, JSON.stringify(dataToSave));
    }, [loadout, faction, selectedCaseName, loading, hasRestored]);
};