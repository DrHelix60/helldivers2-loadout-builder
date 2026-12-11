<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <title>Builder</title>
    
    <!-- Tailwind CSS -->
<link rel="stylesheet" href="tailwind-built.css?v=1790988830">    
    <!-- React & ReactDOM — PRODUCTION builds -->
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
    
    <!-- Babel for JSX transpilation -->
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>

    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="../styles/styles.css?v=1774393696">

    <!-- Builder-specific static CSS — Tailwind JIT fallbacks, 3D prism structure,
         Safari arbitrary-class safety net. MUST load before React renders. -->


    <!-- HTML to Image (For Infographic Export) -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.11/html-to-image.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels@2.2.0/dist/chartjs-plugin-datalabels.min.js"></script>

    <!-- CRITICAL LAYOUT CSS — Loaded before Tailwind/React to prevent layout blow-up on 
         back-navigation (iOS Safari bfcache may not re-run Tailwind CDN's MutationObserver,
         leaving dynamically-rendered classes like h-12 without generated CSS). 
         These plain CSS rules guarantee the height chain is always constrained. -->
    <style>
        html, body {
            margin: 0; padding: 0;
            width: 100%; height: 100%;
            overflow: hidden;
            overscroll-behavior: none;
        }
        /* body is flex-col with nav above #root. 
           Replicate Tailwind flex-1 + min-h-0 so #root fills remaining space, not full viewport. */
        body { display: flex; flex-direction: column; }
        #root {
            width: 100%;
            flex: 1 1 0%;
            min-height: 0;
            overflow: hidden;
            position: relative;
        }
        /* Defensive cap: dropdown icons must never exceed their container */
        .dropdown-icon-cap { max-height: 52px; }
    </style>

    <!-- iOS Safari bfcache fix: force full reload on back-navigation.
         Safari restores pages from memory but Tailwind CDN's JIT observer 
         may not reconnect, leaving React-rendered classes without CSS. -->
    <script>
        window.addEventListener('pageshow', function(e) {
            if (e.persisted) window.location.reload();
        });
    </script>

</head>
<body class="h-full w-screen overflow-hidden flex flex-col bg-[#050505]">

    <!-- SPLASH SCREEN -->
    <!-- SPLASH SCREEN: BUILDER NOTES & POLLS -->

