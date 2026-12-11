/**
 * inspector.jsx
 * Calculation audit trail — displays the full mathematical trace for any inspected value.
 * Redesigned: Inter font throughout, larger text, clear section hierarchy, readable calculation log.
 */

const { useState } = React;

// --- Trace Builder Engine ---
window.T = {
    isTracking: false,

    raw: (val, label) => {
        const v = parseFloat(val) || 0;
        if (!window.T.isTracking) return { val: v, audit: { label } };
        return { val: v, audit: { label, steps: [{ name: "Database Source", val: "RAW_DATA" }], formula: null } };
    },
    
    const: (val, label, steps = [], formula = null) => {
        if (!window.T.isTracking) return { val, audit: { label } };
        return { val, audit: { label, steps, formula } };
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
        if (!window.T.isTracking) return { val: total, audit: { label } };
        return {
            val: total,
            audit: { label, steps: items.map(item => ({ name: item.audit?.label, val: item.val, audit: item.audit })), formula: description || `Σ(${items.length} Components)` }
        };
    },
    
    multiply: (a, b, label) => {
        const val = a.val * b.val;
        if (!window.T.isTracking) return { val, audit: { label } };
        return { 
            val, 
            audit: { 
                label, 
                steps: [{ name: a.audit?.label, val: a.val, audit: a.audit }, { name: b.audit?.label, val: b.val, audit: b.audit }], 
                formula: `${a.audit?.label} [${a.val.toFixed(2)}] × ${b.audit?.label} [${b.val.toFixed(2)}]` 
            } 
        };
    },
    
    divide: (a, b, label) => {
        const val = b.val !== 0 ? a.val / b.val : 0;
        if (!window.T.isTracking) return { val, audit: { label } };
        return { 
            val, 
            audit: { 
                label, 
                steps: [{ name: a.audit?.label, val: a.val, audit: a.audit }, { name: b.audit?.label, val: b.val, audit: b.audit }], 
                formula: `${a.audit?.label} [${a.val.toFixed(2)}] ÷ ${b.audit?.label} [${b.val.toFixed(2)}]` 
            } 
        };
    },
    
    add: (a, b, label) => {
        const val = a.val + b.val;
        if (!window.T.isTracking) return { val, audit: { label } };
        return { 
            val, 
            audit: { 
                label, 
                steps: [{ name: a.audit?.label, val: a.val, audit: a.audit }, { name: b.audit?.label, val: b.val, audit: b.audit }], 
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
const DEPTH_THEMES = [
    { accent: '#818cf8', border: 'border-indigo-500/30', bg: 'bg-indigo-950/20', label: 'text-indigo-400', tag: 'bg-indigo-500/15 text-indigo-300' },
    { accent: '#34d399', border: 'border-emerald-500/30', bg: 'bg-emerald-950/20', label: 'text-emerald-400', tag: 'bg-emerald-500/15 text-emerald-300' },
    { accent: '#fbbf24', border: 'border-amber-500/30', bg: 'bg-amber-950/20', label: 'text-amber-400', tag: 'bg-amber-500/15 text-amber-300' },
    { accent: '#fb7185', border: 'border-rose-500/30', bg: 'bg-rose-950/20', label: 'text-rose-400', tag: 'bg-rose-500/15 text-rose-300' },
    { accent: '#c084fc', border: 'border-purple-500/30', bg: 'bg-purple-950/20', label: 'text-purple-400', tag: 'bg-purple-500/15 text-purple-300' },
];

// --- FORMAT HELPERS ---
const formatNum = (v) => {
    if (v === null || v === undefined) return '-';
    if (typeof v === 'string') return v;
    return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 });
};

const FormulaText = ({ text }) => {
    if (!text) return null;
    const parts = text.split(/(\[.*?\])/g);
    return (
        <span>
            {parts.map((part, i) => {
                if (part.startsWith('[') && part.endsWith(']')) {
                    return <span key={i} className="text-yellow-400 font-semibold">{part}</span>;
                }
                return <span key={i}>{part}</span>;
            })}
        </span>
    );
};

// --- RECURSIVE TRACE SECTION ---
const TraceSection = ({ steps, formula, label, depth = 0 }) => {
    const [isExpanded, setIsExpanded] = useState(depth < 2);
    const theme = DEPTH_THEMES[depth % DEPTH_THEMES.length];

    return (
        <div className={`mt-2 border-l-2 ${theme.border}`} style={{ fontFamily: '"Inter", sans-serif' }}>
            {/* Section header — collapsible */}
            <div 
                className={`flex items-center justify-between cursor-pointer px-3 py-2 ${theme.bg} hover:brightness-125 transition-all`}
                onClick={() => setIsExpanded(!isExpanded)}
            >
                <div className="flex items-center gap-2">
                    <i className={`fas fa-chevron-right text-[10px] transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''} ${theme.label}`}></i>
                    <span className={`text-[12px] uppercase tracking-wider font-medium ${theme.label}`}>{label || 'Calculation Step'}</span>
                </div>
                {formula && !isExpanded && (
                    <span className="text-[10px] text-white/20 italic truncate max-w-[140px]">
                        {formula.substring(0, 30)}...
                    </span>
                )}
            </div>

            {/* Expanded content */}
            {isExpanded && (
                <div className="px-3 py-2 space-y-2">
                    {steps && steps.map((step, i) => (
                        <div key={i}>
                            {/* Step row: label + value */}
                            <div className="flex items-baseline justify-between gap-3 py-1.5">
                                <span className="text-[12px] text-gray-400 uppercase tracking-wide">{step.name}</span>
                                <span className="text-[14px] text-white font-semibold tabular-nums shrink-0">
                                    {formatNum(step.val)}
                                </span>
                            </div>
                            
                            {/* Step formula */}
                            {step.formula && (
                                <div className="text-[11px] text-gray-500 italic pl-3 pb-1 border-l-2 border-white/5">
                                    <FormulaText text={step.formula} />
                                </div>
                            )}

                            {/* Recursive sub-trace */}
                            {step.audit && step.audit.steps && (
                                <TraceSection 
                                    steps={step.audit.steps} 
                                    formula={step.audit.formula} 
                                    label={step.name} 
                                    depth={depth + 1} 
                                />
                            )}
                        </div>
                    ))}
                    
                    {/* Result formula at bottom of section */}
                    {formula && (
                        <div className={`pt-2 mt-1 border-t border-white/5 text-[12px] italic ${theme.label}`}>
                            <span className="text-[10px] text-gray-600 uppercase tracking-wider mr-2">Result:</span>
                            <FormulaText text={formula} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// --- MAIN INSPECTOR PANEL ---
const InspectorPanel = ({ activeTrace }) => {
    if (!activeTrace || !activeTrace.audit?.steps) {
        return null;
    }

    return (
        <div className="p-3" style={{ fontFamily: '"Inter", sans-serif' }}>
            {/* Header: label + result */}
            <div className="border-b border-white/10 pb-3 mb-2">
                <div className="text-[14px] text-blue-400 font-semibold uppercase tracking-wide mb-1">
                    {activeTrace.audit.label}
                </div>
                <div className="flex items-baseline gap-2">
                    <span className="text-[11px] text-gray-500 uppercase tracking-wider">Result</span>
                    <span className="text-[22px] text-emerald-400 font-semibold tabular-nums">
                        {formatNum(activeTrace.val)}
                    </span>
                </div>
            </div>

            {/* Calculation tree */}
            <TraceSection 
                steps={activeTrace.audit.steps} 
                formula={activeTrace.audit.formula} 
                label={activeTrace.audit.label} 
                depth={0}
            />
        </div>
    );
};

window.InspectorPanel = InspectorPanel;