/**
 * war_perf.js — War Map Performance Profiler
 * 
 * USAGE: Add to war.php BEFORE loader.js:
 *   <script src="war_perf.js"></script>
 * 
 * Then open console and run:
 *   perf()          — prints a full report (copy/paste to chat)
 *   perf('live')    — shows live FPS overlay on screen
 *   perf('stop')    — stops live overlay
 *   perf('marks')   — shows which subsystems are slowest
 * 
 * Auto-captures for 20 seconds after the map finishes loading.
 */
(() => {
    const S = {
        frames: [],          // per-frame timing: { total, delta, ts }
        marks: {},           // named subsystem timings: { name: [durations] }
        longFrames: [],      // frames > 25ms
        freezes: [],         // frames > 100ms
        drawCalls: [],       // sampled every 60 frames
        triangles: [],
        textures: [],
        geometries: [],
        heapMB: [],
        startTime: 0,
        running: false,
        liveEl: null,
        liveRAF: null,
    };

    let frameCount = 0;

    // ── Hook into the animation loop ─────────────────────────────────────────
    // Wraps requestAnimationFrame globally to measure every frame
    const origRAF = window.requestAnimationFrame.bind(window);
    let lastFrameTS = 0;

    window.requestAnimationFrame = function(cb) {
        return origRAF(function(ts) {
            if (S.running) {
                const delta = lastFrameTS > 0 ? ts - lastFrameTS : 16;
                lastFrameTS = ts;

                const t0 = performance.now();
                cb(ts);
                const elapsed = performance.now() - t0;

                frameCount++;
                S.frames.push({ total: Math.round(elapsed * 100) / 100, delta: Math.round(delta * 10) / 10, ts: Math.round(ts) });

                if (elapsed > 25) {
                    S.longFrames.push({ ms: Math.round(elapsed * 10) / 10, at: Math.round(ts - S.startTime), delta: Math.round(delta) });
                    if (S.longFrames.length > 300) S.longFrames.shift();
                }
                if (elapsed > 100) {
                    S.freezes.push({ ms: Math.round(elapsed), at: Math.round(ts - S.startTime) });
                }

                // Sample Three.js stats every 60 frames
                if (frameCount % 60 === 0) sampleThreeJS();

                // Memory
                if (frameCount % 120 === 0 && performance.memory) {
                    S.heapMB.push(Math.round(performance.memory.usedJSHeapSize / 1048576));
                }

                // Cap stored frames (keep last 3000 = ~50 seconds at 60fps)
                if (S.frames.length > 3000) S.frames = S.frames.slice(-3000);
            } else {
                cb(ts);
            }
        });
    };

    // ── Named marks for subsystem profiling ──────────────────────────────────
    // Usage in your code: window.__PERF_START('planets'); ... window.__PERF_END('planets');
    window.__PERF_START = function(name) {
        if (!S.running) return;
        if (!S.marks['_active']) S.marks['_active'] = {};
        S.marks['_active'][name] = performance.now();
    };
    window.__PERF_END = function(name) {
        if (!S.running || !S.marks['_active']?.[name]) return;
        const dur = performance.now() - S.marks['_active'][name];
        if (!S.marks[name]) S.marks[name] = [];
        S.marks[name].push(Math.round(dur * 100) / 100);
        if (S.marks[name].length > 500) S.marks[name].shift();
        delete S.marks['_active'][name];
    };

    // ── Sample Three.js renderer info ────────────────────────────────────────
    function findRenderer() {
        if (window.__THREE_RENDERER) return window.__THREE_RENDERER;
        // Three.js stores properties on the canvas — scan for renderer-like objects
        var canvases = document.querySelectorAll('canvas');
        for (var i = 0; i < canvases.length; i++) {
            var c = canvases[i];
            var keys = Object.getOwnPropertyNames(c);
            for (var j = 0; j < keys.length; j++) {
                try {
                    var val = c[keys[j]];
                    if (val && val.info && typeof val.info.render === 'object') {
                        window.__THREE_RENDERER = val;
                        return val;
                    }
                } catch(e) {}
            }
        }
        return null;
    }

    function sampleThreeJS() {
        var r = findRenderer();

        if (r && r.info) {
            const ri = r.info;
            S.drawCalls.push(ri.render?.calls ?? 0);
            S.triangles.push(ri.render?.triangles ?? 0);
            S.textures.push(ri.memory?.textures ?? 0);
            S.geometries.push(ri.memory?.geometries ?? 0);
        }

        // Cap arrays
        [S.drawCalls, S.triangles, S.textures, S.geometries, S.heapMB].forEach(a => {
            if (a.length > 100) a.splice(0, a.length - 100);
        });
    }

    // ── Long Task Observer ───────────────────────────────────────────────────
    let longTasks = [];
    try {
        const obs = new PerformanceObserver(list => {
            if (!S.running) return;
            for (const e of list.getEntries()) {
                longTasks.push({ dur: Math.round(e.duration), at: Math.round(e.startTime) });
                if (longTasks.length > 100) longTasks.shift();
            }
        });
        obs.observe({ type: 'longtask', buffered: false });
    } catch(e) {}

    // ── Control ──────────────────────────────────────────────────────────────
    function start() {
        S.frames = []; S.longFrames = []; S.freezes = [];
        S.drawCalls = []; S.triangles = []; S.textures = []; S.geometries = []; S.heapMB = [];
        Object.keys(S.marks).forEach(k => { if (k !== '_active') delete S.marks[k]; });
        longTasks = [];
        frameCount = 0; lastFrameTS = 0;
        S.startTime = performance.now();
        S.running = true;

        console.log('%c[WarPerf] Recording for 20s — use the map normally.', 'color:#10b981;font-weight:bold');
        setTimeout(() => {
            if (S.running) {
                S.running = false;
                console.log('%c[WarPerf] Done. Type perf() to see results.', 'color:#eab308;font-weight:bold');
            }
        }, 20000);
    }

    function stop() { S.running = false; }

    // ── Report ───────────────────────────────────────────────────────────────
    function report() {
        const dur = (S.frames.length > 0 ? (S.frames[S.frames.length-1].ts - S.frames[0].ts) / 1000 : 0) || 1;
        const fps = S.frames.length / dur;

        // Frame time distribution
        const frameTimes = S.frames.map(f => f.total);
        const sorted = [...frameTimes].sort((a,b) => a - b);
        const p50 = sorted[Math.floor(sorted.length * 0.5)] || 0;
        const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
        const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
        const max = sorted[sorted.length - 1] || 0;
        const avg = frameTimes.reduce((a,b) => a+b, 0) / (frameTimes.length || 1);

        // Bucket long frames
        const buckets = { '25-33ms': 0, '33-50ms': 0, '50-100ms': 0, '100-250ms': 0, '250ms+': 0 };
        S.longFrames.forEach(f => {
            if (f.ms >= 250) buckets['250ms+']++;
            else if (f.ms >= 100) buckets['100-250ms']++;
            else if (f.ms >= 50) buckets['50-100ms']++;
            else if (f.ms >= 33) buckets['33-50ms']++;
            else buckets['25-33ms']++;
        });

        // Subsystem marks summary
        const marksSummary = {};
        Object.keys(S.marks).filter(k => k !== '_active').forEach(name => {
            const arr = S.marks[name];
            if (!arr.length) return;
            const s = [...arr].sort((a,b) => a - b);
            marksSummary[name] = {
                calls: arr.length,
                avg_ms: +(arr.reduce((a,b) => a+b, 0) / arr.length).toFixed(2),
                p95_ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(2),
                max_ms: +(s[s.length-1] || 0).toFixed(2),
                total_ms: +arr.reduce((a,b) => a+b, 0).toFixed(1),
            };
        });

        // Three.js stats
        const lastDC = S.drawCalls[S.drawCalls.length-1] || 'N/A';
        const lastTri = S.triangles[S.triangles.length-1] || 'N/A';
        const lastTex = S.textures[S.textures.length-1] || 'N/A';
        const lastGeo = S.geometries[S.geometries.length-1] || 'N/A';
        const peakDC = Math.max(...S.drawCalls, 0);
        const peakTri = Math.max(...S.triangles, 0);

        // Top 10 worst freezes
        const worstFreezes = [...S.freezes].sort((a,b) => b.ms - a.ms).slice(0, 10);

        // Find stutter clusters (3+ long frames within 2 seconds)
        const clusters = [];
        for (let i = 0; i < S.longFrames.length; i++) {
            const cluster = [S.longFrames[i]];
            for (let j = i+1; j < S.longFrames.length && S.longFrames[j].at - S.longFrames[i].at < 2000; j++) {
                cluster.push(S.longFrames[j]);
            }
            if (cluster.length >= 3) {
                clusters.push({ count: cluster.length, start_ms: cluster[0].at, worst_ms: Math.max(...cluster.map(c => c.ms)) });
                i += cluster.length - 1;
            }
        }

        const output = {
            summary: {
                duration_sec: +dur.toFixed(1),
                total_frames: S.frames.length,
                avg_fps: +fps.toFixed(1),
                frame_time_avg_ms: +avg.toFixed(2),
                frame_time_p50_ms: +p50.toFixed(2),
                frame_time_p95_ms: +p95.toFixed(2),
                frame_time_p99_ms: +p99.toFixed(2),
                frame_time_max_ms: +max.toFixed(2),
                long_frames_25ms: S.longFrames.length,
                freezes_100ms: S.freezes.length,
                stutter_clusters: clusters.length,
                memory_mb: S.heapMB.length ? S.heapMB[S.heapMB.length-1] : 'N/A',
                memory_peak_mb: S.heapMB.length ? Math.max(...S.heapMB) : 'N/A',
                device: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
                screen: window.innerWidth + 'x' + window.innerHeight,
                gpu: getGPU(),
            },
            frame_buckets: buckets,
            threejs: {
                draw_calls_last: lastDC,
                draw_calls_peak: peakDC || 'N/A',
                triangles_last: lastTri,
                triangles_peak: peakTri || 'N/A',
                textures: lastTex,
                geometries: lastGeo,
            },
            subsystems: marksSummary,
            worst_freezes: worstFreezes,
            stutter_clusters: clusters.slice(0, 5),
            long_tasks_browser: longTasks.slice(-15),
        };

        const json = JSON.stringify(output, null, 2);
        console.log('%c╔══════════════════════════════════════╗', 'color:#eab308');
        console.log('%c║   WAR MAP PERFORMANCE REPORT         ║', 'color:#eab308;font-size:13px;font-weight:bold');
        console.log('%c╚══════════════════════════════════════╝', 'color:#eab308');
        console.log(json);
        console.log('%cCopy: right-click JSON above → "Copy string contents"', 'color:#666');
        console.log('%cOr run: copy(perf("json"))', 'color:#666');
        return output;
    }

    function getGPU() {
        try {
            const c = document.createElement('canvas');
            const gl = c.getContext('webgl2') || c.getContext('webgl');
            if (!gl) return 'unknown';
            const ext = gl.getExtension('WEBGL_debug_renderer_info');
            return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
        } catch(e) { return 'unknown'; }
    }

    // ── Live FPS overlay ─────────────────────────────────────────────────────
    function showLive() {
        if (S.liveEl) return;
        S.liveEl = document.createElement('div');
        S.liveEl.id = 'perf-live';
        S.liveEl.style.cssText = 'position:fixed;top:8px;left:8px;z-index:99999;background:rgba(0,0,0,0.85);border:1px solid rgba(234,179,8,0.3);padding:8px 12px;border-radius:4px;font:11px/1.4 "Inter",monospace;color:#eab308;pointer-events:none;min-width:160px';
        document.body.appendChild(S.liveEl);

        let frames = 0, lastTime = performance.now();
        function tick() {
            frames++;
            const now = performance.now();
            if (now - lastTime >= 500) {
                const fps = Math.round(frames / ((now - lastTime) / 1000));
                const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : '?';
                const dc = S.drawCalls.length ? S.drawCalls[S.drawCalls.length-1] : '?';
                S.liveEl.innerHTML = `<b>${fps}</b> FPS &nbsp; <span style="color:#666">|</span> &nbsp;${mem}MB &nbsp; <span style="color:#666">|</span> &nbsp;${dc} draws`;
                frames = 0; lastTime = now;
            }
            S.liveRAF = requestAnimationFrame(tick);
        }
        S.liveRAF = requestAnimationFrame(tick);
    }

    function hideLive() {
        if (S.liveEl) { S.liveEl.remove(); S.liveEl = null; }
        if (S.liveRAF) cancelAnimationFrame(S.liveRAF);
    }

    // ── Public API ───────────────────────────────────────────────────────────
    window.perf = function(cmd) {
        if (cmd === 'live')  { showLive(); return 'Live overlay enabled'; }
        if (cmd === 'stop')  { hideLive(); stop(); return 'Stopped'; }
        if (cmd === 'start') { start(); return 'Recording...'; }
        if (cmd === 'json')  { return JSON.stringify(report(), null, 2); }
        if (cmd === 'marks') {
            const m = {};
            Object.keys(S.marks).filter(k => k !== '_active').forEach(name => {
                const arr = S.marks[name];
                if (!arr.length) return;
                const s = [...arr].sort((a,b) => a-b);
                m[name] = { avg: +(arr.reduce((a,b)=>a+b,0)/arr.length).toFixed(2) + 'ms', max: +s[s.length-1].toFixed(2) + 'ms', calls: arr.length };
            });
            console.table(m);
            return m;
        }
        return report();
    };

    // ── Expose renderer hook ─────────────────────────────────────────────────
    // Call from map.jsx after creating the renderer:
    //   window.__THREE_RENDERER = renderer;
    // This lets us read renderer.info for draw calls/triangles/memory

    // Auto-start when map loads (loader.js fires 'map-ready' or we wait for canvas)
    const waitForCanvas = () => {
        if (document.querySelector('canvas')) {
            setTimeout(start, 2000); // Let the map settle
        } else {
            setTimeout(waitForCanvas, 500);
        }
    };
    if (document.readyState === 'complete') waitForCanvas();
    else window.addEventListener('load', waitForCanvas);

})();