<style>
    #builder-splash-screen { font-family: 'Inter', sans-serif; }

    .sn-item {
        display: flex; align-items: baseline; gap: 14px;
        padding: 9px 2px; border-bottom: 1px solid rgba(255,255,255,0.05);
        font-size: 13px; color: #cfcfcf; line-height: 1.5;
    }
    .sn-item:last-child { border-bottom: none; }
    .sn-tag {
        flex-shrink: 0; width: 82px; text-align: right;
        font-size: 10px; font-weight: 800; letter-spacing: 0.12em;
        text-transform: uppercase; color: #eab308;
    }
    .sn-item b { color: #ffffff; font-weight: 600; }
    .sn-beta { color: #eab308; font-weight: 700; font-size: 10px; letter-spacing: 0.05em; }

    .btn-poll-dynamic {
        padding: 4px 8px !important; gap: 8px; justify-content: flex-start;
        text-transform: uppercase; font-weight: 500; min-height: 52px;
    }

    @media (max-width: 768px) {
        #builder-splash-screen .splash-content { width: 96vw !important; max-height: 92vh !important; }
        #splash-footer { padding: 0.75rem !important; max-height: 50% !important; }
        #poll-question-text { font-size: 0.8rem !important; }
        .sn-item { gap: 10px; }
        .sn-tag { width: 62px; }
        .btn-poll-dynamic { gap: 6px !important; min-height: 46px; }
        .btn-poll-dynamic img { width: 2rem !important; height: 2rem !important; }
        .btn-poll-dynamic span { font-size: 11px !important; }
    }
</style>

<div id="builder-splash-screen" class="splash-screen" style="display: flex;">
    <div class="splash-content" style="display:flex;flex-direction:column;overflow:hidden;padding:0;max-height:85vh;">

        <!-- SCROLLABLE CONTENT -->
        <div style="overflow-y:auto;padding:2rem 2.25rem;flex:1;" class="thin-scrollbar">

            <!-- Header -->
            <div style="margin-bottom:1.5rem;">
                <h2 style="margin:0;font-size:1.7rem;font-weight:800;letter-spacing:-0.02em;text-transform:uppercase;color:#fff;line-height:1;">
                    Builder <span style="color:#eab308;">Notes</span>
                </h2>
                <div style="font-size:10px;color:#6b7280;margin-top:8px;letter-spacing:0.25em;font-weight:700;">21 / 10 / 2026</div>
            </div>

            <!-- Disclaimer -->
            <div style="color:#9ca3af;font-size:11px;line-height:1.6;border-left:2px solid #eab308;padding:2px 0 2px 12px;margin-bottom:1.75rem;">
                All builds are viable on max difficulty &mdash; skill and teamwork matter most. This tool is for fun; run whatever loadout you enjoy.
            </div>

            <!-- Updates -->
            <div style="font-size:10px;font-weight:800;letter-spacing:0.25em;text-transform:uppercase;color:#6b7280;margin-bottom:6px;">Latest Updates</div>
            <div>
                <div class="sn-item"><span class="sn-tag">Warbond</span><span><b>Scope of Authority</b> warbond items added, <span class="sn-beta">scores to follow</span>.</span></div>
                <div class="sn-item"><span class="sn-tag">Warbond</span><span><b>Ironclad Democracy</b> warbond items added &mdash; <span class="sn-beta">scores to follow</span>.</span></div>
                <div class="sn-item"><span class="sn-tag">New Chart</span><span><b>Enemy Weights</b> chart added &mdash; see the light / medium / heavy threat split and per-enemy influence.</span></div>
                <div class="sn-item"><span class="sn-tag">Stats</span><span><b>Armour Passives</b> view shows per-weapon reload, ammo and ergo gains for Siege-Ready, Epaulettes and True Grit.</span></div>
                <div class="sn-item"><span class="sn-tag">Range</span><span><b>Range chart</b> now models beams, arcs, flame / gas, sentries and beacon strikes &mdash; far more weapons plot correctly.</span></div>
                <div class="sn-item"><span class="sn-tag">Weapons</span><span><b>Chargeup &amp; round-by-round reload</b> stats added (Epoch, Railgun, shotguns, revolvers and more).</span></div>
                <div class="sn-item"><span class="sn-tag">Mobile</span><span><b>Advanced stats</b> now work on mobile, with a <b>component switcher</b> for multi-part weapons.</span></div>
                <div class="sn-item"><span class="sn-tag">Field</span><span><b>Field Stats</b> chart now colour-bands the light / medium / heavy enemy zones.</span></div>
                <div class="sn-item"><span class="sn-tag">Profile</span><span>Clearer <b>tempo, noise, surge &amp; danger</b> descriptions on the operational charts.</span></div>
                <div class="sn-item"><span class="sn-tag">Scores</span><span>Weapon description &amp; score updates &mdash; energy weapons, grenade launcher, Accelerator Rifle.</span></div>
            </div>

        </div>

        <!-- FOOTER: polls / close (IDs consumed by the script below) -->
        <div id="splash-footer" style="padding:1.25rem 1.75rem;border-top:1px solid rgba(255,255,255,0.06);background:rgba(0,0,0,0.5);flex-shrink:0;max-height:38%;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;" class="thin-scrollbar">

            <div id="footer-loading" class="text-center text-gray-600 text-[10px] uppercase tracking-[0.4em] font-black">
                <i class="fas fa-circle-notch fa-spin mr-3"></i> Loading...
            </div>

            <div id="footer-poll" style="display:none;" class="w-full">
                <div class="flex flex-col mb-4">
                    <span style="font-size:9px;color:#eab308;font-weight:900;letter-spacing:0.25em;margin-bottom:5px;">Answer to proceed &middot; results in the Polls tab</span>
                    <h3 id="poll-question-text" class="text-sm font-bold text-white uppercase tracking-wide leading-tight"></h3>
                </div>
                <div id="poll-options-container" class="grid gap-3"></div>
            </div>

            <div id="footer-final" style="display:none;text-align:center;">
                <button id="close-builder-splash-btn" class="btn-standard btn-type-1" style="font-size:1.05rem;padding:0.8rem 3rem;letter-spacing:0.1em;">
                    Go To Builder <i class="fas fa-terminal ml-3 text-sm opacity-50"></i>
                </button>
                <div id="no-polls-note" style="display:none;font-size:10px;color:#6b7280;margin-top:12px;letter-spacing:0.05em;">(no polls currently active)</div>
            </div>

        </div>
    </div>
</div>

<script>
    window.splashPolls = [];

    document.addEventListener('DOMContentLoaded', () => {
        const splashScreen = document.getElementById('builder-splash-screen');
        const storageKey = 'builder-splash-notes';
        const votedKey = 'votedPolls';

        const getVotedData = () => {
            try { return JSON.parse(localStorage.getItem(votedKey) || '{}'); } catch (e) { return {}; }
        };
        const saveVotedMatchup = (pollId, itemA, itemB) => {
            const data = getVotedData();
            if (typeof data[pollId] !== 'object') data[pollId] = {};
            data[pollId][[itemA, itemB].sort().join('_vs_')] = true;
            localStorage.setItem(votedKey, JSON.stringify(data));
        };
        const saveVotedStandard = (pollId) => {
            const data = getVotedData();
            data[pollId] = true;
            localStorage.setItem(votedKey, JSON.stringify(data));
        };
        function closeSplash() {
            if (splashScreen) {
                splashScreen.style.opacity = '0';
                splashScreen.style.pointerEvents = 'none';
                setTimeout(() => { splashScreen.style.display = 'none'; }, 400);
            }
        }

        
        if (sessionStorage.getItem(storageKey)) {
            closeSplash();
            return;
        }

        const footerLoading = document.getElementById('footer-loading');
        const footerPoll = document.getElementById('footer-poll');
        const footerFinal = document.getElementById('footer-final');
        const questionText = document.getElementById('poll-question-text');
        const optionsContainer = document.getElementById('poll-options-container');
        let currentPoll = null, voteData = null;

        const createOptionButton = (text, icon, onClick, totalOptions) => {
            const btn = document.createElement('button');
            let iconSizeClass = 'w-12 h-12', textSizeClass = '!text-[14px]';
            if (totalOptions > 8) { iconSizeClass = 'w-8 h-8'; textSizeClass = '!text-[11px]'; }
            else if (totalOptions > 4) { iconSizeClass = 'w-10 h-10'; textSizeClass = '!text-[12px]'; }
            btn.className = `btn-standard btn-type-1 btn-poll-dynamic w-full ${textSizeClass} flex items-center gap-3`;
            let iconHtml = (icon && icon !== 'empty.png') ? `<img src="../common/icons/${icon}" class="${iconSizeClass} object-contain">` : '';
            btn.innerHTML = `${iconHtml}<span>${text}</span>`;
            btn.onclick = onClick;
            return btn;
        };

        const showFinal = () => {
            footerLoading.style.display = 'none';
            footerPoll.style.display = 'none';
            footerFinal.style.display = 'block';
            const note = document.getElementById('no-polls-note');
            if (note) note.style.display = (!window.splashPolls || window.splashPolls.length === 0) ? 'block' : 'none';
        };

        const renderRandomPoll = () => {
            const votedData = getVotedData();
            const candidates = [];
            (window.splashPolls || []).forEach(p => {
                if (p.mode === 'elo') {
                    const factions = (p.multi_faction && p.faction_pools) ? Object.keys(p.faction_pools) : ['none'];
                    factions.forEach(f => {
                        const pool = f === 'none' ? p.pool : p.faction_pools[f];
                        const keys = Object.keys(pool || {});
                        if (keys.length < 2) return;
                        const unvotedPairs = [];
                        const pollKey = p.id + (f !== 'none' ? '_' + f : '');
                        const pollVotes = (typeof votedData[pollKey] === 'object') ? votedData[pollKey] : {};
                        for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
                            const pairKey = [keys[i], keys[j]].sort().join('_vs_');
                            if (!pollVotes[pairKey]) unvotedPairs.push([keys[i], keys[j]]);
                        }
                        if (unvotedPairs.length > 0) candidates.push({ poll: p, faction: f, pool, pairs: unvotedPairs, pollKey });
                    });
                } else {
                    if (!votedData[p.id] && p.options && p.options.length >= 2)
                        candidates.push({ poll: p, faction: p.faction || 'none', isStandard: true, pollKey: p.id });
                }
            });

            if (!candidates.length) { showFinal(); return; }

            const choice = candidates[Math.floor(Math.random() * candidates.length)];
            currentPoll = choice.poll;
            optionsContainer.innerHTML = '';
            try {
                if (!choice.isStandard) {
                    const pair = choice.pairs[Math.floor(Math.random() * choice.pairs.length)];
                    if (Math.random() > 0.5) pair.reverse();
                    optionsContainer.className = 'grid grid-cols-2 gap-4';
                    pair.forEach((item, idx) => optionsContainer.appendChild(
                        createOptionButton(item, choice.pool[item].icon, () => handleVote(idx, item, pair, choice.faction), 2)
                    ));
                    voteData = { poll_id: choice.poll.id, mode: 'elo' };
                } else {
                    const count = currentPoll.options.length;
                    optionsContainer.className = `grid grid-cols-${Math.min(count,2)} md:grid-cols-${Math.min(count,4)} ${count===2?'gap-4':'gap-3'}`;
                    currentPoll.options.forEach((opt, idx) => optionsContainer.appendChild(
                        createOptionButton(opt, currentPoll.icons?.[idx], () => handleVote(idx, opt, null, choice.faction), count)
                    ));
                    voteData = { poll_id: choice.poll.id, mode: 'standard' };
                }
                const factionLabel = (choice.faction !== 'none') ? ` [<span style="color:#facc15;">${choice.faction.toUpperCase()}</span>]` : '';
                questionText.innerHTML = currentPoll.question + factionLabel;
                footerLoading.style.display = 'none';
                footerPoll.style.display = 'block';
            } catch (e) { showFinal(); }
        };

        const handleVote = (choiceIndex, choiceText, pair = null, faction = 'none') => {
            if (!currentPoll || !voteData) return;
            const trackingId = voteData.poll_id + (faction !== 'none' ? '_' + faction : '');
            if (voteData.mode === 'elo' && pair) saveVotedMatchup(trackingId, pair[0], pair[1]);
            else saveVotedStandard(trackingId);
            const payload = { poll_id: voteData.poll_id, faction, mode: voteData.mode };
            if (voteData.mode === 'elo' && pair) { payload.winner = choiceText; payload.loser = choiceIndex === 0 ? pair[1] : pair[0]; }
            else payload.index = choiceIndex;
            fetch('../polls/polls.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});
            sessionStorage.setItem(storageKey, '1');
            closeSplash();
        };

        const finalCloseBtn = document.getElementById('close-builder-splash-btn');
        if (finalCloseBtn) finalCloseBtn.onclick = () => { sessionStorage.setItem(storageKey, '1'); closeSplash(); };
        renderRandomPoll();
    });
</script>
    <!-- Desktop Navigation -->
    <div class="hidden md:block w-full shrink-0 z-50">
        <!-- Added Font Awesome for icons -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
<!-- Guarantee styles2.css loads correctly on all subpages using the path prefix and styles folder -->
<link rel="stylesheet" href="../styles/styles.css">

<style>
    /* Layout-specific navigation adjustments */
    #nav-wrapper {
        align-items: stretch !important;
        padding-bottom: 0 !important; 
    }

    #main-nav-slider {
        position: relative; /* Essential for absolute highlight positioning */
        gap: 1.5rem;
        padding: 0.5rem 0.5rem 0 0.5rem !important; 
        overflow-x: auto;
        scrollbar-width: none;
        -ms-overflow-style: none;
        justify-content: flex-start !important;
        width: 100%;
        align-items: flex-end !important; 
    }
    #main-nav-slider::-webkit-scrollbar { display: none; }
    
    #main-nav-slider .underline-option {
        font-size: 11px !important;
        white-space: nowrap;
        padding-bottom: 8px !important; 
        position: relative;
        z-index: 100;
    }
    
    #main-nav-slider .underline-option i {
        font-size: 14px !important;
    }

    /* Disable CSS pseudo-element ONLY on the active item since we use the sliding JS highlight below.
       This allows the CSS hover underline to show up for non-active items. */
    #main-nav-slider .underline-option.active::after {
        display: none !important;
    }

    /* The Thicker Sliding Highlight Line */
    #nav-highlight {
        position: absolute;
        bottom: -1px; /* Overlaps the bottom border exactly */
        left: 0;
        height: 4px; /* Thicker line */
        background-color: #eab308; /* Amber */
        transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        z-index: 50;
        pointer-events: none;
    }

    /* Fix for Announcement text overflowing horizontally */
    .announcement-expanded {
        white-space: normal !important;
        overflow-wrap: break-word;
        word-wrap: break-word;
        box-sizing: border-box;
    }

    @media (max-width: 1100px) {
        #nav-wrapper { flex-direction: column; align-items: stretch; padding-top: 8px; }
        .announcement-box { margin-left: 0; width: 100%; }
    }
