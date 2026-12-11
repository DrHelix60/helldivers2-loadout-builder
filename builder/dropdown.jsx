/**
 * dropdown.jsx
 * Custom Dropdown component with Icon support, dynamic auto-focusing search, and tooltip integration.
 * Updated: Removed truncation to allow natural text wrapping within the fixed height bounds.
 */

const SelectDropdown = ({ 
    options, 
    value, 
    onChange, 
    placeholder = "Select...", 
    disabled = false, 
    heightClass = "h-12", 
    centered = false,
    showTooltips = false, // Enable to allow tooltips on dropdown items
    tooltipType = "armour" // Used by tooltips.jsx to format the tooltip correctly
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [statMode, setStatMode] = React.useState(() => { try { return localStorage.getItem('tooltipStatMode') === '1'; } catch(e) { return false; } });
    React.useEffect(() => { window.tooltipStatMode = statMode; }, [statMode]);
    React.useEffect(() => { if (isOpen) { try { setStatMode(localStorage.getItem('tooltipStatMode') === '1'); } catch(e) {} } }, [isOpen]);
    const toggleStatMode = (e) => { e.stopPropagation(); const n = !statMode; setStatMode(n); window.tooltipStatMode = n; try { localStorage.setItem('tooltipStatMode', n ? '1' : '0'); } catch(err) {} };
    const [searchTerm, setSearchTerm] = React.useState("");
    const [bypassWarbondFilter, setBypassWarbondFilter] = React.useState(false);
    const [, setFilterTick] = React.useState(0);
    const dropdownRef = React.useRef(null);
    const searchInputRef = React.useRef(null);

    React.useEffect(() => {
        const onFilterChanged = () => setFilterTick(t => t + 1);
        window.addEventListener('hf-warbond-filter-changed', onFilterChanged);
        return () => window.removeEventListener('hf-warbond-filter-changed', onFilterChanged);
    }, []);

    React.useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            setSearchTerm(""); // Reset search when closed
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Dynamic Search Auto-Focus: If user types ANY letter while open, focus the search bar
    React.useEffect(() => {
        const handleKeyDown = (e) => {
            if (isOpen && searchInputRef.current) {
                // If focus isn't already on the input, and it's a standard printable character
                if (document.activeElement !== searchInputRef.current && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    searchInputRef.current.focus();
                }
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isOpen]);

    const getLabel = (opt) => opt?.label || opt?.item || opt?.case_name || "";
    const getIcon = (opt) => {
        if (opt?.icon) return opt.icon;
        if (opt?.case_name) return opt.case_name.toLowerCase().replace(/ /g, '_') + '.png';
        if (!opt?.item && (opt?.value || opt?.label)) {
            const rawName = opt.value || opt.label;
            if (typeof rawName === 'string') return rawName.toLowerCase().replace(/ /g, '_') + '.png';
        }
        return null;
    };

    const isLoadoutPicker = options.some(opt => opt && opt.item && !opt.item.toUpperCase().startsWith('NO '));
    const wf = window.__hfWarbondFilter;
    const warbondFilterActive = isLoadoutPicker && wf && wf.enabled && !bypassWarbondFilter;

    const filteredOptions = options.filter(opt => {
        if (!getLabel(opt).toLowerCase().includes(searchTerm.toLowerCase())) return false;
        if (warbondFilterActive && opt?.item && !opt.item.toUpperCase().startsWith('NO ') && wf.excluded?.has(opt.item)) {
            return false;
        }
        return true;
    });

    return (
        <div className="w-full relative" ref={dropdownRef}>
            {/* Selected Dropdown State with fixed heights. Added overflow-hidden to prevent phantom scrollbars. */}
            <button 
                onClick={() => !disabled && setIsOpen(!isOpen)}
                className={`w-full ${heightClass} overflow-hidden bg-black border border-[#222] rounded px-3 py-1.5 text-[13px] text-white font-sans font-normal flex items-center hover:border-yellow-600 transition-colors duration-75 ${disabled ? 'opacity-40' : ''} ${centered ? 'justify-center text-center' : 'justify-between text-left'}`}
            >
                <div className={`flex items-center gap-2 w-full h-full overflow-hidden ${centered ? 'justify-center' : ''}`}>
                    {/* Image scales to container via h-full, but max-h-[52px] prevents blow-up 
                        if the parent height chain breaks (e.g. iOS bfcache restore). */}
                    <img 
                        src={value && getIcon(value) ? `../common/icons/${getIcon(value)}` : '../common/icons/empty.png'} 
                        alt="" 
                        className="h-full w-auto max-w-[40px] max-h-[52px] object-contain drop-shadow-md flex-shrink-0 dropdown-icon-cap" 
                    />
                    <span className={`whitespace-normal break-words leading-tight ${centered ? '' : 'flex-1 min-w-0'}`}>
                        {value ? getLabel(value) : placeholder}
                    </span>
                </div>
            </button>
            
            {/* Pop-out Dropdown List */}
            {isOpen && (
                <div className="fixed top-[100px] left-[251px] w-[900px] max-h-[calc(80vh-120px)] bg-black border border-[#333] rounded shadow-2xl z-[9999] flex flex-col overflow-hidden">
                    <div className="p-2 border-b border-[#222] bg-[#0a0a0a] shrink-0 shadow-sm flex items-center gap-2">
                        <button
                            onClick={toggleStatMode}
                            title={statMode ? 'Hover shows DETAILED item stats' : 'Hover shows simple info'}
                            className="shrink-0 w-9 h-9 rounded flex items-center justify-center border transition-colors"
                            style={{ borderColor: statMode ? '#eab308' : '#333', color: statMode ? '#eab308' : '#777', background: statMode ? 'rgba(234,179,8,0.12)' : 'transparent' }}
                        >
                            <i className={`fas ${statMode ? 'fa-chart-column' : 'fa-circle-info'} text-[14px]`}></i>
                        </button>
                        <input 
                            ref={searchInputRef}
                            type="text" 
                            autoFocus 
                            placeholder="Type to search..." 
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-black border border-[#333] rounded px-4 py-2 text-[15px] text-white font-sans focus:outline-none focus:border-yellow-600 transition-colors"
                        />
                        {isLoadoutPicker && wf && wf.enabled && (
                            <button
                                type="button"
                                onClick={() => setBypassWarbondFilter(b => !b)}
                                title={bypassWarbondFilter ? 'Showing ALL items (click to filter by Owned Warbonds)' : 'Filtering by Owned Warbonds (click to show all)'}
                                className="shrink-0 px-3 h-9 rounded flex items-center gap-1.5 border text-[11px] uppercase tracking-wider transition-colors"
                                style={{
                                    borderColor: !bypassWarbondFilter ? '#eab308' : '#444',
                                    color: !bypassWarbondFilter ? '#eab308' : '#9ca3af',
                                    background: !bypassWarbondFilter ? 'rgba(234,179,8,0.12)' : 'transparent'
                                }}
                            >
                                <i className="fas fa-filter text-[11px]"></i>
                                <span>{!bypassWarbondFilter ? 'Owned' : 'All'}</span>
                            </button>
                        )}
                    </div>

                    <div className="overflow-y-auto custom-scrollbar grid grid-cols-3 content-start">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt, i) => (
                                <div 
                                    key={i} 
                                    onClick={() => { onChange(opt); setIsOpen(false); }} 
                                    style={{ position: 'relative' }}
                                    className={`p-[6px] px-2 text-[18px] text-white bg-black ${showTooltips ? '' : 'hover:bg-[#1a1a1a]'} cursor-pointer border-b border-r border-[#111] font-sans font-normal capitalize flex items-center gap-3 transition-colors duration-75 group`}
                                >
                                    {getIcon(opt) ? (
                                        <img 
                                            src={`../common/icons/${getIcon(opt)}`} 
                                            alt="" 
                                            className="w-12 h-12 object-contain drop-shadow-md flex-shrink-0" 
                                            onError={(e) => e.target.style.display='none'} 
                                        />
                                    ) : (
                                        <div className="w-12 h-12 flex-shrink-0"></div>
                                    )}
                                    <span className="whitespace-normal break-words leading-tight pointer-events-none">{getLabel(opt)}</span>
                                    {showTooltips && (() => {
                                        // Split the option box into one hover-segment per item_stats component.
                                        const total = Math.max(1, (window.dbData?.item_stats_parts?.[getLabel(opt).toUpperCase()] || []).length);
                                        const segCount = statMode ? total : 1;   // simple mode: single whole-box segment, no dividers
                                        return (
                                            <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
                                                {Array.from({ length: segCount }).map((_, pi) => (
                                                    <div key={pi}
                                                        style={{ flex: 1, borderRight: pi < segCount - 1 ? '1px dashed rgba(234,179,8,0.28)' : 'none', transition: 'background 0.1s ease' }}
                                                        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(234,179,8,0.16)'; }}
                                                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                                                        data-tooltip-item={getLabel(opt)} data-tooltip-type={tooltipType} data-tooltip-part={pi}></div>
                                                ))}
                                            </div>
                                        );
                                    })()}
                                </div>
                            ))
                        ) : (
                            <div className="col-span-3 p-6 text-center text-gray-500 font-sans italic tracking-widest">
                                No matching equipment found
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

window.SelectDropdown = SelectDropdown;