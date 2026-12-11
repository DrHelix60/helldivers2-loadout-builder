// stratagem_hero.jsx
// Uses Howler.js for audio, matches tools.js logic

const StratagemHero = () => {
    const { useState, useEffect, useRef, useMemo } = React;

    // --- DATA LOADING ---
    const stratagemsData = useMemo(() => {
        const toStrat = s => ({
            name: s.name,
            icon: s.icon,
            sequence: String(s.code || '').toUpperCase().replace(/[^UDLR]/g, '').split('')
        });

        // Only true stratagems have an arrow code; keep rows with a valid U/D/L/R sequence.
        const rawData = window.helldiversToolsData?.stratagems;
        let list = (rawData && Array.isArray(rawData))
            ? rawData
                .filter(s => (!s.type || String(s.type).toLowerCase() === 'stratagem'))
                .map(toStrat)
                .filter(s => s.sequence.length > 0)
            : [];

        // Merge the neutral / mission stratagems shared from the trainer, deduped by name.
        const neutral = Array.isArray(window.NEUTRAL_STRATAGEMS) ? window.NEUTRAL_STRATAGEMS : [];
        const have = new Set(list.map(s => s.name.toUpperCase()));
        neutral.map(toStrat).filter(s => s.sequence.length > 0).forEach(s => {
            if (!have.has(s.name.toUpperCase())) { list.push(s); have.add(s.name.toUpperCase()); }
        });

        if (list.length > 0) return list;

        // Fallback Mock Data (used only if the DB feed and neutral list are both unavailable)
        return [
            { name: 'Reinforce', icon: 'reinforce.svg', sequence: ['U', 'D', 'R', 'L', 'U'] },
            { name: 'Resupply', icon: 'resupply.svg', sequence: ['D', 'D', 'U', 'R'] },
            { name: 'Eagle Airstrike', icon: 'eagle_airstrike.svg', sequence: ['U', 'R', 'D', 'R'] },
            { name: 'Orbital Precision Strike', icon: 'orbital_precision.svg', sequence: ['R', 'R', 'U'] },
            { name: 'Hellbomb', icon: 'hellbomb.svg', sequence: ['D', 'U', 'L', 'D', 'U', 'R', 'D', 'U'] },
        ];
    }, []);

    // --- AUDIO SYSTEM (Howler.js) ---
    // Reference from tools.js: paths are ./stratagem_hero_audio/...
    const audioRefs = useRef(null);

    useEffect(() => {
        if (typeof Howl !== 'undefined') {
            audioRefs.current = {
                button_press: new Howl({ src: ['./stratagem_hero_audio/button_press.mp3'], volume: 0.8 }),
                button_press_error: new Howl({ src: ['./stratagem_hero_audio/button_press_error.mp3'] }),
                sequence_success: new Howl({ src: ['./stratagem_hero_audio/sequence_success.mp3'] }),
                round_start: new Howl({ src: ['./stratagem_hero_audio/round_start_coin.mp3'] }),
                game_music: new Howl({ src: ['./stratagem_hero_audio/game_music.mp3'], loop: true, volume: 0.7 }),
                round_over: new Howl({ src: ['./stratagem_hero_audio/round_over.mp3'] }),
                game_over: new Howl({ src: ['./stratagem_hero_audio/game_over.mp3'] })
            };
        }
        
        return () => {
            if(audioRefs.current?.game_music) audioRefs.current.game_music.stop();
        };
    }, []);

    const playSound = (type) => {
        if (!audioRefs.current) return;
        // Map abstract types to specific Howler instances from tools.js
        switch (type) {
            case 'press': audioRefs.current.button_press.play(); break;
            case 'error': audioRefs.current.button_press_error.play(); break;
            case 'success': audioRefs.current.sequence_success.play(); break;
            case 'start': audioRefs.current.round_start.play(); break;
            case 'music_start': audioRefs.current.game_music.play(); break;
            case 'music_stop': audioRefs.current.game_music.stop(); break;
            case 'gameover': audioRefs.current.game_over.play(); break;
        }
    };

    // --- STATE ---
    const [gameState, setGameState] = useState('menu'); // menu, playing, gameover
    const [currentStratagem, setCurrentStratagem] = useState(null);
    const [nextStratagem, setNextStratagem] = useState(null);
    const [inputSequence, setInputSequence] = useState([]);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(0);
    const [mode, setMode] = useState('time-attack');
    const [shake, setShake] = useState(false);
    
    const gameContainerRef = useRef(null);

    // --- GAME LOGIC ---
    const startGame = (selectedMode) => {
        setMode(selectedMode);
        setScore(0);
        // JS Logic matches tools.js: Time Attack starts at 10s
        setTimeLeft(10); 
        setGameState('playing');
        setInputSequence([]);
        
        const s1 = stratagemsData[Math.floor(Math.random() * stratagemsData.length)];
        const s2 = stratagemsData[Math.floor(Math.random() * stratagemsData.length)];
        setCurrentStratagem(s1);
        setNextStratagem(s2);
        
        playSound('start');
        playSound('music_start');
        
        setTimeout(() => {
            if(gameContainerRef.current) gameContainerRef.current.focus();
        }, 100);
    };

    useEffect(() => {
        let timer;
        if (gameState === 'playing' && mode === 'time-attack') {
            timer = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        setGameState('gameover');
                        playSound('gameover');
                        playSound('music_stop');
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(timer);
    }, [gameState, mode]);

    const handleInput = (dir) => {
        if (gameState !== 'playing' || !currentStratagem) return;
        
        const targetChar = currentStratagem.sequence[inputSequence.length];
        
        if (dir === targetChar) {
            // Correct Input
            const newSeq = [...inputSequence, dir];
            setInputSequence(newSeq);
            playSound('press');

            // Completed Stratagem
            if (newSeq.length === currentStratagem.sequence.length) {
                playSound('success');
                setScore(s => s + 1);
                // Time bonus: +1s in tools.js logic
                if (mode === 'time-attack') setTimeLeft(t => t + 1);
                
                setTimeout(() => {
                    setInputSequence([]);
                    setCurrentStratagem(nextStratagem);
                    setNextStratagem(stratagemsData[Math.floor(Math.random() * stratagemsData.length)]);
                }, 200);
            }
        } else {
            // Incorrect Input
            playSound('error');
            
            if (mode === 'survival') {
                setGameState('gameover');
                playSound('gameover');
                playSound('music_stop');
            } else {
                setShake(true);
                setTimeout(() => {
                    setShake(false);
                    setInputSequence([]); // Reset on error
                }, 500);
            }
        }
    };

    const handleKeyDown = (e) => {
        if (gameState !== 'playing') return;
        const map = { 
            'ArrowUp': 'U', 'ArrowDown': 'D', 'ArrowLeft': 'L', 'ArrowRight': 'R', 
            'w': 'U', 's': 'D', 'a': 'L', 'd': 'R',
            'W': 'U', 'S': 'D', 'A': 'L', 'D': 'R'
        };
        const dir = map[e.key];
        if (dir) {
            e.preventDefault();
            handleInput(dir);
        }
    };

    const resetGame = () => {
        playSound('music_stop');
        setGameState('menu');
    };

    // --- RENDER HELPERS ---
    const renderArrow = (dir, status) => {
        let classes = "flex items-center justify-center w-7 h-7 rounded m-[2px] transition-all duration-100 text-lg border border-transparent ";
        
        // Using Ministry standard colors
        if (status === 'correct') classes += "bg-emerald-500 text-black scale-110";
        else if (status === 'incorrect') classes += "bg-red-500 text-white animate-shake";
        else if (status === 'active') classes += "border-white text-white scale-125";
        else classes += "bg-gray-700 text-gray-400"; 

        const iconMap = {
            U: 'fa-arrow-up', D: 'fa-arrow-down', L: 'fa-arrow-left', R: 'fa-arrow-right'
        };

        return (
            <div className={classes}>
                <i className={`fas ${iconMap[dir]}`}></i>
            </div>
        );
    };

    return (
        <div 
            className="grid grid-cols-1 lg:grid-cols-10 gap-4 outline-none animate-in fade-in duration-300" 
            tabIndex={0} 
            onKeyDown={handleKeyDown} 
            ref={gameContainerRef}
        >
            {/* Game Column */}
            <div className="lg:col-span-7 terminal-card flex flex-col items-center justify-center min-h-[400px] lg:h-[500px] relative overflow-hidden">
                
                {/* MENU STATE */}
                {gameState === 'menu' && (
                    <div className="text-center z-10 w-full max-w-md">
                        <h2 className="text-3xl font-black text-amber-500 mb-4 tracking-tighter uppercase">STRATAGEM HERO</h2>
                        <p className="t-body mb-8">Select a game mode to begin training.</p>
                        <div className="flex flex-col space-y-4 w-64 mx-auto">
                            <button onClick={() => startGame('time-attack')} className="btn-standard btn-type-1 w-full">Time Attack (30s)</button>
                            <button onClick={() => startGame('survival')} className="btn-standard btn-type-1 w-full !bg-red-600 !text-white hover:!bg-red-700">Survival (No Mistakes)</button>
                        </div>
                    </div>
                )}

                {/* GAMEOVER STATE */}
                {gameState === 'gameover' && (
                    <div className="text-center z-10 animate-in fade-in zoom-in duration-300">
                        <h2 className="text-3xl font-black text-red-600 mb-2 uppercase">GAME OVER</h2>
                        <p className="text-lg text-gray-400 mb-4">Your final score:</p>
                        <p className="text-5xl font-black text-amber-500 mb-8">{score}</p>
                        <button onClick={resetGame} className="btn-standard btn-type-2 w-full max-w-xs mx-auto">Return to Menu</button>
                    </div>
                )}

                {/* PLAYING STATE */}
                {gameState === 'playing' && currentStratagem && (
                    <div className="w-full h-full flex flex-col justify-between items-center z-10">
                        {/* Header */}
                        <div className="flex justify-between items-center w-full border-b border-[#333] pb-4 mb-4">
                            <div className="text-2xl font-black text-amber-500 font-mono">
                                {mode === 'survival' ? 'SURVIVAL' : `${timeLeft}s`}
                            </div>
                            <div className="text-2xl font-black text-white font-mono">Score: {score}</div>
                        </div>

                        {/* Center Display */}
                        <div className="text-center my-auto flex flex-col items-center">
                            <div className="w-24 h-24 sm:w-28 sm:h-28 mx-auto mb-4 bg-black border border-[#333] rounded p-2 flex items-center justify-center">
                                <img src={`../common/icons/${currentStratagem.icon}`} alt="Stratagem" className="w-full h-full object-contain" onError={e => { e.target.onerror = null; if (window.FALLBACK_ICON) e.target.src = window.FALLBACK_ICON; }} />
                            </div>
                            <p className="font-bold text-xl mb-4 text-white uppercase tracking-tight">{currentStratagem.name}</p>
                            
                            {/* Sequence Display */}
                            <div className={`flex justify-center items-center h-12 gap-1 ${shake ? 'animate-shake' : ''}`}>
                                {currentStratagem.sequence.map((dir, idx) => {
                                    let status = 'pending';
                                    if (idx < inputSequence.length) status = 'correct';
                                    else if (shake && idx === inputSequence.length) status = 'incorrect';
                                    else if (idx === inputSequence.length) status = 'active'; 
                                    
                                    return <div key={idx}>{renderArrow(dir, status)}</div>;
                                })}
                            </div>
                        </div>

                        {/* Mobile D-Pad */}
                        <div className="md:hidden grid grid-cols-3 grid-rows-3 gap-2 w-48 h-48 mx-auto my-4 flex-shrink-0">
                             <button onClick={(e) => {e.stopPropagation(); handleInput('U');}} className="bg-gray-700 rounded flex items-center justify-center text-gray-300 active:bg-gray-600 col-start-2 row-start-1"><i className="fas fa-arrow-up text-2xl"></i></button>
                             <button onClick={(e) => {e.stopPropagation(); handleInput('L');}} className="bg-gray-700 rounded flex items-center justify-center text-gray-300 active:bg-gray-600 col-start-1 row-start-2"><i className="fas fa-arrow-left text-2xl"></i></button>
                             <button onClick={(e) => {e.stopPropagation(); handleInput('R');}} className="bg-gray-700 rounded flex items-center justify-center text-gray-300 active:bg-gray-600 col-start-3 row-start-2"><i className="fas fa-arrow-right text-2xl"></i></button>
                             <button onClick={(e) => {e.stopPropagation(); handleInput('D');}} className="bg-gray-700 rounded flex items-center justify-center text-gray-300 active:bg-gray-600 col-start-2 row-start-3"><i className="fas fa-arrow-down text-2xl"></i></button>
                        </div>

                        {/* Footer / Next */}
                        <div className="text-center w-full mt-auto pt-4 border-t border-[#333] flex-shrink-0">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">NEXT</p>
                            <div className="w-16 h-16 mx-auto mb-4 bg-black/50 border border-[#333] rounded p-1 opacity-50 flex items-center justify-center">
                                {nextStratagem && <img src={`../common/icons/${nextStratagem.icon}`} className="w-full h-full object-contain" onError={e => { e.target.onerror = null; if (window.FALLBACK_ICON) e.target.src = window.FALLBACK_ICON; }} />}
                            </div>
                            <button onClick={resetGame} className="btn-standard btn-type-3 text-xs mx-auto">
                                <i className="fas fa-times"></i> Cancel Game
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* List Column */}
            <div className="lg:col-span-3 terminal-card flex flex-col h-[400px] lg:h-[500px]">
                <h3 className="t-subhead mb-4 text-center border-b border-[#333] pb-2">Stratagem List</h3>
                <div className="overflow-y-auto flex-grow pr-2 space-y-1 scroll-thin">
                    {stratagemsData.map((s, i) => (
                        <div key={i} className="flex items-center justify-between p-2 rounded hover:bg-white/5 transition-colors border-b border-[#333]/50 last:border-0">
                            <div className="flex items-center gap-3">
                                <img src={`../common/icons/${s.icon}`} className="h-8 w-8 object-contain" onError={e => { e.target.onerror = null; if (window.FALLBACK_ICON) e.target.src = window.FALLBACK_ICON; }} />
                                <span className="font-bold text-xs text-gray-300 uppercase tracking-tight">{s.name}</span>
                            </div>
                            <div className="flex scale-75 origin-right gap-1">
                                {s.sequence.map((dir, idx) => {
                                    const iconMap = { U: 'fa-arrow-up', D: 'fa-arrow-down', L: 'fa-arrow-left', R: 'fa-arrow-right' };
                                    return (
                                        <div key={idx} className="flex items-center justify-center w-7 h-7 bg-gray-600 rounded text-gray-200 text-xs">
                                            <i className={`fas ${iconMap[dir]}`}></i>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
            
            <style>{`
                .animate-shake { animation: shake 0.5s; }
                @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
            `}</style>
        </div>
    );
};

window.StratagemHero = StratagemHero;