</style>

<div id="nav-wrapper">
    <!-- Animated Data Stream Background -->
    <div class="data-stream-container">
                    <div class="data-stream" style="
                top: 6%;
                animation-duration: 4.7s;
                animation-delay: 5.8s;
            "></div>
                    <div class="data-stream" style="
                top: 69%;
                animation-duration: 5.6s;
                animation-delay: 3.1s;
            "></div>
                    <div class="data-stream" style="
                top: 51%;
                animation-duration: 5.1s;
                animation-delay: 4.6s;
            "></div>
                    <div class="data-stream" style="
                top: 14%;
                animation-duration: 3.1s;
                animation-delay: 0.2s;
            "></div>
                    <div class="data-stream" style="
                top: 51%;
                animation-duration: 3.7s;
                animation-delay: 1.9s;
            "></div>
                    <div class="data-stream" style="
                top: 14%;
                animation-duration: 6s;
                animation-delay: 6s;
            "></div>
                    <div class="data-stream" style="
                top: 27%;
                animation-duration: 4.8s;
                animation-delay: 6s;
            "></div>
                    <div class="data-stream" style="
                top: 19%;
                animation-duration: 4.9s;
                animation-delay: 3.3s;
            "></div>
            </div>
    
    <!-- Underline Switcher Navigation -->
    <nav class="underline-switcher-container z-100" id="main-nav-slider">
        <!-- Cross-Page Dynamic Highlight Bar -->
        <div id="nav-highlight"></div>

                                <a href="../index.php" class="underline-option " title="Return to the home page">
                                    <i class="fas fa-home"></i>
                            </a>
                                <a href="../builder/builder.php" class="underline-option active" title="Create &amp; analyse loadouts">
                                    <span>Builder</span>
                            </a>
                                <a href="../stats/stats.php" class="underline-option " title="View detailed item statistics">
                                    <span>Stats</span>
                            </a>
                                <a href="../rankings/rankings.php" class="underline-option " title="See community item rankings">
                                    <span>Rankings</span>
                            </a>
                                <a href="../enemies/enemies.php" class="underline-option " title="Browse the bestiary">
                                    <span>Enemies</span>
                            </a>
                                <a href="../missions/missions.php" class="underline-option " title="Plan missions &amp; planetary intel">
                                    <span>Missions</span>
                            </a>
                                <a href="../seaf/seaf.php" class="underline-option " title="SEAF units, technology &amp; DSS">
                                    <span>SEAF &amp; DSS</span>
                            </a>
                                <a href="../ship/ship.php" class="underline-option " title="Ship modules &amp; warbond arsenal">
                                    <span>Ship &amp; Unlocks</span>
                                </a>
                                <a href="../mechanics/mechanics.php" class="underline-option " title="Armor pen, demolition force &amp; status effects">
                                    <span>Mechanics</span>
                                </a>
                                <a href="../superearth/superearth.php" class="underline-option " title="Super Earth 3D visual archive">
                                    <span>Super Earth</span>
                                </a>
                                <a href="../corporations/corporations.php" class="underline-option " title="Super Earth corporations &amp; manufacturers">
                                    <span>Corporations</span>
                                </a>
                                <a href="../simulator/simulator.php" class="underline-option " title="Test loadouts in simulations">
                                    <span>Simulator</span>
                            </a>
                                <a href="../featured/featured.php" class="underline-option " title="View featured community builds">
                                    <span>Featured</span>
                            </a>
                                <a href="../theory/theory.php" class="underline-option " title="Read guides &amp; theorycrafts">
                                    <span>Theory</span>
                            </a>
                                <a href="../war/war.php" class="underline-option " title="Check the Galactic War status">
                                    <span>War</span>
                            </a>
                                <a href="../tools/tools.php" class="underline-option " title="Calculators &amp; other tools">
                                    <span>Tools</span>
                            </a>
                                <a href="../feedback/feedback.php" class="underline-option " title="Leave feedback &amp; suggestions">
                                    <span>Feedback</span>
                            </a>
                                <a href="../polls/polls.php" class="underline-option " title="View poll data">
                                    <span>Polls</span>
                            </a>
                                <a href="../resources/resources.php" class="underline-option " title="External links &amp; resources">
                                    <span>Resources</span>
                            </a>
            </nav>

    <div class="announcement-box" id="announcement-box">
        <span class="announcement-icon">&#128226;</span>
        <div class="announcement-text-wrapper" id="announcement-wrapper">
            <span class="announcement-text" id="announcement-text">
                24/10/2026: Scope Of Authority Warbond items (and scores) added + QoL changes!            </span>
        </div>
        <div class="announcement-expanded">
            <p>- <span class="text-yellow-400 font-bold">Scope Of Authority</span> warbond items added (scores added).<br>
