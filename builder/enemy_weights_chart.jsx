/*
 * enemy_weights_chart.jsx
 * Enemy Weights chart. Replaces the Enemy Armour (EnemyStatsChart) slot.
 *
 * Default view: a single horizontal proportion bar (Light / Medium / Heavy).
 * Hover view (fades in): quantity vs threat scatter, raw-number axes, each enemy's
 *   normalised combined QTF as a multiplier, and a 1.0x reference line marking the
 *   boundary between above-baseline and below-baseline scenario influence.
 */

window.EnemyWeightsChart = ({ loadout, dbData, faction, selectedCaseName, isMobile }) => {
    const { useState, useMemo } = React;
    const [hovered, setHovered] = useState(false);
    const showScatter = hovered;   // desktop: hover; mobile: tap toggles `hovered` (see onClick)
    const [hoverEnemy, setHoverEnemy] = useState(null);

    const CLASS_COLOR = { light: '#eab308', medium: '#f97316', heavy: '#ef4444' };

    const data = useMemo(() => {
        const cases = dbData?.enemy_cases || [];
        const enemyMap = dbData?.enemy_map || {};
        const enemyIcons = dbData?.enemy_icons || {};

        const caseRows = cases.filter(r => r.case_name === selectedCaseName);
        if (!caseRows.length) return { enemies: [], totals: { light: 0, medium: 0, heavy: 0 }, total: 0 };

        const byFactor = {};
        caseRows.forEach(r => { byFactor[r.factor] = r; });
        const qtyRow = byFactor['quantity_factor'] || {};
        const thrRow = byFactor['threat_factor'] || {};
        const combRow = byFactor['combined_qtf'] || {};
        const normRow = byFactor['normalised_combined_qtf'] || {};
        const enabledRow = byFactor['is_enabled'] || {};

        const enemyKeys = Object.keys(enemyMap).filter(k => k in combRow || k in qtyRow);
        const num = (v) => { const f = parseFloat(v); return isNaN(f) ? 0 : f; };

        const enemies = enemyKeys
            .filter(k => enabledRow[k] === undefined || enabledRow[k] == 1)
            .map(k => {
                const ic = enemyIcons[k] || {};
                return {
                    key: k,
                    name: ic.name || k.replace(/_/g, ' '),
                    icon: ic.icon || `${k.toLowerCase()}.png`,
                    cls: (enemyMap[k] || '').toString().toLowerCase(),
                    qty: num(qtyRow[k]),
                    threat: num(thrRow[k]),
                    combined: num(combRow[k]),
                    norm: num(normRow[k]),
                };
            })
            .filter(e => e.qty > 0 || e.threat > 0 || e.combined > 0);

        const totals = { light: 0, medium: 0, heavy: 0 };
        enemies.forEach(e => { if (totals[e.cls] !== undefined) totals[e.cls] += e.combined; });
        const total = totals.light + totals.medium + totals.heavy;
        return { enemies, totals, total };
    }, [dbData, selectedCaseName, faction]);

    const { enemies, totals, total } = data;

    // axis maxima. Quantity axis uses increments of 5 (rounded up to next multiple of 5).
    const rawMaxQty = Math.max(1, ...enemies.map(e => e.qty));
    const maxQty = Math.max(5, Math.ceil(rawMaxQty / 5) * 5);
    const maxThreat = Math.max(1, ...enemies.map(e => e.threat)) * 1.05;
    const maxNorm = Math.max(0.001, ...enemies.map(e => e.norm));

    const xAt = (q) => (q / maxQty) * 100;               // 0..100 within plot
    const yAt = (t) => (t / maxThreat) * 100;            // 0..100 within plot (as bottom %)
    const rAt = (n) => 3 + (n / maxNorm) * 7;

    // quantity ticks at every multiple of 5 up to maxQty
    const qtyTicks = [];
    for (let v = 0; v <= maxQty; v += 5) qtyTicks.push(v);
    // threat ticks: 5 evenly spaced
    const thrTicks = Array.from({ length: 5 }, (_, i) => (maxThreat * i / 4));

    const DEFAULT_TIP = `<div style="width:230px;margin:-8px;padding:4px">
        <div style="font-size:11px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">Enemy Weights (QTF)</div>
        <p style="font-size:10px;color:#9ca3af;line-height:1.5;margin:0">QTF (Quantity-Threat Factor) is how much each enemy class weighs on the scenario. The bar shows the share of total threat weight from Light, Medium and Heavy enemies, so you can see which class dominates the fight and where your firepower should be aimed.</p>
    </div>`;

    const HOVER_TIP = `<div style="width:255px;margin:-8px;padding:4px">
        <div style="font-size:11px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">Quantity vs Threat</div>
        <p style="font-size:10px;color:#9ca3af;line-height:1.5;margin:0 0 5px">Each enemy is placed by two manually assigned values for this case, representing a typical encounter: <b style="color:#cbd5e1">Quantity</b> is how many of that enemy you tend to face, and <b style="color:#cbd5e1">Threat</b> is how dangerous each one is.</p>
        <p style="font-size:10px;color:#9ca3af;line-height:1.5;margin:0">The two multiply into a combined QTF, then that is normalised across all enemies in the case to give the <b style="color:#cbd5e1">multiplier</b> (e.g. 1.31x). A value above 1.0x means the enemy carries more scenario weight than the baseline; therefore items that are effective against more influential enemies (high threat and/or quantity) are weighted more and score higher.</p>
    </div>`;

    // The 1.0x normalised line, expressed on the combined (unnormalised) scale, then mapped.
    // normalised = combined / mean(combined). So combined at norm=1.0 is the mean combined.
    const enabledCombs = enemies.map(e => e.combined).filter(c => c > 0);
    const meanComb = enabledCombs.length ? enabledCombs.reduce((a, b) => a + b, 0) / enabledCombs.length : 0;

    // Build the qty*threat = meanComb hyperbola (threat = meanComb / qty) across the plot for the 1.0x boundary.
    const boundaryPts = [];
    if (meanComb > 0) {
        for (let i = 0; i <= 60; i++) {
            const q = (maxQty * i / 60);
            if (q <= 0) continue;
            const t = meanComb / q;
            if (t <= maxThreat && t >= 0) boundaryPts.push({ x: xAt(q), y: yAt(t) });
        }
    }
    const boundaryPath = boundaryPts.length > 1
        ? boundaryPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${100 - p.y}`).join(' ')
        : null;

    return (
        <div
            className="w-full h-full relative flex flex-col bg-black overflow-hidden select-none"
            style={{ fontFamily: "'Inter', sans-serif" }}
            data-tooltip-html={showScatter ? HOVER_TIP : DEFAULT_TIP}
            onMouseEnter={() => { if (!isMobile) setHovered(true); }}
            onMouseLeave={() => { if (!isMobile) { setHovered(false); setHoverEnemy(null); } }}
            onClick={() => { if (isMobile) setHovered(h => !h); }}
        >
            <div className="flex items-center px-3 pt-2 pb-1 shrink-0">
                <span className="text-[10px] uppercase tracking-widest text-gray-500 font-black">Enemy Weights</span>
            </div>

            {enemies.length === 0 ? (
                <div className="m-auto flex flex-col items-center justify-center text-center p-4">
                    <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">No enemy weight data</span>
                    <i className="fas fa-chart-bar text-white/5 text-4xl mt-3"></i>
                </div>
            ) : (
                <div className="flex-1 relative min-h-0">

                    {/* ── DEFAULT: horizontal proportion bar ── */}
                    <div className="absolute inset-0 flex flex-col justify-center px-4 gap-3"
                        style={{ opacity: showScatter ? 0 : 1, transition: 'opacity 0.35s ease', pointerEvents: showScatter ? 'none' : 'auto' }}>
                        <div className="text-center"><div className="text-[9px] uppercase tracking-widest text-white/40 mb-0.5">Threat Weight by Class</div></div>
                        <div className="flex w-full h-7 rounded overflow-hidden border border-white/10">
                            {['light', 'medium', 'heavy'].map(cls => {
                                const pct = total > 0 ? (totals[cls] / total * 100) : 0;
                                if (pct <= 0) return null;
                                return (
                                    <div key={cls} className="h-full flex items-center justify-center overflow-visible"
                                        style={{ width: `${pct}%`, background: CLASS_COLOR[cls], transition: 'width 0.4s ease', minWidth: '18px' }}>
                                        <span className="text-[9px] font-black text-black tabular-nums whitespace-nowrap">{pct.toFixed(0)}%</span>
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex justify-center gap-4">
                            {['light', 'medium', 'heavy'].map(cls => (
                                <div key={cls} className="flex items-center gap-1.5">
                                    <div className="w-2 h-2 rounded-sm" style={{ background: CLASS_COLOR[cls] }}></div>
                                    <span className="text-[9px] uppercase tracking-wide text-white/50">{cls}</span>
                                </div>
                            ))}
                        </div>
                        <div className="text-[9px] text-white/25 text-center italic">Hover to see quantity vs threat per enemy</div>
                    </div>

                    {/* ── HOVER: quantity vs threat scatter ── */}
                    <div className="absolute inset-0"
                        style={{ opacity: showScatter ? 1 : 0, transition: 'opacity 0.35s ease', pointerEvents: showScatter ? 'auto' : 'none' }}>
                        {/* padded plot container: leaves room for axis labels inside the canvas */}
                        <div className="absolute inset-0 pt-2 pb-8 pl-12 pr-4">
                            <div className="w-full h-full border-l border-b border-white/20 relative">

                                {/* Y (threat) tick labels — inside container, left of the axis */}
                                {thrTicks.map((v, i) => (
                                    <span key={`yt-${i}`} className="absolute text-[8px] font-mono text-white/35"
                                        style={{ bottom: `${yAt(v)}%`, right: '100%', marginRight: '4px', transform: 'translateY(50%)', whiteSpace: 'nowrap' }}>{v.toFixed(1).replace('.0', '')}</span>
                                ))}
                                {/* X (quantity) tick labels — at the bottom, below the axis, increments of 5 */}
                                {qtyTicks.map((v, i) => (
                                    <span key={`xt-${i}`} className="absolute -bottom-5 text-[8px] font-mono text-white/35 -translate-x-1/2"
                                        style={{ left: `${xAt(v)}%` }}>{v}</span>
                                ))}
                                {/* axis titles */}
                                <span className="absolute top-1/2 -rotate-90 text-[8px] uppercase tracking-widest text-white/40 whitespace-nowrap" style={{ right: "100%", marginRight: "18px", transform: "translateY(-50%) rotate(-90deg)" }}>Threat</span>
                                <span className="absolute left-1/2 -bottom-8 -translate-x-1/2 text-[8px] uppercase tracking-widest text-white/40">Quantity</span>

                                <svg width="100%" height="100%" className="overflow-visible absolute inset-0" viewBox="0 0 100 100" preserveAspectRatio="none">
                                    {/* 1.0x boundary line (qty*threat = mean combined) */}
                                    {boundaryPath && <path d={boundaryPath} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.5" strokeDasharray="2 1.5" vectorEffect="non-scaling-stroke" />}
                                </svg>

                                {/* boundary labels (above/below influence) */}
                                {boundaryPath && (
                                    <>
                                        <span className="absolute top-1 right-1 text-[7px] uppercase tracking-wider text-white/30">above 1.0x</span>
                                        <span className="absolute bottom-1 left-1 text-[7px] uppercase tracking-wider text-white/30">below 1.0x</span>
                                    </>
                                )}

                                {/* dots (HTML for tooltip support) */}
                                {enemies.map((e) => (
                                    <div key={e.key}
                                        className="absolute rounded-full cursor-pointer"
                                        style={{
                                            left: `${xAt(e.qty)}%`, bottom: `${yAt(e.threat)}%`,
                                            width: `${rAt(e.norm) * 2}px`, height: `${rAt(e.norm) * 2}px`,
                                            transform: 'translate(-50%, 50%)',
                                            background: `${CLASS_COLOR[e.cls] || '#9ca3af'}${hoverEnemy === e.key ? 'ff' : '99'}`,
                                            border: hoverEnemy === e.key ? '1px solid #fff' : '1px solid transparent',
                                            transition: 'width 0.15s, height 0.15s'
                                        }}
                                        onMouseEnter={() => setHoverEnemy(e.key)}
                                        onMouseLeave={() => setHoverEnemy(null)}
                                        data-tooltip-html={`<div style="width:140px;margin:-8px;padding:4px;font-family:'Inter',sans-serif">
                                            <div style="font-size:11px;font-weight:800;color:#fff;text-transform:uppercase;margin-bottom:3px">${e.name}</div>
                                            <div style="font-size:9px;color:#9ca3af;line-height:1.6">
                                                <div style="display:flex;justify-content:space-between"><span>Quantity</span><span style="color:#e5e7eb">${e.qty.toFixed(1)}</span></div>
                                                <div style="display:flex;justify-content:space-between"><span>Threat</span><span style="color:#e5e7eb">${e.threat.toFixed(1)}</span></div>
                                                <div style="display:flex;justify-content:space-between"><span>Weight</span><span style="color:${CLASS_COLOR[e.cls] || '#e5e7eb'}">${e.norm.toFixed(2)}x</span></div>
                                            </div>
                                        </div>`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>

                </div>
            )}
        </div>
    );
};