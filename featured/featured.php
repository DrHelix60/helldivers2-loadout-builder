<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Featured Loadouts - Ministry of Science</title>
    <!-- CRITICAL CSS: applies instantly, before any script runs.
         Tailwind via CDN is a JS compiler, so until it executes, classes like
         `hidden` and `h-6 w-6` do nothing - modals flashed visible and every
         icon rendered at natural size (the giant faction icons on load). -->
    <style>
        .hidden { display: none !important; }
        /* clamp every site icon before the framework sizes them properly */
        img[src*="icons/"] { max-width: 48px; max-height: 48px; }
        .tab-title img { width: 28px; height: 28px; }
        /* faction switch is now a pill slider: small inline icons beside the label */
        #faction-tabs .slider-option img { width: 16px; height: 16px; display: inline-block; vertical-align: middle; margin-right: 5px; }
        .loadout-card img, .custom-select-option img { width: 24px; height: 24px; }
        .opacity-0 { opacity: 0; }
        .fixed { position: fixed; }
        /* Desktop nav: shown only at >=lg. Driven by this ID rule instead of
           `hidden lg:block`, because `.hidden { display:none !important }` above
           beats Tailwind's (non-important) `lg:block` and kept the bar hidden
           at every width. No `.hidden` class here means no conflict to lose. */
        #desktop-nav-wrap { display: none; }
        @media (min-width: 1024px) { #desktop-nav-wrap { display: block; } }
    </style>
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css">
    <link rel="stylesheet" href="../styles/styles.css">
    <style>
        /* Link Background to styles.css */
        body { background-color: var(--color-bg); }

        @keyframes rippleFadeIn {
            0% { opacity: 0; transform: translateY(15px); }
            100% { opacity: 1; transform: translateY(0); }
        }
        .card-ripple { animation: rippleFadeIn 0.5s cubic-bezier(0.23, 1, 0.32, 1) forwards; }
        
        /* Item tooltip — matches the builder page's #app-tooltip styling */
        #item-hover-tooltip {
            opacity: 0; visibility: hidden; position: fixed;
            background: rgba(0, 0, 0, 0.9); backdrop-filter: blur(8px);
            border: 1px solid #eab308; border-radius: 4px; color: #fff;
            font-family: 'Inter', sans-serif; font-size: 11px; padding: 10px;
            max-width: 280px; z-index: 10000; pointer-events: none;
            box-shadow: 0 8px 32px rgba(0,0,0,0.8); transition: opacity 0.15s ease;
            word-wrap: break-word;
        }
        #item-hover-tooltip.visible { opacity: 1; visibility: visible; }

        .loading-overlay { 
            position: absolute; inset: 0; background: rgba(0,0,0,0.6); 
            display: flex; flex-direction: column; align-items: center; justify-content: center; 
            z-index: 50; backdrop-filter: blur(2px);
        }

        .tab-title.active h2 { color: white; text-shadow: 0 0 10px rgba(255,255,255,0.3); }
        #scaling-faction-switch .tab-header-container { padding-top: 0.5rem; padding-bottom: 0.5rem; }

        @media (max-width: 768px) {
            .tab-header-container { gap: 0.5rem; }
            .tab-title img { width: 24px; height: 24px; }
            .tab-title h2 { font-size: 0.8rem; }
        }

        /* Ensure Mobile Orb Menu is on top of footer button (z-index 2000) */
        #orb-menu-button { z-index: 2000 !important; }
        #orb-nav-list { z-index: 1999 !important; }

        /* Loadout cards (grid + daily): solid black with a soft white glow on hover */
        .loadout-card {
            background-color: #000 !important;
            background-image: none !important;
            transition: border-color .2s ease, box-shadow .2s ease;
        }
        .loadout-card:hover {
            border-color: rgba(255, 255, 255, 0.85) !important;
            box-shadow: 0 0 14px rgba(255, 255, 255, 0.22);
        }

        /* Featured cards (Daily / Top Voted / Top This Week): darker gold so the
           white + grey content stays readable, with a shine sweep on hover. */
        .featured-card-wrap { display: flex; flex-direction: column; }
        .featured-card-wrap > .loadout-card { flex: 1 1 auto; }   /* fill to tallest card */
        .featured-card-wrap .loadout-card {
            position: relative;
            overflow: hidden;
            background:
                linear-gradient(150deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 38%),
                linear-gradient(150deg, #241b04 0%, #4a390b 48%, #705612 100%) !important;
            border-color: rgba(234, 179, 8, 0.75) !important;
        }
        /* Diagonal shine that sweeps across on hover */
        .featured-card-wrap .loadout-card::after {
            content: '';
            position: absolute; top: 0; left: -160%;
            width: 70%; height: 100%;
            background: linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.28) 50%, transparent 100%);
            transform: skewX(-18deg);
            pointer-events: none;
            z-index: 5;
        }
        .featured-card-wrap .loadout-card:hover::after { animation: card-shine 0.85s ease forwards; }
        @keyframes card-shine { from { left: -160%; } to { left: 160%; } }
        /* Lift the dim greys (author, upvote count, date, footer) so they read on gold */
        .featured-card-wrap .loadout-card .text-gray-400,
        .featured-card-wrap .loadout-card .text-gray-500,
        .featured-card-wrap .loadout-card .text-slate-600,
        .featured-card-wrap .loadout-card .upvote-count,
        .featured-card-wrap .loadout-card .upvote-btn { color: #ece3c0 !important; }

        /* Highlight an item icon that matches the current item search */
        .loadout-card img.item-match {
            outline: 2px solid #eab308;
            outline-offset: 1px;
            box-shadow: 0 0 8px rgba(234, 179, 8, 0.7);
            border-color: #eab308 !important;
        }

        /* Skeleton loading cards */
        @keyframes sk-shimmer { 0% { background-position: -200px 0; } 100% { background-position: 200px 0; } }
        .skeleton-card { pointer-events: none; }
        .sk-line, .sk-icon {
            background: #141414;
            background-image: linear-gradient(90deg, #141414 0px, #262626 40px, #141414 80px);
            background-size: 200px 100%;
            animation: sk-shimmer 1.1s linear infinite;
            border-radius: 3px;
        }
        .sk-line { height: 10px; margin-bottom: 8px; }
        .sk-title { width: 70%; height: 14px; }
        .sk-sub { width: 40%; }
        .sk-body { width: 100%; }
        .sk-body.short { width: 55%; }
        .sk-icons { display: flex; flex-wrap: wrap; gap: 4px; margin: 10px 0; }
        .sk-icon { width: 24px; height: 24px; border-radius: 4px; }

        /* My Loadouts panel — drag-to-reorder states (mirrors the builder) */
        #my-loadouts-list .loadout-item.dragging { opacity: 0.1; }
        #my-loadouts-list .loadout-item.drop-target { border-color: #eab308 !important; transform: scale(1.01); }

        /* Flash a newly added loadout so the user sees it drop into the list */
        @keyframes ld-flash { 0% { background: rgba(234,179,8,0.35); } 100% { background: #000; } }
        #my-loadouts-list .loadout-item.just-added { animation: ld-flash 1.4s ease; border-color: #eab308 !important; }

        /* Loadout row layouts — custom classes instead of `hidden md:flex`, because
           `.hidden { display:none !important }` would hide the desktop layout too
           (which collapsed rows to ~1px). */
        .ld-mobile  { display: flex; }
        .ld-desktop { display: none; }
        @media (min-width: 768px) {
            .ld-mobile  { display: none; }
            .ld-desktop { display: flex; }
        }

        /* Desktop submit panel: ID + media query so `.hidden !important` can't hide it */
        #desktop-submit { display: none; }
        @media (min-width: 1024px) { #desktop-submit { display: flex; } }

        /* Upload entry button: icon in the filter bar on desktop; a full-width
           sticky bar at the bottom of the screen on mobile. ID + media query so
           `.hidden !important` can't interfere. */
        #open-upload-loadout { display: flex; }
        #mobile-upload-bar { display: none; }
        @media (max-width: 767px) {
            #open-upload-loadout { display: none; }
            #mobile-upload-bar { display: block; }
        }

        /* Upload form: faction pill-slider icons */
        #upload-faction .slider-option img { width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px; }
    </style>
</head>
<body class="text-white">

    <div id="desktop-nav-wrap" class="sticky top-0 z-[1000] bg-black/90 backdrop-blur-md border-b border-gray-800">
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
                top: 0%;
                animation-duration: 4.1s;
                animation-delay: 5s;
            "></div>
                    <div class="data-stream" style="
                top: 66%;
                animation-duration: 5.3s;
                animation-delay: 3.6s;
            "></div>
                    <div class="data-stream" style="
                top: 55%;
                animation-duration: 4.6s;
                animation-delay: 2.5s;
            "></div>
                    <div class="data-stream" style="
                top: 98%;
                animation-duration: 4.2s;
                animation-delay: 5.6s;
            "></div>
                    <div class="data-stream" style="
                top: 74%;
                animation-duration: 3.4s;
                animation-delay: 0s;
            "></div>
                    <div class="data-stream" style="
                top: 20%;
                animation-duration: 5.6s;
                animation-delay: 2.6s;
            "></div>
                    <div class="data-stream" style="
                top: 24%;
                animation-duration: 4s;
                animation-delay: 0.6s;
            "></div>
                    <div class="data-stream" style="
                top: 3%;
                animation-duration: 5.5s;
                animation-delay: 0.3s;
            "></div>
            </div>
    
    <!-- Underline Switcher Navigation -->
    <nav class="underline-switcher-container z-100" id="main-nav-slider">
        <!-- Cross-Page Dynamic Highlight Bar -->
        <div id="nav-highlight"></div>

                                <a href="../index.php" class="underline-option " title="Return to the home page">
                                    <i class="fas fa-home"></i>
                            </a>
                                <a href="../builder/builder.php" class="underline-option " title="Create &amp; analyse loadouts">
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
                                <a href="../featured/featured.php" class="underline-option active" title="View featured community builds">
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

    <main class="w-full max-w-[1920px] mx-auto p-[5px] space-y-[10px] pb-24 lg:pb-0">
        
        <!-- HEADER -->
        <section class="py-4 flex flex-col items-center justify-center text-center">
            <div class="flex items-center justify-center gap-3 mb-1">
                <i class="fas fa-database text-3xl text-gray-600"></i>
                <h1 class="t-header text-3xl">Featured <span style="color: var(--color-amber);">Loadouts</span></h1>
            </div>
            <p class="t-body text-xs max-w-2xl px-4 text-center">COMMUNITY LOADOUTS // DAILY LOADOUT</p>
        </section>

        <!-- FEATURED ROW: three equal-height gold cards -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">

            <!-- TOP VOTED (all-time) -->
            <div class="flex flex-col items-center">
                <h2 class="t-subhead text-yellow-500 text-sm mb-2 text-center"><i class="fas fa-trophy mr-2"></i>Top Voted Loadout</h2>
                <div class="featured-card-wrap w-full max-w-sm flex-grow">
                <div class='terminal-card flex flex-col loadout-card h-full p-3 opacity-0' data-loadout-id='12' data-items='{&quot;Primary&quot;:&quot;FLAM-66 TORCHER&quot;,&quot;Secondary&quot;:&quot;P-72 CRISPER&quot;,&quot;Grenade&quot;:&quot;G-13 INCENDIARY IMPACT&quot;,&quot;Stratagem 1&quot;:&quot;ORBITAL NAPALM BARRAGE&quot;,&quot;Stratagem 2&quot;:&quot;EAGLE NAPALM AIRSTRIKE&quot;,&quot;Stratagem 3&quot;:&quot;FLAM-40 FLAMETHROWER&quot;,&quot;Stratagem 4&quot;:&quot;MD-14 INCENDIARY MINES&quot;,&quot;Armour&quot;:&quot;INFLAMMABLE (MEDIUM)&quot;,&quot;Booster&quot;:&quot;VITALITY ENHANCEMENT&quot;}'><div class='relative z-10 flex flex-col h-full'><div class='flex justify-between items-start mb-2'><div class='flex-grow mr-2 overflow-hidden'><h4 class='font-bold text-white text-base leading-tight break-words' title='All The Fire'>All The Fire</h4><p class='text-[10px] text-gray-400 font-mono'>Author: Ice Cream</p></div><img src='../common/icons/bugs.png' class='h-6 w-6 opacity-80' title='Bugs'></div><div class='flex flex-wrap gap-1 mb-2'><img src='../common/icons/torcher.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Primary' data-name='FLAM-66 TORCHER'><img src='../common/icons/crisper.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Secondary' data-name='P-72 CRISPER'><img src='../common/icons/incendiary_impact.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Grenade' data-name='G-13 INCENDIARY IMPACT'><img src='../common/icons/orbital_napalm_barrage.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 1' data-name='ORBITAL NAPALM BARRAGE'><img src='../common/icons/eagle_napalm_airstrike.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 2' data-name='EAGLE NAPALM AIRSTRIKE'><img src='../common/icons/flamethrower.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 3' data-name='FLAM-40 FLAMETHROWER'><img src='../common/icons/incendiary_mines.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 4' data-name='MD-14 INCENDIARY MINES'><img src='../common/icons/inflammable.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Armour' data-name='INFLAMMABLE (MEDIUM)'><img src='../common/icons/vitality_enhancement.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Booster' data-name='VITALITY ENHANCEMENT'></div><p class='t-body text-gray-300 flex-grow mb-2 leading-snug text-[11px] break-words' style='overflow-wrap: anywhere;'>Burnnnn Burnnnnnn</p><div class='flex items-center justify-between text-gray-500 mt-auto pt-1 border-t border-gray-800/50'><button class='upvote-btn text-sm hover:text-amber-500 transition-colors'><i class='fa-solid fa-caret-up text-base'></i> <span class='upvote-count font-mono font-bold'>266</span></button><div class='flex items-center space-x-2'><span class='text-[9px] uppercase font-bold text-slate-600'>22 Nov 2024</span><button class='add-to-loadouts-btn hover:text-blue-400 transition-colors text-xs' title='Add to My Loadouts'><i class='fas fa-plus-circle'></i></button><button class='share-btn hover:text-amber-400 transition-colors text-xs' title='Share Loadout'><i class='fas fa-share-alt'></i></button></div></div></div></div>                </div>
            </div>

            <!-- RANDOM LOADOUT OF THE DAY (centre) -->
            <div class="flex flex-col items-center">
                <h2 class="t-subhead text-yellow-500 text-sm mb-2 text-center"><i class="fas fa-star mr-2"></i>Random Loadout of the Day</h2>
                <div class="featured-card-wrap w-full max-w-sm flex-grow">
                <div class='terminal-card flex flex-col loadout-card h-full p-3 opacity-0' data-loadout-id='139' data-items='{&quot;Primary&quot;:&quot;SMG-32 REPRIMAND&quot;,&quot;Secondary&quot;:&quot;P-4 SENATOR&quot;,&quot;Grenade&quot;:&quot;G-23 STUN&quot;,&quot;Stratagem 1&quot;:&quot;APW-1 ANTI-MATERIEL RIFLE&quot;,&quot;Stratagem 2&quot;:&quot;E\/AT-12 ANTI-TANK EMPLACEMENT&quot;,&quot;Stratagem 3&quot;:&quot;EAGLE STRAFING RUN&quot;,&quot;Stratagem 4&quot;:&quot;ORBITAL PRECISION STRIKE&quot;,&quot;Armour&quot;:&quot;SIEGE-READY (HEAVY)&quot;,&quot;Booster&quot;:&quot;STAMINA ENHANCEMENT&quot;}'><div class='relative z-10 flex flex-col h-full'><div class='flex justify-between items-start mb-2'><div class='flex-grow mr-2 overflow-hidden'><h4 class='font-bold text-white text-base leading-tight break-words' title='Bot Kit'>Bot Kit</h4><p class='text-[10px] text-gray-400 font-mono'>Author: RaimiParker</p></div><img src='../common/icons/bots.png' class='h-6 w-6 opacity-80' title='Bots'></div><div class='flex flex-wrap gap-1 mb-2'><img src='../common/icons/reprimand.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Primary' data-name='SMG-32 REPRIMAND'><img src='../common/icons/senator.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Secondary' data-name='P-4 SENATOR'><img src='../common/icons/stun.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Grenade' data-name='G-23 STUN'><img src='../common/icons/anti_materiel_rifle.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 1' data-name='APW-1 ANTI-MATERIEL RIFLE'><img src='../common/icons/anti_tank_emplacement.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 2' data-name='E/AT-12 ANTI-TANK EMPLACEMENT'><img src='../common/icons/eagle_strafing_run.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 3' data-name='EAGLE STRAFING RUN'><img src='../common/icons/orbital_precision_strike.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 4' data-name='ORBITAL PRECISION STRIKE'><img src='../common/icons/siege_ready.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Armour' data-name='SIEGE-READY (HEAVY)'><img src='../common/icons/stamina_enhancement.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Booster' data-name='STAMINA ENHANCEMENT'></div><p class='t-body text-gray-300 flex-grow mb-2 leading-snug text-[11px] break-words' style='overflow-wrap: anywhere;'>My solo/default kit for bots. Reprimand for CQC. Senator for clutch Hulk kills. Stuns to freeze enemies. AMR for long distance kills. AT emplacement for anti-tank/base clearing. Strafing run to clea</p><div class='flex items-center justify-between text-gray-500 mt-auto pt-1 border-t border-gray-800/50'><button class='upvote-btn text-sm hover:text-amber-500 transition-colors'><i class='fa-solid fa-caret-up text-base'></i> <span class='upvote-count font-mono font-bold'>0</span></button><div class='flex items-center space-x-2'><span class='text-[9px] uppercase font-bold text-slate-600'>06 Jan 2025</span><button class='add-to-loadouts-btn hover:text-blue-400 transition-colors text-xs' title='Add to My Loadouts'><i class='fas fa-plus-circle'></i></button><button class='share-btn hover:text-amber-400 transition-colors text-xs' title='Share Loadout'><i class='fas fa-share-alt'></i></button></div></div></div></div>                </div>
            </div>

            <!-- TOP VOTED THIS WEEK -->
            <div class="flex flex-col items-center">
                <h2 class="t-subhead text-yellow-500 text-sm mb-2 text-center"><i class="fas fa-fire mr-2"></i>Top Voted This Week</h2>
                <div class="featured-card-wrap w-full max-w-sm flex-grow">
                <div class='terminal-card flex flex-col loadout-card h-full p-3 opacity-0' data-loadout-id='1057' data-items='{&quot;Primary&quot;:&quot;SG-97 SWEEPER&quot;,&quot;Secondary&quot;:&quot;P-34 BREACHER&quot;,&quot;Grenade&quot;:&quot;G-4 GAS&quot;,&quot;Stratagem 1&quot;:&quot;CQC-1 ONE TRUE FLAG&quot;,&quot;Stratagem 2&quot;:&quot;SH-20 BALLISTIC SHIELD BACKPACK&quot;,&quot;Stratagem 3&quot;:&quot;ORBITAL GATLING BARRAGE&quot;,&quot;Stratagem 4&quot;:&quot;A\/MG-43 MACHINE GUN SENTRY&quot;,&quot;Armour&quot;:&quot;REINFORCED EPAULETTES (MEDIUM)&quot;,&quot;Booster&quot;:&quot;VITALITY ENHANCEMENT&quot;}'><div class='relative z-10 flex flex-col h-full'><div class='flex justify-between items-start mb-2'><div class='flex-grow mr-2 overflow-hidden'><h4 class='font-bold text-white text-base leading-tight break-words' title='Flagging the Mindless Masses'>Flagging the Mindless Masses</h4><p class='text-[10px] text-gray-400 font-mono'>Author: 2eyes_blueLakes</p></div><img src='../common/icons/squids.png' class='h-6 w-6 opacity-80' title='Squids'></div><div class='flex flex-wrap gap-1 mb-2'><img src='../common/icons/sweeper.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Primary' data-name='SG-97 SWEEPER'><img src='../common/icons/breacher.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Secondary' data-name='P-34 BREACHER'><img src='../common/icons/gas.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Grenade' data-name='G-4 GAS'><img src='../common/icons/one_true_flag.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 1' data-name='CQC-1 ONE TRUE FLAG'><img src='../common/icons/ballistic_shield_backpack.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 2' data-name='SH-20 BALLISTIC SHIELD BACKPACK'><img src='../common/icons/orbital_gatling_barrage.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 3' data-name='ORBITAL GATLING BARRAGE'><img src='../common/icons/machine_gun_sentry.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Stratagem 4' data-name='A/MG-43 MACHINE GUN SENTRY'><img src='../common/icons/reinforced_epaulettes.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Armour' data-name='REINFORCED EPAULETTES (MEDIUM)'><img src='../common/icons/vitality_enhancement.png' class='h-6 w-6 object-contain bg-black/40 rounded border border-gray-800/50 icon-tooltip-trigger cursor-help' data-type='Booster' data-name='VITALITY ENHANCEMENT'></div><p class='t-body text-gray-300 flex-grow mb-2 leading-snug text-[11px] break-words' style='overflow-wrap: anywhere;'>Drip Tip: white Sweeper, Honorary Guard armor, IX-Voidwalker helmet, Veridical Ideology cape (or Federation&#039;s Embrace)
A teammate with AMR &amp; Supply Pack goes well with this kit.</p><div class='flex items-center justify-between text-gray-500 mt-auto pt-1 border-t border-gray-800/50'><button class='upvote-btn text-sm hover:text-amber-500 transition-colors'><i class='fa-solid fa-caret-up text-base'></i> <span class='upvote-count font-mono font-bold'>5</span></button><div class='flex items-center space-x-2'><span class='text-[9px] uppercase font-bold text-slate-600'>02 Dec 2026</span><button class='add-to-loadouts-btn hover:text-blue-400 transition-colors text-xs' title='Add to My Loadouts'><i class='fas fa-plus-circle'></i></button><button class='share-btn hover:text-amber-400 transition-colors text-xs' title='Share Loadout'><i class='fas fa-share-alt'></i></button></div></div></div></div>                </div>
            </div>
        </div>

        <!-- Reveal the server-rendered feature cards (grid cards animate in via JS) -->
        <script>document.querySelectorAll('main .loadout-card').forEach(c => c.classList.add('opacity-100'));</script>

        <!-- FULL WIDTH CONTROL GROUP -->
        <div class="w-full sticky top-[10px] lg:top-[70px] z-40 bg-black/80 backdrop-blur-sm p-1 border-b border-gray-800/50">
            
            <!-- SEARCH & FILTER BAR -->
            <section class="sticky-bar !mb-0 !p-1 border-none bg-transparent">
                <div class="sticky-bar-label hidden md:block">FILTERS</div>
                <div class="flex flex-grow flex-col md:flex-row gap-2 w-full max-w-full">
                    <div class="relative flex-grow">
                        <input type="text" id="search-bar" placeholder="SEARCH DATABASE..." autocapitalize="none" class="w-full bg-black border border-gray-800 rounded px-3 py-1 pl-8 text-xs font-mono text-white focus:border-amber-500 focus:outline-none h-8">
                        <i class="fas fa-search absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
                    </div>

                    <select id="search-filter" class="bg-black border border-gray-800 rounded px-2 py-1 text-xs font-mono text-gray-300 focus:border-amber-500 focus:outline-none uppercase h-8">
                        <option value="all">ANY FIELD</option>
                        <option value="name">NAME</option>
                        <option value="author">AUTHOR</option>
                        <option value="item">ITEM</option>
                    </select>

                    <div id="time-tabs" class="slider-container h-8 items-center">
                        <div class="slider-highlight"></div>
                        <div class="slider-option active" data-period="all">ALL</div>
                        <div class="slider-option" data-period="3_months">3M</div>
                        <div class="slider-option" data-period="1_month">1M</div>
                        <div class="slider-option" data-period="1_week">1W</div>
                    </div>

                    <button id="open-upload-loadout" class="relative bg-black border border-gray-800 rounded w-9 h-8 flex items-center justify-center text-yellow-500 hover:border-yellow-500 focus:outline-none" title="Upload / my loadouts">
                        <i class="fas fa-upload"></i>
                        <span id="my-loadouts-count" class="hidden absolute -top-1.5 -right-1.5 bg-yellow-500 text-black text-[9px] font-bold rounded-full px-1 min-w-[15px] text-center leading-[14px]"></span>
                    </button>
                </div>
                <!-- Multi-item filter chips (shown only when the ITEM filter is active) -->
                <div id="item-chips" class="hidden flex-wrap gap-1.5 mt-2"></div>
            </section>

            <!-- FACTION SWITCH (horizontal pill slider, matches the time switch above) -->
            <section id="scaling-faction-switch" class="flex justify-center overflow-x-auto px-1 pt-1">
                <div id="faction-tabs" class="slider-container h-8 items-center">
                    <div class="slider-highlight"></div>
                    <div class="slider-option active" data-value="bugs"><img src="../common/icons/bugs.png" alt="">BUGS</div>
                    <div class="slider-option" data-value="bots"><img src="../common/icons/bots.png" alt="">BOTS</div>
                    <div class="slider-option" data-value="squids"><img src="../common/icons/squids.png" alt="">SQUIDS</div>
                    <div class="slider-option" data-value="recent"><i class="fas fa-clock mr-1"></i>RECENT</div>
                </div>
            </section>
        </div>

        <!-- LOADOUTS GRID -->
        <section id="loadouts-grid" class="relative p-0 min-h-[500px] mt-2">
            <div id="result-count" class="text-[11px] font-mono text-gray-500 uppercase tracking-wider mb-2 h-4"></div>

            <div id="grid-loader" class="loading-overlay hidden">
                <i class="fas fa-spinner fa-spin fa-2xl text-amber-500 mb-4"></i>
                <p class="font-mono text-xs text-amber-500 animate-pulse">Loading Loadouts...</p>
            </div>

            <div id="grid-container" class="space-y-4">
                <div id="top-bugs-loadouts-container" class="faction-view active">
                    <div id="top-bugs-loadouts" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"></div>
                </div>

                <div id="top-bots-loadouts-container" class="faction-view hidden">
                    <div id="top-bots-loadouts" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"></div>
                </div>

                <div id="top-squids-loadouts-container" class="faction-view hidden">
                    <div id="top-squids-loadouts" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"></div>
                </div>

                <div id="recent-loadouts-container" class="faction-view hidden">
                    <div class="flex items-center gap-2 mb-4 border-b border-gray-800 pb-1">
                         <i class="fas fa-clock text-yellow-500"></i>
                         <h3 class="t-subhead text-sm text-yellow-500">Recent Submissions</h3>
                    </div>
                    <div id="recent-loadouts-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3"></div>
                </div>
            </div>

            <div id="load-more-wrapper" class="py-12 flex justify-center">
                <button id="load-more-btn" class="btn-standard btn-type-3 !py-3 !px-12 !text-base tracking-widest hidden">
                    <i class="fas fa-plus-circle mr-2"></i> LOAD MORE
                </button>
            </div>
        </section>
    </main>

    <!-- Mobile sticky: opens the upload / loadouts panel -->
    <div id="mobile-upload-bar" class="fixed bottom-0 left-0 w-full p-2 bg-gradient-to-t from-black via-black/90 to-transparent z-[50] pointer-events-none">
        <div class="pointer-events-auto">
            <button id="open-upload-mobile" class="btn-standard btn-type-1 w-full justify-center !text-xs !py-2 shadow-lg border border-yellow-500/50">
                <i class="fas fa-upload mr-1"></i> UPLOAD LOADOUT
            </button>
        </div>
    </div>

    <div id="item-hover-tooltip"></div>

    <div id="share-splash-overlay" class="fixed inset-0 bg-black/90 z-[80] hidden"></div>
    <div id="share-splash-modal" class="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-black border border-amber-500 hidden z-[90] rounded p-6 transform scale-95 transition-transform duration-300">
        <button id="close-splash-btn" class="absolute top-2 right-4 text-gray-500 hover:text-white"><i class="fas fa-times"></i></button>
        <div id="splash-loadout-content" class="mt-4"></div>
    </div>

    <!-- LOADOUTS + UPLOAD PANEL (slides in from the left; opened by the upload button) -->
    <div id="my-loadouts-backdrop" class="fixed inset-0 bg-black/80 z-[1900]" style="opacity:0; visibility:hidden; transition:opacity .3s ease;"></div>
    <div id="my-loadouts-panel" class="fixed top-0 left-0 h-full w-full md:w-[700px] border-r-2 border-yellow-500 shadow-2xl flex flex-col z-[2000] bg-[#050505]" style="transform: translateX(-100%); transition: transform .3s ease;">
        <div class="flex justify-between items-center p-4 border-b border-gray-800 bg-black">
            <h2 class="text-2xl font-normal text-yellow-400 uppercase tracking-tighter"><i class="fas fa-save mr-3"></i>Loadouts</h2>
            <button id="close-my-loadouts" class="text-gray-400 hover:text-white text-3xl font-normal leading-none">&times;</button>
        </div>

        <!-- Compact upload form -->
        <div class="p-3 border-b border-gray-800 bg-black/40 space-y-2 shrink-0">
            <input id="upload-title" type="text" maxlength="255" class="w-full bg-black border border-gray-800 rounded p-1.5 text-xs text-white focus:border-yellow-500 focus:outline-none" placeholder="Title">
            <div id="upload-faction" class="slider-container h-7 items-center w-full">
                <div class="slider-highlight"></div>
                <div class="slider-option active" data-faction="bugs"><img src="../common/icons/bugs.png" alt="">BUGS</div>
                <div class="slider-option" data-faction="bots"><img src="../common/icons/bots.png" alt="">BOTS</div>
                <div class="slider-option" data-faction="squids"><img src="../common/icons/squids.png" alt="">SQUIDS</div>
            </div>
            <input id="upload-author" type="text" maxlength="60" class="w-full bg-black border border-gray-800 rounded p-1.5 text-xs text-white focus:border-yellow-500 focus:outline-none" placeholder="Author">
            <div class="relative">
                <textarea id="upload-desc" maxlength="200" class="w-full bg-black border border-gray-800 rounded p-1.5 text-xs text-gray-300 h-12 resize-none focus:border-yellow-500 focus:outline-none scroll-thin" placeholder="Description"></textarea>
                <div id="upload-desc-count" class="text-[9px] text-gray-600 text-right leading-none">0/200</div>
            </div>
        </div>

        <div id="my-loadouts-list" class="flex-grow overflow-y-auto p-3 space-y-5 scroll-thin"></div>

        <!-- Submit pinned to the panel bottom (full-width on mobile) -->
        <div class="p-3 border-t border-gray-800 shrink-0">
            <button id="upload-submit-btn" class="btn-standard btn-type-1 w-full justify-center text-xs py-1.5 opacity-50 cursor-not-allowed" disabled><i class="fas fa-upload mr-1"></i> UPLOAD LOADOUT</button>
        </div>
    </div>

    <!-- Mobile Nav Root Component -->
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
</script>
    <script>
        window.helldiversFeaturedData = {
            itemIcons: {"NO PRIMARY":"empty.png","NO SECONDARY":"empty.png","NO GRENADE":"empty.png","NO STRATAGEM":"empty.png","NO ARMOUR":"empty.png","NO BOOSTER":"empty.png","AR-23 LIBERATOR":"liberator.png","AR-23P LIBERATOR PENETRATOR":"liberator_penetrator.png","AR-23A LIBERATOR CARBINE":"liberator_carbine.png","AR-23C LIBERATOR CONCUSSIVE":"liberator_concussive.png","STA-52 ASSAULT RIFLE":"sta52_assault_rifle.png","AR-32 PACIFIER":"pacifier.png","BR-14 ADJUDICATOR":"adjudicator.png","AR-61 TENDERISER":"tenderiser.png","MA5C ASSAULT RIFLE":"ma5c_assault_rifle.png","AR-2 COYOTE":"coyote.png","AR\/GL-21 ONE TWO":"one_two.png","AR-59 SUPPRESSOR":"suppressor.png","AR-11 ARBITRATOR":"arbitrator.png","R-2 AMENDMENT":"amendment.png","R-2124 CONSTITUTION":"constitution.png","R-6 DEADEYE":"deadeye.png","R-4 HYENA":"hyena.png","R-63 DILIGENCE":"diligence.png","R-72 CENSOR":"censor.png","R-63CS DILIGENCE COUNTER SNIPER":"diligence_cs.png","R-40 SIGHTLINER":"sightliner.png","PLAS-39 ACCELERATOR RIFLE":"accelerator.png","MP-98 KNIGHT":"knight.png","STA-11 SMG":"sta11_smg.png","SMG-37 DEFENDER":"defender.png","SMG-72 PUMMELLER":"pummeller.png","SMG-32 REPRIMAND":"reprimand.png","SMG-203 GALLANT":"gallant.png","M7S SMG":"m7s_smg.png","SMG\/FLAM-34 STOKER":"stoker.png","SG-20 HALT":"halt.png","SG-8 PUNISHER":"punisher.png","SG-8S SLUGGER":"slugger.png","SG-451 COOKOUT":"cookout.png","SG-97 SWEEPER":"sweeper.png","DBS-2 DOUBLE FREEDOM":"double_freedom.png","SG-225 BREAKER":"breaker.png","SG-225SP BREAKER SPRAY & PRAY":"breaker_sp.png","SG-225IE BREAKER INCENDIARY":"breaker_incendiary.png","M90A SHOTGUN":"m90a_shotgun.png","CB-9 EXPLODING CROSSBOW":"crossbow.png","VG-70 VARIABLE":"variable.png","JAR-5 DOMINATOR":"dominator.png","R-36 ERUPTOR":"eruptor.png","GL-15 EVICTOR":"evictor.png","SG-8P PUNISHER PLASMA":"punisher_plasma.png","ARC-12 BLITZER":"blitzer.png","LAS-5 SCYTHE":"scythe.png","LAS-16 SICKLE":"sickle.png","LAS-17 DOUBLE-EDGE SICKLE":"double_edge_sickle.png","LAS-13 TRIDENT":"trident.png","LAS-12 SAI":"sai.png","R\/40-K HOT-SHOT MARKSMAN RIFLE":"hot-shot_marksman_rifle.png","PLAS-1 SCORCHER":"scorcher.png","PLAS-101 PURIFIER":"purifier.png","FLAM-66 TORCHER":"torcher.png","P-2 PEACEMAKER":"peacemaker.png","P-19 REDEEMER":"redeemer.png","P-44 MIST":"mist.png","GP-31 GRENADE PISTOL":"grenade_pistol.png","GP-20 ULTIMATUM":"ultimatum.png","P\/40-K BOLT PISTOL":"bolt_pistol.png","P-34 BREACHER":"breacher.png","LAS-7 DAGGER":"dagger.png","P-4 SENATOR":"senator.png","P-113 VERDICT":"verdict.png","P-92 WARRANT":"warrant.png","SG-22 BUSHWHACKER":"bushwhacker.png","LAS-58 TALON":"talon.png","P-33 MISSILE PISTOL":"missile_pistol.png","P-11 STIM PISTOL":"stim_pistol.png","PLAS-15 LOYALIST":"loyalist.png","P-72 CRISPER":"crisper.png","M6C\/SOCOM PISTOL":"m6c_socom.png","P-35 RE-EDUCATOR":"re_educator.png","P-69 VETO":"veto.png","CQC-19 STUN LANCE":"stun_lance.png","CQC-2 SABRE":"sabre.png","CQC-30 STUN BATON":"stun_baton.png","CQC-5 COMBAT HATCHET":"combat_hatchet.png","CQC-42 MACHETE":"machete.png","CQC-73 ENTRENCHMENT TOOL":"entrenchment_tool.png","G-31 ARC":"arc.png","G-6 FRAG":"frag.png","G-12 HIGH EXPLOSIVE":"high_explosive.png","G-10 INCENDIARY":"incendiary.png","G-16 IMPACT":"impact.png","G-3 SMOKE":"smoke.png","G-89 SMOKESCREEN":"smokescreen.png","G-23 STUN":"stun.png","G-123 THERMITE":"thermite.png","G-13 INCENDIARY IMPACT":"incendiary_impact.png","G-4 GAS":"gas.png","K-2 THROWING KNIFE":"throwing_knife.png","G-50 SEEKER":"seeker.png","TED-63 DYNAMITE":"dynamite.png","G-142 PYROTECH":"pyrotech.png","G-109 URCHIN":"urchin.png","G-7 PINEAPPLE":"pineapple.png","G-8 IMMOLATION":"immolation.png","G-60 ANTI-TANK SEEKER":"anti-tank_seeker.png","TM-1 LURE MINE":"lure_mine.png","G\/40-K MELTA MINE":"melta_mine.png","G-11 CALTROPS":"caltrops.png","G\/SH-39 SHIELD":"shield.png","G-48 GIGA GRENADE":"giga_grenade.png","ORBITAL PRECISION STRIKE":"orbital_precision_strike.png","ORBITAL GATLING BARRAGE":"orbital_gatling_barrage.png","ORBITAL AIRBURST STRIKE":"orbital_airburst_strike.png","ORBITAL NAPALM BARRAGE":"orbital_napalm_barrage.png","ORBITAL 120MM HE BARRAGE":"orbital_120mm_he_barrage.png","ORBITAL WALKING BARRAGE":"orbital_walking_barrage.png","ORBITAL 380MM HE BARRAGE":"orbital_380mm_he_barrage.png","ORBITAL RAILCANNON STRIKE":"orbital_railcannon_strike.png","ORBITAL LASER":"orbital_laser.png","ORBITAL EMS STRIKE":"orbital_ems_strike.png","ORBITAL GAS STRIKE":"orbital_gas_strike.png","ORBITAL SMOKE STRIKE":"orbital_smoke_strike.png","EAGLE 500KG BOMB":"eagle_500kg_bomb.png","EAGLE STRAFING RUN":"eagle_strafing_run.png","EAGLE 110MM ROCKET PODS":"eagle_110mm_rocket_pods.png","EAGLE AIRSTRIKE":"eagle_airstrike.png","EAGLE CLUSTER BOMB":"eagle_cluster_bomb.png","EAGLE NAPALM AIRSTRIKE":"eagle_napalm_airstrike.png","EAGLE SMOKE STRIKE":"eagle_smoke_strike.png","EAGLE GAS AIRSTRIKE":"eagle_gas_airstrike.png","CQC-1 ONE TRUE FLAG":"one_true_flag.png","CQC-9 DEFOLIATION TOOL":"defoliation_tool.png","CQC-20 BREACHING HAMMER":"breaching_hammer.png","M-105 STALWART":"stalwart.png","MG-43 MACHINE GUN":"machine_gun.png","MG-206 HEAVY MACHINE GUN":"heavy_machine_gun.png","M-1000 MAXIGUN":"maxigun.png","RS-422 RAILGUN":"railgun.png","LAS-44 NOVA":"nova.png","APW-1 ANTI-MATERIEL RIFLE":"anti_materiel_rifle.png","PLAS-45 EPOCH":"epoch.png","GL-21 GRENADE LAUNCHER":"grenade_launcher.png","GL-28 BELT-FED GRENADE LAUNCHER":"belt_fed_grenade_launcher.png","GL-52 DE-ESCALATOR":"de_escalator.png","TX-41 STERILIZER":"sterilizer.png","S-11 SPEARGUN":"speargun.png","FLAM-40 FLAMETHROWER":"flamethrower.png","B\/FLAM-80 CREMATOR":"cremator.png","LAS-98 LASER CANNON":"laser_cannon.png","LAS-99 QUASAR CANNON":"quasar_cannon.png","40-K MELTAGUN":"meltagun.png","ARC-3 ARC THROWER":"arc_thrower.png","MLS-4X COMMANDO":"commando.png","EAT-17 EXPENDABLE ANTI-TANK":"expendable_anti_tank.png","EAT-700 EXPENDABLE NAPALM":"expendable_napalm.png","EAT-411 LEVELLER":"leveller.png","MS-11 SOLO SILO":"solo_silo.png","MGX-42 BULLET STORM":"bullet_storm.png","AC-8 AUTOCANNON":"autocannon.png","AMW-20 APEX":"apex.png","RL-77 AIRBURST ROCKET LAUNCHER":"airburst_rocket_launcher.png","FAF-14 SPEAR":"spear.png","STA-X3 W.A.S.P. LAUNCHER":"wasp.png","GR-8 RECOILLESS RIFLE":"recoilless_rifle.png","B-1 SUPPLY PACK":"supply_pack.png","B-100 PORTABLE HELLBOMB":"portable_hellbomb.png","B\/MD C4 PACK":"c4_pack.png","LIFT-182 WARP PACK":"warp_pack.png","LIFT-860 HOVER PACK":"hover_pack.png","LIFT-850 JUMP PACK":"jump_pack.png","SH-32 SHIELD GENERATOR PACK":"shield_generator_pack.png","SH-51 DIRECTIONAL SHIELD":"directional_shield.png","SH-20 BALLISTIC SHIELD BACKPACK":"ballistic_shield_backpack.png","AX\/AR-23 GUARD DOG":"guard_dog.png","AX\/LAS-5 ROVER":"rover.png","AX\/TX-13 DOG BREATH":"dog_breath.png","AX\/ARC-3 K-9":"k9.png","AX\/FLAM-75 HOT DOG":"hot_dog.png","M-103 SUPPLY FRV":"supply_frv.png","TD-220 BASTION MK XVI":"bastion.png","TD-110 MAELSTROM":"maelstrom.png","M-102 GUNNER FRV":"gunner_frv.png","EXO-49 EMANCIPATOR EXOSUIT":"emancipator.png","EXO-45 PATRIOT EXOSUIT":"patriot.png","EXO-55 BREAKTHROUGH EXOSUIT":"breakthrough.png","EXO-51 LUMBERER EXOSUIT":"lumberer.png","A\/G-16 GATLING SENTRY":"gatling_sentry.png","A\/MG-43 MACHINE GUN SENTRY":"machine_gun_sentry.png","A\/FLAM-40 FLAME SENTRY":"flame_sentry.png","A\/LAS-98 LASER SENTRY":"laser_sentry.png","A\/MLS-4X ROCKET SENTRY":"rocket_sentry.png","A\/AC-8 AUTOCANNON SENTRY":"autocannon_sentry.png","A\/M-23 EMS MORTAR SENTRY":"ems_mortar_sentry.png","A\/GM-17 GAS MORTAR SENTRY":"gas_mortar_sentry.png","A\/M-12 MORTAR SENTRY":"mortar_sentry.png","FX-12 SHIELD GENERATOR RELAY":"shield_generator_relay.png","E\/GL-21 GRENADIER BATTLEMENT":"grenadier_battlement.png","E\/AT-12 ANTI-TANK EMPLACEMENT":"anti_tank_emplacement.png","E\/MG-101 HMG EMPLACEMENT":"hmg_emplacement.png","A\/ARC-3 TESLA TOWER":"tesla_tower.png","MD-17 ANTI-TANK MINES":"anti_tank_mines.png","MD-8 GAS MINES":"gas_mines.png","MD-6 ANTI-PERSONNEL MINEFIELD":"anti_personnel_minefield.png","MD-14 INCENDIARY MINES":"incendiary_mines.png","ACCLIMATED (LIGHT)":"acclimated.png","ACCLIMATED (MEDIUM)":"acclimated.png","ACCLIMATED (HEAVY)":"acclimated.png","ADRENO-DEFIBRILLATOR (LIGHT)":"adreno_defibrillator.png","ADRENO-DEFIBRILLATOR (MEDIUM)":"adreno_defibrillator.png","ADRENO-DEFIBRILLATOR (HEAVY)":"adreno_defibrillator.png","ADVANCED FILTRATION (LIGHT)":"advanced_filtration.png","ADVANCED FILTRATION (MEDIUM)":"advanced_filtration.png","ADVANCED FILTRATION (HEAVY)":"advanced_filtration.png","BALLISTIC PADDING (LIGHT)":"ballistic_padding.png","BALLISTIC PADDING (MEDIUM)":"ballistic_padding.png","BALLISTIC PADDING (HEAVY)":"ballistic_padding.png","BLUNT-FORCE MITIGATION (LIGHT)":"blunt-force_mitigation.png","BLUNT-FORCE MITIGATION (MEDIUM)":"blunt-force_mitigation.png","BLUNT-FORCE MITIGATION (HEAVY)":"blunt-force_mitigation.png","CONCUSSIVE PADDING, GRENADIER (LIGHT)":"concussive_padding.png","CONCUSSIVE PADDING, GRENADIER (MEDIUM)":"concussive_padding.png","CONCUSSIVE PADDING, GRENADIER (HEAVY)":"concussive_padding.png","CONCUSSIVE PADDING, HAZMAT (LIGHT)":"concussive_padding.png","CONCUSSIVE PADDING, HAZMAT (MEDIUM)":"concussive_padding.png","CONCUSSIVE PADDING, HAZMAT (HEAVY)":"concussive_padding.png","CONCUSSIVE PADDING, REINFORCED (LIGHT)":"concussive_padding.png","CONCUSSIVE PADDING, REINFORCED (MEDIUM)":"concussive_padding.png","CONCUSSIVE PADDING, REINFORCED (HEAVY)":"concussive_padding.png","DEMOCRACY PROTECTS (LIGHT)":"democracy_protects.png","DEMOCRACY PROTECTS (MEDIUM)":"democracy_protects.png","DEMOCRACY PROTECTS (HEAVY)":"democracy_protects.png","DESERT STORMER (LIGHT)":"desert_stormer.png","DESERT STORMER (MEDIUM)":"desert_stormer.png","DESERT STORMER (HEAVY)":"desert_stormer.png","ELECTRICAL CONDUIT (LIGHT)":"electrical_conduit.png","ELECTRICAL CONDUIT (MEDIUM)":"electrical_conduit.png","ELECTRICAL CONDUIT (HEAVY)":"electrical_conduit.png","ENGINEERING KIT (LIGHT)":"engineering_kit.png","ENGINEERING KIT (MEDIUM)":"engineering_kit.png","ENGINEERING KIT (HEAVY)":"engineering_kit.png","EXTRA PADDING (LIGHT)":"extra_padding.png","EXTRA PADDING (MEDIUM)":"extra_padding.png","EXTRA PADDING (HEAVY)":"extra_padding.png","FEET FIRST (LIGHT)":"feet_first.png","FEET FIRST (MEDIUM)":"feet_first.png","FEET FIRST (HEAVY)":"feet_first.png","FORTIFIED (LIGHT)":"fortified.png","FORTIFIED (MEDIUM)":"fortified.png","FORTIFIED (HEAVY)":"fortified.png","GUNSLINGER (LIGHT)":"gunslinger.png","GUNSLINGER (MEDIUM)":"gunslinger.png","GUNSLINGER (HEAVY)":"gunslinger.png","INFLAMMABLE (LIGHT)":"inflammable.png","INFLAMMABLE (MEDIUM)":"inflammable.png","INFLAMMABLE (HEAVY)":"inflammable.png","INTEGRATED EXPLOSIVES (LIGHT)":"integrated_explosives.png","INTEGRATED EXPLOSIVES (MEDIUM)":"integrated_explosives.png","INTEGRATED EXPLOSIVES (HEAVY)":"integrated_explosives.png","KINETIC DISPLACEMENT MITIGATION (LIGHT)":"kinetic_displacement_mitigation.png","KINETIC DISPLACEMENT MITIGATION (MEDIUM)":"kinetic_displacement_mitigation.png","KINETIC DISPLACEMENT MITIGATION (HEAVY)":"kinetic_displacement_mitigation.png","MED-KIT (LIGHT)":"med_kit.png","MED-KIT (MEDIUM)":"med_kit.png","MED-KIT (HEAVY)":"med_kit.png","OXYGENATOR (LIGHT)":"oxygenator.png","OXYGENATOR (MEDIUM)":"oxygenator.png","OXYGENATOR (HEAVY)":"oxygenator.png","PEAK PHYSIQUE (LIGHT)":"peak_physique.png","PEAK PHYSIQUE (MEDIUM)":"peak_physique.png","PEAK PHYSIQUE (HEAVY)":"peak_physique.png","REDUCED SIGNATURE (LIGHT)":"reduced_signature.png","REDUCED SIGNATURE (MEDIUM)":"reduced_signature.png","REDUCED SIGNATURE (HEAVY)":"reduced_signature.png","REINFORCED EPAULETTES (LIGHT)":"reinforced_epaulettes.png","REINFORCED EPAULETTES (MEDIUM)":"reinforced_epaulettes.png","REINFORCED EPAULETTES (HEAVY)":"reinforced_epaulettes.png","ROCK SOLID (LIGHT)":"rock_solid.png","ROCK SOLID (MEDIUM)":"rock_solid.png","ROCK SOLID (HEAVY)":"rock_solid.png","SCOUT (LIGHT)":"scout.png","SCOUT (MEDIUM)":"scout.png","SCOUT (HEAVY)":"scout.png","SERVO-ASSISTED (LIGHT)":"servo_assisted.png","SERVO-ASSISTED (MEDIUM)":"servo_assisted.png","SERVO-ASSISTED (HEAVY)":"servo_assisted.png","SIEGE-READY (LIGHT)":"siege_ready.png","SIEGE-READY (MEDIUM)":"siege_ready.png","SIEGE-READY (HEAVY)":"siege_ready.png","STATIONARY SHROUD (LIGHT)":"stationary_shroud.png","STATIONARY SHROUD (MEDIUM)":"stationary_shroud.png","STATIONARY SHROUD (HEAVY)":"stationary_shroud.png","SUPPLEMENTAL ADRENALINE (LIGHT)":"supplemental_adrenaline.png","SUPPLEMENTAL ADRENALINE (MEDIUM)":"supplemental_adrenaline.png","SUPPLEMENTAL ADRENALINE (HEAVY)":"supplemental_adrenaline.png","TRUE GRIT (LIGHT)":"true_grit.png","TRUE GRIT (MEDIUM)":"true_grit.png","TRUE GRIT (HEAVY)":"true_grit.png","UNFLINCHING (LIGHT)":"unflinching.png","UNFLINCHING (MEDIUM)":"unflinching.png","UNFLINCHING (HEAVY)":"unflinching.png","CONCEALED INSERTION":"concealed_insertion.png","VITALITY ENHANCEMENT":"vitality_enhancement.png","STAMINA ENHANCEMENT":"stamina_enhancement.png","MUSCLE ENHANCEMENT":"muscle_enhancement.png","UAV RECON BOOSTER":"uav_recon_booster.png","INCREASED REINFORCEMENT BUDGET":"increased_reinforcement_budget.png","FLEXIBLE REINFORCEMENT BUDGET":"flexible_reinforcement_budget.png","HELLPOD SPACE OPTIMISATION":"hellpod_space_optimisation.png","LOCALISATION CONFUSION":"localisation_confusion.png","EXPERT EXTRACTION PILOT":"expert_extraction_pilot.png","MOTIVATIONAL SHOCKS":"motivational_shocks.png","EXPERIMENTAL INFUSION":"experimental_infusion.png","FIREBOMB HELLPODS":"firebomb_hellpods.png","SAMPLE SCANNER":"sample_scanner.png","DEAD SPRINT":"dead_sprint.png","ARMED RESUPPLY PODS":"armed_resupply_pods.png","SAMPLE EXTRICATOR":"sample_extricator.png","STUN PODS":"stun_pods.png","INTEGRATED EXTINGUISHERS":"integrated_extinguishers.png","SURPLUS EAT ALLOCATION":"surplus_eat_allocation.png"},
            itemInfo: {"NO PRIMARY":{"icon":"empty.png","code":"-","description":""},"NO SECONDARY":{"icon":"empty.png","code":"-","description":""},"NO GRENADE":{"icon":"empty.png","code":"-","description":""},"NO STRATAGEM":{"icon":"empty.png","code":"-","description":""},"NO ARMOUR":{"icon":"empty.png","code":"-","description":""},"NO BOOSTER":{"icon":"empty.png","code":"-","description":""},"AR-23 LIBERATOR":{"icon":"liberator.png","code":"-","description":"Democracy's standard issue assault rifle. It performs well against light enemies at any range."},"AR-23P LIBERATOR PENETRATOR":{"icon":"liberator_penetrator.png","code":"-","description":"Medium penetration liberator variant. It has lower damage than the liberator, but performs better against medium enemies."},"AR-23A LIBERATOR CARBINE":{"icon":"liberator_carbine.png","code":"-","description":"High fire-rate liberator variant. Fast handling and higher fire rate and spread make it great for light enemies at close range."},"AR-23C LIBERATOR CONCUSSIVE":{"icon":"liberator_concussive.png","code":"-","description":"A staggering liberator variant. Low fire rate hurts its DPS, but it staggers enemies and greatly pushes them away with each shot."},"STA-52 ASSAULT RIFLE":{"icon":"sta52_assault_rifle.png","code":"-","description":"Assault rifle by St\u00e5l Arms. It uses a higher capacity magazine than the liberator, but less total ammo."},"AR-32 PACIFIER":{"icon":"pacifier.png","code":"-","description":"Medium penetration stun rifle. It can stun medium and light enemies at the expense of lower damage."},"BR-14 ADJUDICATOR":{"icon":"adjudicator.png","code":"-","description":"Medium penetration assault rifle. Boasts higher damage than the Penetrator, but higher recoil and less capacity. Good for tap fire against medium targets."},"AR-61 TENDERISER":{"icon":"tenderiser.png","code":"-","description":"Light penetration assault rifle. Has high damage per shot, but high recoil and low capacity. Good for tap fire on light targets and precision shots on medium targets."},"MA5C ASSAULT RIFLE":{"icon":"ma5c_assault_rifle.png","code":"-","description":"Medium penetration assault rifle from ODST. It has higher damage than the Penetrator and performs well against medium enemies."},"AR-2 COYOTE":{"icon":"coyote.png","code":"-","description":"Medium penetration assault rifle with incendiary ammunition. It can set light and medium enemies on fire with sustained fire."},"AR\/GL-21 ONE TWO":{"icon":"one_two.png","code":"-","description":"Assault rifle with an underbarrel grenade launcher. Has worse handling and less extra ammo than other rifles, but adds the versatility to close spawners or clear groups of enemies with the launcher."},"AR-59 SUPPRESSOR":{"icon":"suppressor.png","code":"-","description":"Suppressed assault rifle with light penetration. It is ideal for stealth missions and avoiding detection of patrols and guards."},"AR-11 ARBITRATOR":{"icon":"arbitrator.png","code":"","description":"Caseless rifle with an underbarrel medium penetration shotgun. The rifle has a fast fire rate and high recoil, but can be managed by burst fire mode. Has slow handling, but high versatility against light and medium enemies."},"R-2 AMENDMENT":{"icon":"amendment.png","code":"-","description":"Marksman rifle with light penetration and a bayonet. High damage per shot and precision makes this excellent at hitting weak points, while burst fire mode allows quicker damage output."},"R-2124 CONSTITUTION":{"icon":"constitution.png","code":"-","description":"Ceremonial rifle with medium penetration, a bayonet, and rounds reload. It has low fire rate and damage without many advantages. Good for helldivers who like a challenge."},"R-6 DEADEYE":{"icon":"deadeye.png","code":"-","description":"High damage lever action rifle with medium penetration and good stagger force. Great at long range precision shots against medium enemies."},"R-4 HYENA":{"icon":"hyena.png","code":"-","description":"Medium penetration marksman rifle with incendiary ammo. It deals more damage than the diligence counter sniper, but with much slower fire rate, worse handling and less overall ammo. Good at hitting weak points of medium enemies at long range."},"R-63 DILIGENCE":{"icon":"diligence.png","code":"-","description":"Marksman rifle with light penetration. High damage and and precision with good scope choices make this great at hitting weak points at long range."},"R-72 CENSOR":{"icon":"censor.png","code":"-","description":"Silenced marksman rifle. High damage and and precision make it great at long range while avoiding detection."},"R-63CS DILIGENCE COUNTER SNIPER":{"icon":"diligence_cs.png","code":"-","description":"Medium penetration marksman rifle. It has higher damage and penetration than the Diligence, but less capacity and overall ammo. Performs great against medium enemies."},"R-40 SIGHTLINER":{"icon":"sightliner.png","code":"","description":"Heavy penetration sniper rifle. The slow rate of fire and ergonomics make it impractical at close range, but it excels at providing support fire against medium and some heavy enemies from a tactical distance."},"PLAS-39 ACCELERATOR RIFLE":{"icon":"accelerator.png","code":"-","description":"Burst-fire plasma sniper rifle. It can only fire in 3 round bursts with 9 capacity, but dispatches medium enemies at range with ease. Works well with siege-ready armor due to frequent reloads."},"MP-98 KNIGHT":{"icon":"knight.png","code":"-","description":"Submachine gun with extremely high fire rate. Great at close range against light and fast targets."},"STA-11 SMG":{"icon":"sta11_smg.png","code":"-","description":"Submachine gun with high rate of fire by St\u00e5l Arms. It has high capacity and reduced recoil. Great at close range against light and fast targets."},"SMG-37 DEFENDER":{"icon":"defender.png","code":"-","description":"Submachine gun with average fire rate. Good for sustained fire at close range."},"SMG-72 PUMMELLER":{"icon":"pummeller.png","code":"-","description":"Submachine gun with stun rounds. It can stun light enemies at the expense of lower rate of fire."},"SMG-32 REPRIMAND":{"icon":"reprimand.png","code":"-","description":"Medium penetration submachine gun that cannot be used one-handed. Trades lower capacity for higher damage."},"SMG-203 GALLANT":{"icon":"gallant.png","code":"-","description":"Medium penetration submachine gun with extremely fast fire rate. It has lower damage than the Knight, but higher penetration. Good in close range against medium targets."},"M7S SMG":{"icon":"m7s_smg.png","code":"-","description":"Suppressed submachine gun from ODST. Ideal for stealth missions at close range."},"SMG\/FLAM-34 STOKER":{"icon":"stoker.png","code":"-","description":"Submachine gun with an underbarrel flamethrower. Has worse handling and slower fire rate than other SMG's, but the flamethrower adds a heavy penetration option at close range."},"SG-20 HALT":{"icon":"halt.png","code":"-","description":"Shotgun with both stun rounds and medium penetration flechettes. The stun rounds apply a 5 second stun effect, giving you time dispatch the target. The extreme spread pattern limits it to close range, however."},"SG-8 PUNISHER":{"icon":"punisher.png","code":"-","description":"Light penetration shotgun with high damage and stagger force, using rounds reload. Each shot staggers medium enemies so they can't fight back. It can also equip a choke or duckbill to modify spread."},"SG-8S SLUGGER":{"icon":"slugger.png","code":"-","description":"Medium penetration Punisher variant firing solid slugs. Great at targeting weak points at close range. Staggers the enemy if you miss the weak spot."},"SG-451 COOKOUT":{"icon":"cookout.png","code":"-","description":"Light penetration Punisher variant using incendiary ammo. It can set fire to enemies if enough pellets hit."},"SG-97 SWEEPER":{"icon":"sweeper.png","code":"-","description":"Medium penetration shotgun with a bayonet. It can be continuously slamfire at a faster fire rate than other pump action shotguns, but has lower stagger force. It can also equip a choke or duckbill to modify spread."},"DBS-2 DOUBLE FREEDOM":{"icon":"double_freedom.png","code":"-","description":"Medium penetration shotgun with two barrels. It can fire both barrels simultaneously, but needs constant reloads. The siege armor passive greatly reduces reload time."},"SG-225 BREAKER":{"icon":"breaker.png","code":"-","description":"Automatic shotgun with high fire rate. Great at close range crowd control. It can also equip a choke or duckbill to modify spread."},"SG-225SP BREAKER SPRAY & PRAY":{"icon":"breaker_sp.png","code":"-","description":"Breaker variant firing birdshot in a horizontal spread. The damage is low, but boasts high ammo capacity and reserves. Great at hitting lots of light enemies at close range."},"SG-225IE BREAKER INCENDIARY":{"icon":"breaker_incendiary.png","code":"-","description":"Breaker variant firing incendiary ammo. It spreads fire pellets to set multiple enemies on fire. Great at crowd control of light enemies. It can also equip a choke or duckbill to modify spread."},"M90A SHOTGUN":{"icon":"m90a_shotgun.png","code":"-","description":"Medium penetration shotgun from ODST. High damage and stagger at the cost of magazine size and total ammo count. "},"CB-9 EXPLODING CROSSBOW":{"icon":"crossbow.png","code":"-","description":"Crossbow firing medium penetrating explosive bolts. Great at closing bug holes!"},"VG-70 VARIABLE":{"icon":"variable.png","code":"-","description":"Volley gun with three firing modes. Auto fires like a machine gun with different RPM options. Volley mode fires 7 shots simultaneously, good for heavier targets. Total mode fires all ammunition and has extreme recoil."},"JAR-5 DOMINATOR":{"icon":"dominator.png","code":"-","description":"Fires jet-propelled ammo with no damage falloff. It has high damage and stagger force in exchange for poor handling, high recoil, and small magazine. Best for medium sized targets and weak points."},"R-36 ERUPTOR":{"icon":"eruptor.png","code":"-","description":"Bolt action rifle firing explosive rounds with shrapnel. The projectile is heavy penetration, while the shrapnel hits nearby enemies (and helldivers). New bolts need to be racked manually if interrupted. Also great at closing bug holes."},"GL-15 EVICTOR":{"icon":"evictor.png","code":"","description":"Medium penetration grenade launcher. It detonates on impact in a wide area, but grenades ricochet if fired too close. Great for horde clear and destroying spawners."},"SG-8P PUNISHER PLASMA":{"icon":"punisher_plasma.png","code":"-","description":"Medium penetration explosive plasma launcher. The plasma fires in an arc and explodes in proximity with high stagger force. It also does full durable damage. Great at crowd control of medium enemies at mid range."},"ARC-12 BLITZER":{"icon":"blitzer.png","code":"-","description":"Medium penetration arc shotgun with infinite ammo. Chains to anything behind the initial target, friend or foe. Slow fire rate, but stuns its targets briefly, allowing continuous stun. Great crowd control at close range."},"LAS-5 SCYTHE":{"icon":"scythe.png","code":"-","description":"Light penetration laser beam with a heat sink. It has low single target damage, but quickly ignites enemies when sweeping across a crowd. Compatible with custom heat sinks. Great for crowd control of light enemies."},"LAS-16 SICKLE":{"icon":"sickle.png","code":"-","description":"Rapid fire energy rifle with a heat sink. Compared to an assault rifle, it has more spread and a brief delay, but almost no recoil."},"LAS-17 DOUBLE-EDGE SICKLE":{"icon":"double_edge_sickle.png","code":"-","description":"Rapid fire energy rifle with safety features removed. It increases penetration and damage over time at the cost of damaging the user. Self damage is reduced by inflammable armor and vitality booster."},"LAS-13 TRIDENT":{"icon":"trident.png","code":"-","description":"Rapid fire laser shotgun with a heat sink. It fires six beams in a horizontal spread, but gains heat quickly. Great against crowds of light enemies at close range."},"LAS-12 SAI":{"icon":"sai.png","code":"","description":"Medium penetration laser submachine gun with heat sink. It has a wide spread and slow projectile speed, but high fire rate. Compatible with custom heat sinks or a focus lens to reduce spread. Great in close range against light and medium enemies."},"R\/40-K HOT-SHOT MARKSMAN RIFLE":{"icon":"hot-shot_marksman_rifle.png","code":"-","description":"Medium penetration marksman rifle that can over-penetrate targets. It has high damage and low recoil, but slow ergonomics and limited ammo."},"PLAS-1 SCORCHER":{"icon":"scorcher.png","code":"-","description":"Mixed penetration plasma rifle. While the projectile is light penetration, the explosion is medium. It deals high durable damage, useful against exposed parts of heavy enemies, but suffers from very limited ammo reserves."},"PLAS-101 PURIFIER":{"icon":"purifier.png","code":"-","description":"Medium penetration charged plasma rifle. The damage, explosion radius, and stagger increase greatly when charged. Tap fire can be used for immediate damage."},"FLAM-66 TORCHER":{"icon":"torcher.png","code":"-","description":"Lightweight flamethrower. Ignite the pilot light before firing. It boasts better handling and reload than larger flamethrowers at the expense of lower tank capacity. Great at close range crowd control and heavy enemies too."},"P-2 PEACEMAKER":{"icon":"peacemaker.png","code":"-","description":"Reliable light penetration pistol. It has high capacity and reserve ammo. Great for conserving ammo of other weapons."},"P-19 REDEEMER":{"icon":"redeemer.png","code":"-","description":"Automatic pistol with high fire rate. Great for close range crowd control."},"P-44 MIST":{"icon":"mist.png","code":"","description":"Automatic pistol with moderate fire rate. Great for close range crowd control."},"GP-31 GRENADE PISTOL":{"icon":"grenade_pistol.png","code":"-","description":"Grenade pistol. Fires grenades. Great at closing bug holes!"},"GP-20 ULTIMATUM":{"icon":"ultimatum.png","code":"-","description":"Anti-tank grenade launcher. It has short range, a dangerous blast radius, and only carries 2 shots, but it can take out most heavy threats instantly."},"P\/40-K BOLT PISTOL":{"icon":"bolt_pistol.png","code":"-","description":"Heavy penetration explosive pistol. The heavy damage comes at the cost of extreme recoil and limited ammo. Good against medium enemies."},"P-34 BREACHER":{"icon":"breacher.png","code":"","description":"Sticky anti-tank grenade launcher. It sticks to an enemy and explodes after a delay. One shot is enough to dispatch most enemies, but it has limited ammo. Great against heavy enemies."},"LAS-7 DAGGER":{"icon":"dagger.png","code":"-","description":"Laser sidearm with heat sink. It has low single target damage, but quickly ignites enemies when sweeping across a crowd. Good for crowd control of light enemies."},"P-4 SENATOR":{"icon":"senator.png","code":"-","description":"Heavy penetration pistol. Uses a quick loader when empty, otherwise reloads one round at a time. Good against some heavy enemies."},"P-113 VERDICT":{"icon":"verdict.png","code":"-","description":"Medium penetration pistol. It has lower capacity and ammo than the Peacemaker, but higher damage. Great all rounder."},"P-92 WARRANT":{"icon":"warrant.png","code":"-","description":"Medium penetration guided pistol. It locks onto the enemy to fire jet assisted homing ammo. Great for small or fast targets. It can also switch to unguided mode."},"SG-22 BUSHWHACKER":{"icon":"bushwhacker.png","code":"-","description":"Light penetration shotgun sidearm with high stagger force. It can fire all three barrels simultaneously, but needs constant reloads. Great at close range. The gunslinger passive greatly reduces reload time."},"LAS-58 TALON":{"icon":"talon.png","code":"-","description":"Medium penetration energy sidearm with a heat sink. It boasts high damage and accuracy, but gains heat quickly. Great for light enemies at any range."},"P-33 MISSILE PISTOL":{"icon":"missile_pistol.png","code":"-","description":"Anti-tank guided missile pistol. It one-shots gunships and stingrays and has a non-guided mode. Good against mobile, heavy threats."},"P-11 STIM PISTOL":{"icon":"stim_pistol.png","code":"-","description":"Stim launcher for healing allies at range. Provides large stim capacity to team, especially on commando missions. Fired stims benefit from the experimental infusion booster and med-kit armor."},"PLAS-15 LOYALIST":{"icon":"loyalist.png","code":"-","description":"Medium penetration charged plasma sidearm. The damage, explosion radius, and stagger increase greatly when charged. Great durable damage for a sidearm."},"P-72 CRISPER":{"icon":"crisper.png","code":"-","description":"Flamethrower sidearm. Ignite the pilot light before firing. It has the smallest capacity of flamethrowers, but can fire one-handed while retreating. Great at close range crowd control."},"M6C\/SOCOM PISTOL":{"icon":"m6c_socom.png","code":"-","description":"Suppressed light penetration pistol from ODST. It is more damaging than the Peacemaker, but has lower capacity. Ideal for stealth gameplay."},"P-35 RE-EDUCATOR":{"icon":"re_educator.png","code":"-","description":"Heavy penetration dart gun inflicting confusion. It has very low ammo and deals minor damage, but can confuse all but the heaviest enemies in a single shot. Good for keeping dangerous foes distracted."},"P-69 VETO":{"icon":"veto.png","code":"-","description":"Medium penetration pistol firing jet-propelled ammo. It has high stagger force and no damage falloff, but heavy recoil and slow reloads. Reloading uses 6 round clips instead of a full magazine. Good for staggering medium enemies."},"CQC-19 STUN LANCE":{"icon":"stun_lance.png","code":"-","description":"Long reach melee weapon with stun effect. It pushes enemies back and stuns them with each strike. Thrusts cannot hit multiple targets, however. Good against enemies that are dangerous up close."},"CQC-2 SABRE":{"icon":"sabre.png","code":"-","description":"Fast melee weapon with wide swings. It swings faster than other melee weapons, but deals less damage. Great against hordes of weak melee enemies."},"CQC-30 STUN BATON":{"icon":"stun_baton.png","code":"-","description":"Melee weapon with stun effect. It swings wide, but stops at the first hit enemy. Good self defense in close quarters."},"CQC-5 COMBAT HATCHET":{"icon":"combat_hatchet.png","code":"-","description":"Fast melee weapon. It deals more damage than the Sabre, but swings slower. Great against hordes of weak melee enemies."},"CQC-42 MACHETE":{"icon":"machete.png","code":"-","description":"High damage melee weapon. Swings have long end lag, but deal heavy damage to all enemies hit. Stamina regenerates between swings."},"CQC-73 ENTRENCHMENT TOOL":{"icon":"entrenchment_tool.png","code":"-","description":"Tool for digging trenches with a melee attack. Aim-fire to dig or hip-fire to melee. Good for creating cover for helldivers or sentries."},"G-31 ARC":{"icon":"arc.png","code":"-","description":"Arc grenade with heavy penetration. It bounces 5 times, sending out arcs against anything nearby. The bouncing can be unpredictable and arcs can chain to helldivers. Great against hordes if you use it with caution."},"G-6 FRAG":{"icon":"frag.png","code":"-","description":"Medium penetration grenade with shrapnel. It has the most reserve ammo of any grenade. Great for closing bug holes."},"G-12 HIGH EXPLOSIVE":{"icon":"high_explosive.png","code":"-","description":"Heavy penetration grenade. It has a longer fuse and smaller blast radius than the Frag, but deals more damage to heavy targets."},"G-10 INCENDIARY":{"icon":"incendiary.png","code":"-","description":"Fire grenade. It leaves an area of fire on the ground that lasts 20 seconds, burning longer than the Incendiary Impact. Great at area denial against hordes."},"G-16 IMPACT":{"icon":"impact.png","code":"-","description":"Heavy penetration impact grenade. Deals instant damage in a small area. Good against heavy enemy weak points and emplacements."},"G-3 SMOKE":{"icon":"smoke.png","code":"-","description":"Smoke grenade. It creates an area of smoke to conceal your precise location from enemies. Enemies that spotted you will continue attacking the last known location while you leave. Great for retreating or repositioning."},"G-89 SMOKESCREEN":{"icon":"smokescreen.png","code":"-","description":"Impact smoke grenade. It creates an area of smoke to conceal your precise location from enemies. Enemies that spotted you will continue attacking the last known location while you leave. Great for retreating or repositioning."},"G-23 STUN":{"icon":"stun.png","code":"-","description":"Stun grenade. It staggers and stuns enemies in an area for 5 seconds. It has a relatively large area and affects all but the largest enemies. Great for survival."},"G-123 THERMITE":{"icon":"thermite.png","code":"-","description":"Sticky anti-tank grenade. It sticks to an enemy, ignites after 2.9 seconds, and explodes after another 6.5 seconds. It offers a delayed but powerful solution for heavy enemies at close range."},"G-13 INCENDIARY IMPACT":{"icon":"incendiary_impact.png","code":"-","description":"Fire impact grenade. It leaves an area of fire on the ground that lasts 15 seconds, burning shorter than the Incendiary. Great at area denial against hordes."},"G-4 GAS":{"icon":"gas.png","code":"-","description":"Gas grenade with anti-tank penetration. It leaves a cloud of gas that confuses enemies and deals minor damage. The explosion is still capable of closing spawners. Great at crowd control."},"K-2 THROWING KNIFE":{"icon":"throwing_knife.png","code":"-","description":"Medium penetration throwable. Knives are silent and have a generous supply. Good for stealth and saving ammo of other weapons."},"G-50 SEEKER":{"icon":"seeker.png","code":"-","description":"Heavy penetration homing grenade. It flies towards enemies and explodes on impact. The Seeker's priorities are: your marked target, an aerial enemy, then other enemies. Great against flying enemies."},"TED-63 DYNAMITE":{"icon":"dynamite.png","code":"-","description":"Heavy penetration explosive. It deals heavy damage and stagger in a large area, but has few uses. The programmable timer can be set to 5, 15, or 60 seconds. It also has a high demolition force that can destroy fabricators from the outside."},"G-142 PYROTECH":{"icon":"pyrotech.png","code":"-","description":"Fire grenade shoots sparks. The sparks quickly ignite enemies in an area and can affect heavy enemies. Good versatility against both crowds and heavy enemies."},"G-109 URCHIN":{"icon":"urchin.png","code":"-","description":"Sticky stun grenade. It sticks to an enemy and periodically emits several stagger and stun pulses. The effect is limited to a single enemy, but lasts quite a while. Great at stunning heavy targets."},"G-7 PINEAPPLE":{"icon":"pineapple.png","code":"-","description":"Medium penetration cluster grenade. Scatters explosives in a wide area. The bombs can be scattered further if detonated in the air. Great for hordes of enemies."},"G-8 IMMOLATION":{"icon":"immolation.png","code":"","description":"Fire impact grenade. It leaves an area of fire on the ground that lasts 27 seconds, burning longer than the Incendiary, but does not close spawners. Great at area denial against hordes."},"G-60 ANTI-TANK SEEKER":{"icon":"anti-tank_seeker.png","code":"","description":"Anti-tank homing grenade. It flies towards enemies and explodes on impact, prioritizing your pinged target. Good against heavy or flying enemies."},"TM-1 LURE MINE":{"icon":"lure_mine.png","code":"-","description":"Anti-tank mine that lures enemies. It sticks to any surface and explodes when enemies get close. It can be placed near a minefield, a tesla tower, or a damaged hellbomb to attract enemies to it."},"G\/40-K MELTA MINE":{"icon":"melta_mine.png","code":"-","description":"Anti-tank mine. It arms when it hits the ground and explodes when a medium or larger enemy steps on it. Great against heavy enemies that like to chase helldivers."},"G-11 CALTROPS":{"icon":"caltrops.png","code":"","description":"Medium penetration stun mines. It scatters stun mines after hitting a surface and can be set to a narrow or wide spread. Good at slowing enemy advance."},"G\/SH-39 SHIELD":{"icon":"shield.png","code":"-","description":"Deployable personal shield. It blocks damage from all directions for a limited time. The shield is small, but protects a helldiver from significant harm. It can also protect sentries and emplacements."},"G-48 GIGA GRENADE":{"icon":"giga_grenade.png","code":"-","description":"Anti-tank impact grenade. It deals massive damage in a large radius, but has very few grenades and short throwing range. Good against large enemies and crowds."},"ORBITAL PRECISION STRIKE":{"icon":"orbital_precision_strike.png","code":"RRU","description":"Fires a single shot with high direct damage and demolition with a low cooldown. Great for destroying heavy enemies and objectives with a direct hit."},"ORBITAL GATLING BARRAGE":{"icon":"orbital_gatling_barrage.png","code":"RDLUU","description":"Fires a spray of anti-tank and explosive rounds on a short cooldown. Minimum safe distance is 25m. Explosive rounds are fired every 4th shot. Great at clearing groups of light-medium enemies and damaging heavy units."},"ORBITAL AIRBURST STRIKE":{"icon":"orbital_airburst_strike.png","code":"RRR","description":"Fires 4 shots that release a wide area of medium-penetration shrapnel with 4 seconds between shots. Minimum safe distance is 40m. Great at clearing hordes of light-medium enemies and terminid spawns."},"ORBITAL NAPALM BARRAGE":{"icon":"orbital_napalm_barrage.png","code":"RRDLRU","description":"Bombards a wide area with napalm. Minimum safe distance is 65m. It can dispatch almost any enemy in its effect. Great at large area denial while defending ground."},"ORBITAL 120MM HE BARRAGE":{"icon":"orbital_120mm_he_barrage.png","code":"RRDLRD","description":"Bombards a area with explosives. Minimum safe distance is 50m. It deals less damage, but has a shorter cooldown than the 380mm Barrage. Great at shelling bases."},"ORBITAL WALKING BARRAGE":{"icon":"orbital_walking_barrage.png","code":"RDRDRD","description":"Bombards a line with explosives moving away from the user. It uses the same roiunds as the 380mm. Great at shelling bases while advancing."},"ORBITAL 380MM HE BARRAGE":{"icon":"orbital_380mm_he_barrage.png","code":"RDUULDD","description":"Bombards a area with explosives. Minimum safe distance is 65m. It deals more damage, but has a longer cooldown than the 120mm Barrage. Great at shelling bases."},"ORBITAL RAILCANNON STRIKE":{"icon":"orbital_railcannon_strike.png","code":"RUDDR","description":"Targets the largest enemy and deals massive damage. Target finding operates in a 25m radius. Great at deleting a single heavy unit."},"ORBITAL LASER":{"icon":"orbital_laser.png","code":"RDURD","description":"Fires a continuous anti-tank laser that sweeps towards enemies. It can take out one or more heavy enemies, multiple spawners, and hordes of chaff, but is limited to 3 uses."},"ORBITAL EMS STRIKE":{"icon":"orbital_ems_strike.png","code":"RRLD","description":"Creates a large stun effect for 15 seconds. The projectile can also close spawners. Great at wide area crowd control."},"ORBITAL GAS STRIKE":{"icon":"orbital_gas_strike.png","code":"RRDR","description":"Creates a large gas cloud for 15 seconds. Deals minor damage and confuses enemies. The projectile can also close spawners. Great at wide area crowd control."},"ORBITAL SMOKE STRIKE":{"icon":"orbital_smoke_strike.png","code":"RRDU","description":"Creates a large cloud of smoke, blocking sight. Great for retreating or repositioning."},"EAGLE 500KG BOMB":{"icon":"eagle_500kg_bomb.png","code":"URDDD","description":"Drops a single, high damage explosive. It can destroy almost anything near the center of the blast. Great against heavy enemies and objectives."},"EAGLE STRAFING RUN":{"icon":"eagle_strafing_run.png","code":"URR","description":"Fires a line of small explosive rounds away from the user. It has a faster response time and more uses than other eagle stratagems. Great against crowds and some heavy units. "},"EAGLE 110MM ROCKET PODS":{"icon":"eagle_110mm_rocket_pods.png","code":"URUL","description":"Targets the largest enemy and fires a salvo of rockets. Target finding operates in a 25m radius. It deals less damage than a Railcannon, but has significantly more uses. Great against moderately heavy enemies."},"EAGLE AIRSTRIKE":{"icon":"eagle_airstrike.png","code":"URDR","description":"Drops a line of bombs perpendicular to the user. It can destroy multiple spawners in a single sweep. Great against spawners, heavy enemies, and small crowds."},"EAGLE CLUSTER BOMB":{"icon":"eagle_cluster_bomb.png","code":"URDDR","description":"Drops a line of medium penetration cluster bombs perpendicular to the user. Clusters spread across a wide area, but cannot destroy spawners. Great against hordes of enemies."},"EAGLE NAPALM AIRSTRIKE":{"icon":"eagle_napalm_airstrike.png","code":"URDU","description":"Drops a line of fire bombs perpendicular to the user. Napalm spreads across a wide area, but cannot destroy spawners. Great at immediate area denial."},"EAGLE SMOKE STRIKE":{"icon":"eagle_smoke_strike.png","code":"URUD","description":"Creates a screen of smoke perpendicular to the user, blocking sight. Great for retreating or repositioning."},"EAGLE GAS AIRSTRIKE":{"icon":"eagle_gas_airstrike.png","code":"URLR","description":"The Eagle Gas Airstrike is an offensive stratagem that releases an gas payload that damages enemies and applies a confusion effect over a large area. The Eagle Gas Airstrike will be awarded to all Helldivers who have participated in any stage of the Counterdissident Hammer Campaign. It was given out to Helldivers for 72 hours as part of the \"Barrier Enhancement\" Major Order of the Counterdissident Hammer Campaign."},"CQC-1 ONE TRUE FLAG":{"icon":"one_true_flag.png","code":"DLRRU","description":"Patriotic melee weapon. It deals high damage and staggers the enemies of Super Earth. Waving the flag by holding the inspect button taunts those who hate democracy to target the user."},"CQC-9 DEFOLIATION TOOL":{"icon":"defoliation_tool.png","code":"DLRRD","description":"Increasing penetration melee weapon. Hitting an enemy will slow the swing to deal rapid damage. While slicing a target, it increases its penetration from medium to anti-tank over 2 seconds while continuously stunning the target."},"CQC-20 BREACHING HAMMER":{"icon":"breaching_hammer.png","code":"DLRLU","description":"Anti-tank penetration explosive melee weapon. It uses explosive charges on the end to deal high explosive damage. Great in close quarters against heavy enemies with easy to reach weak points."},"M-105 STALWART":{"icon":"stalwart.png","code":"DLDUUL","description":"Light penetration machine gun. It fires a large capacity magazine at a high fire rate with good handling. It also doesn't need to stationary reload. Great at sustained medium range horde clear."},"MG-43 MACHINE GUN":{"icon":"machine_gun.png","code":"DLDUR","description":"Medium penetration machine gun. The higher penetration is balanced by a slower fire rate, worse handling, and less capacity than the Stalwart. The stationary reload is faster when not empty. Great at clearing medium enemies."},"MG-206 HEAVY MACHINE GUN":{"icon":"heavy_machine_gun.png","code":"DLUDD","description":"Heavy penetration machine gun. It deals high damage at heavy penetration, but has low capacity and ammo reserves with worse handling. The slow stationary reload is faster when not empty. Great burst damage against most enemies."},"M-1000 MAXIGUN":{"icon":"maxigun.png","code":"DLRDUU","description":"Medium penetration machine gun. It has an extremely fast fire rate and never needs to reload, but has a brief spin-up time, poor handling, and the user cannot move while firing. Great at medium sized horde clear."},"RS-422 RAILGUN":{"icon":"railgun.png","code":"DRDULR","description":"Anti-tank penetration charged railgun. It deals massive single target damage and over-penetrates some targets, but charging slows movement. Full damage takes 2.5 seconds. Great at targeting weak points of heavy enemies at long range."},"LAS-44 NOVA":{"icon":"nova.png","code":"","description":"Anti-tank energy cannon with infinite ammo. It has a 1.6 second charge to fire, and a 3.6 second cooldown. Many large enemies can be taken out in 1-2 shots to a weak point. Great against heavy enemies."},"APW-1 ANTI-MATERIEL RIFLE":{"icon":"anti_materiel_rifle.png","code":"DLRUD","description":"Heavy penetration sniper rifle. It can take out most medium enemies in a single precision shot. It can also hip-fire quickly if needed. Great at taking out medium to heavy enemies with weak points."},"PLAS-45 EPOCH":{"icon":"epoch.png","code":"DLULR","description":"Anti-tank charged plasma launcher. A full charge takes 2.5 seconds, but charging too long will self-destruct. The explosion can hit multiple body parts of some large enemies."},"GL-21 GRENADE LAUNCHER":{"icon":"grenade_launcher.png","code":"DLULD","description":"Medium penetration grenade launcher. It detonates on impact in a wide area, but grenades ricochet if fired too close. Great for horde clear and destroying spawners."},"GL-28 BELT-FED GRENADE LAUNCHER":{"icon":"belt_fed_grenade_launcher.png","code":"DLULUU","description":"Heavy penetration grenade launcher. It has much higher capacity than the Grenade Launcher, but deals much less damage in a smaller area. Great for horde clear and destroying spawners."},"GL-52 DE-ESCALATOR":{"icon":"de_escalator.png","code":"DRULR","description":"Heavy penetration arc grenade launcher. Grenades fire several arcs from impact. It has less capacity than the grenade launcher and uses rounds reload, but arcs cover a larger area and stun targets. Great for horde clear."},"TX-41 STERILIZER":{"icon":"sterilizer.png","code":"DLUDL","description":"Gas sprayer. It deals minor damage and confuses enemies in a short range spray."},"S-11 SPEARGUN":{"icon":"speargun.png","code":"DRDLUR","description":"Anti-tank speargun with gas explosion. It boasts extreme stagger force, interrupting almost any attack. The projectile over-penetrates some enemies and explodes with gas, confusing enemies in an area. Great utility."},"FLAM-40 FLAMETHROWER":{"icon":"flamethrower.png","code":"DLUDU","description":"Standard flamethrower. It werfs flamen! Ignite the pilot light before firing. Slow handling, but high capacity compared to smaller flamethrowers. Great at close range crowd control and heavy enemies too."},"B\/FLAM-80 CREMATOR":{"icon":"cremator.png","code":"DLUDD","description":"Backpack-fed flamethrower. It deals more direct damage and farther range than other flamethrowers. It also has very high capacity and doesn't need to reload. Great at close range crowd control and heavy enemies too."},"LAS-98 LASER CANNON":{"icon":"laser_cannon.png","code":"DLDUL","description":"Heavy penetration laser beam with a heat sink. It has low single target damage, but quickly ignites enemies when sweeping across a crowd. Great for crowd control of medium enemies."},"LAS-99 QUASAR CANNON":{"icon":"quasar_cannon.png","code":"DDULR","description":"Anti-tank energy cannon with infinite ammo. It has a 3 second charge to fire and a 15 second cooldown. It can destroy most heavy enemies in one shot to a weak point. Also destroy bot fabricators from any direction."},"40-K MELTAGUN":{"icon":"meltagun.png","code":"","description":"Short-ranged, anti-tank beam weapon. It has a charge time and limited range, but takes out most heavy enemies in 1 or 2 shots from any angle."},"ARC-3 ARC THROWER":{"icon":"arc_thrower.png","code":"DRDULL","description":"Anti-tank penetration arc thrower with infinite ammo. Charge for 1 second to fire an arc that chains to enemies (or helldivers) behind the target. It has slow fire rate, but hits stuns all hit enemies. Great at crowd control."},"MLS-4X COMMANDO":{"icon":"commando.png","code":"DLUDR","description":"Disposable anti-tank missile launcher. Missiles are guided towards a laser from the launcher while aiming the weapon. It holds 4 missiles and can take out most heavy enemies with 1 or 2 missiles to a weak point."},"EAT-17 EXPENDABLE ANTI-TANK":{"icon":"expendable_anti_tank.png","code":"DDLUR","description":"Disposable anti-tank missile launcher. The short cooldown allows you to use the hellpod offensively. Each call gives you 2 launchers, which can take out most heavy enemies in a single missile to a weak point."},"EAT-700 EXPENDABLE NAPALM":{"icon":"expendable_napalm.png","code":"DDLUL","description":"Disposable cluster napalm launcher. The missile scatters cluster munitions that ignite the ground with napalm, dealing explosive and heavy fire damage in a wide area. Great at area denial."},"EAT-411 LEVELLER":{"icon":"leveller.png","code":"DDLUD","description":"Disposable anti-tank explosive launcher. The explosive is capable of taking out the heaviest enemies and anything else in the blast, but only has 1 use per hellpod."},"MS-11 SOLO SILO":{"icon":"solo_silo.png","code":"DURDD","description":"Single use guided missile silo. Aim the laser and hold primary fire to guide the missile. Launch will knockdown nearby helldivers. The explosive is capable of taking out almost anything in its massive blast radius. Notably takes out command bunkers."},"MGX-42 BULLET STORM":{"icon":"bullet_storm.png","code":"DLDRUL","description":"Disposable machine gun. The short cooldown allows you to use the hellpod offensively. Each call gives you 2 boxes with 300 bullets each. Great against hordes of light enemies."},"AC-8 AUTOCANNON":{"icon":"autocannon.png","code":"DLDUUR","description":"Cannon with two modes. APHET rounds have heavy penetration and are good against medium-heavy targets. Flak rounds spread medium penetration shrapnel and are good against shields and large, unarmored targets. It has high recoil and clip reloads."},"AMW-20 APEX":{"icon":"apex.png","code":"","description":"Anti-tank rifle. It must be fired while crouched or prone, but it can take out many heavy enemies in one shot to a weak point. Great against heavy enemies at long range."},"RL-77 AIRBURST ROCKET LAUNCHER":{"icon":"airburst_rocket_launcher.png","code":"DUULR","description":"Medium penetration cluster rocket launcher. Flak mode spreads shrapnel over a huge area. Cluster mode explodes mid-air and spreads explosives over a huge area. Great at clearing entire armies, but caution advised."},"FAF-14 SPEAR":{"icon":"spear.png","code":"DDUDD","description":"Lock-on anti-tank missile launcher. Automatically targets the largest threat, delivering massive single-hit damage to heavy armor."},"STA-X3 W.A.S.P. LAUNCHER":{"icon":"wasp.png","code":"DDUDR","description":"Homing missile launcher. It deals anti-tank damage, but most of the damage is the medium penetration explosive. Great against fast, medium targets at long range. Artillery mode fires all loaded missiles."},"GR-8 RECOILLESS RIFLE":{"icon":"recoilless_rifle.png","code":"DLRRL","description":"Anti-tank missile launcher. HEAT mode has high direct damage, effective at taking out heavy enemies in a single shot to a weak point. HE mode deals less direct damage in exchange for a large explosion radius, effective against hordes."},"B-1 SUPPLY PACK":{"icon":"supply_pack.png","code":"DLDUUD","description":"Supply dispenser backpack. It refills ammo, grenades, and stims to the user or other helldivers. Resupply drops also refill the supply pack, doubling the supplies. Great for supplying ammo-hungry weapons and on commando missions."},"B-100 PORTABLE HELLBOMB":{"icon":"portable_hellbomb.png","code":"DRUUU","description":"The full force of a hellbomb on your back. It destroys any objective or enemy in a massive area. Activate the hellbomb, drop the backpack, and run! Minimum safe distance is 25m."},"B\/MD C4 PACK":{"icon":"c4_pack.png","code":"DRUURU","description":"Anti-tank C4 with a detonator. C4 sticks to any surface or enemy. Switch to the detonator to activate all thrown C4 using Quick Weapon Wheel Left. Great at taking out spawners from the outside and heavy enemies up close."},"LIFT-182 WARP PACK":{"icon":"warp_pack.png","code":"DLRDLR","description":"Mobility backpack. It teleports the user a short distance. This notably can enter bunkers without a second helldiver. A purple orb indicates warping will be safe. Great for mobility."},"LIFT-860 HOVER PACK":{"icon":"hover_pack.png","code":"DUUDLR","description":"Hover backpack. It allows the user to hover above the ground for about 6 seconds before descending. While in the air, you can fire, call stratagems, use stims, but cannot dive to put out a fire. It can also be used while falling."},"LIFT-850 JUMP PACK":{"icon":"jump_pack.png","code":"DUUDU","description":"Mobility backpack. It allows the user to quickly jump over gaps and obstacles. Great for dodging, repositioning, clearing gaps, or just covering more ground."},"SH-32 SHIELD GENERATOR PACK":{"icon":"shield_generator_pack.png","code":"DULRLR","description":"Personal shield backpack. It blocks damage while active and recharges 15 seconds after depleted. It also blocks weather and other effects while active, but does not block gas or fire."},"SH-51 DIRECTIONAL SHIELD":{"icon":"directional_shield.png","code":"DULRUU","description":"Front shield backpack. It deploys only when aiming a one-handed weapon and does not block melee, but offers much better shield health and regen than the Shield Generator. The shield is also wide enough to protect other helldivers."},"SH-20 BALLISTIC SHIELD BACKPACK":{"icon":"ballistic_shield_backpack.png","code":"DLDDUL","description":"Traditional shield backpack. It has medium armor, offering better protection against small arms fire. It can block damage even while stowed on a helldivers back. It can be destroyed, but has a short cooldown to replace it."},"AX\/AR-23 GUARD DOG":{"icon":"guard_dog.png","code":"DULURD","description":"Medium penetration drone. It fires at enemies independently within 30m. If it runs out of ammo, it docks on the backpack to reload. Great for added damage against light and medium enemies."},"AX\/LAS-5 ROVER":{"icon":"rover.png","code":"DULURR","description":"Light penetration laser drone. It fires at enemies independently within 30m. It has lower damage and penetration than the Liberator Guard Dog, but never runs out of ammo. It also sets enemies on fire. Great for added damage against light enemies."},"AX\/TX-13 DOG BREATH":{"icon":"dog_breath.png","code":"DULURU","description":"Gas drone. It sprays gas to confuse enemies within 20m. It deals less damage than other guard dogs, but prioritizes enemies that are not yet affected by gas confusion. Great for personal crowd control."},"AX\/ARC-3 K-9":{"icon":"k9.png","code":"DULURL","description":"Arc thrower drone. It fires arcs at enemies within 20m that stun and chain to anything behind the target. Consider recalling the drone if friendly fire is a risk. Great against hordes if friendly fire is avoided."},"AX\/FLAM-75 HOT DOG":{"icon":"hot_dog.png","code":"DULULL","description":"Flamethrower drone. It sprays fire at enemies within 20m at heavy penetration. The fire tends to spread on the floor often, so watch your step. It fairs better against short range heavy enemies than other Guard Dogs."},"M-103 SUPPLY FRV":{"icon":"supply_frv.png","code":"LDLLDUR","description":"Fast support vehicle. It has room for four, a medium penetration sentry, and a supply dispenser with 8 charges. The turret must be reloaded manually, consuming a supply pack. Great at driving between objectives and dispensing supplies."},"TD-220 BASTION MK XVI":{"icon":"bastion.png","code":"LDRDLDUDU","description":"Tank with a long cooldown. It has a separate driver and gunner seat, as well as passenger slots, so coordination is key. The cannon has anti-tank penetration for heavy enemies and the machine gun is heavy penetration for light and medium enemies."},"TD-110 MAELSTROM":{"icon":"maelstrom.png","code":"LDRDLDULR","description":"A heavily-armoured Infantry Fighting Vehicle (IFV) armed with front-mounted dual Gatling guns, equipped with a deployable smoke screen, and featuring rear-mounted missile silos--its projectiles laser-guided by the gunner's turret."},"M-102 GUNNER FRV":{"icon":"gunner_frv.png","code":"LDRDRDU","description":"Fast offence vehicle. It has room for four plus a heavy penetration machine gun. Great at driving between objectives and skirmishes with your teammates."},"EXO-49 EMANCIPATOR EXOSUIT":{"icon":"emancipator.png","code":"LDRULDU","description":"Exosuit with two autocannons. The heavy penetration autocannons make quick work of medium and heavy enemies and can close spawners. Great against heavy enemies."},"EXO-45 PATRIOT EXOSUIT":{"icon":"patriot.png","code":"LDRULDD","description":"Exosuit with rocket launcher and machine gun. The missile launcher is anti-tank and can kill heavy enemies in 1 or 2 shots. The machine gun has generous ammo at medium penetration. Great against hordes of enemies."},"EXO-55 BREAKTHROUGH EXOSUIT":{"icon":"breakthrough.png","code":"LDRLRDU","description":"Exosuit with a ballistic shield and heavy penetration flak cannon. The shield can parry charging enemies with its high stagger bash attack. The flak cannon uses rounds reload. Great against hordes and large enemies."},"EXO-51 LUMBERER EXOSUIT":{"icon":"lumberer.png","code":"LDRURLU","description":"Exosuit with a flamethrower and anti-tank cannon. The flamethrower is great against hordes while the cannon can stagger and kill heavy enemies. Exosuits resist fire. Great against most threats."},"A\/G-16 GATLING SENTRY":{"icon":"gatling_sentry.png","code":"DURL","description":"Medium penetration sentry. It prioritizes light and medium enemies, but it will also target heavy enemies fruitlessly. It has a faster fire rate than the Machine Gun Sentry, but longer cooldown. Great for quick horde clear."},"A\/MG-43 MACHINE GUN SENTRY":{"icon":"machine_gun_sentry.png","code":"DURRU","description":"Medium penetration sentry. It prioritizes light and medium enemies, but it will also target heavy enemies fruitlessly. It has a slower fire rate than the Gatling Sentry, but shorter cooldown. Great for reliable horde clear."},"A\/FLAM-40 FLAME SENTRY":{"icon":"flame_sentry.png","code":"DURDUU","description":"Heavy penetration flamethrower sentry. It sprays flame at enemies within 34m. It also explodes when destroyed."},"A\/LAS-98 LASER SENTRY":{"icon":"laser_sentry.png","code":"DURDUR","description":"Heavy penetration laser sentry. It prioritizes light and medium enemies. It will keep firing until all targets are gone or it overheats, so it will last longer if allowed to cool. Good in low intensity engagements with fire support."},"A\/MLS-4X ROCKET SENTRY":{"icon":"rocket_sentry.png","code":"DURRL","description":"Anti-tank rocket sentry. It prioritizes heavy enemies. The rockets have slow fire rate and velocity, but high damage and stagger. It also has longer engagement range than other sentries. Great against large targets."},"A\/AC-8 AUTOCANNON SENTRY":{"icon":"autocannon_sentry.png","code":"DURULU","description":"Anti-tank autocannon sentry. It prioritizes heavy enemies. It fires three round bursts with high damage and stagger, but has limited ammo. Great against large targets."},"A\/M-23 EMS MORTAR SENTRY":{"icon":"ems_mortar_sentry.png","code":"DURDR","description":"Stun mortar sentry. It fires over obstacles and creates a stun cloud. The slow fire rate allows it to last longer with little downtime. It is also safer than other sentries. Great for crowd control when defending an area."},"A\/GM-17 GAS MORTAR SENTRY":{"icon":"gas_mortar_sentry.png","code":"DURDD","description":"Gas mortar sentry. It fires over obstacles and creates a cloud of gas, inflicting confusion. Great for crowd control when defending an area."},"A\/M-12 MORTAR SENTRY":{"icon":"mortar_sentry.png","code":"DURRD","description":"Medium penetration mortar sentry. It fires over obstacles in 4 shot bursts, dealing damage and stagger in a large area. Great at defending positions from hordes."},"FX-12 SHIELD GENERATOR RELAY":{"icon":"shield_generator_relay.png","code":"DDLRLR","description":"Shield emplacement. It projects a large area shield in all directions that constantly regenerates. It has a short cooldown, but enemies can walk through it. Great team protection against ranged enemies."},"E\/GL-21 GRENADIER BATTLEMENT":{"icon":"grenadier_battlement.png","code":"DRDLR","description":"Medium penetration grenade emplacement. It damages a large area and carries generous ammo reserves. It also deploys walls that allies can use as cover. Great at defending against hordes."},"E\/AT-12 ANTI-TANK EMPLACEMENT":{"icon":"anti_tank_emplacement.png","code":"DULRRR","description":"Anti-tank turret. It deals high damage that can take most heavies in 2 shots. It has high ammo reserves, but turns slowly and can be overwhelmed by fast units. Great at defending against heavy enemies."},"E\/MG-101 HMG EMPLACEMENT":{"icon":"hmg_emplacement.png","code":"DULRRL","description":"Heavy penetration turret. It has a high fire rate and ammo reserves, allowing it to take out hordes and heavy enemies alike. Great at defending an area."},"A\/ARC-3 TESLA TOWER":{"icon":"tesla_tower.png","code":"DURULR","description":"Heavy penetration arc sentry. It will target non-crawling helldivers! The arcs will also chain to anything behind the initial target. The cooldown is shorter than the lifetime. Great against hordes if placed carefully."},"MD-17 ANTI-TANK MINES":{"icon":"anti_tank_mines.png","code":"DLUU","description":"Anti-tank mines. It scatters high damage mines that do not trigger on light units, including helldivers. Good at defending ground against heavy enemies."},"MD-8 GAS MINES":{"icon":"gas_mines.png","code":"DLLR","description":"Gas mines. It scatters mines that create a cloud of gas, confusing enemies. Helldivers can trigger the mines, but it deals low enough damage to survive. Great crowd control while defending an area."},"MD-6 ANTI-PERSONNEL MINEFIELD":{"icon":"anti_personnel_minefield.png","code":"DLUR","description":"Medium penetration mines. It scatters mines that deal high damage. Mines are dangerous to helldivers, communicate where minefields are deployed. Great at defending an area."},"MD-14 INCENDIARY MINES":{"icon":"incendiary_mines.png","code":"DLLD","description":"Fire mines. It scatters mines that light enemies on fire. Mines are dangerous to helldivers, communicate where minefields are deployed. Great at defending an area."},"ACCLIMATED (LIGHT)":{"icon":"acclimated.png","code":"-","description":"Provides 50% resistance to fire, gas, acid, and electrical damage."},"ACCLIMATED (MEDIUM)":{"icon":"acclimated.png","code":"-","description":"Provides 50% resistance to fire, gas, acid, and electrical damage."},"ACCLIMATED (HEAVY)":{"icon":"acclimated.png","code":"-","description":"Provides 50% resistance to fire, gas, acid, and electrical damage."},"ADRENO-DEFIBRILLATOR (LIGHT)":{"icon":"adreno_defibrillator.png","code":"-","description":"Provides resuscitation upon death if body is intact. +2.0s stim duration. 50% arc resistance."},"ADRENO-DEFIBRILLATOR (MEDIUM)":{"icon":"adreno_defibrillator.png","code":"-","description":"Provides resuscitation upon death if body is intact. +2.0s stim duration. 50% arc resistance."},"ADRENO-DEFIBRILLATOR (HEAVY)":{"icon":"adreno_defibrillator.png","code":"-","description":"Provides resuscitation upon death if body is intact. +2.0s stim duration. 50% arc resistance."},"ADVANCED FILTRATION (LIGHT)":{"icon":"advanced_filtration.png","code":"-","description":"Provides 80% resistance to gas damage and effects."},"ADVANCED FILTRATION (MEDIUM)":{"icon":"advanced_filtration.png","code":"-","description":"Provides 80% resistance to gas damage and effects."},"ADVANCED FILTRATION (HEAVY)":{"icon":"advanced_filtration.png","code":"-","description":"Provides 80% resistance to gas damage and effects."},"BALLISTIC PADDING (LIGHT)":{"icon":"ballistic_padding.png","code":"-","description":"Reduces chest damage by 25% and 25% explosive resistance."},"BALLISTIC PADDING (MEDIUM)":{"icon":"ballistic_padding.png","code":"-","description":"Reduces chest damage by 25% and 25% explosive resistance."},"BALLISTIC PADDING (HEAVY)":{"icon":"ballistic_padding.png","code":"-","description":"Reduces chest damage by 25% and 25% explosive resistance."},"BLUNT-FORCE MITIGATION (LIGHT)":{"icon":"blunt-force_mitigation.png","code":"","description":"Makes Helldivers more resistant to being knocked off their feet when under attack and reduces any damage taken from impact and collisions by 30%, while also providing a higher armor rating."},"BLUNT-FORCE MITIGATION (MEDIUM)":{"icon":"blunt-force_mitigation.png","code":"","description":"Makes Helldivers more resistant to being knocked off their feet when under attack and reduces any damage taken from impact and collisions by 30%, while also providing a higher armor rating."},"BLUNT-FORCE MITIGATION (HEAVY)":{"icon":"blunt-force_mitigation.png","code":"","description":"Makes Helldivers more resistant to being knocked off their feet when under attack and reduces any damage taken from impact and collisions by 30%, while also providing a higher armor rating."},"CONCUSSIVE PADDING, GRENADIER (LIGHT)":{"icon":"concussive_padding.png","code":"-","description":"+50% resistance to explosive damage. +2 throwable initial and holding capacity."},"CONCUSSIVE PADDING, GRENADIER (MEDIUM)":{"icon":"concussive_padding.png","code":"-","description":"+50% resistance to explosive damage. +2 throwable initial and holding capacity."},"CONCUSSIVE PADDING, GRENADIER (HEAVY)":{"icon":"concussive_padding.png","code":"-","description":"+50% resistance to explosive damage. +2 throwable initial and holding capacity."},"CONCUSSIVE PADDING, HAZMAT (LIGHT)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides 25% resistance to gas damage and effects. Sidearm recoil reduced by 30%."},"CONCUSSIVE PADDING, HAZMAT (MEDIUM)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides 25% resistance to gas damage and effects. Sidearm recoil reduced by 30%."},"CONCUSSIVE PADDING, HAZMAT (HEAVY)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides 25% resistance to gas damage and effects. Sidearm recoil reduced by 30%."},"CONCUSSIVE PADDING, REINFORCED (LIGHT)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides a higher armor rating."},"CONCUSSIVE PADDING, REINFORCED (MEDIUM)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides a higher armor rating."},"CONCUSSIVE PADDING, REINFORCED (HEAVY)":{"icon":"concussive_padding.png","code":"-","description":"Provides 50% resistance to explosive damage. Provides a higher armor rating."},"DEMOCRACY PROTECTS (LIGHT)":{"icon":"democracy_protects.png","code":"-","description":"50% chance to survive lethal damage. Prevents chest hemorrhages."},"DEMOCRACY PROTECTS (MEDIUM)":{"icon":"democracy_protects.png","code":"-","description":"50% chance to survive lethal damage. Prevents chest hemorrhages."},"DEMOCRACY PROTECTS (HEAVY)":{"icon":"democracy_protects.png","code":"-","description":"50% chance to survive lethal damage. Prevents chest hemorrhages."},"DESERT STORMER (LIGHT)":{"icon":"desert_stormer.png","code":"-","description":"40% resistance to fire\/gas\/acid\/arc. +20% throwing range."},"DESERT STORMER (MEDIUM)":{"icon":"desert_stormer.png","code":"-","description":"40% resistance to fire\/gas\/acid\/arc. +20% throwing range."},"DESERT STORMER (HEAVY)":{"icon":"desert_stormer.png","code":"-","description":"40% resistance to fire\/gas\/acid\/arc. +20% throwing range."},"ELECTRICAL CONDUIT (LIGHT)":{"icon":"electrical_conduit.png","code":"-","description":"Provides 95% resistance against Arc damage."},"ELECTRICAL CONDUIT (MEDIUM)":{"icon":"electrical_conduit.png","code":"-","description":"Provides 95% resistance against Arc damage."},"ELECTRICAL CONDUIT (HEAVY)":{"icon":"electrical_conduit.png","code":"-","description":"Provides 95% resistance against Arc damage."},"ENGINEERING KIT (LIGHT)":{"icon":"engineering_kit.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. +2 grenades."},"ENGINEERING KIT (MEDIUM)":{"icon":"engineering_kit.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. +2 grenades."},"ENGINEERING KIT (HEAVY)":{"icon":"engineering_kit.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. +2 grenades."},"EXTRA PADDING (LIGHT)":{"icon":"extra_padding.png","code":"-","description":"Provides a higher armor rating."},"EXTRA PADDING (MEDIUM)":{"icon":"extra_padding.png","code":"-","description":"Provides a higher armor rating."},"EXTRA PADDING (HEAVY)":{"icon":"extra_padding.png","code":"-","description":"Provides a higher armor rating."},"FEET FIRST (LIGHT)":{"icon":"feet_first.png","code":"-","description":"50% less noise. +30% POI range. Immune to leg injuries."},"FEET FIRST (MEDIUM)":{"icon":"feet_first.png","code":"-","description":"50% less noise. +30% POI range. Immune to leg injuries."},"FEET FIRST (HEAVY)":{"icon":"feet_first.png","code":"-","description":"50% less noise. +30% POI range. Immune to leg injuries."},"FORTIFIED (LIGHT)":{"icon":"fortified.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. 50% explosive resistance."},"FORTIFIED (MEDIUM)":{"icon":"fortified.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. 50% explosive resistance."},"FORTIFIED (HEAVY)":{"icon":"fortified.png","code":"-","description":"Reduces recoil by 30% when crouched\/prone. 50% explosive resistance."},"GUNSLINGER (LIGHT)":{"icon":"gunslinger.png","code":"-","description":"+40% sidearm reload, +50% draw speed, -70% recoil."},"GUNSLINGER (MEDIUM)":{"icon":"gunslinger.png","code":"-","description":"+40% sidearm reload, +50% draw speed, -70% recoil."},"GUNSLINGER (HEAVY)":{"icon":"gunslinger.png","code":"-","description":"+40% sidearm reload, +50% draw speed, -70% recoil."},"INFLAMMABLE (LIGHT)":{"icon":"inflammable.png","code":"-","description":"Provides 75% damage resistance to fire."},"INFLAMMABLE (MEDIUM)":{"icon":"inflammable.png","code":"-","description":"Provides 75% damage resistance to fire."},"INFLAMMABLE (HEAVY)":{"icon":"inflammable.png","code":"-","description":"Provides 75% damage resistance to fire."},"INTEGRATED EXPLOSIVES (LIGHT)":{"icon":"integrated_explosives.png","code":"-","description":"Armour explodes after death. +2 throwables."},"INTEGRATED EXPLOSIVES (MEDIUM)":{"icon":"integrated_explosives.png","code":"-","description":"Armour explodes after death. +2 throwables."},"INTEGRATED EXPLOSIVES (HEAVY)":{"icon":"integrated_explosives.png","code":"-","description":"Armour explodes after death. +2 throwables."},"KINETIC DISPLACEMENT MITIGATION (LIGHT)":{"icon":"kinetic_displacement_mitigation.png","code":"-","description":"Provides 50% damage resistance to fire, allowing bearer to rest assured in their inflammability.\nGives the wearer a 50% chance to avoid grievous limb injury.\nReduces damage taken from impact and collisions by 30%."},"KINETIC DISPLACEMENT MITIGATION (MEDIUM)":{"icon":"kinetic_displacement_mitigation.png","code":"-","description":"Provides 50% damage resistance to fire, allowing bearer to rest assured in their inflammability.\nGives the wearer a 50% chance to avoid grievous limb injury.\nReduces damage taken from impact and collisions by 30%."},"KINETIC DISPLACEMENT MITIGATION (HEAVY)":{"icon":"kinetic_displacement_mitigation.png","code":"-","description":""},"MED-KIT (LIGHT)":{"icon":"med_kit.png","code":"-","description":"+2 Stims. +2.0s Stim duration."},"MED-KIT (MEDIUM)":{"icon":"med_kit.png","code":"-","description":"+2 Stims. +2.0s Stim duration."},"MED-KIT (HEAVY)":{"icon":"med_kit.png","code":"-","description":"+2 Stims. +2.0s Stim duration."},"OXYGENATOR (LIGHT)":{"icon":"oxygenator.png","code":"-","description":"Increases the wearer's walking speed and running speed. The wearer walks and runs 10% faster.\nIncreases the speed and duration of slides. The wearer slides faster and for ~160ms longer. This results in a 50% increase in slide distance, which is a 1m increase."},"OXYGENATOR (MEDIUM)":{"icon":"oxygenator.png","code":"-","description":"Increases the wearer's walking speed and running speed. The wearer walks and runs 10% faster.\nIncreases the speed and duration of slides. The wearer slides faster and for ~160ms longer. This results in a 50% increase in slide distance, which is a 1m increase."},"OXYGENATOR (HEAVY)":{"icon":"oxygenator.png","code":"-","description":"Increases the wearer's walking speed and running speed. The wearer walks and runs 10% faster.\nIncreases the speed and duration of slides. The wearer slides faster and for ~160ms longer. This results in a 50% increase in slide distance, which is a 1m increase."},"PEAK PHYSIQUE (LIGHT)":{"icon":"peak_physique.png","code":"-","description":"+30 weapon handling and +40% melee damage."},"PEAK PHYSIQUE (MEDIUM)":{"icon":"peak_physique.png","code":"-","description":"+30 weapon handling and +40% melee damage."},"PEAK PHYSIQUE (HEAVY)":{"icon":"peak_physique.png","code":"-","description":"+30 weapon handling and +40% melee damage."},"REDUCED SIGNATURE (LIGHT)":{"icon":"reduced_signature.png","code":"-","description":"50% less noise. -40% enemy detection range."},"REDUCED SIGNATURE (MEDIUM)":{"icon":"reduced_signature.png","code":"-","description":"50% less noise. -40% enemy detection range."},"REDUCED SIGNATURE (HEAVY)":{"icon":"reduced_signature.png","code":"-","description":"50% less noise. -40% enemy detection range."},"REINFORCED EPAULETTES (LIGHT)":{"icon":"reinforced_epaulettes.png","code":"-","description":"+30% primary reload speed. 50% chance to avoid limb injury. +20% melee damage."},"REINFORCED EPAULETTES (MEDIUM)":{"icon":"reinforced_epaulettes.png","code":"-","description":"+30% primary reload speed. 50% chance to avoid limb injury. +20% melee damage."},"REINFORCED EPAULETTES (HEAVY)":{"icon":"reinforced_epaulettes.png","code":"-","description":"+30% primary reload speed. 50% chance to avoid limb injury. +20% melee damage."},"ROCK SOLID (LIGHT)":{"icon":"rock_solid.png","code":"-","description":"Prevents ragdolling. +40% melee damage."},"ROCK SOLID (MEDIUM)":{"icon":"rock_solid.png","code":"-","description":"Prevents ragdolling. +40% melee damage."},"ROCK SOLID (HEAVY)":{"icon":"rock_solid.png","code":"-","description":"Prevents ragdolling. +40% melee damage."},"SCOUT (LIGHT)":{"icon":"scout.png","code":"-","description":"Map markers scan every 2.0s. -30% enemy detection range."},"SCOUT (MEDIUM)":{"icon":"scout.png","code":"-","description":"Map markers scan every 2.0s. -30% enemy detection range."},"SCOUT (HEAVY)":{"icon":"scout.png","code":"-","description":"Map markers scan every 2.0s. -30% enemy detection range."},"SERVO-ASSISTED (LIGHT)":{"icon":"servo_assisted.png","code":"-","description":"+30% throwing range. +50% limb health."},"SERVO-ASSISTED (MEDIUM)":{"icon":"servo_assisted.png","code":"-","description":"+30% throwing range. +50% limb health."},"SERVO-ASSISTED (HEAVY)":{"icon":"servo_assisted.png","code":"-","description":"+30% throwing range. +50% limb health."},"SIEGE-READY (LIGHT)":{"icon":"siege_ready.png","code":"-","description":"+30% primary reload speed and more reserve magazines."},"SIEGE-READY (MEDIUM)":{"icon":"siege_ready.png","code":"-","description":"+30% primary reload speed and more reserve magazines."},"SIEGE-READY (HEAVY)":{"icon":"siege_ready.png","code":"-","description":"+30% primary reload speed and more reserve magazines."},"STATIONARY SHROUD (LIGHT)":{"icon":"stationary_shroud.png","code":"","description":""},"STATIONARY SHROUD (MEDIUM)":{"icon":"stationary_shroud.png","code":"","description":""},"STATIONARY SHROUD (HEAVY)":{"icon":"stationary_shroud.png","code":"","description":""},"SUPPLEMENTAL ADRENALINE (LIGHT)":{"icon":"supplemental_adrenaline.png","code":"-","description":"Stamina recovery on damage. +25 armour rating."},"SUPPLEMENTAL ADRENALINE (MEDIUM)":{"icon":"supplemental_adrenaline.png","code":"-","description":"Stamina recovery on damage. +25 armour rating."},"SUPPLEMENTAL ADRENALINE (HEAVY)":{"icon":"supplemental_adrenaline.png","code":"-","description":"Stamina recovery on damage. +25 armour rating."},"TRUE GRIT (LIGHT)":{"icon":"true_grit.png","code":"-","description":"Increases reload speed of support weapons by 30%.\nSlightly increases weapon ergonomics (+20) to reduce drag on weapon movement."},"TRUE GRIT (MEDIUM)":{"icon":"true_grit.png","code":"-","description":"Increases reload speed of support weapons by 30%.\nSlightly increases weapon ergonomics (+20) to reduce drag on weapon movement."},"TRUE GRIT (HEAVY)":{"icon":"true_grit.png","code":"-","description":"Increases reload speed of support weapons by 30%.\nSlightly increases weapon ergonomics (+20) to reduce drag on weapon movement."},"UNFLINCHING (LIGHT)":{"icon":"unflinching.png","code":"-","description":"-95% recoil. Tones down stagger shakes. +25 armour rating. Radar map scans."},"UNFLINCHING (MEDIUM)":{"icon":"unflinching.png","code":"-","description":"-95% recoil. Tones down stagger shakes. +25 armour rating. Radar map scans."},"UNFLINCHING (HEAVY)":{"icon":"unflinching.png","code":"-","description":"-95% recoil. Tones down stagger shakes. +25 armour rating. Radar map scans."},"CONCEALED INSERTION":{"icon":"concealed_insertion.png","code":"-","description":"Hellpods deploy a smokescreen on impact."},"VITALITY ENHANCEMENT":{"icon":"vitality_enhancement.png","code":"-","description":"Increases limb health and durability by ~10%."},"STAMINA ENHANCEMENT":{"icon":"stamina_enhancement.png","code":"-","description":"Increases stamina capacity and recovery rate."},"MUSCLE ENHANCEMENT":{"icon":"muscle_enhancement.png","code":"-","description":"Reduces slowing effects of snow, mud, and bushes."},"UAV RECON BOOSTER":{"icon":"uav_recon_booster.png","code":"-","description":"Increases radar range by 50%."},"INCREASED REINFORCEMENT BUDGET":{"icon":"increased_reinforcement_budget.png","code":"-","description":"+1 reinforcement per Helldiver."},"FLEXIBLE REINFORCEMENT BUDGET":{"icon":"flexible_reinforcement_budget.png","code":"-","description":"Reduces reinforcement cooldown by 10%."},"HELLPOD SPACE OPTIMISATION":{"icon":"hellpod_space_optimisation.png","code":"-","description":"Deploy fully stocked with ammo, grenades, and stims."},"LOCALISATION CONFUSION":{"icon":"localisation_confusion.png","code":"-","description":"Increases interval between enemy reinforcements."},"EXPERT EXTRACTION PILOT":{"icon":"expert_extraction_pilot.png","code":"-","description":"Reduces extraction arrival time by 15%."},"MOTIVATIONAL SHOCKS":{"icon":"motivational_shocks.png","code":"-","description":"Recover faster from slowing attacks (Acid\/Concussive)."},"EXPERIMENTAL INFUSION":{"icon":"experimental_infusion.png","code":"-","description":"Stims provide movement speed and damage resistance."},"FIREBOMB HELLPODS":{"icon":"firebomb_hellpods.png","code":"-","description":"Hellpods trigger an incendiary explosion on impact."},"SAMPLE SCANNER":{"icon":"sample_scanner.png","code":"-","description":"Highlights samples on HUD within a larger radius."},"DEAD SPRINT":{"icon":"dead_sprint.png","code":"-","description":"Drains approximately 3.6% health (or ~1% with Vitality Enhancement) per second spent sprinting.\nAllows 25 seconds of continuous sprinting once out of stamina, and stops once health reaches 5%.\nDead Sprint won't activate when below the 5% health threshold, and does not have the ability to kill Helldivers should their health reach 1.\nVitality Enhancement greatly reduces the health drain incurred from Dead Sprint, allowing for 120 seconds of total sprint once out of stamina."},"ARMED RESUPPLY PODS":{"icon":"armed_resupply_pods.png","code":"-","description":"Resupply pods deploy with a defense turret."},"SAMPLE EXTRICATOR":{"icon":"sample_extricator.png","code":"-","description":"Large enemies have a chance to drop samples."},"STUN PODS":{"icon":"stun_pods.png","code":"-","description":"Hellpods emit an electrical stun pulse on impact."},"INTEGRATED EXTINGUISHERS":{"icon":"integrated_extinguishers.png","code":"","description":"For the Helldivers who like to play with fire, we have the Integrated Extinguishers Booster which reduces the time to extinguish flames if you accidentally set your teammates ablaze."},"SURPLUS EAT ALLOCATION":{"icon":"surplus_eat_allocation.png","code":"","description":"Enjoy two free uses of the Expendable Anti-Tank (EAT) Stratagem per mission; that\u2019s enough to grant a full squad one single-use rocket launcher each, provided of course that all squad members employ the proper equipment distribution protocol as standard."}},
            sharedLoadout: null        };
    </script>
    <script src="featured.js"></script>

</body>
</html>