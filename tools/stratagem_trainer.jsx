// stratagem_trainer.jsx
// Stratagem Trainer — animated controller-input guide.
// Left: one or many animated D-pads. Right: clickable stratagem list (shared tools data).
// Adjacent arrows = rolled (solid amber arc). Opposite arrows = lift (dot raises off the pad,
// shadow stays on the surface, straight shortest path). Taps pulse. Arrows depress on press.

(function () {
    // ---- geometry ----
    const C = 200, R = 100;
    const P = { U: [200, 100], R: [300, 200], D: [200, 300], L: [100, 200] };
    const ANG = { U: 0, R: 90, D: 180, L: 270 };
    const GLYPH = { U: '↑', R: '→', D: '↓', L: '←' };
    const INWARD = { U: [0, 9], R: [-9, 0], D: [0, -9], L: [9, 0] }; // depress direction (toward centre)

    // Fallback shown when a stratagem has no icon file — a dark rounded square with a
    // 3x3 dot grid (self-contained SVG data URI, so it needs no asset on disk).
    const FALLBACK_ICON = 'data:image/svg+xml,' + encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'>" +
        "<rect x='3' y='3' width='34' height='34' rx='8' fill='#17171a' stroke='#3a3a40' stroke-width='2'/>" +
        "<g fill='#5a5a63'>" +
        "<circle cx='14' cy='14' r='2.5'/><circle cx='20' cy='14' r='2.5'/><circle cx='26' cy='14' r='2.5'/>" +
        "<circle cx='14' cy='20' r='2.5'/><circle cx='20' cy='20' r='2.5'/><circle cx='26' cy='20' r='2.5'/>" +
        "<circle cx='14' cy='26' r='2.5'/><circle cx='20' cy='26' r='2.5'/><circle cx='26' cy='26' r='2.5'/>" +
        "</g></svg>"
    );
    window.FALLBACK_ICON = FALLBACK_ICON; // shared with the Stratagem Hero minigame

    // Neutral / mission stratagems: the ones you can't select in the builder (they come
    // with the mission, so they have no scores and aren't in the DB feed). Defined once
    // here and shared with Stratagem Hero via window.NEUTRAL_STRATAGEMS. Edit freely; icon
    // is the filename under common/icons/ (missing shows the default square), code is the arrows.
    const NEUTRAL_STRATAGEMS = [
        { name: 'Reinforce',        icon: 'reinforce.svg',        code: 'UDRLU' },
        { name: 'Resupply',         icon: 'resupply.svg',         code: 'DDUR' },
        { name: 'SOS Beacon',       icon: 'sos_beacon.svg',       code: 'UDRL' },
        { name: 'SEAF Artillery',   icon: 'seaf_artillery.svg',   code: 'RUUD' },
        { name: 'Hellbomb',         icon: 'hellbomb.svg',         code: 'DULDURDU' },
        { name: 'Eagle Rearm',      icon: 'eagle_rearm.svg',      code: 'UULUR' },
        { name: 'Super Earth Flag', icon: 'super_earth_flag.svg', code: 'DUDU' },
    ];
    window.NEUTRAL_STRATAGEMS = NEUTRAL_STRATAGEMS;

    function transition(a, b) {
        if (a === b) return { type: 'tap' };
        const d = ((ANG[b] - ANG[a]) + 360) % 360;
        if (d === 180) return { type: 'lift' };
        return { type: 'roll', sweep: (d === 90 ? 1 : 0) };
    }
    const rollPath = (a, b, sw) => 'M ' + P[a][0] + ' ' + P[a][1] + ' A ' + R + ' ' + R + ' 0 0 ' + sw + ' ' + P[b][0] + ' ' + P[b][1];
    const liftPath = (a, b) => 'M ' + P[a][0] + ' ' + P[a][1] + ' L ' + P[b][0] + ' ' + P[b][1]; // straight = shortest

    const DUR = { press: 430, roll: 620, lift: 440, tap: 680 };

    // ====================================================================
    // Single animated D-pad (self-contained timeline, drives its own SVG)
    // ====================================================================
    const DpadView = ({ strat, speed, loop }) => {
        const { useRef, useEffect } = React;
        const rootRef = useRef(null);
        const rawId = React.useId ? React.useId() : ('u' + Math.random().toString(36).slice(2));
        const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
        const seq = strat ? strat.sequence : null;

        useEffect(() => {
            const root = rootRef.current;
            if (!root || !seq || !seq.length) return;
            const q = (s) => root.querySelector(s);
            const inkG = q('.dpt-ink'), underG = q('.dpt-under');
            const thumb = q('.dpt-thumb'), dot = q('.dpt-dot'), shadow = q('.dpt-shadow');
            const pulse = q('.dpt-pulse');
            const arrows = {};
            root.querySelectorAll('.dpt-arrow').forEach(a => arrows[a.getAttribute('data-dir')] = a);
            const caps = {};
            root.querySelectorAll('.dpt-cap').forEach(c => caps[c.getAttribute('data-dir')] = c);
            const chips = root.querySelectorAll('.dpt-chip');
            const NS = 'http://www.w3.org/2000/svg';
            let raf = null, timers = [];
            const sp = () => Math.max(0.1, speed);

            // build steps
            const steps = [{ kind: 'press', dir: seq[0], idx: 0 }];
            for (let i = 1; i < seq.length; i++) {
                const t = transition(seq[i - 1], seq[i]);
                steps.push({ kind: t.type, from: seq[i - 1], to: seq[i], sweep: t.sweep, idx: i });
            }

            // geometry
            inkG.innerHTML = ''; underG.innerHTML = '';
            steps.forEach(s => {
                if (s.kind === 'roll' || s.kind === 'lift') {
                    const d = (s.kind === 'roll') ? rollPath(s.from, s.to, s.sweep) : liftPath(s.from, s.to);
                    const u = document.createElementNS(NS, 'path');
                    u.setAttribute('d', d); u.setAttribute('class', 'dpt-route-under dpt-' + s.kind);
                    underG.appendChild(u);
                    const p = document.createElementNS(NS, 'path');
                    p.setAttribute('d', d); p.setAttribute('class', 'dpt-route-ink dpt-' + s.kind);
                    if (s.kind === 'roll') p.setAttribute('stroke', 'url(#rg' + uid + ')');
                    inkG.appendChild(p);
                    s.ink = p; s.len = p.getTotalLength();
                    if (s.kind === 'roll') { p.style.strokeDasharray = s.len; p.style.strokeDashoffset = s.len; }
                    else { p.style.opacity = 0; }
                }
            });

            // visual helpers
            const setThumb = (x, y) => {
                thumb.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
                dot.setAttribute('transform', 'translate(0 0)');
                dot.setAttribute('r', 13); dot.style.filter = '';
                shadow.setAttribute('rx', 11); shadow.setAttribute('ry', 4); shadow.setAttribute('cy', 7); shadow.setAttribute('opacity', 0.55);
            };
            const setThumbLift = (x, y, rise) => {
                // Travel straight across the pad (no vertical bob = no visual arc). The lift is sold
                // purely by the dot growing + a shadow that drops away beneath it (rising toward camera).
                thumb.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
                dot.setAttribute('transform', 'translate(0 0)');
                dot.setAttribute('r', 13 + rise * 5);
                dot.style.filter = 'drop-shadow(0 ' + (3 + rise * 7) + 'px ' + (3 + rise * 7) + 'px rgba(0,0,0,0.6))';
                shadow.setAttribute('rx', 11 + rise * 10); shadow.setAttribute('ry', 4 + rise * 2.5);
                shadow.setAttribute('cy', 7 + rise * 6);
                shadow.setAttribute('opacity', 0.5 - rise * 0.3);
            };
            const lightArrow = (dir) => { for (const k in arrows) arrows[k].classList.remove('on'); arrows[dir].classList.add('on'); };
            const pressArrow = (dir) => {
                // depress the WHOLE button cap (housing face + chevron) into the pad, not just the triangle
                const tf = 'translate(' + INWARD[dir][0] + 'px,' + INWARD[dir][1] + 'px) scale(0.84)';
                const chev = arrows[dir].querySelector('.dpt-chev');
                const cap = caps[dir];
                if (cap) { cap.style.transform = tf; cap.style.fill = '#0d0d0f'; }
                if (chev) chev.style.transform = tf;
                const t = setTimeout(() => { if (cap) { cap.style.transform = ''; cap.style.fill = ''; } if (chev) chev.style.transform = ''; }, 190 / sp());
                timers.push(t);
            };
            const pulseAt = (dir) => {
                pulse.setAttribute('transform', 'translate(' + P[dir][0] + ' ' + P[dir][1] + ')');
                pulse.classList.remove('go'); pulse.getBoundingClientRect(); pulse.classList.add('go');
            };
            const lightChip = (idx) => {
                chips.forEach((c, i) => { c.classList.remove('active'); if (i < idx) c.classList.add('done'); else c.classList.remove('done'); });
                if (chips[idx]) chips[idx].classList.add('active');
            };
            // Every arrow landing: light it, depress the cap, fire a shockwave, advance the chip.
            const firePress = (dir, idx) => { lightArrow(dir); pressArrow(dir); pulseAt(dir); lightChip(idx); };
            const resetTrail = () => {
                steps.forEach(s => { if (s.ink) { if (s.kind === 'roll') s.ink.style.strokeDashoffset = s.len; else s.ink.style.opacity = 0; } s._lit = false; });
                chips.forEach(c => c.classList.remove('active', 'done'));
                for (const k in arrows) { arrows[k].classList.remove('on'); const ch = arrows[k].querySelector('.dpt-chev'); if (ch) ch.style.transform = ''; }
                for (const k in caps) { caps[k].style.transform = ''; caps[k].style.fill = ''; }
            };

            const dur = (s) => DUR[s.kind] / sp();

            function apply(s, t) {
                if (s.kind === 'press') {
                    setThumb(P[s.dir][0], P[s.dir][1]);
                    if (!s._lit) { firePress(s.dir, s.idx); s._lit = true; }
                } else if (s.kind === 'tap') {
                    // repeat on the same arrow: a brief release-and-press so two taps read as distinct
                    const rise = Math.sin(Math.PI * Math.min(1, t / 0.5)) * 0.45;
                    setThumbLift(P[s.to][0], P[s.to][1], rise);
                    if (t > 0.5 && !s._lit) { firePress(s.to, s.idx); s._lit = true; }
                } else if (s.kind === 'roll') {
                    const pt = s.ink.getPointAtLength(t * s.len);
                    setThumb(pt.x, pt.y);
                    s.ink.style.strokeDashoffset = s.len * (1 - t);
                    if (t > 0.9 && !s._lit) { firePress(s.to, s.idx); s._lit = true; }
                } else if (s.kind === 'lift') {
                    const pt = s.ink.getPointAtLength(t * s.len);
                    const rise = Math.sin(Math.PI * t);
                    setThumbLift(pt.x, pt.y, rise);
                    s.ink.style.opacity = Math.min(1, t * 1.5);
                    if (t > 0.9 && !s._lit) { firePress(s.to, s.idx); s._lit = true; }
                }
            }
            function finalize(s) {
                if (s.kind === 'roll' && s.ink) s.ink.style.strokeDashoffset = 0;
                if (s.kind === 'lift' && s.ink) { s.ink.style.opacity = 1; setThumb(P[s.to][0], P[s.to][1]); }
                if (!s._lit) { firePress(s.to || s.dir, s.idx); s._lit = true; }
            }

            let idx = 0, start = performance.now();
            resetTrail();
            setThumb(P[seq[0]][0], P[seq[0]][1]);

            function frame(now) {
                const s = steps[idx];
                const t = Math.min(1, (now - start) / dur(s));
                apply(s, t);
                if (t >= 1) {
                    finalize(s);
                    idx++;
                    if (idx >= steps.length) {
                        if (loop) {
                            const t2 = setTimeout(() => { resetTrail(); idx = 0; start = performance.now(); raf = requestAnimationFrame(frame); }, 900 / sp());
                            timers.push(t2);
                        }
                        return;
                    }
                    start = now;
                }
                raf = requestAnimationFrame(frame);
            }
            raf = requestAnimationFrame(frame);

            return () => { if (raf) cancelAnimationFrame(raf); timers.forEach(clearTimeout); };
        }, [strat, speed, loop]);

        // ---- render ----
        if (!strat) {
            return (
                <div className="dpt-cell" ref={rootRef}>
                    <div className="dpt-empty"><i className="fas fa-hand-pointer text-2xl opacity-40"></i><span>Pick a stratagem</span></div>
                </div>
            );
        }
        const chipEls = [];
        seq.forEach((d, i) => {
            chipEls.push(<span key={'c' + i} className="dpt-chip">{GLYPH[d]}</span>);
            if (i < seq.length - 1) {
                const t = transition(seq[i], seq[i + 1]);
                chipEls.push(<span key={'k' + i} className={'dpt-cc dpt-cc-' + t.type} title={t.type}></span>);
            }
        });
        return (
            <div className="dpt-cell" ref={rootRef}>
                <div className="dpt-name" title={strat.name}>
                    <img src={'../common/icons/' + strat.icon} className="dpt-ic" onError={(e) => { e.target.onerror = null; e.target.src = FALLBACK_ICON; }} />
                    <span className="dpt-nt">{strat.name}</span>
                </div>
                <svg viewBox="0 0 400 400" className="dpt-svg" preserveAspectRatio="xMidYMid meet">
                    <defs>
                        <linearGradient id={'rg' + uid} x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stopColor="#F59E0B" /><stop offset="1" stopColor="#EAB308" />
                        </linearGradient>
                        <radialGradient id={'tg' + uid} cx="0.35" cy="0.3" r="0.8">
                            <stop offset="0" stopColor="#fff7e0" /><stop offset="0.45" stopColor="#EAB308" /><stop offset="1" stopColor="#8a6508" />
                        </radialGradient>
                    </defs>
                    <circle cx="200" cy="200" r="168" fill="#0c0c0e" stroke="#1d1d20" strokeWidth="2" />
                    <circle cx="200" cy="200" r="100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1.5" strokeDasharray="2 8" />
                    {/* housing (static, recessed — revealed when a cap presses in) */}
                    <g fill="#131315" stroke="#2a2a2e" strokeWidth="2">
                        <rect x="160" y="74" width="80" height="252" rx="16" />
                        <rect x="74" y="160" width="252" height="80" rx="16" />
                    </g>
                    <rect x="172" y="172" width="56" height="56" rx="12" fill="#1c1c20" stroke="#2e2e33" strokeWidth="1.5" />
                    {/* pressable button caps (one per arm) */}
                    <g className="dpt-caps">
                        <rect className="dpt-cap" data-dir="U" x="168" y="80"  width="64" height="96" rx="12" />
                        <rect className="dpt-cap" data-dir="D" x="168" y="224" width="64" height="96" rx="12" />
                        <rect className="dpt-cap" data-dir="L" x="80"  y="168" width="96" height="64" rx="12" />
                        <rect className="dpt-cap" data-dir="R" x="224" y="168" width="96" height="64" rx="12" />
                    </g>
                    <g className="dpt-under"></g>
                    <g className="dpt-ink"></g>
                    <g className="dpt-arrow" data-dir="U"><polygon className="dpt-chev" points="200,92 186,118 214,118" /></g>
                    <g className="dpt-arrow" data-dir="R"><polygon className="dpt-chev" points="308,200 282,186 282,214" /></g>
                    <g className="dpt-arrow" data-dir="D"><polygon className="dpt-chev" points="200,308 186,282 214,282" /></g>
                    <g className="dpt-arrow" data-dir="L"><polygon className="dpt-chev" points="92,200 118,186 118,214" /></g>
                    {/* shockwave (positioned per press) */}
                    <g className="dpt-pulse"><circle className="dpt-ring" cx="0" cy="0" r="16" /><circle className="dpt-flash" cx="0" cy="0" r="16" /></g>
                    <g className="dpt-thumb" transform="translate(200 100)">
                        <ellipse className="dpt-shadow" cx="0" cy="7" rx="11" ry="4" fill="rgba(0,0,0,0.55)" />
                        <circle className="dpt-dot" cx="0" cy="0" r="13" fill={'url(#tg' + uid + ')'} stroke="#fff3cc" strokeWidth="1.5" />
                    </g>
                </svg>
                <div className="dpt-seq">{chipEls}</div>
            </div>
        );
    };

    // ====================================================================
    // Tool shell — controls, view grid, stratagem list
    // ====================================================================
    const CSS = `
    .dpt-root{--amber:#EAB308;--sky:#38BDF8;}
    .dpt-caption{text-align:center;max-width:640px;margin:0 auto 14px;font-size:12px;line-height:1.5;color:#9ca3af;}
    .dpt-controls{display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center;margin-bottom:14px;}
    .dpt-seg{display:flex;gap:2px;background:#0a0a0a;border:1px solid #333;border-radius:7px;padding:2px;}
    .dpt-seg button{padding:5px 12px;border:none;background:transparent;color:#71717a;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-radius:5px;cursor:pointer;transition:all .15s;}
    .dpt-seg button.on{background:rgba(234,179,8,.15);color:var(--amber);}
    .dpt-ctl{display:flex;align-items:center;gap:8px;font-size:11px;color:#71717a;text-transform:uppercase;letter-spacing:.06em;}
    .dpt-ctl input[type=range]{accent-color:var(--amber);width:120px;}
    .dpt-ctl .val{font-family:'JetBrains Mono',monospace;color:#e5e7eb;min-width:30px;text-align:right;}
    .dpt-chk{display:flex;align-items:center;gap:6px;cursor:pointer;}
    .dpt-chk input{accent-color:var(--amber);width:15px;height:15px;}
    .dpt-legend{display:flex;gap:14px;align-items:center;font-size:10px;color:#71717a;text-transform:uppercase;letter-spacing:.08em;}
    .dpt-legend b{display:inline-block;width:18px;height:0;margin-right:5px;vertical-align:middle;}
    .dpt-legend .lr{border-top:3px solid var(--amber);}
    .dpt-legend .ll{border-top:2px dashed var(--sky);}

    .dpt-grid{display:grid;gap:12px;flex:1 1 auto;min-height:0;}
    .dpt-cell{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;min-height:0;overflow:hidden;}
    .dpt-svg{flex:1 1 auto;min-height:0;width:100%;height:100%;display:block;overflow:visible;margin:0 auto;}
    .dpt-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#3f3f46;font-size:10px;text-transform:uppercase;letter-spacing:.12em;height:100%;width:100%;}
    .dpt-name{display:flex;flex:0 0 auto;align-items:center;justify-content:center;gap:7px;max-width:100%;}
    .dpt-ic{width:18px;height:18px;object-fit:contain;flex:0 0 18px;}
    .dpt-nt{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#e5e7eb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}

    .dpt-cap{fill:#242428;stroke:#333;stroke-width:1.5;transition:transform .09s ease, fill .12s ease;transform-box:fill-box;transform-origin:center;}
    .dpt-chev{fill:#6b6b73;transition:transform .09s ease, fill .15s ease;transform-box:fill-box;transform-origin:center;pointer-events:none;}
    .dpt-arrow.on .dpt-chev{fill:var(--amber);filter:drop-shadow(0 0 7px rgba(234,179,8,.9));}
    .dpt-route-under{fill:none;stroke-linecap:round;}
    .dpt-route-under.dpt-roll{stroke:rgba(234,179,8,.14);stroke-width:5;}
    .dpt-route-under.dpt-lift{stroke:rgba(56,189,248,.18);stroke-width:3;stroke-dasharray:3 7;}
    .dpt-route-ink{fill:none;stroke-linecap:round;}
    .dpt-route-ink.dpt-roll{stroke-width:6;filter:drop-shadow(0 0 5px rgba(234,179,8,.45));}
    .dpt-route-ink.dpt-lift{stroke:var(--sky);stroke-width:2.5;stroke-dasharray:4 6;filter:drop-shadow(0 0 5px rgba(56,189,248,.6));}
    .dpt-pulse{pointer-events:none;}
    .dpt-ring{fill:none;stroke:var(--amber);stroke-width:5;opacity:0;transform-box:fill-box;transform-origin:center;}
    .dpt-flash{fill:var(--amber);opacity:0;transform-box:fill-box;transform-origin:center;}
    .dpt-pulse.go .dpt-ring{animation:dptRing .52s ease-out;}
    .dpt-pulse.go .dpt-flash{animation:dptFlash .34s ease-out;}
    @keyframes dptRing{0%{opacity:.95;transform:scale(.2);stroke-width:6;}60%{opacity:.5;}100%{opacity:0;transform:scale(3);stroke-width:0.5;}}
    @keyframes dptFlash{0%{opacity:.55;transform:scale(.3);}100%{opacity:0;transform:scale(1.5);}}

    .dpt-seq{display:flex;flex:0 0 auto;flex-wrap:wrap;gap:3px;align-items:center;justify-content:center;margin-top:4px;max-height:28%;overflow:hidden;}
    .dpt-chip{min-width:20px;height:20px;padding:0 4px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;border-radius:5px;background:#161618;border:1px solid #3f3f46;color:#71717a;transition:all .18s;}
    .dpt-chip.done{color:var(--amber);border-color:rgba(234,179,8,.35);background:rgba(234,179,8,.06);}
    .dpt-chip.active{color:#111;background:var(--amber);border-color:var(--amber);box-shadow:0 0 10px rgba(234,179,8,.6);transform:translateY(-1px) scale(1.06);}
    .dpt-cc{width:8px;height:0;}
    .dpt-cc-roll{border-top:2px solid rgba(234,179,8,.55);}
    .dpt-cc-lift{border-top:2px dashed rgba(56,189,248,.75);}
    .dpt-cc-tap{border-top:2px dotted #52525b;}

    .dpt-list-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 8px;border-radius:6px;border:1px solid transparent;cursor:pointer;transition:all .12s;}
    .dpt-list-row:hover{background:rgba(255,255,255,0.04);}
    .dpt-list-row.sel{background:rgba(234,179,8,.08);border-color:rgba(234,179,8,.35);}
    .dpt-badge{flex:0 0 auto;width:16px;height:16px;border-radius:4px;background:var(--amber);color:#111;font-size:9px;font-weight:800;display:flex;align-items:center;justify-content:center;}
    `;

    const StratagemTrainer = () => {
        const { useState, useMemo } = React;

        const strats = useMemo(() => {
            const toStrat = s => ({
                name: s.name, icon: s.icon,
                sequence: String(s.code || '').toUpperCase().replace(/[^UDLR]/g, '').split('')
            });

            const raw = window.helldiversToolsData && window.helldiversToolsData.stratagems;
            let list = Array.isArray(raw) ? raw.map(toStrat).filter(s => s.sequence.length > 0) : [];

            // Merge the neutral stratagems in, deduped by name (so if one is ever added to
            // the DB too, it won't appear twice).
            const have = new Set(list.map(s => s.name.toUpperCase()));
            NEUTRAL_STRATAGEMS.map(toStrat).filter(s => s.sequence.length > 0).forEach(s => {
                if (!have.has(s.name.toUpperCase())) { list.push(s); have.add(s.name.toUpperCase()); }
            });

            list.sort((a, b) => a.name.localeCompare(b.name));
            return list;
        }, []);

        const [slots, setSlots] = useState(1);
        const [selected, setSelected] = useState(() => strats.length ? [strats[0]] : []);
        const [speed, setSpeed] = useState(1);
        const [loop, setLoop] = useState(true);
        const [search, setSearch] = useState('');

        const filtered = useMemo(() => strats.filter(s => s.name.toLowerCase().includes(search.toLowerCase())), [strats, search]);
        const selIndex = (s) => selected.findIndex(x => x.name === s.name);

        const clickStrat = (s) => {
            setSelected(prev => {
                if (slots === 1) return [s];
                const i = prev.findIndex(x => x.name === s.name);
                if (i >= 0) return prev.filter(x => x.name !== s.name);
                return [...prev, s].slice(-slots);
            });
        };
        const changeSlots = (n) => { setSlots(n); setSelected(prev => prev.slice(0, n)); };
        const cols = slots === 1 ? 1 : slots === 4 ? 2 : 3;
        const rows = slots === 1 ? 1 : slots === 4 ? 2 : 3;
        const cells = Array.from({ length: slots }, (_, i) => selected[i] || null);

        return (
            <div className="dpt-root animate-in fade-in duration-300">
                <style>{CSS}</style>

                {/* Caption */}
                <p className="dpt-caption">A visual showcasing the optimum method for entering stratagem codes on a console D-pad.</p>

                {/* Controls */}
                <div className="dpt-controls">
                    <div className="dpt-ctl">
                        <span>D-pads</span>
                        <div className="dpt-seg">
                            {[1, 4, 9].map(n => (
                                <button key={n} className={slots === n ? 'on' : ''} onClick={() => changeSlots(n)}>{n}</button>
                            ))}
                        </div>
                    </div>
                    <div className="dpt-ctl">
                        <span>Speed</span>
                        <input type="range" min="0.5" max="5" step="0.5" value={speed} onChange={e => setSpeed(parseFloat(e.target.value))} />
                        <span className="val">{speed}x</span>
                    </div>
                    <label className="dpt-ctl dpt-chk"><input type="checkbox" checked={loop} onChange={e => setLoop(e.target.checked)} /> Loop</label>
                    <div className="dpt-legend">
                        <span><b className="lr"></b>Roll</span>
                        <span><b className="ll"></b>Lift</span>
                    </div>
                </div>

                {/* Main grid: view + list — bound to the viewport so the page never scrolls */}
                <div className="grid grid-cols-1 lg:grid-cols-10 gap-4 lg:h-[calc(100vh-300px)] lg:min-h-[380px]">

                    {/* VIEW PANEL */}
                    <div className="lg:col-span-7 terminal-card flex flex-col min-h-0 overflow-hidden h-[70vh] lg:h-full">
                        <div className="dpt-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0,1fr))` }}>
                            {cells.map((s, i) => (
                                <DpadView key={'cell-' + i + '-' + (s ? s.name : 'empty')} strat={s} speed={speed} loop={loop} />
                            ))}
                        </div>
                    </div>

                    {/* LIST PANEL */}
                    <div className="lg:col-span-3 terminal-card flex flex-col min-h-0 h-[500px] lg:h-full">
                        <h3 className="t-subhead mb-2 text-center border-b border-[#333] pb-2">Stratagems</h3>
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search..."
                            className="w-full bg-gray-900 text-white text-xs p-2 rounded border border-gray-700 focus:border-amber-500 outline-none mb-1"
                        />
                        <p className="text-[9px] text-gray-600 font-mono uppercase mb-2 text-center">
                            {slots === 1 ? 'Click to view' : `Pick up to ${slots} · ${selected.length} selected`}
                        </p>
                        <div className="overflow-y-auto flex-grow pr-1 scroll-thin">
                            {filtered.map((s, i) => {
                                const si = selIndex(s);
                                return (
                                    <div key={i} className={'dpt-list-row' + (si >= 0 ? ' sel' : '')} onClick={() => clickStrat(s)}>
                                        <div className="flex items-center gap-2 min-w-0">
                                            {slots > 1 && si >= 0 && <span className="dpt-badge">{si + 1}</span>}
                                            <img src={`../common/icons/${s.icon}`} className="h-7 w-7 object-contain shrink-0" onError={e => { e.target.onerror = null; e.target.src = FALLBACK_ICON; }} />
                                            <span className="font-bold text-[11px] text-gray-300 uppercase tracking-tight truncate">{s.name}</span>
                                        </div>
                                        <div className="flex gap-0.5 shrink-0">
                                            {s.sequence.map((d, idx) => {
                                                const im = { U: 'fa-arrow-up', D: 'fa-arrow-down', L: 'fa-arrow-left', R: 'fa-arrow-right' };
                                                return <span key={idx} className="inline-flex items-center justify-center w-4 h-4 bg-gray-700 rounded text-gray-200 text-[8px]"><i className={'fas ' + im[d]}></i></span>;
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                            {filtered.length === 0 && <div className="text-center text-gray-600 text-xs py-6">No matches</div>}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    window.StratagemTrainer = StratagemTrainer;
})();