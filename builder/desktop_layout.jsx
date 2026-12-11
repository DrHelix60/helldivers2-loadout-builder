/**
 * desktop_layout.jsx
 * Desktop layout component for the loadout builder.
 * Extracted from calc_engine.jsx for modularity.
 * Contains: sidebar (actions, dropdowns, item slots), prism container, effects panel, team slider.
 */

window.DesktopLayout = ({
    // State
    loadout, setLoadout, faction, setFaction, selectedCaseName, setSelectedCaseName,
    isPending,
    dbData, loading, alerts, activeTrace,
    // Feature state
    isRandomiserMode, setIsRandomiserMode, lockedSlots, toggleLock,
    isLoadoutPanelOpen, setIsLoadoutPanelOpen,
    isTeamMode, setIsTeamMode, hasLoadedTeam, setHasLoadedTeam,
    teamStats, teamLoadouts, setTeamLoadouts, setTeamStats,
    shareStatus, optiToast, isOptMode, randIcon,
    // Handlers
    executeRandomiser, handleShare, handleLoadLoadout, setIsSettingsOpen,
    // Loadout manager
    savedLoadouts, deleteLoadout, renameLoadout, changeFaction, reorderLoadout,
    // Tooltip
    panelTooltipHtml, setPanelTooltipHtml,
    // Config
    SLOTS, FACTIONS,
    // Computed
    factionOptions, selectedFactionOpt, caseOptions, selectedCaseOpt
}) => {
    const { SelectDropdown, InspectorPanel, PrismView, EffectsPanel } = window;

    // PERF: Charts use deferred loadout so UI paints instantly, charts catch up in background
    const chartLoadout = loadout;

    const getSystemTooltip = (name, icon, desc) => `
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-2 shrink-0">
                <i class="fas ${icon} text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-bold text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">${name}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">System Action</div>
                </div>
            </div>
            <div class="text-[14px] text-gray-400 leading-snug overflow-y-auto custom-scrollbar-minimal pr-1">${desc}</div>
        </div>
    `;

    return (
        <div className="flex w-full h-full min-h-0 bg-[#050505] relative overflow-hidden">
            
            {/* COLUMN 1: SIDEBAR (250px) */}
            <div className="w-[250px] flex flex-col bg-black shrink-0 relative z-50 min-h-0 border-r border-[#222]">
                
                {/* ACTIONS CONTAINER */}
                <div className="h-[5%] w-full flex flex-col justify-center shrink-0 p-1">
                    <div id="container-action-buttons" className="flex items-center justify-between w-full h-full gap-1 overflow-hidden">

                        <div className={`flex h-full gap-1 transition-all duration-500 overflow-hidden ${isTeamMode ? 'w-0 opacity-0 pointer-events-none' : 'flex-[4] opacity-100'}`}>
                            <button onClick={() => setIsSettingsOpen?.(true)} data-tooltip-html={getSystemTooltip("Randomiser Settings", "fa-cog", "Edit randomiser settings, turn on the <span class=\"text-emerald-400\">optimiser</span>, exclude specific warbonds.")} className="flex-1 text-[16px] text-gray-400 hover:text-white bg-gray-900/20 hover:bg-gray-800 h-full flex items-center justify-center rounded transition-all border border-transparent hover:border-gray-700">
                                <i className="fas fa-cog"></i>
                            </button>
                            
                            {isRandomiserMode ? (
                                <div className={`flex flex-[2] border rounded overflow-hidden h-full transition-colors ${isOptMode ? 'border-emerald-700/50' : 'border-yellow-700/50'}`}>
                                    <button onClick={() => setIsRandomiserMode(false)} className={`px-2 transition-colors ${isOptMode ? 'bg-emerald-900/20 hover:bg-emerald-900/50 text-gray-400 hover:text-white' : 'bg-yellow-900/20 hover:bg-yellow-900/50 text-gray-400 hover:text-white'}`}>
                                        <i className="fas fa-times text-[10px]"></i>
                                    </button>
                                    <button onClick={executeRandomiser} data-tooltip-html={getSystemTooltip(isOptMode ? "Execute Optimiser" : "Execute Randomiser", isOptMode ? "fa-magic" : "fa-dice", isOptMode ? "Run a multi-pass iterative search to find a loadout which meets all safe (upper) thresholds for the current faction and case." : "Generate a purely randomised loadout based on your current constraints and exclusions.")} className={`flex-grow transition-colors uppercase text-[10px] font-bold tracking-wider flex items-center justify-center gap-1 border-l ${isOptMode ? 'bg-emerald-900/20 hover:bg-emerald-900/50 text-emerald-500 hover:text-emerald-400 border-emerald-800/50' : 'bg-yellow-900/20 hover:bg-yellow-900/50 text-yellow-500 hover:text-yellow-400 border-yellow-800/50'}`}>
                                        <i className={`fas ${randIcon} text-[10px]`}></i> Run
                                    </button>
                                </div>
                            ) : (
                                <button onClick={() => setIsRandomiserMode(true)} data-tooltip-html={getSystemTooltip("Randomise", isOptMode ? "fa-magic" : "fa-dice", "Enter generation mode to lock specific items in place while allowing the system to rapidly calculate the remaining empty slots.")} className={`flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent ${isOptMode ? 'text-emerald-500 hover:text-emerald-300 bg-emerald-900/20 hover:bg-emerald-900/40 hover:border-emerald-900/50' : 'text-yellow-600 hover:text-yellow-400 bg-yellow-900/20 hover:bg-yellow-900/40 hover:border-yellow-900/50'}`}>
                                    <i className={`fas ${randIcon}`}></i>
                                </button>
                            )}
                            
                            <button id="btn-loadout-manager" onClick={() => setIsLoadoutPanelOpen(true)} data-tooltip-html={getSystemTooltip("Loadouts", "fa-save", "Access saved loadouts.")} className="flex-1 text-[16px] text-blue-500 hover:text-blue-300 bg-blue-900/20 hover:bg-blue-900/40 h-full flex items-center justify-center rounded transition-all border border-transparent hover:border-blue-900/50">
                                <i className="fas fa-save"></i>
                            </button>
                            
                            <button onClick={handleShare} data-tooltip-html={getSystemTooltip("Share Loadout", "fa-share-alt", "Share loadout link.")} className={`flex-1 text-[16px] ${shareStatus === 'copied' ? 'text-green-400 bg-green-900/20' : 'text-purple-400 hover:text-purple-300 bg-purple-900/20 hover:bg-purple-900/40'} h-full flex items-center justify-center rounded transition-all border border-transparent`}>
                                <i className={`fas ${shareStatus === 'copied' ? 'fa-check' : 'fa-share-alt'}`}></i>
                            </button>
                        </div>

                        {isTeamMode && (
                            <button
                                onClick={() => document.dispatchEvent(new CustomEvent('teamShareRequest'))}
                                data-tooltip-html={getSystemTooltip("Share Squad Uplink", "fa-share-alt", "Copy a shareable URL for the current squad composition.")}
                                className="flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent text-amber-500 hover:text-amber-400 bg-amber-900/20 hover:bg-amber-900/40 hover:border-amber-900/50"
                            >
                                <i className="fas fa-share-alt"></i>
                            </button>
                        )}

                        <button 
                            onClick={() => { 
                                if (window.T) window.T.isTracking = !isTeamMode;
                                setIsTeamMode(prev => !prev); 
                                setHasLoadedTeam(true); 
                            }} 
                            data-tooltip-html={getSystemTooltip("Team Builder", "fa-users", "Open the team builder to compare loadouts and view combined squad metrics.")}
                            className={`flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent ${isTeamMode ? 'text-cyan-400 bg-cyan-900/40 border-cyan-500/50' : 'text-cyan-600 hover:text-cyan-400 bg-cyan-900/20 hover:bg-cyan-900/40 hover:border-cyan-900/50'}`}
                        >
                            <i className="fas fa-users"></i>
                        </button>

                    </div>
                </div>

                <div className="h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"></div>

                <div className="bg-black flex flex-col p-[2px] gap-[1px] shrink-0 flex-none relative">
                    <SelectDropdown centered heightClass="h-8" options={factionOptions} value={selectedFactionOpt} onChange={opt => setFaction(opt.value)} />
                    <SelectDropdown centered heightClass="h-8" options={caseOptions} value={selectedCaseOpt} onChange={opt => setSelectedCaseName(opt.value)} placeholder="No Case Selected" disabled={loading} />
                    
                    <div className={`transition-all duration-500 overflow-hidden ${isTeamMode ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[800px] opacity-100'}`}>
                        <div className="h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"></div>
                        <div className="flex flex-col gap-[1px] group/locks shrink-0">
                            {SLOTS.map((slot) => {
                                const isLocked = lockedSlots.includes(slot.id);
                                const lockedClass = isLocked 
                                    ? 'bg-emerald-900/80 text-emerald-400 border border-emerald-500/50 shadow-sm' 
                                    : 'bg-black/80 text-gray-500 hover:text-white border border-gray-700 shadow-sm';
                                    
                                return (
                                    <div key={slot.id} className="relative w-full shrink-0">
                                        <SelectDropdown 
                                            heightClass="h-[52px]" 
                                            placeholder={slot.placeholder} 
                                            options={dbData.loadout_items.filter(i => (i.type || '').toLowerCase() === slot.type.toLowerCase())} 
                                            value={loadout[slot.id]} 
                                            onChange={val => setLoadout(prev => ({ ...prev, [slot.id]: val }))} 
                                            showTooltips={true}
                                            tooltipType={slot.type}
                                        />
                                        {isRandomiserMode && (
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); toggleLock(slot.id); }}
                                                className={`absolute right-1 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-8 h-6 rounded transition-all duration-200 ${lockedClass} opacity-0 group-hover/locks:opacity-100`}
                                                title={isLocked ? "Unlock Slot" : "Lock Slot"}
                                            >
                                                <i className={`fas ${isLocked ? 'fa-lock' : 'fa-lock-open'} text-xs`}></i>
                                            </button>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"></div>

                <div className="flex-grow bg-black p-[2px] flex flex-col min-h-0 relative overflow-hidden">
                    {window.TeamBreakdown ? (
                        <window.TeamBreakdown isTeamMode={isTeamMode} teamStats={teamStats} />
                    ) : (
                        <div className={`absolute inset-0 transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'} p-4 text-[10px] text-red-500 uppercase tracking-widest border border-red-500/20 bg-red-950/20 flex items-center text-center justify-center`}>
                            Team Breakdown missing.
                        </div>
                    )}
                </div>
            </div>

            <div className="flex-grow relative flex overflow-hidden">
                
                {/* SLIDER A: BUILDER CONTENT */}
                <div className={`absolute inset-0 flex transition-transform duration-500 ease-in-out ${isTeamMode ? '-translate-x-full' : 'translate-x-0'}`}>
                    <div className="flex-grow flex flex-col min-w-0 bg-black mx-[2px] relative">
                        {PrismView && (
                            <PrismView 
                                face1={window.ChartsView ? <window.ChartsView loadout={chartLoadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} /> : null}
                                face2={window.ExtendedChartsView ? <window.ExtendedChartsView loadout={chartLoadout} dbData={dbData} faction={faction} selectedCaseName={selectedCaseName} /> : null}
                                face3={window.DataViewsPanel ? <window.DataViewsPanel loadout={chartLoadout} dbData={dbData} selectedCaseName={selectedCaseName} faction={faction} activeTrace={activeTrace} /> : null}
                            />
                        )}
                    </div>

                    <div className="w-[200px] flex flex-col bg-black shrink-0 relative z-20 min-h-0 shadow-[-8px_0_20px_rgba(0,0,0,0.8)] border-l border-[#222]">
                        {EffectsPanel && <EffectsPanel isMobile={false} alerts={alerts} tooltipHtml={panelTooltipHtml} setTooltipHtml={setPanelTooltipHtml} />}
                    </div>
                </div>

                {/* SLIDER B: TEAM VIEW */}
                <div className={`absolute inset-0 transition-transform duration-500 ease-in-out bg-[#050505] ${isTeamMode ? 'translate-x-0' : 'translate-x-full'}`}>
                    {hasLoadedTeam && window.TeamView && (
                        <window.TeamView 
                            faction={faction} caseName={selectedCaseName} dbData={dbData}
                            isVisible={isTeamMode} onLoadIntoBuilder={handleLoadLoadout}
                            onStatsChange={setTeamStats} savedLoadouts={savedLoadouts}
                            deleteLoadout={deleteLoadout} renameLoadout={renameLoadout}
                            changeFaction={changeFaction} reorderLoadout={reorderLoadout}
                            teamLoadouts={teamLoadouts} setTeamLoadouts={setTeamLoadouts}
                        />
                    )}
                </div>

            </div>

        </div>
    );
};