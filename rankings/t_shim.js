/**
 * t-shim.js
 * Minimal window.T implementation required by CalcEngine (calc.jsx).
 * Produces the same { val, audit } shaped objects used throughout CalcEngine
 * without the full audit-trail overhead present in the builder.
 *
 * LOAD ORDER: this file must be loaded BEFORE calc.jsx.
 */
window.T = {

    /** Wrap a scalar value in a traceable object. */
    'const'(val, label, steps = [], formula = '') {
        return { val: parseFloat(val) || 0, audit: { label, steps, formula } };
    },

    /** Wrap a raw DB value. */
    raw(val, label) {
        return { val: parseFloat(val) || 0, audit: { label } };
    },

    /** Multiply two traceable objects. */
    multiply(a, b, label = '') {
        return { val: (a?.val ?? 0) * (b?.val ?? 0), audit: { label } };
    },

    /** Divide two traceable objects — returns 0 on divide-by-zero. */
    divide(a, b, label = '') {
        const bv = b?.val ?? 0;
        return { val: bv !== 0 ? (a?.val ?? 0) / bv : 0, audit: { label } };
    },

    /** Sum an array of traceable objects. */
    sum(arr, label = '', formula = '') {
        return { val: (arr || []).reduce((s, x) => s + (x?.val ?? 0), 0), audit: { label, formula } };
    },

    /**
     * Look up per-column values from case rows for a given enemy key.
     * `sources` maps { alias → factor_name } where factor_name matches
     * the `factor` column in enemy_cases rows.
     */
    engine(caseRows, key, { sources }) {
        const out = {};
        for (const [alias, factor] of Object.entries(sources)) {
            const row = caseRows.find(r => r.factor === factor);
            out[alias] = { val: row ? (parseFloat(row[key]) || 0) : 0, audit: { label: alias } };
        }
        return out;
    },

    /** Build a readable formula string from an array of traceable objects. */
    buildFormula(arr, label = '') {
        return (arr || []).map((x, i) => x?.audit?.label || `${label} ${i}`).join(' + ');
    }
};