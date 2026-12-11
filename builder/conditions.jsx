/**
 * conditions.jsx
 * Centralised engine for evaluating synergies, armor passives, and conditions.
 * Updated: Fixed One-Handed Shield synergy so it strictly requires a single item 
 * to possess both the '1h' and 'backpack' flags simultaneously (e.g. Ballistic Shield).
 */

window.ConditionEngine = {
    // --- FLAG HELPER (simplified: server pre-merges all item data) ---
    checkFlag: (v) => {
        return v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';
    },

    // --- DB LOOKUP (item_stats only — still separate table with per-part data) ---
    getDbStat: (itemName, dbData, statName) => {
        if (!itemName || !dbData || !dbData.item_stats) return undefined;
        const key = Object.keys(dbData.item_stats).find(k => k.toUpperCase() === itemName.toUpperCase());
        return key ? dbData.item_stats[key][statName] : undefined;
    },

    /**
     * Called by calc.jsx to get the mathematical trace objects for a specific item.
     */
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
        
        let lightMult = 1.0, medMult = 1.0, heavyMult = 1.0;
        let lSteps = [], mSteps = [], hSteps = [];
        
        if (flags.peakPhysique) {
            if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
                if (baseHandling < 1.0) {
                    const val = 1.0 / baseHandling;
                    condMult *= val;
                    condSteps.push({ name: "Peak Physique (Handling Normalised)", val: val, audit: null });
                }
            }
            if (isMeleeOnly) {
                condMult *= 1.4;
                condSteps.push({ name: "Peak Physique (Melee Power)", val: 1.4, audit: null });
            } else if (isBayonet && !isMeleeOnly) {
                lightMult *= 1.2; medMult *= 1.2;
                lSteps.push({ name: "Peak Physique (Bayonet)", val: 1.2 });
                mSteps.push({ name: "Peak Physique (Bayonet)", val: 1.2 });
            }
        }

        if (flags.trueGrit && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
            if (baseHandling < 1.0) {
                const val = 1.0 + (2.0 / 3.0) * (1.0 / baseHandling - 1.0); // +20 ergo vs Peak Physique's +30
                condMult *= val;
                condSteps.push({ name: "True Grit (Ergonomics +20)", val: val, audit: null });
            }
        }

        if (flags.epaulettes) {
            if (isMeleeOnly) {
                condMult *= 1.2;
                condSteps.push({ name: "Epaulettes (Melee Power)", val: 1.2, audit: null });
            } else if (isBayonet && !isMeleeOnly) {
                lightMult *= 1.1; medMult *= 1.1;
                lSteps.push({ name: "Epaulettes (Bayonet)", val: 1.1 });
                mSteps.push({ name: "Epaulettes (Bayonet)", val: 1.1 });
            }
        }

        if (flags.rockSolid) {
            if (isMeleeOnly) {
                condMult *= 1.4;
                condSteps.push({ name: "Rock Solid (Melee Power)", val: 1.4, audit: null });
            } else if (isBayonet && !isMeleeOnly) {
                lightMult *= 1.2; medMult *= 1.2;
                lSteps.push({ name: "Rock Solid (Bayonet)", val: 1.2 });
                mSteps.push({ name: "Rock Solid (Bayonet)", val: 1.2 });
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
                    condSteps.push({ name: "Siege Ready (Ammo Eco Norm)", val: val, audit: null });
                }
            }
        }

        // Supply pack strictly ignores disposable items
        if (flags.supplyPack && (type === 'primary' || type === 'secondary' || type === 'grenade' || (isSupportWithoutBackpack && !isDisposable))) {
            let baseAe = parseFloat(item.ammo_economy);
            if (isNaN(baseAe)) baseAe = 1.0;

            if (baseAe > 0) {
                let val = 1.0 / baseAe;
                condMult *= val;
                condSteps.push({ name: "Supply Pack (Ammo Eco Norm)", val: val, audit: null });
            }
        }

        if (flags.unflinching && isSupportWithoutBackpack) {
            condMult *= 1.08;
            condSteps.push({ name: "Unflinching (Support Power)", val: 1.08, audit: null });
        }

        if (flags.gunslinger && type === 'secondary' && !isMelee) {
            condMult *= 1.15;
            condSteps.push({ name: "Gunslinger (Draw Power)", val: 1.15, audit: null });
        }

        if (flags.doubleEdge && itemName === 'LAS-17 DOUBLE-EDGE SICKLE') {
            condMult *= 1.5;
            condSteps.push({ name: "Double Edge (Overheat Power)", val: 1.5, audit: null });
        }

        if (flags.barbarian && itemName === 'CQC-20 BREACHING HAMMER') {
            condMult *= 1.25;
            condSteps.push({ name: "Barbarian (Hammer Synergy)", val: 1.25, audit: null });
        }

        if (type === 'grenade' && (flags.engineering || flags.integrated)) {
            let mag = parseFloat(item.mags_spare);
            if (isNaN(mag) || mag <= 0) mag = 4;
            
            let val = (mag + 2) / mag;
            condMult *= val;
            condSteps.push({ name: `Demolitions Expert (Capacity Scaled: ${mag})`, val: val, audit: null });
        }

        if (flags.oneHandedShield && isOneHanded && (type === 'primary' || type === 'secondary' || isSupportWeapon)) {
            condMult *= 1.20;
            condSteps.push({ name: "One-Handed Shield Synergy", val: 1.20, audit: null });
        }

        // Shielded Turrets synergy applies to sentries AND emplacements and scales based on number of shields equipped
        if (flags.shieldedTurrets && (isSentry || isEmplacement)) {
            let sentryMult = 1.0 + (0.25 * flags.shieldCount);
            condMult *= sentryMult;
            condSteps.push({ name: "Shielded Turrets Synergy", val: sentryMult, audit: null });
        }
        
        const conditionsModifierObj = window.T.const(condMult, "Conditions Multiplier", condSteps, condSteps.length > 0 ? "Product of active condition buffs" : "No active condition buffs");
        
        const classModifiersObj = {
            Light: window.T.const(lightMult, "Light Class Mods", lSteps, lSteps.length ? "Bayonet Mods" : ""),
            Medium: window.T.const(medMult, "Medium Class Mods", mSteps, mSteps.length ? "Bayonet Mods" : ""),
            Heavy: window.T.const(heavyMult, "Heavy Class Mods", hSteps, "")
        };

        return { reloadSpeedMult, conditionsModifierObj, classModifiersObj };
    },

    /**
     * Called by calc.jsx to compute loadout-wide flat survival bonuses.
     */
    calculateLoadoutElementalBonus: (activeItems, dbData, flags) => {
        let elementalBonus = 0;
        const hasFire = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_fire));
        const hasGas = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_gas));
        const hasArc = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_arc));
        
        const arcItemCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_arc)).length;

        if (hasFire) { if (flags.inflammable || flags.acclimated) elementalBonus += 0.5; else if (flags.desertStormer) elementalBonus += 0.4; }
        if (hasGas) { if (flags.filtration || flags.acclimated) elementalBonus += 0.5; else if (flags.desertStormer) elementalBonus += 0.4; }
        if (hasArc) { if (flags.electrical || flags.acclimated) elementalBonus += 0.5; else if (flags.desertStormer) elementalBonus += 0.4; }
        
        // Scaled Defibrillator logic
        if (flags.adrenoDefibrillator && arcItemCount > 0) {
            elementalBonus += (0.3 * arcItemCount);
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

    /**
     * Called by the React App to extract condition UI tags.
     */
    analyze: (loadout, dbData, faction = 'bugs') => {
        const activeItems = Object.values(loadout).filter(Boolean);
        const armorName = loadout.armour ? (loadout.armour.item || '').toUpperCase() : '';

        const uiData = {
            barbarianItems: [], oneHandedShieldItems: [], supplyPackItems: [], peakPhysiqueItems: [], rockSolidItems: [],
            siegeReadyItems: [], gunslingerItems: [], grenadeItems: [], epaulettesItems: [],
            doubleEdgeItems: [], unflinchingItems: [], tacticalMobilityItems: [], survivalBonuses: [],
            shieldedTurretItems: [], trueGritItems: [], missingDataWarnings: []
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
            supplyPack: activeItems.some(i => { const nm = (i.item || '').toUpperCase(); return nm.includes('SUPPLY PACK') || nm.includes('SUPPLY FRV'); }),
            tacticalMobility: activeItems.some(i => ["LIFT-182 WARP PACK", "LIFT-860 HOVER PACK", "LIFT-850 JUMP PACK"].includes((i.item || '').toUpperCase())),
            doubleEdge: activeItems.some(i => (i.item || '').toUpperCase() === 'LAS-17 DOUBLE-EDGE SICKLE') && armorName.includes('INFLAMMABLE'),
            
            oneHandedShield: activeItems.some(i => 
                window.ConditionEngine.checkFlag(i.one_handed) && 
                window.ConditionEngine.checkFlag(i.backpack)
            ),

            shieldedTurrets: shieldCount > 0,
            shieldCount: shieldCount,
            barbarian: activeItems.some(i => (i.item || '').toUpperCase() === 'CQC-20 BREACHING HAMMER') && activeItems.some(i => (i.item || '').toUpperCase() === 'LIFT-182 WARP PACK'),
            splashGuard: activeItems.some(i => (i.item || '').toUpperCase() === 'G/SH-39 SHIELD') && hasExplosiveWeapon
        };

        // Label for the ammo-reset section: the specific source(s) actually equipped.
        uiData.supplySource = (() => {
            const p = activeItems.some(i => (i.item || '').toUpperCase().includes('SUPPLY PACK'));
            const f = activeItems.some(i => (i.item || '').toUpperCase().includes('SUPPLY FRV'));
            return (p && f) ? 'Supply Pack / FRV' : f ? 'Supply FRV' : 'Supply Pack';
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
            const has = (k) => { let v = parseFloat(item[k]); if (!isNaN(v)) return true; v = parseFloat(window.ConditionEngine.getDbStat(name, dbData, k)); return !isNaN(v); };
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
                uiData.oneHandedShieldItems.push({ name, boost: "All Metrics x1.20" });
            }

            if (flags.supplyPack && (['primary', 'secondary', 'grenade'].includes(type) || (isSupportWithoutBackpack && !isDisposable))) {
                let baseAe = parseFloat(item.ammo_economy);
                if (isNaN(baseAe)) baseAe = 1.0;

                if (baseAe > 0) {
                    let mult = 1 / baseAe;
                    uiData.supplyPackItems.push({ name, boost: `Ammo Economy Modifier (Metrics x${mult.toFixed(2)})` });
                }
            }

            if (flags.peakPhysique) {
                let boosts = [];
                if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
                    let hd = parseFloat(item.handling) || 1.0;
                    if (hd < 1.0) boosts.push(`Handling Normalised (Metrics x${(1/hd).toFixed(2)})`);
                }
                if (isMeleeOnly) boosts.push("Melee Power x1.40");
                else if (isBayonet && !isMeleeOnly) boosts.push("Bayonet Power vs L/M x1.20");

                if (boosts.length > 0) uiData.peakPhysiqueItems.push({ name, boost: boosts.join('\n') });
            }

            if (flags.rockSolid) {
                if (isMeleeOnly) uiData.rockSolidItems.push({ name, boost: "Melee Power x1.40" });
                else if (isBayonet && !isMeleeOnly) uiData.rockSolidItems.push({ name, boost: "Bayonet Power vs L/M x1.20" });
            }
            
            if (flags.gunslinger && type === 'secondary' && !isMelee) uiData.gunslingerItems.push({ name, boost: "Firepower/Draw x1.15" });

            if (flags.epaulettes) {
                let boosts = [];
                if (type === 'primary') boosts.push(getDynamicReloadText(item, 1.3));
                
                if (isMeleeOnly) boosts.push("Melee Power x1.20");
                else if (isBayonet && !isMeleeOnly) boosts.push("Bayonet Power vs L/M x1.10");

                if (boosts.length > 0) uiData.epaulettesItems.push({ name, boost: boosts.join('\n') });
            }

            if (flags.siegeReady) {
                let boosts = [];
                if (type === 'primary') boosts.push(getDynamicReloadText(item, 1.3));
                
                let baseAe = parseFloat(item.ammo_economy);
                if (isNaN(baseAe)) baseAe = 1.0;

                let siegeModifier = (1.0 + baseAe) / 2.0;
                if ((type === 'primary' || type === 'secondary' || isSupportWithoutBackpack) && siegeModifier > 0) {
                    boosts.push(`Ammo Economy Modifier (Metrics x${(1.0/siegeModifier).toFixed(2)})`);
                }
                if (boosts.length > 0) uiData.siegeReadyItems.push({ name, boost: boosts.join('\n') });
            }

            if (flags.trueGrit) {
                let boosts = [];
                if (isSupportWeapon && !isDisposable) boosts.push(getDynamicReloadText(item, 1.3));
                if (type === 'primary' || type === 'secondary' || isSupportWeapon) {
                    let hd = parseFloat(item.handling) || 1.0;
                    if (hd < 1.0) boosts.push(`Ergonomics Improved (Metrics x${(1.0 + (2.0/3.0)*(1.0/hd - 1.0)).toFixed(2)})`);
                }
                if (boosts.length > 0) uiData.trueGritItems.push({ name, boost: boosts.join('\n') });
            }

            // Missing item_stats data for any active reload buff -> assume x1.00 and warn.
            const _reloadBuff = (flags.siegeReady && type === 'primary') || (flags.epaulettes && type === 'primary') || (flags.trueGrit && isSupportWeapon && !isDisposable);
            if (_reloadBuff) {
                const _miss = reloadDataMissing(item, name);
                if (_miss.length) uiData.missingDataWarnings.push({ name, boost: `Missing ${_miss.join(', ')} in item stats — reload effect assumed x1.00.` });
            }

            if (flags.barbarian && name.toUpperCase() === 'CQC-20 BREACHING HAMMER') {
                uiData.barbarianItems.push({ name, boost: "All Metrics x1.25" });
            }

            if (type === 'grenade' && (flags.engineering || flags.integrated)) {
                let mag = parseFloat(item.mags_spare);
                if (isNaN(mag)) mag = parseFloat(window.ConditionEngine.getDbStat(name, dbData, 'mags_spare'));
                if (isNaN(mag) || mag <= 0) mag = 4;
                
                let mult = (mag + 2) / mag;
                uiData.grenadeItems.push({ name, boost: `All Metrics x${mult.toFixed(2)}` });
            }

            if (flags.doubleEdge && name.toUpperCase() === 'LAS-17 DOUBLE-EDGE SICKLE') uiData.doubleEdgeItems.push({ name, boost: "Firepower x1.50" });

            if (flags.unflinching && isSupportWithoutBackpack) {
                const unflinchVal = faction === 'bots' ? 1.1 : (faction === 'squids' ? 1.08 : 1.05);
                uiData.unflinchingItems.push({ name, boost: `Firepower x${unflinchVal.toFixed(2)}` });
            }

            if (flags.shieldedTurrets && (isSentry || isEmplacement)) {
                let sentryMult = 1.0 + (0.25 * flags.shieldCount);
                uiData.shieldedTurretItems.push({ name, boost: `All Metrics x${sentryMult.toFixed(2)}` });
            }
        });

        // ── Elemental & Hazard Survivability Breakdowns ──
        let hazardBonus = 0;
        const hasFire = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_fire));
        const hasGas = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_gas));
        const hasArc = activeItems.some(i => window.ConditionEngine.checkFlag(i.is_arc));
        const arcItemCount = activeItems.filter(i => window.ConditionEngine.checkFlag(i.is_arc)).length;

        if (hasFire) { hazardBonus += (flags.inflammable || flags.acclimated) ? 0.5 : (flags.desertStormer ? 0.4 : 0); }
        if (hasGas) { hazardBonus += (flags.filtration || flags.acclimated) ? 0.5 : (flags.desertStormer ? 0.4 : 0); }
        if (hasArc) { hazardBonus += (flags.electrical || flags.acclimated) ? 0.5 : (flags.desertStormer ? 0.4 : 0); }
        if (flags.adrenoDefibrillator && arcItemCount > 0) { hazardBonus += (0.3 * arcItemCount); }

        if (hazardBonus > 0) {
            let affectingItemsCount = activeItems.filter(i => 
                window.ConditionEngine.checkFlag(i.is_fire) ||
                window.ConditionEngine.checkFlag(i.is_gas) ||
                window.ConditionEngine.checkFlag(i.is_arc)
            ).length;
            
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

        if (flags.tacticalMobility) uiData.tacticalMobilityItems.push({ name: "Mobility Pack Synergy", boost: "Tactical Score x1.20" });

        return { uiData, flags, faction };
    }
};

