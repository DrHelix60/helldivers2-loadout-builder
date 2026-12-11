<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Resources</title>
    
    <!-- Dependencies -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:wght@400;700&display=swap&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    
    <!-- Ministry Standard Styles -->
    <!-- UPDATED PATH: Added '../' to step out of resources folder -->
    <link rel="stylesheet" href="../styles/styles.css">

    <style>
        /* Specific overrides for this page */
        .resource-card {
            transition: border-color 0.3s ease, transform 0.2s ease, box-shadow 0.3s ease;
            height: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
        }

        .resource-card:hover {
            border-color: #EAB308;
            transform: translateY(-2px);
            box-shadow: 0 4px 20px rgba(255, 115, 0, 0.1);
        }

        .resource-icon-wrapper {
            height: 60px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 1rem;
        }

        /* Dashed placeholder for "Add Resource" */
        .resource-card.dashed {
            border-style: dashed;
            background: rgba(255, 255, 255, 0.02);
        }
        .resource-card.dashed:hover {
            border-color: #9CA3AF;
            background: rgba(255, 255, 255, 0.05);
            transform: none;
            box-shadow: none;
        }
    </style>
</head>
<body class="flex flex-col min-h-screen">

    <!-- Desktop: Horizontal Navigation -->
    <header class="hidden md:block sticky top-0 z-50 bg-black/50 backdrop-blur-md border-b border-[rgba(255,255,255,0.2)]">
        <div>
            <div class="nav-content-wrapper inline-block min-w-full">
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
                top: 51%;
                animation-duration: 5.2s;
                animation-delay: 5.8s;
            "></div>
                    <div class="data-stream" style="
                top: 8%;
                animation-duration: 3.3s;
                animation-delay: 1s;
            "></div>
                    <div class="data-stream" style="
                top: 78%;
                animation-duration: 3s;
                animation-delay: 1.5s;
            "></div>
                    <div class="data-stream" style="
                top: 51%;
                animation-duration: 4.3s;
                animation-delay: 3.4s;
            "></div>
                    <div class="data-stream" style="
                top: 39%;
                animation-duration: 3.6s;
                animation-delay: 4.8s;
            "></div>
                    <div class="data-stream" style="
                top: 1%;
                animation-duration: 3.3s;
                animation-delay: 5.4s;
            "></div>
                    <div class="data-stream" style="
                top: 39%;
                animation-duration: 3.3s;
                animation-delay: 5.9s;
            "></div>
                    <div class="data-stream" style="
                top: 38%;
                animation-duration: 4.4s;
                animation-delay: 4.4s;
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
                                <a href="../resources/resources.php" class="underline-option active" title="External links &amp; resources">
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
</script>            </div>
        </div>
    </header>

    <!-- Mobile: Orb Navigation -->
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
    <main class="flex-grow px-4 pt-4 pb-8 md:pt-4 w-full max-w-[1600px] mx-auto">
        
        <!-- Header Section -->
        <header class="text-center mb-5 relative z-10">
            <h1 class="t-header text-4xl md:text-5xl mb-2 text-white">Community <span style="color: #EAB308;">Resources</span></h1>
            <p class="t-body text-lg max-w-3xl mx-auto">A collection of valuable tools and information curated by the Helldivers community.</p>
        </header>

        <div class="flex flex-col lg:flex-row gap-8 relative z-10">
            
            <!-- Main Resources Grid -->
            <div class="w-full lg:w-3/4">
                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
                    
                    <!-- Card 1 -->
                    <a href="https://docs.google.com/spreadsheets/d/1xA_wuSuV6NORqUCt1aZ203raG4HuUJ85btqmn0ld56U/edit?gid=291326833#gid=291326833" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-file-excel fa-3x text-green-500"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Helldivers Declassified</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">by Exhillious</p>
                        <p class="t-body text-xs">The ultimate spreadsheet for in-depth stats, damage calculations, and hidden mechanics.</p>
                    </a>

                    <!-- Card 2 -->
                    <a href="https://docs.google.com/spreadsheets/d/1CeEKZ8DvTWk9fe_PqpWoJssTbIt7g6oPV3G1Faleg9M/edit?gid=0#gid=0" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-book-open fa-3x text-blue-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">DiversDex</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">by Wagadidou</p>
                        <p class="t-body text-xs">An interactive spreadsheet tool for calculating enemy breakpoints, shots to kill, and health stats.</p>
                    </a>
                    
                    <!-- Card 3 -->
                    <a href="https://docs.google.com/spreadsheets/d/1beScm4b4nRbCTeu7CRDXXb3aiQkD7ZevCztyaCwI8qU/edit?gid=0#gid=0" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-wave-square fa-3x text-yellow-500"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Audible Sound Radius</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">by Suns Between Stardust</p>
                        <p class="t-body text-xs">Detailed noise profiles and detection ranges for weapons and actions.</p>
                    </a>

                    <!-- Card 4 -->
                    <a href="https://helldivers.wiki.gg/wiki/Main_Page" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-book-atlas fa-3x text-yellow-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Official Helldivers Wiki</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">Community-driven</p>
                        <p class="t-body text-xs">The go-to encyclopedia for all lore, enemy details, and game information.</p>
                    </a>

                    <!-- Card 5 -->
                    <a href="https://discord.gg/helldivers" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fab fa-discord fa-3x text-indigo-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Official Discord</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">Arrowhead Game Studios</p>
                        <p class="t-body text-xs">Join the official community Discord server to find groups and discuss the game.</p>
                    </a>

                    <!-- Card 6 -->
                    <a href="https://www.reddit.com/r/Helldivers/" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fab fa-reddit-alien fa-3x text-orange-500"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">r/Helldivers</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">The Subreddit</p>
                        <p class="t-body text-xs">The main hub for news, memes, and community discussions on Reddit.</p>
                    </a>

                    <!-- Card 7 -->
                    <a href="https://sites.google.com/view/roy-sheets-unofficial/home" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-file-alt fa-3x text-teal-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Roy's Sheets</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">Enemy Blueprints Data</p>
                        <p class="t-body text-xs">In-depth enemy information, weak points, and tactical data sheets.</p>
                    </a>

                    <!-- Card 8 -->
                    <a href="https://helldiverscompanion.com/" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-rocket fa-3x text-rose-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Helldivers Companion</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">Fan-Made App</p>
                        <p class="t-body text-xs">A live galactic war map showing the ongoing galactic war situation and planet status.</p>
                    </a>

                    <!-- Card 9 -->
                    <a href="https://helldivers2challenges.com/" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-trophy fa-3x text-purple-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Helldivers 2 Challenges</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">by Breakfast Taco</p>
                        <p class="t-body text-xs">Run various rogue-like challenges involving shop mechanics and loadout assignments.</p>
                    </a>

                    <!-- Card 10 -->
                    <a href="https://helldive.live" target="_blank" class="terminal-card resource-card">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-chart-line fa-3x text-cyan-400"></i>
                        </div>
                        <h2 class="t-subhead text-lg mb-1 text-white">Helldive.live</h2>
                        <p class="text-xs font-mono text-[#9CA3AF] mb-3">Live Stats</p>
                        <p class="t-body text-xs">A live tracking website for analysing weapon, stratagem, and booster pick rates.</p>
                    </a>

                    <!-- Add New Resource Card -->
                    <div class="terminal-card resource-card dashed justify-center">
                        <div class="resource-icon-wrapper">
                            <i class="fas fa-plus-circle fa-3x text-[#9CA3AF]"></i>
                        </div>
                        <h2 class="t-subhead text-base text-[#9CA3AF]">Have a resource to add?</h2>
                        <p class="t-body text-xs mt-2">Contact me on Discord or Reddit!</p>
                    </div>

                </div>
            </div>

            <!-- Sidebar -->
            <aside class="w-full lg:w-1/4 space-y-6">
                <!-- Include the standardized ad/puzzle widget -->
                <!-- MINISTRY OF SCIENCE - RANK 4 LOGIN CREDENTIALS PUZZLE -->
