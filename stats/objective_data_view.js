/**
 * OBJECTIVE DATA VIEW
 * Demolition thresholds, structural health, and armour values.
 */

const LOADING_HTML = `
    <div class="flex flex-col justify-center items-center p-12 h-full col-span-full">
        <i class="fas fa-bomb fa-spin text-amber-500 mb-4 text-3xl"></i>
        <p class="font-mono text-[10px] text-amber-500 tracking-[0.3em] animate-pulse uppercase">Syncing Demolition Protocols...</p>
    </div>`;

// --- STYLE INJECTION (once per page load) ---

function injectStyles() {
    if (document.getElementById('objective-view-styles')) return;
    const style = document.createElement('style');
    style.id = 'objective-view-styles';
    style.textContent = `
        /* Inter base font for all objective view text */
        #objective-view, #objective-view th, #objective-view td,
        #objective-data-container, #objective-data-container th,
        #objective-data-container td { font-family: 'Inter', sans-serif; }

        #demo-scroll::-webkit-scrollbar,
        #struct-scroll::-webkit-scrollbar { width: 4px; }
        #demo-scroll::-webkit-scrollbar-track,
        #struct-scroll::-webkit-scrollbar-track { background: rgba(0,0,0,0.3); }
        #demo-scroll::-webkit-scrollbar-thumb,
        #struct-scroll::-webkit-scrollbar-thumb { background: var(--color-amber); border-radius: 0; }
        .obj-cell { padding: 0 12px !important; }
        .obj-row td { height: 48px; }
    `;
    document.head.appendChild(style);
}

// --- STATIC DATA ---

const FACTION_META = {
    Bugs:       { name: 'Terminids', icon: 'bugs.png',      color: 'text-emerald-500' },
    Bots:       { name: 'Automaton', icon: 'bots.png',      color: 'text-red-500'     },
    Squids:     { name: 'Illuminate', icon: 'squids.png',   color: 'text-blue-400'    },
    Neutral:    { name: 'Neutral',   icon: 'default.png',   color: 'text-gray-400'    },
    Stratagems: { name: 'Stratagems', icon: 'stratagem.png', color: 'text-amber-500'  }
};