window.ConditionsPanel = ({ activeConditions }) => {
    const data = activeConditions?.uiData || activeConditions;
    if (!data || Object.keys(data).length === 0) return null;
    
    const sections = [
        { items: data.barbarianItems, icon: 'fa-hammer', title: 'Barbarian' },
        { items: data.oneHandedShieldItems, icon: 'fa-shield-alt', title: '1-h Shield Synergy' },
        { items: data.shieldedTurretItems, icon: 'fa-chess-rook', title: 'Shielded Turrets' },
        { items: data.peakPhysiqueItems, icon: 'fa-dumbbell', title: 'Peak Physique' },
        { items: data.rockSolidItems, icon: 'fa-mountain', title: 'Rock Solid' },
        { items: data.gunslingerItems, icon: 'fa-hat-cowboy', title: 'Gunslinger' },
        { items: data.epaulettesItems, icon: 'fa-user-shield', title: 'Reinforced Epaulettes' },
        { items: data.doubleEdgeItems, icon: 'fa-bolt', title: 'Supercharged Double Edge' },
        { items: data.supplyPackItems, icon: 'fa-box-open', title: data.supplySource || 'Supply Pack' },
        { items: data.siegeReadyItems, icon: 'fa-shield-alt', title: 'Siege-Ready' },
        { items: data.trueGritItems, img: 'true_grit.png', title: 'True Grit' },
        { items: data.grenadeItems, icon: 'fa-bomb', title: 'Demolitions' },
        { items: data.unflinchingItems, icon: 'fa-crosshairs', title: 'Unflinching' },
        { items: data.tacticalMobilityItems, icon: 'fa-wind', title: 'Tactical Mobility' },
        { items: data.survivalBonuses, icon: 'fa-medkit', title: 'Elemental Resistance' },
        { items: data.missingDataWarnings, icon: 'fa-triangle-exclamation', title: 'Missing Data', warn: true }
    ].filter(s => s.items && s.items.length > 0);

    return (
        <div className="flex flex-col h-full overflow-y-auto custom-scrollbar bg-black p-[1px] font-sans" style={{ fontFamily: '"Inter", sans-serif' }}>
            <div className="border-b border-[#222] pb-1 mb-1 text-gray-400 tracking-widest uppercase text-[10px] w-full text-left">
                Active Conditions
            </div>
            
            {!sections.length ? (
                <div className="flex flex-col items-center justify-center h-full opacity-20">
                    <i className="fas fa-bolt text-3xl mb-2 text-white"></i>
                    <p className="text-[10px] uppercase text-white mt-2">No conditions active</p>
                </div>
            ) : (
                <div className="space-y-6 px-1 mt-1">
                    {sections.map((section, idx) => (
                        <div key={idx} className="animate-in fade-in slide-in-from-right-4 duration-300">
                            <div className="flex items-center gap-2 mb-1">
                                {section.img
                                    ? <img src={`../common/icons/${section.img}`} className="w-5 h-5 object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                                    : <i className={`fas ${section.icon} ${section.warn ? 'text-orange-400' : 'text-yellow-500'} text-lg w-5 text-center`}></i>}
                                <h4 className={`${section.warn ? 'text-orange-400' : 'text-yellow-500'} text-[18px] uppercase tracking-tighter leading-none`}>{section.title}</h4>
                            </div>
                            
                            <div className="pl-4 ml-2.5 border-l border-yellow-500/20 space-y-3 mt-3">
                                {section.items.map((item, i) => (
                                    <div key={i} className="flex flex-col relative group">
                                        <div className="absolute -left-[17px] top-2 w-3 h-px bg-yellow-500/20 group-hover:bg-yellow-500/50 transition-colors"></div>
                                        
                                        <span className="text-white text-[14px] uppercase leading-none mb-1">{item.name}</span>
                                        {/* Darker off-white text at 14px to separate from pure white item name */}
                                        <span className="text-gray-400 font-sans text-[14px] whitespace-pre-wrap leading-snug">{item.boost}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};