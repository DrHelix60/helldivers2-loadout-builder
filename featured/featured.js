// --- INITIALIZATION ---
const { itemIcons, itemInfo = {}, sharedLoadout } = window.helldiversFeaturedData;

// Active item-search terms (multi-item match). Populated only in ITEM filter mode.
let itemFilters = [];

const LOCAL_STORAGE_KEY_LOADOUTS = 'helldivers-loadouts';
const LOCAL_STORAGE_KEY_VOTES = 'helldivers-upvoted';

let savedLoadouts = [];
let upvotedLoadouts = new Set();
let submittedLoadout = null;

// Pagination Configuration
const PAGE_SIZE = 50;
const factionOffsets = {
    bugs: 0,
    bots: 0,
    squids: 0,
    recent: 0
};

// --- DOM ELEMENTS ---
const loadoutsPanel = document.getElementById('loadouts-panel-modal');
const modalOverlay = document.getElementById('modal-overlay');
const timeTabs = document.getElementById('time-tabs'); 
const searchBar = document.getElementById('search-bar');
const searchFilter = document.getElementById('search-filter');
const factionTabsContainer = document.getElementById('faction-tabs');
const gridLoader = document.getElementById('grid-loader');
const loadMoreBtn = document.getElementById('load-more-btn');
const iconTooltip = document.getElementById('item-hover-tooltip');
const shareSplashModal = document.getElementById('share-splash-modal');
const shareSplashOverlay = document.getElementById('share-splash-overlay');
const splashLoadoutContent = document.getElementById('splash-loadout-content');
const closeSplashBtn = document.getElementById('close-splash-btn');

// --- CORE FUNCTIONS ---

async function fetchAndRenderLoadouts(append = false) {
    const timePeriod = timeTabs.querySelector('.slider-option.active').dataset.period;
    const searchType = searchFilter.value;
    const searchQuery = searchBar.value.trim();

    const activeFactionTab = factionTabsContainer.querySelector('.slider-option.active');
    const faction = activeFactionTab ? activeFactionTab.dataset.value : 'bugs';

    if (!append) factionOffsets[faction] = 0;

    // Toggle view visibility
    document.querySelectorAll('.faction-view').forEach(view => {
        const isMatch = view.id.includes(faction);
        view.classList.toggle('hidden', !isMatch);
        view.classList.toggle('active', isMatch);
    });

    const container = faction === 'recent'
        ? document.getElementById('recent-loadouts-grid')
        : document.getElementById(`top-${faction}-loadouts`);

    // Resolve item-search terms (committed chips + any pending typed text) — used
    // both for the query (match ALL) and to highlight matching icons on cards.
    let itemTerms = [];
    if (searchType === 'item') {
        itemTerms = itemFilters.slice();
        if (searchQuery !== '') itemTerms.push(searchQuery);
    }
    const highlightTerms = itemTerms.map(t => t.toUpperCase());

    if (!append) { container.innerHTML = ''; showSkeletons(container); }

    const params = new URLSearchParams({
        faction: faction === 'recent' ? '' : faction,
        time_period: timePeriod,
        limit: PAGE_SIZE,
        offset: factionOffsets[faction] * PAGE_SIZE,
        order: faction === 'recent' ? 'created_at' : 'upvotes',
        search_type: searchType
    });
    if (searchType === 'item') {
        itemTerms.forEach(t => params.append('items[]', t));
    } else {
        params.set('search', searchQuery);
    }

    try {
        const response = await fetch(`fetch_loadouts.php?${params}`);
        const totalHeader = parseInt(response.headers.get('X-Total-Count') || '', 10);
        const loadouts = await response.json();

        if (!append) container.innerHTML = ''; // clear skeletons

        if (loadouts && loadouts.length > 0) {
            loadouts.forEach((loadout, index) => {
                const cardHtml = renderLoadoutCard(loadout, itemIcons, highlightTerms);
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = cardHtml;
                const card = tempDiv.firstElementChild;

                // Staggered ripple animation
                card.classList.add('card-ripple');
                card.style.animationDelay = `${index * 0.04}s`;

                container.appendChild(card);
            });

            // Toggle visibility of Load More button
            loadMoreBtn.classList.toggle('hidden', loadouts.length < PAGE_SIZE);
        } else {
            if (!append) {
                container.innerHTML = '<p class="t-body text-xs p-12 text-center w-full col-span-full opacity-50 font-mono">No builds found for this setting</p>';
            }
            loadMoreBtn.classList.add('hidden');
        }
        updateResultCount(Number.isNaN(totalHeader) ? null : totalHeader, faction);
    } catch (error) {
        console.error('Fetch operation failed:', error);
        if (!append) {
            container.innerHTML = '<p class="t-body text-xs p-12 text-center w-full col-span-full opacity-50 font-mono">Error loading loadouts</p>';
        }
    } finally {
        gridLoader.classList.add('hidden');
        updateUpvoteButtons();
    }
}