<p>- <span class="text-yellow-400 font-bold">Ironclad Democracy</span> warbond scores added.<br>
<p>- <span class="text-yellow-400 font-bold">Randomiser menu</span> ordered alphabetically and split into warbonds and campaigns.<br>

<p>- Added <span class="text-yellow-400 font-bold">Advanced Stats mode</span> and <span class="text-yellow-400 font-bold">Additional tooltip explanations for metrics</span> to assist.<br>
<p>- Stats page Field Stats now <span class="text-yellow-400 font-bold">sortable</span> eg order items by highest hunter scores.<br>
<br>
<p>- Join the <span class="text-yellow-400 font-bold">Discord</span> here for the latest updates: <a href="https://discord.gg/rtvGNdYhKX" target="_blank" class="hover:text-yellow-400 underline">https://discord.gg/rtvGNdYhKXF</a></p><div class="border-t border-gray-600 pt-2 mt-2"><span class="mos-trigger text-orange-400 italic cursor-pointer hover:text-teal-200 transition-colors font-bold text-[10px] tracking-wider"><i class="fas fa-atom mr-1"></i> CITIZEN NOTICE: MINISTRY OF SCIENCE RECRUITMENT DRIVE. CLICK TO VERIFY APTITUDE!</span></div></p>        </div>
    </div>
</div>

<!-- MINISTRY OF SCIENCE - DARK FLUID ENERGY REPORT & DIRECTIONAL PUZZLE -->
<!-- Included via PHP require in nav.php -->

<style>
    /* --- THEME: DARK WEB POST (Black, Orange, White) --- */
    #mos-ad-modal .article-page {
        background-color: rgba(20, 20, 20, 0.4); 
        backdrop-filter: blur(8px);
        border: 1px solid #ff5722;
        color: #e5e5e5; 
        font-family: 'Inter', sans-serif;
        padding: 30px;
        width: 100%;
        max-width: 950px; 
        max-height: 90vh;
        overflow-y: auto; 
        display: flex;
        flex-direction: column;
        border-radius: 4px; 
        box-shadow: 0 0 40px rgba(0,0,0,0.9), inset 0 0 20px rgba(0,0,0,0.5);
    }
    
    /* Custom Scrollbar */
    #mos-ad-modal .article-page::-webkit-scrollbar {
        width: 4px;
    }
    #mos-ad-modal .article-page::-webkit-scrollbar-thumb {
        background: #ff5722;
        border-radius: 2px;
    }
    
    #mos-ad-modal {
        background-color: rgba(0, 0, 0, 0.7); 
    }

    .article-header {
        border-bottom: 2px solid #ff5722; 
        padding-bottom: 10px;
        margin-bottom: 15px;
        text-align: left;
        flex-shrink: 0;
    }

    .article-header h1 {
        font-size: 1.8rem;
        font-weight: 800;
        color: #ffffff;
        text-transform: uppercase;
        letter-spacing: 1px;
        line-height: 1;
        text-shadow: 0 0 10px rgba(255, 87, 34, 0.3);
    }

    .article-header p {
        font-size: 0.8rem;
        color: #ff5722;
        margin-top: 5px;
        font-weight: 600;
        letter-spacing: 2px;
    }

    .article-layout {
        display: grid;
        grid-template-columns: 3fr 1fr; 
        gap: 30px;
        overflow: visible; 
        flex-grow: 1;
    }

    @media (max-width: 768px) {
        .article-layout {
            grid-template-columns: 1fr; 
            display: flex;
            flex-direction: column;
        }
        
        /* Renamed from .ad-section to .sidebar-layout */
        .sidebar-layout {
            flex-direction: row; 
            flex-wrap: wrap;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px dashed #333;
        }
        
        /* Renamed from .ad-box to .info-module */
        .info-module {
            flex: 1;
            min-width: 120px;
        }
    }
    
    .main-article {
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
    }

    .main-article h2 {
        font-size: 1.1rem;
        color: #ff5722;
        margin-top: 15px;
        margin-bottom: 5px;
        border-bottom: 1px dashed #444;
        padding-bottom: 2px;
        text-transform: uppercase;
    }
    
    .article-text {
        font-size: 0.8rem;
        line-height: 1.4;
        color: #ccc;
        margin-bottom: 5px;
        text-align: justify;
    }

    /* --- PUZZLE ELEMENTS --- */
    .directional-node {
        color: #ff5722;
        font-weight: bold;
        cursor: pointer;
        padding: 0 2px;
        transition: all 0.2s;
        display: inline-block;
        user-select: none;
    }

    .directional-node:hover {
        color: #fff;
        text-shadow: 0 0 8px #ff5722;
        transform: scale(1.2);
    }
    
    .directional-node.active {
        color: #34d399; 
        text-shadow: 0 0 8px #34d399;
    }

    /* --- SIDEBAR SECTION (Renamed to avoid AdBlock) --- */
    .sidebar-layout {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding-top: 5px;
    }
    
    /* Renamed from .ad-box */
    .info-module {
        background-color: rgba(0, 0, 0, 0.6); 
        border: 1px solid #333;
        padding: 10px;
        text-align: center;
        font-size: 0.7rem;
        color: #888;
        border-radius: 2px;
        transition: border-color 0.2s;
    }
    
    .info-module:hover {
        border-color: #555;
    }

    /* --- THEMATIC ADMIN BUTTON --- */
    #admin-access-panel {
        opacity: 0;
        transition: opacity 0.5s ease-in;
        pointer-events: none;
        text-align: center;
        margin-top: auto;
        padding-top: 10px;
        border-top: 1px solid #333;
    }

    #admin-access-panel.revealed {
        opacity: 1;
        pointer-events: auto;
    }

    .admin-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: 2px solid #ff5722;
        color: #ff5722;
        font-family: 'Courier New', monospace;
        font-weight: 700;
        font-size: 0.9rem;
        padding: 10px 30px;
        text-transform: uppercase;
        letter-spacing: 2px;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        position: relative;
        overflow: hidden;
        cursor: pointer;
        box-shadow: 0 0 10px rgba(255, 87, 34, 0.1);
    }

    .admin-btn::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: #ff5722;
        transition: left 0.3s ease-in-out;
        z-index: -1;
    }

    .admin-btn:hover {
        color: #000;
        box-shadow: 0 0 20px rgba(255, 87, 34, 0.6);
    }

    .admin-btn:hover::before {
        left: 0;
    }

    .admin-btn i {
        margin-right: 10px;
    }

    #sequence-feedback {
        font-family: 'Courier New', monospace;
        font-size: 0.75rem; 
        border-bottom: 1px solid #333; 
        padding-bottom: 5px;
        margin-bottom: 10px;
    }
