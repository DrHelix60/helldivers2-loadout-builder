/**
 * team_engine.jsx
 * Central state + business logic for the Team View.
 * Includes team share URL encoding/decoding/parsing.
 * Fixes: Now accepts lifted `teamLoadouts` state to keep Desktop and Mobile perfectly synchronized.
 */

// --- COMPACT TEAM SHARE ENCODING ---
// Strips empty slots (NO STRATAGEM etc) to produce shorter URLs
window.teamShareEncode = (faction, caseName, loadouts) => {
    const compact = loadouts.map(l => {
        if (!l) return null;
        const items = (l.items || []).map(it => it.item || it.name).filter(n => n && !n.toUpperCase().startsWith('NO '));
        return { n: l.name, i: items };
    });
    const payload = JSON.stringify({ f: faction, c: caseName, l: compact });
    try {
        return btoa(encodeURIComponent(payload).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode('0x' + p1)));
    } catch (e) { console.error('teamShareEncode failed:', e); return null; }
};

window.teamShareDecode = (encoded) => {
    try {
        const json = decodeURIComponent(
            atob(encoded).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
        );
        return JSON.parse(json);
    } catch (e) { console.error('teamShareDecode failed:', e); return null; }
};

const TEAM_CONDITIONS = [
    {
        id:          'shielded',
        label:       'SHIELDED',
        description: 'FX-12 Shield Relay provides overlapping protection for the A/M-12 Mortar. Team firepower ×1.05.',
        icon:        'shielded',
        modifier:    '×1.05 FP',
        check: (teamLoadouts) => {
            const names = (teamLoadouts || [])
                .filter(Boolean)
                .flatMap(l => (l.items || []).map(it => (it.item || it.name || '').toUpperCase()));
            return names.some(n => n.includes('FX-12') || n.includes('SHIELD GENERATOR RELAY'))
                && names.some(n => n.includes('A/M-12') || n.includes('MORTAR SENTRY'));
        },
        apply: (stats) => ({
            ...stats,
            teamFirepower: (stats.teamFirepower || 0) * 1.05,
            summedMetrics: (stats.summedMetrics || []).map((v, i) => i < 3 ? v * 1.05 : v),
            combinedDatasets: (stats.combinedDatasets || []).map(ds => ({
                ...ds,
                data: (ds.data || []).map((v, i) => i < 3 ? v * 1.05 : v)
            }))
        })
    }
];

const TEAM_WARNINGS = [
    {
        id:          'low_firepower',
        label:       'LOW TEAM FIREPOWER',
        description: 'Combined squad firepower is below 60. Enemy hordes may overwhelm the team.',
        severity:    'critical',
        check: (s) => s && (s.teamFirepower || 0) < 60
    }
];

