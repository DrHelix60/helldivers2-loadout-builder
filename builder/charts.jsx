/**
 * charts.jsx
 * Main visual analytics module shell.
 * Updated: Stripped Prism orchestration (now hoisted to calc_engine).
 * Exports ChartsView (Face 1) and ExtendedChartsView (Face 2).
 */

window.ChartsView = React.memo(({ loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction, isMobile }) => {
    const metrics = React.useMemo(() => window.CalcEngine.getMetrics(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction), [loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction]);
    
    if (!metrics) return <div className="h-full flex items-center justify-center text-white/5 italic text-xs uppercase tracking-[0.4em] bg-black">Select Scenario...</div>;

    return (
        <div className="w-full h-full bg-[#222] overflow-hidden">
            <div className="w-full h-full grid grid-cols-1 xl:grid-cols-3 grid-rows-2 gap-[2px] min-h-0 min-w-0">
                
                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.PerformanceMetricsChart && <window.PerformanceMetricsChart metrics={metrics} loadout={loadout} isMobile={isMobile} />}
                </div>
                
                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.PowerMetricsChart && <window.PowerMetricsChart metrics={metrics} />}
                </div>

                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.ThresholdsChart && <window.ThresholdsChart loadout={loadout} enemyCases={enemyCases} selectedCaseName={selectedCaseName} enemyMap={enemyMap} dbData={dbData} faction={faction} />}
                </div>

                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.VolatilityChart && <window.VolatilityChart metrics={metrics} />}
                </div>

                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.RangeChart && <window.RangeChart loadout={loadout} dbData={dbData} />}
                </div>

                <div className="col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0">
                    {window.TempoChart && <window.TempoChart metrics={metrics} loadout={loadout} dbData={dbData} />}
                </div>

            </div>
        </div>
    );
});

window.ExtendedChartsView = React.memo(({ loadout, dbData, faction, selectedCaseName, isMobile }) => {
    // Face 2: Extended Analytics & Expansion Slots
    return (
        <div className="w-full h-full bg-[#222] overflow-hidden">
            <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-[2px] min-h-0 min-w-0">
                
                {/* Expansion Slot A (Top Left): Demolition Chart */}
                <div className="bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0">
                    {window.DemolitionChart ? (
                        <window.DemolitionChart loadout={loadout} dbData={dbData} faction={faction} />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-4">
                            <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">Expansion Slot A</span>
                            <i className="fas fa-bomb text-white/5 text-4xl mt-3"></i>
                        </div>
                    )}
                </div>

                {/* Expansion Slot B (Top Right): Sustain Chart */}
                <div className="bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0">
                    {window.SustainChart ? (
                        <window.SustainChart loadout={loadout} dbData={dbData} faction={faction} />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-4">
                            <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">Expansion Slot B</span>
                            <i className="fas fa-microscope text-white/5 text-4xl mt-3"></i>
                        </div>
                    )}
                </div>

                {/* Expansion Slot C (Bottom Left): Field Stats Chart */}
                <div className="bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0">
                    {window.FieldStatsChart ? (
                        <window.FieldStatsChart loadout={loadout} dbData={dbData} faction={faction} selectedCaseName={selectedCaseName} isMobile={isMobile} />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-4">
                            <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">Expansion Slot C</span>
                            <i className="fas fa-chart-area text-white/5 text-4xl mt-3"></i>
                        </div>
                    )}
                </div>

                {/* Expansion Slot D (Bottom Right): Enemy Weights Chart */}
                <div className="bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0">
                    {window.EnemyWeightsChart ? (
                        <window.EnemyWeightsChart loadout={loadout} dbData={dbData} faction={faction} selectedCaseName={selectedCaseName} isMobile={isMobile} />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-4">
                            <span className="text-[10px] uppercase tracking-widest text-white/40 font-black">Expansion Slot D</span>
                            <i className="fas fa-chart-area text-white/5 text-4xl mt-3"></i>
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
});