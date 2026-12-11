/**
 * mobile_layout.jsx
 * Defines the responsive mobile layout component.
 * Features: Overlay sidebar expansion, stable chart width, 2px padding alerts,
 * ghost scrollbars, and no bold weights.
 * Updated: Added aggressive top/bottom/inset constraints to the body/html to permanently 
 * freeze the mobile browser's native scrolling and stop the URL bar from covering the footer.
 */

window.MobileLayout = ({ 
    loadout, setLoadout, dbData, faction, setFaction, 
    selectedCaseName, setSelectedCaseName, alerts, activeTrace,
    lockedSlots, toggleLock, isRandomiserMode, setIsRandomiserMode,
    executeRandomiser, settings, setIsSettingsOpen,
    setIsLoadoutPanelOpen, handleShare, shareStatus, isOptMode,
    SLOTS, FACTIONS, tooltipHtml, setTooltipHtml,
    setIsTeamMode, setHasLoadedTeam
}) => {
    // SCOPED CONSTANT: Prevents global redeclaration errors in the production bundler
    const VIEWS = ['loadout', 'enemy', 'faction', 'weighted', 'weighted_f', 'aggregates', 'metrics', 'thresholds'];

    // PERF: Charts use deferred loadout so UI paints instantly, charts catch up in background
    const chartLoadout = loadout;

    // isFlipped toggles between Primary (Charts) and Secondary (Stats) views
    const [isFlipped, setIsFlipped] = React.useState(false);
    const [isExpanded, setIsExpanded] = React.useState(false); 
    const [activeModal, setActiveModal] = React.useState(null); 
    const [searchQuery, setSearchQuery] = React.useState('');
    const [statMode, setStatMode] = React.useState(() => { try { return localStorage.getItem('tooltipStatMode') === '1'; } catch(e) { return false; } });
    React.useEffect(() => { window.tooltipStatMode = statMode; }, [statMode]);
    const toggleStatMode = () => { setStatMode(m => { const n = !m; window.tooltipStatMode = n; try { localStorage.setItem('tooltipStatMode', n ? '1' : '0'); } catch(e) {} return n; }); };
    const [activeDataView, setActiveDataView] = React.useState('loadout');

    const displayCase = selectedCaseName || 'Normal';
    const handleToggleView = () => setIsFlipped(!isFlipped);

    // Global Mobile Tooltip Interceptor (STRICTLY for Item Tooltips)
    React.useEffect(() => {
        window.setMobileTooltip = (html) => setTooltipHtml(html);

        const handleGlobalInteraction = (e) => {
            // Ignore if clicking the active tooltip overlay itself
            if (e.target.closest('#mobile-tooltip-overlay')) return;

            // Item-DB tooltips take priority (rich lookup), then generic chart HTML tooltips.
            const itemTarget = e.target.closest('[data-tooltip-item]');
            const htmlTarget = e.target.closest('[data-tooltip-html]');

            if (itemTarget && window.getItemTooltip) {
                const content = window.getItemTooltip(
                    itemTarget.getAttribute('data-tooltip-item'), 
                    itemTarget.getAttribute('data-tooltip-type') || 'armour',
                    itemTarget.getAttribute('data-tooltip-icon') 
                );
                setTooltipHtml(content);
            } else if (htmlTarget) {
                // Chart tooltips (data-tooltip-html) -> conditions box on mobile tap.
                setTooltipHtml(htmlTarget.getAttribute('data-tooltip-html'));
            }
        };

        // Passive listeners for responsive mobile taps
        document.addEventListener('touchstart', handleGlobalInteraction, { passive: true });
        document.addEventListener('mousedown', handleGlobalInteraction);

        return () => {
            document.removeEventListener('touchstart', handleGlobalInteraction);
            document.removeEventListener('mousedown', handleGlobalInteraction);
        }
    }, [setTooltipHtml]);

    // Logic updated to immediately trigger tooltip matching the newly selected item
    const handleSelect = (value, type) => {
        if (type === 'faction') {
            setFaction(value);
            if (window.getItemTooltip) setTooltipHtml(window.getItemTooltip(value, 'faction', `${value}.png`));
        }
        else if (type === 'case') {
            setSelectedCaseName(value);
        }
        else {
            setLoadout(prev => ({ ...prev, [type]: value }));
            if (value && value.item && window.getItemTooltip) {
                setTooltipHtml(window.getItemTooltip(value.item, value.type || type, value.icon));
            }
        }
        setActiveModal(null);
        setSearchQuery('');
    };

    const getModalTitle = () => {
        if (activeModal === 'faction') return 'FACTION';
        if (activeModal === 'case') return 'SCENARIO';
        const slotDef = SLOTS.find(s => s.id === activeModal);
        return slotDef ? slotDef.placeholder.replace(/^NO\s+/i, '') : 'SELECT ITEM';
    };

    const isLocked = (id) => lockedSlots.includes(id);

    // Precise brand styles
    const bgMain = "rgb(5, 5, 5)";
    const bgList = "rgba(5, 5, 5, 0.7)";

    const renderModalContent = () => {
        if (!activeModal) return null;
        const itemCardClass = (isSelected) => `flex items-center p-2.5 rounded-sm border shadow-inner active:border-yellow-500/50 cursor-pointer ${isSelected ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90 border-[#222]'}`;

        if (activeModal === 'faction' || activeModal === 'case') {
            const list = activeModal === 'faction' ? FACTIONS : [...new Set((dbData.enemy_cases || []).map(c => c.case_name))].sort();
            return (
                <div className="grid grid-cols-1 gap-[1px] rounded-lg overflow-hidden" style={{ background: bgList }}>
                    {list.map(item => {
                        const isSelected = activeModal === 'faction' ? faction === item : selectedCaseName === item;
                        let iconSrc = `../common/icons/${item}.png`;
                        if (activeModal === 'case') {
                            const row = dbData.enemy_cases.find(r => r.case_name === item && r.icon);
                            iconSrc = row ? `../common/icons/${row.icon}` : `../common/icons/${item.toLowerCase().replace(/ /g, '_')}.png`;
                        }
                        return (
                            <div key={item} onClick={() => handleSelect(item, activeModal)} className={itemCardClass(isSelected)}>
                                <img src={iconSrc} className="w-8 h-8 mr-3 object-contain" onError={e => e.target.style.display='none'} />
                                <span className="text-sm font-normal uppercase tracking-widest text-gray-300 whitespace-normal break-words">{item}</span>
                            </div>
                        );
                    })}
                </div>
            );
        }

        const slotDef = SLOTS.find(s => s.id === activeModal);
        const items = (dbData.loadout_items || []).filter(i => (i.type || '').toLowerCase() === (slotDef?.type || '').toLowerCase());
        const filtered = items.filter(i => i.item.toLowerCase().includes(searchQuery.toLowerCase()));

        return (
            <div className="flex flex-col h-full rounded-lg overflow-hidden" style={{ background: bgList }}>
                <div className="p-2 border-b border-white/5 flex items-center gap-2">
                    <button onClick={toggleStatMode}
                        title={statMode ? 'Tapping an item shows DETAILED stats' : 'Tapping an item shows simple info'}
                        className="shrink-0 w-9 h-9 rounded flex items-center justify-center border transition-colors"
                        style={{ borderColor: statMode ? '#eab308' : '#333', color: statMode ? '#eab308' : '#777', background: statMode ? 'rgba(234,179,8,0.12)' : 'transparent' }}>
                        <i className={`fas ${statMode ? 'fa-chart-column' : 'fa-circle-info'} text-[14px]`}></i>
                    </button>
                    <input type="text" placeholder="Filter items..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="flex-grow bg-black/40 border border-gray-800 rounded py-2 px-3 text-xs text-white outline-none font-normal" />
                </div>
                <div className="grid grid-cols-3 gap-[1px] pb-20 overflow-y-auto custom-scrollbar-minimal">
                    {filtered.map(item => (
                        <div key={item.item} onClick={() => handleSelect(item, activeModal)} className={`flex flex-col items-center p-2 border shadow-inner cursor-pointer ${loadout[activeModal]?.item === item.item ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/30 border-[#222]'}`}>
                            <img src={`../common/icons/${item.icon}`} className="w-10 h-10 object-contain mb-1" onError={e => e.target.style.display='none'} />
                            <span className="text-[12px] text-center uppercase leading-tight font-normal whitespace-normal break-words">{item.item}</span>
                        </div>
                    ))}
                </div>
            </div>
        );
    };

    // The constant width footprint of the collapsed sidebar.
    const BASE_SIDEBAR_WIDTH = '3.5rem';

    return (
        <div className="flex h-full w-full text-white overflow-hidden relative font-sans font-normal" style={{ background: bgMain }}>
            <style>{`
                /* MOBILE-SPECIFIC OVERRIDES
                   Core body/html/root height+overflow rules are in builder.php <head>
                   so they're available before React mounts. These are mobile-only additions. */
                body {
                    /* Prevent iOS pull-to-refresh and elastic bounce */
                    touch-action: none !important;
                    -webkit-overflow-scrolling: auto !important;
                }

                /* Ghost Scrollbar: Transparent unless active */
                .custom-scrollbar-minimal::-webkit-scrollbar { width: 4px; background: transparent; }
                .custom-scrollbar-minimal::-webkit-scrollbar-thumb { background: transparent; border-radius: 4px; }
                .custom-scrollbar-minimal:active::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); }

                /* View Transition Container */
                .mobile-viewport-container {
                    transition: transform 0.4s cubic-bezier(0.25, 1, 0.5, 1);
                    will-change: transform;
                }

                /* Mobile Chart Overrides: Trap ChartsView and force vertical stack */
                .mobile-charts-wrapper > div.absolute.inset-0 {
                    position: relative !important;
                    height: auto !important;
                    overflow: visible !important;
                }
                
                .mobile-charts-wrapper .grid,
                .mobile-charts-wrapper [class*="grid-cols-"] {
                    display: flex !important;
                    flex-direction: column !important;
                    gap: 4px !important;
                    height: auto !important;
                }
                
                .mobile-charts-wrapper .grid > div,
                .mobile-charts-wrapper [class*="grid-cols-"] > div {
                    height: 300px !important;
                    min-height: 300px !important;
                    width: 100% !important;
                    flex-shrink: 0 !important;
                    position: relative !important;
                }

                /* Remove external padding from nested alert components */
                .alert-inner-wrapper > * { padding: 0 !important; margin: 0 !important; font-weight: 400 !important; }
                
                /* Global text weight reset */
                span, div, h3, h4, button, input { font-weight: 400 !important; }
            `}</style>

            {/* Stable Viewport Container: Full width, zero padding */ }
            <div className="flex-grow h-full overflow-hidden relative shrink-0 w-full">
                
                {/* Slider Track Container — Explicit width replaces max-content 
                    which iOS Safari miscomputes inside flex+overflow:hidden parents.
                    Total = panel + gap + panel = (100vw-S) + S + (100vw-S) = 200vw - S */}
                <div 
                    className="flex h-full mobile-viewport-container"
                    style={{ 
                        width: `calc(200vw - ${BASE_SIDEBAR_WIDTH})`,
                        transform: `translateX(${isFlipped ? '-100vw' : '0px'})`
                    }}
                >
                    {/* PRIMARY VIEW: ALL CHARTS COLUMN (Face 1 + Face 2) */}
                    <div 
                        className="h-full overflow-y-auto custom-scrollbar-minimal p-0 shrink-0 bg-[#050505]"
                        style={{ width: `calc(100vw - ${BASE_SIDEBAR_WIDTH})`, touchAction: 'pan-y' }}
                    >
                        {!isFlipped && (
                        <div className="pb-[280px] w-full relative mobile-charts-wrapper flex flex-col gap-1">
                            {window.ChartsView ? (
                                <window.ChartsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} isMobile={true} />
                            ) : (
                                <div className="flex items-center justify-center h-[300px] text-xs text-red-500 font-normal uppercase">Database Offline</div>
                            )}
                            
                            {/* Seamlessly append the expansion slots (Face 2) */}
                            {window.ExtendedChartsView && (
                                <>
                                    <div className="h-1 bg-[#111] w-full my-1 shrink-0"></div>
                                        <window.ExtendedChartsView loadout={chartLoadout} dbData={dbData} faction={faction} selectedCaseName={selectedCaseName} isMobile={true} />                                </>
                            )}
                        </div>
                        )}
                    </div>

                    {/* GAP: Fills the exact width of the sidebar footprint */}
                    <div 
                        className="h-full shrink-0" 
                        style={{ width: BASE_SIDEBAR_WIDTH }}
                    ></div>
                    
                    {/* SECONDARY VIEW: FACE 3 DATA MATRIX */}
                    <div 
                        className="h-full flex flex-col bg-[#050505] shrink-0"
                        style={{ width: `calc(100vw - ${BASE_SIDEBAR_WIDTH})` }}
                    >
                        {isFlipped && (<>
                        {/* Mobile Tab Navigation */}
                        <div className="h-auto border-b border-[#222] flex items-center shrink-0 overflow-x-auto no-scrollbar bg-[#111]">
                            {VIEWS.map(view => {
                                const isActive = activeDataView === view;
                                const label = view === 'weighted_f' ? 'factored' : view.replace('_', ' ');
                                return (
                                    <button 
                                        key={view} 
                                        onClick={() => setActiveDataView(view)} 
                                        className={`px-5 py-3 text-[11px] font-normal uppercase transition-colors relative z-10 font-sans border-r border-[#222] last:border-r-0 whitespace-nowrap shrink-0 ${isActive ? 'text-black bg-yellow-500' : 'text-white hover:bg-white/5'}`}
                                    >
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                        
                        {/* Render Active View Data — takes 60% */}
                        <div className="overflow-hidden relative" style={{ flex: '3 1 0%', minHeight: 0 }}>
                            <div key={activeDataView} className="h-full w-full animate-in fade-in duration-150 overflow-y-auto custom-scrollbar-minimal pb-[80px]">
                                {activeDataView === 'loadout' && window.LoadoutItemsView && <window.LoadoutItemsView loadout={chartLoadout} />}
                                {activeDataView === 'enemy' && window.EnemyWeightsView && <window.EnemyWeightsView enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} />}
                                {activeDataView === 'faction' && window.FactionWeightsView && <window.FactionWeightsView dbData={dbData} selectedCaseName={selectedCaseName} />}
                                
                                {activeDataView === 'weighted' && window.WeightedItemsView && <window.WeightedItemsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                                {activeDataView === 'weighted_f' && window.WeightedFactoredItemsView && <window.WeightedFactoredItemsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                                {activeDataView === 'aggregates' && window.WeightedAggregatesView && <window.WeightedAggregatesView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                                {activeDataView === 'metrics' && window.MetricsView && <window.MetricsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                                {activeDataView === 'thresholds' && window.ThresholdsView && <window.ThresholdsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                            </div>
                        </div>

                        {/* Inspector Panel — fills remaining space below data views */}
                        <div className="border-t border-[#222] overflow-y-auto custom-scrollbar-minimal bg-black pb-[200px]" style={{ flex: '2 1 0%', minHeight: 0 }}>
                            {window.InspectorPanel && <window.InspectorPanel activeTrace={activeTrace} />}
                        </div>
                        </>)}
                    </div>
                </div>

                {/* DYNAMIC EFFECTS BOX (Moved out to specific components) */}
                {!isFlipped && window.EffectsPanel && (
                    <window.EffectsPanel 
                        isMobile={true} 
                        alerts={alerts} 
                        tooltipHtml={tooltipHtml} 
                        setTooltipHtml={setTooltipHtml}
                        BASE_SIDEBAR_WIDTH={BASE_SIDEBAR_WIDTH}
                    />
                )}
            </div>

            {/* EXPANDABLE SIDEBAR - Overlay expansion over charts */}
            <div 
                className={`fixed top-0 right-0 h-auto bg-[#050505]/95 backdrop-blur-md z-[60] border-l border-b border-white/5 rounded-bl-xl transition-all duration-300 transform-gpu flex flex-col shadow-[-2px_2px_4px_rgba(255,255,255,0.08)] ${isExpanded ? 'w-64' : 'w-14'}`}
                style={{ maxHeight: 'calc(100dvh - 80px)' }}
            >
                <div className="flex flex-col gap-[1px] overflow-y-auto custom-scrollbar-minimal">
                    
                    {/* Faction Trigger */}
                    <div onClick={() => setActiveModal('faction')} className={`h-12 w-full flex items-center border-b border-white/5 shadow-inner cursor-pointer hover:bg-white/5 shrink-0 ${activeModal === 'faction' ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90'}`}>
                        <img src={`../common/icons/${faction}.png`} className="w-12 h-12 p-2 object-contain shrink-0" />
                        {isExpanded && <span className="ml-1 text-[16px] font-normal uppercase tracking-widest text-gray-300">{faction}</span>}
                    </div>
                    
                    {/* Scenario Trigger */}
                    <div onClick={() => setActiveModal('case')} className={`h-12 w-full flex items-center border-b border-white/5 shadow-inner cursor-pointer hover:bg-white/5 shrink-0 ${activeModal === 'case' ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90'}`}>
                        <img src={`../common/icons/${displayCase.toLowerCase().replace(/ /g, '_')}.png`} className="w-12 h-12 p-3 object-contain shrink-0" onError={e => e.target.style.display='none'} />
                        {isExpanded && <span className="ml-1 text-[16px] font-normal uppercase tracking-widest truncate text-gray-300">{displayCase}</span>}
                    </div>
                    
                    {/* Tapered Silver Separation Line */}
                    <div className="h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px]"></div>

                    {/* Loadout Slots */}
                    {SLOTS.map(slot => {
                        const item = loadout[slot.id];
                        const rowBgClass = isLocked(slot.id) ? 'bg-emerald-900/40 border-emerald-500/50' : activeModal === slot.id ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90 border-white/5 shadow-inner';

                        return (
                            <div key={slot.id} className="relative w-full shrink-0">
                                <div onClick={() => setActiveModal(slot.id)} className={`h-12 w-full flex items-center border-b border-white/5 ${rowBgClass} cursor-pointer hover:bg-white/5`}>
                                    <div className="w-12 h-12 flex items-center justify-center shrink-0 relative">
                                        {item && item.icon ? <img src={`../common/icons/${item.icon}`} className="w-10 h-10 p-1 object-contain" /> : <div className="w-1 h-1 bg-white/20 rounded-full"></div>}
                                        {!isExpanded && item && window.ArmourClassDots && window.ArmourClassDots({ name: item.item, size: 6, inset: 1 })}
                                    </div>
                                    {isExpanded && (
                                        <span className={`ml-1 text-[16px] font-normal leading-tight uppercase whitespace-normal break-words pr-8 py-1 ${item ? 'text-gray-300' : 'text-gray-600'}`}>
                                            {item?.item || slot.placeholder}
                                        </span>
                                    )}
                                </div>
                                {/* Slot Lock Button (Expanded State Only) */}
                                {isExpanded && isRandomiserMode && (
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); toggleLock(slot.id); }}
                                        className={`absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center transition-all ${isLocked(slot.id) ? 'text-emerald-400 bg-emerald-500/10' : 'text-white/20'}`}
                                    >
                                        <i className={`fas ${isLocked(slot.id) ? 'fa-lock' : 'fa-lock-open'} text-[9px]`}></i>
                                    </button>
                                )}
                            </div>
                        );
                    })}

                    {/* Sidebar Toggle Button */}
                    <button onClick={() => setIsExpanded(!isExpanded)} className={`h-10 w-full flex items-center justify-center shrink-0 shadow-md ${isExpanded ? 'bg-black/90 border-t border-white/10' : 'bg-white/5'}`}>
                        <i className={`fas fa-chevron-${isExpanded ? 'right' : 'left'} text-xs text-white/40`}></i>
                    </button>
                </div>
            </div>

            {/* LIST MODAL - rgba(5, 5, 5, 0.7) Backdrop */}
            {activeModal && (
                <div className="fixed inset-0 z-[100] bg-black/80 flex items-end" onClick={() => setActiveModal(null)}>
                    <div className="w-full bg-black border-t border-white/10 rounded-t-xl p-3 overflow-hidden flex flex-col shadow-2xl" style={{ height: '75dvh' }} onClick={e => e.stopPropagation()}>
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-[11px] font-normal uppercase tracking-[0.2em] text-yellow-500/80">{getModalTitle()}</h3>
                            <button onClick={() => setActiveModal(null)} className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"><i className="fas fa-times text-xs"></i></button>
                        </div>
                        <div className="flex-grow overflow-hidden">{renderModalContent()}</div>
                    </div>
                </div>
            )}

            {/* FOOTER ACTIONS - Safe area aware for iOS notch/home indicator */}
            <div 
                className="absolute bottom-0 left-0 w-full bg-[#050505] border-t border-[#222] p-2 flex gap-2 z-50 pr-[60px]"
                style={{ 
                    paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
                    paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))'
                }}
            >
                <button onClick={() => setIsSettingsOpen?.(true)} className="flex-1 h-10 bg-gray-900/50 text-gray-400 rounded-sm flex items-center justify-center border border-transparent"><i className="fas fa-cog"></i></button>
                
                {isRandomiserMode ? (
                    <div className={`flex flex-[2] h-10 border rounded-sm overflow-hidden transition-colors ${isOptMode ? 'border-emerald-700/50' : 'border-yellow-700/50'}`}>
                        <button onClick={() => setIsRandomiserMode(false)} className={`flex-1 h-full flex items-center justify-center ${isOptMode ? 'bg-emerald-900/20 text-gray-400' : 'bg-yellow-900/20 text-gray-400'}`}><i className="fas fa-times text-xs"></i></button>
                        <button onClick={executeRandomiser} className={`flex-[2] h-full flex items-center justify-center font-normal ${isOptMode ? 'bg-emerald-900/40 text-emerald-400' : 'bg-yellow-900/40 text-yellow-400'}`}><i className={`fas ${isOptMode ? 'fa-magic' : 'fa-dice'} text-xs mr-1`}></i> RUN</button>
                    </div>
                ) : (
                    <button onClick={() => setIsRandomiserMode(true)} className={`flex-1 h-10 rounded-sm flex items-center justify-center transition-colors ${isOptMode ? 'bg-emerald-900/20 text-emerald-500' : 'bg-yellow-900/20 text-yellow-600'}`}><i className={`fas ${isOptMode ? 'fa-magic' : 'fa-dice'}`}></i></button>
                )}
                
                {/* MOBILE VIEW SWITCH BUTTON */}
                <button onClick={handleToggleView} className="flex-1 h-10 bg-blue-900/40 text-blue-400 hover:text-blue-300 rounded-sm flex items-center justify-center border border-blue-900/50 shadow-lg">
                    <i className={`fas fa-${isFlipped ? 'chart-bar' : 'table'}`}></i>
                </button>
                
                <button onClick={() => setIsLoadoutPanelOpen?.(true)} className="flex-1 h-10 bg-gray-900/50 text-gray-400 rounded-sm flex items-center justify-center border border-transparent"><i className="fas fa-save"></i></button>
                <button onClick={handleShare} className={`flex-1 h-10 rounded-sm flex items-center justify-center border border-transparent ${shareStatus === 'copied' ? 'bg-green-900/30 text-green-400' : 'bg-purple-900/20 text-purple-400 hover:text-purple-300'}`}>
                    <i className={`fas ${shareStatus === 'copied' ? 'fa-check' : 'fa-share-alt'}`}></i>
                </button>
                
                {/* TEAM TOGGLE BUTTON */}
                <button onClick={() => { setIsTeamMode?.(true); setHasLoadedTeam?.(true); }} className="flex-1 h-10 bg-cyan-900/20 text-cyan-600 hover:text-cyan-400 rounded-sm flex items-center justify-center border border-transparent">
                    <i className="fas fa-users"></i>
                </button>
            </div>
        </div>
    );
};