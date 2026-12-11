/**
 * data_views.jsx
 * Tabbed data view panel (Prism Face 3) and all table view components.
 * Contains: AuditValue, LoadoutItemsView, EnemyWeightsView, FactionWeightsView,
 *           WeightedItemsView, WeightedFactoredItemsView, WeightedAggregatesView,
 *           MetricsView, ThresholdsView, DataViewsPanel (tab router).
 */

// SHARED CONFIG

const CLASS_CONFIG = [
    { id: 'Light', abrv: 'L', hex: '#10b981', text: 'text-emerald-500', textDim: 'text-emerald-500/50', bar: 'bg-emerald-500', bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', rawBg: 'bg-emerald-950/10', contribText: 'text-emerald-400', contribBg: 'bg-emerald-950/20', ratioBg: 'bg-emerald-950/5', classBg: 'bg-emerald-950/10', maxBg: 'bg-emerald-900/10', maxLabel: 'text-emerald-500/70', maxVal: 'text-emerald-400', barFull: 'bg-emerald-500 text-emerald-950' },
    { id: 'Medium', abrv: 'M', hex: '#eab308', text: 'text-yellow-500', textDim: 'text-yellow-500/50', bar: 'bg-yellow-500', bg: 'bg-yellow-500/5', border: 'border-yellow-500/20', rawBg: 'bg-yellow-950/10', contribText: 'text-yellow-400', contribBg: 'bg-yellow-950/20', ratioBg: 'bg-yellow-950/5', classBg: 'bg-yellow-950/10', maxBg: 'bg-yellow-900/10', maxLabel: 'text-yellow-500/70', maxVal: 'text-yellow-400', barFull: 'bg-yellow-500 text-yellow-950' },
    { id: 'Heavy', abrv: 'H', hex: '#ef4444', text: 'text-red-500', textDim: 'text-red-500/50', bar: 'bg-red-500', bg: 'bg-red-500/5', border: 'border-red-500/20', rawBg: 'bg-red-950/10', contribText: 'text-red-400', contribBg: 'bg-red-950/20', ratioBg: 'bg-red-950/5', classBg: 'bg-red-950/10', maxBg: 'bg-red-900/10', maxLabel: 'text-red-500/70', maxVal: 'text-red-400', barFull: 'bg-red-600 text-white' }
];

const SUPPORT_CONFIG = [
    { id: 'survival', label: 'Total Survival', short: 'Surv', color: 'text-teal-400', border: 'border-teal-500/20', bg: 'bg-teal-500/5', bar: 'bg-teal-500' },
    { id: 'utility', label: 'Total Utility', short: 'Util', color: 'text-cyan-400', border: 'border-cyan-500/20', bg: 'bg-cyan-500/5', bar: 'bg-cyan-500' },
    { id: 'control', label: 'Total Control', short: 'Ctrl', color: 'text-indigo-400', border: 'border-indigo-500/20', bg: 'bg-indigo-500/5', bar: 'bg-indigo-500' },
    { id: 'tactical', label: 'Total Tactical', short: 'Tact', color: 'text-violet-400', border: 'border-violet-500/20', bg: 'bg-violet-500/5', bar: 'bg-violet-500' }
];

const PLAYSTYLE_CONFIG = [
    { id: 'surge_power', label: 'Surge Power', color: 'text-amber-400', border: 'border-amber-500/20', bg: 'bg-amber-500/5', bar: 'bg-amber-500' },
    { id: 'danger', label: 'Danger', color: 'text-rose-400', border: 'border-rose-500/20', bg: 'bg-rose-500/5', bar: 'bg-rose-500' },
    { id: 'short_range', label: 'Short Range', color: 'text-orange-400', border: 'border-orange-500/20', bg: 'bg-orange-500/5', bar: 'bg-orange-500' },
    { id: 'medium_range', label: 'Medium Range', color: 'text-sky-400', border: 'border-sky-500/20', bg: 'bg-sky-500/5', bar: 'bg-sky-500' },
    { id: 'long_range', label: 'Long Range', color: 'text-teal-400', border: 'border-teal-500/20', bg: 'bg-teal-500/5', bar: 'bg-teal-500' },
    { id: 'tempo', label: 'Tempo', color: 'text-fuchsia-400', border: 'border-fuchsia-500/20', bg: 'bg-fuchsia-500/5', bar: 'bg-fuchsia-500' }
];

// Aggregates column groups — drives header and cell rendering via loops
const AGG_COL_GROUPS = [
    { suffix: 'FP', key: 'sums', textKey: 'text', bgKey: 'rawBg' },
    { suffix: 'Contrib', key: 'contribs', textKey: 'contribText', bgKey: 'contribBg', title: 'Scaled to Max 15' },
    { suffix: 'Ratio', key: 'ratios', textKey: 'textDim', bgKey: 'ratioBg', title: 'Scaled to 1.0', precision: 3 },
    { suffix: 'Class', key: 'inClass', textKey: 'textDim', bgKey: 'classBg', title: 'Contribution vs Max Class FP', precision: 3 }
];

// SHARED COMPONENTS

const EmptyState = ({ text = 'Select Scenario...' }) => (
    <div className="h-full flex items-center justify-center text-white/5 italic text-xs uppercase tracking-[0.4em]">{text}</div>
);

const ItemCell = ({ item, size = 'lg' }) => {
    const imgCls = size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';
    const nameCls = size === 'lg' ? 'text-[14px]' : 'text-[12px]';
    const typeCls = size === 'lg' ? 'text-[11px]' : 'text-[9px]';
    return (
        <div className="flex items-center gap-2">
            {item.icon ? (
                <img src={`../common/icons/${item.icon}`} className={`${imgCls} object-contain drop-shadow-md shrink-0`} onError={e => e.target.style.display='none'} />
            ) : (
                <div className={`${imgCls} bg-white/5 rounded-sm shrink-0`}></div>
            )}
            <div className="flex flex-col">
                <span className={`font-normal text-white uppercase ${nameCls} leading-tight whitespace-nowrap group-hover:text-blue-400 transition-colors`}>{item.item}</span>
                <span className={`${typeCls} text-gray-500 font-normal uppercase tracking-widest whitespace-nowrap mt-0.5`}>{item.type}</span>
            </div>
        </div>
    );
};

const AuditValue = React.memo(({ data, precision = 2, suffix = "" }) => {
    const isTraceable = data && typeof data === 'object' && 'audit' in data;
    const value = isTraceable ? data.val : data;
    const handleMouseEnter = React.useCallback(() => { 
        if (isTraceable && window.setSidebarTrace) window.setSidebarTrace(data); 
    }, [isTraceable, data]);

    if (value === null || value === undefined) return <span className="opacity-10">-</span>;
    return (
        <div className={`inline-block transition-all ${isTraceable ? 'cursor-help hover:text-blue-400 border-b border-white/5 hover:border-blue-500/50' : ''}`} onMouseEnter={handleMouseEnter}>
            <span className="">{typeof value === 'number' ? value.toFixed(precision) : value}{suffix}</span>
        </div>
    );
}, (prevProps, nextProps) => {
    if (prevProps.precision !== nextProps.precision || prevProps.suffix !== nextProps.suffix) return false;
    const prevVal = prevProps.data && typeof prevProps.data === 'object' ? prevProps.data.val : prevProps.data;
    const nextVal = nextProps.data && typeof nextProps.data === 'object' ? nextProps.data.val : nextProps.data;
    const prevTrace = prevProps.data && typeof prevProps.data === 'object' && 'audit' in prevProps.data;
    const nextTrace = nextProps.data && typeof nextProps.data === 'object' && 'audit' in nextProps.data;
    return prevVal === nextVal && prevTrace === nextTrace;
});
window.AuditValue = AuditValue;

// VIEW: LOADOUT ITEMS (Raw data inspector)

window.LoadoutItemsView = React.memo(({ loadout }) => {
    const deferredLoadout = React.useDeferredValue(loadout);

    const activeItems = React.useMemo(() => {
        const items = Object.values(deferredLoadout).filter(Boolean);
        if (!window.dbData) return items;
        const db = window.dbData;
        const findFirst = (table, itemName) => {
            if (!table || !itemName) return {};
            const upperName = itemName.toUpperCase();
            const rows = Array.isArray(table) ? table : Object.values(table);
            return rows.find(r => (r.item || r.name || '').toUpperCase() === upperName) || {};
        };
        return items.map(baseItem => ({ ...findFirst(db.item_stats, baseItem.item), ...baseItem }));
    }, [deferredLoadout, window.dbData]);

    const tableData = React.useMemo(() => {
        if (!activeItems.length || !window.dbData) return null;
        const db = window.dbData;
        const getKeysSafe = (obj) => {
            const keys = new Set();
            (Array.isArray(obj) ? obj : Object.values(obj || {})).forEach(row => Object.keys(row).forEach(k => keys.add(k)));
            return Array.from(keys);
        };
        const rawStatsKeys = getKeysSafe(db.item_stats);
        const exclude = new Set(['id', 'item', 'name', 'icon', 'type']);
        const gStats = rawStatsKeys.filter(k => !exclude.has(k));
        const allActiveKeys = new Set();
        activeItems.forEach(item => Object.keys(item).forEach(k => allActiveKeys.add(k)));
        const gScores = Array.from(allActiveKeys).filter(k => !exclude.has(k) && !gStats.includes(k));
        return [
            { title: 'Item Scores & Properties', keys: gScores, color: 'text-blue-400', bg: 'bg-blue-950/30', border: 'border-blue-500/30' },
            { title: 'Item Stats (Ballistics)', keys: gStats, color: 'text-amber-400', bg: 'bg-amber-950/30', border: 'border-amber-500/30' },
        ].filter(g => g.keys.length > 0);
    }, [activeItems, window.dbData]);

    if (!tableData) return <EmptyState text="No items selected." />;
    return (
        <div className="h-full flex flex-col bg-black overflow-hidden">
            <div className="flex-grow overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse table-auto min-w-max font-sans font-normal">
                    <thead className="sticky top-0 z-20">
                        <tr>
                            <th rowSpan={2} className="p-4 border-r border-b border-[#222] min-w-[200px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]">
                                <div className="text-[11px] uppercase font-normal tracking-widest text-gray-500">Equipment</div>
                            </th>
                            {tableData.map(g => (
                                <th key={g.title} colSpan={g.keys.length} className={`p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap ${g.border} ${g.color} ${g.bg}`}>{g.title}</th>
                            ))}
                        </tr>
                        <tr>{tableData.map(g => g.keys.map(key => (
                            <th key={key} className={`p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 ${g.color} whitespace-nowrap bg-[#0a0a0a]`}>{key.replace(/_/g, ' ')}</th>
                        )))}</tr>
                    </thead>
                    <tbody className="text-[13px] text-gray-300 divide-y divide-[#111]">
                        {activeItems.map((item, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02] transition-colors group">
                                <td className="p-3 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"><ItemCell item={item} /></td>
                                {tableData.map(g => g.keys.map(key => {
                                    const val = item[key];
                                    const isEmpty = val === null || val === undefined || val === '';
                                    return <td key={`${idx}-${key}`} className={`p-3 px-4 text-center border-r border-[#111] whitespace-nowrap ${isEmpty ? 'text-gray-700' : ''}`}>{!isEmpty ? (typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 2 }) : val) : '-'}</td>;
                                }))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
});

// VIEW: ENEMY WEIGHTS

window.EnemyWeightsView = React.memo(({ enemyCases, selectedCaseName }) => {
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getEnemyWeights(enemyCases, deferredCase), [enemyCases, deferredCase]);
    if (!data) return <EmptyState text="Initialize Scenario..." />;
    return (
        <div className="h-full flex flex-col bg-black overflow-hidden">
            <div className="flex-grow overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse table-fixed min-w-[1300px]">
                    <thead className="sticky top-0 bg-black z-10 border-b border-white/5">
                        <tr>
                            <th className="p-3 text-[9px] uppercase font-normal text-white/20 w-36 border-r border-white/5">Factor</th>
                            {data.formattedEnemies.map((name, i) => <th key={data.enemies[i]} className="p-2 text-[9px] uppercase font-normal text-white/50 text-center border-r border-white/5 whitespace-normal">{name}</th>)}
                        </tr>
                    </thead>
                    <tbody className=" text-[10px] text-white/40 divide-y divide-white/5">
                        {data.sortedRows.map(row => (
                            <tr key={row.factor} className="hover:bg-white/[0.02] group transition-colors">
                                <td className="p-3 border-r border-white/5 font-normal text-white uppercase text-[8px] bg-black sticky left-0 z-20 group-hover:text-blue-500">{data.formattedFactors[row.factor]}</td>
                                {data.enemies.map(enemy => {
                                    const cellData = data.enemyResults[enemy][row.factor];
                                    const val = cellData?.val !== undefined ? cellData.val : cellData;
                                    const color = row.factor === 'is_enabled' ? (val === 1 ? 'text-emerald-500' : 'text-red-900/20') : (row.factor.includes('norm') && val >= 1 ? 'text-blue-400 font-normal' : '');
                                    return <td key={enemy} className={`p-3 border-r border-white/5 text-center ${color}`}><AuditValue data={cellData} precision={row.factor === 'is_enabled' ? 0 : 3} /></td>;
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
});

// VIEW: FACTION WEIGHTS

window.FactionWeightsView = React.memo(({ dbData = {}, selectedCaseName }) => {
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getFactionWeights(dbData.enemy_cases, dbData.enemy_map, deferredCase), [dbData, deferredCase]);
    if (!deferredCase || !data) return <EmptyState />;

    const isMobile = window.innerWidth < 768;

    if (isMobile) {
        // MOBILE: vertical stacked cards
        return (
            <div className="h-full flex flex-col bg-black font-sans">
                <div className="flex-grow overflow-y-auto custom-scrollbar p-3 space-y-3 pb-32">
                    {/* Ratio bar */}
                    <div className="w-full h-6 flex text-[10px] font-normal overflow-hidden rounded-sm">
                        {CLASS_CONFIG.map(cls => data.ratios[cls.id].val > 0 && (
                            <div key={cls.id} className={`flex items-center justify-center transition-all duration-700 ${cls.barFull}`} style={{ width: `${data.ratios[cls.id].val * 100}%` }}>
                                {data.ratios[cls.id].val > 0.04 && `${(data.ratios[cls.id].val * 100).toFixed(1)}%`}
                            </div>
                        ))}
                    </div>

                    {/* Total QTF */}
                    <div className="bg-white/[0.02] border border-white/5 p-4 flex flex-col items-center">
                        <span className="text-[9px] uppercase tracking-[0.2em] text-white/50 mb-1">Total QTF</span>
                        <div className="text-3xl text-white"><AuditValue data={data.Total} precision={2} /></div>
                    </div>

                    {/* Class cards */}
                    {CLASS_CONFIG.map(cls => (
                        <div key={cls.id} className={`border ${cls.border} overflow-hidden`}>
                            <div className={`${cls.bg} px-3 py-2 flex items-center justify-between`}>
                                <span className={`text-[10px] uppercase tracking-widest ${cls.text}`}>{cls.id}</span>
                                <span className={`text-lg ${cls.text}`}><AuditValue data={data.sums[cls.id]} precision={2} /></span>
                            </div>
                            <div className="grid grid-cols-3 divide-x divide-white/5 bg-black">
                                <div className="p-3 flex flex-col items-center">
                                    <span className={`text-[8px] uppercase tracking-wider ${cls.textDim} mb-0.5`}>Ratio</span>
                                    <span className="text-[13px] text-gray-300"><AuditValue data={data.ratios[cls.id]} precision={3} /></span>
                                </div>
                                <div className="p-3 flex flex-col items-center">
                                    <span className={`text-[8px] uppercase tracking-wider ${cls.maxLabel} mb-0.5`}>Max FP</span>
                                    <span className={`text-[13px] ${cls.maxVal}`}><AuditValue data={data.maxes[cls.id]} precision={2} /></span>
                                </div>
                                <div className="p-3 flex flex-col items-center">
                                    <span className="text-[8px] uppercase tracking-wider text-white/30 mb-0.5">Total FP</span>
                                    <span className="text-[13px] text-white"><AuditValue data={data.MaxFp} precision={2} /></span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    // DESKTOP: original 4-column grid layout
    const StatRow = ({ label, dataKey, textKey, format = 2 }) => (
        <div className="grid grid-cols-4 border-b border-white/5">
            <div className="p-5 border-r border-white/5 flex flex-col items-center justify-center">
                <span className="text-[9px] font-normal uppercase tracking-widest mb-1 text-gray-500">{label}</span>
                <div className="text-2xl font-normal text-gray-500">{dataKey === 'ratios' ? '1.000' : <AuditValue data={data.MaxFp} precision={2} />}</div>
            </div>
            {CLASS_CONFIG.map(cls => (
                <div key={cls.id} className={`p-5 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5 ${dataKey === 'maxes' ? cls.maxBg : ''}`}>
                    <span className={`text-[9px] font-normal uppercase tracking-widest mb-1 ${cls[textKey] || cls.text}`}>{dataKey === 'maxes' ? `Max ${cls.id} FP` : `${cls.id} ${label}`}</span>
                    <div className={`text-2xl font-normal group-hover:text-blue-400 ${dataKey === 'maxes' ? cls.maxVal : 'text-gray-300'}`}><AuditValue data={data[dataKey][cls.id]} precision={format} /></div>
                </div>
            ))}
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-black font-sans">
            <div className="flex-grow p-6 flex items-center justify-center overflow-y-auto">
                <div className="w-full max-w-6xl flex flex-col bg-black overflow-hidden border border-white/5">
                    <div className="w-full h-8 flex text-xs font-normal border-b border-white/5">
                        {CLASS_CONFIG.map(cls => data.ratios[cls.id].val > 0 && (
                            <div key={cls.id} className={`flex items-center justify-center transition-all duration-700 ${cls.barFull}`} style={{ width: `${data.ratios[cls.id].val * 100}%` }}>
                                {data.ratios[cls.id].val > 0.04 && `${(data.ratios[cls.id].val * 100).toFixed(1)}%`}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-4 border-b border-white/5 relative">
                        <div className="p-8 border-r border-white/5 flex flex-col items-center justify-center group hover:bg-white/5 relative">
                            <span className="text-[10px] font-normal uppercase tracking-[0.2em] mb-2 text-white/50">Total QTF</span>
                            <div className="text-5xl font-normal text-white group-hover:text-blue-400"><AuditValue data={data.Total} precision={2} /></div>
                        </div>
                        {CLASS_CONFIG.map(cls => (
                            <div key={cls.id} className="p-8 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5">
                                <span className={`text-[10px] font-normal uppercase tracking-[0.2em] mb-2 ${cls.text}`}>{cls.id} QTF</span>
                                <div className="text-5xl font-normal text-white group-hover:text-blue-400"><AuditValue data={data.sums[cls.id]} precision={2} /></div>
                            </div>
                        ))}
                    </div>
                    <StatRow label="Ratio" dataKey="ratios" textKey="textDim" format={3} />
                    <div className="grid grid-cols-4">
                        <div className="p-6 border-r border-white/5 flex flex-col items-center justify-center group relative bg-white/5">
                            <span className="text-[9px] font-normal uppercase tracking-widest mb-1 text-white/50">Total Firepower</span>
                            <div className="text-3xl font-normal text-white group-hover:text-blue-400"><AuditValue data={data.MaxFp} precision={2} /></div>
                        </div>
                        {CLASS_CONFIG.map(cls => (
                            <div key={cls.id} className={`p-6 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5 ${cls.maxBg}`}>
                                <span className={`text-[9px] font-normal uppercase tracking-widest mb-1 ${cls.maxLabel}`}>Max {cls.id} FP</span>
                                <div className={`text-3xl font-normal group-hover:text-blue-400 ${cls.maxVal}`}><AuditValue data={data.maxes[cls.id]} precision={2} /></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
});

// SHARED: BASE INTERACTION TABLE (used by Weighted + Factored views)

const BaseInteractionTable = ({ data, title, themeText, themeBg, themeBorder, valueKey, showModifiers = false }) => {
    if (!data || !data.itemRows.length) return <EmptyState text="No scenario data available." />;
    return (
        <div className="h-full flex flex-col bg-black overflow-hidden">
            <div className="flex-grow overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse table-auto min-w-max font-sans font-normal">
                    <thead className="sticky top-0 z-20">
                        <tr>
                            <th rowSpan={2} className="p-4 border-r border-b border-[#222] min-w-[200px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]">
                                <div className="text-[11px] uppercase font-normal tracking-widest text-gray-500">Equipment</div>
                            </th>
                            {showModifiers && <th colSpan={3} className="p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap border-amber-500/30 text-amber-500 bg-amber-950/30">Item Modifiers</th>}
                            <th colSpan={data.validEnemies.length} className={`p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap ${themeBorder} ${themeText} ${themeBg}`}>{title}</th>
                        </tr>
                        <tr>
                            {showModifiers && ['Limit Use', 'Ammo Eco', 'Handling'].map(l => (
                                <th key={l} className="p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 text-amber-500/80 whitespace-nowrap bg-[#0a0a0a]">{l}</th>
                            ))}
                            {data.validEnemies.map((enemy, i) => (
                                <th key={enemy} className={`p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 ${themeText} whitespace-nowrap bg-[#0a0a0a]`}>{data.formattedEnemies[i]}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-[13px] text-gray-300 divide-y divide-[#111]">
                        {data.itemRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02] transition-colors group">
                                <td className="p-3 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"><ItemCell item={row.item} /></td>
                                {showModifiers && <>
                                    <td className="p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80">{row.lu?.toFixed(2) || '-'}</td>
                                    <td className="p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80">{row.ae?.toFixed(2) || '-'}</td>
                                    <td className="p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80">{row.hn?.toFixed(2) || '-'}</td>
                                </>}
                                {data.validEnemies.map(enemy => {
                                    const valObj = row[valueKey][enemy];
                                    return <td key={enemy} className={`p-3 px-4 text-center border-r border-[#111] whitespace-nowrap ${!valObj || valObj.val === 0 ? 'text-gray-700' : ''}`}>{valObj && valObj.val !== 0 ? <AuditValue data={valObj} precision={2} /> : '-'}</td>;
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// VIEWS: WEIGHTED RAW + FACTORED (share same data fetch, differ in display)

const makeWeightedView = (title, themeText, themeBg, themeBorder, valueKey, showModifiers) => React.memo(({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getWeightedItems(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    return <BaseInteractionTable data={data} title={title} themeText={themeText} themeBg={themeBg} themeBorder={themeBorder} valueKey={valueKey} showModifiers={showModifiers} />;
});

window.WeightedItemsView = makeWeightedView("Raw Enemy Interactions", "text-rose-400", "bg-rose-950/30", "border-rose-500/30", "interactions", false);
window.WeightedFactoredItemsView = makeWeightedView("Factored Enemy Interactions", "text-red-400", "bg-red-950/30", "border-red-500/30", "factoredInteractions", true);

// VIEW: WEIGHTED AGGREGATES

window.WeightedAggregatesView = React.memo(({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getWeightedAggregates(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    
    if (!data) return <EmptyState />;
    if (data.itemRows.length === 0) return <EmptyState text="Equip Items..." />;
    return (
        <div className="h-full flex flex-col bg-black font-sans">
            <div className="flex-grow overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse table-auto min-w-max font-sans font-normal">
                    <thead className="sticky top-0 z-20">
                        <tr>
                            <th className="px-3 py-2 border-r border-b border-[#222] min-w-[160px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]">
                                <div className="text-[10px] uppercase font-normal tracking-widest text-gray-500">Equipment</div>
                            </th>
                            {AGG_COL_GROUPS.map(g => CLASS_CONFIG.map(cls => (
                                <th key={`${g.suffix}-${cls.id}`} className={`p-2 text-[9px] uppercase font-normal ${cls[g.textKey]} text-center border-r border-b border-white/5 bg-[#0a0a0a]`} title={g.title || ''}>{cls.abrv} {g.suffix}</th>
                            )))}
                            {SUPPORT_CONFIG.map(s => (
                                <th key={`hdr-${s.id}`} className="p-2 text-[9px] uppercase font-normal text-indigo-400 text-center border-r border-b border-white/5 min-w-[60px] bg-[#0a0a0a]">Fact. {s.short}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-[11px] text-gray-300 divide-y divide-[#111]">
                        {data.itemRows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-white/[0.02] group transition-colors">
                                <td className="px-3 py-2 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"><ItemCell item={row.item} size="sm" /></td>
                                {AGG_COL_GROUPS.map(g => CLASS_CONFIG.map(cls => (
                                    <td key={`${g.suffix}-${cls.id}`} className={`px-2 py-1.5 text-[11px] text-center border-r border-white/5 font-normal ${cls[g.textKey]} ${cls[g.bgKey]}`}><AuditValue data={row[g.key][cls.id]} precision={g.precision || 2} /></td>
                                )))}
                                {SUPPORT_CONFIG.map(s => (
                                    <td key={`cell-${s.id}`} className="px-2 py-1.5 border-r border-white/5 text-[11px] text-center text-indigo-400 font-normal"><AuditValue data={row.extraFactored[s.id]} precision={2} /></td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="p-3 border-t border-[#222] bg-[#050505] shrink-0 flex flex-wrap gap-x-4 gap-y-1.5 text-[9px] shadow-[0_-4px_20px_rgba(0,0,0,0.5)] z-20">
                <div className="flex items-center gap-1.5"><span className="text-gray-500 uppercase font-normal tracking-widest">Max Output:</span><span className="text-white bg-black px-1.5 py-0.5 rounded border border-white/5">{data.activeEnemyCount} <span className="text-gray-600">x 5.0</span> = {data.maxTotalFpVal.toFixed(1)}</span></div>
                <div className="flex items-center gap-1.5"><span className="text-gray-500 uppercase font-normal tracking-widest">Scale (15):</span><span className="text-blue-400 bg-black px-1.5 py-0.5 rounded border border-white/5">15.0 / {data.maxTotalFpVal.toFixed(1)} = {data.scaleTo15Val.toFixed(4)}</span></div>
                {CLASS_CONFIG.map(cls => <div key={`foot-${cls.id}`} className={`flex items-center gap-1.5 ${cls.id === 'Light' ? 'border-l border-[#333] pl-3 ml-1' : ''}`}><span className="text-gray-500 uppercase font-normal tracking-widest">Max {cls.abrv} FP:</span><span className={`font-normal ${cls.text}`}>{data.maxClassFpVal[cls.id].toFixed(2)}</span></div>)}
                {SUPPORT_CONFIG.map((s, i) => (
                    <div key={`foot-${s.id}`} className={`flex items-center gap-1.5 ${i === 0 ? 'border-l border-[#333] pl-3 ml-1' : ''}`}><span className="text-gray-500 uppercase font-normal tracking-widest">{s.short} Total:</span><span className="font-normal text-indigo-400"><AuditValue data={data.extraTotals[s.id]} precision={2} /></span></div>
                ))}
            </div>
        </div>
    );
});

// VIEW: METRICS (Minimalist summary)

window.MetricsView = React.memo(({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getMetrics(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    if (!data) return <EmptyState />;

    const rows = [
        { label: "Index", items: [{ name: "Power", val: data.totalPower }] },
        { label: "Offense", items: [{ name: "Total", val: data.totalFirepower }, ...CLASS_CONFIG.map(t => ({ name: `Anti ${t.id}`, val: data.totals[t.id] }))] },
        { label: "Support", items: [{ name: "Total", val: data.totalSupport }, ...SUPPORT_CONFIG.map(t => ({ name: t.label.replace('Total ', ''), val: data.extraTotals[t.id] }))] },
        { label: "Style", items: PLAYSTYLE_CONFIG.map(t => ({ name: t.label, val: data.playstyle[t.id].total, pct: data.playstyle[t.id].pct })) }
    ];

    return (
        <div className="h-full flex flex-col bg-black font-sans p-8 overflow-auto custom-scrollbar">
            <table className="w-full max-w-4xl mx-auto text-left border-collapse text-[11px] text-gray-400">
                <tbody className="divide-y divide-[#111]">
                    {rows.map((row, i) => (
                        <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-4 pr-6 font-normal text-gray-500 uppercase tracking-widest w-24 align-top border-r border-[#111]">{row.label}</td>
                            <td className="py-4 pl-6">
                                <div className="flex flex-wrap gap-x-8 gap-y-3">
                                    {row.items.map((item, j) => (
                                        <div key={j} className="flex items-baseline gap-2">
                                            <span className="uppercase text-[10px] tracking-wider text-gray-500">{item.name}:</span>
                                            <span className="text-gray-300 text-[13px]">
                                                <AuditValue data={item.val} precision={1} />
                                                {item.pct !== undefined && <span className="text-[10px] text-gray-600 ml-1 font-normal">({item.pct.toFixed(0)}%)</span>}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
});

// VIEW: THRESHOLDS (Doughnut charts + scenario tables)

const ThresholdDoughnut = React.memo(({ label, valueObj, multiplierObj, baseAllocObj, color, textClass }) => {
    const stats = React.useMemo(() => window.CalcEngine.getDoughnutStats(valueObj, multiplierObj, baseAllocObj), [valueObj, multiplierObj, baseAllocObj]);
    if (!stats) return null;
    return (
        <div className="flex items-center gap-6 group">
            <div className="flex flex-col gap-3 min-w-[120px]"><h4 className={`text-[10px] font-normal uppercase tracking-[0.2em] ${textClass}`}>{label}</h4><div className="space-y-1.5 border-t border-white/5 pt-2"><div className="flex justify-between items-center text-[9px] group/item cursor-help"><span className="text-gray-500 uppercase font-normal">Scaling</span><span className="text-gray-300 font-normal group-hover/item:text-white"><AuditValue data={stats.multiplierObj} precision={2} suffix="x" /></span></div><div className="flex justify-between items-center text-[9px] group/item cursor-help"><span className="text-gray-500 uppercase font-normal">Penalty</span><span className={`font-normal ${stats.penaltyObj.val < 0.6 ? 'text-red-500' : 'text-emerald-500'}`}><AuditValue data={stats.penaltyObj} precision={2} suffix="x" /></span></div></div></div>
            <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg width="144" height="144" className="transform -rotate-90"><circle cx="72" cy="72" r="50" stroke="#111" strokeWidth="12" fill="transparent" /><circle cx="72" cy="72" r="64" stroke="#111" strokeWidth="12" fill="transparent" /><circle cx="72" cy="72" r="50" stroke={color} strokeWidth="12" fill="transparent" strokeDasharray="314" strokeDashoffset={314 * (1 - stats.innerProgress)} className="transition-all duration-1000" /><circle cx="72" cy="72" r="64" stroke={color} strokeWidth="12" fill="transparent" strokeDasharray="402" strokeDashoffset={402 * (1 - stats.outerProgress)} className="transition-all duration-1000" /></svg>
                <div className="absolute flex flex-col items-center pointer-events-none text-center"><div className="text-3xl font-normal text-white leading-none tracking-tighter mb-1.5"><AuditValue data={stats.valueObj} precision={1} /></div><div className="flex items-center gap-1.5 text-[10px] font-normal pt-1.5 border-t border-white/10"><span className="text-emerald-500"><AuditValue data={stats.lowerTargetObj} precision={1} /></span><span className="text-white/20">|</span><span className="text-indigo-400"><AuditValue data={stats.upperTargetObj} precision={1} /></span></div></div>
            </div>
        </div>
    );
}, (prev, next) => {
    const v = (o) => o && typeof o === 'object' ? o.val : o;
    return v(prev.valueObj) === v(next.valueObj) && v(prev.multiplierObj) === v(next.multiplierObj) && v(prev.baseAllocObj) === v(next.baseAllocObj) && prev.label === next.label;
});

window.ThresholdsView = React.memo(({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getThresholds(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    
    if (!data) return <EmptyState text="Syncing Radar Systems..." />;

    const ScenarioTable = ({ title, icon, iconColor, showTargets }) => (
        <div className="bg-black border border-white/5 overflow-hidden">
            <div className="px-3 py-1.5 border-b border-white/5 bg-[#050505] flex justify-between items-center">
                <h4 className="text-[9px] font-normal text-white uppercase tracking-widest flex items-center gap-2"><i className={`fas ${icon} ${iconColor}`}></i> {title}</h4>
                {showTargets && <span className="text-[8px] text-gray-500 italic">Scale-adjusted targets</span>}
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead className="bg-black border-b border-white/5">
                        <tr>
                            <th className="p-3 text-[9px] uppercase font-normal text-gray-400 border-r border-white/5 w-48">{showTargets ? 'Scenario' : 'Scenario Name'}</th>
                            {CLASS_CONFIG.map(cls => showTargets
                                ? <th key={cls.id} className={`p-2 text-[9px] uppercase font-normal ${cls.text} text-center border-r border-white/5`} colSpan={2}>{cls.id} Targets</th>
                                : <React.Fragment key={cls.id}><th className={`p-2 text-[9px] uppercase font-normal ${cls.text} text-center border-r border-white/5`}>{cls.abrv} Threat</th><th className={`p-2 text-[9px] uppercase font-normal ${cls.textDim} text-center border-r border-white/5`}>{cls.abrv} Scale</th></React.Fragment>
                            )}
                            {!showTargets && <><th className="p-2 text-[9px] uppercase font-normal text-white/50 text-center bg-white/5 border-r border-white/5">Total Mass</th><th className="p-2 text-[9px] uppercase font-normal text-indigo-400/60 text-center bg-white/5">Diff Factor</th></>}
                        </tr>
                        {showTargets && <tr className="border-t border-white/5 bg-black"><th className="p-2 border-r border-white/5"></th>{CLASS_CONFIG.map((cls, i) => <React.Fragment key={cls.id}><th className="p-2 text-[9px] uppercase font-normal text-gray-500 text-center border-r border-white/5">Min</th><th className={`p-2 text-[9px] uppercase font-normal text-indigo-400 text-center ${i === CLASS_CONFIG.length - 1 ? '' : 'border-r border-white/5'}`}>Safe</th></React.Fragment>)}</tr>}
                    </thead>
                    <tbody className=" text-[10px] divide-y divide-white/5">
                        {data.allCasesMetrics.map(row => {
                            const isActive = row.case_name === selectedCaseName;
                            const sfObj = showTargets ? window.T.const(1.5, "Safety Factor", []) : null;
                            return (
                                <tr key={`${showTargets ? 'tgt' : 'tm'}-${row.case_name}`} className={isActive ? 'bg-blue-900/10' : 'hover:bg-white/5'}>
                                    <td className={`p-3 border-r border-white/5 font-normal uppercase text-[9px] ${isActive ? 'text-blue-400' : 'text-gray-400'}`}>{row.case_name}</td>
                                    {CLASS_CONFIG.map((cls, i) => {
                                        if (showTargets) {
                                            const scale = window.T.divide(row[cls.id], data.normalMetrics[cls.id], 'Scale');
                                            const min = window.T.multiply(data.baselineAndMultipliers.allocations[cls.id], scale, 'Min');
                                            const safe = window.T.multiply(min, sfObj, 'Safe');
                                            return <React.Fragment key={cls.id}><td className="p-2 text-center border-r border-white/5 text-gray-500"><AuditValue data={min} precision={2} /></td><td className={`p-2 text-center text-indigo-400 ${i === CLASS_CONFIG.length - 1 ? '' : 'border-r border-white/5'}`}><AuditValue data={safe} precision={2} /></td></React.Fragment>;
                                        }
                                        return <React.Fragment key={cls.id}><td className="p-2 text-center border-r border-white/5 text-white/80"><AuditValue data={row[cls.id]} precision={2} /></td><td className={`p-2 text-center border-r border-white/5 ${cls.textDim}`}><AuditValue data={window.T.divide(row[cls.id], data.normalMetrics[cls.id], 'Scale')} precision={2} suffix="x" /></td></React.Fragment>;
                                    })}
                                    {!showTargets && <><td className="p-2 text-center font-normal bg-white/5 text-white border-r border-white/5"><AuditValue data={row.Total} precision={2} /></td><td className="p-2 text-center font-normal bg-white/5 text-indigo-400"><AuditValue data={window.T.divide(row.Total, data.normalMetrics.Total, "Difficulty Factor")} precision={2} suffix="x" /></td></>}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-black font-sans">
            <div className="flex-grow overflow-auto custom-scrollbar bg-[radial-gradient(circle_at_top,_#111_0%,_#000_100%)] pb-32">
                <div className="max-w-7xl mx-auto p-6 space-y-10">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 place-items-center">
                        {CLASS_CONFIG.map(cls => <ThresholdDoughnut key={cls.id} label={`Anti-${cls.id}`} valueObj={data.loadoutFP[cls.id]} multiplierObj={data.baselineAndMultipliers.multipliers[cls.id]} baseAllocObj={data.baselineAndMultipliers.allocations[cls.id]} color={cls.hex} textClass={cls.text} />)}
                    </div>
                    <div className="space-y-10 mb-10">
                        <ScenarioTable title="Scenario Threat Mass" icon="fa-radar" iconColor="text-blue-500" showTargets={false} />
                        <ScenarioTable title="Recommended Threshold Benchmarks" icon="fa-bullseye" iconColor="text-indigo-500" showTargets={true} />
                    </div>
                </div>
            </div>
        </div>
    );
});

// DATA VIEWS TAB ROUTER (Prism Face 3)

const DATA_VIEWS = ['loadout', 'enemy', 'faction', 'weighted', 'weighted_f', 'aggregates', 'metrics', 'thresholds'];

window.DataViewsPanel = ({ loadout, dbData, selectedCaseName, faction, activeTrace }) => {
    const [activeView, setActiveView] = React.useState('loadout');
    const isMobile = window.innerWidth < 768;

    return (
        <div className="flex flex-col h-full w-full bg-[#050505] min-h-0 min-w-0">
            <div className="h-auto border-b border-[#222] flex items-center px-0 justify-end shrink-0 py-1">
                <div className="flex bg-[#111] mx-4 p-0 relative">
                    {DATA_VIEWS.map(view => (
                        <button key={view} onClick={() => { if (window.T) window.T.isTracking = (view !== 'loadout'); setActiveView(view); }}
                            className={`px-4 py-1.5 text-[10px] font-normal uppercase transition-all duration-150 relative z-10 font-sans border-r border-[#222] last:border-r-0 ${activeView === view ? 'text-black bg-yellow-500' : 'text-white hover:bg-white/5'}`}>
                            {view === 'weighted_f' ? 'factored' : view.replace('_', ' ')}
                        </button>
                    ))}
                </div>
            </div>
            <div className="flex-grow overflow-hidden relative flex">
                {/* Inspector column — desktop only, left 15% */}
                {!isMobile && (
                    <div className="w-[25%] shrink-0 border-r border-[#222] overflow-y-auto custom-scrollbar bg-black">
                        {window.InspectorPanel && <window.InspectorPanel activeTrace={activeTrace} />}
                    </div>
                )}
                {/* Data views — remaining width */}
                <div className="flex-grow overflow-hidden min-w-0">
                    <div key={activeView} className="h-full w-full animate-in fade-in duration-150">
                        {activeView === 'loadout' && <LoadoutItemsView loadout={loadout} />}
                        {activeView === 'enemy' && <EnemyWeightsView enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} />}
                        {activeView === 'faction' && <FactionWeightsView dbData={dbData} selectedCaseName={selectedCaseName} />}
                        {activeView === 'weighted' && <window.WeightedItemsView loadout={loadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                        {activeView === 'weighted_f' && <window.WeightedFactoredItemsView loadout={loadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                        {activeView === 'aggregates' && <WeightedAggregatesView loadout={loadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                        {activeView === 'metrics' && <MetricsView loadout={loadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                        {activeView === 'thresholds' && <ThresholdsView loadout={loadout} enemyCases={dbData.enemy_cases} selectedCaseName={selectedCaseName} enemyMap={dbData.enemy_map} dbData={dbData} faction={faction} />}
                    </div>
                </div>
            </div>
        </div>
    );
};