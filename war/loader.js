// loader.js — Galactic War Map: Phased Script Loader + Performance Bootstrap
// Injection strategy: fetch() + Babel.transform() per file.
// This bypasses the Babel MutationObserver entirely — no onload race conditions.

(function () {
    'use strict';

    // ── 1. Performance hints ──────────────────────────────────────────────────
    ['https://cdn.jsdelivr.net','https://fonts.googleapis.com',
     'https://fonts.gstatic.com','https://cdnjs.cloudflare.com'].forEach(origin => {
        const l = document.createElement('link');
        l.rel = 'preconnect'; l.href = origin; l.crossOrigin = '';
        document.head.appendChild(l);
    });

    // ── 2. Renderer + pool pre-configuration ─────────────────────────────────
    // These flags are read by each system when it initialises.
    // Setting them here guarantees they exist before any script loads.
    window.__RENDERER_HINTS = {
        powerPreference: 'high-performance',
        antialias:       true,
        pixelRatioMax:   1.5,
        shadowsEnabled:  false,
        maxTextureSize:  2048,
    };

    // Pool size overrides — read by ProjectilesFX.init, CounterEngine.init etc.
    // Centralising them here means you tune performance from one place.
    window.__POOL_CONFIG = {
        shotPool:      50,
        impactPool:    50,
        smokePool:     150,
        firePool:      50,
        gasPool:       50,
        ripplePool:    50,
        mushroomPool:  20,
        sporeTrail:    500,
        smokeTrail:    600,
        plasmaTrail:   500,
        arcTrail:      300,
        marksStandard: 200,
        marksScorch:   100,
        marksFire:     100,
        marksGas:      80,
        marksNuke:     20,
    };

    // Texture pre-fetch cache — populated here so planet_render.jsx
    // can skip the network round-trip on first LOD zoom.
    // Keys match the texture URLs used in biome configs.
    window.__TEXTURE_PREFETCH_DONE = false;
    const prefetchTextures = () => {
        // Fired after biomes.js loads so GALAXY_CONFIG exists.
        // Pre-fetches the most common biome textures into the browser cache.
        if (!window.GALAXY_CONFIG?.biomes) return;
        Object.values(window.GALAXY_CONFIG.biomes).forEach(biome => {
            if (!biome?.texture) return;
            const l = document.createElement('link');
            l.rel = 'prefetch'; l.as = 'image'; l.href = biome.texture;
            document.head.appendChild(l);
        });
        window.__TEXTURE_PREFETCH_DONE = true;
    };

    // ── 3. Loading screen ─────────────────────────────────────────────────────
    const overlay = document.createElement('div');
    overlay.id = 'galactic-loader';
    overlay.innerHTML = `
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap');
        #galactic-loader {
            position:fixed;inset:0;z-index:9999;
            display:flex;align-items:center;justify-content:center;
            pointer-events:none;transition:opacity 0.8s ease;
            font-family:'Inter',sans-serif;
            overflow:hidden;
        }
        @media (max-width:500px) {
            #galactic-loader { flex-direction:column;gap:20px;padding:16px; }
            .gl-left { margin-right:0 !important;min-width:0 !important; }
            .gl-right { min-width:0 !important;max-height:40vh;overflow-y:auto;width:100%; }
        }
        .gl-left {
            display:flex;flex-direction:column;align-items:center;
            margin-right:48px;min-width:160px;
        }
        /* Double solid-circle spinner — outer yellow, inner white counter-rotating */
        .gl-spinner { position:relative;width:68px;height:68px;margin-bottom:22px; }
        .gl-ring {
            position:absolute;border-radius:50%;
            border-style:solid;border-color:transparent;
        }
        .gl-ring-outer {
            inset:0;border-width:4px;
            border-top-color:#eab308;border-right-color:rgba(234,179,8,.2);
            animation:gl-spin 1.1s linear infinite;
        }
        .gl-ring-inner {
            inset:13px;border-width:3px;
            border-top-color:#ffffff;border-left-color:rgba(255,255,255,.15);
            animation:gl-spin .75s linear infinite reverse;
        }
        @keyframes gl-spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}

        .gl-title {
            font-size:11px;font-weight:500;letter-spacing:.22em;
            text-transform:uppercase;color:#ffffff;text-align:center;
        }
        .gl-subtitle {
            font-size:8px;font-weight:400;letter-spacing:.16em;
            text-transform:uppercase;color:rgba(255,255,255,.32);
            text-align:center;margin-top:5px;
        }
        .gl-bar-wrap {
            width:160px;height:2px;background:rgba(255,255,255,.07);
            border-radius:1px;margin-top:14px;overflow:hidden;
        }
        .gl-bar {
            height:100%;width:0%;border-radius:1px;
            background:linear-gradient(90deg,#ca8a04,#eab308,#fde047);
            transition:width .45s ease;box-shadow:0 0 8px rgba(234,179,8,.4);
        }
        .gl-current {
            font-size:8px;font-weight:400;letter-spacing:.12em;
            color:rgba(255,255,255,.32);text-align:center;
            margin-top:8px;min-height:13px;
        }
        .gl-err {
            font-size:7px;font-weight:400;letter-spacing:.09em;
            color:rgba(239,68,68,.8);text-align:center;
            margin-top:4px;min-height:12px;
        }
        /* Right panel */
        .gl-right{display:flex;flex-direction:column;gap:9px;min-width:230px;}
        .gl-prow{display:flex;flex-direction:column;gap:4px;}
        .gl-ph{display:flex;align-items:center;gap:7px;}
        .gl-dot{width:5px;height:5px;border-radius:50%;flex-shrink:0;
            background:rgba(255,255,255,.1);transition:background .3s,box-shadow .3s;}
        .gl-dot.active{background:#eab308;box-shadow:0 0 8px rgba(234,179,8,.9);
            animation:gl-dp .9s ease-in-out infinite;}
        .gl-dot.done{background:#22c55e;box-shadow:none;animation:none;}
        .gl-dot.error{background:#ef4444;box-shadow:0 0 5px rgba(239,68,68,.7);animation:none;}
        @keyframes gl-dp{0%,100%{box-shadow:0 0 5px rgba(234,179,8,.4)}50%{box-shadow:0 0 11px rgba(234,179,8,1)}}
        .gl-pname{font-size:8px;font-weight:500;letter-spacing:.15em;
            text-transform:uppercase;color:rgba(255,255,255,.18);transition:color .3s;}
        .gl-pname.active{color:rgba(255,255,255,.82);}
        .gl-pname.done{color:rgba(34,197,94,.65);}
        .gl-pname.error{color:rgba(239,68,68,.65);}
        .gl-pbwrap{height:1.5px;background:rgba(255,255,255,.05);
            border-radius:1px;overflow:hidden;margin-left:12px;}
        .gl-pb{height:100%;width:0%;border-radius:1px;transition:width .3s ease;}
        .gl-pb.active{background:rgba(234,179,8,.65);}
        .gl-pb.done{background:rgba(34,197,94,.55);width:100%;}
        .gl-pb.error{background:rgba(239,68,68,.45);}
        .gl-flist{margin-left:12px;display:flex;flex-wrap:wrap;gap:3px;}
        .gl-ftag{font-size:7px;font-weight:400;letter-spacing:.07em;
            padding:1px 5px;border-radius:2px;
            background:rgba(255,255,255,.03);color:rgba(255,255,255,.16);
            border:1px solid rgba(255,255,255,.06);transition:all .2s;}
        .gl-ftag.loading{background:rgba(234,179,8,.1);color:rgba(253,224,71,.8);
            border-color:rgba(234,179,8,.28);animation:gl-tp .8s ease-in-out infinite;}
        .gl-ftag.done{background:rgba(34,197,94,.09);color:rgba(74,222,128,.6);
            border-color:rgba(34,197,94,.18);animation:none;}
        .gl-ftag.error{background:rgba(239,68,68,.1);color:rgba(252,165,165,.65);
            border-color:rgba(239,68,68,.22);animation:none;}
        @keyframes gl-tp{0%,100%{opacity:.6}50%{opacity:1}}
    </style>
    <div class="gl-left">
        <div class="gl-spinner">
            <div class="gl-ring gl-ring-outer"></div>
            <div class="gl-ring gl-ring-inner"></div>
        </div>
        <div class="gl-title"    id="gl-title">Connecting</div>
        <div class="gl-subtitle" id="gl-sub">Galactic War Command</div>
        <div class="gl-bar-wrap"><div class="gl-bar" id="gl-bar"></div></div>
        <div class="gl-current"  id="gl-cur">&nbsp;</div>
        <div class="gl-err"      id="gl-err">&nbsp;</div>
    </div>
    <div class="gl-right" id="gl-phases"></div>
    `;
    document.body.appendChild(overlay);

    // ── 4. Phase definitions ──────────────────────────────────────────────────
    // [src, isModule(data-type=module), windowGlobal|null, label, timeoutMs]
    //
    // biomes.js — plain ES module (export default), no window.* assignment.
    //   globalCheck=null → resolve by timeout after fetch+execute.
    // scene/camera/raycaster — plain Babel, assign window.* directly.
    // counter_projectiles/destroyer_logic — ES module Babel (data-type=module).
    // ui.jsx, map.jsx, destroyer_audio — set multiple/no trackable globals → null.
    const PHASES = [
        { label:'Core Systems',  desc:'Loading core renderer',     pct:14, scripts:[
            ['asset_loader.js', true,  'AssetLoader',    'Asset Loader',   8000],
            ['biomes.js',       true,  null,             'Biomes',         600],
            ['scene.jsx',       false, 'SceneLogic',     'Scene',          8000],
            ['camera.jsx',      false, 'CameraLogic',    'Camera',         8000],
            ['raycaster.jsx',   false, 'RaycasterLogic', 'Raycaster',      8000],
        ]},
        { label:'Map Layer',     desc:'Building galactic map',      pct:28, scripts:[
            ['overlays.jsx',      false, 'Overlays',       'Overlays',       8000],
            ['supply_lines.jsx',  false, 'SupplyLines',    'Supply Lines',   8000],
            ['sectors.js',        false, 'Sectors',        'Sectors',        8000],
            ['lod.jsx',           false, 'LODLogic',       'LOD',            8000],
            ['planet_render.jsx', false, 'PlanetRenderer', 'Planet Renderer',8000],
        ]},
        { label:'UI Components', desc:'Loading interface',          pct:46, scripts:[
            ['ui.jsx',             false, null,             'UI',            500],
            ['news_bar.jsx',       false, 'NewsBar',        'News Bar',      8000],
            ['drone_overlay.jsx',  false, 'DroneOverlay',   'Drone',         8000],
            ['mobile.jsx',         false, 'MobileLayout',   'Mobile',        8000],
            ['settings.jsx',       false, 'MapSettings',    'Settings',      8000],
            ['war_path.jsx',       false, 'WarPath',        'War Path',      8000],
            ['war_summary.jsx',    false, 'WarSummary',     'War Summary',   8000],
            ['dss.jsx',            false, 'DSS',            'DSS',           8000],
            ['effects.jsx',        false, 'EffectsOverlay', 'Effects',       8000],
            ['galactic_stats.jsx', false, 'GalacticStats',  'Stats',         8000],
        ]},
        { label:'Fleet Systems', desc:'Arming fleet',               pct:66, scripts:[
            ['destroyers/destroyer_projectiles.jsx', false, 'ProjectilesFX', 'Projectiles',8000],
            ['destroyers/destroyer_audio.jsx',       false, null,             'Audio',       500],
            ['destroyers/marks.jsx',                 false, 'MarksEngine',    'Marks',      8000],
            ['destroyers/counter_projectiles.jsx',   true,  'CounterEngine',  'Counter',    8000],
            ['destroyers/destroyer_logic.jsx',       true,  'DestroyerLogic', 'Logic',      8000],
            ['destroyers/destroyers.jsx',            false, 'Destroyers',     'Destroyers', 8000],
        ]},
        { label:'World Detail',  desc:'Populating worlds',          pct:82, scripts:[
            ['galactic_overrides.jsx', true, 'GalacticOverrides', 'Overrides',       8000],
            ['structures.jsx',        true, 'Structures',       'Structures',       8000],
            ['regions.jsx',           true, 'Regions',          'Regions',          8000],
            ['weather.jsx',           true, 'Weather',           'Weather',          8000],
        ]},
        { label:'Entry Point',   desc:'Launching command centre',   pct:96, scripts:[
            ['map.jsx', true, null, 'Map', 5000],
        ]},
    ];

    // ── 5. Build phase DOM rows ───────────────────────────────────────────────
    const phaseList = document.getElementById('gl-phases');
    const rows = PHASES.map(phase => {
        const row  = document.createElement('div'); row.className  = 'gl-prow';
        const hdr  = document.createElement('div'); hdr.className  = 'gl-ph';
        const dot  = document.createElement('div'); dot.className  = 'gl-dot';
        const name = document.createElement('div'); name.className = 'gl-pname';
        name.textContent = phase.label;
        hdr.appendChild(dot); hdr.appendChild(name);
        const bw = document.createElement('div'); bw.className = 'gl-pbwrap';
        const b  = document.createElement('div'); b.className  = 'gl-pb';
        bw.appendChild(b);
        const fl = document.createElement('div'); fl.className = 'gl-flist';
        const tags = phase.scripts.map(([,,,label]) => {
            const t = document.createElement('div');
            t.className = 'gl-ftag'; t.textContent = label;
            fl.appendChild(t); return t;
        });
        row.appendChild(hdr); row.appendChild(bw); row.appendChild(fl);
        phaseList.appendChild(row);
        return { dot, name, bar: b, tags };
    });

    // ── 6. UI helpers ─────────────────────────────────────────────────────────
    const $ = id => document.getElementById(id);
    const setBar   = p => { $('gl-bar').style.width = p + '%'; };
    const setTitle = t => { $('gl-title').textContent = t; };
    const setSub   = t => { $('gl-sub').textContent = t; };
    const setCur   = t => { $('gl-cur').textContent = t || '\u00a0'; };
    const setErr   = t => { $('gl-err').textContent = t || '\u00a0'; };
    const setPhBar = (pi, p) => { if (!rows[pi].bar.className.includes('done')) rows[pi].bar.style.width = p + '%'; };
    const activatePh = pi => { rows[pi].dot.className='gl-dot active'; rows[pi].name.className='gl-pname active'; rows[pi].bar.className='gl-pb active'; };
    const donePh     = pi => { rows[pi].dot.className='gl-dot done';   rows[pi].name.className='gl-pname done';   rows[pi].bar.className='gl-pb done'; rows[pi].tags.forEach(t=>{if(!t.className.includes('error'))t.className='gl-ftag done';}); };
    const errPh      = pi => { rows[pi].dot.className='gl-dot error';  rows[pi].name.className='gl-pname error';  rows[pi].bar.className='gl-pb error'; };
    const dismiss    = () => { overlay.style.opacity='0'; setTimeout(()=>overlay.remove(),850); };

    // ── 7. Script injectors ───────────────────────────────────────────────────
    //
    // PLAIN MODULE (.js): native <script type="module">, no Babel.
    // biomes.js uses `export default` so GALAXY_CONFIG never appears on window —
    // resolve via onload + timeout, not by polling a global.
    //
    const injectPlainModule = (src, timeoutMs) => new Promise(resolve => {
        const s = document.createElement('script');
        s.type = 'module'; s.src = src;
        s.onload  = () => setTimeout(resolve, Math.min(timeoutMs, 600));
        s.onerror = () => { console.error('Loader: 404 or network error —', src); resolve(); };
        document.body.appendChild(s);
    });

    //
    // BABEL FILE (.jsx): fetch source → Babel.transform() → inject plain <script>.
    // This is Gemini's key insight and is the correct approach:
    // injecting <script type="text/babel"> relies on Babel's MutationObserver to
    // pick it up, which is unreliable for dynamically-added scripts in some browsers.
    // By calling Babel.transform() ourselves we control exactly when transpilation
    // happens and can poll for the window global immediately after.
    //
    const injectBabel = (src, isModule, globalCheck, timeoutMs) => new Promise(resolve => {
        fetch(src)
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status} — ${src}`);
                return res.text();
            })
            .then(code => {
                let transpiled;
                try {
                    // { modules: false } keeps import/export intact so the browser's
                    // native module system handles them (needed for data-type=module files)
                    transpiled = Babel.transform(code, {
                        presets: ['react', ['env', { modules: false }]]
                    }).code;
                } catch (err) {
                    console.error('Loader: Babel compile error —', src, err);
                    resolve(); return;
                }

                const s = document.createElement('script');
                if (isModule) s.type = 'module';
                s.textContent = transpiled;
                document.body.appendChild(s);

                if (!globalCheck) {
                    setTimeout(resolve, Math.min(timeoutMs, 300));
                    return;
                }

                // Poll for window global — script execution is synchronous for
                // non-module scripts, so the global is usually set immediately.
                // Module scripts execute async so we poll with back-off.
                const t0 = Date.now();
                const poll = () => {
                    if (window[globalCheck]) { resolve(); return; }
                    if (Date.now() - t0 >= timeoutMs) {
                        console.error(`Loader: timeout (${timeoutMs}ms) — window.${globalCheck} never set by ${src}`);
                        resolve(); return;
                    }
                    setTimeout(poll, 50);
                };
                setTimeout(poll, isModule ? 80 : 20);
            })
            .catch(err => {
                console.error('Loader: fetch failed —', src, err.message);
                resolve();
            });
    });

    const inject = (src, isModule, globalCheck, timeoutMs) =>
        src.endsWith('.js')
            ? injectPlainModule(src, timeoutMs)
            : injectBabel(src, isModule, globalCheck, timeoutMs);

    // ── 8. Execute phases ─────────────────────────────────────────────────────
    const run = async () => {
        setTitle('Connecting'); setSub('Galactic War Command'); setBar(3);
        let hadError = false;

        for (let pi = 0; pi < PHASES.length; pi++) {
            const phase = PHASES[pi];
            setTitle(phase.desc);
            setSub(`Phase ${pi+1} / ${PHASES.length}  —  ${phase.label}`);
            setBar(phase.pct);
            activatePh(pi);
            setErr('\u00a0');

            const phaseStart = pi === 0 ? 3 : PHASES[pi-1].pct;
            const phaseRange = phase.pct - phaseStart;
            let phaseErr = false;

            await Promise.all(phase.scripts.map(([src, isModule, globalCheck, label, timeoutMs], si) => {
                rows[pi].tags[si].className = 'gl-ftag loading';
                setCur(label + '\u2026');
                const t0 = Date.now();

                return inject(src, isModule, globalCheck, timeoutMs).then(() => {
                    const elapsed = Date.now() - t0;
                    const failed  = !!(globalCheck && !window[globalCheck] && elapsed >= timeoutMs - 100);

                    rows[pi].tags[si].className = failed ? 'gl-ftag error' : 'gl-ftag done';
                    if (failed) { setErr('\u26A0 Failed: ' + label); phaseErr = true; hadError = true; }

                    // Granular progress — count settled tags (done or error)
                    const settled = rows[pi].tags.filter(t => /done|error/.test(t.className)).length;
                    const within  = settled / phase.scripts.length;
                    setPhBar(pi, Math.round(within * 100));
                    setBar(Math.round(phaseStart + phaseRange * within));
                    setCur(label + (failed ? ' \u2717' : ' \u2713'));

                    // After biomes.js loads, pre-fetch textures in the background
                    if (src === 'biomes.js') prefetchTextures();
                });
            }));

            if (phaseErr) errPh(pi); else donePh(pi);
        }

        setTitle(hadError ? 'Deployed with warnings' : 'Deployed');
        setSub('Welcome, Helldiver');
        setBar(100);
        setCur(hadError ? 'Some modules failed — check console' : 'All systems online');
        if (!hadError) setErr('\u00a0');

        await new Promise(r => setTimeout(r, hadError ? 1500 : 500));
        dismiss();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run);
    } else {
        run();
    }

})();