<!-- Included in the sidebar of resources.php -->
<!-- CAMOUFLAGE MODE: Disguised as a standard system status widget -->

<style>
    /* --- ANIMATIONS --- */
    @keyframes scanline {
        0% { transform: translateY(-100%); }
        100% { transform: translateY(100%); }
    }
    
    @keyframes pulse-dim {
        0%, 100% { opacity: 0.8; }
        50% { opacity: 0.4; }
    }

    @keyframes glitch-skew {
        0% { transform: skew(0deg); }
        20% { transform: skew(-2deg); }
        40% { transform: skew(2deg); }
        60% { transform: skew(-1deg); }
        80% { transform: skew(1deg); }
        100% { transform: skew(0deg); }
    }

    /* --- WIDGET CONTAINER --- */
    .puzzle-widget-wrapper {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }

    /* Updated to match Ministry Theme Variables */
    .puzzle-ad-container {
        background-color: #000000; 
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 3px;
        padding: 1.25rem;
        font-family: 'Inter', sans-serif;
        color: #9CA3AF;
        position: relative;
        overflow: hidden;
        transition: border-color 0.3s ease;
    }

    .puzzle-ad-container:hover {
        border-color: #EAB308;
    }

    /* Scanline Overlay */
    .puzzle-ad-container::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.1) 51%);
        background-size: 100% 4px;
        pointer-events: none;
        z-index: 10;
        opacity: 0.3;
    }

    .puzzle-ad-container::before {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(180deg, rgba(16, 185, 129, 0) 0%, rgba(16, 185, 129, 0.05) 50%, rgba(16, 185, 129, 0) 100%);
        animation: scanline 8s linear infinite;
        pointer-events: none;
        z-index: 5;
    }

    /* Header styling */
    .puzzle-ad-container h4 {
        color: #E5E7EB; 
        font-weight: 700;
        font-size: 0.75rem; 
        text-transform: uppercase;
        letter-spacing: 0.1em;
        margin-bottom: 0.75rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255,255,255,0.2);
        padding-bottom: 8px;
    }

    .live-dot {
        height: 6px;
        width: 6px;
        background-color: #10B981;
        border-radius: 50%;
        box-shadow: 0 0 8px #10B981;
        animation: pulse-dim 2s infinite;
    }

    /* Log content area */
    .log-display {
        font-family: 'JetBrains Mono', 'Courier New', monospace;
        font-size: 0.7rem; 
        line-height: 1.6;
        color: #9CA3AF; 
        padding: 5px 0;
        position: relative;
        z-index: 20; /* Above scanlines */
    }

    .ad-content-line {
        margin-bottom: 2px;
        white-space: pre-wrap;
    }

    /* --- CIPHER CHARACTERS --- */
    .cipher-char {
        color: #9CA3AF; 
        cursor: pointer; 
        transition: all 0.15s ease-out;
        display: inline-block;
        padding: 0 1px;
        position: relative;
    }

    /* Bold on Hover Effect */
    .cipher-char:hover {
        color: #10B981; /* Bright Green */
        font-weight: 900;
        text-shadow: 0 0 5px rgba(16, 185, 129, 0.5);
        transform: scale(1.2);
    }

    .cipher-char.active {
        color: #10B981; 
        font-weight: 900;
        text-shadow: 0 0 8px rgba(16, 185, 129, 0.8);
    }

    /* Status Bar */
    .status-bar {
        font-size: 0.65rem;
        color: #9CA3AF; 
        margin-top: 10px;
        font-family: 'JetBrains Mono', monospace;
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    
    .status-bar.success {
        color: #10B981;
        font-weight: bold;
    }

    /* Fake Ads Styles - Updated to Standard Terminal Look */
    .fake-ad {
        background: #000000;
        border: 1px solid rgba(255,255,255,0.2);
        border-radius: 3px;
        padding: 1rem;
        text-align: center;
        transition: all 0.3s;
        cursor: default;
    }
    
    .fake-ad:hover {
        border-color: #EAB308;
        background: rgba(255, 255, 255, 0.02);
    }

    .fake-ad-title {
        font-size: 0.75rem;
        font-weight: 900;
        color: #E5E7EB;
        text-transform: uppercase;
        margin-bottom: 0.25rem;
    }

    .fake-ad-text {
        font-size: 0.7rem;
        color: #9CA3AF;
    }
</style>

<div class="puzzle-widget-wrapper">
    
    <!-- MAIN PUZZLE WIDGET -->
    <div class="puzzle-ad-container">
        <h4>
            <span><i class="fas fa-terminal mr-2 text-xs"></i> SYS_DIAG</span>
            <span class="live-dot"></span>
        </h4>
        
        <div class="log-display" id="cipher-text">
            <div class="ad-content-line">:: REF 442 :: Init_User: <span class="cipher-char" data-id="1">J</span>effrey_O</div>
            <div class="ad-content-line">:: REF 443 :: Stream: <span class="cipher-char" data-id="2">o</span>ptimal</div>
            <div class="ad-content-line">:: REF 444 :: Err_Log: <span class="cipher-char" data-id="3">h</span>ash_mismatch</div>
            <div class="ad-content-line">:: REF 445 :: Node_ID: <span class="cipher-char" data-id="4">n</span>ull_ptr</div>
            <div class="ad-content-line">------------------------</div>
            <div class="ad-content-line">:: AUTH :: Seq_Check: <span class="cipher-char" data-id="5">j</span>ump_vector</div>
            <div class="ad-content-line">:: AUTH :: Key_Gen: 78<span class="cipher-char" data-id="6">h</span>gT</div>
            <div class="ad-content-line">:: AUTH :: Ver_Hash: 92v<span class="cipher-char" data-id="7">1</span>Z</div>
            <div class="ad-content-line">:: SYS  :: Status: Idle...</div>
        </div>
        
        <div class="status-bar" id="puzzle-status">
            <span>MEM: 64TB</span>
            <span>CPU: 4%</span>
        </div>
        
        <!-- Hidden Credential Display -->
        <div id="credential-display" style="display:none; margin-top:12px; padding: 10px; background: rgba(0,0,0,0.4); border-radius: 4px; font-size: 0.75rem; border-left: 2px solid #10B981; animation: glitch-skew 0.3s;">
            <div style="color: #9CA3AF; text-transform: uppercase; font-size: 0.65rem; margin-bottom: 4px;">Rank 4 Clearance</div>
            <div style="color: #fff; display: flex; justify-content: space-between;">
                <span>User: <span id="user-display" style="color:#10B981; font-family: monospace;"></span></span>
                <span>Pass: <span id="pass-display" style="color:#10B981; font-family: monospace;"></span></span>
            </div>
        </div>
    </div>

</div>

<script>
(function() {
    // Total number of hidden characters to find
    const TOTAL_TARGETS = 7; 
    let collectedCount = 0;
    let isSolved = false;

    // Credentials to display upon success
    const USERNAME = 'John';
    const PASSWORD = 'jh1';

    // --- Element Lookups ---
    const getElements = () => ({
        container: document.querySelector('.puzzle-ad-container'),
        cipherChars: document.querySelectorAll('.cipher-char'),
        status: document.getElementById('puzzle-status'),
        credentialDisplay: document.getElementById('credential-display'),
        userDisplay: document.getElementById('user-display'),
        passDisplay: document.getElementById('pass-display')
    });

    // --- PUZZLE LOGIC ---
    
    function updateStatus() {
        const elements = getElements();
        
        if (isSolved) {
            elements.status.innerHTML = "<span style='color:#10B981'>ACCESS GRANTED</span>";
            elements.status.classList.add('success');
            elements.credentialDisplay.style.display = 'block';
            elements.userDisplay.textContent = USERNAME;
            elements.passDisplay.textContent = PASSWORD;
            return;
        }

        if (collectedCount > 0) {
             // Show progress bar style feedback
             const progress = "█".repeat(collectedCount) + "░".repeat(TOTAL_TARGETS - collectedCount);
             elements.status.innerHTML = `<span style='color:#10B981'>DECRYPTING: ${progress}</span>`;
        } else {
             // Default boring status
             elements.status.innerHTML = "<span>MEM: 64TB</span><span>CPU: 4%</span>";
        }
    }

    function handleCharClick(e) {
        if (isSolved) return;
        const charElement = e.target;
        
        // Only interact if it's a cipher char and hasn't been clicked yet
        if (!charElement.classList.contains('cipher-char') || charElement.classList.contains('active')) return;

        // Mark as found
        charElement.classList.add('active');
        collectedCount++;
        
        // Check for win condition
        if (collectedCount === TOTAL_TARGETS) {
            isSolved = true;
            updateStatus();
        } else {
            updateStatus();
        }
    }

    // --- INITIALIZATION ---
    
    function initPuzzle() {
        const elements = getElements();
        
        // Attach click listener to the container using delegation
        elements.container?.addEventListener('click', handleCharClick);

        // Reset state (visuals are handled by class removal on reload usually, but good to be safe)
        elements.cipherChars.forEach(c => c.classList.remove('active'));
        updateStatus();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initPuzzle);
    } else {
        initPuzzle();
    }

})();
</script>            </aside>

        </div>
    </main>

    <!-- Footer Removed as requested -->

</body>
</html>