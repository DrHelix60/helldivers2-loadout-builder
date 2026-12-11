<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>Builder Theory</title>
    
    <!-- Dependencies -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    
    <!-- Ministry Standard Styles -->
    <link rel="stylesheet" href="../styles/styles.css">

    <style>
        * { font-family: 'Inter', sans-serif; }
        table, thead, tbody, tfoot, tr, th, td { font-family: 'Inter', sans-serif; }
        .font-mono, code, pre { font-family: 'Inter', sans-serif; }

        /* Metric content panels */
        .metric-content { display:none; }
        .metric-content.active { display:block; }

        .score-cell, [class*="score-cell-stage"] { transition: background-color 0.5s ease; }
        .score-value, [class*="score-value-stage"] { opacity: 0; transition: opacity 0.5s ease; display: inline-block; }
        .score-value.animate, [class*="score-value-stage"].animate { opacity: 1; }
    </style>
</head>
<body class="flex flex-col min-h-screen overflow-x-hidden">

    <header class="hidden lg:block sticky top-0 z-[1000] bg-black/50 backdrop-blur-md border-b border-[var(--color-border)]">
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
                top: 39%;
                animation-duration: 3.2s;
                animation-delay: 2.5s;
            "></div>
                    <div class="data-stream" style="
                top: 39%;
                animation-duration: 5.9s;
                animation-delay: 2.9s;
            "></div>
                    <div class="data-stream" style="
                top: 49%;
                animation-duration: 3.4s;
                animation-delay: 4.5s;
            "></div>
                    <div class="data-stream" style="
                top: 82%;
                animation-duration: 5s;
                animation-delay: 3.6s;
            "></div>
                    <div class="data-stream" style="
                top: 94%;
                animation-duration: 3.6s;
                animation-delay: 1.9s;
            "></div>
                    <div class="data-stream" style="
                top: 92%;
                animation-duration: 4.9s;
                animation-delay: 3.2s;
            "></div>
                    <div class="data-stream" style="
                top: 15%;
                animation-duration: 5.7s;
                animation-delay: 6s;
            "></div>
                    <div class="data-stream" style="
                top: 40%;
                animation-duration: 5.6s;
                animation-delay: 4.6s;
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
                                <a href="../theory/theory.php" class="underline-option active" title="Read guides &amp; theorycrafts">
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

    <div class="block lg:hidden fixed bottom-4 right-4 z-[100] w-auto">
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

<div id="orb-nav-container" class="">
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

    <!-- Main Container with 5px top padding -->
    <main class="container mx-auto px-4 pt-[5px] pb-8 flex-grow max-w-[1600px]">
        
        <!-- COMPACT HEADER -->
        <section class="py-4 flex flex-col items-center justify-center text-center">
            <div class="flex items-center justify-center gap-4 mb-2">
                <i class="fas fa-flask-vial text-2xl text-gray-600"></i>
                <h1 class="t-header text-3xl">Builder <span style="color: var(--color-slider-highlight);">Theory</span></h1>
            </div>
            <p class="text-xs text-gray-500 uppercase tracking-widest max-w-2xl px-4 text-center">A breakdown of how the builder calculates its scores</p>
        </section>

        <!-- Inline Styles for specific animation fixes and table constraints -->
<style>
    /* ── Inter Regular everywhere in theory stages ── */
    #stage-slider, #stage-slider *,
    .view-stack, .view-stack *,
    .fade-view, .fade-view *,
    .ministry-table, .ministry-table th, .ministry-table td,
    .table-wrapper, .table-wrapper * {
        font-family: 'Inter', sans-serif !important;
    }

    /* Keep bold weights — only font-family is overridden */
    .ministry-table th {
        font-weight: 700;
    }

    /* CSS Grid Stack: All items occupy same space, strict visibility hiding */
    .view-stack {
        display: grid;
        grid-template-areas: "content";
        min-height: 200px;
        width: 100%;
        max-width: 100%; /* Critical for preventing page overflow */
        min-width: 0; /* Ensures container itself can shrink if needed */
        overflow: hidden; /* contain floats/elements */
    }

    .fade-view {
        grid-area: content;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.3s ease, transform 0.3s ease, visibility 0s linear 0.3s;
        transform: translateY(10px);
        pointer-events: none;
        width: 100%;
        max-width: 100%; 
        min-width: 0; /* CRITICAL FIX: Allows grid item to shrink below content size, forcing scroll */
    }

    .fade-view.active {
        opacity: 1;
        visibility: visible;
        transition: opacity 0.3s ease, transform 0.3s ease, visibility 0s linear 0s;
        transform: translateY(0);
        pointer-events: auto;
        z-index: 10;
        position: relative;
    }
    
    /* TABLE CONSTRAINTS */
    .terminal-card {
        max-width: 100%; /* Ensure card fits in view */
    }

    .table-wrapper {
        width: 100%;
        overflow-x: auto; /* Enable horizontal scroll within this container */
        -webkit-overflow-scrolling: touch;
        margin-bottom: 1rem;
        border: 1px solid var(--color-border);
        border-radius: 4px;
        background: rgba(0,0,0,0.2);
        
        /* Custom Amber Scrollbar Styling */
        scrollbar-width: thin;
        scrollbar-color: var(--color-amber) rgba(0,0,0,0.1);
    }
    
    .table-wrapper::-webkit-scrollbar {
        height: 6px;
    }
    .table-wrapper::-webkit-scrollbar-track {
        background: rgba(0,0,0,0.1);
        border-radius: 4px;
    }
    .table-wrapper::-webkit-scrollbar-thumb {
        background-color: var(--color-amber);
        border-radius: 4px;
    }

    /* COMPACT TABLE STYLES */
    .ministry-table {
        width: 100%;
        border-collapse: separate; /* Required for sticky headers to play nice sometimes */
        border-spacing: 0;
    }

    .ministry-table th {
        font-size: 0.7rem !important; /* Smaller header text */
        white-space: normal !important; /* Allow wrapping */
        vertical-align: bottom !important;
        padding: 4px 2px !important; /* Tight padding */
        line-height: 1.1 !important;
        overflow-wrap: break-word;
    }
    
    .ministry-table td {
        white-space: nowrap; /* Keep data on one line usually */
        padding: 4px 6px !important;
        font-size: 0.8rem;
    }

    /* Sticky First Column Styling */
    .ministry-table th:first-child,
    .ministry-table td:first-child {
        position: sticky;
        left: 0;
        z-index: 30;
        background-color: #050505; /* Match bg to cover scrolling content */
        border-right: 1px solid var(--color-border);
        max-width: 150px;
        white-space: normal; /* Allow item name to wrap if needed */
        min-width: 100px;
    }
    
    /* Ensure sticky headers don't bleed through when hidden */
    .ministry-table th.sticky {
        z-index: 20; 
    }

    /* SLIDER ADJUSTMENTS */
    /* Add padding to container to prevent scrollbar when animation expands element or highlight hits edge */
    .slider-container {
        padding: 0 4px; 
    }

    .slider-option {
        padding: 10px 20px; /* Increased padding to prevent scrollbar jitter */
        white-space: nowrap;
        position: relative; /* Ensure z-index works if needed */
        z-index: 2;
        cursor: pointer;
        transition: color 0.3s ease;
    }
    
    /* Hide scrollbar explicitly to prevent jitter */
    .slider-container::-webkit-scrollbar {
        height: 0px;
        background: transparent;
    }
    .slider-container {
        scrollbar-width: none;
    }