function renderLoadoutCard(loadout, icons, highlightTerms = []) {
    const items = {
        'Primary': loadout.primary, 'Secondary': loadout.secondary, 'Grenade': loadout.grenade,
        'Stratagem 1': loadout.stratagem_1, 'Stratagem 2': loadout.stratagem_2, 'Stratagem 3': loadout.stratagem_3, 'Stratagem 4': loadout.stratagem_4,
        'Armour': loadout.armour, 'Booster': loadout.booster
    };
    const factionKey = String(loadout.faction || '').toLowerCase().replace(/[^a-z]/g, '');
    const faction_icon = `../common/icons/${['bugs','bots','squids'].includes(factionKey) ? factionKey : 'placeholder'}.png`;
    const submission_date = new Date(loadout.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const items_json = escapeHTML(JSON.stringify(items));

    return `
    <div class='terminal-card flex flex-col loadout-card h-full p-3 opacity-0' data-loadout-id='${loadout.id}' data-items='${items_json}'>
        <div class="relative z-10 flex flex-col h-full">
            <div class='flex justify-between items-start mb-2'>
                <div class='flex-grow mr-2 overflow-hidden'>
                    <h4 class='font-bold text-white text-base leading-tight break-words' title="${escapeHTML(loadout.loadout_name)}">${escapeHTML(loadout.loadout_name)}</h4>
                    <p class='text-[10px] text-gray-400 font-mono'>Author: ${escapeHTML(loadout.author_name)}</p>
                </div>
                <img src='${faction_icon}' class='h-6 w-6 flex-shrink-0 opacity-80' title='${escapeHTML(String(loadout.faction || ''))}'>
            </div>
            <div class='flex flex-wrap gap-1 mb-2'>
                ${Object.entries(items).map(([type, name]) => {
                    const safeName = String(name ?? '');
                    const icon = icons[safeName.toUpperCase()] ?? 'placeholder.png';
                    const upper = safeName.toUpperCase();
                    const isMatch = highlightTerms.length && highlightTerms.some(t => t && upper.includes(t));
                    return `<img src='../common/icons/${escapeHTML(icon)}' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help${isMatch ? ' item-match' : ''}' data-type='${escapeHTML(type)}' data-name='${escapeHTML(safeName)}'>`;
                }).join('')}
            </div>
            <p class='t-body text-[11px] text-gray-300 flex-grow mb-2 leading-snug break-words' style="overflow-wrap: anywhere;">${escapeHTML(loadout.description)}</p>
            <div class='flex items-center justify-between text-gray-500 mt-auto pt-2 border-t border-gray-800/50'>
                <button class='upvote-btn text-sm hover:text-amber-500 transition-colors'><i class='fa-solid fa-caret-up text-base'></i> <span class='upvote-count font-mono font-bold'>${loadout.upvotes}</span></button>
                <div class='flex items-center space-x-2'>
                    <span class='text-[9px] uppercase font-bold text-slate-600'>${submission_date}</span>
                    <button class='add-to-loadouts-btn hover:text-blue-400 transition-colors text-xs' title='Add to My Loadouts'><i class='fas fa-plus-circle'></i></button>
                    <button class='share-btn hover:text-amber-400 transition-colors text-xs' title='Share Loadout'><i class='fas fa-share-alt'></i></button>
                </div>
            </div>
        </div>
    </div>`;
}

function escapeHTML(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

// --- ITEM TOOLTIP (mirrors the builder page's tooltip) ---
// Fallback effect copy, used when the DB has no description for an armour/booster.
const ARMOUR_EFFECTS = {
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
const BOOSTER_EFFECTS = {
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

function lookupItemEffect(name) {
    const up = String(name || '').toUpperCase();
    for (const k in ARMOUR_EFFECTS)  if (up.includes(k)) return ARMOUR_EFFECTS[k];
    for (const k in BOOSTER_EFFECTS) if (up.includes(k)) return BOOSTER_EFFECTS[k];
    return '';
}

function buildItemTooltip(type, name, iconSrc) {
    const info = itemInfo[String(name || '').toUpperCase()] || {};
    let desc = (info.description && String(info.description).trim()) ? info.description : lookupItemEffect(name);
    if (!desc) desc = 'No additional info.';

    let codeHtml = '';
    const code = info.code || '';
    if (code) {
        const arrowMap = { U: 'up', D: 'down', L: 'left', R: 'right' };
        const arrows = String(code).split('').map(c => `<i class="fas fa-arrow-${arrowMap[c.toUpperCase()] || 'question'}"></i>`).join('');
        codeHtml = `<div class="flex gap-[3px] text-white text-[12px] ml-2 items-center">${arrows}</div>`;
    }

    return `
        <div class="flex flex-col h-full w-full" style="font-family:'Inter',sans-serif;">
            <div class="flex items-center gap-3 border-b border-gray-800 pb-2 mb-2 shrink-0">
                <img src="${iconSrc}" class="w-8 h-8 object-contain shrink-0 drop-shadow-md">
                <div class="flex flex-col justify-center">
                    <div class="flex items-center flex-wrap">
                        <div class="font-bold text-yellow-500 uppercase text-[14px] tracking-widest leading-tight">${escapeHTML(name)}</div>
                        ${codeHtml}
                    </div>
                    <div class="text-[9px] text-gray-500 uppercase tracking-widest mt-0.5">${escapeHTML(type)}</div>
                </div>
            </div>
            <div class="text-[14px] text-white leading-snug">${escapeHTML(desc)}</div>
        </div>`;
}

// --- SKELETON LOADING CARDS ---
function showSkeletons(container, n = 8) {
    let html = '';
    for (let i = 0; i < n; i++) {
        html += `<div class="terminal-card loadout-card h-full p-3 skeleton-card">
            <div class="sk-line sk-title"></div>
            <div class="sk-line sk-sub"></div>
            <div class="sk-icons">${'<span class="sk-icon"></span>'.repeat(9)}</div>
            <div class="sk-line sk-body"></div>
            <div class="sk-line sk-body short"></div>
        </div>`;
    }
    container.innerHTML = html;
}

// --- RESULT COUNT ---
function updateResultCount(total, faction) {
    const el = document.getElementById('result-count');
    if (!el) return;
    if (total === null || Number.isNaN(total)) { el.textContent = ''; return; }
    const noun = faction === 'recent' ? 'recent build' : `${faction} build`;
    el.textContent = `${total.toLocaleString()} ${noun}${total === 1 ? '' : 's'}`;
}

// --- ITEM FILTER CHIPS (multi-item search) ---
function renderItemChips() {
    const wrap = document.getElementById('item-chips');
    if (!wrap) return;
    const isItem = searchFilter.value === 'item';
    wrap.classList.toggle('hidden', !isItem);
    wrap.classList.toggle('flex', isItem);
    if (!isItem) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = itemFilters.map((t, i) =>
        `<span class="inline-flex items-center gap-1 bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full">
            ${escapeHTML(t)}
            <button class="chip-remove hover:text-white" data-idx="${i}" title="Remove"><i class="fas fa-times"></i></button>
        </span>`
    ).join('');
}

function addItemChip(term) {
    term = String(term || '').trim();
    if (!term) return false;
    if (itemFilters.some(t => t.toLowerCase() === term.toLowerCase())) return false; // de-dupe
    itemFilters.push(term);
    renderItemChips();
    return true;
}

// --- MY LOADOUTS PANEL (mirrors the builder's loadout manager) ---
const LOADOUT_FACTIONS = ['generic', 'bugs', 'bots', 'squids'];
function factionIconFile(f) { return (f === 'generic' || !f) ? 'super_earth.png' : `${f}.png`; }

function persistLoadouts() {
    localStorage.setItem(LOCAL_STORAGE_KEY_LOADOUTS, JSON.stringify(savedLoadouts));
    renderMyLoadouts();
    renderSavedLoadouts();
}

function reorderLoadout(from, to) {
    if (from === null || to === null || from === to) return;
    const arr = [...savedLoadouts];
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    savedLoadouts = arr.map((l, i) => ({ ...l, order: i }));
    persistLoadouts();
}

function renderMyLoadouts() {
    const countEl = document.getElementById('my-loadouts-count');
    if (countEl) {
        countEl.textContent = savedLoadouts.length;
        countEl.classList.toggle('hidden', savedLoadouts.length === 0);
    }
    const list = document.getElementById('my-loadouts-list');
    if (!list) return;

    if (!savedLoadouts.length) {
        list.innerHTML = '<p class="text-xs text-gray-500 text-center p-10 leading-relaxed">No saved loadouts yet.<br>Hit the <i class="fas fa-plus-circle"></i> on any build to save it here.</p>';
        return;
    }

    // Stable global index so drag reorder maps back to savedLoadouts
    const indexed = savedLoadouts.map((l, i) => ({ ...l, globalIndex: i }));
    let html = '';
    LOADOUT_FACTIONS.forEach(fKey => {
        const group = indexed.filter(l => (l.faction || 'generic').toLowerCase() === fKey);
        if (!group.length) return;
        html += `<div class="space-y-1.5">
            <h3 class="text-[10px] font-normal text-gray-500 border-b border-gray-800/50 pb-1 uppercase tracking-[0.2em]">${fKey}</h3>`;
        group.forEach(l => {
            const isSel = String(l.id) === String(uploadSelectedId);
            const idEsc = escapeHTML(String(l.id));
            const mkIcons = (sz) => (l.items || []).map(it =>
                `<img src="../common/icons/${escapeHTML(it.icon || 'super_earth.png')}" class="${sz} object-contain shrink-0" title="${escapeHTML(it.name || '')}">`
            ).join('');
            const factionBtn = (sz) => `<button class="faction-switch ${sz} shrink-0 hover:scale-110 transition-transform flex items-center justify-center" data-id="${idEsc}" title="Change Faction"><img src="../common/icons/${escapeHTML(l.factionIcon || factionIconFile(l.faction))}" class="h-full w-full object-contain pointer-events-none"></button>`;
            const actionBtns = `
                <button class="ld-rename text-gray-500 hover:text-white p-1" data-id="${idEsc}" title="Rename"><i class="fas fa-pencil-alt text-[10px]"></i></button>
                <button class="ld-delete text-red-900 hover:text-red-500 p-1" data-id="${idEsc}" title="Delete"><i class="fas fa-times text-sm"></i></button>`;
            // Mobile: always visible. Desktop: hover-only. Both stacked vertically.
            const actionsMobile  = `<div class="flex flex-col gap-0.5 shrink-0">${actionBtns}</div>`;
            const actionsDesktop = `<div class="flex flex-col gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">${actionBtns}</div>`;
            const nameCls = "text-[13px] leading-snug text-gray-200 truncate";

            html += `<div class="loadout-item bg-black rounded border ${isSel ? 'border-yellow-500' : 'border-gray-800 hover:border-gray-600'} transition-all group relative cursor-pointer" draggable="true" data-index="${l.globalIndex}" data-id="${idEsc}">
                <!-- MOBILE: title above a single horizontal row of item icons -->
                <div class="ld-mobile flex-col gap-1.5 p-2">
                    <div class="flex items-center gap-2">
                        ${factionBtn('h-7 w-7')}
                        <span class="flex-grow min-w-0 ${nameCls}" style="font-family:'Inter',sans-serif;">${escapeHTML(l.name || 'Untitled')}</span>
                        ${actionsMobile}
                    </div>
                    <div class="flex items-center gap-0.5 flex-nowrap overflow-x-auto scroll-thin pointer-events-none">${mkIcons('h-8 w-8')}</div>
                </div>
                <!-- DESKTOP: single compact row -->
                <div class="ld-desktop items-center gap-2 px-2 py-1.5">
                    <i class="fas fa-grip-vertical text-gray-700 text-[10px] shrink-0 pointer-events-none"></i>
                    ${factionBtn('h-9 w-9')}
                    <span class="w-32 shrink-0 ${nameCls}" style="font-family:'Inter',sans-serif;">${escapeHTML(l.name || 'Untitled')}</span>
                    <div class="flex-grow flex items-center gap-0.5 flex-nowrap overflow-x-auto scroll-thin pointer-events-none">${mkIcons('h-9 w-9')}</div>
                    ${actionsDesktop}
                </div>
            </div>`;
        });
        html += `</div>`;
    });
    list.innerHTML = html;
}

function openMyLoadouts() {
    resetUploadForm();
    renderMyLoadouts();
    const b = document.getElementById('my-loadouts-backdrop');
    const p = document.getElementById('my-loadouts-panel');
    if (b) { b.style.opacity = '1'; b.style.visibility = 'visible'; }
    if (p) p.style.transform = 'translateX(0)';
}

function closeMyLoadouts() {
    const b = document.getElementById('my-loadouts-backdrop');
    const p = document.getElementById('my-loadouts-panel');
    if (b) { b.style.opacity = '0'; b.style.visibility = 'hidden'; }
    if (p) p.style.transform = 'translateX(-100%)';
    closeFactionPicker();
}

// Faction switcher popover (click the faction icon on a saved loadout)
let factionPickerEl = null;
function closeFactionPicker() { if (factionPickerEl) { factionPickerEl.remove(); factionPickerEl = null; } }
function openFactionPicker(id, anchor) {
    closeFactionPicker();
    const rect = anchor.getBoundingClientRect();
    const menu = document.createElement('div');
    factionPickerEl = menu;
    menu.className = 'flex flex-col bg-black/90 backdrop-blur-md w-44 border border-gray-600 rounded-lg shadow-2xl overflow-hidden';
    menu.style.cssText = `position:fixed; z-index:2600; left:${Math.min(rect.left, window.innerWidth - 186)}px; top:${Math.min(rect.bottom + 6, window.innerHeight - 200)}px;`;
    menu.innerHTML = LOADOUT_FACTIONS.map(f =>
        `<div class="faction-choice flex items-center p-2 hover:bg-white/10 cursor-pointer border-b border-gray-700/50 last:border-0 transition-colors" data-faction="${f}">
            <img src="../common/icons/${factionIconFile(f)}" class="h-5 w-5 mr-3 object-contain">
            <span class="uppercase text-xs text-white tracking-widest">${f}</span>
        </div>`
    ).join('');
    menu.addEventListener('click', (e) => {
        const choice = e.target.closest('.faction-choice');
        if (!choice) return;
        e.stopPropagation();
        const nf = choice.dataset.faction;
        const l = savedLoadouts.find(x => String(x.id) === String(id));
        if (l) { l.faction = nf; l.factionIcon = factionIconFile(nf); persistLoadouts(); }
        closeFactionPicker();
    });
    document.body.appendChild(menu);
}

// --- THEMED DIALOGS (replace native prompt/confirm) ---
function dhModalShell(innerHTML) {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4';
    overlay.style.zIndex = '5000';
    overlay.innerHTML = `<div class="w-full max-w-sm bg-[#050505] border border-yellow-500 rounded" style="box-shadow:0 20px 60px rgba(0,0,0,0.8)">${innerHTML}</div>`;
    document.body.appendChild(overlay);
    return overlay;
}
function dhPrompt({ title = 'Enter a value', value = '', confirmText = 'Save', placeholder = '' } = {}) {
    return new Promise(resolve => {
        const overlay = dhModalShell(`
            <div class="p-4 border-b border-gray-800"><h3 class="text-sm font-bold text-yellow-400 uppercase tracking-wider">${escapeHTML(title)}</h3></div>
            <div class="p-4"><input type="text" class="dh-input w-full bg-black border border-gray-800 rounded p-2 text-sm text-white focus:border-yellow-500 focus:outline-none" placeholder="${escapeHTML(placeholder)}"></div>
            <div class="p-4 border-t border-gray-800 flex justify-end gap-2">
                <button class="dh-cancel btn-standard btn-type-3 text-xs py-1.5 px-4">Cancel</button>
                <button class="dh-ok btn-standard btn-type-1 text-xs py-1.5 px-4">${escapeHTML(confirmText)}</button>
            </div>`);
        const input = overlay.querySelector('.dh-input');
        input.value = value;
        const done = (v) => { overlay.remove(); resolve(v); };
        overlay.querySelector('.dh-cancel').onclick = () => done(null);
        overlay.querySelector('.dh-ok').onclick = () => done(input.value.trim() || null);
        overlay.addEventListener('click', e => { if (e.target === overlay) done(null); });
        input.addEventListener('keydown', e => {
            if (e.key === 'Enter') { e.preventDefault(); done(input.value.trim() || null); }
            else if (e.key === 'Escape') done(null);
        });
        setTimeout(() => { input.focus(); input.select(); }, 20);
    });
}
function dhConfirm({ title = 'Confirm', message = '', confirmText = 'Confirm', danger = false } = {}) {
    return new Promise(resolve => {
        const overlay = dhModalShell(`
            <div class="p-4 border-b border-gray-800"><h3 class="text-sm font-bold ${danger ? 'text-red-400' : 'text-yellow-400'} uppercase tracking-wider">${escapeHTML(title)}</h3></div>
            <div class="p-4"><p class="text-sm text-gray-300 leading-relaxed">${escapeHTML(message)}</p></div>
            <div class="p-4 border-t border-gray-800 flex justify-end gap-2">
                <button class="dh-cancel btn-standard btn-type-3 text-xs py-1.5 px-4">Cancel</button>
                <button class="dh-ok btn-standard btn-type-1 text-xs py-1.5 px-4">${escapeHTML(confirmText)}</button>
            </div>`);
        const done = (v) => { overlay.remove(); resolve(v); };
        overlay.querySelector('.dh-cancel').onclick = () => done(false);
        overlay.querySelector('.dh-ok').onclick = () => done(true);
        overlay.addEventListener('click', e => { if (e.target === overlay) done(false); });
    });
}
function flashLoadout(id) {
    const sel = (window.CSS && CSS.escape) ? CSS.escape(String(id)) : String(id);
    const el = document.querySelector(`#my-loadouts-list .loadout-item[data-id="${sel}"]`);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('just-added');
        setTimeout(() => el.classList.remove('just-added'), 1500);
    }
}

