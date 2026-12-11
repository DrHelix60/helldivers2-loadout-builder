<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — Super Earth Visual &amp; Technical Archive</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js"></script>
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
      border-color: rgba(234, 179, 8, 0.5);
      transform: translateY(-1px);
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
        <a href="../mechanics/mechanics.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Mechanics</a>
        <a href="../superearth/superearth.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">Super Earth</a>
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

  <!-- Sub-header & Branch Tabs -->
  <div class="bg-[#080b10] border-b border-gray-800/80">
    <div class="max-w-7xl mx-auto px-4 pt-5 pb-0">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4">
        <div>
          <p class="text-[10px] uppercase tracking-[0.25em] text-yellow-500 font-bold mb-1">
            Super Earth Visual &amp; Technical Library // Individual 3D Entries
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            Super Earth Archive: Helldiver, SEAF &amp; Civilian
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Search Liberator, Skyscraper, Forklift, Bunker..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center justify-between gap-4 flex-wrap">
        <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
          <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-branch="All">
            <i class="fas fa-globe text-yellow-400"></i> All (<span id="cnt-all">0</span>)
          </button>
          <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-branch="Helldiver">
            <i class="fas fa-skull text-amber-400"></i> Helldiver (<span id="cnt-hd">0</span>)
          </button>
          <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-branch="SEAF">
            <i class="fas fa-shield-halved text-sky-400"></i> SEAF (<span id="cnt-seaf">0</span>)
          </button>
          <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-branch="Civilian">
            <i class="fas fa-city text-emerald-400"></i> Civilian (<span id="cnt-civ">0</span>)
          </button>
        </div>

        <div class="pb-2 text-[11px] font-mono text-gray-400">
          3D Context Renders: <strong id="cnt-captured" class="text-emerald-400">0</strong> captured / <strong id="cnt-pending" class="text-amber-400">0</strong> pending
        </div>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-4">
    <!-- Category, Subgroup & Status Filter Bar -->
    <div class="intel-card rounded-lg p-3.5 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div id="category-pills" class="flex flex-wrap items-center gap-1.5"></div>
        <select id="status-filter" class="bg-black border border-gray-700 rounded px-3 py-1.5 text-xs text-white focus:outline-none focus:border-yellow-500">
          <option value="all">All Statuses</option>
          <option value="captured">Captured 3D Renders Only</option>
          <option value="pending">Pending Capture Only</option>
        </select>
      </div>
      <div id="subgroup-bar" class="hidden pt-2 border-t border-gray-800/80 flex flex-wrap items-center gap-1.5"></div>
    </div>

    <div id="results-meta" class="text-xs text-gray-400 font-mono"></div>

    <!-- Grouped / Individual Cards Container -->
    <div id="archive-container" class="space-y-8"></div>

    <div id="load-more-wrap" class="hidden pt-2 flex justify-center gap-3">
      <button id="btn-load-more" class="px-4 py-2 rounded bg-yellow-500 text-black text-xs font-black uppercase tracking-wider hover:bg-yellow-400">
        Load More (+60)
      </button>
      <button id="btn-show-all" class="px-4 py-2 rounded bg-gray-900 border border-gray-700 text-gray-200 text-xs font-bold uppercase tracking-wider hover:border-gray-500">
        Show All Filtered
      </button>
    </div>
  </main>

  <!-- Lightbox Modal -->
  <div id="lightbox-modal" class="fixed inset-0 z-[100] hidden bg-black/90 backdrop-blur-sm p-4 flex items-center justify-center">
    <div class="bg-[#0b0e14] border border-gray-700 rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
      <div class="flex items-center justify-between px-4 py-3 border-b border-gray-800 shrink-0">
        <div>
          <span id="lb-branch" class="text-[10px] font-bold uppercase tracking-widest text-yellow-400"></span>
          <h3 id="lb-title" class="text-base font-black uppercase text-white"></h3>
        </div>
        <button id="lb-close" class="w-8 h-8 rounded bg-gray-900 border border-gray-700 text-gray-300 hover:text-white flex items-center justify-center">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="overflow-y-auto flex-1">
        <div class="bg-black flex items-center justify-center min-h-[260px] max-h-[52vh] overflow-hidden relative border-b border-gray-800">
          <img id="lb-img" src="" alt="" class="max-h-[52vh] w-auto object-contain hidden" />
          <video id="lb-video" src="" controls autoplay loop muted playsinline class="max-h-[52vh] w-full object-contain hidden"></video>
          <div id="lb-placeholder" class="text-center p-6 space-y-2">
            <img id="lb-fallback-icon" src="" alt="" class="w-16 h-16 object-contain mx-auto hidden" />
            <i id="lb-cube-icon" class="fas fa-cube text-4xl text-gray-700"></i>
            <div class="text-xs uppercase tracking-widest text-amber-400 font-bold">3D Context Render Pending</div>
            <div id="lb-context-badge" class="text-[11px] text-sky-300"></div>
            <div id="lb-unit-path" class="text-[10px] font-mono text-gray-500 break-all max-w-xl"></div>
          </div>
        </div>
        <div class="p-4 space-y-4 text-xs">
          <p id="lb-details" class="text-gray-300 leading-relaxed"></p>
          <div id="lb-lore-wrap" class="hidden bg-black/50 border border-gray-800 rounded p-3">
            <div class="text-[10px] font-black uppercase tracking-widest text-sky-400 mb-1">Lore &amp; Field Intel</div>
            <p id="lb-lore" class="text-xs text-gray-300 leading-relaxed"></p>
          </div>
          <div id="lb-stats-wrap" class="hidden space-y-2">
            <h4 class="text-[11px] font-black uppercase tracking-widest text-yellow-400 border-b border-gray-800 pb-1">
              Technical Specifications &amp; Combat Stats
            </h4>
            <div id="lb-stats-grid" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
          </div>
          <div id="lb-viewer-wrap" class="hidden space-y-2">
            <h4 class="text-[11px] font-black uppercase tracking-widest text-emerald-400 border-b border-gray-800 pb-1">
              <i class="fas fa-cube mr-1.5"></i>Interactive 3D Model Viewer (Drag to Rotate / Scroll to Zoom)
            </h4>
            <model-viewer id="lb-model-viewer" src="" alt="3D Model" camera-controls auto-rotate environment-image="neutral" shadow-intensity="0.5" exposure="2.8"
                          style="width:100%;height:340px;background:radial-gradient(circle at center,#2a3444 0%,#121720 100%);border-radius:0.5rem;border:1px solid #374151;"></model-viewer>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script src="superearth_data.js"></script>
  <script>
    (() => {
      const MODEL_ENTRIES = window.SUPER_EARTH_MODELS || [];
      let ALL_ITEMS = [...MODEL_ENTRIES];
      let activeBranch = 'All';
      let activeCategory = 'All';
      let activeSubgroup = 'All';
      let statusFilter = 'all';
      let query = '';
      let visibleLimit = 60;

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matchQ = (...fields) => !query || fields.some(f => String(f || '').toLowerCase().includes(query));

      const branchColors = {
        Helldiver: 'text-amber-300 border-amber-700/50 bg-amber-950/30',
        SEAF: 'text-sky-300 border-sky-700/50 bg-sky-950/30',
        Civilian: 'text-emerald-300 border-emerald-700/50 bg-emerald-950/30'
      };

      const MANUFACTURERS = {
        'EXO-45 PATRIOT EXOSUIT': 'Morgunson Arsenal (Tien Kwan)',
        'EAT-17 EXPENDABLE ANTI-TANK': 'Morgunson Arsenal',
        'SG-225 BREAKER': 'Morgunson Arsenal',
        'SG-225IE BREAKER INCENDIARY': 'Morgunson Arsenal',
        'SG-225SP BREAKER SPRAY&PRAY': 'Morgunson Arsenal',
        'P-11 STIM PISTOL': 'Permacura Biopharma',
        'M-102 GUNNER FRV': 'Admiral Defense (AM Defense)',
        'TD-110 MAELSTROM': 'Admiral Defense (X-UDE)',
        'STA-52 ASSAULT RIFLE': 'Ståhl Arms (Stål Arms)',
        'PLAS-39 ACCELERATOR RIFLE': 'Ståhl Arms (Stål Arms)',
        'STA-11 SMG': 'Ståhl Arms (Stål Arms)',
        'STA-X3 W.A.S.P. LAUNCHER': 'Ståhl Arms (Stål Arms)',
        'MA5C ASSAULT RIFLE': 'Martian Armory',
        'M7S SMG': 'Martian Armory',
        'M90A SHOTGUN': 'Martian Armory',
        'M6C/SOCOM PISTOL': 'Martian Armory',
        'R/40-K HOT-SHOT': 'ST Construction',
        'P/40-K BOLT PISTOL': 'ST Construction',
        '40-K MELTAGUN': 'ST Construction',
        'G/40-K MELTA MINE': 'ST Construction'
      };

      const specialCaptured = {
        'EXO-45 PATRIOT EXOSUIT': {
          img: '../common/renders/helldiver/exosuits.webp',
          glb: '../common/models/helldiver/combat_walker.glb',
          lore: 'Heavy bipedal combat walker dropped via Pelican-2. Armed with a 1,000-round Gatling gun and 14-rocket pod for sustained anti-infantry and anti-armor firepower.'
        },
        'EXO-49 EMANCIPATOR EXOSUIT': {
          img: '../common/renders/helldiver/emancipator.webp',
          glb: '../common/models/helldiver/emancipator.glb',
          lore: 'Up-gunned Exosuit variant mounting dual twin-linked Autocannons on both arms for heavy armor destruction and Hive/Fabricator demolition.'
        },
        'EXO-51 LUMBERER EXOSUIT': {
          img: '../common/renders/helldiver/lumberer.webp',
          glb: '../common/models/helldiver/lumberer.glb',
          lore: 'Heavy assault Exosuit variant pairing a 90mm Anti-Tank Cannon on the right arm with an industrial-grade Flamethrower on the left arm.'
        },
        'EXO-55 BREAKTHROUGH EXOSUIT': {
          img: '../common/renders/helldiver/breakthrough.webp',
          glb: '../common/models/helldiver/breakthrough.glb',
          lore: 'Siege/assault Exosuit configuration mounting a Flak Cannon on the right arm and a directional ballistic/energy Shield on the left arm.'
        },
        'M-102 GUNNER FRV': {
          img: '../common/renders/helldiver/m102_frv.webp',
          glb: '../common/models/helldiver/frv.glb',
          lore: 'Four-seat Fast Reconnaissance Vehicle fitted with a roof-mounted MG-206 Heavy Machine Gun. Built for rapid squad traversal across open planetary terrain.'
        },
        'M-103 SUPPLY FRV': {
          img: '../common/renders/helldiver/m103_supply_frv.webp',
          glb: '../common/models/helldiver/frv_supply.glb',
          lore: 'Logistics variant of the Fast Reconnaissance Vehicle outfitted with a rear supply rack for resupplying frontline Helldiver squads on the move.'
        },
        'M-104 INCINERATOR FRV': {
          img: '../common/renders/helldiver/m104_incinerator_frv.webp',
          glb: '../common/models/helldiver/frv_flamer.glb',
          lore: 'Heavy close-assault FRV variant mounting a high-pressure flamethrower turret and armored rear fuel tank.'
        },
        'TD-220 BASTION MK XVI': {
          img: '../common/renders/helldiver/bastion.webp',
          glb: '../common/models/helldiver/tank.glb',
          lore: 'Super Earth heavy main battle tank featuring thick frontal composite armor, coaxial support fire, and a high-caliber anti-tank cannon.'
        },
        'TD-110 MAELSTROM': {
          img: '../common/renders/helldiver/maelstrom.webp',
          glb: '../common/models/helldiver/tank_storm.glb',
          lore: 'Specialized armored tank variant engineered for saturation firepower and heavy breakthrough assaults.'
        }
      };

      function mapLoadoutItem(it, statsMap) {
        const key = String(it.item || '').toUpperCase();
        const st = statsMap[key] || null;
        const t = String(it.type || '').toLowerCase();

        let cat = 'Equipment';
        let sub = (st && st.subtype) ? st.subtype : 'General';
        let ctx = 'Armory Weapon Rack';

        if (t === 'primary') { cat = 'Primary Weapons'; ctx = 'Armory Weapon Rack'; }
        else if (t === 'secondary') { cat = 'Secondary Weapons'; ctx = 'Armory Weapon Rack'; }
        else if (t === 'grenade') { cat = 'Throwables & Grenades'; sub = 'Grenades'; ctx = 'Armory Crate / Bench'; }
        else if (t === 'armour') { cat = 'Armor Passives'; sub = 'Armor Sets'; ctx = 'Armory Mannequin / Field'; }
        else if (t === 'booster') { cat = 'Boosters'; sub = 'Hellpod Boosters'; ctx = 'Super Destroyer Hellpod Bay'; }
        else if (t === 'stratagem') {
          if (it.vehicle || it.mech) { cat = 'Exosuits & Vehicles'; sub = it.mech ? 'Exosuits' : 'Vehicles & Tanks'; ctx = 'Super Destroyer Hangar'; }
          else if (it.sentry || it.emplacement) { cat = 'Sentries & Emplacements'; sub = it.sentry ? 'Automated Sentries' : 'Defensive Emplacements'; ctx = 'Defensive Perimeter Terrain'; }
          else if (it.backpack) { cat = 'Backpacks & Drones'; sub = 'Tactical Backpacks'; ctx = 'Armory / Field Terrain'; }
          else if (it.support_weapon) { cat = 'Support Weapons'; sub = (st && st.subtype) ? st.subtype : 'Heavy Support'; ctx = 'Armory Weapon Rack'; }
          else { cat = 'Orbital & Eagle Stratagems'; sub = String(it.item).includes('EAGLE') ? 'Eagle Airstrikes' : 'Orbital Strikes'; ctx = 'Super Destroyer Hangar / Orbit'; }
        }

        const cap = specialCaptured[key] || null;
        const slug = String(it.item || '').toLowerCase().replace(/[^a-z0-9]+/g, '_');

        return {
          id: `hd-item-${it.id || slug}`,
          branch: 'Helldiver',
          category: cat,
          subgroup: sub,
          name: it.item,
          context: ctx,
          icon: it.icon ? `../common/icons/${it.icon}` : null,
          image: (cap && cap.img) ? cap.img : `../common/renders/helldiver/${slug}.webp`,
          glb: (cap && cap.glb) ? cap.glb : null,
          video: (cap && cap.video) ? cap.video : null,
          lore: (cap && cap.lore) ? cap.lore : null,
          status: cap ? 'captured' : 'pending',
          warbond: it.warbond && it.warbond !== '-' ? it.warbond : 'Base Game / Ship Requisition',
          manufacturer: MANUFACTURERS[key] || null,
          details: it.description || (st && st.notes && st.notes !== 'No notes.' ? st.notes : `${cat} (${sub})`),
          stats: st
        };
      }

      function updateCounts() {
        document.getElementById('cnt-all').textContent = ALL_ITEMS.length;
        document.getElementById('cnt-hd').textContent = ALL_ITEMS.filter(i => i.branch === 'Helldiver').length;
        document.getElementById('cnt-seaf').textContent = ALL_ITEMS.filter(i => i.branch === 'SEAF').length;
        document.getElementById('cnt-civ').textContent = ALL_ITEMS.filter(i => i.branch === 'Civilian').length;
        document.getElementById('cnt-captured').textContent = ALL_ITEMS.filter(i => i.status === 'captured').length;
        document.getElementById('cnt-pending').textContent = ALL_ITEMS.filter(i => i.status !== 'captured').length;
      }

      function renderFilters() {
        const branchPool = activeBranch === 'All' ? ALL_ITEMS : ALL_ITEMS.filter(i => i.branch === activeBranch);
        const cats = ['All', ...new Set(branchPool.map(i => i.category))];
        if (!cats.includes(activeCategory)) activeCategory = 'All';

        document.getElementById('category-pills').innerHTML = cats.map(c => {
          const active = c === activeCategory;
          return `<button class="cat-pill px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider ${
            active ? 'bg-yellow-500 text-black' : 'bg-gray-900 text-gray-300 border border-gray-700 hover:border-gray-500'
          }" data-cat="${esc(c)}">${esc(c)}</button>`;
        }).join('');

        document.querySelectorAll('.cat-pill').forEach(btn => {
          btn.addEventListener('click', () => {
            activeCategory = btn.dataset.cat;
            activeSubgroup = 'All';
            visibleLimit = 60;
            renderFilters();
            renderGrid();
          });
        });

        const subBar = document.getElementById('subgroup-bar');
        const catPool = activeCategory === 'All' ? branchPool : branchPool.filter(i => i.category === activeCategory);
        const subs = [...new Set(catPool.map(i => i.subgroup).filter(Boolean))];
        if (subs.length > 1 && activeCategory !== 'All') {
          if (!subs.includes(activeSubgroup)) activeSubgroup = 'All';
          subBar.classList.remove('hidden');
          subBar.innerHTML = `<span class="text-[10px] uppercase tracking-wider text-gray-500 font-bold mr-1">Subgroup:</span>` +
            ['All', ...subs].map(s => {
              const active = s === activeSubgroup;
              return `<button class="sub-pill px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                active ? 'bg-sky-500 text-black' : 'bg-black text-gray-300 border border-gray-700 hover:border-gray-500'
              }" data-sub="${esc(s)}">${esc(s)}</button>`;
            }).join('');
          subBar.querySelectorAll('.sub-pill').forEach(btn => {
            btn.addEventListener('click', () => {
              activeSubgroup = btn.dataset.sub;
              visibleLimit = 60;
              renderFilters();
              renderGrid();
            });
          });
        } else {
          subBar.classList.add('hidden');
          activeSubgroup = 'All';
        }
      }

      function quickStatBadges(it) {
        const s = it.stats;
        if (!s) return '';
        const badges = [];
        if (s.base && s.base !== '-') badges.push(`DMG ${s.base}/${s.durable || '-'}`);
        if (s.ap_direct && s.ap_direct !== '-') badges.push(`AP ${s.ap_direct}`);
        if (s.rpm && s.rpm !== '-') badges.push(`${s.rpm} RPM`);
        if (s.mag_size && s.mag_size !== '-') badges.push(`MAG ${s.mag_size}`);
        if (s.stratagem_cooldown && s.stratagem_cooldown !== '-') badges.push(`CD ${s.stratagem_cooldown}s`);
        if (s.demolition && s.demolition !== '-' && s.demolition !== '0') badges.push(`DEMO ${s.demolition}`);
        return badges.slice(0, 4).map(b => `<span class="px-1.5 py-0.5 rounded bg-black border border-gray-800 text-[9px] font-mono text-gray-300">${esc(b)}</span>`).join('');
      }

      function renderGrid() {
        const filtered = ALL_ITEMS.filter(it => {
          if (activeBranch !== 'All' && it.branch !== activeBranch) return false;
          if (activeCategory !== 'All' && it.category !== activeCategory) return false;
          if (activeSubgroup !== 'All' && it.subgroup !== activeSubgroup) return false;
          if (statusFilter === 'captured' && it.status !== 'captured') return false;
          if (statusFilter === 'pending' && it.status === 'captured') return false;
          return matchQ(it.name, it.category, it.subgroup, it.branch, it.details, it.context, it.warbond, it.manufacturer);
        });

        const shown = filtered.slice(0, visibleLimit);
        document.getElementById('results-meta').textContent =
          `Showing ${shown.length} of ${filtered.length} individual entries`;

        const wrap = document.getElementById('load-more-wrap');
        wrap.classList.toggle('hidden', shown.length >= filtered.length);

        const container = document.getElementById('archive-container');
        if (!shown.length) {
          container.innerHTML = '<div class="text-xs text-gray-400">No entries match the current filters.</div>';
          return;
        }

        // Group by Category > Subgroup
        const groups = new Map();
        shown.forEach(it => {
          const gKey = `${it.branch} // ${it.category} › ${it.subgroup || 'General'}`;
          if (!groups.has(gKey)) groups.set(gKey, []);
          groups.get(gKey).push(it);
        });

        container.innerHTML = [...groups.entries()].map(([gTitle, items]) => `
          <section class="space-y-3">
            <div class="border-b border-gray-800 pb-2 flex items-center justify-between">
              <h2 class="text-xs font-black uppercase tracking-widest text-yellow-400">${esc(gTitle)}</h2>
              <span class="text-[11px] font-mono text-gray-400">${items.length} entries</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              ${items.map(it => {
                const isCaptured = it.status === 'captured';
                return `
                  <article class="intel-card rounded-lg overflow-hidden flex flex-col cursor-pointer archive-card" data-id="${esc(it.id)}">
                    <div class="h-40 bg-black border-b border-gray-800 relative flex items-center justify-center overflow-hidden">
                      ${isCaptured
                        ? `<img src="${esc(it.image)}" alt="${esc(it.name)}" class="w-full h-full object-cover" />`
                        : `<div class="text-center px-3 space-y-1.5">
                             ${it.icon
                               ? `<img src="${esc(it.icon)}" alt="" class="w-12 h-12 object-contain mx-auto opacity-85" onerror="this.style.display='none'">`
                               : `<i class="fas fa-cube text-3xl text-gray-700"></i>`}
                             <div class="text-[10px] uppercase tracking-widest text-amber-400/80 font-bold">Pending 3D Render</div>
                             <div class="text-[9px] text-sky-400/80">${esc(it.context)}</div>
                           </div>`
                      }
                      <span class="absolute top-2 left-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${branchColors[it.branch] || ''}">
                        ${esc(it.branch)}
                      </span>
                      <span class="absolute top-2 right-2 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                        isCaptured ? 'bg-emerald-950/85 border border-emerald-700 text-emerald-300' : 'bg-gray-900/90 border border-gray-700 text-gray-400'
                      }">
                        ${isCaptured ? '3D Ready' : 'Pending'}
                      </span>
                    </div>
                    <div class="p-3.5 flex-1 flex flex-col gap-2">
                      <h3 class="text-xs font-black text-white uppercase leading-snug">${esc(it.name)}</h3>
                      ${it.manufacturer ? `<div class="text-[10px] font-bold text-amber-300/90"><i class="fas fa-industry mr-1"></i>${esc(it.manufacturer)}</div>` : ''}
                      <div class="flex flex-wrap gap-1">${quickStatBadges(it)}</div>
                      <p class="text-[11px] text-gray-400 leading-relaxed line-clamp-2 flex-1">${esc(it.details)}</p>
                      <div class="pt-2 border-t border-gray-800/80 flex items-center justify-between text-[10px] text-gray-500">
                        <span class="truncate max-w-[180px]">${esc(it.warbond || it.context)}</span>
                        <span class="text-sky-400 font-semibold shrink-0">Inspect <i class="fas fa-expand ml-0.5"></i></span>
                      </div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `).join('');

        document.querySelectorAll('.archive-card').forEach(card => {
          card.addEventListener('click', () => openLightbox(card.dataset.id));
        });
      }

      function openLightbox(id) {
        const it = ALL_ITEMS.find(x => x.id === id);
        if (!it) return;
        document.getElementById('lb-branch').textContent = `${it.branch} // ${it.category} › ${it.subgroup}`;
        document.getElementById('lb-title').textContent = it.name;
        document.getElementById('lb-details').textContent = it.details;

        const img = document.getElementById('lb-img');
        const vid = document.getElementById('lb-video');
        const ph = document.getElementById('lb-placeholder');
        const fbIcon = document.getElementById('lb-fallback-icon');
        const cubeIcon = document.getElementById('lb-cube-icon');

        vid.pause();
        vid.removeAttribute('src');
        vid.classList.add('hidden');

        if (it.video) {
          img.classList.add('hidden');
          ph.classList.add('hidden');
          vid.src = it.video;
          vid.classList.remove('hidden');
        } else if (it.status === 'captured') {
          img.src = it.image;
          img.classList.remove('hidden');
          ph.classList.add('hidden');
        } else {
          img.classList.add('hidden');
          ph.classList.remove('hidden');
          if (it.icon) {
            fbIcon.src = it.icon;
            fbIcon.classList.remove('hidden');
            cubeIcon.classList.add('hidden');
          } else {
            fbIcon.classList.add('hidden');
            cubeIcon.classList.remove('hidden');
          }
          document.getElementById('lb-context-badge').textContent = `Planned 3D Scene: ${it.context}`;
          document.getElementById('lb-unit-path').textContent = it.unitPath || it.image;
        }

        const loreWrap = document.getElementById('lb-lore-wrap');
        if (it.lore || it.manufacturer) {
          loreWrap.classList.remove('hidden');
          const mfgLine = it.manufacturer ? `Manufacturer: ${it.manufacturer}. ` : '';
          document.getElementById('lb-lore').textContent = mfgLine + (it.lore || '');
        } else {
          loreWrap.classList.add('hidden');
        }

        const viewerWrap = document.getElementById('lb-viewer-wrap');
        const mv = document.getElementById('lb-model-viewer');
        if (it.glb) {
          mv.setAttribute('src', it.glb);
          viewerWrap.classList.remove('hidden');
        } else {
          mv.removeAttribute('src');
          viewerWrap.classList.add('hidden');
        }

        const statsWrap = document.getElementById('lb-stats-wrap');
        const statsGrid = document.getElementById('lb-stats-grid');
        if (it.stats) {
          const s = it.stats;
          const fields = [
            ['Damage (Base)', s.base], ['Durable', s.durable], ['AP Direct', s.ap_direct], ['AP Slight / Large', `${s.ap_slight || '-'} / ${s.ap_large || '-'}`],
            ['Fire Rate (RPM)', s.rpm], ['Mag Size', s.mag_size], ['Mags (Start/Max)', `${s.mags_start || '-'} / ${s.mags_spare || '-'}`], ['Reload (Tac)', `${s.reload || '-'}s (${s.tactical_reload || '-'}s)`],
            ['Recoil (H/V)', `${s.recoil_h || '-'} / ${s.recoil_v || '-'}`], ['Ergonomics', s.ergonomics], ['Velocity (m/s)', s.velocity], ['Demolition', s.demolition],
            ['Stagger / Push', `${s.stagger || '-'} / ${s.push || '-'}`], ['Cooldown', s.stratagem_cooldown], ['Call-In', s.call_in], ['Uses', s.uses]
          ].filter(([, v]) => v && v !== '-' && v !== '- / -' && v !== '-s (-s)' && v !== 'null');
          if (fields.length) {
            statsWrap.classList.remove('hidden');
            statsGrid.innerHTML = fields.map(([k, v]) => `
              <div class="bg-black border border-gray-800 rounded p-2">
                <div class="text-[9px] uppercase text-gray-500 font-bold">${esc(k)}</div>
                <div class="text-xs font-mono text-white font-bold">${esc(v)}</div>
              </div>
            `).join('');
          } else {
            statsWrap.classList.add('hidden');
          }
        } else {
          statsWrap.classList.add('hidden');
        }

        document.getElementById('lightbox-modal').classList.remove('hidden');
      }

      function closeLightbox() {
        document.getElementById('lb-video').pause();
        document.getElementById('lightbox-modal').classList.add('hidden');
      }

      document.getElementById('lb-close').addEventListener('click', closeLightbox);
      document.getElementById('lightbox-modal').addEventListener('click', (e) => {
        if (e.target.id === 'lightbox-modal') closeLightbox();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeLightbox();
      });

      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeBranch = btn.dataset.branch;
          activeCategory = 'All';
          activeSubgroup = 'All';
          visibleLimit = 60;
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          renderFilters();
          renderGrid();
        });
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        visibleLimit = 60;
        renderGrid();
      });

      document.getElementById('status-filter').addEventListener('change', (e) => {
        statusFilter = e.target.value;
        visibleLimit = 60;
        renderGrid();
      });

      document.getElementById('btn-load-more').addEventListener('click', () => {
        visibleLimit += 60;
        renderGrid();
      });

      document.getElementById('btn-show-all').addEventListener('click', () => {
        visibleLimit = 99999;
        renderGrid();
      });

      fetch('../builder/data/bugs.json')
        .then(r => r.json())
        .then(data => {
          const statsMap = {};
          Object.entries(data.item_stats || {}).forEach(([k, v]) => {
            statsMap[String(k).toUpperCase()] = v;
          });
          const hdItems = (data.loadout_items || [])
            .filter(it => it.item && !String(it.item).startsWith('NO '))
            .map(it => mapLoadoutItem(it, statsMap));

          ALL_ITEMS = [...hdItems, ...MODEL_ENTRIES];
          updateCounts();
          renderFilters();
          renderGrid();
        })
        .catch(() => {
          updateCounts();
          renderFilters();
          renderGrid();
        });
    })();
  </script>
</body>
</html>
