<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — Missions &amp; Planetary Intel</title>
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
    .faction-pill {
      border: 1px solid #1f2937;
      background: #0a0d12;
      color: #9ca3af;
      transition: all 0.15s ease;
    }
    .faction-pill:hover { border-color: #4b5563; color: #ffffff; }
    .faction-pill.active {
      border-color: #eab308;
      background: rgba(234, 179, 8, 0.12);
      color: #facc15;
    }
    .intel-card {
      background: linear-gradient(180deg, #0b0e14 0%, #07090d 100%);
      border: 1px solid #1f2937;
      transition: border-color 0.15s ease, transform 0.15s ease;
    }
    .intel-card:hover {
      border-color: rgba(234, 179, 8, 0.45);
      transform: translateY(-1px);
    }
    .svg-icon-tint {
      filter: drop-shadow(0 0 6px rgba(234, 179, 8, 0.25));
    }
    .icon-invert {
      filter: invert(1) drop-shadow(0 0 6px rgba(234, 179, 8, 0.25));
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
        <a href="../missions/missions.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">Missions</a>
        <a href="../seaf/seaf.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">SEAF &amp; DSS</a>
        <a href="../ship/ship.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Ship &amp; Unlocks</a>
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
          <p class="text-[10px] uppercase tracking-[0.25em] text-yellow-500/80 font-bold mb-1">
            Super Earth Tactical Command // Mission Planning Database
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            Missions, Planets &amp; Planetary Intel
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Filter missions, objectives, biomes, POIs..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
        <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-tab="missions">
          <i class="fas fa-crosshairs"></i> Missions by Faction
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="side">
          <i class="fas fa-bullseye"></i> Side Objectives &amp; SEAF
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="planets">
          <i class="fas fa-globe"></i> Planets &amp; Conditions
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="pois">
          <i class="fas fa-gem"></i> POIs, Pickups &amp; Samples
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="commando">
          <i class="fas fa-user-secret text-emerald-400"></i> Commando Ops
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="hive">
          <i class="fas fa-biohazard text-amber-400"></i> Hive Worlds
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="city">
          <i class="fas fa-city text-sky-400"></i> City Ops
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
    <!-- TAB 1: MISSIONS -->
    <section id="tab-missions" class="space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div id="faction-pills" class="flex flex-wrap items-center gap-2"></div>
        <div id="type-pills" class="flex flex-wrap items-center gap-1.5"></div>
      </div>
      <div id="missions-count" class="text-[11px] font-mono text-gray-400"></div>
      <div id="missions-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"></div>
    </section>

    <!-- TAB 2: SIDE OBJECTIVES & SEAF -->
    <section id="tab-side" class="hidden space-y-8">
      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-satellite-dish mr-2"></i>SEAF Artillery — Firing Order &amp; Shell Guide
        </h2>
        <p class="text-xs text-gray-300 mb-4 leading-relaxed">
          Load <strong>5 shells</strong> in the exact order you want to fire them. Grants 5 stratagem uses (14s base cooldown), has <strong>Demolition Force 50</strong>, and works even under <strong>Stratagem Jammers</strong>, <strong>Ion Storms</strong>, and after the <strong>mission timer expires</strong>.
        </p>
        <div id="seaf-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-2 mb-4">
          <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400">
            <i class="fas fa-list-check mr-2"></i>Tactical / Optional Objectives
          </h2>
          <div id="side-faction-pills" class="flex flex-wrap items-center gap-1.5"></div>
        </div>
        <div id="side-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
    </section>

    <!-- TAB 3: PLANETS & CONDITIONS -->
    <section id="tab-planets" class="hidden space-y-8">
      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-cloud-bolt mr-2"></i>12 Environmental Conditions
        </h2>
        <div id="conditions-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-mountain-sun mr-2"></i>Planetary Biomes &amp; Tactical Notes
        </h2>
        <div id="biomes-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-triangle-exclamation mr-2"></i>Operation Modifiers (Hard Diff 5+ / Impossible Diff 8+)
        </h2>
        <div id="modifiers-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
    </section>

    <!-- TAB 4: POIS & HIGH-VALUE -->
    <section id="tab-pois" class="hidden space-y-8">
      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-biohazard mr-2"></i>High-Value Pickups &amp; Mutant Larva
        </h2>
        <div id="hvp-grid" class="grid grid-cols-1 md:grid-cols-3 gap-5"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-box-open mr-2"></i>Minor Places of Interest (mPOIs) &amp; Loot Access
        </h2>
        <div id="pois-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-flask mr-2"></i>Wild Sample Availability by Difficulty
        </h2>
        <div class="overflow-x-auto border border-gray-800 rounded-lg bg-[#0b0e14]">
          <table class="w-full text-left text-xs">
            <thead class="bg-black/80 text-gray-400 uppercase tracking-wider border-b border-gray-800">
              <tr>
                <th class="px-4 py-3">Difficulty</th>
                <th class="px-4 py-3 text-emerald-400">Common Samples</th>
                <th class="px-4 py-3 text-amber-400">Rare Samples</th>
                <th class="px-4 py-3 text-fuchsia-400">Super Samples</th>
              </tr>
            </thead>
            <tbody id="samples-tbody" class="divide-y divide-gray-800/70"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- TAB 5: COMMANDO OPS -->
    <section id="tab-commando" class="hidden space-y-8">
      <div class="intel-card rounded-lg p-5 border-emerald-800/60">
        <div class="flex items-center gap-3 mb-2">
          <img src="../common/icons/wiki/Commando_Operation_Icon.svg" class="w-8 h-8 object-contain svg-icon-tint" alt="">
          <h2 class="text-lg font-black uppercase tracking-tight text-emerald-400">Commando Operations (Automaton Stealth)</h2>
        </div>
        <p id="commando-summary" class="text-xs text-gray-300 leading-relaxed"></p>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Core Mechanics &amp; Reinforcement Pods</h3>
        <div id="commando-rules-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Exclusive Commando Missions</h3>
        <div id="commando-missions-grid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>
    </section>

    <!-- TAB 6: HIVE WORLDS -->
    <section id="tab-hive" class="hidden space-y-8">
      <div class="intel-card rounded-lg p-5 border-amber-700/60">
        <div class="flex items-center gap-3 mb-2">
          <img src="../common/icons/wiki/Terminid_Icon.svg" class="w-8 h-8 object-contain svg-icon-tint" alt="">
          <h2 class="text-lg font-black uppercase tracking-tight text-amber-400">Hive Worlds &amp; Subterranean Caves</h2>
        </div>
        <p id="hive-summary" class="text-xs text-gray-300 leading-relaxed"></p>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Hive World Variants</h3>
        <div id="hive-variants-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Cave Rules, Gloom Modifiers &amp; Hazards</h3>
        <div id="hive-rules-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Exclusive Missions &amp; Side Objectives</h3>
        <div id="hive-exclusives-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></div>
      </div>
    </section>

    <!-- TAB 7: CITY OPS -->
    <section id="tab-city" class="hidden space-y-8">
      <div class="intel-card rounded-lg p-5 border-sky-800/60">
        <div class="flex items-center gap-3 mb-2">
          <img src="../common/icons/wiki/City_Operation_Icon.svg" class="w-8 h-8 object-contain svg-icon-tint" alt="">
          <h2 class="text-lg font-black uppercase tracking-tight text-sky-400">City &amp; Colony Liberation Operations</h2>
        </div>
        <p id="city-summary" class="text-xs text-gray-300 leading-relaxed"></p>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Colonies, Metropolises &amp; Region Liberation Math</h3>
        <div id="city-types-grid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">Skyscrapers, Sightlines, SEAF/Civilians &amp; Urban POIs</h3>
        <div id="city-mechanics-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">City / Megafactory Missions by Faction</h3>
        <div id="city-missions-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
    </section>
  </main>

  <script src="missions_data.js"></script>
  <script>
    (() => {
      const D = window.MISSIONS_DATA;
      let activeTab = 'missions';
      let activeFaction = 'common';
      let activeType = 'All';
      let activeSideFaction = 'All';
      let query = '';

      const iconClass = (iconName) => iconName === 'Nuke_Nursery_Drill_Icon.png'
        ? 'w-full h-full object-contain icon-invert'
        : 'w-full h-full object-contain svg-icon-tint';

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

      const matchQ = (...fields) => {
        if (!query) return true;
        return fields.some(f => String(f || '').toLowerCase().includes(query));
      };

      function switchTab(tab) {
        activeTab = tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
        ['missions', 'side', 'planets', 'pois', 'commando', 'hive', 'city'].forEach(t => {
          document.getElementById('tab-' + t).classList.toggle('hidden', t !== activeTab);
        });
      }

      // Tab switching
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        renderAll();
      });

      function renderFactionPills() {
        const host = document.getElementById('faction-pills');
        host.innerHTML = D.factions.map(f => `
          <button type="button" data-faction="${f.id}"
                  class="faction-pill px-3.5 py-2 rounded-md text-xs font-bold uppercase tracking-wider flex items-center gap-2 ${activeFaction === f.id ? 'active' : ''}">
            <img src="${f.icon}" class="w-4 h-4 object-contain" alt="" onerror="this.style.display='none'">
            <span>${esc(f.label)}</span>
          </button>
        `).join('');
        host.querySelectorAll('button').forEach(b => {
          b.addEventListener('click', () => { activeFaction = b.dataset.faction; renderMissions(); renderFactionPills(); });
        });

        const types = ['All', 'Primary', 'Blitz', 'Eradicate', 'Defense', 'Commando'];
        const tHost = document.getElementById('type-pills');
        tHost.innerHTML = types.map(t => `
          <button type="button" data-type="${t}"
                  class="px-2.5 py-1.5 rounded text-[11px] uppercase tracking-wider font-semibold border transition-colors ${activeType === t ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400' : 'border-gray-800 bg-black text-gray-400 hover:text-white'}">
            ${t}
          </button>
        `).join('');
        tHost.querySelectorAll('button').forEach(b => {
          b.addEventListener('click', () => { activeType = b.dataset.type; renderMissions(); renderFactionPills(); });
        });
      }

      function renderMissions() {
        const list = (D.missions[activeFaction] || []).filter(m => {
          if (activeType !== 'All' && m.type !== activeType) return false;
          return matchQ(m.title, m.type, m.intention, m.lore, (m.subObjectives || []).join(' '));
        });

        document.getElementById('missions-count').textContent = `${list.length} mission(s) shown`;
        const grid = document.getElementById('missions-grid');
        if (list.length === 0) {
          grid.innerHTML = `<div class="col-span-full text-center py-12 text-gray-500 text-xs uppercase tracking-widest">No missions match this filter</div>`;
          return;
        }

        const typeColors = {
          Primary: 'border-yellow-500/30 text-yellow-400 bg-yellow-950/30',
          Blitz: 'border-orange-500/30 text-orange-400 bg-orange-950/30',
          Eradicate: 'border-red-500/30 text-red-400 bg-red-950/30',
          Defense: 'border-sky-500/30 text-sky-400 bg-sky-950/30',
          Commando: 'border-emerald-500/30 text-emerald-400 bg-emerald-950/30'
        };

        grid.innerHTML = list.map(m => {
          const wikiUrl = 'https://helldivers.wiki.gg/wiki/' + encodeURIComponent(m.title.replace(/ /g, '_'));
          return `
            <article class="intel-card rounded-lg p-5 flex flex-col gap-3.5 shadow-lg">
              <div class="flex items-start gap-3">
                <div class="w-12 h-12 rounded bg-black/80 border border-gray-800 flex items-center justify-center p-2 shrink-0">
                  <img src="../common/icons/wiki/${esc(m.icon)}" class="${iconClass(m.icon)}" alt="" onerror="this.style.display='none'">
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${typeColors[m.type] || 'border-gray-700 text-gray-300'}">${esc(m.type)}</span>
                    <span class="text-[10px] font-mono text-gray-400">Diff ${esc(m.diff)}</span>
                  </div>
                  <h3 class="text-sm font-black uppercase tracking-tight text-white leading-snug">${esc(m.title)}</h3>
                </div>
              </div>

              <div>
                <div class="text-[10px] uppercase tracking-widest text-yellow-500/90 font-bold mb-1">Intention</div>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(m.intention)}</p>
              </div>

              <div>
                <div class="text-[10px] uppercase tracking-widest text-sky-400 font-bold mb-1">Sub-objectives &amp; Execution</div>
                <ul class="space-y-1 text-xs text-gray-300 list-disc list-inside">
                  ${(m.subObjectives || []).map(s => `<li>${esc(s)}</li>`).join('')}
                </ul>
              </div>

              <div class="mt-auto pt-3 border-t border-gray-800/80 flex items-start justify-between gap-3">
                <p class="text-[11px] italic text-gray-400 leading-snug"><span class="text-amber-400/80 not-italic font-semibold">Lore:</span> ${esc(m.lore)}</p>
                <a href="${wikiUrl}" target="_blank" rel="noopener noreferrer" class="shrink-0 text-[9px] uppercase tracking-wider px-2 py-1 rounded bg-black border border-gray-700 hover:border-yellow-500 text-gray-300 hover:text-yellow-400">
                  Wiki <i class="fas fa-arrow-up-right-from-square ml-0.5 text-[8px]"></i>
                </a>
              </div>
            </article>
          `;
        }).join('');
      }

      function renderSideObjectives() {
        document.getElementById('seaf-grid').innerHTML = D.seafShells
          .filter(s => matchQ(s.name, s.ring, s.effect))
          .map(s => `
            <div class="intel-card rounded-lg p-4 flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-sm font-bold text-white uppercase">${esc(s.name)}</span>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-black border border-gray-700" style="color:${s.color}">${esc(s.ring)} Band</span>
              </div>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(s.effect)}</p>
            </div>
          `).join('');

        const fList = ['All', 'Super Earth', 'Generic', 'Terminids', 'Automatons', 'Illuminate'];
        const sfHost = document.getElementById('side-faction-pills');
        sfHost.innerHTML = fList.map(f => `
          <button type="button" data-sf="${f}"
                  class="px-2.5 py-1 rounded text-[11px] uppercase tracking-wider font-semibold border ${activeSideFaction === f ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400' : 'border-gray-800 bg-black text-gray-400 hover:text-white'}">
            ${f}
          </button>
        `).join('');
        sfHost.querySelectorAll('button').forEach(b => {
          b.addEventListener('click', () => { activeSideFaction = b.dataset.sf; renderSideObjectives(); });
        });

        const sideFiltered = D.sideObjectives.filter(o => {
          if (activeSideFaction !== 'All' && o.faction !== activeSideFaction) return false;
          return matchQ(o.title, o.faction, o.how);
        });
        document.getElementById('side-grid').innerHTML = sideFiltered.map(o => `
          <div class="intel-card rounded-lg p-4 flex items-start gap-3">
            <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0 flex items-center justify-center">
              <img src="../common/icons/wiki/${esc(o.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2 mb-1">
                <span class="text-[10px] uppercase tracking-wider text-yellow-400 font-bold">${esc(o.faction)} · Diff ${esc(o.diff)}</span>
                <span class="text-[10px] font-mono text-gray-400">${esc(o.reward)}</span>
              </div>
              <h3 class="text-sm font-bold text-white uppercase mb-1">${esc(o.title)}</h3>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(o.how)}</p>
            </div>
          </div>
        `).join('');
      }

      function renderPlanets() {
        document.getElementById('conditions-grid').innerHTML = D.conditions
          .filter(c => matchQ(c.name, c.effect))
          .map(c => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0 flex items-center justify-center">
                <img src="../common/icons/wiki/${esc(c.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h3 class="text-sm font-bold text-white uppercase mb-1">${esc(c.name)}</h3>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(c.effect)}</p>
              </div>
            </div>
          `).join('');

        document.getElementById('biomes-grid').innerHTML = D.biomes
          .filter(b => matchQ(b.group, b.name, b.conditions, b.notes))
          .map(b => `
            <div class="intel-card rounded-lg p-4 flex flex-col gap-1.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] uppercase tracking-widest text-yellow-500 font-bold">${esc(b.group)}</span>
                <span class="text-[10px] font-mono text-sky-400">${esc(b.conditions)}</span>
              </div>
              <h3 class="text-sm font-bold text-white uppercase">${esc(b.name)}</h3>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(b.notes)}</p>
            </div>
          `).join('');

        document.getElementById('modifiers-grid').innerHTML = D.operationModifiers
          .filter(m => matchQ(m.name, m.scope, m.effect))
          .map(m => `
            <div class="intel-card rounded-lg p-4">
              <div class="flex items-center justify-between mb-1">
                <h3 class="text-sm font-bold text-white uppercase">${esc(m.name)}</h3>
                <span class="text-[10px] font-mono text-amber-400">${esc(m.scope)}</span>
              </div>
              <p class="text-xs text-gray-300">${esc(m.effect)}</p>
            </div>
          `).join('');
      }

      function renderPois() {
        document.getElementById('hvp-grid').innerHTML = D.highValueItems
          .filter(h => matchQ(h.name, h.where, h.reward, h.mechanics))
          .map(h => `
            <div class="intel-card rounded-lg p-5 flex flex-col gap-3">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded bg-black border border-gray-800 p-2 shrink-0">
                  <img src="../common/icons/wiki/${esc(h.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
                </div>
                <div>
                  <h3 class="text-sm font-black text-white uppercase">${esc(h.name)}</h3>
                  <div class="text-[10px] text-yellow-400 font-semibold">${esc(h.where)}</div>
                </div>
              </div>
              <div class="text-xs font-mono text-emerald-400 bg-emerald-950/30 border border-emerald-800/50 px-2.5 py-1 rounded">${esc(h.reward)}</div>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(h.mechanics)}</p>
            </div>
          `).join('');

        document.getElementById('pois-grid').innerHTML = D.minorPois
          .filter(p => matchQ(p.name, p.access, p.loot))
          .map(p => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(p.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h3 class="text-sm font-bold text-white uppercase mb-1">${esc(p.name)}</h3>
                <div class="text-[11px] text-yellow-400/90 mb-1"><strong>Access:</strong> ${esc(p.access)}</div>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(p.loot)}</p>
              </div>
            </div>
          `).join('');

        document.getElementById('samples-tbody').innerHTML = D.sampleRates.map(r => `
          <tr class="hover:bg-white/[0.02]">
            <td class="px-4 py-2.5 font-semibold text-white">${esc(r.diff)}</td>
            <td class="px-4 py-2.5 font-mono text-emerald-400">${esc(r.common)}</td>
            <td class="px-4 py-2.5 font-mono text-amber-400">${esc(r.rare)}</td>
            <td class="px-4 py-2.5 font-mono text-fuchsia-400">${esc(r.super)}</td>
          </tr>
        `).join('');
      }

      function renderSpecialSubpages() {
        document.getElementById('commando-summary').textContent = D.commandoOps.summary;
        document.getElementById('commando-rules-grid').innerHTML = D.commandoOps.rules
          .filter(r => matchQ(r.title, r.text))
          .map(r => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(r.icon)}" class="${iconClass(r.icon)}" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h4 class="text-sm font-bold text-emerald-400 uppercase mb-1">${esc(r.title)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(r.text)}</p>
              </div>
            </div>
          `).join('');
        document.getElementById('commando-missions-grid').innerHTML = D.commandoOps.missions
          .filter(m => matchQ(m.title, m.desc))
          .map(m => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(m.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h4 class="text-sm font-bold text-white uppercase mb-1">${esc(m.title)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(m.desc)}</p>
              </div>
            </div>
          `).join('');

        document.getElementById('hive-summary').textContent = D.hiveWorlds.summary;
        document.getElementById('hive-variants-grid').innerHTML = D.hiveWorlds.variants
          .filter(v => matchQ(v.name, v.planets, v.desc))
          .map(v => `
            <div class="intel-card rounded-lg p-4">
              <h4 class="text-sm font-bold text-amber-400 uppercase mb-1">${esc(v.name)}</h4>
              <div class="text-[11px] font-mono text-gray-400 mb-2">Known Planets: ${esc(v.planets)}</div>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(v.desc)}</p>
            </div>
          `).join('');
        document.getElementById('hive-rules-grid').innerHTML = D.hiveWorlds.rules
          .filter(r => matchQ(r.title, r.text))
          .map(r => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(r.icon)}" class="${iconClass(r.icon)}" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h4 class="text-sm font-bold text-amber-300 uppercase mb-1">${esc(r.title)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(r.text)}</p>
              </div>
            </div>
          `).join('');
        document.getElementById('hive-exclusives-grid').innerHTML = D.hiveWorlds.exclusives
          .filter(e => matchQ(e.title, e.type))
          .map(e => `
            <div class="intel-card rounded-lg p-4 flex items-center gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(e.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <div class="text-[10px] uppercase tracking-wider text-yellow-400 font-bold">${esc(e.type)}</div>
                <h4 class="text-sm font-bold text-white uppercase">${esc(e.title)}</h4>
              </div>
            </div>
          `).join('');

        document.getElementById('city-summary').textContent = D.cityOps.summary;
        document.getElementById('city-types-grid').innerHTML = D.cityOps.types
          .filter(t => matchQ(t.name, t.badge, t.desc))
          .map(t => `
            <div class="intel-card rounded-lg p-4 flex flex-col gap-2">
              <div class="flex items-center justify-between gap-2">
                <h4 class="text-sm font-bold text-sky-400 uppercase">${esc(t.name)}</h4>
                <span class="text-[10px] font-mono px-2 py-0.5 rounded bg-black border border-sky-800/60 text-sky-300">${esc(t.badge)}</span>
              </div>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(t.desc)}</p>
            </div>
          `).join('');
        document.getElementById('city-mechanics-grid').innerHTML = D.cityOps.mechanics
          .filter(m => matchQ(m.title, m.text))
          .map(m => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(m.icon)}" class="${iconClass(m.icon)}" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <h4 class="text-sm font-bold text-yellow-400 uppercase mb-1">${esc(m.title)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(m.text)}</p>
              </div>
            </div>
          `).join('');
        document.getElementById('city-missions-grid').innerHTML = D.cityOps.missions
          .filter(m => matchQ(m.faction, m.title, m.note))
          .map(m => `
            <div class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(m.icon)}" class="${iconClass(m.icon)}" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <div class="text-[10px] uppercase tracking-wider text-sky-400 font-bold mb-0.5">${esc(m.faction)}</div>
                <h4 class="text-sm font-bold text-white uppercase mb-1">${esc(m.title)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(m.note)}</p>
              </div>
            </div>
          `).join('');
      }

      function renderAll() {
        renderFactionPills();
        renderMissions();
        renderSideObjectives();
        renderPlanets();
        renderPois();
        renderSpecialSubpages();
      }

      renderAll();
    })();
  </script>
</body>
</html>
