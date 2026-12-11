// whack_a_terminid.jsx
// "Whack-a-Mole" style game with 2x4 layout, blood splats, Craig Lee Thomas cameos,
// Hellbomb hazard, full audio suite, and full-viewport scaling.

const WhackATerminid = () => {
    const { useState, useEffect, useRef } = React;

    // --- CONFIG ---
    const GRID_SIZE = 8;
    const GAME_DURATION = 30;
    const CRAIG_CHANCE = 0.12;
    const HELLBOMB_CHANCE = 0.06;
    const HELLBOMB_COUNTDOWN = 5;
    const HELLBOMB_LINGER = 4;

    const MODES = {
        easy:   { label: 'Easy',   icon: 'fa-baby',  startRate: 1500, decay: 1.0,  minRate: 1500, color: 'text-green-400', btnColor: 'border-green-500/50 hover:bg-green-500/20' },
        medium: { label: 'Medium', icon: 'fa-user',  startRate: 1000, decay: 0.98, minRate: 400,  color: 'text-amber-400', btnColor: 'border-amber-500/50 hover:bg-amber-500/20' },
        hard:   { label: 'Hard',   icon: 'fa-skull', startRate: 700,  decay: 0.95, minRate: 300,  color: 'text-red-500',   btnColor: 'border-red-500/50 hover:bg-red-500/20' }
    };

    // --- ASSETS ---
    const ASSETS = {
        bg: './whack_a_terminid/main.webp',
        snow: './whack_a_terminid/snow_overlay.png',
        logo: './whack_a_terminid/logo.webp',
        spade: './whack_a_terminid/spade.png',
        bugHole: './whack_a_terminid/bug_hole_sheet.webp',
        blood: './whack_a_terminid/blood.webp',
        craig: './whack_a_terminid/craig_lee_thomas.webp',
        craigOFace: './whack_a_terminid/craig_lee_thomas_but_o_face.webp',
        hellbomb: './whack_a_terminid/hellbomb.webp',
        boomVideo: './whack_a_terminid/audio/boom.webm'
    };

    const BUG_TYPES = ['scavenger.png', 'stalker.png', 'bile_spewer.png'];

    // --- AUDIO ---
    const audioRefs = useRef(null);
    const musicRef = useRef(null);

    useEffect(() => {
        if (typeof Howl === 'undefined') return;
        const splats = [];
        for (let i = 1; i <= 11; i++) splats.push(new Howl({ src: [`./whack_a_terminid/audio/splat${i}.ogg`], volume: 0.5 }));
        const misses = [];
        for (let i = 1; i <= 3; i++) misses.push(new Howl({ src: [`./whack_a_terminid/audio/miss${i}.ogg`], volume: 0.4 }));
        audioRefs.current = {
            splats, misses,
            buzz: new Howl({ src: ['./whack_a_terminid/audio/buzz.ogg'], volume: 0.6 }),
            start: new Howl({ src: ['./stratagem_hero_audio/round_start_coin.mp3'] }),
            gameover: new Howl({ src: ['./stratagem_hero_audio/game_over.mp3'] })
        };
        musicRef.current = new Howl({ src: ['./whack_a_terminid/audio/dive_loop.ogg'], volume: 0.25, loop: true });
    }, []);

    const playRandomSplat = () => { const s = audioRefs.current?.splats; if (s?.length) s[Math.floor(Math.random() * s.length)].play(); };
    const playRandomMiss = () => { const s = audioRefs.current?.misses; if (s?.length) s[Math.floor(Math.random() * s.length)].play(); };
    const playSound = (type) => { audioRefs.current?.[type]?.play(); };

    // --- STATE ---
    const [gameState, setGameState] = useState('menu');
    const [difficulty, setDifficulty] = useState('medium');
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
    const [highScore, setHighScore] = useState(0);
    const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
    const [isStriking, setIsStriking] = useState(false);
    const [floatingTexts, setFloatingTexts] = useState([]);
    const [bloodSplats, setBloodSplats] = useState([]);
    const [explosionActive, setExplosionActive] = useState(false);
    const [bombCountdown, setBombCountdown] = useState(null);

    const [grid, setGrid] = useState(Array.from({ length: GRID_SIZE }, (_, i) => ({
        id: i, active: false, isHit: false, bugImage: null, type: 'bug', craigHit: false
    })));

    const timerRef = useRef(null);
    const spawnerRef = useRef(null);
    const activeMolesRef = useRef([]);
    const gameContainerRef = useRef(null);
    const textIdCounter = useRef(0);
    const splatIdCounter = useRef(0);
    const bombTimerRef = useRef(null);
    const scoreRef = useRef(0);
    const boomVideoRef = useRef(null);
    const gameStateRef = useRef('menu');

    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

    // --- MOUSE ---
    const handleMouseMove = (e) => {
        if (!gameContainerRef.current) return;
        const rect = gameContainerRef.current.getBoundingClientRect();
        setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    const handleMouseDown = () => {
        setIsStriking(true);
        setTimeout(() => setIsStriking(false), 150);
    };

    // --- HELPERS ---
    const spawnFloatingText = (x, y, text, color = 'text-amber-400') => {
        const id = textIdCounter.current++;
        setFloatingTexts(prev => [...prev, { id, x, y, text, color }]);
        setTimeout(() => setFloatingTexts(prev => prev.filter(ft => ft.id !== id)), 800);
    };

    const spawnBloodSplat = (x, y) => {
        const id = splatIdCounter.current++;
        const rotation = Math.random() * 360;
        const size = 60 + Math.random() * 40;
        setBloodSplats(prev => [...prev, { id, x, y, rotation, size }]);
        setTimeout(() => setBloodSplats(prev => prev.filter(s => s.id !== id)), 2000);
    };

    // --- GAME LOGIC ---
    const startGame = (selectedMode) => {
        const modeKey = selectedMode || difficulty;
        setDifficulty(modeKey);
        const modeConfig = MODES[modeKey];

        setScore(0); scoreRef.current = 0;
        setTimeLeft(GAME_DURATION);
        setGameState('playing');
        setGrid(Array.from({ length: GRID_SIZE }, (_, i) => ({ id: i, active: false, isHit: false, bugImage: null, type: 'bug', craigHit: false })));
        setFloatingTexts([]); setBloodSplats([]);
        setExplosionActive(false); setBombCountdown(null);
        if (bombTimerRef.current) clearInterval(bombTimerRef.current);

        playSound('start');
        musicRef.current?.play();

        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) { endGame(); return 0; }
                return prev - 1;
            });
        }, 1000);

        spawnLoop(modeConfig.startRate, modeConfig);
    };

    const spawnLoop = (currentRate, modeConfig) => {
        if (spawnerRef.current) clearTimeout(spawnerRef.current);

        const randomIdx = Math.floor(Math.random() * GRID_SIZE);
        const roll = Math.random();

        if (roll < HELLBOMB_CHANCE) activateHole(randomIdx, 'hellbomb');
        else if (roll < HELLBOMB_CHANCE + CRAIG_CHANCE) activateHole(randomIdx, 'craig');
        else activateHole(randomIdx, 'bug');

        const nextRate = Math.max(modeConfig.minRate, currentRate * modeConfig.decay);
        spawnerRef.current = setTimeout(() => {
            if (gameStateRef.current === 'playing') spawnLoop(nextRate, modeConfig);
        }, nextRate);
    };

    const activateHole = (index, type) => {
        setGrid(prev => {
            const newGrid = [...prev];
            if (newGrid[index].active) return newGrid;

            let bugImage = null;
            if (type === 'bug') bugImage = `../common/icons/${BUG_TYPES[Math.floor(Math.random() * BUG_TYPES.length)]}`;
            else if (type === 'craig') bugImage = ASSETS.craig;
            else if (type === 'hellbomb') bugImage = ASSETS.hellbomb;

            newGrid[index] = { ...newGrid[index], active: true, isHit: false, bugImage, type, craigHit: false };

            const lingerTime = type === 'hellbomb' ? HELLBOMB_LINGER * 1000 : 1500;
            const tid = setTimeout(() => deactivateHole(index), lingerTime);
            activeMolesRef.current.push(tid);
            return newGrid;
        });
    };

    const deactivateHole = (index) => {
        setGrid(prev => {
            const newGrid = [...prev];
            if (!newGrid[index].isHit) {
                newGrid[index] = { ...newGrid[index], active: false, isHit: false, type: 'bug', craigHit: false };
            }
            return newGrid;
        });
    };

    const handleHit = (index, e) => {
        if (gameState !== 'playing') return;
        const rect = gameContainerRef.current?.getBoundingClientRect();
        const clickX = e ? e.clientX - rect.left : cursorPos.x;
        const clickY = e ? e.clientY - rect.top : cursorPos.y;

        setGrid(prev => {
            const newGrid = [...prev];
            const hole = newGrid[index];

            if (!hole.active || hole.isHit) {
                playRandomMiss();
                return newGrid;
            }

            if (hole.type === 'bug') {
                playRandomSplat();
                setScore(s => s + 10);
                spawnFloatingText(clickX, clickY, '+10', 'text-amber-400');
                spawnBloodSplat(clickX, clickY);
                return newGrid.map((h, i) => i === index ? { ...h, isHit: true } : h);
            }

            if (hole.type === 'craig') {
                playSound('buzz');
                setScore(s => Math.max(0, s - 20));
                spawnFloatingText(clickX, clickY, '-20', 'text-red-500');
                return newGrid.map((h, i) => i === index ? { ...h, craigHit: true, bugImage: ASSETS.craigOFace } : h);
            }

            if (hole.type === 'hellbomb') {
                triggerHellbombExplosion();
                return newGrid.map((h, i) => i === index ? { ...h, isHit: true } : h);
            }

            return newGrid;
        });

        setTimeout(() => {
            setGrid(prev => {
                const newGrid = [...prev];
                newGrid[index] = { ...newGrid[index], active: false, isHit: false, type: 'bug', craigHit: false };
                return newGrid;
            });
        }, 1000);
    };

    const handleBackgroundClick = (e) => {
        if (gameState === 'playing') playRandomMiss();
        handleMouseDown();
    };

    const triggerHellbombExplosion = () => {
        let count = HELLBOMB_COUNTDOWN;
        setBombCountdown({ secondsLeft: count });
        bombTimerRef.current = setInterval(() => {
            count--;
            if (count <= 0) {
                clearInterval(bombTimerRef.current);
                setBombCountdown(null);
                setExplosionActive(true);
                if (boomVideoRef.current) { boomVideoRef.current.currentTime = 0; boomVideoRef.current.play().catch(() => {}); }
                setTimeout(() => endGame(), 2000);
            } else {
                setBombCountdown({ secondsLeft: count });
            }
        }, 1000);
    };

    const endGame = () => {
        setGameState('gameover');
        playSound('gameover');
        musicRef.current?.stop();
        clearInterval(timerRef.current);
        clearTimeout(spawnerRef.current);
        clearInterval(bombTimerRef.current);
        activeMolesRef.current.forEach(clearTimeout);
        activeMolesRef.current = [];
        setBombCountdown(null);
        setHighScore(prev => Math.max(prev, scoreRef.current));
    };

    useEffect(() => {
        return () => {
            clearInterval(timerRef.current);
            clearTimeout(spawnerRef.current);
            clearInterval(bombTimerRef.current);
            activeMolesRef.current.forEach(clearTimeout);
            musicRef.current?.stop();
        };
    }, []);

    return (
        <div className="w-full flex flex-col items-center justify-center" style={{ height: 'calc(100vh - 120px)' }}>
            <p className="text-gray-500 text-xs italic mb-3 tracking-wide">silly remake of the official game i made. Enjoy!</p>
            <style>{`
                @keyframes flyOff { 0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; } 20% { transform: translateY(-80px) rotate(180deg) scale(1.1); opacity: 1; } 100% { transform: translateY(400px) rotate(720deg) scale(0); opacity: 0; } }
                @keyframes floatUp { 0% { transform: translateY(0) scale(1); opacity: 1; } 100% { transform: translateY(-50px) scale(1.2); opacity: 0; } }
                @keyframes splatFade { 0% { transform: translate(-50%,-50%) scale(0.2); opacity: 0; } 15% { transform: translate(-50%,-50%) scale(1.1); opacity: 0.95; } 30% { transform: translate(-50%,-50%) scale(1); opacity: 0.85; } 100% { transform: translate(-50%,-50%) scale(1.05); opacity: 0; } }
                @keyframes craigBounce { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-8px) scale(1.05); } }
                @keyframes bombPulse { 0%,100% { transform: scale(1); filter: brightness(1); } 50% { transform: scale(1.08); filter: brightness(1.5); } }
                @keyframes screenFlash { 0% { opacity: 0; } 10% { opacity: 1; background: white; } 30% { background: #ff4400; } 100% { opacity: 1; background: black; } }
                @keyframes countdownPulse { 0% { transform: scale(1); } 50% { transform: scale(1.4); } 100% { transform: scale(1); } }
            `}</style>

            <div
                ref={gameContainerRef}
                className="relative w-full h-full max-w-[1400px] overflow-hidden cursor-none select-none shadow-2xl border-2 border-gray-800 bg-black"
                style={{ aspectRatio: '16/9', maxHeight: '100%' }}
                onMouseMove={handleMouseMove}
                onMouseDown={handleBackgroundClick}
            >
                {/* Background */}
                <div className="absolute inset-0 bg-cover bg-center z-0" style={{ backgroundImage: `url(${ASSETS.bg})`, filter: 'blur(3px) brightness(0.6)' }} />

                {/* Logo */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 w-64 md:w-96">
                    <img src={ASSETS.logo} alt="Whack A Terminid" className="w-full drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]" />
                </div>

                {/* Game Grid */}
                <div className="absolute inset-0 z-10 flex items-end justify-center pb-8 md:pb-12">
                    <div className="grid grid-cols-4 gap-4 md:gap-8 w-full max-w-3xl px-4">
                        {grid.map((hole) => (
                            <div key={hole.id} className="relative aspect-square flex items-end justify-center"
                                onMouseDown={(e) => { e.stopPropagation(); handleHit(hole.id, e); handleMouseDown(); }}>
                                <div className="absolute bottom-0 w-full h-full" style={{ backgroundImage: `url(${ASSETS.bugHole})`, backgroundSize: '1000% 500%', backgroundPosition: '0 0', transform: 'scale(1.2) translateY(10%)' }} />
                                <div className={`relative w-full h-full flex items-end justify-center transition-all duration-300 origin-bottom ${hole.active ? (hole.isHit ? '' : 'translate-y-0 opacity-100 scale-100') : 'translate-y-full opacity-0 scale-50'}`}>
                                    {hole.active && (
                                        <img
                                            src={hole.craigHit ? ASSETS.craigOFace : hole.bugImage}
                                            className="w-[90%] object-contain drop-shadow-lg mb-2"
                                            alt={hole.type}
                                            style={{
                                                animation: hole.isHit ? 'flyOff 0.8s ease-in forwards'
                                                    : hole.craigHit ? 'flyOff 0.8s ease-in forwards'
                                                    : hole.type === 'craig' ? 'craigBounce 0.6s ease-in-out infinite'
                                                    : hole.type === 'hellbomb' ? 'bombPulse 0.8s ease-in-out infinite'
                                                    : 'none',
                                                pointerEvents: 'none'
                                            }}
                                        />
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Snow Overlay */}
                <div className="absolute inset-0 z-20 pointer-events-none opacity-40 bg-repeat" style={{ backgroundImage: `url(${ASSETS.snow})`, backgroundSize: '50%' }} />

                {/* Blood Splats (lime green via mix-blend-mode) */}
                {bloodSplats.map(splat => (
                    <div key={splat.id} className="absolute pointer-events-none" style={{
                        left: splat.x, top: splat.y,
                        width: splat.size, height: splat.size,
                        animation: 'splatFade 2s ease-out forwards',
                        zIndex: 25,
                        mixBlendMode: 'screen'
                    }}>
                        <img src={ASSETS.blood} className="w-full h-full object-contain" alt=""
                            style={{
                                transform: `rotate(${splat.rotation}deg)`,
                                filter: 'sepia(1) saturate(5) hue-rotate(50deg) brightness(1.2)'
                            }} />
                    </div>
                ))}

                {/* Floating Texts */}
                {floatingTexts.map(ft => (
                    <div key={ft.id} className={`absolute z-40 text-4xl font-black pointer-events-none ${ft.color}`}
                        style={{ left: ft.x, top: ft.y, textShadow: '2px 2px 0px #000', animation: 'floatUp 0.8s ease-out forwards' }}>
                        {ft.text}
                    </div>
                ))}

                {/* Bomb Countdown */}
                {bombCountdown && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 45 }}>
                        <div className="text-[120px] font-black text-red-600 drop-shadow-[0_0_40px_rgba(255,0,0,0.8)]" style={{ animation: 'countdownPulse 1s ease-in-out infinite' }}>
                            {bombCountdown.secondsLeft}
                        </div>
                    </div>
                )}

                {/* Explosion */}
                {explosionActive && (
                    <div className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 55, animation: 'screenFlash 2s ease-out forwards' }}>
                        <video ref={boomVideoRef} src={ASSETS.boomVideo} className="absolute inset-0 w-full h-full object-cover" playsInline />
                        <div className="absolute text-6xl md:text-8xl font-black text-white drop-shadow-[0_0_30px_rgba(255,100,0,1)] uppercase tracking-widest" style={{ zIndex: 56 }}>BOOM</div>
                    </div>
                )}

                {/* Score / Timer HUD */}
                <div className="absolute top-4 right-4 z-30 text-right">
                    <div className="text-4xl font-black text-amber-500 drop-shadow-[2px_2px_0_rgba(0,0,0,0.8)]">{score}</div>
                    <div className="text-sm font-bold text-white uppercase tracking-widest drop-shadow-md">Score</div>
                </div>
                <div className="absolute top-4 left-4 z-30">
                    <div className="text-4xl font-black text-white drop-shadow-[2px_2px_0_rgba(0,0,0,0.8)]">{timeLeft}s</div>
                    <div className="text-sm font-bold text-white uppercase tracking-widest drop-shadow-md">Time</div>
                </div>

                {/* Menu */}
                {gameState === 'menu' && (
                    <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center cursor-default">
                        <h3 className="text-xl text-gray-300 font-bold uppercase mb-4">Select Difficulty</h3>
                        <div className="flex gap-4">
                            {Object.entries(MODES).map(([key, config]) => (
                                <button key={key} onClick={() => startGame(key)}
                                    className={`flex flex-col items-center justify-center p-4 border rounded bg-black/50 transition-all cursor-pointer ${config.btnColor} ${config.color} w-24 h-24`}>
                                    <i className={`fas ${config.icon} text-3xl mb-2`}></i>
                                    <span className="font-bold uppercase text-xs">{config.label}</span>
                                </button>
                            ))}
                        </div>
                        <div className="mt-4 text-gray-500 text-[10px] font-mono">CLICK DIFFICULTY TO START</div>
                    </div>
                )}

                {/* Game Over */}
                {gameState === 'gameover' && (
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center cursor-default" style={{ zIndex: 60 }}>
                        <h2 className="text-5xl font-black text-white mb-2 uppercase tracking-tighter">
                            {explosionActive ? 'Hellbomb Detonated' : 'Mission Complete'}
                        </h2>
                        <div className="flex gap-12 mb-8">
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase">Score</div>
                                <div className="text-4xl font-mono text-amber-500">{score}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase">High Score</div>
                                <div className="text-4xl font-mono text-white">{highScore}</div>
                            </div>
                        </div>
                        <button onClick={() => { setExplosionActive(false); startGame(difficulty); }} className="btn-standard btn-type-1 mb-3 w-48 cursor-pointer">RETRY</button>
                        <button onClick={() => { setExplosionActive(false); setGameState('menu'); }} className="btn-standard btn-type-3 text-xs w-48 cursor-pointer">MENU</button>
                    </div>
                )}

                {/* Custom Cursor (Spade) — only during gameplay */}
                {gameState === 'playing' && (
                    <div className="absolute z-50 pointer-events-none w-48 h-48 transition-transform duration-75 ease-out"
                        style={{ left: cursorPos.x, top: cursorPos.y, transform: `translate(-60%, -60%) rotate(${isStriking ? '-45deg' : '0deg'}) scale(${isStriking ? 0.9 : 1})` }}>
                        <img src={ASSETS.spade} alt="Spade" className="w-full h-full object-contain drop-shadow-xl" style={{ transformOrigin: 'bottom right' }} />
                    </div>
                )}
            </div>
        </div>
    );
};

window.WhackATerminid = WhackATerminid;