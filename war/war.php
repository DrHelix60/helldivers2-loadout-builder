<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Galactic War</title>
    
    <!-- Dependencies -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://unpkg.com/@babel/standalone@7.29.0/babel.min.js"></script>
    <script src="https://unpkg.com/stats.js@0.17.0/build/stats.min.js"></script>

    <!-- Import Map for Three.js -->
    <script type="importmap">
        {
            "imports": {
                "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
                "three/examples/jsm/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
            }
        }
    </script>

    <!-- React loaded globally -->
    <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
    <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>

    <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="../styles/styles.css">
    
    <style>
        body { 
            background-color: #000; 
            color: #E5E7EB; 
            overflow: hidden; 
            font-family: 'Inter', sans-serif; 
            margin: 0;
            padding: 0;
        }
        #root { width: 100vw; height: 100vh; position: relative; }
        
        header {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            z-index: 50;
            pointer-events: auto;
        }

        /* Soundtrack Control Styling */
        #music-control {
            position: absolute;
            bottom: 20px;
            right: 20px;
            z-index: 100;
            background: rgba(0,0,0,0.7);
            border: 1px solid rgba(255,255,255,0.1);
            backdrop-filter: blur(8px);
            padding: 10px;
            border-radius: 50%;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24px;
            height: 24px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }
        #music-control:hover {
            background: rgba(255,255,255,0.1);
            border-color: rgba(255,255,255,0.4);
            transform: scale(1.05);
        }
        #music-control:active {
            transform: scale(0.95);
        }
    </style>
</head>
<body>

    <header class="bg-black/80 backdrop-blur-md border-b border-gray-800">
        <div class="hidden md:block">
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
                top: 5%;
                animation-duration: 5.8s;
                animation-delay: 1.7s;
            "></div>
                    <div class="data-stream" style="
                top: 48%;
                animation-duration: 5.6s;
                animation-delay: 4.5s;
            "></div>
                    <div class="data-stream" style="
                top: 76%;
                animation-duration: 4.2s;
                animation-delay: 2.8s;
            "></div>
                    <div class="data-stream" style="
                top: 76%;
                animation-duration: 5.3s;
                animation-delay: 4.8s;
            "></div>
                    <div class="data-stream" style="
                top: 7%;
                animation-duration: 4.3s;
                animation-delay: 3.1s;
            "></div>
                    <div class="data-stream" style="
                top: 23%;
                animation-duration: 5.8s;
                animation-delay: 0s;
            "></div>
                    <div class="data-stream" style="
                top: 18%;
                animation-duration: 5s;
                animation-delay: 4.2s;
            "></div>
                    <div class="data-stream" style="
                top: 42%;
                animation-duration: 4.1s;
                animation-delay: 3s;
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
                                <a href="../featured/featured.php" class="underline-option " title="View featured community builds">
                                    <span>Featured</span>
                            </a>
                                <a href="../theory/theory.php" class="underline-option " title="Read guides &amp; theorycrafts">
                                    <span>Theory</span>
                            </a>
                                <a href="../war/war.php" class="underline-option active" title="Check the Galactic War status">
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
</script>        </div>
        <div class="md:hidden">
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
</script>        </div>
    </header>

    <div id="root">
        <!-- React App mounts here -->
    </div>

    <!-- Release notes overlay (shown once per session after map loads) -->
    <!-- splash_notes.php — Galactic War Map release notes overlay -->
<!-- Include in map.php. Shows once per session after map loads. -->
<!-- Requires: ../styles/styles2.css loaded in parent page head -->