</style>

<div id="mos-ad-modal" class="fixed inset-0 z-[100] hidden flex items-center justify-center p-4 backdrop-blur-md">
    
    <div class="article-page">
        
        <button id="close-mos-ad" class="absolute top-4 right-4 text-gray-500 hover:text-white z-[60] text-2xl font-bold leading-none">&times;</button>

        <div class="article-header">
            <h1>CLASSIFIED LOG 2.1 <span class="directional-node" data-direction="UP">&#9650;</span></h1>
            <p>REF: CHIMERA-DF // EYES ONLY</p>
        </div>
        
        <div class="article-layout">
            
            <div class="main-article">
                <p id="sequence-feedback" style="color:#666;">[SYSTEM: IDLE]</p>

                <h2>1. Extraction Protocol</h2>
                <p class="article-text">Dark Fluid (DF) harvested from Illuminates is non-baryonic. Containment utilizes a modified Quantum Capture Array to siphon life-force without energy collapse. Zero entropy must be maintained. Anomalies are corrected via shunt sequence. Redirect resources to containment module <span class="directional-node" data-direction="RIGHT">&#9654;</span> for stabilization.</p>

                <h2>2. Yield Analysis</h2>
                <p class="article-text">Yield correlates with subject distress. Stabilization shows rapid contraction followed by linear decay. Maximum yield occurs at contraction curve flattening (Sub-Group Delta). Target state achieved by tracking decay trend <span class="directional-node" data-direction="DOWN" data-seq-index="2">&#9660;</span>.</p>
                
                <h2 style="color:#e5e5e5;">3. Security Cascade</h2>
                <p class="article-text">Admin access requires a four-step cascade. Authorization level 2 requires system confirmation <span class="directional-node" data-direction="DOWN" data-seq-index="3">&#9660;</span>. Data leakage currently trending <span class="directional-node" data-direction="DOWN" data-seq-index="4">&#9660;</span> towards archival storage. Risk: Minimal.</p>
            </div>
            
            <!-- Renamed Class: sidebar-layout -->
            <div class="sidebar-layout">
                <!-- Renamed Class: info-module -->
                <div class="info-module">
                    <p style="color:#ff5722; font-weight:bold;">HYPER RATIONS 3.0</p>
                    <p>Now with 20% more density!</p>
                </div>

                <div class="info-module">
                    <p style="color:#ffffff; font-weight:bold;">CAREER TRACK</p>
                    <p>Predictive Analysts Needed.</p>
                </div>
                
                <!-- Renamed ID: puzzle-module -->
                <div class="info-module" id="puzzle-module" style="border-color: #ff5722;">
                    <div style="font-size:0.7rem; font-weight:bold; color:#ff5722; margin-bottom: 2px;">
                        SYS DIAGNOSTICS
                    </div>
                    <p style="font-size: 0.65rem; color:#bbb;">Integrity: Nominal</p>
                    <div style="font-size: 0.7rem; margin-top: 5px; color:#e5e5e5; display: flex; justify-content: space-between;">
                        <span>Entropy: Stable</span>
                        <span class="directional-node" data-direction="DOWN" data-seq-index="4">&#9660;</span>
                    </div>
                </div>

                <div class="info-module">
                    <p style="color:#ff5722; font-weight:bold;">LOYALTY INDEX</p>
                    <p>Upgrade your score today.</p>
                </div>
            </div>
            
        </div>
        
        <div id="admin-access-panel">
            <a href="../admin/admin.php" class="admin-btn">
                <i class="fas fa-terminal"></i> OVERRIDE DETECTED
            </a>
        </div>
    </div>
</div>

