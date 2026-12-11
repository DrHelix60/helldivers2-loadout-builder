<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — Super Destroyer &amp; Arsenal Unlocks</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <link rel="stylesheet" href="../styles/styles.css" />
  <style>
    body {
      background-color: #05070a;
      color: #e5e7eb;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
    }
    .tab-btn {
      border-bottom: 2px solid transparent;
      color: #9ca3af;
      transition: all 0.15s ease;
    }
    .tab-btn:hover { color: #f3f4f6; }
    .tab-btn.active {
      color: #eab308;
      border-bottom-color: #eab308;
    }
    .intel-card {
      background: linear-gradient(180deg, #0b0e14 0%, #07090d 100%);
      border: 1px solid #1f2937;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .intel-card:hover {
      border-color: rgba(234, 179, 8, 0.45);
    }
    .module-card {
      cursor: pointer;
      user-select: none;
    }
    .module-card.unlocked {
      border-color: rgba(16, 185, 129, 0.55);
      background: linear-gradient(180deg, rgba(6, 78, 59, 0.22) 0%, #07090d 100%);
    }
  </style>
</head>
<body class="min-h-screen flex flex-col">

  <!-- Top Navigation Bar -->
  <header class="w-full bg-black/95 border-b border-gray-800 sticky top-0 z-50">
    <div class="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
      <a href="../index.php" class="flex items-center gap-2.5 shrink-0">
        <img src="../common/icons/wiki/Helldiver_Icon.svg" class="w-6 h-6 object-contain" alt="HD2" onerror="this.style.display='none'">
        <span class="text-sm font-black uppercase tracking-widest text-yellow-400">Democracy Hub</span>
      </a>

      <nav class="hidden md:flex items-center gap-1 overflow-x-auto text-xs uppercase tracking-wider font-semibold">
        <a href="../index.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Home</a>
        <a href="../builder/builder.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Builder</a>
        <a href="../stats/stats.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Stats</a>
        <a href="../rankings/rankings.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Rankings</a>
        <a href="../enemies/enemies.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Enemies</a>
        <a href="../missions/missions.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Missions</a>
        <a href="../seaf/seaf.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">SEAF &amp; DSS</a>
        <a href="../ship/ship.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">Ship &amp; Unlocks</a>
        <a href="../mechanics/mechanics.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Mechanics</a>
        <a href="../superearth/superearth.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Super Earth</a>
        <a href="../corporations/corporations.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Corporations</a>
        <a href="../simulator/simulator.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Simulator</a>
        <a href="../featured/featured.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Featured</a>
        <a href="../theory/theory.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Theory</a>
        <a href="../war/war.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">War</a>
        <a href="../tools/tools.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Tools</a>
        <a href="../resources/resources.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Resources</a>
      </nav>
    </div>
  </header>

  <!-- Sub-header & Tab Bar -->
  <div class="bg-[#080b10] border-b border-gray-800/80">
    <div class="max-w-7xl mx-auto px-4 pt-5 pb-0">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
        <div>
          <p class="text-[10px] uppercase tracking-[0.25em] text-yellow-500 font-bold mb-1">
            Super Destroyer // Upgrades &amp; Warbond Catalog
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            Ship Modules &amp; Arsenal by Warbond
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Filter modules, weapons, stratagems, warbonds..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
        <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-tab="modules">
          <i class="fas fa-shuttle-space text-yellow-400"></i> Ship Modules &amp; Sample Calculator
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="warbonds">
          <i class="fas fa-gun text-sky-400"></i> Arsenal by Warbond &amp; Ship
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
    <!-- TAB 1: SHIP MODULES -->
    <section id="tab-modules" class="space-y-6">
      <!-- Calculator Summary Bar -->
      <div class="intel-card rounded-lg p-4 border-yellow-700/40">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div class="text-[10px] uppercase tracking-widest text-yellow-400 font-bold mb-1">
              Click any module card to mark it unlocked (saved automatically in your browser)
            </div>
            <div class="flex flex-wrap items-center gap-4 text-xs">
              <span>Unlocked: <strong id="calc-count" class="text-emerald-400 font-mono">0 / 30</strong></span>
              <span class="text-gray-600">|</span>
              <span class="text-gray-400">Remaining Needed:</span>
              <span class="px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 font-mono">
                <i class="fas fa-circle text-[8px] mr-1"></i>Common: <strong id="rem-common">3,830</strong>
              </span>
              <span class="px-2 py-0.5 rounded bg-orange-950/40 border border-orange-700/50 text-orange-300 font-mono">
                <i class="fas fa-square text-[8px] mr-1"></i>Rare: <strong id="rem-rare">2,920</strong>
              </span>
              <span class="px-2 py-0.5 rounded bg-purple-950/40 border border-purple-700/50 text-purple-300 font-mono">
                <i class="fas fa-gem text-[9px] mr-1"></i>Super: <strong id="rem-super">305</strong>
              </span>
              <span class="px-2 py-0.5 rounded bg-yellow-950/40 border border-yellow-700/50 text-yellow-300 font-mono">
                Req: <strong id="rem-req">335,000</strong>
              </span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button id="btn-priority" class="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider border border-amber-700/60 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40 transition-colors">
              <i class="fas fa-star mr-1"></i>Priority Only
            </button>
            <button id="btn-unlock-all" class="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider border border-emerald-700/60 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-900/40 transition-colors">
              Unlock All
            </button>
            <button id="btn-reset-all" class="px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wider border border-gray-700 bg-gray-900 text-gray-300 hover:bg-gray-800 transition-colors">
              Reset
            </button>
          </div>
        </div>
      </div>

      <div id="ship-sections-grid" class="space-y-6"></div>
    </section>

    <!-- TAB 2: ARSENAL BY WARBOND -->
    <section id="tab-warbonds" class="hidden space-y-5">
      <div class="intel-card rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-yellow-500 text-black" data-cat="all">All</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="stratagem">Stratagems</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="primary">Primary</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="secondary">Secondary</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="grenade">Grenades</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="armour">Armor Passives</button>
          <button class="cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700" data-cat="booster">Boosters</button>
        </div>

        <select id="warbond-select" class="bg-black border border-gray-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500">
          <option value="all">All Warbonds &amp; Ship Unlocks</option>
        </select>
      </div>

      <div id="warbonds-container" class="space-y-6">
        <div class="text-xs text-gray-400">Loading arsenal catalog from builder data...</div>
      </div>
    </section>
  </main>

  <script src="ship_data.js"></script>
  <script>
    (() => {
      const D = window.SHIP_DATA;
      const STORAGE_KEY = 'hd2_ship_modules_v1';
      let activeTab = 'modules';
      let query = '';
      let priorityOnly = false;
      let activeCat = 'all';
      let selectedWarbond = 'all';
      let unlocked = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
      let arsenalItems = [];

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matchQ = (...fields) => !query || fields.some(f => String(f || '').toLowerCase().includes(query));
      const fmt = (n) => Number(n || 0).toLocaleString('en-US');

      function saveUnlocked() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...unlocked]));
      }

      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.tab;
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          ['modules', 'warbonds'].forEach(t => document.getElementById('tab-' + t).classList.toggle('hidden', t !== activeTab));
        });
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        renderModules();
        renderArsenal();
      });

      document.getElementById('btn-priority').addEventListener('click', (e) => {
        priorityOnly = !priorityOnly;
        e.currentTarget.classList.toggle('ring-2', priorityOnly);
        e.currentTarget.classList.toggle('ring-amber-400', priorityOnly);
        renderModules();
      });

      document.getElementById('btn-unlock-all').addEventListener('click', () => {
        D.sections.forEach(s => s.modules.forEach(m => unlocked.add(m.id)));
        saveUnlocked();
        renderModules();
      });

      document.getElementById('btn-reset-all').addEventListener('click', () => {
        unlocked.clear();
        saveUnlocked();
        renderModules();
      });

      function renderModules() {
        let remC = 0, remR = 0, remS = 0, remReq = 0, count = 0;
        D.sections.forEach(sec => sec.modules.forEach(m => {
          if (unlocked.has(m.id)) {
            count++;
          } else {
            remC += m.common;
            remR += m.rare;
            remS += m.super;
            remReq += m.req;
          }
        }));

        document.getElementById('calc-count').textContent = `${count} / ${D.totals.count}`;
        document.getElementById('rem-common').textContent = fmt(remC);
        document.getElementById('rem-rare').textContent = fmt(remR);
        document.getElementById('rem-super').textContent = fmt(remS);
        document.getElementById('rem-req').textContent = fmt(remReq);

        document.getElementById('ship-sections-grid').innerHTML = D.sections.map(sec => {
          const mods = sec.modules.filter(m =>
            (!priorityOnly || m.priority) &&
            matchQ(sec.name, m.name, m.effect)
          );
          if (!mods.length) return '';

          return `
            <div class="space-y-3">
              <div class="border-b border-gray-800 pb-2 flex items-center justify-between">
                <h2 class="text-sm font-black uppercase tracking-widest ${sec.color}">
                  <i class="fas ${sec.icon} mr-2"></i>${esc(sec.name)}
                </h2>
                <span class="text-[11px] font-mono text-gray-400">
                  ${sec.modules.filter(m => unlocked.has(m.id)).length} / ${sec.modules.length} Unlocked
                </span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                ${mods.map(m => {
                  const isUnl = unlocked.has(m.id);
                  return `
                    <article class="intel-card module-card ${isUnl ? 'unlocked' : ''} rounded-lg p-3.5 flex flex-col gap-2" data-mod-id="${m.id}">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-black border border-gray-700 text-gray-300">LVL ${m.level}</span>
                        <div class="flex items-center gap-1.5">
                          ${m.priority ? '<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-700/50 text-amber-300">Priority</span>' : ''}
                          <i class="fas ${isUnl ? 'fa-check-circle text-emerald-400' : 'fa-circle text-gray-700'} text-xs"></i>
                        </div>
                      </div>
                      <h3 class="text-xs font-black text-white uppercase leading-snug">${esc(m.name)}</h3>
                      <p class="text-[11px] text-gray-300 leading-relaxed flex-1">${esc(m.effect)}</p>
                      <div class="pt-2 border-t border-gray-800/80 flex flex-wrap gap-1.5 text-[10px] font-mono">
                        <span class="text-emerald-400">${m.common}C</span>
                        <span class="text-orange-400">${m.rare}R</span>
                        <span class="text-purple-400">${m.super}S</span>
                        ${m.req ? `<span class="text-yellow-400">${fmt(m.req)} Req</span>` : ''}
                      </div>
                    </article>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('');

        document.querySelectorAll('.module-card').forEach(card => {
          card.addEventListener('click', () => {
            const id = card.dataset.modId;
            if (unlocked.has(id)) unlocked.delete(id);
            else unlocked.add(id);
            saveUnlocked();
            renderModules();
          });
        });
      }

      document.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeCat = btn.dataset.cat;
          document.querySelectorAll('.cat-btn').forEach(b => {
            const active = b === btn;
            b.className = active
              ? 'cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-yellow-500 text-black'
              : 'cat-btn px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider bg-gray-900 text-gray-300 border border-gray-700';
          });
          renderArsenal();
        });
      });

      document.getElementById('warbond-select').addEventListener('change', (e) => {
        selectedWarbond = e.target.value;
        renderArsenal();
      });

      const typeLabels = {
        stratagem: 'Stratagem',
        primary: 'Primary',
        secondary: 'Secondary',
        grenade: 'Throwable',
        armour: 'Armor Passive',
        booster: 'Booster'
      };

      const typeColors = {
        stratagem: 'text-red-300 border-red-800/50 bg-red-950/30',
        primary: 'text-sky-300 border-sky-800/50 bg-sky-950/30',
        secondary: 'text-cyan-300 border-cyan-800/50 bg-cyan-950/30',
        grenade: 'text-amber-300 border-amber-800/50 bg-amber-950/30',
        armour: 'text-emerald-300 border-emerald-800/50 bg-emerald-950/30',
        booster: 'text-purple-300 border-purple-800/50 bg-purple-950/30'
      };

      const MANUFACTURERS = {
        'EXO-45 PATRIOT EXOSUIT': 'Morgunson Arsenal',
        'EAT-17 EXPENDABLE ANTI-TANK': 'Morgunson Arsenal',
        'SG-225 BREAKER': 'Morgunson Arsenal',
        'SG-225IE BREAKER INCENDIARY': 'Morgunson Arsenal',
        'SG-225SP BREAKER SPRAY&PRAY': 'Morgunson Arsenal',
        'P-11 STIM PISTOL': 'Permacura Biopharma',
        'M-102 GUNNER FRV': 'Admiral Defense',
        'TD-110 MAELSTROM': 'Admiral Defense (X-UDE)',
        'STA-52 ASSAULT RIFLE': 'Ståhl Arms',
        'PLAS-39 ACCELERATOR RIFLE': 'Ståhl Arms',
        'STA-11 SMG': 'Ståhl Arms',
        'STA-X3 W.A.S.P. LAUNCHER': 'Ståhl Arms',
        'MA5C ASSAULT RIFLE': 'Martian Armory',
        'M7S SMG': 'Martian Armory',
        'M90A SHOTGUN': 'Martian Armory',
        'M6C/SOCOM PISTOL': 'Martian Armory',
        'R/40-K HOT-SHOT': 'ST Construction',
        'P/40-K BOLT PISTOL': 'ST Construction',
        '40-K MELTAGUN': 'ST Construction',
        'G/40-K MELTA MINE': 'ST Construction'
      };

      function getWarbondName(it) {
        const wb = (it.warbond || '').trim();
        if (!wb || wb === '-') {
          if (it.campaign && it.campaign !== '-') return it.campaign;
          return 'Base Game / Ship Requisition';
        }
        return wb;
      }

      function renderArsenal() {
        const container = document.getElementById('warbonds-container');
        if (!arsenalItems.length) return;

        const filtered = arsenalItems.filter(it => {
          const wbName = getWarbondName(it);
          if (activeCat !== 'all' && it.type !== activeCat) return false;
          if (selectedWarbond !== 'all' && wbName !== selectedWarbond) return false;
          return matchQ(it.item, it.description, wbName, typeLabels[it.type]);
        });

        const groups = new Map();
        filtered.forEach(it => {
          const wb = getWarbondName(it);
          if (!groups.has(wb)) groups.set(wb, []);
          groups.get(wb).push(it);
        });

        const sortedKeys = [...groups.keys()].sort((a, b) => {
          if (a === 'Base Game / Ship Requisition') return -1;
          if (b === 'Base Game / Ship Requisition') return 1;
          if (a === 'Superstore') return 1;
          if (b === 'Superstore') return -1;
          return a.localeCompare(b);
        });

        if (!sortedKeys.length) {
          container.innerHTML = '<div class="text-xs text-gray-400">No items match the current filters.</div>';
          return;
        }

        container.innerHTML = sortedKeys.map(wb => {
          const items = groups.get(wb);
          return `
            <div class="space-y-3">
              <div class="border-b border-gray-800 pb-2 flex items-center justify-between">
                <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400">
                  <i class="fas fa-award mr-2"></i>${esc(wb)}
                </h2>
                <span class="text-[11px] font-mono text-gray-400">${items.length} items</span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                ${items.map(it => `
                  <article class="intel-card rounded-lg p-3.5 flex items-start gap-3">
                    <div class="w-11 h-11 rounded bg-black border border-gray-800 p-1.5 shrink-0 flex items-center justify-center">
                      <img src="../common/icons/${esc(it.icon)}" class="w-full h-full object-contain" alt="" onerror="this.style.display='none'">
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2 mb-1">
                        <span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${typeColors[it.type] || 'text-gray-300 border-gray-700'}">
                          ${esc(typeLabels[it.type] || it.type)}
                        </span>
                        ${MANUFACTURERS[String(it.item || '').toUpperCase()] ? `<span class="text-[9px] font-bold text-amber-300/90 truncate"><i class="fas fa-industry mr-1"></i>${esc(MANUFACTURERS[String(it.item || '').toUpperCase()])}</span>` : ''}
                      </div>
                      <h3 class="text-xs font-black text-white uppercase leading-snug mb-1">${esc(it.item)}</h3>
                      ${it.description ? `<p class="text-[11px] text-gray-400 leading-relaxed line-clamp-3">${esc(it.description)}</p>` : ''}
                    </div>
                  </article>
                `).join('')}
              </div>
            </div>
          `;
        }).join('');
      }

      fetch('../builder/data/bugs.json')
        .then(r => r.json())
        .then(data => {
          arsenalItems = (data.loadout_items || []).filter(it => it.item && !String(it.item).startsWith('NO '));
          const wbNames = [...new Set(arsenalItems.map(getWarbondName))].sort((a, b) => {
            if (a === 'Base Game / Ship Requisition') return -1;
            if (b === 'Base Game / Ship Requisition') return 1;
            return a.localeCompare(b);
          });
          const sel = document.getElementById('warbond-select');
          wbNames.forEach(wb => {
            const opt = document.createElement('option');
            opt.value = wb;
            opt.textContent = wb;
            sel.appendChild(opt);
          });
          renderArsenal();
        })
        .catch(() => {
          document.getElementById('warbonds-container').innerHTML =
            '<div class="text-xs text-red-400">Could not load ../builder/data/bugs.json.</div>';
        });

      renderModules();
    })();
  </script>
</body>
</html>
