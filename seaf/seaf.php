<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — SEAF &amp; Democracy Space Station</title>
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
      transform: translateY(-1px);
    }
    .svg-icon-tint {
      filter: drop-shadow(0 0 6px rgba(234, 179, 8, 0.25));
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
        <a href="../seaf/seaf.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">SEAF &amp; DSS</a>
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
          <p class="text-[10px] uppercase tracking-[0.25em] text-sky-400 font-bold mb-1">
            Super Earth Armed Forces // Orbital &amp; Ground Support
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            SEAF Forces, Technology &amp; Democracy Space Station
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Filter SEAF units, Pelican, DSS actions..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
        <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-tab="seaf">
          <i class="fas fa-shield-halved text-sky-400"></i> SEAF Units &amp; Tech
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="dss">
          <i class="fas fa-satellite text-yellow-400"></i> Democracy Space Station (DSS)
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
    <!-- TAB 1: SEAF -->
    <section id="tab-seaf" class="space-y-8">
      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-users mr-2"></i>SEAF Squad Roles &amp; Weaponry
        </h2>
        <div id="units-grid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-bullhorn mr-2"></i>Commanding SEAF, AI Behavior &amp; Friendly-Fire Rules
        </h2>
        <div id="tactics-grid" class="grid grid-cols-1 lg:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-jet-fighter-up mr-2"></i>SEAF Technology, Pelicans &amp; Field Assets
        </h2>
        <div id="tech-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"></div>
      </div>
    </section>

    <!-- TAB 2: DSS -->
    <section id="tab-dss" class="hidden space-y-8">
      <div class="intel-card rounded-lg p-5 border-yellow-700/60">
        <div class="flex items-center gap-3 mb-2">
          <img src="../common/icons/wiki/DSS_Icon.svg" class="w-9 h-9 object-contain svg-icon-tint" alt="">
          <div>
            <h2 class="text-lg font-black uppercase tracking-tight text-yellow-400">Democracy Space Station (DSS)</h2>
            <p id="dss-overview" class="text-xs text-gray-300 leading-relaxed mt-1"></p>
          </div>
        </div>
      </div>

      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-check-to-slot mr-2"></i>Voting System &amp; Orbital Movement
        </h3>
        <div id="dss-voting-grid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>
      </div>

      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-2 mb-4">
          <i class="fas fa-bolt mr-2"></i>Passive Orbital Bonuses
        </h3>
        <div id="dss-passives-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>

      <div>
        <div class="border-b border-gray-800 pb-2 mb-3">
          <h3 class="text-sm font-black uppercase tracking-widest text-yellow-400">
            <i class="fas fa-crosshairs mr-2"></i>Tactical Actions &amp; Donation System
          </h3>
        </div>
        <p id="dss-donations" class="text-xs text-amber-300/90 bg-amber-950/20 border border-amber-800/40 rounded p-3 mb-4 leading-relaxed"></p>
        <div id="dss-actions-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4"></div>
      </div>
    </section>
  </main>

  <script src="seaf_data.js"></script>
  <script>
    (() => {
      const D = window.SEAF_DATA;
      let activeTab = 'seaf';
      let query = '';

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matchQ = (...fields) => !query || fields.some(f => String(f || '').toLowerCase().includes(query));

      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.tab;
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          ['seaf', 'dss'].forEach(t => document.getElementById('tab-' + t).classList.toggle('hidden', t !== activeTab));
        });
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        renderAll();
      });

      function renderAll() {
        document.getElementById('units-grid').innerHTML = D.units
          .filter(u => matchQ(u.role, u.badge, u.weapons, u.gear, u.behavior))
          .map(u => `
            <article class="intel-card rounded-lg p-4 flex flex-col gap-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-sky-950/40 border border-sky-700/50 text-sky-300">${esc(u.badge)}</span>
                <span class="text-[10px] font-mono text-gray-400">${esc(u.hp)}</span>
              </div>
              <h3 class="text-sm font-black text-white uppercase">${esc(u.role)}</h3>
              <div class="text-[11px] text-yellow-400/90"><strong>Loadout:</strong> ${esc(u.weapons)}</div>
              <div class="text-[11px] text-gray-400"><strong>ID Gear:</strong> ${esc(u.gear)}</div>
              <p class="text-xs text-gray-300 leading-relaxed mt-auto pt-2 border-t border-gray-800/70">${esc(u.behavior)}</p>
            </article>
          `).join('');

        document.getElementById('tactics-grid').innerHTML = D.tactics
          .filter(t => matchQ(t.title, (t.points || []).join(' ')))
          .map(t => `
            <article class="intel-card rounded-lg p-5 flex flex-col gap-3">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                  <img src="../common/icons/wiki/${esc(t.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
                </div>
                <h3 class="text-sm font-black text-yellow-400 uppercase">${esc(t.title)}</h3>
              </div>
              <ul class="space-y-1.5 text-xs text-gray-300 list-disc list-inside leading-relaxed">
                ${t.points.map(p => `<li>${esc(p)}</li>`).join('')}
              </ul>
            </article>
          `).join('');

        document.getElementById('tech-grid').innerHTML = D.tech
          .filter(x => matchQ(x.name, x.category, x.details))
          .map(x => `
            <article class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-10 h-10 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(x.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div>
                <div class="text-[10px] uppercase tracking-wider text-sky-400 font-bold mb-0.5">${esc(x.category)}</div>
                <h3 class="text-sm font-bold text-white uppercase mb-1">${esc(x.name)}</h3>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(x.details)}</p>
              </div>
            </article>
          `).join('');

        document.getElementById('dss-overview').textContent = D.dss.overview;
        document.getElementById('dss-voting-grid').innerHTML = D.dss.voting
          .filter(v => matchQ(v.title, v.text))
          .map(v => `
            <div class="intel-card rounded-lg p-4">
              <h4 class="text-sm font-bold text-yellow-400 uppercase mb-1.5">${esc(v.title)}</h4>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(v.text)}</p>
            </div>
          `).join('');

        document.getElementById('dss-passives-grid').innerHTML = D.dss.passives
          .filter(p => matchQ(p.name, p.effect))
          .map(p => `
            <div class="intel-card rounded-lg p-4">
              <h4 class="text-sm font-bold text-emerald-400 uppercase mb-1">${esc(p.name)}</h4>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(p.effect)}</p>
            </div>
          `).join('');

        document.getElementById('dss-donations').textContent = D.dss.donations;
        document.getElementById('dss-actions-grid').innerHTML = D.dss.actions
          .filter(a => matchQ(a.name, a.status, a.effect))
          .map(a => `
            <article class="intel-card rounded-lg p-4 flex items-start gap-3">
              <div class="w-11 h-11 rounded bg-black border border-gray-800 p-1.5 shrink-0">
                <img src="../common/icons/wiki/${esc(a.icon)}" class="w-full h-full object-contain svg-icon-tint" alt="" onerror="this.style.display='none'">
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span class="text-[10px] uppercase tracking-wider text-yellow-400 font-bold">${esc(a.status)}</span>
                  <span class="text-[10px] font-mono text-gray-400">Cost: ${esc(a.cost)} · Dur: ${esc(a.duration)} · CD: ${esc(a.cooldown)}</span>
                </div>
                <h4 class="text-sm font-black text-white uppercase mb-1">${esc(a.name)}</h4>
                <p class="text-xs text-gray-300 leading-relaxed">${esc(a.effect)}</p>
              </div>
            </article>
          `).join('');
      }

      renderAll();
    })();
  </script>
</body>
</html>
