/**
 * tooltips.jsx
 * Handles custom HTML tooltips for generic UI elements across the application.
 * Updated: Extracted useGlobalTooltip React Hook from the App Shell.
 */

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
const AP_COLORS = {0:'#a3d2e3',1:'#636363',2:'#cccccc',3:'#a0522d',4:'#ffa500',5:'#ff4500',6:'#ff0000',7:'#b22222',8:'#4c0000',9:'#1c1c1c',10:'#000000'};
const TYPE_COLORS = {projectile:'#60a5fa',explosion:'#f97316',fire:'#ef4444',beam:'#a855f7',arc:'#22d3ee',gas:'#84cc16',shrapnel:'#eab308',melee:'#f472b6',stun:'#38bdf8',confusion:'#c084fc'};
const BAR_STATS = [
    {k:'base',l:'Base Dmg',max:700},{k:'durable',l:'Durable Dmg',max:700},{k:'rpm',l:'RPM',max:1200},
    {k:'reload',l:'Reload s',max:8},{k:'tactical_reload',l:'Tac Reload s',max:8},
    {k:'inner_radius',l:'Inner Radius',max:8},{k:'outer_radius',l:'Outer Radius',max:15},
    {k:'demolition',l:'Demolition',max:60},{k:'stagger',l:'Stagger',max:60},{k:'push',l:'Push',max:100},
    {k:'spread_h',l:'Spread H',max:40},{k:'spread_v',l:'Spread V',max:40},
    {k:'recoil_h',l:'Recoil H',max:150},{k:'recoil_v',l:'Recoil V',max:200},{k:'ergonomics',l:'Ergonomics',max:100}
];
const _isMissing = (v) => v === null || v === undefined || String(v).trim() === '';
const _isDash    = (v) => { const t = String(v).trim(); return t === '-' || t === '--'; };
// magnitude colour: green (low) -> lime -> yellow -> orange -> red -> dark red (>= max)
const _barColour = (fill) => { const f = Math.max(0, Math.min(1, fill)); if (f >= 1) return '#7f0000'; return `hsl(${Math.round((1 - f) * 120)},75%,45%)`; };

function statBarRow(cfg, val) {
    const lbl = `<span style="width:76px;font-size:9px;color:#9ca3af;text-transform:uppercase;flex-shrink:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cfg.l}</span>`;
    if (_isDash(val)) {
        return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0">${lbl}<div style="flex:1;height:7px;border-radius:9999px;background:rgba(255,255,255,0.04)"></div><span style="font-size:9px;color:#9ca3af;text-align:right;flex-shrink:0;white-space:nowrap">-</span></div>`;
    }
    if (_isMissing(val) || isNaN(parseFloat(val))) {
        return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0">${lbl}<div style="flex:1;height:7px;border-radius:9999px;background:rgba(255,255,255,0.04)"></div><span style="font-size:9px;color:#6b7280;font-style:italic;text-align:right;flex-shrink:0;white-space:nowrap">missing data</span></div>`;
    }
    const num = parseFloat(val), fill = Math.max(0, Math.min(1, num / cfg.max));
    return `<div style="display:flex;align-items:center;gap:8px;padding:2px 0;min-width:0">${lbl}<div style="flex:1;min-width:0;height:7px;border-radius:9999px;background:rgba(255,255,255,0.06);overflow:hidden"><div style="width:${(fill*100).toFixed(0)}%;height:100%;border-radius:9999px;background:${_barColour(fill)}"></div></div><span style="width:52px;padding-right:2px;font-size:9px;color:#fff;text-align:right;flex-shrink:0;font-variant-numeric:tabular-nums">${num}</span></div>`;
}

function apShield(val) {
    const n = parseInt(val);
    if (isNaN(n)) return `<span style="width:20px;height:20px;display:inline-flex;align-items:center;justify-content:center;font-size:9px;color:#6b7280;font-style:italic">-</span>`;
    const c = AP_COLORS[n] !== undefined ? AP_COLORS[n] : '#ffffff';
    return `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 1.4L3.5 5.2v5.6c0 5.2 3.6 9.8 8.5 11.2 4.9-1.4 8.5-6 8.5-11.2V5.2L12 1.4z" fill="${c}" stroke="rgba(255,255,255,0.2)" stroke-width="1"/></svg><span style="position:absolute;font-size:9px;font-weight:bold;color:${n>=5?'#fff':'#000'}">${n}</span></span>`;
}
function apRow(item) {
    const angles = [['ap_direct','Direct'],['ap_slight','Slight'],['ap_large','Large'],['ap_extreme','Extreme']];
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0"><span style="width:88px;font-size:9px;color:#9ca3af;text-transform:uppercase;flex-shrink:0">Armour Pen</span><div style="display:flex;gap:12px;flex:1">${angles.map(([k,l])=>`<span style="display:flex;flex-direction:column;align-items:center;gap:2px">${apShield(item[k])}<span style="font-size:7px;color:#6b7280;text-transform:uppercase">${l}</span></span>`).join('')}</div></div>`;
}