const OBJECTIVE_INTELLIGENCE = [
    { name: 'Crate',                          faction: 'Neutral',    demo: 20,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Defense Gate',                   faction: 'Neutral',    demo: 40,   hp: '8000', av: '4', dura: '100%' },
    { name: 'Defense Generator',              faction: 'Neutral',    demo: 40,   hp: '5000', av: '2', dura: '0%'   },
    { name: 'Research Facility',              faction: 'Neutral',    demo: 40,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Propaganda Tower',               faction: 'Neutral',    demo: 20,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Bug Hole Inner',                 faction: 'Bugs',       demo: 20,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Bug Hole Outer',                 faction: 'Bugs',       demo: 40,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Spore Tower',                    faction: 'Bugs',       demo: 60,   hp: '2500', av: '2', dura: '100%' },
    { name: 'Nest Eggs',                      faction: 'Bugs',       demo: 20,   hp: '100',  av: '1', dura: '0%'   },
    { name: 'Shrieker Nest',                  faction: 'Bugs',       demo: 60,   hp: '2500', av: '2', dura: '100%' },
    { name: 'Fabricator Vent',                faction: 'Bots',       demo: 20,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Fabricator Outer',               faction: 'Bots',       demo: 40,   hp: '1500', av: '5', dura: '100%' },
    { name: 'Parked Dropship / Air Base',     faction: 'Bots',       demo: 60,   hp: '500',  av: '4', dura: '100%' },
    { name: 'Orbital Cannon',                 faction: 'Bots',       demo: 60,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Detector Tower',                 faction: 'Bots',       demo: 50,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Signal Jammer',                  faction: 'Bots',       demo: 50,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Gunship Fab',                    faction: 'Bots',       demo: 60,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Bio-Processor',                  faction: 'Bots',       demo: 40,   hp: '4000', av: '0', dura: '0%'   },
    { name: 'HMG Emplacement (Bot)',          faction: 'Bots',       demo: '-',  hp: '500',  av: '3', dura: '100%' },
    { name: 'Chaingun Emplacement',           faction: 'Bots',       demo: '-',  hp: '300',  av: '2', dura: '100%' },
    { name: 'Warp Ship Inner',                faction: 'Squids',     demo: 20,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Warp Ship Outer',                faction: 'Squids',     demo: 50,   hp: '2000', av: '20',dura: '-'    },
    { name: 'Warp Ship Shield',               faction: 'Squids',     demo: 50,   hp: '2500', av: '-', dura: '0%'   },
    { name: 'Cognitive Disrupter PSU',        faction: 'Squids',     demo: 30,   hp: '1800', av: '1', dura: '0%'   },
    { name: 'Illuminate Tesla Tower',         faction: 'Squids',     demo: 30,   hp: '-',    av: '-', dura: '-'    },
    { name: 'Stratagem Sentry',               faction: 'Stratagems', demo: 40,   hp: '300',  av: '2', dura: '80%'  },
    { name: 'Main (Sentry)',                  faction: 'Stratagems', demo: '-',  hp: '300',  av: '2', dura: '80%'  },
    { name: 'Tesla Tower',                    faction: 'Stratagems', demo: 40,   hp: '900',  av: '1', dura: '80%'  },
    { name: 'Main (Tesla)',                   faction: 'Stratagems', demo: '-',  hp: '900',  av: '1', dura: '80%'  },
    { name: 'HMG Emplacement',                faction: 'Stratagems', demo: 40,   hp: '1000', av: '2', dura: '0%'   },
    { name: 'Main (HMG)',                     faction: 'Stratagems', demo: '-',  hp: '1000', av: '2', dura: '0%'   },
    { name: 'AT Emplacement',                 faction: 'Stratagems', demo: 40,   hp: '300',  av: '2', dura: '80%'  },
    { name: 'Main (AT)',                      faction: 'Stratagems', demo: '-',  hp: '300',  av: '2', dura: '80%'  },
    { name: 'Ballistic Shield',               faction: 'Stratagems', demo: '-',  hp: '600',  av: '3', dura: '70%'  },
    { name: 'Shield Backpack',                faction: 'Stratagems', demo: '-',  hp: '1500', av: '0', dura: '0%'   },
    { name: 'Directional Shield',             faction: 'Stratagems', demo: '-',  hp: '1000', av: '0', dura: '0%'   },
    { name: 'Orbital Shield',                 faction: 'Stratagems', demo: '-',  hp: '4000', av: '-', dura: '-'    },
    { name: 'Shield Generator Relay',         faction: 'Stratagems', demo: 30,   hp: '450',  av: '1', dura: '0%'   },
    { name: 'Main (Relay)',                   faction: 'Stratagems', demo: '-',  hp: '450',  av: '1', dura: '0%'   }
];

// --- RENDERING ---

function renderBriefing() {
    return `
        <div class="terminal-card !bg-[var(--color-surface)] border-amber-500/20 shadow-xl !py-1 !px-4">
            <div class="flex items-center gap-3 flex-wrap">
                <i class="fas fa-info-circle text-amber-500 text-[10px]"></i>
                <h3 class="text-amber-500 uppercase tracking-widest text-[10px] font-black">Demolition Information</h3>
                <span class="text-gray-700 text-[10px] font-mono">//</span>
                <p class="text-[10px] text-gray-400 uppercase tracking-tight font-bold">
                    Force ≥ Req. Force = Instant Destruction. &nbsp;|&nbsp; Force &lt; Req. Force → AP must ≥ AV to deal damage.
                </p>
            </div>
        </div>`;
}

function renderDemolitionTable(items) {
    return `
        <div class="terminal-card !bg-[var(--color-surface)] !p-0 overflow-hidden border-gray-800 shadow-xl flex flex-col h-full">
            <div class="bg-gray-950 p-2 border-b border-gray-800">
                <h3 class="text-amber-500 uppercase tracking-widest text-[9px] font-black">Item Force Matrix</h3>
            </div>
            <div class="overflow-y-auto custom-scroll flex-grow h-[750px]" id="demo-scroll">
                <table class="ministry-table w-full" id="demolition-main-table">
                    <thead class="sticky top-0 z-30 bg-black/95 backdrop-blur-md border-b border-gray-800">
                        <tr>
                            <th class="w-16 !py-2"></th>
                            <th class="text-left cursor-pointer hover:text-white demo-sort-trigger select-none text-xs !py-2" data-sort="name">
                                Item <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center cursor-pointer hover:text-white demo-sort-trigger select-none text-xs !py-2" data-sort="force">
                                Force <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center cursor-pointer hover:text-white demo-sort-trigger select-none text-xs !py-2" data-sort="ap">
                                AP <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-900">
                        ${items.map(item => `
                            <tr class="obj-row group hover:bg-white/5 transition-colors"
                                data-name="${item.item.toLowerCase()}"
                                data-force="${item.demolition_force}"
                                data-ap="${item.ap_value}">
                                <td class="obj-cell text-center">
                                    <div class="w-12 h-12 mx-auto flex items-center justify-center overflow-hidden">
                                        <img src="../common/icons/${item.icon}"
                                             class="h-10 w-10 object-contain group-hover:scale-110 transition-transform"
                                             onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                                        <div class="hidden items-center justify-center w-full h-full text-gray-800"><i class="fas fa-microchip text-xl"></i></div>
                                    </div>
                                </td>
                                <td class="obj-cell whitespace-normal">
                                    <span class="font-bold text-sm uppercase text-white block leading-tight">${item.item}</span>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-base font-black text-amber-500">${item.demolition_force}</span>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-base font-black text-gray-400">${item.ap_value}</span>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;
}

function renderObjectiveStatsTable() {
    return `
        <div class="terminal-card !bg-[var(--color-surface)] !p-0 overflow-hidden border-gray-800 shadow-xl flex flex-col h-full">
            <div class="bg-gray-950 p-2 border-b border-gray-800">
                <h3 class="text-blue-400 uppercase tracking-widest text-[9px] font-black">Structural Intelligence Matrix</h3>
            </div>
            <div class="overflow-y-auto custom-scroll flex-grow h-[750px]" id="struct-scroll">
                <table class="ministry-table w-full" id="objective-main-table">
                    <thead class="sticky top-0 z-10 bg-black/95 backdrop-blur-md border-b border-gray-800">
                        <tr>
                            <th class="text-left px-4 py-2 cursor-pointer hover:text-white obj-sort-trigger select-none text-xs" data-sort="name">
                                Structure <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center py-2 text-xs">Faction</th>
                            <th class="text-center py-2 cursor-pointer hover:text-white obj-sort-trigger select-none text-xs" data-sort="demo">
                                Req. Force <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center py-2 cursor-pointer hover:text-white obj-sort-trigger select-none text-xs" data-sort="av">
                                AV <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center py-2 cursor-pointer hover:text-white obj-sort-trigger select-none text-xs" data-sort="hp">
                                Health <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                            <th class="text-center py-2 cursor-pointer hover:text-white obj-sort-trigger select-none text-xs" data-sort="dura">
                                Dura. <i class="fas fa-sort ml-1 opacity-30"></i>
                            </th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-900">
                        ${OBJECTIVE_INTELLIGENCE.map(obj => {
                            const meta = FACTION_META[obj.faction] || FACTION_META.Neutral;
                            return `
                            <tr class="obj-row hover:bg-white/5 transition-colors group"
                                data-name="${obj.name.toLowerCase()}"
                                data-faction="${obj.faction.toLowerCase()}"
                                data-demo="${parseFloat(obj.demo) || 0}"
                                data-av="${parseFloat(obj.av) || 0}"
                                data-hp="${parseFloat(obj.hp) || 0}"
                                data-dura="${parseFloat(obj.dura) || 0}">
                                <td class="obj-cell font-bold text-sm uppercase text-gray-300 whitespace-normal leading-tight">
                                    ${obj.name}
                                </td>
                                <td class="obj-cell text-center">
                                    <div class="flex flex-col items-center gap-0.5">
                                        <img src="../common/icons/${meta.icon}"
                                             class="h-5 w-5 object-contain opacity-60 group-hover:opacity-100 transition-opacity"
                                             onerror="this.style.display='none'">
                                        <span class="text-[8px] font-black uppercase tracking-widest ${meta.color}">${meta.name}</span>
                                    </div>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-base font-black text-amber-500">${obj.demo}</span>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-base font-black text-gray-400">${obj.av}</span>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-base font-black text-white">${obj.hp}</span>
                                </td>
                                <td class="obj-cell text-center">
                                    <span class="font-mono text-sm font-bold text-gray-500">${obj.dura}</span>
                                </td>
                            </tr>`;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        </div>`;
}

// --- SORTING ENGINE ---

function attachSortListeners(tableId, triggerClass) {
    const table = document.getElementById(tableId);
    if (!table) return;
    const triggers = table.querySelectorAll(`.${triggerClass}`);

    triggers.forEach(th => {
        th.addEventListener('click', () => {
            const sortKey      = th.dataset.sort;
            const currentOrder = th.dataset.order === 'asc' ? 'desc' : 'asc';
            th.dataset.order   = currentOrder;

            triggers.forEach(other => {
                if (other !== th) {
                    other.dataset.order = '';
                    const icon = other.querySelector('i');
                    if (icon) icon.className = 'fas fa-sort ml-1 opacity-30';
                }
            });

            const icon = th.querySelector('i');
            if (icon) icon.className = `fas fa-sort-${currentOrder === 'asc' ? 'up' : 'down'} ml-1 text-white opacity-100`;

            const tbody = table.querySelector('tbody');
            const rows  = Array.from(tbody.querySelectorAll('tr'));
            const stringKeys = ['name', 'faction'];

            rows.sort((a, b) => {
                const valA = stringKeys.includes(sortKey) ? (a.dataset[sortKey] || '') : (parseFloat(a.dataset[sortKey]) || 0);
                const valB = stringKeys.includes(sortKey) ? (b.dataset[sortKey] || '') : (parseFloat(b.dataset[sortKey]) || 0);
                return currentOrder === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
            });

            rows.forEach(row => tbody.appendChild(row));
        });
    });
}

// --- MOBILE TOGGLE ---

function initMobileToggle() {
    const slider    = document.getElementById('obj-mobile-slider');
    if (!slider) return;
    const highlight = slider.querySelector('.slider-highlight');
    const options   = slider.querySelectorAll('.slider-option');
    const itemsWrap = document.getElementById('items-matrix-wrapper');
    const structWrap = document.getElementById('struct-matrix-wrapper');

    options.forEach(opt => {
        opt.addEventListener('click', () => {
            options.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');

            const isStruct = opt.dataset.target === 'struct';
            highlight.style.transform = `translateX(${isStruct ? '100' : '0'}%)`;
            itemsWrap.classList.toggle('hidden', isStruct);
            structWrap.classList.toggle('hidden', !isStruct);
        });
    });
}

// --- MAIN LOAD ---

export async function load() {
    const container = document.getElementById('objective-data-container');
    if (!container) return;

    injectStyles();

    // Override the default 2-col grid — this view manages its own layout
    container.className = 'relative';
    container.innerHTML = LOADING_HTML;

    try {
        const response       = await fetch('fetch_stats.php?action=demolition_stats');
        const demolitionItems = await response.json();
        if (demolitionItems.error) throw new Error(demolitionItems.error);

        container.innerHTML = `
            <div class="space-y-4">
                ${renderBriefing()}

                <!-- Mobile Toggle -->
                <div class="flex justify-center lg:hidden">
                    <div class="slider-container !bg-black/60 !border-gray-800" id="obj-mobile-slider">
                        <div class="slider-highlight !bg-amber-500" style="width: 50%;"></div>
                        <div class="slider-option active !text-[10px] !px-8 !py-2 flex-shrink-0" data-target="items">Items</div>
                        <div class="slider-option !text-[10px] !px-8 !py-2 flex-shrink-0" data-target="struct">Structures</div>
                    </div>
                </div>

                <div class="grid grid-cols-10 gap-4">
                    <div id="items-matrix-wrapper" class="col-span-10 lg:col-span-3 block">
                        ${renderDemolitionTable(demolitionItems)}
                    </div>
                    <div id="struct-matrix-wrapper" class="col-span-10 lg:col-span-7 hidden lg:block">
                        ${renderObjectiveStatsTable()}
                    </div>
                </div>
            </div>`;

        initMobileToggle();
        attachSortListeners('demolition-main-table', 'demo-sort-trigger');
        attachSortListeners('objective-main-table',  'obj-sort-trigger');

    } catch (error) {
        console.error('Objective data error:', error);
        container.innerHTML = `
            <div class="p-12 text-center">
                <i class="fas fa-triangle-exclamation text-red-500 text-2xl mb-4"></i>
                <p class="text-red-400 font-mono text-xs uppercase tracking-widest">Telemetry Offline: ${error.message}</p>
            </div>`;
    }
}