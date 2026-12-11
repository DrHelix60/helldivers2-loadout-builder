<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — Combat Mechanics &amp; Demolition Cheat-Sheet</title>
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
      transition: border-color 0.15s ease;
    }
    .intel-card:hover {
      border-color: rgba(234, 179, 8, 0.45);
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
        <a href="../ship/ship.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Ship &amp; Unlocks</a>
        <a href="../mechanics/mechanics.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">Mechanics</a>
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
          <p class="text-[10px] uppercase tracking-[0.25em] text-red-400 font-bold mb-1">
            Tactical Combat Reference // Penetration, Demo Force &amp; Statuses
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            Combat Mechanics &amp; Demolition Cheat-Sheet
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Filter AP level, structure, Fire, Gas, Stun..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
        <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-tab="armor">
          <i class="fas fa-shield-halved text-yellow-400"></i> Armor Pen &amp; Durable Damage
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="demo">
          <i class="fas fa-bomb text-red-400"></i> Demolition Force (20–60)
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="status">
          <i class="fas fa-fire text-orange-400"></i> Fire, Gas, Stun &amp; EMS
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
    <!-- TAB 1: ARMOR PEN -->
    <section id="tab-armor" class="space-y-6">
      <div id="hitmarkers-grid" class="grid grid-cols-1 md:grid-cols-3 gap-4"></div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="intel-card rounded-lg p-4">
          <h3 class="text-xs font-black uppercase tracking-widest text-yellow-400 mb-2">
            <i class="fas fa-calculator mr-1.5"></i>Durable Damage Formula
          </h3>
          <p class="text-xs text-gray-300 leading-relaxed mb-2">
            Every enemy body part has a <strong>Durability (0%–100%)</strong>. Final damage rounds <strong>DOWN</strong> to the nearest integer:
          </p>
          <div class="bg-black border border-gray-800 rounded p-2.5 text-xs font-mono text-emerald-300">
            Damage = floor(Standard &times; (1 - Durable%) + Durable &times; Durable%)
          </div>
          <p class="text-[11px] text-gray-400 mt-2">
            Example: Charger butts (950 HP, 80% durable) resist regular bullets, whereas <strong>Explosions deal 100% durable damage</strong> (subject to part ExDR).
          </p>
        </div>

        <div class="intel-card rounded-lg p-4">
          <h3 class="text-xs font-black uppercase tracking-widest text-sky-400 mb-2">
            <i class="fas fa-crosshairs mr-1.5"></i>Attack Angles &amp; Explosion Falloff
          </h3>
          <ul class="space-y-1.5 text-xs text-gray-300 list-disc list-inside leading-relaxed">
            <li>Ballistic projectiles define 4 AP values by impact angle: <strong>&lt;25&deg; Direct</strong>, <strong>26–60&deg; Slight</strong>, <strong>61–80&deg; Large</strong>, and <strong>81–90&deg; Extreme</strong>.</li>
            <li><strong>Explosions</strong> use a single AP value that <strong>drops by 1 in the outer radius</strong>.</li>
          </ul>
        </div>
      </div>

      <div>
        <div class="border-b border-gray-800 pb-2 mb-3">
          <h2 class="text-sm font-black uppercase tracking-widest text-yellow-400">
            Armor Penetration (AP) &amp; Armor Value (AV) Scale (-1 to 11)
          </h2>
        </div>
        <div class="overflow-x-auto intel-card rounded-lg">
          <table class="w-full text-left text-xs">
            <thead class="bg-black/80 text-[10px] uppercase tracking-wider text-gray-400 border-b border-gray-800">
              <tr>
                <th class="px-4 py-2.5">Level</th>
                <th class="px-4 py-2.5">Class</th>
                <th class="px-4 py-2.5">Enemy / Structure Examples (AV)</th>
                <th class="px-4 py-2.5">Weapon / Stratagem Examples (AP)</th>
              </tr>
            </thead>
            <tbody id="ap-table-body" class="divide-y divide-gray-800/70"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- TAB 2: DEMOLITION FORCE -->
    <section id="tab-demo" class="hidden space-y-6">
      <div class="intel-card rounded-lg p-4 border-red-800/40 bg-red-950/10">
        <h3 class="text-xs font-black uppercase tracking-widest text-red-400 mb-1">
          <i class="fas fa-triangle-exclamation mr-1.5"></i>BaDR (Ballistic Demolition Resistance) Rule
        </h3>
        <p class="text-xs text-gray-300 leading-relaxed">
          Demolition Force is independent of Damage and Armor Penetration (and explosions lose Demo Force in their outer radius).
          Spawners with <strong>BaDR = Yes</strong> (<em>Bug Holes, Automaton Fabricator Vents, Bulk Fabricator Vents, Grounded Warp Ship Doors/Shields</em>) require <strong>BOTH</strong> sufficient Demo Force <strong>AND</strong> the <strong>Explosive</strong> property. Non-explosive AP4 weapons (e.g., Laser Cannon / HMG Emplacement) have 20 Demo Force but <strong>fail</strong> BaDR spawners.
        </p>
      </div>

      <div id="demo-grid" class="space-y-4"></div>
    </section>

    <!-- TAB 3: ELEMENTAL & STATUS -->
    <section id="tab-status" class="hidden space-y-6">
      <div id="status-grid" class="grid grid-cols-1 lg:grid-cols-3 gap-4"></div>
    </section>
  </main>

  <script src="mechanics_data.js"></script>
  <script>
    (() => {
      const D = window.MECHANICS_DATA;
      let activeTab = 'armor';
      let query = '';

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matchQ = (...fields) => !query || fields.some(f => String(f || '').toLowerCase().includes(query));

      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.tab;
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          ['armor', 'demo', 'status'].forEach(t => document.getElementById('tab-' + t).classList.toggle('hidden', t !== activeTab));
        });
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        renderAll();
      });

      function renderAll() {
        document.getElementById('hitmarkers-grid').innerHTML = D.hitmarkers.map(h => `
          <article class="intel-card rounded-lg p-4 border ${h.color}">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-sm font-black font-mono">${esc(h.condition)}</span>
              <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/60 border border-current">${esc(h.badge)}</span>
            </div>
            <div class="text-base font-black text-white mb-1">${esc(h.multiplier)}</div>
            <p class="text-xs text-gray-300 leading-relaxed">${esc(h.desc)}</p>
          </article>
        `).join('');

        document.getElementById('ap-table-body').innerHTML = D.apScale
          .filter(r => matchQ(r.level, r.name, r.enemies, r.weapons))
          .map(r => `
            <tr class="hover:bg-white/[0.02]">
              <td class="px-4 py-2.5 font-mono font-bold text-yellow-400">${r.level}</td>
              <td class="px-4 py-2.5 font-bold text-white whitespace-nowrap">${esc(r.name)}</td>
              <td class="px-4 py-2.5 text-gray-300">${esc(r.enemies)}</td>
              <td class="px-4 py-2.5 text-sky-300">${esc(r.weapons)}</td>
            </tr>
          `).join('');

        document.getElementById('demo-grid').innerHTML = D.demolition
          .filter(d => matchQ(d.force, d.badge, d.sources, d.noBadr.join(' '), d.badr.join(' ')))
          .map(d => `
            <article class="intel-card rounded-lg p-4 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-2">
                <div class="flex items-center gap-3">
                  <span class="px-2.5 py-1 rounded bg-red-950/60 border border-red-700/60 text-red-300 font-mono font-black text-sm">
                    DEMO ${d.force}
                  </span>
                  <h3 class="text-sm font-black text-white uppercase">${esc(d.badge)}</h3>
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <div class="text-[10px] uppercase tracking-wider text-gray-400 font-bold mb-1">Structures (BaDR = No)</div>
                  <div class="flex flex-wrap gap-1.5">
                    ${d.noBadr.map(s => `<span class="px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-gray-200">${esc(s)}</span>`).join('')}
                  </div>
                </div>
                <div>
                  <div class="text-[10px] uppercase tracking-wider text-amber-400 font-bold mb-1">Spawners / Shields (BaDR = Yes, Explosive Req.)</div>
                  ${d.badr.length ? `<div class="flex flex-wrap gap-1.5">${d.badr.map(s => `<span class="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-700/50 text-amber-200">${esc(s)}</span>`).join('')}</div>` : '<span class="text-gray-500 italic">None at this tier</span>'}
                </div>
              </div>
              <div class="text-xs text-sky-300/90 pt-2 border-t border-gray-800/70">
                <strong class="text-gray-400 uppercase text-[10px] tracking-wider mr-1">Notable Sources:</strong> ${esc(d.sources)}
              </div>
            </article>
          `).join('');

        document.getElementById('status-grid').innerHTML = D.statuses
          .filter(s => matchQ(s.name, s.tag, s.points.join(' ')))
          .map(s => `
            <article class="intel-card rounded-lg p-5 border ${s.color} flex flex-col gap-3">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-sm font-black uppercase text-white">${esc(s.name)}</h3>
                <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-black/60 border border-current">${esc(s.tag)}</span>
              </div>
              <ul class="space-y-2 text-xs text-gray-300 list-disc list-inside leading-relaxed">
                ${s.points.map(p => `<li>${esc(p)}</li>`).join('')}
              </ul>
            </article>
          `).join('');
      }

      renderAll();
    })();
  </script>
</body>
</html>