<script>
(function() {
    const MODAL_ID = 'mos-ad-modal';
    const TRIGGER_CLASS = 'mos-trigger'; 
    const TARGET_SEQUENCE = ['UP', 'RIGHT', 'DOWN', 'DOWN', 'DOWN']; 

    let currentSequence = [];
    let isPuzzleSolved = false;
    let sequenceNodes = []; 

    const getElements = () => ({
        modal: document.getElementById(MODAL_ID),
        sequenceFeedback: document.getElementById('sequence-feedback'), 
        adminPanel: document.getElementById('admin-access-panel'),
        allNodes: document.querySelectorAll('.directional-node')
    });

    function updateStatus() {
        const statusElement = getElements().sequenceFeedback;
        
        if (currentSequence.length === 0) {
            statusElement.innerHTML = "[SYSTEM: IDLE]"; 
            statusElement.style.color = '#666';
            return;
        }

        const currentDisplay = currentSequence.map(d => {
            switch (d) {
                case 'UP': return '&#9650;';
                case 'RIGHT': return '&#9654;';
                case 'DOWN': return '&#9660;';
                default: return '?';
            }
        }).join(' ');
        
        statusElement.innerHTML = `[INPUT]: ${currentDisplay}`;
        statusElement.style.color = '#ff5722';
    }
    
    function resetPuzzle() {
        currentSequence = [];
        isPuzzleSolved = false;
        sequenceNodes.forEach(node => node.classList.remove('active'));
        updateStatus();
        getElements().adminPanel.classList.remove('revealed');
    }

    function handleNodeClick(e) {
        if (isPuzzleSolved) return;
        const node = e.target.closest('.directional-node');
        if (!node) return;
        
        const direction = node.getAttribute('data-direction');
        const expectedDirection = TARGET_SEQUENCE[currentSequence.length];

        if (direction === expectedDirection) {
            currentSequence.push(direction);
            
            node.classList.add('active');
            setTimeout(() => {
                if (!isPuzzleSolved) node.classList.remove('active');
            }, 200);

            updateStatus();

            if (currentSequence.length === TARGET_SEQUENCE.length) {
                isPuzzleSolved = true;
                const statusEl = getElements().sequenceFeedback;
                statusEl.innerHTML = "[ACCESS GRANTED] LEVEL 4 AUTHORIZATION CONFIRMED.";
                statusEl.style.color = '#34d399';
                
                getElements().adminPanel.classList.add('revealed');
                sequenceNodes.forEach(n => n.classList.add('active'));
            }
        } else {
            getElements().sequenceFeedback.innerHTML = `[ERR]: PATTERN MISMATCH. PURGING...`;
            getElements().sequenceFeedback.style.color = '#ef4444';
            setTimeout(resetPuzzle, 800);
        }
    }

    function setupListeners() {
        const elements = getElements();
        sequenceNodes = Array.from(elements.allNodes); 
        
        elements.modal?.removeEventListener('click', handleNodeClick); 
        elements.modal?.addEventListener('click', handleNodeClick); 

        resetPuzzle(); 
    }

    function initModal() {
        const elements = getElements();
        const modal = elements.modal;

        if (modal) {
            if (modal.parentNode !== document.body) {
                document.body.appendChild(modal);
            }
            modal.classList.remove('hidden');
            setupListeners();
        }
    }

    document.body.addEventListener('click', function(e) {
        if (e.target.closest('.' + TRIGGER_CLASS)) {
            e.preventDefault();
            if (document.getElementById(MODAL_ID)) initModal(); 
        }
    });
    
    document.getElementById('close-mos-ad')?.addEventListener('click', () => { 
        getElements().modal?.classList.add('hidden'); 
    });
    
    document.getElementById(MODAL_ID)?.addEventListener('click', (e) => { 
        const modal = getElements().modal;
        if (modal && e.target === modal) modal.classList.add('hidden'); 
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            getElements().modal?.classList.add('hidden');
        }
    });

    document.addEventListener('DOMContentLoaded', setupListeners);
})();
</script>
<script>
document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. Position Tactical Slider Highlight with Cross-Page Persistence ---
    const activateNavSlider = () => {
        const container = document.getElementById('main-nav-slider');
        const highlight = document.getElementById('nav-highlight');
        // Updated to query '.underline-option' to match HTML
        const activeOption = container?.querySelector('.underline-option.active');
        const allOptions = container?.querySelectorAll('.underline-option');

        if (activeOption && highlight) {
            const prevPosRaw = sessionStorage.getItem('nav_prev_pos');
            
            if (prevPosRaw) {
                const prev = JSON.parse(prevPosRaw);
                sessionStorage.removeItem('nav_prev_pos'); 

                highlight.style.transition = 'none';
                highlight.style.width = prev.width + 'px';
                highlight.style.transform = `translateX(${prev.left}px)`;

                highlight.offsetHeight; 

                highlight.style.transition = ''; 
                highlight.style.width = activeOption.offsetWidth + 'px';
                highlight.style.transform = `translateX(${activeOption.offsetLeft}px)`;
            } else {
                highlight.style.width = activeOption.offsetWidth + 'px';
                highlight.style.transform = `translateX(${activeOption.offsetLeft}px)`;
            }

            activeOption.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
            
            allOptions.forEach(opt => {
                opt.addEventListener('click', () => {
                    const state = {
                        left: activeOption.offsetLeft,
                        width: activeOption.offsetWidth
                    };
                    sessionStorage.setItem('nav_prev_pos', JSON.stringify(state));
                });
            });
        }
    };

    // --- 2. Setup Smooth Scrolling Marquee for Announcements ---
    const setupMarquee = () => {
        const textEl = document.getElementById('announcement-text');
        const wrapper = document.getElementById('announcement-wrapper');
        
        if (textEl && wrapper) {
            textEl.classList.remove('scrolling-text');
            if (textEl.scrollWidth > wrapper.clientWidth) {
                const distance = wrapper.clientWidth - textEl.scrollWidth;
                textEl.style.setProperty('--scroll-dist', `${distance}px`);
                const animDuration = Math.max(4, Math.abs(distance) / 15); 
                textEl.style.animationDuration = `${animDuration}s`;
                textEl.classList.add('scrolling-text');
            }
        }
    };

    activateNavSlider();
    setupMarquee();
    
    // Re-run safely after fonts/DOM settle
    setTimeout(() => { activateNavSlider(); setupMarquee(); }, 100);
    setTimeout(() => { activateNavSlider(); setupMarquee(); }, 500);

    window.addEventListener('resize', () => {
        activateNavSlider();
        setupMarquee();
    });
});
</script>    </div>

    <!-- Mobile Navigation -->
    <div class="block md:hidden w-full shrink-0 z-50">
        <!-- Mobile: Orb Navigation Component -->
