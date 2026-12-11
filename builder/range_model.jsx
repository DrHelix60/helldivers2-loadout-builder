/**
 * range_model.jsx  —  window.RangeModel + range-formula globals. SINGLE SOURCE OF TRUTH.
 * Shared by the builder (range_chart.jsx) and the admin editor (range_editor.jsx); BOTH load
 * this file FIRST. Do not duplicate these formulas in either consumer.
 *   E(d) = 100 · falloff · hit · recoil · ergo   (physics modes)
 *   K = ½·ρ·A·Cd ÷ (mass/1000),  A = π·(calibre/2/1000)²
 *   falloff(d) = 1 − 0.75·(1 − e^(−2·K·d))   (stats-page / game_data_view.js coefficient)
 * Exposes: RANGE_CONFIG_DEFAULT, rangeFactorsAt, itemRangeModes, computeRangeCurve,
 *          computeItemCurves, RangeModel.physicsBreakdown.
 */
window.RANGE_CONFIG_DEFAULT = {
    chart:   { MAX_DISTANCE: 100, RESOLUTION: 1 },
    physics: { RHO: 1.2, BASE_TARGET_SIZE: 0.5, HUMAN_ERROR_MRAD: 0.1 },
    limits:  { MAX_THROW_RANGE: 50, SENTRY_DEADZONE: 10, MELEE_MAX_RANGE: 3, BAYONET_RANGE: 2, GRENADE_BLAST_FALLOFF: 5 },
    area:    { DANGER_MULT: 0.75 },   // flat effectiveness while standing inside an area stratagem's spread (25% penalty), snaps to 100% at the edge
    coeff:   { DAMAGE_FALLOFF_MAX: 0.75, DRAG_K: 2, ERGO_PIVOT: 50, ERGO_STATIC: 0.20, ERGO_DYNAMIC: 0.80, ERGO_DYN_DECAY: 5, RECOIL_SETTLE_MS: 5.0, RECOIL_PACING_DIST: 40 }
};

