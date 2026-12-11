<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Helldivers 2 Hub — Super Earth Corporations &amp; Manufacturers</title>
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
        <a href="../superearth/superearth.php" class="px-2.5 py-1.5 text-gray-400 hover:text-white transition-colors">Super Earth</a>
        <a href="../corporations/corporations.php" class="px-2.5 py-1.5 text-yellow-400 border-b-2 border-yellow-400">Corporations</a>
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
            Ministry of Prosperity // Corporate Registry &amp; Defense Contractors
          </p>
          <h1 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">
            Super Earth Corporations &amp; Manufacturers
          </h1>
        </div>
        <div class="relative w-full md:w-80">
          <i class="fas fa-search absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
          <input id="global-search" type="text" placeholder="Search Morgunson, Permacura, Stims, FRV..."
                 class="w-full bg-black border border-gray-700 rounded pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500" />
        </div>
      </div>

      <div class="flex items-center gap-6 overflow-x-auto text-xs font-bold uppercase tracking-widest">
        <button class="tab-btn active pb-3 shrink-0 flex items-center gap-2" data-tab="mega">
          <i class="fas fa-building text-yellow-400"></i> Mega-Corporations (8)
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="contractors">
          <i class="fas fa-industry text-red-400"></i> Arms Contractors (3)
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="minor">
          <i class="fas fa-store text-sky-400"></i> Colony &amp; Minor Corps (16)
        </button>
        <button class="tab-btn pb-3 shrink-0 flex items-center gap-2" data-tab="legacy">
          <i class="fas fa-landmark text-emerald-400"></i> HD1 Legacy &amp; Products
        </button>
      </div>
    </div>
  </div>

  <!-- Main Content -->
  <main class="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
    <section id="tab-mega" class="grid grid-cols-1 md:grid-cols-2 gap-4"></section>
    <section id="tab-contractors" class="hidden grid grid-cols-1 lg:grid-cols-3 gap-4"></section>
    <section id="tab-minor" class="hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"></section>
    <section id="tab-legacy" class="hidden grid grid-cols-1 md:grid-cols-2 gap-4"></section>
  </main>

  <script src="corporations_data.js"></script>
  <script>
    (() => {
      const D = window.CORPORATIONS_DATA;
      let activeTab = 'mega';
      let query = '';

      const esc = (s) => String(s || '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matchQ = (...fields) => !query || fields.some(f => String(f || '').toLowerCase().includes(query));

      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeTab = btn.dataset.tab;
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          ['mega', 'contractors', 'minor', 'legacy'].forEach(t =>
            document.getElementById('tab-' + t).classList.toggle('hidden', t !== activeTab)
          );
        });
      });

      document.getElementById('global-search').addEventListener('input', (e) => {
        query = e.target.value.trim().toLowerCase();
        renderAll();
      });

      function renderMajorCard(c) {
        return `
          <article class="intel-card rounded-lg p-5 border ${c.color} flex flex-col gap-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="text-[10px] font-bold uppercase tracking-wider text-gray-400">${esc(c.ministry)}</div>
                <h2 class="text-base font-black uppercase text-white">${esc(c.name)}</h2>
              </div>
              <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-black border border-gray-700 text-gray-300 shrink-0">${esc(c.industry)}</span>
            </div>
            <div class="text-xs italic text-amber-300/90 bg-black/50 border border-gray-800 rounded px-3 py-2">${esc(c.slogan)}</div>
            <p class="text-xs text-gray-300 leading-relaxed flex-1">${esc(c.lore)}</p>
            <div class="pt-2 border-t border-gray-800/80">
              <div class="text-[10px] uppercase tracking-wider text-gray-500 font-bold mb-1.5">Known Manufactured Products</div>
              <div class="flex flex-wrap gap-1.5">
                ${c.products.map(p => `<span class="px-2 py-0.5 rounded bg-black border border-gray-700 text-[11px] text-sky-300">${esc(p)}</span>`).join('')}
              </div>
            </div>
          </article>
        `;
      }

      function renderAll() {
        document.getElementById('tab-mega').innerHTML = D.mega
          .filter(c => matchQ(c.name, c.ministry, c.industry, c.slogan, c.lore, c.products.join(' ')))
          .map(renderMajorCard).join('');

        document.getElementById('tab-contractors').innerHTML = D.contractors
          .filter(c => matchQ(c.name, c.ministry, c.industry, c.slogan, c.lore, c.products.join(' ')))
          .map(renderMajorCard).join('');

        document.getElementById('tab-minor').innerHTML = D.minor
          .filter(m => matchQ(m.name, m.cat, m.detail))
          .map(m => `
            <article class="intel-card rounded-lg p-4 flex flex-col gap-2">
              <div class="text-[10px] uppercase tracking-wider text-sky-400 font-bold">${esc(m.cat)}</div>
              <h3 class="text-sm font-black text-white uppercase">${esc(m.name)}</h3>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(m.detail)}</p>
            </article>
          `).join('');

        document.getElementById('tab-legacy').innerHTML = D.legacy
          .filter(l => matchQ(l.name, l.role, l.detail))
          .map(l => `
            <article class="intel-card rounded-lg p-4 flex flex-col gap-2">
              <div class="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">${esc(l.role)}</div>
              <h3 class="text-sm font-black text-white uppercase">${esc(l.name)}</h3>
              <p class="text-xs text-gray-300 leading-relaxed">${esc(l.detail)}</p>
            </article>
          `).join('');
      }

      renderAll();
    })();
  </script>
</body>
</html>