<style>
    /* Mobile Orb Menu Styles */
    #orb-menu-button {
        box-shadow: 0 0 15px 3px rgba(251, 191, 36, 0.6), 0 0 5px 1px rgba(251, 191, 36, 0.8);
    }
    #orb-menu-button.glowing {
        animation: pulse 2s infinite;
    }
    @keyframes pulse {
        0% { transform: scale(0.95); box-shadow: 0 0 15px 3px rgba(251, 191, 36, 0.6), 0 0 5px 1px rgba(251, 191, 36, 0.8); }
        70% { transform: scale(1); box-shadow: 0 0 25px 8px rgba(251, 191, 36, 0.3), 0 0 10px 3px rgba(251, 191, 36, 0.5); }
        100% { transform: scale(0.95); box-shadow: 0 0 15px 3px rgba(251, 191, 36, 0.6), 0 0 5px 1px rgba(251, 191, 36, 0.8); }
    }
    #orb-nav-list {
        transition: opacity 0.1s ease-in-out, transform 0.1s ease-in-out;
    }
    .orb-nav-link.highlighted {
        background-color: #FBBF24;
        color: #111827;
    }
    .orb-nav-link.highlighted i {
         color: #111827 !important;
    }

    /* Announcement popup */
    #mobile-announcement-popup {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: none;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.85);
        -webkit-backdrop-filter: blur(4px);
        backdrop-filter: blur(4px);
        padding: 20px;
    }
    #mobile-announcement-popup.visible {
        display: flex;
    }
    #mobile-announcement-popup .popup-content {
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        width: 100%;
        max-width: 400px;
        max-height: 80vh;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 25px 50px rgba(0, 0, 0, 0.8);
    }
    #mobile-announcement-popup .popup-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        flex-shrink: 0;
    }
    #mobile-announcement-popup .popup-header-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #f97316;
    }
    #mobile-announcement-popup .popup-close {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.05);
        border: none;
        color: rgba(255, 255, 255, 0.4);
        font-size: 12px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    #mobile-announcement-popup .popup-body {
        padding: 16px;
        overflow-y: auto;
        font-size: 13px;
        line-height: 1.6;
        color: #d1d5db;
    }
    #mobile-announcement-popup .popup-body p {
        margin: 0 0 0.75rem 0;
    }

    /* Separator line between announcements and home */
    .orb-separator {
        height: 1px;
        margin: 3px 8px;
        background: rgba(255, 255, 255, 0.15);
    }
</style>

<div id="orb-nav-container" class="md:hidden">
    <button id="orb-menu-button" class="fixed bottom-10 right-2 z-50 w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center text-black shadow-lg">
        <i class="fas fa-bars"></i>
    </button>
    <div id="orb-nav-list" class="hidden fixed bottom-20 right-4 z-40 w-56 bg-transparent p-1 origin-bottom-right">
         <ul class="flex flex-col bg-black/80 rounded-lg shadow-2xl p-1">

            <!-- Announcements (left-aligned, dynamic title, 2-line truncate) -->
            <li><a href="#" data-action="announcement" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase" style="line-height:1.3"><i class="fas fa-bullhorn w-5 text-center shrink-0" style="color:#f97316"></i><span style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">24/10/2026: Scope Of Authority Warbond items (and scores) added + QoL changes!</span></a></li>

            <!-- Separator -->
            <li><div class="orb-separator"></div></li>

            <li><a href="../index.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-home w-5 text-center text-yellow-400"></i> Home</a></li>
            <li><a href="../builder/builder.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-hammer w-5 text-center text-yellow-400"></i> Builder</a></li>
            <li><a href="../stats/stats.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-chart-line w-5 text-center text-yellow-400"></i> Stats</a></li>
            <li><a href="../rankings/rankings.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-trophy w-5 text-center text-yellow-400"></i> Rankings</a></li>
            <li><a href="../enemies/enemies.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-bug w-5 text-center text-yellow-400"></i> Enemies</a></li>
            <li><a href="../missions/missions.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-crosshairs w-5 text-center text-yellow-400"></i> Missions</a></li>
            <li><a href="../seaf/seaf.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-shield-halved w-5 text-center text-yellow-400"></i> SEAF &amp; DSS</a></li>
            <li><a href="../ship/ship.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-shuttle-space w-5 text-center text-yellow-400"></i> Ship &amp; Unlocks</a></li>
            <li><a href="../mechanics/mechanics.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-crosshairs w-5 text-center text-yellow-400"></i> Mechanics</a></li>
            <li><a href="../superearth/superearth.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-globe w-5 text-center text-yellow-400"></i> Super Earth</a></li>
            <li><a href="../corporations/corporations.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-building w-5 text-center text-yellow-400"></i> Corporations</a></li>
            <li><a href="../simulator/simulator.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-vr-cardboard w-5 text-center text-yellow-400"></i> Simulator</a></li>
            <li><a href="../featured/featured.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-star w-5 text-center text-yellow-400"></i> Featured</a></li>
            <li><a href="../theory/theory.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-lightbulb w-5 text-center text-yellow-400"></i> Theory</a></li>
            <li><a href="../war/war.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-globe-americas w-5 text-center text-yellow-400"></i> War</a></li>
            <li><a href="../tools/tools.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-wrench w-5 text-center text-yellow-400"></i> Tools</a></li>
            <li><a href="../feedback/feedback.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-comment-alt w-5 text-center text-yellow-400"></i> Feedback</a></li>
            <li><a href="../polls/polls.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-poll w-5 text-center text-yellow-400"></i> Polls</a></li>
            <li><a href="../resources/resources.php" class="orb-nav-link flex items-center gap-2 p-1 rounded-md text-xs font-semibold uppercase"><i class="fas fa-book w-5 text-center text-yellow-400"></i> Resources</a></li>
        </ul>
    </div>
</div>

<!-- Announcement Popup (hidden by default) -->
<div id="mobile-announcement-popup">
    <div class="popup-content">
        <div class="popup-header">
            <span class="popup-header-title">
                <i class="fas fa-bullhorn"></i> Announcements
            </span>
            <button class="popup-close" id="announcement-close"><i class="fas fa-times"></i></button>
        </div>
        <div class="popup-body">
            <p>- <span class="text-yellow-400 font-bold">Scope Of Authority</span> warbond items added (scores added).<br>
<p>- <span class="text-yellow-400 font-bold">Ironclad Democracy</span> warbond scores added.<br>
<p>- <span class="text-yellow-400 font-bold">Randomiser menu</span> ordered alphabetically and split into warbonds and campaigns.<br>

<p>- Added <span class="text-yellow-400 font-bold">Advanced Stats mode</span> and <span class="text-yellow-400 font-bold">Additional tooltip explanations for metrics</span> to assist.<br>
<p>- Stats page Field Stats now <span class="text-yellow-400 font-bold">sortable</span> eg order items by highest hunter scores.<br>
<br>
<p>- Join the <span class="text-yellow-400 font-bold">Discord</span> here for the latest updates: <a href="https://discord.gg/rtvGNdYhKX" target="_blank" class="hover:text-yellow-400 underline">https://discord.gg/rtvGNdYhKXF</a></p><div class="border-t border-gray-600 pt-2 mt-2"><span class="mos-trigger text-orange-400 italic cursor-pointer hover:text-teal-200 transition-colors font-bold text-[10px] tracking-wider"><i class="fas fa-atom mr-1"></i> CITIZEN NOTICE: MINISTRY OF SCIENCE RECRUITMENT DRIVE. CLICK TO VERIFY APTITUDE!</span></div></p>        </div>
    </div>