<div id="splash-notes-overlay" class="splash-screen" style="display:none; background-color:rgba(0,0,0,0.6);">
    <div class="splash-content" style="max-width:720px; background-color:rgba(5,5,5,0.92); backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px);">

        <!-- Scrollable body -->
        <div style="overflow-y:auto; padding:1.5rem; flex:1;">

            <!-- Header -->
            <h2>Galactic War Map Notes</h2>
            <div style="height:1px; background:linear-gradient(to right, transparent, #334155, transparent); margin:0.75rem 0 1.25rem;"></div>

            <!-- Beta notice -->
            <div class="splash-warning">
                <span style="font-size:1.1rem;">⚠</span>
                <span>This map is currently in <strong>beta</strong>. Features are actively being developed and are subject to change.</span>
            </div>

            <!-- Features -->
            <h3>Features</h3>
            <ul class="splash-notes">
                <li>Interactive 3D galactic war map with real-time data</li>
                <li>Sector highlight and navigation controls</li>
                <li>Physical destroyer fleets representation (<strong style="color:#3b82f6;">Blue</strong> = 100 players, <strong style="color:#22c55e;">Green</strong> = 1,000 players, <strong style="color:#eab308;">Yellow</strong> = 5,000 players — scaling subject to change)</li>
                <li>Destroyer projectile varied effects and impact marks</li>
                <li>Counter projectiles from defending planets</li>
                <li>News bar with Major Order display</li>
                <li>2D/3D tactical overlays: player count, resistance, mission success rate</li>
                <li>War path plot (screenshot/record and share — visual only)</li>
                <li>DSS info</li>
                <li>Galactic war summary 24h (<em>actively developing — this feature needs work</em>)</li>
                <li>Actual visual planet weather effects (<em>currently manually controlled, moving to automated system</em>)</li>
                <li>Galactic overrides — e.g. black holed planets, Mars, gloom etc. (<em>need to map these out</em>)</li>
                <li>Animated supply lines</li>
                <li>Galactic event structures on surface and in orbit (Deep Mantle Forge, Centre for Surveillance etc. — physical GLB model structures)</li>
                <li>Planet effects and icons</li>
                <li>Dispatches</li>
                <li>Audio and soundtrack</li>
                <li>Regions/cities and health bars</li>
                <li>Planet 3D render, player counts, liberation rates, planet biome details</li>
                <li>Galactic war stats</li>
            </ul>

            <!-- Controls -->
            <h3>Controls</h3>
            <ul class="splash-notes">
                <li><strong>Scroll</strong> to zoom in and out of the galaxy</li>
                <li><strong>Click + drag</strong> to pan around the map</li>
                <li><strong>Click a planet</strong> to select it and view detailed information</li>
                <li><strong>Click a sector</strong> to zoom to that sector</li>
                <li><strong>Hover over sectors</strong> to see sector names and highlighted boundaries</li>
            </ul>
        </div>

        <!-- Footer -->
        <div id="splash-footer">
            <div style="display:flex; justify-content:center; gap:1rem;">
                <button id="splash-notes-dismiss" class="btn-standard btn-type-1" onclick="dismissSplashNotes()">
                    GO →
                </button>
            </div>
        </div>

    </div>
</div>

<script>
(function() {
    var STORAGE_KEY = 'splash_notes_war_seen';

    window.showSplashNotes = function() {
        if (sessionStorage.getItem(STORAGE_KEY)) return;
        var el = document.getElementById('splash-notes-overlay');
        if (!el) return;
        el.style.display = '';
        el.offsetHeight;
        el.classList.remove('hidden');
    };

    window.dismissSplashNotes = function() {
        sessionStorage.setItem(STORAGE_KEY, '1');
        var el = document.getElementById('splash-notes-overlay');
        if (!el) return;
        el.classList.add('hidden');
        setTimeout(function() { el.style.display = 'none'; }, 350);
    };

    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            var el = document.getElementById('splash-notes-overlay');
            if (el && el.style.display !== 'none') dismissSplashNotes();
        }
    });
})();
</script>
    <!-- Soundtrack UI and Audio Element -->
    <div id="music-control" title="Toggle Galactic Soundtrack">
        <i id="music-icon" class="fas fa-volume-mute text-white/40"></i>
    </div>
    <!-- Removed loop and hardcoded source to allow dynamic playlist cycling -->
    <audio id="bg-soundtrack" preload="auto"></audio>