function falloffSVG(item) {
    const mass = parseFloat(item.mass)||0, drag = parseFloat(item.drag)||0.3, cal = parseFloat(item.calibre)||0;
    let K = 0;
    if (mass > 0 && cal > 0) { const A = Math.PI * Math.pow((cal/2)/1000, 2); K = (0.5 * 1.2 * A * drag) / (mass/1000); }
    if (K === 0) return `<div style="font-size:9px;color:#6b7280;font-style:italic;padding:4px 0">No falloff profile (missing calibre / mass)</div>`;
    const retained = d => 1 - 0.25 * (1 - Math.exp(-2 * K * d));
    const W=400,H=84,padL=8,padR=8,padT=10,padB=18,maxD=100,yMin=0.70,yMax=1.0;
    const X = d => padL + (d/maxD)*(W-padL-padR);
    const Y = v => padT + (1-(v-yMin)/(yMax-yMin))*(H-padT-padB);
    let pts=''; for (let d=0; d<=maxD; d+=2) pts += `${X(d).toFixed(1)},${Y(retained(d)).toFixed(1)} `;
    const marks = [5,15,25,50,100].map(d => { const rv=retained(d); return `<line x1="${X(d).toFixed(1)}" y1="${padT}" x2="${X(d).toFixed(1)}" y2="${(H-padB).toFixed(1)}" stroke="rgba(255,255,255,0.06)"/><circle cx="${X(d).toFixed(1)}" cy="${Y(rv).toFixed(1)}" r="2.4" fill="#eab308"/><text x="${X(d).toFixed(1)}" y="${H-5}" fill="#888" font-size="8" text-anchor="middle">${d}m</text><text x="${X(d).toFixed(1)}" y="${(Y(rv)-4).toFixed(1)}" fill="#fff" font-size="8" text-anchor="middle">${Math.round(rv*100)}%</text>`; }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block"><polyline points="${pts.trim()}" fill="none" stroke="#eab308" stroke-width="1.5"/>${marks}</svg>`;
}

function buildAdvancedTooltip(o) {
    const { matchedTitle, actualType, iconHtml, codeHtml, upperName, partIndex } = o;
    const parts = (window.dbData?.item_stats_parts?.[upperName]) || (o.stats ? [o.stats] : []);
    if (!parts.length) return null;
    const idx = Math.max(0, Math.min(parts.length - 1, parseInt(partIndex) || 0));
    const stats = parts[idx];
    const ballistic = (parseFloat(stats.velocity) > 0) ? stats : (parts.find(p => parseFloat(p.velocity) > 0) || stats);
    const ct = (stats.component || stats.type || '').toString();
    const ctCol = TYPE_COLORS[ct.toLowerCase()] || '#9ca3af';
    const typeTag = ct ? `<span style="color:${ctCol};font-size:9px;text-transform:uppercase;letter-spacing:0.08em;margin-left:8px">${ct}</span>` : '';
    const partTag = parts.length > 1 ? `<span style="color:#6b7280;font-size:8px;margin-left:6px">part ${idx+1}/${parts.length}</span>` : '';
    const header = `<div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid #1f2937;padding-bottom:8px;margin-bottom:8px">${iconHtml}<div style="display:flex;flex-direction:column;justify-content:center"><div style="display:flex;align-items:center;flex-wrap:wrap"><div style="font-weight:700;color:#eab308;text-transform:uppercase;font-size:13px;letter-spacing:0.1em;line-height:1.1">${matchedTitle}</div>${codeHtml}</div><div style="display:flex;align-items:center;margin-top:2px"><span style="font-size:9px;color:#6b7280;text-transform:uppercase;letter-spacing:0.12em">${actualType}</span>${typeTag}${partTag}</div></div></div>`;
    const chart = `<div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:2px">Damage Falloff</div>${falloffSVG(ballistic)}`;
    const bars = `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:14px;row-gap:1px">${BAR_STATS.map(c => statBarRow(c, stats[c.k])).join('')}</div>`;
    const shown = new Set(['id','item','item_part','class','subclass','type','subtype','component','icon','notes','ap_direct','ap_slight','ap_large','ap_extreme', ...BAR_STATS.map(b=>b.k)]);
    const other = Object.keys(stats).filter(k => !shown.has(k)).map(k => { const v=stats[k], dash=_isDash(v), m=!dash && _isMissing(v); const disp = dash ? '-' : (m ? 'missing' : v); return `<div style="display:flex;justify-content:space-between;gap:8px;padding:1px 4px"><span style="font-size:8px;color:#6b7280;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${k.replace(/_/g,' ')}</span><span style="font-size:9px;color:${m?'#6b7280':'#fff'};font-style:${m?'italic':'normal'};flex-shrink:0">${disp}</span></div>`; }).join('');
    const div = '<div style="margin:6px 0;border-top:1px solid rgba(255,255,255,0.07)"></div>';
    return `<div style="width:100%;box-sizing:border-box;overflow:hidden">${header}${chart}${div}${apRow(stats)}${bars}${div}<div style="font-size:8px;color:#6b7280;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:2px">All Item Stats</div><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:12px">${other}</div></div>`;
}

const getItemTooltip = (itemName, itemType = 'armour', providedIcon = null, partIndex = 0) => {
    if (!itemName) return null;
    window.tooltipPartContext = null;   // cleared here; set again only if an advanced multi-part tooltip is built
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
            if (itemCode) { const am={'U':'up','D':'down','L':'left','R':'right'}; codeHtml_adv = `<div class="flex gap-[3px] text-white text-[12px] ml-2 items-center">${itemCode.split('').map(ch=>`<i class="fas fa-arrow-${am[ch.toUpperCase()]||'question'}"></i>`).join('')}</div>`; }
            // Track part context so the conditions-box component switcher can regenerate other parts.
            const _parts = (window.dbData?.item_stats_parts?.[upperItemName]) || (stats ? [stats] : []);
            window.tooltipPartContext = {
                item: itemName, type: itemType, icon: providedIcon,
                partIndex: Math.max(0, Math.min(_parts.length - 1, parseInt(partIndex) || 0)),
                partCount: _parts.length,
                partNames: _parts.map((pp, i) => (pp.item_part || pp.component || ('Part ' + (i + 1))))
            };
            return buildAdvancedTooltip({ matchedTitle, actualType, iconHtml: iconHtml_adv, codeHtml: codeHtml_adv, stats, upperName: upperItemName, partIndex });
        }
    }

    const iconHtml = iconName ? `<img src="../common/icons/${iconName}" class="w-8 h-8 object-contain shrink-0 drop-shadow-md" />` : '';
    let codeHtml = '';
    if (itemCode) {
        const arrowMap = { 'U': 'up', 'D': 'down', 'L': 'left', 'R': 'right' };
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
window.getItemTooltipForPart = (partIndex) => {
    const c = window.tooltipPartContext;
    if (!c) return null;
    return getItemTooltip(c.item, c.type, c.icon, partIndex);
};

const positionDesktopTooltip = (e, el) => {
    if (!el || el.style.opacity == 0) return;
    const pad = 12, gap = 20;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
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
            position: 'fixed', opacity: 0, pointerEvents: 'none', zIndex: 10000,
            backgroundColor: 'rgba(0, 0, 0, 0.9)', backdropFilter: 'blur(8px)',
            border: '1px solid #eab308', borderRadius: '4px', color: '#fff',
            fontFamily: "'Inter', sans-serif", fontSize: '11px', padding: '10px',
            width: '520px', maxWidth: '520px', boxSizing: 'border-box', overflowX: 'hidden',
            transition: 'opacity 0.15s ease, transform 0.1s ease',
            boxShadow: '0 8px 32px rgba(0,0,0,0.8)', wordWrap: 'break-word'
        });
        document.body.appendChild(desktopTooltipEl);
    }

    // Single delegated listener for hover entry
    document.body.addEventListener('mouseover', (e) => {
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
    document.body.addEventListener('mouseout', (e) => {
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

    document.body.addEventListener('mousemove', (e) => {
        if (window.innerWidth < 768 || !currentTarget) return;
        positionDesktopTooltip(e, desktopTooltipEl);
    });
};

// --- REACT HOOK: GLOBAL TOOLTIP MANAGER ---
window.useGlobalTooltip = (isMobile) => {
    const [tooltipHtml, setTooltipHtml] = React.useState(null);

    React.useEffect(() => {
        // Expose global setter for internal components like SelectDropdown
        window.setTooltipHtml = setTooltipHtml;

        if (isMobile) return; // Disable heavy tracking on mobile views

        const handleMouseOver = (e) => {
            // Find valid target tags under cursor
            const itemTarget = e.target.closest('[data-tooltip-item]');
            const htmlTarget = e.target.closest('[data-tooltip-html]');
            
            if (itemTarget && window.getItemTooltip) {
                // Custom Item DB Tooltip
                setTooltipHtml(window.getItemTooltip(
                    itemTarget.getAttribute('data-tooltip-item'), 
                    itemTarget.getAttribute('data-tooltip-type') || 'armour',
                    itemTarget.getAttribute('data-tooltip-icon'),
                    itemTarget.getAttribute('data-tooltip-part')
                ));
            } else if (htmlTarget) {
                // Hardcoded HTML Tooltip (e.g. system buttons)
                setTooltipHtml(htmlTarget.getAttribute('data-tooltip-html'));
            } else if (!e.target.closest('.dropdown-scroll') && !e.target.closest('#container-action-buttons')) {
                // Cleanly close tooltip when moving off valid targets, unless hovering over an open dropdown
                setTooltipHtml(null);
            }
        };

        const handleMouseOut = (e) => {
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
        }
    }, [isMobile]);

    return { tooltipHtml, setTooltipHtml };
};