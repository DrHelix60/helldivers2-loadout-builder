function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* ── calc.jsx ──────────────────────────────────────────────────────── */
{
  // ============================================================================
  // 1. CONFIGURATION
  // ============================================================================
  window.CalcConfig = {
    CLASS_MAP: {
      light: 'Light',
      medium: 'Medium',
      heavy: 'Heavy'
    },
    CLASSES: ['Light', 'Medium', 'Heavy'],
    SAFETY_FACTOR_VAL: 1.5
  };
  window.CalcEngine = {
    // ============================================================================
    // 2. ITEM MODIFIER & SUPPORT HELPERS
    // ============================================================================

    calculateTactical: (item, objectiveFactors) => {
      if (!objectiveFactors) return window.T.const(0, "Tactical (Obj Weighted)", [], "No objective factors found");
      let tact = 0,
        maxFactionTactical = 0;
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
              steps: [{
                name: "Normalised Weight",
                val: normFactor
              }, {
                name: "Item Base Score",
                val: itemScore
              }],
              formula: `${normFactor.toFixed(2)} * ${itemScore.toFixed(2)}`
            }
          });
        }
      });
      if (maxFactionTactical > 0) {
        const scaledTact = tact / maxFactionTactical * 5.0;
        return window.T.const(scaledTact, "Tactical (Normalised)", [{
          name: "Raw Tactical Sum",
          val: tact,
          audit: {
            label: "Raw Sum",
            steps,
            formula: "Sum of (Item Obj Score * Obj Norm Factor)"
          }
        }, {
          name: "Faction Max Potential",
          val: maxFactionTactical
        }], `(${tact.toFixed(2)} / ${maxFactionTactical.toFixed(2)}) * 5.0`);
      }
      return window.T.const(tact, "Tactical (Obj Weighted)", steps, "Sum of (Item Obj Score * Obj Norm Factor)");
    },
    calculateReloadModifier: (item, reloadSpeedMult, dbData) => {
      const _nm = item.item || '';
      const _stat = k => {
        let v = parseFloat(item[k]);
        if (!isNaN(v)) return v;
        return parseFloat(window.ConditionEngine && window.ConditionEngine.getDbStat(_nm, dbData, k));
      };
      let mag_size = _stat('mag_size'),
        rpm = _stat('rpm'),
        reload = _stat('reload');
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
      return {
        extraRaw,
        extraFactored
      };
    },
    calculateItemModifiers: (item, dbData, conditions) => {
      let lu = parseFloat(item.limited_use) || 1.0;
      let ae = parseFloat(item.ammo_economy) || 1.0;
      let hn = parseFloat(item.handling) || 1.0;
      const sustainFactorObj = window.T.const(lu * ae * hn, "Sustain Multiplier", [], `LU[${lu.toFixed(2)}] * AE[${ae.toFixed(2)}] * HN[${hn.toFixed(2)}]`);
      let reloadSpeedMult = 1.0,
        conditionsModifierObj = window.T.const(1.0, "Conditions Multiplier", []);
      let classModifiersObj = {
        Light: window.T.const(1.0, "Light Mods", []),
        Medium: window.T.const(1.0, "Medium Mods", []),
        Heavy: window.T.const(1.0, "Heavy Mods", [])
      };
      if (window.ConditionEngine && window.ConditionEngine.calculateItemConditionModifiers) {
        const conditionMods = window.ConditionEngine.calculateItemConditionModifiers(item, dbData, conditions.flags, hn);
        reloadSpeedMult = conditionMods.reloadSpeedMult;
        conditionsModifierObj = conditionMods.conditionsModifierObj;
        classModifiersObj = conditionMods.classModifiersObj;
      }
      const reloadModifierObj = window.CalcEngine.calculateReloadModifier(item, reloadSpeedMult, dbData);
      const totalModifierObj = window.T.multiply(window.T.multiply(sustainFactorObj, reloadModifierObj, "Sustain x Reload"), conditionsModifierObj, "Total Modifier");
      return {
        lu,
        ae,
        hn,
        sustainFactorObj,
        reloadModifierObj,
        conditionsModifierObj,
        classModifiersObj,
        totalModifierObj
      };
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
      const scenarioQtf = {
        Light: 0,
        Medium: 0,
        Heavy: 0
      };
      let totalQtfVal = 0;
      Object.keys(caseRows[0]).forEach(key => {
        if (['id', 'case_name', 'factor'].includes(key) || enabledRow && enabledRow[key] == 0) return;
        const cls = window.CalcConfig.CLASS_MAP[enemyMap?.[key]?.toLowerCase()];
        if (!cls) return;
        const name = key.replace(/_/g, ' ');
        const mass = parseFloat(combRow?.[key] || 0);
        const weightObj = window.T.engine(caseRows, key, {
          sources: {
            qty: 'quantity_factor',
            threat: 'threat_factor',
            combined: 'combined_qtf',
            normalisedWeight: 'normalised_combined_qtf'
          }
        }).normalisedWeight;
        validEnemies.push({
          key,
          name,
          cls,
          mass,
          weightObj
        });
        totalQtfVal += weightObj.val;
        scenarioQtf[cls] += weightObj.val;
      });
      return {
        validEnemies,
        totalQtfVal,
        scenarioQtf
      };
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
      sortedRows.forEach(row => {
        formattedFactors[row.factor] = row.factor.replace(/_/g, ' ');
      });
      const enemyResults = {};
      enemies.forEach(enemy => {
        const results = window.T.engine(caseRows, enemy, {
          sources: {
            quantity_factor: 'quantity_factor',
            threat_factor: 'threat_factor',
            combined_qtf: 'combined_qtf',
            normalised_combined_qtf: 'normalised_combined_qtf'
          }
        });
        enemyResults[enemy] = {
          ...results,
          is_enabled: window.T.raw(parseFloat(caseRows.find(r => r.factor === 'is_enabled')?.[enemy] || 0), "Is Enabled")
        };
      });
      return {
        enemies,
        formattedEnemies: enemies.map(e => e.replace(/_/g, ' ')),
        sortedRows,
        formattedFactors,
        enemyResults
      };
    },
    getFactionWeights: (enemyCases, enemyMap, selectedCaseName) => {
      const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
      if (!scenario) return null;
      const classComponents = {
        Light: [],
        Medium: [],
        Heavy: []
      };
      scenario.validEnemies.forEach(({
        name,
        cls,
        weightObj
      }) => {
        const traceableEnemy = window.T.const(weightObj.val, `Normalised QTF: ${name}`, [], "Source: enemy_cases table");
        traceableEnemy.enemyName = name;
        classComponents[cls].push(traceableEnemy);
      });
      const maxFp = window.T.const(15.00, "Total Loadout Firepower", [], "Fixed baseline: 3 FP per slot * 5 slots");
      const sums = {},
        ratios = {},
        maxes = {};
      window.CalcConfig.CLASSES.forEach(cls => sums[cls] = window.T.sum(classComponents[cls], `Total ${cls} QTF`, window.T.buildFormula(classComponents[cls], `Total ${cls} QTF`)));
      const totalQtf = window.T.sum([sums.Light, sums.Medium, sums.Heavy], "Total Scenario QTF", window.CalcConfig.CLASSES.map(cls => `${cls} [${sums[cls].val.toFixed(2)}]`).join(' + '));
      window.CalcConfig.CLASSES.forEach(cls => {
        ratios[cls] = window.T.divide(sums[cls], totalQtf, `${cls} Class Ratio`);
        maxes[cls] = window.T.multiply(ratios[cls], maxFp, `Max ${cls} Contribution`);
      });
      return {
        activeEnemyCount: scenario.validEnemies.length,
        Total: totalQtf,
        MaxFp: maxFp,
        sums,
        ratios,
        maxes
      };
    },
    getWeightedItems: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
      const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
      if (!scenario || scenario.validEnemies.length === 0) return null;
      const {
        validEnemies
      } = scenario;
      const activeItems = Object.values(loadout).filter(Boolean);
      const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : {
        flags: {}
      };
      const itemRows = activeItems.map(item => {
        const interactions = {},
          factoredInteractions = {};
        const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
        const {
          lu,
          ae,
          hn,
          classModifiersObj,
          totalModifierObj
        } = mods;
        let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
        const {
          extraRaw,
          extraFactored
        } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, totalModifierObj);
        validEnemies.forEach(({
          key,
          name,
          weightObj,
          cls
        }) => {
          const baseScoreVal = parseFloat(item[key]) || 0; // STRICT: No fallback
          interactions[key] = window.T.multiply(window.T.raw(baseScoreVal, `${item.item} vs ${name}`), weightObj, "Weighted Interaction");
          let factored = window.T.multiply(interactions[key], totalModifierObj, "Factored Weighted Score");
          if (classModifiersObj[cls] && classModifiersObj[cls].val !== 1.0) {
            factored = window.T.multiply(factored, classModifiersObj[cls], "Class-Specific Factored Score");
          }
          factoredInteractions[key] = factored;
        });
        return {
          item,
          lu,
          ae,
          hn,
          totalModifierObj,
          interactions,
          factoredInteractions,
          extraRaw,
          extraFactored
        };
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
      const {
        validEnemies,
        totalQtfVal,
        scenarioQtf
      } = scenario;
      const activeEnemyCount = validEnemies.length;
      const maxTotalFpVal = activeEnemyCount * 5.0;
      const scaleTo15Obj = window.T.const(maxTotalFpVal > 0 ? 15.0 / maxTotalFpVal : 0, "Scale Factor (15)", [], `15.0 / Max FP [${maxTotalFpVal.toFixed(1)}]`);
      const scaleTo1Obj = window.T.const(maxTotalFpVal > 0 ? 1.0 / maxTotalFpVal : 0, "Scale Factor (1.0)", [], `1.0 / Max FP [${maxTotalFpVal.toFixed(1)}]`);
      const maxClassFpObj = {},
        maxClassFpVal = {};
      window.CalcConfig.CLASSES.forEach(cls => {
        maxClassFpVal[cls] = totalQtfVal > 0 ? scenarioQtf[cls] / totalQtfVal * 15.0 : 0;
        maxClassFpObj[cls] = window.T.const(maxClassFpVal[cls], `Max ${cls} FP`, [], `(${scenarioQtf[cls].toFixed(2)} / ${totalQtfVal.toFixed(2)}) * 15.0`);
      });
      const activeItems = Object.values(loadout).filter(Boolean);
      const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : {
        flags: {}
      };
      const itemRows = activeItems.map(item => {
        const classComponents = {
          Light: [],
          Medium: [],
          Heavy: []
        };
        const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
        const {
          lu,
          ae,
          hn,
          classModifiersObj,
          totalModifierObj
        } = mods;
        let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
        const {
          extraFactored
        } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, totalModifierObj);
        validEnemies.forEach(({
          key,
          name,
          cls,
          weightObj
        }) => {
          const baseScoreVal = parseFloat(item[key]) || 0; // STRICT: No fallback
          const factoredFp = baseScoreVal * weightObj.val * totalModifierObj.val * (classModifiersObj[cls]?.val || 1.0);
          let auditText = `(Base [${baseScoreVal.toFixed(2)}] * QTF [${weightObj.val.toFixed(2)}]) * Total Mod [${totalModifierObj.val.toFixed(3)}]`;
          if (classModifiersObj[cls]?.val !== 1.0) auditText += ` * Class Mod [${classModifiersObj[cls].val.toFixed(2)}]`;
          const enemyFpObj = window.T.const(factoredFp, `Factored FP vs ${name}`, [], auditText);
          enemyFpObj.enemyName = name;
          classComponents[cls].push(enemyFpObj);
        });
        const sums = {},
          contribs = {},
          ratios = {},
          inClass = {};
        window.CalcConfig.CLASSES.forEach(cls => {
          sums[cls] = window.T.sum(classComponents[cls], `Total Factored ${cls} FP`, window.T.buildFormula(classComponents[cls], `Total ${cls} FP`));
          contribs[cls] = window.T.multiply(sums[cls], scaleTo15Obj, `Converted ${cls} Contribution`);
          ratios[cls] = window.T.multiply(sums[cls], scaleTo1Obj, `Converted ${cls} Ratio`);
          inClass[cls] = window.T.divide(contribs[cls], maxClassFpObj[cls], `${cls} Class Ratio`);
        });
        return {
          item,
          lu,
          ae,
          hn,
          sums,
          contribs,
          ratios,
          inClass,
          extraFactored
        };
      });
      const extraTotals = {
        survival: window.T.sum(itemRows.map(r => r.extraFactored.survival), "Total Factored Survival"),
        utility: window.T.sum(itemRows.map(r => r.extraFactored.utility), "Total Factored Utility"),
        control: window.T.sum(itemRows.map(r => r.extraFactored.control), "Total Factored Control"),
        tactical: window.T.sum(itemRows.map(r => r.extraFactored.tactical), "Total Factored Tactical")
      };
      if (window.ConditionEngine?.calculateLoadoutElementalBonus) {
        let eBonus = window.ConditionEngine.calculateLoadoutElementalBonus(activeItems, dbData, conditions.flags);
        if (eBonus > 0) extraTotals.survival = window.T.sum([extraTotals.survival, window.T.const(eBonus, "Elemental Survival Bonus", [])], "Total Survival", "Sum + Elemental Bonus");
      }
      return {
        activeEnemyCount,
        maxTotalFpVal,
        scaleTo15Val: scaleTo15Obj.val,
        scaleTo1Val: scaleTo1Obj.val,
        maxClassFpVal,
        itemRows,
        extraTotals
      };
    },
    getMetrics: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
      const scenario = window.CalcEngine._getScenarioData(enemyCases, selectedCaseName, enemyMap);
      if (!scenario || scenario.validEnemies.length === 0) return null;
      const {
        validEnemies,
        scenarioQtf,
        totalQtfVal
      } = scenario;
      const activeItems = Object.values(loadout).filter(Boolean);
      const totalDropdowns = Object.keys(loadout).length;
      if (activeItems.length === 0) return null;
      const scaleTo15Obj = window.T.const(15.0 / (validEnemies.length * 5.0), "Scale Factor (15)", []);
      const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction || 'bugs') : {
        flags: {}
      };

      // Pre-map item modifier data
      const extraFactoredItems = activeItems.map(item => {
        const mods = window.CalcEngine.calculateItemModifiers(item, dbData, conditions);
        let tactObj = window.CalcEngine.calculateTactical(item, dbData?.objective_factors);
        const {
          extraFactored
        } = window.CalcEngine.calculateSupportStats(item, conditions, tactObj, mods.totalModifierObj);
        let tempo = parseFloat(item.tempo) || 0;
        return {
          item,
          totalModifierObj: mods.totalModifierObj,
          classModifiersObj: mods.classModifiersObj,
          sustainFactorObj: mods.sustainFactorObj,
          reloadModifierObj: mods.reloadModifierObj,
          conditionsModifierObj: mods.conditionsModifierObj,
          lu: mods.lu,
          ae: mods.ae,
          hn: mods.hn,
          ...extraFactored,
          surge_power: parseFloat(item.surge_power) || 0,
          danger: parseFloat(item.danger) || 0,
          short_range: parseFloat(item.short_range) || 0,
          medium_range: parseFloat(item.medium_range) || 0,
          long_range: parseFloat(item.long_range) || 0,
          tempo
        };
      });

      // 1. CALCULATE FACTORED FIREPOWER METRICS
      const classTotals = {},
        firepowerBreakdown = {},
        firepowerDetail = {};
      window.CalcConfig.CLASSES.forEach(cls => {
        const classEnemies = validEnemies.filter(e => e.cls === cls);
        const itemContribs = extraFactoredItems.map(fItem => {
          const enemyDetail = [];
          const enemyFpObjs = classEnemies.map(({
            key,
            name,
            weightObj,
            mass
          }) => {
            const base = parseFloat(fItem.item[key]) || 0; // STRICT: No fallback
            let factoredObj = window.T.multiply(window.T.const(base * weightObj.val, `Raw FP x QTF`, []), fItem.totalModifierObj, `Factored Enemy Interaction`);
            if (fItem.classModifiersObj[cls] && fItem.classModifiersObj[cls].val !== 1.0) factoredObj = window.T.multiply(factoredObj, fItem.classModifiersObj[cls], `Class Factored`);
            factoredObj.labelName = name;
            // capture EVERY enemy (including base 0) for the chart tooltip
            enemyDetail.push({
              enemy: name,
              base: base,
              weight: weightObj.val,
              combined: mass != null ? mass : null,
              rawFp: base * weightObj.val,
              factored: factoredObj.val
            });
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
            maxClassFp: totalQtfVal > 0 ? scenarioQtf[cls] / totalQtfVal * 15.0 : 0,
            maxWeightedSum: enemyDetail.reduce((a, e) => a + 5.0 * e.weight, 0),
            // same set/weights as rawWeightedSum (guarantees 100% when all base=5)
            rawSum: enemyDetail.reduce((a, e) => a + e.factored, 0),
            // sum AFTER item mods (per-enemy factored)
            rawWeightedSum: enemyDetail.reduce((a, e) => a + e.rawFp, 0),
            // sum BEFORE item mods (base × weight)
            totalMod: (m.totalModifierObj && m.totalModifierObj.val) != null ? m.totalModifierObj.val : 1,
            sustain: (m.sustainFactorObj && m.sustainFactorObj.val) != null ? m.sustainFactorObj.val : 1,
            lu: m.lu != null ? m.lu : 1,
            ae: m.ae != null ? m.ae : 1,
            hn: m.hn != null ? m.hn : 1,
            reload: (m.reloadModifierObj && m.reloadModifierObj.val) != null ? m.reloadModifierObj.val : 1,
            conditions: (m.conditionsModifierObj && m.conditionsModifierObj.val) != null ? m.conditionsModifierObj.val : 1,
            classMod: (m.classModifiersObj && m.classModifiersObj[cls] && m.classModifiersObj[cls].val) != null ? m.classModifiersObj[cls].val : 1,
            enemies: enemyDetail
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
            const value = stats.valueObj.val,
              min = stats.lowerTargetObj.val;
            const safe = min * 1.25; // match thresholds_chart.jsx (1.25x buffer), NOT getDoughnutStats' SAFETY_FACTOR
            classInterp[cls] = {
              value,
              min,
              safe,
              present: stats.present,
              status: value >= safe ? 'safe' : value >= min ? 'min' : 'below',
              vsMinPct: min > 0 ? value / min * 100 : value > 0 ? 100 : 0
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
        tactical: window.T.sum(extraFactoredItems.map(r => r.tactical), "Total Tactical", "Sum of Factored Tactical")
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
        playstyle[key] = {
          total: extraFactoredItems.reduce((acc, f) => acc + f[key], 0)
        };
        playstyle[key].pct = maxPlaystyleScore > 0 ? playstyle[key].total / maxPlaystyleScore * 100 : 0;
      });

      // 4. MAP INDIVIDUAL ITEM BREAKDOWNS (Exported for Charts)
      const itemBreakdown = extraFactoredItems.map(fItem => ({
        name: fItem.item.item,
        slot: Object.keys(loadout).find(k => loadout[k]?.item === fItem.item.item),
        Light: firepowerBreakdown[fItem.item.item]?.Light || 0,
        Medium: firepowerBreakdown[fItem.item.item]?.Medium || 0,
        Heavy: firepowerBreakdown[fItem.item.item]?.Heavy || 0,
        survival: fItem.survival.val,
        utility: fItem.utility.val,
        control: fItem.control.val,
        tactical: fItem.tactical.val,
        detail: (() => {
          const fp = firepowerDetail[fItem.item.item] || {};
          const it = fItem.item;
          const totalMod = (fItem.totalModifierObj && fItem.totalModifierObj.val) != null ? fItem.totalModifierObj.val : 1;
          const modBase = {
            survival: 1.5,
            utility: 0.6,
            control: 0.9,
            tactical: 1.0
          };
          ['survival', 'utility', 'control', 'tactical'].forEach(k => {
            let tacticalDetail = null;
            if (k === 'tactical') {
              const of = dbData && dbData.objective_factors ? dbData.objective_factors : {};
              const objs = [];
              let rawSum = 0,
                maxPot = 0;
              Object.values(of).forEach(o => {
                const nf = parseFloat(o.normalised_factor) || 0;
                const sc = parseFloat(it[o.objective_group]) || 0;
                maxPot += nf * 5.0;
                rawSum += nf * sc;
                objs.push({
                  objective: o.objective_group.replace(/_/g, ' '),
                  weight: nf,
                  score: sc,
                  weighted: nf * sc
                }); // include ALL objectives, even 0-score
              });
              tacticalDetail = {
                objs,
                rawSum,
                maxPot,
                scaled: maxPot > 0 ? rawSum / maxPot * 5.0 : rawSum
              };
            }
            const rawBase = parseFloat(it[k]) || 0;
            fp[k] = {
              kind: k === 'tactical' ? 'tactical' : 'extra',
              metric: k,
              base: rawBase,
              metricMod: modBase[k],
              tactical: tacticalDetail,
              totalMod,
              sustain: (fItem.sustainFactorObj && fItem.sustainFactorObj.val) != null ? fItem.sustainFactorObj.val : 1,
              lu: fItem.lu != null ? fItem.lu : 1,
              ae: fItem.ae != null ? fItem.ae : 1,
              hn: fItem.hn != null ? fItem.hn : 1,
              reload: (fItem.reloadModifierObj && fItem.reloadModifierObj.val) != null ? fItem.reloadModifierObj.val : 1,
              conditions: (fItem.conditionsModifierObj && fItem.conditionsModifierObj.val) != null ? fItem.conditionsModifierObj.val : 1,
              factored: fItem[k].val
            };
          });
          return fp;
        })()
      }));
      const interp = {
        classes: classInterp,
        tactical: {
          value: extraTotals.tactical.val,
          pct: playstyle && playstyle.tactical ? playstyle.tactical.pct : null // objective-clear effectiveness %
        }
      };
      return {
        totals: classTotals,
        totalFirepower,
        extraTotals,
        totalSupport,
        totalPower,
        playstyle,
        itemBreakdown,
        interp
      };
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
        const caseData = groupedCases[cName],
          combRow = caseData['combined_qtf'],
          enabledRow = caseData['is_enabled'];
        const objs = {
          Light: [],
          Medium: [],
          Heavy: []
        };
        if (combRow) {
          Object.keys(combRow).forEach(key => {
            if (['id', 'case_name', 'factor'].includes(key) || enabledRow && enabledRow[key] == 0) return;
            const cls = window.CalcConfig.CLASS_MAP[enemyMap[key]?.toLowerCase()];
            if (!cls) return;
            const tObj = window.T.const(parseFloat(combRow[key]) || 0, `Combined QTF: ${key.replace(/_/g, ' ')}`, []);
            tObj.labelName = key.replace(/_/g, ' ');
            objs[cls].push(tObj);
          });
        }
        const results = {
          case_name: cName
        };
        const sumObjs = window.CalcConfig.CLASSES.map(cls => {
          results[cls] = window.T.sum(objs[cls], `${cName} ${cls} Threat`, window.T.buildFormula(objs[cls], `${cls} Threat`));
          return results[cls];
        });
        results.Total = window.T.sum(sumObjs, `${cName} Total Mass`, sumObjs.map(s => `${s.audit.label.split(' ').pop()} [${s.val.toFixed(2)}]`).join(' + '));
        return results;
      }).sort((a, b) => a.case_name === 'NORMAL' ? -1 : b.case_name === 'NORMAL' ? 1 : a.case_name.localeCompare(b.case_name));
      const normalMetrics = allCasesMetrics.find(c => c.case_name === 'NORMAL');
      const currentMetrics = allCasesMetrics.find(c => c.case_name === selectedCaseName);
      if (!normalMetrics || !currentMetrics) return null;

      // MIN THRESHOLD BASE = each class's OWN max-FP target for THIS case (15 x class share);
      // getDoughnutStats multiplies by the per-class scale (this class's mass now / in NORMAL).
      const allocations = {},
        multipliers = {};
      window.CalcConfig.CLASSES.forEach(cls => {
        const curr = currentMetrics[cls],
          currTotal = currentMetrics.Total,
          norm = normalMetrics[cls];
        if (currTotal?.val > 0) {
          allocations[cls] = window.T.multiply(window.T.divide(curr, currTotal, `${cls} Case Share`), window.T.const(15.0, `Firepower Budget`, []), `${cls} Case Max FP`);
        } else {
          allocations[cls] = window.T.const(0, `${cls} Case Max FP`, []);
        }
        multipliers[cls] = norm && norm.val > 0 ? window.T.divide(curr, norm, `${cls} Scale vs Normal`) : window.T.const(1, `${cls} Scale`, []);
      });
      return {
        allCasesMetrics,
        normalMetrics,
        currentMetrics,
        allocations,
        multipliers
      };
    },
    getThresholds: (loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction) => {
      const baselines = window.CalcEngine.getScenarioBaselines(enemyCases, selectedCaseName, enemyMap);
      if (!baselines) return null;
      const metrics = window.CalcEngine.getMetrics(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction);
      return {
        allCasesMetrics: baselines.allCasesMetrics,
        normalMetrics: baselines.normalMetrics,
        currentMetrics: baselines.currentMetrics,
        baselineAndMultipliers: {
          allocations: baselines.allocations,
          multipliers: baselines.multipliers
        },
        loadoutFP: metrics ? metrics.totals : {
          Light: null,
          Medium: null,
          Heavy: null
        }
      };
    },
    getDoughnutStats: (valueObj, multiplierObj, baseAllocObj) => {
      if (!valueObj || !multiplierObj || !baseAllocObj) return null;
      const minT = window.T.multiply(baseAllocObj, multiplierObj, `Min Requirement`);
      const safeT = window.T.multiply(minT, window.T.const(window.CalcConfig.SAFETY_FACTOR_VAL, "Safety Factor", []), `Safe Requirement`);
      const value = valueObj.val,
        min = minT.val,
        safe = safeT.val;
      // A class absent from this scenario has a 0 min (no enemies of it to defend against).
      // It can't penalise the loadout, so it gets a neutral 1.0x and is flagged so getMetrics
      // can leave it out of the averaged penalty entirely.
      const present = min > 0;
      const penaltyVal = !present ? 1.0 : value <= min ? 0.5 : value >= safe ? 1.0 : 0.5 + 0.5 * ((value - min) / (safe - min));
      const penaltyObj = window.T.const(penaltyVal, "Penalty Factor", [], present ? "Curve calculation" : "Class absent from scenario — neutral");
      return {
        lowerTargetObj: minT,
        upperTargetObj: safeT,
        penaltyObj,
        valueObj,
        multiplierObj,
        present,
        innerProgress: min > 0 ? Math.min(1, value / min) : 0,
        outerProgress: value > min && safe - min > 0 ? Math.min(1, (value - min) / (safe - min)) : 0
      };
    }
  };
}

/* ── team/team_calc.jsx ────────────────────────────────────────────── */
{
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
        while (loadoutMap[key]) {
          key = key + '_next';
        }
        loadoutMap[key] = {
          ...item,
          item: item.item || item.name || "Unknown Item"
        };
      });
      const results = window.calculateLoadoutStats(loadoutMap, calculatorData, currentFaction, currentCase);
      const metrics = results.chartTotals ? results.chartTotals.mainChartData : results.chartStats?.mainStats || Array(7).fill(0);
      individualMetrics[i] = metrics;
      contributionData.push({
        name: loadout.name,
        color: chartColors[i],
        light: metrics[0],
        medium: metrics[1],
        heavy: metrics[2],
        survival: metrics[3],
        team: metrics[4],
        // Consistent "TEAM" name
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
        summedMetrics[idx] += v || 0;
      });
      const breakdown = results.tooltipDetails ? results.tooltipDetails.powerBreakdown : null;
      if (breakdown) {
        teamFirepower += breakdown.firepower?.total || 0;
        teamSupport += breakdown.support?.total || 0;
        teamPower += breakdown.total || 0;
      } else if (results.chartStats && results.chartStats.powerStats) {
        teamFirepower += results.chartStats.powerStats[0] || 0;
        teamSupport += results.chartStats.powerStats[1] || 0;
        teamPower += results.chartStats.powerStats[2] || 0;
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
  window.calculateTeamThresholds = (enemyCases, selectedCaseName, enemyMap) => {
    if (!window.CalcEngine || !window.CalcEngine.getScenarioBaselines) return null;
    const baselines = window.CalcEngine.getScenarioBaselines(enemyCases, selectedCaseName, enemyMap);
    if (!baselines || !baselines.allocations || !baselines.multipliers) return null;
    const teamThresholds = {
      Light: {},
      Medium: {},
      Heavy: {}
    };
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
}

/* ── randomiser.jsx ────────────────────────────────────────────────── */
{
  window.useRandomiser = (data, faction, setLoadout, slotDefs) => {
    const [settings, setSettings] = React.useState({
      enableOptimisation: false,
      limitBackpacks: true,
      excludedItems: new Set()
    });
    const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
    const toggleItemExclusion = itemName => {
      setSettings(prev => {
        const next = new Set(prev.excludedItems);
        if (next.has(itemName)) next.delete(itemName);else next.add(itemName);
        return {
          ...prev,
          excludedItems: next
        };
      });
    };
    const toggleWarbondExclusion = (itemNames, forceExclude) => {
      setSettings(prev => {
        const next = new Set(prev.excludedItems);
        itemNames.forEach(name => {
          if (forceExclude) next.add(name);else next.delete(name);
        });
        return {
          ...prev,
          excludedItems: next
        };
      });
    };
    const handleRandomize = React.useCallback((lockedSlots = [], currentLoadout = {}, dbData = null, enemyCase = null) => {
      if (!data || !data.allItems) return null;

      // HIGH-PERFORMANCE PRE-COMPUTATION
      // Filter the database ONCE before the massive 5,000 iteration loop starts.
      // We also pre-allocate an array of indices for the ultra-fast Fisher-Yates shuffle.
      const validPools = {};
      for (let i = 0; i < slotDefs.length; i++) {
        const slot = slotDefs[i];
        if (!validPools[slot.type]) {
          const filteredItems = (data.allItems[faction]?.[slot.type] || []).filter(item => !settings.excludedItems.has(item.item)).filter(item => !(item.item || '').toUpperCase().startsWith('NO '));
          validPools[slot.type] = {
            items: filteredItems,
            indices: Array.from({
              length: filteredItems.length
            }, (_, idx) => idx)
          };
        }
      }

      // Extremely fast boolean check for stats flags
      const checkFlag = v => {
        if (!v) return false;
        if (v === 1 || v === '1' || v === 'yes' || v === true) return true;
        return String(v).toLowerCase() === 'true' || String(v).toLowerCase() === 'yes';
      };

      // Helper to generate a single valid candidate loadout based on settings/locks
      // Stripped of all object allocations, array maps, and slow sorts for maximum V8 Engine speed.
      const generateCandidateFast = () => {
        const candidate = {};
        // Using a plain object {} as a dictionary is significantly faster than instantiating new Set() 5000 times
        const assignedItems = {};
        let hasBackpack = false;
        let hasSupportWeapon = false;

        // 1. Assign locked slots first to establish constraints
        for (let i = 0; i < slotDefs.length; i++) {
          const slot = slotDefs[i];
          if (lockedSlots.includes(slot.id) && currentLoadout[slot.id]) {
            const item = currentLoadout[slot.id];
            candidate[slot.id] = item;
            const upperName = (item.item || '').toUpperCase();
            assignedItems[upperName] = true;
            const stats = data.allItemStats[upperName] || {};
            if (checkFlag(stats.backpack)) hasBackpack = true;
            if (checkFlag(stats.support_weapon)) hasSupportWeapon = true;
          }
        }

        // 2. Fill the rest randomly
        for (let i = 0; i < slotDefs.length; i++) {
          const slot = slotDefs[i];
          if (candidate[slot.id]) continue;
          const poolData = validPools[slot.type];
          if (!poolData || poolData.items.length === 0) continue;

          // Inline Fisher-Yates Shuffle on index pointers
          // 100x faster than [...array].sort(() => Math.random() - 0.5)
          const indices = poolData.indices.slice();
          for (let k = indices.length - 1; k > 0; k--) {
            const randIdx = Math.floor(Math.random() * (k + 1));
            const temp = indices[k];
            indices[k] = indices[randIdx];
            indices[randIdx] = temp;
          }
          let selected = null;
          for (let k = 0; k < indices.length; k++) {
            const cand = poolData.items[indices[k]];
            const upperName = (cand.item || '').toUpperCase();
            if (assignedItems[upperName]) continue;
            const stats = data.allItemStats[upperName] || {};
            if (settings.limitBackpacks) {
              if (checkFlag(stats.backpack) && hasBackpack) continue;
              if (checkFlag(stats.support_weapon) && hasSupportWeapon) continue;
            }
            selected = cand;
            assignedItems[upperName] = true;
            if (checkFlag(stats.backpack)) hasBackpack = true;
            if (checkFlag(stats.support_weapon)) hasSupportWeapon = true;
            break;
          }
          candidate[slot.id] = selected;
        }
        return candidate;
      };
      if (settings.enableOptimisation) {
        // --- OPTIMISATION MODE ---
        if (!window.CalcEngine || !window.evaluateLoadoutWarnings) {
          console.error("Calculator or Warnings modules not loaded.");
          return null;
        }
        const MAX_ATTEMPTS = 5000;
        let bestCandidate = null;
        let bestScore = -Infinity;
        for (let i = 0; i < MAX_ATTEMPTS; i++) {
          const candidate = generateCandidateFast();

          // Calculate Stats via main modules
          let warningCount = 0;
          const warns = window.evaluateLoadoutWarnings(candidate, dbData, faction, enemyCase, null);
          if (warns) warningCount = warns.length;
          let tStats = null;
          const threshData = window.CalcEngine.getThresholds(candidate, dbData.enemy_cases, enemyCase, dbData.enemy_map, dbData);
          if (threshData && threshData.loadoutFP && threshData.baselineAndMultipliers) {
            const fp = threshData.loadoutFP;
            const allocs = threshData.baselineAndMultipliers.allocations;
            const mults = threshData.baselineAndMultipliers.multipliers;
            tStats = {
              light: {
                score: fp.Light?.val || 0,
                upper: (allocs.Light?.val || 0) * (mults.Light?.val || 1) * 1.5
              },
              medium: {
                score: fp.Medium?.val || 0,
                upper: (allocs.Medium?.val || 0) * (mults.Medium?.val || 1) * 1.5
              },
              heavy: {
                score: fp.Heavy?.val || 0,
                upper: (allocs.Heavy?.val || 0) * (mults.Heavy?.val || 1) * 1.5
              }
            };
          }

          // Score Calculation
          let currentScore = 0;
          currentScore -= warningCount * 10000; // Huge penalty for warnings

          if (tStats) {
            const lRatio = tStats.light.upper > 0 ? tStats.light.score / tStats.light.upper : 1.1;
            const mRatio = tStats.medium.upper > 0 ? tStats.medium.score / tStats.medium.upper : 1.1;
            const hRatio = tStats.heavy.upper > 0 ? tStats.heavy.score / tStats.heavy.upper : 1.1;
            currentScore += Math.min(lRatio, 1.2) * 100;
            currentScore += Math.min(mRatio, 1.2) * 100;
            currentScore += Math.min(hRatio, 1.2) * 100;

            // Perfect Match Found?
            if (warningCount === 0 && lRatio >= 1.0 && mRatio >= 1.0 && hRatio >= 1.0) {
              setLoadout(candidate);
              return {
                iterations: i + 1,
                status: 'optimal'
              };
            }
          }
          if (currentScore > bestScore) {
            bestScore = currentScore;
            bestCandidate = candidate;
          }
        }

        // Apply the best suboptimal found if we exhausted attempts
        if (bestCandidate) {
          setLoadout(bestCandidate);
          return {
            iterations: MAX_ATTEMPTS,
            status: 'suboptimal'
          };
        }
      } else {
        // --- STANDARD RANDOMISER MODE ---
        const candidate = generateCandidateFast();
        setLoadout(candidate);
        return {
          iterations: 1,
          status: 'random'
        };
      }
    }, [data, faction, setLoadout, slotDefs, settings]);
    return {
      handleRandomize,
      settings,
      setSettings,
      isSettingsOpen,
      setIsSettingsOpen,
      toggleItemExclusion,
      toggleWarbondExclusion
    };
  };
  const WarbondSection = ({
    name,
    items,
    excludedItems,
    onToggleExclusion,
    onToggleWarbond,
    iconPrefix = 'warbond'
  }) => {
    const [isExpanded, setIsExpanded] = React.useState(false);
    const itemList = Object.values(items);
    const itemNames = itemList.map(i => i.item);
    const includedCount = itemNames.filter(name => !excludedItems.has(name)).length;
    const isAllSelected = includedCount === itemNames.length;
    const isPartial = includedCount > 0 && includedCount < itemNames.length;
    const iconName = `${iconPrefix}_${name.toLowerCase().replace(/ /g, '_')}.png`;
    const handleToggleAll = e => {
      e.stopPropagation();
      onToggleWarbond(itemNames, isAllSelected);
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "bg-black/40 border border-gray-800 rounded-md overflow-hidden mb-2 transition-all"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between p-3 cursor-pointer hover:bg-white/5",
      onClick: () => setIsExpanded(!isExpanded)
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3"
    }, /*#__PURE__*/React.createElement("div", {
      onClick: handleToggleAll,
      className: `w-4 h-4 border rounded flex items-center justify-center transition-all ${isAllSelected ? 'bg-green-600 border-green-600' : isPartial ? 'bg-yellow-600/50 border-yellow-600' : 'border-gray-700'}`
    }, isAllSelected && /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check text-[16px] text-white"
    }), isPartial && /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-0.5 bg-white"
    })), /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${iconName}`,
      className: "w-6 h-6 object-contain",
      onError: e => {
        e.target.src = '../common/icons/super_earth.png';
      },
      alt: ""
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[16px] font-normal tracking-widest text-white uppercase"
    }, name === 'None' ? 'Other' : name)), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[16px] text-gray-500 font-mono"
    }, includedCount, "/", itemNames.length), /*#__PURE__*/React.createElement("i", {
      className: `fas fa-chevron-${isExpanded ? 'up' : 'down'} text-[16px] text-gray-600`
    }))), isExpanded && /*#__PURE__*/React.createElement("div", {
      className: "p-2 grid grid-cols-1 md:grid-cols-2 gap-1 border-t border-gray-800 bg-black/20"
    }, itemList.map(item => /*#__PURE__*/React.createElement("div", {
      key: item.item,
      onClick: () => onToggleExclusion(item.item),
      className: "flex items-center gap-3 p-2 rounded hover:bg-white/5 cursor-pointer transition-colors"
    }, /*#__PURE__*/React.createElement("span", {
      className: `w-4 h-4 border rounded flex items-center justify-center transition-all ${!excludedItems.has(item.item) ? 'bg-green-600 border-green-600' : 'border-gray-700'}`
    }, !excludedItems.has(item.item) && /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check text-[16px] text-white"
    })), /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${item.icon}`,
      className: "w-5 h-5 object-contain",
      onError: e => {
        e.target.style.display = 'none';
      },
      alt: ""
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[16px] font-normal text-gray-300"
    }, item.item)))));
  };

  // Warbond data can arrive with comma-joined keys (e.g. "Helldivers Mobilise, Siege Breakers,
  // Polar Patriots") when an item belongs to several warbonds, which collapses them into one bogus
  // row. Split every key into its individual warbonds and dedupe items by name within each, so each
  // source gets its own section and nothing appears twice.
  const normalizeWarbondData = raw => {
    const groups = {}; // warbondName -> Map(itemName -> item)
    Object.entries(raw || {}).forEach(([key, items]) => {
      const list = Array.isArray(items) ? items : Object.values(items || {});
      const names = String(key).split(',').map(s => s.trim()).filter(Boolean);
      (names.length ? names : ['None']).forEach(name => {
        if (!groups[name]) groups[name] = new Map();
        list.forEach(it => {
          if (it && it.item && !groups[name].has(it.item)) groups[name].set(it.item, it);
        });
      });
    });
    const out = {};
    Object.keys(groups).sort((a, b) => (a === 'None') - (b === 'None') || a.localeCompare(b)) // keep "Other" last
    .forEach(name => {
      out[name] = Array.from(groups[name].values());
    });
    return out;
  };
  window.RandomiserSettingsModal = ({
    isOpen,
    onClose,
    settings,
    setSettings,
    data,
    onToggleExclusion,
    onToggleWarbond
  }) => {
    if (!isOpen || !data) return null;
    const warbonds = normalizeWarbondData(data.warbondData);
    const campaigns = normalizeWarbondData(data.campaignData);
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[3000] flex items-center justify-center p-4 bg-black/90",
      onClick: onClose
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-[#050505] border border-yellow-500 rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden",
      onClick: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center p-4 border-b border-gray-800 bg-black"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-xl font-normal text-yellow-500 uppercase tracking-widest"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-cog mr-3"
    }), "Randomiser Settings"), /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: "text-gray-500 hover:text-white text-3xl font-normal transition-colors"
    }, "\xD7")), /*#__PURE__*/React.createElement("div", {
      className: "p-6 overflow-y-auto thin-scrollbar space-y-6"
    }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "text-[16px] font-normal text-gray-500 border-b border-gray-800 mb-4 pb-1 uppercase tracking-[0.2em]"
    }, "Randomiser Logic"), /*#__PURE__*/React.createElement("label", {
      className: "flex items-center group cursor-pointer bg-gray-900/30 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors mb-2"
    }, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      className: "hidden",
      checked: settings.enableOptimisation,
      onChange: () => setSettings(s => ({
        ...s,
        enableOptimisation: !s.enableOptimisation
      }))
    }), /*#__PURE__*/React.createElement("span", {
      className: `w-5 h-5 border-2 rounded mr-4 shrink-0 flex items-center justify-center transition-colors ${settings.enableOptimisation ? 'bg-emerald-500 border-emerald-500' : 'border-gray-700'}`
    }, settings.enableOptimisation && /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check text-[16px] text-black"
    })), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-magic text-emerald-500 mr-3 text-lg w-5 text-center shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-normal text-gray-200 tracking-tight uppercase"
    }, "Enable Auto-Optimisation (Finds ideal loadouts passing thresholds)")), /*#__PURE__*/React.createElement("label", {
      className: "flex items-center group cursor-pointer bg-gray-900/30 p-3 rounded border border-gray-800 hover:border-gray-700 transition-colors"
    }, /*#__PURE__*/React.createElement("input", {
      type: "checkbox",
      className: "hidden",
      checked: settings.limitBackpacks,
      onChange: () => setSettings(s => ({
        ...s,
        limitBackpacks: !s.limitBackpacks
      }))
    }), /*#__PURE__*/React.createElement("span", {
      className: `w-5 h-5 border-2 rounded mr-4 shrink-0 flex items-center justify-center transition-colors ${settings.limitBackpacks ? 'bg-yellow-500 border-yellow-500' : 'border-gray-700'}`
    }, settings.limitBackpacks && /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check text-[16px] text-black"
    })), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-ban text-red-500 mr-3 text-lg w-5 text-center shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-normal text-gray-200 tracking-tight uppercase"
    }, "Exclude duplicate support weapons and backpacks"))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "text-[16px] font-normal text-gray-500 border-b border-gray-800 mb-4 pb-1 uppercase tracking-[0.2em]"
    }, "Warbond"), Object.entries(warbonds).map(([wbName, items]) => /*#__PURE__*/React.createElement(WarbondSection, {
      key: wbName,
      name: wbName,
      items: items,
      iconPrefix: "warbond",
      excludedItems: settings.excludedItems,
      onToggleExclusion: onToggleExclusion,
      onToggleWarbond: onToggleWarbond
    }))), Object.keys(campaigns).length > 0 && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
      className: "text-[16px] font-normal text-gray-500 border-b border-gray-800 mb-4 pb-1 uppercase tracking-[0.2em]"
    }, "Campaign"), Object.entries(campaigns).map(([cpName, items]) => /*#__PURE__*/React.createElement(WarbondSection, {
      key: 'cp-' + cpName,
      name: cpName,
      items: items,
      iconPrefix: "campaign",
      excludedItems: settings.excludedItems,
      onToggleExclusion: onToggleExclusion,
      onToggleWarbond: onToggleWarbond
    })))), /*#__PURE__*/React.createElement("div", {
      className: "p-4 bg-black border-t border-gray-800 shrink-0"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: "w-full bg-yellow-500 hover:bg-yellow-600 text-black font-normal py-3 rounded uppercase tracking-widest text-xs transition-all active:scale-95 shadow-lg shadow-yellow-500/10"
    }, "Close"))));
  };
}

/* ── warnings.jsx ──────────────────────────────────────────────────── */
{
  // --- WARNING EVALUATION LOGIC ---

  window.evaluateLoadoutWarnings = (loadout, dbData, faction, selectedCase, chartStats) => {
    const warnings = [];

    // Safety Check
    if (!loadout || !dbData) return warnings;

    // 1. EXTRACT VALID ITEMS
    const validItems = Object.values(loadout).filter(obj => obj && obj.item && !obj.item.toUpperCase().startsWith('NO '));
    if (validItems.length === 0) return warnings;

    // Helper: DB flags can arrive as 'yes', 1, '1', or true depending on PHP casting
    const isYes = v => v === 'yes' || v === 'Yes' || v == 1 || v === true;

    // 2. DUPLICATE ITEM CHECK
    const itemCounts = {};
    validItems.forEach(obj => {
      const name = obj.item;
      itemCounts[name] = (itemCounts[name] || 0) + 1;
    });
    for (const name in itemCounts) {
      if (itemCounts[name] > 1) {
        warnings.push({
          title: "Duplicate Equipment",
          message: `[${name}] selected multiple times. Multi-carry not permitted.`,
          type: "red"
        });
      }
    }

    // 3. EQUIPMENT CHECKS
    let backpackCount = 0;
    let supportWeaponCount = 0;
    let disposableCount = 0;
    let exosuitCount = 0;
    const backpackItems = [];
    const supportItems = [];
    validItems.forEach(item => {
      const upperName = item.item.toUpperCase();
      if (isYes(item.backpack)) {
        backpackCount++;
        backpackItems.push(item.item);
      }
      if (upperName.includes('EXOSUIT')) exosuitCount++;
      if (isYes(item.support_weapon)) {
        if (isYes(item.disposable)) {
          disposableCount++;
        } else {
          supportWeaponCount++;
          supportItems.push(item.item);
        }
      }
    });
    if (backpackCount > 1) {
      warnings.push({
        title: "Backpack Overload",
        message: `You can only wear one backpack. Responsible items: [${backpackItems.join(', ')}].`,
        type: "red"
      });
    }
    if (exosuitCount > 1) {
      warnings.push({
        title: "Multiple Exosuits",
        message: "Standard mission regulations strictly permit only one Exosuit per loadout.",
        type: "red"
      });
    }
    if (supportWeaponCount > 1) {
      warnings.push({
        title: "Multiple Support Weapons",
        message: `You have multiple non-disposable support weapons selected. Items: [${supportItems.join(', ')}].`,
        type: "red"
      });
    }
    if (supportWeaponCount > 0 && disposableCount > 0) {
      warnings.push({
        title: "Redundant Support Weapon",
        message: "You have a disposable support weapon alongside a standard one. Ensure this is intentional.",
        type: "orange"
      });
    }

    // 4. PERFORMANCE & FACTION CHECKS

    // Short Range Check
    let shortRangeScore = 0;
    validItems.forEach(item => {
      let sr = parseFloat(item.short_range || dbData?.item_metrics?.[item.item]?.short_range || 0);
      if (!isNaN(sr)) shortRangeScore += sr;
    });
    const shortRangePct = shortRangeScore / 45 * 100;
    if (shortRangePct > 0 && shortRangePct < 25) {
      warnings.push({
        title: "Low Short-Range Power",
        message: `Short-range effectiveness is quite low (${shortRangePct.toFixed(0)}%). You may struggle significantly in close quarters.`,
        type: "orange"
      });
    }

    // Dynamic Keys based on Faction
    let spawnerKey, spawnerName, spawnerTarget;
    let eliteKey, eliteName;
    if (faction === 'bugs') {
      spawnerKey = 'hole';
      spawnerName = 'Bug Holes';
      spawnerTarget = 4;
      eliteKey = 'stalker';
      eliteName = 'Stalkers';
    } else if (faction === 'bots') {
      spawnerKey = 'fabricator';
      spawnerName = 'Fabricators';
      spawnerTarget = 3;
      eliteKey = 'gunship';
      eliteName = 'Gunships';
    } else {
      spawnerKey = 'ground_ships_body';
      spawnerName = 'Ground Ships';
      spawnerTarget = 3;
      eliteKey = 'stingray';
      eliteName = 'Stingrays';
    }

    // Spawner Destruction Check
    let spawnerScore = 0;
    const spawnerContributors = [];
    validItems.forEach(item => {
      let score = parseFloat(item[spawnerKey] || 0);
      if (score > 0) {
        spawnerScore += score;
        spawnerContributors.push(item.item);
      }
    });
    if (spawnerScore < spawnerTarget) {
      warnings.push({
        title: `Poor ${spawnerName} Destruction`,
        message: `Total Score: ${spawnerScore.toFixed(1)}. Only [${spawnerContributors.join(', ') || 'None'}] provide demolition. Recommended: ${spawnerTarget.toFixed(1)}+.`,
        type: "orange"
      });
    }

    // Elite Defence Check
    let eliteScore = 0;
    const eliteContributors = [];
    validItems.forEach(item => {
      let score = parseFloat(item[eliteKey] || 0);
      if (score > 0) {
        eliteScore += score;
        eliteContributors.push(item.item);
      }
    });
    const eliteTarget = 3;
    if (eliteScore < eliteTarget) {
      warnings.push({
        title: `Weakness: ${eliteName}`,
        message: `Total Base Score: ${eliteScore.toFixed(1)} — need ${eliteTarget.toFixed(1)}+ to reliably counter them. Sources: [${eliteContributors.join(', ') || 'None'}].`,
        type: "orange"
      });
    }
    return warnings;
  };

  // --- UI COMPONENT ---

  window.WarningsPanel = ({
    warnings
  }) => {
    // Dynamically highlights any text injected inside square brackets [like this] to yellow
    const renderMessage = text => {
      if (!text) return null;
      return text.split(/\[(.*?)\]/g).map((part, i) => {
        if (i % 2 === 1) {
          return /*#__PURE__*/React.createElement("span", {
            key: i,
            className: "text-yellow-400"
          }, part);
        }
        return /*#__PURE__*/React.createElement("span", {
          key: i
        }, part);
      });
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full overflow-y-auto custom-scrollbar bg-black p-[1px] font-sans",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b border-[#222] pb-1 mb-1 text-gray-400 tracking-widest uppercase text-[10px] w-full text-left"
    }, "Active Warnings"), !warnings || warnings.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full opacity-20"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check-circle text-3xl mb-2 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white mt-2"
    }, "Optimal Configuration")) : /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 px-1 mt-1"
    }, warnings.map((w, idx) => {
      const colorClass = w.type === 'red' ? 'text-red-500' : 'text-orange-500';
      // Forced to hazard triangle
      const icon = 'fa-exclamation-triangle';
      return /*#__PURE__*/React.createElement("div", {
        key: idx,
        className: "flex items-start gap-3 animate-in slide-in-from-bottom-2 duration-300"
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${icon} ${colorClass} mt-1 text-sm`
      }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
        className: `${colorClass} text-[18px] uppercase tracking-tighter leading-none mb-1.5`
      }, w.title), /*#__PURE__*/React.createElement("p", {
        className: "text-gray-400 text-[14px] leading-tight font-sans"
      }, renderMessage(w.message))));
    })));
  };
}

/* ── conditions.jsx ────────────────────────────────────────────────── */
{
  window.ConditionEngine = {
    // --- FLAG HELPER (simplified: server pre-merges all item data) ---
    checkFlag: v => {
      return v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
    },
    // --- DB LOOKUP (item_stats only — still separate table with per-part data) ---
    getDbStat: (itemName, dbData, statName) => {
      if (!itemName || !dbData || !dbData.item_stats) return undefined;
      const key = Object.keys(dbData.item_stats).find(k => k.toUpperCase() === itemName.toUpperCase());
      return key ? dbData.item_stats[key][statName] : undefined;
    },
    calculateItemConditionModifiers: (item, dbData, flags, baseHandling) => {
      const type = (item.type || '').toLowerCase();
      const itemName = item.item || '';
      const isSupportWeapon = window.ConditionEngine.checkFlag(item.support_weapon);
      const hasBackpack = window.ConditionEngine.checkFlag(item.backpack);
      const isMelee = window.ConditionEngine.checkFlag(item.melee);
      const isBayonet = window.ConditionEngine.checkFlag(item.bayonet);
      const isOneHanded = window.ConditionEngine.checkFlag(item.one_handed);
      const isDisposable = window.ConditionEngine.checkFlag(item.disposable);
      const isSentry = window.ConditionEngine.checkFlag(item.sentry);
      const isEmplacement = window.ConditionEngine.checkFlag(item.emplacement);
      const isSupportWithoutBackpack = type === 'stratagem' && isSupportWeapon && !hasBackpack;
      const isMeleeOnly = isMelee && !isBayonet;

      // 1. RELOAD MODIFIER CALCULATION
      let reloadSpeedMult = 1.0;
      if (flags.siegeReady && type === 'primary') reloadSpeedMult += 0.3;
      if (flags.epaulettes && type === 'primary') reloadSpeedMult += 0.3;
      if (flags.trueGrit && isSupportWeapon && !isDisposable) reloadSpeedMult += 0.3;

      // 2. METRICS CONDITIONS SCALING 
      let condMult = 1.0;
      let condSteps = [];
      let lightMult = 1.0,
        medMult = 1.0,
        heavyMult = 1.0;
      let lSteps = [],
        mSteps = [],
        hSteps = [];
      if (flags.peakPhysique) {
        if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
          if (baseHandling < 1.0) {
            const val = 1.0 / baseHandling;
            condMult *= val;
            condSteps.push({
              name: "Peak Physique (Handling Normalised)",
              val: val,
              audit: null
            });
          }
        }
        if (isMeleeOnly) {
          condMult *= 1.4;
          condSteps.push({
            name: "Peak Physique (Melee Power)",
            val: 1.4,
            audit: null
          });
        } else if (isBayonet && !isMeleeOnly) {
          lightMult *= 1.2;
          medMult *= 1.2;
          lSteps.push({
            name: "Peak Physique (Bayonet)",
            val: 1.2
          });
          mSteps.push({
            name: "Peak Physique (Bayonet)",
            val: 1.2
          });
        }
      }
      if (flags.trueGrit && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
        if (baseHandling < 1.0) {
          const val = 1.0 + 2.0 / 3.0 * (1.0 / baseHandling - 1.0); // +20 ergo vs Peak Physique's +30
          condMult *= val;
          condSteps.push({
            name: "True Grit (Ergonomics +20)",
            val: val,
            audit: null
          });
        }
      }
      if (flags.epaulettes) {
        if (isMeleeOnly) {
          condMult *= 1.2;
          condSteps.push({
            name: "Epaulettes (Melee Power)",
            val: 1.2,
            audit: null
          });
        } else if (isBayonet && !isMeleeOnly) {
          lightMult *= 1.1;
          medMult *= 1.1;
          lSteps.push({
            name: "Epaulettes (Bayonet)",
            val: 1.1
          });
          mSteps.push({
            name: "Epaulettes (Bayonet)",
            val: 1.1
          });
        }
      }
      if (flags.rockSolid) {
        if (isMeleeOnly) {
          condMult *= 1.4;
          condSteps.push({
            name: "Rock Solid (Melee Power)",
            val: 1.4,
            audit: null
          });
        } else if (isBayonet && !isMeleeOnly) {
          lightMult *= 1.2;
          medMult *= 1.2;
          lSteps.push({
            name: "Rock Solid (Bayonet)",
            val: 1.2
          });
          mSteps.push({
            name: "Rock Solid (Bayonet)",
            val: 1.2
          });
        }
      }
      if (flags.siegeReady) {
        if (type === 'primary' || type === 'secondary' || isSupportWithoutBackpack) {
          let baseAe = parseFloat(item.ammo_economy);
          if (isNaN(baseAe)) baseAe = 1.0;
          let siegeModifier = (1.0 + baseAe) / 2.0;
          if (siegeModifier > 0) {
            let val = 1.0 / siegeModifier;
            condMult *= val;
            condSteps.push({
              name: "Siege Ready (Ammo Eco Norm)",
              val: val,
              audit: null
            });
          }
        }
      }

      // Supply pack strictly ignores disposable items
      if (flags.supplyPack && (type === 'primary' || type === 'secondary' || type === 'grenade' || isSupportWithoutBackpack && !isDisposable)) {
        let baseAe = parseFloat(item.ammo_economy);
        if (isNaN(baseAe)) baseAe = 1.0;
        if (baseAe > 0) {
          let val = 1.0 / baseAe;
          condMult *= val;
          condSteps.push({
            name: "Supply Pack (Ammo Eco Norm)",
            val: val,
            audit: null
          });
        }
      }
      if (flags.unflinching && isSupportWithoutBackpack) {
        condMult *= 1.08;
        condSteps.push({
          name: "Unflinching (Support Power)",
          val: 1.08,
          audit: null
        });
      }
      if (flags.gunslinger && type === 'secondary' && !isMelee) {
        condMult *= 1.15;
        condSteps.push({
          name: "Gunslinger (Draw Power)",
          val: 1.15,
          audit: null
        });
      }
      if (flags.doubleEdge && itemName === 'LAS-17 DOUBLE-EDGE SICKLE') {
        condMult *= 1.5;
        condSteps.push({
          name: "Double Edge (Overheat Power)",
          val: 1.5,
          audit: null
        });
      }
      if (flags.barbarian && itemName === 'CQC-20 BREACHING HAMMER') {
        condMult *= 1.25;
        condSteps.push({
          name: "Barbarian (Hammer Synergy)",
          val: 1.25,
          audit: null
        });
      }
      if (type === 'grenade' && (flags.engineering || flags.integrated)) {
        let mag = parseFloat(item.mags_spare);
        if (isNaN(mag) || mag <= 0) mag = 4;
        let val = (mag + 2) / mag;
        condMult *= val;
        condSteps.push({
          name: `Demolitions Expert (Capacity Scaled: ${mag})`,
          val: val,
          audit: null
        });
      }
      if (flags.oneHandedShield && isOneHanded && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
        condMult *= 1.20;
        condSteps.push({
          name: "One-Handed Shield Synergy",
          val: 1.20,
          audit: null
        });
      }

      // Shielded Turrets synergy applies to sentries AND emplacements and scales based on number of shields equipped
      if (flags.shieldedTurrets && (isSentry || isEmplacement)) {
        let sentryMult = 1.0 + 0.25 * flags.shieldCount;
        condMult *= sentryMult;
        condSteps.push({
          name: "Shielded Turrets Synergy",
          val: sentryMult,
          audit: null
        });
      }
      const conditionsModifierObj = window.T.const(condMult, "Conditions Multiplier", condSteps, condSteps.length > 0 ? "Product of active condition buffs" : "No active condition buffs");
      const classModifiersObj = {
        Light: window.T.const(lightMult, "Light Class Mods", lSteps, lSteps.length ? "Bayonet Mods" : ""),
        Medium: window.T.const(medMult, "Medium Class Mods", mSteps, mSteps.length ? "Bayonet Mods" : ""),
        Heavy: window.T.const(heavyMult, "Heavy Class Mods", hSteps, "")
      };
      return {
        reloadSpeedMult,
        conditionsModifierObj,
        classModifiersObj
      };
    },
    calculateLoadoutElementalBonus: (activeItems, dbData, flags) => {
      let elementalBonus = 0;
      const hasFire = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_fire));
      const hasGas = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_gas));
      const hasArc = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_arc));
      const arcItemCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_arc)).length;
      if (hasFire) {
        if (flags.inflammable || flags.acclimated) elementalBonus += 0.5;else if (flags.desertStormer) elementalBonus += 0.4;
      }
      if (hasGas) {
        if (flags.filtration || flags.acclimated) elementalBonus += 0.5;else if (flags.desertStormer) elementalBonus += 0.4;
      }
      if (hasArc) {
        if (flags.electrical || flags.acclimated) elementalBonus += 0.5;else if (flags.desertStormer) elementalBonus += 0.4;
      }

      // Scaled Defibrillator logic
      if (flags.adrenoDefibrillator && arcItemCount > 0) {
        elementalBonus += 0.3 * arcItemCount;
      }

      // Splash Guard
      if (flags.splashGuard) {
        elementalBonus += 0.2;
      }

      // Kinetic Displacement Mitigation — +0.3 survival per fire item
      const kdFireCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_fire)).length;
      if (flags.kineticDisplacement && kdFireCount > 0) elementalBonus += 0.3 * kdFireCount;

      // Concussive Padding, Hazmat — +0.2 survival per gas item
      const hzGasCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_gas)).length;
      if (flags.hazmat && hzGasCount > 0) elementalBonus += 0.2 * hzGasCount;
      return elementalBonus;
    },
    analyze: (loadout, dbData, faction = 'bugs') => {
      const activeItems = Object.values(loadout).filter(Boolean);
      const armorName = loadout.armour ? (loadout.armour.item || '').toUpperCase() : '';
      const uiData = {
        barbarianItems: [],
        oneHandedShieldItems: [],
        supplyPackItems: [],
        peakPhysiqueItems: [],
        rockSolidItems: [],
        siegeReadyItems: [],
        gunslingerItems: [],
        grenadeItems: [],
        epaulettesItems: [],
        doubleEdgeItems: [],
        unflinchingItems: [],
        tacticalMobilityItems: [],
        survivalBonuses: [],
        shieldedTurretItems: [],
        trueGritItems: [],
        missingDataWarnings: []
      };
      const shieldCount = activeItems.filter(i => {
        const name = (i.item || '').toUpperCase();
        return name.includes('FX-12 SHIELD GENERATOR RELAY') || name.includes('G/SH-39 SHIELD');
      }).length;
      const hasExplosiveWeapon = activeItems.some(i => {
        const isExpl = window.ConditionEngine.checkFlag(i.is_explosive);
        const t = (i.type || '').toLowerCase();
        const isSupp = window.ConditionEngine.checkFlag(i.support_weapon);
        return isExpl && (t === 'primary' || t === 'secondary' || isSupp);
      });
      const flags = {
        engineering: armorName.includes('ENGINEERING KIT') || armorName.includes('CONCUSSIVE PADDING, GRENADIER'),
        kineticDisplacement: armorName.includes('KINETIC DISPLACEMENT MITIGATION'),
        hazmat: armorName.includes('CONCUSSIVE PADDING, HAZMAT'),
        siegeReady: armorName.includes('SIEGE-READY'),
        gunslinger: armorName.includes('GUNSLINGER'),
        inflammable: armorName.includes('INFLAMMABLE'),
        peakPhysique: armorName.includes('PEAK PHYSIQUE'),
        trueGrit: armorName.includes('TRUE GRIT'),
        rockSolid: armorName.includes('ROCK SOLID') || armorName.includes('FORTIFIED'),
        epaulettes: armorName.includes('REINFORCED EPAULETTES'),
        unflinching: armorName.includes('UNFLINCHING'),
        integrated: armorName.includes('INTEGRATED EXPLOSIVES'),
        filtration: armorName.includes('ADVANCED FILTRATION'),
        electrical: armorName.includes('ELECTRICAL CONDUIT'),
        acclimated: armorName.includes('ACCLIMATED'),
        desertStormer: armorName.includes('DESERT STORMER'),
        adrenoDefibrillator: armorName.includes('ADRENO-DEFIBRILLATOR'),
        supplyPack: activeItems.some(i => {
          const nm = (i.item || '').toUpperCase();
          return nm.includes('SUPPLY PACK') || nm.includes('SUPPLY FRV');
        }),
        tacticalMobility: activeItems.some(i => ["LIFT-182 WARP PACK", "LIFT-860 HOVER PACK", "LIFT-850 JUMP PACK"].includes((i.item || '').toUpperCase())),
        doubleEdge: activeItems.some(i => (i.item || '').toUpperCase() === 'LAS-17 DOUBLE-EDGE SICKLE') && armorName.includes('INFLAMMABLE'),
        oneHandedShield: activeItems.some(i => window.ConditionEngine.checkFlag(i.one_handed) && window.ConditionEngine.checkFlag(i.backpack)),
        shieldedTurrets: shieldCount > 0,
        shieldCount: shieldCount,
        barbarian: activeItems.some(i => (i.item || '').toUpperCase() === 'CQC-20 BREACHING HAMMER') && activeItems.some(i => (i.item || '').toUpperCase() === 'LIFT-182 WARP PACK'),
        splashGuard: activeItems.some(i => (i.item || '').toUpperCase() === 'G/SH-39 SHIELD') && hasExplosiveWeapon
      };

      // Label for the ammo-reset section: the specific source(s) actually equipped.
      uiData.supplySource = (() => {
        const p = activeItems.some(i => (i.item || '').toUpperCase().includes('SUPPLY PACK'));
        const f = activeItems.some(i => (i.item || '').toUpperCase().includes('SUPPLY FRV'));
        return p && f ? 'Supply Pack / FRV' : f ? 'Supply FRV' : 'Supply Pack';
      })();
      const getDynamicReloadText = (item, boostVal) => {
        if (window.CalcEngine && window.CalcEngine.calculateReloadModifier) {
          let rMod = window.CalcEngine.calculateReloadModifier(item, boostVal, dbData);
          if (rMod && rMod.val > 1.0) return `Metrics x${rMod.val.toFixed(2)} (Reload x${boostVal.toFixed(2)})`;
        }
        return `Metrics x1.00 (Reload x${boostVal.toFixed(2)})`;
      };

      // Does the item have the item_stats a reload buff needs? Returns the missing keys.
      const reloadDataMissing = (item, name) => {
        const has = k => {
          let v = parseFloat(item[k]);
          if (!isNaN(v)) return true;
          v = parseFloat(window.ConditionEngine.getDbStat(name, dbData, k));
          return !isNaN(v);
        };
        return ['mag_size', 'rpm', 'reload'].filter(k => !has(k));
      };
      activeItems.forEach(item => {
        const name = item.item || "Unknown";
        const type = (item.type || '').toLowerCase();
        const isMelee = window.ConditionEngine.checkFlag(item.melee);
        const isBayonet = window.ConditionEngine.checkFlag(item.bayonet);
        const isMeleeOnly = isMelee && !isBayonet;
        const isSupportWeapon = window.ConditionEngine.checkFlag(item.support_weapon);
        const hasBackpack = window.ConditionEngine.checkFlag(item.backpack);
        const isDisposable = window.ConditionEngine.checkFlag(item.disposable);
        const isSentry = window.ConditionEngine.checkFlag(item.sentry);
        const isEmplacement = window.ConditionEngine.checkFlag(item.emplacement);
        const isOneHanded = window.ConditionEngine.checkFlag(item.one_handed);
        const isSupportWithoutBackpack = type === 'stratagem' && isSupportWeapon && !hasBackpack;
        if (isOneHanded && flags.oneHandedShield && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
          uiData.oneHandedShieldItems.push({
            name,
            boost: "All Metrics x1.20"
          });
        }
        if (flags.supplyPack && (['primary', 'secondary', 'grenade'].includes(type) || isSupportWithoutBackpack && !isDisposable)) {
          let baseAe = parseFloat(item.ammo_economy);
          if (isNaN(baseAe)) baseAe = 1.0;
          if (baseAe > 0) {
            let mult = 1 / baseAe;
            uiData.supplyPackItems.push({
              name,
              boost: `Ammo Economy Modifier (Metrics x${mult.toFixed(2)})`
            });
          }
        }
        if (flags.peakPhysique) {
          let boosts = [];
          if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
            let hd = parseFloat(item.handling) || 1.0;
            if (hd < 1.0) boosts.push(`Handling Normalised (Metrics x${(1 / hd).toFixed(2)})`);
          }
          if (isMeleeOnly) boosts.push("Melee Power x1.40");else if (isBayonet && !isMeleeOnly) boosts.push("Bayonet Power vs L/M x1.20");
          if (boosts.length > 0) uiData.peakPhysiqueItems.push({
            name,
            boost: boosts.join('\n')
          });
        }
        if (flags.rockSolid) {
          if (isMeleeOnly) uiData.rockSolidItems.push({
            name,
            boost: "Melee Power x1.40"
          });else if (isBayonet && !isMeleeOnly) uiData.rockSolidItems.push({
            name,
            boost: "Bayonet Power vs L/M x1.20"
          });
        }
        if (flags.gunslinger && type === 'secondary' && !isMelee) uiData.gunslingerItems.push({
          name,
          boost: "Firepower/Draw x1.15"
        });
        if (flags.epaulettes) {
          let boosts = [];
          if (type === 'primary') boosts.push(getDynamicReloadText(item, 1.3));
          if (isMeleeOnly) boosts.push("Melee Power x1.20");else if (isBayonet && !isMeleeOnly) boosts.push("Bayonet Power vs L/M x1.10");
          if (boosts.length > 0) uiData.epaulettesItems.push({
            name,
            boost: boosts.join('\n')
          });
        }
        if (flags.siegeReady) {
          let boosts = [];
          if (type === 'primary') boosts.push(getDynamicReloadText(item, 1.3));
          let baseAe = parseFloat(item.ammo_economy);
          if (isNaN(baseAe)) baseAe = 1.0;
          let siegeModifier = (1.0 + baseAe) / 2.0;
          if ((type === 'primary' || type === 'secondary' || isSupportWithoutBackpack) && siegeModifier > 0) {
            boosts.push(`Ammo Economy Modifier (Metrics x${(1.0 / siegeModifier).toFixed(2)})`);
          }
          if (boosts.length > 0) uiData.siegeReadyItems.push({
            name,
            boost: boosts.join('\n')
          });
        }
        if (flags.trueGrit) {
          let boosts = [];
          if (isSupportWeapon && !isDisposable) boosts.push(getDynamicReloadText(item, 1.3));
          if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
            let hd = parseFloat(item.handling) || 1.0;
            if (hd < 1.0) boosts.push(`Ergonomics Improved (Metrics x${(1.0 + 2.0 / 3.0 * (1.0 / hd - 1.0)).toFixed(2)})`);
          }
          if (boosts.length > 0) uiData.trueGritItems.push({
            name,
            boost: boosts.join('\n')
          });
        }

        // Missing item_stats data for any active reload buff -> assume x1.00 and warn.
        const _reloadBuff = flags.siegeReady && type === 'primary' || flags.epaulettes && type === 'primary' || flags.trueGrit && isSupportWeapon && !isDisposable;
        if (_reloadBuff) {
          const _miss = reloadDataMissing(item, name);
          if (_miss.length) uiData.missingDataWarnings.push({
            name,
            boost: `Missing ${_miss.join(', ')} in item stats — reload effect assumed x1.00.`
          });
        }
        if (flags.barbarian && name.toUpperCase() === 'CQC-20 BREACHING HAMMER') {
          uiData.barbarianItems.push({
            name,
            boost: "All Metrics x1.25"
          });
        }
        if (type === 'grenade' && (flags.engineering || flags.integrated)) {
          let mag = parseFloat(item.mags_spare);
          if (isNaN(mag)) mag = parseFloat(window.ConditionEngine.getDbStat(name, dbData, 'mags_spare'));
          if (isNaN(mag) || mag <= 0) mag = 4;
          let mult = (mag + 2) / mag;
          uiData.grenadeItems.push({
            name,
            boost: `All Metrics x${mult.toFixed(2)}`
          });
        }
        if (flags.doubleEdge && name.toUpperCase() === 'LAS-17 DOUBLE-EDGE SICKLE') uiData.doubleEdgeItems.push({
          name,
          boost: "Firepower x1.50"
        });
        if (flags.unflinching && isSupportWithoutBackpack) {
          const unflinchVal = faction === 'bots' ? 1.1 : faction === 'squids' ? 1.08 : 1.05;
          uiData.unflinchingItems.push({
            name,
            boost: `Firepower x${unflinchVal.toFixed(2)}`
          });
        }
        if (flags.shieldedTurrets && (isSentry || isEmplacement)) {
          let sentryMult = 1.0 + 0.25 * flags.shieldCount;
          uiData.shieldedTurretItems.push({
            name,
            boost: `All Metrics x${sentryMult.toFixed(2)}`
          });
        }
      });

      // ── Elemental & Hazard Survivability Breakdowns ──
      let hazardBonus = 0;
      const hasFire = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_fire));
      const hasGas = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_gas));
      const hasArc = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_arc));
      const arcItemCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_arc)).length;
      if (hasFire) {
        hazardBonus += flags.inflammable || flags.acclimated ? 0.5 : flags.desertStormer ? 0.4 : 0;
      }
      if (hasGas) {
        hazardBonus += flags.filtration || flags.acclimated ? 0.5 : flags.desertStormer ? 0.4 : 0;
      }
      if (hasArc) {
        hazardBonus += flags.electrical || flags.acclimated ? 0.5 : flags.desertStormer ? 0.4 : 0;
      }
      if (flags.adrenoDefibrillator && arcItemCount > 0) {
        hazardBonus += 0.3 * arcItemCount;
      }
      if (hazardBonus > 0) {
        let affectingItemsCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_fire) || window.ConditionEngine.checkFlag(i.is_gas) || window.ConditionEngine.checkFlag(i.is_arc)).length;
        uiData.survivalBonuses.push({
          name: flags.adrenoDefibrillator ? "Adreno-Defibrillator" : "Hazard Adaptation",
          boost: `Loadout Survival +${hazardBonus.toFixed(2)} (${affectingItemsCount} Item${affectingItemsCount !== 1 ? 's' : ''})`
        });
      }
      if (flags.splashGuard) {
        uiData.survivalBonuses.push({
          name: "Splash Guard",
          boost: `Loadout Survival +0.20`
        });
      }

      // Kinetic Displacement Mitigation — +0.3 per fire item
      const kdFire = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_fire)).length;
      if (flags.kineticDisplacement && kdFire > 0) {
        uiData.survivalBonuses.push({
          name: "Kinetic Displacement Mitigation",
          boost: `Loadout Survival +${(0.3 * kdFire).toFixed(2)} (${kdFire} Fire Item${kdFire !== 1 ? 's' : ''})`
        });
      }

      // Concussive Padding, Hazmat — +0.2 per gas item
      const hzGas = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_gas)).length;
      if (flags.hazmat && hzGas > 0) {
        uiData.survivalBonuses.push({
          name: "Concussive Padding, Hazmat",
          boost: `Loadout Survival +${(0.2 * hzGas).toFixed(2)} (${hzGas} Gas Item${hzGas !== 1 ? 's' : ''})`
        });
      }
      if (flags.tacticalMobility) uiData.tacticalMobilityItems.push({
        name: "Mobility Pack Synergy",
        boost: "Tactical Score x1.20"
      });
      return {
        uiData,
        flags,
        faction
      };
    }
  };
  window.ConditionsPanel = ({
    activeConditions
  }) => {
    const data = activeConditions?.uiData || activeConditions;
    if (!data || Object.keys(data).length === 0) return null;
    const sections = [{
      items: data.barbarianItems,
      icon: 'fa-hammer',
      title: 'Barbarian'
    }, {
      items: data.oneHandedShieldItems,
      icon: 'fa-shield-alt',
      title: '1-h Shield Synergy'
    }, {
      items: data.shieldedTurretItems,
      icon: 'fa-chess-rook',
      title: 'Shielded Turrets'
    }, {
      items: data.peakPhysiqueItems,
      icon: 'fa-dumbbell',
      title: 'Peak Physique'
    }, {
      items: data.rockSolidItems,
      icon: 'fa-mountain',
      title: 'Rock Solid'
    }, {
      items: data.gunslingerItems,
      icon: 'fa-hat-cowboy',
      title: 'Gunslinger'
    }, {
      items: data.epaulettesItems,
      icon: 'fa-user-shield',
      title: 'Reinforced Epaulettes'
    }, {
      items: data.doubleEdgeItems,
      icon: 'fa-bolt',
      title: 'Supercharged Double Edge'
    }, {
      items: data.supplyPackItems,
      icon: 'fa-box-open',
      title: data.supplySource || 'Supply Pack'
    }, {
      items: data.siegeReadyItems,
      icon: 'fa-shield-alt',
      title: 'Siege-Ready'
    }, {
      items: data.trueGritItems,
      img: 'true_grit.png',
      title: 'True Grit'
    }, {
      items: data.grenadeItems,
      icon: 'fa-bomb',
      title: 'Demolitions'
    }, {
      items: data.unflinchingItems,
      icon: 'fa-crosshairs',
      title: 'Unflinching'
    }, {
      items: data.tacticalMobilityItems,
      icon: 'fa-wind',
      title: 'Tactical Mobility'
    }, {
      items: data.survivalBonuses,
      icon: 'fa-medkit',
      title: 'Elemental Resistance'
    }, {
      items: data.missingDataWarnings,
      icon: 'fa-triangle-exclamation',
      title: 'Missing Data',
      warn: true
    }].filter(s => s.items && s.items.length > 0);
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full overflow-y-auto custom-scrollbar bg-black p-[1px] font-sans",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b border-[#222] pb-1 mb-1 text-gray-400 tracking-widest uppercase text-[10px] w-full text-left"
    }, "Active Conditions"), !sections.length ? /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full opacity-20"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bolt text-3xl mb-2 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white mt-2"
    }, "No conditions active")) : /*#__PURE__*/React.createElement("div", {
      className: "space-y-6 px-1 mt-1"
    }, sections.map((section, idx) => /*#__PURE__*/React.createElement("div", {
      key: idx,
      className: "animate-in fade-in slide-in-from-right-4 duration-300"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 mb-1"
    }, section.img ? /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${section.img}`,
      className: "w-5 h-5 object-contain",
      onError: e => {
        e.currentTarget.style.display = 'none';
      }
    }) : /*#__PURE__*/React.createElement("i", {
      className: `fas ${section.icon} ${section.warn ? 'text-orange-400' : 'text-yellow-500'} text-lg w-5 text-center`
    }), /*#__PURE__*/React.createElement("h4", {
      className: `${section.warn ? 'text-orange-400' : 'text-yellow-500'} text-[18px] uppercase tracking-tighter leading-none`
    }, section.title)), /*#__PURE__*/React.createElement("div", {
      className: "pl-4 ml-2.5 border-l border-yellow-500/20 space-y-3 mt-3"
    }, section.items.map((item, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "flex flex-col relative group"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute -left-[17px] top-2 w-3 h-px bg-yellow-500/20 group-hover:bg-yellow-500/50 transition-colors"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-white text-[14px] uppercase leading-none mb-1"
    }, item.name), /*#__PURE__*/React.createElement("span", {
      className: "text-gray-400 font-sans text-[14px] whitespace-pre-wrap leading-snug"
    }, item.boost))))))));
  };
}

/* ── item_persistence.jsx ──────────────────────────────────────────── */
{
  window.usePersistence = (loadout, setLoadout, faction, setFaction, selectedCaseName, setSelectedCaseName, dbData, loading, hasParsedUrl) => {
    const SESSION_KEY = 'helldivers-builder-selections';
    const [hasRestored, setHasRestored] = React.useState(false);

    // --- 1. RESTORE ON INITIAL LOAD ---
    React.useEffect(() => {
      // We only attempt restoration once per session load:
      // - Data must be loaded (loading is false and dbData has items)
      // - We haven't already completed restoration in this session
      if (!loading && dbData?.loadout_items?.length > 0 && !hasRestored) {
        // Safety check: If there's a share link, it MUST take priority.
        // We mark as restored instantly so we start saving the shared loadout instead.
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('v') || urlParams.has('teamdata')) {
          setHasRestored(true);
          return;
        }
        const savedData = sessionStorage.getItem(SESSION_KEY);
        if (savedData) {
          try {
            const {
              faction: savedFaction,
              selections,
              caseName
            } = JSON.parse(savedData);

            // Ensure Factions Sync First
            if (savedFaction && savedFaction !== faction) {
              setFaction(savedFaction);
              // Let the state update finish, the component will re-render, and this effect will fire again safely.
              return;
            }

            // Restore the Scenario / Case Dropdown
            if (caseName && setSelectedCaseName) {
              // Make sure the case actually exists in the current faction database before committing it
              const validCases = dbData.enemy_cases ? dbData.enemy_cases.map(c => c.case_name) : [];
              if (validCases.includes(caseName)) {
                setSelectedCaseName(caseName);
              }
            }

            // Restore Equipment Selections
            if (selections && typeof selections === 'object') {
              const restoredLoadout = {
                ...loadout
              };
              let matchCount = 0;
              Object.entries(selections).forEach(([slotId, itemName]) => {
                const itemObj = dbData.loadout_items.find(i => (i.item || '').toUpperCase() === (itemName || '').toUpperCase());
                if (itemObj) {
                  restoredLoadout[slotId] = itemObj;
                  matchCount++;
                }
              });
              if (matchCount > 0) {
                setLoadout(restoredLoadout);
              }
            }
          } catch (e) {
            console.warn("Persistence Restore Error:", e);
          }
        }

        // Mark as restored so we don't keep overwriting user changes with session data
        setHasRestored(true);
      }
    }, [loading, dbData, hasRestored, faction, setFaction, loadout, setLoadout, setSelectedCaseName]);

    // --- 2. SAVE ON CHANGES ---
    React.useEffect(() => {
      // Only save after the initial restoration check has finished to avoid saving empty states
      if (loading || !hasRestored) return;
      const simplifiedSelections = {};
      Object.keys(loadout).forEach(slotId => {
        if (loadout[slotId]?.item) {
          simplifiedSelections[slotId] = loadout[slotId].item;
        }
      });
      const dataToSave = {
        faction,
        caseName: selectedCaseName,
        // Captures case selections securely
        selections: simplifiedSelections,
        updatedAt: Date.now()
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(dataToSave));
    }, [loadout, faction, selectedCaseName, loading, hasRestored]);
  };
}

/* ── randomiser_persistence.jsx ────────────────────────────────────── */
{
  window.useRandomiserPersistence = (settings, setSettings) => {
    const STORAGE_KEY = 'helldivers-randomiser-settings';
    const [hasRestored, setHasRestored] = React.useState(false);

    // --- 1. RESTORE ONCE ON LOAD ---
    // Settings are self-contained (no DB dependency), so restore immediately on mount.
    React.useEffect(() => {
      if (hasRestored) return;
      if (typeof setSettings === 'function') {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved);
            setSettings(prev => ({
              ...prev,
              enableOptimisation: typeof parsed.enableOptimisation === 'boolean' ? parsed.enableOptimisation : prev.enableOptimisation,
              limitBackpacks: typeof parsed.limitBackpacks === 'boolean' ? parsed.limitBackpacks : prev.limitBackpacks,
              // Rehydrate the exclusion Set from the stored array
              excludedItems: Array.isArray(parsed.excludedItems) ? new Set(parsed.excludedItems) : prev.excludedItems
            }));
          }
        } catch (e) {
          console.warn('Randomiser settings restore error:', e);
        }
      }

      // Mark restored so the save effect can start (and so we never overwrite
      // user changes with stale storage on a later render).
      setHasRestored(true);
    }, [hasRestored, setSettings]);

    // --- 2. SAVE ON CHANGE ---
    // Runs only after restoration so we never persist the default state over a
    // genuinely-saved one before it has been read back.
    React.useEffect(() => {
      if (!hasRestored || !settings) return;
      try {
        const dataToSave = {
          enableOptimisation: !!settings.enableOptimisation,
          limitBackpacks: !!settings.limitBackpacks,
          // Serialize the Set as a plain array
          excludedItems: Array.from(settings.excludedItems || []),
          updatedAt: Date.now()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
      } catch (e) {
        console.warn('Randomiser settings save error:', e);
      }
    }, [settings, hasRestored]);
  };
}

/* ── inspector.jsx ─────────────────────────────────────────────────── */
{
  const {
    useState
  } = React;

  // --- Trace Builder Engine ---
  window.T = {
    isTracking: false,
    raw: (val, label) => {
      const v = parseFloat(val) || 0;
      if (!window.T.isTracking) return {
        val: v,
        audit: {
          label
        }
      };
      return {
        val: v,
        audit: {
          label,
          steps: [{
            name: "Database Source",
            val: "RAW_DATA"
          }],
          formula: null
        }
      };
    },
    const: (val, label, steps = [], formula = null) => {
      if (!window.T.isTracking) return {
        val,
        audit: {
          label
        }
      };
      return {
        val,
        audit: {
          label,
          steps,
          formula
        }
      };
    },
    engine: (caseRows, enemy, schema) => {
      const results = {};
      if (schema.sources) {
        Object.entries(schema.sources).forEach(([key, rowKey]) => {
          const rawVal = caseRows.find(r => r.factor === rowKey)?.[enemy];
          results[key] = window.T.raw(rawVal, key.replace(/_/g, ' '));
        });
      }
      if (schema.derived) {
        Object.entries(schema.derived).forEach(([key, definition]) => {
          const [leftInput, op, rightInput, label] = definition;
          const left = typeof leftInput === 'string' ? results[leftInput] : leftInput;
          const right = typeof rightInput === 'string' ? results[rightInput] : rightInput;
          if (op === '*') results[key] = window.T.multiply(left, right, label);
          if (op === '/') results[key] = window.T.divide(left, right, label);
          if (op === '+') results[key] = window.T.add(left, right, label);
        });
      }
      return results;
    },
    sum: (items, label, description) => {
      const total = items.reduce((acc, item) => acc + item.val, 0);
      if (!window.T.isTracking) return {
        val: total,
        audit: {
          label
        }
      };
      return {
        val: total,
        audit: {
          label,
          steps: items.map(item => ({
            name: item.audit?.label,
            val: item.val,
            audit: item.audit
          })),
          formula: description || `Σ(${items.length} Components)`
        }
      };
    },
    multiply: (a, b, label) => {
      const val = a.val * b.val;
      if (!window.T.isTracking) return {
        val,
        audit: {
          label
        }
      };
      return {
        val,
        audit: {
          label,
          steps: [{
            name: a.audit?.label,
            val: a.val,
            audit: a.audit
          }, {
            name: b.audit?.label,
            val: b.val,
            audit: b.audit
          }],
          formula: `${a.audit?.label} [${a.val.toFixed(2)}] × ${b.audit?.label} [${b.val.toFixed(2)}]`
        }
      };
    },
    divide: (a, b, label) => {
      const val = b.val !== 0 ? a.val / b.val : 0;
      if (!window.T.isTracking) return {
        val,
        audit: {
          label
        }
      };
      return {
        val,
        audit: {
          label,
          steps: [{
            name: a.audit?.label,
            val: a.val,
            audit: a.audit
          }, {
            name: b.audit?.label,
            val: b.val,
            audit: b.audit
          }],
          formula: `${a.audit?.label} [${a.val.toFixed(2)}] ÷ ${b.audit?.label} [${b.val.toFixed(2)}]`
        }
      };
    },
    add: (a, b, label) => {
      const val = a.val + b.val;
      if (!window.T.isTracking) return {
        val,
        audit: {
          label
        }
      };
      return {
        val,
        audit: {
          label,
          steps: [{
            name: a.audit?.label,
            val: a.val,
            audit: a.audit
          }, {
            name: b.audit?.label,
            val: b.val,
            audit: b.audit
          }],
          formula: `${a.audit?.label} [${a.val.toFixed(2)}] + ${b.audit?.label} [${b.val.toFixed(2)}]`
        }
      };
    },
    buildFormula: (components, resultName) => {
      if (!window.T.isTracking) return "";
      if (components.length === 0) return "0";
      const sum = components.reduce((acc, c) => acc + c.val, 0);
      return components.map(c => `${c.labelName || c.enemyName || c.audit?.label} [${c.val.toFixed(2)}]`).join(' + ') + ` = ${resultName} [${sum.toFixed(2)}]`;
    }
  };

  // --- DEPTH THEME COLORS ---
  const DEPTH_THEMES = [{
    accent: '#818cf8',
    border: 'border-indigo-500/30',
    bg: 'bg-indigo-950/20',
    label: 'text-indigo-400',
    tag: 'bg-indigo-500/15 text-indigo-300'
  }, {
    accent: '#34d399',
    border: 'border-emerald-500/30',
    bg: 'bg-emerald-950/20',
    label: 'text-emerald-400',
    tag: 'bg-emerald-500/15 text-emerald-300'
  }, {
    accent: '#fbbf24',
    border: 'border-amber-500/30',
    bg: 'bg-amber-950/20',
    label: 'text-amber-400',
    tag: 'bg-amber-500/15 text-amber-300'
  }, {
    accent: '#fb7185',
    border: 'border-rose-500/30',
    bg: 'bg-rose-950/20',
    label: 'text-rose-400',
    tag: 'bg-rose-500/15 text-rose-300'
  }, {
    accent: '#c084fc',
    border: 'border-purple-500/30',
    bg: 'bg-purple-950/20',
    label: 'text-purple-400',
    tag: 'bg-purple-500/15 text-purple-300'
  }];

  // --- FORMAT HELPERS ---
  const formatNum = v => {
    if (v === null || v === undefined) return '-';
    if (typeof v === 'string') return v;
    return v.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    });
  };
  const FormulaText = ({
    text
  }) => {
    if (!text) return null;
    const parts = text.split(/(\[.*?\])/g);
    return /*#__PURE__*/React.createElement("span", null, parts.map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        return /*#__PURE__*/React.createElement("span", {
          key: i,
          className: "text-yellow-400 font-semibold"
        }, part);
      }
      return /*#__PURE__*/React.createElement("span", {
        key: i
      }, part);
    }));
  };

  // --- RECURSIVE TRACE SECTION ---
  const TraceSection = ({
    steps,
    formula,
    label,
    depth = 0
  }) => {
    const [isExpanded, setIsExpanded] = useState(depth < 2);
    const theme = DEPTH_THEMES[depth % DEPTH_THEMES.length];
    return /*#__PURE__*/React.createElement("div", {
      className: `mt-2 border-l-2 ${theme.border}`,
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: `flex items-center justify-between cursor-pointer px-3 py-2 ${theme.bg} hover:brightness-125 transition-all`,
      onClick: () => setIsExpanded(!isExpanded)
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas fa-chevron-right text-[10px] transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''} ${theme.label}`
    }), /*#__PURE__*/React.createElement("span", {
      className: `text-[12px] uppercase tracking-wider font-medium ${theme.label}`
    }, label || 'Calculation Step')), formula && !isExpanded && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-white/20 italic truncate max-w-[140px]"
    }, formula.substring(0, 30), "...")), isExpanded && /*#__PURE__*/React.createElement("div", {
      className: "px-3 py-2 space-y-2"
    }, steps && steps.map((step, i) => /*#__PURE__*/React.createElement("div", {
      key: i
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-baseline justify-between gap-3 py-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[12px] text-gray-400 uppercase tracking-wide"
    }, step.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[14px] text-white font-semibold tabular-nums shrink-0"
    }, formatNum(step.val))), step.formula && /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] text-gray-500 italic pl-3 pb-1 border-l-2 border-white/5"
    }, /*#__PURE__*/React.createElement(FormulaText, {
      text: step.formula
    })), step.audit && step.audit.steps && /*#__PURE__*/React.createElement(TraceSection, {
      steps: step.audit.steps,
      formula: step.audit.formula,
      label: step.name,
      depth: depth + 1
    }))), formula && /*#__PURE__*/React.createElement("div", {
      className: `pt-2 mt-1 border-t border-white/5 text-[12px] italic ${theme.label}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-gray-600 uppercase tracking-wider mr-2"
    }, "Result:"), /*#__PURE__*/React.createElement(FormulaText, {
      text: formula
    }))));
  };

  // --- MAIN INSPECTOR PANEL ---
  const InspectorPanel = ({
    activeTrace
  }) => {
    if (!activeTrace || !activeTrace.audit?.steps) {
      return null;
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "p-3",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b border-white/10 pb-3 mb-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[14px] text-blue-400 font-semibold uppercase tracking-wide mb-1"
    }, activeTrace.audit.label), /*#__PURE__*/React.createElement("div", {
      className: "flex items-baseline gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-gray-500 uppercase tracking-wider"
    }, "Result"), /*#__PURE__*/React.createElement("span", {
      className: "text-[22px] text-emerald-400 font-semibold tabular-nums"
    }, formatNum(activeTrace.val)))), /*#__PURE__*/React.createElement(TraceSection, {
      steps: activeTrace.audit.steps,
      formula: activeTrace.audit.formula,
      label: activeTrace.audit.label,
      depth: 0
    }));
  };
  window.InspectorPanel = InspectorPanel;
}

/* ── data_views.jsx ────────────────────────────────────────────────── */
{
  // SHARED CONFIG

  const CLASS_CONFIG = [{
    id: 'Light',
    abrv: 'L',
    hex: '#10b981',
    text: 'text-emerald-500',
    textDim: 'text-emerald-500/50',
    bar: 'bg-emerald-500',
    bg: 'bg-emerald-500/5',
    border: 'border-emerald-500/20',
    rawBg: 'bg-emerald-950/10',
    contribText: 'text-emerald-400',
    contribBg: 'bg-emerald-950/20',
    ratioBg: 'bg-emerald-950/5',
    classBg: 'bg-emerald-950/10',
    maxBg: 'bg-emerald-900/10',
    maxLabel: 'text-emerald-500/70',
    maxVal: 'text-emerald-400',
    barFull: 'bg-emerald-500 text-emerald-950'
  }, {
    id: 'Medium',
    abrv: 'M',
    hex: '#eab308',
    text: 'text-yellow-500',
    textDim: 'text-yellow-500/50',
    bar: 'bg-yellow-500',
    bg: 'bg-yellow-500/5',
    border: 'border-yellow-500/20',
    rawBg: 'bg-yellow-950/10',
    contribText: 'text-yellow-400',
    contribBg: 'bg-yellow-950/20',
    ratioBg: 'bg-yellow-950/5',
    classBg: 'bg-yellow-950/10',
    maxBg: 'bg-yellow-900/10',
    maxLabel: 'text-yellow-500/70',
    maxVal: 'text-yellow-400',
    barFull: 'bg-yellow-500 text-yellow-950'
  }, {
    id: 'Heavy',
    abrv: 'H',
    hex: '#ef4444',
    text: 'text-red-500',
    textDim: 'text-red-500/50',
    bar: 'bg-red-500',
    bg: 'bg-red-500/5',
    border: 'border-red-500/20',
    rawBg: 'bg-red-950/10',
    contribText: 'text-red-400',
    contribBg: 'bg-red-950/20',
    ratioBg: 'bg-red-950/5',
    classBg: 'bg-red-950/10',
    maxBg: 'bg-red-900/10',
    maxLabel: 'text-red-500/70',
    maxVal: 'text-red-400',
    barFull: 'bg-red-600 text-white'
  }];
  const SUPPORT_CONFIG = [{
    id: 'survival',
    label: 'Total Survival',
    short: 'Surv',
    color: 'text-teal-400',
    border: 'border-teal-500/20',
    bg: 'bg-teal-500/5',
    bar: 'bg-teal-500'
  }, {
    id: 'utility',
    label: 'Total Utility',
    short: 'Util',
    color: 'text-cyan-400',
    border: 'border-cyan-500/20',
    bg: 'bg-cyan-500/5',
    bar: 'bg-cyan-500'
  }, {
    id: 'control',
    label: 'Total Control',
    short: 'Ctrl',
    color: 'text-indigo-400',
    border: 'border-indigo-500/20',
    bg: 'bg-indigo-500/5',
    bar: 'bg-indigo-500'
  }, {
    id: 'tactical',
    label: 'Total Tactical',
    short: 'Tact',
    color: 'text-violet-400',
    border: 'border-violet-500/20',
    bg: 'bg-violet-500/5',
    bar: 'bg-violet-500'
  }];
  const PLAYSTYLE_CONFIG = [{
    id: 'surge_power',
    label: 'Surge Power',
    color: 'text-amber-400',
    border: 'border-amber-500/20',
    bg: 'bg-amber-500/5',
    bar: 'bg-amber-500'
  }, {
    id: 'danger',
    label: 'Danger',
    color: 'text-rose-400',
    border: 'border-rose-500/20',
    bg: 'bg-rose-500/5',
    bar: 'bg-rose-500'
  }, {
    id: 'short_range',
    label: 'Short Range',
    color: 'text-orange-400',
    border: 'border-orange-500/20',
    bg: 'bg-orange-500/5',
    bar: 'bg-orange-500'
  }, {
    id: 'medium_range',
    label: 'Medium Range',
    color: 'text-sky-400',
    border: 'border-sky-500/20',
    bg: 'bg-sky-500/5',
    bar: 'bg-sky-500'
  }, {
    id: 'long_range',
    label: 'Long Range',
    color: 'text-teal-400',
    border: 'border-teal-500/20',
    bg: 'bg-teal-500/5',
    bar: 'bg-teal-500'
  }, {
    id: 'tempo',
    label: 'Tempo',
    color: 'text-fuchsia-400',
    border: 'border-fuchsia-500/20',
    bg: 'bg-fuchsia-500/5',
    bar: 'bg-fuchsia-500'
  }];

  // Aggregates column groups — drives header and cell rendering via loops
  const AGG_COL_GROUPS = [{
    suffix: 'FP',
    key: 'sums',
    textKey: 'text',
    bgKey: 'rawBg'
  }, {
    suffix: 'Contrib',
    key: 'contribs',
    textKey: 'contribText',
    bgKey: 'contribBg',
    title: 'Scaled to Max 15'
  }, {
    suffix: 'Ratio',
    key: 'ratios',
    textKey: 'textDim',
    bgKey: 'ratioBg',
    title: 'Scaled to 1.0',
    precision: 3
  }, {
    suffix: 'Class',
    key: 'inClass',
    textKey: 'textDim',
    bgKey: 'classBg',
    title: 'Contribution vs Max Class FP',
    precision: 3
  }];

  // SHARED COMPONENTS

  const EmptyState = ({
    text = 'Select Scenario...'
  }) => /*#__PURE__*/React.createElement("div", {
    className: "h-full flex items-center justify-center text-white/5 italic text-xs uppercase tracking-[0.4em]"
  }, text);
  const ItemCell = ({
    item,
    size = 'lg'
  }) => {
    const imgCls = size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';
    const nameCls = size === 'lg' ? 'text-[14px]' : 'text-[12px]';
    const typeCls = size === 'lg' ? 'text-[11px]' : 'text-[9px]';
    return /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, item.icon ? /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${item.icon}`,
      className: `${imgCls} object-contain drop-shadow-md shrink-0`,
      onError: e => e.target.style.display = 'none'
    }) : /*#__PURE__*/React.createElement("div", {
      className: `${imgCls} bg-white/5 rounded-sm shrink-0`
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col"
    }, /*#__PURE__*/React.createElement("span", {
      className: `font-normal text-white uppercase ${nameCls} leading-tight whitespace-nowrap group-hover:text-blue-400 transition-colors`
    }, item.item), /*#__PURE__*/React.createElement("span", {
      className: `${typeCls} text-gray-500 font-normal uppercase tracking-widest whitespace-nowrap mt-0.5`
    }, item.type)));
  };
  const AuditValue = React.memo(({
    data,
    precision = 2,
    suffix = ""
  }) => {
    const isTraceable = data && typeof data === 'object' && 'audit' in data;
    const value = isTraceable ? data.val : data;
    const handleMouseEnter = React.useCallback(() => {
      if (isTraceable && window.setSidebarTrace) window.setSidebarTrace(data);
    }, [isTraceable, data]);
    if (value === null || value === undefined) return /*#__PURE__*/React.createElement("span", {
      className: "opacity-10"
    }, "-");
    return /*#__PURE__*/React.createElement("div", {
      className: `inline-block transition-all ${isTraceable ? 'cursor-help hover:text-blue-400 border-b border-white/5 hover:border-blue-500/50' : ''}`,
      onMouseEnter: handleMouseEnter
    }, /*#__PURE__*/React.createElement("span", {
      className: ""
    }, typeof value === 'number' ? value.toFixed(precision) : value, suffix));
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

  window.LoadoutItemsView = React.memo(({
    loadout
  }) => {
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
      return items.map(baseItem => ({
        ...findFirst(db.item_stats, baseItem.item),
        ...baseItem
      }));
    }, [deferredLoadout, window.dbData]);
    const tableData = React.useMemo(() => {
      if (!activeItems.length || !window.dbData) return null;
      const db = window.dbData;
      const getKeysSafe = obj => {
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
      return [{
        title: 'Item Scores & Properties',
        keys: gScores,
        color: 'text-blue-400',
        bg: 'bg-blue-950/30',
        border: 'border-blue-500/30'
      }, {
        title: 'Item Stats (Ballistics)',
        keys: gStats,
        color: 'text-amber-400',
        bg: 'bg-amber-950/30',
        border: 'border-amber-500/30'
      }].filter(g => g.keys.length > 0);
    }, [activeItems, window.dbData]);
    if (!tableData) return /*#__PURE__*/React.createElement(EmptyState, {
      text: "No items selected."
    });
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-auto custom-scrollbar"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full text-left border-collapse table-auto min-w-max font-sans font-normal"
    }, /*#__PURE__*/React.createElement("thead", {
      className: "sticky top-0 z-20"
    }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
      rowSpan: 2,
      className: "p-4 border-r border-b border-[#222] min-w-[200px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] uppercase font-normal tracking-widest text-gray-500"
    }, "Equipment")), tableData.map(g => /*#__PURE__*/React.createElement("th", {
      key: g.title,
      colSpan: g.keys.length,
      className: `p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap ${g.border} ${g.color} ${g.bg}`
    }, g.title))), /*#__PURE__*/React.createElement("tr", null, tableData.map(g => g.keys.map(key => /*#__PURE__*/React.createElement("th", {
      key: key,
      className: `p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 ${g.color} whitespace-nowrap bg-[#0a0a0a]`
    }, key.replace(/_/g, ' ')))))), /*#__PURE__*/React.createElement("tbody", {
      className: "text-[13px] text-gray-300 divide-y divide-[#111]"
    }, activeItems.map((item, idx) => /*#__PURE__*/React.createElement("tr", {
      key: idx,
      className: "hover:bg-white/[0.02] transition-colors group"
    }, /*#__PURE__*/React.createElement("td", {
      className: "p-3 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"
    }, /*#__PURE__*/React.createElement(ItemCell, {
      item: item
    })), tableData.map(g => g.keys.map(key => {
      const val = item[key];
      const isEmpty = val === null || val === undefined || val === '';
      return /*#__PURE__*/React.createElement("td", {
        key: `${idx}-${key}`,
        className: `p-3 px-4 text-center border-r border-[#111] whitespace-nowrap ${isEmpty ? 'text-gray-700' : ''}`
      }, !isEmpty ? typeof val === 'number' ? val.toLocaleString(undefined, {
        maximumFractionDigits: 2
      }) : val : '-');
    }))))))));
  });

  // VIEW: ENEMY WEIGHTS

  window.EnemyWeightsView = React.memo(({
    enemyCases,
    selectedCaseName
  }) => {
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getEnemyWeights(enemyCases, deferredCase), [enemyCases, deferredCase]);
    if (!data) return /*#__PURE__*/React.createElement(EmptyState, {
      text: "Initialize Scenario..."
    });
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-auto custom-scrollbar"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full text-left border-collapse table-fixed min-w-[1300px]"
    }, /*#__PURE__*/React.createElement("thead", {
      className: "sticky top-0 bg-black z-10 border-b border-white/5"
    }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
      className: "p-3 text-[9px] uppercase font-normal text-white/20 w-36 border-r border-white/5"
    }, "Factor"), data.formattedEnemies.map((name, i) => /*#__PURE__*/React.createElement("th", {
      key: data.enemies[i],
      className: "p-2 text-[9px] uppercase font-normal text-white/50 text-center border-r border-white/5 whitespace-normal"
    }, name)))), /*#__PURE__*/React.createElement("tbody", {
      className: " text-[10px] text-white/40 divide-y divide-white/5"
    }, data.sortedRows.map(row => /*#__PURE__*/React.createElement("tr", {
      key: row.factor,
      className: "hover:bg-white/[0.02] group transition-colors"
    }, /*#__PURE__*/React.createElement("td", {
      className: "p-3 border-r border-white/5 font-normal text-white uppercase text-[8px] bg-black sticky left-0 z-20 group-hover:text-blue-500"
    }, data.formattedFactors[row.factor]), data.enemies.map(enemy => {
      const cellData = data.enemyResults[enemy][row.factor];
      const val = cellData?.val !== undefined ? cellData.val : cellData;
      const color = row.factor === 'is_enabled' ? val === 1 ? 'text-emerald-500' : 'text-red-900/20' : row.factor.includes('norm') && val >= 1 ? 'text-blue-400 font-normal' : '';
      return /*#__PURE__*/React.createElement("td", {
        key: enemy,
        className: `p-3 border-r border-white/5 text-center ${color}`
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: cellData,
        precision: row.factor === 'is_enabled' ? 0 : 3
      }));
    })))))));
  });

  // VIEW: FACTION WEIGHTS

  window.FactionWeightsView = React.memo(({
    dbData = {},
    selectedCaseName
  }) => {
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getFactionWeights(dbData.enemy_cases, dbData.enemy_map, deferredCase), [dbData, deferredCase]);
    if (!deferredCase || !data) return /*#__PURE__*/React.createElement(EmptyState, null);
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      // MOBILE: vertical stacked cards
      return /*#__PURE__*/React.createElement("div", {
        className: "h-full flex flex-col bg-black font-sans"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex-grow overflow-y-auto custom-scrollbar p-3 space-y-3 pb-32"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full h-6 flex text-[10px] font-normal overflow-hidden rounded-sm"
      }, CLASS_CONFIG.map(cls => data.ratios[cls.id].val > 0 && /*#__PURE__*/React.createElement("div", {
        key: cls.id,
        className: `flex items-center justify-center transition-all duration-700 ${cls.barFull}`,
        style: {
          width: `${data.ratios[cls.id].val * 100}%`
        }
      }, data.ratios[cls.id].val > 0.04 && `${(data.ratios[cls.id].val * 100).toFixed(1)}%`))), /*#__PURE__*/React.createElement("div", {
        className: "bg-white/[0.02] border border-white/5 p-4 flex flex-col items-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] uppercase tracking-[0.2em] text-white/50 mb-1"
      }, "Total QTF"), /*#__PURE__*/React.createElement("div", {
        className: "text-3xl text-white"
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: data.Total,
        precision: 2
      }))), CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("div", {
        key: cls.id,
        className: `border ${cls.border} overflow-hidden`
      }, /*#__PURE__*/React.createElement("div", {
        className: `${cls.bg} px-3 py-2 flex items-center justify-between`
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[10px] uppercase tracking-widest ${cls.text}`
      }, cls.id), /*#__PURE__*/React.createElement("span", {
        className: `text-lg ${cls.text}`
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: data.sums[cls.id],
        precision: 2
      }))), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-3 divide-x divide-white/5 bg-black"
      }, /*#__PURE__*/React.createElement("div", {
        className: "p-3 flex flex-col items-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[8px] uppercase tracking-wider ${cls.textDim} mb-0.5`
      }, "Ratio"), /*#__PURE__*/React.createElement("span", {
        className: "text-[13px] text-gray-300"
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: data.ratios[cls.id],
        precision: 3
      }))), /*#__PURE__*/React.createElement("div", {
        className: "p-3 flex flex-col items-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[8px] uppercase tracking-wider ${cls.maxLabel} mb-0.5`
      }, "Max FP"), /*#__PURE__*/React.createElement("span", {
        className: `text-[13px] ${cls.maxVal}`
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: data.maxes[cls.id],
        precision: 2
      }))), /*#__PURE__*/React.createElement("div", {
        className: "p-3 flex flex-col items-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] uppercase tracking-wider text-white/30 mb-0.5"
      }, "Total FP"), /*#__PURE__*/React.createElement("span", {
        className: "text-[13px] text-white"
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: data.MaxFp,
        precision: 2
      }))))))));
    }

    // DESKTOP: original 4-column grid layout
    const StatRow = ({
      label,
      dataKey,
      textKey,
      format = 2
    }) => /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-4 border-b border-white/5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-5 border-r border-white/5 flex flex-col items-center justify-center"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-normal uppercase tracking-widest mb-1 text-gray-500"
    }, label), /*#__PURE__*/React.createElement("div", {
      className: "text-2xl font-normal text-gray-500"
    }, dataKey === 'ratios' ? '1.000' : /*#__PURE__*/React.createElement(AuditValue, {
      data: data.MaxFp,
      precision: 2
    }))), CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("div", {
      key: cls.id,
      className: `p-5 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5 ${dataKey === 'maxes' ? cls.maxBg : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-[9px] font-normal uppercase tracking-widest mb-1 ${cls[textKey] || cls.text}`
    }, dataKey === 'maxes' ? `Max ${cls.id} FP` : `${cls.id} ${label}`), /*#__PURE__*/React.createElement("div", {
      className: `text-2xl font-normal group-hover:text-blue-400 ${dataKey === 'maxes' ? cls.maxVal : 'text-gray-300'}`
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data[dataKey][cls.id],
      precision: format
    })))));
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black font-sans"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow p-6 flex items-center justify-center overflow-y-auto"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-6xl flex flex-col bg-black overflow-hidden border border-white/5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-8 flex text-xs font-normal border-b border-white/5"
    }, CLASS_CONFIG.map(cls => data.ratios[cls.id].val > 0 && /*#__PURE__*/React.createElement("div", {
      key: cls.id,
      className: `flex items-center justify-center transition-all duration-700 ${cls.barFull}`,
      style: {
        width: `${data.ratios[cls.id].val * 100}%`
      }
    }, data.ratios[cls.id].val > 0.04 && `${(data.ratios[cls.id].val * 100).toFixed(1)}%`))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-4 border-b border-white/5 relative"
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-8 border-r border-white/5 flex flex-col items-center justify-center group hover:bg-white/5 relative"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-normal uppercase tracking-[0.2em] mb-2 text-white/50"
    }, "Total QTF"), /*#__PURE__*/React.createElement("div", {
      className: "text-5xl font-normal text-white group-hover:text-blue-400"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data.Total,
      precision: 2
    }))), CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("div", {
      key: cls.id,
      className: "p-8 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5"
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-[10px] font-normal uppercase tracking-[0.2em] mb-2 ${cls.text}`
    }, cls.id, " QTF"), /*#__PURE__*/React.createElement("div", {
      className: "text-5xl font-normal text-white group-hover:text-blue-400"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data.sums[cls.id],
      precision: 2
    }))))), /*#__PURE__*/React.createElement(StatRow, {
      label: "Ratio",
      dataKey: "ratios",
      textKey: "textDim",
      format: 3
    }), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-6 border-r border-white/5 flex flex-col items-center justify-center group relative bg-white/5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-normal uppercase tracking-widest mb-1 text-white/50"
    }, "Total Firepower"), /*#__PURE__*/React.createElement("div", {
      className: "text-3xl font-normal text-white group-hover:text-blue-400"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data.MaxFp,
      precision: 2
    }))), CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("div", {
      key: cls.id,
      className: `p-6 border-r border-white/5 last:border-0 flex flex-col items-center justify-center group hover:bg-white/5 ${cls.maxBg}`
    }, /*#__PURE__*/React.createElement("span", {
      className: `text-[9px] font-normal uppercase tracking-widest mb-1 ${cls.maxLabel}`
    }, "Max ", cls.id, " FP"), /*#__PURE__*/React.createElement("div", {
      className: `text-3xl font-normal group-hover:text-blue-400 ${cls.maxVal}`
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data.maxes[cls.id],
      precision: 2
    }))))))));
  });

  // SHARED: BASE INTERACTION TABLE (used by Weighted + Factored views)

  const BaseInteractionTable = ({
    data,
    title,
    themeText,
    themeBg,
    themeBorder,
    valueKey,
    showModifiers = false
  }) => {
    if (!data || !data.itemRows.length) return /*#__PURE__*/React.createElement(EmptyState, {
      text: "No scenario data available."
    });
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-auto custom-scrollbar"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full text-left border-collapse table-auto min-w-max font-sans font-normal"
    }, /*#__PURE__*/React.createElement("thead", {
      className: "sticky top-0 z-20"
    }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
      rowSpan: 2,
      className: "p-4 border-r border-b border-[#222] min-w-[200px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] uppercase font-normal tracking-widest text-gray-500"
    }, "Equipment")), showModifiers && /*#__PURE__*/React.createElement("th", {
      colSpan: 3,
      className: "p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap border-amber-500/30 text-amber-500 bg-amber-950/30"
    }, "Item Modifiers"), /*#__PURE__*/React.createElement("th", {
      colSpan: data.validEnemies.length,
      className: `p-2 text-[11px] uppercase font-normal text-center border-r border-b whitespace-nowrap ${themeBorder} ${themeText} ${themeBg}`
    }, title)), /*#__PURE__*/React.createElement("tr", null, showModifiers && ['Limit Use', 'Ammo Eco', 'Handling'].map(l => /*#__PURE__*/React.createElement("th", {
      key: l,
      className: "p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 text-amber-500/80 whitespace-nowrap bg-[#0a0a0a]"
    }, l)), data.validEnemies.map((enemy, i) => /*#__PURE__*/React.createElement("th", {
      key: enemy,
      className: `p-2 px-4 text-[10px] uppercase font-normal text-center border-r border-b border-white/5 ${themeText} whitespace-nowrap bg-[#0a0a0a]`
    }, data.formattedEnemies[i])))), /*#__PURE__*/React.createElement("tbody", {
      className: "text-[13px] text-gray-300 divide-y divide-[#111]"
    }, data.itemRows.map((row, idx) => /*#__PURE__*/React.createElement("tr", {
      key: idx,
      className: "hover:bg-white/[0.02] transition-colors group"
    }, /*#__PURE__*/React.createElement("td", {
      className: "p-3 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"
    }, /*#__PURE__*/React.createElement(ItemCell, {
      item: row.item
    })), showModifiers && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("td", {
      className: "p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80"
    }, row.lu?.toFixed(2) || '-'), /*#__PURE__*/React.createElement("td", {
      className: "p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80"
    }, row.ae?.toFixed(2) || '-'), /*#__PURE__*/React.createElement("td", {
      className: "p-3 px-4 text-center border-r border-[#111] whitespace-nowrap text-amber-500/80"
    }, row.hn?.toFixed(2) || '-')), data.validEnemies.map(enemy => {
      const valObj = row[valueKey][enemy];
      return /*#__PURE__*/React.createElement("td", {
        key: enemy,
        className: `p-3 px-4 text-center border-r border-[#111] whitespace-nowrap ${!valObj || valObj.val === 0 ? 'text-gray-700' : ''}`
      }, valObj && valObj.val !== 0 ? /*#__PURE__*/React.createElement(AuditValue, {
        data: valObj,
        precision: 2
      }) : '-');
    })))))));
  };

  // VIEWS: WEIGHTED RAW + FACTORED (share same data fetch, differ in display)

  const makeWeightedView = (title, themeText, themeBg, themeBorder, valueKey, showModifiers) => React.memo(({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction
  }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getWeightedItems(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    return /*#__PURE__*/React.createElement(BaseInteractionTable, {
      data: data,
      title: title,
      themeText: themeText,
      themeBg: themeBg,
      themeBorder: themeBorder,
      valueKey: valueKey,
      showModifiers: showModifiers
    });
  });
  window.WeightedItemsView = makeWeightedView("Raw Enemy Interactions", "text-rose-400", "bg-rose-950/30", "border-rose-500/30", "interactions", false);
  window.WeightedFactoredItemsView = makeWeightedView("Factored Enemy Interactions", "text-red-400", "bg-red-950/30", "border-red-500/30", "factoredInteractions", true);

  // VIEW: WEIGHTED AGGREGATES

  window.WeightedAggregatesView = React.memo(({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction
  }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getWeightedAggregates(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    if (!data) return /*#__PURE__*/React.createElement(EmptyState, null);
    if (data.itemRows.length === 0) return /*#__PURE__*/React.createElement(EmptyState, {
      text: "Equip Items..."
    });
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black font-sans"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-auto custom-scrollbar"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full text-left border-collapse table-auto min-w-max font-sans font-normal"
    }, /*#__PURE__*/React.createElement("thead", {
      className: "sticky top-0 z-20"
    }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
      className: "px-3 py-2 border-r border-b border-[#222] min-w-[160px] whitespace-nowrap z-30 bg-black sticky left-0 shadow-[4px_0_10px_rgba(0,0,0,0.5)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[10px] uppercase font-normal tracking-widest text-gray-500"
    }, "Equipment")), AGG_COL_GROUPS.map(g => CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("th", {
      key: `${g.suffix}-${cls.id}`,
      className: `p-2 text-[9px] uppercase font-normal ${cls[g.textKey]} text-center border-r border-b border-white/5 bg-[#0a0a0a]`,
      title: g.title || ''
    }, cls.abrv, " ", g.suffix))), SUPPORT_CONFIG.map(s => /*#__PURE__*/React.createElement("th", {
      key: `hdr-${s.id}`,
      className: "p-2 text-[9px] uppercase font-normal text-indigo-400 text-center border-r border-b border-white/5 min-w-[60px] bg-[#0a0a0a]"
    }, "Fact. ", s.short)))), /*#__PURE__*/React.createElement("tbody", {
      className: "text-[11px] text-gray-300 divide-y divide-[#111]"
    }, data.itemRows.map((row, idx) => /*#__PURE__*/React.createElement("tr", {
      key: idx,
      className: "hover:bg-white/[0.02] group transition-colors"
    }, /*#__PURE__*/React.createElement("td", {
      className: "px-3 py-2 border-r border-[#111] sticky left-0 bg-black z-10 shadow-[4px_0_10px_rgba(0,0,0,0.5)] whitespace-nowrap"
    }, /*#__PURE__*/React.createElement(ItemCell, {
      item: row.item,
      size: "sm"
    })), AGG_COL_GROUPS.map(g => CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("td", {
      key: `${g.suffix}-${cls.id}`,
      className: `px-2 py-1.5 text-[11px] text-center border-r border-white/5 font-normal ${cls[g.textKey]} ${cls[g.bgKey]}`
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: row[g.key][cls.id],
      precision: g.precision || 2
    })))), SUPPORT_CONFIG.map(s => /*#__PURE__*/React.createElement("td", {
      key: `cell-${s.id}`,
      className: "px-2 py-1.5 border-r border-white/5 text-[11px] text-center text-indigo-400 font-normal"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: row.extraFactored[s.id],
      precision: 2
    })))))))), /*#__PURE__*/React.createElement("div", {
      className: "p-3 border-t border-[#222] bg-[#050505] shrink-0 flex flex-wrap gap-x-4 gap-y-1.5 text-[9px] shadow-[0_-4px_20px_rgba(0,0,0,0.5)] z-20"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal tracking-widest"
    }, "Max Output:"), /*#__PURE__*/React.createElement("span", {
      className: "text-white bg-black px-1.5 py-0.5 rounded border border-white/5"
    }, data.activeEnemyCount, " ", /*#__PURE__*/React.createElement("span", {
      className: "text-gray-600"
    }, "x 5.0"), " = ", data.maxTotalFpVal.toFixed(1))), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal tracking-widest"
    }, "Scale (15):"), /*#__PURE__*/React.createElement("span", {
      className: "text-blue-400 bg-black px-1.5 py-0.5 rounded border border-white/5"
    }, "15.0 / ", data.maxTotalFpVal.toFixed(1), " = ", data.scaleTo15Val.toFixed(4))), CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement("div", {
      key: `foot-${cls.id}`,
      className: `flex items-center gap-1.5 ${cls.id === 'Light' ? 'border-l border-[#333] pl-3 ml-1' : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal tracking-widest"
    }, "Max ", cls.abrv, " FP:"), /*#__PURE__*/React.createElement("span", {
      className: `font-normal ${cls.text}`
    }, data.maxClassFpVal[cls.id].toFixed(2)))), SUPPORT_CONFIG.map((s, i) => /*#__PURE__*/React.createElement("div", {
      key: `foot-${s.id}`,
      className: `flex items-center gap-1.5 ${i === 0 ? 'border-l border-[#333] pl-3 ml-1' : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal tracking-widest"
    }, s.short, " Total:"), /*#__PURE__*/React.createElement("span", {
      className: "font-normal text-indigo-400"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: data.extraTotals[s.id],
      precision: 2
    }))))));
  });

  // VIEW: METRICS (Minimalist summary)

  window.MetricsView = React.memo(({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction
  }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getMetrics(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    if (!data) return /*#__PURE__*/React.createElement(EmptyState, null);
    const rows = [{
      label: "Index",
      items: [{
        name: "Power",
        val: data.totalPower
      }]
    }, {
      label: "Offense",
      items: [{
        name: "Total",
        val: data.totalFirepower
      }, ...CLASS_CONFIG.map(t => ({
        name: `Anti ${t.id}`,
        val: data.totals[t.id]
      }))]
    }, {
      label: "Support",
      items: [{
        name: "Total",
        val: data.totalSupport
      }, ...SUPPORT_CONFIG.map(t => ({
        name: t.label.replace('Total ', ''),
        val: data.extraTotals[t.id]
      }))]
    }, {
      label: "Style",
      items: PLAYSTYLE_CONFIG.map(t => ({
        name: t.label,
        val: data.playstyle[t.id].total,
        pct: data.playstyle[t.id].pct
      }))
    }];
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black font-sans p-8 overflow-auto custom-scrollbar"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full max-w-4xl mx-auto text-left border-collapse text-[11px] text-gray-400"
    }, /*#__PURE__*/React.createElement("tbody", {
      className: "divide-y divide-[#111]"
    }, rows.map((row, i) => /*#__PURE__*/React.createElement("tr", {
      key: i,
      className: "hover:bg-white/[0.02] transition-colors"
    }, /*#__PURE__*/React.createElement("td", {
      className: "py-4 pr-6 font-normal text-gray-500 uppercase tracking-widest w-24 align-top border-r border-[#111]"
    }, row.label), /*#__PURE__*/React.createElement("td", {
      className: "py-4 pl-6"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-wrap gap-x-8 gap-y-3"
    }, row.items.map((item, j) => /*#__PURE__*/React.createElement("div", {
      key: j,
      className: "flex items-baseline gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "uppercase text-[10px] tracking-wider text-gray-500"
    }, item.name, ":"), /*#__PURE__*/React.createElement("span", {
      className: "text-gray-300 text-[13px]"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: item.val,
      precision: 1
    }), item.pct !== undefined && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-gray-600 ml-1 font-normal"
    }, "(", item.pct.toFixed(0), "%)")))))))))));
  });

  // VIEW: THRESHOLDS (Doughnut charts + scenario tables)

  const ThresholdDoughnut = React.memo(({
    label,
    valueObj,
    multiplierObj,
    baseAllocObj,
    color,
    textClass
  }) => {
    const stats = React.useMemo(() => window.CalcEngine.getDoughnutStats(valueObj, multiplierObj, baseAllocObj), [valueObj, multiplierObj, baseAllocObj]);
    if (!stats) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-6 group"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-3 min-w-[120px]"
    }, /*#__PURE__*/React.createElement("h4", {
      className: `text-[10px] font-normal uppercase tracking-[0.2em] ${textClass}`
    }, label), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5 border-t border-white/5 pt-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center text-[9px] group/item cursor-help"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal"
    }, "Scaling"), /*#__PURE__*/React.createElement("span", {
      className: "text-gray-300 font-normal group-hover/item:text-white"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: stats.multiplierObj,
      precision: 2,
      suffix: "x"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center text-[9px] group/item cursor-help"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-gray-500 uppercase font-normal"
    }, "Penalty"), /*#__PURE__*/React.createElement("span", {
      className: `font-normal ${stats.penaltyObj.val < 0.6 ? 'text-red-500' : 'text-emerald-500'}`
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: stats.penaltyObj,
      precision: 2,
      suffix: "x"
    }))))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-36 h-36 flex items-center justify-center shrink-0"
    }, /*#__PURE__*/React.createElement("svg", {
      width: "144",
      height: "144",
      className: "transform -rotate-90"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: "72",
      cy: "72",
      r: "50",
      stroke: "#111",
      strokeWidth: "12",
      fill: "transparent"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "72",
      cy: "72",
      r: "64",
      stroke: "#111",
      strokeWidth: "12",
      fill: "transparent"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "72",
      cy: "72",
      r: "50",
      stroke: color,
      strokeWidth: "12",
      fill: "transparent",
      strokeDasharray: "314",
      strokeDashoffset: 314 * (1 - stats.innerProgress),
      className: "transition-all duration-1000"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: "72",
      cy: "72",
      r: "64",
      stroke: color,
      strokeWidth: "12",
      fill: "transparent",
      strokeDasharray: "402",
      strokeDashoffset: 402 * (1 - stats.outerProgress),
      className: "transition-all duration-1000"
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute flex flex-col items-center pointer-events-none text-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-3xl font-normal text-white leading-none tracking-tighter mb-1.5"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: stats.valueObj,
      precision: 1
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 text-[10px] font-normal pt-1.5 border-t border-white/10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-emerald-500"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: stats.lowerTargetObj,
      precision: 1
    })), /*#__PURE__*/React.createElement("span", {
      className: "text-white/20"
    }, "|"), /*#__PURE__*/React.createElement("span", {
      className: "text-indigo-400"
    }, /*#__PURE__*/React.createElement(AuditValue, {
      data: stats.upperTargetObj,
      precision: 1
    }))))));
  }, (prev, next) => {
    const v = o => o && typeof o === 'object' ? o.val : o;
    return v(prev.valueObj) === v(next.valueObj) && v(prev.multiplierObj) === v(next.multiplierObj) && v(prev.baseAllocObj) === v(next.baseAllocObj) && prev.label === next.label;
  });
  window.ThresholdsView = React.memo(({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction
  }) => {
    const deferredLoadout = React.useDeferredValue(loadout);
    const deferredCase = React.useDeferredValue(selectedCaseName);
    const data = React.useMemo(() => window.CalcEngine.getThresholds(deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction), [deferredLoadout, enemyCases, deferredCase, enemyMap, dbData, faction]);
    if (!data) return /*#__PURE__*/React.createElement(EmptyState, {
      text: "Syncing Radar Systems..."
    });
    const ScenarioTable = ({
      title,
      icon,
      iconColor,
      showTargets
    }) => /*#__PURE__*/React.createElement("div", {
      className: "bg-black border border-white/5 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "px-3 py-1.5 border-b border-white/5 bg-[#050505] flex justify-between items-center"
    }, /*#__PURE__*/React.createElement("h4", {
      className: "text-[9px] font-normal text-white uppercase tracking-widest flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${icon} ${iconColor}`
    }), " ", title), showTargets && /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-gray-500 italic"
    }, "Scale-adjusted targets")), /*#__PURE__*/React.createElement("div", {
      className: "overflow-x-auto"
    }, /*#__PURE__*/React.createElement("table", {
      className: "w-full text-left border-collapse min-w-[1000px]"
    }, /*#__PURE__*/React.createElement("thead", {
      className: "bg-black border-b border-white/5"
    }, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
      className: "p-3 text-[9px] uppercase font-normal text-gray-400 border-r border-white/5 w-48"
    }, showTargets ? 'Scenario' : 'Scenario Name'), CLASS_CONFIG.map(cls => showTargets ? /*#__PURE__*/React.createElement("th", {
      key: cls.id,
      className: `p-2 text-[9px] uppercase font-normal ${cls.text} text-center border-r border-white/5`,
      colSpan: 2
    }, cls.id, " Targets") : /*#__PURE__*/React.createElement(React.Fragment, {
      key: cls.id
    }, /*#__PURE__*/React.createElement("th", {
      className: `p-2 text-[9px] uppercase font-normal ${cls.text} text-center border-r border-white/5`
    }, cls.abrv, " Threat"), /*#__PURE__*/React.createElement("th", {
      className: `p-2 text-[9px] uppercase font-normal ${cls.textDim} text-center border-r border-white/5`
    }, cls.abrv, " Scale"))), !showTargets && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("th", {
      className: "p-2 text-[9px] uppercase font-normal text-white/50 text-center bg-white/5 border-r border-white/5"
    }, "Total Mass"), /*#__PURE__*/React.createElement("th", {
      className: "p-2 text-[9px] uppercase font-normal text-indigo-400/60 text-center bg-white/5"
    }, "Diff Factor"))), showTargets && /*#__PURE__*/React.createElement("tr", {
      className: "border-t border-white/5 bg-black"
    }, /*#__PURE__*/React.createElement("th", {
      className: "p-2 border-r border-white/5"
    }), CLASS_CONFIG.map((cls, i) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: cls.id
    }, /*#__PURE__*/React.createElement("th", {
      className: "p-2 text-[9px] uppercase font-normal text-gray-500 text-center border-r border-white/5"
    }, "Min"), /*#__PURE__*/React.createElement("th", {
      className: `p-2 text-[9px] uppercase font-normal text-indigo-400 text-center ${i === CLASS_CONFIG.length - 1 ? '' : 'border-r border-white/5'}`
    }, "Safe"))))), /*#__PURE__*/React.createElement("tbody", {
      className: " text-[10px] divide-y divide-white/5"
    }, data.allCasesMetrics.map(row => {
      const isActive = row.case_name === selectedCaseName;
      const sfObj = showTargets ? window.T.const(1.5, "Safety Factor", []) : null;
      return /*#__PURE__*/React.createElement("tr", {
        key: `${showTargets ? 'tgt' : 'tm'}-${row.case_name}`,
        className: isActive ? 'bg-blue-900/10' : 'hover:bg-white/5'
      }, /*#__PURE__*/React.createElement("td", {
        className: `p-3 border-r border-white/5 font-normal uppercase text-[9px] ${isActive ? 'text-blue-400' : 'text-gray-400'}`
      }, row.case_name), CLASS_CONFIG.map((cls, i) => {
        if (showTargets) {
          const scale = window.T.divide(row[cls.id], data.normalMetrics[cls.id], 'Scale');
          const min = window.T.multiply(data.baselineAndMultipliers.allocations[cls.id], scale, 'Min');
          const safe = window.T.multiply(min, sfObj, 'Safe');
          return /*#__PURE__*/React.createElement(React.Fragment, {
            key: cls.id
          }, /*#__PURE__*/React.createElement("td", {
            className: "p-2 text-center border-r border-white/5 text-gray-500"
          }, /*#__PURE__*/React.createElement(AuditValue, {
            data: min,
            precision: 2
          })), /*#__PURE__*/React.createElement("td", {
            className: `p-2 text-center text-indigo-400 ${i === CLASS_CONFIG.length - 1 ? '' : 'border-r border-white/5'}`
          }, /*#__PURE__*/React.createElement(AuditValue, {
            data: safe,
            precision: 2
          })));
        }
        return /*#__PURE__*/React.createElement(React.Fragment, {
          key: cls.id
        }, /*#__PURE__*/React.createElement("td", {
          className: "p-2 text-center border-r border-white/5 text-white/80"
        }, /*#__PURE__*/React.createElement(AuditValue, {
          data: row[cls.id],
          precision: 2
        })), /*#__PURE__*/React.createElement("td", {
          className: `p-2 text-center border-r border-white/5 ${cls.textDim}`
        }, /*#__PURE__*/React.createElement(AuditValue, {
          data: window.T.divide(row[cls.id], data.normalMetrics[cls.id], 'Scale'),
          precision: 2,
          suffix: "x"
        })));
      }), !showTargets && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("td", {
        className: "p-2 text-center font-normal bg-white/5 text-white border-r border-white/5"
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: row.Total,
        precision: 2
      })), /*#__PURE__*/React.createElement("td", {
        className: "p-2 text-center font-normal bg-white/5 text-indigo-400"
      }, /*#__PURE__*/React.createElement(AuditValue, {
        data: window.T.divide(row.Total, data.normalMetrics.Total, "Difficulty Factor"),
        precision: 2,
        suffix: "x"
      }))));
    })))));
    return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-black font-sans"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-auto custom-scrollbar bg-[radial-gradient(circle_at_top,_#111_0%,_#000_100%)] pb-32"
    }, /*#__PURE__*/React.createElement("div", {
      className: "max-w-7xl mx-auto p-6 space-y-10"
    }, /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 lg:grid-cols-3 gap-6 place-items-center"
    }, CLASS_CONFIG.map(cls => /*#__PURE__*/React.createElement(ThresholdDoughnut, {
      key: cls.id,
      label: `Anti-${cls.id}`,
      valueObj: data.loadoutFP[cls.id],
      multiplierObj: data.baselineAndMultipliers.multipliers[cls.id],
      baseAllocObj: data.baselineAndMultipliers.allocations[cls.id],
      color: cls.hex,
      textClass: cls.text
    }))), /*#__PURE__*/React.createElement("div", {
      className: "space-y-10 mb-10"
    }, /*#__PURE__*/React.createElement(ScenarioTable, {
      title: "Scenario Threat Mass",
      icon: "fa-radar",
      iconColor: "text-blue-500",
      showTargets: false
    }), /*#__PURE__*/React.createElement(ScenarioTable, {
      title: "Recommended Threshold Benchmarks",
      icon: "fa-bullseye",
      iconColor: "text-indigo-500",
      showTargets: true
    })))));
  });

  // DATA VIEWS TAB ROUTER (Prism Face 3)

  const DATA_VIEWS = ['loadout', 'enemy', 'faction', 'weighted', 'weighted_f', 'aggregates', 'metrics', 'thresholds'];
  window.DataViewsPanel = ({
    loadout,
    dbData,
    selectedCaseName,
    faction,
    activeTrace
  }) => {
    const [activeView, setActiveView] = React.useState('loadout');
    const isMobile = window.innerWidth < 768;
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full w-full bg-[#050505] min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-auto border-b border-[#222] flex items-center px-0 justify-end shrink-0 py-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex bg-[#111] mx-4 p-0 relative"
    }, DATA_VIEWS.map(view => /*#__PURE__*/React.createElement("button", {
      key: view,
      onClick: () => {
        if (window.T) window.T.isTracking = view !== 'loadout';
        setActiveView(view);
      },
      className: `px-4 py-1.5 text-[10px] font-normal uppercase transition-all duration-150 relative z-10 font-sans border-r border-[#222] last:border-r-0 ${activeView === view ? 'text-black bg-yellow-500' : 'text-white hover:bg-white/5'}`
    }, view === 'weighted_f' ? 'factored' : view.replace('_', ' '))))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-hidden relative flex"
    }, !isMobile && /*#__PURE__*/React.createElement("div", {
      className: "w-[25%] shrink-0 border-r border-[#222] overflow-y-auto custom-scrollbar bg-black"
    }, window.InspectorPanel && /*#__PURE__*/React.createElement(window.InspectorPanel, {
      activeTrace: activeTrace
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-hidden min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      key: activeView,
      className: "h-full w-full animate-in fade-in duration-150"
    }, activeView === 'loadout' && /*#__PURE__*/React.createElement(LoadoutItemsView, {
      loadout: loadout
    }), activeView === 'enemy' && /*#__PURE__*/React.createElement(EnemyWeightsView, {
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName
    }), activeView === 'faction' && /*#__PURE__*/React.createElement(FactionWeightsView, {
      dbData: dbData,
      selectedCaseName: selectedCaseName
    }), activeView === 'weighted' && /*#__PURE__*/React.createElement(window.WeightedItemsView, {
      loadout: loadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeView === 'weighted_f' && /*#__PURE__*/React.createElement(window.WeightedFactoredItemsView, {
      loadout: loadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeView === 'aggregates' && /*#__PURE__*/React.createElement(WeightedAggregatesView, {
      loadout: loadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeView === 'metrics' && /*#__PURE__*/React.createElement(MetricsView, {
      loadout: loadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeView === 'thresholds' && /*#__PURE__*/React.createElement(ThresholdsView, {
      loadout: loadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    })))));
  };
}

/* ── dropdown.jsx ──────────────────────────────────────────────────── */
{
  const SelectDropdown = ({
    options,
    value,
    onChange,
    placeholder = "Select...",
    disabled = false,
    heightClass = "h-12",
    centered = false,
    showTooltips = false,
    // Enable to allow tooltips on dropdown items
    tooltipType = "armour" // Used by tooltips.jsx to format the tooltip correctly
  }) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const [statMode, setStatMode] = React.useState(() => {
      try {
        return localStorage.getItem('tooltipStatMode') === '1';
      } catch (e) {
        return false;
      }
    });
    React.useEffect(() => {
      window.tooltipStatMode = statMode;
    }, [statMode]);
    React.useEffect(() => {
      if (isOpen) {
        try {
          setStatMode(localStorage.getItem('tooltipStatMode') === '1');
        } catch (e) {}
      }
    }, [isOpen]);
    const toggleStatMode = e => {
      e.stopPropagation();
      const n = !statMode;
      setStatMode(n);
      window.tooltipStatMode = n;
      try {
        localStorage.setItem('tooltipStatMode', n ? '1' : '0');
      } catch (err) {}
    };
    const [searchTerm, setSearchTerm] = React.useState("");
    const dropdownRef = React.useRef(null);
    const searchInputRef = React.useRef(null);
    React.useEffect(() => {
      const handleClickOutside = event => {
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
      const handleKeyDown = e => {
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
    const getLabel = opt => opt?.label || opt?.item || opt?.case_name || "";
    const getIcon = opt => {
      if (opt?.icon) return opt.icon;
      if (opt?.case_name) return opt.case_name.toLowerCase().replace(/ /g, '_') + '.png';
      if (!opt?.item && (opt?.value || opt?.label)) {
        const rawName = opt.value || opt.label;
        if (typeof rawName === 'string') return rawName.toLowerCase().replace(/ /g, '_') + '.png';
      }
      return null;
    };
    const filteredOptions = options.filter(opt => getLabel(opt).toLowerCase().includes(searchTerm.toLowerCase()));
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full relative",
      ref: dropdownRef
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => !disabled && setIsOpen(!isOpen),
      className: `w-full ${heightClass} overflow-hidden bg-black border border-[#222] rounded px-3 py-1.5 text-[13px] text-white font-sans font-normal flex items-center hover:border-yellow-600 transition-colors duration-75 ${disabled ? 'opacity-40' : ''} ${centered ? 'justify-center text-center' : 'justify-between text-left'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: `flex items-center gap-2 w-full h-full overflow-hidden ${centered ? 'justify-center' : ''}`
    }, /*#__PURE__*/React.createElement("img", {
      src: value && getIcon(value) ? `../common/icons/${getIcon(value)}` : '../common/icons/empty.png',
      alt: "",
      className: "h-full w-auto max-w-[40px] max-h-[52px] object-contain drop-shadow-md flex-shrink-0 dropdown-icon-cap"
    }), /*#__PURE__*/React.createElement("span", {
      className: `whitespace-normal break-words leading-tight ${centered ? '' : 'flex-1 min-w-0'}`
    }, value ? getLabel(value) : placeholder))), isOpen && /*#__PURE__*/React.createElement("div", {
      className: "fixed top-[100px] left-[251px] w-[900px] max-h-[calc(80vh-120px)] bg-black border border-[#333] rounded shadow-2xl z-[9999] flex flex-col overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-2 border-b border-[#222] bg-[#0a0a0a] shrink-0 shadow-sm flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: toggleStatMode,
      title: statMode ? 'Hover shows DETAILED item stats' : 'Hover shows simple info',
      className: "shrink-0 w-9 h-9 rounded flex items-center justify-center border transition-colors",
      style: {
        borderColor: statMode ? '#eab308' : '#333',
        color: statMode ? '#eab308' : '#777',
        background: statMode ? 'rgba(234,179,8,0.12)' : 'transparent'
      }
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${statMode ? 'fa-chart-column' : 'fa-circle-info'} text-[14px]`
    })), /*#__PURE__*/React.createElement("input", {
      ref: searchInputRef,
      type: "text",
      autoFocus: true,
      placeholder: "Type to search...",
      value: searchTerm,
      onChange: e => setSearchTerm(e.target.value),
      className: "w-full bg-black border border-[#333] rounded px-4 py-2 text-[15px] text-white font-sans focus:outline-none focus:border-yellow-600 transition-colors"
    })), /*#__PURE__*/React.createElement("div", {
      className: "overflow-y-auto custom-scrollbar grid grid-cols-3 content-start"
    }, filteredOptions.length > 0 ? filteredOptions.map((opt, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      onClick: () => {
        onChange(opt);
        setIsOpen(false);
      },
      style: {
        position: 'relative'
      },
      className: `p-[6px] px-2 text-[18px] text-white bg-black ${showTooltips ? '' : 'hover:bg-[#1a1a1a]'} cursor-pointer border-b border-r border-[#111] font-sans font-normal capitalize flex items-center gap-3 transition-colors duration-75 group`
    }, getIcon(opt) ? /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${getIcon(opt)}`,
      alt: "",
      className: "w-12 h-12 object-contain drop-shadow-md flex-shrink-0",
      onError: e => e.target.style.display = 'none'
    }) : /*#__PURE__*/React.createElement("div", {
      className: "w-12 h-12 flex-shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "whitespace-normal break-words leading-tight pointer-events-none"
    }, getLabel(opt)), showTooltips && (() => {
      // Split the option box into one hover-segment per item_stats component.
      const total = Math.max(1, (window.dbData?.item_stats_parts?.[getLabel(opt).toUpperCase()] || []).length);
      const segCount = statMode ? total : 1; // simple mode: single whole-box segment, no dividers
      return /*#__PURE__*/React.createElement("div", {
        style: {
          position: 'absolute',
          inset: 0,
          display: 'flex'
        }
      }, Array.from({
        length: segCount
      }).map((_, pi) => /*#__PURE__*/React.createElement("div", {
        key: pi,
        style: {
          flex: 1,
          borderRight: pi < segCount - 1 ? '1px dashed rgba(234,179,8,0.28)' : 'none',
          transition: 'background 0.1s ease'
        },
        onMouseEnter: e => {
          e.currentTarget.style.background = 'rgba(234,179,8,0.16)';
        },
        onMouseLeave: e => {
          e.currentTarget.style.background = 'transparent';
        },
        "data-tooltip-item": getLabel(opt),
        "data-tooltip-type": tooltipType,
        "data-tooltip-part": pi
      })));
    })())) : /*#__PURE__*/React.createElement("div", {
      className: "col-span-3 p-6 text-center text-gray-500 font-sans italic tracking-widest"
    }, "No matching equipment found"))));
  };
  window.SelectDropdown = SelectDropdown;
}

/* ── charts.jsx ────────────────────────────────────────────────────── */
{
  window.ChartsView = React.memo(({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction,
    isMobile
  }) => {
    const metrics = React.useMemo(() => window.CalcEngine.getMetrics(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction), [loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction]);
    if (!metrics) return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex items-center justify-center text-white/5 italic text-xs uppercase tracking-[0.4em] bg-black"
    }, "Select Scenario...");
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full bg-[#222] overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full grid grid-cols-1 xl:grid-cols-3 grid-rows-2 gap-[2px] min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.PerformanceMetricsChart && /*#__PURE__*/React.createElement(window.PerformanceMetricsChart, {
      metrics: metrics,
      loadout: loadout,
      isMobile: isMobile
    })), /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.PowerMetricsChart && /*#__PURE__*/React.createElement(window.PowerMetricsChart, {
      metrics: metrics
    })), /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.ThresholdsChart && /*#__PURE__*/React.createElement(window.ThresholdsChart, {
      loadout: loadout,
      enemyCases: enemyCases,
      selectedCaseName: selectedCaseName,
      enemyMap: enemyMap,
      dbData: dbData,
      faction: faction
    })), /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.VolatilityChart && /*#__PURE__*/React.createElement(window.VolatilityChart, {
      metrics: metrics
    })), /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.RangeChart && /*#__PURE__*/React.createElement(window.RangeChart, {
      loadout: loadout,
      dbData: dbData
    })), /*#__PURE__*/React.createElement("div", {
      className: "col-span-1 row-span-1 bg-black relative w-full h-full overflow-hidden min-w-0 min-h-0"
    }, window.TempoChart && /*#__PURE__*/React.createElement(window.TempoChart, {
      metrics: metrics,
      loadout: loadout,
      dbData: dbData
    }))));
  });
  window.ExtendedChartsView = React.memo(({
    loadout,
    dbData,
    faction,
    selectedCaseName,
    isMobile
  }) => {
    // Face 2: Extended Analytics & Expansion Slots
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full bg-[#222] overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full grid grid-cols-2 grid-rows-2 gap-[2px] min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0"
    }, window.DemolitionChart ? /*#__PURE__*/React.createElement(window.DemolitionChart, {
      loadout: loadout,
      dbData: dbData,
      faction: faction
    }) : /*#__PURE__*/React.createElement("div", {
      className: "m-auto flex flex-col items-center justify-center text-center p-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/40 font-black"
    }, "Expansion Slot A"), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bomb text-white/5 text-4xl mt-3"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0"
    }, window.SustainChart ? /*#__PURE__*/React.createElement(window.SustainChart, {
      loadout: loadout,
      dbData: dbData,
      faction: faction
    }) : /*#__PURE__*/React.createElement("div", {
      className: "m-auto flex flex-col items-center justify-center text-center p-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/40 font-black"
    }, "Expansion Slot B"), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-microscope text-white/5 text-4xl mt-3"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0"
    }, window.FieldStatsChart ? /*#__PURE__*/React.createElement(window.FieldStatsChart, {
      loadout: loadout,
      dbData: dbData,
      faction: faction,
      selectedCaseName: selectedCaseName,
      isMobile: isMobile
    }) : /*#__PURE__*/React.createElement("div", {
      className: "m-auto flex flex-col items-center justify-center text-center p-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/40 font-black"
    }, "Expansion Slot C"), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-chart-area text-white/5 text-4xl mt-3"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "bg-black flex flex-col relative overflow-hidden min-h-0 min-w-0"
    }, window.EnemyWeightsChart ? /*#__PURE__*/React.createElement(window.EnemyWeightsChart, {
      loadout: loadout,
      dbData: dbData,
      faction: faction,
      selectedCaseName: selectedCaseName,
      isMobile: isMobile
    }) : /*#__PURE__*/React.createElement("div", {
      className: "m-auto flex flex-col items-center justify-center text-center p-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/40 font-black"
    }, "Expansion Slot D"), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-chart-area text-white/5 text-4xl mt-3"
    })))));
  });
}

/* ── performance_chart.jsx ─────────────────────────────────────────── */
{
  window.SLOT_COLORS = {
    primary: '#3b82f6',
    secondary: '#10b981',
    grenade: '#f59e0b',
    strat1: '#ef4444',
    strat2: '#ec4899',
    strat3: '#a855f7',
    strat4: '#8b5cf6',
    armour: '#6366f1',
    booster: '#14b8a6'
  };
  const PERF_CHART_STYLES = `
/* Default: solid bars visible, stacked hidden */
.pc-root .pc-solid { opacity: 1; }
.pc-root .pc-stack { opacity: 0; pointer-events: none; }

/* DESKTOP: hovering the chart reveals stacked breakdown (CSS-only, no JS) */
.pc-root:not([data-mobile]):hover .pc-solid { opacity: 0; }
.pc-root:not([data-mobile]):hover .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: stacked only shown when a slot is actively selected via legend tap */
.pc-root[data-mobile][data-hover-slot] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-hover-slot] .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: tapping a bar also reveals stacked breakdown */
.pc-root[data-mobile][data-show-stack] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-show-stack] .pc-stack { opacity: 1; pointer-events: auto; }

/* MOBILE: tapping a bar shows stacked breakdown without slot highlighting */
.pc-root[data-mobile][data-show-stack] .pc-solid { opacity: 0; }
.pc-root[data-mobile][data-show-stack] .pc-stack { opacity: 1; pointer-events: auto; }

/* Slot highlighting (works on both desktop and mobile when data-hover-slot is set) */
.pc-root[data-hover-slot] .pc-piece { opacity: 0.15; filter: brightness(0.5); }
.pc-root[data-hover-slot] .pc-legend { opacity: 0.3; }
.pc-root[data-hover-slot] .pc-legend { border-bottom-color: transparent !important; }
${Object.keys(window.SLOT_COLORS).map(slot => `
.pc-root[data-hover-slot="${slot}"] .pc-piece[data-slot="${slot}"] { opacity: 1; filter: none; }
.pc-root[data-hover-slot="${slot}"] .pc-legend[data-slot="${slot}"] { opacity: 1; border-bottom-color: var(--legend-color) !important; }
`).join('')}

/* DESKTOP: smooth transitions on all elements */
.pc-root:not([data-mobile]) .pc-piece,
.pc-root:not([data-mobile]) .pc-legend,
.pc-root:not([data-mobile]) .pc-solid,
.pc-root:not([data-mobile]) .pc-stack { transition: opacity 0.3s, filter 0.3s, border-bottom-color 0.3s; }

/* MOBILE: only legend gets transitions, pieces switch instantly (saves ~70 transition listeners) */
.pc-root[data-mobile] .pc-legend { transition: opacity 0.2s, border-bottom-color 0.2s; }
.pc-root[data-mobile] .pc-solid,
.pc-root[data-mobile] .pc-stack { transition: opacity 0.15s; }

/* MOBILE: legend hidden by default, revealed when breakdown is active */
.pc-root[data-mobile] .pc-legend-row { opacity: 0; pointer-events: none; transition: opacity 0.15s; }
.pc-root[data-mobile][data-show-stack] .pc-legend-row,
.pc-root[data-mobile][data-hover-slot] .pc-legend-row { opacity: 1; pointer-events: auto; }
`;
  window.PerformanceMetricsChart = React.memo(({
    metrics,
    loadout,
    isMobile
  }) => {
    const chartRef = React.useRef(null);
    const activeSlotRef = React.useRef(null);
    const setHover = React.useCallback(slot => {
      if (!chartRef.current) return;
      if (slot) {
        chartRef.current.dataset.hoverSlot = slot;
        delete chartRef.current.dataset.showStack; // slot highlight overrides bar tap
      } else {
        delete chartRef.current.dataset.hoverSlot;
      }
      activeSlotRef.current = slot;
    }, []);
    const toggleSlot = React.useCallback(slot => {
      setHover(activeSlotRef.current === slot ? null : slot);
    }, [setHover]);
    const toggleStack = React.useCallback(() => {
      if (!chartRef.current) return;
      if (chartRef.current.dataset.showStack) {
        delete chartRef.current.dataset.showStack;
      } else {
        chartRef.current.dataset.showStack = '';
        delete chartRef.current.dataset.hoverSlot;
        activeSlotRef.current = null;
      }
    }, []);
    const categories = React.useMemo(() => [{
      id: 'Light',
      label: 'Light',
      val: metrics.totals.Light.val,
      color: '#eab308'
    }, {
      id: 'Medium',
      label: 'Medium',
      val: metrics.totals.Medium.val,
      color: '#f97316'
    }, {
      id: 'Heavy',
      label: 'Heavy',
      val: metrics.totals.Heavy.val,
      color: '#ef4444'
    }, {
      id: 'survival',
      label: 'Surv',
      val: metrics.extraTotals.survival.val,
      color: '#22c55e'
    }, {
      id: 'utility',
      label: 'Util',
      val: metrics.extraTotals.utility.val,
      color: '#3b82f6'
    }, {
      id: 'control',
      label: 'Ctrl',
      val: metrics.extraTotals.control.val,
      color: '#ec4899'
    }, {
      id: 'tactical',
      label: 'Tact',
      val: metrics.extraTotals.tactical.val,
      color: '#a855f7'
    }], [metrics]);

    // Full derivation tooltip: firepower (per-enemy chain) OR extra metric (base × mod chain).
    const buildFpTooltip = p => {
      const d = p.detail;
      if (!d) return null;
      const f2 = n => n == null || isNaN(n) ? '–' : (+n).toFixed(2);
      const f3 = n => n == null || isNaN(n) ? '–' : (+n).toFixed(3);
      const row = (l, r, rc) => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:10px;padding:1px 0;min-width:0"><span style="color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${l}</span><span style="flex-shrink:0;font-variant-numeric:tabular-nums;color:${rc || '#fff'};white-space:nowrap">${r}</span></div>`;
      const head = `<div style="display:flex;align-items:center;gap:6px;border-bottom:1px solid #333;padding-bottom:4px;margin-bottom:5px">
                <span style="width:9px;height:9px;border-radius:2px;background:${p.color};flex-shrink:0"></span>
                <span style="font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#fff">${p.name}</span>
                <span style="margin-left:auto;font-size:9px;color:#9ca3af;text-transform:uppercase">${p.catLabel || p.catId}</span></div>`;
      // shared "item modifiers" block
      const modsBlock = `
            <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Item modifiers ×${f3(d.totalMod)}</div>
                ${row('Sustain (LU×AE×HN)', `${f2(d.lu)}×${f2(d.ae)}×${f2(d.hn)} = ×${f2(d.sustain)}`)}
                ${row('Reload', `×${f2(d.reload)}`)}
                ${row('Conditions', `×${f2(d.conditions)}`)}
                ${d.classMod != null && d.classMod !== 1 ? row('Class modifier', `×${f2(d.classMod)}`) : ''}
            </div>`;
      if (d.kind === 'tactical') {
        const t = d.tactical || {
          objs: [],
          rawSum: 0,
          maxPot: 0,
          scaled: 0
        };
        const objRows = t.objs.length ? t.objs.map(o => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;padding:1px 0;min-width:0;opacity:${o.score > 0 ? 1 : 0.45}">
                    <span style="color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;min-width:0;max-width:52%">${o.objective}</span>
                    <span style="flex:0 0 auto;font-variant-numeric:tabular-nums;white-space:nowrap">${f2(o.score)}<span style="color:#6b7280">×</span><span style="color:#f0abfc">${f2(o.weight)}</span><span style="color:#6b7280">=</span><span style="color:${p.color}">${f2(o.weighted)}</span></span>
                </div>`).join('') : `<div style="font-size:10px;color:#6b7280;font-style:italic">No objectives in this scenario.</div>`;
        return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
                ${head}
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Per objective: item score (0–5) × objective weight</div>
                <div style="max-height:150px;overflow-y:auto">${objRows}</div>
                ${row('Sum of weighted tactical scores', f2(t.rawSum), '#fff')}
                ${row('Max potential (all objectives)', f2(t.maxPot), '#6b7280')}
                ${modsBlock}
                ${row('Weighted tactical scores × item mods', f2(t.rawSum * d.totalMod), '#fff')}
                <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                        <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af">Contribution</span>
                        <span style="font-size:14px;font-weight:800;color:${p.color};font-variant-numeric:tabular-nums">${f2(d.factored)}</span>
                    </div>
                    <div style="font-size:9px;color:#6b7280;margin-top:2px;line-height:1.4">(weighted scores ${f2(t.rawSum)} ÷ max ${f2(t.maxPot)}) × 5 × item mods ${f3(d.totalMod)}</div>
                </div>
            </div>`;
      }
      if (d.kind === 'extra') {
        return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
                ${head}
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Base × metric weight</div>
                ${row(`Base ${p.catLabel || p.catId} (0–5)`, f2(d.base))}
                ${row('Metric weight', `×${f2(d.metricMod)}`)}
                ${row('= Modded', f2(d.base * d.metricMod), p.color)}
                ${modsBlock}
                <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px;display:flex;justify-content:space-between;align-items:center">
                    <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af">Contribution</span>
                    <span style="font-size:14px;font-weight:800;color:${p.color};font-variant-numeric:tabular-nums">${f2(d.factored)}</span></div>
            </div>`;
      }

      // firepower: show EVERY enemy in the class (incl. base 0)
      const enemies = d.enemies || [];
      const enemyRows = enemies.length ? enemies.map(e => {
        const zero = !(e.base > 0);
        return `<div style="display:flex;justify-content:space-between;gap:8px;font-size:10px;padding:1px 0;opacity:${zero ? 0.45 : 1};min-width:0">
                <span style="color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;min-width:0;max-width:50%">${e.enemy}</span>
                <span style="flex:0 0 auto;font-variant-numeric:tabular-nums;white-space:nowrap">${f2(e.base)}<span style="color:#6b7280">×</span><span style="color:#f0abfc">${f2(e.weight)}</span><span style="color:#6b7280">=</span><span style="color:${p.color}">${f2(e.rawFp)}</span></span></div>`;
      }).join('') : `<div style="font-size:10px;color:#6b7280;font-style:italic">No ${p.catLabel || p.catId} enemies in this scenario.</div>`;
      return `<div style="width:100%;box-sizing:border-box;overflow:hidden">
            ${head}
            <div style="font-size:8px;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px"><span style="color:#6b7280">Per enemy: </span><span style="color:#fff">base score (0–5)</span><span style="color:#6b7280"> × </span><span style="color:#f0abfc">enemy weight</span><span style="color:#6b7280"> = </span><span style="color:${p.color}">weighted score</span></div>
            <div style="max-height:150px;overflow-y:auto">${enemyRows}</div>
            ${row('Sum of weighted base scores', f2(d.rawWeightedSum), '#fff')}
            ${modsBlock}
            ${(() => {
        const max = d.maxWeightedSum || 0;
        const eff = max > 0 ? d.rawWeightedSum / max * 100 : 0;
        const ec = eff >= 66 ? '#22c55e' : eff >= 33 ? '#eab308' : '#ef4444';
        return `
                <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                    <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Class effectiveness vs ${p.catLabel || p.catId}</div>
                    ${row('Max possible (5.0 vs all)', f2(max), '#6b7280')}
                    <div style="display:flex;align-items:center;gap:8px;padding:2px 0">
                        <span style="font-size:9px;color:#9ca3af;letter-spacing:.02em;flex-shrink:0">Class effectiveness</span>
                        <div style="flex:1;min-width:0;height:7px;border-radius:9999px;background:rgba(255,255,255,0.06);overflow:hidden">
                            <div style="height:100%;border-radius:9999px;width:${Math.min(100, Math.max(0, eff)).toFixed(1)}%;background:${ec}"></div>
                        </div>
                        <span style="font-size:12px;font-weight:800;color:${ec};font-variant-numeric:tabular-nums;flex-shrink:0">${eff.toFixed(0)}%</span>
                    </div>
                    <div style="font-size:9px;color:#6b7280;margin-top:1px;line-height:1.4">${f2(d.rawWeightedSum)} ÷ ${f2(max)} = ${eff.toFixed(0)}%</div>
                    ${eff > 100 ? `<div style="font-size:8px;color:#22c55e;line-height:1.4;margin-top:1px">Over 100% — a conditional effect (booster / armour passive) has boosted this item past the normal 5.0-vs-all maximum.</div>` : ''}
                </div>`;
      })()}
            <div style="border-top:1px solid #333;margin-top:5px;padding-top:4px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Scale to 15</div>
                ${row('Scale factor', `15 ÷ (max FP ${f2(d.maxFp)}) = ×${f3(d.scale)}`)}
                <div style="font-size:8px;color:#6b7280;line-height:1.4">Max FP = ${d.enemyCount} active enemies × 5.0 (perfect score vs every enemy).</div>
            </div>
            <div style="border-top:1px solid ${p.color};margin-top:5px;padding-top:4px">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
                    <span style="font-size:10px;text-transform:uppercase;letter-spacing:.05em;color:#9ca3af;flex-shrink:0">Contribution</span>
                    <span style="font-variant-numeric:tabular-nums;text-align:right"><span style="font-size:15px;font-weight:800;color:${p.color}">${f2(d.result)}</span><span style="font-size:9px;color:#6b7280"> / ${f2(d.maxClassFp)} max</span></span>
                </div>
                <div style="font-size:9px;color:#6b7280;margin-top:2px;line-height:1.4">sum of weighted base scores ${f2(d.rawWeightedSum * d.totalMod)} × scale ${f3(d.scale)} = ${f2(d.rawWeightedSum * d.totalMod * d.scale)}</div>
            </div>
        </div>`;
    };
    const allPieces = React.useMemo(() => {
      const map = {};
      categories.forEach(cat => {
        map[cat.id] = (metrics.itemBreakdown || []).map(ib => ({
          name: ib.name,
          slot: ib.slot,
          val: ib[cat.id] || 0,
          color: window.SLOT_COLORS[ib.slot] || '#ffffff',
          detail: ib.detail && ib.detail[cat.id] || null,
          catId: cat.id,
          catLabel: cat.label,
          barTotal: cat.val
        })).filter(p => p.val > 0.01);
      });
      return map;
    }, [metrics, categories]);
    const {
      maxY,
      ticks
    } = React.useMemo(() => {
      const maxVal = Math.max(...categories.map(c => c.val));
      const my = Math.max(25, Math.ceil(maxVal / 5) * 5);
      const t = [];
      for (let i = 0; i <= my; i += 5) t.push(i);
      return {
        maxY: my,
        ticks: t
      };
    }, [categories]);
    const chartTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 380px !important; width: 380px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-chart-column text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Performance Metrics</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Contribution Breakdown</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <p>Your loadout is broken down into 7 different metrics. These are the product of assigning base scores to every enemy for each item (from 0-5.0 max score per enemy) and multiplying by enemy weights, item factors and active condition modifiers.</p>
                <div class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 mt-2 bg-white/5 p-2 rounded-sm border border-white/10">
                    <span class="text-[#eab308] font-bold tracking-wider uppercase text-[10px]">Light:</span> <span>Effectiveness against light targets.</span>
                    <span class="text-[#f97316] font-bold tracking-wider uppercase text-[10px]">Med:</span> <span>Effectiveness against medium targets.</span>
                    <span class="text-[#ef4444] font-bold tracking-wider uppercase text-[10px]">Heavy:</span> <span>Effectiveness against heavy targets.</span>
                    <span class="text-[#22c55e] font-bold tracking-wider uppercase text-[10px]">Survival:</span> <span>Damage resistance, healing, and self-preservation.</span>
                    <span class="text-[#3b82f6] font-bold tracking-wider uppercase text-[10px]">Utility:</span> <span>Resupplies, healing, transport, and squad-wide assistance.</span>
                    <span class="text-[#ec4899] font-bold tracking-wider uppercase text-[10px]">Control:</span> <span>Staggers, stuns, automated defences, ongoing area denial effects, mobility disruption.</span>
                    <span class="text-[#a855f7] font-bold tracking-wider uppercase text-[10px]">Tactical:</span> <span>Objective clearing speed, utility, and mobility.</span>
                </div>
                <div class="border-t border-gray-800 pt-3 mt-1">
                    <p class="text-[10px] text-yellow-600/80 italic leading-snug">Use this graph to clearly identify which specific items are carrying your loadout's performance and where your critical weaknesses lie. Combine this breakdown with the <b>Firepower Thresholds</b> chart to determine exactly how much more firepower you need to add to specific metrics to meet your Min or Safe requirements.</p>
                </div>
            </div>
        </div>
    `;
    return /*#__PURE__*/React.createElement("div", {
      ref: chartRef,
      className: "pc-root w-full h-full relative bg-black",
      "data-mobile": isMobile ? '' : undefined,
      onMouseLeave: () => !isMobile && setHover(null)
    }, /*#__PURE__*/React.createElement("style", null, PERF_CHART_STYLES), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 z-0 cursor-help",
      "data-tooltip-html": chartTooltipHtml,
      onClick: e => {
        if (isMobile) {
          setHover(null);
          if (chartRef.current) delete chartRef.current.dataset.showStack;
          if (window.setMobileTooltip) window.setMobileTooltip(chartTooltipHtml);
        }
      },
      onTouchStart: e => {
        if (isMobile && window.setMobileTooltip) window.setMobileTooltip(chartTooltipHtml);
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 font-sans z-10 pointer-events-none"
    }, "Performance Metrics"), /*#__PURE__*/React.createElement("div", {
      className: "pc-legend-row absolute top-2 right-2 z-30 flex items-center gap-[2px] pointer-events-auto"
    }, Object.entries(window.SLOT_COLORS).map(([slot, color]) => {
      const item = loadout[slot];
      if (!item) return null;
      return /*#__PURE__*/React.createElement("div", {
        key: slot,
        "data-slot": slot,
        onMouseEnter: () => !isMobile && setHover(slot),
        onMouseLeave: () => !isMobile && setHover(null),
        onClick: e => {
          if (isMobile) {
            e.stopPropagation();
            toggleSlot(slot);
          }
        },
        className: "pc-legend relative cursor-pointer p-1 rounded",
        style: {
          '--legend-color': color,
          borderBottom: `2px solid ${color}`
        }
      }, item.icon ? /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        className: "w-4 h-4 object-contain drop-shadow-md",
        alt: item.item,
        onError: e => e.target.style.display = 'none'
      }) : /*#__PURE__*/React.createElement("div", {
        className: "w-4 h-4 shrink-0 rounded-sm",
        style: {
          backgroundColor: color
        }
      }));
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-20 pb-8 pl-10 pr-6 flex font-sans pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-8 left-0 w-full z-0 pointer-events-none"
    }, ticks.slice().reverse().map(tick => {
      const bottomPct = tick / maxY * 100;
      return /*#__PURE__*/React.createElement("div", {
        key: tick,
        className: "absolute w-full border-t border-white/5 flex items-center",
        style: {
          bottom: `${bottomPct}%`,
          left: '24px'
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "absolute -left-6 text-[9px] text-white/30 -translate-y-1/2"
      }, tick));
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full flex justify-around items-end z-10 pl-2 pointer-events-none"
    }, categories.map(cat => {
      const pieces = allPieces[cat.id] || [];
      const heightPct = maxY > 0 ? cat.val / maxY * 100 : 0;
      return /*#__PURE__*/React.createElement("div", {
        key: cat.id,
        className: "relative flex flex-col items-center justify-end w-12 h-full z-10 pointer-events-none"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full relative overflow-visible pointer-events-auto",
        style: {
          height: `${heightPct}%`,
          transition: isMobile ? 'height 0.15s ease-out' : 'height 0.5s ease-out'
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "pc-solid absolute inset-0 w-full h-full flex items-center justify-center",
        style: {
          backgroundColor: cat.color
        },
        onClick: e => {
          if (isMobile) {
            e.stopPropagation();
            toggleStack();
          }
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-white absolute pointer-events-none z-20"
      }, cat.val > 0 ? cat.val.toFixed(2) : '')), /*#__PURE__*/React.createElement("div", {
        className: "pc-stack absolute inset-0 w-full h-full flex flex-col justify-end"
      }, pieces.map((p, i) => {
        const piecePct = cat.val > 0 ? p.val / cat.val * 100 : 0;
        return /*#__PURE__*/React.createElement("div", _extends({
          key: i,
          "data-slot": p.slot
        }, p.detail ? {
          'data-tooltip-html': buildFpTooltip(p)
        } : {
          title: `${p.name || p.slot}: ${p.val.toFixed(2)}`
        }, !isMobile ? {
          onMouseEnter: () => setHover(p.slot),
          onMouseLeave: () => setHover(null)
        } : {}, {
          className: "pc-piece w-full relative cursor-crosshair border-b border-black/20 last:border-0",
          style: {
            height: `${piecePct}%`,
            backgroundColor: p.color
          }
        }), /*#__PURE__*/React.createElement("span", {
          className: "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] text-white pointer-events-none z-20"
        }, p.val > 0.01 ? p.val.toFixed(2) : ''));
      }))), /*#__PURE__*/React.createElement("div", {
        className: "absolute -bottom-6 w-20 text-center text-[9px] uppercase tracking-widest text-white/30 truncate mt-2 pointer-events-none"
      }, cat.label));
    }))));
  });
}

/* ── power_chart.jsx ───────────────────────────────────────────────── */
{
  window.PowerMetricsChart = ({
    metrics
  }) => {
    const [hoverState, setHoverState] = React.useState('none'); // 'none', 'fp', 'supp'

    const targetFp = metrics.totalFirepower.val || 0;
    const targetSupp = metrics.totalSupport.val || 0;
    const targetTotal = metrics.totalPower.val || 0;

    // --- NUMBER ANIMATION TICKER (Optimised via Refs instead of State) ---
    const valRefs = React.useRef({});
    const displayValsRef = React.useRef({
      fp: targetFp,
      supp: targetSupp,
      total: targetTotal
    });

    // Sync hover state to a ref so the animation frame can read it without triggering re-renders
    const hoverStateRef = React.useRef(hoverState);
    React.useEffect(() => {
      hoverStateRef.current = hoverState;
    }, [hoverState]);
    React.useEffect(() => {
      // PERF: Early exit if values haven't actually changed to prevent redundant animation loops
      if (Math.abs(targetFp - displayValsRef.current.fp) < 0.01 && Math.abs(targetSupp - displayValsRef.current.supp) < 0.01 && Math.abs(targetTotal - displayValsRef.current.total) < 0.01) {
        return;
      }
      let startTime = null;
      let startVals = {
        ...displayValsRef.current
      };
      const duration = 600; // Animation duration in ms
      let animationFrameId;
      const animate = timestamp => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);

        // easeOutQuart for a fast start and smooth deceleration
        const easeOut = 1 - Math.pow(1 - progress, 4);
        const nextVals = {
          fp: startVals.fp + (targetFp - startVals.fp) * easeOut,
          supp: startVals.supp + (targetSupp - startVals.supp) * easeOut,
          total: startVals.total + (targetTotal - startVals.total) * easeOut
        };
        displayValsRef.current = nextVals;
        const fpStr = nextVals.fp.toFixed(1);
        const suppStr = nextVals.supp.toFixed(1);
        const totalStr = nextVals.total.toFixed(1);

        // PERF: Only update DOM if the string actually changes to prevent micro-reflows
        if (valRefs.current.fpText && targetFp > 0) {
          if (valRefs.current.fpText.textContent !== fpStr) valRefs.current.fpText.textContent = fpStr;
        }
        if (valRefs.current.suppText && targetSupp > 0) {
          if (valRefs.current.suppText.textContent !== suppStr) valRefs.current.suppText.textContent = suppStr;
        }
        if (valRefs.current.centerText) {
          let centerStr = totalStr;
          if (hoverStateRef.current === 'fp') {
            centerStr = `${fpStr} / ${totalStr}`;
          } else if (hoverStateRef.current === 'supp') {
            centerStr = `${suppStr} / ${totalStr}`;
          }
          if (valRefs.current.centerText.textContent !== centerStr) {
            valRefs.current.centerText.textContent = centerStr;
          }
        }
        if (progress < 1) {
          animationFrameId = window.requestAnimationFrame(animate);
        }
      };
      animationFrameId = window.requestAnimationFrame(animate);
      return () => window.cancelAnimationFrame(animationFrameId);
    }, [targetFp, targetSupp, targetTotal]);

    // Dynamic Y-Axis Scaling (Base 80, expands in steps of 10) based on actual target to maintain stable layout
    const maxY = Math.max(80, Math.ceil(targetTotal / 10) * 10);
    const totalHeightPct = maxY > 0 ? targetTotal / maxY * 100 : 0;

    // Internal ratios for the stacked segments using target values
    const pct_fp = targetTotal > 0 ? targetFp / targetTotal * 100 : 0;
    const pct_supp = targetTotal > 0 ? targetSupp / targetTotal * 100 : 0;
    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);

    // Define Sub-slices mapped back to the logic engine outputs
    const rawFpSegments = [{
      id: 'Light',
      val: metrics.totals.Light.val,
      exactColor: '#eab308'
    },
    // Yellow
    {
      id: 'Medium',
      val: metrics.totals.Medium.val,
      exactColor: '#f97316'
    },
    // Orange
    {
      id: 'Heavy',
      val: metrics.totals.Heavy.val,
      exactColor: '#ef4444'
    } // Red
    ];

    // Apply Penalty Ratio scaling to FP segments so they visibly fit inside the penalized FP total
    const rawFpTotal = rawFpSegments.reduce((sum, seg) => sum + seg.val, 0);
    const penaltyRatio = rawFpTotal > 0 ? targetFp / rawFpTotal : 1;
    const lostFp = Math.max(0, rawFpTotal - targetFp);
    const fpSegments = rawFpSegments.map(seg => ({
      ...seg,
      val: seg.val * penaltyRatio
    }));
    const suppSegments = [{
      id: 'Surv',
      val: metrics.extraTotals.survival.val,
      exactColor: '#22c55e'
    },
    // Green
    {
      id: 'Util',
      val: metrics.extraTotals.utility.val,
      exactColor: '#3b82f6'
    },
    // Blue
    {
      id: 'Ctrl',
      val: metrics.extraTotals.control.val,
      exactColor: '#ec4899'
    },
    // Pink
    {
      id: 'Tact',
      val: metrics.extraTotals.tactical.val,
      exactColor: '#a855f7'
    } // Purple
    ];

    // Dynamic Central Text Control using the cached ref values (to avoid jumping on hover re-renders)
    let centerLine1 = displayValsRef.current.total.toFixed(1);
    let centerLine2 = "TOTAL POWER";
    let sizeClass = "text-6xl text-white";
    if (hoverState === 'fp') {
      centerLine1 = `${displayValsRef.current.fp.toFixed(1)} / ${displayValsRef.current.total.toFixed(1)}`;
      centerLine2 = "FIREPOWER / TOTAL POWER";
      sizeClass = "text-4xl text-red-500";
    } else if (hoverState === 'supp') {
      centerLine1 = `${displayValsRef.current.supp.toFixed(1)} / ${displayValsRef.current.total.toFixed(1)}`;
      centerLine2 = "SUPPORT / TOTAL POWER";
      sizeClass = "text-4xl text-sky-400";
    }

    // --- TOOLTIP GENERATOR ---
    const _ip = metrics.interp || {
      classes: {},
      tactical: {}
    };
    const CLS_C = {
      Light: '#eab308',
      Medium: '#f97316',
      Heavy: '#ef4444'
    };

    // Per-class "% above min" — big coloured lines. Non-judgemental (never "weak").
    const classLines = ['Light', 'Medium', 'Heavy'].map(cls => {
      const ci = _ip.classes[cls];
      if (!ci) return '';
      const cc = CLS_C[cls];
      const overMin = ci.min > 0 ? Math.round((ci.value / ci.min - 1) * 100) : ci.value > 0 ? 100 : 0;
      const txt = overMin >= 0 ? `+${overMin}% above min` : `${Math.abs(overMin)}% below min`;
      // green >= safe · yellow within min–safe · red below min
      const tc = ci.status === 'safe' ? '#22c55e' : ci.status === 'min' ? '#eab308' : '#ef4444';
      return `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:2px 0">
            <span style="font-size:12px;color:${cc};text-transform:uppercase;letter-spacing:.06em;font-weight:700">${cls}</span>
            <span style="font-size:13px;font-weight:800;color:${tc};font-variant-numeric:tabular-nums">${txt}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:9px;color:#6b7280;font-variant-numeric:tabular-nums;margin-top:-2px">
            <span>your ${ci.value.toFixed(1)}</span><span>min ${ci.min.toFixed(1)} · safe ${ci.safe.toFixed(1)}</span>
        </div>`;
    }).join('');
    const tacPct = _ip.tactical && _ip.tactical.pct != null ? Math.round(_ip.tactical.pct) : null;
    const powerTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 300px !important; width: 300px; } }</style>
        <div style="width:100%;box-sizing:border-box;overflow:hidden;font-family:'Inter',sans-serif;font-weight:400">
            <div style="display:flex;align-items:center;gap:8px;border-bottom:1px solid #1f2937;padding-bottom:6px;margin-bottom:8px">
                <i class="fas fa-bolt" style="color:#eab308;font-size:15px"></i>
                <div style="font-size:13px;color:#eab308;text-transform:uppercase;letter-spacing:.15em;font-weight:600">Total Power</div>
                <div style="margin-left:auto;font-size:20px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums">${targetTotal.toFixed(1)}</div>
            </div>

            <div style="font-size:11px;color:#cbd5e1;line-height:1.7">
                <div style="display:flex;justify-content:space-between"><span>Firepower <span style="color:#6b7280">(Light + Med + Heavy)</span></span><span style="color:#f87171;font-weight:700;font-variant-numeric:tabular-nums">${targetFp.toFixed(1)}</span></div>
                <div style="display:flex;justify-content:space-between"><span>Support <span style="color:#6b7280">(Surv + Util + Ctrl + Tact)</span></span><span style="color:#38bdf8;font-weight:700;font-variant-numeric:tabular-nums">${targetSupp.toFixed(1)}</span></div>
            </div>

            ${tacPct != null ? `<div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px;display:flex;justify-content:space-between;align-items:baseline">
                <span style="font-size:12px;color:#a855f7;text-transform:uppercase;letter-spacing:.06em;font-weight:700">Tactical</span>
                <span style="font-size:13px;font-weight:800;color:${tacPct >= 66 ? '#22c55e' : tacPct >= 33 ? '#eab308' : '#60a5fa'};font-variant-numeric:tabular-nums">${tacPct}% objective clearing</span>
            </div>` : ''}

            <div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px">
                <div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:.1em;margin-bottom:2px">Scenario penalty</div>
                <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:#9ca3af">Modifier applied</span><span style="color:${penaltyRatio < 1 ? '#fb923c' : '#22c55e'};font-variant-numeric:tabular-nums">${penaltyRatio.toFixed(2)}×</span></div>
                <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:#9ca3af">Firepower lost</span><span style="color:#f87171;font-variant-numeric:tabular-nums">-${lostFp.toFixed(1)}</span></div>
            </div>

            <div style="border-top:1px solid #1f2937;padding-top:6px;margin-top:6px">
                <p style="font-size:9px;color:#9ca3af;line-height:1.5;margin:0"><b style="color:#cbd5e1">Total Power = Firepower + Support.</b> Firepower is your Light, Medium and Heavy anti-enemy scores; Support is Survival, Utility, Control and Tactical. Aim to reach the recommended minimum in the classes you'll face — there's no single "good" number, and skill and teamwork aren't modelled.</p>
            </div>
        </div>
    `;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-row items-center justify-between bg-black p-4 group/chart pt-10 pb-8 font-sans",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 z-10 pointer-events-none"
    }, "Power"), /*#__PURE__*/React.createElement("div", {
      className: "relative h-full w-28 shrink-0 flex-none ml-6 flex items-end justify-center pb-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-0 bottom-4 left-0 w-full pointer-events-none z-0"
    }, ticks.map(tick => /*#__PURE__*/React.createElement("div", {
      key: tick,
      className: "absolute w-full border-t border-white/10",
      style: {
        bottom: `${tick / maxY * 100}%`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute -left-6 transform -translate-y-1/2 text-[9px] text-white/30 font-sans"
    }, tick)))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-14 flex flex-col-reverse rounded bg-[#111] shadow-[0_0_20px_rgba(0,0,0,0.5)] overflow-hidden ring-1 ring-white/5 transition-all duration-700 ease-out z-10",
      style: {
        height: `${totalHeightPct}%`
      },
      onMouseLeave: () => setHoverState('none')
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full relative flex flex-col-reverse transition-[height] duration-500 ease-out cursor-crosshair",
      style: {
        height: `${pct_fp}%`
      },
      onMouseEnter: () => setHoverState('fp')
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 bg-[#991b1b] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hoverState === 'fp' ? 'opacity-0' : 'opacity-100'} ${hoverState === 'supp' ? 'brightness-50 opacity-60' : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      ref: el => valRefs.current.fpText = el,
      className: `text-[12px] tabular-nums font-sans font-bold text-white drop-shadow-md transition-opacity duration-300 ${hoverState === 'none' ? 'opacity-100' : 'opacity-0'}`
    }, targetFp > 0 ? displayValsRef.current.fp.toFixed(1) : '')), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hoverState === 'fp' ? 'opacity-100' : 'opacity-0'}`
    }, fpSegments.map((seg, i) => {
      const hPct = targetFp > 0 ? seg.val / targetFp * 100 : 0;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "w-full relative border-t border-black/30 first:border-t-0 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden",
        style: {
          height: `${hPct}%`,
          backgroundColor: seg.exactColor
        },
        title: `${seg.id}: ${seg.val.toFixed(1)}`
      }, hPct > 10 && /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] tabular-nums font-sans text-white font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none"
      }, seg.val.toFixed(1)));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "w-full relative flex flex-col-reverse transition-[height] duration-500 ease-out cursor-crosshair",
      style: {
        height: `${pct_supp}%`
      },
      onMouseEnter: () => setHoverState('supp')
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 bg-[#38bdf8] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hoverState === 'supp' ? 'opacity-0' : 'opacity-100'} ${hoverState === 'fp' ? 'brightness-50 opacity-60' : ''}`
    }, /*#__PURE__*/React.createElement("span", {
      ref: el => valRefs.current.suppText = el,
      className: `text-[12px] tabular-nums font-sans font-bold text-white drop-shadow-md transition-opacity duration-300 ${hoverState === 'none' ? 'opacity-100' : 'opacity-0'}`
    }, targetSupp > 0 ? displayValsRef.current.supp.toFixed(1) : '')), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hoverState === 'supp' ? 'opacity-100' : 'opacity-0'}`
    }, suppSegments.map((seg, i) => {
      const hPct = targetSupp > 0 ? seg.val / targetSupp * 100 : 0;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "w-full relative border-t border-black/30 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden",
        style: {
          height: `${hPct}%`,
          backgroundColor: seg.exactColor
        },
        title: `${seg.id}: ${seg.val.toFixed(1)}`
      }, hPct > 10 && /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] tabular-nums font-sans text-white font-bold drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none"
      }, seg.val.toFixed(1)));
    }))))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-col items-center justify-center h-full transition-all duration-300 cursor-help min-w-0",
      "data-tooltip-html": powerTooltipHtml,
      onClick: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(powerTooltipHtml);
        }
      },
      onTouchStart: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(powerTooltipHtml);
        }
      }
    }, /*#__PURE__*/React.createElement("div", {
      ref: el => valRefs.current.centerText = el,
      className: `font-sans tabular-nums transition-all duration-300 tracking-tighter drop-shadow-md text-center ${sizeClass}`
    }, centerLine1), /*#__PURE__*/React.createElement("div", {
      className: "text-[10px] font-sans uppercase tracking-[0.3em] text-white/40 mt-1 transition-all duration-300 text-center max-w-[150px] leading-relaxed"
    }, centerLine2)), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-3 left-0 w-full flex justify-center gap-5 transition-opacity duration-300 pointer-events-none"
    }, hoverState === 'none' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#991b1b]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Firepower")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#38bdf8]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Support"))), hoverState === 'fp' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#eab308]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Light")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#f97316]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Medium")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#ef4444]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Heavy"))), hoverState === 'supp' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#22c55e]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Surv")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#3b82f6]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Team")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#ec4899]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "CC")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm bg-[#a855f7]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-sans font-bold text-white/70 uppercase tracking-widest"
    }, "Tact")))));
  };
}

/* ── thresholds_chart.jsx ──────────────────────────────────────────── */
{
  window.ThresholdsChart = ({
    loadout,
    enemyCases,
    selectedCaseName,
    enemyMap,
    dbData,
    faction
  }) => {
    const isMobile = window.innerWidth < 768;
    const data = React.useMemo(() => window.CalcEngine.getThresholds(loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction), [loadout, enemyCases, selectedCaseName, enemyMap, dbData, faction]);

    // Pre-calculate target values
    const targetData = React.useMemo(() => {
      if (!data) return null;
      const classes = [{
        id: 'Light',
        color: '#eab308'
      },
      // Yellow
      {
        id: 'Medium',
        color: '#f97316'
      },
      // Orange
      {
        id: 'Heavy',
        color: '#ef4444'
      } // Red
      ];
      const chartData = classes.map(cls => {
        const lVal = data.loadoutFP[cls.id]?.val || 0;
        const scale = window.T.divide(data.currentMetrics[cls.id], data.normalMetrics[cls.id], 'Scale').val;
        const caseMax = data.baselineAndMultipliers.allocations[cls.id].val; // this case's max FP for the class
        // MIN = this case's max FP for the class x its scale vs NORMAL; SAFE = a 1.25x buffer over it.
        const min = caseMax * scale;
        const safe = min * 1.25;
        // A class absent from this scenario (no enemies of it → min 0) can't penalise you;
        // give it a neutral 1.0x and exclude it from the average below.
        const present = min > 0;
        const penalty = !present ? 1.0 : lVal <= min ? 0.5 : lVal >= safe ? 1.0 : 0.5 + 0.5 * ((lVal - min) / (safe - min));
        const innerProgress = min > 0 ? Math.min(1, lVal / min) : 0;
        const outerProgress = lVal > min && safe - min > 0 ? Math.min(1, (lVal - min) / (safe - min)) : 0;

        // --- ADVANCED SOLO/MAX ITEM MATH ---
        // 1. Calculate how much FP exactly one "perfect" item (5.0 vs all) contributes to this class
        const currClsVal = data.currentMetrics[cls.id].val;
        const currTotalVal = data.currentMetrics.Total.val;
        const maxItemContrib = currTotalVal > 0 ? 15.0 * (currClsVal / currTotalVal) : 0;

        // 2. Divide Min/Safe thresholds by one max item's contribution
        const maxedItemsMin = maxItemContrib > 0 ? min / maxItemContrib : 0;
        const maxedItemsSafe = maxItemContrib > 0 ? safe / maxItemContrib : 0;

        // 3. Scale back up to a 0-5 format to show what a single item would need base
        const soloMin = maxedItemsMin * 5.0;
        const soloSafe = maxedItemsSafe * 5.0;
        return {
          ...cls,
          lVal,
          caseMax,
          min,
          safe,
          penalty,
          present,
          innerProgress,
          outerProgress,
          scale,
          maxedItemsMin,
          soloMin,
          soloSafe
        };
      });

      // Average only over classes actually present in the scenario — absent classes
      // (no enemies of that type) carry no penalty and must not drag the average down.
      const presentClasses = chartData.filter(c => c.present);
      const avgPenalty = presentClasses.length ? presentClasses.reduce((acc, c) => acc + c.penalty, 0) / presentClasses.length : 1.0;
      return {
        chartData,
        avgPenalty
      };
    }, [data]);

    // Returns hex color — used by RAF to write style.color (avoids Tailwind JIT className thrash)
    const getPenaltyColor = p => {
      if (p >= 1.0) return '#10b981';
      if (p > 0.5) return '#f97316';
      return '#ef4444';
    };

    // --- NUMBER ANIMATION TICKER (Optimised via Refs instead of State) ---
    const valRefs = React.useRef({});
    const displayValsRef = React.useRef({
      avgPenalty: 1.0,
      Light_lVal: 0,
      Light_penalty: 1.0,
      Medium_lVal: 0,
      Medium_penalty: 1.0,
      Heavy_lVal: 0,
      Heavy_penalty: 1.0
    });
    React.useEffect(() => {
      if (!targetData) return;
      const targets = {
        avgPenalty: targetData.avgPenalty,
        Light_lVal: targetData.chartData[0].lVal,
        Light_penalty: targetData.chartData[0].penalty,
        Medium_lVal: targetData.chartData[1].lVal,
        Medium_penalty: targetData.chartData[1].penalty,
        Heavy_lVal: targetData.chartData[2].lVal,
        Heavy_penalty: targetData.chartData[2].penalty
      };

      // PERF: Early exit if values haven't actually changed to prevent redundant animation loops
      let needsAnimation = false;
      for (let key in targets) {
        if (Math.abs(targets[key] - displayValsRef.current[key]) > 0.01) {
          needsAnimation = true;
          break;
        }
      }
      if (!needsAnimation) return;
      let startTime = null;
      let startVals = {
        ...displayValsRef.current
      };
      const duration = isMobile ? 300 : 600; // Animation duration in ms
      let animationFrameId;
      const animate = timestamp => {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);

        // easeOutQuart for a fast start and smooth deceleration
        const easeOut = 1 - Math.pow(1 - progress, 4);
        const nextVals = {};
        for (let key in targets) {
          nextVals[key] = startVals[key] + (targets[key] - startVals[key]) * easeOut;
        }
        displayValsRef.current = nextVals;

        // Update DOM directly bypassing React reconciliation WITH THROTTLING
        const avgStr = nextVals.avgPenalty.toFixed(2) + 'x';
        if (valRefs.current.avgPenaltyText && valRefs.current.avgPenaltyText.textContent !== avgStr) {
          valRefs.current.avgPenaltyText.textContent = avgStr;
        }

        // PERF: Write style.color (1 CSS property) instead of className (triggers Tailwind JIT + full style recalc)
        if (valRefs.current.avgPenaltyContainer) {
          valRefs.current.avgPenaltyContainer.style.color = getPenaltyColor(nextVals.avgPenalty);
        }
        ['Light', 'Medium', 'Heavy'].forEach(id => {
          if (valRefs.current[`${id}_lVal`]) {
            const lValStr = nextVals[`${id}_lVal`].toFixed(1);
            if (valRefs.current[`${id}_lVal`].textContent !== lValStr) {
              valRefs.current[`${id}_lVal`].textContent = lValStr;
            }
          }
          if (valRefs.current[`${id}_penalty`]) {
            const penStr = nextVals[`${id}_penalty`].toFixed(2) + 'x';
            if (valRefs.current[`${id}_penalty`].textContent !== penStr) {
              valRefs.current[`${id}_penalty`].textContent = penStr;
            }
            valRefs.current[`${id}_penalty`].style.color = getPenaltyColor(nextVals[`${id}_penalty`]);
          }
        });
        if (progress < 1) {
          animationFrameId = window.requestAnimationFrame(animate);
        }
      };
      animationFrameId = window.requestAnimationFrame(animate);
      return () => window.cancelAnimationFrame(animationFrameId);
    }, [targetData]);
    if (!data || !targetData) return /*#__PURE__*/React.createElement("div", {
      className: "h-full flex items-center justify-center text-white/5 italic text-[10px] uppercase tracking-widest bg-black"
    }, "Awaiting Scenario Data...");

    // Calculate total scenario scale relative to normal
    const overallScale = data.currentMetrics?.Total?.val && data.normalMetrics?.Total?.val ? data.currentMetrics.Total.val / data.normalMetrics.Total.val : 1.0;

    // --- TOOLTIP GENERATOR ---
    const tooltipHtml = `
        <style>
            @media (min-width: 768px) { #app-tooltip { max-width: 400px !important; width: 400px; } }
            .thresh-grid { display: grid; grid-template-columns: auto repeat(3, 1fr); gap: 4px 8px; font-size: 10px; }
            .thresh-grid .hdr { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #fff; border-bottom: 1px solid #1f2937; padding-bottom: 3px; }
            .thresh-grid .val { font-family: 'Inter', sans-serif; font-variant-numeric: tabular-nums; text-align: center; }
        </style>
        <div class="flex flex-col h-full w-full" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-balance-scale text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-medium text-yellow-500 uppercase text-[13px] tracking-widest leading-tight">Threat Scaling</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${selectedCaseName || 'NORMAL'} vs NORMAL</div>
                </div>
            </div>
            
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1">

                <p class="text-[10px] text-gray-400 leading-snug">Every scenario case is measured relative to <b class="text-white">NORMAL</b>. The <b>Mult</b> column shows how much harder each enemy class is compared to NORMAL — for example, a Mult of 1.60x for Light means 60% more light-class threat pressure in this case.</p>

                <div class="thresh-grid">
                    <div class="hdr">Class</div>
                    <div class="hdr" style="text-align:center">Mult</div>
                    <div class="hdr" style="text-align:center;color:#eab308">Min FP</div>
                    <div class="hdr" style="text-align:center;color:#10b981">Safe FP</div>
                    ${targetData?.chartData.map(c => `
                        <div class="font-bold tracking-wider" style="color: ${c.color}">${c.id}</div>
                        <div class="val ${c.scale > 1.05 ? 'text-red-400' : c.scale < 0.95 ? 'text-emerald-400' : 'text-gray-400'}">${c.scale.toFixed(2)}x</div>
                        <div class="val text-yellow-500">${c.min.toFixed(1)}</div>
                        <div class="val text-emerald-500">${c.safe.toFixed(1)}</div>
                    `).join('')}
                </div>
                
                <div class="bg-white/5 rounded p-2 border border-white/5 text-[10px] text-gray-400 leading-snug space-y-1.5">
                    <p><b class="text-white">Mult</b> — how this class's threat compares to NORMAL; the Min/Safe thresholds are scaled by it. Above 1.0 = more dangerous enemies of that class (higher bar), below 1.0 = fewer or weaker.</p>
                    <p><b class="text-yellow-500">Min FP</b> — the class's max FP for this case (every item maxed vs its enemies), multiplied by its Mult vs NORMAL.</p>
                    <p><b class="text-emerald-500">Safe FP</b> — a <b>1.25x</b> buffer over Min, giving margin for missed shots or overlapping threats.</p>
                </div>

                <div class="border-t border-gray-800 pt-2 space-y-1.5">
                    <p class="text-[10px] text-gray-400 leading-snug"><b class="text-white">Penalties:</b> If your firepower falls below Min, a penalty scales linearly from 1.0x down to 0.5x. At or below Min the penalty floors at 0.5x. At or above Safe, the penalty is 1.0x (no penalty). This penalty is averaged across all three classes and applied to your total firepower score.</p>
                    ${selectedCaseName && selectedCaseName.toUpperCase() !== 'NORMAL' ? `
                        <p class="text-[10px] text-yellow-600/80 italic leading-snug pt-1.5 border-t border-gray-800/50">
                            <b>${selectedCaseName}</b> scales to approximately 
                            <b style="color:${targetData.chartData[0].color}">${targetData.chartData[0].scale.toFixed(2)}x</b> Light, 
                            <b style="color:${targetData.chartData[1].color}">${targetData.chartData[1].scale.toFixed(2)}x</b> Medium, and 
                            <b style="color:${targetData.chartData[2].color}">${targetData.chartData[2].scale.toFixed(2)}x</b> Heavy 
                            threat vs NORMAL — on average <b>${overallScale.toFixed(2)}x</b> total threat mass. Each class's Min is its max FP scaled by that Mult; Safe is 1.25x Min.
                        </p>
                    ` : `
                        <p class="text-[10px] text-gray-500 italic leading-snug pt-1.5 border-t border-gray-800/50">
                            NORMAL is the baseline scenario. Select a different case to see how threat pressure scales per class.
                        </p>
                    `}
                </div>
            </div>
        </div>
    `;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full p-4 bg-black flex flex-col relative group/chart min-w-0 cursor-crosshair font-sans",
      style: {
        fontFamily: "'Inter', sans-serif"
      },
      "data-tooltip-html": tooltipHtml,
      onClick: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(tooltipHtml);
        }
      },
      onTouchStart: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(tooltipHtml);
        }
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 flex flex-col z-10 pointer-events-none"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/50 font-sans"
    }, "Firepower Thresholds"), /*#__PURE__*/React.createElement("div", {
      ref: el => valRefs.current.avgPenaltyContainer = el,
      className: "text-[11px] tabular-nums font-black mt-0.5 flex items-center gap-1",
      style: {
        color: getPenaltyColor(displayValsRef.current.avgPenalty)
      }
    }, /*#__PURE__*/React.createElement("span", null, "AVG PENALTY:"), /*#__PURE__*/React.createElement("span", {
      ref: el => valRefs.current.avgPenaltyText = el
    }, displayValsRef.current.avgPenalty.toFixed(2), "x"))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-col justify-end w-full h-full pt-10 pb-1 min-w-0 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-row items-center justify-center gap-1 w-full min-w-0"
    }, targetData.chartData.map(c => {
      // Ring geometry perfectly touching: 45 - 5 = 40 (Outer Inner Edge). 35 + 5 = 40 (Inner Outer Edge)
      const rInner = 35;
      const rOuter = 45;
      const cInner = 2 * Math.PI * rInner;
      const cOuter = 2 * Math.PI * rOuter;
      return /*#__PURE__*/React.createElement("div", {
        key: c.id,
        className: "flex flex-col items-center justify-center min-w-0 flex-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] font-black uppercase tracking-widest text-white/70 truncate",
        style: {
          color: c.color
        }
      }, "Anti-", c.id), /*#__PURE__*/React.createElement("div", {
        className: "relative w-full max-w-[120px] aspect-square flex items-center justify-center my-2"
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 120 120",
        className: `w-full h-full transform -rotate-90 ${isMobile ? '' : 'drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]'}`
      }, /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rInner,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rOuter,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rInner,
        fill: "transparent",
        stroke: c.color,
        strokeWidth: "10",
        strokeDasharray: `${c.innerProgress * cInner} ${cInner}`,
        style: {
          transition: isMobile ? 'stroke-dasharray 0.3s ease-out' : 'stroke-dasharray 0.7s ease-out'
        }
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rOuter,
        fill: "transparent",
        stroke: c.color,
        strokeWidth: "10",
        strokeDasharray: `${c.outerProgress * cOuter} ${cOuter}`,
        style: {
          transition: isMobile ? 'stroke-dasharray 0.3s ease-out' : 'stroke-dasharray 0.7s ease-out 0.1s'
        }
      })), /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 flex items-center justify-center pointer-events-none mt-0.5"
      }, /*#__PURE__*/React.createElement("span", {
        ref: el => valRefs.current[`${c.id}_lVal`] = el,
        className: "text-xl tabular-nums font-black text-white"
      }, displayValsRef.current[`${c.id}_lVal`].toFixed(1)))), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-center gap-0.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 text-[14px] tabular-nums tracking-widest"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-gray-500 uppercase font-black text-[10px]"
      }, "Min:"), /*#__PURE__*/React.createElement("span", {
        className: "text-yellow-500 font-bold"
      }, c.min.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 text-[14px] tabular-nums tracking-widest"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-gray-500 uppercase font-black text-[10px]"
      }, "Safe:"), /*#__PURE__*/React.createElement("span", {
        className: "text-emerald-500 font-bold"
      }, c.safe.toFixed(1)))));
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-full flex flex-col shrink-0 border-t border-white/5 pt-1.5 mt-3"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-widest text-white/50 text-center mb-1"
    }, "Penalties"), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-row items-center justify-center gap-1 w-full"
    }, targetData.chartData.map(c => /*#__PURE__*/React.createElement("div", {
      key: c.id,
      ref: el => valRefs.current[`${c.id}_penalty`] = el,
      className: "flex-1 text-center tabular-nums font-bold text-[14px]",
      style: {
        color: getPenaltyColor(displayValsRef.current[`${c.id}_penalty`])
      }
    }, displayValsRef.current[`${c.id}_penalty`].toFixed(2), "x"))))));
  };
}

/* ── volatility_chart.jsx ──────────────────────────────────────────── */
{
  // Static bracket configs outside component to avoid re-creation
  const SURGE_BRACKETS = [{
    max: 15,
    color: '#3b82f6',
    name: 'Minimal',
    desc: 'Low burst power. Struggles with enemy reinforcement calls; more support focused than assault focused. Minimal area saturation.'
  }, {
    max: 30,
    color: '#22c55e',
    name: 'Measured',
    desc: 'Moderate burst power. Handles routine enemy reinforcement calls and can assault small bases. Limited area saturation.'
  }, {
    max: 40,
    color: '#eab308',
    name: 'Above Average',
    desc: 'Strong burst power. Deals with regular enemy reinforcement calls and assaults small to medium bases consistently. Covers a modest area.'
  }, {
    max: 50,
    color: '#f97316',
    name: 'Aggressive',
    desc: 'Very strong burst power. Efficiently clears heavier enemy reinforcement waves and assaults medium to large bases. Saturates a wide area.'
  }, {
    max: 60,
    color: '#ef4444',
    name: 'Saturation',
    desc: 'Extreme burst power. Wipes out large bases and superbases with minimal effort. Saturates a large area of terrain.'
  }, {
    max: Infinity,
    color: '#7f1d1d',
    name: 'Apocalyptic',
    desc: 'Overwhelming burst power. Instantly clears the heaviest enemy reinforcement waves and superbases, saturating hundreds of square metres of terrain with democracy.'
  }];
  const DANGER_BRACKETS = [{
    max: 15,
    color: '#3b82f6',
    name: 'Safe',
    desc: 'Near-zero friendly fire and self-damage risk.'
  }, {
    max: 30,
    color: '#22c55e',
    name: 'Controlled',
    desc: 'Low friendly fire and self-damage risk. Slightly increased stim usage, negligible reinforcement loss, minimal effect on mission time. Little coordination required.'
  }, {
    max: 40,
    color: '#eab308',
    name: 'Accidental',
    desc: 'Moderate friendly fire and self-damage risk. Increased stim usage and occasional reinforcement loss; mission time may lengthen. Some positioning awareness helps.'
  }, {
    max: 50,
    color: '#f97316',
    name: 'Hazardous',
    desc: 'Significant friendly fire and self-damage risk. Expect much higher stim usage, regular reinforcement loss, longer mission times, and disruption. Careful positioning needed.'
  }, {
    max: 60,
    color: '#ef4444',
    name: 'Volatile',
    desc: 'Severe friendly fire and self-damage risk. Heavily increased stim usage and major reinforcement depletion, noticeably extending mission time. Active hindrance to team coordination without discipline.'
  }, {
    max: Infinity,
    color: '#7f1d1d',
    name: 'Catastrophic',
    desc: 'Maximum friendly fire and self-damage risk. Extreme stim usage and reinforcement depletion, significantly extending mission time. Demands extremely careful coordination, stratagem timing and positioning to stay viable.'
  }];
  const getBracket = (val, brackets) => brackets.find(b => val < b.max) || brackets[brackets.length - 1];

  // Meaningful data ceiling: the top bracket begins ~60-70%, so the axis caps here rather than 100.
  // THRESHOLD is the surge/danger value that separates "high" from "low" (raise it to make the quadrants unequal).
  const THRESHOLD = 35;
  window.VolatilityChart = React.memo(({
    metrics
  }) => {
    if (!metrics) return null;
    const surge = metrics.playstyle.surge_power.pct || 0;
    const danger = metrics.playstyle.danger.pct || 0;
    // Axis caps at 70% normally; expands to 100% if either value exceeds 70 so the point stays on-chart.
    const MAX_SCALE = surge > 70 || danger > 70 ? 100 : 70;
    const VOL_TICKS = Array.from({
      length: Math.floor(MAX_SCALE / 10) + 1
    }, (_, i) => i * 10);
    const posOf = v => Math.max(0, Math.min(MAX_SCALE, v)) / MAX_SCALE * 100; // data value -> SVG %
    const xPct = posOf(surge);
    const yPct = 100 - posOf(danger);
    const divX = posOf(THRESHOLD); // vertical divider (surge threshold)
    const divY = 100 - divX; // horizontal divider (danger threshold; y is inverted)

    const surgeData = React.useMemo(() => getBracket(surge, SURGE_BRACKETS), [surge]);
    const dangerData = React.useMemo(() => getBracket(danger, DANGER_BRACKETS), [danger]);
    const tooltipHtml = React.useMemo(() => `
        <div class="flex flex-col h-full w-full" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-bolt text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-medium text-yellow-500 uppercase text-[13px] tracking-widest leading-tight">Volatility Analysis</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Tactical Metrics</div>
                </div>
            </div>
            
            <div class="space-y-4 overflow-y-auto custom-scrollbar-minimal pr-1">
                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Surge Power</span>
                        <span class="text-[12px] text-white" style="font-variant-numeric: tabular-nums">${surge.toFixed(1)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">The burst output a loadout can put out in a short engagement. Higher means faster kills and stronger base assaults.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${surge}%; background-color: ${surgeData.color}"></div>
                    </div>
                    <div class="text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${surgeData.color}">${surgeData.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${surgeData.desc}</div>
                </div>

                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Danger</span>
                        <span class="text-[12px] text-white" style="font-variant-numeric: tabular-nums">${danger.toFixed(1)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">The risk a loadout poses to your own squad from friendly-fire, self-damage and area-effect overlap.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${danger}%; background-color: ${dangerData.color}"></div>
                    </div>
                    <div class="text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${dangerData.color}">${dangerData.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${dangerData.desc}</div>
                </div>

            </div>
        </div>
    `, [surge, danger, surgeData, dangerData]);
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair overflow-hidden",
      style: {
        fontFamily: "'Inter', sans-serif"
      },
      onClick: () => {
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(tooltipHtml);
      },
      onTouchStart: () => {
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(tooltipHtml);
      },
      "data-tooltip-html": tooltipHtml
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 z-20 pointer-events-none"
    }, "Volatility Metrics"), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex min-h-0 min-w-0 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 w-10 pr-2 text-[8px] text-white/50 tabular-nums z-10"
    }, VOL_TICKS.map(val => /*#__PURE__*/React.createElement("span", {
      key: `y-${val}`,
      className: "absolute right-2 -translate-y-1/2",
      style: {
        top: `${100 - posOf(val)}%`
      }
    }, val))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 flex items-center justify-center z-10 w-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase"
    }, "Danger (%)")), /*#__PURE__*/React.createElement("div", {
      className: "relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 100 100",
      preserveAspectRatio: "none",
      className: "absolute inset-0 w-full h-full overflow-visible"
    }, /*#__PURE__*/React.createElement("rect", {
      x: "0",
      y: "0",
      width: divX,
      height: divY,
      fill: "rgba(239, 68, 68, 0.03)"
    }), /*#__PURE__*/React.createElement("rect", {
      x: divX,
      y: "0",
      width: 100 - divX,
      height: divY,
      fill: "rgba(249, 115, 22, 0.03)"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "0",
      y: divY,
      width: divX,
      height: 100 - divY,
      fill: "rgba(34, 197, 94, 0.03)"
    }), /*#__PURE__*/React.createElement("rect", {
      x: divX,
      y: divY,
      width: 100 - divX,
      height: 100 - divY,
      fill: "rgba(59, 130, 246, 0.03)"
    }), VOL_TICKS.map(val => {
      const gp = posOf(val);
      return /*#__PURE__*/React.createElement(React.Fragment, {
        key: val
      }, /*#__PURE__*/React.createElement("line", {
        x1: gp,
        y1: "0",
        x2: gp,
        y2: "100",
        stroke: "rgba(255,255,255,0.05)",
        strokeWidth: "0.5",
        vectorEffect: "non-scaling-stroke"
      }), /*#__PURE__*/React.createElement("line", {
        x1: "0",
        y1: gp,
        x2: "100",
        y2: gp,
        stroke: "rgba(255,255,255,0.05)",
        strokeWidth: "0.5",
        vectorEffect: "non-scaling-stroke"
      }));
    }), /*#__PURE__*/React.createElement("line", {
      x1: divX,
      y1: "0",
      x2: divX,
      y2: "100",
      stroke: "rgba(255,255,255,0.15)",
      strokeWidth: "1",
      strokeDasharray: "2 2",
      vectorEffect: "non-scaling-stroke"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: divY,
      x2: "100",
      y2: divY,
      stroke: "rgba(255,255,255,0.15)",
      strokeWidth: "1",
      strokeDasharray: "2 2",
      vectorEffect: "non-scaling-stroke"
    }), /*#__PURE__*/React.createElement("line", {
      x1: xPct,
      y1: "100",
      x2: xPct,
      y2: yPct,
      stroke: surgeData.color,
      strokeWidth: "1.2",
      strokeDasharray: "3 3",
      vectorEffect: "non-scaling-stroke",
      style: {
        transition: 'x1 0.7s ease-out, x2 0.7s ease-out, y2 0.7s ease-out'
      }
    }), /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: yPct,
      x2: xPct,
      y2: yPct,
      stroke: dangerData.color,
      strokeWidth: "1.2",
      strokeDasharray: "3 3",
      vectorEffect: "non-scaling-stroke",
      style: {
        transition: 'y1 0.7s ease-out, x2 0.7s ease-out, y2 0.7s ease-out'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute pointer-events-none z-10 transition-all duration-700 ease-out",
      style: {
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: 'translate(-50%, -50%)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative w-3 h-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1/2 left-0 w-full h-[2.5px] bg-white rounded-full -translate-y-1/2"
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute left-1/2 top-0 h-full w-[2.5px] bg-white rounded-full -translate-x-1/2"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "absolute pointer-events-none z-10 transition-all duration-700 ease-out",
      style: {
        left: `${xPct}%`,
        top: `${yPct}%`,
        transform: 'translate(-50%, calc(-100% - 8px))'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-black/85 rounded px-1.5 py-0.5 text-[9px] text-white whitespace-nowrap tabular-nums"
    }, surge.toFixed(0), "% S / ", danger.toFixed(0), "% D")), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 opacity-80 pointer-events-none overflow-hidden"
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute text-[9px] uppercase tracking-tighter text-[#ef4444] whitespace-nowrap",
      style: {
        left: `${divX / 2}%`,
        top: `${divY / 2}%`,
        transform: 'translate(-50%,-50%) rotate(-12deg)'
      }
    }, "Hazardous"), /*#__PURE__*/React.createElement("span", {
      className: "absolute text-[9px] uppercase tracking-tighter text-[#f97316] whitespace-nowrap",
      style: {
        left: `${divX + (100 - divX) / 2}%`,
        top: `${divY / 2}%`,
        transform: 'translate(-50%,-50%) rotate(-12deg)'
      }
    }, "Indiscriminate"), /*#__PURE__*/React.createElement("span", {
      className: "absolute text-[9px] uppercase tracking-tighter text-[#22c55e] whitespace-nowrap",
      style: {
        left: `${divX / 2}%`,
        top: `${divY + (100 - divY) / 2}%`,
        transform: 'translate(-50%,-50%) rotate(-12deg)'
      }
    }, "Stable"), /*#__PURE__*/React.createElement("span", {
      className: "absolute text-[9px] uppercase tracking-tighter text-[#3b82f6] whitespace-nowrap",
      style: {
        left: `${divX + (100 - divX) / 2}%`,
        top: `${divY + (100 - divY) / 2}%`,
        transform: 'translate(-50%,-50%) rotate(-12deg)'
      }
    }, "Surgical")), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full left-0 w-full text-[8px] text-white/50 tabular-nums h-4 mt-1"
    }, VOL_TICKS.map(val => /*#__PURE__*/React.createElement("span", {
      key: `x-${val}`,
      className: "absolute top-0 -translate-x-1/2",
      style: {
        left: `${posOf(val)}%`
      }
    }, val))), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full mt-5 left-0 w-full flex justify-center"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-gray-500 tracking-widest uppercase"
    }, "Surge Power (%)")))));
  });
}

/* ── range_model.jsx ───────────────────────────────────────────────── */
{
  window.RANGE_CONFIG_DEFAULT = {
    chart: {
      MAX_DISTANCE: 100,
      RESOLUTION: 1
    },
    physics: {
      RHO: 1.2,
      BASE_TARGET_SIZE: 0.5,
      HUMAN_ERROR_MRAD: 0.1
    },
    limits: {
      MAX_THROW_RANGE: 50,
      SENTRY_DEADZONE: 10,
      MELEE_MAX_RANGE: 3,
      BAYONET_RANGE: 2,
      GRENADE_BLAST_FALLOFF: 5
    },
    area: {
      DANGER_MULT: 0.75
    },
    // flat effectiveness while standing inside an area stratagem's spread (25% penalty), snaps to 100% at the edge
    coeff: {
      DAMAGE_FALLOFF_MAX: 0.75,
      DRAG_K: 2,
      ERGO_PIVOT: 50,
      ERGO_STATIC: 0.20,
      ERGO_DYNAMIC: 0.80,
      ERGO_DYN_DECAY: 5,
      RECOIL_SETTLE_MS: 5.0,
      RECOIL_PACING_DIST: 40
    }
  };
  (function () {
    const n = (v, f) => {
      if (v === null || v === undefined || v === '') return f;
      const x = parseFloat(v);
      return isNaN(x) ? f : x;
    };
    const has = v => v !== null && v !== undefined && v !== '';
    const flag = v => v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
    function physicsBreakdown(it, dist, cfg) {
      const mass = n(it.mass, 0),
        drag = n(it.drag, 0.3),
        calibre = n(it.calibre, 0);
      let K = 0;
      if (mass > 0 && calibre > 0) {
        const A = Math.PI * Math.pow(calibre / 2 / 1000, 2);
        K = 0.5 * cfg.physics.RHO * A * drag / (mass / 1000);
      }
      const falloff = K === 0 ? 1 : 1 - cfg.coeff.DAMAGE_FALLOFF_MAX * (1 - Math.exp(-cfg.coeff.DRAG_K * K * dist));
      const bs = n(it.spread, 0),
        sH = n(it.spread_h, bs),
        sV = n(it.spread_v, bs);
      const devM = (Math.sqrt(sH * sH + sV * sV) + cfg.physics.HUMAN_ERROR_MRAD) / 1000 * dist;
      const units = n(it.units, 1);
      const target = cfg.physics.BASE_TARGET_SIZE + (it.hasExpl ? n(it.inner_radius, 1) : 0) + (units > 1 ? devM * (1 - 1 / units) : 0);
      const hit = dist === 0 ? 1 : 1 / (1 + Math.pow(devM / target, 2));
      let recoil = 1;
      const rpm = n(it.rpm, 0);
      if (rpm > 0) {
        const rMag = Math.sqrt(Math.pow(n(it.recoil_h, 0), 2) + Math.pow(n(it.recoil_v, 0), 2));
        const pacing = dist * dist / (dist * dist + Math.pow(cfg.coeff.RECOIL_PACING_DIST, 2));
        recoil = 60000 / (60000 / rpm + rMag * cfg.coeff.RECOIL_SETTLE_MS * pacing) / rpm;
      }
      let ergo = n(it.ergo, n(it.ergonomics, has(it.handling) ? parseFloat(it.handling) * 100 : 50)),
        ergoF = 1;
      if (ergo < cfg.coeff.ERGO_PIVOT) {
        const def = 1 - ergo / cfg.coeff.ERGO_PIVOT;
        ergoF = Math.max(0, 1 - (cfg.coeff.ERGO_STATIC * def + cfg.coeff.ERGO_DYNAMIC * def * (cfg.coeff.ERGO_DYN_DECAY / (dist + cfg.coeff.ERGO_DYN_DECAY))));
      }
      return {
        falloff,
        hit,
        recoil,
        ergo: ergoF,
        score: 100 * falloff * hit * recoil * ergoF
      };
    }
    window.rangeFactorsAt = function (it, dist, cfg) {
      cfg = cfg || window.RANGE_CONFIG_DEFAULT;
      if (it.path === 'physics') return physicsBreakdown(it, dist, cfg);
      if (it.path === 'spray') return {
        falloff: null,
        hit: null,
        recoil: null,
        ergo: null,
        score: 100
      }; // flat; max_range cutoff applied in computeRangeCurve
      if (it.path === 'beacon') return {
        falloff: null,
        hit: null,
        recoil: null,
        ergo: null,
        score: 100
      }; // beacon geometry applied in computeRangeCurve
      if (it.path === 'melee') return {
        falloff: 1,
        hit: 1,
        recoil: 1,
        ergo: 1,
        score: dist <= cfg.limits.MELEE_MAX_RANGE ? 100 : 0
      };
      return {
        falloff: null,
        hit: null,
        recoil: null,
        ergo: null,
        score: 0
      };
    };

    // Build the firing modes for a raw RANGE_INPUTS entry (type-driven; Explosion is a payload).
    window.itemRangeModes = function (raw) {
      if (!raw) return [];
      const cat = (raw.type || '').toLowerCase(),
        name = (raw.item || '').toUpperCase();
      const support = flag(raw.support_weapon);
      const beacon = cat === 'stratagem' && /EAGLE|ORBITAL|STRIKE|BARRAGE/.test(name);
      const sentry = /SENTRY|EMPLACEMENT|TURRET|TOWER|MINE/.test(name);
      const common = {
        item: raw.item,
        type: raw.type,
        icon: raw.icon,
        melee: flag(raw.melee),
        bayonet: flag(raw.bayonet),
        support,
        sentry
      };
      const backpack = flag(raw.backpack);
      // area footprint may be on the raw entry OR on one of its mode/part rows
      const areaSrc = (raw.impact_shape && String(raw.impact_shape).toLowerCase().match(/circle|line/) ? raw : (raw.modes || []).find(m => (m.impact_shape || '').toString().toLowerCase().match(/circle|line/))) || null;
      const areaShape = areaSrc ? (areaSrc.impact_shape || '').toString().toLowerCase() : '';
      const isArea = cat === 'stratagem' && !support && !backpack && (areaShape === 'circle' || areaShape === 'line');
      if (isArea) {
        // eagle/orbital AREA attack — you want to be OUTSIDE the impact zone
        return [Object.assign({}, common, {
          ctype: 'Area',
          path: 'area',
          delivery: 'area',
          shape: areaShape,
          impact_spread: areaSrc.impact_spread,
          impact_length: areaSrc.impact_length,
          impact_width: areaSrc.impact_width
        })];
      }
      // Beacon strike: called-in orbital/eagle (not area) with a projectile + explosion — the shell
      // lands at the thrown beacon and explodes there. Range = beacon throw range, not shell flight.
      const subtype = (raw.subtype || '').toLowerCase();
      const isCalled = cat === 'stratagem' && !support && !backpack && (subtype === 'orbital' || subtype === 'eagle' || beacon);
      const hasProjMode = (raw.modes || []).some(m => /projectile/i.test(m.ctype));
      if (isCalled && !isArea && (hasProjMode || raw.has_explosive)) {
        return [Object.assign({}, common, {
          ctype: 'Beacon',
          path: 'beacon',
          delivery: 'beacon',
          hasExpl: true,
          inner_radius: raw.inner_radius,
          outer_radius: raw.outer_radius
        })];
      }
      if (cat === 'grenade') {
        // thrown grenade — one thrown mode
        return [Object.assign({}, common, {
          ctype: 'Thrown',
          path: 'thrown',
          delivery: 'thrown',
          hasExpl: true,
          inner_radius: raw.inner_radius,
          outer_radius: raw.outer_radius
        })];
      }
      const out = [];
      (raw.modes || []).forEach(m => {
        const hasVel = (parseFloat(m.velocity) || 0) > 0,
          hasMax = has(m.max_range);
        if (!hasVel && !hasMax) return; // no range data → not a usable mode
        const isProj = /projectile/i.test(m.ctype);
        const expl = raw.has_explosive && isProj;
        out.push(Object.assign({}, common, m, {
          ctype: m.ctype,
          path: hasVel ? 'physics' : 'spray',
          delivery: expl ? 'shot' : 'none',
          hasExpl: expl,
          inner_radius: expl ? raw.inner_radius : null,
          outer_radius: expl ? raw.outer_radius : null
        }));
      });
      if (!out.length && flag(raw.melee)) out.push(Object.assign({}, common, {
        ctype: 'Melee',
        path: 'melee',
        delivery: 'none'
      }));
      return out;
    };
    window.computeRangeCurve = function (item, config, mods) {
      const cfg = config || window.RANGE_CONFIG_DEFAULT;
      const it = item;
      const L = Object.assign({}, cfg.limits);
      if (mods) {
        if (mods.throwRangeMult) L.MAX_THROW_RANGE *= mods.throwRangeMult;
        if (mods.maxRangeMult && it.max_range) it.max_range *= mods.maxRangeMult;
      }
      const c = Object.assign({}, cfg, {
        limits: L
      });
      const MAX = c.chart.MAX_DISTANCE,
        res = Math.max(1, c.chart.RESOLUTION || 1);
      const thrown = it.delivery === 'thrown',
        shot = it.delivery === 'shot',
        area = it.delivery === 'area',
        beaconStrike = it.delivery === 'beacon';
      const ir = n(it.inner_radius, thrown ? 0 : 1),
        or = n(it.outer_radius, thrown ? c.limits.GRENADE_BLAST_FALLOFF : 5);

      // ── AREA stratagem geometry ──────────────────────────────────────────
      // Shells land anywhere within the impact zone. Effectiveness vs YOUR distance from the beacon:
      //   danger zone (0 → reach): you're inside where shells fall — still works, but risky. Ramps
      //     linearly from DANGER_FLOOR at 0 up to 100% at the zone edge.
      //   sweet spot (reach → reach + throw): outside the zone, beacon still throwable in → flat 100%.
      //   drop-off (→ reach + throw + reach): beacon barely reaches → linear to 0.
      // circle: reach = impact_spread (radius). line: reach = impact_length (shells walk away).
      let areaReach = 0;
      if (area) {
        areaReach = it.shape === 'line' ? n(it.impact_length, 0) : n(it.impact_spread, 0);
        if (areaReach <= 0) areaReach = 50; // fallback if unspecified
      }
      const throwR = c.limits.MAX_THROW_RANGE;
      const AF = c.area && c.area.DANGER_MULT != null ? c.area.DANGER_MULT : 0.75;
      const out = [];
      for (let d = 0; d <= MAX; d += res) {
        let score;
        if (beaconStrike) {
          const throwR = c.limits.MAX_THROW_RANGE,
            o = n(it.outer_radius, 5) || 5;
          if (d < o) score = 75;else if (d <= throwR) score = 100;else if (d <= throwR + o) score = 100 * (1 - (d - throwR) / o);else score = 0;
        } else if (area) {
          if (d < areaReach) {
            // inside the spread — flat 25% penalty (you're standing in the landing zone)
            score = 100 * AF;
          } else if (d <= areaReach + throwR) {
            score = 100; // sweet spot: outside zone, beacon still lands in
          } else {
            const dropEnd = areaReach + throwR + areaReach; // beacon thrown to the far edge of the zone
            score = d <= dropEnd && dropEnd - (areaReach + throwR) > 0 ? 100 * (1 - (d - (areaReach + throwR)) / (dropEnd - (areaReach + throwR))) : 0;
          }
        } else if (thrown) {
          const rIn = c.limits.MAX_THROW_RANGE + ir,
            rOut = c.limits.MAX_THROW_RANGE + Math.max(or, ir);
          if (d <= rIn) score = 100;else if (d <= rOut && rOut - rIn > 0) score = 100 * (1 - (d - rIn) / (rOut - rIn));else score = 0;
        } else {
          score = window.rangeFactorsAt(it, d, c).score;
          if (shot) {
            if (d <= ir) score = 0;else if (d <= or) {
              const rD = or - ir;
              if (rD > 0) score *= (d - ir) / rD;
            }
          }
          if (it.bayonet && d <= c.limits.BAYONET_RANGE) score = Math.max(score, 100);
          if (it.sentry && d < c.limits.SENTRY_DEADZONE) score *= Math.max(0, d / c.limits.SENTRY_DEADZONE);
          if (it.max_range && d > it.max_range) score = 0; // hard cutoff (component ends here)
        }
        out.push({
          d,
          score: Math.min(100, Math.max(0, score))
        });
      }
      return out;
    };

    // Per-item: each mode's curve + the max-envelope combined curve. Identical curves deduped.
    window.computeItemCurves = function (raw, config) {
      const cfg = config || window.RANGE_CONFIG_DEFAULT;
      const per = [];
      window.itemRangeModes(raw).forEach(m => {
        const curve = window.computeRangeCurve(m, cfg);
        const sig = curve.map(p => Math.round(p.score)).join(',');
        if (per.some(p => p.sig === sig)) return;
        per.push({
          ctype: m.ctype,
          curve,
          sig,
          mode: m
        });
      });
      const counts = {};
      per.forEach(p => {
        counts[p.ctype] = (counts[p.ctype] || 0) + 1;
        p.key = counts[p.ctype] > 1 ? `${p.ctype} ${counts[p.ctype]}` : p.ctype;
      });
      let combined = [];
      if (per.length) {
        const len = per[0].curve.length;
        for (let i = 0; i < len; i++) {
          let s = 0;
          per.forEach(p => {
            const v = p.curve[i];
            if (v && v.score > s) s = v.score;
          });
          combined.push({
            d: per[0].curve[i].d,
            score: s
          });
        }
      }
      return {
        combined,
        per
      };
    };

    // Exposed for direct callers (the builder chart) that already know a component is physics.
    window.RangeModel = {
      physicsBreakdown: physicsBreakdown,
      config: window.RANGE_CONFIG_DEFAULT
    };
  })();
}

/* ── range_chart.jsx ───────────────────────────────────────────────── */
{
  /* ==========================================================================
     SHARED RANGE MODEL (single source of truth) — lives here so the builder needs
     no extra compiler entry. The admin range_editor.jsx references these window.*
     globals rather than redefining the formulas.
     ========================================================================== */
  // Range model lives in range_model.jsx (window.RangeModel + globals), loaded before this file.

  /* ──────────────────────────────────────────────────────────────────────────
     SELF-CONTAINED RANGE MODEL (guarded fallback).
     The builder is served from builder_bundle.js; if range_model.jsx is not part
     of that bundle, window.computeItemCurves would be undefined and NOTHING would
     plot. This guard defines the canonical model (identical to range_model.jsx /
     the admin editor) only when it hasn't already been loaded, so the chart works
     regardless of whether range_model.jsx is bundled or in what order.
     ────────────────────────────────────────────────────────────────────────── */
  if (typeof window.computeItemCurves !== 'function') {
    window.RANGE_CONFIG_DEFAULT = {
      chart: {
        MAX_DISTANCE: 100,
        RESOLUTION: 1
      },
      physics: {
        RHO: 1.2,
        BASE_TARGET_SIZE: 0.5,
        HUMAN_ERROR_MRAD: 0.1
      },
      limits: {
        MAX_THROW_RANGE: 50,
        SENTRY_DEADZONE: 10,
        MELEE_MAX_RANGE: 3,
        BAYONET_RANGE: 2,
        GRENADE_BLAST_FALLOFF: 5
      },
      area: {
        DANGER_MULT: 0.75
      },
      // flat effectiveness while standing inside an area stratagem's spread (25% penalty), snaps to 100% at the edge
      coeff: {
        DAMAGE_FALLOFF_MAX: 0.75,
        DRAG_K: 2,
        ERGO_PIVOT: 50,
        ERGO_STATIC: 0.20,
        ERGO_DYNAMIC: 0.80,
        ERGO_DYN_DECAY: 5,
        RECOIL_SETTLE_MS: 5.0,
        RECOIL_PACING_DIST: 40
      }
    };
    (function () {
      const n = (v, f) => {
        if (v === null || v === undefined || v === '') return f;
        const x = parseFloat(v);
        return isNaN(x) ? f : x;
      };
      const has = v => v !== null && v !== undefined && v !== '';
      const flag = v => v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
      function physicsBreakdown(it, dist, cfg) {
        const mass = n(it.mass, 0),
          drag = n(it.drag, 0.3),
          calibre = n(it.calibre, 0);
        let K = 0;
        if (mass > 0 && calibre > 0) {
          const A = Math.PI * Math.pow(calibre / 2 / 1000, 2);
          K = 0.5 * cfg.physics.RHO * A * drag / (mass / 1000);
        }
        const falloff = K === 0 ? 1 : 1 - cfg.coeff.DAMAGE_FALLOFF_MAX * (1 - Math.exp(-cfg.coeff.DRAG_K * K * dist));
        const bs = n(it.spread, 0),
          sH = n(it.spread_h, bs),
          sV = n(it.spread_v, bs);
        const devM = (Math.sqrt(sH * sH + sV * sV) + cfg.physics.HUMAN_ERROR_MRAD) / 1000 * dist;
        const units = n(it.units, 1);
        const target = cfg.physics.BASE_TARGET_SIZE + (it.hasExpl ? n(it.inner_radius, 1) : 0) + (units > 1 ? devM * (1 - 1 / units) : 0);
        const hit = dist === 0 ? 1 : 1 / (1 + Math.pow(devM / target, 2));
        let recoil = 1;
        const rpm = n(it.rpm, 0);
        if (rpm > 0) {
          const rMag = Math.sqrt(Math.pow(n(it.recoil_h, 0), 2) + Math.pow(n(it.recoil_v, 0), 2));
          const pacing = dist * dist / (dist * dist + Math.pow(cfg.coeff.RECOIL_PACING_DIST, 2));
          recoil = 60000 / (60000 / rpm + rMag * cfg.coeff.RECOIL_SETTLE_MS * pacing) / rpm;
        }
        let ergo = n(it.ergo, n(it.ergonomics, has(it.handling) ? parseFloat(it.handling) * 100 : 50)),
          ergoF = 1;
        if (ergo < cfg.coeff.ERGO_PIVOT) {
          const def = 1 - ergo / cfg.coeff.ERGO_PIVOT;
          ergoF = Math.max(0, 1 - (cfg.coeff.ERGO_STATIC * def + cfg.coeff.ERGO_DYNAMIC * def * (cfg.coeff.ERGO_DYN_DECAY / (dist + cfg.coeff.ERGO_DYN_DECAY))));
        }
        return {
          falloff,
          hit,
          recoil,
          ergo: ergoF,
          score: 100 * falloff * hit * recoil * ergoF
        };
      }
      window.rangeFactorsAt = function (it, dist, cfg) {
        cfg = cfg || window.RANGE_CONFIG_DEFAULT;
        if (it.path === 'physics') return physicsBreakdown(it, dist, cfg);
        if (it.path === 'spray') return {
          falloff: null,
          hit: null,
          recoil: null,
          ergo: null,
          score: 100
        }; // flat; max_range cutoff applied in computeRangeCurve
        if (it.path === 'beacon') return {
          falloff: null,
          hit: null,
          recoil: null,
          ergo: null,
          score: 100
        }; // beacon geometry applied in computeRangeCurve
        if (it.path === 'melee') return {
          falloff: 1,
          hit: 1,
          recoil: 1,
          ergo: 1,
          score: dist <= cfg.limits.MELEE_MAX_RANGE ? 100 : 0
        };
        return {
          falloff: null,
          hit: null,
          recoil: null,
          ergo: null,
          score: 0
        };
      };

      // Build the firing modes for a raw RANGE_INPUTS entry (type-driven; Explosion is a payload).
      window.itemRangeModes = function (raw) {
        if (!raw) return [];
        const cat = (raw.type || '').toLowerCase(),
          name = (raw.item || '').toUpperCase();
        const support = flag(raw.support_weapon);
        const beacon = cat === 'stratagem' && /EAGLE|ORBITAL|STRIKE|BARRAGE/.test(name);
        const sentry = /SENTRY|EMPLACEMENT|TURRET|TOWER|MINE/.test(name);
        const common = {
          item: raw.item,
          type: raw.type,
          icon: raw.icon,
          melee: flag(raw.melee),
          bayonet: flag(raw.bayonet),
          support,
          sentry
        };
        const backpack = flag(raw.backpack);
        // area footprint may be on the raw entry OR on one of its mode/part rows
        const areaSrc = (raw.impact_shape && String(raw.impact_shape).toLowerCase().match(/circle|line/) ? raw : (raw.modes || []).find(m => (m.impact_shape || '').toString().toLowerCase().match(/circle|line/))) || null;
        const areaShape = areaSrc ? (areaSrc.impact_shape || '').toString().toLowerCase() : '';
        const isArea = cat === 'stratagem' && !support && !backpack && (areaShape === 'circle' || areaShape === 'line');
        if (isArea) {
          // eagle/orbital AREA attack — you want to be OUTSIDE the impact zone
          return [Object.assign({}, common, {
            ctype: 'Area',
            path: 'area',
            delivery: 'area',
            shape: areaShape,
            impact_spread: areaSrc.impact_spread,
            impact_length: areaSrc.impact_length,
            impact_width: areaSrc.impact_width
          })];
        }
        // Beacon strike: called-in orbital/eagle (not area) with a projectile + explosion — the shell
        // lands at the thrown beacon and explodes there. Range = beacon throw range, not shell flight.
        const subtype = (raw.subtype || '').toLowerCase();
        const isCalled = cat === 'stratagem' && !support && !backpack && (subtype === 'orbital' || subtype === 'eagle' || beacon);
        const hasProjMode = (raw.modes || []).some(m => /projectile/i.test(m.ctype));
        if (isCalled && !isArea && (hasProjMode || raw.has_explosive)) {
          return [Object.assign({}, common, {
            ctype: 'Beacon',
            path: 'beacon',
            delivery: 'beacon',
            hasExpl: true,
            inner_radius: raw.inner_radius,
            outer_radius: raw.outer_radius
          })];
        }
        if (cat === 'grenade') {
          // thrown grenade — one thrown mode
          return [Object.assign({}, common, {
            ctype: 'Thrown',
            path: 'thrown',
            delivery: 'thrown',
            hasExpl: true,
            inner_radius: raw.inner_radius,
            outer_radius: raw.outer_radius
          })];
        }
        const out = [];
        (raw.modes || []).forEach(m => {
          const hasVel = (parseFloat(m.velocity) || 0) > 0,
            hasMax = has(m.max_range);
          if (!hasVel && !hasMax) return; // no range data → not a usable mode
          const isProj = /projectile/i.test(m.ctype);
          const expl = raw.has_explosive && isProj;
          out.push(Object.assign({}, common, m, {
            ctype: m.ctype,
            path: hasVel ? 'physics' : 'spray',
            delivery: expl ? 'shot' : 'none',
            hasExpl: expl,
            inner_radius: expl ? raw.inner_radius : null,
            outer_radius: expl ? raw.outer_radius : null
          }));
        });
        if (!out.length && flag(raw.melee)) out.push(Object.assign({}, common, {
          ctype: 'Melee',
          path: 'melee',
          delivery: 'none'
        }));
        return out;
      };
      window.computeRangeCurve = function (item, config, mods) {
        const cfg = config || window.RANGE_CONFIG_DEFAULT;
        const it = item;
        const L = Object.assign({}, cfg.limits);
        if (mods) {
          if (mods.throwRangeMult) L.MAX_THROW_RANGE *= mods.throwRangeMult;
          if (mods.maxRangeMult && it.max_range) it.max_range *= mods.maxRangeMult;
        }
        const c = Object.assign({}, cfg, {
          limits: L
        });
        const MAX = c.chart.MAX_DISTANCE,
          res = Math.max(1, c.chart.RESOLUTION || 1);
        const thrown = it.delivery === 'thrown',
          shot = it.delivery === 'shot',
          area = it.delivery === 'area',
          beaconStrike = it.delivery === 'beacon';
        const ir = n(it.inner_radius, thrown ? 0 : 1),
          or = n(it.outer_radius, thrown ? c.limits.GRENADE_BLAST_FALLOFF : 5);

        // ── AREA stratagem geometry ──────────────────────────────────────────
        // Shells land anywhere within the impact zone. Effectiveness vs YOUR distance from the beacon:
        //   danger zone (0 → reach): you're inside where shells fall — still works, but risky. Ramps
        //     linearly from DANGER_FLOOR at 0 up to 100% at the zone edge.
        //   sweet spot (reach → reach + throw): outside the zone, beacon still throwable in → flat 100%.
        //   drop-off (→ reach + throw + reach): beacon barely reaches → linear to 0.
        // circle: reach = impact_spread (radius). line: reach = impact_length (shells walk away).
        let areaReach = 0;
        if (area) {
          areaReach = it.shape === 'line' ? n(it.impact_length, 0) : n(it.impact_spread, 0);
          if (areaReach <= 0) areaReach = 50; // fallback if unspecified
        }
        const throwR = c.limits.MAX_THROW_RANGE;
        const AF = c.area && c.area.DANGER_MULT != null ? c.area.DANGER_MULT : 0.75;
        const out = [];
        for (let d = 0; d <= MAX; d += res) {
          let score;
          if (beaconStrike) {
            const throwR = c.limits.MAX_THROW_RANGE,
              o = n(it.outer_radius, 5) || 5;
            if (d < o) score = 75;else if (d <= throwR) score = 100;else if (d <= throwR + o) score = 100 * (1 - (d - throwR) / o);else score = 0;
          } else if (area) {
            if (d < areaReach) {
              // inside the spread — flat 25% penalty (you're standing in the landing zone)
              score = 100 * AF;
            } else if (d <= areaReach + throwR) {
              score = 100; // sweet spot: outside zone, beacon still lands in
            } else {
              const dropEnd = areaReach + throwR + areaReach; // beacon thrown to the far edge of the zone
              score = d <= dropEnd && dropEnd - (areaReach + throwR) > 0 ? 100 * (1 - (d - (areaReach + throwR)) / (dropEnd - (areaReach + throwR))) : 0;
            }
          } else if (thrown) {
            const rIn = c.limits.MAX_THROW_RANGE + ir,
              rOut = c.limits.MAX_THROW_RANGE + Math.max(or, ir);
            if (d <= rIn) score = 100;else if (d <= rOut && rOut - rIn > 0) score = 100 * (1 - (d - rIn) / (rOut - rIn));else score = 0;
          } else {
            score = window.rangeFactorsAt(it, d, c).score;
            if (shot) {
              if (d <= ir) score = 0;else if (d <= or) {
                const rD = or - ir;
                if (rD > 0) score *= (d - ir) / rD;
              }
            }
            if (it.bayonet && d <= c.limits.BAYONET_RANGE) score = Math.max(score, 100);
            if (it.sentry && d < c.limits.SENTRY_DEADZONE) score *= Math.max(0, d / c.limits.SENTRY_DEADZONE);
            if (it.max_range && d > it.max_range) score = 0; // hard cutoff (component ends here)
          }
          out.push({
            d,
            score: Math.min(100, Math.max(0, score))
          });
        }
        return out;
      };

      // Per-item: each mode's curve + the max-envelope combined curve. Identical curves deduped.
      window.computeItemCurves = function (raw, config) {
        const cfg = config || window.RANGE_CONFIG_DEFAULT;
        const per = [];
        window.itemRangeModes(raw).forEach(m => {
          const curve = window.computeRangeCurve(m, cfg);
          const sig = curve.map(p => Math.round(p.score)).join(',');
          if (per.some(p => p.sig === sig)) return;
          per.push({
            ctype: m.ctype,
            curve,
            sig,
            mode: m
          });
        });
        const counts = {};
        per.forEach(p => {
          counts[p.ctype] = (counts[p.ctype] || 0) + 1;
          p.key = counts[p.ctype] > 1 ? `${p.ctype} ${counts[p.ctype]}` : p.ctype;
        });
        let combined = [];
        if (per.length) {
          const len = per[0].curve.length;
          for (let i = 0; i < len; i++) {
            let s = 0;
            per.forEach(p => {
              const v = p.curve[i];
              if (v && v.score > s) s = v.score;
            });
            combined.push({
              d: per[0].curve[i].d,
              score: s
            });
          }
        }
        return {
          combined,
          per
        };
      };

      // Exposed for direct callers (the builder chart) that already know a component is physics.
      window.RangeModel = {
        physicsBreakdown: physicsBreakdown,
        config: window.RANGE_CONFIG_DEFAULT
      };
    })();
  }
  const RANGE_RULES = {
    CHART: {
      MAX_DISTANCE: 150,
      // X-axis limit (meters)
      RESOLUTION: 1 // Calculate score every 1 meter
    },
    PHYSICS: {
      RHO: 1.2,
      // Air density
      BASE_TARGET_SIZE: 0.5,
      // 1.0m diameter target for drop-off calculation
      BASE_RPM_FALLBACK: 60,
      // Default RPM if database is missing it
      HUMAN_ERROR_MRAD: 0.1 // Baseline sway/inaccuracy
    },
    LIMITS: {
      MAX_THROW_RANGE: 50,
      // Eagles & Orbitals max beacon distance
      SENTRY_DEADZONE: 10,
      // Sentries/Emplacements track poorly at point-blank
      MELEE_MAX_RANGE: 3,
      // Pure Melee weapons range limit
      BAYONET_RANGE: 2,
      // Guaranteed 100% effectiveness in CQC for bayonets
      GRENADE_THROW_RANGE: 35,
      // Hand-grenade max throw distance (grenades carry no DB range/blast data)
      GRENADE_BLAST_FALLOFF: 5 // Blast reaches this far past the throw point, falling off to 0
    }
  };

  // Strict parser: Treats 0 as valid, only ignores null, undefined, or empty string.
  const parseNum = (val, fallback) => {
    if (val === null || val === undefined || val === '') return fallback;
    const n = parseFloat(val);
    return isNaN(n) ? fallback : n;
  };

  // --- MISSING-DATA DETECTION (mirrors the tempo chart: flag it, don't silently coerce) ---
  // '' / null / undefined -> 'missing'; '--' or '-' -> 'na' (deliberately N/A); else -> 'value' (0 is real).
  const classifyVal = v => {
    if (v === null || v === undefined || String(v).trim() === '') return 'missing';
    const t = String(v).trim();
    if (t === '--' || t === '-') return 'na';
    return 'value';
  };
  const isFieldMissing = v => classifyVal(v) === 'missing';
  // A grouped field (e.g. spread via spread/spread_h/spread_v) is missing only when EVERY source is
  // missing — a single 'na' or a real value clears it.
  const isGroupMissing = (item, keys) => keys.every(k => classifyVal(item[k]) === 'missing');

  // Which range-relevant DB fields are genuinely missing for this item, given its scoring path.
  const getMissingRangeFields = (item, props, hasPhysics) => {
    if (props.isPureMelee) return []; // melee curve is fixed — needs no data
    if (props.isArea) return []; // area stratagem uses impact_spread only — physics fields N/A
    if (props.isThrown) return []; // thrown uses throw range (+ blast if present)
    if (props.model === 'beacon') return []; // beacon strike uses throw range + blast radius only
    const miss = [];
    // instant-arrival weapons: only max_range matters; flag it if absent (plots as infinite).
    if (props.model === 'hitscan' || props.model === 'beam' || props.model === 'arc' || props.model === 'flamegas' || props.model === 'sentry') {
      if (props.maxRange === null || props.maxRange === undefined) miss.push('max_range (plotting as infinite)');
      return miss;
    }
    if (props.model === 'unmodelled') return []; // utility — no range curve
    if (hasPhysics) {
      // Physics path — inputs that shape the ballistic curve
      if (isFieldMissing(item.mass)) miss.push('mass'); // damage falloff
      if (isFieldMissing(item.calibre)) miss.push('calibre'); // damage falloff
      if (isGroupMissing(item, ['spread', 'spread_h', 'spread_v'])) miss.push('spread'); // accuracy
      if (isGroupMissing(item, ['ergonomics', 'ergo', 'handling'])) miss.push('ergonomics'); // handling
      if (parseNum(item.mag_size, 1) > 1) {
        // recoil pacing only matters for automatics
        if (isGroupMissing(item, ['recoil_h', 'recoil_v'])) miss.push('recoil');
        if (isFieldMissing(item.rpm)) miss.push('rpm');
      }
    } else {
      // Simple range-tag path
      if (isFieldMissing(item.short_range)) miss.push('short_range');
      if (isFieldMissing(item.medium_range)) miss.push('medium_range');
      if (isFieldMissing(item.long_range)) miss.push('long_range');
    }
    return miss;
  };

  // ── Build the server-shaped RANGE_INPUTS entry (mirrors item_editor.php) so the builder drives
  // its curves through the SAME shared model the admin range editor uses. Classification is purely
  // by `component` (projectile/fire/beam/arc = firing modes; explosion = blast payload), exactly as
  // the server does — so the builder curve equals the admin curve by construction. ──
  const RANGE_FIRING_COMPONENTS = ['projectile', 'fire', 'beam', 'arc'];
  const RANGE_MODE_COLS = ['velocity', 'mass', 'calibre', 'drag', 'spread_h', 'spread_v', 'rpm', 'mag_size', 'recoil_h', 'recoil_v', 'ergonomics', 'units', 'max_range'];
  const _rangeNum = v => v === null || v === undefined || v === '' || v === '-' ? null : isNaN(parseFloat(v)) ? null : parseFloat(v);
  const _rangeFlag = v => v !== null && v !== undefined && v !== '' && v !== 0 && v !== '0' && String(v).toLowerCase() !== 'no';
  function buildRangeInput(item, partRows) {
    const rows = partRows && partRows.length ? partRows : item ? [item] : [];
    const modes = [];
    let inner = null,
      outer = null;
    let hasExpl = _rangeFlag(item.is_explosive);
    rows.forEach(pr => {
      const ct = String(pr.component == null ? '' : pr.component).trim().toLowerCase();
      if (ct === 'explosion') {
        hasExpl = true;
        if (inner === null && outer === null) {
          inner = _rangeNum(pr.inner_radius);
          outer = _rangeNum(pr.outer_radius);
        }
        return;
      }
      if (RANGE_FIRING_COMPONENTS.indexOf(ct) !== -1) {
        const m = {
          ctype: pr.component
        };
        RANGE_MODE_COLS.forEach(c => {
          m[c] = _rangeNum(pr[c]);
        });
        modes.push(m);
      }
    });
    return {
      item: item.item,
      type: item.type,
      icon: item.icon,
      melee: _rangeFlag(item.melee),
      bayonet: _rangeFlag(item.bayonet),
      support_weapon: _rangeFlag(item.support_weapon),
      has_explosive: hasExpl,
      inner_radius: inner,
      outer_radius: outer,
      modes
    };
  }
  window.RangeChart = ({
    loadout,
    dbData
  }) => {
    const isMobile = window.innerWidth < 768;
    const chartRef = React.useRef(null);
    const [hiddenSlots, setHiddenSlots] = React.useState(new Set());
    const [focusSlot, setFocusSlot] = React.useState(null); // hovered legend icon -> focus its curve
    const FACTOR_LINES = [{
      key: 'falloff',
      label: 'Falloff',
      color: '#60a5fa'
    }, {
      key: 'hit',
      label: 'Hit',
      color: '#34d399'
    }, {
      key: 'recoil',
      label: 'Recoil',
      color: '#f87171'
    }, {
      key: 'ergo',
      label: 'Ergo',
      color: '#c084fc'
    }];
    // Item mode: falloff/hit/recoil/ergo/combined curves for the hovered item (mirrors the range editor),
    // computed from the shared RangeModel.physicsBreakdown so it matches the admin editor exactly.
    // Part-aware classifier. `parts` = all item_stats_parts rows for this item (each has a `component`).
    // Determines the item's range MODEL and pulls each model's fields from the correct part.
    const classifyItem = (item, parts) => {
      const itemName = (item.item || '').toUpperCase();
      const type = (item.type || '').toLowerCase();
      const rows = parts && parts.length ? parts : [item];
      const checkFlag = key => {
        const val = item[key];
        return val === 1 || val === '1' || val === true || String(val).toLowerCase() === 'yes';
      };
      const compOf = r => {
        // new schema: component column. old/live schema: the component value lives in `type`.
        // Only fall back to `type` when `component` is entirely absent on the row (old schema).
        if (r.component !== undefined && r.component !== null && r.component !== '') return String(r.component).toLowerCase();
        if (r.component === undefined) return (r.type || '').toString().toLowerCase(); // old schema row (no component key)
        return ''; // component present but empty -> genuinely no component
      };
      const val = v => v !== null && v !== undefined && v !== '' && v !== '-';

      // ── Locate parts by component ─────────────────────────────────────
      const projPart = rows.find(r => compOf(r) === 'projectile' && parseFloat(r.velocity) > 0) || rows.find(r => compOf(r) === 'projectile') || null;
      const explPart = rows.find(r => compOf(r) === 'explosion') || null;
      const beamPart = rows.find(r => compOf(r) === 'beam') || null;
      const arcPart = rows.find(r => compOf(r) === 'arc') || null;
      const fireGasPart = rows.find(r => compOf(r) === 'fire' || compOf(r) === 'gas') || null;
      const areaPart = rows.find(r => {
        const sh = (r.impact_shape || '').toString().toLowerCase();
        return sh === 'circle' || sh === 'line';
      }) || null;
      const anyVelRow = rows.find(r => parseFloat(r.velocity) > 0) || null;
      const isMeleeFlag = checkFlag('melee');
      const isBayonetFlag = checkFlag('bayonet');
      const isBackpack = checkFlag('backpack');
      const isSupport = checkFlag('support_weapon');
      const isSentry = itemName.includes('SENTRY') || itemName.includes('EMPLACEMENT') || itemName.includes('TURRET') || itemName.includes('TOWER');
      const isExplosiveFlag = checkFlag('is_explosive');
      const radRow = explPart || rows.find(r => val(r.inner_radius)) || item;
      const innerRad = parseNum(radRow.inner_radius, null);
      const outerRad = parseNum(radRow.outer_radius, null);

      // hitscan projectile = projectile component with drag 0 AND no velocity>0 (instant arrival)
      const projDrag = projPart ? parseNum(projPart.drag, null) : null;
      const projHasVel = projPart && parseFloat(projPart.velocity) > 0;
      const isHitscanProj = projPart && !projHasVel && (projDrag === 0 || projDrag === null);

      // AREA stratagem
      const areaShape = areaPart ? (areaPart.impact_shape || '').toString().toLowerCase() : '';
      const isArea = type === 'stratagem' && !isSupport && !isBackpack && (areaShape === 'circle' || areaShape === 'line');
      let areaReach = 0;
      if (isArea) {
        areaReach = areaShape === 'line' ? parseNum(areaPart.impact_length, 0) : parseNum(areaPart.impact_spread, 0);
        if (areaReach <= 0) areaReach = 50;
      }

      // is this a THROWN item? grenade slot, or non-support stratagem beacon
      const isThrown = type === 'grenade' || type === 'stratagem' && !isSupport && !isBackpack && !isSentry && (itemName.includes('EAGLE') || itemName.includes('ORBITAL') || itemName.includes('STRIKE') || itemName.includes('BARRAGE') || itemName.includes('GRENADE') || explPart);

      // ── decide the MODEL (priority order) ─────────────────────────────
      // Beacon strike: a called-in orbital/eagle stratagem that lands a single projectile at a
      // thrown beacon point, then explodes there. NOT a held weapon — its "range" is the beacon
      // throw range, not the shell's flight. Discriminated from projexpl by being a non-support
      // stratagem (called-in) rather than a support weapon you fire.
      const subtype = (item.subtype || '').toString().toLowerCase();
      const isCalledStrike = type === 'stratagem' && !isSupport && !isBackpack && !isSentry && (subtype === 'orbital' || subtype === 'eagle' || itemName.includes('ORBITAL') || itemName.includes('EAGLE') || itemName.includes('STRIKE'));
      const isBeaconStrike = isCalledStrike && !isArea && (projPart || explPart);
      let model = 'unmodelled';
      const weaponPart = projPart || beamPart || arcPart || fireGasPart; // does it actually shoot?
      if (isMeleeFlag && !isBayonetFlag) model = 'melee';else if (isArea) model = 'area';else if (isBeaconStrike) model = 'beacon'; // thrown beacon -> point strike + blast
      else if (isSentry && weaponPart) model = 'sentry'; // deployed weapon + deadzone
      else if (arcPart) model = 'arc';else if (beamPart) model = 'beam';else if (fireGasPart && !projHasVel) model = 'flamegas'; // stream (unless a real projectile drives it)
      else if (isHitscanProj) model = 'hitscan';else if (projHasVel && (explPart || isExplosiveFlag)) model = 'projexpl';else if (projHasVel) model = 'projectile';else if (isThrown) model = 'thrown'; // incl. no-explosion throwing knife
      // else stays 'unmodelled' (utility: shields, packs, non-damage emplacements)

      // range / falloff data for the flat-cap models
      const rangeRow = weaponPart || projPart || item;
      const maxRange = parseNum(rangeRow.max_range, null);
      const falloffMode = (rangeRow.falloff_mode || beamPart && beamPart.falloff_mode || '').toString().toLowerCase();
      const falloffEnd = parseNum(rangeRow.falloff_end, beamPart ? parseNum(beamPart.falloff_end, null) : null);
      const hasFalloff = falloffMode === 'linear' && falloffEnd !== null;
      return {
        model,
        projPart,
        explPart,
        beamPart,
        arcPart,
        fireGasPart,
        weaponPart,
        isPureMelee: isMeleeFlag && !isBayonetFlag,
        hasBayonet: isBayonetFlag,
        isSentry,
        isArea,
        areaReach,
        areaFloor: 0.75,
        isThrown,
        isExplosive: (isExplosiveFlag || innerRad !== null) && !isArea && (model === 'projexpl' || model === 'thrown'),
        innerRadius: innerRad !== null ? innerRad : 1.0,
        outerRadius: outerRad !== null ? outerRad : 5.0,
        maxRange,
        hasFalloff,
        falloffEnd,
        chargeup: parseNum(rangeRow.buildup, 0) // pre-fire delay (arc/spin-up); minor curve effect
      };
    };
    const breakdown = React.useMemo(() => {
      if (!focusSlot || !loadout?.[focusSlot] || !window.RangeModel?.physicsBreakdown || !dbData) return null;
      const item = loadout[focusSlot];
      const up = (item.item || '').toUpperCase();
      const statsKey = Object.keys(dbData.item_stats || {}).find(k => k.toUpperCase() === up);
      const statsRow = statsKey ? dbData.item_stats[statsKey] : null;
      const partRows = dbData.item_stats_parts && dbData.item_stats_parts[up] || (statsRow ? [statsRow] : []);
      const bkProps = classifyItem(item, partRows);
      if (bkProps.isArea) return {
        isArea: true,
        name: item.item,
        reach: bkProps.areaReach,
        shape: (partRows.find(r => (r.impact_shape || '').toString().toLowerCase().match(/circle|line/)) || {}).impact_shape || 'circle'
      };
      if (bkProps.model === 'melee') return {
        isMelee: true,
        name: item.item
      };
      // non-physics models (hitscan/beam/arc/flamegas/thrown/unmodelled): no factor curves
      if (!(bkProps.model === 'projectile' || bkProps.model === 'projexpl' || bkProps.model === 'sentry')) return {
        simpleModel: bkProps.model,
        name: item.item,
        maxRange: bkProps.maxRange
      }; // beacon/area/beam/etc -> no physics factor curves
      const ballRow = bkProps.projPart || partRows.find(pr => parseFloat(pr.velocity) > 0) || statsRow;
      if (!ballRow || !(parseFloat(ballRow.velocity) > 0)) return {
        unavailable: true
      };
      const phys = {
        ...item
      };
      ['velocity', 'calibre', 'mass', 'drag', 'spread_h', 'spread_v', 'recoil_h', 'recoil_v', 'ergonomics', 'rpm', 'mag_size', 'units', 'inner_radius'].forEach(k => {
        const v = ballRow[k];
        if (v !== null && v !== undefined && v !== '' && v !== '-') phys[k] = v;
      });
      const cfg = window.RANGE_CONFIG_DEFAULT;
      const acc = {
        falloff: [],
        hit: [],
        recoil: [],
        ergo: [],
        combined: []
      };
      const _XB = d => (d / RANGE_RULES.CHART.MAX_DISTANCE * 100).toFixed(2);
      for (let d = 0; d <= RANGE_RULES.CHART.MAX_DISTANCE; d++) {
        const b = window.RangeModel.physicsBreakdown(phys, d, cfg);
        acc.falloff.push(`${_XB(d)},${(100 - (b.falloff || 0) * 100).toFixed(1)}`);
        acc.hit.push(`${_XB(d)},${(100 - (b.hit || 0) * 100).toFixed(1)}`);
        acc.recoil.push(`${_XB(d)},${(100 - (b.recoil || 0) * 100).toFixed(1)}`);
        acc.ergo.push(`${_XB(d)},${(100 - (b.ergo || 0) * 100).toFixed(1)}`);
        acc.combined.push(`${_XB(d)},${(100 - Math.min(100, Math.max(0, b.score || 0))).toFixed(1)}`);
      }
      const toPath = a => 'M ' + a.join(' L ');
      return {
        name: item.item,
        paths: {
          falloff: toPath(acc.falloff),
          hit: toPath(acc.hit),
          recoil: toPath(acc.recoil),
          ergo: toPath(acc.ergo),
          combined: toPath(acc.combined)
        }
      };
    }, [focusSlot, loadout, dbData]);
    const toggleLegend = slotId => {
      setHiddenSlots(prev => {
        const next = new Set(prev);
        if (next.has(slotId)) next.delete(slotId);else next.add(slotId);
        return next;
      });
    };
    const toggleLegendVisible = React.useCallback(() => {
      if (!chartRef.current) return;
      if (chartRef.current.dataset.showLegend !== undefined) {
        delete chartRef.current.dataset.showLegend;
      } else {
        chartRef.current.dataset.showLegend = '';
      }
    }, []);

    // --- SCORING MATHEMATICS ---
    const getPhysicsScore = (item, dist, props) => {
      // Delegates to the shared range model (range_model.jsx) so the builder and the admin
      // editor run ONE formula (incl. the stats-page 0.75 falloff). 0 only if the model didn't load.
      const M = window.RangeModel;
      if (!M || !M.physicsBreakdown) return 0;
      return M.physicsBreakdown(Object.assign({}, item, {
        hasExpl: props.isExplosive
      }), dist, window.RANGE_CONFIG_DEFAULT).score;
    };
    const getSimpleScore = (item, dist) => {
      const s = parseNum(item.short_range, 0) * 20;
      const m = parseNum(item.medium_range, 0) * 20;
      const l = parseNum(item.long_range, 0) * 20;
      if (s === 0 && m === 0 && l === 0) return 0;
      if (dist <= 10) return s;
      if (dist <= 50) {
        const mu = (dist - 10) / 40;
        const mu2 = (1 - Math.cos(mu * Math.PI)) / 2;
        return s * (1 - mu2) + m * mu2;
      }
      const mu = (dist - 50) / 100;
      const mu2 = (1 - Math.cos(mu * Math.PI)) / 2;
      return m * (1 - mu2) + l * mu2;
    };

    // --- DATA MEMOIZATION ---
    const {
      validItems,
      averagePath,
      averageAreaPath,
      avgVals,
      missingInfo
    } = React.useMemo(() => {
      const emptyScores = new Array(RANGE_RULES.CHART.MAX_DISTANCE + 1).fill(0);
      const _X = d => (d / RANGE_RULES.CHART.MAX_DISTANCE * 100).toFixed(2);
      let avgPathData = "M " + emptyScores.map((_, d) => `${_X(d)},100`).join(" L ");
      let avgAreaPath = avgPathData + " L 100,100 L 0,100 Z";
      let aVals = {
        d0: 0,
        d10: 0,
        d50: 0,
        peakVal: 0,
        peakIndex: 0,
        avgClose: 0,
        avgMed: 0,
        peakLong: 0,
        avgLong: 0
      };
      if (!loadout || !dbData) return {
        validItems: [],
        averagePath: avgPathData,
        averageAreaPath: avgAreaPath,
        avgVals: aVals,
        missingInfo: []
      };
      const itemsData = [];
      const missingInfo = [];
      const averageScores = [...emptyScores];
      let totalOffensive = 0;
      Object.entries(loadout).forEach(([slotId, item]) => {
        if (!item) return;
        const _partsForClass = dbData && dbData.item_stats_parts && dbData.item_stats_parts[(item.item || '').toUpperCase()] || null;
        const props = classifyItem(item, _partsForClass);
        // Ballistics (velocity, calibre, mass, drag, spread, recoil, ergonomics, rpm, mag_size)
        // live in item_stats, NOT on the loadout item (item_scores + flags + factors). Resolve the
        // stats row and merge those fields into `phys` so the CALCULATED range model runs instead of
        // falling back to the legacy short/medium/long_range scores.
        const statsKey = dbData && dbData.item_stats ? Object.keys(dbData.item_stats).find(k => k.toUpperCase() === (item.item || '').toUpperCase()) : null;
        const statsRow = statsKey ? dbData.item_stats[statsKey] : null;
        // Prefer the part that actually has velocity (the projectile), so multi-component weapons
        // (e.g. Autocannon) keep their ballistic stats even when it isn't the first row.
        const partRows = dbData && dbData.item_stats_parts && dbData.item_stats_parts[(item.item || '').toUpperCase()] || (statsRow ? [statsRow] : []);
        const ballRow = props.projPart || partRows.find(p => parseFloat(p.velocity) > 0) || statsRow;
        const phys = {
          ...item
        };
        if (ballRow) {
          ['velocity', 'calibre', 'mass', 'drag', 'spread_h', 'spread_v', 'recoil_h', 'recoil_v', 'ergonomics', 'rpm', 'mag_size', 'units', 'inner_radius', 'outer_radius'].forEach(k => {
            const v = ballRow[k];
            if (v !== null && v !== undefined && v !== '' && v !== '-') phys[k] = v;
          });
        }
        const hasPhysics = (props.model === 'projectile' || props.model === 'projexpl' || props.model === 'sentry' && parseNum(phys.velocity, 0) > 0) && parseNum(phys.velocity, 0) > 0;
        // beacon strikes never use physics factors (velocity is the shell's fall speed, not aim range)
        const missing = getMissingRangeFields(phys, props, hasPhysics);
        // Curve comes from the shared range model (range_model.jsx) — identical to the admin editor.
        const _RCFG = Object.assign({}, window.RANGE_CONFIG_DEFAULT || {}, {
          chart: {
            MAX_DISTANCE: RANGE_RULES.CHART.MAX_DISTANCE,
            RESOLUTION: 1
          }
        });
        const _raw = buildRangeInput(item, partRows);
        const _curve = window.computeItemCurves ? window.computeItemCurves(_raw, _RCFG).combined || [] : [];
        const scores = [];
        let isOffensive = false;
        for (let dist = 0; dist <= RANGE_RULES.CHART.MAX_DISTANCE; dist++) {
          let score = _curve[dist] ? _curve[dist].score : 0;
          score = Math.min(100, Math.max(0, score));
          if (score > 0) isOffensive = true;
          scores.push(score);
        }
        if (isOffensive) {
          totalOffensive++;
          scores.forEach((s, d) => averageScores[d] += s);
          if (missing.length > 0) missingInfo.push({
            slotId,
            name: item.item,
            missing
          });
          if (!hiddenSlots.has(slotId)) {
            const MAXD = RANGE_RULES.CHART.MAX_DISTANCE;
            const pts = [];
            for (let d = 0; d <= MAXD; d++) pts.push(`${_X(d)},${100 - scores[d]}`);
            const svgPath = "M " + pts.join(" L ");
            let bracket = {
              close: scores[10] ?? 0,
              med: scores[50] ?? 0,
              long: scores[100] ?? 0,
              wClose: null,
              wMed: null,
              wLong: null
            };
            if (hasPhysics && window.RangeModel?.physicsBreakdown) {
              const cfgB = window.RANGE_CONFIG_DEFAULT;
              const weakAt = dd => {
                const b = window.RangeModel.physicsBreakdown(phys, dd, cfgB);
                const f = {
                  'Falloff': b.falloff,
                  'Hit prob': b.hit,
                  'Recoil': b.recoil,
                  'Ergo': b.ergo
                };
                return Object.keys(f).reduce((a, k) => (f[k] ?? 1) < (f[a] ?? 1) ? k : a);
              };
              bracket.wClose = weakAt(10);
              bracket.wMed = weakAt(50);
              bracket.wLong = weakAt(100);
            }
            itemsData.push({
              slotId,
              name: item.item,
              path: svgPath,
              color: window.SLOT_COLORS?.[slotId] || '#fff',
              bracket
            });
          }
        }
      });
      if (totalOffensive > 0) {
        const avgPoints = averageScores.map(sum => sum / totalOffensive);
        avgPathData = "M " + avgPoints.map((val, d) => `${_X(d)},${100 - val}`).join(" L ");
        avgAreaPath = avgPathData + " L 100,100 L 0,100 Z";
        let peakV = -1;
        let peakI = 0;
        avgPoints.forEach((val, idx) => {
          if (val > peakV) {
            peakV = val;
            peakI = idx;
          }
        });
        let sumClose = 0;
        for (let i = 0; i <= 10; i++) sumClose += avgPoints[i];
        const avgClose = sumClose / 11;
        let sumMed = 0;
        for (let i = 11; i <= 50; i++) sumMed += avgPoints[i];
        const avgMed = sumMed / 40;
        let sumLong = 0;
        for (let i = 50; i <= 100; i++) sumLong += avgPoints[i];
        const avgLong = sumLong / 51;
        let peakLong = 0;
        for (let i = 50; i <= 100; i++) {
          if (avgPoints[i] > peakLong) peakLong = avgPoints[i];
        }
        aVals = {
          d0: avgPoints[0],
          d10: avgPoints[10],
          d50: avgPoints[50],
          peakVal: peakV,
          peakIndex: peakI,
          avgClose,
          avgMed,
          peakLong,
          avgLong
        };
      }
      return {
        validItems: itemsData,
        averagePath: avgPathData,
        averageAreaPath: avgAreaPath,
        avgVals: aVals,
        missingInfo
      };
    }, [loadout, dbData, hiddenSlots]);

    // Map a distance (m) to the chart's 0–100 viewBox x so datalabel dots sit ON the line,
    // regardless of the axis max (e.g. 150m) — raw metres were being used as a percentage.
    const toX = d => d / (RANGE_RULES.CHART.MAX_DISTANCE || 100) * 100;
    const effBarColor = v => `hsl(${Math.max(0, Math.min(120, v / 100 * 120))}, 68%, 45%)`;
    const getEffectivenessColor = val => {
      if (val >= 75) return "text-[#2dd4bf]"; // Teal
      if (val >= 50) return "text-[#22c55e]"; // Green
      if (val >= 25) return "text-[#eab308]"; // Yellow
      return "text-[#ef4444]"; // Red
    };
    const getDescWord = val => {
      if (val >= 75) return "exceptional";
      if (val >= 50) return "high";
      if (val >= 25) return "moderate";
      return "poor";
    };

    // Weakest links per range bracket: which item scores lowest, and its weakest factor.
    const lowestAt = (key, wkey) => {
      const w = validItems.filter(v => v.bracket && typeof v.bracket[key] === 'number' && v.bracket[key] > 0);
      if (!w.length) return null;
      const it = w.reduce((x, y) => y.bracket[key] < x.bracket[key] ? y : x);
      return {
        name: it.name,
        color: it.color,
        score: it.bracket[key],
        factor: it.bracket[wkey]
      };
    };
    const lows = {
      close: lowestAt('close', 'wClose'),
      med: lowestAt('med', 'wMed'),
      long: lowestAt('long', 'wLong')
    };
    const lowRow = (label, dist, lo) => lo ? `
        <div class="flex items-start justify-between gap-2 text-[11px] py-0.5">
            <span class="text-gray-500 uppercase tracking-wide shrink-0">${label} <span class="text-gray-600">(${dist})</span></span>
            <span class="text-right leading-tight"><span style="color:${lo.color}" class="font-medium">${lo.name}</span> <span class="${getEffectivenessColor(lo.score)}">${Math.round(lo.score)}%</span>${lo.factor ? `<br><span class="text-[9px] text-gray-500 uppercase">weakest factor: ${lo.factor}</span>` : ''}</span>
        </div>` : '';
    const weakLinksHtml = lows.close || lows.med || lows.long ? lowRow('Close', '10m', lows.close) + lowRow('Medium', '50m', lows.med) + lowRow('Long', '100m', lows.long) : '<div class="text-[11px] text-gray-500">No items with effectiveness &gt; 0 at these ranges.</div>';
    const tooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 360px !important; width: 360px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-crosshairs text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Range Effectiveness</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Ballistic Profile</div>
                </div>
            </div>
            
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1">
                
                <!-- 1. Close / Med / Long Flex (Replaced 3-column grid to allow wrapping on narrow mobile screens) -->
                <div class="flex flex-wrap justify-between gap-y-2 gap-x-1 border-b border-gray-800 pb-3">
                    <div class="flex flex-col min-w-[30%]">
                        <span class="text-[9px] text-gray-500 uppercase tracking-widest">Close (0-10m)</span>
                        <span class="text-[12px] font-mono ${getEffectivenessColor(avgVals.avgClose)}">${Math.round(avgVals.avgClose)}% Avg</span>
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100, avgVals.avgClose)}%;background:${effBarColor(avgVals.avgClose)}"></div></div>
                    </div>
                    <div class="flex flex-col min-w-[30%]">
                        <span class="text-[9px] text-gray-500 uppercase tracking-widest">Med (11-50m)</span>
                        <span class="text-[12px] font-mono ${getEffectivenessColor(avgVals.avgMed)}">${Math.round(avgVals.avgMed)}% Avg</span>
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100, avgVals.avgMed)}%;background:${effBarColor(avgVals.avgMed)}"></div></div>
                    </div>
                    <div class="flex flex-col min-w-[30%]">
                        <span class="text-[9px] text-gray-500 uppercase tracking-widest">Long (50-100m)</span>
                        <span class="text-[12px] font-mono ${getEffectivenessColor(avgVals.avgLong)}">${Math.round(avgVals.avgLong)}% Avg</span>
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100, avgVals.avgLong)}%;background:${effBarColor(avgVals.avgLong)}"></div></div>
                    </div>
                </div>

                <!-- 2. Peak Performance -->
                <div class="flex justify-between items-end pt-1">
                    <span class="text-[10px] text-gray-500 uppercase tracking-widest">Peak Performance</span>
                    <span class="text-[12px] font-mono text-white">${Math.round(avgVals.peakVal)}% at ${avgVals.peakIndex}m</span>
                </div>

                <!-- 4. Parameters -->
                <div class="border-t border-gray-800 pt-3">
                    <div class="text-[10px] text-gray-500 uppercase tracking-widest mb-1.5">Parameters</div>
                    <div class="text-[11px] text-gray-400 leading-snug space-y-1">
                        <p>Effectiveness score is plotted per item using the following factors:</p>
                        <ul class="list-disc pl-4 text-gray-500 mt-1 space-y-0.5 break-words whitespace-normal">
                            <li><span class="text-gray-400">Damage Falloff:</span> Mass, Drag, Initial Velocity, Calibre</li>
                            <li><span class="text-gray-400">Hit Probability:</span> Sway, Spread vs 0.5m Target Size</li>
                            <li><span class="text-gray-400">Recoil Factor:</span> Recoil, Mag Size & Rate of Fire</li>
                            <li><span class="text-gray-400">Handling:</span> Ergonomics (affects close range most)</li>
                        </ul>
                        <p class="pt-1">These factors are <span class="text-gray-400">multiplied</span> together, then the item's resultant range effectiveness curve is drawn. The <span class="text-gray-400">loadout average</span> is then plotted from the combination of all item curves. Three values are shown at typical short, medium and long ranges.</p>
                        <p class="pt-1">Delivery also gates the curve on top of these factors: a hard cut at the weapon's max range, an explosive point-blank penalty, grenade throw limits, a sentry close-range deadzone, and a bayonet melee override.</p>
                        <p class="pt-1"><span class="text-gray-400">Range effectiveness %</span> is the % of an item's damage/effectiveness expected at that range. For example, a loadout at 38% at 10m is expected to be about 38% effective there.</p>
                        <p class="pt-1"><span class="text-gray-400">Loadout peak</span> is where loadout effectiveness is highest: the range to typically engage at for the most efficient average output. Playing to each item's <span class="text-gray-400">own</span> peak is better, so loadout peak is a more general guide.</p>
                    </div>
                </div>

            </div>
        </div>
    `;

    // Missing-data tooltip — same markup/colours/font as the operational-profile (tempo) chart.
    const dataIssueTooltipHtml = missingInfo.length ? `
        <div class="flex flex-col font-sans" style="width:100%;max-width:280px;box-sizing:border-box;font-family:'Inter',sans-serif;overflow:hidden">
            <div class="flex items-center gap-2 border-b border-gray-800 pb-2 mb-2">
                <i class="fas fa-triangle-exclamation text-red-500"></i>
                <div class="font-bold text-red-400 uppercase text-[12px] tracking-widest">Missing Data</div>
            </div>
            <p class="text-[10px] text-gray-400 leading-snug mb-2">These items are missing range-relevant stats, so their curves fall back to assumptions.</p>
            <div class="space-y-1.5">
                ${missingInfo.map(mi => `
                    <div class="text-[10px]" style="min-width:0">
                        <div class="text-gray-300 uppercase tracking-wide" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${mi.name}</div>
                        <div class="text-red-400 font-mono" style="white-space:normal;word-break:break-word;line-height:1.4">${(mi.missing || []).join(' + ')} <span style="color:#9ca3af">missing</span></div>
                    </div>`).join('')}
            </div>
        </div>
    ` : '';
    return /*#__PURE__*/React.createElement("div", {
      ref: chartRef,
      className: "w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair font-sans font-normal",
      style: {
        fontFamily: "'Inter', sans-serif",
        WebkitTapHighlightColor: 'transparent'
      },
      tabIndex: "0",
      onClick: () => {
        if (isMobile && window.setMobileTooltip) {
          window.setMobileTooltip(tooltipHtml);
        }
      },
      "data-tooltip-html": tooltipHtml,
      "data-mobile": isMobile ? '' : undefined
    }, /*#__PURE__*/React.createElement("style", null, `
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap');
                .range-label { font-weight: 400 !important; font-family: 'Inter', sans-serif !important; }
                /* MOBILE: legend hidden by default, shown on tap */
                [data-mobile] .rc-legend-row { opacity: 0; pointer-events: none; transition: opacity 0.15s; }
                [data-mobile][data-show-legend] .rc-legend-row { opacity: 1; pointer-events: auto; }
            `), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 z-20 pointer-events-none range-label"
    }, "Range Effectiveness"), focusSlot && breakdown && !breakdown.unavailable && !breakdown.isArea && !breakdown.isMelee && !breakdown.simpleModel && /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-9 left-12 flex flex-wrap gap-x-2 gap-y-0.5 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans"
    }, FACTOR_LINES.map(f => /*#__PURE__*/React.createElement("span", {
      key: f.key,
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 9,
        height: 0,
        borderTop: `2px ${f.key === 'combined' ? 'solid' : 'dashed'} ${f.color}`
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        color: f.color
      }
    }, f.label)))), focusSlot && breakdown && breakdown.isArea && /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-9 left-12 flex flex-wrap gap-x-2 gap-y-0.5 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans"
    }, /*#__PURE__*/React.createElement("span", {
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 9,
        height: 0,
        borderTop: '2px solid #f59e0b'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        color: '#f59e0b'
      }
    }, "In spread (\u221225%)")), /*#__PURE__*/React.createElement("span", {
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        width: 9,
        height: 0,
        borderTop: '2px solid #22c55e'
      }
    }), /*#__PURE__*/React.createElement("span", {
      style: {
        color: '#22c55e'
      }
    }, "Safe zone")), /*#__PURE__*/React.createElement("span", {
      style: {
        color: '#6b7280'
      }
    }, breakdown.shape === 'line' ? 'Line' : 'Circle', " \xB7 reach ", Math.round(breakdown.reach), "m")), focusSlot && breakdown && breakdown.simpleModel && /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-9 left-12 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans",
      style: {
        color: '#9ca3af'
      }
    }, {
      hitscan: 'Hitscan',
      beam: 'Beam',
      arc: 'Arc',
      flamegas: 'Flame / Gas',
      thrown: 'Thrown',
      sentry: 'Sentry',
      beacon: 'Beacon strike',
      unmodelled: 'No range'
    }[breakdown.simpleModel] || breakdown.simpleModel, breakdown.maxRange ? ` · max ${Math.round(breakdown.maxRange)}m` : breakdown.simpleModel !== 'unmodelled' && breakdown.simpleModel !== 'thrown' ? ' · infinite range' : ''), missingInfo.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "absolute top-9 right-4 z-40 flex flex-col items-end pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto",
      "data-tooltip-html": dataIssueTooltipHtml,
      onClick: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml);
      },
      onTouchStart: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml);
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-950/60 border border-red-800/50 cursor-help hover:border-red-500 transition-colors"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-triangle-exclamation text-red-500 text-[9px]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] font-bold uppercase tracking-wider text-red-400"
    }, missingInfo.length, " Missing Data")))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 w-10 pointer-events-none flex flex-col justify-between items-end pr-2 text-[8px] text-white/50 z-10"
    }, /*#__PURE__*/React.createElement("span", {
      className: "range-label"
    }, "100"), /*#__PURE__*/React.createElement("span", {
      className: "range-label"
    }, "75"), /*#__PURE__*/React.createElement("span", {
      className: "range-label"
    }, "50"), /*#__PURE__*/React.createElement("span", {
      className: "range-label"
    }, "25"), /*#__PURE__*/React.createElement("span", {
      className: "range-label"
    }, "0")), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 flex items-center justify-center pointer-events-none z-10 w-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase range-label"
    }, "Effectiveness (%) ", /*#__PURE__*/React.createElement("span", {
      className: "ml-1 opacity-50 font-sans"
    }, "\u2794"))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0",
      onClick: e => {
        if (isMobile) {
          e.stopPropagation();
          toggleLegendVisible();
        }
      }
    }, /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 100 100",
      preserveAspectRatio: "none",
      className: "w-full h-full overflow-visible"
    }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("linearGradient", {
      id: "avgAreaGradient",
      x1: "0",
      y1: "0",
      x2: "0",
      y2: "1"
    }, /*#__PURE__*/React.createElement("stop", {
      offset: "0%",
      stopColor: "rgba(255,255,255,0.25)"
    }), /*#__PURE__*/React.createElement("stop", {
      offset: "100%",
      stopColor: "rgba(255,255,255,0.0)"
    }))), /*#__PURE__*/React.createElement("g", {
      stroke: "rgba(255,255,255,0.05)",
      strokeWidth: "0.5",
      vectorEffect: "non-scaling-stroke"
    }, /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: "25",
      x2: "100",
      y2: "25"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: "50",
      x2: "100",
      y2: "50"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: "75",
      x2: "100",
      y2: "75"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "20",
      y1: "0",
      x2: "20",
      y2: "100"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "40",
      y1: "0",
      x2: "40",
      y2: "100"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "60",
      y1: "0",
      x2: "60",
      y2: "100"
    }), /*#__PURE__*/React.createElement("line", {
      x1: "80",
      y1: "0",
      x2: "80",
      y2: "100"
    })), /*#__PURE__*/React.createElement("rect", {
      x: "0",
      y: "0",
      width: "6.67",
      height: "100",
      fill: "rgba(74,222,128,0.15)"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "6.67",
      y: "0",
      width: "26.66",
      height: "100",
      fill: "rgba(253,224,71,0.15)"
    }), /*#__PURE__*/React.createElement("rect", {
      x: "33.33",
      y: "0",
      width: "66.67",
      height: "100",
      fill: "rgba(248,113,113,0.15)"
    }), /*#__PURE__*/React.createElement("text", {
      transform: "translate(3.3, 50) rotate(-90)",
      fill: "#4ade80",
      fontSize: "5",
      fontWeight: "400",
      textAnchor: "middle",
      opacity: "0.7",
      className: "range-label pointer-events-none tracking-[0.2em]"
    }, "SHORT"), /*#__PURE__*/React.createElement("text", {
      transform: "translate(20, 50) rotate(-90)",
      fill: "#fde047",
      fontSize: "5",
      fontWeight: "400",
      textAnchor: "middle",
      opacity: "0.7",
      className: "range-label pointer-events-none tracking-[0.2em]"
    }, "MED"), /*#__PURE__*/React.createElement("text", {
      transform: "translate(66, 50) rotate(-90)",
      fill: "#f87171",
      fontSize: "5",
      fontWeight: "400",
      textAnchor: "middle",
      opacity: "0.7",
      className: "range-label pointer-events-none tracking-[0.2em]"
    }, "LONG"), /*#__PURE__*/React.createElement("path", {
      d: averageAreaPath,
      fill: "url(#avgAreaGradient)",
      style: focusSlot ? {
        opacity: 0.05
      } : undefined,
      className: isMobile ? "pointer-events-none opacity-100 group-hover/chart:opacity-0" : "pointer-events-none opacity-100 group-hover/chart:opacity-0 transition-opacity duration-300"
    }), validItems.map((item, i) => /*#__PURE__*/React.createElement("path", {
      key: i,
      d: item.path,
      stroke: item.color,
      fill: "none",
      strokeWidth: focusSlot === item.slotId ? 2 : 1,
      strokeLinecap: "round",
      vectorEffect: "non-scaling-stroke",
      style: focusSlot ? {
        opacity: focusSlot === item.slotId ? 1 : 0.1,
        transition: 'opacity 0.3s ease, stroke-width 0.3s ease'
      } : undefined,
      className: focusSlot ? "" : isMobile ? "opacity-0 group-hover/chart:opacity-100" : "transition-opacity duration-300 ease-out opacity-0 group-hover/chart:opacity-100"
    })), focusSlot && breakdown && !breakdown.unavailable && !breakdown.isArea && !breakdown.isMelee && !breakdown.simpleModel && FACTOR_LINES.map(f => /*#__PURE__*/React.createElement("path", {
      key: f.key,
      d: breakdown.paths[f.key],
      stroke: f.color,
      fill: "none",
      strokeWidth: f.key === 'combined' ? 2 : 1,
      strokeDasharray: f.key === 'combined' ? '0' : '4 3',
      strokeLinecap: "round",
      vectorEffect: "non-scaling-stroke",
      style: {
        opacity: f.key === 'combined' ? 1 : 0.9,
        transition: 'opacity 0.3s ease'
      }
    })), /*#__PURE__*/React.createElement("path", {
      d: averagePath,
      stroke: "white",
      fill: "none",
      strokeWidth: "3",
      vectorEffect: "non-scaling-stroke",
      style: focusSlot ? {
        opacity: 0.1
      } : undefined,
      className: isMobile ? "opacity-100 group-hover/chart:opacity-20 group-hover/chart:[stroke-dasharray:2_2]" : "opacity-100 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] group-hover/chart:opacity-20 group-hover/chart:drop-shadow-none group-hover/chart:[stroke-dasharray:2_2] transition-all duration-300 ease-out"
    }), validItems.length > 0 && /*#__PURE__*/React.createElement("g", {
      style: focusSlot ? {
        opacity: 0
      } : undefined,
      className: "transition-opacity duration-300 ease-out pointer-events-none opacity-100 group-hover/chart:opacity-0"
    }, /*#__PURE__*/React.createElement("circle", {
      cx: toX(0),
      cy: 100 - avgVals.d0,
      r: "1.2",
      fill: "white",
      style: {
        transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out'
      }
    }), /*#__PURE__*/React.createElement("text", {
      x: toX(0) + 1.5,
      y: avgVals.d0 > 90 ? 100 - avgVals.d0 + 5 : 100 - avgVals.d0 - 2.5,
      fill: "white",
      fontSize: "3",
      fontWeight: "400",
      className: "range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]",
      textAnchor: "start",
      style: {
        transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out'
      }
    }, Math.round(avgVals.d0), "%"), /*#__PURE__*/React.createElement("circle", {
      cx: toX(10),
      cy: 100 - avgVals.d10,
      r: "1.2",
      fill: "white",
      style: {
        transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out'
      }
    }), /*#__PURE__*/React.createElement("text", {
      x: toX(10),
      y: avgVals.d10 > 90 ? 100 - avgVals.d10 + 5 : 100 - avgVals.d10 - 2.5,
      fill: "white",
      fontSize: "3",
      fontWeight: "400",
      className: "range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]",
      textAnchor: "middle",
      style: {
        transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out'
      }
    }, Math.round(avgVals.d10), "%"), /*#__PURE__*/React.createElement("circle", {
      cx: toX(50),
      cy: 100 - avgVals.d50,
      r: "1.2",
      fill: "white",
      style: {
        transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out'
      }
    }), /*#__PURE__*/React.createElement("text", {
      x: toX(50),
      y: avgVals.d50 > 90 ? 100 - avgVals.d50 + 5 : 100 - avgVals.d50 - 2.5,
      fill: "white",
      fontSize: "3",
      fontWeight: "400",
      className: "range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]",
      textAnchor: "middle",
      style: {
        transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out'
      }
    }, Math.round(avgVals.d50), "%"))), /*#__PURE__*/React.createElement("div", {
      className: "rc-legend-row absolute top-2 right-4 flex items-center gap-1 z-50 pointer-events-auto",
      onMouseLeave: () => setFocusSlot(null)
    }, ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'].map(slotId => {
      const item = loadout?.[slotId];
      if (!item) return null;
      const isHidden = hiddenSlots.has(slotId);
      const color = window.SLOT_COLORS?.[slotId] || '#ffffff';
      return /*#__PURE__*/React.createElement("div", {
        key: slotId,
        onClick: e => {
          e.stopPropagation();
          if (item) toggleLegend(slotId);
        },
        onMouseEnter: () => !isHidden && setFocusSlot(slotId),
        className: "relative cursor-help p-1 transition-all duration-300 rounded",
        style: {
          opacity: isHidden ? 0.3 : focusSlot && focusSlot !== slotId ? 0.3 : 1,
          backgroundColor: focusSlot === slotId ? `${color}15` : 'transparent',
          borderBottom: `2px solid ${focusSlot === slotId ? color : 'transparent'}`
        },
        "data-tooltip-html": `<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px; color: ${color};" class="text-[11px] font-bold uppercase tracking-widest drop-shadow-md">${item.item}</div>`
      }, item.icon && /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        alt: item.item,
        className: "w-4 h-4 object-contain transition-transform duration-300",
        style: {
          transform: focusSlot === slotId ? 'scale(1.15)' : 'scale(1)'
        },
        onError: e => e.target.style.display = 'none'
      }));
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full left-0 w-full text-[8px] text-white/50 pointer-events-none h-4 mt-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute left-0 top-0 -translate-x-1/2 range-label leading-none"
    }, "0"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-[20%] top-0 -translate-x-1/2 range-label leading-none"
    }, "30"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-[40%] top-0 -translate-x-1/2 range-label leading-none"
    }, "60"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-[60%] top-0 -translate-x-1/2 range-label leading-none"
    }, "90"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-[80%] top-0 -translate-x-1/2 range-label leading-none"
    }, "120"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-[100%] top-0 -translate-x-1/2 range-label leading-none"
    }, "150")), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full mt-6 left-0 w-full flex justify-center pointer-events-none"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-gray-500 tracking-widest uppercase range-label"
    }, "Distance (m) ", /*#__PURE__*/React.createElement("span", {
      className: "ml-1 opacity-50 font-sans"
    }, "\u2794"))))));
  };
}

/* ── tempo_chart.jsx ───────────────────────────────────────────────── */
{
  window.TempoChart = ({
    metrics,
    loadout,
    dbData
  }) => {
    const [isHovered, setIsHovered] = React.useState(false);
    if (!metrics) return null;
    const activeItems = Object.values(loadout).filter(Boolean);

    // Data-state semantics (match the stats page): '--'/'-' = N/A, empty/null = missing, 0 = real zero.
    const classify = raw => {
      if (raw === null || raw === undefined) return 'missing';
      const t = String(raw).trim();
      if (t === '') return 'missing';
      if (t === '--' || t === '-') return 'na';
      return 'value';
    };

    // --- 1. DATA EXTRACTION — noise is now an emit-and-reach profile ---
    //   muzzle  = noise_range   (the shot, at the player)
    //   impact  = impact_noise  (downrange where the round lands)
    //   shell   = shell_noise + area extent  (blast / AoE; barrages use ONLY this + spread)
    //   All reaches are in metres and — per the note — assume the impact lands 0m from you.
    const chartData = activeItems.map(i => {
      const itemName = (i.item || '').toUpperCase();
      let statObj = null;
      if (dbData && dbData.item_stats) {
        statObj = Array.isArray(dbData.item_stats) ? dbData.item_stats.find(r => (r.item || '').toUpperCase() === itemName) : dbData.item_stats[Object.keys(dbData.item_stats).find(k => k.toUpperCase() === itemName)];
      }
      const g = k => statObj && k in statObj && statObj[k] != null ? statObj[k] : i[k] !== undefined ? i[k] : null;
      const vNum = raw => classify(raw) === 'value' ? parseFloat(raw) : null;
      const muzzle = vNum(g('noise_range'));
      const impact = vNum(g('impact_noise'));
      const shellN = vNum(g('shell_noise'));
      const shape = String(g('impact_shape') || '').toLowerCase();
      const spread = vNum(g('spread'));
      const length = vNum(g('length'));
      const width = vNum(g('width'));
      // Two impact models, either/or:
      //   POINT — muzzle + impact noise (the attack strikes a point).
      //   AREA  — a shell-noise radius over a footprint: a circle (radius = spread) or a
      //           rectangle (length x width). Max reach = footprint extent (from centre) + shell.
      // Two impact models, either/or:
      //   POINT — muzzle + impact noise (attack strikes a point); max = the louder of the two.
      //   AREA  — a shell-noise radius over a footprint. MAX NOISE RANGE = footprint extent + shell:
      //             circle    → spread radius   (e.g. 50 + 40 = 90m)
      //             rectangle → spread length   (e.g. 125 + 40 = 165m; width is descriptive only)
      const isArea = shellN != null;
      const isRect = shape === 'line' || shape === 'rect' || shape === 'rectangle' || length != null && width != null;
      const areaExtent = isArea ? isRect ? length != null ? length : 0 : spread != null ? spread : 0 : null;
      const totalReach = isArea ? shellN + (areaExtent || 0) : null;
      const model = isArea ? 'area' : 'point';

      // Every item is ONE point at its max noise range (loudest reach = the detection range).
      const pointVals = isArea ? totalReach != null ? [totalReach] : [] : [muzzle, impact].filter(v => v != null);
      const itemType = (i.type || '').toLowerCase();
      const isNoiseExempt = itemType === 'armour' || itemType === 'armor' || itemType === 'booster';
      const noiseMax = isNoiseExempt ? null : pointVals.length ? Math.max(...pointVals) : null;

      // state across the three noise fields: value if any real number, else N/A vs missing
      const noiseRaws = [g('noise_range'), g('impact_noise'), g('shell_noise')];
      const noiseState = isNoiseExempt ? 'na' : noiseMax != null ? 'value' : noiseRaws.some(r => classify(r) === 'na') ? 'na' : 'missing';
      const rawTempo = i.tempo; // weighted composite, pre-merged from item_factors by the server
      const tempoState = classify(rawTempo);
      const tempo = tempoState === 'value' ? parseFloat(rawTempo) : null;
      const missingBits = [];
      if (noiseState === 'missing') missingBits.push('noise');
      if (tempoState === 'missing') missingBits.push('tempo');
      const naBits = [];
      if (noiseState === 'na') naBits.push('noise');
      if (tempoState === 'na') naBits.push('tempo');
      return {
        name: i.item,
        icon: i.icon,
        slot: Object.keys(loadout).find(k => loadout[k]?.item === i.item),
        muzzle,
        impact,
        shellN,
        totalReach,
        shape,
        spread,
        length,
        width,
        areaExtent,
        isArea,
        isRect,
        model,
        factors: {
          mobility: i.mobility_factor,
          cooldown: i.cooldown_factor,
          reload: i.reload_factor,
          call_in: i.call_in_factor,
          rpm: i.rpm_factor,
          fuse: i.fuse_factor,
          ergo: i.ergo_factor
        },
        noiseMax,
        noise: noiseMax,
        tempo,
        noiseState,
        tempoState,
        missingBits,
        naBits,
        isNoiseExempt,
        plottable: noiseMax !== null && tempo !== null
      };
    });
    const plotted = chartData.filter(d => d.plottable);
    const noiseKnown = chartData.filter(d => d.noiseMax !== null); // real value incl 0
    const missingItems = chartData.filter(d => d.missingBits.length > 0);
    const naOnlyItems = chartData.filter(d => d.missingBits.length === 0 && d.naBits.length > 0);

    // --- 2. METRICS & AXES SCALING (over each item's LOUDEST reach = detection range) ---
    const avgNoise = noiseKnown.length > 0 ? noiseKnown.reduce((sum, d) => sum + d.noiseMax, 0) / noiseKnown.length : 0;
    const loadoutMaxNoise = noiseKnown.length > 0 ? Math.max(...noiseKnown.map(d => d.noiseMax)) : 0;

    // Noise axis — 0–80m by default, and auto-expands upward when the loudest item's
    // reach exceeds 80m so loud loadouts (barrages, vehicles) aren't clamped to the ceiling.
    const NOISE_FLOOR = 80;
    const noiseAxisTarget = loadoutMaxNoise / 4; // aim for ~4 tick intervals
    const axisStepChoices = [20, 40, 50, 100, 200, 250, 500];
    const noiseTickStep = loadoutMaxNoise <= NOISE_FLOOR ? 20 : axisStepChoices.find(s => s >= noiseAxisTarget) || 1000;
    const yMaxNoise = loadoutMaxNoise <= NOISE_FLOOR ? NOISE_FLOOR : Math.ceil((loadoutMaxNoise + noiseTickStep * 0.5) / noiseTickStep) * noiseTickStep;
    const mapY = val => Math.max(0, Math.min(100, 100 - val / yMaxNoise * 100));

    // Section Definitions, Colors, and Tactical Descriptions
    const noiseZones = [{
      name: 'GHOST',
      min: 0,
      max: 20,
      color: '#3b82f6',
      desc: 'One of the quietest builds you can run. The loadout likely has little to no loud destructive stratagems like barrages, so you make very little noise.'
    },
    // Blue
    {
      name: 'LOW',
      min: 20,
      max: 40,
      color: '#22c55e',
      desc: 'Mostly quiet gear. You\'ll typically only alert the odd enemy or a single patrol very close by.'
    },
    // Green
    {
      name: 'AUDIBLE',
      min: 40,
      max: 60,
      color: '#eab308',
      desc: 'A normal amount of noise. Firing will usually alert one or two nearby patrols.'
    },
    // Yellow
    {
      name: 'LOUD',
      min: 60,
      max: 80,
      color: '#f97316',
      desc: 'Several loud items in the loadout. You\'ll regularly alert nearby patrols and small outposts as you fight.'
    },
    // Orange
    {
      name: 'ELEPHANTINE',
      min: 80,
      max: Math.max(100, yMaxNoise),
      color: '#ef4444',
      desc: 'A very loud loadout. These typically carry loud vehicles heard from very far away, orbitals with large impact-spread areas, or other loud destructive items. Sustained fire will alert whole bases and pull enemies from a long way off.'
    } // Red
    ];
    const tempoZones = [{
      name: 'SLOW',
      min: 0,
      max: 15,
      color: '#3b82f6',
      desc: 'A slow loadout. Typically low mobility and traversal speed, slow weapon reloads and low RPM, sluggish ergonomics, long pre-fire delays before weapons start firing, and stratagems with long cooldowns. Heavy armour is likely.'
    },
    // Blue
    {
      name: 'MEDIUM',
      min: 15,
      max: 30,
      color: '#22c55e',
      desc: 'A moderate pace on average. Movement speed, reload times, RPM, ergonomics, pre-fire delays, and stratagem cooldowns are all around average.'
    },
    // Green
    {
      name: 'FAST',
      min: 30,
      max: 45,
      color: '#eab308',
      desc: 'A quick loadout on average. Typically good mobility, faster reloads and higher RPM, responsive ergonomics, short pre-fire delays, and shorter stratagem cooldowns.'
    },
    // Yellow
    {
      name: 'AGGRESSIVE',
      min: 45,
      max: 60,
      color: '#f97316',
      desc: 'A high-pace loadout. Typically low cooldowns, quick ergonomics and fast reloads with minimal pre-fire delay, often with vehicles or mobility items boosting the overall pace.'
    },
    // Orange
    {
      name: 'BLITZKRIEG',
      min: 60,
      max: 100,
      color: '#ef4444',
      desc: 'An extremely fast loadout. Top-end mobility and traversal, rapid reloads and high RPM, fast ergonomics, almost no pre-fire delay, and very short cooldowns. Often driven by vehicles or mobility items, with light armour likely.'
    } // Red
    ];

    // Axis Ticks — noise ticks follow the (possibly expanded) axis; tempo ticks stay fixed 0–100%
    const yTicks = [];
    for (let t = 0; t <= yMaxNoise + 0.001; t += noiseTickStep) yTicks.push(Math.round(t));
    if (yTicks[yTicks.length - 1] !== yMaxNoise) yTicks.push(yMaxNoise);
    const xTicks = [0, 15, 30, 45, 60, 100];
    const yGridLines = yTicks.filter(t => t > 0 && t < yMaxNoise); // horizontal noise gridlines
    const xGridLines = [10, 20, 30, 40, 50, 60]; // vertical tempo gridlines

    // Current Loadout Position
    const loadoutTempoPct = Math.min(100, Math.max(0, metrics.playstyle.tempo.pct || 0));
    const avgX = loadoutTempoPct;
    const avgY = mapY(avgNoise);

    // Identify active zones for dynamic line colouring
    const activeNoiseZone = noiseZones.find(z => avgNoise >= z.min && avgNoise <= z.max) || noiseZones[noiseZones.length - 1];
    const activeTempoZone = tempoZones.find(z => avgX >= z.min && avgX <= z.max) || tempoZones[tempoZones.length - 1];

    // --- 3. SCATTER PLOT POINTS ---
    const pts = plotted.map(d => {
      const x = Math.min(100, Math.max(0, d.tempo / 5 * 100)); // Normalize tempo (0-5) to 0-100%
      const y = mapY(d.noise);
      return {
        x,
        y,
        ...d
      };
    });

    // --- 4. TOOLTIP GENERATORS ---
    const noisePct = Math.min(100, avgNoise / yMaxNoise * 100);
    const maxNoisePct = Math.min(100, loadoutMaxNoise / yMaxNoise * 100);
    const maxNoiseZone = noiseZones.find(z => loadoutMaxNoise >= z.min && loadoutMaxNoise <= z.max) || noiseZones[noiseZones.length - 1];
    const tempoPct = avgX;
    const chartTooltipHtml = `
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-satellite-dish text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Operational Profile</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Combat Signature</div>
                </div>
            </div>
            
            <div class="space-y-4 overflow-y-auto custom-scrollbar-minimal pr-1">
                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Noise Reach</span>
                        <span class="text-[11px] font-mono"><span class="text-white">avg ${avgNoise.toFixed(1)}m</span> <span class="text-gray-600">&middot;</span> <span style="color:${maxNoiseZone.color}">max ${loadoutMaxNoise.toFixed(1)}m</span></span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">How loud the loadout's items are and how far you'll typically alert enemies. Averaged from each item's noise reach in metres; louder items (barrages, big explosions, vehicles) push it up. Higher means more patrols and bases drawn to you. Armour and boosters make no noise and are excluded.</p>
                    <div class="relative h-1.5 w-full bg-white/5 rounded-full mb-2">
                        <div class="h-full rounded-full transition-all duration-1000" style="width: ${noisePct}%; background-color: ${activeNoiseZone.color}"></div>
                        <div class="absolute -top-0.5 w-[2px] h-2.5 rounded bg-white" style="left: ${maxNoisePct}%" title="max"></div>
                    </div>
                    <div class="text-[8px] text-gray-500 uppercase tracking-widest mb-1.5">scale 0&ndash;${yMaxNoise}m</div>
                    <div class="text-white text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${activeNoiseZone.color}">${activeNoiseZone.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${activeNoiseZone.desc}</div>
                </div>

                <div>
                    <div class="flex justify-between items-end mb-1">
                        <span class="text-[10px] text-gray-500 uppercase tracking-widest">Loadout Tempo</span>
                        <span class="text-[12px] font-mono text-white">${avgX.toFixed(0)}%</span>
                    </div>
                    <p class="text-gray-500 text-[10px] italic leading-snug mb-1.5">How fast the loadout plays overall — mobility, traversal speed, weapon reloads, fire rate, ergonomics and stratagem cooldowns, combined into a 0&ndash;100% pace rating. Higher means a quicker, more mobile kit; it says nothing about damage.</p>
                    <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mb-2">
                        <div class="h-full transition-all duration-1000" style="width: ${tempoPct}%; background-color: ${activeTempoZone.color}"></div>
                    </div>
                    <div class="text-white text-[13px] leading-tight mb-0.5 uppercase tracking-wide" style="color: ${activeTempoZone.color}">${activeTempoZone.name}</div>
                    <div class="text-gray-400 text-[12px] leading-snug break-words whitespace-normal">${activeTempoZone.desc}</div>
                </div>
            </div>
        </div>
    `;
    const FACTOR_LABELS = {
      mobility: 'Mobility',
      cooldown: 'Cooldown',
      reload: 'Reload',
      call_in: 'Call-in',
      rpm: 'Fire rate',
      fuse: 'Fuse',
      ergo: 'Ergonomics'
    };
    const getItemTooltipHtml = p => {
      const f = n => n == null ? '\u2014' : Math.round(n * 10) / 10 + 'm';
      const n0 = n => n == null ? '\u2014' : String(Math.round(n * 10) / 10);
      const color = window.SLOT_COLORS ? window.SLOT_COLORS[p.slot] || '#60a5fa' : '#60a5fa';
      const row = (label, val, c) => `<div class="flex justify-between items-center text-[11px] mt-1"><span class="text-gray-500 uppercase text-[9px]">${label}</span><span class="font-mono" style="color:${c || '#e5e7eb'}">${val}</span></div>`;
      let body = '',
        breakdown = '';
      if (p.model === 'area') {
        const shapeStr = p.isRect ? `Rectangle \u00b7 ${n0(p.length)}\u00d7${n0(p.width)}m` : `Circle \u00b7 radius ${f(p.spread)}`;
        body = row('Impact model', 'Area') + row('Footprint', shapeStr) + row('Shell noise', f(p.shellN)) + row(p.isRect ? 'Spread length' : 'Spread radius', f(p.areaExtent));
        breakdown = p.isRect ? `${n0(p.length)} length + ${n0(p.shellN)} shell` : `${n0(p.spread)} radius + ${n0(p.shellN)} shell`;
      } else {
        body = row('Impact model', 'Point') + row('Muzzle noise', f(p.muzzle)) + row('Impact noise', f(p.impact));
      }

      // tempo factor bars — non-null factors, most-limiting (lowest) first
      const factorEntries = Object.entries(p.factors || {}).map(([k, v]) => ({
        label: FACTOR_LABELS[k] || k,
        val: v == null || v === '' ? null : parseFloat(v)
      })).filter(e => e.val != null && !isNaN(e.val)).sort((a, b) => a.val - b.val);
      const factorBars = factorEntries.length ? `
            <div class="mt-2 pt-2 border-t border-white/10">
                <div class="text-[8px] text-gray-500 uppercase tracking-widest mb-1">Tempo factors</div>
                ${factorEntries.map(e => `
                    <div class="flex items-center gap-1.5 mb-0.5">
                        <span class="text-[8px] text-gray-400 uppercase tracking-wide w-14 shrink-0">${e.label}</span>
                        <div class="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden"><div class="h-full rounded-full" style="width:${Math.max(0, Math.min(100, e.val * 100))}%;background:${color}"></div></div>
                        <span class="text-[8px] font-mono text-gray-300 w-6 text-right shrink-0">${Math.round(e.val * 100) / 100}</span>
                    </div>`).join('')}
            </div>` : '';
      return `
            <div class="flex flex-col font-sans" style="width: 240px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
                <div class="flex items-center gap-3 border-b border-white/10 pb-2 mb-2">
                    <img src="../common/icons/${p.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';" />
                    <div class="flex flex-col min-w-0">
                        <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-tight break-words">${p.name}</div>
                        <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Noise / Tempo Data</div>
                    </div>
                </div>
                ${body}
                <div class="flex justify-between items-center text-[11px] mt-2 pt-2 border-t border-white/10">
                    <span class="text-gray-400 uppercase text-[9px]">Max noise range</span>
                    <span class="font-mono font-bold text-white">${f(p.noiseMax)}${breakdown ? ` <span class='text-gray-500 font-normal text-[9px]'>(${breakdown})</span>` : ''}</span>
                </div>
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Tempo rating</span>
                    <span class="font-mono font-bold" style="color:${color}">${p.x.toFixed(0)}%</span>
                </div>
                ${factorBars}
                <div class="text-[8px] text-gray-500 leading-snug mt-2 pt-1.5 border-t border-white/10">Assumes the item's impact lands 0m from the player; distance to target isn't accounted for.</div>
            </div>
        `;
    };
    const dataIssueTooltipHtml = missingItems.length || naOnlyItems.length ? `
        <div class="flex flex-col font-sans" style="width: 250px; font-family: 'Inter', sans-serif;">
            <div class="flex items-center gap-2 border-b border-gray-800 pb-2 mb-2">
                <i class="fas fa-triangle-exclamation text-red-500"></i>
                <div class="font-bold text-red-400 uppercase text-[12px] tracking-widest">Missing Data</div>
            </div>
            <p class="text-[10px] text-gray-400 leading-snug mb-2">Items with no noise and/or tempo value aren't plotted, and missing noise is left out of the average. Armour and boosters are excluded from noise entirely, so they never affect the noise score.</p>
            <div class="space-y-1">
                ${missingItems.map(d => `
                    <div class="flex items-center justify-between gap-2 text-[10px]">
                        <span class="text-gray-300 uppercase tracking-wide">${d.name}</span>
                        <span class="text-red-400 font-mono uppercase whitespace-nowrap">${d.missingBits.join(' + ')} missing</span>
                    </div>`).join('')}
                ${naOnlyItems.map(d => `
                    <div class="flex items-center justify-between gap-2 text-[10px]">
                        <span class="text-gray-400 uppercase tracking-wide">${d.name}</span>
                        <span class="text-gray-500 font-mono uppercase whitespace-nowrap">${d.isNoiseExempt ? 'noise ignored (armour/booster)' : 'no ' + d.naBits.join('/') + ' profile'}</span>
                    </div>`).join('')}
            </div>
        </div>
    ` : '';
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair overflow-hidden font-sans font-normal",
      style: {
        fontFamily: "'Inter', sans-serif"
      },
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
      onClick: () => {
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(chartTooltipHtml);
        }
      },
      onTouchStart: () => {
        setIsHovered(true);
        if (window.innerWidth < 768 && window.setMobileTooltip) {
          window.setMobileTooltip(chartTooltipHtml);
        }
      },
      "data-tooltip-html": chartTooltipHtml
    }, /*#__PURE__*/React.createElement("style", null, `
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap');
                .vol-label { font-weight: 400 !important; font-family: 'Inter', sans-serif !important; }
            `), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 font-sans z-30 pointer-events-none vol-label"
    }, "Operational Profile"), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-2 right-3 flex flex-col items-end gap-1.5 z-30 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/50 uppercase tracking-widest font-sans"
    }, "Noise"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-medium flex items-center gap-1.5",
      style: {
        color: activeNoiseZone.color
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "12",
      height: "12",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("polygon", {
      points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M15.54 8.46a5 5 0 0 1 0 7.07"
    })), activeNoiseZone.name, " (", avgNoise.toFixed(1), "m)")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/50 uppercase tracking-widest font-sans"
    }, "Tempo"), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-medium flex items-center gap-1.5",
      style: {
        color: activeTempoZone.color
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "12",
      height: "12",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    }, /*#__PURE__*/React.createElement("polygon", {
      points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2"
    })), activeTempoZone.name, " (", avgX.toFixed(0), "%)")), missingItems.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto mt-0.5",
      "data-tooltip-html": dataIssueTooltipHtml,
      onClick: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml);
      },
      onTouchStart: e => {
        e.stopPropagation();
        if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml);
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-950/60 border border-red-800/50 cursor-help hover:border-red-500 transition-colors"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-triangle-exclamation text-red-500 text-[9px]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] font-bold uppercase tracking-wider text-red-400"
    }, missingItems.length, " Missing Data")))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex font-sans min-h-0 min-w-0 z-10 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 w-10 flex flex-col justify-between items-end pr-2 text-[8px] text-white/50 font-mono z-10"
    }, [...yTicks].reverse().map(t => /*#__PURE__*/React.createElement("span", {
      key: `yt-${t}`,
      className: "vol-label leading-none"
    }, t))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-10 left-0 flex items-center justify-center z-10 w-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase vol-label"
    }, "Noise Reach (m) ", /*#__PURE__*/React.createElement("span", {
      className: "ml-1 opacity-50 font-sans"
    }, "\u2794"))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-0 bottom-0 pointer-events-auto",
      style: {
        right: '100%',
        width: '4px'
      }
    }, noiseZones.map(z => {
      const h = (Math.min(z.max, yMaxNoise) - z.min) / yMaxNoise * 100;
      if (h <= 0) return null;
      const bottom = z.min / yMaxNoise * 100;
      return /*#__PURE__*/React.createElement("div", {
        key: z.name,
        className: "absolute w-full",
        style: {
          bottom: `${bottom}%`,
          height: `${h}%`,
          backgroundColor: z.color,
          opacity: 0.8
        }
      });
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute left-0 right-0 pointer-events-auto",
      style: {
        top: '100%',
        height: '4px'
      }
    }, tempoZones.map(z => {
      const w = z.max - z.min;
      return /*#__PURE__*/React.createElement("div", {
        key: z.name,
        className: "absolute h-full",
        style: {
          left: `${z.min}%`,
          width: `${w}%`,
          backgroundColor: z.color,
          opacity: 0.8
        }
      });
    })), /*#__PURE__*/React.createElement("svg", {
      viewBox: "0 0 100 100",
      preserveAspectRatio: "none",
      className: "absolute inset-0 w-full h-full overflow-visible"
    }, yGridLines.map(tick => /*#__PURE__*/React.createElement("line", {
      key: `y-grid-${tick}`,
      x1: "0",
      y1: mapY(tick),
      x2: "100",
      y2: mapY(tick),
      stroke: "rgba(255,255,255,0.08)",
      strokeWidth: "1",
      strokeDasharray: "3 3",
      vectorEffect: "non-scaling-stroke"
    })), xGridLines.map(tick => /*#__PURE__*/React.createElement("line", {
      key: `x-grid-${tick}`,
      x1: tick,
      y1: "0",
      x2: tick,
      y2: "100",
      stroke: "rgba(255,255,255,0.08)",
      strokeWidth: "1",
      strokeDasharray: "3 3",
      vectorEffect: "non-scaling-stroke"
    })), noiseKnown.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("line", {
      x1: "0",
      y1: avgY,
      x2: avgX,
      y2: avgY,
      stroke: activeNoiseZone.color,
      strokeWidth: "1.5",
      strokeDasharray: "4 4",
      vectorEffect: "non-scaling-stroke"
    }), /*#__PURE__*/React.createElement("line", {
      x1: avgX,
      y1: "100",
      x2: avgX,
      y2: avgY,
      stroke: activeTempoZone.color,
      strokeWidth: "1.5",
      strokeDasharray: "4 4",
      vectorEffect: "non-scaling-stroke"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 w-full h-full pointer-events-none overflow-hidden z-0"
    }, noiseZones.map(z => {
      const h = (Math.min(z.max, yMaxNoise) - z.min) / yMaxNoise * 100;
      if (h <= 0) return null;
      const bottom = z.min / yMaxNoise * 100;
      const yCenter = bottom + h / 2;
      const isActive = z.name === activeNoiseZone.name;
      return /*#__PURE__*/React.createElement("div", {
        key: `bg-nz-${z.name}`,
        className: "absolute left-3 transform translate-y-1/2",
        style: {
          bottom: `${yCenter}%`
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[9px] uppercase tracking-widest whitespace-nowrap transition-all duration-300 vol-label ${isActive ? 'text-white opacity-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.4)]' : 'text-white/20'}`
      }, z.name));
    }), tempoZones.map(z => {
      const w = z.max - z.min;
      const xCenter = z.min + w / 2;
      const isActive = z.name === activeTempoZone.name;
      return /*#__PURE__*/React.createElement("div", {
        key: `bg-tz-${z.name}`,
        className: "absolute bottom-4 transform -translate-x-1/2",
        style: {
          left: `${xCenter}%`
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[9px] uppercase tracking-widest whitespace-nowrap transition-all duration-300 block vol-label ${isActive ? 'text-white opacity-100 drop-shadow-[0_0_4px_rgba(255,255,255,0.4)]' : 'text-white/20'}`,
        style: {
          writingMode: 'vertical-rl',
          transform: 'rotate(180deg)'
        }
      }, z.name));
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full left-0 w-full font-mono text-[8px] text-white/50 h-4 mt-2"
    }, xTicks.map(t => /*#__PURE__*/React.createElement("span", {
      key: `xt-${t}`,
      className: "absolute top-0 -translate-x-1/2 vol-label leading-none",
      style: {
        left: `${t}%`
      }
    }, t))), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-full mt-6 left-0 w-full flex justify-center pointer-events-none"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-gray-500 tracking-widest uppercase vol-label"
    }, "Loadout Tempo (%) ", /*#__PURE__*/React.createElement("span", {
      className: "ml-1 opacity-50 font-sans"
    }, "\u2794"))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 w-full h-full pointer-events-none z-20"
    }, pts.map((p, i) => {
      const color = window.SLOT_COLORS ? window.SLOT_COLORS[p.slot] || '#fff' : '#fff';
      const itemHtml = getItemTooltipHtml(p);
      return /*#__PURE__*/React.createElement("div", {
        key: `item-${i}`,
        className: `absolute w-2.5 h-2.5 rounded-full border border-black shadow-[0_0_4px_rgba(0,0,0,0.8)] transform -translate-x-1/2 -translate-y-1/2 hover:scale-150 hover:z-50 transition-all duration-300 cursor-help ${isHovered ? 'opacity-100 pointer-events-auto' : 'opacity-0 scale-50 pointer-events-none'}`,
        style: {
          left: `${p.x}%`,
          top: `${mapY(p.noiseMax)}%`,
          backgroundColor: color
        },
        onClick: e => {
          e.stopPropagation();
          if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(itemHtml);
        },
        onTouchStart: e => {
          e.stopPropagation();
          if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(itemHtml);
        },
        "data-tooltip-html": itemHtml
      });
    }), noiseKnown.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "absolute transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none transition-all duration-500 ease-out",
      style: {
        left: `${avgX}%`,
        top: `${avgY}%`
      }
    }, /*#__PURE__*/React.createElement("svg", {
      width: "14",
      height: "14",
      viewBox: "0 0 16 16",
      className: "drop-shadow-[0_0_6px_rgba(255,255,255,0.4)]"
    }, /*#__PURE__*/React.createElement("path", {
      d: "M 8 2 L 8 14 M 2 8 L 14 8",
      stroke: "#fff",
      strokeWidth: "2.5",
      strokeLinecap: "round"
    })))))));
  };
}

/* ── tooltips.jsx ──────────────────────────────────────────────────── */
{
  let desktopTooltipEl = null;
  let currentTarget = null;
  const armourEffects = {
    'ACCLIMATED': 'Provides 50% resistance to fire, gas, acid, and electrical damage.',
    'ADRENO-DEFIBRILLATOR': "Provides resuscitation upon death if body is intact. +2.0s stim duration. 50% arc resistance.",
    'ADVANCED FILTRATION': 'Provides 80% resistance to gas damage and effects.',
    'BALLISTIC PADDING': 'Reduces chest damage by 25% and 25% explosive resistance.',
    'DEMOCRACY PROTECTS': '50% chance to survive lethal damage. Prevents chest hemorrhages.',
    'DESERT STORMER': '40% resistance to fire/gas/acid/arc. +20% throwing range.',
    'ELECTRICAL CONDUIT': 'Provides 95% resistance against Arc damage.',
    'ENGINEERING KIT': 'Reduces recoil by 30% when crouched/prone. +2 grenades.',
    'EXTRA PADDING': 'Provides a higher armor rating.',
    'FORTIFIED': 'Reduces recoil by 30% when crouched/prone. 50% explosive resistance.',
    'FEET FIRST': '50% less noise. +30% POI range. Immune to leg injuries.',
    'GUNSLINGER': '+40% sidearm reload, +50% draw speed, -70% recoil.',
    'INFLAMMABLE': 'Provides 75% damage resistance to fire.',
    'INTEGRATED EXPLOSIVES': "Armour explodes after death. +2 throwables.",
    'MED-KIT': '+2 Stims. +2.0s Stim duration.',
    'PEAK PHYSIQUE': '+30 weapon handling and +40% melee damage.',
    'REDUCED SIGNATURE': "50% less noise. -40% enemy detection range.",
    'REINFORCED EPAULETTES': "+30% primary reload speed. 50% chance to avoid limb injury. +20% melee damage.",
    'ROCK SOLID': "Prevents ragdolling. +40% melee damage.",
    'SCOUT': 'Map markers scan every 2.0s. -30% enemy detection range.',
    'SERVO-ASSISTED': '+30% throwing range. +50% limb health.',
    'SIEGE-READY': '+30% primary reload speed and more reserve magazines.',
    'SUPPLEMENTAL ADRENALINE': 'Stamina recovery on damage. +25 armour rating.',
    'UNFLINCHING': '-95% recoil. Tones down stagger shakes. +25 armour rating. Radar map scans.'
  };
  const boosterEffects = {
    'CONCEALED INSERTION': 'Hellpods deploy a smokescreen on impact.',
    'VITALITY ENHANCEMENT': 'Increases limb health and durability by ~10%.',
    'STAMINA ENHANCEMENT': 'Increases stamina capacity and recovery rate.',
    'MUSCLE ENHANCEMENT': 'Reduces slowing effects of snow, mud, and bushes.',
    'UAV RECON BOOSTER': 'Increases radar range by 50%.',
    'INCREASED REINFORCEMENT BUDGET': '+1 reinforcement per Helldiver.',
    'FLEXIBLE REINFORCEMENT BUDGET': 'Reduces reinforcement cooldown by 10%.',
    'HELLPOD SPACE OPTIMISATION': 'Deploy fully stocked with ammo, grenades, and stims.',
    'LOCALISATION CONFUSION': 'Increases interval between enemy reinforcements.',
    'EXPERT EXTRACTION PILOT': 'Reduces extraction arrival time by 15%.',
    'MOTIVATIONAL SHOCKS': 'Recover faster from slowing attacks (Acid/Concussive).',
    'EXPERIMENTAL INFUSION': 'Stims provide movement speed and damage resistance.',
    'FIREBOMB HELLPODS': 'Hellpods trigger an incendiary explosion on impact.',
    'SAMPLE SCANNER': 'Highlights samples on HUD within a larger radius.',
    'DEAD SPRINT': 'Increases max sprint speed and reduces stamina drain.',
    'ARMED RESUPPLY PODS': 'Resupply pods deploy with a defense turret.',
    'SAMPLE EXTRICATOR': 'Large enemies have a chance to drop samples.',
    'STUN PODS': 'Hellpods emit an electrical stun pulse on impact.'
  };
  const factionEffects = {
    'BUGS': 'Terminids. Close quarters combat and crowd control required.',
    'BOTS': 'Automatons. Long range and heavy armour penetration required.',
    'SQUIDS': 'Illuminate. Shield-breaking and crowd clear required.'
  };

  // -- ADVANCED STAT-MODE TOOLTIP HELPERS (inline styles: builder uses a precompiled tailwind-built.css) --
  const AP_COLORS = {
    0: '#a3d2e3',
    1: '#636363',
    2: '#cccccc',
    3: '#a0522d',
    4: '#ffa500',
    5: '#ff4500',
    6: '#ff0000',
    7: '#b22222',
    8: '#4c0000',
    9: '#1c1c1c',
    10: '#000000'
  };
  const TYPE_COLORS = {
    projectile: '#60a5fa',
    explosion: '#f97316',
    fire: '#ef4444',
    beam: '#a855f7',
    arc: '#22d3ee',
    gas: '#84cc16',
    shrapnel: '#eab308',
    melee: '#f472b6',
    stun: '#38bdf8',
    confusion: '#c084fc'
  };
  const BAR_STATS = [{
    k: 'base',
    l: 'Base Dmg',
    max: 700
  }, {
    k: 'durable',
    l: 'Durable Dmg',
    max: 700
  }, {
    k: 'rpm',
    l: 'RPM',
    max: 1200
  }, {
    k: 'reload',
    l: 'Reload s',
    max: 8
  }, {
    k: 'tactical_reload',
    l: 'Tac Reload s',
    max: 8
  }, {
    k: 'inner_radius',
    l: 'Inner Radius',
    max: 8
  }, {
    k: 'outer_radius',
    l: 'Outer Radius',
    max: 15
  }, {
    k: 'demolition',
    l: 'Demolition',
    max: 60
  }, {
    k: 'stagger',
    l: 'Stagger',
    max: 60
  }, {
    k: 'push',
    l: 'Push',
    max: 100
  }, {
    k: 'spread_h',
    l: 'Spread H',
    max: 40
  }, {
    k: 'spread_v',
    l: 'Spread V',
    max: 40
  }, {
    k: 'recoil_h',
    l: 'Recoil H',
    max: 150
  }, {
    k: 'recoil_v',
    l: 'Recoil V',
    max: 200
  }, {
    k: 'ergonomics',
    l: 'Ergonomics',
    max: 100
  }];
  const _isMissing = v => v === null || v === undefined || String(v).trim() === '';
  const _isDash = v => {
    const t = String(v).trim();
    return t === '-' || t === '--';
  };
  // magnitude colour: green (low) -> lime -> yellow -> orange -> red -> dark red (>= max)
  const _barColour = fill => {
    const f = Math.max(0, Math.min(1, fill));
    if (f >= 1) return '#7f0000';
    return `hsl(${Math.round((1 - f) * 120)},75%,45%)`;
  };
  function statBarRow(cfg, val) {
    const lbl = `<span style="width:76px;font-size:9px;color:#9ca3af;text-transform:uppercase;flex-shrink:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cfg.l}</span>`;
    if (_isDash(val)) {
      return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0">${lbl}<div style="flex:1;height:7px;border-radius:9999px;background:rgba(255,255,255,0.04)"></div><span style="font-size:9px;color:#9ca3af;text-align:right;flex-shrink:0;white-space:nowrap">-</span></div>`;
    }
    if (_isMissing(val) || isNaN(parseFloat(val))) {
      return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0">${lbl}<div style="flex:1;height:7px;border-radius:9999px;background:rgba(255,255,255,0.04)"></div><span style="font-size:9px;color:#6b7280;font-style:italic;text-align:right;flex-shrink:0;white-space:nowrap">missing data</span></div>`;
    }
    const num = parseFloat(val),
      fill = Math.max(0, Math.min(1, num / cfg.max));
    return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0;min-width:0">${lbl}<div style="flex:1;min-width:0;height:7px;border-radius:9999px;background:rgba(255,255,255,0.06);overflow:hidden"><div style="width:${(fill * 100).toFixed(0)}%;height:100%;border-radius:9999px;background:${_barColour(fill)}"></div></div><span style="width:52px;padding-right:2px;font-size:9px;color:#fff;text-align:right;flex-shrink:0;font-variant-numeric:tabular-nums">${num}</span></div>`;
  }
  function apShield(val) {
    const n = parseInt(val);
    if (isNaN(n)) return `<span style="width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:#6b7280;font-style:italic">-</span>`;
    const c = AP_COLORS[n] !== undefined ? AP_COLORS[n] : '#ffffff';
    return `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 1.4L3.5 5.2v5.6c0 5.2 3.6 9.8 8.5 11.2 4.9-1.4 8.5-6 8.5-11.2V5.2L12 1.4z" fill="${c}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/></svg><span style="position:absolute;font-size:9px;font-weight:bold;color:${n >= 5 ? '#fff' : '#000'}">${n}</span></span>`;
  }
  function apRow(item) {
    const angles = [['ap_direct', 'Direct'], ['ap_slight', 'Slight'], ['ap_large', 'Large'], ['ap_extreme', 'Extreme']];
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0"><span style="width:88px;font-size:9px;color:#9ca3af;text-transform:uppercase;flex-shrink:0">Armour Pen</span><div style="display:flex;gap:12px;flex:1">${angles.map(([k, l]) => `<span style="display:flex;flex-direction:column;align-items:center;gap:2px">${apShield(item[k])}<span style="font-size:7px;color:#6b7280;text-transform:uppercase">${l}</span></span>`).join('')}</div></div>`;
  }
  function falloffSVG(item) {
    // Mirror the stats page exactly (game_data_view.js: calculateK + getDamageMultiplierAt).
    // Falloff is DRAG-driven: a part with no drag value (or drag 0) has K=0 and therefore
    // NO damage falloff. The previous code defaulted drag to 0.3, which fabricated a falloff
    // curve for items that genuinely have none (energy/explosion/etc. carry no drag).
    const RHO = 1.2;
    const mass = parseFloat(item.mass);
    const drag = parseFloat(item.drag);
    const cal = parseFloat(item.calibre);
    const dEff = !isNaN(drag) && drag > 0 ? drag : 0; // stats page: (d || 0.0)
    let K = 0;
    if (!isNaN(mass) && mass > 0 && !isNaN(cal) && cal > 0 && dEff > 0) {
      const m_kg = mass / 1000;
      const r_m = cal / 2 / 1000;
      const Area = Math.PI * r_m * r_m;
      K = 0.5 * RHO * Area * dEff / m_kg;
    }
    if (!(K > 0)) return `<div style="font-size:9px;color:#6b7280;font-style:italic;padding:4px 0">No damage falloff</div>`;
    // getDamageMultiplierAt: 1 - 0.75·(1 - e^(-2·K·d))
    const retained = d => 1 - 0.75 * (1 - Math.exp(-2 * K * d));
    const W = 400,
      H = 84,
      padL = 8,
      padR = 8,
      padT = 10,
      padB = 18,
      maxD = 100,
      yMin = 0.0,
      yMax = 1.0;
    const X = d => padL + d / maxD * (W - padL - padR);
    const Y = v => padT + (1 - (Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * (H - padT - padB);
    let pts = '';
    for (let d = 0; d <= maxD; d += 2) pts += `${X(d).toFixed(1)},${Y(retained(d)).toFixed(1)} `;
    const marks = [5, 15, 25, 50, 100].map(d => {
      const rv = retained(d);
      return `<line x1="${X(d).toFixed(1)}" y1="${padT}" x2="${X(d).toFixed(1)}" y2="${(H - padB).toFixed(1)}" stroke="rgba(255,255,255,0.06)"/><circle cx="${X(d).toFixed(1)}" cy="${Y(rv).toFixed(1)}" r="2.4" fill="#eab308"/><text x="${X(d).toFixed(1)}" y="${H - 5}" fill="#888" font-size="8" text-anchor="middle">${d}m</text><text x="${X(d).toFixed(1)}" y="${(Y(rv) - 4).toFixed(1)}" fill="#fff" font-size="8" text-anchor="middle">${Math.round(rv * 100)}%</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block"><polyline points="${pts.trim()}" fill="none" stroke="#eab308" stroke-width="1.5"/>${marks}</svg>`;
  }
  function buildAdvancedTooltip(o) {
    const {
      matchedTitle,
      actualType,
      iconHtml,
      codeHtml,
      upperName,
      partIndex
    } = o;
    const parts = window.dbData?.item_stats_parts?.[upperName] || (o.stats ? [o.stats] : []);
    if (!parts.length) return null;
    const idx = Math.max(0, Math.min(parts.length - 1, parseInt(partIndex) || 0));
    const stats = parts[idx];
    const ballistic = parseFloat(stats.velocity) > 0 ? stats : parts.find(p => parseFloat(p.velocity) > 0) || stats;
    const ct = (stats.component || stats.type || '').toString();
    const ctCol = TYPE_COLORS[ct.toLowerCase()] || '#9ca3af';
    const typeTag = ct ? `<span style="color:${ctCol};font-size:9px;text-transform:uppercase;letter-spacing:0.08em;margin-left:8px">${ct}</span>` : '';
    const partTag = parts.length > 1 ? `<span style="color:#6b7280;font-size:8px;margin-left:6px">part ${idx + 1}/${parts.length}</span>` : '';
    const header = `<div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid #1f2937;padding-bottom:8px;margin-bottom:8px">${iconHtml}<div style="display:flex;flex-direction:column;justify-content:center"><div style="display:flex;align-items:center;flex-wrap:wrap"><div style="font-weight:700;color:#eab308;text-transform:uppercase;font-size:13px;letter-spacing:0.1em;line-height:1.1">${matchedTitle}</div>${codeHtml}</div><div style="display:flex;align-items:center;margin-top:2px"><span style="font-size:9px;color:#6b7280;text-transform:uppercase;letter-spacing:0.12em">${actualType}</span>${typeTag}${partTag}</div></div></div>`;
    const chart = `<div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:2px">Damage Falloff</div>${falloffSVG(ballistic)}`;
    const bars = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:14px;row-gap:1px">${BAR_STATS.map(c => statBarRow(c, stats[c.k])).join('')}</div>`;
    const shown = new Set(['id', 'item', 'item_part', 'class', 'subclass', 'type', 'subtype', 'component', 'icon', 'notes', 'ap_direct', 'ap_slight', 'ap_large', 'ap_extreme', ...BAR_STATS.map(b => b.k)]);
    const other = Object.keys(stats).filter(k => !shown.has(k)).map(k => {
      const v = stats[k],
        dash = _isDash(v),
        m = !dash && _isMissing(v);
      const disp = dash ? '-' : m ? 'missing' : v;
      return `<div style="display:flex;justify-content:space-between;gap:8px;padding:1px 4px"><span style="font-size:8px;color:#6b7280;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${k.replace(/_/g, ' ')}</span><span style="font-size:9px;color:${m ? '#6b7280' : '#fff'};font-style:${m ? 'italic' : 'normal'};flex-shrink:0">${disp}</span></div>`;
    }).join('');
    const div = '<div style="margin:6px 0;border-top:1px solid rgba(255,255,255,0.07)"></div>';
    return `<div style="width:100%;box-sizing:border-box;overflow:hidden">${header}${chart}${div}${apRow(stats)}${bars}${div}<div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:2px">All Item Stats</div><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:12px">${other}</div></div>`;
  }
  const getItemTooltip = (itemName, itemType = 'armour', providedIcon = null, partIndex = 0) => {
    if (!itemName) return null;
    window.tooltipPartContext = null; // cleared here; set again only if an advanced multi-part tooltip is built
    const upperItemName = itemName.toUpperCase();
    let description = null;
    let matchedTitle = itemName;
    let iconName = providedIcon;
    let actualType = itemType;
    let itemCode = null;
    if (actualType === 'faction') iconName = `${itemName.toLowerCase()}.png`;
    if (window.dbData && window.dbData.item_conditions) {
      const conditions = Array.isArray(window.dbData.item_conditions) ? window.dbData.item_conditions : Object.values(window.dbData.item_conditions);
      const match = conditions.find(c => (c.item || '').toUpperCase() === upperItemName);
      if (match) {
        description = match.description || description;
        matchedTitle = match.item || itemName;
        iconName = iconName || match.icon;
        actualType = match.type || actualType;
        itemCode = match.code || itemCode;
      }
    }
    if (!description) {
      // Check loadout_items (merged from items table by fetch_builder.php) for DB descriptions
      if (window.dbData?.loadout_items) {
        const rows = Array.isArray(window.dbData.loadout_items) ? window.dbData.loadout_items : Object.values(window.dbData.loadout_items);
        const match = rows.find(r => (r.item || '').toUpperCase() === upperItemName);
        if (match) {
          description = match.description || null;
          iconName = iconName || match.icon;
          actualType = match.type || actualType;
          itemCode = itemCode || match.code;
        }
      }
    }
    if (!description) {
      const effectsDict = itemType === 'booster' ? boosterEffects : itemType === 'faction' ? factionEffects : armourEffects;
      for (const key in effectsDict) {
        if (upperItemName.includes(key)) {
          description = effectsDict[key];
          matchedTitle = key;
          break;
        }
      }
    }
    if (!description) description = "No additional info.";
    const iconHtml_adv = iconName ? `<img src="../common/icons/${iconName}" class="w-8 h-8 object-contain shrink-0 drop-shadow-md" />` : '';
    if (window.tooltipStatMode) {
      const stats = window.dbData?.item_stats?.[itemName] || window.dbData?.item_stats?.[matchedTitle] || (window.dbData?.item_stats_parts?.[upperItemName] || [])[0];
      if (stats) {
        let codeHtml_adv = '';
        if (itemCode) {
          const am = {
            'U': 'up',
            'D': 'down',
            'L': 'left',
            'R': 'right'
          };
          codeHtml_adv = `<div class="flex gap-[3px] text-white text-[12px] ml-2 items-center">${itemCode.split('').map(ch => `<i class="fas fa-arrow-${am[ch.toUpperCase()] || 'question'}"></i>`).join('')}</div>`;
        }
        // Track part context so the conditions-box component switcher can regenerate other parts.
        const _parts = window.dbData?.item_stats_parts?.[upperItemName] || (stats ? [stats] : []);
        window.tooltipPartContext = {
          item: itemName,
          type: itemType,
          icon: providedIcon,
          partIndex: Math.max(0, Math.min(_parts.length - 1, parseInt(partIndex) || 0)),
          partCount: _parts.length,
          partNames: _parts.map((pp, i) => pp.item_part || pp.component || 'Part ' + (i + 1))
        };
        return buildAdvancedTooltip({
          matchedTitle,
          actualType,
          iconHtml: iconHtml_adv,
          codeHtml: codeHtml_adv,
          stats,
          upperName: upperItemName,
          partIndex
        });
      }
    }
    const iconHtml = iconName ? `<img src="../common/icons/${iconName}" class="w-8 h-8 object-contain shrink-0 drop-shadow-md" />` : '';
    let codeHtml = '';
    if (itemCode) {
      const arrowMap = {
        'U': 'up',
        'D': 'down',
        'L': 'left',
        'R': 'right'
      };
      const arrows = itemCode.split('').map(char => `<i class="fas fa-arrow-${arrowMap[char.toUpperCase()] || 'question'}"></i>`).join('');
      codeHtml = `<div class="flex gap-[3px] text-white text-[12px] ml-2 items-center">${arrows}</div>`;
    }
    return `
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-2 shrink-0">
                ${iconHtml}
                <div class="flex flex-col justify-center">
                    <div class="flex items-center flex-wrap">
                        <div class="font-bold text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">${matchedTitle}</div>
                        ${codeHtml}
                    </div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${actualType}</div>
                </div>
            </div>
            <div class="text-[14px] text-white leading-snug overflow-y-auto custom-scrollbar-minimal pr-1">${description}</div>
        </div>
    `;
  };
  window.getItemTooltip = getItemTooltip;
  // Regenerate the advanced tooltip at a specific part index (used by the conditions-box switcher).
  window.getItemTooltipForPart = partIndex => {
    const c = window.tooltipPartContext;
    if (!c) return null;
    return getItemTooltip(c.item, c.type, c.icon, partIndex);
  };
  const positionDesktopTooltip = (e, el) => {
    if (!el || el.style.opacity == 0) return;
    const pad = 12,
      gap = 20;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth,
      vh = window.innerHeight;
    let x = e.clientX + gap;
    if (x + rect.width > vw - pad) x = e.clientX - rect.width - gap;
    x = Math.max(pad, Math.min(x, vw - rect.width - pad));
    let y = e.clientY + gap;
    if (y + rect.height > vh - pad) y = e.clientY - rect.height - gap;
    y = Math.max(pad, Math.min(y, vh - rect.height - pad));
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  };
  window.initializeTooltips = () => {
    desktopTooltipEl = document.getElementById('app-tooltip');
    if (!desktopTooltipEl) {
      desktopTooltipEl = document.createElement('div');
      desktopTooltipEl.id = 'app-tooltip';
      Object.assign(desktopTooltipEl.style, {
        position: 'fixed',
        opacity: 0,
        pointerEvents: 'none',
        zIndex: 10000,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(8px)',
        border: '1px solid #eab308',
        borderRadius: '4px',
        color: '#fff',
        fontFamily: "'Inter', sans-serif",
        fontSize: '11px',
        padding: '10px',
        width: '520px',
        maxWidth: '520px',
        boxSizing: 'border-box',
        overflowX: 'hidden',
        transition: 'opacity 0.15s ease, transform 0.1s ease',
        boxShadow: '0 8px 32px rgba(0,0,0,0.8)',
        wordWrap: 'break-word'
      });
      document.body.appendChild(desktopTooltipEl);
    }

    // Single delegated listener for hover entry
    document.body.addEventListener('mouseover', e => {
      if (window.innerWidth < 768) return;
      const target = e.target.closest('[data-tooltip-item], [data-tooltip-html], [data-tooltip-text]');
      if (!target) return;
      let content = null;
      if (target.hasAttribute('data-tooltip-item')) {
        content = getItemTooltip(target.getAttribute('data-tooltip-item'), target.getAttribute('data-tooltip-type'), target.getAttribute('data-tooltip-icon'), target.getAttribute('data-tooltip-part'));
      } else if (target.hasAttribute('data-tooltip-html')) {
        content = target.getAttribute('data-tooltip-html');
      } else if (target.hasAttribute('data-tooltip-text')) {
        content = `<div class="text-[13px] text-yellow-500 font-bold p-1">${target.getAttribute('data-tooltip-text')}</div>`;
      }
      if (content) {
        currentTarget = target;
        const _adv = window.tooltipStatMode && target.hasAttribute('data-tooltip-item');
        desktopTooltipEl.style.maxWidth = _adv ? '444px' : '280px';
        desktopTooltipEl.style.backdropFilter = _adv ? 'none' : 'blur(8px)';
        desktopTooltipEl.style.webkitBackdropFilter = _adv ? 'none' : 'blur(8px)';
        desktopTooltipEl.innerHTML = content;
        desktopTooltipEl.style.opacity = 1;
        desktopTooltipEl.style.transform = 'translateY(0)';
        positionDesktopTooltip(e, desktopTooltipEl);
      }
    });

    // Delegated listener for hover exit
    document.body.addEventListener('mouseout', e => {
      const target = e.target.closest('[data-tooltip-item], [data-tooltip-html], [data-tooltip-text]');
      // Only clear if we are actually moving OUT of the current target and not into a child
      if (target && target === currentTarget) {
        const movingTo = e.relatedTarget;
        if (!movingTo || !target.contains(movingTo)) {
          currentTarget = null;
          desktopTooltipEl.style.opacity = 0;
          desktopTooltipEl.style.transform = 'translateY(4px)';
        }
      }
    });
    document.body.addEventListener('mousemove', e => {
      if (window.innerWidth < 768 || !currentTarget) return;
      positionDesktopTooltip(e, desktopTooltipEl);
    });
  };

  // --- REACT HOOK: GLOBAL TOOLTIP MANAGER ---
  window.useGlobalTooltip = isMobile => {
    const [tooltipHtml, setTooltipHtml] = React.useState(null);
    React.useEffect(() => {
      // Expose global setter for internal components like SelectDropdown
      window.setTooltipHtml = setTooltipHtml;
      if (isMobile) return; // Disable heavy tracking on mobile views

      const handleMouseOver = e => {
        // Find valid target tags under cursor
        const itemTarget = e.target.closest('[data-tooltip-item]');
        const htmlTarget = e.target.closest('[data-tooltip-html]');
        if (itemTarget && window.getItemTooltip) {
          // Custom Item DB Tooltip
          setTooltipHtml(window.getItemTooltip(itemTarget.getAttribute('data-tooltip-item'), itemTarget.getAttribute('data-tooltip-type') || 'armour', itemTarget.getAttribute('data-tooltip-icon'), itemTarget.getAttribute('data-tooltip-part')));
        } else if (htmlTarget) {
          // Hardcoded HTML Tooltip (e.g. system buttons)
          setTooltipHtml(htmlTarget.getAttribute('data-tooltip-html'));
        } else if (!e.target.closest('.dropdown-scroll') && !e.target.closest('#container-action-buttons')) {
          // Cleanly close tooltip when moving off valid targets, unless hovering over an open dropdown
          setTooltipHtml(null);
        }
      };
      const handleMouseOut = e => {
        const itemTarget = e.target.closest('[data-tooltip-item]');
        const htmlTarget = e.target.closest('[data-tooltip-html]');
        if (itemTarget || htmlTarget) {
          setTooltipHtml(null);
        }
      };

      // Attach event delegation for desktop only
      document.addEventListener('mouseover', handleMouseOver);
      document.addEventListener('mouseout', handleMouseOut);

      // Initialize the Vanilla floating tooltip DOM element alongside the React state
      if (window.initializeTooltips) {
        window.initializeTooltips();
      }
      return () => {
        document.removeEventListener('mouseover', handleMouseOver);
        document.removeEventListener('mouseout', handleMouseOut);
      };
    }, [isMobile]);
    return {
      tooltipHtml,
      setTooltipHtml
    };
  };
}

/* ── loadout_manager.jsx ───────────────────────────────────────────── */
{
  window.LOCAL_STORAGE_KEY = 'helldivers-loadouts';

  // Dedicated portal for faction picker to avoid width constraints of the main DropdownPortal
  const FactionPortal = ({
    anchorRect,
    children
  }) => {
    if (!anchorRect) return null;
    let left = anchorRect.left;
    if (left + 288 > window.innerWidth) {
      left = window.innerWidth - 298;
    }
    let top = anchorRect.bottom + 6;
    if (top + 200 > window.innerHeight) {
      top = anchorRect.top - 6 - 200;
      if (top < 10) top = 10;
    }
    const style = {
      position: 'fixed',
      top: `${top}px`,
      left: `${left}px`,
      zIndex: 2500,
      minWidth: '200px'
    };
    return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
      style: style,
      className: "dropdown-animate dropdown-visible",
      onClick: e => e.stopPropagation()
    }, children), document.body);
  };
  window.useLoadouts = (data, setFaction, setLoadout, setIsPanelOpen) => {
    const [savedLoadouts, setSavedLoadouts] = React.useState([]);
    const [currentLoadoutName, setCurrentLoadoutName] = React.useState("Loadout 1");
    React.useEffect(() => {
      const stored = localStorage.getItem(window.LOCAL_STORAGE_KEY);
      if (stored) {
        try {
          let parsed = JSON.parse(stored);
          parsed.sort((a, b) => (a.order || 0) - (b.order || 0));
          setSavedLoadouts(parsed);
        } catch (e) {
          console.error("Failed to load loadouts", e);
        }
      }
    }, []);

    // Create a NEW loadout entry
    const saveCurrentLoadout = (currentLoadout, currentFaction, slotDefs) => {
      let name = prompt("Enter a name for this new loadout:", "Loadout " + (savedLoadouts.length + 1));
      if (!name || !name.trim()) return;
      name = name.trim();
      setSavedLoadouts(prev => {
        const items = slotDefs.map(slot => ({
          name: currentLoadout[slot.id]?.item || 'None',
          icon: currentLoadout[slot.id]?.icon || 'super_earth.png'
        }));
        const newLoadout = {
          id: `loadout-${Date.now()}`,
          name: name,
          faction: currentFaction,
          factionIcon: `${currentFaction === 'generic' ? 'super_earth' : currentFaction}.png`,
          items,
          order: prev.length
        };
        const updated = [...prev, newLoadout];
        localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
      setCurrentLoadoutName(name);
    };

    // Update an EXISTING loadout with current selection
    const updateLoadout = (id, currentLoadout, currentFaction, slotDefs) => {
      if (!currentLoadout || !slotDefs) {
        console.error("Update failed: Missing loadout state data.");
        return;
      }
      if (!confirm("Update this saved loadout with the currently selected items?")) return;
      setSavedLoadouts(prev => {
        const items = slotDefs.map(slot => ({
          name: currentLoadout[slot.id]?.item || 'None',
          icon: currentLoadout[slot.id]?.icon || 'super_earth.png'
        }));
        const updated = prev.map(l => {
          if (l.id === id) {
            return {
              ...l,
              items: items
            };
          }
          return l;
        });
        localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    };
    const loadLoadout = (l, slotDefs, currentActiveFaction) => {
      if (!data) return;
      const validNames = new Set();
      Object.values(data.warbondData || {}).forEach(arr => (arr || []).forEach(it => {
        if (it && it.item) validNames.add(String(it.item).toUpperCase());
      }));
      if (validNames.size > 0 && (l.items || []).some(it => it && it.name && it.name !== 'None' && !validNames.has(String(it.name).toUpperCase()))) {
        alert('This loadout contains items with old names or from a previous version of the site. Please update it with valid items before loading.');
        return;
      }
      const targetFaction = l.faction && l.faction !== 'generic' ? l.faction : currentActiveFaction;
      if (l.faction && l.faction !== 'generic') setFaction(targetFaction);
      const newLoadoutState = {};
      slotDefs.forEach((slot, idx) => {
        const savedItem = l.items[idx];
        if (savedItem && savedItem.name !== 'None') {
          const factionPool = data.allItems[targetFaction]?.[slot.type] || [];
          const match = factionPool.find(i => i.item === savedItem.name);
          if (match) newLoadoutState[slot.id] = match;
        }
      });
      setLoadout(newLoadoutState);
      setCurrentLoadoutName(l.name);
      setIsPanelOpen(false);
    };
    const deleteLoadout = id => {
      if (confirm("Permanently delete this loadout?")) {
        setSavedLoadouts(prev => {
          const updated = prev.filter(l => l.id !== id);
          localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
      }
    };
    const renameLoadout = id => {
      const loadout = savedLoadouts.find(l => l.id === id);
      if (!loadout) return;
      const newName = prompt("Enter new name:", loadout.name);
      if (newName && newName.trim()) {
        const trimmed = newName.trim();
        if (loadout.name === currentLoadoutName) {
          setCurrentLoadoutName(trimmed);
        }
        setSavedLoadouts(prev => {
          const updated = prev.map(l => l.id === id ? {
            ...l,
            name: trimmed
          } : l);
          localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
      }
    };
    const changeFaction = (id, newFaction) => {
      setSavedLoadouts(prev => {
        const updated = prev.map(l => l.id === id ? {
          ...l,
          faction: newFaction,
          factionIcon: `${newFaction === 'generic' ? 'super_earth' : newFaction}.png`
        } : l);
        localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    };
    const reorderLoadout = (fromIndex, toIndex) => {
      if (fromIndex === null || toIndex === null || fromIndex === toIndex) return;
      setSavedLoadouts(prev => {
        const newArray = [...prev];
        const [movedItem] = newArray.splice(fromIndex, 1);
        newArray.splice(toIndex, 0, movedItem);
        const reordered = newArray.map((item, index) => ({
          ...item,
          order: index
        }));
        localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(reordered));
        return reordered;
      });
    };

    // Overwrite a saved loadout's items in place (used by the outdated-item fix menu).
    const applyLoadoutFix = (id, fixedItems) => {
      setSavedLoadouts(prev => {
        const updated = prev.map(l => l.id === id ? {
          ...l,
          items: fixedItems
        } : l);
        localStorage.setItem(window.LOCAL_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });
    };
    return {
      savedLoadouts,
      saveCurrentLoadout,
      updateLoadout,
      loadLoadout,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      applyLoadoutFix
    };
  };
  window.LoadoutPanel = ({
    isOpen,
    onClose,
    savedLoadouts,
    onSelect,
    onDelete,
    onSave,
    onUpdate = () => console.warn("onUpdate prop missing in parent component"),
    onRename,
    changeFaction,
    onReorder,
    warbondData,
    slotDefs = [],
    itemPools = {},
    onApplyFix
  }) => {
    const factions = ['generic', 'bugs', 'bots', 'squids'];
    // Global set of current item names. A saved item not in here was renamed/removed by an update,
    // so any loadout containing it is flagged outdated and blocked from loading.
    const validItemSet = React.useMemo(() => {
      const set = new Set();
      Object.values(warbondData || {}).forEach(arr => (arr || []).forEach(it => {
        if (it && it.item) set.add(String(it.item).toUpperCase());
      }));
      return set;
    }, [warbondData]);
    const [outdatedTip, setOutdatedTip] = React.useState(null); // { items, x, y } for the hover tooltip
    const [fixState, setFixState] = React.useState(null); // { id } — loadout currently being fixed
    const [activeSlot, setActiveSlot] = React.useState(null); // slot index in the item-picker step, or null
    const [fixSearch, setFixSearch] = React.useState('');
    const outdatedOf = l => validItemSet.size > 0 && l ? (l.items || []).map((it, idx) => ({
      idx,
      it
    })).filter(({
      it
    }) => it && it.name && it.name !== 'None' && !validItemSet.has(String(it.name).toUpperCase())) : [];
    const slotTypeOf = idx => String((slotDefs[idx] || {}).type || '').toLowerCase();
    const openFix = l => {
      setOutdatedTip(null);
      setActiveSlot(null);
      setFixSearch('');
      setFixState({
        id: l.id
      });
    };
    const chooseItem = (loadoutId, idx, opt) => {
      const l = savedLoadouts.find(x => x.id === loadoutId);
      if (!l) return;
      const fixedItems = (l.items || []).map((it, i) => i === idx ? {
        name: opt.item,
        icon: opt.icon
      } : it);
      if (onApplyFix) onApplyFix(loadoutId, fixedItems); // auto-saves; validation re-runs on re-render
      setActiveSlot(null);
      setFixSearch('');
    };
    const [factionPicker, setFactionPicker] = React.useState({
      id: null,
      anchor: null
    });
    const dragSourceIndex = React.useRef(null);
    const dragTargetIndex = React.useRef(null);
    const [highlightIndex, setHighlightIndex] = React.useState(null);
    const [isDragging, setIsDragging] = React.useState(null);
    const handleFactionIconClick = (e, id) => {
      e.stopPropagation();
      const rect = e.currentTarget.getBoundingClientRect();
      setFactionPicker({
        id,
        anchor: rect
      });
    };
    React.useEffect(() => {
      const closePicker = () => setFactionPicker({
        id: null,
        anchor: null
      });
      window.addEventListener('click', closePicker);
      return () => window.removeEventListener('click', closePicker);
    }, []);

    // --- DRAG HANDLERS ---
    const handleDragStart = (e, index) => {
      dragSourceIndex.current = index;
      setIsDragging(index);
      e.dataTransfer.setData('text/plain', String(index));
      e.dataTransfer.effectAllowed = 'move';
      setTimeout(() => {
        if (e.target?.classList) e.target.classList.add('drag-active');
      }, 0);
    };
    const handleDragOver = (e, index) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragSourceIndex.current === null) return;
      const sourceFaction = savedLoadouts[dragSourceIndex.current]?.faction || 'generic';
      const targetFaction = savedLoadouts[index]?.faction || 'generic';
      if (sourceFaction === targetFaction) {
        dragTargetIndex.current = index;
        if (highlightIndex !== index) setHighlightIndex(index);
      } else {
        dragTargetIndex.current = null;
        if (highlightIndex !== null) setHighlightIndex(null);
      }
    };
    const handleDrop = e => {
      e.preventDefault();
      if (dragSourceIndex.current !== null && dragTargetIndex.current !== null) {
        onReorder(dragSourceIndex.current, dragTargetIndex.current);
      }
      cleanupDrag();
    };
    const handleDragEnd = e => {
      cleanupDrag();
      if (e.target?.classList) e.target.classList.remove('drag-active');
    };
    const cleanupDrag = () => {
      dragSourceIndex.current = null;
      dragTargetIndex.current = null;
      setHighlightIndex(null);
      setIsDragging(null);
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      id: "loadouts-backdrop",
      className: `fixed inset-0 bg-black/80 z-[1900] transition-opacity duration-300 ${isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`,
      onClick: onClose
    }), /*#__PURE__*/React.createElement("div", {
      id: "loadouts-panel-react",
      className: `fixed top-0 left-0 h-full w-full md:w-[700px] border-r-2 border-yellow-500 shadow-2xl flex flex-col z-[2000] transition-transform duration-300 bg-[#050505] ${isOpen ? 'translate-x-0' : '-translate-x-full'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center p-4 border-b border-gray-800 bg-black"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-2xl font-normal text-yellow-400 uppercase tracking-tighter"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-save mr-3"
    }), "Loadouts"), /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: "text-gray-400 hover:text-white text-3xl font-normal"
    }, "\xD7")), /*#__PURE__*/React.createElement("div", {
      className: "p-4 bg-black"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: onSave,
      className: "bg-yellow-500 hover:bg-yellow-600 text-black h-12 w-full font-normal uppercase tracking-widest rounded shadow-lg shadow-yellow-500/20 active:scale-95 transition-all"
    }, "Save New Loadout")), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto p-4 space-y-6 pb-24 thin-scrollbar"
    }, factions.map(fKey => {
      const indexedLoadouts = savedLoadouts.map((l, i) => ({
        ...l,
        globalIndex: i
      }));
      const filtered = indexedLoadouts.filter(l => (l.faction || 'generic').toLowerCase() === fKey);
      if (filtered.length === 0) return null;
      return /*#__PURE__*/React.createElement("div", {
        key: fKey,
        className: "space-y-1.5"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-[10px] font-normal text-gray-500 border-b border-gray-800/50 pb-1 uppercase tracking-[0.2em]"
      }, fKey), filtered.map(l => {
        const isTarget = highlightIndex === l.globalIndex;
        const isBeingDragged = isDragging === l.globalIndex;
        const isMobileView = window.innerWidth < 768;
        const outdatedSlots = validItemSet.size > 0 ? (l.items || []).map((it, idx) => ({
          idx,
          it
        })).filter(({
          it
        }) => it && it.name && it.name !== 'None' && !validItemSet.has(String(it.name).toUpperCase())) : [];
        const isInvalid = outdatedSlots.length > 0;
        const invalidItems = outdatedSlots.map(o => o.it);
        const isFixing = fixState && fixState.id === l.id;
        return /*#__PURE__*/React.createElement("div", {
          key: l.id,
          draggable: "true",
          onDragStart: e => handleDragStart(e, l.globalIndex),
          onDragOver: e => handleDragOver(e, l.globalIndex),
          onDrop: handleDrop,
          onDragEnd: handleDragEnd,
          className: `loadout-item bg-black rounded border transition-all group relative overflow-hidden ${isInvalid ? 'border-red-700/70 cursor-pointer' : `cursor-pointer ${isTarget ? 'border-yellow-500 scale-[1.01]' : 'border-gray-800 hover:border-gray-600'}`} ${isBeingDragged ? 'opacity-10' : 'opacity-100'}`,
          onClick: () => {
            if (isDragging) return;
            if (isInvalid) {
              openFix(l);
            } else {
              onSelect(l);
            }
          },
          onMouseEnter: isInvalid && !isFixing ? e => {
            if (isDragging) return;
            const r = e.currentTarget.getBoundingClientRect();
            setOutdatedTip({
              items: invalidItems,
              x: Math.max(8, r.left - 248),
              y: Math.min(Math.max(8, r.top), window.innerHeight - 240)
            });
          } : undefined,
          onMouseLeave: isInvalid ? () => setOutdatedTip(null) : undefined
        }, isInvalid && /*#__PURE__*/React.createElement("div", {
          className: "absolute inset-0 pointer-events-none z-[6] rounded",
          style: {
            backgroundImage: 'repeating-linear-gradient(45deg, rgba(220,38,38,0.16) 0, rgba(220,38,38,0.16) 7px, transparent 7px, transparent 14px)'
          }
        }), isMobileView ?
        /*#__PURE__*/
        /* MOBILE: stacked layout */
        React.createElement("div", {
          className: "flex flex-col gap-1.5 p-2.5"
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-2"
        }, /*#__PURE__*/React.createElement("div", {
          onClick: e => handleFactionIconClick(e, l.id),
          className: "h-7 w-7 shrink-0 hover:scale-110 transition-transform pointer-events-auto cursor-pointer flex items-center justify-center",
          title: "Change Faction"
        }, /*#__PURE__*/React.createElement("img", {
          src: `../common/icons/${l.factionIcon || 'super_earth.png'}`,
          className: "h-full w-full object-contain"
        })), /*#__PURE__*/React.createElement("span", {
          className: "flex-grow text-[13px] leading-snug text-gray-200 relative z-10",
          style: {
            fontFamily: '"Inter", sans-serif'
          }
        }, isInvalid && /*#__PURE__*/React.createElement("i", {
          className: "fas fa-triangle-exclamation text-red-500 mr-1.5 text-[11px]"
        }), l.name), /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-0.5 shrink-0 pointer-events-auto relative z-10"
        }, /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onUpdate(l.id);
          },
          className: "text-emerald-600 hover:text-emerald-300 p-1",
          title: "Update"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-sync-alt text-[10px]"
        })), /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onRename(l.id);
          },
          className: "text-gray-600 hover:text-white p-1",
          title: "Rename"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-pencil-alt text-[10px]"
        })), /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onDelete(l.id);
          },
          className: "text-red-900 hover:text-red-500 p-1",
          title: "Delete"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-times text-sm"
        })))), /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-0.5 pointer-events-none"
        }, l.items.map((item, idx) => /*#__PURE__*/React.createElement("div", {
          key: idx,
          className: "relative",
          style: {
            display: 'inline-flex',
            flexShrink: 0
          }
        }, /*#__PURE__*/React.createElement("img", {
          src: `../common/icons/${item.icon}`,
          className: "h-8 w-8 object-contain"
        }), window.ArmourClassDots && window.ArmourClassDots({
          name: item.name,
          size: 6,
          inset: 0
        }))))) :
        /*#__PURE__*/
        /* DESKTOP: single compact row */
        React.createElement("div", {
          className: "flex items-center gap-2 px-2 py-1.5"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-grip-vertical text-gray-700 text-[10px] shrink-0 pointer-events-none"
        }), /*#__PURE__*/React.createElement("div", {
          onClick: e => handleFactionIconClick(e, l.id),
          className: "h-9 w-9 shrink-0 hover:scale-110 transition-transform pointer-events-auto cursor-pointer flex items-center justify-center",
          title: "Change Faction"
        }, /*#__PURE__*/React.createElement("img", {
          src: `../common/icons/${l.factionIcon || 'super_earth.png'}`,
          className: "h-full w-full object-contain"
        })), /*#__PURE__*/React.createElement("span", {
          className: "w-32 shrink-0 text-[13px] leading-snug text-gray-200 pointer-events-none break-words relative z-10",
          style: {
            fontFamily: '"Inter", sans-serif'
          }
        }, isInvalid && /*#__PURE__*/React.createElement("i", {
          className: "fas fa-triangle-exclamation text-red-500 mr-1.5 text-[11px]"
        }), l.name), /*#__PURE__*/React.createElement("div", {
          className: "flex-grow flex items-center gap-0.5 pointer-events-none"
        }, l.items.map((item, idx) => /*#__PURE__*/React.createElement("div", {
          key: idx,
          className: "relative",
          style: {
            display: 'inline-flex',
            flexShrink: 0
          }
        }, /*#__PURE__*/React.createElement("img", {
          src: `../common/icons/${item.icon}`,
          className: "h-9 w-9 object-contain"
        }), window.ArmourClassDots && window.ArmourClassDots({
          name: item.name,
          size: 6,
          inset: 0
        })))), /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto ml-2 relative z-10"
        }, /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onUpdate(l.id);
          },
          className: "text-emerald-600 hover:text-emerald-300 p-1.5",
          title: "Update"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-sync-alt text-[10px]"
        })), /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onRename(l.id);
          },
          className: "text-gray-500 hover:text-white p-1.5",
          title: "Rename"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-pencil-alt text-[10px]"
        })), /*#__PURE__*/React.createElement("button", {
          onClick: e => {
            e.stopPropagation();
            onDelete(l.id);
          },
          className: "text-red-900 hover:text-red-500 p-1.5",
          title: "Delete"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fas fa-times text-sm"
        })))));
      }));
    }))), factionPicker.id && /*#__PURE__*/React.createElement(FactionPortal, {
      anchorRect: factionPicker.anchor
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col bg-black/70 backdrop-blur-md w-48 border border-gray-600 rounded-lg shadow-2xl overflow-hidden"
    }, factions.map(f => /*#__PURE__*/React.createElement("div", {
      key: f,
      onClick: e => {
        e.stopPropagation();
        changeFaction(factionPicker.id, f);
        setFactionPicker({
          id: null,
          anchor: null
        });
      },
      className: "custom-select-option flex items-center p-2 hover:bg-white/10 cursor-pointer border-b border-gray-700/50 last:border-0 transition-colors"
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${f === 'generic' ? 'super_earth' : f}.png`,
      className: "h-5 w-5 mr-3 object-contain"
    }), /*#__PURE__*/React.createElement("span", {
      className: "uppercase text-xs font-normal text-white tracking-widest"
    }, f))))), fixState && (() => {
      const fl = savedLoadouts.find(l => l.id === fixState.id);
      if (!fl) return null;
      const remaining = outdatedOf(fl);
      const pool = activeSlot !== null ? (itemPools[slotTypeOf(activeSlot)] || []).filter(o => (o.item || '').toLowerCase().includes(fixSearch.toLowerCase())) : [];
      return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
        onClick: () => setFixState(null),
        style: {
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 2147483647,
          background: 'rgba(0,0,0,0.82)',
          WebkitBackdropFilter: 'blur(4px)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px',
          boxSizing: 'border-box'
        }
      }, /*#__PURE__*/React.createElement("style", null, `.lmfx-slot:hover{border-color:#dc2626 !important;background:rgba(69,10,10,0.25) !important;} .lmfx-item:hover{background:#1a1a1a !important;} .lmfx-x:hover{color:#fff !important;} .lmfx-search:focus{border-color:#ca8a04 !important;} .lmfx-back:hover{color:#fff !important;} .lmfx-done:hover{background:#10b981 !important;}`), /*#__PURE__*/React.createElement("div", {
        onClick: e => e.stopPropagation(),
        style: {
          width: '100%',
          maxWidth: '440px',
          maxHeight: '80vh',
          background: '#0a0a0a',
          border: '1px solid rgba(153,27,27,0.55)',
          borderRadius: '12px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.75)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderBottom: '1px solid #1f2937',
          background: 'rgba(69,10,10,0.3)',
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-wrench",
        style: {
          color: '#f87171'
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '13px',
          fontWeight: 900,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: '#fff'
        }
      }, "Fix Loadout"), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '11px',
          color: '#6b7280',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap'
        }
      }, "\u2014 ", fl.name)), /*#__PURE__*/React.createElement("button", {
        className: "lmfx-x",
        onClick: () => setFixState(null),
        style: {
          color: '#6b7280',
          fontSize: '18px',
          flexShrink: 0,
          marginLeft: '8px',
          background: 'none',
          border: 'none',
          cursor: 'pointer'
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-times"
      }))), activeSlot === null ? /*#__PURE__*/React.createElement("div", {
        style: {
          padding: '16px',
          overflowY: 'auto'
        }
      }, remaining.length === 0 ? /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '24px 0',
          color: '#34d399'
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-circle-check",
        style: {
          fontSize: '28px',
          marginBottom: '10px'
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '13px',
          fontWeight: 900,
          textTransform: 'uppercase',
          letterSpacing: '0.08em'
        }
      }, "Loadout is valid"), /*#__PURE__*/React.createElement("button", {
        className: "lmfx-done",
        onClick: () => setFixState(null),
        style: {
          marginTop: '14px',
          padding: '0 22px',
          height: '34px',
          background: '#059669',
          color: '#000',
          fontSize: '11px',
          fontWeight: 900,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          borderRadius: '6px',
          border: 'none',
          cursor: 'pointer'
        }
      }, "Done")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("p", {
        style: {
          fontSize: '11px',
          color: '#9ca3af',
          marginBottom: '10px',
          textTransform: 'uppercase',
          letterSpacing: '0.08em'
        }
      }, "Select an item to replace \xB7 ", remaining.length, " remaining"), /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }
      }, remaining.map(({
        idx,
        it
      }) => /*#__PURE__*/React.createElement("button", {
        key: idx,
        className: "lmfx-slot",
        onClick: () => {
          setFixSearch('');
          setActiveSlot(idx);
        },
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '11px',
          background: '#000',
          border: '1px solid rgba(127,29,29,0.4)',
          borderRadius: '6px',
          textAlign: 'left',
          cursor: 'pointer',
          transition: 'all 0.1s'
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '9px',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: '#6b7280'
        }
      }, slotTypeOf(idx) || 'slot'), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '12px',
          color: '#f87171',
          fontWeight: 'bold',
          textDecoration: 'line-through'
        }
      }, it.name)), /*#__PURE__*/React.createElement("i", {
        className: "fas fa-chevron-right",
        style: {
          color: '#4b5563',
          marginLeft: 'auto',
          fontSize: '12px',
          flexShrink: 0
        }
      })))))) : /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          flexDirection: 'column',
          flexGrow: 1,
          overflow: 'hidden',
          minHeight: 0
        }
      }, /*#__PURE__*/React.createElement("div", {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          padding: '8px 16px',
          borderBottom: '1px solid #1f2937',
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement("button", {
        className: "lmfx-back",
        onClick: () => setActiveSlot(null),
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          color: '#9ca3af',
          fontSize: '11px',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          background: 'none',
          border: 'none',
          cursor: 'pointer'
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-arrow-left"
      }), " Back"), /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: '11px',
          color: '#6b7280',
          textTransform: 'uppercase',
          letterSpacing: '0.08em'
        }
      }, "Choose ", slotTypeOf(activeSlot))), /*#__PURE__*/React.createElement("div", {
        style: {
          padding: '12px',
          borderBottom: '1px solid #1f2937',
          flexShrink: 0
        }
      }, /*#__PURE__*/React.createElement("input", {
        className: "lmfx-search",
        autoFocus: true,
        value: fixSearch,
        onChange: e => setFixSearch(e.target.value),
        placeholder: "Type to search...",
        style: {
          width: '100%',
          background: '#000',
          border: '1px solid #333',
          borderRadius: '4px',
          padding: '8px 12px',
          fontSize: '14px',
          color: '#fff',
          outline: 'none'
        }
      })), /*#__PURE__*/React.createElement("div", {
        style: {
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          alignContent: 'start'
        }
      }, pool.length > 0 ? pool.map((opt, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "lmfx-item",
        onClick: () => chooseItem(fl.id, activeSlot, opt),
        style: {
          padding: '6px 8px',
          fontSize: '13px',
          color: '#fff',
          background: '#000',
          cursor: 'pointer',
          borderBottom: '1px solid #111',
          borderRight: '1px solid #111',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          textTransform: 'capitalize'
        }
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${opt.icon}`,
        alt: "",
        onError: e => {
          e.currentTarget.style.display = 'none';
        },
        style: {
          width: '38px',
          height: '38px',
          objectFit: 'contain',
          flexShrink: 0
        }
      }), /*#__PURE__*/React.createElement("span", {
        style: {
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          lineHeight: 1.2,
          pointerEvents: 'none'
        }
      }, opt.item))) : /*#__PURE__*/React.createElement("div", {
        style: {
          gridColumn: '1 / -1',
          padding: '24px',
          textAlign: 'center',
          color: '#6b7280',
          fontStyle: 'italic',
          letterSpacing: '0.1em'
        }
      }, "No matching equipment"))))), document.body);
    })(), outdatedTip && /*#__PURE__*/React.createElement("div", {
      className: "fixed z-[9999] pointer-events-none",
      style: {
        left: outdatedTip.x,
        top: outdatedTip.y
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-60 bg-[#0a0a0a] border border-red-800/60 rounded-lg shadow-2xl shadow-black/70 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 px-3 py-2 bg-red-950/40 border-b border-red-900/50"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-triangle-exclamation text-red-500"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-widest text-red-400"
    }, "Outdated Loadout")), /*#__PURE__*/React.createElement("div", {
      className: "p-3"
    }, /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] text-gray-400 leading-snug mb-2.5"
    }, "These items have old names or are from a previous version of the site. ", /*#__PURE__*/React.createElement("span", {
      className: "text-yellow-400 font-bold"
    }, "Click the loadout to replace them.")), /*#__PURE__*/React.createElement("div", {
      className: "space-y-1.5"
    }, outdatedTip.items.map((it, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${it.icon}`,
      onError: e => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = '../common/icons/empty.png';
      },
      className: "w-6 h-6 object-contain shrink-0 opacity-80"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-red-300 font-medium truncate"
    }, it.name))))))));
  };
}

/* ── share_manager.jsx ─────────────────────────────────────────────── */
{
  // Positional order for array-based encoding
  const SLOT_ORDER = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'];
  const useShareManager = () => {
    const toUrlSafeB64 = str => {
      return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };
    const fromUrlSafeB64 = base64 => {
      let b64 = base64.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      return atob(b64);
    };
    const generateShareLink = (loadout, faction, enemyCase, FACTIONS) => {
      const payload = [FACTIONS.indexOf(faction), enemyCase, ...SLOT_ORDER.map(slotId => loadout[slotId]?.item || null)];
      try {
        const json = JSON.stringify(payload);
        const encoded = toUrlSafeB64(json);
        return `${window.location.origin}${window.location.pathname}?v=${encoded}`;
      } catch (e) {
        console.error("Share generation failed", e);
        return null;
      }
    };
    const parseShareUrl = (data, FACTIONS, SLOT_DEFS) => {
      const params = new URLSearchParams(window.location.search);
      const vParam = params.get('v');
      if (!vParam) return null;
      try {
        const json = fromUrlSafeB64(vParam);
        const payload = JSON.parse(json);
        if (!Array.isArray(payload)) return null;
        const fIndex = payload[0];
        const restoredFaction = FACTIONS[fIndex] || 'bugs';

        // Directly use the string saved in the payload (avoids validation against missing lists)
        const restoredCase = typeof payload[1] === 'string' ? payload[1] : null;

        // Initialize all slots to null first, so they stay empty if they aren't in the URL
        const restoredLoadout = {};
        SLOT_ORDER.forEach(slot => restoredLoadout[slot] = null);
        SLOT_ORDER.forEach((slotId, index) => {
          const identifier = payload[index + 2];
          if (!identifier) return;
          const slotDef = SLOT_DEFS.find(s => s.id === slotId);
          if (!slotDef) return;
          const items = data.allItems[restoredFaction]?.[slotDef.type] || [];
          // Match by item name first (most reliable), fallback to loose ID comparison
          const itemObj = items.find(i => i.item === identifier) || items.find(i => String(i.id) === String(identifier));
          if (itemObj) restoredLoadout[slotId] = itemObj;
        });
        return {
          faction: restoredFaction,
          enemyCase: restoredCase,
          loadout: restoredLoadout
        };
      } catch (e) {
        console.error("Failed to parse compact link:", e);
        return null;
      }
    };
    return {
      generateShareLink,
      parseShareUrl
    };
  };
  window.useShareManager = useShareManager;
}

/* ── info.jsx ──────────────────────────────────────────────────────── */
{
  const DraggableInfoBox = ({
    id,
    initialX,
    initialY,
    targetId,
    children,
    updateLine
  }) => {
    const [pos, setPos] = React.useState({
      x: initialX,
      y: initialY
    });
    const [isDragging, setIsDragging] = React.useState(false);
    const dragRef = React.useRef({
      startX: 0,
      startY: 0,
      initialPosX: 0,
      initialPosY: 0
    });
    const boxRef = React.useRef(null);
    const handleMouseDown = e => {
      setIsDragging(true);
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialPosX: pos.x,
        initialPosY: pos.y
      };
    };
    React.useEffect(() => {
      const handleMouseMove = e => {
        if (!isDragging) return;
        const newX = dragRef.current.initialPosX + (e.clientX - dragRef.current.startX);
        const newY = dragRef.current.initialPosY + (e.clientY - dragRef.current.startY);
        setPos({
          x: newX,
          y: newY
        });
      };
      const handleMouseUp = () => setIsDragging(false);
      if (isDragging) {
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
      }
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }, [isDragging]);

    // 60FPS Hardware-accelerated polling loop to guarantee lines never disconnect
    React.useEffect(() => {
      let animationFrameId;
      const trackLine = () => {
        if (updateLine && boxRef.current) {
          updateLine(id, boxRef.current, targetId);
        }
        animationFrameId = requestAnimationFrame(trackLine);
      };
      trackLine();
      return () => cancelAnimationFrame(animationFrameId);
    }, [updateLine, id, targetId]);
    return /*#__PURE__*/React.createElement("div", {
      ref: boxRef,
      style: {
        left: pos.x,
        top: pos.y
      },
      className: `fixed w-[280px] bg-black/60 border border-yellow-500/50 rounded shadow-[0_0_20px_rgba(234,179,8,0.15)] z-[6002] text-white text-xs font-sans ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`,
      onMouseDown: handleMouseDown
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-4 select-none"
    }, children));
  };
  const InfoOverlay = ({
    isOpen,
    onClose
  }) => {
    const [lines, setLines] = React.useState({});
    const updateLine = React.useCallback((boxId, boxElement, targetId) => {
      const targetElement = document.getElementById(targetId);
      if (!targetElement || !boxElement) return;
      const boxRect = boxElement.getBoundingClientRect();
      const targetRect = targetElement.getBoundingClientRect();

      // 1. Get centers
      const boxCx = boxRect.left + boxRect.width / 2;
      const boxCy = boxRect.top + boxRect.height / 2;
      const targetCx = targetRect.left + targetRect.width / 2;
      const targetCy = targetRect.top + targetRect.height / 2;

      // 2. Vector distance from Box to Target
      const dx = targetCx - boxCx;
      const dy = targetCy - boxCy;

      // 3. Find intersection with box perimeter (so the line stops exactly at the edge)
      const absDx = Math.max(Math.abs(dx), 0.001);
      const absDy = Math.max(Math.abs(dy), 0.001);
      const fx = boxRect.width / 2 / absDx;
      const fy = boxRect.height / 2 / absDy;
      const f = Math.min(fx, fy); // Scale factor to hit the edge

      // 4. Calculate final attachment point (clamp f to 1 so it doesn't overshoot if elements overlap)
      const clampedF = Math.min(f, 1);
      const x1 = boxCx + dx * clampedF;
      const y1 = boxCy + dy * clampedF;
      setLines(prev => {
        const current = prev[boxId];
        // Performance Optimization: Only trigger a React re-render if the line moved visibly (> 0.5px)
        if (current && Math.abs(current.x1 - x1) < 0.5 && Math.abs(current.y1 - y1) < 0.5 && Math.abs(current.x2 - targetCx) < 0.5 && Math.abs(current.y2 - targetCy) < 0.5) {
          return prev;
        }
        return {
          ...prev,
          [boxId]: {
            x1,
            y1,
            x2: targetCx,
            y2: targetCy
          }
        };
      });
    }, []);
    if (!isOpen) return null;

    // Use a safe fallback for window.innerWidth to handle edge cases gracefully
    const safeWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[6000]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 bg-black/40 cursor-pointer animate-in fade-in duration-300",
      onClick: onClose,
      title: "Click anywhere to close help overlay"
    }), /*#__PURE__*/React.createElement("svg", {
      className: "absolute inset-0 w-full h-full pointer-events-none z-[6001] animate-in fade-in duration-300"
    }, Object.values(lines).map((line, i) => /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("line", {
      x1: line.x1,
      y1: line.y1,
      x2: line.x2,
      y2: line.y2,
      stroke: "#eab308",
      strokeWidth: "1.5",
      strokeOpacity: "0.8"
    }), /*#__PURE__*/React.createElement("circle", {
      cx: line.x2,
      cy: line.y2,
      r: "3",
      stroke: "#eab308",
      strokeWidth: "1.5",
      fill: "transparent"
    })))), /*#__PURE__*/React.createElement("div", {
      className: "animate-in fade-in zoom-in-95 duration-300 delay-100 fill-mode-both"
    }, /*#__PURE__*/React.createElement(DraggableInfoBox, {
      id: "info-action-buttons",
      initialX: 270,
      initialY: 20,
      targetId: "container-action-buttons",
      updateLine: updateLine
    }, /*#__PURE__*/React.createElement("strong", {
      className: "text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]"
    }, "Toolbar Actions"), /*#__PURE__*/React.createElement("p", {
      className: "leading-relaxed"
    }, "Configure randomiser parameters, randomly generate loadouts, or generate a shareable URL to send this exact loadout to others.")), /*#__PURE__*/React.createElement(DraggableInfoBox, {
      id: "info-loadout-manager",
      initialX: 270,
      initialY: 150,
      targetId: "btn-loadout-manager",
      updateLine: updateLine
    }, /*#__PURE__*/React.createElement("strong", {
      className: "text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]"
    }, "Loadout Manager"), /*#__PURE__*/React.createElement("p", {
      className: "leading-relaxed"
    }, "Save loadouts here. Click and hold then drag loadouts in the list to rearrange them. Click the faction icon to change faction.")), /*#__PURE__*/React.createElement(DraggableInfoBox, {
      id: "info-conditions",
      initialX: safeWidth - 520,
      initialY: 80,
      targetId: "container-conditions",
      updateLine: updateLine
    }, /*#__PURE__*/React.createElement("strong", {
      className: "text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]"
    }, "Active Conditions"), /*#__PURE__*/React.createElement("p", {
      className: "leading-relaxed"
    }, "Displays passive boosts, environmental factors, or synergies currently modifying your item stats (like Peak Physique increasing handling).")), /*#__PURE__*/React.createElement(DraggableInfoBox, {
      id: "info-warnings",
      initialX: safeWidth - 520,
      initialY: 350,
      targetId: "container-warnings",
      updateLine: updateLine
    }, /*#__PURE__*/React.createElement("strong", {
      className: "text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]"
    }, "Active Warnings"), /*#__PURE__*/React.createElement("p", {
      className: "leading-relaxed"
    }, "Flags critical weaknesses in your loadout, such as missing anti-heavy damage, overlapping roles, or lacking crowd control."))));
  };
  window.InfoOverlay = InfoOverlay;
}

/* ── prism.jsx ─────────────────────────────────────────────────────── */
{
  const PrismView = ({
    face1,
    face2,
    face3
  }) => {
    const prismContainerRef = React.useRef(null);

    // 3D Prism State
    const [faceIndex, setFaceIndex] = React.useState(0);
    const [prismDepth, setPrismDepth] = React.useState(200);

    // UI states to drive the animation
    const [isDragging, setIsDragging] = React.useState(false);
    const [dragStartX, setDragStartX] = React.useState(0);
    const [dragCurrentX, setDragCurrentX] = React.useState(0);

    // Refs for internal logic to avoid stale closures during high-frequency drag
    const dragStartXRef = React.useRef(0);
    const dragCurrentXRef = React.useRef(0);

    // PRISM RESIZE OBSERVER & DEPTH CALCULATION
    React.useLayoutEffect(() => {
      const el = prismContainerRef.current;
      if (!el) return;
      const updateDepth = () => {
        const rect = el.getBoundingClientRect();
        const w = rect.width;
        // Precise mathematical depth for equilateral triangular geometry
        const depth = w / (2 * Math.sqrt(3));
        setPrismDepth(depth);
      };
      const observer = new ResizeObserver(updateDepth);
      observer.observe(el);
      updateDepth();
      return () => observer.disconnect();
    }, []);

    // Manual navigation helper
    const rotateRight = () => setFaceIndex(prev => prev + 1);

    // --- INTERACTION LOGIC ---
    const handleStart = clientX => {
      setIsDragging(true);
      dragStartXRef.current = clientX;
      dragCurrentXRef.current = clientX;
      setDragStartX(clientX);
      setDragCurrentX(clientX);
    };
    const handleMove = clientX => {
      if (!isDragging) return;
      dragCurrentXRef.current = clientX;
      setDragCurrentX(clientX);
    };
    const handleEnd = () => {
      if (!isDragging) return;
      const diff = dragCurrentXRef.current - dragStartXRef.current;
      const threshold = window.innerWidth < 768 ? 80 : 150;
      if (Math.abs(diff) >= threshold) {
        if (diff > 0) {
          setFaceIndex(prev => prev - 1);
        } else {
          setFaceIndex(prev => prev + 1);
        }
      }
      setIsDragging(false);
      setDragStartX(0);
      setDragCurrentX(0);
      dragStartXRef.current = 0;
      dragCurrentXRef.current = 0;
    };
    const onMouseDown = e => {
      if (e.button === 0) {
        // Check if clicking the button before starting drag
        if (e.target.closest('button')) return;
        handleStart(e.clientX);
      }
    };
    const onTouchStart = e => {
      if (e.target.closest('button')) return;
      handleStart(e.touches[0].clientX);
    };
    const onTouchMove = e => handleMove(e.touches[0].clientX);
    React.useEffect(() => {
      const onMouseMove = e => handleMove(e.clientX);
      const onMouseUp = () => handleEnd();
      if (isDragging) {
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
      }
      return () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };
    }, [isDragging]);
    const width = prismContainerRef.current ? prismContainerRef.current.clientWidth : 1;
    const dragOffsetDeg = isDragging ? (dragCurrentX - dragStartX) / width * 160 : 0;
    const currentRotation = faceIndex * -120 + dragOffsetDeg;

    // Determine which face is currently "front-facing"
    const activeFace = (faceIndex % 3 + 3) % 3;
    const faceStyle = (deg, faceId) => {
      const isActive = activeFace === faceId;
      return {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: '100%',
        transform: `rotateY(${deg}deg) translateZ(${prismDepth}px)`,
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
        transformStyle: 'flat',
        background: '#000',
        willChange: 'transform',
        pointerEvents: isActive ? 'auto' : 'none',
        zIndex: isActive ? 100 : 1
      };
    };
    return /*#__PURE__*/React.createElement("div", {
      ref: prismContainerRef,
      className: "perspective-container relative w-full h-full perspective-[2000px] overflow-hidden bg-black select-none",
      onMouseDown: onMouseDown,
      onTouchStart: onTouchStart,
      onTouchMove: onTouchMove,
      onTouchEnd: handleEnd
    }, /*#__PURE__*/React.createElement("style", null, `
                @media (max-width: 767px) {
                    .mobile-chart-scroll-container .grid,
                    .mobile-chart-scroll-container [class*="grid-cols-"] {
                        display: flex !important;
                        flex-direction: column !important;
                        gap: 8px !important;
                        padding-bottom: 120px !important;
                    }
                    .mobile-chart-scroll-container .grid > *,
                    .mobile-chart-scroll-container [class*="grid-cols-"] > * {
                        min-height: 300px !important;
                        width: 100% !important;
                        flex-shrink: 0 !important;
                    }
                    .mobile-chart-scroll-container {
                        overflow-y: auto !important;
                        -webkit-overflow-scrolling: touch;
                        pointer-events: auto !important;
                    }
                }
                .mobile-chart-scroll-container {
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                }
            `), /*#__PURE__*/React.createElement("div", {
      className: "prism-stage relative w-full h-full transform-gpu",
      style: {
        transform: `translateZ(${-prismDepth}px) rotateY(${currentRotation}deg)`,
        transition: isDragging ? 'none' : 'transform 0.65s cubic-bezier(0.15, 0.85, 0.35, 1)',
        transformStyle: 'preserve-3d',
        pointerEvents: 'none'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "prism-face pointer-events-auto",
      style: faceStyle(0, 0)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative overflow-hidden min-h-0 min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "mobile-chart-scroll-container custom-scrollbar"
    }, face1))), /*#__PURE__*/React.createElement("div", {
      className: "prism-face pointer-events-auto",
      style: faceStyle(120, 1)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative overflow-hidden min-h-0 min-w-0"
    }, face2)), /*#__PURE__*/React.createElement("div", {
      className: "prism-face pointer-events-auto",
      style: faceStyle(240, 2)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative overflow-hidden min-h-0 min-w-0"
    }, face3))), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5000] pointer-events-none flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: e => {
        e.stopPropagation();
        rotateRight();
      }
      // w-8 h-8 is 32px. bg-[#ffe710] is the requested yellow.
      // text-black for the icon. hover:bg-[#fff566] for the lighter yellow.
      ,
      className: "pointer-events-auto w-8 h-8 rounded-full bg-[#ffe710] text-black flex items-center justify-center transition-all duration-150 opacity-100 hover:bg-[#fff566] shadow-[0_0_15px_rgba(255,231,16,0.3)] active:scale-75 active:shadow-none"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-sync-alt text-xs"
    }))));
  };
  window.PrismView = PrismView;
}

/* ── demolition_chart.jsx ──────────────────────────────────────────── */
{
  window.DemolitionChart = ({
    loadout,
    dbData,
    faction
  }) => {
    const [hoveredSlot, setHoveredSlot] = React.useState(null);
    const currentFaction = (faction || 'bugs').toLowerCase();
    const INFINITE_DEMO = 99; // demolition >= this === indestructible-by-force sentinel

    // --- 1. Loadout items, each with ALL of its parts ---
    const findAllParts = itemNameUpper => {
      // Preferred: full per-item part list (keyed by UPPER item name).
      const grouped = dbData?.item_stats_parts;
      if (grouped && Array.isArray(grouped[itemNameUpper])) return grouped[itemNameUpper];
      // Fallback: flat array or first-row-per-item map (older payloads).
      const table = dbData?.item_stats;
      if (!table) return [];
      const rows = Array.isArray(table) ? table : Object.values(table);
      return rows.filter(r => (r.item || r.name || '').toUpperCase() === itemNameUpper);
    };
    const activeItems = Object.entries(loadout).map(([slotKey, baseItem]) => {
      if (!baseItem) return null;
      const itemName = (baseItem.item || '').toUpperCase();
      const partRows = findAllParts(itemName);

      // One bar per part that actually has a demolition value.
      let parts = partRows.map(r => {
        const v = parseFloat(r.demolition);
        const ir = parseFloat(r.inner_radius),
          or = parseFloat(r.outer_radius);
        const pname = r.item_part || r.item || baseItem.item;
        // A part delivers EXPLOSIVE demolition if it has a blast radius (or is named as an explosion).
        const explosive = ir > 0 || or > 0 || /explos|blast/i.test(pname);
        return {
          part: pname,
          demolition: isNaN(v) ? 0 : v,
          explosive
        };
      }).filter(p => p.demolition > 0);

      // Fallback to the loadout item's own demolition if item_stats had no demo parts.
      if (parts.length === 0) {
        const v = parseFloat(baseItem.demolition);
        if (!isNaN(v) && v > 0) parts = [{
          part: baseItem.item,
          demolition: v,
          explosive: baseItem.is_explosive == 1 || baseItem.is_explosive === true || baseItem.is_explosive === 'yes'
        }];
      }
      return {
        name: baseItem.item,
        icon: baseItem.icon || partRows[0] && partRows[0].icon || 'default.png',
        type: baseItem.type || partRows[0] && partRows[0].type || 'Asset',
        slot: slotKey,
        parts
      };
    }).filter(Boolean);

    // --- 2. Objectives for this faction, split into finite vs indestructible ---
    const factionObjectives = (dbData?.objectives || []).filter(o => (o.faction || '').toLowerCase() === currentFaction && parseFloat(o.demolition) > 0);
    const finiteObjectives = factionObjectives.filter(o => parseFloat(o.demolition) < INFINITE_DEMO);
    const infiniteObjectives = factionObjectives.filter(o => parseFloat(o.demolition) >= INFINITE_DEMO);
    const thresholdMap = {};
    finiteObjectives.forEach(o => {
      const val = parseFloat(o.demolition);
      (thresholdMap[val] = thresholdMap[val] || []).push(o);
    });
    const thresholds = Object.keys(thresholdMap).map(Number).sort((a, b) => a - b);

    // --- 3. Y scale (finite data only) drawn in tens ---
    const maxObjectiveDemo = thresholds.length ? Math.max(...thresholds) : 0;
    const allPartDemos = activeItems.flatMap(i => i.parts.map(p => p.demolition));
    const maxItemDemo = allPartDemos.length ? Math.max(...allPartDemos) : 0;
    const rawMax = Math.max(maxObjectiveDemo, maxItemDemo, 10);
    const maxY = Math.ceil((rawMax + 6) / 10) * 10; // headroom for value labels
    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);

    // Shared plot-area geometry (px). Grid, thresholds and bars all use this box.
    const PLOT = {
      top: 74,
      bottom: 44,
      left: 44,
      right: 16
    };
    const plotStyle = {
      top: PLOT.top + 'px',
      bottom: PLOT.bottom + 'px',
      left: PLOT.left + 'px',
      right: PLOT.right + 'px'
    };
    const hasHP = obj => obj.hp && String(obj.hp).trim() !== '' && String(obj.hp) !== '0';

    // --- TOOLTIPS ---
    const chartTooltipHtml = `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 320px !important; width: 320px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <i class="fas fa-bomb text-yellow-500 text-xl w-8 text-center drop-shadow-md"></i>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">Demolition</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">Structural Damage</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <p>Each bar is one PART of an item (e.g. a launcher's projectile and its explosion are separate bars) grouped over a single item icon. Bars are plotted against this faction's objective demolition thresholds.</p>
                <p>Standard demolition targets sit on the left (red); targets that also have an HP value on the right (blue). Structures immune to demolition force are shown in the <span class="text-purple-400">Damage-Only (∞)</span> band at the top &mdash; destroy them with damage, not demolition.</p>
                <div class="border-t border-gray-800 pt-3 mt-1">
                    <span class="text-yellow-500/80 uppercase tracking-widest text-[9px] block mb-2 font-bold">${currentFaction} Objectives</span>
                    <div class="space-y-1">
                        ${thresholds.map(t => `
                            <div class="flex items-center gap-2 mb-1 bg-black/40 p-1.5 rounded border border-white/5">
                                <span class="font-sans font-bold text-red-400 text-[12px] w-6 text-right shrink-0">${t}</span>
                                <div class="flex gap-1 shrink-0 border-l border-white/10 pl-2">
                                    ${thresholdMap[t].map(o => `<img src="../common/icons/${o.icon}" class="w-4 h-4 object-contain" />`).join('')}
                                </div>
                                <span class="text-gray-400 text-[9px] uppercase tracking-wider ml-1">${thresholdMap[t].map(o => o.objective.replace(/_/g, ' ')).join(', ')}</span>
                            </div>
                        `).join('') || '<div class="text-gray-600 italic text-[10px] py-1">No objectives recorded.</div>'}
                        ${infiniteObjectives.length ? `
                            <div class="flex items-center gap-2 mb-1 bg-black/40 p-1.5 rounded border border-purple-500/20">
                                <span class="font-sans font-bold text-purple-400 text-[12px] w-6 text-right shrink-0">∞</span>
                                <div class="flex gap-1 shrink-0 border-l border-white/10 pl-2">
                                    ${infiniteObjectives.map(o => `<img src="../common/icons/${o.icon}" class="w-4 h-4 object-contain" />`).join('')}
                                </div>
                                <span class="text-gray-400 text-[9px] uppercase tracking-wider ml-1">damage only</span>
                            </div>` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;

    // A structure flagged demo_expl can only be brought down by an explosive part.
    const needsExplosive = o => o && (o.demo_expl == 1 || o.demo_expl === true || o.demo_expl === 'yes' || o.demo_expl === '1');
    const destroyableList = part => {
      const demo = part.demolition;
      const list = finiteObjectives.filter(o => parseFloat(o.demolition) <= demo && (!needsExplosive(o) || part.explosive));
      if (!list.length) return '<span class="text-[10px] text-red-500/80 italic py-1 block">No structural damage capability.</span>';
      return list.map(o => `
            <div class="bg-white/5 border border-white/10 rounded px-1.5 py-1 text-[9px] uppercase tracking-wider flex items-center gap-1.5 text-gray-300 shadow-sm">
                <img src="../common/icons/${o.icon}" class="w-3.5 h-3.5 object-contain" />
                ${o.objective.replace(/_/g, ' ')}
            </div>`).join('');
    };
    const getPartTooltipHtml = (item, part, color) => `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 280px !important; width: 280px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-2 shrink-0">
                <div class="w-5 h-5 rounded-sm shrink-0 border border-white/20 shadow-md" style="background-color: ${color}"></div>
                <div class="flex flex-col justify-center">
                    <div class="font-normal text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">${item.name}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${part.part.replace(/_/g, ' ')}</div>
                </div>
            </div>
            <div class="space-y-3 overflow-y-auto custom-scrollbar-minimal pr-1 text-[11px] text-gray-400 leading-snug">
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[10px]">Component</span>
                    <span class="flex items-center gap-1.5 ${part.explosive ? 'text-orange-400' : 'text-gray-300'} text-[11px] font-bold uppercase tracking-wider">${part.explosive ? '<i class="fas fa-bomb text-[10px]"></i> Explosive' : 'Projectile'}</span>
                </div>
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[10px]">Demolition Force</span>
                    <span class="font-sans font-bold text-white text-[14px]">${part.demolition}</span>
                </div>
                <div>
                    <span class="text-gray-500 uppercase tracking-widest text-[9px] block mb-1.5">Can Destroy (${currentFaction}):</span>
                    <div class="flex flex-wrap gap-1.5">${destroyableList(part)}</div>
                </div>
            </div>
        </div>
    `;
    const getBottomIconTooltipHtml = item => `
        <div class="flex flex-col font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="font-normal text-white uppercase text-[12px] tracking-widest leading-tight">${item.name}</div>
            <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${item.type}</div>
            <div class="mt-1.5 space-y-0.5">
                ${item.parts.length ? item.parts.map(p => `
                    <div class="flex items-center justify-between gap-4 text-[9px]">
                        <span class="text-gray-400 uppercase tracking-wider">${p.part.replace(/_/g, ' ')}</span>
                        <span class="font-sans font-bold text-yellow-500">${p.demolition}</span>
                    </div>`).join('') : '<div class="text-[9px] text-gray-600 italic">No demolition value</div>'}
            </div>
        </div>
    `;
    const getObjectiveTooltipHtml = (obj, kind) => {
      const accent = kind === 'structural' ? 'text-blue-400' : kind === 'infinite' ? 'text-purple-400' : 'text-red-400';
      const label = kind === 'structural' ? 'Structural Target' : kind === 'infinite' ? 'Damage-Only (immune to demolition)' : 'Demolition Target';
      const forceVal = kind === 'infinite' ? '∞' : obj.demolition;
      return `
        <style>@media (min-width: 768px) { #app-tooltip { max-width: 240px !important; width: 240px; } }</style>
        <div class="flex flex-col h-full w-full font-sans" style="font-family: 'Inter', sans-serif; font-weight: 400;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-3 shrink-0">
                <img src="../common/icons/${obj.icon}" class="w-6 h-6 object-contain" />
                <div class="flex flex-col justify-center">
                    <div class="font-normal ${accent} uppercase text-[12px] tracking-widest leading-tight">${obj.objective.replace(/_/g, ' ')}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${label}</div>
                </div>
            </div>
            <div class="space-y-1.5 text-[11px] text-gray-400">
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">Required Force</span>
                    <span class="font-sans font-bold ${accent} text-[13px]">${forceVal}</span>
                </div>
                <div class="flex justify-between items-end border-b border-white/5 pb-1">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">HP</span>
                    <span class="font-sans font-bold text-white text-[13px]">${obj.hp || '---'}</span>
                </div>
                <div class="flex justify-between items-end">
                    <span class="text-gray-500 uppercase tracking-widest text-[9px]">Armour</span>
                    <span class="font-sans font-bold text-yellow-500 text-[11px]">${obj.armour || '---'}</span>
                </div>
            </div>
            ${needsExplosive(obj) ? `
            <div class="flex items-center gap-1.5 mt-2 pt-2 border-t border-orange-500/20 text-orange-400 shrink-0">
                <i class="fas fa-bomb text-[10px]"></i>
                <span class="text-[9px] uppercase tracking-widest font-bold">Explosive damage req.</span>
            </div>` : ''}
        </div>`;
    };
    const mobile = html => {
      if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(html);
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col group/chart bg-black cursor-crosshair font-sans font-normal",
      style: {
        fontFamily: "'Inter', sans-serif",
        isolation: 'isolate'
      },
      onMouseLeave: () => setHoveredSlot(null),
      "data-tooltip-html": chartTooltipHtml,
      onClick: () => mobile(chartTooltipHtml),
      onTouchStart: () => mobile(chartTooltipHtml)
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 text-[10px] uppercase tracking-widest text-white/50 z-50 pointer-events-none"
    }, "Demolition"), infiniteObjectives.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "absolute flex items-center gap-2 z-30",
      style: {
        top: '44px',
        left: PLOT.left + 'px',
        right: PLOT.right + 'px'
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[12px] font-bold text-purple-400 leading-none"
    }, "\u221E"), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-gray-500 uppercase tracking-widest"
    }, "Damage-Only"), /*#__PURE__*/React.createElement("div", {
      className: "flex gap-1.5 pointer-events-auto"
    }, infiniteObjectives.map(obj => /*#__PURE__*/React.createElement("div", {
      key: obj.id || obj.objective,
      "data-tooltip-html": getObjectiveTooltipHtml(obj, 'infinite'),
      className: "w-6 h-6 bg-black border border-purple-500/40 cursor-help hover:border-purple-400 transition-colors rounded-[2px] overflow-hidden",
      onClick: e => {
        e.stopPropagation();
        mobile(getObjectiveTooltipHtml(obj, 'infinite'));
      },
      onTouchStart: e => {
        e.stopPropagation();
        mobile(getObjectiveTooltipHtml(obj, 'infinite'));
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${obj.icon}`,
      className: "w-full h-full object-contain"
    }))))), /*#__PURE__*/React.createElement("div", {
      className: "absolute",
      style: plotStyle
    }, ticks.map(tick => /*#__PURE__*/React.createElement("div", {
      key: `tick-${tick}`,
      className: "absolute left-0 right-0 border-t border-white/5",
      style: {
        bottom: `${tick / maxY * 100}%`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute -translate-y-1/2 text-[9px] text-white/25 font-sans",
      style: {
        left: '-30px',
        top: 0
      }
    }, tick))), thresholds.map(t => {
      const standardObjs = thresholdMap[t].filter(obj => !hasHP(obj));
      const structuralObjs = thresholdMap[t].filter(obj => hasHP(obj));
      return /*#__PURE__*/React.createElement("div", {
        key: `thresh-${t}`,
        className: "absolute left-0 right-0 border-t border-red-500/30 border-dashed",
        style: {
          bottom: `${t / maxY * 100}%`
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "absolute -translate-y-1/2 text-[9px] text-red-500/70 font-bold",
        style: {
          left: '-30px',
          top: 0
        }
      }, t), standardObjs.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "absolute bottom-1 left-2 flex gap-1.5 pointer-events-auto"
      }, standardObjs.map(obj => /*#__PURE__*/React.createElement("div", {
        key: obj.id || obj.objective,
        className: "relative"
      }, /*#__PURE__*/React.createElement("div", {
        "data-tooltip-html": getObjectiveTooltipHtml(obj, 'standard'),
        className: "w-6 h-6 bg-black border border-red-500/40 cursor-help hover:border-red-400 transition-colors rounded-[2px] overflow-hidden",
        onClick: e => {
          e.stopPropagation();
          mobile(getObjectiveTooltipHtml(obj, 'standard'));
        },
        onTouchStart: e => {
          e.stopPropagation();
          mobile(getObjectiveTooltipHtml(obj, 'standard'));
        }
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${obj.icon}`,
        className: "w-full h-full object-contain"
      })), needsExplosive(obj) && /*#__PURE__*/React.createElement("i", {
        className: "fas fa-bomb absolute -top-1 -right-1 text-[8px] text-orange-400 pointer-events-none",
        title: "Requires explosive damage"
      })))), structuralObjs.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "absolute bottom-1 right-2 flex gap-1.5 pointer-events-auto"
      }, structuralObjs.map(obj => /*#__PURE__*/React.createElement("div", {
        key: obj.id || obj.objective,
        className: "relative"
      }, /*#__PURE__*/React.createElement("div", {
        "data-tooltip-html": getObjectiveTooltipHtml(obj, 'structural'),
        className: "w-6 h-6 bg-black border border-blue-500/40 cursor-help hover:border-blue-400 transition-colors rounded-[2px] overflow-hidden",
        onClick: e => {
          e.stopPropagation();
          mobile(getObjectiveTooltipHtml(obj, 'structural'));
        },
        onTouchStart: e => {
          e.stopPropagation();
          mobile(getObjectiveTooltipHtml(obj, 'structural'));
        }
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${obj.icon}`,
        className: "w-full h-full object-contain"
      })), needsExplosive(obj) && /*#__PURE__*/React.createElement("i", {
        className: "fas fa-bomb absolute -top-1 -right-1 text-[8px] text-orange-400 pointer-events-none",
        title: "Requires explosive damage"
      })))));
    }), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex justify-around items-end pointer-events-none transition-all ${hoveredSlot ? 'z-40' : 'z-[15]'}`
    }, activeItems.map((item, i) => {
      const color = window.SLOT_COLORS?.[item.slot] || '#fff';
      const isDimmed = hoveredSlot && hoveredSlot !== item.slot;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "relative flex flex-col items-center justify-end h-full",
        style: {
          minWidth: '34px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-end justify-center gap-0.5 h-full w-full"
      }, item.parts.map((part, pi) => /*#__PURE__*/React.createElement("div", {
        key: pi,
        className: "relative flex items-end justify-center h-full"
      }, /*#__PURE__*/React.createElement("div", {
        className: `relative w-3 transition-all duration-300 cursor-crosshair border border-black/20 hover:brightness-125 pointer-events-auto shadow-lg ${isDimmed ? 'opacity-20 grayscale' : 'opacity-100'}`,
        style: {
          height: `${Math.max(0, part.demolition / maxY * 100)}%`,
          minHeight: '2px',
          backgroundColor: color,
          transform: 'translateZ(50px)'
        },
        "data-tooltip-html": getPartTooltipHtml(item, part, color),
        onMouseEnter: () => setHoveredSlot(item.slot),
        onMouseLeave: () => setHoveredSlot(null),
        onClick: e => {
          e.stopPropagation();
          mobile(getPartTooltipHtml(item, part, color));
        },
        onTouchStart: e => {
          e.stopPropagation();
          mobile(getPartTooltipHtml(item, part, color));
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-white pointer-events-none"
      }, part.demolition))))), /*#__PURE__*/React.createElement("div", {
        className: `absolute pointer-events-auto cursor-help transition-all ${isDimmed ? 'opacity-20 grayscale' : 'opacity-100'}`,
        style: {
          top: '100%',
          marginTop: '10px',
          transform: 'translateZ(50px)'
        },
        "data-tooltip-html": getBottomIconTooltipHtml(item),
        onMouseEnter: () => setHoveredSlot(item.slot),
        onMouseLeave: () => setHoveredSlot(null),
        onClick: e => {
          e.stopPropagation();
          mobile(getBottomIconTooltipHtml(item));
        },
        onTouchStart: e => {
          e.stopPropagation();
          mobile(getBottomIconTooltipHtml(item));
        }
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        className: "w-6 h-6 object-contain"
      })));
    }))));
  };
}

/* ── enemy_stats_chart.jsx ─────────────────────────────────────────── */
{
  const CLASS_COLORS = {
    light: '#eab308',
    medium: '#f97316',
    heavy: '#ef4444',
    elite: '#a855f7',
    unknown: '#64748b'
  };
  const ITEM_COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#fb923c', '#a78bfa', '#f472b6', '#22d3ee', '#f87171'];
  const C_FULL = '#22c55e',
    C_RICO = '#ef4444';
  const GRID = 'rgba(148,163,184,0.10)';
  const AXIS_MAX = 10;
  const EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
  const DUR = '0.45s';
  const SLOT_ORDER = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4']; // armour & booster excluded

  const covColor = t => {
    t = Math.max(0, Math.min(1, t));
    const L = (a, b, u) => Math.round(a + (b - a) * u);
    if (t < 0.5) {
      const u = t / 0.5;
      return `rgb(${L(239, 234, u)},${L(68, 179, u)},${L(68, 8, u)})`;
    }
    const u = (t - 0.5) / 0.5;
    return `rgb(${L(234, 34, u)},${L(179, 197, u)},${L(8, 94, u)})`;
  };
  window.EnemyStatsChart = ({
    loadout,
    dbData,
    faction,
    selectedCaseName
  }) => {
    const [show, setShow] = React.useState({
      enemies: true,
      items: true
    });
    const toggle = k => setShow(s => ({
      ...s,
      [k]: !s[k]
    }));
    const [covMode, setCovMode] = React.useState('avg'); // 'avg' | 'abs'
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => {
      const id = requestAnimationFrame(() => setMounted(true));
      return () => cancelAnimationFrame(id);
    }, []);
    const data = React.useMemo(() => {
      const activeFaction = (faction || 'bugs').toLowerCase();
      const enemyIcons = dbData?.enemy_icons || {};
      const num = v => {
        const n = parseFloat(v);
        return isNaN(n) ? null : n;
      };
      const getClass = name => {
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
        if (!li || !li.item) return; // empty slot → skip
        const nu = (li.item || '').toUpperCase();
        const parts = partsMap[nu] || [];
        const aps = parts.map(p => num(p.ap_direct)).filter(v => v != null && v > 0);
        const hasAP = aps.length > 0;
        const apMin = hasAP ? Math.min(...aps) : null;
        const apMax = hasAP ? Math.max(...aps) : null;
        const src = (hasAP ? parts.find(p => num(p.ap_direct) === apMax) : parts[0]) || {};
        const first = firstMap[li.item] || parts[0] || {};
        const pick = k => num(src[k]) != null ? num(src[k]) : num(first[k]) != null ? num(first[k]) : num(li[k]);
        const base = pick('base'),
          durable = pick('durable'),
          rpm = pick('rpm');
        const magSize = pick('mag_size'),
          reload = pick('reload');
        const proj = pick('projectiles') != null ? pick('projectiles') : 1;
        const dph = base != null ? base * proj : null;
        const burst = dph != null && rpm ? dph * (rpm / 60) : null;
        const sust = dph != null && rpm && magSize && reload != null && reload >= 0 ? dph * magSize / (magSize / (rpm / 60) + reload) : null;
        weapons.push({
          slot,
          name: li.item,
          icon: li.icon || src.icon || first.icon,
          hasAP,
          apMin,
          apMax,
          comps: parts.length,
          base,
          durable,
          rpm,
          eff: sust != null ? sust : burst,
          sust,
          color: ITEM_COLORS[si % ITEM_COLORS.length]
        });
      });
      const apItems = weapons.filter(w => w.hasAP);
      const avgAP = apItems.length ? apItems.reduce((s, w) => s + w.apMax, 0) / apItems.length : null;
      const maxAP = apItems.length ? Math.max(...apItems.map(w => w.apMax)) : null;

      // ---- selected-case filter ----
      let enabledRow = null;
      if (selectedCaseName && Array.isArray(dbData?.enemy_cases)) {
        enabledRow = dbData.enemy_cases.find(r => r.case_name === selectedCaseName && (r.factor === 'is_enabled' || r.factor === 'enabled')) || null;
      }
      const caseAllows = (name, key) => {
        if (!enabledRow) return true;
        for (const c of [key, (name || '').toLowerCase(), (name || '').toLowerCase().replace(/\s+/g, '_')]) if (c in enabledRow) return enabledRow[c] == 1 || enabledRow[c] === '1';
        return true;
      };

      // ---- enemies / parts + coverage ----
      const factionStats = (dbData?.enemy_stats || []).filter(e => (e.faction || '').toLowerCase() === activeFaction);
      const groups = {};
      factionStats.forEach(st => {
        const key = (st.enemy || '').toLowerCase();
        if (!groups[key]) {
          const cls = getClass(st.enemy);
          const il = enemyIcons[key] || enemyIcons[st.enemy] || {};
          groups[key] = {
            key,
            name: il.name || st.enemy,
            icon: il.icon || `${key.replace(/\s+/g, '_')}.png`,
            cls,
            color: CLASS_COLORS[cls] || CLASS_COLORS.unknown,
            parts: []
          };
        }
        groups[key].parts.push({
          part: st.part || '—',
          av: num(st.armour),
          hp: num(st.hp),
          hpRaw: st.hp
        });
      });
      let enemies = Object.values(groups).filter(e => caseAllows(e.name, e.key));
      enemies.forEach(e => {
        e.parts.sort((a, b) => (b.av ?? -1) - (a.av ?? -1));
        const avParts = e.parts.filter(p => p.av != null);
        e.minAV = avParts.length ? Math.min(...avParts.map(p => p.av)) : null;
        e.maxAV = avParts.length ? Math.max(...avParts.map(p => p.av)) : null;
      });
      return {
        enemies,
        weapons,
        avgAP,
        maxAP,
        hasCase: !!enabledRow
      };
    }, [loadout, dbData, faction, selectedCaseName]);
    const {
      enemies,
      weapons,
      avgAP,
      maxAP,
      hasCase
    } = data;
    const fmt = n => n == null ? '—' : Math.abs(n) >= 100 ? Math.round(n).toLocaleString() : (Math.round(n * 10) / 10).toString();
    const pct = t => t == null ? '—' : Math.round(t * 100) + '%';
    const PAD = 7;
    const yTop = v => PAD + (1 - Math.max(0, Math.min(v, AXIS_MAX)) / AXIS_MAX) * (100 - 2 * PAD);
    const BASE = yTop(0);
    const avTicks = [];
    for (let a = 0; a <= AXIS_MAX; a++) avTicks.push(a);
    const covOn = show.items;
    const refAP = covMode === 'abs' ? maxAP : avgAP;
    const refLabel = covMode === 'abs' ? 'max AP' : 'avg AP';
    const covOf = e => {
      if (refAP == null || e.minAV == null) return null;
      if (e.maxAV === e.minAV) return refAP >= e.minAV ? 1 : 0;
      return Math.max(0, Math.min(1, (refAP - e.minAV) / (e.maxAV - e.minAV)));
    };
    const covValues = enemies.map(covOf).filter(v => v != null);
    const overallCov = covValues.length ? covValues.reduce((a, b) => a + b, 0) / covValues.length : null;
    const LEFT = 24,
      BOT = 26;
    const cols = [];
    if (show.items) weapons.forEach(w => cols.push({
      type: 'item',
      w
    }));
    const dividerIdx = cols.length;
    if (show.enemies) enemies.forEach(e => cols.push({
      type: 'enemy',
      e
    }));
    const nCols = cols.length;
    const colW = nCols ? 100 / nCols : 100;
    const noteHtml = `<div style="font-family:'Inter',sans-serif;margin:-8px;padding:2px;width:212px;" class="text-[10px] text-gray-300 leading-snug">
        <b class="text-white">Coverage</b> (shown with the Items layer) places the loadout's <b>${refLabel}</b>${refAP != null ? ` = ${fmt(refAP)}` : ''} — ${covMode === 'abs' ? 'the single highest component AP Direct' : "the mean of each item's highest component AP Direct"} — inside every enemy's armour range; the share it reaches is the %. Toggle Avg / Abs at the top-right. Item bars rise from 0 to their top AP, brighter across the component spread. <span class="text-gray-500">Armour &amp; booster excluded.</span>
    </div>`;
    const enemyTooltip = e => `<div class="flex flex-col font-sans" style="width:198px;font-family:'Inter',sans-serif;font-weight:400;margin:-8px;padding:2px;">
        <div class="flex items-center gap-2 border-b border-white/10 pb-2 mb-1.5">
            <img src="../common/icons/${e.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';"/>
            <div><div class="font-bold text-white uppercase text-[12px] tracking-tight leading-none">${e.name.replace(/_/g, ' ')}</div>
            <div class="text-[9px] uppercase tracking-widest mt-0.5" style="color:${e.color}">${e.cls} · armour ${e.minAV == null ? '?' : fmt(e.minAV)}–${e.maxAV == null ? '?' : fmt(e.maxAV)}</div></div></div>
        ${covOn ? `<div class="flex items-center justify-between text-[10px] mb-1.5">
            <span class="text-gray-500 uppercase text-[9px]">Coverage${refAP != null ? ` · ${refLabel} ${fmt(refAP)}` : ''}</span>
            <span class="font-bold" style="color:${covColor(covOf(e) ?? 0)}">${pct(covOf(e))}</span></div>` : ''}
        ${e.parts.map(p => {
      const covd = covOn && refAP != null && p.av != null && refAP >= p.av;
      return `<div class="flex items-center justify-between text-[9px] py-0.5">
            <span class="uppercase tracking-tight truncate pr-2" style="color:${p.av == null ? '#64748b' : covOn && !covd ? '#9ca3af' : '#cbd5e1'}">${p.part.replace(/_/g, ' ')}</span>
            <span class="shrink-0" style="color:${p.av == null ? '#64748b' : covOn ? covd ? C_FULL : C_RICO : e.color}">AV ${p.av == null ? '?' : fmt(p.av)}</span></div>`;
    }).join('')}
    </div>`;
    const weaponTooltip = w => `<div style="font-family:'Inter',sans-serif;margin:-8px;padding:2px;width:190px;">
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
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black overflow-hidden select-none",
      style: {
        isolation: 'isolate',
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-start justify-between px-3 pt-2 pb-1.5 shrink-0 gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-[0.3em] text-white/40 whitespace-nowrap mt-0.5"
    }, "Enemy Armour"), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-end gap-1 shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1"
    }, layers.map(([id, label]) => /*#__PURE__*/React.createElement("button", {
      key: id,
      onClick: () => toggle(id),
      className: `flex items-center gap-1 text-[8px] uppercase tracking-widest px-1.5 py-0.5 rounded border transition-colors ${show[id] ? 'bg-white/15 text-white border-white/25' : 'text-white/35 border-white/10 hover:text-white/60'}`
    }, /*#__PURE__*/React.createElement("span", {
      className: "inline-block w-1.5 h-1.5 rounded-full",
      style: {
        background: show[id] ? id === 'items' ? '#60a5fa' : '#f97316' : '#3f3f46'
      }
    }), label))), covOn && /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1 text-[8px] uppercase tracking-widest"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex rounded overflow-hidden border border-white/15"
    }, [['avg', 'Avg'], ['abs', 'Abs']].map(([m, lbl]) => /*#__PURE__*/React.createElement("button", {
      key: m,
      onClick: () => setCovMode(m),
      className: `px-1 py-px transition-colors ${covMode === m ? 'bg-white/15 text-white' : 'text-white/35 hover:text-white/60'}`
    }, lbl))), /*#__PURE__*/React.createElement("span", {
      className: "text-white/40"
    }, "Cov"), /*#__PURE__*/React.createElement("span", {
      className: "font-bold tabular-nums",
      style: {
        color: covColor(overallCov ?? 0)
      }
    }, pct(overallCov))))), nothingOn ? /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex items-center justify-center text-[10px] uppercase tracking-widest text-white/15"
    }, "All layers hidden") : nCols === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "flex-1 flex items-center justify-center text-[10px] uppercase tracking-widest text-white/15"
    }, "No Data", hasCase ? ' For This Case' : '') : /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 flex flex-col px-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 flex"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative shrink-0",
      style: {
        width: LEFT
      }
    }, avTicks.map(a => /*#__PURE__*/React.createElement("span", {
      key: a,
      className: "absolute right-1 text-[6px] text-gray-500 tabular-nums",
      style: {
        top: `${yTop(a)}%`,
        transform: 'translateY(-50%)'
      }
    }, a))), /*#__PURE__*/React.createElement("div", {
      className: "relative flex-1",
      style: {
        borderLeft: `1px solid ${GRID}`
      },
      "data-tooltip-html": noteHtml
    }, avTicks.map(a => /*#__PURE__*/React.createElement("div", {
      key: a,
      className: "absolute left-0 right-0 pointer-events-none",
      style: {
        top: `${yTop(a)}%`,
        borderTop: `1px solid ${GRID}`
      }
    })), show.items && show.enemies && weapons.length > 0 && enemies.length > 0 && /*#__PURE__*/React.createElement("div", {
      className: "absolute top-0 bottom-0 border-l border-solid border-white/20 pointer-events-none",
      style: {
        left: `${dividerIdx * colW}%`,
        transition: `left ${DUR} ${EASE}`
      }
    }), covOn && refAP != null && /*#__PURE__*/React.createElement("div", {
      className: "absolute left-0 right-0 pointer-events-none",
      style: {
        top: `${mounted ? yTop(refAP) : BASE}%`,
        borderTop: `1px dashed ${C_FULL}aa`,
        transition: `top ${DUR} ${EASE}`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute right-0.5 -top-2 text-[5px] text-white",
      style: {
        pointerEvents: 'none'
      }
    }, refLabel, " ", fmt(refAP))), cols.map((c, i) => {
      const cx = i * colW;
      const wrap = {
        left: `${cx}%`,
        width: `${colW}%`,
        transition: TR_POS
      };
      if (c.type === 'item') {
        const w = c.w;
        if (!w.hasAP) {
          // no-AP item: faint baseline marker so the slot is still represented
          return /*#__PURE__*/React.createElement("div", {
            key: `it-${w.slot}`,
            className: "absolute top-0 bottom-0 cursor-help",
            style: wrap,
            "data-tooltip-html": weaponTooltip(w)
          }, /*#__PURE__*/React.createElement("div", {
            className: "absolute h-[2px]",
            style: {
              left: '34%',
              width: '32%',
              top: `${BASE}%`,
              background: w.color,
              opacity: 0.4,
              borderRadius: 1
            }
          }));
        }
        const barTop = mounted ? yTop(w.apMax) : BASE;
        const barH = mounted ? BASE - yTop(w.apMax) : 0;
        const spreadH = mounted ? Math.max(yTop(w.apMin) - yTop(w.apMax), 0) : 0;
        return /*#__PURE__*/React.createElement("div", {
          key: `it-${w.slot}`,
          className: "absolute top-0 bottom-0 cursor-help",
          style: wrap,
          "data-tooltip-html": weaponTooltip(w)
        }, /*#__PURE__*/React.createElement("div", {
          className: "absolute",
          style: {
            left: '34%',
            width: '32%',
            top: `${barTop}%`,
            height: `${barH}%`,
            background: w.color,
            opacity: 0.3,
            borderRadius: '2px 2px 0 0',
            transition: TR_BAR
          }
        }), /*#__PURE__*/React.createElement("div", {
          className: "absolute",
          style: {
            left: '34%',
            width: '32%',
            top: `${barTop}%`,
            height: `${spreadH}%`,
            minHeight: mounted ? 3 : 0,
            background: w.color,
            opacity: 0.95,
            borderRadius: '2px 2px 0 0',
            transition: TR_BAR
          }
        }), /*#__PURE__*/React.createElement("div", {
          className: "absolute h-[2px]",
          style: {
            left: '30%',
            width: '40%',
            top: `${barTop}%`,
            background: w.color,
            boxShadow: `0 0 4px ${w.color}`,
            transition: `top ${DUR} ${EASE}`
          }
        }));
      }
      const e = c.e;
      if (e.minAV == null) return /*#__PURE__*/React.createElement("div", {
        key: `en-${e.key}`,
        className: "absolute top-0 bottom-0",
        style: wrap
      });
      const top = mounted ? yTop(e.maxAV) : BASE;
      const h = mounted ? yTop(e.minAV) - yTop(e.maxAV) : 0;
      const _cov = covOf(e);
      const covPct = _cov == null ? null : Math.round(_cov * 100);
      return /*#__PURE__*/React.createElement("div", {
        key: `en-${e.key}`,
        className: "absolute top-0 bottom-0 cursor-help",
        style: wrap,
        "data-tooltip-html": enemyTooltip(e)
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute overflow-hidden",
        style: {
          left: '30%',
          width: '40%',
          top: `${top}%`,
          height: `${Math.max(h, 0)}%`,
          minHeight: mounted ? 3 : 0,
          borderRadius: '2px',
          border: `1px solid ${e.color}`,
          background: covOn && _cov != null ? `${C_RICO}44` : `${e.color}cc`,
          transition: TR_BAR
        }
      }, covOn && covPct != null && /*#__PURE__*/React.createElement("div", {
        className: "absolute left-0 right-0 bottom-0",
        style: {
          height: `${mounted ? covPct : 0}%`,
          background: `${C_FULL}cc`,
          transition: `height ${DUR} ${EASE}`
        }
      })), /*#__PURE__*/React.createElement("div", {
        className: "absolute h-[1.5px] bg-white/45",
        style: {
          left: '27%',
          width: '46%',
          top: `${top}%`,
          transition: `top ${DUR} ${EASE}`
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "absolute h-[1.5px] bg-white/45",
        style: {
          left: '27%',
          width: '46%',
          top: `${mounted ? yTop(e.minAV) : BASE}%`,
          transition: `top ${DUR} ${EASE}`
        }
      }), covOn && covPct != null && /*#__PURE__*/React.createElement("div", {
        className: "absolute text-center leading-none tabular-nums overflow-hidden whitespace-nowrap",
        style: {
          left: 0,
          width: '100%',
          top: `calc(${top}% - 6px)`,
          fontSize: '5px',
          color: covColor(_cov),
          transition: `top ${DUR} ${EASE}`
        }
      }, covPct, "%"));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex shrink-0",
      style: {
        height: BOT
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        width: LEFT
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "relative flex-1"
    }, cols.map((c, i) => /*#__PURE__*/React.createElement("div", {
      key: c.type === 'item' ? `bi-${c.w.slot}` : `be-${c.e.key}`,
      className: "absolute flex items-start justify-center pt-1",
      style: {
        left: `${i * colW}%`,
        width: `${colW}%`,
        transition: `left ${DUR} ${EASE}`
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${c.type === 'item' ? c.w.icon : c.e.icon}`,
      className: "object-contain hover:scale-110 transition-transform cursor-help",
      style: {
        width: 'min(100%, 18px)',
        height: 18,
        filter: c.type === 'item' ? `drop-shadow(0 0 2px ${c.w.color}99)` : 'drop-shadow(0 1px 1px #000)'
      },
      "data-tooltip-html": c.type === 'item' ? weaponTooltip(c.w) : enemyTooltip(c.e),
      onError: ev => {
        ev.target.onerror = null;
        ev.target.src = '../common/icons/empty.png';
      }
    })))))));
  };
}

/* ── enemy_weights_chart.jsx ───────────────────────────────────────── */
{
  /*
   * enemy_weights_chart.jsx
   * Enemy Weights chart. Replaces the Enemy Armour (EnemyStatsChart) slot.
   *
   * Default view: a single horizontal proportion bar (Light / Medium / Heavy).
   * Hover view (fades in): quantity vs threat scatter, raw-number axes, each enemy's
   *   normalised combined QTF as a multiplier, and a 1.0x reference line marking the
   *   boundary between above-baseline and below-baseline scenario influence.
   */

  window.EnemyWeightsChart = ({
    loadout,
    dbData,
    faction,
    selectedCaseName,
    isMobile
  }) => {
    const {
      useState,
      useMemo
    } = React;
    const [hovered, setHovered] = useState(false);
    const showScatter = hovered; // desktop: hover; mobile: tap toggles `hovered` (see onClick)
    const [hoverEnemy, setHoverEnemy] = useState(null);
    const CLASS_COLOR = {
      light: '#eab308',
      medium: '#f97316',
      heavy: '#ef4444'
    };
    const data = useMemo(() => {
      const cases = dbData?.enemy_cases || [];
      const enemyMap = dbData?.enemy_map || {};
      const enemyIcons = dbData?.enemy_icons || {};
      const caseRows = cases.filter(r => r.case_name === selectedCaseName);
      if (!caseRows.length) return {
        enemies: [],
        totals: {
          light: 0,
          medium: 0,
          heavy: 0
        },
        total: 0
      };
      const byFactor = {};
      caseRows.forEach(r => {
        byFactor[r.factor] = r;
      });
      const qtyRow = byFactor['quantity_factor'] || {};
      const thrRow = byFactor['threat_factor'] || {};
      const combRow = byFactor['combined_qtf'] || {};
      const normRow = byFactor['normalised_combined_qtf'] || {};
      const enabledRow = byFactor['is_enabled'] || {};
      const enemyKeys = Object.keys(enemyMap).filter(k => k in combRow || k in qtyRow);
      const num = v => {
        const f = parseFloat(v);
        return isNaN(f) ? 0 : f;
      };
      const enemies = enemyKeys.filter(k => enabledRow[k] === undefined || enabledRow[k] == 1).map(k => {
        const ic = enemyIcons[k] || {};
        return {
          key: k,
          name: ic.name || k.replace(/_/g, ' '),
          icon: ic.icon || `${k.toLowerCase()}.png`,
          cls: (enemyMap[k] || '').toString().toLowerCase(),
          qty: num(qtyRow[k]),
          threat: num(thrRow[k]),
          combined: num(combRow[k]),
          norm: num(normRow[k])
        };
      }).filter(e => e.qty > 0 || e.threat > 0 || e.combined > 0);
      const totals = {
        light: 0,
        medium: 0,
        heavy: 0
      };
      enemies.forEach(e => {
        if (totals[e.cls] !== undefined) totals[e.cls] += e.combined;
      });
      const total = totals.light + totals.medium + totals.heavy;
      return {
        enemies,
        totals,
        total
      };
    }, [dbData, selectedCaseName, faction]);
    const {
      enemies,
      totals,
      total
    } = data;

    // axis maxima. Quantity axis uses increments of 5 (rounded up to next multiple of 5).
    const rawMaxQty = Math.max(1, ...enemies.map(e => e.qty));
    const maxQty = Math.max(5, Math.ceil(rawMaxQty / 5) * 5);
    const maxThreat = Math.max(1, ...enemies.map(e => e.threat)) * 1.05;
    const maxNorm = Math.max(0.001, ...enemies.map(e => e.norm));
    const xAt = q => q / maxQty * 100; // 0..100 within plot
    const yAt = t => t / maxThreat * 100; // 0..100 within plot (as bottom %)
    const rAt = n => 3 + n / maxNorm * 7;

    // quantity ticks at every multiple of 5 up to maxQty
    const qtyTicks = [];
    for (let v = 0; v <= maxQty; v += 5) qtyTicks.push(v);
    // threat ticks: 5 evenly spaced
    const thrTicks = Array.from({
      length: 5
    }, (_, i) => maxThreat * i / 4);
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
        const q = maxQty * i / 60;
        if (q <= 0) continue;
        const t = meanComb / q;
        if (t <= maxThreat && t >= 0) boundaryPts.push({
          x: xAt(q),
          y: yAt(t)
        });
      }
    }
    const boundaryPath = boundaryPts.length > 1 ? boundaryPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${100 - p.y}`).join(' ') : null;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black overflow-hidden select-none",
      style: {
        fontFamily: "'Inter', sans-serif"
      },
      "data-tooltip-html": showScatter ? HOVER_TIP : DEFAULT_TIP,
      onMouseEnter: () => {
        if (!isMobile) setHovered(true);
      },
      onMouseLeave: () => {
        if (!isMobile) {
          setHovered(false);
          setHoverEnemy(null);
        }
      },
      onClick: () => {
        if (isMobile) setHovered(h => !h);
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center px-3 pt-2 pb-1 shrink-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-gray-500 font-black"
    }, "Enemy Weights")), enemies.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "m-auto flex flex-col items-center justify-center text-center p-4"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-widest text-white/40 font-black"
    }, "No enemy weight data"), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-chart-bar text-white/5 text-4xl mt-3"
    })) : /*#__PURE__*/React.createElement("div", {
      className: "flex-1 relative min-h-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 flex flex-col justify-center px-4 gap-3",
      style: {
        opacity: showScatter ? 0 : 1,
        transition: 'opacity 0.35s ease',
        pointerEvents: showScatter ? 'none' : 'auto'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-center"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[9px] uppercase tracking-widest text-white/40 mb-0.5"
    }, "Threat Weight by Class")), /*#__PURE__*/React.createElement("div", {
      className: "flex w-full h-7 rounded overflow-hidden border border-white/10"
    }, ['light', 'medium', 'heavy'].map(cls => {
      const pct = total > 0 ? totals[cls] / total * 100 : 0;
      if (pct <= 0) return null;
      return /*#__PURE__*/React.createElement("div", {
        key: cls,
        className: "h-full flex items-center justify-center overflow-visible",
        style: {
          width: `${pct}%`,
          background: CLASS_COLOR[cls],
          transition: 'width 0.4s ease',
          minWidth: '18px'
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-black text-black tabular-nums whitespace-nowrap"
      }, pct.toFixed(0), "%"));
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-center gap-4"
    }, ['light', 'medium', 'heavy'].map(cls => /*#__PURE__*/React.createElement("div", {
      key: cls,
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-2 h-2 rounded-sm",
      style: {
        background: CLASS_COLOR[cls]
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] uppercase tracking-wide text-white/50"
    }, cls)))), /*#__PURE__*/React.createElement("div", {
      className: "text-[9px] text-white/25 text-center italic"
    }, "Hover to see quantity vs threat per enemy")), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0",
      style: {
        opacity: showScatter ? 1 : 0,
        transition: 'opacity 0.35s ease',
        pointerEvents: showScatter ? 'auto' : 'none'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-2 pb-8 pl-12 pr-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full border-l border-b border-white/20 relative"
    }, thrTicks.map((v, i) => /*#__PURE__*/React.createElement("span", {
      key: `yt-${i}`,
      className: "absolute text-[8px] font-mono text-white/35",
      style: {
        bottom: `${yAt(v)}%`,
        right: '100%',
        marginRight: '4px',
        transform: 'translateY(50%)',
        whiteSpace: 'nowrap'
      }
    }, v.toFixed(1).replace('.0', ''))), qtyTicks.map((v, i) => /*#__PURE__*/React.createElement("span", {
      key: `xt-${i}`,
      className: "absolute -bottom-5 text-[8px] font-mono text-white/35 -translate-x-1/2",
      style: {
        left: `${xAt(v)}%`
      }
    }, v)), /*#__PURE__*/React.createElement("span", {
      className: "absolute top-1/2 -rotate-90 text-[8px] uppercase tracking-widest text-white/40 whitespace-nowrap",
      style: {
        right: "100%",
        marginRight: "18px",
        transform: "translateY(-50%) rotate(-90deg)"
      }
    }, "Threat"), /*#__PURE__*/React.createElement("span", {
      className: "absolute left-1/2 -bottom-8 -translate-x-1/2 text-[8px] uppercase tracking-widest text-white/40"
    }, "Quantity"), /*#__PURE__*/React.createElement("svg", {
      width: "100%",
      height: "100%",
      className: "overflow-visible absolute inset-0",
      viewBox: "0 0 100 100",
      preserveAspectRatio: "none"
    }, boundaryPath && /*#__PURE__*/React.createElement("path", {
      d: boundaryPath,
      fill: "none",
      stroke: "rgba(255,255,255,0.35)",
      strokeWidth: "0.5",
      strokeDasharray: "2 1.5",
      vectorEffect: "non-scaling-stroke"
    })), boundaryPath && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
      className: "absolute top-1 right-1 text-[7px] uppercase tracking-wider text-white/30"
    }, "above 1.0x"), /*#__PURE__*/React.createElement("span", {
      className: "absolute bottom-1 left-1 text-[7px] uppercase tracking-wider text-white/30"
    }, "below 1.0x")), enemies.map(e => /*#__PURE__*/React.createElement("div", {
      key: e.key,
      className: "absolute rounded-full cursor-pointer",
      style: {
        left: `${xAt(e.qty)}%`,
        bottom: `${yAt(e.threat)}%`,
        width: `${rAt(e.norm) * 2}px`,
        height: `${rAt(e.norm) * 2}px`,
        transform: 'translate(-50%, 50%)',
        background: `${CLASS_COLOR[e.cls] || '#9ca3af'}${hoverEnemy === e.key ? 'ff' : '99'}`,
        border: hoverEnemy === e.key ? '1px solid #fff' : '1px solid transparent',
        transition: 'width 0.15s, height 0.15s'
      },
      onMouseEnter: () => setHoverEnemy(e.key),
      onMouseLeave: () => setHoverEnemy(null),
      "data-tooltip-html": `<div style="width:140px;margin:-8px;padding:4px;font-family:'Inter',sans-serif">
                                            <div style="font-size:11px;font-weight:800;color:#fff;text-transform:uppercase;margin-bottom:3px">${e.name}</div>
                                            <div style="font-size:9px;color:#9ca3af;line-height:1.6">
                                                <div style="display:flex;justify-content:space-between"><span>Quantity</span><span style="color:#e5e7eb">${e.qty.toFixed(1)}</span></div>
                                                <div style="display:flex;justify-content:space-between"><span>Threat</span><span style="color:#e5e7eb">${e.threat.toFixed(1)}</span></div>
                                                <div style="display:flex;justify-content:space-between"><span>Weight</span><span style="color:${CLASS_COLOR[e.cls] || '#e5e7eb'}">${e.norm.toFixed(2)}x</span></div>
                                            </div>
                                        </div>`
    })))))));
  };
}

/* ── field_stats_chart.jsx ─────────────────────────────────────────── */
{
  // Move static constants outside the component so they don't reallocate on every render
  const SLOT_COLORS = {
    primary: '#3b82f6',
    // Blue
    secondary: '#10b981',
    // Emerald
    grenade: '#f59e0b',
    // Amber
    strat1: '#ef4444',
    // Red
    strat2: '#8b5cf6',
    // Violet
    strat3: '#ec4899',
    // Pink
    strat4: '#06b6d4',
    // Cyan
    armour: '#f97316',
    // Orange
    booster: '#a855f7' // Purple
  };
  const DETAILED_MAX_Y = 5;
  const GRID_PERCENTS = [0, 20, 40, 60, 80, 100];
  const FS_EXCLUDE_KEYS = ['id', 'item', 'item_part', 'class', 'subclass', 'icon', 'type', 'tier', 'cost', 'warbond', 'category', 'ap_direct', 'ap_slight', 'ap_large', 'ap_extreme', 'damage', 'durability_damage', 'noise_range'];

  // --- OPTIMISED TWEEN HOOK ---
  // Uses refs for interpolation, single setState per frame (was 2 per frame = 120 re-renders per animation)
  const useTweenedData = (targetScores, targetMaxY, duration = 1000) => {
    const scoresRef = React.useRef(targetScores);
    const maxYRef = React.useRef(targetMaxY);
    const [tick, setTick] = React.useState(0);
    const rafRef = React.useRef();
    React.useEffect(() => {
      // Snap instantly if data shape changes (e.g. swapping factions)
      if (!targetScores || !scoresRef.current || scoresRef.current.length !== targetScores.length) {
        scoresRef.current = targetScores;
        maxYRef.current = targetMaxY;
        setTick(t => t + 1);
        return;
      }
      const startTime = performance.now();
      const startScores = [...scoresRef.current];
      const startMaxY = maxYRef.current;
      const animate = time => {
        let progress = (time - startTime) / duration;
        if (progress > 1) progress = 1;
        const ease = 1 - Math.pow(1 - progress, 4);
        scoresRef.current = startScores.map((val, i) => val + ((targetScores[i] || 0) - val) * ease);
        maxYRef.current = startMaxY + (targetMaxY - startMaxY) * ease;

        // Single setState triggers one re-render per frame (not two)
        setTick(t => t + 1);
        if (progress < 1) {
          rafRef.current = requestAnimationFrame(animate);
        }
      };
      rafRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(rafRef.current);
    }, [targetScores, targetMaxY]);
    return {
      animatedScores: scoresRef.current,
      animatedMaxY: maxYRef.current
    };
  };
  window.FieldStatsChart = ({
    loadout,
    dbData,
    faction,
    selectedCaseName,
    isMobile
  }) => {
    const [isDetailedView, setIsDetailedView] = React.useState(false); // total/average curve shown by default (both desktop + mobile)
    const [hoveredItem, setHoveredItem] = React.useState(null);
    const [hoveredEnemyIdx, setHoveredEnemyIdx] = React.useState(null);

    // --- HEAVY DATA PROCESSING (MEMOIZED) ---
    const parsedData = React.useMemo(() => {
      const loadoutRows = dbData?.loadout_items || [];
      const allColumns = Object.keys(loadoutRows[0] || {});
      const enemyMap = dbData?.enemy_map || {};
      const enemyIcons = dbData?.enemy_icons || {};
      const enemyCases = dbData?.enemy_cases || [];

      // Get stat_group keys that exist as columns in the scores table
      const validEnemyKeys = Object.keys(enemyMap).filter(k => allColumns.includes(k));

      // Filter by current case's is_enabled row
      let enabledGroups = new Set(validEnemyKeys);
      if (selectedCaseName && enemyCases.length > 0) {
        const enabledRow = enemyCases.find(r => r.case_name === selectedCaseName && r.factor === 'is_enabled');
        if (enabledRow) {
          enabledGroups = new Set(validEnemyKeys.filter(k => enabledRow[k] == 1));
        }
      }
      const enemies = validEnemyKeys.filter(k => enabledGroups.has(k)).map(k => {
        const iconData = enemyIcons[k];
        return {
          key: k,
          name: iconData?.name || k.replace(/_/g, ' '),
          icon: iconData?.icon || `${k.toLowerCase()}.png`,
          cls: (enemyMap[k] || '').toString().toLowerCase() // light / medium / heavy
        };
      }).sort((a, b) => {
        // group on the x-axis: light -> medium -> heavy
        const order = {
          light: 0,
          medium: 1,
          heavy: 2
        };
        const ra = order[a.cls] !== undefined ? order[a.cls] : 3;
        const rb = order[b.cls] !== undefined ? order[b.cls] : 3;
        return ra - rb;
      });
      const chartData = [];
      if (loadoutRows.length > 0) {
        Object.entries(loadout).forEach(([slot, loadItem]) => {
          if (!loadItem || !loadItem.item) return;
          const itemNameUpper = loadItem.item.toUpperCase();
          const matches = loadoutRows.filter(r => (r.item || '').toUpperCase() === itemNameUpper);
          if (matches.length > 0) {
            const scores = enemies.map(e => {
              const vals = matches.map(m => parseFloat(m[e.key])).filter(v => !isNaN(v));
              return vals.length > 0 ? Math.max(...vals) : 0;
            });
            chartData.push({
              slot,
              name: loadItem.item,
              icon: loadItem.icon || matches.find(m => m.icon)?.icon,
              color: SLOT_COLORS[slot] || '#ffffff',
              scores
            });
          }
        });
      }
      const totalScores = enemies.map((_, i) => chartData.reduce((sum, item) => sum + item.scores[i], 0));
      const maxTotalScore = Math.max(...totalScores, 0);
      const totalMaxY = Math.max(45, Math.ceil(maxTotalScore / 5) * 5);
      return {
        enemies,
        chartData,
        targetTotalScores: totalScores,
        targetTotalMaxY: totalMaxY
      };
    }, [loadout, dbData, selectedCaseName]);

    // Apply the physics tween strictly to the "Total" view array
    const {
      enemies,
      chartData,
      targetTotalScores,
      targetTotalMaxY
    } = parsedData;
    const {
      animatedScores: totalScores,
      animatedMaxY: totalMaxY
    } = useTweenedData(targetTotalScores, targetTotalMaxY, 1000);
    const currentMaxY = isDetailedView ? DETAILED_MAX_Y : totalMaxY;

    // Map an enemy index to an x% inside a slightly inset band (3%..97%) so the first and
    // last enemy icons/points aren't shaved off at the plot edges by the container's overflow.
    const X_INSET = 3;
    const xAt = i => enemies.length > 1 ? X_INSET + i / (enemies.length - 1) * (100 - 2 * X_INSET) : 50;

    // Merge contiguous same-class enemy regions into blocks (for background bands + labels).
    const classBlocks = (() => {
      const regions = enemies.map((en, i) => {
        const here = xAt(i);
        const prev = i > 0 ? xAt(i - 1) : here;
        const next = i < enemies.length - 1 ? xAt(i + 1) : here;
        const left = i === 0 ? 0 : (prev + here) / 2;
        const right = i === enemies.length - 1 ? 100 : (here + next) / 2;
        return {
          cls: en.cls,
          left,
          right
        };
      });
      const blocks = [];
      regions.forEach(r => {
        const last = blocks[blocks.length - 1];
        if (last && last.cls === r.cls) last.right = r.right;else blocks.push({
          cls: r.cls,
          left: r.left,
          right: r.right
        });
      });
      return blocks;
    })();

    // --- TOOLTIP BUILDERS ---
    const getTooltip = (item, enemyIdx) => `
        <div class="flex flex-col font-sans" style="width: 220px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 ${enemyIdx !== null ? 'border-b border-white/10 pb-2 mb-2' : ''}">
                <img src="../common/icons/${item.icon}" class="w-6 h-6 object-contain" onerror="this.onerror=null;this.src='../common/icons/empty.png';" />
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">${item.name}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Base Score</div>
                </div>
            </div>
            ${enemyIdx !== null && enemies[enemyIdx] ? `
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Vs ${enemies[enemyIdx].name}</span>
                    <span class="text-white font-mono font-bold">${item.scores[enemyIdx] !== undefined ? item.scores[enemyIdx].toFixed(1) : '0.0'} / 5.0</span>
                </div>
            ` : ''}
        </div>
    `;
    const getTotalTooltip = enemyIdx => `
        <div class="flex flex-col font-sans" style="width: 220px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 ${enemyIdx !== null ? 'border-b border-white/10 pb-2 mb-2' : ''}">
                <div class="w-6 h-6 flex items-center justify-center bg-white/10 rounded-sm border border-white/20">
                    <i class="fas fa-layer-group text-white text-xs"></i>
                </div>
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">Total Loadout</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">Combined Base Score</div>
                </div>
            </div>
            ${enemyIdx !== null && enemies[enemyIdx] ? `
                <div class="flex justify-between items-center text-[11px] mt-1">
                    <span class="text-gray-500 uppercase text-[9px]">Vs ${enemies[enemyIdx].name}</span>
                    <span class="text-white font-mono font-bold">${totalScores[enemyIdx] !== undefined ? totalScores[enemyIdx].toFixed(1) : '0.0'} / ${(totalMaxY || 45).toFixed(1)}</span>
                </div>
            ` : ''}
        </div>
    `;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black overflow-hidden select-none",
      style: {
        isolation: 'isolate',
        fontFamily: "'Inter', sans-serif"
      },
      "data-tooltip-html": `<div style="width:230px;font-family:'Inter',sans-serif;margin:-8px;padding:4px">
                <div style="font-size:11px;font-weight:800;color:#eab308;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px">Base Scores</div>
                <p style="font-size:10px;color:#9ca3af;line-height:1.5;margin:0">This chart shows only each item's base score (0 to 5) against every enemy. It excludes the limited-use factor, ammo economy, and handling considerations. Those are applied elsewhere in the full power calculation.</p>
            </div>`,
      onMouseEnter: () => {
        if (!isMobile) setIsDetailedView(true);
      },
      onMouseLeave: () => {
        if (!isMobile) {
          setIsDetailedView(false);
          setHoveredItem(null);
          setHoveredEnemyIdx(null);
        }
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 text-[10px] uppercase tracking-[0.4em] text-white/20 z-50 pointer-events-none"
    }, "Field Stats"), /*#__PURE__*/React.createElement("div", {
      className: "absolute left-4 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none whitespace-nowrap transition-all duration-300"
    }, isDetailedView ? 'Base Score (Individual)' : 'Base Score (Total)'), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none"
    }, "Enemies"), /*#__PURE__*/React.createElement("div", {
      className: "absolute top-2 right-4 flex items-center gap-1 z-50 pointer-events-auto"
    }, chartData.map(item => {
      const isHovered = hoveredItem === item.name;
      const isDimmed = hoveredItem && !isHovered;
      return /*#__PURE__*/React.createElement("div", {
        key: `legend-${item.slot}`,
        className: "relative cursor-help p-1 transition-all duration-300 rounded",
        style: {
          opacity: isDimmed ? 0.3 : 1,
          backgroundColor: isHovered ? `${item.color}15` : 'transparent',
          borderBottom: `2px solid ${isHovered ? item.color : 'transparent'}`
        },
        onMouseEnter: () => setHoveredItem(item.name),
        onMouseLeave: () => setHoveredItem(null),
        "data-tooltip-html": `<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px; color: ${item.color};" class="text-[11px] font-bold uppercase tracking-widest drop-shadow-md">${item.name}</div>`
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        className: "w-4 h-4 object-contain transition-transform duration-300",
        style: {
          transform: isHovered ? 'scale(1.15)' : 'scale(1)'
        },
        alt: item.name,
        onError: e => {
          e.target.onerror = null;
          e.target.src = '../common/icons/empty.png';
        }
      }));
    })), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-16 pb-14 pl-16 pr-14 z-10 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full border-l border-b border-white/20 relative"
    }, GRID_PERCENTS.map((percent, index) => {
      const tickVal = percent / 100 * currentMaxY;
      return /*#__PURE__*/React.createElement("div", {
        key: index,
        className: `absolute w-full ${percent === 0 ? '' : 'border-t border-white/5'}`,
        style: {
          bottom: `${percent}%`
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "absolute -left-12 text-[9px] text-white/30 -translate-y-1/2 w-10 text-right font-mono transition-colors duration-300"
      }, tickVal.toFixed(1).replace('.0', '')));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-16 pb-14 pl-16 pr-14 z-20 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative"
    }, /*#__PURE__*/React.createElement("svg", {
      width: "100%",
      height: "100%",
      className: "overflow-visible absolute inset-0 pointer-events-none"
    }, /*#__PURE__*/React.createElement("g", null, classBlocks.map((b, bi) => {
      const COL = {
        light: 'rgba(234,179,8,0.10)',
        medium: 'rgba(249,115,22,0.10)',
        heavy: 'rgba(239,68,68,0.10)'
      };
      return COL[b.cls] ? /*#__PURE__*/React.createElement("rect", {
        key: `band-${bi}`,
        x: `${b.left}%`,
        y: "0%",
        width: `${Math.max(0, b.right - b.left)}%`,
        height: "100%",
        fill: COL[b.cls]
      }) : null;
    })), /*#__PURE__*/React.createElement("g", {
      style: {
        opacity: isDetailedView ? 0 : 1,
        transition: 'opacity 0.3s ease'
      }
    }, totalScores.map((score, i) => {
      if (i === 0) return null;
      const prevEnemy = enemies[i - 1];
      const currEnemy = enemies[i];

      // SAFETY CHECK: Prevent crash if animating during faction swap
      if (!prevEnemy || !currEnemy) return null;
      const x1 = xAt(i - 1);
      const x2 = xAt(i);
      const totY1 = 100 - totalScores[i - 1] / totalMaxY * 100;
      const totY2 = 100 - score / totalMaxY * 100;
      return /*#__PURE__*/React.createElement("line", {
        key: `tot-line-${prevEnemy.key}-${currEnemy.key}`,
        x1: `${x1}%`,
        y1: `${totY1}%`,
        x2: `${x2}%`,
        y2: `${totY2}%`,
        stroke: "#ffffff",
        strokeWidth: "1.5",
        strokeLinecap: "round"
        // Intentionally no coordinate CSS transitions here. It morphs via React ticks.
      });
    })), chartData.map(item => {
      const isHovered = hoveredItem === item.name;
      const isDimmed = hoveredItem && !isHovered;
      const lineOpacity = isDetailedView ? isHovered ? 1 : isDimmed ? 0.1 : 0.4 : 0;
      const lineWidth = isDetailedView ? isHovered ? 2 : 1 : 1;
      return /*#__PURE__*/React.createElement("g", {
        key: `group-lines-${item.slot}`
      }, item.scores.map((score, i) => {
        if (i === 0) return null;
        const prevEnemy = enemies[i - 1];
        const currEnemy = enemies[i];
        if (!prevEnemy || !currEnemy) return null;
        const x1 = xAt(i - 1);
        const x2 = xAt(i);
        const detY1 = 100 - item.scores[i - 1] / DETAILED_MAX_Y * 100;
        const detY2 = 100 - score / DETAILED_MAX_Y * 100;
        return /*#__PURE__*/React.createElement("line", {
          key: `line-${item.slot}-${prevEnemy.key}-${currEnemy.key}`,
          x1: `${x1}%`,
          y1: `${detY1}%`,
          x2: `${x2}%`,
          y2: `${detY2}%`,
          stroke: item.color,
          strokeWidth: lineWidth,
          opacity: lineOpacity,
          strokeLinecap: "round",
          style: {
            transition: 'opacity 0.3s ease, stroke-width 0.3s ease'
          }
        });
      }));
    }), chartData.map(item => {
      const isHovered = hoveredItem === item.name;
      const isDimmed = hoveredItem && !isHovered;
      const dotOpacity = isDetailedView ? isDimmed ? 0.15 : 1 : 0;
      return /*#__PURE__*/React.createElement("g", {
        key: `group-dots-${item.slot}`
      }, item.scores.map((score, i) => {
        const enemy = enemies[i];
        if (!enemy) return null;
        const x = xAt(i);
        const detY = 100 - score / DETAILED_MAX_Y * 100;
        return /*#__PURE__*/React.createElement("circle", {
          key: `dot-${item.slot}-${enemy.key}`,
          cx: `${x}%`,
          cy: `${detY}%`,
          r: isHovered ? 4 : 2.5,
          fill: item.color,
          opacity: dotOpacity,
          style: {
            transition: 'opacity 0.3s ease, r 0.3s ease'
          }
        });
      }));
    }), /*#__PURE__*/React.createElement("g", null, totalScores.map((score, i) => {
      const enemy = enemies[i];
      if (!enemy) return null;
      const x = xAt(i);
      const totY = 100 - score / totalMaxY * 100;
      return /*#__PURE__*/React.createElement("circle", {
        key: `tot-dot-${enemy.key}`,
        cx: `${x}%`,
        cy: `${totY}%`,
        r: 3,
        fill: "#ffffff",
        style: {
          opacity: isDetailedView ? 0 : 1,
          transition: 'opacity 0.3s ease'
        }
      });
    }))), classBlocks.map((b, bi) => ['light', 'medium', 'heavy'].includes(b.cls) ? /*#__PURE__*/React.createElement("div", {
      key: `clslbl-${bi}`,
      className: "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center pointer-events-none select-none z-10",
      style: {
        left: `${(b.left + b.right) / 2}%`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-white/15 font-black uppercase tracking-[0.25em] whitespace-nowrap",
      style: {
        fontSize: '2.4rem',
        fontFamily: 'Inter, sans-serif'
      }
    }, b.cls)) : null), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 z-40 pointer-events-none"
    }, totalScores.map((score, i) => {
      const enemy = enemies[i];
      if (!enemy) return null;
      const x = xAt(i);
      const y = 100 - score / totalMaxY * 100;
      return /*#__PURE__*/React.createElement("div", {
        key: `hit-tot-${enemy.key}`,
        className: "absolute w-10 h-10 transform -translate-x-1/2 -translate-y-1/2 cursor-help",
        style: {
          left: `${x}%`,
          top: `${y}%`,
          pointerEvents: !isDetailedView ? 'auto' : 'none'
        },
        onMouseEnter: () => setHoveredEnemyIdx(i),
        onMouseLeave: () => setHoveredEnemyIdx(null),
        "data-tooltip-html": getTotalTooltip(i)
      });
    }), chartData.map(item => item.scores.map((score, i) => {
      const enemy = enemies[i];
      if (!enemy) return null;
      const x = xAt(i);
      const y = 100 - score / DETAILED_MAX_Y * 100;
      return /*#__PURE__*/React.createElement("div", {
        key: `hit-det-${item.slot}-${enemy.key}`,
        className: "absolute w-8 h-8 transform -translate-x-1/2 -translate-y-1/2 cursor-help",
        style: {
          left: `${x}%`,
          top: `${y}%`,
          pointerEvents: isDetailedView ? 'auto' : 'none'
        },
        onMouseEnter: () => {
          setHoveredItem(item.name);
          setHoveredEnemyIdx(i);
        },
        onMouseLeave: () => {
          setHoveredItem(null);
          setHoveredEnemyIdx(null);
        },
        "data-tooltip-html": getTooltip(item, i)
      });
    }))))), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-0 left-0 right-0 h-14 pl-16 pr-14 z-50 pointer-events-auto",
      onMouseEnter: () => {
        // Force the chart to collapse back to the Total view when inspecting the axis
        setIsDetailedView(false);
        setHoveredItem(null);
        setHoveredEnemyIdx(null);
      },
      onMouseLeave: () => {
        if (!isMobile) setIsDetailedView(true);
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative"
    }, enemies.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-white/10 font-normal"
    }, "Awaiting Faction Data") : enemies.map((enemy, i) => {
      const x = xAt(i);
      return /*#__PURE__*/React.createElement("div", {
        key: `enemy-${enemy.key}`,
        className: "absolute top-1/2 flex items-center justify-center cursor-help",
        style: {
          left: `${x.toFixed(2)}%`,
          transform: 'translate(-50%, -50%)',
          transition: 'left 0.4s cubic-bezier(0.25, 1, 0.5, 1)'
        },
        "data-tooltip-html": `<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;" class="text-[12px] text-yellow-500 font-bold uppercase tracking-widest">${enemy.name.toUpperCase()}</div>`
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${enemy.icon}`,
        className: "w-6 h-6 object-contain transition-transform hover:scale-125 filter drop-shadow-md",
        alt: enemy.name,
        onError: e => {
          e.target.onerror = null;
          e.target.src = '../common/icons/empty.png';
        }
      }));
    }))));
  };
}

/* ── sustain_chart.jsx ─────────────────────────────────────────────── */
{
  window.SustainChart = ({
    loadout,
    dbData,
    faction
  }) => {
    const [isDetailedView, setIsDetailedView] = React.useState(false);
    const [hoveredEntity, setHoveredEntity] = React.useState(null);

    // --- 1. METRIC DEFINITIONS & DESCRIPTIONS ---
    const METRICS = [{
      key: 'limited_use',
      name: 'Limited Use',
      color: '#f59e0b',
      // Amber
      icon: 'fa-hourglass-half',
      description: "How available the item is throughout a mission. 1.0 means always ready. Lower values mean long cooldowns or limited charges reduce your effective uptime — e.g. 0.80 means 20% of the time you're waiting."
    }, {
      key: 'ammo_economy',
      name: 'Ammo Economy',
      color: '#10b981',
      // Emerald
      icon: 'fa-boxes-stacked',
      description: "How long your ammo lasts before you need a resupply. 1.0 means you rarely run dry. Lower values mean you burn through ammo fast — e.g. 0.80 means roughly 20% of your combat time is spent without ammunition."
    }, {
      key: 'handling',
      name: 'Handling',
      color: '#06b6d4',
      // Cyan
      icon: 'fa-crosshairs',
      description: "How efficiently you can use the item under pressure. 1.0 means perfect accuracy and ergonomics. Lower values account for recoil, slow ADS, or awkward deployment — e.g. 0.80 means roughly 20% of your damage is lost to handling difficulty."
    }];
    const maxY = 1.0;
    const ticks = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0];

    // --- 2. DYNAMIC SYNERGY & BUFF SCANNING ---
    // Leverage the central ConditionEngine to avoid hardcoding logic
    const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction) : {
      flags: {}
    };
    const flags = conditions.flags;

    // Generic fallback scanner for future-proofing DB-driven multiplier columns
    const activeBuffs = [];
    Object.entries(loadout).forEach(([equippedSlot, equippedItem]) => {
      if (!equippedItem || !equippedItem.item) return;
      METRICS.forEach(m => {
        const multKey = `${m.key}_mult`;
        if (equippedItem[multKey] && !isNaN(parseFloat(equippedItem[multKey]))) {
          activeBuffs.push({
            source: equippedItem.item,
            targetSlot: equippedItem.buff_target_slot ? equippedItem.buff_target_slot.toLowerCase() : 'all',
            stat: m.key,
            multiplier: parseFloat(equippedItem[multKey])
          });
        }
      });
    });

    // --- 3. DATA EXTRACTION & MODIFICATION ---
    const loadoutRows = dbData?.loadout_items || [];
    const chartData = [];
    if (loadoutRows.length > 0) {
      Object.entries(loadout).forEach(([slot, loadItem]) => {
        if (!loadItem || !loadItem.item) return;
        const itemNameUpper = loadItem.item.toUpperCase();
        const matches = loadoutRows.filter(r => (r.item || '').toUpperCase() === itemNameUpper);
        if (matches.length > 0) {
          // A. Extract Base Values (pre-merged by server)
          const extractBase = key => {
            const vals = matches.map(r => parseFloat(r[key])).filter(v => !isNaN(v));
            return vals.length > 0 ? Math.max(...vals) : 1.0;
          };
          let baseLu = extractBase('limited_use');
          let baseAe = extractBase('ammo_economy');
          let baseHn = extractBase('handling');

          // B. Identify Item Architecture
          const type = (loadItem.type || '').toLowerCase();
          const checkFlag = v => v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
          const isSupportWeapon = checkFlag(loadItem.support_weapon);
          const hasBackpack = checkFlag(loadItem.backpack);
          const isSupportWithoutBackpack = type === 'stratagem' && isSupportWeapon && !hasBackpack;

          // C. Apply ConditionEngine Flags (Synergies dynamically boost the specific stats)
          if (flags.peakPhysique && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
            baseHn = 1.0; // Normalised handling
          }
          if (flags.supplyPack && ['primary', 'secondary', 'grenade'].includes(type)) {
            baseAe = 1.0; // Ammo constraints neutralised
          }
          if (flags.siegeReady && (type === 'primary' || type === 'secondary' || isSupportWithoutBackpack)) {
            baseAe = (1.0 + baseAe) / 2.0; // Ammo economy scaled upwards
          }

          // D. Apply Generic DB Multipliers (if any exist on the item)
          let luMult = 1.0,
            aeMult = 1.0,
            hnMult = 1.0;
          activeBuffs.forEach(buff => {
            if (buff.targetSlot === 'all' || buff.targetSlot === slot.toLowerCase()) {
              if (buff.stat === 'limited_use') luMult *= buff.multiplier;
              if (buff.stat === 'ammo_economy') aeMult *= buff.multiplier;
              if (buff.stat === 'handling') hnMult *= buff.multiplier;
            }
          });

          // Final clamp to ensure no metric exceeds perfect 100% efficiency
          chartData.push({
            slot,
            name: loadItem.item,
            metrics: {
              limited_use: Math.min(1.0, baseLu * luMult),
              ammo_economy: Math.min(1.0, baseAe * aeMult),
              handling: Math.min(1.0, baseHn * hnMult)
            }
          });
        }
      });
    }

    // --- 4. AVERAGE CALCULATION & MULTIPLIER ---
    const averages = METRICS.map(m => {
      if (chartData.length === 0) return 0;
      const sum = chartData.reduce((acc, item) => acc + item.metrics[m.key], 0);
      return sum / chartData.length;
    });
    const sustainMultiplier = chartData.length > 0 ? averages[0] * averages[1] * averages[2] : 0;

    // Combine standard metrics with the new Sustain Multiplier for rendering
    const DISPLAY_BARS = [...METRICS.map((m, i) => ({
      ...m,
      value: averages[i],
      isMultiplier: false,
      index: i
    })), {
      key: 'sustain_multiplier',
      name: 'Sustain Multiplier',
      color: '#eab308',
      // Solid Gold/Yellow
      icon: 'fa-bolt',
      value: sustainMultiplier,
      description: "Your loadout's overall combat uptime. Calculated by multiplying the averages of Limited Use, Ammo Economy, and Handling. A value of 0.900 means your loadout operates at 90% efficiency — the remaining 10% is lost to cooldowns, ammo shortages, and handling penalties.",
      isMultiplier: true
    }];

    // --- 5. DYNAMIC TEXT ANALYSIS ---
    let sustainTitle = "Awaiting Data";
    let sustainDesc = "Deploy assets into loadout slots to calculate sustain metrics.";
    let titleColor = "text-white/40";
    if (chartData.length > 0) {
      const perc = (sustainMultiplier * 100).toFixed(1);
      if (sustainMultiplier >= 0.95) {
        sustainTitle = "High Endurance";
        titleColor = "text-[#10b981]"; // Emerald
        sustainDesc = `This loadout can survive extended engagements with ${perc}% optimal uptime. Ammunition and cooldown limits will rarely throttle your combat effectiveness. Excellent for protracted firefights.`;
      } else if (sustainMultiplier >= 0.90) {
        sustainTitle = "Medium Endurance";
        titleColor = "text-[#f59e0b]"; // Amber
        sustainDesc = `Indicates reliable combat uptime (${perc}%). You may occasionally experience downtime waiting for cooldowns or searching for ammunition during heavy sustained firefights.`;
      } else {
        sustainTitle = "Low Endurance";
        titleColor = "text-[#ef4444]"; // Red
        sustainDesc = `Warns of an ammo-hungry or heavily restricted build (${perc}% uptime). You will frequently run dry or wait on long cooldowns. Trigger discipline and careful stratagem pacing is essential.`;
      }
    }

    // --- 6. TOOLTIP BUILDER ---
    const getBarTooltip = bar => `
        <div class="flex flex-col font-sans" style="width: 250px; font-family: 'Inter', sans-serif; margin: -8px; padding: 2px;">
            <div class="flex items-center gap-3 border-b border-white/10 pb-2 mb-2">
                <div class="w-1.5 h-8 rounded-full" style="background-color: ${bar.color}"></div>
                <div class="flex flex-col">
                    <div class="font-bold text-white uppercase text-[13px] tracking-tight leading-none">${bar.isMultiplier ? 'Overall Factor' : 'Loadout Average'}</div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-1">${bar.name}</div>
                </div>
            </div>
            <div class="flex justify-between items-center text-[11px] mb-2 border-b border-white/5 pb-2">
                <span class="text-gray-500 uppercase text-[9px]">Modified Index</span>
                <span class="text-white font-bold">${bar.value.toFixed(3)} / 1.000</span>
            </div>
            <div class="text-[10px] text-gray-300 leading-snug">
                ${bar.description}
            </div>
        </div>
    `;
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative flex flex-col bg-black overflow-hidden select-none font-sans",
      style: {
        isolation: 'isolate',
        fontFamily: "'Inter', sans-serif"
      },
      onMouseEnter: () => setIsDetailedView(true),
      onMouseLeave: () => {
        setIsDetailedView(false);
        setHoveredEntity(null);
      },
      onClick: e => {
        // Only toggle on mobile if tapping empty space (not a bar hitbox or interactive element)
        if (window.innerWidth < 768 && !e.target.closest('[data-hitbox]')) {
          setIsDetailedView(prev => !prev);
        }
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute top-3 left-3 text-[10px] uppercase tracking-[0.4em] text-white/20 z-50 pointer-events-none"
    }, "Sustain Index"), /*#__PURE__*/React.createElement("div", {
      className: `md:hidden absolute top-2 right-3 z-50 pointer-events-none text-right`
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-2xl tabular-nums font-bold tracking-tight text-white"
    }, chartData.length > 0 ? sustainMultiplier.toFixed(3) : '—'), /*#__PURE__*/React.createElement("div", {
      className: `text-[8px] uppercase tracking-widest ${titleColor}`
    }, sustainTitle)), /*#__PURE__*/React.createElement("div", {
      className: "absolute left-4 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 origin-center text-[8px] uppercase tracking-[0.3em] text-white/10 z-50 pointer-events-none whitespace-nowrap transition-all duration-300"
    }, isDetailedView ? 'Individual Factors' : 'Combined Multiplier'), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-16 pb-14 pl-16 md:right-[38%] z-10 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full border-l border-b border-white/20 relative"
    }, ticks.map((tick, index) => /*#__PURE__*/React.createElement("div", {
      key: index,
      className: `absolute w-full ${index === 0 ? '' : 'border-t border-white/5'}`,
      style: {
        bottom: `${tick / maxY * 100}%`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute -left-12 text-[9px] text-white/30 -translate-y-1/2 w-10 text-right transition-colors duration-300"
    }, tick.toFixed(1)))))), /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 pt-16 pb-14 pl-16 md:right-[38%] z-20 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative"
    }, DISPLAY_BARS.map(bar => {
      const hPerc = bar.value / maxY * 100;
      const isHovered = hoveredEntity === `bar_${bar.key}`;
      const isDimmed = hoveredEntity && !isHovered;
      const formattedValue = bar.value.toFixed(3);

      // Determine position and visibility based on view state
      let targetLeft = '50%';
      let targetOpacity = 1;
      let targetScaleX = 1;
      if (bar.isMultiplier) {
        targetLeft = '50%';
        targetOpacity = !isDetailedView ? isDimmed ? 0.3 : 0.9 : 0;
        targetScaleX = !isDetailedView ? 1 : 1.5;
      } else {
        // Target positions for the 3 individual bars
        const positions = [20, 50, 80];
        targetLeft = isDetailedView ? `${positions[bar.index]}%` : '50%';
        targetOpacity = isDetailedView ? isDimmed ? 0.3 : 0.9 : 0;
        targetScaleX = isDetailedView ? 1 : 0.5;
      }
      return /*#__PURE__*/React.createElement("div", {
        key: `bar-wrapper-${bar.key}`,
        className: "absolute top-0 bottom-0 pointer-events-none z-30 transition-all duration-300 ease-in-out",
        style: {
          left: targetLeft
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute bottom-0 rounded-t-sm flex items-center justify-center overflow-hidden transition-all duration-300 ease-in-out",
        style: {
          width: '44px',
          height: `${hPerc}%`,
          backgroundColor: bar.color,
          opacity: targetOpacity,
          transform: `translateX(-50%) scaleX(${targetScaleX})`,
          boxShadow: isHovered ? `0 0 20px ${bar.color}40` : 'none'
        }
      }, hPerc > 10 && targetOpacity > 0.1 && /*#__PURE__*/React.createElement("span", {
        className: "text-white font-bold text-[10px] drop-shadow-md select-none tracking-wider"
      }, formattedValue)), /*#__PURE__*/React.createElement("div", {
        "data-hitbox": "true",
        className: "absolute bottom-0 w-16 -translate-x-1/2 cursor-help",
        style: {
          height: '100%',
          pointerEvents: targetOpacity > 0.5 ? 'auto' : 'none'
        },
        onMouseEnter: () => setHoveredEntity(`bar_${bar.key}`),
        onMouseLeave: () => setHoveredEntity(null),
        "data-tooltip-html": getBarTooltip(bar),
        onClick: e => {
          e.stopPropagation();
          if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(getBarTooltip(bar));
        },
        onTouchStart: e => {
          e.stopPropagation();
          if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(getBarTooltip(bar));
        }
      }));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-0 left-0 right-0 md:right-[38%] h-14 pl-16 z-50 pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full relative"
    }, DISPLAY_BARS.map(bar => {
      let targetLeft = '50%';
      let targetOpacity = 1;
      if (bar.isMultiplier) {
        targetLeft = '50%';
        targetOpacity = !isDetailedView ? 1 : 0;
      } else {
        const positions = [20, 50, 80];
        targetLeft = isDetailedView ? `${positions[bar.index]}%` : '50%';
        targetOpacity = isDetailedView ? 1 : 0;
      }
      return /*#__PURE__*/React.createElement("div", {
        key: `metric-label-${bar.key}`,
        className: "absolute top-1/2 flex flex-col items-center justify-center pointer-events-none transition-all duration-300 ease-in-out",
        style: {
          left: targetLeft,
          transform: `translate(-50%, -50%)`,
          opacity: targetOpacity
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${bar.icon} text-[12px] mb-1`,
        style: {
          color: bar.color
        }
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] uppercase tracking-widest whitespace-nowrap text-white/50"
      }, bar.name));
    }), chartData.length === 0 && /*#__PURE__*/React.createElement("div", {
      className: "absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-[10px] uppercase tracking-widest text-white/10"
    }, "Awaiting Faction Data"))), /*#__PURE__*/React.createElement("div", {
      className: "hidden md:flex absolute inset-0 pt-16 pb-14 left-[62%] pr-8 flex-col justify-center z-30 pointer-events-none transition-opacity duration-300 ease-in-out",
      style: {
        opacity: hoveredEntity ? 0.3 : 1
      } // Dims slightly only when a tooltip is active to reduce noise
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-l border-white/10 pl-6 flex flex-col"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1"
    }, "Overall Sustain"), /*#__PURE__*/React.createElement("div", {
      className: "text-5xl text-white tracking-tighter drop-shadow-lg mb-2 flex items-baseline gap-1"
    }, chartData.length > 0 ? sustainMultiplier.toFixed(3) : "0.000", chartData.length > 0 && /*#__PURE__*/React.createElement("span", {
      className: "text-sm font-bold text-white/30 uppercase tracking-widest"
    }, "IDX")), /*#__PURE__*/React.createElement("div", {
      className: `text-xs font-bold uppercase tracking-widest mb-2 ${titleColor} drop-shadow-sm`
    }, sustainTitle), /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] text-gray-400 leading-relaxed max-w-xs pr-2"
    }, sustainDesc))));
  };
}

/* ── loadout_export.jsx ────────────────────────────────────────────── */
{
  const BLANK_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
  const getExportDate = () => {
    const d = new Date();
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

  // ═══════════════════════════════════════════════════════════════
  //  MULTI-LOADOUT INFOGRAPHIC
  // ═══════════════════════════════════════════════════════════════

  const MultiLoadoutInfographic = ({
    loadouts,
    title
  }) => /*#__PURE__*/React.createElement("div", {
    className: "flex flex-col gap-1 p-8",
    style: {
      fontFamily: '"Inter", sans-serif',
      background: 'rgb(5,5,5)',
      width: '580px'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "flex justify-between items-center pb-4 mb-2",
    style: {
      borderBottom: '1px solid #1a1a1a'
    }
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-3xl text-white tracking-[0.12em]"
  }, title || 'My Loadouts'), /*#__PURE__*/React.createElement("span", {
    className: "text-[11px] text-gray-600 shrink-0 ml-4"
  }, getExportDate())), loadouts.map((l, i) => /*#__PURE__*/React.createElement("div", {
    key: l.id || i,
    className: "flex items-center gap-3 rounded px-3 py-2",
    style: {
      background: '#000',
      border: '1px solid #111'
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: `../common/icons/${l.factionIcon || 'super_earth.png'}`,
    className: "w-9 h-9 object-contain shrink-0",
    onError: e => {
      e.target.onerror = null;
      e.target.src = BLANK_PNG;
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "w-32 shrink-0 text-[13px] text-white leading-snug break-words"
  }, l.name), /*#__PURE__*/React.createElement("div", {
    className: "flex items-center gap-0.5 shrink-0",
    style: {
      flexWrap: 'nowrap'
    }
  }, (l.items || []).map((item, idx) => /*#__PURE__*/React.createElement("div", {
    key: idx,
    style: {
      position: 'relative',
      display: 'inline-flex',
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: `../common/icons/${item.icon || 'super_earth.png'}`,
    className: "w-8 h-8 object-contain shrink-0",
    onError: e => {
      e.target.onerror = null;
      e.target.src = BLANK_PNG;
    }
  }), window.ArmourClassDots && window.ArmourClassDots({
    name: item.name,
    size: 5,
    inset: 0
  })))))));

  // ═══════════════════════════════════════════════════════════════
  //  QUICK SNAPSHOT — vertical column, white text, black bg
  // ═══════════════════════════════════════════════════════════════

  // Shared armour-class dots (red, thin white border): Light=1, Medium=2, Heavy=3, drawn as an
  // inverted triangle (2 over 1). Self-filtering: returns null for any name without a
  // "(LIGHT/MEDIUM/HEAVY)" suffix, so it can be dropped on any icon and only armour shows dots.
  // Global (window.*) so loadout_manager.jsx and mobile_layout.jsx reuse the same renderer.
  window.ArmourClassDots = ({
    name,
    size = 9,
    inset = 2
  }) => {
    const n = /\(HEAVY\)/i.test(name || '') ? 3 : /\(MEDIUM\)/i.test(name || '') ? 2 : /\(LIGHT\)/i.test(name || '') ? 1 : 0;
    if (!n) return null;
    const dot = {
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: '50%',
      background: '#dc2626',
      border: '1px solid #ffffff',
      boxSizing: 'border-box',
      display: 'block'
    };
    return /*#__PURE__*/React.createElement("div", {
      style: {
        position: 'absolute',
        top: `${inset}px`,
        right: `${inset}px`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '2px',
        pointerEvents: 'none',
        zIndex: 5
      }
    }, n >= 2 ? /*#__PURE__*/React.createElement("div", {
      style: {
        display: 'flex',
        gap: '2px'
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: dot
    }), /*#__PURE__*/React.createElement("span", {
      style: dot
    })) : /*#__PURE__*/React.createElement("span", {
      style: dot
    }), n === 3 && /*#__PURE__*/React.createElement("span", {
      style: dot
    }));
  };
  const SnapshotCard = ({
    faction,
    caseName,
    loadout,
    caseIcon: caseIconProp
  }) => {
    const items = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'].map(slot => loadout[slot]).filter(Boolean);
    const caseIcon = caseIconProp || (caseName || 'normal').toLowerCase().replace(/ /g, '_') + '.png';
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col",
      style: {
        fontFamily: '"Inter", sans-serif',
        background: '#000',
        width: '500px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center gap-4 px-5",
      style: {
        background: '#000',
        minHeight: '72px'
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${faction || 'bugs'}.png`,
      className: "object-contain shrink-0",
      style: {
        width: '56px',
        height: '56px'
      },
      onError: e => {
        e.target.onerror = null;
        e.target.src = BLANK_PNG;
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[24px] text-white uppercase tracking-wider"
    }, faction)), /*#__PURE__*/React.createElement("div", {
      style: {
        height: '2px',
        background: '#111'
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center gap-4 px-5",
      style: {
        background: '#000',
        minHeight: '72px'
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${caseIcon}`,
      className: "object-contain shrink-0",
      style: {
        width: '56px',
        height: '56px'
      },
      onError: e => {
        e.target.onerror = null;
        e.target.src = BLANK_PNG;
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[24px] text-white",
      style: {
        overflowWrap: 'break-word'
      }
    }, caseName || 'Normal')), /*#__PURE__*/React.createElement("div", {
      style: {
        height: '4px',
        background: '#222'
      }
    }), items.map((item, idx) => /*#__PURE__*/React.createElement(React.Fragment, {
      key: idx
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-4 px-5",
      style: {
        background: '#000',
        minHeight: '72px'
      }
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${item.icon || 'super_earth.png'}`,
      className: "object-contain shrink-0",
      style: {
        width: '56px',
        height: '56px'
      },
      onError: e => {
        e.target.onerror = null;
        e.target.src = BLANK_PNG;
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[24px] text-white min-w-0 flex-1",
      style: {
        overflowWrap: 'break-word'
      }
    }, item.item)), idx < items.length - 1 && /*#__PURE__*/React.createElement("div", {
      style: {
        height: '2px',
        background: '#0a0a0a'
      }
    }))));
  };

  // ═══════════════════════════════════════════════════════════════
  //  EXPORT SELECTION PANEL — faction-grouped, all icons shown
  // ═══════════════════════════════════════════════════════════════

  const FACTION_ORDER = ['generic', 'bugs', 'bots', 'squids'];
  const ExportSelectionPanel = ({
    isOpen,
    onClose,
    savedLoadouts,
    onExport
  }) => {
    const [selected, setSelected] = React.useState(new Set());
    const [title, setTitle] = React.useState('My Loadouts');
    const toggle = id => setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);else next.add(id);
      return next;
    });
    const selectAll = () => setSelected(new Set(savedLoadouts.map(l => l.id)));
    const selectNone = () => setSelected(new Set());

    // Group by faction
    const grouped = React.useMemo(() => {
      const map = {};
      FACTION_ORDER.forEach(f => {
        map[f] = [];
      });
      savedLoadouts.forEach(l => {
        const f = (l.faction || 'generic').toLowerCase();
        if (!map[f]) map[f] = [];
        map[f].push(l);
      });
      return map;
    }, [savedLoadouts]);
    if (!isOpen) return null;
    const overLimit = selected.size > 25;
    return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[3000] flex items-center justify-center bg-black/80",
      onClick: onClose
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-[#0a0a0a] border border-[#222] rounded-lg w-[500px] max-h-[80vh] flex flex-col shadow-2xl",
      onClick: e => e.stopPropagation(),
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between p-4 border-b border-[#222]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-image text-yellow-500"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[13px] text-white uppercase tracking-wider"
    }, "Export Loadouts")), /*#__PURE__*/React.createElement("button", {
      onClick: onClose,
      className: "text-gray-500 hover:text-white text-xl"
    }, "\xD7")), /*#__PURE__*/React.createElement("div", {
      className: "px-4 pt-3"
    }, /*#__PURE__*/React.createElement("input", {
      type: "text",
      value: title,
      onChange: e => setTitle(e.target.value),
      placeholder: "Image title...",
      className: "w-full bg-black border border-[#222] rounded px-3 py-2 text-[13px] text-white outline-none focus:border-yellow-500/50",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-3 px-4 pt-3"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: selectAll,
      className: "text-[10px] text-yellow-500 hover:text-yellow-300 uppercase tracking-wider"
    }, "Select all"), /*#__PURE__*/React.createElement("span", {
      className: "text-gray-700"
    }, "|"), /*#__PURE__*/React.createElement("button", {
      onClick: selectNone,
      className: "text-[10px] text-gray-500 hover:text-gray-300 uppercase tracking-wider"
    }, "Clear"), /*#__PURE__*/React.createElement("span", {
      className: "ml-auto text-[10px] text-gray-600"
    }, selected.size, " selected")), overLimit && /*#__PURE__*/React.createElement("div", {
      className: "mx-4 mt-2 px-3 py-2 bg-red-900/20 border border-red-500/30 rounded text-[10px] text-red-400 flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-exclamation-triangle"
    }), /*#__PURE__*/React.createElement("span", null, "Exporting more than 25 loadouts may fail due to browser image size limits. Try selecting fewer.")), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto p-4 space-y-4 thin-scrollbar"
    }, FACTION_ORDER.map(fKey => {
      const items = grouped[fKey];
      if (!items || items.length === 0) return null;
      return /*#__PURE__*/React.createElement("div", {
        key: fKey
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-gray-500 uppercase tracking-[0.2em] border-b border-gray-800/50 pb-1 mb-1.5"
      }, fKey), /*#__PURE__*/React.createElement("div", {
        className: "space-y-1"
      }, items.map(l => /*#__PURE__*/React.createElement("div", {
        key: l.id,
        onClick: () => toggle(l.id),
        className: `flex items-center gap-2 p-1.5 rounded cursor-pointer border transition-colors ${selected.has(l.id) ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-black border-transparent hover:border-[#222]'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: `w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${selected.has(l.id) ? 'bg-yellow-500 border-yellow-500' : 'border-gray-600'}`
      }, selected.has(l.id) && /*#__PURE__*/React.createElement("i", {
        className: "fas fa-check text-[8px] text-black"
      })), /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${l.factionIcon || 'super_earth.png'}`,
        className: "w-5 h-5 object-contain shrink-0"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] text-gray-300 w-28 shrink-0 leading-tight break-words",
        style: {
          fontFamily: '"Inter", sans-serif'
        }
      }, l.name), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-0.5 flex-grow min-w-0 flex-wrap"
      }, (l.items || []).map((item, idx) => /*#__PURE__*/React.createElement("img", {
        key: idx,
        src: `../common/icons/${item.icon}`,
        className: "w-5 h-5 object-contain"
      })))))));
    })), /*#__PURE__*/React.createElement("div", {
      className: "p-4 border-t border-[#222]"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        onExport(Array.from(selected), title);
        onClose();
      },
      disabled: selected.size === 0,
      className: `w-full py-2.5 rounded text-[12px] uppercase tracking-wider font-medium transition-all ${selected.size > 0 ? 'bg-yellow-500 hover:bg-yellow-600 text-black' : 'bg-gray-800 text-gray-600 cursor-not-allowed'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-image mr-2"
    }), "Export ", selected.size, " Loadout", selected.size !== 1 ? 's' : '', " to Clipboard")))), document.body);
  };

  // ═══════════════════════════════════════════════════════════════
  //  MAIN EXPORT BUTTONS
  // ═══════════════════════════════════════════════════════════════

  window.LoadoutExportButtons = () => {
    const containerRef = React.useRef(null);
    const [status, setStatus] = React.useState('idle');
    const [snapStatus, setSnapStatus] = React.useState('idle');
    const [showPanel, setShowPanel] = React.useState(false);
    const [renderData, setRenderData] = React.useState(null);
    const getSavedLoadouts = () => {
      try {
        return JSON.parse(localStorage.getItem(window.LOCAL_STORAGE_KEY) || '[]');
      } catch {
        return [];
      }
    };

    // --- INFOGRAPHIC EXPORT ---
    const handleInfographicExport = (selectedIds, title) => {
      const allLoadouts = getSavedLoadouts();
      const toExport = allLoadouts.filter(l => selectedIds.includes(l.id)).sort((a, b) => FACTION_ORDER.indexOf((a.faction || 'generic').toLowerCase()) - FACTION_ORDER.indexOf((b.faction || 'generic').toLowerCase()));
      if (toExport.length === 0) return;
      setStatus('exporting');
      setRenderData(null);
      setTimeout(() => setRenderData({
        loadouts: toExport,
        title
      }), 50);
    };
    React.useEffect(() => {
      if (renderData && status === 'exporting' && containerRef.current) {
        const timer = setTimeout(async () => {
          try {
            const numLoadouts = renderData.loadouts.length;
            const pixelRatio = numLoadouts > 20 ? 1 : numLoadouts > 10 ? 1.5 : 2;
            const blob = await window.htmlToImage.toBlob(containerRef.current, {
              backgroundColor: 'rgb(5,5,5)',
              pixelRatio,
              skipFonts: true,
              imagePlaceholder: BLANK_PNG
            });
            if (!blob) throw new Error('Capture returned null');
            if (navigator.clipboard?.write) {
              await navigator.clipboard.write([new ClipboardItem({
                'image/png': blob
              })]);
            }
            setStatus('success');
            setTimeout(() => setStatus('idle'), 2500);
          } catch (err) {
            console.error("Infographic export failed:", err);
            try {
              const blob = await window.htmlToImage.toBlob(containerRef.current, {
                backgroundColor: 'rgb(5,5,5)',
                pixelRatio: 1,
                skipFonts: true,
                imagePlaceholder: BLANK_PNG
              });
              if (blob) {
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'loadouts.png';
                a.click();
                URL.revokeObjectURL(url);
              }
            } catch (e2) {
              console.error("Download fallback failed:", e2);
            }
            setStatus('idle');
          } finally {
            setRenderData(null);
          }
        }, 300);
        return () => clearTimeout(timer);
      }
    }, [renderData, status]);

    // --- QUICK SNAPSHOT ---
    const handleSnapshot = async () => {
      if (!window.htmlToImage) return;
      setSnapStatus('exporting');
      try {
        const stored = sessionStorage.getItem('helldivers-builder-selections');
        const parsed = stored ? JSON.parse(stored) : {};
        const faction = parsed.faction || 'bugs';
        const caseName = parsed.caseName || 'Normal';
        const selections = parsed.selections || {};
        let caseIcon = null;
        if (window.dbData?.enemy_cases) {
          const caseRow = window.dbData.enemy_cases.find(c => c.case_name === caseName && c.icon);
          if (caseRow) caseIcon = caseRow.icon;
        }
        const loadout = {};
        if (window.dbData?.loadout_items) {
          ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'].forEach(slot => {
            const itemName = selections[slot];
            if (itemName) {
              const match = window.dbData.loadout_items.find(i => (i.item || '').toUpperCase() === itemName.toUpperCase());
              if (match) loadout[slot] = match;
            }
          });
        }
        const tempDiv = document.createElement('div');
        tempDiv.style.cssText = 'position:fixed;top:20000px;left:20000px;pointer-events:none;z-index:-9999;';
        document.body.appendChild(tempDiv);
        const root = ReactDOM.createRoot(tempDiv);
        root.render(React.createElement(SnapshotCard, {
          faction,
          caseName,
          loadout,
          caseIcon
        }));
        await new Promise(r => setTimeout(r, 200));
        const target = tempDiv.firstChild || tempDiv;
        const blob = await window.htmlToImage.toBlob(target, {
          backgroundColor: '#000',
          pixelRatio: 2,
          skipFonts: true,
          imagePlaceholder: BLANK_PNG
        });
        if (navigator.clipboard?.write && blob) {
          await navigator.clipboard.write([new ClipboardItem({
            'image/png': blob
          })]);
        }
        root.unmount();
        document.body.removeChild(tempDiv);
        setSnapStatus('success');
        setTimeout(() => setSnapStatus('idle'), 2500);
      } catch (err) {
        console.error("Snapshot failed:", err);
        setSnapStatus('idle');
      }
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      onClick: () => setShowPanel(true),
      disabled: status === 'exporting',
      title: "Export selected loadouts as image",
      className: `w-8 h-8 flex items-center justify-center rounded transition-all border border-transparent ${status === 'success' ? 'text-emerald-400 bg-emerald-900/20' : status === 'exporting' ? 'text-yellow-400 bg-yellow-900/20' : 'text-pink-400 hover:text-white bg-pink-900/20 hover:bg-pink-900/40'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${status === 'exporting' ? 'fa-spinner fa-spin' : status === 'success' ? 'fa-check' : 'fa-image'} text-sm`
    })), /*#__PURE__*/React.createElement("button", {
      onClick: handleSnapshot,
      disabled: snapStatus === 'exporting',
      title: "Copy current loadout to clipboard",
      className: `w-8 h-8 flex items-center justify-center rounded transition-all border border-transparent ${snapStatus === 'success' ? 'text-emerald-400 bg-emerald-900/20' : snapStatus === 'exporting' ? 'text-yellow-400 bg-yellow-900/20' : 'text-blue-400 hover:text-white bg-blue-900/20 hover:bg-blue-900/40'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${snapStatus === 'exporting' ? 'fa-spinner fa-spin' : snapStatus === 'success' ? 'fa-check' : 'fa-camera'} text-sm`
    })), /*#__PURE__*/React.createElement(ExportSelectionPanel, {
      isOpen: showPanel,
      onClose: () => setShowPanel(false),
      savedLoadouts: getSavedLoadouts(),
      onExport: handleInfographicExport
    }), /*#__PURE__*/React.createElement("div", {
      className: "fixed top-[20000px] left-[20000px] pointer-events-none z-[-9999]"
    }, /*#__PURE__*/React.createElement("div", {
      ref: containerRef
    }, renderData && /*#__PURE__*/React.createElement(MultiLoadoutInfographic, {
      loadouts: renderData.loadouts,
      title: renderData.title
    }))));
  };

  // ═══════════════════════════════════════════════════════════════
  //  AUTO-INJECTOR
  // ═══════════════════════════════════════════════════════════════

  (function initializeExportInjector() {
    const observer = new MutationObserver(() => {
      const h2 = document.querySelector('#loadouts-panel-react h2');
      if (h2 && !document.getElementById('loadout-export-container')) {
        const container = document.createElement('div');
        container.id = 'loadout-export-container';
        container.className = "inline-flex gap-2 ml-4 align-middle font-sans pointer-events-auto";
        h2.appendChild(container);
        const root = ReactDOM.createRoot(container);
        root.render(React.createElement(window.LoadoutExportButtons));
      }
    });
    const startObserving = () => {
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserving);
    } else {
      startObserving();
    }
  })();
}

/* ── team/team_conditions.jsx ──────────────────────────────────────── */
{
  window.TeamConditionsPanel = ({
    conditions = []
  }) => {
    const baseFont = {
      fontFamily: '"Inter", sans-serif'
    };

    // Icon map — extend as new conditions are added
    const CONDITION_ICONS = {
      shielded: 'fa-shield-alt',
      fire_support: 'fa-fire',
      coordinated: 'fa-crosshairs',
      reinforced: 'fa-shield',
      overloaded: 'fa-bolt',
      default: 'fa-circle-check'
    };

    // Accent colour map
    const CONDITION_COLORS = {
      shielded: {
        border: 'border-cyan-500/60',
        text: 'text-cyan-400',
        bg: 'bg-cyan-500/10'
      },
      fire_support: {
        border: 'border-orange-500/60',
        text: 'text-orange-400',
        bg: 'bg-orange-500/10'
      },
      default: {
        border: 'border-slate-600/60',
        text: 'text-slate-400',
        bg: 'bg-slate-500/10'
      }
    };
    const getIcon = id => CONDITION_ICONS[id] || CONDITION_ICONS.default;
    const getColors = id => CONDITION_COLORS[id] || CONDITION_COLORS.default;
    return /*#__PURE__*/React.createElement("div", {
      className: "flex-1 panel-default !bg-black !p-0 border-white/5 flex flex-col min-h-0 overflow-hidden",
      style: baseFont
    }, /*#__PURE__*/React.createElement("div", {
      className: "px-3 py-2 bg-slate-900/30 border-b border-white/5 shrink-0 flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1 h-4 bg-cyan-500/70 shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-[0.2em] text-white"
    }, "Team Conditions"), conditions.length > 0 && /*#__PURE__*/React.createElement("span", {
      className: "ml-auto text-[8px] font-black text-cyan-400 bg-cyan-500/15 border border-cyan-500/30 px-1.5 py-0.5 rounded-sm"
    }, conditions.length)), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto thin-scrollbar p-2 space-y-1.5"
    }, conditions.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full pt-6 gap-1.5 text-center"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-shield-halved text-slate-800 text-2xl"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[8px] text-slate-700 uppercase tracking-widest"
    }, "No active conditions")) : conditions.map(cond => {
      const colors = getColors(cond.id);
      const icon = getIcon(cond.id);
      return /*#__PURE__*/React.createElement("div", {
        key: cond.id,
        className: `p-2 bg-slate-950/60 border-l-2 rounded-r-sm ${colors.border}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-1.5 mb-0.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: `w-4 h-4 rounded-sm flex items-center justify-center shrink-0 ${colors.bg}`
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${icon} text-[8px] ${colors.text}`
      })), /*#__PURE__*/React.createElement("span", {
        className: `text-[9px] font-black uppercase tracking-wide ${colors.text}`
      }, cond.label), cond.modifier && /*#__PURE__*/React.createElement("span", {
        className: "ml-auto text-[8px] font-mono text-slate-500 shrink-0"
      }, cond.modifier)), cond.description && /*#__PURE__*/React.createElement("p", {
        className: "text-[9px] text-slate-500 leading-snug pl-[22px]"
      }, cond.description));
    })));
  };
}

/* ── team/team_warnings.jsx ────────────────────────────────────────── */
{
  window.TeamWarningsPanel = ({
    warnings = []
  }) => {
    const baseFont = {
      fontFamily: '"Inter", sans-serif'
    };

    // Severity styling
    const SEVERITY = {
      critical: {
        border: 'border-red-500/70',
        text: 'text-red-400',
        icon: 'fa-triangle-exclamation',
        bg: 'bg-red-500/10'
      },
      warning: {
        border: 'border-amber-500/70',
        text: 'text-amber-400',
        icon: 'fa-exclamation-circle',
        bg: 'bg-amber-500/10'
      },
      info: {
        border: 'border-blue-500/50',
        text: 'text-blue-400',
        icon: 'fa-circle-info',
        bg: 'bg-blue-500/10'
      }
    };
    const getSeverityStyles = sev => SEVERITY[sev] || SEVERITY.warning;
    return /*#__PURE__*/React.createElement("div", {
      className: "flex-1 panel-default !bg-black !p-0 border-white/5 flex flex-col min-h-0 overflow-hidden",
      style: baseFont
    }, /*#__PURE__*/React.createElement("div", {
      className: "px-3 py-2 bg-slate-900/30 border-b border-white/5 shrink-0 flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1 h-4 bg-amber-500/70 shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-black uppercase tracking-[0.2em] text-white"
    }, "Team Warnings"), warnings.length > 0 && /*#__PURE__*/React.createElement("span", {
      className: "ml-auto text-[8px] font-black text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded-sm"
    }, warnings.length)), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto thin-scrollbar p-2 space-y-1.5"
    }, warnings.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full pt-6 gap-1.5 text-center"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-circle-check text-slate-800 text-2xl"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[8px] text-slate-700 uppercase tracking-widest"
    }, "No active warnings")) : warnings.map((w, wi) => {
      const s = getSeverityStyles(w.severity);
      return /*#__PURE__*/React.createElement("div", {
        key: w.id || wi,
        className: `p-2 bg-slate-950/60 border-l-2 rounded-r-sm ${s.border}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-1.5 mb-0.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: `w-4 h-4 rounded-sm flex items-center justify-center shrink-0 ${s.bg}`
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${s.icon} text-[8px] ${s.text}`
      })), /*#__PURE__*/React.createElement("span", {
        className: `text-[9px] font-black uppercase tracking-wide ${s.text}`
      }, w.label)), w.description && /*#__PURE__*/React.createElement("p", {
        className: "text-[9px] text-slate-500 leading-snug pl-[22px]"
      }, w.description));
    })));
  };
}

/* ── team/team_breakdown.jsx ───────────────────────────────────────── */
{
  const TeamBreakdown = ({
    isTeamMode,
    teamStats
  }) => {
    // Maps index to explicit keys as an ultimate fallback
    const DATA_KEYS = ['light', 'medium', 'heavy', 'survival', 'utility', 'control', 'tactical'];
    const LABELS = ['AL', 'AM', 'AH', 'SURV', 'UTIL', 'CTRL', 'TAC'];

    // Bulletproof extraction: checks arrays and objects, guarantees a valid number return
    const getVal = (c, i) => {
      if (!c) return 0;
      if (c.metrics && c.metrics[i] !== undefined) return Number(c.metrics[i]) || 0;
      if (c.data && c.data[i] !== undefined) return Number(c.data[i]) || 0;
      if (c[DATA_KEYS[i]] !== undefined) return Number(c[DATA_KEYS[i]]) || 0;
      return 0;
    };
    return /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'} flex flex-col`
    }, /*#__PURE__*/React.createElement("div", {
      className: "p-2 border-b border-white/5 shrink-0 flex justify-between items-center"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] font-black uppercase tracking-[0.2em] text-slate-500"
    }, "Team Breakdown")), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto thin-scrollbar p-2 space-y-3"
    }, teamStats && teamStats.summedMetrics ? LABELS.map((label, idx) => {
      const boostedTotal = teamStats.summedMetrics[idx] || 0;

      // Calculate raw total mathematically safely
      const rawTotal = (teamStats.contributionData || []).reduce((acc, c) => acc + getVal(c, idx), 0);
      return /*#__PURE__*/React.createElement("div", {
        key: label,
        className: "space-y-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between items-end"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-black text-slate-600 uppercase"
      }, label), /*#__PURE__*/React.createElement("span", {
        className: "font-mono text-[10px] text-white"
      }, boostedTotal.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "h-4 bg-slate-900 rounded-[3px] overflow-hidden flex gap-[1px]"
      }, teamStats.contributionData && teamStats.contributionData.map((c, ci) => {
        const val = getVal(c, idx);

        // Ignore empty contributions to prevent rendering 0px divs
        if (val <= 0 || rawTotal <= 0) return null;

        // Guaranteed valid percentage
        const pct = val / rawTotal * 100;
        return /*#__PURE__*/React.createElement("div", {
          key: ci,
          style: {
            width: `${pct}%`,
            backgroundColor: c.color
          },
          className: "h-full relative flex items-center justify-center group/bar transition-all duration-500 ease-out",
          title: `${c.name || 'Loadout'}: ${pct.toFixed(0)}%`
        }, pct >= 6 && /*#__PURE__*/React.createElement("span", {
          className: "text-[9px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] leading-none tracking-tight"
        }, pct.toFixed(0), "%"));
      })));
    }) : /*#__PURE__*/React.createElement("p", {
      className: "text-[9px] text-slate-700 uppercase tracking-widest text-center pt-6"
    }, "No squad data")));
  };
  window.TeamBreakdown = TeamBreakdown;
}

/* ── team/team_charts.jsx ──────────────────────────────────────────── */
{
  window.TeamChartEngine = {
    init: function (refs) {
      if (typeof Chart === 'undefined') {
        console.error("TeamChartEngine: Chart.js is not loaded.");
        return null;
      }
      if (typeof ChartDataLabels !== 'undefined') Chart.register(ChartDataLabels);
      const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
      const CHART_LABELS = ['AL', 'AM', 'AH', 'SURV', 'UTIL', 'CTRL', 'TAC'];
      const interFont = {
        family: 'Inter, sans-serif',
        size: 9,
        weight: 'bold'
      };
      const interFontSm = {
        family: 'Inter, sans-serif',
        size: 7,
        weight: 'bold'
      };
      const teamOpts = withLabels => ({
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        },
        scales: {
          r: {
            suggestedMin: 0,
            suggestedMax: 15,
            grid: {
              color: 'rgba(255,255,255,0.06)'
            },
            angleLines: {
              color: 'rgba(255,255,255,0.10)'
            },
            ticks: {
              display: false
            },
            pointLabels: {
              color: '#94a3b8',
              font: interFont
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          datalabels: {
            display: withLabels,
            color: '#fff',
            backgroundColor: 'rgba(0,0,0,0.75)',
            borderRadius: 3,
            padding: {
              top: 2,
              bottom: 2,
              left: 4,
              right: 4
            },
            font: interFont,
            formatter: v => v > 0 ? v.toFixed(1) : ''
          }
        }
      });
      const slotOpts = () => ({
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 600,
          easing: 'easeOutQuart'
        },
        scales: {
          r: {
            suggestedMin: 0,
            suggestedMax: 15,
            grid: {
              color: 'rgba(255,255,255,0.05)'
            },
            angleLines: {
              color: 'rgba(255,255,255,0.08)'
            },
            ticks: {
              display: false
            },
            pointLabels: {
              display: true,
              color: '#475569',
              font: interFontSm
            }
          }
        },
        plugins: {
          legend: {
            display: false
          },
          datalabels: {
            display: false
          }
        }
      });
      const instances = {
        slots: [null, null, null, null]
      };

      // Pre-allocate exactly 4 datasets for smooth morphing
      const initCombinedDatasets = CHART_COLORS.map(color => ({
        label: '',
        data: [0, 0, 0, 0, 0, 0, 0],
        borderColor: color,
        backgroundColor: `${color}22`,
        borderWidth: 2,
        pointRadius: 2,
        hidden: true
      }));
      if (refs.combined) {
        instances.combined = new Chart(refs.combined, {
          type: 'radar',
          data: {
            labels: CHART_LABELS,
            datasets: initCombinedDatasets
          },
          options: teamOpts(false)
        });
      }
      if (refs.summed) {
        instances.summed = new Chart(refs.summed, {
          type: 'radar',
          data: {
            labels: CHART_LABELS,
            datasets: [{
              data: [0, 0, 0, 0, 0, 0, 0],
              borderColor: '#A78BFA',
              backgroundColor: '#A78BFA33',
              borderWidth: 2
            }]
          },
          options: teamOpts(true)
        });
      }
      if (refs.slots && Array.isArray(refs.slots)) {
        refs.slots.forEach((ref, i) => {
          if (ref) {
            instances.slots[i] = new Chart(ref, {
              type: 'radar',
              data: {
                labels: CHART_LABELS,
                datasets: [{
                  data: [0, 0, 0, 0, 0, 0, 0],
                  borderColor: CHART_COLORS[i],
                  backgroundColor: `${CHART_COLORS[i]}18`,
                  borderWidth: 1.5,
                  pointRadius: 1.5
                }]
              },
              options: slotOpts()
            });
          }
        });
      }
      return instances;
    },
    update: function (instances, stats) {
      if (!stats || !instances) return;

      // Smooth dataset morphing (finds existing matching line and moves the points)
      if (instances.combined && stats.combinedDatasets) {
        const chart = instances.combined;
        chart.data.datasets.forEach(ds => {
          ds.data = [0, 0, 0, 0, 0, 0, 0];
          ds.hidden = true;
        });
        stats.combinedDatasets.forEach(activeDs => {
          const targetIdx = chart.data.datasets.findIndex(ds => ds.borderColor === activeDs.borderColor);
          if (targetIdx !== -1) {
            chart.data.datasets[targetIdx].data = activeDs.data;
            chart.data.datasets[targetIdx].label = activeDs.label;
            chart.data.datasets[targetIdx].hidden = false;
          }
        });
        chart.update();
      }
      if (instances.summed && stats.summedMetrics) {
        instances.summed.data.datasets[0].data = stats.summedMetrics;
        instances.summed.update();
      }
      if (stats.individualMetrics && instances.slots) {
        stats.individualMetrics.forEach((m, i) => {
          if (instances.slots[i]) {
            instances.slots[i].data.datasets[0].data = m || [0, 0, 0, 0, 0, 0, 0];
            instances.slots[i].update();
          }
        });
      }
    },
    destroy: function (instances) {
      if (!instances) return;
      if (instances.combined) instances.combined.destroy();
      if (instances.summed) instances.summed.destroy();
      if (instances.slots) instances.slots.forEach(c => c && c.destroy());
    }
  };
}

/* ── team/team_combined_panel.jsx ──────────────────────────────────── */
{
  const {
    useMemo
  } = React;
  const TeamCombinedPanel = ({
    stats,
    isFlipped,
    setIsFlipped,
    combinedCtx,
    summedCtx,
    dbData,
    caseName
  }) => {
    // Self-contained threshold calculation (bypasses team_engine.jsx)
    const teamThresholds = useMemo(() => {
      if (!dbData || !caseName || !window.CalcEngine || !window.CalcEngine.getScenarioBaselines) return null;
      const baselines = window.CalcEngine.getScenarioBaselines(dbData.enemy_cases, caseName, dbData.enemy_map);
      if (!baselines || !baselines.allocations || !baselines.multipliers) return null;
      const thresholds = {
        Light: {},
        Medium: {},
        Heavy: {}
      };
      ['Light', 'Medium', 'Heavy'].forEach(cls => {
        const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
        const safe = min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5);

        // Multiply by 4 for squad target
        thresholds[cls] = {
          min: min * 4,
          safe: safe * 4
        };
      });
      return thresholds;
    }, [dbData, caseName]);
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full bg-black min-h-0 relative z-10 group/flip"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center px-4 py-2 border-b border-[#222] shrink-0 bg-[#050505]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas fa-${isFlipped ? 'bullseye text-indigo-500' : 'radar text-blue-500'}`
    }), /*#__PURE__*/React.createElement("h3", {
      className: "text-[10px] font-black uppercase tracking-widest text-white"
    }, isFlipped ? 'Squad Firepower Targets' : 'Combined Squad Output')), /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsFlipped(!isFlipped),
      className: "text-[10px] uppercase font-bold tracking-widest text-gray-500 hover:text-white transition-colors flex items-center gap-1 bg-white/5 hover:bg-white/10 px-2 py-1 rounded"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-sync-alt"
    }), " Flip View")), /*#__PURE__*/React.createElement("div", {
      className: "relative flex-grow overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 transition-transform duration-500 ease-in-out flex flex-col min-h-0 ${isFlipped ? '-translate-x-full' : 'translate-x-0'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow relative p-4 min-h-0"
    }, /*#__PURE__*/React.createElement("canvas", {
      ref: combinedCtx,
      className: "w-full h-full"
    }))), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 transition-transform duration-500 ease-in-out bg-black flex flex-col justify-end pb-4 pt-10 overflow-y-auto custom-scrollbar ${isFlipped ? 'translate-x-0' : 'translate-x-full'}`
    }, !teamThresholds ? /*#__PURE__*/React.createElement("div", {
      className: "m-auto text-xs text-gray-600 uppercase tracking-widest italic font-bold"
    }, "Awaiting Target Data...") : /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-row items-center justify-center gap-1 w-full min-w-0"
    }, ['Light', 'Medium', 'Heavy'].map((cls, idx) => {
      const current = stats?.summedMetrics?.[idx] || 0;
      const {
        min,
        safe
      } = teamThresholds[cls];
      const innerProgress = min > 0 ? Math.min(1, current / min) : 0;
      const outerProgress = current > min && safe - min > 0 ? Math.min(1, (current - min) / (safe - min)) : 0;
      const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';

      // Matches the exact geometry of the main builder's thresholds chart
      const rInner = 35;
      const rOuter = 45;
      const cInner = 2 * Math.PI * rInner;
      const cOuter = 2 * Math.PI * rOuter;
      return /*#__PURE__*/React.createElement("div", {
        key: cls,
        className: "flex flex-col items-center justify-center min-w-0 flex-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] font-black uppercase tracking-widest truncate text-white/70",
        style: {
          color
        }
      }, "Anti-", cls), /*#__PURE__*/React.createElement("div", {
        className: "relative w-full max-w-[120px] aspect-square flex items-center justify-center my-2"
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 120 120",
        className: "w-full h-full transform -rotate-90 drop-shadow-[0_0_10px_rgba(0,0,0,0.5)]"
      }, /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rInner,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rOuter,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rInner,
        fill: "transparent",
        stroke: color,
        strokeWidth: "10",
        strokeDasharray: `${innerProgress * cInner} ${cInner}`,
        className: "transition-[stroke-dasharray] duration-700 ease-out"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rOuter,
        fill: "transparent",
        stroke: color,
        strokeWidth: "10",
        strokeDasharray: `${outerProgress * cOuter} ${cOuter}`,
        className: "transition-[stroke-dasharray] duration-700 ease-out delay-100"
      })), /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 flex items-center justify-center pointer-events-none mt-0.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-xl font-mono tabular-nums font-black text-white"
      }, current.toFixed(1)))), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-center gap-0.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 text-[14px] font-mono tabular-nums tracking-widest"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-gray-500 uppercase font-black text-[10px]"
      }, "Min:"), /*#__PURE__*/React.createElement("span", {
        className: "text-yellow-500 font-bold"
      }, min.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 text-[14px] font-mono tabular-nums tracking-widest"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-gray-500 uppercase font-black text-[10px]"
      }, "Safe:"), /*#__PURE__*/React.createElement("span", {
        className: "text-emerald-500 font-bold"
      }, safe.toFixed(1)))));
    })))));
  };
  window.TeamCombinedPanel = TeamCombinedPanel;
}

/* ── effects_panel.jsx ─────────────────────────────────────────────── */
{
  window.EffectsPanel = ({
    isMobile,
    alerts,
    tooltipHtml,
    setTooltipHtml,
    BASE_SIDEBAR_WIDTH
  }) => {
    // Component switcher: read the part context set (synchronously) by the getItemTooltip call
    // that produced the current tooltip. Snapshot it whenever tooltipHtml changes so a later
    // getItemTooltip call from another handler can't wipe the switcher mid-view.
    const [partCtx, setPartCtx] = React.useState(null);
    const lastHtmlRef = React.useRef(null);
    if (tooltipHtml !== lastHtmlRef.current) {
      lastHtmlRef.current = tooltipHtml;
      const c = tooltipHtml && window.tooltipPartContext && window.tooltipPartContext.partCount > 1 ? {
        ...window.tooltipPartContext
      } : null;
      // set during render is fine here because it's derived from the new tooltipHtml
      if (JSON.stringify(c) !== JSON.stringify(partCtx)) setPartCtx(c);
    }
    const switchToPart = idx => {
      if (!window.getItemTooltipForPart) return;
      const html = window.getItemTooltipForPart(idx);
      if (html != null) {
        // update partCtx first so the switcher highlight is right, then swap the html
        setPartCtx(pc => pc ? {
          ...pc,
          partIndex: idx
        } : pc);
        lastHtmlRef.current = html; // prevent the render-time snapshot from resetting partCtx
        setTooltipHtml(html);
      }
    };
    // --- STATE & REFS (Primarily for Mobile Layout) ---
    const [expandedPane, setExpandedPane] = React.useState('conditions');
    const touchStartX = React.useRef(0);
    const touchEndX = React.useRef(0);
    const tooltipTouchStart = React.useRef({
      x: 0,
      y: 0
    });
    const activeConditionCount = React.useMemo(() => {
      if (!alerts?.conditions?.uiData) return 0;
      return Object.values(alerts.conditions.uiData).reduce((sum, arr) => sum + (arr?.length || 0), 0);
    }, [alerts?.conditions]);

    // --- MOBILE INTERACTION HANDLERS ---
    const handleTooltipInteractionStart = e => {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      tooltipTouchStart.current = {
        x: clientX,
        y: clientY
      };
    };
    const handleTooltipInteractionEnd = e => {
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
    const handleEffectsTouchStart = e => {
      touchStartX.current = e.touches[0].clientX;
      touchEndX.current = e.touches[0].clientX;
    };
    const handleEffectsTouchMove = e => {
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
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed bottom-16 left-0 z-20 pointer-events-none p-[2px] transition-all duration-300",
        style: {
          right: BASE_SIDEBAR_WIDTH
        }
      }, /*#__PURE__*/React.createElement("div", {
        id: "mobile-effects-box",
        onTouchStart: handleEffectsTouchStart,
        onTouchMove: handleEffectsTouchMove,
        onTouchEnd: handleEffectsTouchEnd,
        className: "bg-[#0a0a0a]/95 backdrop-blur-md border border-white/10 rounded-sm overflow-hidden flex h-48 pointer-events-auto shadow-[0_-2px_4px_rgba(255,255,255,0.08)] relative w-full"
      }, /*#__PURE__*/React.createElement("div", {
        className: `transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] relative overflow-hidden flex flex-col bg-black ${tooltipHtml ? 'w-[80%] border-r border-white/10 pointer-events-auto opacity-100' : 'w-[0%] border-r-0 pointer-events-none opacity-0'}`
      }, /*#__PURE__*/React.createElement("div", {
        id: "mobile-tooltip-overlay",
        onTouchStart: handleTooltipInteractionStart,
        onTouchEnd: handleTooltipInteractionEnd,
        onMouseDown: handleTooltipInteractionStart,
        onMouseUp: handleTooltipInteractionEnd,
        className: "absolute inset-0 overflow-y-auto overflow-x-hidden custom-scrollbar-minimal flex flex-col"
      }, /*#__PURE__*/React.createElement("style", null, `
                                #mobile-tooltip-overlay * { max-width: 100% !important; box-sizing: border-box; }
                                #mobile-tooltip-overlay table { table-layout: fixed; width: 100% !important; }
                                #mobile-tooltip-overlay .thresh-grid { font-size: 9px !important; gap: 2px 4px !important; }
                                #mobile-tooltip-overlay p { font-size: 9px !important; }
                                /* Advanced item-stats tooltip: keep its 2-col grids inside the pane */
                                #mobile-tooltip-overlay div[style*="grid-template-columns"] { min-width: 0 !important; }
                                #mobile-tooltip-overlay div[style*="grid-template-columns"] > div { min-width: 0 !important; overflow: hidden; }
                                #mobile-tooltip-overlay span { overflow: hidden; text-overflow: ellipsis; }
                                #mobile-tooltip-overlay svg { max-width: 100% !important; height: auto !important; }
                            `), partCtx && partCtx.partCount > 1 && /*#__PURE__*/React.createElement("div", {
        className: "comp-switcher sticky top-0 z-10 bg-black/95 border-b border-white/10 px-2 py-1.5 flex items-center gap-1 flex-wrap",
        style: {
          fontFamily: 'Inter,sans-serif'
        }
      }, Array.from({
        length: partCtx.partCount
      }, (_, i) => /*#__PURE__*/React.createElement("button", {
        key: i,
        onClick: e => {
          e.stopPropagation();
          switchToPart(i);
        },
        onTouchEnd: e => {
          e.stopPropagation();
        },
        onMouseUp: e => {
          e.stopPropagation();
        },
        title: partCtx.partNames && partCtx.partNames[i] ? String(partCtx.partNames[i]) : `Part ${i + 1}`,
        className: "text-[10px] font-bold w-6 h-6 rounded border transition-colors shrink-0 flex items-center justify-center",
        style: {
          borderColor: i === partCtx.partIndex ? '#eab308' : '#333',
          color: i === partCtx.partIndex ? '#eab308' : '#888',
          background: i === partCtx.partIndex ? 'rgba(234,179,8,0.12)' : 'transparent'
        }
      }, i + 1))), /*#__PURE__*/React.createElement("div", {
        className: "flex-grow p-2 flex flex-col text-[9px]",
        dangerouslySetInnerHTML: {
          __html: tooltipHtml || ''
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "shrink-0 text-center pb-1 pt-1 text-[8px] text-white/30 uppercase tracking-[0.2em] border-t border-white/5 mt-1 bg-black",
        style: {
          fontFamily: 'Inter,sans-serif'
        }
      }, "Tap to close"))), /*#__PURE__*/React.createElement("div", {
        onClick: () => {
          if (tooltipHtml && setTooltipHtml) setTooltipHtml(null);
          setExpandedPane('conditions');
        },
        className: `transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] cursor-pointer border-r border-white/10 relative overflow-hidden flex flex-col ${tooltipHtml ? 'w-[10%]' : expandedPane === 'conditions' ? 'w-[90%]' : expandedPane === 'warnings' ? 'w-[10%]' : 'w-[50%]'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 flex flex-col items-center justify-end pb-4 transition-opacity duration-300 ${tooltipHtml || expandedPane === 'warnings' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col-reverse items-center gap-[4px] mb-3"
      }, Array.from({
        length: Math.min(activeConditionCount, 8)
      }).map((_, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "w-1.5 h-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_2px_rgba(16,185,129,0.5)] animate-pulse shrink-0",
        style: {
          animationDelay: `${i * 150}ms`
        }
      })), activeConditionCount > 8 && /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-emerald-500 font-mono leading-none mb-1"
      }, "+", activeConditionCount - 8)), /*#__PURE__*/React.createElement("span", {
        style: {
          writingMode: 'vertical-rl',
          transform: 'rotate(180deg)'
        },
        className: "text-[11px] font-bold uppercase tracking-widest text-emerald-500/50 whitespace-nowrap"
      }, "Conditions")), /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 min-w-[180px] overflow-y-auto custom-scrollbar-minimal alert-inner-wrapper transition-opacity duration-300 ${tooltipHtml || expandedPane === 'warnings' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`
      }, window.ConditionsPanel && /*#__PURE__*/React.createElement(window.ConditionsPanel, {
        activeConditions: alerts?.conditions
      }))), /*#__PURE__*/React.createElement("div", {
        onClick: () => {
          if (tooltipHtml && setTooltipHtml) setTooltipHtml(null);
          setExpandedPane('warnings');
        },
        className: `transition-all duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] cursor-pointer relative overflow-hidden flex flex-col ${tooltipHtml ? 'w-[10%]' : expandedPane === 'warnings' ? 'w-[90%]' : expandedPane === 'conditions' ? 'w-[10%]' : 'w-[50%]'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 flex flex-col items-center justify-end pb-4 transition-opacity duration-300 ${tooltipHtml || expandedPane === 'conditions' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col-reverse items-center gap-[4px] mb-3"
      }, alerts?.warnings?.slice(0, 8).map((w, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: `w-1.5 h-1.5 rounded-full animate-pulse shrink-0 ${w.type === 'red' ? 'bg-red-500/80 shadow-[0_0_2px_rgba(239,68,68,0.5)]' : 'bg-orange-500/80 shadow-[0_0_2px_rgba(249,115,22,0.5)]'}`,
        style: {
          animationDelay: `${i * 150}ms`
        }
      })), alerts?.warnings?.length > 8 && /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-red-500 font-mono leading-none mb-1"
      }, "+", alerts.warnings.length - 8)), /*#__PURE__*/React.createElement("span", {
        style: {
          writingMode: 'vertical-rl',
          transform: 'rotate(180deg)'
        },
        className: "text-[11px] font-bold uppercase tracking-widest text-red-500/50 whitespace-nowrap"
      }, "Warnings")), /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 min-w-[180px] overflow-y-auto custom-scrollbar-minimal alert-inner-wrapper transition-opacity duration-300 ${tooltipHtml || expandedPane === 'conditions' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`
      }, window.WarningsPanel && /*#__PURE__*/React.createElement(window.WarningsPanel, {
        warnings: alerts?.warnings
      })))));
    }

    // --- RENDER: DESKTOP LAYOUT (Vertical 50/50 Split) ---
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full w-full bg-black relative"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 overflow-hidden relative"
    }, window.ConditionsPanel && /*#__PURE__*/React.createElement(window.ConditionsPanel, {
      activeConditions: alerts?.conditions
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 overflow-hidden relative border-t border-[#222]"
    }, window.WarningsPanel && /*#__PURE__*/React.createElement(window.WarningsPanel, {
      warnings: alerts?.warnings
    })));
  };
}

/* ── calc_engine.jsx ───────────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useMemo,
    useTransition
  } = React;

  // --- STRICT HOOK FALLBACKS ---
  if (typeof window.usePersistence !== 'function') {
    window.usePersistence = () => {
      React.useState(false);
      React.useEffect(() => {}, []);
      React.useEffect(() => {}, []);
    };
  }
  if (typeof window.useRandomiserPersistence !== 'function') {
    window.useRandomiserPersistence = () => {
      React.useState(false);
      React.useEffect(() => {}, []);
      React.useEffect(() => {}, []);
    };
  }
  if (typeof window.useGlobalTooltip !== 'function') {
    window.useGlobalTooltip = () => {
      const [v, s] = React.useState(null);
      React.useEffect(() => {}, [v]);
      return {
        tooltipHtml: v,
        setTooltipHtml: s
      };
    };
  }
  const SLOTS = [{
    id: 'primary',
    placeholder: 'NO PRIMARY',
    type: 'primary'
  }, {
    id: 'secondary',
    placeholder: 'NO SECONDARY',
    type: 'secondary'
  }, {
    id: 'grenade',
    placeholder: 'NO GRENADE',
    type: 'grenade'
  }, {
    id: 'strat1',
    placeholder: 'NO STRATAGEM 1',
    type: 'stratagem'
  }, {
    id: 'strat2',
    placeholder: 'NO STRATAGEM 2',
    type: 'stratagem'
  }, {
    id: 'strat3',
    placeholder: 'NO STRATAGEM 3',
    type: 'stratagem'
  }, {
    id: 'strat4',
    placeholder: 'NO STRATAGEM 4',
    type: 'stratagem'
  }, {
    id: 'armour',
    placeholder: 'NO ARMOUR',
    type: 'armour'
  }, {
    id: 'booster',
    placeholder: 'NO BOOSTER',
    type: 'booster'
  }];
  const FACTIONS = ['bugs', 'bots', 'squids'];
  const getInitialFaction = () => {
    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('v');
    if (vParam) {
      try {
        let b64 = vParam.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const payload = JSON.parse(atob(b64));
        if (payload && typeof payload[0] === 'number') return FACTIONS[payload[0]] || 'bugs';
      } catch (e) {
        console.error("Failed to parse initial URL faction", e);
      }
    }
    const teamParam = params.get('teamdata');
    if (teamParam) {
      try {
        const json = decodeURIComponent(atob(teamParam).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
        if (JSON.parse(json).f) return JSON.parse(json).f.toLowerCase();
      } catch (e) {}
    }
    // Read from sessionStorage (same key usePersistence uses)
    try {
      const stored = sessionStorage.getItem('helldivers-builder-selections');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.faction && FACTIONS.includes(parsed.faction)) return parsed.faction;
      }
    } catch (e) {}
    return 'bugs';
  };
  const getInitialCase = () => {
    const params = new URLSearchParams(window.location.search);
    const vParam = params.get('v');
    if (vParam) {
      try {
        let b64 = vParam.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const payload = JSON.parse(atob(b64));
        if (Array.isArray(payload) && typeof payload[1] === 'string') return payload[1];
      } catch (e) {}
    }
    const teamParam = params.get('teamdata');
    if (teamParam) {
      try {
        const json = decodeURIComponent(atob(teamParam).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
        if (JSON.parse(json).c) return JSON.parse(json).c;
      } catch (e) {}
    }
    // Read from sessionStorage
    try {
      const stored = sessionStorage.getItem('helldivers-builder-selections');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.caseName) return parsed.caseName;
      }
    } catch (e) {}
    return null;
  };
  const App = () => {
    const {
      useRandomiser,
      RandomiserSettingsModal,
      LoadoutPanel,
      useLoadouts,
      useShareManager,
      MobileLayout
    } = window;
    const [faction, setFaction] = useState(getInitialFaction());
    const [loading, setLoading] = useState(true);
    const [selectedCaseName, setSelectedCaseName] = useState(getInitialCase());
    const [loadout, setLoadout] = useState({
      primary: null,
      secondary: null,
      grenade: null,
      strat1: null,
      strat2: null,
      strat3: null,
      strat4: null,
      armour: null,
      booster: null
    });
    const [dbData, setDbData] = useState({
      loadout_items: [],
      enemy_cases: [],
      enemy_map: {},
      warbond_data: {},
      item_stats: {}
    });
    const [activeTrace, setActiveTrace] = useState(null);
    const [alerts, setAlerts] = useState({
      conditions: null,
      warnings: []
    });
    const [isLoadoutPanelOpen, setIsLoadoutPanelOpen] = useState(false);
    const [isRandomiserMode, setIsRandomiserMode] = useState(false);
    const [lockedSlots, setLockedSlots] = useState([]);
    const [hasParsedUrl, setHasParsedUrl] = useState(false);
    const [shareStatus, setShareStatus] = useState(null);
    const [optiToast, setOptiToast] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    useEffect(() => {
      const handleResize = () => setIsMobile(window.innerWidth < 768);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, []);
    const [isPending, startTransition] = useTransition();

    // --- TEAM STATE ---
    const [isTeamMode, setIsTeamMode] = useState(() => new URLSearchParams(window.location.search).has('teamdata'));
    const [hasLoadedTeam, setHasLoadedTeam] = useState(() => new URLSearchParams(window.location.search).has('teamdata'));
    const [teamStats, setTeamStats] = useState(null);
    const [teamLoadouts, setTeamLoadouts] = useState([null, null, null, null]);
    const {
      generateShareLink,
      parseShareUrl
    } = useShareManager ? useShareManager() : {};
    window.usePersistence(loadout, setLoadout, faction, setFaction, selectedCaseName, setSelectedCaseName, dbData, loading, hasParsedUrl);
    const {
      tooltipHtml: panelTooltipHtml,
      setTooltipHtml: setPanelTooltipHtml
    } = window.useGlobalTooltip(isMobile);
    window.setSidebarTrace = setActiveTrace;
    if (!window.FactionDataCache) window.FactionDataCache = {};

    // ═══════════════════════════════════════════════════════════════
    //  CORE: loadFactionData — the ONLY way faction data should load.
    //  Fetches data FIRST, then batches ALL state updates together.
    //  React 18 renders once — faction, dbData, and loadout always match.
    // ═══════════════════════════════════════════════════════════════
    const loadFactionData = React.useCallback(async (targetFaction, loadoutOverride) => {
      let json;
      if (window.FactionDataCache[targetFaction]) {
        json = window.FactionDataCache[targetFaction];
      } else {
        setLoading(true);
        const res = await fetch(`fetch_builder.php?faction=${targetFaction}`);
        json = await res.json();
        window.FactionDataCache[targetFaction] = json;
      }
      const cases = [...new Set((json.enemy_cases || []).map(c => c.case_name))];

      // ALL state updates batched into ONE render by React 18
      setDbData(json);
      window.dbData = json;
      setFaction(targetFaction);
      if (loadoutOverride) {
        // Cross-faction loadout load: match saved item names against fresh data
        const newState = {};
        SLOTS.forEach((slot, idx) => {
          const savedItem = loadoutOverride.items[idx];
          if (savedItem && savedItem.name !== 'None') {
            const pool = (json.loadout_items || []).filter(i => (i.type || '').toLowerCase() === slot.type.toLowerCase());
            const match = pool.find(i => (i.item || '').toUpperCase() === (savedItem.name || '').toUpperCase());
            if (match) newState[slot.id] = match;
          }
        });
        setLoadout(newState);
      } else {
        // Faction dropdown change: re-match existing items or fill placeholders
        setLoadout(prev => {
          const r = {
            ...prev
          };
          SLOTS.forEach(slot => {
            const cur = r[slot.id];
            if (cur) {
              r[slot.id] = (json.loadout_items || []).find(i => i.item === cur.item) || cur;
            } else {
              const names = [slot.placeholder.toUpperCase(), `NO ${slot.type.toUpperCase()}`, 'NO STRATAGEM'];
              const def = (json.loadout_items || []).find(i => names.includes((i.item || '').toUpperCase()) && (i.type || '').toUpperCase() === slot.type.toUpperCase());
              if (def) r[slot.id] = def;
            }
          });
          return r;
        });
      }
      setSelectedCaseName(prev => {
        if (prev && cases.includes(prev)) return prev;
        return cases.find(c => c.toUpperCase() === 'NORMAL') || cases[0] || null;
      });
      setLoading(false);
    }, []);

    // --- INITIAL DATA LOAD (runs once on mount) ---
    useEffect(() => {
      loadFactionData(faction);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Wrapper for faction dropdown — layouts call this instead of raw setFaction
    const switchFaction = React.useCallback(newFaction => {
      loadFactionData(newFaction);
    }, [loadFactionData]);

    // --- ALERTS ---
    useEffect(() => {
      if (loading) return;
      const conditions = window.ConditionEngine ? window.ConditionEngine.analyze(loadout, dbData, faction) : null;
      const warnings = window.evaluateLoadoutWarnings ? window.evaluateLoadoutWarnings(loadout, dbData, faction, selectedCaseName, null) : [];
      setAlerts({
        conditions,
        warnings
      });
    }, [loadout, faction, selectedCaseName, loading, dbData]);

    // --- RANDOMISER ---
    const randomiserData = useMemo(() => {
      const allItems = {
        [faction]: {}
      };
      const allItemStats = {};
      SLOTS.forEach(s => {
        allItems[faction][s.type] = [];
      });
      (dbData.loadout_items || []).forEach(item => {
        const type = (item.type || '').toLowerCase();
        if (allItems[faction][type]) allItems[faction][type].push(item);
        allItemStats[item.item.toUpperCase()] = item;
      });
      return {
        allItems,
        allItemStats,
        warbondData: dbData.warbond_data || {},
        campaignData: dbData.campaign_data || {},
        otherData: dbData.other_data || []
      };
    }, [dbData, faction]);

    // --- REGULAR SHARE URL PARSING (?v= param) ---
    useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      if (!params.has('v') || !parseShareUrl) return;
      if (hasParsedUrl) return;
      if (!dbData?.loadout_items?.length) return;
      const result = parseShareUrl(randomiserData, FACTIONS, SLOTS);
      if (result) {
        if (result.faction && result.faction !== faction) {
          loadFactionData(result.faction);
          return;
        }
        if (result.enemyCase) setSelectedCaseName(result.enemyCase);
        if (result.loadout) setLoadout(prev => ({
          ...prev,
          ...result.loadout
        }));
        setHasParsedUrl(true);
        window.history.replaceState({}, '', window.location.pathname);
      }
    }, [dbData, randomiserData, faction, hasParsedUrl, parseShareUrl]);

    // Note: useLoadouts receives raw setFaction which it only uses for same-faction ops (no-op) and changeFaction (saved loadout label, not active)
    const {
      handleRandomize,
      settings,
      setSettings,
      isSettingsOpen,
      setIsSettingsOpen,
      toggleItemExclusion,
      toggleWarbondExclusion
    } = useRandomiser ? useRandomiser(randomiserData, faction, setLoadout, SLOTS) : {};
    // Persist randomiser settings across full browser restarts (localStorage).
    window.useRandomiserPersistence(settings, setSettings);
    const {
      savedLoadouts,
      saveCurrentLoadout,
      updateLoadout,
      loadLoadout,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      applyLoadoutFix
    } = useLoadouts ? useLoadouts(randomiserData, setFaction, setLoadout, setIsLoadoutPanelOpen) : {};

    // --- HANDLERS ---
    const handleLoadLoadout = l => {
      if (!randomiserData) return;
      const targetFaction = l.faction && l.faction !== 'generic' ? l.faction : faction;
      if (targetFaction !== faction) {
        // Cross-faction: loadFactionData fetches THEN batches all state
        if (setIsLoadoutPanelOpen) setIsLoadoutPanelOpen(false);
        loadFactionData(targetFaction, l);
      } else {
        // Same faction: apply immediately via loadout_manager
        startTransition(() => {
          if (loadLoadout) loadLoadout(l, SLOTS, faction);
        });
      }
    };
    const handleShare = () => {
      if (!generateShareLink) return;
      const link = generateShareLink(loadout, faction, selectedCaseName, FACTIONS);
      if (link) {
        const ta = document.createElement("textarea");
        ta.value = link;
        document.body.appendChild(ta);
        ta.select();
        try {
          document.execCommand('copy');
          setShareStatus('copied');
          setTimeout(() => setShareStatus(null), 2000);
        } catch (e) {}
        document.body.removeChild(ta);
      }
    };
    const toggleLock = slotId => setLockedSlots(prev => prev.includes(slotId) ? prev.filter(s => s !== slotId) : [...prev, slotId]);
    const executeRandomiser = () => {
      startTransition(() => {
        const result = handleRandomize(lockedSlots, loadout, dbData, selectedCaseName);
        if (result && settings?.enableOptimisation) {
          setOptiToast(`Optimised across ${result.iterations} iterations.`);
          setTimeout(() => setOptiToast(null), 1500);
        }
      });
    };

    // --- COMPUTED ---
    const factionOptions = FACTIONS.map(f => ({
      label: f.toUpperCase(),
      value: f,
      icon: `${f}.png`
    }));
    const selectedFactionOpt = factionOptions.find(f => f.value === faction) || factionOptions[0];
    const caseOptions = useMemo(() => {
      return [...new Set((dbData.enemy_cases || []).map(c => c.case_name))].sort().map(n => ({
        label: n,
        value: n,
        icon: (dbData.enemy_cases.find(c => c.case_name === n && c.icon) || {}).icon || null
      }));
    }, [dbData.enemy_cases]);
    const selectedCaseOpt = caseOptions.find(c => c.value === selectedCaseName) || null;
    const isOptMode = settings?.enableOptimisation;
    const randIcon = isOptMode ? "fa-magic" : "fa-dice";

    // --- SHARED PROPS ---
    // CRITICAL: setFaction is switchFaction — layouts never call raw setFaction
    const layoutProps = {
      loadout,
      setLoadout,
      faction,
      setFaction: switchFaction,
      selectedCaseName,
      setSelectedCaseName,
      isPending,
      dbData,
      loading,
      alerts,
      activeTrace,
      isRandomiserMode,
      setIsRandomiserMode,
      lockedSlots,
      toggleLock,
      isLoadoutPanelOpen,
      setIsLoadoutPanelOpen,
      isTeamMode,
      setIsTeamMode,
      hasLoadedTeam,
      setHasLoadedTeam,
      teamStats,
      teamLoadouts,
      setTeamLoadouts,
      setTeamStats,
      shareStatus,
      optiToast,
      isOptMode,
      randIcon,
      executeRandomiser,
      handleShare,
      handleLoadLoadout,
      setIsSettingsOpen,
      savedLoadouts,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      panelTooltipHtml,
      setPanelTooltipHtml,
      SLOTS,
      FACTIONS,
      factionOptions,
      selectedFactionOpt,
      caseOptions,
      selectedCaseOpt
    };

    // --- RENDER ---
    return /*#__PURE__*/React.createElement("div", {
      className: "flex h-full w-full bg-black text-gray-300 font-sans overflow-hidden",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, /*#__PURE__*/React.createElement("style", null, `.dropdown-scroll{overflow-y:auto;scrollbar-width:thin;scrollbar-color:transparent transparent;transition:scrollbar-color .3s}.dropdown-scroll:hover{scrollbar-color:rgba(255,255,255,.2) transparent}.dropdown-scroll::-webkit-scrollbar{width:4px}.dropdown-scroll::-webkit-scrollbar-track{background:0 0}.dropdown-scroll::-webkit-scrollbar-thumb{background:0 0;border-radius:2px}.dropdown-scroll:hover::-webkit-scrollbar-thumb{background:rgba(255,255,255,.2)}`), optiToast && /*#__PURE__*/React.createElement("div", {
      className: "fixed top-6 left-1/2 transform -translate-x-1/2 z-[6000] bg-emerald-900 border border-emerald-500 text-emerald-100 px-4 py-2 rounded shadow-2xl text-[11px] tracking-wider animate-in fade-in slide-in-from-top-4 duration-300 flex items-center gap-2 pointer-events-none"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check-circle text-emerald-400 text-sm"
    }), /*#__PURE__*/React.createElement("span", null, optiToast)), RandomiserSettingsModal && /*#__PURE__*/React.createElement(RandomiserSettingsModal, {
      isOpen: isSettingsOpen,
      onClose: () => setIsSettingsOpen(false),
      settings: settings,
      setSettings: setSettings,
      data: randomiserData,
      onToggleExclusion: toggleItemExclusion,
      onToggleWarbond: toggleWarbondExclusion
    }), LoadoutPanel && /*#__PURE__*/React.createElement(LoadoutPanel, {
      isOpen: isLoadoutPanelOpen,
      onClose: () => setIsLoadoutPanelOpen(false),
      savedLoadouts: savedLoadouts,
      onSelect: handleLoadLoadout,
      onDelete: deleteLoadout,
      onSave: () => saveCurrentLoadout(loadout, faction, SLOTS),
      onUpdate: id => updateLoadout(id, loadout, faction, SLOTS),
      onRename: renameLoadout,
      changeFaction: changeFaction,
      onReorder: reorderLoadout,
      warbondData: dbData.warbond_data,
      slotDefs: SLOTS,
      itemPools: randomiserData?.allItems?.[faction] || {},
      onApplyFix: applyLoadoutFix
    }), !isMobile && window.DesktopLayout && /*#__PURE__*/React.createElement(window.DesktopLayout, layoutProps), isMobile && /*#__PURE__*/React.createElement("div", {
      className: "flex w-full h-full relative z-10 min-h-0 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex transition-transform duration-500 ease-in-out ${isTeamMode ? '-translate-x-full' : 'translate-x-0'}`
    }, MobileLayout ? /*#__PURE__*/React.createElement(MobileLayout, _extends({}, layoutProps, {
      executeRandomiser: executeRandomiser,
      settings: settings,
      tooltipHtml: panelTooltipHtml,
      setTooltipHtml: setPanelTooltipHtml
    })) : /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center w-full h-full text-xs text-red-500"
    }, "Mobile Layout Missing")), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 bg-[#050505] transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'}`
    }, hasLoadedTeam && window.TeamMobileLayout && /*#__PURE__*/React.createElement(window.TeamMobileLayout, {
      faction: faction,
      caseName: selectedCaseName,
      dbData: dbData,
      isVisible: isTeamMode,
      onLoadIntoBuilder: handleLoadLoadout,
      onStatsChange: setTeamStats,
      savedLoadouts: savedLoadouts,
      deleteLoadout: deleteLoadout,
      renameLoadout: renameLoadout,
      changeFaction: changeFaction,
      reorderLoadout: reorderLoadout,
      setIsTeamMode: setIsTeamMode,
      setFaction: switchFaction,
      setCaseName: setSelectedCaseName,
      teamLoadouts: teamLoadouts,
      setTeamLoadouts: setTeamLoadouts
    }))));
  };
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(/*#__PURE__*/React.createElement(App, null));
}

/* ── mobile_layout.jsx ─────────────────────────────────────────────── */
{
  window.MobileLayout = ({
    loadout,
    setLoadout,
    dbData,
    faction,
    setFaction,
    selectedCaseName,
    setSelectedCaseName,
    alerts,
    activeTrace,
    lockedSlots,
    toggleLock,
    isRandomiserMode,
    setIsRandomiserMode,
    executeRandomiser,
    settings,
    setIsSettingsOpen,
    setIsLoadoutPanelOpen,
    handleShare,
    shareStatus,
    isOptMode,
    SLOTS,
    FACTIONS,
    tooltipHtml,
    setTooltipHtml,
    setIsTeamMode,
    setHasLoadedTeam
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
    const [statMode, setStatMode] = React.useState(() => {
      try {
        return localStorage.getItem('tooltipStatMode') === '1';
      } catch (e) {
        return false;
      }
    });
    React.useEffect(() => {
      window.tooltipStatMode = statMode;
    }, [statMode]);
    const toggleStatMode = () => {
      setStatMode(m => {
        const n = !m;
        window.tooltipStatMode = n;
        try {
          localStorage.setItem('tooltipStatMode', n ? '1' : '0');
        } catch (e) {}
        return n;
      });
    };
    const [activeDataView, setActiveDataView] = React.useState('loadout');
    const displayCase = selectedCaseName || 'Normal';
    const handleToggleView = () => setIsFlipped(!isFlipped);

    // Global Mobile Tooltip Interceptor (STRICTLY for Item Tooltips)
    React.useEffect(() => {
      window.setMobileTooltip = html => setTooltipHtml(html);
      const handleGlobalInteraction = e => {
        // Ignore if clicking the active tooltip overlay itself
        if (e.target.closest('#mobile-tooltip-overlay')) return;

        // Item-DB tooltips take priority (rich lookup), then generic chart HTML tooltips.
        const itemTarget = e.target.closest('[data-tooltip-item]');
        const htmlTarget = e.target.closest('[data-tooltip-html]');
        if (itemTarget && window.getItemTooltip) {
          const content = window.getItemTooltip(itemTarget.getAttribute('data-tooltip-item'), itemTarget.getAttribute('data-tooltip-type') || 'armour', itemTarget.getAttribute('data-tooltip-icon'));
          setTooltipHtml(content);
        } else if (htmlTarget) {
          // Chart tooltips (data-tooltip-html) -> conditions box on mobile tap.
          setTooltipHtml(htmlTarget.getAttribute('data-tooltip-html'));
        }
      };

      // Passive listeners for responsive mobile taps
      document.addEventListener('touchstart', handleGlobalInteraction, {
        passive: true
      });
      document.addEventListener('mousedown', handleGlobalInteraction);
      return () => {
        document.removeEventListener('touchstart', handleGlobalInteraction);
        document.removeEventListener('mousedown', handleGlobalInteraction);
      };
    }, [setTooltipHtml]);

    // Logic updated to immediately trigger tooltip matching the newly selected item
    const handleSelect = (value, type) => {
      if (type === 'faction') {
        setFaction(value);
        if (window.getItemTooltip) setTooltipHtml(window.getItemTooltip(value, 'faction', `${value}.png`));
      } else if (type === 'case') {
        setSelectedCaseName(value);
      } else {
        setLoadout(prev => ({
          ...prev,
          [type]: value
        }));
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
    const isLocked = id => lockedSlots.includes(id);

    // Precise brand styles
    const bgMain = "rgb(5, 5, 5)";
    const bgList = "rgba(5, 5, 5, 0.7)";
    const renderModalContent = () => {
      if (!activeModal) return null;
      const itemCardClass = isSelected => `flex items-center p-2.5 rounded-sm border shadow-inner active:border-yellow-500/50 cursor-pointer ${isSelected ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90 border-[#222]'}`;
      if (activeModal === 'faction' || activeModal === 'case') {
        const list = activeModal === 'faction' ? FACTIONS : [...new Set((dbData.enemy_cases || []).map(c => c.case_name))].sort();
        return /*#__PURE__*/React.createElement("div", {
          className: "grid grid-cols-1 gap-[1px] rounded-lg overflow-hidden",
          style: {
            background: bgList
          }
        }, list.map(item => {
          const isSelected = activeModal === 'faction' ? faction === item : selectedCaseName === item;
          let iconSrc = `../common/icons/${item}.png`;
          if (activeModal === 'case') {
            const row = dbData.enemy_cases.find(r => r.case_name === item && r.icon);
            iconSrc = row ? `../common/icons/${row.icon}` : `../common/icons/${item.toLowerCase().replace(/ /g, '_')}.png`;
          }
          return /*#__PURE__*/React.createElement("div", {
            key: item,
            onClick: () => handleSelect(item, activeModal),
            className: itemCardClass(isSelected)
          }, /*#__PURE__*/React.createElement("img", {
            src: iconSrc,
            className: "w-8 h-8 mr-3 object-contain",
            onError: e => e.target.style.display = 'none'
          }), /*#__PURE__*/React.createElement("span", {
            className: "text-sm font-normal uppercase tracking-widest text-gray-300 whitespace-normal break-words"
          }, item));
        }));
      }
      const slotDef = SLOTS.find(s => s.id === activeModal);
      const items = (dbData.loadout_items || []).filter(i => (i.type || '').toLowerCase() === (slotDef?.type || '').toLowerCase());
      const filtered = items.filter(i => i.item.toLowerCase().includes(searchQuery.toLowerCase()));
      return /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col h-full rounded-lg overflow-hidden",
        style: {
          background: bgList
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "p-2 border-b border-white/5 flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: toggleStatMode,
        title: statMode ? 'Tapping an item shows DETAILED stats' : 'Tapping an item shows simple info',
        className: "shrink-0 w-9 h-9 rounded flex items-center justify-center border transition-colors",
        style: {
          borderColor: statMode ? '#eab308' : '#333',
          color: statMode ? '#eab308' : '#777',
          background: statMode ? 'rgba(234,179,8,0.12)' : 'transparent'
        }
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${statMode ? 'fa-chart-column' : 'fa-circle-info'} text-[14px]`
      })), /*#__PURE__*/React.createElement("input", {
        type: "text",
        placeholder: "Filter items...",
        value: searchQuery,
        onChange: e => setSearchQuery(e.target.value),
        className: "flex-grow bg-black/40 border border-gray-800 rounded py-2 px-3 text-xs text-white outline-none font-normal"
      })), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-3 gap-[1px] pb-20 overflow-y-auto custom-scrollbar-minimal"
      }, filtered.map(item => /*#__PURE__*/React.createElement("div", {
        key: item.item,
        onClick: () => handleSelect(item, activeModal),
        className: `flex flex-col items-center p-2 border shadow-inner cursor-pointer ${loadout[activeModal]?.item === item.item ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/30 border-[#222]'}`
      }, /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        className: "w-10 h-10 object-contain mb-1",
        onError: e => e.target.style.display = 'none'
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[12px] text-center uppercase leading-tight font-normal whitespace-normal break-words"
      }, item.item)))));
    };

    // The constant width footprint of the collapsed sidebar.
    const BASE_SIDEBAR_WIDTH = '3.5rem';
    return /*#__PURE__*/React.createElement("div", {
      className: "flex h-full w-full text-white overflow-hidden relative font-sans font-normal",
      style: {
        background: bgMain
      }
    }, /*#__PURE__*/React.createElement("style", null, `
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
            `), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow h-full overflow-hidden relative shrink-0 w-full"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex h-full mobile-viewport-container",
      style: {
        width: `calc(200vw - ${BASE_SIDEBAR_WIDTH})`,
        transform: `translateX(${isFlipped ? '-100vw' : '0px'})`
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-full overflow-y-auto custom-scrollbar-minimal p-0 shrink-0 bg-[#050505]",
      style: {
        width: `calc(100vw - ${BASE_SIDEBAR_WIDTH})`,
        touchAction: 'pan-y'
      }
    }, !isFlipped && /*#__PURE__*/React.createElement("div", {
      className: "pb-[280px] w-full relative mobile-charts-wrapper flex flex-col gap-1"
    }, window.ChartsView ? /*#__PURE__*/React.createElement(window.ChartsView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction,
      isMobile: true
    }) : /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-center h-[300px] text-xs text-red-500 font-normal uppercase"
    }, "Database Offline"), window.ExtendedChartsView && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "h-1 bg-[#111] w-full my-1 shrink-0"
    }), /*#__PURE__*/React.createElement(window.ExtendedChartsView, {
      loadout: chartLoadout,
      dbData: dbData,
      faction: faction,
      selectedCaseName: selectedCaseName,
      isMobile: true
    }), "                                "))), /*#__PURE__*/React.createElement("div", {
      className: "h-full shrink-0",
      style: {
        width: BASE_SIDEBAR_WIDTH
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "h-full flex flex-col bg-[#050505] shrink-0",
      style: {
        width: `calc(100vw - ${BASE_SIDEBAR_WIDTH})`
      }
    }, isFlipped && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "h-auto border-b border-[#222] flex items-center shrink-0 overflow-x-auto no-scrollbar bg-[#111]"
    }, VIEWS.map(view => {
      const isActive = activeDataView === view;
      const label = view === 'weighted_f' ? 'factored' : view.replace('_', ' ');
      return /*#__PURE__*/React.createElement("button", {
        key: view,
        onClick: () => setActiveDataView(view),
        className: `px-5 py-3 text-[11px] font-normal uppercase transition-colors relative z-10 font-sans border-r border-[#222] last:border-r-0 whitespace-nowrap shrink-0 ${isActive ? 'text-black bg-yellow-500' : 'text-white hover:bg-white/5'}`
      }, label);
    })), /*#__PURE__*/React.createElement("div", {
      className: "overflow-hidden relative",
      style: {
        flex: '3 1 0%',
        minHeight: 0
      }
    }, /*#__PURE__*/React.createElement("div", {
      key: activeDataView,
      className: "h-full w-full animate-in fade-in duration-150 overflow-y-auto custom-scrollbar-minimal pb-[80px]"
    }, activeDataView === 'loadout' && window.LoadoutItemsView && /*#__PURE__*/React.createElement(window.LoadoutItemsView, {
      loadout: chartLoadout
    }), activeDataView === 'enemy' && window.EnemyWeightsView && /*#__PURE__*/React.createElement(window.EnemyWeightsView, {
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName
    }), activeDataView === 'faction' && window.FactionWeightsView && /*#__PURE__*/React.createElement(window.FactionWeightsView, {
      dbData: dbData,
      selectedCaseName: selectedCaseName
    }), activeDataView === 'weighted' && window.WeightedItemsView && /*#__PURE__*/React.createElement(window.WeightedItemsView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeDataView === 'weighted_f' && window.WeightedFactoredItemsView && /*#__PURE__*/React.createElement(window.WeightedFactoredItemsView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeDataView === 'aggregates' && window.WeightedAggregatesView && /*#__PURE__*/React.createElement(window.WeightedAggregatesView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeDataView === 'metrics' && window.MetricsView && /*#__PURE__*/React.createElement(window.MetricsView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }), activeDataView === 'thresholds' && window.ThresholdsView && /*#__PURE__*/React.createElement(window.ThresholdsView, {
      loadout: chartLoadout,
      enemyCases: dbData.enemy_cases,
      selectedCaseName: selectedCaseName,
      enemyMap: dbData.enemy_map,
      dbData: dbData,
      faction: faction
    }))), /*#__PURE__*/React.createElement("div", {
      className: "border-t border-[#222] overflow-y-auto custom-scrollbar-minimal bg-black pb-[200px]",
      style: {
        flex: '2 1 0%',
        minHeight: 0
      }
    }, window.InspectorPanel && /*#__PURE__*/React.createElement(window.InspectorPanel, {
      activeTrace: activeTrace
    }))))), !isFlipped && window.EffectsPanel && /*#__PURE__*/React.createElement(window.EffectsPanel, {
      isMobile: true,
      alerts: alerts,
      tooltipHtml: tooltipHtml,
      setTooltipHtml: setTooltipHtml,
      BASE_SIDEBAR_WIDTH: BASE_SIDEBAR_WIDTH
    })), /*#__PURE__*/React.createElement("div", {
      className: `fixed top-0 right-0 h-auto bg-[#050505]/95 backdrop-blur-md z-[60] border-l border-b border-white/5 rounded-bl-xl transition-all duration-300 transform-gpu flex flex-col shadow-[-2px_2px_4px_rgba(255,255,255,0.08)] ${isExpanded ? 'w-64' : 'w-14'}`,
      style: {
        maxHeight: 'calc(100dvh - 80px)'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-[1px] overflow-y-auto custom-scrollbar-minimal"
    }, /*#__PURE__*/React.createElement("div", {
      onClick: () => setActiveModal('faction'),
      className: `h-12 w-full flex items-center border-b border-white/5 shadow-inner cursor-pointer hover:bg-white/5 shrink-0 ${activeModal === 'faction' ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${faction}.png`,
      className: "w-12 h-12 p-2 object-contain shrink-0"
    }), isExpanded && /*#__PURE__*/React.createElement("span", {
      className: "ml-1 text-[16px] font-normal uppercase tracking-widest text-gray-300"
    }, faction)), /*#__PURE__*/React.createElement("div", {
      onClick: () => setActiveModal('case'),
      className: `h-12 w-full flex items-center border-b border-white/5 shadow-inner cursor-pointer hover:bg-white/5 shrink-0 ${activeModal === 'case' ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${displayCase.toLowerCase().replace(/ /g, '_')}.png`,
      className: "w-12 h-12 p-3 object-contain shrink-0",
      onError: e => e.target.style.display = 'none'
    }), isExpanded && /*#__PURE__*/React.createElement("span", {
      className: "ml-1 text-[16px] font-normal uppercase tracking-widest truncate text-gray-300"
    }, displayCase)), /*#__PURE__*/React.createElement("div", {
      className: "h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px]"
    }), SLOTS.map(slot => {
      const item = loadout[slot.id];
      const rowBgClass = isLocked(slot.id) ? 'bg-emerald-900/40 border-emerald-500/50' : activeModal === slot.id ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black/90 border-white/5 shadow-inner';
      return /*#__PURE__*/React.createElement("div", {
        key: slot.id,
        className: "relative w-full shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        onClick: () => setActiveModal(slot.id),
        className: `h-12 w-full flex items-center border-b border-white/5 ${rowBgClass} cursor-pointer hover:bg-white/5`
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-12 h-12 flex items-center justify-center shrink-0 relative"
      }, item && item.icon ? /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${item.icon}`,
        className: "w-10 h-10 p-1 object-contain"
      }) : /*#__PURE__*/React.createElement("div", {
        className: "w-1 h-1 bg-white/20 rounded-full"
      }), !isExpanded && item && window.ArmourClassDots && window.ArmourClassDots({
        name: item.item,
        size: 6,
        inset: 1
      })), isExpanded && /*#__PURE__*/React.createElement("span", {
        className: `ml-1 text-[16px] font-normal leading-tight uppercase whitespace-normal break-words pr-8 py-1 ${item ? 'text-gray-300' : 'text-gray-600'}`
      }, item?.item || slot.placeholder)), isExpanded && isRandomiserMode && /*#__PURE__*/React.createElement("button", {
        onClick: e => {
          e.stopPropagation();
          toggleLock(slot.id);
        },
        className: `absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center transition-all ${isLocked(slot.id) ? 'text-emerald-400 bg-emerald-500/10' : 'text-white/20'}`
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${isLocked(slot.id) ? 'fa-lock' : 'fa-lock-open'} text-[9px]`
      })));
    }), /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsExpanded(!isExpanded),
      className: `h-10 w-full flex items-center justify-center shrink-0 shadow-md ${isExpanded ? 'bg-black/90 border-t border-white/10' : 'bg-white/5'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas fa-chevron-${isExpanded ? 'right' : 'left'} text-xs text-white/40`
    })))), activeModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[100] bg-black/80 flex items-end",
      onClick: () => setActiveModal(null)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-black border-t border-white/10 rounded-t-xl p-3 overflow-hidden flex flex-col shadow-2xl",
      style: {
        height: '75dvh'
      },
      onClick: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center mb-4"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-[11px] font-normal uppercase tracking-[0.2em] text-yellow-500/80"
    }, getModalTitle()), /*#__PURE__*/React.createElement("button", {
      onClick: () => setActiveModal(null),
      className: "w-8 h-8 rounded-full bg-white/5 flex items-center justify-center"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-times text-xs"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-hidden"
    }, renderModalContent()))), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-0 left-0 w-full bg-[#050505] border-t border-[#222] p-2 flex gap-2 z-50 pr-[60px]",
      style: {
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(0.5rem, env(safe-area-inset-left, 0px))'
      }
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsSettingsOpen?.(true),
      className: "flex-1 h-10 bg-gray-900/50 text-gray-400 rounded-sm flex items-center justify-center border border-transparent"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-cog"
    })), isRandomiserMode ? /*#__PURE__*/React.createElement("div", {
      className: `flex flex-[2] h-10 border rounded-sm overflow-hidden transition-colors ${isOptMode ? 'border-emerald-700/50' : 'border-yellow-700/50'}`
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsRandomiserMode(false),
      className: `flex-1 h-full flex items-center justify-center ${isOptMode ? 'bg-emerald-900/20 text-gray-400' : 'bg-yellow-900/20 text-gray-400'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-times text-xs"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: executeRandomiser,
      className: `flex-[2] h-full flex items-center justify-center font-normal ${isOptMode ? 'bg-emerald-900/40 text-emerald-400' : 'bg-yellow-900/40 text-yellow-400'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${isOptMode ? 'fa-magic' : 'fa-dice'} text-xs mr-1`
    }), " RUN")) : /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsRandomiserMode(true),
      className: `flex-1 h-10 rounded-sm flex items-center justify-center transition-colors ${isOptMode ? 'bg-emerald-900/20 text-emerald-500' : 'bg-yellow-900/20 text-yellow-600'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${isOptMode ? 'fa-magic' : 'fa-dice'}`
    })), /*#__PURE__*/React.createElement("button", {
      onClick: handleToggleView,
      className: "flex-1 h-10 bg-blue-900/40 text-blue-400 hover:text-blue-300 rounded-sm flex items-center justify-center border border-blue-900/50 shadow-lg"
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas fa-${isFlipped ? 'chart-bar' : 'table'}`
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsLoadoutPanelOpen?.(true),
      className: "flex-1 h-10 bg-gray-900/50 text-gray-400 rounded-sm flex items-center justify-center border border-transparent"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-save"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: handleShare,
      className: `flex-1 h-10 rounded-sm flex items-center justify-center border border-transparent ${shareStatus === 'copied' ? 'bg-green-900/30 text-green-400' : 'bg-purple-900/20 text-purple-400 hover:text-purple-300'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${shareStatus === 'copied' ? 'fa-check' : 'fa-share-alt'}`
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        setIsTeamMode?.(true);
        setHasLoadedTeam?.(true);
      },
      className: "flex-1 h-10 bg-cyan-900/20 text-cyan-600 hover:text-cyan-400 rounded-sm flex items-center justify-center border border-transparent"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-users"
    }))));
  };
}

/* ── desktop_layout.jsx ────────────────────────────────────────────── */
{
  window.DesktopLayout = ({
    // State
    loadout,
    setLoadout,
    faction,
    setFaction,
    selectedCaseName,
    setSelectedCaseName,
    isPending,
    dbData,
    loading,
    alerts,
    activeTrace,
    // Feature state
    isRandomiserMode,
    setIsRandomiserMode,
    lockedSlots,
    toggleLock,
    isLoadoutPanelOpen,
    setIsLoadoutPanelOpen,
    isTeamMode,
    setIsTeamMode,
    hasLoadedTeam,
    setHasLoadedTeam,
    teamStats,
    teamLoadouts,
    setTeamLoadouts,
    setTeamStats,
    shareStatus,
    optiToast,
    isOptMode,
    randIcon,
    // Handlers
    executeRandomiser,
    handleShare,
    handleLoadLoadout,
    setIsSettingsOpen,
    // Loadout manager
    savedLoadouts,
    deleteLoadout,
    renameLoadout,
    changeFaction,
    reorderLoadout,
    // Tooltip
    panelTooltipHtml,
    setPanelTooltipHtml,
    // Config
    SLOTS,
    FACTIONS,
    // Computed
    factionOptions,
    selectedFactionOpt,
    caseOptions,
    selectedCaseOpt
  }) => {
    const {
      SelectDropdown,
      InspectorPanel,
      PrismView,
      EffectsPanel
    } = window;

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
    return /*#__PURE__*/React.createElement("div", {
      className: "flex w-full h-full min-h-0 bg-[#050505] relative overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-[250px] flex flex-col bg-black shrink-0 relative z-50 min-h-0 border-r border-[#222]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-[5%] w-full flex flex-col justify-center shrink-0 p-1"
    }, /*#__PURE__*/React.createElement("div", {
      id: "container-action-buttons",
      className: "flex items-center justify-between w-full h-full gap-1 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: `flex h-full gap-1 transition-all duration-500 overflow-hidden ${isTeamMode ? 'w-0 opacity-0 pointer-events-none' : 'flex-[4] opacity-100'}`
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsSettingsOpen?.(true),
      "data-tooltip-html": getSystemTooltip("Randomiser Settings", "fa-cog", "Edit randomiser settings, turn on the <span class=\"text-emerald-400\">optimiser</span>, exclude specific warbonds."),
      className: "flex-1 text-[16px] text-gray-400 hover:text-white bg-gray-900/20 hover:bg-gray-800 h-full flex items-center justify-center rounded transition-all border border-transparent hover:border-gray-700"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-cog"
    })), isRandomiserMode ? /*#__PURE__*/React.createElement("div", {
      className: `flex flex-[2] border rounded overflow-hidden h-full transition-colors ${isOptMode ? 'border-emerald-700/50' : 'border-yellow-700/50'}`
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsRandomiserMode(false),
      className: `px-2 transition-colors ${isOptMode ? 'bg-emerald-900/20 hover:bg-emerald-900/50 text-gray-400 hover:text-white' : 'bg-yellow-900/20 hover:bg-yellow-900/50 text-gray-400 hover:text-white'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-times text-[10px]"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: executeRandomiser,
      "data-tooltip-html": getSystemTooltip(isOptMode ? "Execute Optimiser" : "Execute Randomiser", isOptMode ? "fa-magic" : "fa-dice", isOptMode ? "Run a multi-pass iterative search to find a loadout which meets all safe (upper) thresholds for the current faction and case." : "Generate a purely randomised loadout based on your current constraints and exclusions."),
      className: `flex-grow transition-colors uppercase text-[10px] font-bold tracking-wider flex items-center justify-center gap-1 border-l ${isOptMode ? 'bg-emerald-900/20 hover:bg-emerald-900/50 text-emerald-500 hover:text-emerald-400 border-emerald-800/50' : 'bg-yellow-900/20 hover:bg-yellow-900/50 text-yellow-500 hover:text-yellow-400 border-yellow-800/50'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${randIcon} text-[10px]`
    }), " Run")) : /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsRandomiserMode(true),
      "data-tooltip-html": getSystemTooltip("Randomise", isOptMode ? "fa-magic" : "fa-dice", "Enter generation mode to lock specific items in place while allowing the system to rapidly calculate the remaining empty slots."),
      className: `flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent ${isOptMode ? 'text-emerald-500 hover:text-emerald-300 bg-emerald-900/20 hover:bg-emerald-900/40 hover:border-emerald-900/50' : 'text-yellow-600 hover:text-yellow-400 bg-yellow-900/20 hover:bg-yellow-900/40 hover:border-yellow-900/50'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${randIcon}`
    })), /*#__PURE__*/React.createElement("button", {
      id: "btn-loadout-manager",
      onClick: () => setIsLoadoutPanelOpen(true),
      "data-tooltip-html": getSystemTooltip("Loadouts", "fa-save", "Access saved loadouts."),
      className: "flex-1 text-[16px] text-blue-500 hover:text-blue-300 bg-blue-900/20 hover:bg-blue-900/40 h-full flex items-center justify-center rounded transition-all border border-transparent hover:border-blue-900/50"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-save"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: handleShare,
      "data-tooltip-html": getSystemTooltip("Share Loadout", "fa-share-alt", "Share loadout link."),
      className: `flex-1 text-[16px] ${shareStatus === 'copied' ? 'text-green-400 bg-green-900/20' : 'text-purple-400 hover:text-purple-300 bg-purple-900/20 hover:bg-purple-900/40'} h-full flex items-center justify-center rounded transition-all border border-transparent`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${shareStatus === 'copied' ? 'fa-check' : 'fa-share-alt'}`
    }))), isTeamMode && /*#__PURE__*/React.createElement("button", {
      onClick: () => document.dispatchEvent(new CustomEvent('teamShareRequest')),
      "data-tooltip-html": getSystemTooltip("Share Squad Uplink", "fa-share-alt", "Copy a shareable URL for the current squad composition."),
      className: "flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent text-amber-500 hover:text-amber-400 bg-amber-900/20 hover:bg-amber-900/40 hover:border-amber-900/50"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-share-alt"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => {
        if (window.T) window.T.isTracking = !isTeamMode;
        setIsTeamMode(prev => !prev);
        setHasLoadedTeam(true);
      },
      "data-tooltip-html": getSystemTooltip("Team Builder", "fa-users", "Open the team builder to compare loadouts and view combined squad metrics."),
      className: `flex-1 text-[16px] h-full flex items-center justify-center rounded transition-all border border-transparent ${isTeamMode ? 'text-cyan-400 bg-cyan-900/40 border-cyan-500/50' : 'text-cyan-600 hover:text-cyan-400 bg-cyan-900/20 hover:bg-cyan-900/40 hover:border-cyan-900/50'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-users"
    })))), /*#__PURE__*/React.createElement("div", {
      className: "h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"
    }), /*#__PURE__*/React.createElement("div", {
      className: "bg-black flex flex-col p-[2px] gap-[1px] shrink-0 flex-none relative"
    }, /*#__PURE__*/React.createElement(SelectDropdown, {
      centered: true,
      heightClass: "h-8",
      options: factionOptions,
      value: selectedFactionOpt,
      onChange: opt => setFaction(opt.value)
    }), /*#__PURE__*/React.createElement(SelectDropdown, {
      centered: true,
      heightClass: "h-8",
      options: caseOptions,
      value: selectedCaseOpt,
      onChange: opt => setSelectedCaseName(opt.value),
      placeholder: "No Case Selected",
      disabled: loading
    }), /*#__PURE__*/React.createElement("div", {
      className: `transition-all duration-500 overflow-hidden ${isTeamMode ? 'max-h-0 opacity-0 pointer-events-none' : 'max-h-[800px] opacity-100'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-[1px] group/locks shrink-0"
    }, SLOTS.map(slot => {
      const isLocked = lockedSlots.includes(slot.id);
      const lockedClass = isLocked ? 'bg-emerald-900/80 text-emerald-400 border border-emerald-500/50 shadow-sm' : 'bg-black/80 text-gray-500 hover:text-white border border-gray-700 shadow-sm';
      return /*#__PURE__*/React.createElement("div", {
        key: slot.id,
        className: "relative w-full shrink-0"
      }, /*#__PURE__*/React.createElement(SelectDropdown, {
        heightClass: "h-[52px]",
        placeholder: slot.placeholder,
        options: dbData.loadout_items.filter(i => (i.type || '').toLowerCase() === slot.type.toLowerCase()),
        value: loadout[slot.id],
        onChange: val => setLoadout(prev => ({
          ...prev,
          [slot.id]: val
        })),
        showTooltips: true,
        tooltipType: slot.type
      }), isRandomiserMode && /*#__PURE__*/React.createElement("button", {
        onClick: e => {
          e.stopPropagation();
          toggleLock(slot.id);
        },
        className: `absolute right-1 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-8 h-6 rounded transition-all duration-200 ${lockedClass} opacity-0 group-hover/locks:opacity-100`,
        title: isLocked ? "Unlock Slot" : "Lock Slot"
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas ${isLocked ? 'fa-lock' : 'fa-lock-open'} text-xs`
      })));
    })))), /*#__PURE__*/React.createElement("div", {
      className: "h-[1px] min-h-[1px] w-full bg-gradient-to-r from-black via-gray-400 to-black my-[2px] shrink-0"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow bg-black p-[2px] flex flex-col min-h-0 relative overflow-hidden"
    }, window.TeamBreakdown ? /*#__PURE__*/React.createElement(window.TeamBreakdown, {
      isTeamMode: isTeamMode,
      teamStats: teamStats
    }) : /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 transition-transform duration-500 ease-in-out ${isTeamMode ? 'translate-x-0' : 'translate-x-full'} p-4 text-[10px] text-red-500 uppercase tracking-widest border border-red-500/20 bg-red-950/20 flex items-center text-center justify-center`
    }, "Team Breakdown missing."))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow relative flex overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex transition-transform duration-500 ease-in-out ${isTeamMode ? '-translate-x-full' : 'translate-x-0'}`
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-col min-w-0 bg-black mx-[2px] relative"
    }, PrismView && /*#__PURE__*/React.createElement(PrismView, {
      face1: window.ChartsView ? /*#__PURE__*/React.createElement(window.ChartsView, {
        loadout: chartLoadout,
        enemyCases: dbData.enemy_cases,
        selectedCaseName: selectedCaseName,
        enemyMap: dbData.enemy_map,
        dbData: dbData,
        faction: faction
      }) : null,
      face2: window.ExtendedChartsView ? /*#__PURE__*/React.createElement(window.ExtendedChartsView, {
        loadout: chartLoadout,
        dbData: dbData,
        faction: faction,
        selectedCaseName: selectedCaseName
      }) : null,
      face3: window.DataViewsPanel ? /*#__PURE__*/React.createElement(window.DataViewsPanel, {
        loadout: chartLoadout,
        dbData: dbData,
        selectedCaseName: selectedCaseName,
        faction: faction,
        activeTrace: activeTrace
      }) : null
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-[200px] flex flex-col bg-black shrink-0 relative z-20 min-h-0 shadow-[-8px_0_20px_rgba(0,0,0,0.8)] border-l border-[#222]"
    }, EffectsPanel && /*#__PURE__*/React.createElement(EffectsPanel, {
      isMobile: false,
      alerts: alerts,
      tooltipHtml: panelTooltipHtml,
      setTooltipHtml: setPanelTooltipHtml
    }))), /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 transition-transform duration-500 ease-in-out bg-[#050505] ${isTeamMode ? 'translate-x-0' : 'translate-x-full'}`
    }, hasLoadedTeam && window.TeamView && /*#__PURE__*/React.createElement(window.TeamView, {
      faction: faction,
      caseName: selectedCaseName,
      dbData: dbData,
      isVisible: isTeamMode,
      onLoadIntoBuilder: handleLoadLoadout,
      onStatsChange: setTeamStats,
      savedLoadouts: savedLoadouts,
      deleteLoadout: deleteLoadout,
      renameLoadout: renameLoadout,
      changeFaction: changeFaction,
      reorderLoadout: reorderLoadout,
      teamLoadouts: teamLoadouts,
      setTeamLoadouts: setTeamLoadouts
    }))));
  };
}

/* ── team/team_mobile_layout.jsx ───────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef,
    useMemo
  } = React;
  const TeamMobileLayout = props => {
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
    const FACTIONS = ['bugs', 'bots', 'squids'];
    const {
      setIsTeamMode,
      setFaction,
      setCaseName
    } = props;
    const [isFlipped, setIsFlipped] = useState(false);
    const [activeModal, setActiveModal] = useState(null);
    const [chartPage, setChartPage] = useState(0);
    const [effectsTab, setEffectsTab] = useState(0);
    const scrollRef = useRef(null);
    const effectsScrollRef = useRef(null);
    const {
      teamLoadouts,
      isLoadoutPanelOpen,
      setIsLoadoutPanelOpen,
      showMsg,
      savedLoadouts,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      stats,
      teamConditionsData,
      teamWarningsData,
      handleSlotClick,
      handleLoadoutSelect,
      handleShare
    } = window.useTeamEngine(props);
    const combinedCtx = useRef(null);
    const summedCtx = useRef(null);
    const slotRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
    const chartInstances = useRef(null);
    const factionOptions = FACTIONS.map(f => ({
      label: f.toUpperCase(),
      value: f,
      icon: `${f}.png`
    }));
    const caseOptions = useMemo(() => {
      return [...new Set((props.dbData?.enemy_cases || []).map(c => c.case_name))].sort().map(n => ({
        label: n,
        value: n,
        icon: (props.dbData?.enemy_cases.find(c => c.case_name === n && c.icon) || {}).icon || null
      }));
    }, [props.dbData?.enemy_cases]);
    const currentCaseNameStr = props.caseName || 'NORMAL';
    const displayCaseIcon = (caseOptions.find(c => c.value === props.caseName) || {}).icon || `${currentCaseNameStr.toLowerCase().replace(/ /g, '_')}.png`;
    const teamThresholds = useMemo(() => {
      if (!props.dbData || !props.caseName || !window.CalcEngine?.getScenarioBaselines) return null;
      const baselines = window.CalcEngine.getScenarioBaselines(props.dbData.enemy_cases, props.caseName, props.dbData.enemy_map);
      if (!baselines?.allocations || !baselines?.multipliers) return null;
      const t = {};
      ['Light', 'Medium', 'Heavy'].forEach(cls => {
        const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
        t[cls] = {
          min: min * 4,
          safe: min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5) * 4
        };
      });
      return t;
    }, [props.dbData, props.caseName]);
    useEffect(() => {
      if (!window.TeamChartEngine) return;
      if (chartInstances.current) window.TeamChartEngine.destroy(chartInstances.current);
      chartInstances.current = window.TeamChartEngine.init({
        combined: combinedCtx.current,
        summed: summedCtx.current,
        slots: slotRefs.map(r => r.current)
      });
      if (stats) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
      return () => {
        if (chartInstances.current) {
          window.TeamChartEngine.destroy(chartInstances.current);
          chartInstances.current = null;
        }
      };
    }, []);
    useEffect(() => {
      if (window.TeamChartEngine && stats && chartInstances.current) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
    }, [stats, teamLoadouts]);
    const handleChartScroll = () => {
      const el = scrollRef.current;
      if (el) setChartPage(Math.round(el.scrollLeft / el.clientWidth));
    };
    const handleEffectsScroll = () => {
      const el = effectsScrollRef.current;
      if (el) setEffectsTab(Math.round(el.scrollLeft / el.clientWidth));
    };
    const condCount = teamConditionsData?.length || 0;
    const warnCount = teamWarningsData?.length || 0;
    const hasEffects = condCount + warnCount > 0;

    // Render condition items matching main builder style
    const renderConditions = () => /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 px-2 py-2"
    }, teamConditionsData?.map(c => /*#__PURE__*/React.createElement("div", {
      key: c.id,
      className: "flex items-start gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bolt text-yellow-500 text-sm mt-0.5 w-5 text-center"
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
      className: "text-yellow-500 text-[14px] uppercase tracking-tighter leading-none"
    }, c.label), c.description && /*#__PURE__*/React.createElement("p", {
      className: "text-gray-400 text-[12px] leading-snug mt-1"
    }, c.description), c.modifier && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-white/40 mt-0.5 block"
    }, c.modifier)))), condCount === 0 && /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center py-4 opacity-20"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bolt text-2xl mb-1 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white"
    }, "No conditions active")));

    // Render warning items matching main builder style
    const renderWarnings = () => /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 px-2 py-2"
    }, teamWarningsData?.map((w, i) => {
      const color = w.severity === 'critical' ? 'text-red-500' : 'text-orange-500';
      return /*#__PURE__*/React.createElement("div", {
        key: w.id || i,
        className: "flex items-start gap-2"
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas fa-exclamation-triangle ${color} text-sm mt-0.5 w-5 text-center`
      }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
        className: `${color} text-[14px] uppercase tracking-tighter leading-none`
      }, w.label), w.description && /*#__PURE__*/React.createElement("p", {
        className: "text-gray-400 text-[12px] leading-snug mt-1"
      }, w.description)));
    }), warnCount === 0 && /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center py-4 opacity-20"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check-circle text-2xl mb-1 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white"
    }, "No warnings")));
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full w-full bg-[#050505] text-white overflow-hidden select-none relative",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, showMsg && /*#__PURE__*/React.createElement("div", {
      className: "fixed top-4 left-1/2 -translate-x-1/2 z-[9999] bg-amber-500 text-black px-6 py-3 font-normal text-[10px] tracking-widest shadow-2xl"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check mr-2"
    }), showMsg), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto custom-scrollbar-minimal p-3 flex flex-col gap-3 pb-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex gap-2 shrink-0"
    }, [['FP', stats?.teamFirepower, 'text-amber-400'], ['SUP', stats?.teamSupport, 'text-cyan-400'], ['PWR', stats?.teamPower, 'text-white']].map(([l, v, c]) => /*#__PURE__*/React.createElement("div", {
      key: l,
      className: "flex-1 flex items-center justify-between bg-white/[0.03] border border-white/5 px-3 py-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] uppercase text-white/40 tracking-wider"
    }, l), /*#__PURE__*/React.createElement("span", {
      className: `text-sm font-normal tabular-nums ${c}`
    }, (v || 0).toFixed(1))))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-full aspect-square min-h-[280px] shrink-0"
    }, /*#__PURE__*/React.createElement("div", {
      ref: scrollRef,
      onScroll: handleChartScroll,
      className: "flex overflow-x-auto snap-x snap-mandatory h-full",
      style: {
        scrollbarWidth: 'none',
        WebkitOverflowScrolling: 'touch'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full flex-shrink-0 snap-center relative bg-black border border-white/5 rounded-sm",
      onClick: () => setIsFlipped(f => !f)
    }, /*#__PURE__*/React.createElement("canvas", {
      ref: combinedCtx,
      className: `absolute inset-0 w-full h-full p-2 transition-opacity duration-300 ${isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'}`
    }), /*#__PURE__*/React.createElement("canvas", {
      ref: summedCtx,
      className: `absolute inset-0 w-full h-full p-2 transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-full h-full flex-shrink-0 snap-center bg-black border border-white/5 rounded-sm p-3 overflow-y-auto relative"
    }, window.TeamBreakdown ? /*#__PURE__*/React.createElement(window.TeamBreakdown, {
      isTeamMode: true,
      teamStats: stats
    }) : null)), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10"
    }, [0, 1].map(p => /*#__PURE__*/React.createElement("div", {
      key: p,
      className: `w-1.5 h-1.5 rounded-full transition-colors ${chartPage === p ? 'bg-white' : 'bg-white/20'}`
    })))), teamThresholds && /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 bg-black border border-white/5 rounded-sm p-3"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-row items-center justify-center gap-2 w-full"
    }, ['Light', 'Medium', 'Heavy'].map((cls, idx) => {
      const current = stats?.summedMetrics?.[idx] || 0;
      const {
        min,
        safe
      } = teamThresholds[cls];
      const innerP = min > 0 ? Math.min(1, current / min) : 0;
      const outerP = current > min && safe - min > 0 ? Math.min(1, (current - min) / (safe - min)) : 0;
      const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';
      const rI = 35,
        rO = 45,
        cI = 2 * Math.PI * rI,
        cO = 2 * Math.PI * rO;
      return /*#__PURE__*/React.createElement("div", {
        key: cls,
        className: "flex flex-col items-center flex-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] uppercase tracking-widest text-white/70",
        style: {
          color
        }
      }, "Anti-", cls), /*#__PURE__*/React.createElement("div", {
        className: "relative w-full max-w-[85px] aspect-square flex items-center justify-center my-1"
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 120 120",
        className: "w-full h-full -rotate-90"
      }, /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rI,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rO,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "10"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rI,
        fill: "transparent",
        stroke: color,
        strokeWidth: "10",
        strokeDasharray: `${innerP * cI} ${cI}`,
        className: "transition-all duration-700"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "60",
        cy: "60",
        r: rO,
        fill: "transparent",
        stroke: color,
        strokeWidth: "10",
        strokeDasharray: `${outerP * cO} ${cO}`,
        className: "transition-all duration-700 delay-100"
      })), /*#__PURE__*/React.createElement("span", {
        className: "absolute text-base font-normal tabular-nums text-white"
      }, current.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-center gap-[2px] w-full px-2 text-[9px] tabular-nums"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between w-full"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-white/30 uppercase"
      }, "Min"), /*#__PURE__*/React.createElement("span", {
        className: "text-yellow-500"
      }, min.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between w-full"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-white/30 uppercase"
      }, "Safe"), /*#__PURE__*/React.createElement("span", {
        className: "text-emerald-500"
      }, safe.toFixed(1)))));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 gap-2 shrink-0"
    }, [0, 1, 2, 3].map(i => {
      const isFilled = !!teamLoadouts[i];
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        onClick: () => handleSlotClick(i),
        className: `group relative flex flex-col p-3 rounded-sm cursor-pointer transition-all border shadow-md overflow-hidden ${isFilled ? 'bg-black border-white/10' : 'bg-black border-dashed border-white/10'}`,
        style: {
          minHeight: '180px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 flex flex-col items-center justify-center text-slate-600 transition-opacity duration-300 ${isFilled ? 'opacity-0 pointer-events-none' : 'opacity-100'}`
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-plus text-2xl mb-3 text-slate-700"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-normal uppercase tracking-widest text-center leading-tight"
      }, "Assign", /*#__PURE__*/React.createElement("br", null), "Loadout ", i + 1)), /*#__PURE__*/React.createElement("div", {
        className: `flex flex-col h-full w-full transition-opacity duration-300 ${isFilled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 pb-2 border-b border-white/5 shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-2 h-2 shrink-0 rounded-full",
        style: {
          backgroundColor: CHART_COLORS[i]
        }
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] font-normal uppercase tracking-wider text-white"
      }, teamLoadouts[i]?.name || '')), /*#__PURE__*/React.createElement("div", {
        className: "w-full aspect-square mt-2 relative shrink-0"
      }, /*#__PURE__*/React.createElement("canvas", {
        ref: slotRefs[i],
        className: "absolute inset-0 w-full h-full"
      })), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-wrap justify-center gap-1.5 mt-3 shrink-0 bg-black py-1.5 rounded-sm"
      }, teamLoadouts[i]?.items?.map((it, idx) => /*#__PURE__*/React.createElement("img", {
        key: idx,
        src: `../common/icons/${it.icon}`,
        className: "w-6 h-6 object-contain"
      })))));
    }))), /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 flex flex-col z-40 shadow-[0_-10px_30px_rgba(0,0,0,0.8)]"
    }, hasEffects && /*#__PURE__*/React.createElement("div", {
      className: "bg-black border-t border-white/5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-4 px-3 py-1.5 border-b border-white/5"
    }, [{
      label: 'Conditions',
      count: condCount,
      glow: 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]',
      dimGlow: 'bg-white/15'
    }, {
      label: 'Warnings',
      count: warnCount,
      glow: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]',
      dimGlow: 'bg-white/15'
    }].map((tab, i) => /*#__PURE__*/React.createElement("button", {
      key: i,
      onClick: () => {
        setEffectsTab(i);
        effectsScrollRef.current?.scrollTo({
          left: i * effectsScrollRef.current.clientWidth,
          behavior: 'smooth'
        });
      },
      className: "flex items-center gap-1.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: `w-2 h-2 rounded-full transition-all duration-500 ${effectsTab === i ? tab.glow : tab.dimGlow}`
    }), /*#__PURE__*/React.createElement("span", {
      className: `text-[9px] uppercase tracking-widest transition-colors duration-300 ${effectsTab === i ? 'text-white/80' : 'text-white/25'}`
    }, tab.label), tab.count > 0 && /*#__PURE__*/React.createElement("span", {
      className: `text-[8px] px-1 py-0.5 rounded-sm transition-colors ${effectsTab === i ? 'text-white/70 bg-white/10' : 'text-white/30 bg-white/5'}`
    }, tab.count)))), /*#__PURE__*/React.createElement("div", {
      ref: effectsScrollRef,
      onScroll: handleEffectsScroll,
      className: "flex overflow-x-auto snap-x snap-mandatory",
      style: {
        scrollbarWidth: 'none',
        maxHeight: '140px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full flex-shrink-0 snap-center overflow-y-auto custom-scrollbar-minimal",
      style: {
        maxHeight: '140px'
      }
    }, renderConditions()), /*#__PURE__*/React.createElement("div", {
      className: "w-full flex-shrink-0 snap-center overflow-y-auto custom-scrollbar-minimal",
      style: {
        maxHeight: '140px'
      }
    }, renderWarnings()))), /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-black flex p-[2px] gap-[2px] border-t border-[#222]"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setActiveModal('faction'),
      className: "flex-1 bg-black hover:bg-[#111] transition-colors text-gray-300 border border-gray-800 h-[40px] text-[10px] uppercase font-normal tracking-widest flex items-center justify-center gap-2 rounded-sm relative px-6"
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${props.faction}.png`,
      className: "w-4 h-4 object-contain"
    }), /*#__PURE__*/React.createElement("span", null, props.faction), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-caret-down text-gray-600 absolute right-2"
    })), /*#__PURE__*/React.createElement("button", {
      onClick: () => setActiveModal('case'),
      className: "flex-1 bg-black hover:bg-[#111] transition-colors text-gray-300 border border-gray-800 h-[40px] text-[10px] uppercase font-normal tracking-widest flex items-center justify-center gap-2 rounded-sm relative px-6"
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${displayCaseIcon}`,
      className: "w-4 h-4 object-contain",
      onError: e => e.target.style.display = 'none'
    }), /*#__PURE__*/React.createElement("span", null, currentCaseNameStr), /*#__PURE__*/React.createElement("i", {
      className: "fas fa-caret-down text-gray-600 absolute right-2"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "w-full bg-[#050505] border-t border-[#222] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex gap-2"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: () => setIsTeamMode(false),
      className: "flex-[3] h-10 bg-cyan-900/20 text-cyan-400 hover:bg-cyan-900/40 rounded-sm flex items-center justify-center border border-cyan-900/50 transition-colors"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-arrow-left mr-2"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] font-normal uppercase tracking-widest"
    }, "Builder")), /*#__PURE__*/React.createElement("button", {
      onClick: handleShare,
      className: "flex-1 h-10 bg-amber-900/20 text-amber-500 hover:bg-amber-900/40 rounded-sm flex items-center justify-center border border-amber-900/50 transition-colors"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-share-alt text-sm"
    })))), activeModal && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-[100] bg-black/80 flex items-end backdrop-blur-sm",
      onClick: () => setActiveModal(null)
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full h-auto max-h-[75vh] bg-[#0a0a0a] border-t border-white/10 rounded-t-xl p-4 flex flex-col shadow-[0_-10px_40px_rgba(0,0,0,1)]",
      onClick: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center mb-4 shrink-0"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-[11px] font-normal uppercase tracking-[0.2em] text-yellow-500"
    }, activeModal === 'faction' ? 'SELECT FACTION' : 'SELECT SCENARIO'), /*#__PURE__*/React.createElement("button", {
      onClick: () => setActiveModal(null),
      className: "w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-times text-xs text-white/70"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto custom-scrollbar-minimal pb-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-2"
    }, activeModal === 'faction' && factionOptions.map(opt => /*#__PURE__*/React.createElement("div", {
      key: opt.value,
      onClick: () => {
        setFaction?.(opt.value);
        setActiveModal(null);
      },
      className: `flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${props.faction === opt.value ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black border-[#222] hover:bg-white/5'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${opt.icon}`,
      className: "w-10 h-10 object-contain mb-2"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase text-center font-normal tracking-widest text-gray-300"
    }, opt.label))), activeModal === 'case' && caseOptions.map(opt => /*#__PURE__*/React.createElement("div", {
      key: opt.value,
      onClick: () => {
        setCaseName?.(opt.value);
        setActiveModal(null);
      },
      className: `flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${props.caseName === opt.value ? 'bg-yellow-500/20 border-yellow-500/50' : 'bg-black border-[#222] hover:bg-white/5'}`
    }, /*#__PURE__*/React.createElement("img", {
      src: `../common/icons/${opt.icon || `${opt.label.toLowerCase().replace(/ /g, '_')}.png`}`,
      className: "w-8 h-8 object-contain mb-2 drop-shadow-md",
      onError: e => e.target.style.display = 'none'
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] uppercase text-center font-normal tracking-widest text-gray-300 break-words w-full px-1"
    }, opt.label))))))), window.LoadoutPanel && ReactDOM.createPortal(/*#__PURE__*/React.createElement(window.LoadoutPanel, {
      isOpen: isLoadoutPanelOpen,
      onClose: () => setIsLoadoutPanelOpen(false),
      savedLoadouts: props.savedLoadouts,
      onSelect: handleLoadoutSelect,
      onDelete: props.deleteLoadout,
      onRename: props.renameLoadout,
      changeFaction: props.changeFaction,
      onReorder: props.reorderLoadout
    }), document.body));
  };
  window.TeamMobileLayout = TeamMobileLayout;
}

/* ── team/team_engine.jsx ──────────────────────────────────────────── */
{
  // --- COMPACT TEAM SHARE ENCODING ---
  // Strips empty slots (NO STRATAGEM etc) to produce shorter URLs
  window.teamShareEncode = (faction, caseName, loadouts) => {
    const compact = loadouts.map(l => {
      if (!l) return null;
      const items = (l.items || []).map(it => it.item || it.name).filter(n => n && !n.toUpperCase().startsWith('NO '));
      return {
        n: l.name,
        i: items
      };
    });
    const payload = JSON.stringify({
      f: faction,
      c: caseName,
      l: compact
    });
    try {
      return btoa(encodeURIComponent(payload).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode('0x' + p1)));
    } catch (e) {
      console.error('teamShareEncode failed:', e);
      return null;
    }
  };
  window.teamShareDecode = encoded => {
    try {
      const json = decodeURIComponent(atob(encoded).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join(''));
      return JSON.parse(json);
    } catch (e) {
      console.error('teamShareDecode failed:', e);
      return null;
    }
  };
  const TEAM_CONDITIONS = [{
    id: 'shielded',
    label: 'SHIELDED',
    description: 'FX-12 Shield Relay provides overlapping protection for the A/M-12 Mortar. Team firepower ×1.05.',
    icon: 'shielded',
    modifier: '×1.05 FP',
    check: teamLoadouts => {
      const names = (teamLoadouts || []).filter(Boolean).flatMap(l => (l.items || []).map(it => (it.item || it.name || '').toUpperCase()));
      return names.some(n => n.includes('FX-12') || n.includes('SHIELD GENERATOR RELAY')) && names.some(n => n.includes('A/M-12') || n.includes('MORTAR SENTRY'));
    },
    apply: stats => ({
      ...stats,
      teamFirepower: (stats.teamFirepower || 0) * 1.05,
      summedMetrics: (stats.summedMetrics || []).map((v, i) => i < 3 ? v * 1.05 : v),
      combinedDatasets: (stats.combinedDatasets || []).map(ds => ({
        ...ds,
        data: (ds.data || []).map((v, i) => i < 3 ? v * 1.05 : v)
      }))
    })
  }];
  const TEAM_WARNINGS = [{
    id: 'low_firepower',
    label: 'LOW TEAM FIREPOWER',
    description: 'Combined squad firepower is below 60. Enemy hordes may overwhelm the team.',
    severity: 'critical',
    check: s => s && (s.teamFirepower || 0) < 60
  }];
  window.useTeamEngine = props => {
    const {
      faction,
      caseName,
      dbData,
      isVisible,
      onLoadIntoBuilder,
      onStatsChange,
      savedLoadouts: propSavedLoadouts,
      deleteLoadout: propDelete,
      renameLoadout: propRename,
      changeFaction: propChange,
      reorderLoadout: propReorder,
      teamLoadouts: propTeamLoadouts,
      setTeamLoadouts: propSetTeamLoadouts
    } = props;
    const {
      useState,
      useEffect,
      useMemo
    } = React;
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];

    // Fallback for standalone/testing, but normally supplied via lifted state in calc_engine
    const [localTeamLoadouts, setLocalTeamLoadouts] = useState([null, null, null, null]);
    const teamLoadouts = propTeamLoadouts || localTeamLoadouts;
    const setTeamLoadouts = propSetTeamLoadouts || setLocalTeamLoadouts;
    const [targetSlot, setTargetSlot] = useState(-1);
    const [isLoadoutPanelOpen, setIsLoadoutPanelOpen] = useState(false);
    const [showMsg, setShowMsg] = useState(null);

    // --- TEAM SHARE URL PARSING ---
    // Parse ?teamdata= param and hydrate team loadouts when dbData is available
    useEffect(() => {
      const params = new URLSearchParams(window.location.search);
      const encoded = params.get('teamdata');
      if (!encoded || !dbData?.loadout_items?.length) return;
      const payload = window.teamShareDecode(encoded);
      if (!payload?.l) return;
      const hydrated = [null, null, null, null];
      payload.l.forEach((entry, idx) => {
        if (!entry || idx >= 4) return;
        const items = (entry.i || []).map(itemName => {
          if (!itemName || itemName.toUpperCase().startsWith('NO ')) return {
            item: itemName,
            icon: 'super_earth.png',
            name: itemName
          };
          const match = dbData.loadout_items.find(i => (i.item || '').toUpperCase() === itemName.toUpperCase());
          return match ? {
            ...match
          } : {
            item: itemName,
            name: itemName,
            icon: 'super_earth.png'
          };
        });
        hydrated[idx] = {
          name: entry.n || `Loadout ${idx + 1}`,
          faction: faction,
          factionIcon: `${faction}.png`,
          items
        };
      });
      setTeamLoadouts(hydrated);
      // Clean URL without reload
      window.history.replaceState({}, '', window.location.pathname);
    }, [dbData, faction]);
    const fallbackLoadouts = window.useLoadouts && !propSavedLoadouts ? window.useLoadouts(null, null, null, setIsLoadoutPanelOpen) : {};
    const savedLoadouts = propSavedLoadouts || fallbackLoadouts.savedLoadouts || [];
    const deleteLoadout = propDelete || fallbackLoadouts.deleteLoadout;
    const renameLoadout = propRename || fallbackLoadouts.renameLoadout;
    const changeFaction = propChange || fallbackLoadouts.changeFaction;
    const reorderLoadout = propReorder || fallbackLoadouts.reorderLoadout;

    // RESILIENCE: Map existing items against the CURRENTLY LOADED database faction
    const enrichLoadout = savedLoadout => {
      if (!savedLoadout?.items || !dbData?.loadout_items) return savedLoadout;
      const enrichedItems = savedLoadout.items.map(si => {
        const name = si.name || si.item;
        if (!name || name === 'None') return si;
        const match = dbData.loadout_items.find(i => (i.item || '').trim().toUpperCase() === name.trim().toUpperCase());
        return match ? {
          ...match
        } : {
          ...si,
          item: name
        };
      });

      // OVERRIDE: Force the loaded loadout to adopt the current global faction so calculation isn't blocked!
      return {
        ...savedLoadout,
        items: enrichedItems,
        faction: faction
      };
    };
    const activeTeamLoadouts = useMemo(() => {
      return teamLoadouts.map(l => l ? enrichLoadout(l) : null);
    }, [teamLoadouts, dbData, faction]);
    const buildLoadoutMap = loadout => {
      if (!loadout?.items) return {};
      const map = {};
      let stratCount = 0;
      loadout.items.forEach(item => {
        if (!item) return;
        const type = (item.type || '').toLowerCase();
        let key = ['primary', 'secondary', 'grenade', 'armour', 'booster'].includes(type) ? type : type === 'stratagem' ? `strat${++stratCount}` : type;
        while (map[key]) key += '_alt';
        map[key] = item;
      });
      return map;
    };
    const extractMetrics = r => {
      if (!r) return Array(7).fill(0);
      return [r.totals?.Light?.val || 0, r.totals?.Medium?.val || 0, r.totals?.Heavy?.val || 0, r.extraTotals?.survival?.val || 0, r.extraTotals?.utility?.val || 0, r.extraTotals?.control?.val || 0, r.extraTotals?.tactical?.val || 0];
    };
    const {
      stats,
      teamConditionsData,
      teamWarningsData
    } = useMemo(() => {
      const defaultStats = {
        teamFirepower: 0,
        teamSupport: 0,
        teamPower: 0,
        summedMetrics: Array(7).fill(0),
        contributionData: [],
        combinedDatasets: [],
        individualMetrics: [null, null, null, null]
      };
      if (!window.CalcEngine || !dbData) return {
        stats: defaultStats,
        teamConditionsData: [],
        teamWarningsData: []
      };
      let fp = 0,
        sup = 0,
        pwr = 0;
      const summedMetrics = Array(7).fill(0);
      const contributionData = [];
      const combinedDatasets = [];
      const individualMetrics = [null, null, null, null];
      activeTeamLoadouts.forEach((loadout, i) => {
        if (!loadout) return;
        try {
          const r = window.CalcEngine.getMetrics(buildLoadoutMap(loadout), dbData.enemy_cases, caseName, dbData.enemy_map, dbData);
          if (!r) return;
          const m = extractMetrics(r);
          individualMetrics[i] = m;
          contributionData.push({
            name: loadout.name || `Loadout ${i + 1}`,
            color: CHART_COLORS[i],
            metrics: m
          });
          combinedDatasets.push({
            label: loadout.name || `Loadout ${i + 1}`,
            data: m,
            borderColor: CHART_COLORS[i],
            backgroundColor: `${CHART_COLORS[i]}22`,
            borderWidth: 2,
            pointRadius: 2
          });
          m.forEach((v, idx) => {
            summedMetrics[idx] += v || 0;
          });
          fp += r.totalFirepower?.val || 0;
          sup += r.totalSupport?.val || 0;
          pwr += r.totalPower?.val || 0;
        } catch (e) {
          console.error(e);
        }
      });
      let finalStats = {
        teamFirepower: fp,
        teamSupport: sup,
        teamPower: pwr,
        summedMetrics,
        contributionData,
        combinedDatasets,
        individualMetrics
      };
      const activeConditions = TEAM_CONDITIONS.filter(c => c.check(activeTeamLoadouts));
      activeConditions.forEach(c => {
        finalStats = c.apply(finalStats);
      });

      // Attach conditions/warnings to stats so they flow to the sidebar via onStatsChange
      finalStats.conditions = activeConditions.map(c => ({
        ...c
      }));
      finalStats.warnings = TEAM_WARNINGS.filter(w => w.check(finalStats)).map(w => ({
        ...w
      }));
      return {
        stats: finalStats,
        teamConditionsData: finalStats.conditions,
        teamWarningsData: finalStats.warnings
      };
    }, [activeTeamLoadouts, dbData, faction, caseName]);
    useEffect(() => {
      if (onStatsChange && stats) onStatsChange(stats);
    }, [stats]);
    const handleShare = () => {
      const encoded = window.teamShareEncode(faction, caseName, activeTeamLoadouts);
      if (!encoded) return;
      const url = `${window.location.origin}${window.location.pathname}?teamdata=${encoded}`;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(() => {
          setShowMsg('SQUAD UPLINK COPIED');
          setTimeout(() => setShowMsg(null), 2000);
        }).catch(() => fallbackCopy(url));
      } else {
        fallbackCopy(url);
      }
    };
    const fallbackCopy = text => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setShowMsg('SQUAD UPLINK COPIED');
        setTimeout(() => setShowMsg(null), 2000);
      } catch (e) {
        console.error(e);
      }
      document.body.removeChild(ta);
    };
    useEffect(() => {
      const handler = () => handleShare();
      document.addEventListener('teamShareRequest', handler);
      return () => document.removeEventListener('teamShareRequest', handler);
    }, [activeTeamLoadouts, faction, caseName]);
    const handleLoadoutSelect = raw => {
      const enriched = enrichLoadout(raw);
      setTeamLoadouts(prev => {
        const n = [...prev];
        n[targetSlot] = enriched;
        return n;
      });
      setIsLoadoutPanelOpen(false);
      // Specifically removed the onLoadIntoBuilder crossover injection here so 
      // assigning a Team Loadout doesn't completely overwrite your personal Builder dropdowns!
    };
    return {
      teamLoadouts: activeTeamLoadouts,
      setTeamLoadouts,
      isLoadoutPanelOpen,
      setIsLoadoutPanelOpen,
      showMsg,
      savedLoadouts,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      stats,
      teamConditionsData,
      teamWarningsData,
      handleSlotClick: i => {
        setTargetSlot(i);
        setIsLoadoutPanelOpen(true);
      },
      handleLoadoutSelect,
      handleShare
    };
  };
}

/* ── team/team_view.jsx ────────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef,
    useMemo
  } = React;

  // Inline team power chart — same visual pattern as main builder power_chart.jsx
  const TeamPowerBar = ({
    stats
  }) => {
    const [hover, setHover] = useState('none');
    const fp = stats?.teamFirepower || 0;
    const sup = stats?.teamSupport || 0;
    const total = stats?.teamPower || 0;
    const m = stats?.summedMetrics || Array(7).fill(0);
    const maxY = Math.max(80, Math.ceil(total / 10) * 10);
    const totalPct = maxY > 0 ? total / maxY * 100 : 0;
    const fpPct = total > 0 ? fp / total * 100 : 0;
    const supPct = total > 0 ? sup / total * 100 : 0;
    const fpSegs = [{
      id: 'Light',
      val: m[0],
      color: '#eab308'
    }, {
      id: 'Medium',
      val: m[1],
      color: '#f97316'
    }, {
      id: 'Heavy',
      val: m[2],
      color: '#ef4444'
    }];
    const supSegs = [{
      id: 'Surv',
      val: m[3],
      color: '#22c55e'
    }, {
      id: 'Util',
      val: m[4],
      color: '#3b82f6'
    }, {
      id: 'Ctrl',
      val: m[5],
      color: '#ec4899'
    }, {
      id: 'Tact',
      val: m[6],
      color: '#a855f7'
    }];
    const ticks = [];
    for (let i = 0; i <= maxY; i += 10) ticks.push(i);
    const centerVal = hover === 'fp' ? fp : hover === 'sup' ? sup : total;
    const centerLabel = hover === 'fp' ? 'FIREPOWER' : hover === 'sup' ? 'SUPPORT' : 'TOTAL POWER';
    const centerSize = hover === 'none' ? 'text-4xl' : 'text-3xl';
    const renderSegs = (segs, parentVal) => /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 flex flex-col-reverse transition-opacity duration-300 z-10 ${hover === (parentVal === fp ? 'fp' : 'sup') ? 'opacity-100' : 'opacity-0'}`
    }, segs.map((seg, i) => {
      const pct = parentVal > 0 ? seg.val / parentVal * 100 : 0;
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "w-full relative border-t border-black/30 first:border-t-0 hover:brightness-110 transition-all flex items-center justify-center overflow-hidden",
        style: {
          height: `${pct}%`,
          backgroundColor: seg.color
        },
        title: `${seg.id}: ${seg.val.toFixed(1)}`
      }, pct > 12 && /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none"
      }, seg.val.toFixed(1)));
    }));
    return /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex min-h-[120px] relative bg-black border border-white/5 rounded-sm overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative w-6 shrink-0 pt-4 pb-6"
    }, ticks.slice().reverse().map(tick => /*#__PURE__*/React.createElement("div", {
      key: tick,
      className: "absolute w-full",
      style: {
        bottom: `${tick / maxY * 100}%`
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "absolute right-0 text-[8px] text-white/20 -translate-y-1/2"
    }, tick)))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-20 shrink-0 flex flex-col items-center pt-4 pb-6 ml-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-y-4 inset-x-0 z-0 pointer-events-none"
    }, ticks.map(tick => /*#__PURE__*/React.createElement("div", {
      key: tick,
      className: "absolute w-full border-t border-white/5",
      style: {
        bottom: `${tick / maxY * 100}%`
      }
    }))), /*#__PURE__*/React.createElement("div", {
      className: "relative w-full flex flex-col-reverse rounded bg-[#111] overflow-hidden ring-1 ring-white/5 transition-all duration-700 z-10 mt-auto",
      style: {
        height: `${totalPct}%`
      },
      onMouseLeave: () => setHover('none')
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-full relative flex flex-col-reverse transition-[height] duration-500 cursor-crosshair",
      style: {
        height: `${fpPct}%`
      },
      onMouseEnter: () => setHover('fp')
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 bg-[#7f1d1d] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hover === 'fp' ? 'opacity-0' : 'opacity-100'} ${hover === 'sup' ? 'brightness-50 opacity-60' : ''}`
    }, fp > 0 && hover === 'none' && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] tabular-nums text-white drop-shadow-md"
    }, fp.toFixed(1))), renderSegs(fpSegs, fp)), /*#__PURE__*/React.createElement("div", {
      className: "w-full relative flex flex-col-reverse transition-[height] duration-500 cursor-crosshair",
      style: {
        height: `${supPct}%`
      },
      onMouseEnter: () => setHover('sup')
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute inset-0 bg-[#1e3a5f] flex items-center justify-center transition-all duration-300 z-20 pointer-events-none ${hover === 'sup' ? 'opacity-0' : 'opacity-100'} ${hover === 'fp' ? 'brightness-50 opacity-60' : ''}`
    }, sup > 0 && hover === 'none' && /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] tabular-nums text-white drop-shadow-md"
    }, sup.toFixed(1))), renderSegs(supSegs, sup)))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex flex-col items-center justify-center min-w-0"
    }, /*#__PURE__*/React.createElement("div", {
      className: `tabular-nums tracking-tighter text-white transition-all duration-300 ${centerSize}`
    }, centerVal.toFixed(1)), /*#__PURE__*/React.createElement("div", {
      className: "text-[9px] uppercase tracking-[0.2em] text-white/40 mt-0.5"
    }, centerLabel)), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-1.5 left-0 w-full flex justify-center gap-3 pointer-events-none"
    }, hover === 'none' && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1.5 h-1.5 rounded-sm bg-[#7f1d1d]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/50 uppercase tracking-widest"
    }, "FP")), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1.5 h-1.5 rounded-sm bg-[#1e3a5f]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/50 uppercase tracking-widest"
    }, "Sup"))), hover === 'fp' && fpSegs.map(s => /*#__PURE__*/React.createElement("div", {
      key: s.id,
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1.5 h-1.5 rounded-sm",
      style: {
        backgroundColor: s.color
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/50 uppercase tracking-widest"
    }, s.id.charAt(0)))), hover === 'sup' && supSegs.map(s => /*#__PURE__*/React.createElement("div", {
      key: s.id,
      className: "flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-1.5 h-1.5 rounded-sm",
      style: {
        backgroundColor: s.color
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/50 uppercase tracking-widest"
    }, s.id)))));
  };
  const TeamView = ({
    faction = 'bugs',
    caseName = 'Normal',
    dbData,
    isVisible = true,
    onLoadIntoBuilder,
    onStatsChange,
    ...rest
  }) => {
    const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
    const [isFlipped, setIsFlipped] = useState(false);
    const {
      teamLoadouts,
      isLoadoutPanelOpen,
      setIsLoadoutPanelOpen,
      showMsg,
      savedLoadouts,
      deleteLoadout,
      renameLoadout,
      changeFaction,
      reorderLoadout,
      stats,
      teamConditionsData,
      teamWarningsData,
      handleSlotClick,
      handleLoadoutSelect
    } = window.useTeamEngine({
      faction,
      caseName,
      dbData,
      isVisible,
      onLoadIntoBuilder,
      onStatsChange,
      ...rest
    });
    const combinedCtx = useRef(null);
    const summedCtx = useRef(null);
    const slotRefs = [useRef(null), useRef(null), useRef(null), useRef(null)];
    const chartInstances = useRef(null);
    const teamThresholds = useMemo(() => {
      if (!dbData || !caseName || !window.CalcEngine?.getScenarioBaselines) return null;
      const baselines = window.CalcEngine.getScenarioBaselines(dbData.enemy_cases, caseName, dbData.enemy_map);
      if (!baselines?.allocations || !baselines?.multipliers) return null;
      const t = {};
      ['Light', 'Medium', 'Heavy'].forEach(cls => {
        const min = (baselines.allocations[cls]?.val || 0) * (baselines.multipliers[cls]?.val || 1);
        t[cls] = {
          min: min * 4,
          safe: min * (window.CalcConfig?.SAFETY_FACTOR_VAL || 1.5) * 4
        };
      });
      return t;
    }, [dbData, caseName]);
    useEffect(() => {
      if (!window.TeamChartEngine) return;
      if (chartInstances.current) window.TeamChartEngine.destroy(chartInstances.current);
      chartInstances.current = window.TeamChartEngine.init({
        combined: combinedCtx.current,
        summed: summedCtx.current,
        slots: slotRefs.map(r => r.current)
      });
      if (stats) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
      return () => {
        if (chartInstances.current) {
          window.TeamChartEngine.destroy(chartInstances.current);
          chartInstances.current = null;
        }
      };
    }, []);
    useEffect(() => {
      if (window.TeamChartEngine && stats && chartInstances.current) window.TeamChartEngine.update(chartInstances.current, stats, teamLoadouts);
    }, [stats, teamLoadouts]);
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full w-full bg-[#080808] text-white overflow-hidden select-none relative",
      style: {
        fontFamily: '"Inter", sans-serif'
      }
    }, showMsg && /*#__PURE__*/React.createElement("div", {
      className: "fixed bottom-10 left-1/2 -translate-x-1/2 z-[9999] bg-amber-500 text-black px-6 py-3 font-normal text-[10px] tracking-widest border border-black/20 shadow-2xl"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-satellite-dish mr-2"
    }), showMsg), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow flex gap-2 p-2 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-[320px] shrink-0 flex flex-col min-h-0 overflow-hidden"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-grow bg-black p-2 flex flex-col min-h-0 border border-white/5 overflow-y-auto custom-scrollbar gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "relative min-h-[220px] -mx-2 shrink-0 cursor-pointer",
      onClick: () => setIsFlipped(f => !f)
    }, /*#__PURE__*/React.createElement("canvas", {
      ref: combinedCtx,
      className: `absolute inset-0 w-full h-full transition-opacity duration-300 ${isFlipped ? 'opacity-0 pointer-events-none' : 'opacity-100'}`
    }), /*#__PURE__*/React.createElement("canvas", {
      ref: summedCtx,
      className: `absolute inset-0 w-full h-full transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
    })), teamThresholds && /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 bg-black border border-white/5 rounded-sm p-2 -mx-0.5"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-row items-center justify-center gap-1 w-full"
    }, ['Light', 'Medium', 'Heavy'].map((cls, idx) => {
      const current = stats?.summedMetrics?.[idx] || 0;
      const {
        min,
        safe
      } = teamThresholds[cls];
      const innerP = min > 0 ? Math.min(1, current / min) : 0;
      const outerP = current > min && safe - min > 0 ? Math.min(1, (current - min) / (safe - min)) : 0;
      const color = cls === 'Light' ? '#eab308' : cls === 'Medium' ? '#f97316' : '#ef4444';
      const rI = 28,
        rO = 38,
        cI = 2 * Math.PI * rI,
        cO = 2 * Math.PI * rO;
      return /*#__PURE__*/React.createElement("div", {
        key: cls,
        className: "flex flex-col items-center flex-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] uppercase tracking-widest text-white/70",
        style: {
          color
        }
      }, "Anti-", cls), /*#__PURE__*/React.createElement("div", {
        className: "relative w-full max-w-[76px] aspect-square flex items-center justify-center"
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 100 100",
        className: "w-full h-full -rotate-90"
      }, /*#__PURE__*/React.createElement("circle", {
        cx: "50",
        cy: "50",
        r: rI,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "50",
        cy: "50",
        r: rO,
        fill: "transparent",
        stroke: "#111",
        strokeWidth: "8"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "50",
        cy: "50",
        r: rI,
        fill: "transparent",
        stroke: color,
        strokeWidth: "8",
        strokeDasharray: `${innerP * cI} ${cI}`,
        className: "transition-[stroke-dasharray] duration-700"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: "50",
        cy: "50",
        r: rO,
        fill: "transparent",
        stroke: color,
        strokeWidth: "8",
        strokeDasharray: `${outerP * cO} ${cO}`,
        className: "transition-[stroke-dasharray] duration-700 delay-100"
      })), /*#__PURE__*/React.createElement("span", {
        className: "absolute text-sm font-normal tabular-nums text-white"
      }, current.toFixed(1))), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-center text-[9px] tabular-nums -mt-0.5"
      }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
        className: "text-white/30 uppercase"
      }, "Min "), /*#__PURE__*/React.createElement("span", {
        className: "text-yellow-500"
      }, min.toFixed(1))), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
        className: "text-white/30 uppercase"
      }, "Safe "), /*#__PURE__*/React.createElement("span", {
        className: "text-emerald-500"
      }, safe.toFixed(1)))));
    }))), /*#__PURE__*/React.createElement(TeamPowerBar, {
      stats: stats
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow grid grid-cols-2 grid-rows-2 gap-2 min-h-0 overflow-hidden"
    }, [0, 1, 2, 3].map(i => {
      const isFilled = !!teamLoadouts[i];
      return /*#__PURE__*/React.createElement("div", {
        key: i,
        onClick: () => handleSlotClick(i),
        className: `group relative flex flex-col p-3 cursor-pointer transition-all border min-h-0 overflow-hidden rounded-sm ${isFilled ? 'bg-black border-white/10 hover:border-white/30' : 'bg-black border-dashed border-white/5 hover:border-amber-500/50'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: `absolute inset-0 flex flex-col items-center justify-center text-slate-700 transition-opacity duration-300 ${isFilled ? 'opacity-0 pointer-events-none' : 'opacity-100 group-hover:text-amber-500/60'}`
      }, /*#__PURE__*/React.createElement("i", {
        className: "fas fa-plus text-xl mb-2"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] font-normal uppercase tracking-tighter text-center"
      }, "Assign Loadout ", i + 1)), /*#__PURE__*/React.createElement("div", {
        className: `flex flex-col h-full w-full transition-opacity duration-300 ${isFilled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 pb-2 border-b border-white/5 shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-2 h-2 shrink-0 rounded-full",
        style: {
          backgroundColor: CHART_COLORS[i]
        }
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] font-normal uppercase tracking-tight text-white"
      }, teamLoadouts[i]?.name || '')), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-grow min-h-0 mt-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-1 pr-2 shrink-0 py-1"
      }, teamLoadouts[i]?.items?.map((it, idx) => /*#__PURE__*/React.createElement("img", {
        key: idx,
        src: `../common/icons/${it.icon}`,
        className: "w-7 h-7 object-contain",
        title: it.item || it.name
      }))), /*#__PURE__*/React.createElement("div", {
        className: "flex-grow min-h-0 min-w-0"
      }, /*#__PURE__*/React.createElement("canvas", {
        ref: slotRefs[i],
        style: {
          width: '100%',
          height: '100%'
        }
      })))));
    })), /*#__PURE__*/React.createElement("div", {
      className: "w-[200px] shrink-0 flex flex-col bg-black min-h-0 border-l border-[#222] shadow-[-8px_0_20px_rgba(0,0,0,0.8)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col"
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b border-[#222] pb-1 mb-1 px-2 pt-2 text-gray-400 tracking-widest uppercase text-[10px] shrink-0"
    }, "Active Conditions"), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto custom-scrollbar px-1"
    }, teamConditionsData?.length > 0 ? /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 px-1 mt-1"
    }, teamConditionsData.map(c => /*#__PURE__*/React.createElement("div", {
      key: c.id,
      className: "flex items-start gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bolt text-yellow-500 text-sm mt-0.5 w-5 text-center shrink-0"
    }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
      className: "text-yellow-500 text-[14px] uppercase tracking-tighter leading-none"
    }, c.label), c.description && /*#__PURE__*/React.createElement("p", {
      className: "text-gray-400 text-[12px] leading-snug mt-1"
    }, c.description))))) : /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full opacity-20 py-6"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-bolt text-3xl mb-2 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white"
    }, "No conditions active")))), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 overflow-y-auto custom-scrollbar flex flex-col border-t border-[#222]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "border-b border-[#222] pb-1 mb-1 px-2 pt-2 text-gray-400 tracking-widest uppercase text-[10px] shrink-0"
    }, "Active Warnings"), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto custom-scrollbar px-1"
    }, teamWarningsData?.length > 0 ? /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 px-1 mt-1"
    }, teamWarningsData.map((w, i) => {
      const color = w.severity === 'critical' ? 'text-red-500' : 'text-orange-500';
      return /*#__PURE__*/React.createElement("div", {
        key: w.id || i,
        className: "flex items-start gap-2"
      }, /*#__PURE__*/React.createElement("i", {
        className: `fas fa-exclamation-triangle ${color} text-sm mt-0.5 w-5 text-center shrink-0`
      }), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
        className: `${color} text-[14px] uppercase tracking-tighter leading-none`
      }, w.label), w.description && /*#__PURE__*/React.createElement("p", {
        className: "text-gray-400 text-[12px] leading-snug mt-1"
      }, w.description)));
    })) : /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full opacity-20 py-6"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-check-circle text-3xl mb-2 text-white"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[10px] uppercase text-white"
    }, "Optimal Configuration")))))), window.LoadoutPanel && ReactDOM.createPortal(/*#__PURE__*/React.createElement(window.LoadoutPanel, {
      isOpen: isLoadoutPanelOpen,
      onClose: () => setIsLoadoutPanelOpen(false),
      savedLoadouts: savedLoadouts,
      onSelect: handleLoadoutSelect,
      onDelete: deleteLoadout,
      onRename: renameLoadout,
      changeFaction: changeFaction,
      onReorder: reorderLoadout
    }), document.body));
  };
  window.TeamView = TeamView;
}