// --- UPLOAD LOADOUT (submit a saved build to the featured feed) ---
let uploadSelectedId = null;
let uploadFaction = 'bugs';
let uploadFactionSlider = null;
// Empty slots are stored as the featured DB's "NO X" placeholders, per slot order
const UPLOAD_SLOT_EMPTY = ['NO PRIMARY', 'NO SECONDARY', 'NO GRENADE', 'NO STRATAGEM', 'NO STRATAGEM', 'NO STRATAGEM', 'NO STRATAGEM', 'NO ARMOUR', 'NO BOOSTER'];

function setUploadFaction(f) {
    uploadFaction = f;
    const cont = document.getElementById('upload-faction');
    if (!cont) return;
    const opt = cont.querySelector(`.slider-option[data-faction="${f}"]`);
    if (!opt) return;
    if (uploadFactionSlider && uploadFactionSlider.move) uploadFactionSlider.move(opt, false);
    else cont.querySelectorAll('.slider-option').forEach(o => o.classList.toggle('active', o === opt));
}
function validateUpload() {
    const btn = document.getElementById('upload-submit-btn');
    if (!btn) return;
    const author = (document.getElementById('upload-author').value || '').trim();
    const desc   = (document.getElementById('upload-desc').value || '').trim();
    const title  = (document.getElementById('upload-title').value || '').trim();
    const ok = uploadSelectedId && title && author && desc;
    btn.disabled = !ok;
    btn.classList.toggle('opacity-50', !ok);
    btn.classList.toggle('cursor-not-allowed', !ok);
}
function resetUploadForm() {
    uploadSelectedId = null;
    const t = document.getElementById('upload-title'); if (t) t.value = '';
    const a = document.getElementById('upload-author'); if (a) a.value = '';
    const d = document.getElementById('upload-desc'); if (d) d.value = '';
    const c = document.getElementById('upload-desc-count'); if (c) c.textContent = '0/200';
    const lbl = document.getElementById('upload-selected-label');
    if (lbl) { lbl.textContent = 'Select a loadout below to upload'; lbl.classList.remove('text-yellow-400'); lbl.classList.add('text-gray-400'); }
    setUploadFaction('bugs');
    validateUpload();
}
// Picking a loadout from the panel list fills the upload form
function selectUploadLoadout(id) {
    uploadSelectedId = id;
    const l = savedLoadouts.find(x => String(x.id) === String(id));
    if (l) {
        document.getElementById('upload-title').value = l.name || '';
        const f = String(l.faction || '').toLowerCase();
        setUploadFaction(['bugs', 'bots', 'squids'].includes(f) ? f : 'bugs');
        const lbl = document.getElementById('upload-selected-label');
        if (lbl) { lbl.textContent = `Uploading: ${l.name || 'Untitled'}`; lbl.classList.remove('text-gray-400'); lbl.classList.add('text-yellow-400'); }
    }
    renderMyLoadouts();   // re-highlight the selected row
    validateUpload();
}
async function submitUpload() {
    const l = savedLoadouts.find(x => String(x.id) === String(uploadSelectedId));
    if (!l) return;
    const btn = document.getElementById('upload-submit-btn');
    const title  = document.getElementById('upload-title').value.trim();
    const author = document.getElementById('upload-author').value.trim();
    const desc   = document.getElementById('upload-desc').value.trim();
    const items  = (l.items || []).map((it, i) => ({ name: (!it.name || it.name === 'None') ? UPLOAD_SLOT_EMPTY[i] : it.name }));
    const payload = { name: title, items, author_name: author, description: desc, faction: uploadFaction };

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> TRANSMITTING...';
    try {
        const res = await fetch('submit_loadout.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const result = await res.json();
        if (result.success) {
            showToast('Loadout uploaded');
            closeMyLoadouts();
            setTimeout(() => location.reload(), 700);
        } else {
            showToast(result.error || 'Upload failed', true);
            btn.innerHTML = '<i class="fas fa-upload mr-1"></i> UPLOAD';
            validateUpload();
        }
    } catch (err) {
        showToast('Upload failed', true);
        btn.innerHTML = '<i class="fas fa-upload mr-1"></i> UPLOAD';
        validateUpload();
    }
}

// Generic pill-slider: slides the highlight over the active option and fires
// onChange when a new one is picked. Shared by the time-period switch and the
// faction switch so both look and behave identically.
function setupSlider(container, onChange) {
    if (!container) return;
    const highlight = container.querySelector('.slider-highlight');
    const opts = container.querySelectorAll('.slider-option');

    const move = (target, fireChange = true) => {
        const r = target.getBoundingClientRect();
        const pr = container.getBoundingClientRect();
        if (r.width === 0) return false; // not laid out yet
        if (highlight) {
            highlight.style.width = `${r.width}px`;
            highlight.style.transform = `translateX(${r.left - pr.left - 2}px)`;
            highlight.style.opacity = '1';
        }
        opts.forEach(o => o.classList.toggle('active', o === target));
        if (fireChange && typeof onChange === 'function') onChange(target);
        return true;
    };

    opts.forEach(o => o.addEventListener('click', () => move(o)));

    // Position on load; retry next frame if the bar isn't laid out yet
    const init = () => {
        const active = container.querySelector('.slider-option.active') || opts[0];
        if (active && !move(active, false)) requestAnimationFrame(init);
    };
    init();

    window.addEventListener('resize', () => {
        const active = container.querySelector('.slider-option.active');
        if (active) move(active, false);
    });

    return { move };
}

// Lightweight transient toast - used for "link copied" feedback and similar.
let _toastTimer = null;
function showToast(message, isError = false) {
    let toast = document.getElementById('dh-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'dh-toast';
        toast.style.cssText =
            'position:fixed;left:50%;bottom:72px;transform:translateX(-50%) translateY(10px);' +
            'background:rgba(10,10,10,0.95);color:#fff;border:1px solid #444;' +
            'padding:8px 16px;border-radius:4px;font-size:12px;font-family:monospace;' +
            'z-index:12000;pointer-events:none;opacity:0;transition:opacity .15s ease,transform .15s ease;' +
            'box-shadow:0 10px 30px rgba(0,0,0,0.8);backdrop-filter:blur(4px);';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.borderColor = isError ? '#b91c1c' : '#eab308';
    toast.style.color = isError ? '#fca5a5' : '#fde68a';
    // force reflow so the transition replays on repeat clicks
    void toast.offsetWidth;
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(10px)';
    }, 1800);
}