</style>

<div class="w-full mb-8">
    <!-- Slider Switch for Calculation Stages -->
    <div class="flex justify-center w-full">
        <!-- Added overflow-x-auto to allow scrolling on mobile if 9 items is too wide -->
        <div class="slider-container overflow-x-auto max-w-full relative flex items-center" id="stage-slider">
            <div class="slider-highlight"></div>
            <!-- Generating 9 Stages with Slider Class -->
            <div class="slider-option active" data-target="stage-1" data-index="0">Stage 1</div>
            <div class="slider-option" data-target="stage-2" data-index="1">Stage 2</div>
            <div class="slider-option" data-target="stage-3" data-index="2">Stage 3</div>
            <div class="slider-option" data-target="stage-4" data-index="3">Stage 4</div>
            <div class="slider-option" data-target="stage-5" data-index="4">Stage 5</div>
            <div class="slider-option" data-target="stage-6" data-index="5">Stage 6</div>
            <div class="slider-option" data-target="stage-7" data-index="6">Stage 7</div>
            <div class="slider-option" data-target="stage-8" data-index="7">Stage 8</div>
            <div class="slider-option" data-target="stage-9" data-index="8">Stage 9</div>
        </div>
    </div>
</div>

<!-- Calculation Content Area - No padding on container, handled by children or inner logic if needed -->
<div class="view-stack bg-black/20 rounded-[var(--radius-standard)] border border-[var(--color-border)] min-h-[300px]">
    <!-- Stage 1: Base Scores -->
    <div id="stage-1" class="fade-view active">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 1: Base Scores & Factors</h2>
            <p class="t-body mb-6">The foundation is the Base Score (0-5) for an item's effectiveness against each enemy and objective. This is combined with item-specific factors like Limited Use, Ammo Economy, and Handling which modify the final scores in later stages.</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Scoring Items vs. Illuminate Enemies & Objectives</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead>
                        <tr class="text-center">
                            <th rowspan="2" class="p-2 align-middle border-b border-[var(--color-amber)]">Item</th>
                            <th colspan="2" class="p-1 border-b border-[var(--color-amber)] text-center text-xs">Light</th>
                            <th colspan="6" class="p-1 border-b border-[var(--color-amber)] text-center text-xs">Medium</th>
                            <th colspan="4" class="p-1 border-b border-[var(--color-amber)] text-center text-xs">Heavy</th>
                            <th colspan="4" class="p-1 border-b border-[var(--color-amber)] text-center text-xs">Objective</th>
                            <th colspan="3" class="p-1 border-b border-[var(--color-amber)] text-center text-xs">Factors</th>
                        </tr>
                        <tr class="text-center">
                                                            <th class="text-center text-[var(--color-text-secondary)]">Voteless</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Watcher</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Overseer</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Elevated Overseer</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Lightning Spire</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Gazer</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Fleshmob</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Stingray</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Harvester Shield</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Harvester Body</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Warp Ship</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Leviathan</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Ground Ships Shield</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Ground Ships Body</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Research Station</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Broadcast Tower</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Limited Use</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Ammo Economy</th>
                                                            <th class="text-center text-[var(--color-text-secondary)]">Handling</th>
                                                    </tr>
                    </thead>
                    <tbody>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/liberator_carbine.png" class="h-6 w-6 mr-3 object-contain" alt="AR-23A LIBERATOR CARBINE icon">
                                <span class="font-bold">AR-23A LIBERATOR CARBINE</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.85</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/talon.png" class="h-6 w-6 mr-3 object-contain" alt="LAS-58 TALON icon">
                                <span class="font-bold">LAS-58 TALON</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.9</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/seeker.png" class="h-6 w-6 mr-3 object-contain" alt="G-50 SEEKER icon">
                                <span class="font-bold">G-50 SEEKER</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.85</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_gatling_barrage.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL GATLING BARRAGE icon">
                                <span class="font-bold">ORBITAL GATLING BARRAGE</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_airburst_strike.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL AIRBURST STRIKE icon">
                                <span class="font-bold">ORBITAL AIRBURST STRIKE</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.95</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/grenade_launcher.png" class="h-6 w-6 mr-3 object-contain" alt="GL-21 GRENADE LAUNCHER icon">
                                <span class="font-bold">GL-21 GRENADE LAUNCHER</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">4</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.9</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/anti_tank_mines.png" class="h-6 w-6 mr-3 object-contain" alt="MD-17 ANTI-TANK MINES icon">
                                <span class="font-bold">MD-17 ANTI-TANK MINES</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.5</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">2</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">3</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0.9</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/engineering_kit.png" class="h-6 w-6 mr-3 object-contain" alt="ENGINEERING KIT (MEDIUM) icon">
                                <span class="font-bold">ENGINEERING KIT (MEDIUM)</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/experimental_infusion.png" class="h-6 w-6 mr-3 object-contain" alt="EXPERIMENTAL INFUSION icon">
                                <span class="font-bold">EXPERIMENTAL INFUSION</span>
                            </td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">0</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                        <td class="text-center score-cell rounded-sm"><span class="score-value text-white font-bold">1</span></td>
                                                    </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Stage 2: Enemy Weights -->
    <div id="stage-2" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 2: Enemy Weights Assignment</h2>
            <p class="t-body mb-6">Not all enemies are created equal. Some appear more frequently (Quantity Factor), while others are simply more dangerous (Threat Factor). These two factors are combined and normalised to create a final weight for each enemy.</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Illuminate Faction Enemy Factors</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead><tr><th>Factor</th><th class="text-center">voteless</th><th class="text-center">watcher</th><th class="text-center">obtruder</th><th class="text-center">overseer</th><th class="text-center">elevated overseer</th><th class="text-center">gazer</th><th class="text-center">lightning spire</th><th class="text-center">veracitor</th><th class="text-center">gatekeeper</th><th class="text-center">fleshmob</th><th class="text-center">stingray</th><th class="text-center">harvester shield</th><th class="text-center">harvester body</th><th class="text-center">warp ship</th><th class="text-center">leviathan</th><th class="text-center">wretch</th><th class="text-center">crusher</th></tr></thead>
                    <tbody>
                                                <tr><td class="font-bold capitalize text-xs">is_enabled</td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                    </tr>
                                                <tr><td class="font-bold capitalize text-xs">quantity_factor</td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">40.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">6.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">8.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">8.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">2.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">3.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">6.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.500</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">2.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">2.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">2.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                    </tr>
                                                <tr><td class="font-bold capitalize text-xs">threat_factor</td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">3.500</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">12.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">15.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">18.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">10.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">12.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">30.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">75.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">5.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">40.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">4.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">120.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                    </tr>
                                                <tr><td class="font-bold capitalize text-xs">combined_qtf</td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">140.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">72.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">120.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">144.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">20.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">36.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">180.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">112.500</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">10.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">80.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                    </tr>
                                                <tr><td class="font-bold capitalize text-xs">normalised_combined_qtf</td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.531</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.787</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.312</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.575</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.219</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.394</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.968</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">1.230</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.109</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.875</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage2 rounded-sm" >
                                <span class="score-value-stage2 text-white font-bold">0.000</span>
                            </td>
                                                    </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Stage 3: Objective Weights -->
    <div id="stage-3" class="fade-view">
         <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 3: Objective Weights Assignment</h2>
            <p class="t-body mb-6">Similar to enemies, objectives are weighted based on their difficulty and impact on a mission.</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Illuminate Faction Objective Factors</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead>
                        <tr>
                            <th>Factor</th>
                                                            <th class="text-center">Ground Ships Shield</th>
                                                            <th class="text-center">Ground Ships Body</th>
                                                            <th class="text-center">Monolith</th>
                                                            <th class="text-center">Research Station</th>
                                                            <th class="text-center">Broadcast Tower</th>
                                                    </tr>
                    </thead>
                    <tbody>
                                                <tr>
                            <td class="font-bold capitalize text-xs">Objective Weight</td>
                                                        <td class="text-center score-cell-stage3 rounded-sm" >
                                <span class="score-value-stage3 text-white font-bold">20.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm" >
                                <span class="score-value-stage3 text-white font-bold">45.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm" >
                                <span class="score-value-stage3 text-white font-bold">15.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm" >
                                <span class="score-value-stage3 text-white font-bold">12.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm" >
                                <span class="score-value-stage3 text-white font-bold">8.000</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="font-bold capitalize text-xs">Normalised Objective Weight</td>
                                                        <td class="text-center score-cell-stage3 rounded-sm"  data-color="background-color: hsl(38.918918918919, 80%, 30%);" >
                                <span class="score-value-stage3 text-white font-bold">1.000</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm"  data-color="background-color: hsl(120, 80%, 30%);" >
                                <span class="score-value-stage3 text-white font-bold">2.250</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm"  data-color="background-color: hsl(22.702702702703, 80%, 30%);" >
                                <span class="score-value-stage3 text-white font-bold">0.750</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm"  data-color="background-color: hsl(12.972972972973, 80%, 30%);" >
                                <span class="score-value-stage3 text-white font-bold">0.600</span>
                            </td>
                                                        <td class="text-center score-cell-stage3 rounded-sm"  data-color="background-color: hsl(0, 80%, 30%);" >
                                <span class="score-value-stage3 text-white font-bold">0.400</span>
                            </td>
                                                    </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>
    
    <!-- Stage 4: Weighted Scores -->
    <div id="stage-4" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 4: Weighted Scores</h2>
            <p class="t-body mb-6">The weighted score for an item against a specific enemy is calculated by multiplying its Base Score (from Stage 1) by the enemy's final weight (from Stage 2).</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Weighted Scores vs. Illuminate Enemies</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead>
                        <tr>
                            <th>Item</th>
                                                            <th class="text-center">Voteless (W)</th>
                                                            <th class="text-center">Watcher (W)</th>
                                                            <th class="text-center">Overseer (W)</th>
                                                            <th class="text-center">Elevated Overseer (W)</th>
                                                            <th class="text-center">Lightning Spire (W)</th>
                                                            <th class="text-center">Gazer (W)</th>
                                                            <th class="text-center">Fleshmob (W)</th>
                                                            <th class="text-center">Stingray (W)</th>
                                                            <th class="text-center">Harvester Shield (W)</th>
                                                            <th class="text-center">Harvester Body (W)</th>
                                                            <th class="text-center">Warp Ship (W)</th>
                                                            <th class="text-center">Leviathan (W)</th>
                                                    </tr>
                    </thead>
                    <tbody>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/liberator_carbine.png" class="h-6 w-6 mr-3 object-contain" alt="AR-23A LIBERATOR CARBINE icon">
                                <span class="font-bold">AR-23A LIBERATOR CARBINE</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(116.66649731493, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">7.65</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(35.999954275031, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">2.36</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(39.999898388957, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">2.62</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(47.999939033374, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.15</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(8.3333375671268, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.55</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(60, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(6.6666395703885, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.44</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/talon.png" class="h-6 w-6 mr-3 object-contain" alt="LAS-58 TALON icon">
                                <span class="font-bold">LAS-58 TALON</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(69.999898388957, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">4.59</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(23.999969516687, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.57</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(59.999847583435, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(59.999923791718, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(3.3333350268507, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.22</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(30, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.97</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(46.874952369824, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.08</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(3.3333197851943, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.22</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(6.6666624328732, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.44</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/seeker.png" class="h-6 w-6 mr-3 object-contain" alt="G-50 SEEKER icon">
                                <span class="font-bold">G-50 SEEKER</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(104.99984758344, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">6.89</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(35.999954275031, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">2.36</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(39.999898388957, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">2.62</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(71.999908550061, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">4.72</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(30, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.97</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(1.6666598925971, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.11</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_gatling_barrage.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL GATLING BARRAGE icon">
                                <span class="font-bold">ORBITAL GATLING BARRAGE</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(69.999898388957, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">4.59</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(23.999969516687, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.57</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(59.999847583435, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(47.999939033374, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.15</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(18, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.18</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(10.000005080552, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.66</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(75, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">4.92</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(6.6666395703885, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.44</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(26.666649731493, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.75</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_airburst_strike.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL AIRBURST STRIKE icon">
                                <span class="font-bold">ORBITAL AIRBURST STRIKE</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(93.333197851943, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">6.12</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(11.999984758344, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.79</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(59.999847583435, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(71.999908550061, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">4.72</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(6, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.39</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(10.000005080552, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.66</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(105, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">6.89</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(4.9999796777914, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.33</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/grenade_launcher.png" class="h-6 w-6 mr-3 object-contain" alt="GL-21 GRENADE LAUNCHER icon">
                                <span class="font-bold">GL-21 GRENADE LAUNCHER</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(93.333197851943, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">6.12</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(23.999969516687, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.57</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(79.999796777914, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">5.25</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(23.999969516687, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.57</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(24, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.57</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(13.333340107403, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.87</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(120, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">7.87</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(18.749980947929, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.23</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(4.9999796777914, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.33</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(6.6666624328732, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.44</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/anti_tank_mines.png" class="h-6 w-6 mr-3 object-contain" alt="MD-17 ANTI-TANK MINES icon">
                                <span class="font-bold">MD-17 ANTI-TANK MINES</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(1.6666675134254, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">0.11</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(60, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">3.94</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: hsl(26.666649731493, 80%, 30%);">
                                <span class="score-value-stage4 text-white font-bold">1.75</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/engineering_kit.png" class="h-6 w-6 mr-3 object-contain" alt="ENGINEERING KIT (MEDIUM) icon">
                                <span class="font-bold">ENGINEERING KIT (MEDIUM)</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/experimental_infusion.png" class="h-6 w-6 mr-3 object-contain" alt="EXPERIMENTAL INFUSION icon">
                                <span class="font-bold">EXPERIMENTAL INFUSION</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                        <td class="text-center score-cell-stage4 rounded-sm" data-color="background-color: transparent;">
                                <span class="score-value-stage4 text-white font-bold">0.00</span>
                            </td>
                                                    </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>
    
    <!-- Stage 5: Weighted Averages -->
    <div id="stage-5" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 5: Weighted Averages & Scaling</h2>
            <p class="t-body mb-6">The weighted scores for individual enemies are averaged within their class (Light, Medium, Heavy) to get a general performance score. This score is then modified by item-specific factors.</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Weighted Averages vs. Illuminate Enemies</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead>
                        <tr class="text-center">
                            <th rowspan="2" class="align-middle border-b border-[var(--color-amber)]">Item</th>
                            <th colspan="3" class="border-b border-[var(--color-amber)] text-center">Anti-Light</th>
                            <th colspan="3" class="border-b border-[var(--color-amber)] text-center">Anti-Medium</th>
                            <th colspan="3" class="border-b border-[var(--color-amber)] text-center">Anti-Heavy</th>
                        </tr>
                        <tr class="text-center text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                            <th>Weighted</th><th>Factored</th><th>Scaled</th>
                            <th>Weighted</th><th>Factored</th><th>Scaled</th>
                            <th>Weighted</th><th>Factored</th><th>Scaled</th>
                        </tr>
                    </thead>
                    <tbody>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/liberator_carbine.png" class="h-6 w-6 mr-3 object-contain" alt="AR-23A LIBERATOR CARBINE icon">
                                <span class="font-bold">AR-23A LIBERATOR CARBINE</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">5.01</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(120, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">4.26</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(120, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">4.26</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">1.71</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(40.960714907908, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.45</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(40.960714907908, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.45</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.11</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(2.6200803782199, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.09</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(2.6200803782199, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.09</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/talon.png" class="h-6 w-6 mr-3 object-contain" alt="LAS-58 TALON icon">
                                <span class="font-bold">LAS-58 TALON</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">3.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(78.232725681539, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.78</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(78.232725681539, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.78</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">2.19</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(55.542000537178, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.97</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(55.542000537178, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.97</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.16</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(4.1613136439278, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.15</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(4.1613136439278, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.15</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/seeker.png" class="h-6 w-6 mr-3 object-contain" alt="G-50 SEEKER icon">
                                <span class="font-bold">G-50 SEEKER</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">4.63</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(110.82969471551, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.93</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(110.82969471551, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.93</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">1.55</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(37.205242005732, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.32</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(37.205242005732, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">1.32</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.03</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(0.65502009455498, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.02</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(0.65502009455498, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.02</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_gatling_barrage.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL GATLING BARRAGE icon">
                                <span class="font-bold">ORBITAL GATLING BARRAGE</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">3.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(86.925250757266, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(86.925250757266, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">2.31</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(65.039842472384, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.31</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(65.039842472384, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.31</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.55</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(15.412279802558, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.55</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(15.412279802558, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.55</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_airburst_strike.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL AIRBURST STRIKE icon">
                                <span class="font-bold">ORBITAL AIRBURST STRIKE</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">3.46</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(92.5353177583, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.28</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(92.5353177583, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.28</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">2.77</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(74.08685695097, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.63</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(74.08685695097, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.63</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(2.196243846449, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.08</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(2.196243846449, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.08</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/grenade_launcher.png" class="h-6 w-6 mr-3 object-contain" alt="GL-21 GRENADE LAUNCHER icon">
                                <span class="font-bold">GL-21 GRENADE LAUNCHER</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">3.85</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(97.652195695745, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.46</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(97.652195695745, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">3.46</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">3.06</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(77.701043022318, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.76</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(77.701043022318, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">2.76</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.19</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(4.8548643322802, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.17</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(4.8548643322802, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.17</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/anti_tank_mines.png" class="h-6 w-6 mr-3 object-contain" alt="MD-17 ANTI-TANK MINES icon">
                                <span class="font-bold">MD-17 ANTI-TANK MINES</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.67</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(17.107653413992, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.61</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(17.107653413992, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.61</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.44</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(11.096849068893, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.39</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: hsl(11.096849068893, 80%, 30%);"><span class="score-value-stage5 text-white font-bold">0.39</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/engineering_kit.png" class="h-6 w-6 mr-3 object-contain" alt="ENGINEERING KIT (MEDIUM) icon">
                                <span class="font-bold">ENGINEERING KIT (MEDIUM)</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/experimental_infusion.png" class="h-6 w-6 mr-3 object-contain" alt="EXPERIMENTAL INFUSION icon">
                                <span class="font-bold">EXPERIMENTAL INFUSION</span>
                            </td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage5 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage5 text-white font-bold">0.00</span></td>
                        </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>
    
    <!-- Stage 6: Support & Tactical Metrics -->
    <div id="stage-6" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 6: Support & Tactical Metrics</h2>
            <p class="t-body mb-6">Support metrics (Survival, Team Support, Crowd Control) are direct scores. The Tactical score is calculated by multiplying an item's effectiveness against objectives by the weight of those objectives.</p>
            <h3 class="font-bold text-white mb-4 text-sm uppercase">Example: Support, Objective & Tactical Metrics</h3>
            <div class="table-wrapper">
                <table class="ministry-table w-full">
                    <thead>
                        <tr class="text-center">
                            <th rowspan="2" class="align-middle border-b border-[var(--color-border)]">Item</th>
                            <th colspan="2" class="border-b border-[var(--color-border)] text-center">Survival</th>
                            <th colspan="2" class="border-b border-[var(--color-border)] text-center">Team Support</th>
                            <th colspan="2" class="border-b border-[var(--color-border)] text-center">Crowd Control</th>
                            <th colspan="4" class="border-b border-[var(--color-border)] text-center">Base Objective Scores</th>
                            <th colspan="2" class="border-b border-[var(--color-border)] text-center">Tactical</th>
                        </tr>
                        <tr class="text-center text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                            <th>Base</th><th>Factored</th>
                            <th>Base</th><th>Factored</th>
                            <th>Base</th><th>Factored</th>
                            <th>G. Ship Shield</th><th>G. Ship Body</th><th>Research</th><th>Broadcast</th>
                            <th>Base</th><th>Factored</th>
                        </tr>
                    </thead>
                    <tbody>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/liberator_carbine.png" class="h-6 w-6 mr-3 object-contain" alt="AR-23A LIBERATOR CARBINE icon">
                                <span class="font-bold">AR-23A LIBERATOR CARBINE</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">1.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(24.992343032159, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">0.85</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/talon.png" class="h-6 w-6 mr-3 object-contain" alt="LAS-58 TALON icon">
                                <span class="font-bold">LAS-58 TALON</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">2.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.50</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(13.23124042879, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">0.45</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/seeker.png" class="h-6 w-6 mr-3 object-contain" alt="G-50 SEEKER icon">
                                <span class="font-bold">G-50 SEEKER</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_gatling_barrage.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL GATLING BARRAGE icon">
                                <span class="font-bold">ORBITAL GATLING BARRAGE</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">3.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(88.208269525268, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">3.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">5.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.50</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">3.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.08</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(120, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">4.08</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/orbital_airburst_strike.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL AIRBURST STRIKE icon">
                                <span class="font-bold">ORBITAL AIRBURST STRIKE</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">2.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(55.865237366003, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">1.90</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">1.40</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(39.105666156202, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">1.33</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/grenade_launcher.png" class="h-6 w-6 mr-3 object-contain" alt="GL-21 GRENADE LAUNCHER icon">
                                <span class="font-bold">GL-21 GRENADE LAUNCHER</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">3.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">4.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">5.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">3.50</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(92.618683001531, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">3.15</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/anti_tank_mines.png" class="h-6 w-6 mr-3 object-contain" alt="MD-17 ANTI-TANK MINES icon">
                                <span class="font-bold">MD-17 ANTI-TANK MINES</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">1.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(26.46248085758, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">0.90</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">3.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.75</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: hsl(19.846860643185, 80%, 30%);"><span class="score-value-stage6 text-white font-bold">0.68</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/engineering_kit.png" class="h-6 w-6 mr-3 object-contain" alt="ENGINEERING KIT (MEDIUM) icon">
                                <span class="font-bold">ENGINEERING KIT (MEDIUM)</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                        </tr>
                                                <tr>
                            <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                <img src="../common/icons/experimental_infusion.png" class="h-6 w-6 mr-3 object-contain" alt="EXPERIMENTAL INFUSION icon">
                                <span class="font-bold">EXPERIMENTAL INFUSION</span>
                            </td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>

                            <td class="text-center score-cell-stage6 rounded-sm"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                            <td class="text-center score-cell-stage6 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage6 text-white font-bold">0.00</span></td>
                        </tr>
                                            </tbody>
                </table>
            </div>
        </div>
    </div>
    
     <!-- Stage 7: Final Metrics -->
    <div id="stage-7" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 7: Final Metrics</h2>
            <p class="t-body mb-6">The final step aggregates all the calculated scores. The total metrics for the loadout are determined by summing the final scores from each item.</p>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h3 class="font-bold text-white mb-4 text-sm uppercase">Loadout Totals</h3>
                    <div class="table-wrapper">
                        <table class="ministry-table w-full">
                            <thead>
                                <tr>
                                    <th>Metric</th><th class="text-center">Total Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Anti Light</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">20.79</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Anti Medium</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">13.04</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Anti Heavy</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">1.45</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Survival</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Team Support</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Crowd Control</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">5.80</span></td>
                                </tr>
                                                                <tr>
                                    <td class="font-bold capitalize text-xs">Tactical</td>
                                    <td class="text-center text-lg score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">10.54</span></td>
                                </tr>
                                                            </tbody>
                        </table>
                    </div>
                </div>
                <div>
                    <h3 class="font-bold text-white mb-4 text-sm uppercase">Individual Item Power</h3>
                    <div class="table-wrapper">
                        <table class="ministry-table w-full">
                            <thead>
                                <tr>
                                    <th>Item</th><th class="text-center">Firepower</th><th class="text-center">Support</th><th class="text-center">Total Power</th>
                                </tr>
                            </thead>
                            <tbody>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/liberator_carbine.png" class="h-6 w-6 mr-3 object-contain" alt="AR-23A LIBERATOR CARBINE icon">
                                        <span class="font-bold">AR-23A LIBERATOR CARBINE</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">5.80</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.85</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(26.611939683333, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">6.65</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/talon.png" class="h-6 w-6 mr-3 object-contain" alt="LAS-58 TALON icon">
                                        <span class="font-bold">LAS-58 TALON</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">4.89</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.45</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(21.37297635, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">5.34</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/seeker.png" class="h-6 w-6 mr-3 object-contain" alt="G-50 SEEKER icon">
                                        <span class="font-bold">G-50 SEEKER</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">5.27</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(21.09894565, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">5.27</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/orbital_gatling_barrage.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL GATLING BARRAGE icon">
                                        <span class="font-bold">ORBITAL GATLING BARRAGE</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">5.94</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">7.08</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(52.07567, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">13.02</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/orbital_airburst_strike.png" class="h-6 w-6 mr-3 object-contain" alt="ORBITAL AIRBURST STRIKE icon">
                                        <span class="font-bold">ORBITAL AIRBURST STRIKE</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">5.99</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">3.23</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(36.875152816667, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">9.22</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/grenade_launcher.png" class="h-6 w-6 mr-3 object-contain" alt="GL-21 GRENADE LAUNCHER icon">
                                        <span class="font-bold">GL-21 GRENADE LAUNCHER</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">6.39</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">3.15</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(38.17133685, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">9.54</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/anti_tank_mines.png" class="h-6 w-6 mr-3 object-contain" alt="MD-17 ANTI-TANK MINES icon">
                                        <span class="font-bold">MD-17 ANTI-TANK MINES</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">1.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">1.58</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: hsl(10.3021887, 80%, 30%);"><span class="score-value-stage7 text-white font-bold">2.58</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/engineering_kit.png" class="h-6 w-6 mr-3 object-contain" alt="ENGINEERING KIT (MEDIUM) icon">
                                        <span class="font-bold">ENGINEERING KIT (MEDIUM)</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                </tr>
                                                                <tr>
                                    <td class="flex items-center text-xs border-r border-[var(--color-border)]">
                                        <img src="../common/icons/experimental_infusion.png" class="h-6 w-6 mr-3 object-contain" alt="EXPERIMENTAL INFUSION icon">
                                        <span class="font-bold">EXPERIMENTAL INFUSION</span>
                                    </td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                    <td class="text-center score-cell-stage7 rounded-sm" data-color="background-color: transparent;"><span class="score-value-stage7 text-white font-bold">0.00</span></td>
                                </tr>
                                                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Stage 8: Power Metrics -->
    <div id="stage-8" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 8: Total Power Metrics</h2>
            <p class="t-body mb-6">This stage provides a high-level summary of the loadout's capabilities.</p>
            <div class="table-wrapper">
                <table class="ministry-table w-full max-w-md mx-auto">
                    <thead><tr><th>Metric</th><th class="text-center">Total Score</th></tr></thead>
                    <tbody>
                        <tr><td class="font-bold text-xs">Total Firepower</td><td class="text-center text-xl score-cell-stage8 rounded-sm"><span class="score-value-stage8 text-white font-bold">35.29</span></td></tr>
                        <tr><td class="font-bold text-xs">Total Support</td><td class="text-center text-xl score-cell-stage8 rounded-sm"><span class="score-value-stage8 text-white font-bold">16.34</span></td></tr>
                        <tr class="bg-[var(--color-amber)]/20"><td class="font-black text-[var(--color-amber)] text-xs">Total Power</td><td class="text-center text-2xl score-cell-stage8 rounded-sm"><span class="score-value-stage8 text-[var(--color-amber)] font-black">51.63</span></td></tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <!-- Stage 9: Adjusted Power Metrics -->
    <div id="stage-9" class="fade-view">
        <div class="terminal-card">
            <h2 class="t-subhead mb-4 text-[var(--color-amber)]">Stage 9: Adjusted Power Metrics (Penalties)</h2>
            <p class="t-body mb-6">The final adjustment penalizes the Total Firepower score if the loadout fails to meet minimum effectiveness thresholds against Light, Medium, or Heavy enemies.</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                    <h3 class="font-bold text-white mb-4 text-sm uppercase">Penalty Calculation</h3>
                    <div class="table-wrapper">
                        <table class="ministry-table w-full">
                            <thead><tr><th>Metric</th><th class="text-center">Score</th><th class="text-center">Threshold (Min/Max)</th><th class="text-center">Penalty Modifier</th></tr></thead>
                            <tbody>
                                <tr><td class="font-bold text-xs">Anti-Light</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">20.79</span></td><td class="text-center text-[var(--color-text-secondary)]">10 / 17</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">1.00</span></td></tr>
                                <tr><td class="font-bold text-xs">Anti-Medium</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">13.04</span></td><td class="text-center text-[var(--color-text-secondary)]">8 / 15</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">0.86</span></td></tr>
                                <tr><td class="font-bold text-xs">Anti-Heavy</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">1.45</span></td><td class="text-center text-[var(--color-text-secondary)]">3 / 7</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">0.50</span></td></tr>
                                <tr class="bg-[var(--color-amber)]/10"><td class="font-black text-[var(--color-amber)] text-xs">Average Penalty Modifier</td><td colspan="3" class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-[var(--color-amber)] font-black">0.79</span></td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                <div>
                    <h3 class="font-bold text-white mb-4 text-sm uppercase">Final Adjusted Power</h3>
                    <div class="table-wrapper">
                     <table class="ministry-table w-full">
                        <thead><tr><th>Metric</th><th class="text-center">Final Score</th></tr></thead>
                        <tbody>
                            <tr><td class="font-bold text-xs">Total Firepower (Penalty Modified)</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">27.76 <span class="text-[var(--color-red)] text-xs ml-1">(-7.53)</span></span></td></tr>
                            <tr><td class="font-bold text-xs">Total Support (Not Modified)</td><td class="text-center score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-white font-bold">16.34</span></td></tr>
                            <tr class="bg-[var(--color-amber)]/20"><td class="font-black text-[var(--color-amber)] text-xs">Total Power (Penalty Modified)</td><td class="text-center text-2xl score-cell-stage9 rounded-sm"><span class="score-value-stage9 text-[var(--color-amber)] font-black">44.10 <span class="text-[var(--color-red)] text-base ml-1">(-7.53)</span></span></td></tr>
                        </tbody>
                    </table>
                    </div>
                </div>
            </div>
        </div>
    </div>

</div>

<script>
    document.addEventListener('DOMContentLoaded', () => {
        const sliderContainer = document.getElementById('stage-slider');
        const sliderOptions = sliderContainer.querySelectorAll('.slider-option');
        const highlight = sliderContainer.querySelector('.slider-highlight');
        
        // Use standard class for views
        const stageContents = document.querySelectorAll('.fade-view');
        let animationInterval;

        function moveHighlight(target) {
            if (!target || !sliderContainer || !highlight) return;
            // Calculate relative position within the container, accounting for potential scroll
            const offsetLeft = target.offsetLeft; 
            const width = target.offsetWidth;
            
            highlight.style.width = `${width}px`;
            highlight.style.transform = `translateX(${offsetLeft}px)`;
            
            sliderOptions.forEach(o => o.classList.toggle('active', o === target));
        }

        // Initialize Slider
        const initialActive = sliderContainer.querySelector('.slider-option.active');
        if (initialActive) {
            // Use setTimeout to ensure layout is computed
            setTimeout(() => moveHighlight(initialActive), 50);
        }

        function runAnimation(stageId) {
            clearInterval(animationInterval);
            
            function animate() {
                let scoreCells, scoreValues;
                const container = document.getElementById(stageId);
                if(!container) return;

                // Select based on class patterns used in PHP loops
                let cellClass = '.score-cell'; // Default
                let valueClass = '.score-value'; // Default

                if (stageId !== 'stage-1') {
                    // Extract number from ID 'stage-X'
                    const num = stageId.split('-')[1];
                    cellClass = `.score-cell-stage${num}`;
                    valueClass = `.score-value-stage${num}`;
                }

                scoreCells = container.querySelectorAll(cellClass); 
                scoreValues = container.querySelectorAll(valueClass);

                if (!scoreValues.length) return;

                // Reset state
                scoreValues.forEach(span => { 
                    span.classList.remove('animate'); 
                    span.style.opacity = '0'; // Explicit reset
                });
                scoreCells.forEach(cell => { 
                    cell.style.backgroundColor = 'transparent'; 
                });
                
                requestAnimationFrame(() => {
                    scoreValues.forEach((span, index) => {
                        setTimeout(() => {
                            const cell = span.parentElement;
                            if(cell.dataset.color){
                                cell.setAttribute('style', cell.dataset.color);
                            }
                            if (stageId === 'stage-1') {
                                    const score = parseInt(span.textContent);
                                let color = 'transparent';
                                switch(score) {
                                    case 1: color = 'rgba(132, 204, 22, 0.3)'; break;
                                    case 2: color = 'rgba(22, 163, 74, 0.3)'; break;
                                    case 3: color = 'rgba(234, 179, 8, 0.3)'; break;
                                    case 4: color = 'rgba(249, 115, 22, 0.3)'; break;
                                    case 5: color = 'rgba(220, 38, 38, 0.3)'; break;
                                }
                                cell.style.backgroundColor = color;
                            }
                            // Trigger opacity fade in via class and inline fallback
                            span.classList.add('animate');
                            span.style.opacity = '1'; 
                        }, index * 20);
                    });
                });
            }
            
            animate();
            animationInterval = setInterval(animate, 5000);
        }

        sliderOptions.forEach(option => {
            option.addEventListener('click', () => {
                moveHighlight(option);
                const targetId = option.dataset.target;
                
                stageContents.forEach(content => {
                    if (content.id === targetId) {
                        content.classList.add('active');
                        // Force reflow
                        void content.offsetWidth; 
                        content.style.opacity = 1;
                        content.style.display = 'block';

                    } else {
                        content.classList.remove('active');
                        content.style.opacity = 0;
                        
                        setTimeout(() => {
                            if(!content.classList.contains('active')) {
                                content.style.display = 'none';
                            }
                        }, 300); // 300ms matches CSS transition
                    }
                });
                
                runAnimation(targetId);
            });
        });

        // Initial setup
        stageContents.forEach(c => {
            if(!c.classList.contains('active')) c.style.display = 'none';
        });

        const activeStage = document.querySelector('.fade-view.active');
        if(activeStage) runAnimation(activeStage.id);
        
        // Handle window resize to adjust slider highlight
        window.addEventListener('resize', () => {
            const active = sliderContainer.querySelector('.slider-option.active');
            if(active) moveHighlight(active);
        });
    });
</script>
        <!-- Performance Metrics & Conditional Effects -->
        <section class="mt-12 space-y-12">
             <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                <!-- Performance Metrics — Tabbed -->
                <div class="terminal-card">
                    <h2 class="text-lg font-black uppercase tracking-widest text-white mb-4 border-b border-[var(--color-border)] pb-2">Performance Metrics</h2>
                    <div class="flex justify-center mb-6">
                        <div class="slider-container overflow-x-auto max-w-full relative flex items-center" id="metric-slider">
                            <div class="slider-highlight"></div>
                            <div class="slider-option active" data-tab="firepower">Firepower</div>
                            <div class="slider-option" data-tab="survival">Survival</div>
                            <div class="slider-option" data-tab="support">Utility</div>
                            <div class="slider-option" data-tab="cc">Crowd Control</div>
                            <div class="slider-option" data-tab="tactical">Tactical</div>
                        </div>
                    </div>
                    <div id="metric-panels">
                        <div class="metric-content active" data-panel="firepower">
                            <p class="mb-4 text-xs text-[var(--color-text-secondary)]">Measures effectiveness against different enemy classes (Anti-Light, Anti-Medium, Anti-Heavy).</p>
                            <table class="w-full text-xs"><thead class="text-left text-[var(--color-amber)] border-b border-[var(--color-border)]"><tr><th class="p-2">Rating</th><th class="p-2">Definition</th></tr></thead><tbody>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-gray-500">0</span></td><td class="p-2 text-[var(--color-text-secondary)]">Negligible damage. You would never use this against the intended target.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-lime-400">1</span></td><td class="p-2 text-[var(--color-text-secondary)]">Very minimal damage. Takes over 1min to kill. Usable only if desperate.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-green-400">2</span></td><td class="p-2 text-[var(--color-text-secondary)]">Occasionally useful. Small contribution but nowhere near primary method.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-yellow-400">3</span></td><td class="p-2 text-[var(--color-text-secondary)]">Decent damage. Serviceable secondary option. Should be paired with another option.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-orange-400">4</span></td><td class="p-2 text-[var(--color-text-secondary)]">Very strong damage and usability. Strong primary option.</td></tr>
                                <tr><td class="p-2 font-bold"><span class="text-red-400">5</span></td><td class="p-2 text-[var(--color-text-secondary)]">Instakills/1-2 shot kills. Exceptional performance with minimal downsides.</td></tr>
                            </tbody></table>
                        </div>
                        <div class="metric-content" data-panel="cc">
                            <p class="mb-4 text-xs text-[var(--color-text-secondary)]">Evaluates the ability to slow, stun, or incapacitate groups.</p>
                            <table class="w-full text-xs"><thead class="text-left text-[var(--color-amber)] border-b border-[var(--color-border)]"><tr><th class="p-2">Rating</th><th class="p-2">Definition</th></tr></thead><tbody>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-gray-500">0</span></td><td class="p-2 text-[var(--color-text-secondary)]">Zero CC output. No stun, slow, fear, flinch, or knockdown.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-lime-400">1</span></td><td class="p-2 text-[var(--color-text-secondary)]">Incidental CC. Light stagger on impact, minor flinch on headshots.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-green-400">2</span></td><td class="p-2 text-[var(--color-text-secondary)]">Moderate CC. Reliable stun/slow on mediums, occasional knockdown on lights.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-yellow-400">3</span></td><td class="p-2 text-[var(--color-text-secondary)]">Good CC. Area denial, reliable stuns on heavies, effective crowd management.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-orange-400">4</span></td><td class="p-2 text-[var(--color-text-secondary)]">Strong CC. Consistent area lockdown, fear/ragdoll effects on most targets.</td></tr>
                                <tr><td class="p-2 font-bold"><span class="text-red-400">5</span></td><td class="p-2 text-[var(--color-text-secondary)]">Exceptional CC. Complete area denial, incapacitates all enemy classes reliably.</td></tr>
                            </tbody></table>
                        </div>
                        <div class="metric-content" data-panel="survival">
                            <p class="mb-4 text-xs text-[var(--color-text-secondary)]">Represents contribution to personal survivability (armour, shields, self-healing).</p>
                            <table class="w-full text-xs"><thead class="text-left text-[var(--color-amber)] border-b border-[var(--color-border)]"><tr><th class="p-2">Rating</th><th class="p-2">Definition</th></tr></thead><tbody>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-gray-500">0</span></td><td class="p-2 text-[var(--color-text-secondary)]">Offers no direct personal survival advantage.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-lime-400">1</span></td><td class="p-2 text-[var(--color-text-secondary)]">Minor survivability. Slight damage reduction or minor self-sustain.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-green-400">2</span></td><td class="p-2 text-[var(--color-text-secondary)]">Noticeable. Provides shields, smoke cover, or moderate damage mitigation.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-yellow-400">3</span></td><td class="p-2 text-[var(--color-text-secondary)]">Good. Reliable personal shield, strong armour passives, or consistent healing.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-orange-400">4</span></td><td class="p-2 text-[var(--color-text-secondary)]">Strong. Near-invulnerability in specific scenarios, excellent self-sustain.</td></tr>
                                <tr><td class="p-2 font-bold"><span class="text-red-400">5</span></td><td class="p-2 text-[var(--color-text-secondary)]">Exceptional. Virtually unkillable with proper play, complete damage immunity windows.</td></tr>
                            </tbody></table>
                        </div>
                        <div class="metric-content" data-panel="tactical">
                            <p class="mb-4 text-xs text-[var(--color-text-secondary)]">Measures the ability to destroy spawners, objectives, and side targets efficiently.</p>
                            <table class="w-full text-xs"><thead class="text-left text-[var(--color-amber)] border-b border-[var(--color-border)]"><tr><th class="p-2">Rating</th><th class="p-2">Definition</th></tr></thead><tbody>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-gray-500">0</span></td><td class="p-2 text-[var(--color-text-secondary)]">Cannot meaningfully interact with objectives or spawners.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-lime-400">1</span></td><td class="p-2 text-[var(--color-text-secondary)]">Minimal. Can damage objectives given time but impractical as primary method.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-green-400">2</span></td><td class="p-2 text-[var(--color-text-secondary)]">Some capability. Can handle smaller side objectives or weaker spawners.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-yellow-400">3</span></td><td class="p-2 text-[var(--color-text-secondary)]">Decent. Reliable against most objectives with moderate effort.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-orange-400">4</span></td><td class="p-2 text-[var(--color-text-secondary)]">Strong. Quickly destroys most spawners and objectives. Versatile tactical tool.</td></tr>
                                <tr><td class="p-2 font-bold"><span class="text-red-400">5</span></td><td class="p-2 text-[var(--color-text-secondary)]">Unlimited spawner destruction potential, can destroy every side objective unimpeded.</td></tr>
                            </tbody></table>
                        </div>
                        <div class="metric-content" data-panel="support">
                            <p class="mb-4 text-xs text-[var(--color-text-secondary)]">Measures direct assistance to teammates (ammo, healing, fire support).</p>
                            <table class="w-full text-xs"><thead class="text-left text-[var(--color-amber)] border-b border-[var(--color-border)]"><tr><th class="p-2">Rating</th><th class="p-2">Definition</th></tr></thead><tbody>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-gray-500">0</span></td><td class="p-2 text-[var(--color-text-secondary)]">Offers no direct team support whatsoever.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-lime-400">1</span></td><td class="p-2 text-[var(--color-text-secondary)]">Minor smoke cover, stuns for assisting teammates.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-green-400">2</span></td><td class="p-2 text-[var(--color-text-secondary)]">Reasonable support. Some shareables, mech support, ongoing barrage support.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-yellow-400">3</span></td><td class="p-2 text-[var(--color-text-secondary)]">Moderate support with shareables, mech support, some team shielding.</td></tr>
                                <tr class="border-b border-[var(--color-border)]/50"><td class="p-2 font-bold"><span class="text-orange-400">4</span></td><td class="p-2 text-[var(--color-text-secondary)]">Strong support: shareables, barrage, team shielding, medical, transportation.</td></tr>
                                <tr><td class="p-2 font-bold"><span class="text-red-400">5</span></td><td class="p-2 text-[var(--color-text-secondary)]">Exceptional: full shareables, mech, barrage, shields, medical, transport.</td></tr>
                            </tbody></table>
                        </div>
                    </div>
                </div>

                <!-- Conditional Effects — 3-column tiles -->
                <div class="terminal-card">
                    <h2 class="text-lg font-black uppercase tracking-widest text-white mb-2 border-b border-[var(--color-border)] pb-2">Conditional Effects</h2>
                    <p class="text-xs text-[var(--color-text-secondary)] leading-relaxed mb-4">Conditional effects are special conditions or item combinations whose impact cannot be captured by the flat numbers in an item's base field-stat scores alone. They apply extra modifiers on top of the base scores when their trigger conditions are met.</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/acclimated.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Acclimated</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.5</span> loadout Survival per elemental type (Fire, Gas, Arc) present in the loadout.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/advanced_filtration.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Advanced Filtration</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.5</span> loadout Survival per Gas-based item equipped.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/concussive_padding.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Concussive Padding, Grenadier</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Grants +2 grenade capacity, triggering the Demolitions Expert condition. Grenade metrics are scaled by the capacity bonus <span style="color:var(--color-amber)">(mags + 2) / mags</span>. With 4 base grenades this is <span style="color:var(--color-amber)">x1.50</span>; carrying fewer grenades yields a higher multiplier.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/adreno_defibrillator.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Adreno-Defibrillator</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.3</span> loadout Survival per Arc item equipped.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><i class="fas fa-hammer text-[var(--color-amber)] w-6 text-center text-sm"></i><span class="font-bold text-sm uppercase text-white">Barbarian</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">When the CQC-20 Breaching Hammer is paired with a LIFT-182 Warp Pack, all Breaching Hammer metrics are multiplied by <span style="color:var(--color-amber)">x1.25</span>.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/supply_pack.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">B-1 Supply Pack</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Normalises ammo economy for primaries, secondaries, grenades, and non-disposable support weapons. Metrics are multiplied by <span style="color:var(--color-amber)">1 / ammo economy</span>, effectively removing ammo economy penalties.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/desert_stormer.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Desert Stormer</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.4</span> loadout Survival per elemental type (Fire, Gas, Arc) present in the loadout.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/electrical_conduit.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Electrical Conduit</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.5</span> loadout Survival per Arc-based item equipped.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/engineering_kit.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Engineering Kit</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Grants +2 grenade capacity, triggering the Demolitions Expert condition. Grenade metrics are scaled by the capacity bonus <span style="color:var(--color-amber)">(mags + 2) / mags</span>. With 4 base grenades this is <span style="color:var(--color-amber)">x1.50</span>; carrying fewer grenades yields a higher multiplier.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/gunslinger.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Gunslinger</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">All metrics <span style="color:var(--color-amber)">x1.15</span> for non-melee secondary weapons. Represents improved draw speed, reload, and recoil control.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/inflammable.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Inflammable</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.5</span> loadout Survival per Fire-based item equipped.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/integrated_explosives.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Integrated Explosives</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Grants +2 grenade capacity, triggering the Demolitions Expert condition. Grenade metrics are scaled by the capacity bonus <span style="color:var(--color-amber)">(mags + 2) / mags</span>. With 4 base grenades this is <span style="color:var(--color-amber)">x1.50</span>; carrying fewer grenades yields a higher multiplier.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><i class="fas fa-hand-paper text-[var(--color-amber)] w-6 text-center text-sm"></i><span class="font-bold text-sm uppercase text-white">One-Handed Expertise</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">All metrics <span style="color:var(--color-amber)">x1.20</span> for one-handed primary weapons when a shield backpack (SH-51 or SH-20) is in the loadout.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/peak_physique.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Peak Physique</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Normalises handling for weapons with handling &lt; 1.0 (metrics x <span style="color:var(--color-amber)">1/handling</span>). Pure melee weapons get <span style="color:var(--color-amber)">x1.40</span>; bayonet weapons get <span style="color:var(--color-amber)">x1.20</span> vs Light and Medium.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/reinforced_epaulettes.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Reinforced Epaulettes</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+30%</span> reload speed for primaries (improves metrics via reload modifier). Pure melee weapons get <span style="color:var(--color-amber)">x1.20</span>; bayonet weapons get <span style="color:var(--color-amber)">x1.10</span> vs Light and Medium.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/rock_solid.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Rock Solid</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Pure melee weapons receive <span style="color:var(--color-amber)">x1.40</span> to all metrics. Bayonet weapons receive <span style="color:var(--color-amber)">x1.20</span> against Light and Medium targets.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/fortified.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Fortified</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Pure melee weapons receive <span style="color:var(--color-amber)">x1.40</span> to all metrics. Bayonet weapons receive <span style="color:var(--color-amber)">x1.20</span> against Light and Medium targets.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><i class="fas fa-chess-rook text-[var(--color-amber)] w-6 text-center text-sm"></i><span class="font-bold text-sm uppercase text-white">Shielded Turrets</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">All metrics for sentries and emplacements multiplied by <span style="color:var(--color-amber)">(1 + 0.25 &times; shield count)</span>. Requires FX-12 Shield Relay or G/SH-39 Shield. Scales with multiple shields.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/siege_ready.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Siege Ready</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+30%</span> reload speed for primaries and ammo economy normalisation for primaries, secondaries, and non-backpack support weapons. Ammo economy modifier = <span style="color:var(--color-amber)">1 / ((1 + ammo economy) / 2)</span>.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><i class="fas fa-shield-alt text-[var(--color-amber)] w-6 text-center text-sm"></i><span class="font-bold text-sm uppercase text-white">Splash Guard</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed"><span style="color:var(--color-amber)">+0.20</span> loadout Survival when G/SH-39 Shield is equipped alongside any explosive primary, secondary, or support weapon.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><svg width="20" height="20" viewBox="0 0 100 100" class="shrink-0"><defs><clipPath id="clip-tr"><polygon points="0,0 100,0 100,100"/></clipPath><clipPath id="clip-bl"><polygon points="0,0 0,100 100,100"/></clipPath></defs><image href="../common/icons/double_edge_sickle.png" x="0" y="0" width="100" height="100" clip-path="url(#clip-tr)"/><image href="../common/icons/inflammable.png" x="0" y="0" width="100" height="100" clip-path="url(#clip-bl)"/></svg><span class="font-bold text-sm uppercase text-white">Supercharged Double-Edge</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">When the LAS-17 Double-Edge Sickle is paired with Inflammable armour, every metric of the Double-Edge Sickle specifically is multiplied by <span style="color:var(--color-amber)">x1.50</span>.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><i class="fas fa-running text-[var(--color-amber)] w-6 text-center text-sm"></i><span class="font-bold text-sm uppercase text-white">Tactical Mobility</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Total Tactical score <span style="color:var(--color-amber)">x1.20</span> when a mobility backpack (Jump Pack, Hover Pack, or Warp Pack) is equipped.</p></div>
                         <div class="bg-black/50 p-3 rounded border border-[var(--color-border)] hover:border-[var(--color-amber)]/30 transition-colors"><div class="flex items-center gap-2 mb-2"><img src="../common/icons/unflinching.png" class="h-6 w-6"><span class="font-bold text-sm uppercase text-white">Unflinching</span></div><p class="text-xs text-[var(--color-text-secondary)] leading-relaxed">Firepower multiplier for non-backpack support weapons. <span style="color:var(--color-amber)">x1.05</span> vs Bugs, <span style="color:var(--color-amber)">x1.08</span> vs Squids, <span style="color:var(--color-amber)">x1.10</span> vs Bots. Bots and Squids field more ranged enemies that can cause flinching, so the anti-flinch benefit is worth more against those factions than against Bugs.</p></div>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <script>
        document.addEventListener('DOMContentLoaded', () => {
            // Performance metrics — block slider switcher
            const slider = document.getElementById('metric-slider');
            if (!slider) return;
            const options = slider.querySelectorAll('.slider-option');
            const highlight = slider.querySelector('.slider-highlight');
            const panels = document.querySelectorAll('#metric-panels .metric-content');

            function moveHighlight(target) {
                if (!target || !highlight) return;
                highlight.style.width = target.offsetWidth + 'px';
                highlight.style.transform = 'translateX(' + target.offsetLeft + 'px)';
                options.forEach(o => o.classList.toggle('active', o === target));
            }

            function switchTab(target) {
                moveHighlight(target);
                const tab = target.dataset.tab;
                panels.forEach(p => p.classList.toggle('active', p.dataset.panel === tab));
            }

            options.forEach(opt => {
                opt.addEventListener('click', () => switchTab(opt));
            });

            // Init highlight position
            const initial = slider.querySelector('.slider-option.active');
            if (initial) setTimeout(() => moveHighlight(initial), 50);
        });
    </script>

</body>
</html>