(function () {
    const n = (v, f) => { if (v === null || v === undefined || v === '') return f; const x = parseFloat(v); return isNaN(x) ? f : x; };
    const has = (v) => v !== null && v !== undefined && v !== '';
    const flag = (v) => v === 1 || v === '1' || v === true || String(v).toLowerCase() === 'yes';

    function physicsBreakdown(it, dist, cfg) {
        const mass = n(it.mass, 0), drag = n(it.drag, 0.3), calibre = n(it.calibre, 0);
        let K = 0;
        if (mass > 0 && calibre > 0) { const A = Math.PI * Math.pow((calibre / 2) / 1000, 2); K = (0.5 * cfg.physics.RHO * A * drag) / (mass / 1000); }
        const falloff = K === 0 ? 1 : 1 - cfg.coeff.DAMAGE_FALLOFF_MAX * (1 - Math.exp(-cfg.coeff.DRAG_K * K * dist));

        const bs = n(it.spread, 0), sH = n(it.spread_h, bs), sV = n(it.spread_v, bs);
        const devM = ((Math.sqrt(sH * sH + sV * sV) + cfg.physics.HUMAN_ERROR_MRAD) / 1000) * dist;
        const units = n(it.units, 1);
        const target = cfg.physics.BASE_TARGET_SIZE + (it.hasExpl ? n(it.inner_radius, 1) : 0) + (units > 1 ? devM * (1 - 1 / units) : 0);
        const hit = dist === 0 ? 1 : 1 / (1 + Math.pow(devM / target, 2));

        let recoil = 1;
        const rpm = n(it.rpm, 0);
        if (rpm > 0) {
            const rMag = Math.sqrt(Math.pow(n(it.recoil_h, 0), 2) + Math.pow(n(it.recoil_v, 0), 2));
            const pacing = (dist * dist) / ((dist * dist) + Math.pow(cfg.coeff.RECOIL_PACING_DIST, 2));
            recoil = (60000 / ((60000 / rpm) + (rMag * cfg.coeff.RECOIL_SETTLE_MS) * pacing)) / rpm;
        }

        let ergo = n(it.ergo, n(it.ergonomics, has(it.handling) ? parseFloat(it.handling) * 100 : 50)), ergoF = 1;
        if (ergo < cfg.coeff.ERGO_PIVOT) {
            const def = 1 - (ergo / cfg.coeff.ERGO_PIVOT);
            ergoF = Math.max(0, 1 - (cfg.coeff.ERGO_STATIC * def + (cfg.coeff.ERGO_DYNAMIC * def) * (cfg.coeff.ERGO_DYN_DECAY / (dist + cfg.coeff.ERGO_DYN_DECAY))));
        }
        return { falloff, hit, recoil, ergo: ergoF, score: 100 * falloff * hit * recoil * ergoF };
    }

    window.rangeFactorsAt = function (it, dist, cfg) {
        cfg = cfg || window.RANGE_CONFIG_DEFAULT;
        if (it.path === 'physics') return physicsBreakdown(it, dist, cfg);
        if (it.path === 'spray') return { falloff: null, hit: null, recoil: null, ergo: null, score: 100 };   // flat; max_range cutoff applied in computeRangeCurve
        if (it.path === 'beacon') return { falloff: null, hit: null, recoil: null, ergo: null, score: 100 };  // beacon geometry applied in computeRangeCurve
        if (it.path === 'melee') return { falloff: 1, hit: 1, recoil: 1, ergo: 1, score: dist <= cfg.limits.MELEE_MAX_RANGE ? 100 : 0 };
        return { falloff: null, hit: null, recoil: null, ergo: null, score: 0 };
    };

    // Build the firing modes for a raw RANGE_INPUTS entry (type-driven; Explosion is a payload).
    window.itemRangeModes = function (raw) {
        if (!raw) return [];
        const cat = (raw.type || '').toLowerCase(), name = (raw.item || '').toUpperCase();
        const support = flag(raw.support_weapon);
        const beacon = cat === 'stratagem' && /EAGLE|ORBITAL|STRIKE|BARRAGE/.test(name);
        const sentry = /SENTRY|EMPLACEMENT|TURRET|TOWER|MINE/.test(name);
        const common = { item: raw.item, type: raw.type, icon: raw.icon, melee: flag(raw.melee), bayonet: flag(raw.bayonet), support, sentry };

        const backpack = flag(raw.backpack);
        // area footprint may be on the raw entry OR on one of its mode/part rows
        const areaSrc = ((raw.impact_shape && String(raw.impact_shape).toLowerCase().match(/circle|line/)) ? raw
                        : (raw.modes || []).find(m => (m.impact_shape || '').toString().toLowerCase().match(/circle|line/))) || null;
        const areaShape = areaSrc ? (areaSrc.impact_shape || '').toString().toLowerCase() : '';
        const isArea = cat === 'stratagem' && !support && !backpack && (areaShape === 'circle' || areaShape === 'line');
        if (isArea) {   // eagle/orbital AREA attack — you want to be OUTSIDE the impact zone
            return [Object.assign({}, common, {
                ctype: 'Area', path: 'area', delivery: 'area', shape: areaShape,
                impact_spread: areaSrc.impact_spread, impact_length: areaSrc.impact_length, impact_width: areaSrc.impact_width
            })];
        }
        // Beacon strike: called-in orbital/eagle (not area) with a projectile + explosion — the shell
        // lands at the thrown beacon and explodes there. Range = beacon throw range, not shell flight.
        const subtype = (raw.subtype || '').toLowerCase();
        const isCalled = cat === 'stratagem' && !support && !backpack && (subtype === 'orbital' || subtype === 'eagle' || beacon);
        const hasProjMode = (raw.modes || []).some(m => /projectile/i.test(m.ctype));
        if (isCalled && !isArea && (hasProjMode || raw.has_explosive)) {
            return [Object.assign({}, common, { ctype: 'Beacon', path: 'beacon', delivery: 'beacon', hasExpl: true, inner_radius: raw.inner_radius, outer_radius: raw.outer_radius })];
        }
        if (cat === 'grenade') {   // thrown grenade — one thrown mode
            return [Object.assign({}, common, { ctype: 'Thrown', path: 'thrown', delivery: 'thrown', hasExpl: true, inner_radius: raw.inner_radius, outer_radius: raw.outer_radius })];
        }
        const out = [];
        (raw.modes || []).forEach(m => {
            const hasVel = (parseFloat(m.velocity) || 0) > 0, hasMax = has(m.max_range);
            if (!hasVel && !hasMax) return;                 // no range data → not a usable mode
            const isProj = /projectile/i.test(m.ctype);
            const expl = raw.has_explosive && isProj;
            out.push(Object.assign({}, common, m, {
                ctype: m.ctype, path: hasVel ? 'physics' : 'spray',
                delivery: expl ? 'shot' : 'none', hasExpl: expl,
                inner_radius: expl ? raw.inner_radius : null, outer_radius: expl ? raw.outer_radius : null
            }));
        });
        if (!out.length && flag(raw.melee)) out.push(Object.assign({}, common, { ctype: 'Melee', path: 'melee', delivery: 'none' }));
        return out;
    };

    window.computeRangeCurve = function (item, config, mods) {
        const cfg = config || window.RANGE_CONFIG_DEFAULT;
        const it = item;
        const L = Object.assign({}, cfg.limits);
        if (mods) { if (mods.throwRangeMult) L.MAX_THROW_RANGE *= mods.throwRangeMult; if (mods.maxRangeMult && it.max_range) it.max_range *= mods.maxRangeMult; }
        const c = Object.assign({}, cfg, { limits: L });
        const MAX = c.chart.MAX_DISTANCE, res = Math.max(1, c.chart.RESOLUTION || 1);
        const thrown = it.delivery === 'thrown', shot = it.delivery === 'shot', area = it.delivery === 'area', beaconStrike = it.delivery === 'beacon';
        const ir = n(it.inner_radius, thrown ? 0 : 1), or = n(it.outer_radius, thrown ? c.limits.GRENADE_BLAST_FALLOFF : 5);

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
            if (areaReach <= 0) areaReach = 50;   // fallback if unspecified
        }
        const throwR = c.limits.MAX_THROW_RANGE;
        const AF = (c.area && c.area.DANGER_MULT != null) ? c.area.DANGER_MULT : 0.75;

        const out = [];
        for (let d = 0; d <= MAX; d += res) {
            let score;
            if (beaconStrike) {
                const throwR = c.limits.MAX_THROW_RANGE, o = n(it.outer_radius, 5) || 5;
                if (d < o) score = 75;
                else if (d <= throwR) score = 100;
                else if (d <= throwR + o) score = 100 * (1 - (d - throwR) / o);
                else score = 0;
            } else if (area) {
                if (d < areaReach) {
                    // inside the spread — flat 25% penalty (you're standing in the landing zone)
                    score = 100 * AF;
                } else if (d <= areaReach + throwR) {
                    score = 100;                                   // sweet spot: outside zone, beacon still lands in
                } else {
                    const dropEnd = areaReach + throwR + areaReach; // beacon thrown to the far edge of the zone
                    score = d <= dropEnd && (dropEnd - (areaReach + throwR)) > 0
                        ? 100 * (1 - (d - (areaReach + throwR)) / (dropEnd - (areaReach + throwR)))
                        : 0;
                }
            } else if (thrown) {
                const rIn = c.limits.MAX_THROW_RANGE + ir, rOut = c.limits.MAX_THROW_RANGE + Math.max(or, ir);
                if (d <= rIn) score = 100; else if (d <= rOut && (rOut - rIn) > 0) score = 100 * (1 - (d - rIn) / (rOut - rIn)); else score = 0;
            } else {
                score = window.rangeFactorsAt(it, d, c).score;
                if (shot) { if (d <= ir) score = 0; else if (d <= or) { const rD = or - ir; if (rD > 0) score *= (d - ir) / rD; } }
                if (it.bayonet && d <= c.limits.BAYONET_RANGE) score = Math.max(score, 100);
                if (it.sentry && d < c.limits.SENTRY_DEADZONE) score *= Math.max(0, d / c.limits.SENTRY_DEADZONE);
                if (it.max_range && d > it.max_range) score = 0;    // hard cutoff (component ends here)
            }
            out.push({ d, score: Math.min(100, Math.max(0, score)) });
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
            per.push({ ctype: m.ctype, curve, sig, mode: m });
        });
        const counts = {};
        per.forEach(p => { counts[p.ctype] = (counts[p.ctype] || 0) + 1; p.key = counts[p.ctype] > 1 ? `${p.ctype} ${counts[p.ctype]}` : p.ctype; });
        let combined = [];
        if (per.length) {
            const len = per[0].curve.length;
            for (let i = 0; i < len; i++) { let s = 0; per.forEach(p => { const v = p.curve[i]; if (v && v.score > s) s = v.score; }); combined.push({ d: per[0].curve[i].d, score: s }); }
        }
        return { combined, per };
    };

    // Exposed for direct callers (the builder chart) that already know a component is physics.
    window.RangeModel = { physicsBreakdown: physicsBreakdown, config: window.RANGE_CONFIG_DEFAULT };
})();