// Copy text to clipboard with a graceful fallback for non-secure contexts.
async function copyToClipboard(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch (_) { /* fall through to legacy path */ }
    try {
        const dummy = document.createElement('input');
        dummy.style.position = 'fixed';
        dummy.style.opacity = '0';
        document.body.appendChild(dummy);
        dummy.value = text;
        dummy.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(dummy);
        return ok;
    } catch (_) {
        return false;
    }
}

function updateUpvoteButtons() {
    document.querySelectorAll('.upvote-btn').forEach(btn => {
        const card = btn.closest('[data-loadout-id]');
        if (card && upvotedLoadouts.has(card.dataset.loadoutId)) {
            btn.classList.add('upvoted', 'text-amber-500');
        }
    });
}

function renderSavedLoadouts() {
    const sections = {
        generic: document.getElementById('generic-loadouts-section'),
        bugs: document.getElementById('bugs-loadouts-section'),
        bots: document.getElementById('bots-loadouts-section'),
        squids: document.getElementById('squids-loadouts-section')
    };
    Object.values(sections).forEach(s => { if(s) s.innerHTML = ''; });
    
    if (savedLoadouts.length === 0) {
        if(sections.generic) sections.generic.innerHTML = '<p class="text-xs text-gray-500 col-span-full">No saved loadouts.</p>';
        return;
    }

    savedLoadouts.forEach(loadout => {
        const factionKey = loadout.faction || 'generic';
        if (!sections[factionKey]) return;
        const el = document.createElement('div');
        el.className = 'loadout-item terminal-card p-2 hover:border-amber-500 cursor-pointer flex flex-col gap-2 bg-gray-900';
        el.dataset.loadout = JSON.stringify(loadout);
        el.dataset.id = loadout.id;
        const itemIconsHTML = loadout.items.map(item => `<img src="../common/icons/${item.icon}" class="h-6 w-6 object-contain border border-gray-800 rounded bg-black" title="${item.name}">`).join('');
        el.innerHTML = `
            <div class="flex justify-between items-start">
                <div class="flex items-center">
                    <img src="../common/icons/${loadout.factionIcon}" class="h-6 w-6 mr-2">
                    <span class="font-bold text-sm text-white truncate">${escapeHTML(loadout.name)}</span>
                </div>
            </div>
            <div class="flex flex-wrap gap-1">${itemIconsHTML}</div>`;
        sections[factionKey].appendChild(el);
    });
}