window.useTeamEngine = (props) => {
    const { 
        faction, caseName, dbData, isVisible, onLoadIntoBuilder, onStatsChange,
        savedLoadouts: propSavedLoadouts, deleteLoadout: propDelete, renameLoadout: propRename, changeFaction: propChange, reorderLoadout: propReorder,
        teamLoadouts: propTeamLoadouts, setTeamLoadouts: propSetTeamLoadouts
    } = props;

    const { useState, useEffect, useMemo } = React;
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
    
    // Fallback for standalone/testing, but normally supplied via lifted state in calc_engine
    const [localTeamLoadouts, setLocalTeamLoadouts] = useState([null, null, null, null]);
    const teamLoadouts = propTeamLoadouts || localTeamLoadouts;
    const setTeamLoadouts = propSetTeamLoadouts || setLocalTeamLoadouts;

    const [targetSlot, setTargetSlot] = useState(-1);
    const [isLoadoutPanelOpen, setIsLoadoutPanelOpen] = useState(false);
    const [showMsg, setShowMsg] = useState(null);

    // --- TEAM SHARE URL PARSING ---
    // Parse ?teamdata= param and hydrate team loadouts when dbData is available
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const encoded = params.get('teamdata');
        if (!encoded || !dbData?.loadout_items?.length) return;

        const payload = window.teamShareDecode(encoded);
        if (!payload?.l) return;

        const hydrated = [null, null, null, null];
        payload.l.forEach((entry, idx) => {
            if (!entry || idx >= 4) return;
            const items = (entry.i || []).map(itemName => {
                if (!itemName || itemName.toUpperCase().startsWith('NO ')) return { item: itemName, icon: 'super_earth.png', name: itemName };
                const match = dbData.loadout_items.find(i => (i.item || '').toUpperCase() === itemName.toUpperCase());
                return match ? { ...match } : { item: itemName, name: itemName, icon: 'super_earth.png' };
            });
            hydrated[idx] = { name: entry.n || `Loadout ${idx + 1}`, faction: faction, factionIcon: `${faction}.png`, items };
        });

        setTeamLoadouts(hydrated);
        // Clean URL without reload
        window.history.replaceState({}, '', window.location.pathname);
    }, [dbData, faction]);

    const fallbackLoadouts = window.useLoadouts && !propSavedLoadouts ? window.useLoadouts(null, null, null, setIsLoadoutPanelOpen) : {};
    
    const savedLoadouts = propSavedLoadouts || fallbackLoadouts.savedLoadouts || [];
    const deleteLoadout = propDelete || fallbackLoadouts.deleteLoadout;
    const renameLoadout = propRename || fallbackLoadouts.renameLoadout;
    const changeFaction = propChange || fallbackLoadouts.changeFaction;
    const reorderLoadout = propReorder || fallbackLoadouts.reorderLoadout;

    // RESILIENCE: Map existing items against the CURRENTLY LOADED database faction
    const enrichLoadout = (savedLoadout) => {
        if (!savedLoadout?.items || !dbData?.loadout_items) return savedLoadout;
        const enrichedItems = savedLoadout.items.map(si => {
            const name = si.name || si.item;
            if (!name || name === 'None') return si;
            const match = dbData.loadout_items.find(i => (i.item || '').trim().toUpperCase() === name.trim().toUpperCase());
            return match ? { ...match } : { ...si, item: name };
        });
        
        // OVERRIDE: Force the loaded loadout to adopt the current global faction so calculation isn't blocked!
        return { ...savedLoadout, items: enrichedItems, faction: faction };
    };

    const activeTeamLoadouts = useMemo(() => {
        return teamLoadouts.map(l => l ? enrichLoadout(l) : null);
    }, [teamLoadouts, dbData, faction]);

    const buildLoadoutMap = (loadout) => {
        if (!loadout?.items) return {};
        const map = {};
        let stratCount = 0;
        loadout.items.forEach(item => {
            if (!item) return;
            const type = (item.type || '').toLowerCase();
            let key = ['primary','secondary','grenade','armour','booster'].includes(type) ? type : (type === 'stratagem' ? `strat${++stratCount}` : type);
            while (map[key]) key += '_alt';
            map[key] = item;
        });
        return map;
    };

    const extractMetrics = (r) => {
        if (!r) return Array(7).fill(0);
        return [
            r.totals?.Light?.val || 0,
            r.totals?.Medium?.val || 0,
            r.totals?.Heavy?.val || 0,
            r.extraTotals?.survival?.val || 0,
            r.extraTotals?.utility?.val || 0,
            r.extraTotals?.control?.val || 0,
            r.extraTotals?.tactical?.val || 0,
        ];
    };

    const { stats, teamConditionsData, teamWarningsData } = useMemo(() => {
        const defaultStats = { teamFirepower: 0, teamSupport: 0, teamPower: 0, summedMetrics: Array(7).fill(0), contributionData: [], combinedDatasets: [], individualMetrics: [null, null, null, null] };
        if (!window.CalcEngine || !dbData) return { stats: defaultStats, teamConditionsData: [], teamWarningsData: [] };

        let fp = 0, sup = 0, pwr = 0;
        const summedMetrics = Array(7).fill(0);
        const contributionData = [];
        const combinedDatasets = [];
        const individualMetrics = [null, null, null, null];

        activeTeamLoadouts.forEach((loadout, i) => {
            if (!loadout) return;
            try {
                const r = window.CalcEngine.getMetrics(buildLoadoutMap(loadout), dbData.enemy_cases, caseName, dbData.enemy_map, dbData);
                if (!r) return;
                const m = extractMetrics(r);
                individualMetrics[i] = m;
                
                contributionData.push({ name: loadout.name || `Loadout ${i+1}`, color: CHART_COLORS[i], metrics: m });
                combinedDatasets.push({ label: loadout.name || `Loadout ${i+1}`, data: m, borderColor: CHART_COLORS[i], backgroundColor: `${CHART_COLORS[i]}22`, borderWidth: 2, pointRadius: 2 });
                
                m.forEach((v, idx) => { summedMetrics[idx] += (v || 0); });
                fp += (r.totalFirepower?.val || 0);
                sup += (r.totalSupport?.val || 0);
                pwr += (r.totalPower?.val || 0);
            } catch (e) { console.error(e); }
        });

        let finalStats = { teamFirepower: fp, teamSupport: sup, teamPower: pwr, summedMetrics, contributionData, combinedDatasets, individualMetrics };
        const activeConditions = TEAM_CONDITIONS.filter(c => c.check(activeTeamLoadouts));
        activeConditions.forEach(c => { finalStats = c.apply(finalStats); });

        // Attach conditions/warnings to stats so they flow to the sidebar via onStatsChange
        finalStats.conditions = activeConditions.map(c => ({ ...c }));
        finalStats.warnings = TEAM_WARNINGS.filter(w => w.check(finalStats)).map(w => ({ ...w }));

        return {
            stats: finalStats,
            teamConditionsData: finalStats.conditions,
            teamWarningsData: finalStats.warnings
        };
    }, [activeTeamLoadouts, dbData, faction, caseName]);

    useEffect(() => { if (onStatsChange && stats) onStatsChange(stats); }, [stats]);

    const handleShare = () => {
        const encoded = window.teamShareEncode(faction, caseName, activeTeamLoadouts);
        if (!encoded) return;
        const url = `${window.location.origin}${window.location.pathname}?teamdata=${encoded}`;
        
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(() => { setShowMsg('SQUAD UPLINK COPIED'); setTimeout(() => setShowMsg(null), 2000); }).catch(() => fallbackCopy(url));
        } else {
            fallbackCopy(url);
        }
    };

    const fallbackCopy = (text) => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); setShowMsg('SQUAD UPLINK COPIED'); setTimeout(() => setShowMsg(null), 2000); } catch (e) { console.error(e); }
        document.body.removeChild(ta);
    };

    useEffect(() => {
        const handler = () => handleShare();
        document.addEventListener('teamShareRequest', handler);
        return () => document.removeEventListener('teamShareRequest', handler);
    }, [activeTeamLoadouts, faction, caseName]);

    const handleLoadoutSelect = (raw) => {
        const enriched = enrichLoadout(raw);
        setTeamLoadouts(prev => { const n = [...prev]; n[targetSlot] = enriched; return n; });
        setIsLoadoutPanelOpen(false);
        // Specifically removed the onLoadIntoBuilder crossover injection here so 
        // assigning a Team Loadout doesn't completely overwrite your personal Builder dropdowns!
    };

    return {
        teamLoadouts: activeTeamLoadouts, setTeamLoadouts, isLoadoutPanelOpen, setIsLoadoutPanelOpen, showMsg,
        savedLoadouts, deleteLoadout, renameLoadout, changeFaction, reorderLoadout,
        stats, teamConditionsData, teamWarningsData,
        handleSlotClick: (i) => { setTargetSlot(i); setIsLoadoutPanelOpen(true); },
        handleLoadoutSelect, handleShare
    };
};