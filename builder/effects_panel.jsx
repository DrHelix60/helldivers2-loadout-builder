/**
 * effects_panel.jsx
 * Consolidates Conditions and Warnings into a unified responsive panel.
 * Desktop: Static 50/50 vertical flex split. Tooltips handled purely by floating element.
 * Mobile: Dynamic horizontal sliding overlay layout (80/10/10).
 */

window.EffectsPanel = ({ isMobile, alerts, tooltipHtml, setTooltipHtml, BASE_SIDEBAR_WIDTH }) => {
    // Component switcher: read the part context set (synchronously) by the getItemTooltip call
    // that produced the current tooltip. Snapshot it whenever tooltipHtml changes so a later
    // getItemTooltip call from another handler can't wipe the switcher mid-view.
    const [partCtx, setPartCtx] = React.useState(null);
    const lastHtmlRef = React.useRef(null);
    if (tooltipHtml !== lastHtmlRef.current) {
        lastHtmlRef.current = tooltipHtml;
        const c = (tooltipHtml && window.tooltipPartContext && window.tooltipPartContext.partCount > 1)
            ? { ...window.tooltipPartContext } : null;
        // set during render is fine here because it's derived from the new tooltipHtml
        if (JSON.stringify(c) !== JSON.stringify(partCtx)) setPartCtx(c);
    }
    const switchToPart = (idx) => {
        if (!window.getItemTooltipForPart) return;
        const html = window.getItemTooltipForPart(idx);
        if (html != null) {
            // update partCtx first so the switcher highlight is right, then swap the html
            setPartCtx(pc => pc ? { ...pc, partIndex: idx } : pc);
            lastHtmlRef.current = html;   // prevent the render-time snapshot from resetting partCtx
            setTooltipHtml(html);
        }
    };
    // --- STATE & REFS (Primarily for Mobile Layout) ---
    const [expandedPane, setExpandedPane] = React.useState('conditions');
    const touchStartX = React.useRef(0);
    const touchEndX = React.useRef(0);
    const tooltipTouchStart = React.useRef({ x: 0, y: 0 });

    const activeConditionCount = React.useMemo(() => {
        if (!alerts?.conditions?.uiData) return 0;
        return Object.values(alerts.conditions.uiData).reduce((sum, arr) => sum + (arr?.length || 0), 0);
    }, [alerts?.conditions]);

    // --- MOBILE INTERACTION HANDLERS ---
    const handleTooltipInteractionStart = (e) => {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        tooltipTouchStart.current = { x: clientX, y: clientY };
    };

    const handleTooltipInteractionEnd = (e) => {
        const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
        const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
        const dx = Math.abs(clientX - tooltipTouchStart.current.x);
        const dy = Math.abs(clientY - tooltipTouchStart.current.y);
        // Don't close if the tap landed on the component switcher (its buttons handle their own action).
        if (e.target && e.target.closest && e.target.closest('.comp-switcher')) return;
        if (dx < 10 && dy < 10 && setTooltipHtml) {
            setTooltipHtml(null); // Tap to close
        }
    };

    const handleEffectsTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        touchEndX.current = e.touches[0].clientX;
    };

    const handleEffectsTouchMove = (e) => {
        touchEndX.current = e.touches[0].clientX;
    };

    const handleEffectsTouchEnd = () => {
        if (!touchStartX.current || !touchEndX.current) return;
        const diff = touchStartX.current - touchEndX.current;
        const threshold = 40; // Pixel threshold for swipe recognition
        
        if (diff > threshold) {
            if (tooltipHtml && setTooltipHtml) setTooltipHtml(null);
            setExpandedPane('warnings');
        } else if (diff < -threshold) {
            if (tooltipHtml && setTooltipHtml) setTooltipHtml(null);
            setExpandedPane('conditions');
        }
        touchStartX.current = 0;
        touchEndX.current = 0;
    };

    // --- RENDER: MOBILE LAYOUT (Sliding Overlay) ---
    if (isMobile) {
        return (
            <div className="fixed bottom-16 left-0 z-20 pointer-events-none p-[2px] transition-all duration-300" style={{ right: BASE_SIDEBAR_WIDTH }}>
                <div
                    id="mobile-effects-box"
                    onTouchStart={handleEffectsTouchStart}
                    onTouchMove={handleEffectsTouchMove}
                    onTouchEnd={handleEffectsTouchEnd}
                    className="bg-[#0a0a0a]/95 backdrop-blur-md border border-white/10 rounded-sm overflow-hidden flex h-48 pointer-events-auto shadow-[0_-2px_4px_rgba(255,255,255,0.08)] relative w-full"
                >
                    {/* PANE 1: TOOLTIP (80% / 0%) */}
                    <div className={`transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] relative overflow-hidden flex flex-col bg-black ${tooltipHtml ? 'w-[80%] border-r border-white/10 pointer-events-auto opacity-100' : 'w-[0%] border-r-0 pointer-events-none opacity-0'}`}>
                        <div
                            id="mobile-tooltip-overlay"
                            onTouchStart={handleTooltipInteractionStart}
                            onTouchEnd={handleTooltipInteractionEnd}
                            onMouseDown={handleTooltipInteractionStart}
                            onMouseUp={handleTooltipInteractionEnd}
                            className="absolute inset-0 overflow-y-auto overflow-x-hidden custom-scrollbar-minimal flex flex-col"
                        >
                            <style>{`
                                #mobile-tooltip-overlay * { max-width: 100% !important; box-sizing: border-box; }
                                #mobile-tooltip-overlay table { table-layout: fixed; width: 100% !important; }
                                #mobile-tooltip-overlay .thresh-grid { font-size: 9px !important; gap: 2px 4px !important; }
                                #mobile-tooltip-overlay p { font-size: 9px !important; }
                                /* Advanced item-stats tooltip: keep its 2-col grids inside the pane */
                                #mobile-tooltip-overlay div[style*="grid-template-columns"] { min-width: 0 !important; }
                                #mobile-tooltip-overlay div[style*="grid-template-columns"] > div { min-width: 0 !important; overflow: hidden; }
                                #mobile-tooltip-overlay span { overflow: hidden; text-overflow: ellipsis; }
                                #mobile-tooltip-overlay svg { max-width: 100% !important; height: auto !important; }
                            `}</style>
                            {partCtx && partCtx.partCount > 1 && (
                                <div className="comp-switcher sticky top-0 z-10 bg-black/95 border-b border-white/10 px-2 py-1.5 flex items-center gap-1 flex-wrap" style={{fontFamily:'Inter,sans-serif'}}>
                                    {Array.from({ length: partCtx.partCount }, (_, i) => (
                                        <button key={i} onClick={(e) => { e.stopPropagation(); switchToPart(i); }} onTouchEnd={(e) => { e.stopPropagation(); }} onMouseUp={(e) => { e.stopPropagation(); }}
                                            title={(partCtx.partNames && partCtx.partNames[i]) ? String(partCtx.partNames[i]) : `Part ${i + 1}`}
                                            className="text-[10px] font-bold w-6 h-6 rounded border transition-colors shrink-0 flex items-center justify-center"
                                            style={{
                                                borderColor: i === partCtx.partIndex ? '#eab308' : '#333',
                                                color: i === partCtx.partIndex ? '#eab308' : '#888',
                                                background: i === partCtx.partIndex ? 'rgba(234,179,8,0.12)' : 'transparent'
                                            }}>
                                            {i + 1}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <div className="flex-grow p-2 flex flex-col text-[9px]" dangerouslySetInnerHTML={{ __html: tooltipHtml || '' }} />
                            <div className="shrink-0 text-center pb-1 pt-1 text-[8px] text-white/30 uppercase tracking-[0.2em] border-t border-white/5 mt-1 bg-black" style={{fontFamily:'Inter,sans-serif'}}>Tap to close</div>
                        </div>
                    </div>

                    {/* PANE 2: CONDITIONS */}
                    <div onClick={() => { if (tooltipHtml && setTooltipHtml) setTooltipHtml(null); setExpandedPane('conditions'); }} className={`transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] cursor-pointer border-r border-white/10 relative overflow-hidden flex flex-col ${tooltipHtml ? 'w-[10%]' : (expandedPane === 'conditions' ? 'w-[90%]' : expandedPane === 'warnings' ? 'w-[10%]' : 'w-[50%]')}`}>
                        <div className={`absolute inset-0 flex flex-col items-center justify-end pb-4 transition-opacity duration-300 ${tooltipHtml || expandedPane === 'warnings' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                            <div className="flex flex-col-reverse items-center gap-[4px] mb-3">
                                {Array.from({ length: Math.min(activeConditionCount, 8) }).map((_, i) => (
                                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_2px_rgba(16,185,129,0.5)] animate-pulse shrink-0" style={{ animationDelay: `${i * 150}ms` }}></div>
                                ))}
                                {activeConditionCount > 8 && <span className="text-[8px] text-emerald-500 font-mono leading-none mb-1">+{activeConditionCount - 8}</span>}
                            </div>
                            <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }} className="text-[11px] font-bold uppercase tracking-widest text-emerald-500/50 whitespace-nowrap">Conditions</span>
                        </div>
                        <div className={`absolute inset-0 min-w-[180px] overflow-y-auto custom-scrollbar-minimal alert-inner-wrapper transition-opacity duration-300 ${tooltipHtml || expandedPane === 'warnings' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                            {window.ConditionsPanel && <window.ConditionsPanel activeConditions={alerts?.conditions} />}
                        </div>
                    </div>

                    {/* PANE 3: WARNINGS */}
                    <div onClick={() => { if (tooltipHtml && setTooltipHtml) setTooltipHtml(null); setExpandedPane('warnings'); }} className={`transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] cursor-pointer relative overflow-hidden flex flex-col ${tooltipHtml ? 'w-[10%]' : (expandedPane === 'warnings' ? 'w-[90%]' : expandedPane === 'conditions' ? 'w-[10%]' : 'w-[50%]')}`}>
                        <div className={`absolute inset-0 flex flex-col items-center justify-end pb-4 transition-opacity duration-300 ${tooltipHtml || expandedPane === 'conditions' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                            <div className="flex flex-col-reverse items-center gap-[4px] mb-3">
                                {alerts?.warnings?.slice(0, 8).map((w, i) => (
                                    <div key={i} className={`w-1.5 h-1.5 rounded-full animate-pulse shrink-0 ${w.type === 'red' ? 'bg-red-500/80 shadow-[0_0_2px_rgba(239,68,68,0.5)]' : 'bg-orange-500/80 shadow-[0_0_2px_rgba(249,115,22,0.5)]'}`} style={{ animationDelay: `${i * 150}ms` }}></div>
                                ))}
                                {alerts?.warnings?.length > 8 && <span className="text-[8px] text-red-500 font-mono leading-none mb-1">+{alerts.warnings.length - 8}</span>}
                            </div>
                            <span style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }} className="text-[11px] font-bold uppercase tracking-widest text-red-500/50 whitespace-nowrap">Warnings</span>
                        </div>
                        <div className={`absolute inset-0 min-w-[180px] overflow-y-auto custom-scrollbar-minimal alert-inner-wrapper transition-opacity duration-300 ${tooltipHtml || expandedPane === 'conditions' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
                            {window.WarningsPanel && <window.WarningsPanel warnings={alerts?.warnings} />}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // --- RENDER: DESKTOP LAYOUT (Vertical 50/50 Split) ---
    return (
        <div className="flex flex-col h-full w-full bg-black relative">
            
            {/* Top 50%: Conditions */}
            <div className="flex-1 min-h-0 overflow-hidden relative">
                {window.ConditionsPanel && <window.ConditionsPanel activeConditions={alerts?.conditions} />}
            </div>

            {/* Bottom 50%: Warnings */}
            <div className="flex-1 min-h-0 overflow-hidden relative border-t border-[#222]">
                {window.WarningsPanel && <window.WarningsPanel warnings={alerts?.warnings} />}
            </div>
            
        </div>
    );
};