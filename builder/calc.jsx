/**
 * calc.jsx
 * Pure mathematical logic engine for the tool.
 * Updated: Removed the generic class 'weighted_average' fallback mechanism.
 * Refactored and DRY'd up the core scenario extraction logic to vastly improve readability and performance.
 */

// ============================================================================
// 1. CONFIGURATION
// ============================================================================
window.CalcConfig = {
    CLASS_MAP: { light: 'Light', medium: 'Medium', heavy: 'Heavy' },
    CLASSES: ['Light', 'Medium', 'Heavy'],
    SAFETY_FACTOR_VAL: 1.5
};

window.CalcEngine = {
    
    // ============================================================================
    // 2. ITEM MODIFIER & SUPPORT HELPERS
    // ============================================================================

    calculateTactical: (item, objectiveFactors) => {
        if (!objectiveFactors) return window.T.const(0, "Tactical (Obj Weighted)", [], "No objective factors found");
        
        let tact = 0, maxFactionTactical = 0;
        const steps = [];
        
        Object.values(objectiveFactors).forEach(obj => {
            const normFactor = parseFloat(obj.normalised_factor) || 0;
            const itemScore = parseFloat(item[obj.objective_group]) || 0;
            maxFactionTactical += normFactor * 5.0;

            if (itemScore > 0) {
                const val = normFactor * itemScore;
                tact += val;
                steps.push({
                    name: obj.objective_group.replace(/_/g, ' '),
                    val: val,
                    audit: {
                        label: `${obj.objective_group.replace(/_/g, ' ')} Factor`,
                        steps: [ { name: "Normalised Weight", val: normFactor }, { name: "Item Base Score", val: itemScore } ],
                        formula: `${normFactor.toFixed(2)} * ${itemScore.toFixed(2)}`
                    }
                });
            }
        });

        if (maxFactionTactical > 0) {
            const scaledTact = (tact / maxFactionTactical) * 5.0;
            return window.T.const(scaledTact, "Tactical (Normalised)", [
                { name: "Raw Tactical Sum", val: tact, audit: { label: "Raw Sum", steps, formula: "Sum of (Item Obj Score * Obj Norm Factor)" } },
                { name: "Faction Max Potential", val: maxFactionTactical }
            ], `(${tact.toFixed(2)} / ${maxFactionTactical.toFixed(2)}) * 5.0`);
        }
        return window.T.const(tact, "Tactical (Obj Weighted)", steps, "Sum of (Item Obj Score * Obj Norm Factor)");
    },

    calculateReloadModifier: (item, reloadSpeedMult, dbData) => {
        const _nm = item.item || '';
        const _stat = (k) => { let v = parseFloat(item[k]); if (!isNaN(v)) return v; return parseFloat(window.ConditionEngine && window.ConditionEngine.getDbStat(_nm, dbData, k)); };
        let mag_size = _stat('mag_size'), rpm = _stat('rpm'), reload = _stat('reload');
        if (isNaN(mag_size) || isNaN(rpm) || isNaN(reload)) return window.T.const(1.0, `Reload Mod (Missing DB)`, [], "Missing database entries");
        if (rpm <= 0 || reloadSpeedMult === 1.0) return window.T.const(1.0, "Reload Mod", [], "No Active Reload Buffs or 0 RPM");

        let new_reload = reload / reloadSpeedMult;
        let magEmptyTime = mag_size / (rpm / 60);
        let oldCycleTime = magEmptyTime + reload;
        let newCycleTime = magEmptyTime + new_reload;
        
        return window.T.const(oldCycleTime / newCycleTime, "Reload Modifier", [], `Old Cycle [${oldCycleTime.toFixed(2)}s] / New Cycle [${newCycleTime.toFixed(2)}s]`);
    },

    calculateSupportStats: (item, conditions, tactObj, totalModifierObj) => {
        let finalTactObj = conditions.flags.tacticalMobility ? window.T.multiply(tactObj, window.T.const(1.2, "Mobility Synergy", []), "Tactical Mobility") : tactObj;

        const extraRaw = {
            survival: window.T.multiply(window.T.raw(parseFloat(item.survival) || 0, `${item.item} Base Survival`), window.T.const(1.5, "Surv Mod", []), `Modded Survival`),
            utility: window.T.multiply(window.T.raw(parseFloat(item.utility) || 0, `${item.item} Base Utility`), window.T.const(0.6, "Util Mod", []), `Modded Utility`),
            control: window.T.multiply(window.T.raw(parseFloat(item.control) || 0, `${item.item} Base Control`), window.T.const(0.9, "Ctrl Mod", []), `Modded Control`),
            tactical: window.T.multiply(finalTactObj, window.T.const(1.0, "Tact Mod", []), `Modded Tactical`)
        };

        const extraFactored = {
            survival: window.T.multiply(extraRaw.survival, totalModifierObj, `Factored Survival`),
            utility: window.T.multiply(extraRaw.utility, totalModifierObj, `Factored Utility`),
            control: window.T.multiply(extraRaw.control, totalModifierObj, `Factored Control`),
            tactical: window.T.multiply(extraRaw.tactical, totalModifierObj, `Factored Tactical`)
        };

        return { extraRaw, extraFactored };
    },

    calculateItemModifiers: (item, dbData, conditions) => {
        let lu = parseFloat(item.limited_use) || 1.0;
        let ae = parseFloat(item.ammo_economy) || 1.0;
        let hn = parseFloat(item.handling) || 1.0;
        
        const sustainFactorObj = window.T.const(lu * ae * hn, "Sustain Multiplier", [], `LU[${lu.toFixed(2)}] * AE[${ae.toFixed(2)}] * HN[${hn.toFixed(2)}]`);

        let reloadSpeedMult = 1.0, conditionsModifierObj = window.T.const(1.0, "Conditions Multiplier", []);
        let classModifiersObj = { Light: window.T.const(1.0, "Light Mods", []), Medium: window.T.const(1.0, "Medium Mods", []), Heavy: window.T.const(1.0, "Heavy Mods", []) };

        if (window.ConditionEngine && window.ConditionEngine.calculateItemConditionModifiers) {
            const conditionMods = window.ConditionEngine.calculateItemConditionModifiers(item, dbData, conditions.flags, hn);
            reloadSpeedMult = conditionMods.reloadSpeedMult;
            conditionsModifierObj = conditionMods.conditionsModifierObj;
            classModifiersObj = conditionMods.classModifiersObj;
        }

        const reloadModifierObj = window.CalcEngine.calculateReloadModifier(item, reloadSpeedMult, dbData);
        const totalModifierObj = window.T.multiply(window.T.multiply(sustainFactorObj, reloadModifierObj, "Sustain x Reload"), conditionsModifierObj, "Total Modifier");

        return { lu, ae, hn, sustainFactorObj, reloadModifierObj, conditionsModifierObj, classModifiersObj, totalModifierObj };
    },


    // ============================================================================
    // 3. CENTRAL SCENARIO DATA EXTRACTOR (DRY OPTIMIZATION)
    // ============================================================================

    _getScenarioData: (enemyCases, selectedCaseName, enemyMap) => {
        const caseRows = (enemyCases || []).filter(r => r.case_name === selectedCaseName);
        if (caseRows.length === 0) return null;
        
        const enabledRow = caseRows.find(r => r.factor === 'is_enabled');
        const combRow = caseRows.find(r => r.factor === 'combined_qtf');
        
        const validEnemies = [];
        const scenarioQtf = { Light: 0, Medium: 0, Heavy: 0 };
        let totalQtfVal = 0;

        Object.keys(caseRows[0]).forEach(key => {
            if (['id', 'case_name', 'factor'].includes(key) || (enabledRow && enabledRow[key] == 0)) return;
            const cls = window.CalcConfig.CLASS_MAP[enemyMap?.[key]?.toLowerCase()];
            if (!cls) return;

            const name = key.replace(/_/g, ' ');
            const mass = parseFloat(combRow?.[key] || 0);
            const weightObj = window.T.engine(caseRows, key, { sources: { qty: 'quantity_factor', threat: 'threat_factor', combined: 'combined_qtf', normalisedWeight: 'normalised_combined_qtf' } }).normalisedWeight;

            validEnemies.push({ key, name, cls, mass, weightObj });
            totalQtfVal += weightObj.val;
            scenarioQtf[cls] += weightObj.val;
        });

        return { validEnemies, totalQtfVal, scenarioQtf };
    },


    // ============================================================================
    // 4. UI VIEWS & RAW DATA GRIDS
    // ============================================================================

    getEnemyWeights: (enemyCases, selectedCaseName) => {
        const caseRows = (enemyCases || []).filter(r => r.case_name === selectedCaseName);
        if (caseRows.length === 0) return null;

        const enemies = Object.keys(caseRows[0]).filter(k => !['id', 'case_name', 'factor'].includes(k));
        const sortedRows = [...caseRows].sort((a, b) => ['quantity_factor', 'threat_factor', 'combined_qtf', 'normalised_combined_qtf', 'is_enabled'].indexOf(a.factor) - ['quantity_factor', 'threat_factor', 'combined_qtf', 'normalised_combined_qtf', 'is_enabled'].indexOf(b.factor));
        
        const formattedFactors = {};
        sortedRows.forEach(row => { formattedFactors[row.factor] = row.factor.replace(/_/g, ' '); });

        const enemyResults = {};
        enemies.forEach(enemy => {
            const results = window.T.engine(caseRows, enemy, { sources: { quantity_factor: 'quantity_factor', threat_factor: 'threat_factor', combined_qtf: 'combined_qtf', normalised_combined_qtf: 'normalised_combined_qtf' } });
            enemyResults[enemy] = { ...results, is_enabled: window.T.raw(parseFloat(caseRows.find(r => r.factor === 'is_enabled')?.[enemy] || 0), "Is Enabled") };
        });

        return { enemies, formattedEnemies: enemies.map(e => e.replace(/_/g, ' ')), sortedRows, formattedFactors, enemyResults };
    },

    getFactionWeights: (enemyCases, enemyMap, selectedCaseName) => {
        const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
        if (!scenario) return null;

        const classComponents = { Light: [], Medium: [], Heavy: [] };
        
        scenario.validEnemies.forEach(({ name, cls, weightObj }) => {
            const traceableEnemy = window.T.const(weightObj.val, `Normalised QTF: ${name}`, [], "Source: enemy_cases table");
            traceableEnemy.enemyName = name;
            classComponents[cls].push(traceableEnemy);
        });

        const maxFp = window.T.const(15.00, "Total Loadout Firepower", [], "Fixed baseline: 3 FP per slot * 5 slots");
        const sums = {}, ratios = {}, maxes = {};
        
        window.CalcConfig.CLASSES.forEach(cls => sums[cls] = window.T.sum(classComponents[cls], `Total ${cls} QTF`, window.T.buildFormula(classComponents[cls], `Total ${cls} QTF`)));
        const totalQtf = window.T.sum([sums.Light, sums.Medium, sums.Heavy], "Total Scenario QTF", window.CalcConfig.CLASSES.map(cls => `${cls} [${sums[cls].val.toFixed(2)}]`).join(' + '));

        window.CalcConfig.CLASSES.forEach(cls => {
            ratios[cls] = window.T.divide(sums[cls], totalQtf, `${cls} Class Ratio`);
            maxes[cls] = window.T.multiply(ratios[cls], maxFp, `Max ${cls} Contribution`);
        });

        return { activeEnemyCount: scenario.validEnemies.length, Total: totalQtf, MaxFp: maxFp, sums, ratios, maxes };
    },

    getWeightedItems: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
        const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
        if (!scenario || scenario.validEnemies.length === 0) return null;

        const { validEnemies } = scenario;
        const activeItems = Object.values(loadout).filter(Boolean);
        const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : { flags: {} };

        const itemRows = activeItems.map(item => {
            const interactions = {}, factoredInteractions = {};
            const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
            const { lu, ae, hn, classModifiersObj, totalModifierObj } = mods;
            let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
            const { extraRaw, extraFactored } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, totalModifierObj);

            validEnemies.forEach(({ key, name, weightObj, cls }) => {
                const baseScoreVal = parseFloat(item[key]) || 0; // STRICT: No fallback
                interactions[key] = window.T.multiply(window.T.raw(baseScoreVal, `${item.item} vs ${name}`), weightObj, "Weighted Interaction");
                
                let factored = window.T.multiply(interactions[key], totalModifierObj, "Factored Weighted Score");
                if (classModifiersObj[cls] && classModifiersObj[cls].val !== 1.0) {
                    factored = window.T.multiply(factored, classModifiersObj[cls], "Class-Specific Factored Score");
                }
                factoredInteractions[key] = factored;
            });
            
            return { item, lu, ae, hn, totalModifierObj, interactions, factoredInteractions, extraRaw, extraFactored };
        });

        return { 
            validEnemies: validEnemies.map(e => e.key), 
            formattedEnemies: validEnemies.map(e => e.name), 
            enemyMasses: Object.fromEntries(validEnemies.map(e => [e.key, e.mass.toFixed(1)])), 
            itemRows 
        };
    },

    // ============================================================================
    // 5. CORE AGGREGATES & METRICS ENGINE
    // ============================================================================

    getWeightedAggregates: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
        const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
        if (!scenario || scenario.validEnemies.length === 0) return null;

        const { validEnemies, totalQtfVal, scenarioQtf } = scenario;
        const activeEnemyCount = validEnemies.length;
        const maxTotalFpVal = activeEnemyCount * 5.0;

        const scaleTo15Obj = window.T.const(maxTotalFpVal > 0 ? 15.0 / maxTotalFpVal : 0, "Scale Factor (15)", [], `15.0 / Max FP [${maxTotalFpVal.toFixed(1)}]`);
        const scaleTo1Obj = window.T.const(maxTotalFpVal > 0 ? 1.0 / maxTotalFpVal : 0, "Scale Factor (1.0)", [], `1.0 / Max FP [${maxTotalFpVal.toFixed(1)}]`);
        
        const maxClassFpObj = {}, maxClassFpVal = {};
        window.CalcConfig.CLASSES.forEach(cls => {
            maxClassFpVal[cls] = totalQtfVal > 0 ? (scenarioQtf[cls] / totalQtfVal) * 15.0 : 0;
            maxClassFpObj[cls] = window.T.const(maxClassFpVal[cls], `Max ${cls} FP`, [], `(${scenarioQtf[cls].toFixed(2)} / ${totalQtfVal.toFixed(2)}) * 15.0`);
        });

        const activeItems = Object.values(loadout).filter(Boolean);
        const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : { flags: {} };

        const itemRows = activeItems.map(item => {
            const classComponents = { Light: [], Medium: [], Heavy: [] };
            const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
            const { lu, ae, hn, classModifiersObj, totalModifierObj } = mods;
            let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
            const { extraFactored } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, totalModifierObj);

            validEnemies.forEach(({ key, name, cls, weightObj }) => {
                const baseScoreVal = parseFloat(item[key]) || 0; // STRICT: No fallback
                const factoredFp = (baseScoreVal * weightObj.val) * totalModifierObj.val * (classModifiersObj[cls]?.val || 1.0);

                let auditText = `(Base [${baseScoreVal.toFixed(2)}] * QTF [${weightObj.val.toFixed(2)}]) * Total Mod [${totalModifierObj.val.toFixed(3)}]`;
                if (classModifiersObj[cls]?.val !== 1.0) auditText += ` * Class Mod [${classModifiersObj[cls].val.toFixed(2)}]`;

                const enemyFpObj = window.T.const(factoredFp, `Factored FP vs ${name}`, [], auditText);
                enemyFpObj.enemyName = name;
                classComponents[cls].push(enemyFpObj);
            });

            const sums = {}, contribs = {}, ratios = {}, inClass = {};
            window.CalcConfig.CLASSES.forEach(cls => {
                sums[cls] = window.T.sum(classComponents[cls], `Total Factored ${cls} FP`, window.T.buildFormula(classComponents[cls], `Total ${cls} FP`));
                contribs[cls] = window.T.multiply(sums[cls], scaleTo15Obj, `Converted ${cls} Contribution`);
                ratios[cls] = window.T.multiply(sums[cls], scaleTo1Obj, `Converted ${cls} Ratio`);
                inClass[cls] = window.T.divide(contribs[cls], maxClassFpObj[cls], `${cls} Class Ratio`);
            });
            
            return { item, lu, ae, hn, sums, contribs, ratios, inClass, extraFactored };
        });

        const extraTotals = {
            survival: window.T.sum(itemRows.map(r => r.extraFactored.survival), "Total Factored Survival"),
            utility: window.T.sum(itemRows.map(r => r.extraFactored.utility), "Total Factored Utility"),
            control: window.T.sum(itemRows.map(r => r.extraFactored.control), "Total Factored Control"),
            tactical: window.T.sum(itemRows.map(r => r.extraFactored.tactical), "Total Factored Tactical"),
        };

        if (window.ConditionEngine?.calculateLoadoutElementalBonus) {
            let eBonus = window.ConditionEngine.calculateLoadoutElementalBonus(activeItems, dbData, conditions.flags);
            if (eBonus > 0) extraTotals.survival = window.T.sum([extraTotals.survival, window.T.const(eBonus, "Elemental Survival Bonus", [])], "Total Survival", "Sum + Elemental Bonus");
        }

        return { activeEnemyCount, maxTotalFpVal, scaleTo15Val: scaleTo15Obj.val, scaleTo1Val: scaleTo1Obj.val, maxClassFpVal, itemRows, extraTotals };
    },

    getMetrics: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
        const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
        if (!scenario || scenario.validEnemies.length === 0) return null;

        const { validEnemies, scenarioQtf, totalQtfVal } = scenario;
        const activeItems = Object.values(loadout).filter(Boolean);
        const totalDropdowns = Object.keys(loadout).length;
        if (activeItems.length === 0) return null;

        const scaleTo15Obj = window.T.const(15.0 / (validEnemies.length * 5.0), "Scale Factor (15)", []);
        const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : { flags: {} };

        // Pre-map item modifier data
        const extraFactoredItems = activeItems.map(item => {
            const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
            let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
            const { extraFactored } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, mods.totalModifierObj);

            let tempo = parseFloat(item.tempo) || 0;

            return {
                item, totalModifierObj: mods.totalModifierObj, classModifiersObj: mods.classModifiersObj,
                sustainFactorObj: mods.sustainFactorObj, reloadModifierObj: mods.reloadModifierObj, conditionsModifierObj: mods.conditionsModifierObj,
                lu: mods.lu, ae: mods.ae, hn: mods.hn,
                ...extraFactored,
                surge_power: parseFloat(item.surge_power) || 0, danger: parseFloat(item.danger) || 0,
                short_range: parseFloat(item.short_range) || 0, medium_range: parseFloat(item.medium_range) || 0,
                long_range: parseFloat(item.long_range) || 0, tempo
            };
        });

        // 1. CALCULATE FACTORED FIREPOWER METRICS
        const classTotals = {}, firepowerBreakdown = {}, firepowerDetail = {};
        window.CalcConfig.CLASSES.forEach(cls => {
            const classEnemies = validEnemies.filter(e => e.cls === cls);
            
            const itemContribs = extraFactoredItems.map(fItem => {
                const enemyDetail = [];
                const enemyFpObjs = classEnemies.map(({ key, name, weightObj, mass }) => {
                    const base = parseFloat(fItem.item[key]) || 0; // STRICT: No fallback
                    let factoredObj = window.T.multiply(window.T.const(base * weightObj.val, `Raw FP x QTF`, []), fItem.totalModifierObj, `Factored Enemy Interaction`);
                    if (fItem.classModifiersObj[cls] && fItem.classModifiersObj[cls].val !== 1.0) factoredObj = window.T.multiply(factoredObj, fItem.classModifiersObj[cls], `Class Factored`);
                    factoredObj.labelName = name;
                    // capture EVERY enemy (including base 0) for the chart tooltip
                    enemyDetail.push({ enemy: name, base: base, weight: weightObj.val, combined: (mass!=null?mass:null), rawFp: base * weightObj.val, factored: factoredObj.val });
                    return factoredObj;
                });
                
                const contribObj = window.T.multiply(window.T.sum(enemyFpObjs, `Sum`, window.T.buildFormula(enemyFpObjs, `Sum`)), scaleTo15Obj, `Item Contribution`);
                if (!firepowerBreakdown[fItem.item.item]) firepowerBreakdown[fItem.item.item] = {};
                firepowerBreakdown[fItem.item.item][cls] = contribObj.val;
                // full per-item per-class derivation for the tooltip
                if (!firepowerDetail[fItem.item.item]) firepowerDetail[fItem.item.item] = {};
                const m = fItem;
                firepowerDetail[fItem.item.item][cls] = {
                    kind: 'firepower',
                    result: contribObj.val,
                    scale: scaleTo15Obj.val,
                    maxFp: validEnemies.length * 5.0,
                    enemyCount: validEnemies.length,
                    maxClassFp: (totalQtfVal > 0 ? (scenarioQtf[cls] / totalQtfVal) * 15.0 : 0),
                    maxWeightedSum: enemyDetail.reduce((a,e)=>a + 5.0 * e.weight, 0),   // same set/weights as rawWeightedSum (guarantees 100% when all base=5)
                    rawSum: enemyDetail.reduce((a,e)=>a+e.factored,0),          // sum AFTER item mods (per-enemy factored)
                    rawWeightedSum: enemyDetail.reduce((a,e)=>a+e.rawFp,0),        // sum BEFORE item mods (base × weight)
                    totalMod: (m.totalModifierObj && m.totalModifierObj.val) != null ? m.totalModifierObj.val : 1,
                    sustain: (m.sustainFactorObj && m.sustainFactorObj.val) != null ? m.sustainFactorObj.val : 1,
                    lu: (m.lu!=null?m.lu:1), ae: (m.ae!=null?m.ae:1), hn: (m.hn!=null?m.hn:1),
                    reload:  (m.reloadModifierObj && m.reloadModifierObj.val) != null ? m.reloadModifierObj.val : 1,
                    conditions: (m.conditionsModifierObj && m.conditionsModifierObj.val) != null ? m.conditionsModifierObj.val : 1,
                    classMod: (m.classModifiersObj && m.classModifiersObj[cls] && m.classModifiersObj[cls].val) != null ? m.classModifiersObj[cls].val : 1,
                    enemies: enemyDetail,
                };
                return contribObj;
            });
            classTotals[cls] = window.T.sum(itemContribs, `Total ${cls}`, window.T.buildFormula(itemContribs, `Total`));
        });

        const rawTotalFirepower = window.T.sum(window.CalcConfig.CLASSES.map(c => classTotals[c]), "Raw Total Firepower", `Class sums`);

        // PENALTY CALCULATION
        const baselines = window.CalcEngine.getScenarioBaselines(enemyCases, selectedCaseName, enemyMap);
        let avgPenaltyObj = window.T.const(1.0, "Average Penalty", []);
        
        const classInterp = {};
        if (baselines) {
            const penObjs = [];
            window.CalcConfig.CLASSES.forEach(cls => {
                const stats = window.CalcEngine.getDoughnutStats(classTotals[cls], baselines.multipliers[cls], baselines.allocations[cls]);
                if (stats) {
                    // Only classes actually present in the scenario count toward the averaged
                    // penalty — an absent class (min 0) carries no threat and must not drag it down.
                    if (stats.present) penObjs.push(stats.penaltyObj);
                    const value = stats.valueObj.val, min = stats.lowerTargetObj.val;
                    const safe = min * 1.25;   // match thresholds_chart.jsx (1.25x buffer), NOT getDoughnutStats' SAFETY_FACTOR
                    classInterp[cls] = {
                        value, min, safe, present: stats.present,
                        status: value >= safe ? 'safe' : (value >= min ? 'min' : 'below'),
                        vsMinPct: min > 0 ? (value / min) * 100 : (value > 0 ? 100 : 0),
                    };
                }
            });
            if (penObjs.length > 0) avgPenaltyObj = window.T.divide(window.T.sum(penObjs, "Sum of Penalties", "Present-class pens"), window.T.const(penObjs.length, "Divisor", []), "Average Class Penalty");
        }

        const totalFirepower = window.T.multiply(rawTotalFirepower, avgPenaltyObj, "Factored Total Firepower");

        // 2. AGGREGATE SUPPORT METRICS
        const extraTotals = {
            survival: window.T.sum(extraFactoredItems.map(r => r.survival), "Total Survival", "Sum of Factored Survival"),
            utility: window.T.sum(extraFactoredItems.map(r => r.utility), "Total Utility", "Sum of Factored Utility"),
            control: window.T.sum(extraFactoredItems.map(r => r.control), "Total Control", "Sum of Factored Control"),
            tactical: window.T.sum(extraFactoredItems.map(r => r.tactical), "Total Tactical", "Sum of Factored Tactical"),
        };

        if (window.ConditionEngine?.calculateLoadoutElementalBonus) {
            let eBonus = window.ConditionEngine.calculateLoadoutElementalBonus(activeItems, dbData, conditions.flags);
            if (eBonus > 0) extraTotals.survival = window.T.sum([extraTotals.survival, window.T.const(eBonus, "Elemental Survival Bonus", [])], "Total Survival", "Sum + Elemental Bonus");
        }

        const totalSupport = window.T.sum([extraTotals.survival, extraTotals.utility, extraTotals.control, extraTotals.tactical], "Total Support", "Survival + Utility + Control + Tactical");
        const totalPower = window.T.sum([totalFirepower, totalSupport], "Total Power", "Total Firepower + Total Support");

        // 3. AGGREGATE PLAYSTYLE METRICS
        const maxPlaystyleScore = totalDropdowns * 5;
        const playstyle = {};
        ['surge_power', 'danger', 'short_range', 'medium_range', 'long_range', 'tempo'].forEach(key => {
            playstyle[key] = { total: extraFactoredItems.reduce((acc, f) => acc + f[key], 0) };
            playstyle[key].pct = maxPlaystyleScore > 0 ? (playstyle[key].total / maxPlaystyleScore) * 100 : 0;
        });

        // 4. MAP INDIVIDUAL ITEM BREAKDOWNS (Exported for Charts)
        const itemBreakdown = extraFactoredItems.map(fItem => ({
            name: fItem.item.item,
            slot: Object.keys(loadout).find(k => loadout[k]?.item === fItem.item.item),
            Light: firepowerBreakdown[fItem.item.item]?.Light || 0, Medium: firepowerBreakdown[fItem.item.item]?.Medium || 0, Heavy: firepowerBreakdown[fItem.item.item]?.Heavy || 0,
            survival: fItem.survival.val, utility: fItem.utility.val, control: fItem.control.val, tactical: fItem.tactical.val,
            detail: (() => {
                const fp = firepowerDetail[fItem.item.item] || {};
                const it = fItem.item;
                const totalMod = (fItem.totalModifierObj && fItem.totalModifierObj.val) != null ? fItem.totalModifierObj.val : 1;
                const modBase = { survival:1.5, utility:0.6, control:0.9, tactical:1.0 };
                ['survival','utility','control','tactical'].forEach(k => {
                    let tacticalDetail = null;
                    if (k === 'tactical') {
                        const of = dbData && dbData.objective_factors ? dbData.objective_factors : {};
                        const objs = []; let rawSum = 0, maxPot = 0;
                        Object.values(of).forEach(o => {
                            const nf = parseFloat(o.normalised_factor) || 0;
                            const sc = parseFloat(it[o.objective_group]) || 0;
                            maxPot += nf * 5.0;
                            rawSum += nf * sc;
                            objs.push({ objective: o.objective_group.replace(/_/g,' '), weight: nf, score: sc, weighted: nf * sc });   // include ALL objectives, even 0-score
                        });
                        tacticalDetail = { objs, rawSum, maxPot, scaled: maxPot > 0 ? (rawSum / maxPot) * 5.0 : rawSum };
                    }
                    const rawBase = parseFloat(it[k]) || 0;
                    fp[k] = {
                        kind: k === 'tactical' ? 'tactical' : 'extra', metric:k,
                        base: rawBase, metricMod: modBase[k], tactical: tacticalDetail,
                        totalMod, sustain:(fItem.sustainFactorObj&&fItem.sustainFactorObj.val)!=null?fItem.sustainFactorObj.val:1,
                        lu:(fItem.lu!=null?fItem.lu:1), ae:(fItem.ae!=null?fItem.ae:1), hn:(fItem.hn!=null?fItem.hn:1),
                        reload:(fItem.reloadModifierObj&&fItem.reloadModifierObj.val)!=null?fItem.reloadModifierObj.val:1,
                        conditions:(fItem.conditionsModifierObj&&fItem.conditionsModifierObj.val)!=null?fItem.conditionsModifierObj.val:1,
                        factored: fItem[k].val,
                    };
                });
                return fp;
            })()
        }));
        
        const interp = {
            classes: classInterp,
            tactical: {
                value: extraTotals.tactical.val,
                pct: (playstyle && playstyle.tactical) ? playstyle.tactical.pct : null,   // objective-clear effectiveness %
            },
        };
        return { totals: classTotals, totalFirepower, extraTotals, totalSupport, totalPower, playstyle, itemBreakdown, interp };
    },

    getScenarioBaselines: (enemyCases, selectedCaseName, enemyMap) => {
        if (!enemyCases?.length || !enemyMap) return null;
        
        // OPTIMIZATION: O(N) single-pass grouping
        const groupedCases = {};
        for (let i = 0; i < enemyCases.length; i++) {
            const r = enemyCases[i];
            if (!groupedCases[r.case_name]) groupedCases[r.case_name] = {};
            groupedCases[r.case_name][r.factor] = r;
        }

        const allCasesMetrics = Object.keys(groupedCases).map(cName => {
            const caseData = groupedCases[cName], combRow = caseData['combined_qtf'], enabledRow = caseData['is_enabled'];
            const objs = { Light: [], Medium: [], Heavy: [] };
            
            if (combRow) {
                Object.keys(combRow).forEach(key => {
                    if (['id', 'case_name', 'factor'].includes(key) || (enabledRow && enabledRow[key] == 0)) return;
                    const cls = window.CalcConfig.CLASS_MAP[enemyMap[key]?.toLowerCase()];
                    if (!cls) return;
                    const tObj = window.T.const(parseFloat(combRow[key]) || 0, `Combined QTF: ${key.replace(/_/g, ' ')}`, []);
                    tObj.labelName = key.replace(/_/g, ' ');
                    objs[cls].push(tObj);
                });
            }
            
            const results = { case_name: cName };
            const sumObjs = window.CalcConfig.CLASSES.map(cls => {
                results[cls] = window.T.sum(objs[cls], `${cName} ${cls} Threat`, window.T.buildFormula(objs[cls], `${cls} Threat`));
                return results[cls];
            });
            results.Total = window.T.sum(sumObjs, `${cName} Total Mass`, sumObjs.map(s => `${s.audit.label.split(' ').pop()} [${s.val.toFixed(2)}]`).join(' + '));
            return results;
        }).sort((a,b) => a.case_name === 'NORMAL' ? -1 : b.case_name === 'NORMAL' ? 1 : a.case_name.localeCompare(b.case_name));

        const normalMetrics = allCasesMetrics.find(c => c.case_name === 'NORMAL');
        const currentMetrics = allCasesMetrics.find(c => c.case_name === selectedCaseName);
        if (!normalMetrics || !currentMetrics) return null;

        // MIN THRESHOLD BASE = each class's OWN max-FP target for THIS case (15 x class share);
        // getDoughnutStats multiplies by the per-class scale (this class's mass now / in NORMAL).
        const allocations = {}, multipliers = {};
        window.CalcConfig.CLASSES.forEach(cls => {
            const curr = currentMetrics[cls], currTotal = currentMetrics.Total, norm = normalMetrics[cls];
            if (currTotal?.val > 0) {
                allocations[cls] = window.T.multiply(
                    window.T.divide(curr, currTotal, `${cls} Case Share`),
                    window.T.const(15.0, `Firepower Budget`, []),
                    `${cls} Case Max FP`
                );
            } else {
                allocations[cls] = window.T.const(0, `${cls} Case Max FP`, []);
            }
            multipliers[cls] = (norm && norm.val > 0)
                ? window.T.divide(curr, norm, `${cls} Scale vs Normal`)
                : window.T.const(1, `${cls} Scale`, []);
        });

        return { allCasesMetrics, normalMetrics, currentMetrics, allocations, multipliers };
    },

    getThresholds: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
        const baselines = window.CalcEngine.getScenarioBaselines(enemyCases, selectedCaseName, enemyMap);
        if (!baselines) return null;
        const metrics = window.CalcEngine.getMetrics(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction);
        return { 
            allCasesMetrics: baselines.allCasesMetrics, 
            normalMetrics: baselines.normalMetrics, 
            currentMetrics: baselines.currentMetrics, 
            baselineAndMultipliers: { allocations: baselines.allocations, multipliers: baselines.multipliers }, 
            loadoutFP: metrics ? metrics.totals : { Light: null, Medium: null, Heavy: null } 
        };
    },

    getDoughnutStats: (valueObj, multiplierObj, baseAllocObj) => {
        if (!valueObj || !multiplierObj || !baseAllocObj) return null;
        const minT = window.T.multiply(baseAllocObj, multiplierObj, `Min Requirement`);
        const safeT = window.T.multiply(minT, window.T.const(window.CalcConfig.SAFETY_FACTOR_VAL, "Safety Factor", []), `Safe Requirement`);
        const value = valueObj.val, min = minT.val, safe = safeT.val;
        // A class absent from this scenario has a 0 min (no enemies of it to defend against).
        // It can't penalise the loadout, so it gets a neutral 1.0x and is flagged so getMetrics
        // can leave it out of the averaged penalty entirely.
        const present = min > 0;
        const penaltyVal = !present ? 1.0 : (value <= min ? 0.5 : value >= safe ? 1.0 : 0.5 + (0.5 * ((value - min) / (safe - min))));
        const penaltyObj = window.T.const(penaltyVal, "Penalty Factor", [], present ? "Curve calculation" : "Class absent from scenario — neutral");
        return {
            lowerTargetObj: minT, upperTargetObj: safeT, penaltyObj, valueObj, multiplierObj, present,
            innerProgress: min > 0 ? Math.min(1, value / min) : 0, 
            outerProgress: (value > min && (safe - min) > 0) ? Math.min(1, (value - min) / (safe - min)) : 0 
        };
    }
};