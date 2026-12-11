/**
 * enemy_stats_chart.jsx
 * Enemy Armour — one animated view. Left axis = armour / AP, fixed 0–10.
 *
 *   ITEMS   : weapons in loadout order (primary → strat4). Each is a bar from 0 to its
 *             highest component AP Direct, brighter across the component spread (a small
 *             sliver when it has a single AP). Items with no AP are still shown. Turning
 *             the Items layer on paints COVERAGE.
 *   ENEMIES : a candle per enemy spanning its lowest→highest part armour.
 *   COVERAGE: the loadout's average AP (mean of each item's max AP Direct) placed inside
 *             each enemy's armour range → the share it reaches, as a green fill under a
 *             dashed avg line. Armour & booster excluded.
 *
 * Bars grow in on load and glide to new positions/heights on any loadout change.
 */

const CLASS_COLORS = {
    light: '#eab308', medium: '#f97316', heavy: '#ef4444', elite: '#a855f7', unknown: '#64748b'
};
const ITEM_COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#fb923c', '#a78bfa', '#f472b6', '#22d3ee', '#f87171'];
const C_FULL = '#22c55e', C_RICO = '#ef4444';
const GRID = 'rgba(148,163,184,0.10)';
const AXIS_MAX = 10;
const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
const DUR = '0.45s';
const SLOT_ORDER = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4'];  // armour & booster excluded

const covColor = (t) => {
    t = Math.max(0, Math.min(1, t));
    const L = (a, b, u) => Math.round(a + (b - a) * u);
    if (t < 0.5) { const u = t / 0.5; return `rgb(${L(239,234,u)},${L(68,179,u)},${L(68,8,u)})`; }
    const u = (t - 0.5) / 0.5; return `rgb(${L(234,34,u)},${L(179,197,u)},${L(8,94,u)})`;
};