<script src="war_perf.js"></script>
    <!-- Loader: manages all script loading in phases, prevents race conditions -->
    <!-- Must come AFTER Babel is loaded so it can inject text/babel scripts dynamically -->
    <script src="loader.js"></script>

    <script>
        
        // Global Soundtrack Management
        const playlist = [".\/audio\/soundtracks\/1_democracy.mp3",".\/audio\/soundtracks\/2_liberation.mp3",".\/audio\/soundtracks\/3_respite.mp3",".\/audio\/soundtracks\/4_ascension.mp3",".\/audio\/soundtracks\/6_higher.mp3",".\/audio\/soundtracks\/7_faultline.mp3",".\/audio\/soundtracks\/8_rift_overture.mp3",".\/audio\/soundtracks\/ancients.mp3",".\/audio\/soundtracks\/black_rift.mp3",".\/audio\/soundtracks\/cold_piano.mp3",".\/audio\/soundtracks\/devour.mp3",".\/audio\/soundtracks\/eclipse.mp3",".\/audio\/soundtracks\/event_horizon.mp3",".\/audio\/soundtracks\/freedom.mp3",".\/audio\/soundtracks\/horizon.mp3",".\/audio\/soundtracks\/last_beacon.mp3",".\/audio\/soundtracks\/liberty1.mp3",".\/audio\/soundtracks\/overture.mp3",".\/audio\/soundtracks\/psalm.mp3",".\/audio\/soundtracks\/release.mp3",".\/audio\/soundtracks\/siege.mp3",".\/audio\/soundtracks\/siege2.mp3"];
        let currentTrackIndex = 0;

        const musicBtn = document.getElementById('music-control');
        const musicIcon = document.getElementById('music-icon');
        const soundtrack = document.getElementById('bg-soundtrack');
        let isMusicPlaying = false;

        // Initialize the first track
        soundtrack.src = playlist[currentTrackIndex];

        const playCurrentTrack = () => {
            soundtrack.volume = 0.35; // Set a balanced background volume
            soundtrack.play().then(() => {
                isMusicPlaying = true;
                musicIcon.className = 'fas fa-volume-up text-yellow-500';
            }).catch(err => {
                console.warn("Autoplay blocked: Waiting for user interaction.");
            });
        };

        const toggleMusic = (forceState) => {
            const targetState = typeof forceState === 'boolean' ? forceState : !isMusicPlaying;
            
            if (targetState) {
                playCurrentTrack();
            } else {
                soundtrack.pause();
                isMusicPlaying = false;
                musicIcon.className = 'fas fa-volume-mute text-white/40';
            }
        };

        // Expose globally for mobile action bar
        window.toggleMusic = toggleMusic;

        // Auto-advance to the next track when the current one ends
        soundtrack.addEventListener('ended', () => {
            currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
            soundtrack.src = playlist[currentTrackIndex];
            
            // Only auto-play the next track if music wasn't manually paused
            if (isMusicPlaying) {
                playCurrentTrack();
            }
        });

        // Manual toggle on button click
        musicBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMusic();
        });

        // Attempt immediate autoplay (works if browser policy allows)
        playCurrentTrack();

        // Fallback: play on the very first user interaction of ANY kind.
        // Uses capture phase so stopPropagation in child elements can't block it.
        const handleFirstInteraction = () => {
            if (!isMusicPlaying) playCurrentTrack();
            ['pointerdown','touchstart','click','keydown'].forEach(evt =>
                document.removeEventListener(evt, handleFirstInteraction, true)
            );
        };
        ['pointerdown','touchstart','click','keydown'].forEach(evt =>
            document.addEventListener(evt, handleFirstInteraction, { capture: true, once: false, passive: true })
        );
    </script>
    
</body>
</html>