function showShareSplash(loadoutData) {
    if (!loadoutData || !splashLoadoutContent) return;
    splashLoadoutContent.innerHTML = renderLoadoutCard(loadoutData, itemIcons);
    updateUpvoteButtons();
    const card = splashLoadoutContent.querySelector('.loadout-card');
    if (card) card.classList.add('opacity-100');
    shareSplashModal.classList.remove('hidden');
    shareSplashOverlay.classList.remove('hidden');
}

function setupDropdown(triggerId, optionsId, inputId, iconId, textId, callback) {
    const trigger = document.getElementById(triggerId);
    const options = document.getElementById(optionsId);
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    const text = document.getElementById(textId);

    if(!trigger) return;

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.custom-select-options').forEach(el => {
            // Changed 'open' to 'dropdown-visible'
            if(el !== options) el.classList.remove('dropdown-visible'); 
        });
        // Changed 'open' to 'dropdown-visible'
        options.classList.toggle('dropdown-visible'); 
    });

    options.querySelectorAll('.custom-select-option').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = opt.dataset.value;
            const label = opt.querySelector('span').textContent;
            const img = opt.querySelector('img');

            if(input) input.value = val;
            if(text) text.textContent = label;
            if(icon && img) icon.src = img.src;

            // Changed 'open' to 'dropdown-visible'
            options.classList.remove('dropdown-visible'); 
            
            if (callback) callback();
        });
    });
}

