/**
 * calc_engine.jsx
 * App Shell — state management, data fetching, and layout routing.
 * 
 * KEY ARCHITECTURE: All faction changes go through loadFactionData() which fetches
 * data FIRST then batches setFaction + setDbData + setLoadout in one render.
 * This prevents any intermediate render where faction and dbData are mismatched.
 */

const { useState, useEffect, useMemo, useTransition } = React;

// --- STRICT HOOK FALLBACKS ---
if (typeof window.usePersistence !== 'function') {
    window.usePersistence = () => {
        React.useState(false);
        React.useEffect(() => {}, []);
        React.useEffect(() => {}, []);
    };
}
if (typeof window.useRandomiserPersistence !== 'function') {
    window.useRandomiserPersistence = () => {
        React.useState(false);
        React.useEffect(() => {}, []);
        React.useEffect(() => {}, []);
    };
}
if (typeof window.useGlobalTooltip !== 'function') {
    window.useGlobalTooltip = () => {
        const [v, s] = React.useState(null);
        React.useEffect(() => {}, [v]);
        return { tooltipHtml: v, setTooltipHtml: s };
    };
}

const SLOTS = [
    { id: 'primary', placeholder: 'NO PRIMARY', type: 'primary' },
    { id: 'secondary', placeholder: 'NO SECONDARY', type: 'secondary' },
    { id: 'grenade', placeholder: 'NO GRENADE', type: 'grenade' },
    { id: 'strat1', placeholder: 'NO STRATAGEM 1', type: 'stratagem' },
    { id: 'strat2', placeholder: 'NO STRATAGEM 2', type: 'stratagem' },
    { id: 'strat3', placeholder: 'NO STRATAGEM 3', type: 'stratagem' },
    { id: 'strat4', placeholder: 'NO STRATAGEM 4', type: 'stratagem' },
    { id: 'armour', placeholder: 'NO ARMOUR', type: 'armour' },
    { id: 'booster', placeholder: 'NO BOOSTER', type: 'booster' },
];

const FACTIONS = ['bugs', 'bots', 'squids'];

const getInitialFaction = () => {
    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('v');
    if (vParam) {
        try {
            let b64 = vParam.replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4) b64 += '=';
            const payload = JSON.parse(atob(b64));
            if (payload && typeof payload[0] === 'number') return FACTIONS[payload[0]] || 'bugs';
        } catch (e) { console.error("Failed to parse initial URL faction", e); }
    }
    const teamParam = params.get('teamdata');
    if (teamParam) {
        try {
            const json = decodeURIComponent(
                atob(teamParam).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
            );
            if (JSON.parse(json).f) return JSON.parse(json).f.toLowerCase();
        } catch (e) {}
    }
    // Read from sessionStorage (same key usePersistence uses)
    try {
        const stored = sessionStorage.getItem('helldivers-builder-selections');
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.faction && FACTIONS.includes(parsed.faction)) return parsed.faction;
        }
    } catch (e) {}
    return 'bugs';
};

const getInitialCase = () => {
    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('v');
    if (vParam) {
        try {
            let b64 = vParam.replace(/-/g, '+').replace(/_/g, '/');
            while (b64.length % 4) b64 += '=';
            const payload = JSON.parse(atob(b64));
            if (Array.isArray(payload) && typeof payload[1] === 'string') return payload[1];
        } catch (e) {}
    }
    const teamParam = params.get('teamdata');
    if (teamParam) {
        try {
            const json = decodeURIComponent(
                atob(teamParam).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
            );
            if (JSON.parse(json).c) return JSON.parse(json).c;
        } catch (e) {}
    }
    // Read from sessionStorage
    try {
        const stored = sessionStorage.getItem('helldivers-builder-selections');
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.caseName) return parsed.caseName;
        }
    } catch (e) {}
    return null;
};