window.EnemyStatsChart = ({ loadout, dbData, faction, selectedCaseName }) => {
    const [show, setShow] = React.useState({ enemies: true, items: true });
    const toggle = (k) => setShow(s => ({ ...s, [k]: !s[k] }));
    const [covMode, setCovMode] = React.useState('avg');   // 'avg' | 'abs'
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => { const id = requestAnimationFrame(() => setMounted(true)); return () => cancelAnimationFrame(id); }, []);

    const data = React.useMemo(() => {
        const activeFaction = (faction || 'bugs').toLowerCase();
        const enemyIcons = dbData?.enemy_icons || {};
        const num = (v) => { const n = parseFloat(v); return isNaN(n) ? null : n; };
        const getClass = (name) => {
            if (!dbData?.enemy_map) return 'unknown';
            const s = (name || '').toLowerCase().trim();
            const k = Object.keys(dbData.enemy_map).find(k => k.toLowerCase().trim() === s);
            return k ? (dbData.enemy_map[k] || 'unknown').toLowerCase() : 'unknown';
        };

        // ---- weapons in loadout order; all component AP rows from item_stats_parts ----
        const partsMap = dbData?.item_stats_parts || {};
        const firstMap = dbData?.item_stats || {};
        const weapons = [];
        SLOT_ORDER.forEach((slot, si) => {
            const li = loadout?.[slot];
            if (!li || !li.item) return;                       // empty slot → skip
            const nu = (li.item || '').toUpperCase();
            const parts = partsMap[nu] || [];
            const aps = parts.map(p => num(p.ap_direct)).filter(v => v != null && v > 0);
            const hasAP = aps.length > 0;
            const apMin = hasAP ? Math.min(...aps) : null;
            const apMax = hasAP ? Math.max(...aps) : null;
            const src = (hasAP ? parts.find(p => num(p.ap_direct) === apMax) : parts[0]) || {};
            const first = firstMap[li.item] || parts[0] || {};
            const pick = (k) => num(src[k]) != null ? num(src[k]) : num(first[k]) != null ? num(first[k]) : num(li[k]);
            const base = pick('base'), durable = pick('durable'), rpm = pick('rpm');
            const magSize = pick('mag_size'), reload = pick('reload');
            const proj = pick('projectiles') != null ? pick('projectiles') : 1;
            const dph = base != null ? base * proj : null;
            const burst = (dph != null && rpm) ? dph * (rpm / 60) : null;
            const sust = (dph != null && rpm && magSize && reload != null && reload >= 0)
                ? (dph * magSize) / ((magSize / (rpm / 60)) + reload) : null;
            weapons.push({
                slot, name: li.item, icon: li.icon || src.icon || first.icon,
                hasAP, apMin, apMax, comps: parts.length, base, durable, rpm,
                eff: sust != null ? sust : burst, sust, color: ITEM_COLORS[si % ITEM_COLORS.length]
            });
        });
        const apItems = weapons.filter(w => w.hasAP);
        const avgAP = apItems.length ? apItems.reduce((s, w) => s + w.apMax, 0) / apItems.length : null;
        const maxAP = apItems.length ? Math.max(...apItems.map(w => w.apMax)) : null;

        // ---- selected-case filter ----
        let enabledRow = null;
        if (selectedCaseName && Array.isArray(dbData?.enemy_cases)) {
            enabledRow = dbData.enemy_cases.find(r =>
                r.case_name === selectedCaseName && (r.factor === 'is_enabled' || r.factor === 'enabled')) || null;
        }
        const caseAllows = (name, key) => {
            if (!enabledRow) return true;
            for (const c of [key, (name || '').toLowerCase(), (name || '').toLowerCase().replace(/\s+/g, '_')])
                if (c in enabledRow) return enabledRow[c] == 1 || enabledRow[c] === '1';
            return true;
        };

        // ---- enemies / parts + coverage ----
        const factionStats = (dbData?.enemy_stats || []).filter(e =>
            (e.faction || '').toLowerCase() === activeFaction);
        const groups = {};
        factionStats.forEach(st => {
            const key = (st.enemy || '').toLowerCase();
            if (!groups[key]) {
                const cls = getClass(st.enemy);
                const il = enemyIcons[key] || enemyIcons[st.enemy] || {};
                groups[key] = {
                    key, name: il.name || st.enemy, icon: il.icon || `${key.replace(/\s+/g, '_')}.png`,
                    cls, color: CLASS_COLORS[cls] || CLASS_COLORS.unknown, parts: []
                };
            }
            groups[key].parts.push({ part: st.part || '—', av: num(st.armour), hp: num(st.hp), hpRaw: st.hp });
        });
        let enemies = Object.values(groups).filter(e => caseAllows(e.name, e.key));
        enemies.forEach(e => {
            e.parts.sort((a, b) => (b.av ?? -1) - (a.av ?? -1));
            const avParts = e.parts.filter(p => p.av != null);
            e.minAV = avParts.length ? Math.min(...avParts.map(p => p.av)) : null;
            e.maxAV = avParts.length ? Math.max(...avParts.map(p => p.av)) : null;
        });

        return { enemies, weapons, avgAP, maxAP, hasCase: !!enabledRow };
    }, [loadout, dbData, faction, selectedCaseName]);

    const { enemies, weapons, avgAP, maxAP, hasCase } = data;
    const fmt = (n) => n == null ? '—' : (Math.abs(n) >= 100 ? Math.round(n).toLocaleString() : (Math.round(n * 10) / 10).toString());
    const pct = (t) => t == null ? '—' : Math.round(t * 100) + '%';
    const PAD = 7;
    const yTop = (v) => PAD + (1 - Math.max(0, Math.min(v, AXIS_MAX)) / AXIS_MAX) * (100 - 2 * PAD);
    const BASE = yTop(0);
    const avTicks = []; for (let a = 0; a <= AXIS_MAX; a++) avTicks.push(a);
    const covOn = show.items;
    const refAP = covMode === 'abs' ? maxAP : avgAP;
    const refLabel = covMode === 'abs' ? 'max AP' : 'avg AP';
    const covOf = (e) => {
        if (refAP == null || e.minAV == null) return null;
        if (e.maxAV === e.minAV) return refAP >= e.minAV ? 1 : 0;
        return Math.max(0, Math.min(1, (refAP - e.minAV) / (e.maxAV - e.minAV)));
    };
    const covValues = enemies.map(covOf).filter(v => v != null);
    const overallCov = covValues.length ? covValues.reduce((a, b) => a + b, 0) / covValues.length : null;
    const LEFT = 24, BOT = 26;

    const cols = [];
    if (show.items) weapons.forEach(w => cols.push({ type: 'item', w }));
    const dividerIdx = cols.length;
    if (show.enemies) enemies.forEach(e => cols.push({ type: 'enemy', e }));
    const nCols = cols.length;
    const colW = nCols ? 100 / nCols : 100;

    const noteHtml = `<div style="font-family:'Inter',sans-serif;margin:-8px;padding:2px;width:212px;" class="text-[10px] text-gray-300 leading-snug">
        <b class="text-white">Coverage</b> (shown with the Items layer) places the loadout's <b>${refLabel}</b>${refAP != null ? ` = ${fmt(refAP)}` : ''} — ${covMode === 'abs' ? 'the single highest component AP Direct' : "the mean of each item's highest component AP Direct"} — inside every enemy's armour range; the share it reaches is the %. Toggle Avg / Abs at the top-right. Item bars rise from 0 to their top AP, brighter across the component spread. <span class="text-gray-500">Armour &amp; booster excluded.</span>
    </div>`;
    const enemyTooltip = (e) => `<div class="flex flex-col font-sans" style="width:198px;font-family:'Inter',sans-serif;font-weight:400;margin:-8px;padding:2px;">
        <div class="flex items-center gap-2 border-b border-white/10 pb-2 mb-1.5">
            <img src="../common/icons/${e.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';"/>
            <div><div class="font-bold text-white uppercase text-[12px] tracking-tight leading-none">${e.name.replace(/_/g,' ')}</div>
            <div class="text-[9px] uppercase tracking-widest mt-0.5" style="color:${e.color}">${e.cls} · armour ${e.minAV == null ? '?' : fmt(e.minAV)}–${e.maxAV == null ? '?' : fmt(e.maxAV)}</div></div></div>
        ${covOn ? `<div class="flex items-center justify-between text-[10px] mb-1.5">
            <span class="text-gray-500 uppercase text-[9px]">Coverage${refAP != null ? ` · ${refLabel} ${fmt(refAP)}` : ''}</span>
            <span class="font-bold" style="color:${covColor(covOf(e) ?? 0)}">${pct(covOf(e))}</span></div>` : ''}
        ${e.parts.map(p => {
            const covd = covOn && refAP != null && p.av != null && refAP >= p.av;
            return `<div class="flex items-center justify-between text-[9px] py-0.5">
            <span class="uppercase tracking-tight truncate pr-2" style="color:${p.av == null ? '#64748b' : (covOn && !covd) ? '#9ca3af' : '#cbd5e1'}">${p.part.replace(/_/g,' ')}</span>
            <span class="shrink-0" style="color:${p.av == null ? '#64748b' : (covOn ? (covd ? C_FULL : C_RICO) : e.color)}">AV ${p.av == null ? '?' : fmt(p.av)}</span></div>`;
        }).join('')}
    </div>`;
    const weaponTooltip = (w) => `<div style="font-family:'Inter',sans-serif;margin:-8px;padding:2px;width:190px;">
        <div class="flex items-center gap-2"><span class="w-2 h-2 rounded-sm" style="background:${w.color}"></span>
        <span class="font-bold text-white uppercase text-[12px] tracking-tight truncate">${w.name}</span></div>
        <div class="text-[9px] mt-1" style="color:${w.color}">${w.hasAP ? `AP Direct ${w.apMin === w.apMax ? fmt(w.apMax) : `${fmt(w.apMin)}–${fmt(w.apMax)}`} <span class="text-gray-500">(${w.comps} part${w.comps !== 1 ? 's' : ''})</span>` : '<span class="text-gray-500">No AP</span>'}</div>
        <div class="text-[9px] text-gray-400 mt-0.5">Base ${fmt(w.base)} · Durable ${fmt(w.durable)}${w.rpm ? ' · ' + fmt(w.rpm) + ' rpm' : ''}</div>
        ${w.eff != null ? `<div class="text-[9px] text-gray-400 mt-0.5">${w.sust != null ? 'Sustained' : 'Burst'} DPS ${fmt(w.eff)}</div>` : ''}
    </div>`;

    const layers = [['enemies', 'Enemies'], ['items', 'Items']];
    const nothingOn = !show.enemies && !show.items;
    const TR_POS = `left ${DUR} ${EASE}, width ${DUR} ${EASE}`;
    const TR_BAR = `top ${DUR} ${EASE}, height ${DUR} ${EASE}`;

    return (
        <div className="w-full h-full relative flex flex-col bg-black overflow-hidden select-none"
            style={{ isolation: 'isolate', fontFamily: "'Inter', sans-serif" }}>

            {/* header */}
            <div className="flex items-start justify-between px-3 pt-2 pb-1.5 shrink-0 gap-2">
                <span className="text-[10px] uppercase tracking-[0.3em] text-white/40 whitespace-nowrap mt-0.5">Enemy Armour</span>
                <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-1">
                        {layers.map(([id, label]) => (
                            <button key={id} onClick={() => toggle(id)}
                                className={`flex items-center gap-1 text-[8px] uppercase tracking-widest px-1.5 py-0.5 rounded border transition-colors ${show[id] ? 'bg-white/15 text-white border-white/25' : 'text-white/35 border-white/10 hover:text-white/60'}`}>
                                <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: show[id] ? (id === 'items' ? '#60a5fa' : '#f97316') : '#3f3f46' }}></span>{label}
                            </button>
                        ))}
                    </div>
                    {covOn && (
                        <div className="flex items-center gap-1 text-[8px] uppercase tracking-widest">
                            <div className="flex rounded overflow-hidden border border-white/15">
                                {[['avg', 'Avg'], ['abs', 'Abs']].map(([m, lbl]) => (
                                    <button key={m} onClick={() => setCovMode(m)}
                                        className={`px-1 py-px transition-colors ${covMode === m ? 'bg-white/15 text-white' : 'text-white/35 hover:text-white/60'}`}>{lbl}</button>
                                ))}
                            </div>
                            <span className="text-white/40">Cov</span>
                            <span className="font-bold tabular-nums" style={{ color: covColor(overallCov ?? 0) }}>{pct(overallCov)}</span>
                        </div>
                    )}
                </div>
            </div>

            {nothingOn ? (
                <div className="flex-1 flex items-center justify-center text-[10px] uppercase tracking-widest text-white/15">All layers hidden</div>
            ) : nCols === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[10px] uppercase tracking-widest text-white/15">No Data{hasCase ? ' For This Case' : ''}</div>
            ) : (
                <div className="flex-1 min-h-0 flex flex-col px-1">
                    <div className="flex-1 min-h-0 flex">
                        <div className="relative shrink-0" style={{ width: LEFT }}>
                            {avTicks.map(a => (
                                <span key={a} className="absolute right-1 text-[6px] text-gray-500 tabular-nums" style={{ top: `${yTop(a)}%`, transform: 'translateY(-50%)' }}>{a}</span>
                            ))}
                        </div>

                        <div className="relative flex-1" style={{ borderLeft: `1px solid ${GRID}` }} data-tooltip-html={noteHtml}>
                            {avTicks.map(a => (
                                <div key={a} className="absolute left-0 right-0 pointer-events-none" style={{ top: `${yTop(a)}%`, borderTop: `1px solid ${GRID}` }}></div>
                            ))}
                            {show.items && show.enemies && weapons.length > 0 && enemies.length > 0 && (
                                <div className="absolute top-0 bottom-0 border-l border-solid border-white/20 pointer-events-none" style={{ left: `${dividerIdx * colW}%`, transition: `left ${DUR} ${EASE}` }}></div>
                            )}
                            {covOn && refAP != null && (
                                <div className="absolute left-0 right-0 pointer-events-none" style={{ top: `${mounted ? yTop(refAP) : BASE}%`, borderTop: `1px dashed ${C_FULL}aa`, transition: `top ${DUR} ${EASE}` }}>
                                    <span className="absolute right-0.5 -top-2 text-[5px] text-white" style={{ pointerEvents: 'none' }}>{refLabel} {fmt(refAP)}</span>
                                </div>
                            )}

                            {cols.map((c, i) => {
                                const cx = i * colW;
                                const wrap = { left: `${cx}%`, width: `${colW}%`, transition: TR_POS };
                                if (c.type === 'item') {
                                    const w = c.w;
                                    if (!w.hasAP) {
                                        // no-AP item: faint baseline marker so the slot is still represented
                                        return (
                                            <div key={`it-${w.slot}`} className="absolute top-0 bottom-0 cursor-help" style={wrap} data-tooltip-html={weaponTooltip(w)}>
                                                <div className="absolute h-[2px]" style={{ left: '34%', width: '32%', top: `${BASE}%`, background: w.color, opacity: 0.4, borderRadius: 1 }}></div>
                                            </div>
                                        );
                                    }
                                    const barTop = mounted ? yTop(w.apMax) : BASE;
                                    const barH = mounted ? (BASE - yTop(w.apMax)) : 0;
                                    const spreadH = mounted ? Math.max(yTop(w.apMin) - yTop(w.apMax), 0) : 0;
                                    return (
                                        <div key={`it-${w.slot}`} className="absolute top-0 bottom-0 cursor-help" style={wrap} data-tooltip-html={weaponTooltip(w)}>
                                            <div className="absolute" style={{ left: '34%', width: '32%', top: `${barTop}%`, height: `${barH}%`, background: w.color, opacity: 0.3, borderRadius: '2px 2px 0 0', transition: TR_BAR }}></div>
                                            {/* component spread (min→max); a small sliver when single-AP */}
                                            <div className="absolute" style={{ left: '34%', width: '32%', top: `${barTop}%`, height: `${spreadH}%`, minHeight: mounted ? 3 : 0, background: w.color, opacity: 0.95, borderRadius: '2px 2px 0 0', transition: TR_BAR }}></div>
                                            <div className="absolute h-[2px]" style={{ left: '30%', width: '40%', top: `${barTop}%`, background: w.color, boxShadow: `0 0 4px ${w.color}`, transition: `top ${DUR} ${EASE}` }}></div>
                                        </div>
                                    );
                                }
                                const e = c.e;
                                if (e.minAV == null) return <div key={`en-${e.key}`} className="absolute top-0 bottom-0" style={wrap}></div>;
                                const top = mounted ? yTop(e.maxAV) : BASE;
                                const h = mounted ? (yTop(e.minAV) - yTop(e.maxAV)) : 0;
                                const _cov = covOf(e);
                                const covPct = _cov == null ? null : Math.round(_cov * 100);
                                return (
                                    <div key={`en-${e.key}`} className="absolute top-0 bottom-0 cursor-help" style={wrap} data-tooltip-html={enemyTooltip(e)}>
                                        <div className="absolute overflow-hidden" style={{ left: '30%', width: '40%', top: `${top}%`, height: `${Math.max(h, 0)}%`, minHeight: mounted ? 3 : 0,
                                            borderRadius: '2px', border: `1px solid ${e.color}`,
                                            background: covOn && _cov != null ? `${C_RICO}44` : `${e.color}cc`, transition: TR_BAR }}>
                                            {covOn && covPct != null && (
                                                <div className="absolute left-0 right-0 bottom-0" style={{ height: `${mounted ? covPct : 0}%`, background: `${C_FULL}cc`, transition: `height ${DUR} ${EASE}` }}></div>
                                            )}
                                        </div>
                                        <div className="absolute h-[1.5px] bg-white/45" style={{ left: '27%', width: '46%', top: `${top}%`, transition: `top ${DUR} ${EASE}` }}></div>
                                        <div className="absolute h-[1.5px] bg-white/45" style={{ left: '27%', width: '46%', top: `${mounted ? yTop(e.minAV) : BASE}%`, transition: `top ${DUR} ${EASE}` }}></div>
                                        {covOn && covPct != null && (
                                            <div className="absolute text-center leading-none tabular-nums overflow-hidden whitespace-nowrap"
                                                style={{ left: 0, width: '100%', top: `calc(${top}% - 6px)`, fontSize: '5px', color: covColor(_cov), transition: `top ${DUR} ${EASE}` }}>{covPct}%</div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* bottom icons — scale to column width */}
                    <div className="flex shrink-0" style={{ height: BOT }}>
                        <div style={{ width: LEFT }}></div>
                        <div className="relative flex-1">
                            {cols.map((c, i) => (
                                <div key={c.type === 'item' ? `bi-${c.w.slot}` : `be-${c.e.key}`}
                                    className="absolute flex items-start justify-center pt-1" style={{ left: `${i * colW}%`, width: `${colW}%`, transition: `left ${DUR} ${EASE}` }}>
                                    <img src={`../common/icons/${c.type === 'item' ? c.w.icon : c.e.icon}`}
                                        className="object-contain hover:scale-110 transition-transform cursor-help"
                                        style={{ width: 'min(100%, 18px)', height: 18, filter: c.type === 'item' ? `drop-shadow(0 0 2px ${c.w.color}99)` : 'drop-shadow(0 1px 1px #000)' }}
                                        data-tooltip-html={c.type === 'item' ? weaponTooltip(c.w) : enemyTooltip(c.e)}
                                        onError={(ev) => { ev.target.onerror = null; ev.target.src = '../common/icons/empty.png'; }} />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};