function validateSubmissionForm() {
    const authorName = (document.getElementById('author-name-desktop')?.value || document.getElementById('author-name-mobile')?.value || '').trim();
    const description = (document.getElementById('description-desktop')?.value || document.getElementById('description-mobile')?.value || '').trim();
    const isReady = submittedLoadout && authorName !== '' && description !== '';
    
    document.querySelectorAll('#submit-loadout-btn-desktop, #submit-loadout-btn-mobile').forEach(btn => {
        btn.disabled = !isReady;
        if(isReady) btn.classList.remove('opacity-50', 'cursor-not-allowed');
        else btn.classList.add('opacity-50', 'cursor-not-allowed');
    });
}

// --- EVENT HANDLERS ---
document.addEventListener('DOMContentLoaded', () => {
    savedLoadouts = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY_LOADOUTS) || '[]');
    upvotedLoadouts = new Set(JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY_VOTES) || '[]'));

    fetchAndRenderLoadouts();
    renderSavedLoadouts();
    renderMyLoadouts();

    if (sharedLoadout) {
        showShareSplash(sharedLoadout);
    }

    // Loadouts + upload panel — opened by the filter-bar button (desktop) or the
    // sticky bottom bar (mobile)
    const closeMyBtn = document.getElementById('close-my-loadouts');
    const myBackdrop = document.getElementById('my-loadouts-backdrop');
    const myList     = document.getElementById('my-loadouts-list');
    document.querySelectorAll('#open-upload-loadout, #open-upload-mobile')
        .forEach(b => b.addEventListener('click', openMyLoadouts));
    if (closeMyBtn) closeMyBtn.addEventListener('click', closeMyLoadouts);
    if (myBackdrop) myBackdrop.addEventListener('click', closeMyLoadouts);
    // Dismiss the faction picker on any outside click
    window.addEventListener('click', (e) => {
        if (factionPickerEl && !e.target.closest('.faction-switch') && !factionPickerEl.contains(e.target)) closeFactionPicker();
    });

    if (myList) {
        myList.addEventListener('click', async (e) => {
            const fswitch = e.target.closest('.faction-switch');
            if (fswitch) { e.stopPropagation(); openFactionPicker(fswitch.dataset.id, fswitch); return; }

            const renameBtn = e.target.closest('.ld-rename');
            if (renameBtn) {
                const l = savedLoadouts.find(x => String(x.id) === String(renameBtn.dataset.id));
                if (l) {
                    const nn = await dhPrompt({ title: 'Rename Loadout', value: l.name, confirmText: 'Rename' });
                    if (nn) { l.name = nn; persistLoadouts(); }
                }
                return;
            }

            const delBtn = e.target.closest('.ld-delete');
            if (delBtn) {
                const ok = await dhConfirm({ title: 'Delete Loadout', message: 'Permanently delete this loadout?', confirmText: 'Delete', danger: true });
                if (ok) {
                    savedLoadouts = savedLoadouts
                        .filter(x => String(x.id) !== String(delBtn.dataset.id))
                        .map((l, i) => ({ ...l, order: i }));
                    persistLoadouts();
                }
                return;
            }

            // Clicking the row body selects that loadout for upload
            const row = e.target.closest('.loadout-item');
            if (row) selectUploadLoadout(row.dataset.id);
        });

        // Drag-and-drop reorder within the same faction (like the builder)
        let dragFrom = null, dragTo = null;
        myList.addEventListener('dragstart', (e) => {
            const row = e.target.closest('.loadout-item');
            if (!row) return;
            dragFrom = parseInt(row.dataset.index, 10);
            dragTo = null;
            row.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });
        myList.addEventListener('dragover', (e) => {
            const row = e.target.closest('.loadout-item');
            if (!row || dragFrom === null) return;
            e.preventDefault();
            const overIdx = parseInt(row.dataset.index, 10);
            const sameFaction = (savedLoadouts[dragFrom]?.faction || 'generic') === (savedLoadouts[overIdx]?.faction || 'generic');
            myList.querySelectorAll('.loadout-item').forEach(r => r.classList.remove('drop-target'));
            if (sameFaction && overIdx !== dragFrom) { dragTo = overIdx; row.classList.add('drop-target'); }
            else dragTo = null;
        });
        myList.addEventListener('drop', (e) => {
            e.preventDefault();
            if (dragFrom !== null && dragTo !== null) reorderLoadout(dragFrom, dragTo);
            dragFrom = dragTo = null;
        });
        myList.addEventListener('dragend', () => {
            myList.querySelectorAll('.loadout-item').forEach(r => r.classList.remove('dragging', 'drop-target'));
            dragFrom = dragTo = null;
        });
    }

    // Upload form (inside the panel; the loadout is picked from the list)
    uploadFactionSlider = setupSlider(document.getElementById('upload-faction'), (opt) => {
        uploadFaction = opt.dataset.faction;
        validateUpload();
    });
    ['upload-title', 'upload-author', 'upload-desc'].forEach(id =>
        document.getElementById(id)?.addEventListener('input', validateUpload)
    );
    document.getElementById('upload-desc')?.addEventListener('input', (e) => {
        document.getElementById('upload-desc-count').textContent = `${e.target.value.length}/200`;
    });
    document.getElementById('upload-submit-btn')?.addEventListener('click', submitUpload);

    // Pagination
    loadMoreBtn.addEventListener('click', () => {
        const activeOpt = factionTabsContainer.querySelector('.slider-option.active');
        const activeFaction = activeOpt ? activeOpt.dataset.value : 'bugs';
        factionOffsets[activeFaction]++;
        fetchAndRenderLoadouts(true);
    });

    // Filter Slider Logic
    const slider = document.getElementById('time-tabs');
    const highlight = slider.querySelector('.slider-highlight');
    const opts = slider.querySelectorAll('.slider-option');

    const moveSlider = (t, shouldFetch = true) => {
        const r = t.getBoundingClientRect();
        const pr = slider.getBoundingClientRect();
        
        // Ensure element is actually ready
        if (r.width === 0) return;
        
        highlight.style.width = `${r.width}px`;
        highlight.style.transform = `translateX(${r.left - pr.left - 2}px)`;
        highlight.style.opacity = "1";
        
        opts.forEach(o => o.classList.toggle('active', o === t));
        if (shouldFetch) fetchAndRenderLoadouts();
    };

    opts.forEach(o => o.addEventListener('click', () => moveSlider(o)));

    // REBOOT FIX: Initialize slider position on load correctly
    const initSlider = () => {
        const activeOpt = slider.querySelector('.slider-option.active');
        if (activeOpt) {
            const rect = activeOpt.getBoundingClientRect();
            // If the element hasn't been rendered yet (0 width), wait for next frame
            if (rect.width > 0) {
                moveSlider(activeOpt, false); 
            } else {
                requestAnimationFrame(initSlider);
            }
        }
    };
    initSlider();

    // Maintenance: reposition on resize
    window.addEventListener('resize', () => {
        const activeOpt = slider.querySelector('.slider-option.active');
        if (activeOpt) moveSlider(activeOpt, false);
    });

    // Icon Hover Tooltip (builder-style)
    document.addEventListener('mouseover', e => {
        const trigger = e.target.closest('.icon-tooltip-trigger');
        if (trigger) {
            iconTooltip.innerHTML = buildItemTooltip(trigger.dataset.type, trigger.dataset.name, trigger.src);
            iconTooltip.classList.add('visible');
        }
    });

    document.addEventListener('mousemove', e => {
        if (!iconTooltip.classList.contains('visible')) return;
        const pad = 16;
        const rect = iconTooltip.getBoundingClientRect();
        let x = e.clientX + pad, y = e.clientY + pad;
        if (x + rect.width > window.innerWidth)  x = e.clientX - rect.width - pad;
        if (y + rect.height > window.innerHeight) y = e.clientY - rect.height - pad;
        iconTooltip.style.left = `${Math.max(10, x)}px`;
        iconTooltip.style.top = `${Math.max(10, y)}px`;
    });

    document.addEventListener('mouseout', e => {
        if (e.target.closest('.icon-tooltip-trigger')) {
            iconTooltip.classList.remove('visible');
        }
    });

    // Faction switch — horizontal pill slider (mirrors the time switch)
    setupSlider(factionTabsContainer, () => fetchAndRenderLoadouts());

    // Search
    let searchTimeout;
    searchBar.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => fetchAndRenderLoadouts(), 300);
    });
    // In ITEM mode, Enter or comma commits the typed text as a match chip
    searchBar.addEventListener('keydown', (e) => {
        if (searchFilter.value !== 'item') return;
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            if (addItemChip(searchBar.value)) {
                searchBar.value = '';
                fetchAndRenderLoadouts();
            }
        }
    });
    const updateSearchPlaceholder = () => {
        const placeholders = {
            all: 'SEARCH DATABASE...',
            name: 'SEARCH BY LOADOUT NAME...',
            author: 'SEARCH BY AUTHOR...',
            item: 'TYPE AN ITEM + ENTER TO ADD (e.g. RECOILLESS)...'
        };
        searchBar.placeholder = placeholders[searchFilter.value] || placeholders.all;
    };
    updateSearchPlaceholder();
    searchFilter.addEventListener('change', () => {
        if (searchFilter.value !== 'item') itemFilters = []; // clear chips when leaving item mode
        updateSearchPlaceholder();
        renderItemChips();
        fetchAndRenderLoadouts();
    });
    // Remove a chip
    const itemChipsWrap = document.getElementById('item-chips');
    if (itemChipsWrap) {
        itemChipsWrap.addEventListener('click', (e) => {
            const btn = e.target.closest('.chip-remove');
            if (!btn) return;
            const idx = parseInt(btn.dataset.idx, 10);
            if (!Number.isNaN(idx)) {
                itemFilters.splice(idx, 1);
                renderItemChips();
                fetchAndRenderLoadouts();
            }
        });
    }

    // Global Interaction Handler
    document.addEventListener('click', async (e) => {
        const upvoteBtn = e.target.closest('.upvote-btn');
        const addBtn = e.target.closest('.add-to-loadouts-btn');
        const shareBtn = e.target.closest('.share-btn');

        if (upvoteBtn && !upvoteBtn.classList.contains('upvoted')) {
            const card = upvoteBtn.closest('[data-loadout-id]');
            const id = card.dataset.loadoutId;
            upvoteBtn.classList.add('upvoted', 'text-amber-500');
            const response = await fetch('handle_vote.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
            const result = await response.json();
            if (result.success) {
                upvotedLoadouts.add(id);
                localStorage.setItem(LOCAL_STORAGE_KEY_VOTES, JSON.stringify([...upvotedLoadouts]));
                card.querySelector('.upvote-count').textContent = result.new_count;
            }
        }

        if (addBtn) {
            const card = addBtn.closest('[data-loadout-id]');
            const id = card.dataset.loadoutId;
            const res = await fetch(`get_loadout_details.php?id=${id}`);
            const result = await res.json();
            if (result.success) {
                const fl = result.loadout;
                const newName = await dhPrompt({ title: 'Save Loadout', value: fl.loadout_name, confirmText: 'Save', placeholder: 'Loadout name' });
                if (newName) {
                    // Normalise empty slots ("NO PRIMARY", ...) to the builder's empty
                    // format so these builds load cleanly in the builder's manager.
                    const EMPTY_SLOT = /^\s*(no\s|none\s*$)/i;
                    const items = ['primary', 'secondary', 'grenade', 'stratagem_1', 'stratagem_2', 'stratagem_3', 'stratagem_4', 'armour', 'booster'].map(k => {
                        const n = String(fl[k] ?? '').trim();
                        if (!n || EMPTY_SLOT.test(n)) return { name: 'None', icon: 'super_earth.png' };
                        return { name: n, icon: itemIcons[n.toUpperCase()] ?? 'placeholder.png' };
                    });
                    const faction = String(fl.faction || '').toLowerCase();
                    const newId = `loadout-${Date.now()}`;
                    savedLoadouts.push({ id: newId, name: newName, faction: faction, factionIcon: factionIconFile(faction), items, order: savedLoadouts.length });
                    persistLoadouts();
                    openMyLoadouts();
                    flashLoadout(newId);
                    showToast('Saved to My Loadouts');
                }
            }
        }

        if (shareBtn) {
            const id = shareBtn.closest('[data-loadout-id]').dataset.loadoutId;
            const url = `${window.location.origin}${window.location.pathname}?shared_loadout_id=${id}`;
            const ok = await copyToClipboard(url);
            showToast(ok ? 'Share link copied to clipboard' : 'Could not copy link', !ok);
        }
    });

    const splashClose = document.getElementById('close-splash-btn');
    if(splashClose) splashClose.addEventListener('click', () => {
        shareSplashModal.classList.add('hidden');
        shareSplashOverlay.classList.add('hidden');
    });
});