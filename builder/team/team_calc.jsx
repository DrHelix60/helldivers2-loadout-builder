/**
 * team_calc.jsx
 * Shared aggregation logic.
 * Fixes: Added mathematical calculation for Recommended Team Firepower thresholds.
 */

window.calculateTeamStats = (teamLoadouts, calculatorData, currentFaction, currentCase) => {
    let teamFirepower = 0;
    let teamSupport = 0;
    let teamPower = 0;
    
    const summedMetrics = Array(7).fill(0);
    const contributionData = [];
    const combinedDatasets = [];
    const individualMetrics = [null, null, null, null];
    
    const chartColors = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];

    teamLoadouts.forEach((loadout, i) => {
        if (!loadout) return;

        const loadoutMap = {};
        loadout.items.forEach(item => {
            let key = item.type || 'unknown';
            if (key === 'stratagem') key = 'strat' + (Object.keys(loadoutMap).filter(k => k.startsWith('strat')).length + 1);
            while (loadoutMap[key]) { key = key + '_next'; }
            
            loadoutMap[key] = {
                ...item,
                item: item.item || item.name || "Unknown Item"
            };
        });

        const results = window.calculateLoadoutStats(
            loadoutMap, 
            calculatorData, 
            currentFaction, 
            currentCase
        );

        const metrics = results.chartTotals ? results.chartTotals.mainChartData : results.chartStats?.mainStats || Array(7).fill(0);
        individualMetrics[i] = metrics;

        contributionData.push({
            name: loadout.name,
            color: chartColors[i],
            light: metrics[0],
            medium: metrics[1],
            heavy: metrics[2],
            survival: metrics[3],
            team: metrics[4], // Consistent "TEAM" name
            crowdControl: metrics[5],
            tactical: metrics[6]
        });

        combinedDatasets.push({
            label: loadout.name,
            data: metrics,
            borderColor: chartColors[i],
            backgroundColor: `${chartColors[i]}22`,
            borderWidth: 2
        });

        metrics.forEach((v, idx) => {
            summedMetrics[idx] += (v || 0);
        });
        
        const breakdown = results.tooltipDetails ? results.tooltipDetails.powerBreakdown : null;
        if (breakdown) {
            teamFirepower += (breakdown.firepower?.total || 0);
            teamSupport += (breakdown.support?.total || 0);
            teamPower += (breakdown.total || 0);
        } else if (results.chartStats && results.chartStats.powerStats) {
            teamFirepower += (results.chartStats.powerStats[0] || 0);
            teamSupport += (results.chartStats.powerStats[1] || 0);
            teamPower += (results.chartStats.powerStats[2] || 0);
        }
    });

    return {
        teamFirepower,
        teamSupport,
        teamPower,
        summedMetrics,
        contributionData,
        combinedDatasets,
        individualMetrics
    };
};

/**
 * Calculates Team-Wide Firepower Thresholds
 * Pulls the scenario baseline requirements from calc.jsx and multiplies by squad size (4).
 */
window.calculateTeamThresholds = (enemyCases, selectedCaseName, enemyMap) => {
    if (!window.CalcEngine || !window.CalcEngine.getScenarioBaselines) return null;
    const baselines = window.CalcEngine.getScenarioBaselines(enemyCases, selectedCaseName, enemyMap);
    if (!baselines || !baselines.allocations || !baselines.multipliers) return null;

    const teamThresholds = { Light: {}, Medium: {}, Heavy: {} };
    ['Light', 'Medium', 'Heavy'].forEach(cls => {
        const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
        const safe = min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5);
        
        teamThresholds[cls] = {
            min: min * 4,
            safe: safe * 4
        };
    });
    
    return teamThresholds;
};