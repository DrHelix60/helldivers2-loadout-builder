/**
 * loadout_manager.jsx
 * Global logic for saving/loading and organizing tactical configurations.
 * Features robust Drag and Drop reordering and inline Faction switching.
 */

window.LOCAL_STORAGE_KEY = 'helldivers-loadouts';

// Dedicated portal for faction picker to avoid width constraints of the main DropdownPortal
const FactionPortal = ({ anchorRect, children }) => {
    if (!anchorRect) return null;
    
    let left = anchorRect.left;
    if (left + 288 > window.innerWidth) {
        left = window.innerWidth - 298;
    }
    
    let top = anchorRect.bottom + 6;
    if (top + 200 > window.innerHeight) {
        top = anchorRect.top - 6 - 200;
        if (top < 10) top = 10;
    }

    const style = {
        position: 'fixed',
        top: `${top}px`,
        left: `${left}px`,
        zIndex: 2500,
        minWidth: '200px'
    };

    return ReactDOM.createPortal(
        <div style={style} className="dropdown-animate dropdown-visible" onClick={e => e.stopPropagation()}>
            {children}
        </div>,
        document.body
    );
};

window.useLoadouts = (data, setFaction, setLoadout, setIsPanelOpen) => {
    const [savedLoadouts, setSavedLoadouts] = React.useState([]);
    const [currentLoadoutName, setCurrentLoadoutName] = React.useState("Loadout 1");

    React.useEffect(() => {
        const stored = localStorage.getItem(window.LOCAL_STORAGE_KEY);
        if (stored) {
            try {
                let parsed = JSON.parse(stored);
                parsed.sort((a, b) => (a.order || 0) - (b.order || 0));
                setSavedLoadouts(parsed);
            } catch (e) {
                console.error("Failed to load loadouts", e);
            }
        }
    }, []);

    // Create a NEW loadout entry
    const saveCurrentLoadout = (currentLoadout, currentFaction, slotDefs) => {
        let name = prompt("Enter a name for this new loadout:", "Loadout " + (savedLoadouts.length + 1));
        if (!name || !name.trim()) return;
        name = name.trim();

        setSavedLoadouts(prev => {
            const items = slotDefs.map(slot => ({
                name: currentLoadout[slot.id]?.item || 'None',
                icon: currentLoadout[slot.id]?.icon || 'super_earth.png'
            }));

            const newLoadout = {
                id: `loadout-${Date.now()}`,
                name: name,
                faction: currentFaction,
                factionIcon: `${currentFaction === 'generic' ? 'super_earth' : currentFaction}.png`,
                items,
                order: prev.length
            };

            const updated = [...prev, newLoadout];
            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
        setCurrentLoadoutName(name);
    };

    // Update an EXISTING loadout with current selection
    const updateLoadout = (id, currentLoadout, currentFaction, slotDefs) => {
        if (!currentLoadout || !slotDefs) {
            console.error("Update failed: Missing loadout state data.");
            return;
        }

        if (!confirm("Update this saved loadout with the currently selected items?")) return;

        setSavedLoadouts(prev => {
            const items = slotDefs.map(slot => ({
                name: currentLoadout[slot.id]?.item || 'None',
                icon: currentLoadout[slot.id]?.icon || 'super_earth.png'
            }));

            const updated = prev.map(l => {
                if (l.id === id) {
                    return {
                        ...l, 
                        items: items
                    };
                }
                return l;
            });

            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    const loadLoadout = (l, slotDefs, currentActiveFaction) => {
        if (!data) return;
        const validNames = new Set();
        Object.values(data.warbondData || {}).forEach(arr => (arr || []).forEach(it => {
            if (it && it.item) validNames.add(String(it.item).toUpperCase());
        }));
        if (validNames.size > 0 && (l.items || []).some(it => it && it.name && it.name !== 'None' && !validNames.has(String(it.name).toUpperCase()))) {
            alert('This loadout contains items with old names or from a previous version of the site. Please update it with valid items before loading.');
            return;
        }
        const targetFaction = (l.faction && l.faction !== 'generic') ? l.faction : currentActiveFaction;
        if (l.faction && l.faction !== 'generic') setFaction(targetFaction);

        const newLoadoutState = {};
        slotDefs.forEach((slot, idx) => {
            const savedItem = l.items[idx];
            if (savedItem && savedItem.name !== 'None') {
                const factionPool = data.allItems[targetFaction]?.[slot.type] || [];
                const match = factionPool.find(i => i.item === savedItem.name);
                if (match) newLoadoutState[slot.id] = match;
            }
        });
        setLoadout(newLoadoutState);
        setCurrentLoadoutName(l.name);
        setIsPanelOpen(false);
    };

    const deleteLoadout = (id) => {
        if (confirm("Permanently delete this loadout?")) {
            setSavedLoadouts(prev => {
                const updated = prev.filter(l => l.id !== id);
                localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
                return updated;
            });
        }
    };

    const renameLoadout = (id) => {
        const loadout = savedLoadouts.find(l => l.id === id);
        if (!loadout) return;

        const newName = prompt("Enter new name:", loadout.name);
        if (newName && newName.trim()) {
            const trimmed = newName.trim();
            if (loadout.name === currentLoadoutName) {
                setCurrentLoadoutName(trimmed);
            }
            setSavedLoadouts(prev => {
                const updated = prev.map(l => l.id === id ? { ...l, name: trimmed } : l);
                localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
                return updated;
            });
        }
    };

    const changeFaction = (id, newFaction) => {
        setSavedLoadouts(prev => {
            const updated = prev.map(l => 
                l.id === id ? { 
                    ...l, 
                    faction: newFaction, 
                    factionIcon: `${newFaction === 'generic' ? 'super_earth' : newFaction}.png` 
                } : l
            );
            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    const reorderLoadout = (fromIndex, toIndex) => {
        if (fromIndex === null || toIndex === null || fromIndex === toIndex) return;

        setSavedLoadouts(prev => {
            const newArray = [...prev];
            const [movedItem] = newArray.splice(fromIndex, 1);
            newArray.splice(toIndex, 0, movedItem);

            const reordered = newArray.map((item, index) => ({
                ...item,
                order: index
            }));

            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(reordered));
            return reordered;
        });
    };

    // Overwrite a saved loadout's items in place (used by the outdated-item fix menu).
    const applyLoadoutFix = (id, fixedItems) => {
        setSavedLoadouts(prev => {
            const updated = prev.map(l => l.id === id ? { ...l, items: fixedItems } : l);
            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
    };

    // Import one or many loadouts from JSON or a ?v=... share link
    const importLoadouts = (rawInput, slotDefs = []) => {
        const text = String(rawInput || '').trim();
        if (!text) return { ok: false, error: 'Paste JSON, a share link (?v=...), or choose a .json file.' };

        const buildItemObj = (name, slotIdx, fKey) => {
            if (!name || name === 'None' || String(name).toUpperCase().startsWith('NO ')) {
                return { name: 'None', icon: 'empty.png' };
            }
            const slotType = slotDefs[slotIdx]?.type;
            const pool = (data?.allItems?.[fKey]?.[slotType] || data?.allItems?.bugs?.[slotType] || []);
            const found = pool.find(it => String(it.item).toUpperCase() === String(name).toUpperCase());
            return {
                name: found ? found.item : String(name),
                icon: found?.icon || 'empty.png'
            };
        };

        let incoming = [];
        try {
            // Check if input is a share URL or ?v= token
            let vToken = null;
            if (text.startsWith('?v=') || text.includes('?v=') || text.includes('&v=')) {
                const u = new URL(text.startsWith('http') ? text : `http://local/${text.startsWith('?') ? text : '?' + text}`);
                vToken = u.searchParams.get('v');
            }
            if (vToken) {
                let b64 = vToken.replace(/-/g, '+').replace(/_/g, '/');
                while (b64.length % 4) b64 += '=';
                const decoded = JSON.parse(atob(b64));
                const factionList = ['bugs', 'bots', 'squids'];
                let fKey = 'bugs';
                let names = [];
                if (Array.isArray(decoded)) {
                    fKey = factionList[decoded[0]] || 'bugs';
                    names = decoded.slice(2);
                } else {
                    fKey = (decoded.f || 'bugs').toLowerCase();
                    names = Array.isArray(decoded.s) ? decoded.s : [];
                }
                incoming.push({
                    name: `Imported (${fKey.toUpperCase()})`,
                    faction: fKey,
                    factionIcon: `${fKey === 'generic' ? 'super_earth' : fKey}.png`,
                    items: Array.from({ length: Math.max(9, slotDefs.length || 9) }, (_, idx) => buildItemObj(names[idx], idx, fKey))
                });
            } else {
                const parsed = JSON.parse(text);
                const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.loadouts) ? parsed.loadouts : [parsed]);
                arr.forEach((entry, idx) => {
                    if (!entry || typeof entry !== 'object' || !Array.isArray(entry.items)) return;
                    const fKey = (entry.faction || 'generic').toLowerCase();
                    incoming.push({
                        name: String(entry.name || `Imported Build ${idx + 1}`).trim(),
                        faction: fKey,
                        factionIcon: entry.factionIcon || `${fKey === 'generic' ? 'super_earth' : fKey}.png`,
                        items: entry.items.map((it, sIdx) => {
                            if (typeof it === 'string') return buildItemObj(it, sIdx, fKey);
                            return { name: it?.name || 'None', icon: it?.icon || 'empty.png' };
                        })
                    });
                });
            }
        } catch (err) {
            return { ok: false, error: 'Invalid JSON or share link format.' };
        }

        if (incoming.length === 0) {
            return { ok: false, error: 'No valid loadout entries found.' };
        }

        const now = Date.now();
        setSavedLoadouts(prev => {
            const baseOrder = prev.length;
            const toAdd = incoming.map((entry, idx) => ({
                ...entry,
                id: `${now}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                order: baseOrder + idx
            }));
            const updated = [...prev, ...toAdd];
            localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
            return updated;
        });
        return { ok: true, count: incoming.length };
    };

    return { 
        savedLoadouts, saveCurrentLoadout, updateLoadout, loadLoadout, deleteLoadout, renameLoadout, 
        changeFaction, reorderLoadout, applyLoadoutFix, importLoadouts 
    };
};

window.LoadoutPanel = ({ 
    isOpen, onClose, savedLoadouts, onSelect, onDelete, onSave, 
    onUpdate = () => console.warn("onUpdate prop missing in parent component"), 
    onRename, changeFaction, onReorder, warbondData, slotDefs = [], itemPools = {}, onApplyFix, onImport 
}) => {
    const factions = ['generic', 'bugs', 'bots', 'squids'];
    // Global set of current item names. A saved item not in here was renamed/removed by an update,
    // so any loadout containing it is flagged outdated and blocked from loading.
    const validItemSet = React.useMemo(() => {
        const set = new Set();
        Object.values(warbondData || {}).forEach(arr => (arr || []).forEach(it => {
            if (it && it.item) set.add(String(it.item).toUpperCase());
        }));
        return set;
    }, [warbondData]);
    const [outdatedTip, setOutdatedTip] = React.useState(null); // { items, x, y } for the hover tooltip
    const [fixState, setFixState] = React.useState(null);   // { id } — loadout currently being fixed
    const [activeSlot, setActiveSlot] = React.useState(null); // slot index in the item-picker step, or null
    const [fixSearch, setFixSearch] = React.useState('');

    const outdatedOf = (l) => (validItemSet.size > 0 && l)
        ? (l.items || []).map((it, idx) => ({ idx, it })).filter(({ it }) => it && it.name && it.name !== 'None' && !validItemSet.has(String(it.name).toUpperCase()))
        : [];
    const slotTypeOf = (idx) => String((slotDefs[idx] || {}).type || '').toLowerCase();
    const openFix = (l) => { setOutdatedTip(null); setActiveSlot(null); setFixSearch(''); setFixState({ id: l.id }); };
    const chooseItem = (loadoutId, idx, opt) => {
        const l = savedLoadouts.find(x => x.id === loadoutId);
        if (!l) return;
        const fixedItems = (l.items || []).map((it, i) => i === idx ? { name: opt.item, icon: opt.icon } : it);
        if (onApplyFix) onApplyFix(loadoutId, fixedItems); // auto-saves; validation re-runs on re-render
        setActiveSlot(null);
        setFixSearch('');
    };
    const [factionPicker, setFactionPicker] = React.useState({ id: null, anchor: null });
    const [showImportBox, setShowImportBox] = React.useState(false);
    const [importText, setImportText] = React.useState('');
    const [ioFeedback, setIoFeedback] = React.useState(null);
    const fileInputRef = React.useRef(null);

    const showToast = (msg, ok = true) => {
        setIoFeedback({ msg, ok });
        setTimeout(() => setIoFeedback(null), 3500);
    };

    const exportJsonText = (list) => JSON.stringify(list.map(({ name, faction, factionIcon, items }) => ({
        name, faction, factionIcon, items
    })), null, 2);

    const handleDownloadJson = () => {
        if (!savedLoadouts || savedLoadouts.length === 0) {
            showToast('No saved loadouts to export.', false);
            return;
        }
        const blob = new Blob([exportJsonText(savedLoadouts)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'helldivers-loadouts.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast(`Exported ${savedLoadouts.length} loadout(s) to .json`);
    };

    const handleCopyJson = async (list, label = 'All loadouts') => {
        if (!list || list.length === 0) {
            showToast('Nothing to copy.', false);
            return;
        }
        const txt = list.length === 1
            ? JSON.stringify({ name: list[0].name, faction: list[0].faction, factionIcon: list[0].factionIcon, items: list[0].items }, null, 2)
            : exportJsonText(list);
        try {
            await navigator.clipboard.writeText(txt);
            showToast(`${label} JSON copied to clipboard!`);
        } catch (e) {
            setImportText(txt);
            setShowImportBox(true);
            showToast('Copied into box below (clipboard blocked).');
        }
    };

    const handleRunImport = (rawText = importText) => {
        if (!onImport) return;
        const res = onImport(rawText, slotDefs);
        if (res.ok) {
            setImportText('');
            setShowImportBox(false);
            showToast(`Imported ${res.count} loadout(s)!`);
        } else {
            showToast(res.error || 'Import failed.', false);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            handleRunImport(String(reader.result || ''));
        };
        reader.readAsText(file);
        e.target.value = '';
    };
    
    const dragSourceIndex = React.useRef(null);
    const dragTargetIndex = React.useRef(null);
    const [highlightIndex, setHighlightIndex] = React.useState(null);
    const [isDragging, setIsDragging] = React.useState(null);

    const handleFactionIconClick = (e, id) => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        setFactionPicker({ id, anchor: rect });
    };

    React.useEffect(() => {
        const closePicker = () => setFactionPicker({ id: null, anchor: null });
        window.addEventListener('click', closePicker);
        return () => window.removeEventListener('click', closePicker);
    }, []);

    // --- DRAG HANDLERS ---
    const handleDragStart = (e, index) => {
        dragSourceIndex.current = index;
        setIsDragging(index);
        e.dataTransfer.setData('text/plain', String(index));
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => { if (e.target?.classList) e.target.classList.add('drag-active'); }, 0);
    };

    const handleDragOver = (e, index) => {
        e.preventDefault(); 
        e.dataTransfer.dropEffect = 'move';
        if (dragSourceIndex.current === null) return;

        const sourceFaction = savedLoadouts[dragSourceIndex.current]?.faction || 'generic';
        const targetFaction = savedLoadouts[index]?.faction || 'generic';
        
        if (sourceFaction === targetFaction) {
            dragTargetIndex.current = index;
            if (highlightIndex !== index) setHighlightIndex(index);
        } else {
            dragTargetIndex.current = null;
            if (highlightIndex !== null) setHighlightIndex(null);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        if (dragSourceIndex.current !== null && dragTargetIndex.current !== null) {
            onReorder(dragSourceIndex.current, dragTargetIndex.current);
        }
        cleanupDrag();
    };

    const handleDragEnd = (e) => {
        cleanupDrag();
        if (e.target?.classList) e.target.classList.remove('drag-active');
    };

    const cleanupDrag = () => {
        dragSourceIndex.current = null;
        dragTargetIndex.current = null;
        setHighlightIndex(null);
        setIsDragging(null);
    };

    return (
        <React.Fragment>
            <div id="loadouts-backdrop" className={`fixed inset-0 bg-black/80 z-[1900] transition-opacity duration-300 ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`} onClick={onClose} />
            <div id="loadouts-panel-react" className={`fixed top-0 left-0 h-full w-full md:w-[700px] border-r-2 border-yellow-500 shadow-2xl flex flex-col z-[2000] transition-transform duration-300 bg-[#050505] ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-black">
                    <h2 className="text-2xl font-normal text-yellow-400 uppercase tracking-tighter"><i className="fas fa-save mr-3"></i>Loadouts</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl font-normal">&times;</button>
                </div>
                <div className="p-4 bg-black space-y-2 border-b border-gray-900">
                    <button onClick={onSave} className="bg-yellow-500 hover:bg-yellow-600 text-black h-12 w-full font-normal uppercase tracking-widest rounded shadow-lg shadow-yellow-500/20 active:scale-95 transition-all">
                        Save New Loadout
                    </button>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            onClick={handleDownloadJson}
                            className="h-9 bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-yellow-500 text-gray-200 text-[11px] uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition-colors"
                        >
                            <i className="fas fa-download text-yellow-400"></i> Export .JSON
                        </button>
                        <button
                            type="button"
                            onClick={() => handleCopyJson(savedLoadouts, 'All loadouts')}
                            className="h-9 bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-blue-400 text-gray-200 text-[11px] uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition-colors"
                        >
                            <i className="fas fa-copy text-blue-400"></i> Copy All
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowImportBox(s => !s)}
                            className={`h-9 border text-[11px] uppercase tracking-wider rounded flex items-center justify-center gap-1.5 transition-colors ${showImportBox ? 'bg-emerald-950/60 border-emerald-500 text-emerald-300' : 'bg-gray-900 hover:bg-gray-800 border-gray-700 hover:border-emerald-400 text-gray-200'}`}
                        >
                            <i className="fas fa-file-import text-emerald-400"></i> Import
                        </button>
                    </div>
                    {ioFeedback && (
                        <div className={`text-[11px] px-3 py-1.5 rounded border ${ioFeedback.ok ? 'bg-emerald-950/40 border-emerald-700 text-emerald-300' : 'bg-red-950/40 border-red-700 text-red-300'}`}>
                            {ioFeedback.msg}
                        </div>
                    )}
                    {showImportBox && (
                        <div className="p-3 bg-[#0a0d12] border border-gray-800 rounded space-y-2">
                            <textarea
                                value={importText}
                                onChange={(e) => setImportText(e.target.value)}
                                rows={3}
                                placeholder="Paste exported JSON or a ?v=... Share Loadout link..."
                                className="w-full bg-black border border-gray-700 rounded p-2 text-xs text-gray-200 font-mono focus:outline-none focus:border-emerald-500"
                            />
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleRunImport()}
                                    className="flex-1 h-8 bg-emerald-600 hover:bg-emerald-500 text-black text-[11px] font-bold uppercase tracking-wider rounded transition-colors"
                                >
                                    Import & Save
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-3 h-8 bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-[11px] uppercase tracking-wider rounded transition-colors"
                                >
                                    Load .JSON File
                                </button>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".json,application/json"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex-grow overflow-y-auto p-4 space-y-6 pb-24 thin-scrollbar">
                    {factions.map(fKey => {
                        const indexedLoadouts = savedLoadouts.map((l, i) => ({...l, globalIndex: i}));
                        const filtered = indexedLoadouts.filter(l => (l.faction || 'generic').toLowerCase() === fKey);
                        
                        if (filtered.length === 0) return null;
                        
                        return (
                            <div key={fKey} className="space-y-1.5">
                                <h3 className="text-[10px] font-normal text-gray-500 border-b border-gray-800/50 pb-1 uppercase tracking-[0.2em]">{fKey}</h3>
                                {filtered.map((l) => {
                                    const isTarget = highlightIndex === l.globalIndex;
                                    const isBeingDragged = isDragging === l.globalIndex;
                                    const isMobileView = window.innerWidth < 768;
                                    const outdatedSlots = validItemSet.size > 0
                                        ? (l.items || []).map((it, idx) => ({ idx, it })).filter(({ it }) => it && it.name && it.name !== 'None' && !validItemSet.has(String(it.name).toUpperCase()))
                                        : [];
                                    const isInvalid = outdatedSlots.length > 0;
                                    const invalidItems = outdatedSlots.map(o => o.it);
                                    const isFixing = fixState && fixState.id === l.id;

                                    return (
                                        <div 
                                            key={l.id} 
                                            draggable="true"
                                            onDragStart={(e) => handleDragStart(e, l.globalIndex)}
                                            onDragOver={(e) => handleDragOver(e, l.globalIndex)}
                                            onDrop={handleDrop}
                                            onDragEnd={handleDragEnd}
                                            className={`loadout-item bg-black rounded border transition-all group relative overflow-hidden ${
                                                isInvalid
                                                    ? 'border-red-700/70 cursor-pointer'
                                                    : `cursor-pointer ${isTarget ? 'border-yellow-500 scale-[1.01]' : 'border-gray-800 hover:border-gray-600'}`
                                            } ${isBeingDragged ? 'opacity-10' : 'opacity-100'}`}
                                            onClick={() => { if (isDragging) return; if (isInvalid) { openFix(l); } else { onSelect(l); } }}
                                            onMouseEnter={(isInvalid && !isFixing) ? (e) => {
                                                if (isDragging) return;
                                                const r = e.currentTarget.getBoundingClientRect();
                                                setOutdatedTip({ items: invalidItems, x: Math.max(8, r.left - 248), y: Math.min(Math.max(8, r.top), window.innerHeight - 240) });
                                            } : undefined}
                                            onMouseLeave={isInvalid ? () => setOutdatedTip(null) : undefined}
                                        >
                                            {isInvalid && (
                                                <div className="absolute inset-0 pointer-events-none z-[6] rounded" style={{ backgroundImage: 'repeating-linear-gradient(45deg, rgba(220,38,38,0.16) 0, rgba(220,38,38,0.16) 7px, transparent 7px, transparent 14px)' }}></div>
                                            )}
                                            {isMobileView ? (
                                                /* MOBILE: stacked layout */
                                                <div className="flex flex-col gap-1.5 p-2.5">
                                                    <div className="flex items-center gap-2">
                                                        <div 
                                                            onClick={(e) => handleFactionIconClick(e, l.id)} 
                                                            className="h-7 w-7 shrink-0 hover:scale-110 transition-transform pointer-events-auto cursor-pointer flex items-center justify-center"
                                                            title="Change Faction"
                                                        >
                                                            <img src={`../common/icons/${l.factionIcon || 'super_earth.png'}`} className="h-full w-full object-contain" />
                                                        </div>
                                                        <span className="flex-grow text-[13px] leading-snug text-gray-200 relative z-10" style={{ fontFamily: '"Inter", sans-serif' }}>{isInvalid && <i className="fas fa-triangle-exclamation text-red-500 mr-1.5 text-[11px]"></i>}{l.name}</span>
                                                        <div className="flex items-center gap-0.5 shrink-0 pointer-events-auto relative z-10">
                                                            <button onClick={(e) => { e.stopPropagation(); handleCopyJson([l], l.name); }} className="text-blue-500 hover:text-blue-300 p-1" title="Export / Copy Build JSON"><i className="fas fa-file-export text-[10px]"></i></button>
                                                            <button onClick={(e) => { e.stopPropagation(); onUpdate(l.id); }} className="text-emerald-600 hover:text-emerald-300 p-1" title="Update"><i className="fas fa-sync-alt text-[10px]"></i></button>
                                                            <button onClick={(e) => { e.stopPropagation(); onRename(l.id); }} className="text-gray-600 hover:text-white p-1" title="Rename"><i className="fas fa-pencil-alt text-[10px]"></i></button>
                                                            <button onClick={(e) => { e.stopPropagation(); onDelete(l.id); }} className="text-red-900 hover:text-red-500 p-1" title="Delete"><i className="fas fa-times text-sm"></i></button>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-0.5 pointer-events-none">
                                                        {l.items.map((item, idx) => (
                                                            <div key={idx} className="relative" style={{ display: 'inline-flex', flexShrink: 0 }}>
                                                                <img src={`../common/icons/${item.icon}`} className="h-8 w-8 object-contain" />
                                                                {window.ArmourClassDots && window.ArmourClassDots({ name: item.name, size: 6, inset: 0 })}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                /* DESKTOP: single compact row */
                                                <div className="flex items-center gap-2 px-2 py-1.5">
                                                    <i className="fas fa-grip-vertical text-gray-700 text-[10px] shrink-0 pointer-events-none"></i>
                                                    <div 
                                                        onClick={(e) => handleFactionIconClick(e, l.id)} 
                                                        className="h-9 w-9 shrink-0 hover:scale-110 transition-transform pointer-events-auto cursor-pointer flex items-center justify-center"
                                                        title="Change Faction"
                                                    >
                                                        <img src={`../common/icons/${l.factionIcon || 'super_earth.png'}`} className="h-full w-full object-contain" />
                                                    </div>
                                                    <span className="w-32 shrink-0 text-[13px] leading-snug text-gray-200 pointer-events-none break-words relative z-10" style={{ fontFamily: '"Inter", sans-serif' }}>{isInvalid && <i className="fas fa-triangle-exclamation text-red-500 mr-1.5 text-[11px]"></i>}{l.name}</span>
                                                    <div className="flex-grow flex items-center gap-0.5 pointer-events-none">
                                                        {l.items.map((item, idx) => (
                                                            <div key={idx} className="relative" style={{ display: 'inline-flex', flexShrink: 0 }}>
                                                                <img src={`../common/icons/${item.icon}`} className="h-9 w-9 object-contain" />
                                                                {window.ArmourClassDots && window.ArmourClassDots({ name: item.name, size: 6, inset: 0 })}
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto ml-2 relative z-10">
                                                        <button onClick={(e) => { e.stopPropagation(); onUpdate(l.id); }} className="text-emerald-600 hover:text-emerald-300 p-1.5" title="Update"><i className="fas fa-sync-alt text-[10px]"></i></button>
                                                        <button onClick={(e) => { e.stopPropagation(); onRename(l.id); }} className="text-gray-500 hover:text-white p-1.5" title="Rename"><i className="fas fa-pencil-alt text-[10px]"></i></button>
                                                        <button onClick={(e) => { e.stopPropagation(); onDelete(l.id); }} className="text-red-900 hover:text-red-500 p-1.5" title="Delete"><i className="fas fa-times text-sm"></i></button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>

            {factionPicker.id && (
                <FactionPortal anchorRect={factionPicker.anchor}>
                    <div className="flex flex-col bg-black/70 backdrop-blur-md w-48 border border-gray-600 rounded-lg shadow-2xl overflow-hidden">
                        {/* Title removed per request */}
                        {factions.map(f => (
                            <div 
                                key={f} 
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    changeFaction(factionPicker.id, f); 
                                    setFactionPicker({id: null, anchor: null}); 
                                }} 
                                className="custom-select-option flex items-center p-2 hover:bg-white/10 cursor-pointer border-b border-gray-700/50 last:border-0 transition-colors"
                            >
                                <img src={`../common/icons/${f === 'generic' ? 'super_earth' : f}.png`} className="h-5 w-5 mr-3 object-contain" />
                                <span className="uppercase text-xs font-normal text-white tracking-widest">{f}</span>
                            </div>
                        ))}
                    </div>
                </FactionPortal>
            )}

            {fixState && (() => {
                const fl = savedLoadouts.find(l => l.id === fixState.id);
                if (!fl) return null;
                const remaining = outdatedOf(fl);
                const pool = (activeSlot !== null)
                    ? (itemPools[slotTypeOf(activeSlot)] || []).filter(o => (o.item || '').toLowerCase().includes(fixSearch.toLowerCase()))
                    : [];
                return ReactDOM.createPortal(
                    <div onClick={() => setFixState(null)}
                        style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 2147483647, background: 'rgba(0,0,0,0.82)', WebkitBackdropFilter: 'blur(4px)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', boxSizing: 'border-box' }}>
                        <style>{`.lmfx-slot:hover{border-color:#dc2626 !important;background:rgba(69,10,10,0.25) !important;} .lmfx-item:hover{background:#1a1a1a !important;} .lmfx-x:hover{color:#fff !important;} .lmfx-search:focus{border-color:#ca8a04 !important;} .lmfx-back:hover{color:#fff !important;} .lmfx-done:hover{background:#10b981 !important;}`}</style>
                        <div onClick={(e) => e.stopPropagation()}
                            style={{ width: '100%', maxWidth: '440px', maxHeight: '80vh', background: '#0a0a0a', border: '1px solid rgba(153,27,27,0.55)', borderRadius: '12px', boxShadow: '0 20px 60px rgba(0,0,0,0.75)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', borderBottom: '1px solid #1f2937', background: 'rgba(69,10,10,0.3)', flexShrink: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                    <i className="fas fa-wrench" style={{ color: '#f87171' }}></i>
                                    <span style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#fff' }}>Fix Loadout</span>
                                    <span style={{ fontSize: '11px', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>&mdash; {fl.name}</span>
                                </div>
                                <button className="lmfx-x" onClick={() => setFixState(null)} style={{ color: '#6b7280', fontSize: '18px', flexShrink: 0, marginLeft: '8px', background: 'none', border: 'none', cursor: 'pointer' }}><i className="fas fa-times"></i></button>
                            </div>

                            {activeSlot === null ? (
                                <div style={{ padding: '16px', overflowY: 'auto' }}>
                                    {remaining.length === 0 ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px 0', color: '#34d399' }}>
                                            <i className="fas fa-circle-check" style={{ fontSize: '28px', marginBottom: '10px' }}></i>
                                            <span style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Loadout is valid</span>
                                            <button className="lmfx-done" onClick={() => setFixState(null)} style={{ marginTop: '14px', padding: '0 22px', height: '34px', background: '#059669', color: '#000', fontSize: '11px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.1em', borderRadius: '6px', border: 'none', cursor: 'pointer' }}>Done</button>
                                        </div>
                                    ) : (
                                        <React.Fragment>
                                            <p style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Select an item to replace &middot; {remaining.length} remaining</p>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {remaining.map(({ idx, it }) => (
                                                    <button key={idx} className="lmfx-slot" onClick={() => { setFixSearch(''); setActiveSlot(idx); }}
                                                        style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '11px', background: '#000', border: '1px solid rgba(127,29,29,0.4)', borderRadius: '6px', textAlign: 'left', cursor: 'pointer', transition: 'all 0.1s' }}>
                                                        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                                                            <span style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#6b7280' }}>{slotTypeOf(idx) || 'slot'}</span>
                                                            <span style={{ fontSize: '12px', color: '#f87171', fontWeight: 'bold', textDecoration: 'line-through' }}>{it.name}</span>
                                                        </div>
                                                        <i className="fas fa-chevron-right" style={{ color: '#4b5563', marginLeft: 'auto', fontSize: '12px', flexShrink: 0 }}></i>
                                                    </button>
                                                ))}
                                            </div>
                                        </React.Fragment>
                                    )}
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1, overflow: 'hidden', minHeight: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '8px 16px', borderBottom: '1px solid #1f2937', flexShrink: 0 }}>
                                        <button className="lmfx-back" onClick={() => setActiveSlot(null)} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#9ca3af', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.08em', background: 'none', border: 'none', cursor: 'pointer' }}><i className="fas fa-arrow-left"></i> Back</button>
                                        <span style={{ fontSize: '11px', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Choose {slotTypeOf(activeSlot)}</span>
                                    </div>
                                    <div style={{ padding: '12px', borderBottom: '1px solid #1f2937', flexShrink: 0 }}>
                                        <input className="lmfx-search" autoFocus value={fixSearch} onChange={(e) => setFixSearch(e.target.value)} placeholder="Type to search..."
                                            style={{ width: '100%', background: '#000', border: '1px solid #333', borderRadius: '4px', padding: '8px 12px', fontSize: '14px', color: '#fff', outline: 'none' }} />
                                    </div>
                                    <div style={{ overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignContent: 'start' }}>
                                        {pool.length > 0 ? pool.map((opt, i) => (
                                            <div key={i} className="lmfx-item" onClick={() => chooseItem(fl.id, activeSlot, opt)}
                                                style={{ padding: '6px 8px', fontSize: '13px', color: '#fff', background: '#000', cursor: 'pointer', borderBottom: '1px solid #111', borderRight: '1px solid #111', display: 'flex', alignItems: 'center', gap: '10px', textTransform: 'capitalize' }}>
                                                <img src={`../common/icons/${opt.icon}`} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: '38px', height: '38px', objectFit: 'contain', flexShrink: 0 }} />
                                                <span style={{ whiteSpace: 'normal', wordBreak: 'break-word', lineHeight: 1.2, pointerEvents: 'none' }}>{opt.item}</span>
                                            </div>
                                        )) : (
                                            <div style={{ gridColumn: '1 / -1', padding: '24px', textAlign: 'center', color: '#6b7280', fontStyle: 'italic', letterSpacing: '0.1em' }}>No matching equipment</div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>,
                    document.body
                );
            })()}

            {outdatedTip && (
                <div className="fixed z-[9999] pointer-events-none" style={{ left: outdatedTip.x, top: outdatedTip.y }}>
                    <div className="w-60 bg-[#0a0a0a] border border-red-800/60 rounded-lg shadow-2xl shadow-black/70 overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-2 bg-red-950/40 border-b border-red-900/50">
                            <i className="fas fa-triangle-exclamation text-red-500"></i>
                            <span className="text-[10px] font-black uppercase tracking-widest text-red-400">Outdated Loadout</span>
                        </div>
                        <div className="p-3">
                            <p className="text-[10px] text-gray-400 leading-snug mb-2.5">These items have old names or are from a previous version of the site. <span className="text-yellow-400 font-bold">Click the loadout to replace them.</span></p>
                            <div className="space-y-1.5">
                                {outdatedTip.items.map((it, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <img src={`../common/icons/${it.icon}`} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '../common/icons/empty.png'; }} className="w-6 h-6 object-contain shrink-0 opacity-80" />
                                        <span className="text-[11px] text-red-300 font-medium truncate">{it.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </React.Fragment>
    );
};