const App = () => {
    const { useRandomiser, RandomiserSettingsModal, LoadoutPanel, useLoadouts, useShareManager, MobileLayout } = window;
    
    const [faction, setFaction] = useState(getInitialFaction());
    const [loading, setLoading] = useState(true);
    const [selectedCaseName, setSelectedCaseName] = useState(getInitialCase()); 
    const [loadout, setLoadout] = useState({ primary: null, secondary: null, grenade: null, strat1: null, strat2: null, strat3: null, strat4: null, armour: null, booster: null });
    const [dbData, setDbData] = useState({ loadout_items: [], enemy_cases: [], enemy_map: {}, warbond_data: {}, item_stats: {} });
    const [activeTrace, setActiveTrace] = useState(null);
    const [alerts, setAlerts] = useState({ conditions: null, warnings: [] });
    
    const [isLoadoutPanelOpen, setIsLoadoutPanelOpen] = useState(false);
    const [isRandomiserMode, setIsRandomiserMode] = useState(false);
    const [lockedSlots, setLockedSlots] = useState([]);
    const [hasParsedUrl, setHasParsedUrl] = useState(false);
    const [shareStatus, setShareStatus] = useState(null);
    const [optiToast, setOptiToast] = useState(null);

    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const [isPending, startTransition] = useTransition();

    // --- TEAM STATE ---
    const [isTeamMode, setIsTeamMode] = useState(() => new URLSearchParams(window.location.search).has('teamdata'));
    const [hasLoadedTeam, setHasLoadedTeam] = useState(() => new URLSearchParams(window.location.search).has('teamdata'));
    const [teamStats, setTeamStats] = useState(null); 
    const [teamLoadouts, setTeamLoadouts] = useState([null, null, null, null]);

    const { generateShareLink, parseShareUrl } = useShareManager ? useShareManager() : {};

    window.usePersistence(loadout, setLoadout, faction, setFaction, selectedCaseName, setSelectedCaseName, dbData, loading, hasParsedUrl);
    const { tooltipHtml: panelTooltipHtml, setTooltipHtml: setPanelTooltipHtml } = window.useGlobalTooltip(isMobile);
    window.setSidebarTrace = setActiveTrace;
    if (!window.FactionDataCache) window.FactionDataCache = {};

    // ═══════════════════════════════════════════════════════════════
    //  CORE: loadFactionData — the ONLY way faction data should load.
    //  Fetches data FIRST, then batches ALL state updates together.
    //  React 18 renders once — faction, dbData, and loadout always match.
    // ═══════════════════════════════════════════════════════════════
    const loadFactionData = React.useCallback(async (targetFaction, loadoutOverride) => {
        let json;
        if (window.FactionDataCache[targetFaction]) {
            json = window.FactionDataCache[targetFaction];
        } else {
            setLoading(true);
            const res = await fetch(`fetch_builder.php?faction=${targetFaction}`);
            json = await res.json();
            window.FactionDataCache[targetFaction] = json;
        }

        const cases = [...new Set((json.enemy_cases || []).map(c => c.case_name))];

        // ALL state updates batched into ONE render by React 18
        setDbData(json);
        window.dbData = json;
        setFaction(targetFaction);

        if (loadoutOverride) {
            // Cross-faction loadout load: match saved item names against fresh data
            const newState = {};
            SLOTS.forEach((slot, idx) => {
                const savedItem = loadoutOverride.items[idx];
                if (savedItem && savedItem.name !== 'None') {
                    const pool = (json.loadout_items || []).filter(i => (i.type || '').toLowerCase() === slot.type.toLowerCase());
                    const match = pool.find(i => (i.item || '').toUpperCase() === (savedItem.name || '').toUpperCase());
                    if (match) newState[slot.id] = match;
                }
            });
            setLoadout(newState);
        } else {
            // Faction dropdown change: re-match existing items or fill placeholders
            setLoadout(prev => {
                const r = { ...prev };
                SLOTS.forEach(slot => {
                    const cur = r[slot.id];
                    if (cur) {
                        r[slot.id] = (json.loadout_items || []).find(i => i.item === cur.item) || cur;
                    } else {
                        const names = [slot.placeholder.toUpperCase(), `NO ${slot.type.toUpperCase()}`, 'NO STRATAGEM'];
                        const def = (json.loadout_items || []).find(i => names.includes((i.item || '').toUpperCase()) && (i.type || '').toUpperCase() === slot.type.toUpperCase());
                        if (def) r[slot.id] = def;
                    }
                });
                return r;
            });
        }

        setSelectedCaseName(prev => {
            if (prev && cases.includes(prev)) return prev;
            return cases.find(c => c.toUpperCase() === 'NORMAL') || cases[0] || null;
        });

        setLoading(false);
    }, []);

    // --- INITIAL DATA LOAD (runs once on mount) ---
    useEffect(() => {
        loadFactionData(faction);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Wrapper for faction dropdown — layouts call this instead of raw setFaction
    const switchFaction = React.useCallback((newFaction) => {
        loadFactionData(newFaction);
    }, [loadFactionData]);

    // --- ALERTS ---
    useEffect(() => {
        if (loading) return;
        const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction) : null;
        const warnings = window.evaluateLoadoutWarnings ? window.evaluateLoadoutWarnings(loadout, dbData, faction, selectedCaseName, null) : [];
        setAlerts({ conditions, warnings });
    }, [loadout, faction, selectedCaseName, loading, dbData]);

    // --- RANDOMISER ---
    const randomiserData = useMemo(() => {
        const allItems = { [faction]: {} };
        const allItemStats = {};
        SLOTS.forEach(s => { allItems[faction][s.type] = []; });
        (dbData.loadout_items || []).forEach(item => {
            const type = (item.type || '').toLowerCase();
            if (allItems[faction][type]) allItems[faction][type].push(item);
            allItemStats[item.item.toUpperCase()] = item;
        });
        return { allItems, allItemStats, warbondData: dbData.warbond_data || {}, campaignData: dbData.campaign_data || {}, otherData: dbData.other_data || [] };
    }, [dbData, faction]);

    // --- REGULAR SHARE URL PARSING (?v= param) ---
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (!params.has('v') || !parseShareUrl) return;
        if (hasParsedUrl) return;
        if (!dbData?.loadout_items?.length) return;

        const result = parseShareUrl(randomiserData, FACTIONS, SLOTS);
        if (result) {
            if (result.faction && result.faction !== faction) {
                loadFactionData(result.faction);
                return;
            }
            if (result.enemyCase) setSelectedCaseName(result.enemyCase);
            if (result.loadout) setLoadout(prev => ({ ...prev, ...result.loadout }));
            setHasParsedUrl(true);
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, [dbData, randomiserData, faction, hasParsedUrl, parseShareUrl]);

    // Note: useLoadouts receives raw setFaction which it only uses for same-faction ops (no-op) and changeFaction (saved loadout label, not active)
    const { handleRandomize, settings, setSettings, isSettingsOpen, setIsSettingsOpen, toggleItemExclusion, toggleWarbondExclusion } = useRandomiser ? useRandomiser(randomiserData, faction, setLoadout, SLOTS) : {};
    // Persist randomiser settings across full browser restarts (localStorage).
    window.useRandomiserPersistence(settings, setSettings);
    const { savedLoadouts, saveCurrentLoadout, updateLoadout, loadLoadout, deleteLoadout, renameLoadout, changeFaction, reorderLoadout, applyLoadoutFix, importLoadouts } = useLoadouts ? useLoadouts(randomiserData, setFaction, setLoadout, setIsLoadoutPanelOpen) : {};

    // --- HANDLERS ---
    const handleLoadLoadout = (l) => {
        if (!randomiserData) return;
        const targetFaction = (l.faction && l.faction !== 'generic') ? l.faction : faction;
        if (targetFaction !== faction) {
            // Cross-faction: loadFactionData fetches THEN batches all state
            if (setIsLoadoutPanelOpen) setIsLoadoutPanelOpen(false);
            loadFactionData(targetFaction, l);
        } else {
            // Same faction: apply immediately via loadout_manager
            startTransition(() => { if (loadLoadout) loadLoadout(l, SLOTS, faction); });
        }
    };

    const handleShare = () => {
        if (!generateShareLink) return;
        const link = generateShareLink(loadout, faction, selectedCaseName, FACTIONS);
        if (link) {
            const ta = document.createElement("textarea"); ta.value = link;
            document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); setShareStatus('copied'); setTimeout(() => setShareStatus(null), 2000); } catch (e) {}
            document.body.removeChild(ta);
        }
    };

    const toggleLock = (slotId) => setLockedSlots(prev => prev.includes(slotId) ? prev.filter(s => s !== slotId) : [...prev, slotId]);

    const executeRandomiser = () => {
        startTransition(() => {
            const result = handleRandomize(lockedSlots, loadout, dbData, selectedCaseName);
            if (result && settings?.enableOptimisation) { setOptiToast(`Optimised across ${result.iterations} iterations.`); setTimeout(() => setOptiToast(null), 1500); }
        });
    };

    // --- COMPUTED ---
    const factionOptions = FACTIONS.map(f => ({ label: f.toUpperCase(), value: f, icon: `${f}.png` }));
    const selectedFactionOpt = factionOptions.find(f => f.value === faction) || factionOptions[0];
    const caseOptions = useMemo(() => {
        return [...new Set((dbData.enemy_cases || []).map(c => c.case_name))].sort().map(n => ({
            label: n, value: n, icon: (dbData.enemy_cases.find(c => c.case_name === n && c.icon) || {}).icon || null
        }));
    }, [dbData.enemy_cases]);
    const selectedCaseOpt = caseOptions.find(c => c.value === selectedCaseName) || null;
    const isOptMode = settings?.enableOptimisation;
    const randIcon = isOptMode ? "fa-magic" : "fa-dice";

    // --- SHARED PROPS ---
    // CRITICAL: setFaction is switchFaction — layouts never call raw setFaction
    const layoutProps = {
        loadout, setLoadout, faction, setFaction: switchFaction, selectedCaseName, setSelectedCaseName,
        isPending,
        dbData, loading, alerts, activeTrace,
        isRandomiserMode, setIsRandomiserMode, lockedSlots, toggleLock,
        isLoadoutPanelOpen, setIsLoadoutPanelOpen,
        isTeamMode, setIsTeamMode, hasLoadedTeam, setHasLoadedTeam,
        teamStats, teamLoadouts, setTeamLoadouts, setTeamStats,
        shareStatus, optiToast, isOptMode, randIcon,
        executeRandomiser, handleShare, handleLoadLoadout, setIsSettingsOpen,
        savedLoadouts, deleteLoadout, renameLoadout, changeFaction, reorderLoadout,
        panelTooltipHtml, setPanelTooltipHtml, SLOTS, FACTIONS,
        factionOptions, selectedFactionOpt, caseOptions, selectedCaseOpt
    };

    // --- RENDER ---
    return (
        <div className="flex h-full w-full bg-black text-gray-300 font-sans overflow-hidden" style={{ fontFamily: '"Inter", sans-serif' }}>
            <style>{`.dropdown-scroll{overflow-y:auto;scrollbar-width:thin;scrollbar-color:transparent transparent;transition:scrollbar-color .3s}.dropdown-scroll:hover{scrollbar-color:rgba(255,255,255,.2) transparent}.dropdown-scroll::-webkit-scrollbar{width:4px}.dropdown-scroll::-webkit-scrollbar-track{background:0 0}.dropdown-scroll::-webkit-scrollbar-thumb{background:0 0;border-radius:2px}.dropdown-scroll:hover::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2)}`}</style>

            {optiToast && (
                <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-[6000] bg-emerald-900 border border-emerald-500 text-emerald-100 px-4 py-2 rounded shadow-2xl text-[11px] tracking-wider animate-in fade-in slide-in-from-top-4 duration-300 flex items-center gap-2 pointer-events-none">
                    <i className="fas fa-check-circle text-emerald-400 text-sm"></i><span>{optiToast}</span>
                </div>
            )}

            {RandomiserSettingsModal && <RandomiserSettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} settings={settings} setSettings={setSettings} data={randomiserData} onToggleExclusion={toggleItemExclusion} onToggleWarbond={toggleWarbondExclusion} />}

            {LoadoutPanel && <LoadoutPanel isOpen={isLoadoutPanelOpen} onClose={() => setIsLoadoutPanelOpen(false)} savedLoadouts={savedLoadouts} onSelect={handleLoadLoadout} onDelete={deleteLoadout} onSave={() => saveCurrentLoadout(loadout, faction, SLOTS)} onUpdate={(id) => updateLoadout(id, loadout, faction, SLOTS)} onRename={renameLoadout} changeFaction={changeFaction} onReorder={reorderLoadout} warbondData={dbData.warbond_data} slotDefs={SLOTS} itemPools={randomiserData?.allItems?.[faction] || {}} onApplyFix={applyLoadoutFix} onImport={importLoadouts} />}

            {!isMobile && window.DesktopLayout && <window.DesktopLayout {...layoutProps} />}

            {isMobile && (
                <div className="flex w-full h-full relative z-10 min-h-0 overflow-hidden">
                    <div className={`absolute inset-0 flex transition-transform duration-500 ease-in-out ${isTeamMode ? '-translate-x-full' : 'translate-x-0'}`}>
                        {MobileLayout ? <MobileLayout {...layoutProps} executeRandomiser={executeRandomiser} settings={settings} tooltipHtml={panelTooltipHtml} setTooltipHtml={setPanelTooltipHtml} /> : <div className="flex items-center justify-center w-full h-full text-xs text-red-500">Mobile Layout Missing</div>}
                    </div>
                    <div className={`absolute inset-0 bg-[#050505] transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'}`}>
                        {hasLoadedTeam && window.TeamMobileLayout && <window.TeamMobileLayout faction={faction} caseName={selectedCaseName} dbData={dbData} isVisible={isTeamMode} onLoadIntoBuilder={handleLoadLoadout} onStatsChange={setTeamStats} savedLoadouts={savedLoadouts} deleteLoadout={deleteLoadout} renameLoadout={renameLoadout} changeFaction={changeFaction} reorderLoadout={reorderLoadout} setIsTeamMode={setIsTeamMode} setFaction={switchFaction} setCaseName={setSelectedCaseName} teamLoadouts={teamLoadouts} setTeamLoadouts={setTeamLoadouts} />}
                    </div>
                </div>
            )}
        </div>
    );
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);