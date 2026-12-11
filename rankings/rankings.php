<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Rankings - Ministry of Science</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="../styles/styles.css">
    <link rel="stylesheet" href="rankings.css">
    <!-- T shim must be synchronous and before calc.jsx -->
    <script src="t_shim.js"></script>
    <script src="../builder/calc.jsx"></script>
    <script src="rankings.js" defer></script>
</head>
<body class="text-white">

    <!-- Loading Overlay -->
    <div id="loading-overlay">
        <div class="spinner"></div>
        <span class="text-xs text-gray-500 uppercase tracking-widest" id="loading-label">Loading Data...</span>
    </div>

    <!-- Error Banner -->
    <div id="error-banner" class="hidden fixed top-4 left-1/2 -translate-x-1/2 z-[9998] bg-red-900/90 border border-red-700 rounded px-6 py-3 text-sm text-red-200"></div>

    <!-- Sticky Navigation: Desktop Only -->
    <header class="hidden md:block sticky top-0 z-[1000] bg-black/95 backdrop-blur-md border-b border-gray-800">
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
                top: 84%;
                animation-duration: 3.4s;
                animation-delay: 1.6s;
            "></div>
                    <div class="data-stream" style="
                top: 28%;
                animation-duration: 3.3s;
                animation-delay: 3.5s;
            "></div>
                    <div class="data-stream" style="
                top: 16%;
                animation-duration: 3.6s;
                animation-delay: 3.4s;
            "></div>
                    <div class="data-stream" style="
                top: 97%;
                animation-duration: 3.6s;
                animation-delay: 1.9s;
            "></div>
                    <div class="data-stream" style="
                top: 17%;
                animation-duration: 3.7s;
                animation-delay: 2.8s;
            "></div>
                    <div class="data-stream" style="
                top: 49%;
                animation-duration: 4.9s;
                animation-delay: 0.6s;
            "></div>
                    <div class="data-stream" style="
                top: 26%;
                animation-duration: 5.2s;
                animation-delay: 3s;
            "></div>
                    <div class="data-stream" style="
                top: 55%;
                animation-duration: 4.5s;
                animation-delay: 3.5s;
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
                                <a href="../rankings/rankings.php" class="underline-option active" title="See community item rankings">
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
</script>    </header>

    <main class="w-full max-w-[1920px] mx-auto p-[5px] space-y-[10px] pb-48">

        <!-- Page Header -->
        <section class="pt-0 pb-4 flex flex-col items-center justify-center text-center">
            <div class="flex items-center justify-center gap-3 mb-1">
                <i class="fas fa-medal text-3xl text-gray-600"></i>
                <h1 class="t-header text-3xl">Item <span style="color: #EAB308;">Rankings</span></h1>
            </div>
            <p class="t-body text-[11px] max-w-3xl px-4 text-center opacity-60 uppercase tracking-widest">Experimental item rankings // Values change based on combination effects.</p>
        </section>

        <!-- View Bar: centred List/Graph switcher + right-aligned type filters -->
        <div id="view-bar">
            <div></div><!-- left spacer mirrors right cell to keep buttons centred -->
            <div class="slider-container" id="view-slider">
                <div class="slider-highlight"></div>
                <div class="slider-option active" data-view="list">List</div>
                <div class="slider-option" data-view="graph">Graph</div>
            </div>
            <div id="view-bar-right">
                <div id="filter-container"></div><!-- populated by rankings.js -->
            </div>
        </div>

        <div id="content-area">

            <!-- List View -->
            <div id="list-view" class="view-content">
                <div class="terminal-card !p-0 overflow-hidden">
                    <div class="table-wrapper !border-0">
                        <table class="ministry-table w-full">
                            <thead>
                                <tr class="bg-gray-950">
                                    <th class="w-12 text-center">#</th>
                                    <th class="sortable-header text-left item-col" data-sort="item">Item</th>
                                    <th class="sortable-header text-center" data-sort="light">Light</th>
                                    <th class="sortable-header text-center" data-sort="medium">Med</th>
                                    <th class="sortable-header text-center" data-sort="heavy">Heavy</th>
                                    <th class="sortable-header text-center" data-sort="firepower">Firepower</th>
                                    <th class="sortable-header text-center" data-sort="support">Support</th>
                                    <th class="sortable-header text-center th-highlight desc" data-sort="power">Power</th>
                                </tr>
                            </thead>
                            <tbody id="rankings-tbody"></tbody>
                        </table>
                    </div>
                </div>
            </div>

            <!-- Graph View -->
            <div id="graph-view" class="view-content hidden">
                <div class="flex flex-col items-center gap-4">
                    <div class="slider-container compact-slider" id="metric-slider">
                        <div class="slider-highlight"></div>
                        <div class="slider-option" data-metric="light">Light</div>
                        <div class="slider-option" data-metric="medium">Medium</div>
                        <div class="slider-option" data-metric="heavy">Heavy</div>
                        <div class="slider-option" data-metric="firepower">Firepower</div>
                        <div class="slider-option" data-metric="support">Support</div>
                        <div class="slider-option active" data-metric="power">Power</div>
                    </div>
                    <div class="terminal-card w-full relative h-[380px] md:h-[450px] bg-black border-gray-900 overflow-hidden">
                        <canvas id="rankings-chart"></canvas>
                        <div id="graph-tooltip" class="fixed bg-black/95 border border-amber-500 rounded p-4 text-xs opacity-0 backdrop-blur-xl transition-opacity duration-150"></div>
                    </div>
                    <div id="zoom-container">
                        <i class="fas fa-search-minus text-[10px] text-gray-600"></i>
                        <input type="range" id="zoom-slider" min="1" max="10" step="0.1" value="1">
                        <i class="fas fa-search-plus text-[10px] text-gray-600"></i>
                        <span id="zoom-label">Zoom</span>
                    </div>
                </div>
            </div>

        </div>
    </main>

    <!-- Footer -->
    <footer class="fixed bottom-0 left-0 w-full z-[1100] bg-black/95 border-t border-gray-800 px-4 py-2">
        <div id="footer-inner">

            <!-- Desktop: faction tabs + case selector -->
            <div id="footer-left">
                <div class="slider-container" id="faction-slider">
                    <div class="slider-highlight"></div>
                    <div class="slider-option active" data-faction="bugs">
                        <img src="../common/icons/bugs.png" alt="Bugs" style="width:18px;height:18px;object-fit:contain;">
                        Bugs
                    </div>
                    <div class="slider-option" data-faction="bots">
                        <img src="../common/icons/bots.png" alt="Bots" style="width:18px;height:18px;object-fit:contain;">
                        Bots
                    </div>
                    <div class="slider-option" data-faction="squids">
                        <img src="../common/icons/squids.png" alt="Squids" style="width:18px;height:18px;object-fit:contain;">
                        Squids
                    </div>
                </div>
                <div class="footer-sep"></div>
                <div id="case-selector-wrapper" class="flex-shrink-0"></div><!-- populated by rankings.js -->
            </div>

            <!-- Mobile: faction + case drop-up buttons -->
            <div id="mobile-controls">
                <div class="mobile-dd-wrap">
                    <button class="mobile-dd-btn" id="mobile-faction-btn">
                        <img id="mobile-faction-icon" src="../common/icons/bugs.png" alt="">
                        <span id="mobile-faction-label">BUGS</span>
                        <i class="fas fa-chevron-up dd-chevron"></i>
                    </button>
                    <div class="mobile-dd-panel" id="mobile-faction-panel"></div>
                </div>
                <div class="mobile-dd-wrap">
                    <button class="mobile-dd-btn" id="mobile-case-btn">
                        <img id="mobile-case-icon" src="" alt="" onerror="this.style.display='none'" style="display:none">
                        <span id="mobile-case-label">NORMAL</span>
                        <i class="fas fa-chevron-up dd-chevron"></i>
                    </button>
                    <div class="mobile-dd-panel" id="mobile-case-panel"></div>
                </div>
            </div>

            <!-- Search — always right-aligned -->
            <div id="footer-right">
                <div class="relative w-40">
                    <input type="text" id="search-input" placeholder="SEARCH ITEMS..."
                        class="w-full bg-black border border-gray-800 rounded px-4 py-1.5 pl-8 text-[11px] text-white focus:border-amber-500 focus:outline-none placeholder-gray-700">
                    <i class="fas fa-search absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-700 text-[10px]"></i>
                </div>
            </div>

        </div>
    </footer>

    <!-- Item detail slide-over panel (populated by rankings.js on row click) -->
    <aside id="detail-panel" aria-hidden="true"></aside>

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
</body>
</html>