</div>

<script>
    // Self-invoking function to avoid polluting the global scope
    (() => {
        const orbButton = document.getElementById('orb-menu-button');
        const orbNavList = document.getElementById('orb-nav-list');
        const announcementPopup = document.getElementById('mobile-announcement-popup');
        const announcementClose = document.getElementById('announcement-close');

        // --- Announcement popup ---
        const showAnnouncement = () => {
            announcementPopup.classList.add('visible');
        };

        const hideAnnouncement = () => {
            announcementPopup.classList.remove('visible');
        };

        if (announcementClose) {
            announcementClose.addEventListener('click', hideAnnouncement);
        }

        // Close on backdrop tap
        if (announcementPopup) {
            announcementPopup.addEventListener('click', (e) => {
                if (e.target === announcementPopup) hideAnnouncement();
            });
        }

        // --- Orb navigation ---
        if (orbButton) {
            let isDragging = false;
            let highlightedLink = null;

            const showMenu = () => {
                orbNavList.classList.remove('hidden');
                orbButton.classList.add('glowing');
            };

            const hideMenu = () => {
                orbNavList.classList.add('hidden');
                orbButton.classList.remove('glowing');
                if (highlightedLink) {
                    highlightedLink.classList.remove('highlighted');
                    highlightedLink = null;
                }
            };

            // Handle link activation (works for both tap and drag-release)
            const activateLink = (link) => {
                if (!link) return;
                if (link.dataset.action === 'announcement') {
                    hideMenu();
                    showAnnouncement();
                } else {
                    window.location.href = link.href;
                }
            };

            const onDrag = (event) => {
                if (!isDragging) return;

                const touch = event.touches[0];
                const elementUnderFinger = document.elementFromPoint(touch.clientX, touch.clientY);

                let currentLink = null;
                if (elementUnderFinger) {
                    currentLink = elementUnderFinger.closest('.orb-nav-link');
                }

                if (currentLink !== highlightedLink) {
                    if (highlightedLink) {
                        highlightedLink.classList.remove('highlighted');
                    }
                    if (currentLink) {
                        currentLink.classList.add('highlighted');
                    }
                    highlightedLink = currentLink;
                }
            };
            
            orbButton.addEventListener('touchstart', (e) => {
                e.preventDefault();
                isDragging = true;
                showMenu();
                window.addEventListener('touchmove', onDrag);
            });

            window.addEventListener('touchend', (e) => {
                if (!isDragging) return;
                isDragging = false;
                window.removeEventListener('touchmove', onDrag);

                if (highlightedLink) {
                    activateLink(highlightedLink);
                }
                
                hideMenu();
            });

            // Handle direct taps on the announcement link (non-drag interaction)
            const announcementLink = document.querySelector('[data-action="announcement"]');
            if (announcementLink) {
                announcementLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    hideMenu();
                    showAnnouncement();
                });
            }
        }
    })();
</script>    </div>
    
    <!-- React Mount Point -->
    <div id="root" class="w-full flex-1 min-h-0 overflow-hidden"></div>

    <!-- ═══════════════════════════════════════════════════════════════
         LOADING MODE: Swap between Option A and Option B.
         To swap: comment out one section and uncomment the other.
         ═══════════════════════════════════════════════════════════════ -->

    <!-- ── OPTION A: BUNDLE (active) ────────────────────────────────── -->
            <!-- <script src="builder_bundle.js?v=1792885991"></script> -->
    
    <!-- ── OPTION B: INDIVIDUAL FILES (commented out) ───────────────── -->
    
    <script type="text/babel" src="calc.jsx?v=1792877992"></script>
    <script type="text/babel" src="team/team_calc.jsx?v=1774393643"></script>
    <script type="text/babel" src="randomiser.jsx?v=1792885990"></script>
    <script type="text/babel" src="warnings.jsx?v=1790988828"></script>
    <script type="text/babel" src="conditions.jsx?v=1790988828"></script>
    <script type="text/babel" src="item_persistence.jsx?v=1790988829"></script>
    <script type="text/babel" src="inspector.jsx?v=1790988829"></script>
    <script type="text/babel" src="data_views.jsx?v=1790988829"></script>
    <script type="text/babel" src="dropdown.jsx?v=1790988829"></script>
    <script type="text/babel" src="charts.jsx?v=1790988828"></script>
    <script type="text/babel" src="performance_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="power_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="thresholds_chart.jsx?v=1792877991"></script>
    <script type="text/babel" src="volatility_chart.jsx?v=1790988828"></script>
    <script type="text/babel" src="range_model.jsx?v=1791032438"></script>
    <script type="text/babel" src="range_chart.jsx?v=1791032438"></script>
    <script type="text/babel" src="tempo_chart.jsx?v=1792877991"></script>
    <script type="text/babel" src="tooltips.jsx?v=1790988830"></script>
    <script type="text/babel" src="loadout_manager.jsx?v=1790988829"></script>
    <script type="text/babel" src="share_manager.jsx?v=1790988830"></script>
    <script type="text/babel" src="info.jsx?v=1790988829"></script>
    <script type="text/babel" src="prism.jsx?v=1790988829"></script>
    <script type="text/babel" src="demolition_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="enemy_stats_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="enemy_weights_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="field_stats_chart.jsx?v=1790988829"></script>
    <script type="text/babel" src="sustain_chart.jsx?v=1790988830"></script>
    <script type="text/babel" src="loadout_export.jsx?v=1790988829"></script>
    <script type="text/babel" src="team/team_conditions.jsx?v=1774393644"></script>
    <script type="text/babel" src="team/team_warnings.jsx?v=1774393644"></script>
    <script type="text/babel" src="team/team_breakdown.jsx?v=1774393643"></script>
    <script type="text/babel" src="team/team_charts.jsx?v=1774393644"></script>
    <script type="text/babel" src="team/team_combined_panel.jsx?v=1774393644"></script>
    <script type="text/babel" src="effects_panel.jsx?v=1790988829"></script>
    <script type="text/babel" src="calc_engine.jsx?v=1792885990"></script>
    <script type="text/babel" src="mobile_layout.jsx?v=1790988829"></script>
    <script type="text/babel" src="desktop_layout.jsx?v=1790988829"></script>
    <script type="text/babel" src="team/team_mobile_layout.jsx?v=1774393644"></script>
    <script type="text/babel" src="team/team_engine.jsx?v=1774393644"></script>
    <script type="text/babel" src="team/team_view.jsx?v=1774393644"></script>
    

</body>
</html>