/* ==========================================================================
   SHARED RANGE MODEL (single source of truth) — lives here so the builder needs
   no extra compiler entry. The admin range_editor.jsx references these window.*
   globals rather than redefining the formulas.
   ========================================================================== */
// Range model lives in range_model.jsx (window.RangeModel + globals), loaded before this file.

/**
 * range_chart.jsx
 * Simulates and visualises loadout effective ranges from 0-100m.
 * Updated: Removed fixed minimum widths to allow text to wrap natively in 
 * the mobile Effects Box. Constrained wide tooltips to desktop only.
 * Performance Update: Eliminated "Hover Thrashing" by migrating React state hovers
 * to pure CSS GPU-accelerated group-hovers. Added React.useDeferredValue for lazy evaluation.
 */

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
}

const RANGE_RULES = {
    CHART: {
        MAX_DISTANCE: 150, // X-axis limit (meters)
        RESOLUTION: 1      // Calculate score every 1 meter
    },
    PHYSICS: {
        RHO: 1.2,               // Air density
        BASE_TARGET_SIZE: 0.5,  // 1.0m diameter target for drop-off calculation
        BASE_RPM_FALLBACK: 60,  // Default RPM if database is missing it
        HUMAN_ERROR_MRAD: 0.1   // Baseline sway/inaccuracy
    },
    LIMITS: {
        MAX_THROW_RANGE: 50,    // Eagles & Orbitals max beacon distance
        SENTRY_DEADZONE: 10,    // Sentries/Emplacements track poorly at point-blank
        MELEE_MAX_RANGE: 3,     // Pure Melee weapons range limit
        BAYONET_RANGE: 2,       // Guaranteed 100% effectiveness in CQC for bayonets
        GRENADE_THROW_RANGE: 35, // Hand-grenade max throw distance (grenades carry no DB range/blast data)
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
const classifyVal = (v) => {
    if (v === null || v === undefined || String(v).trim() === '') return 'missing';
    const t = String(v).trim();
    if (t === '--' || t === '-') return 'na';
    return 'value';
};
const isFieldMissing = (v) => classifyVal(v) === 'missing';
// A grouped field (e.g. spread via spread/spread_h/spread_v) is missing only when EVERY source is
// missing — a single 'na' or a real value clears it.
const isGroupMissing = (item, keys) => keys.every(k => classifyVal(item[k]) === 'missing');

// Which range-relevant DB fields are genuinely missing for this item, given its scoring path.
const getMissingRangeFields = (item, props, hasPhysics) => {
    if (props.isPureMelee) return []; // melee curve is fixed — needs no data
    if (props.isArea) return [];      // area stratagem uses impact_spread only — physics fields N/A
    if (props.isThrown) return [];    // thrown uses throw range (+ blast if present)
    if (props.model === 'beacon') return [];  // beacon strike uses throw range + blast radius only
    const miss = [];
    // instant-arrival weapons: only max_range matters; flag it if absent (plots as infinite).
    if (props.model === 'hitscan' || props.model === 'beam' || props.model === 'arc' || props.model === 'flamegas' || props.model === 'sentry') {
        if (props.maxRange === null || props.maxRange === undefined) miss.push('max_range (plotting as infinite)');
        return miss;
    }
    if (props.model === 'unmodelled') return [];   // utility — no range curve
    if (hasPhysics) {
        // Physics path — inputs that shape the ballistic curve
        if (isFieldMissing(item.mass))    miss.push('mass');     // damage falloff
        if (isFieldMissing(item.calibre)) miss.push('calibre');  // damage falloff
        if (isGroupMissing(item, ['spread', 'spread_h', 'spread_v'])) miss.push('spread');      // accuracy
        if (isGroupMissing(item, ['ergonomics', 'ergo', 'handling'])) miss.push('ergonomics');  // handling
        if (parseNum(item.mag_size, 1) > 1) { // recoil pacing only matters for automatics
            if (isGroupMissing(item, ['recoil_h', 'recoil_v'])) miss.push('recoil');
            if (isFieldMissing(item.rpm)) miss.push('rpm');
        }
    } else {
        // Simple range-tag path
        if (isFieldMissing(item.short_range))  miss.push('short_range');
        if (isFieldMissing(item.medium_range)) miss.push('medium_range');
        if (isFieldMissing(item.long_range))   miss.push('long_range');
    }
    return miss;
};

// ── Build the server-shaped RANGE_INPUTS entry (mirrors item_editor.php) so the builder drives
// its curves through the SAME shared model the admin range editor uses. Classification is purely
// by `component` (projectile/fire/beam/arc = firing modes; explosion = blast payload), exactly as
// the server does — so the builder curve equals the admin curve by construction. ──
const RANGE_FIRING_COMPONENTS = ['projectile', 'fire', 'beam', 'arc'];
const RANGE_MODE_COLS = ['velocity','mass','calibre','drag','spread_h','spread_v','rpm','mag_size','recoil_h','recoil_v','ergonomics','units','max_range'];
const _rangeNum  = (v) => (v === null || v === undefined || v === '' || v === '-') ? null : (isNaN(parseFloat(v)) ? null : parseFloat(v));
const _rangeFlag = (v) => v !== null && v !== undefined && v !== '' && v !== 0 && v !== '0' && String(v).toLowerCase() !== 'no';
function buildRangeInput(item, partRows) {
    const rows = (partRows && partRows.length) ? partRows : (item ? [item] : []);
    const modes = []; let inner = null, outer = null;
    let hasExpl = _rangeFlag(item.is_explosive);
    rows.forEach((pr) => {
        const ct = String(pr.component == null ? '' : pr.component).trim().toLowerCase();
        if (ct === 'explosion') { hasExpl = true; if (inner === null && outer === null) { inner = _rangeNum(pr.inner_radius); outer = _rangeNum(pr.outer_radius); } return; }
        if (RANGE_FIRING_COMPONENTS.indexOf(ct) !== -1) {
            const m = { ctype: pr.component };
            RANGE_MODE_COLS.forEach((c) => { m[c] = _rangeNum(pr[c]); });
            modes.push(m);
        }
    });
    return {
        item: item.item, type: item.type, icon: item.icon,
        melee: _rangeFlag(item.melee), bayonet: _rangeFlag(item.bayonet), support_weapon: _rangeFlag(item.support_weapon),
        has_explosive: hasExpl, inner_radius: inner, outer_radius: outer, modes
    };
}

window.RangeChart = ({ loadout, dbData }) => {
    const isMobile = window.innerWidth < 768;
    const chartRef = React.useRef(null);
    const [hiddenSlots, setHiddenSlots] = React.useState(new Set());
    const [focusSlot, setFocusSlot] = React.useState(null); // hovered legend icon -> focus its curve
    const FACTOR_LINES = [
        { key: 'falloff',  label: 'Falloff',  color: '#60a5fa' },
        { key: 'hit',      label: 'Hit',      color: '#34d399' },
        { key: 'recoil',   label: 'Recoil',   color: '#f87171' },
        { key: 'ergo',     label: 'Ergo',     color: '#c084fc' }
    ];
    // Item mode: falloff/hit/recoil/ergo/combined curves for the hovered item (mirrors the range editor),
    // computed from the shared RangeModel.physicsBreakdown so it matches the admin editor exactly.
    // Part-aware classifier. `parts` = all item_stats_parts rows for this item (each has a `component`).
    // Determines the item's range MODEL and pulls each model's fields from the correct part.
    const classifyItem = (item, parts) => {
        const itemName = (item.item || '').toUpperCase();
        const type = (item.type || '').toLowerCase();
        const rows = (parts && parts.length) ? parts : [item];

        const checkFlag = (key) => {
            const val = item[key];
            return val === 1 || val === '1' || val === true || String(val).toLowerCase() === 'yes';
        };
        const compOf = (r) => {
            // new schema: component column. old/live schema: the component value lives in `type`.
            // Only fall back to `type` when `component` is entirely absent on the row (old schema).
            if (r.component !== undefined && r.component !== null && r.component !== '') return String(r.component).toLowerCase();
            if (r.component === undefined) return (r.type || '').toString().toLowerCase();  // old schema row (no component key)
            return '';  // component present but empty -> genuinely no component
        };
        const val = (v) => (v !== null && v !== undefined && v !== '' && v !== '-');

        // ── Locate parts by component ─────────────────────────────────────
        const projPart  = rows.find(r => compOf(r) === 'projectile' && parseFloat(r.velocity) > 0)
                       || rows.find(r => compOf(r) === 'projectile') || null;
        const explPart  = rows.find(r => compOf(r) === 'explosion') || null;
        const beamPart  = rows.find(r => compOf(r) === 'beam') || null;
        const arcPart   = rows.find(r => compOf(r) === 'arc') || null;
        const fireGasPart = rows.find(r => compOf(r) === 'fire' || compOf(r) === 'gas') || null;
        const areaPart  = rows.find(r => { const sh = (r.impact_shape || '').toString().toLowerCase(); return sh === 'circle' || sh === 'line'; }) || null;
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
        const isThrown = (type === 'grenade') ||
            (type === 'stratagem' && !isSupport && !isBackpack && !isSentry &&
             (itemName.includes('EAGLE') || itemName.includes('ORBITAL') || itemName.includes('STRIKE') || itemName.includes('BARRAGE') || itemName.includes('GRENADE') || explPart));

        // ── decide the MODEL (priority order) ─────────────────────────────
        // Beacon strike: a called-in orbital/eagle stratagem that lands a single projectile at a
        // thrown beacon point, then explodes there. NOT a held weapon — its "range" is the beacon
        // throw range, not the shell's flight. Discriminated from projexpl by being a non-support
        // stratagem (called-in) rather than a support weapon you fire.
        const subtype = (item.subtype || '').toString().toLowerCase();
        const isCalledStrike = type === 'stratagem' && !isSupport && !isBackpack && !isSentry
            && (subtype === 'orbital' || subtype === 'eagle' || itemName.includes('ORBITAL') || itemName.includes('EAGLE') || itemName.includes('STRIKE'));
        const isBeaconStrike = isCalledStrike && !isArea && (projPart || explPart);

        let model = 'unmodelled';
        const weaponPart = projPart || beamPart || arcPart || fireGasPart;   // does it actually shoot?
        if (isMeleeFlag && !isBayonetFlag)      model = 'melee';
        else if (isArea)                        model = 'area';
        else if (isBeaconStrike)                model = 'beacon';       // thrown beacon -> point strike + blast
        else if (isSentry && weaponPart)        model = 'sentry';       // deployed weapon + deadzone
        else if (arcPart)                       model = 'arc';
        else if (beamPart)                      model = 'beam';
        else if (fireGasPart && !projHasVel)    model = 'flamegas';     // stream (unless a real projectile drives it)
        else if (isHitscanProj)                 model = 'hitscan';
        else if (projHasVel && (explPart || isExplosiveFlag)) model = 'projexpl';
        else if (projHasVel)                    model = 'projectile';
        else if (isThrown)                      model = 'thrown';       // incl. no-explosion throwing knife
        // else stays 'unmodelled' (utility: shields, packs, non-damage emplacements)

        // range / falloff data for the flat-cap models
        const rangeRow = weaponPart || projPart || item;
        const maxRange = parseNum(rangeRow.max_range, null);
        const falloffMode = (rangeRow.falloff_mode || (beamPart && beamPart.falloff_mode) || '').toString().toLowerCase();
        const falloffEnd = parseNum(rangeRow.falloff_end, (beamPart ? parseNum(beamPart.falloff_end, null) : null));
        const hasFalloff = falloffMode === 'linear' && falloffEnd !== null;

        return {
            model, projPart, explPart, beamPart, arcPart, fireGasPart, weaponPart,
            isPureMelee: isMeleeFlag && !isBayonetFlag,
            hasBayonet: isBayonetFlag,
            isSentry,
            isArea, areaReach, areaFloor: 0.75,
            isThrown,
            isExplosive: (isExplosiveFlag || innerRad !== null) && !isArea && (model === 'projexpl' || model === 'thrown'),
            innerRadius: innerRad !== null ? innerRad : 1.0,
            outerRadius: outerRad !== null ? outerRad : 5.0,
            maxRange, hasFalloff, falloffEnd,
            chargeup: parseNum(rangeRow.buildup, 0)  // pre-fire delay (arc/spin-up); minor curve effect
        };
    };

    const breakdown = React.useMemo(() => {
        if (!focusSlot || !loadout?.[focusSlot] || !window.RangeModel?.physicsBreakdown || !dbData) return null;
        const item = loadout[focusSlot];
        const up = (item.item || '').toUpperCase();
        const statsKey = Object.keys(dbData.item_stats || {}).find(k => k.toUpperCase() === up);
        const statsRow = statsKey ? dbData.item_stats[statsKey] : null;
        const partRows = (dbData.item_stats_parts && dbData.item_stats_parts[up]) || (statsRow ? [statsRow] : []);
        const bkProps = classifyItem(item, partRows);
        if (bkProps.isArea) return { isArea: true, name: item.item, reach: bkProps.areaReach, shape: (partRows.find(r => (r.impact_shape||'').toString().toLowerCase().match(/circle|line/))||{}).impact_shape || 'circle' };
        if (bkProps.model === 'melee') return { isMelee: true, name: item.item };
        // non-physics models (hitscan/beam/arc/flamegas/thrown/unmodelled): no factor curves
        if (!(bkProps.model === 'projectile' || bkProps.model === 'projexpl' || bkProps.model === 'sentry')) return { simpleModel: bkProps.model, name: item.item, maxRange: bkProps.maxRange };  // beacon/area/beam/etc -> no physics factor curves
        const ballRow = bkProps.projPart || partRows.find(pr => parseFloat(pr.velocity) > 0) || statsRow;
        if (!ballRow || !(parseFloat(ballRow.velocity) > 0)) return { unavailable: true };
        const phys = { ...item };
        ['velocity','calibre','mass','drag','spread_h','spread_v','recoil_h','recoil_v','ergonomics','rpm','mag_size','units','inner_radius'].forEach(k => { const v = ballRow[k]; if (v !== null && v !== undefined && v !== '' && v !== '-') phys[k] = v; });
        const cfg = window.RANGE_CONFIG_DEFAULT;
        const acc = { falloff: [], hit: [], recoil: [], ergo: [], combined: [] };
        const _XB = (d) => (d / RANGE_RULES.CHART.MAX_DISTANCE * 100).toFixed(2);
        for (let d = 0; d <= RANGE_RULES.CHART.MAX_DISTANCE; d++) {
            const b = window.RangeModel.physicsBreakdown(phys, d, cfg);
            acc.falloff.push(`${_XB(d)},${(100 - (b.falloff || 0) * 100).toFixed(1)}`);
            acc.hit.push(`${_XB(d)},${(100 - (b.hit || 0) * 100).toFixed(1)}`);
            acc.recoil.push(`${_XB(d)},${(100 - (b.recoil || 0) * 100).toFixed(1)}`);
            acc.ergo.push(`${_XB(d)},${(100 - (b.ergo || 0) * 100).toFixed(1)}`);
            acc.combined.push(`${_XB(d)},${(100 - Math.min(100, Math.max(0, b.score || 0))).toFixed(1)}`);
        }
        const toPath = a => 'M ' + a.join(' L ');
        return { name: item.item, paths: { falloff: toPath(acc.falloff), hit: toPath(acc.hit), recoil: toPath(acc.recoil), ergo: toPath(acc.ergo), combined: toPath(acc.combined) } };
    }, [focusSlot, loadout, dbData]);

    const toggleLegend = (slotId) => {
        setHiddenSlots(prev => {
            const next = new Set(prev);
            if (next.has(slotId)) next.delete(slotId);
            else next.add(slotId);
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
        return M.physicsBreakdown(Object.assign({}, item, { hasExpl: props.isExplosive }), dist, window.RANGE_CONFIG_DEFAULT).score;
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
    const { validItems, averagePath, averageAreaPath, avgVals, missingInfo } = React.useMemo(() => {
        const emptyScores = new Array(RANGE_RULES.CHART.MAX_DISTANCE + 1).fill(0);
        
        const _X = (d) => (d / RANGE_RULES.CHART.MAX_DISTANCE * 100).toFixed(2);
        let avgPathData = "M " + emptyScores.map((_, d) => `${_X(d)},100`).join(" L ");
        let avgAreaPath = avgPathData + " L 100,100 L 0,100 Z";
        let aVals = { d0: 0, d10: 0, d50: 0, peakVal: 0, peakIndex: 0, avgClose: 0, avgMed: 0, peakLong: 0, avgLong: 0 };

        if (!loadout || !dbData) return { validItems: [], averagePath: avgPathData, averageAreaPath: avgAreaPath, avgVals: aVals, missingInfo: [] };

        const itemsData = [];
        const missingInfo = [];
        const averageScores = [...emptyScores];
        let totalOffensive = 0;

        Object.entries(loadout).forEach(([slotId, item]) => {
            if (!item) return;
            const _partsForClass = (dbData && dbData.item_stats_parts && dbData.item_stats_parts[(item.item || '').toUpperCase()]) || null;
            const props = classifyItem(item, _partsForClass);
            // Ballistics (velocity, calibre, mass, drag, spread, recoil, ergonomics, rpm, mag_size)
            // live in item_stats, NOT on the loadout item (item_scores + flags + factors). Resolve the
            // stats row and merge those fields into `phys` so the CALCULATED range model runs instead of
            // falling back to the legacy short/medium/long_range scores.
            const statsKey = (dbData && dbData.item_stats)
                ? Object.keys(dbData.item_stats).find(k => k.toUpperCase() === (item.item || '').toUpperCase())
                : null;
            const statsRow = statsKey ? dbData.item_stats[statsKey] : null;
            // Prefer the part that actually has velocity (the projectile), so multi-component weapons
            // (e.g. Autocannon) keep their ballistic stats even when it isn't the first row.
            const partRows = (dbData && dbData.item_stats_parts && dbData.item_stats_parts[(item.item || '').toUpperCase()]) || (statsRow ? [statsRow] : []);
            const ballRow = props.projPart || partRows.find(p => parseFloat(p.velocity) > 0) || statsRow;
            const phys = { ...item };
            if (ballRow) {
                ['velocity','calibre','mass','drag','spread_h','spread_v','recoil_h','recoil_v','ergonomics','rpm','mag_size','units','inner_radius','outer_radius'].forEach(k => {
                    const v = ballRow[k];
                    if (v !== null && v !== undefined && v !== '' && v !== '-') phys[k] = v;
                });
            }
            const hasPhysics = (props.model === 'projectile' || props.model === 'projexpl' || (props.model === 'sentry' && parseNum(phys.velocity,0) > 0)) && parseNum(phys.velocity, 0) > 0;
            // beacon strikes never use physics factors (velocity is the shell's fall speed, not aim range)
            const missing = getMissingRangeFields(phys, props, hasPhysics);
            // Curve comes from the shared range model (range_model.jsx) — identical to the admin editor.
            const _RCFG  = Object.assign({}, window.RANGE_CONFIG_DEFAULT || {}, { chart: { MAX_DISTANCE: RANGE_RULES.CHART.MAX_DISTANCE, RESOLUTION: 1 } });
            const _raw   = buildRangeInput(item, partRows);
            const _curve = window.computeItemCurves ? (window.computeItemCurves(_raw, _RCFG).combined || []) : [];
            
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
                if (missing.length > 0) missingInfo.push({ slotId, name: item.item, missing });
                
                if (!hiddenSlots.has(slotId)) {
                    const MAXD = RANGE_RULES.CHART.MAX_DISTANCE;
                    const pts = [];
                    for (let d = 0; d <= MAXD; d++) pts.push(`${_X(d)},${100 - scores[d]}`);
                    const svgPath = "M " + pts.join(" L ");
                    let bracket = { close: scores[10] ?? 0, med: scores[50] ?? 0, long: scores[100] ?? 0, wClose: null, wMed: null, wLong: null };
                    if (hasPhysics && window.RangeModel?.physicsBreakdown) {
                        const cfgB = window.RANGE_CONFIG_DEFAULT;
                        const weakAt = (dd) => { const b = window.RangeModel.physicsBreakdown(phys, dd, cfgB); const f = { 'Falloff': b.falloff, 'Hit prob': b.hit, 'Recoil': b.recoil, 'Ergo': b.ergo }; return Object.keys(f).reduce((a, k) => (f[k] ?? 1) < (f[a] ?? 1) ? k : a); };
                        bracket.wClose = weakAt(10); bracket.wMed = weakAt(50); bracket.wLong = weakAt(100);
                    }
                    itemsData.push({ slotId, name: item.item, path: svgPath, color: window.SLOT_COLORS?.[slotId] || '#fff', bracket });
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

            aVals = { d0: avgPoints[0], d10: avgPoints[10], d50: avgPoints[50], peakVal: peakV, peakIndex: peakI, avgClose, avgMed, peakLong, avgLong };
        }

        return { validItems: itemsData, averagePath: avgPathData, averageAreaPath: avgAreaPath, avgVals: aVals, missingInfo };
    }, [loadout, dbData, hiddenSlots]);

    // Map a distance (m) to the chart's 0–100 viewBox x so datalabel dots sit ON the line,
    // regardless of the axis max (e.g. 150m) — raw metres were being used as a percentage.
    const toX = (d) => (d / (RANGE_RULES.CHART.MAX_DISTANCE || 100)) * 100;

    const effBarColor = (v) => `hsl(${Math.max(0, Math.min(120, (v/100)*120))}, 68%, 45%)`;
    const getEffectivenessColor = (val) => {
        if (val >= 75) return "text-[#2dd4bf]"; // Teal
        if (val >= 50) return "text-[#22c55e]"; // Green
        if (val >= 25) return "text-[#eab308]"; // Yellow
        return "text-[#ef4444]"; // Red
    };

    const getDescWord = (val) => {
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
        return { name: it.name, color: it.color, score: it.bracket[key], factor: it.bracket[wkey] };
    };
    const lows = { close: lowestAt('close', 'wClose'), med: lowestAt('med', 'wMed'), long: lowestAt('long', 'wLong') };
    const lowRow = (label, dist, lo) => lo ? `
        <div class="flex items-start justify-between gap-2 text-[11px] py-0.5">
            <span class="text-gray-500 uppercase tracking-wide shrink-0">${label} <span class="text-gray-600">(${dist})</span></span>
            <span class="text-right leading-tight"><span style="color:${lo.color}" class="font-medium">${lo.name}</span> <span class="${getEffectivenessColor(lo.score)}">${Math.round(lo.score)}%</span>${lo.factor ? `<br><span class="text-[9px] text-gray-500 uppercase">weakest factor: ${lo.factor}</span>` : ''}</span>
        </div>` : '';
    const weakLinksHtml = (lows.close || lows.med || lows.long)
        ? lowRow('Close', '10m', lows.close) + lowRow('Medium', '50m', lows.med) + lowRow('Long', '100m', lows.long)
        : '<div class="text-[11px] text-gray-500">No items with effectiveness &gt; 0 at these ranges.</div>';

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
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100,avgVals.avgClose)}%;background:${effBarColor(avgVals.avgClose)}"></div></div>
                    </div>
                    <div class="flex flex-col min-w-[30%]">
                        <span class="text-[9px] text-gray-500 uppercase tracking-widest">Med (11-50m)</span>
                        <span class="text-[12px] font-mono ${getEffectivenessColor(avgVals.avgMed)}">${Math.round(avgVals.avgMed)}% Avg</span>
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100,avgVals.avgMed)}%;background:${effBarColor(avgVals.avgMed)}"></div></div>
                    </div>
                    <div class="flex flex-col min-w-[30%]">
                        <span class="text-[9px] text-gray-500 uppercase tracking-widest">Long (50-100m)</span>
                        <span class="text-[12px] font-mono ${getEffectivenessColor(avgVals.avgLong)}">${Math.round(avgVals.avgLong)}% Avg</span>
                        <div class="h-1.5 w-full bg-white/5 rounded-full overflow-hidden mt-1"><div class="h-full rounded-full" style="width:${Math.min(100,avgVals.avgLong)}%;background:${effBarColor(avgVals.avgLong)}"></div></div>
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

    return (
        <div 
            ref={chartRef}
            className="w-full h-full relative flex flex-col bg-black group/chart min-w-0 min-h-0 cursor-crosshair font-sans font-normal"
            style={{ fontFamily: "'Inter', sans-serif", WebkitTapHighlightColor: 'transparent' }}
            tabIndex="0"
            onClick={() => {
                if (isMobile && window.setMobileTooltip) {
                    window.setMobileTooltip(tooltipHtml);
                }
            }}
            data-tooltip-html={tooltipHtml}
            data-mobile={isMobile ? '' : undefined}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap');
                .range-label { font-weight: 400 !important; font-family: 'Inter', sans-serif !important; }
                /* MOBILE: legend hidden by default, shown on tap */
                [data-mobile] .rc-legend-row { opacity: 0; pointer-events: none; transition: opacity 0.15s; }
                [data-mobile][data-show-legend] .rc-legend-row { opacity: 1; pointer-events: auto; }
            `}</style>

            {/* Title */}
            <div className="absolute top-2 left-3 text-[10px] uppercase tracking-widest text-white/50 z-20 pointer-events-none range-label">
                Range Effectiveness
            </div>

            {/* Factor colour key — small, shown only while hovering an item icon */}
            {focusSlot && breakdown && !breakdown.unavailable && !breakdown.isArea && !breakdown.isMelee && !breakdown.simpleModel && (
                <div className="absolute bottom-9 left-12 flex flex-wrap gap-x-2 gap-y-0.5 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans">
                    {FACTOR_LINES.map(f => (
                        <span key={f.key} className="flex items-center gap-1"><span style={{ width: 9, height: 0, borderTop: `2px ${f.key === 'combined' ? 'solid' : 'dashed'} ${f.color}` }}></span><span style={{ color: f.color }}>{f.label}</span></span>
                    ))}
                </div>
            )}
            {/* Area stratagem key — replaces the physics factor key */}
            {focusSlot && breakdown && breakdown.isArea && (
                <div className="absolute bottom-9 left-12 flex flex-wrap gap-x-2 gap-y-0.5 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans">
                    <span className="flex items-center gap-1"><span style={{ width: 9, height: 0, borderTop: '2px solid #f59e0b' }}></span><span style={{ color: '#f59e0b' }}>In spread (−25%)</span></span>
                    <span className="flex items-center gap-1"><span style={{ width: 9, height: 0, borderTop: '2px solid #22c55e' }}></span><span style={{ color: '#22c55e' }}>Safe zone</span></span>
                    <span style={{ color: '#6b7280' }}>{breakdown.shape === 'line' ? 'Line' : 'Circle'} · reach {Math.round(breakdown.reach)}m</span>
                </div>
            )}
            {focusSlot && breakdown && breakdown.simpleModel && (
                <div className="absolute bottom-9 left-12 z-40 text-[6px] uppercase tracking-wider pointer-events-none font-sans" style={{ color: '#9ca3af' }}>
                    {({hitscan:'Hitscan',beam:'Beam',arc:'Arc',flamegas:'Flame / Gas',thrown:'Thrown',sentry:'Sentry',beacon:'Beacon strike',unmodelled:'No range'})[breakdown.simpleModel] || breakdown.simpleModel}
                    {breakdown.maxRange ? ` · max ${Math.round(breakdown.maxRange)}m` : (breakdown.simpleModel!=='unmodelled' && breakdown.simpleModel!=='thrown' ? ' · infinite range' : '')}
                </div>
            )}

            {/* MISSING-DATA FLAG — top-right (below the legend), styled to match the operational-profile chart */}
            {missingInfo.length > 0 && (
                <div className="absolute top-9 right-4 z-40 flex flex-col items-end pointer-events-none">
                    <div
                        className="pointer-events-auto"
                        data-tooltip-html={dataIssueTooltipHtml}
                        onClick={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml); }}
                        onTouchStart={(e) => { e.stopPropagation(); if (window.innerWidth < 768 && window.setMobileTooltip) window.setMobileTooltip(dataIssueTooltipHtml); }}
                    >
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-950/60 border border-red-800/50 cursor-help hover:border-red-500 transition-colors">
                            <i className="fas fa-triangle-exclamation text-red-500 text-[9px]"></i>
                            <span className="text-[8px] font-bold uppercase tracking-wider text-red-400">{missingInfo.length} Missing Data</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Strict Bounding Box for SVG & Axes */}
            <div className="absolute inset-0 pt-10 pb-10 pl-12 pr-6 flex min-h-0 min-w-0">
                
                {/* Y-Axis Labels & Grid markers */}
                <div className="absolute inset-y-10 left-0 w-10 pointer-events-none flex flex-col justify-between items-end pr-2 text-[8px] text-white/50 z-10">
                    <span className="range-label">100</span>
                    <span className="range-label">75</span>
                    <span className="range-label">50</span>
                    <span className="range-label">25</span>
                    <span className="range-label">0</span>
                </div>

                {/* Y-Axis Title */}
                <div className="absolute inset-y-10 left-0 flex items-center justify-center pointer-events-none z-10 w-4">
                    <span className="transform -rotate-90 text-[8px] text-gray-500 tracking-widest whitespace-nowrap uppercase range-label">
                        Effectiveness (%) <span className="ml-1 opacity-50 font-sans">➔</span>
                    </span>
                </div>

                {/* Main SVG Container */}
                <div 
                    className="relative w-full h-full border-l border-b border-white/20 overflow-visible min-h-0 min-w-0"
                    onClick={(e) => { if (isMobile) { e.stopPropagation(); toggleLegendVisible(); } }}
                >
                    
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible">
                        
                        {/* Shading Gradient Defs */}
                        <defs>
                            <linearGradient id="avgAreaGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="rgba(255,255,255,0.25)" />
                                <stop offset="100%" stopColor="rgba(255,255,255,0.0)" />
                            </linearGradient>
                        </defs>

                        {/* Static Grid Lines */}
                        <g stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" vectorEffect="non-scaling-stroke">
                            <line x1="0" y1="25" x2="100" y2="25" />
                            <line x1="0" y1="50" x2="100" y2="50" />
                            <line x1="0" y1="75" x2="100" y2="75" />
                            <line x1="20" y1="0" x2="20" y2="100" />
                            <line x1="40" y1="0" x2="40" y2="100" />
                            <line x1="60" y1="0" x2="60" y2="100" />
                            <line x1="80" y1="0" x2="80" y2="100" />
                        </g>

                        {/* Engagement Bracket Backgrounds */}
                        <rect x="0" y="0" width="6.67" height="100" fill="rgba(74,222,128,0.15)" />   
                        <rect x="6.67" y="0" width="26.66" height="100" fill="rgba(253,224,71,0.15)" />  
                        <rect x="33.33" y="0" width="66.67" height="100" fill="rgba(248,113,113,0.15)" /> 

                        {/* Engagement Bracket Text Overlay */}
                        <text transform="translate(3.3, 50) rotate(-90)" fill="#4ade80" fontSize="5" fontWeight="400" textAnchor="middle" opacity="0.7" className="range-label pointer-events-none tracking-[0.2em]">SHORT</text>
                        <text transform="translate(20, 50) rotate(-90)" fill="#fde047" fontSize="5" fontWeight="400" textAnchor="middle" opacity="0.7" className="range-label pointer-events-none tracking-[0.2em]">MED</text>
                        <text transform="translate(66, 50) rotate(-90)" fill="#f87171" fontSize="5" fontWeight="400" textAnchor="middle" opacity="0.7" className="range-label pointer-events-none tracking-[0.2em]">LONG</text>

                        {/* PERF: Pure CSS Hovers 
                            Replaces the heavy JS state loops. group-hover/chart natively fades the background
                            and brings the individual lines into focus cleanly via the GPU.
                        */}

                        {/* Average Line Shaded Area underneath */}
                        <path 
                            d={averageAreaPath} 
                            fill="url(#avgAreaGradient)" 
                            style={focusSlot ? { opacity: 0.05 } : undefined}
                            className={isMobile 
                                ? "pointer-events-none opacity-100 group-hover/chart:opacity-0"
                                : "pointer-events-none opacity-100 group-hover/chart:opacity-0 transition-opacity duration-300"
                            }
                        />

                        {/* Individual Item Lines */}
                        {validItems.map((item, i) => (
                            <path 
                                key={i} 
                                d={item.path} 
                                stroke={item.color} 
                                fill="none" 
                                strokeWidth={focusSlot === item.slotId ? 2 : 1} 
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                                style={focusSlot ? { opacity: focusSlot === item.slotId ? 1 : 0.1, transition: 'opacity 0.3s ease, stroke-width 0.3s ease' } : undefined}
                                className={focusSlot
                                    ? ""
                                    : (isMobile
                                        ? "opacity-0 group-hover/chart:opacity-100"
                                        : "transition-opacity duration-300 ease-out opacity-0 group-hover/chart:opacity-100")
                                }
                            />
                        ))}

                        {/* Per-factor breakdown (dashed) for the hovered item; combined stays solid */}
                        {focusSlot && breakdown && !breakdown.unavailable && !breakdown.isArea && !breakdown.isMelee && !breakdown.simpleModel && FACTOR_LINES.map(f => (
                            <path
                                key={f.key}
                                d={breakdown.paths[f.key]}
                                stroke={f.color}
                                fill="none"
                                strokeWidth={f.key === 'combined' ? 2 : 1}
                                strokeDasharray={f.key === 'combined' ? '0' : '4 3'}
                                strokeLinecap="round"
                                vectorEffect="non-scaling-stroke"
                                style={{ opacity: f.key === 'combined' ? 1 : 0.9, transition: 'opacity 0.3s ease' }}
                            />
                        ))}

                        {/* Loadout Average Line */}
                        <path 
                            d={averagePath} 
                            stroke="white" 
                            fill="none" 
                            strokeWidth="3" 
                            vectorEffect="non-scaling-stroke"
                            style={focusSlot ? { opacity: 0.1 } : undefined}
                            className={isMobile 
                                ? "opacity-100 group-hover/chart:opacity-20 group-hover/chart:[stroke-dasharray:2_2]"
                                : "opacity-100 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] group-hover/chart:opacity-20 group-hover/chart:drop-shadow-none group-hover/chart:[stroke-dasharray:2_2] transition-all duration-300 ease-out"
                            }
                        />

                        {/* Point Datalabels & Anchor Dots for Loadout Average */}
                        {validItems.length > 0 && (
                            <g style={focusSlot ? { opacity: 0 } : undefined} className="transition-opacity duration-300 ease-out pointer-events-none opacity-100 group-hover/chart:opacity-0">
                                <circle cx={toX(0)} cy={100 - avgVals.d0} r="1.2" fill="white" style={{ transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out' }} />
                                <text x={toX(0) + 1.5} y={avgVals.d0 > 90 ? 100 - avgVals.d0 + 5 : 100 - avgVals.d0 - 2.5} fill="white" fontSize="3" fontWeight="400" className="range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]" textAnchor="start" style={{ transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out' }}>
                                    {Math.round(avgVals.d0)}%
                                </text>

                                <circle cx={toX(10)} cy={100 - avgVals.d10} r="1.2" fill="white" style={{ transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out' }} />
                                <text x={toX(10)} y={avgVals.d10 > 90 ? 100 - avgVals.d10 + 5 : 100 - avgVals.d10 - 2.5} fill="white" fontSize="3" fontWeight="400" className="range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]" textAnchor="middle" style={{ transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out' }}>
                                    {Math.round(avgVals.d10)}%
                                </text>

                                <circle cx={toX(50)} cy={100 - avgVals.d50} r="1.2" fill="white" style={{ transition: isMobile ? 'cy 0.15s ease-out' : 'cy 0.5s ease-out' }} />
                                <text x={toX(50)} y={avgVals.d50 > 90 ? 100 - avgVals.d50 + 5 : 100 - avgVals.d50 - 2.5} fill="white" fontSize="3" fontWeight="400" className="range-label drop-shadow-[0_1px_2px_rgba(0,0,0,1)]" textAnchor="middle" style={{ transition: isMobile ? 'y 0.15s ease-out' : 'y 0.5s ease-out' }}>
                                    {Math.round(avgVals.d50)}%
                                </text>
                            </g>
                        )}
                    </svg>

                    {/* Legend — hidden on mobile until tapped */}
                    <div className="rc-legend-row absolute top-2 right-4 flex items-center gap-1 z-50 pointer-events-auto" onMouseLeave={() => setFocusSlot(null)}>
                        {['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'].map(slotId => {
                            const item = loadout?.[slotId];
                            if (!item) return null;
                            const isHidden = hiddenSlots.has(slotId);
                            const color = window.SLOT_COLORS?.[slotId] || '#ffffff';
                            
                            return (
                                <div 
                                    key={slotId}
                                    onClick={(e) => { e.stopPropagation(); if (item) toggleLegend(slotId); }}
                                    onMouseEnter={() => !isHidden && setFocusSlot(slotId)}
                                    className="relative cursor-help p-1 transition-all duration-300 rounded"
                                    style={{
                                        opacity: isHidden ? 0.3 : (focusSlot && focusSlot !== slotId ? 0.3 : 1),
                                        backgroundColor: focusSlot === slotId ? `${color}15` : 'transparent',
                                        borderBottom: `2px solid ${focusSlot === slotId ? color : 'transparent'}`
                                    }}
                                    data-tooltip-html={`<div style="font-family: 'Inter', sans-serif; margin: -8px; padding: 2px; color: ${color};" class="text-[11px] font-bold uppercase tracking-widest drop-shadow-md">${item.item}</div>`}
                                >
                                    {item.icon && (
                                        <img src={`../common/icons/${item.icon}`} alt={item.item}
                                            className="w-4 h-4 object-contain transition-transform duration-300"
                                            style={{ transform: focusSlot === slotId ? 'scale(1.15)' : 'scale(1)' }}
                                            onError={(e) => e.target.style.display = 'none'} />
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* X-Axis Labels */}
                    <div className="absolute top-full left-0 w-full text-[8px] text-white/50 pointer-events-none h-4 mt-2">
                        <span className="absolute left-0 top-0 -translate-x-1/2 range-label leading-none">0</span>
                        <span className="absolute left-[20%] top-0 -translate-x-1/2 range-label leading-none">30</span>
                        <span className="absolute left-[40%] top-0 -translate-x-1/2 range-label leading-none">60</span>
                        <span className="absolute left-[60%] top-0 -translate-x-1/2 range-label leading-none">90</span>
                        <span className="absolute left-[80%] top-0 -translate-x-1/2 range-label leading-none">120</span>
                        <span className="absolute left-[100%] top-0 -translate-x-1/2 range-label leading-none">150</span>
                    </div>

                    {/* X-Axis Title */}
                    <div className="absolute top-full mt-6 left-0 w-full flex justify-center pointer-events-none">
                        <span className="text-[8px] text-gray-500 tracking-widest uppercase range-label">
                            Distance (m) <span className="ml-1 opacity-50 font-sans">➔</span>
                        </span>
                    </div>

                </div>
            </div>
        </div>
    );
};