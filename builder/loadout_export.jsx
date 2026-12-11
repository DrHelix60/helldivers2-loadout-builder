/**
 * loadout_export.jsx v3
 * 1. Infographic Export — popup with faction-grouped loadout list, renders compact cards
 * 2. Quick Snapshot — vertical sidebar-style card of current selections
 */

const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const getExportDate = () => {
    const d = new Date();
    return `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth()+1).toString().padStart(2,'0')}/${d.getFullYear()}`;
};

// ═══════════════════════════════════════════════════════════════
//  MULTI-LOADOUT INFOGRAPHIC
// ═══════════════════════════════════════════════════════════════

const MultiLoadoutInfographic = ({ loadouts, title }) => (
    <div className="flex flex-col gap-1 p-8" style={{ fontFamily: '"Inter", sans-serif', background: 'rgb(5,5,5)', width: '580px' }}>
        <div className="flex justify-between items-center pb-4 mb-2" style={{ borderBottom: '1px solid #1a1a1a' }}>
            <h1 className="text-3xl text-white tracking-[0.12em]">{title || 'My Loadouts'}</h1>
            <span className="text-[11px] text-gray-600 shrink-0 ml-4">{getExportDate()}</span>
        </div>
        {loadouts.map((l, i) => (
            <div key={l.id || i} className="flex items-center gap-3 rounded px-3 py-2" style={{ background: '#000', border: '1px solid #111' }}>
                <img 
                    src={`../common/icons/${l.factionIcon || 'super_earth.png'}`} 
                    className="w-9 h-9 object-contain shrink-0" 
                    onError={(e) => { e.target.onerror = null; e.target.src = BLANK_PNG; }} 
                />
                <span className="w-32 shrink-0 text-[13px] text-white leading-snug break-words">{l.name}</span>
                <div className="flex items-center gap-0.5 shrink-0" style={{ flexWrap: 'nowrap' }}>
                    {(l.items || []).map((item, idx) => (
                        <div key={idx} style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                            <img 
                                src={`../common/icons/${item.icon || 'super_earth.png'}`} 
                                className="w-8 h-8 object-contain shrink-0" 
                                onError={(e) => { e.target.onerror = null; e.target.src = BLANK_PNG; }} 
                            />
                            {window.ArmourClassDots && window.ArmourClassDots({ name: item.name, size: 5, inset: 0 })}
                        </div>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

// ═══════════════════════════════════════════════════════════════
//  QUICK SNAPSHOT — vertical column, white text, black bg
// ═══════════════════════════════════════════════════════════════

// Shared armour-class dots (red, thin white border): Light=1, Medium=2, Heavy=3, drawn as an
// inverted triangle (2 over 1). Self-filtering: returns null for any name without a
// "(LIGHT/MEDIUM/HEAVY)" suffix, so it can be dropped on any icon and only armour shows dots.
// Global (window.*) so loadout_manager.jsx and mobile_layout.jsx reuse the same renderer.
window.ArmourClassDots = ({ name, size = 9, inset = 2 }) => {
    const n = /\(HEAVY\)/i.test(name || '') ? 3 : /\(MEDIUM\)/i.test(name || '') ? 2 : /\(LIGHT\)/i.test(name || '') ? 1 : 0;
    if (!n) return null;
    const dot = { width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: '#dc2626',
        border: '1px solid #ffffff', boxSizing: 'border-box', display: 'block' };
    return (
        <div style={{ position: 'absolute', top: `${inset}px`, right: `${inset}px`, display: 'flex',
            flexDirection: 'column', alignItems: 'center', gap: '2px', pointerEvents: 'none', zIndex: 5 }}>
            {n >= 2 ? <div style={{ display: 'flex', gap: '2px' }}><span style={dot}></span><span style={dot}></span></div>
                    : <span style={dot}></span>}
            {n === 3 && <span style={dot}></span>}
        </div>
    );
};

const SnapshotCard =  ({ faction, caseName, loadout, caseIcon: caseIconProp }) => {
    const items = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster']
        .map(slot => loadout[slot]).filter(Boolean);
    
    const caseIcon = caseIconProp || (caseName || 'normal').toLowerCase().replace(/ /g, '_') + '.png';

    return (
        <div className="flex flex-col" style={{ fontFamily: '"Inter", sans-serif', background: '#000', width: '500px' }}>
            {/* Faction */}
            <div className="flex items-center justify-center gap-4 px-5" style={{ background: '#000', minHeight: '72px' }}>
                <img src={`../common/icons/${faction || 'bugs'}.png`} className="object-contain shrink-0" style={{ width: '56px', height: '56px' }} onError={(e) => { e.target.onerror = null; e.target.src = BLANK_PNG; }} />
                <span className="text-[24px] text-white uppercase tracking-wider">{faction}</span>
            </div>
            <div style={{ height: '2px', background: '#111' }}></div>
            {/* Case */}
            <div className="flex items-center justify-center gap-4 px-5" style={{ background: '#000', minHeight: '72px' }}>
                <img src={`../common/icons/${caseIcon}`} className="object-contain shrink-0" style={{ width: '56px', height: '56px' }} onError={(e) => { e.target.onerror = null; e.target.src = BLANK_PNG; }} />
                <span className="text-[24px] text-white" style={{ overflowWrap: 'break-word' }}>{caseName || 'Normal'}</span>
            </div>
            <div style={{ height: '4px', background: '#222' }}></div>
            {/* Items */}
            {items.map((item, idx) => (
                <React.Fragment key={idx}>
                    <div className="flex items-center gap-4 px-5" style={{ background: '#000', minHeight: '72px' }}>
                        <img src={`../common/icons/${item.icon || 'super_earth.png'}`} className="object-contain shrink-0" style={{ width: '56px', height: '56px' }} onError={(e) => { e.target.onerror = null; e.target.src = BLANK_PNG; }} />
                        <span className="text-[24px] text-white min-w-0 flex-1" style={{ overflowWrap: 'break-word' }}>{item.item}</span>
                    </div>
                    {idx < items.length - 1 && <div style={{ height: '2px', background: '#0a0a0a' }}></div>}
                </React.Fragment>
            ))}
        </div>
    );
};

// ═══════════════════════════════════════════════════════════════
//  EXPORT SELECTION PANEL — faction-grouped, all icons shown
// ═══════════════════════════════════════════════════════════════

const FACTION_ORDER = ['generic', 'bugs', 'bots', 'squids'];

const ExportSelectionPanel = ({ isOpen, onClose, savedLoadouts, onExport }) => {
    const [selected, setSelected] = React.useState(new Set());
    const [title, setTitle] = React.useState('My Loadouts');

    const toggle = (id) => setSelected(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        return next;
    });

    const selectAll = () => setSelected(new Set(savedLoadouts.map(l => l.id)));
    const selectNone = () => setSelected(new Set());

    // Group by faction
    const grouped = React.useMemo(() => {
        const map = {};
        FACTION_ORDER.forEach(f => { map[f] = []; });
        savedLoadouts.forEach(l => {
            const f = (l.faction || 'generic').toLowerCase();
            if (!map[f]) map[f] = [];
            map[f].push(l);
        });
        return map;
    }, [savedLoadouts]);

    if (!isOpen) return null;

    const overLimit = selected.size > 25;

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/80" onClick={onClose}>
            <div className="bg-[#0a0a0a] border border-[#222] rounded-lg w-[500px] max-h-[80vh] flex flex-col shadow-2xl" onClick={e => e.stopPropagation()} style={{ fontFamily: '"Inter", sans-serif' }}>
                <div className="flex items-center justify-between p-4 border-b border-[#222]">
                    <div className="flex items-center gap-3">
                        <i className="fas fa-image text-yellow-500"></i>
                        <span className="text-[13px] text-white uppercase tracking-wider">Export Loadouts</span>
                    </div>
                    <button onClick={onClose} className="text-gray-500 hover:text-white text-xl">&times;</button>
                </div>

                <div className="px-4 pt-3">
                    <input 
                        type="text" value={title} onChange={e => setTitle(e.target.value)}
                        placeholder="Image title..."
                        className="w-full bg-black border border-[#222] rounded px-3 py-2 text-[13px] text-white outline-none focus:border-yellow-500/50"
                        style={{ fontFamily: '"Inter", sans-serif' }}
                    />
                </div>

                <div className="flex items-center gap-3 px-4 pt-3">
                    <button onClick={selectAll} className="text-[10px] text-yellow-500 hover:text-yellow-300 uppercase tracking-wider">Select all</button>
                    <span className="text-gray-700">|</span>
                    <button onClick={selectNone} className="text-[10px] text-gray-500 hover:text-gray-300 uppercase tracking-wider">Clear</button>
                    <span className="ml-auto text-[10px] text-gray-600">{selected.size} selected</span>
                </div>

                {/* Warning for >25 */}
                {overLimit && (
                    <div className="mx-4 mt-2 px-3 py-2 bg-red-900/20 border border-red-500/30 rounded text-[10px] text-red-400 flex items-center gap-2">
                        <i className="fas fa-exclamation-triangle"></i>
                        <span>Exporting more than 25 loadouts may fail due to browser image size limits. Try selecting fewer.</span>
                    </div>
                )}

                {/* Faction-grouped loadout list */}
                <div className="flex-grow overflow-y-auto p-4 space-y-4 thin-scrollbar">
                    {FACTION_ORDER.map(fKey => {
                        const items = grouped[fKey];
                        if (!items || items.length === 0) return null;
                        return (
                            <div key={fKey}>
                                <div className="text-[9px] text-gray-500 uppercase tracking-[0.2em] border-b border-gray-800/50 pb-1 mb-1.5">{fKey}</div>
                                <div className="space-y-1">
                                    {items.map(l => (
                                        <div 
                                            key={l.id} 
                                            onClick={() => toggle(l.id)}
                                            className={`flex items-center gap-2 p-1.5 rounded cursor-pointer border transition-colors ${selected.has(l.id) ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-black border-transparent hover:border-[#222]'}`}
                                        >
                                            <div className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${selected.has(l.id) ? 'bg-yellow-500 border-yellow-500' : 'border-gray-600'}`}>
                                                {selected.has(l.id) && <i className="fas fa-check text-[8px] text-black"></i>}
                                            </div>
                                            <img src={`../common/icons/${l.factionIcon || 'super_earth.png'}`} className="w-5 h-5 object-contain shrink-0" />
                                            <span className="text-[11px] text-gray-300 w-28 shrink-0 leading-tight break-words" style={{ fontFamily: '"Inter", sans-serif' }}>{l.name}</span>
                                            <div className="flex items-center gap-0.5 flex-grow min-w-0 flex-wrap">
                                                {(l.items || []).map((item, idx) => (
                                                    <img key={idx} src={`../common/icons/${item.icon}`} className="w-5 h-5 object-contain" />
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-[#222]">
                    <button 
                        onClick={() => { onExport(Array.from(selected), title); onClose(); }}
                        disabled={selected.size === 0}
                        className={`w-full py-2.5 rounded text-[12px] uppercase tracking-wider font-medium transition-all ${selected.size > 0 ? 'bg-yellow-500 hover:bg-yellow-600 text-black' : 'bg-gray-800 text-gray-600 cursor-not-allowed'}`}
                    >
                        <i className="fas fa-image mr-2"></i>Export {selected.size} Loadout{selected.size !== 1 ? 's' : ''} to Clipboard
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

// ═══════════════════════════════════════════════════════════════
//  MAIN EXPORT BUTTONS
// ═══════════════════════════════════════════════════════════════

window.LoadoutExportButtons = () => {
    const containerRef = React.useRef(null);
    const [status, setStatus] = React.useState('idle');
    const [snapStatus, setSnapStatus] = React.useState('idle');
    const [showPanel, setShowPanel] = React.useState(false);
    const [renderData, setRenderData] = React.useState(null);

    const getSavedLoadouts = () => {
        try { return JSON.parse(localStorage.getItem(window.LOCAL_STORAGE_KEY) || '[]'); } catch { return []; }
    };

    // --- INFOGRAPHIC EXPORT ---
    const handleInfographicExport = (selectedIds, title) => {
        const allLoadouts = getSavedLoadouts();
        const toExport = allLoadouts
            .filter(l => selectedIds.includes(l.id))
            .sort((a, b) => FACTION_ORDER.indexOf((a.faction || 'generic').toLowerCase()) - FACTION_ORDER.indexOf((b.faction || 'generic').toLowerCase()));
        if (toExport.length === 0) return;

        setStatus('exporting');
        setRenderData(null);
        setTimeout(() => setRenderData({ loadouts: toExport, title }), 50);
    };

    React.useEffect(() => {
        if (renderData && status === 'exporting' && containerRef.current) {
            const timer = setTimeout(async () => {
                try {
                    const numLoadouts = renderData.loadouts.length;
                    const pixelRatio = numLoadouts > 20 ? 1 : numLoadouts > 10 ? 1.5 : 2;

                    const blob = await window.htmlToImage.toBlob(containerRef.current, {
                        backgroundColor: 'rgb(5,5,5)', pixelRatio, skipFonts: true, imagePlaceholder: BLANK_PNG
                    });
                    if (!blob) throw new Error('Capture returned null');

                    if (navigator.clipboard?.write) {
                        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                    }
                    setStatus('success');
                    setTimeout(() => setStatus('idle'), 2500);
                } catch (err) {
                    console.error("Infographic export failed:", err);
                    try {
                        const blob = await window.htmlToImage.toBlob(containerRef.current, {
                            backgroundColor: 'rgb(5,5,5)', pixelRatio: 1, skipFonts: true, imagePlaceholder: BLANK_PNG
                        });
                        if (blob) {
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a'); a.href = url; a.download = 'loadouts.png'; a.click();
                            URL.revokeObjectURL(url);
                        }
                    } catch (e2) { console.error("Download fallback failed:", e2); }
                    setStatus('idle');
                } finally {
                    setRenderData(null);
                }
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [renderData, status]);

    // --- QUICK SNAPSHOT ---
    const handleSnapshot = async () => {
        if (!window.htmlToImage) return;
        setSnapStatus('exporting');
        
        try {
            const stored = sessionStorage.getItem('helldivers-builder-selections');
            const parsed = stored ? JSON.parse(stored) : {};
            const faction = parsed.faction || 'bugs';
            const caseName = parsed.caseName || 'Normal';
            const selections = parsed.selections || {};

            let caseIcon = null;
            if (window.dbData?.enemy_cases) {
                const caseRow = window.dbData.enemy_cases.find(c => c.case_name === caseName && c.icon);
                if (caseRow) caseIcon = caseRow.icon;
            }

            const loadout = {};
            if (window.dbData?.loadout_items) {
                ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'].forEach(slot => {
                    const itemName = selections[slot];
                    if (itemName) {
                        const match = window.dbData.loadout_items.find(i => (i.item || '').toUpperCase() === itemName.toUpperCase());
                        if (match) loadout[slot] = match;
                    }
                });
            }

            const tempDiv = document.createElement('div');
            tempDiv.style.cssText = 'position:fixed;top:20000px;left:20000px;pointer-events:none;z-index:-9999;';
            document.body.appendChild(tempDiv);

            const root = ReactDOM.createRoot(tempDiv);
            root.render(React.createElement(SnapshotCard, { faction, caseName, loadout, caseIcon }));

            await new Promise(r => setTimeout(r, 200));

            const target = tempDiv.firstChild || tempDiv;
            const blob = await window.htmlToImage.toBlob(target, {
                backgroundColor: '#000', pixelRatio: 2, skipFonts: true, imagePlaceholder: BLANK_PNG
            });

            if (navigator.clipboard?.write && blob) {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            }

            root.unmount();
            document.body.removeChild(tempDiv);

            setSnapStatus('success');
            setTimeout(() => setSnapStatus('idle'), 2500);
        } catch (err) {
            console.error("Snapshot failed:", err);
            setSnapStatus('idle');
        }
    };

    return (
        <React.Fragment>
            <button 
                onClick={() => setShowPanel(true)} 
                disabled={status === 'exporting'}
                title="Export selected loadouts as image"
                className={`w-8 h-8 flex items-center justify-center rounded transition-all border border-transparent ${status === 'success' ? 'text-emerald-400 bg-emerald-900/20' : status === 'exporting' ? 'text-yellow-400 bg-yellow-900/20' : 'text-pink-400 hover:text-white bg-pink-900/20 hover:bg-pink-900/40'}`}
            >
                <i className={`fas ${status === 'exporting' ? 'fa-spinner fa-spin' : status === 'success' ? 'fa-check' : 'fa-image'} text-sm`}></i>
            </button>

            <button 
                onClick={handleSnapshot} 
                disabled={snapStatus === 'exporting'}
                title="Copy current loadout to clipboard"
                className={`w-8 h-8 flex items-center justify-center rounded transition-all border border-transparent ${snapStatus === 'success' ? 'text-emerald-400 bg-emerald-900/20' : snapStatus === 'exporting' ? 'text-yellow-400 bg-yellow-900/20' : 'text-blue-400 hover:text-white bg-blue-900/20 hover:bg-blue-900/40'}`}
            >
                <i className={`fas ${snapStatus === 'exporting' ? 'fa-spinner fa-spin' : snapStatus === 'success' ? 'fa-check' : 'fa-camera'} text-sm`}></i>
            </button>

            <ExportSelectionPanel 
                isOpen={showPanel} 
                onClose={() => setShowPanel(false)} 
                savedLoadouts={getSavedLoadouts()} 
                onExport={handleInfographicExport} 
            />

            <div className="fixed top-[20000px] left-[20000px] pointer-events-none z-[-9999]">
                <div ref={containerRef}>
                    {renderData && <MultiLoadoutInfographic loadouts={renderData.loadouts} title={renderData.title} />}
                </div>
            </div>
        </React.Fragment>
    );
};

// ═══════════════════════════════════════════════════════════════
//  AUTO-INJECTOR
// ═══════════════════════════════════════════════════════════════

(function initializeExportInjector() {
    const observer = new MutationObserver(() => {
        const h2 = document.querySelector('#loadouts-panel-react h2');
        if (h2 && !document.getElementById('loadout-export-container')) {
            const container = document.createElement('div');
            container.id = 'loadout-export-container';
            container.className = "inline-flex gap-2 ml-4 align-middle font-sans pointer-events-auto";
            h2.appendChild(container);
            
            const root = ReactDOM.createRoot(container);
            root.render(React.createElement(window.LoadoutExportButtons));
        }
    });

    const startObserving = () => {
        observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', startObserving);
    } else {
        startObserving();
    }
})();