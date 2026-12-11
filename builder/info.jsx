/**
 * info.jsx
 * Draggable info overlay for explaining UI elements with dynamic leader lines.
 * Updated: Replaced static event listeners with a high-performance 60fps requestAnimationFrame loop 
 * to guarantee lines ALWAYS connect, even if targets move, scroll, or render dynamically.
 */

const DraggableInfoBox = ({ id, initialX, initialY, targetId, children, updateLine }) => {
    const [pos, setPos] = React.useState({ x: initialX, y: initialY });
    const [isDragging, setIsDragging] = React.useState(false);
    const dragRef = React.useRef({ startX: 0, startY: 0, initialPosX: 0, initialPosY: 0 });
    const boxRef = React.useRef(null);

    const handleMouseDown = (e) => {
        setIsDragging(true);
        dragRef.current = {
            startX: e.clientX,
            startY: e.clientY,
            initialPosX: pos.x,
            initialPosY: pos.y
        };
    };

    React.useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isDragging) return;
            const newX = dragRef.current.initialPosX + (e.clientX - dragRef.current.startX);
            const newY = dragRef.current.initialPosY + (e.clientY - dragRef.current.startY);
            setPos({ x: newX, y: newY });
        };

        const handleMouseUp = () => setIsDragging(false);

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    // 60FPS Hardware-accelerated polling loop to guarantee lines never disconnect
    React.useEffect(() => {
        let animationFrameId;
        const trackLine = () => {
            if (updateLine && boxRef.current) {
                updateLine(id, boxRef.current, targetId);
            }
            animationFrameId = requestAnimationFrame(trackLine);
        };
        trackLine();
        return () => cancelAnimationFrame(animationFrameId);
    }, [updateLine, id, targetId]);

    return (
        <div
            ref={boxRef}
            style={{ left: pos.x, top: pos.y }}
            className={`fixed w-[280px] bg-black/60 border border-yellow-500/50 rounded shadow-[0_0_20px_rgba(234,179,8,0.15)] z-[6002] text-white text-xs font-sans ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            onMouseDown={handleMouseDown}
        >
            <div className="p-4 select-none">
                {children}
            </div>
        </div>
    );
};

const InfoOverlay = ({ isOpen, onClose }) => {
    const [lines, setLines] = React.useState({});

    const updateLine = React.useCallback((boxId, boxElement, targetId) => {
        const targetElement = document.getElementById(targetId);
        if (!targetElement || !boxElement) return;

        const boxRect = boxElement.getBoundingClientRect();
        const targetRect = targetElement.getBoundingClientRect();

        // 1. Get centers
        const boxCx = boxRect.left + boxRect.width / 2;
        const boxCy = boxRect.top + boxRect.height / 2;
        const targetCx = targetRect.left + targetRect.width / 2;
        const targetCy = targetRect.top + targetRect.height / 2;

        // 2. Vector distance from Box to Target
        const dx = targetCx - boxCx;
        const dy = targetCy - boxCy;

        // 3. Find intersection with box perimeter (so the line stops exactly at the edge)
        const absDx = Math.max(Math.abs(dx), 0.001);
        const absDy = Math.max(Math.abs(dy), 0.001);
        const fx = (boxRect.width / 2) / absDx;
        const fy = (boxRect.height / 2) / absDy;
        const f = Math.min(fx, fy); // Scale factor to hit the edge

        // 4. Calculate final attachment point (clamp f to 1 so it doesn't overshoot if elements overlap)
        const clampedF = Math.min(f, 1);
        const x1 = boxCx + dx * clampedF;
        const y1 = boxCy + dy * clampedF;

        setLines(prev => {
            const current = prev[boxId];
            // Performance Optimization: Only trigger a React re-render if the line moved visibly (> 0.5px)
            if (current && 
                Math.abs(current.x1 - x1) < 0.5 && Math.abs(current.y1 - y1) < 0.5 && 
                Math.abs(current.x2 - targetCx) < 0.5 && Math.abs(current.y2 - targetCy) < 0.5) {
                return prev;
            }
            return { ...prev, [boxId]: { x1, y1, x2: targetCx, y2: targetCy } };
        });
    }, []);

    if (!isOpen) return null;

    // Use a safe fallback for window.innerWidth to handle edge cases gracefully
    const safeWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;

    return (
        <div className="fixed inset-0 z-[6000]">
            {/* Background darkening overlay */}
            <div 
                className="absolute inset-0 bg-black/40 cursor-pointer animate-in fade-in duration-300" 
                onClick={onClose} 
                title="Click anywhere to close help overlay"
            ></div>
            
            {/* SVG Layer for Leader Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-[6001] animate-in fade-in duration-300">
                {Object.values(lines).map((line, i) => (
                    <g key={i}>
                        {/* The Leader Line */}
                        <line 
                            x1={line.x1} y1={line.y1} 
                            x2={line.x2} y2={line.y2} 
                            stroke="#eab308" 
                            strokeWidth="1.5" 
                            strokeOpacity="0.8" 
                        />
                        {/* The Hollow Dot */}
                        <circle 
                            cx={line.x2} cy={line.y2} 
                            r="3" 
                            stroke="#eab308" 
                            strokeWidth="1.5" 
                            fill="transparent" 
                        />
                    </g>
                ))}
            </svg>

            {/* Draggable Info Boxes */}
            <div className="animate-in fade-in zoom-in-95 duration-300 delay-100 fill-mode-both">
                
                {/* 1. Toolbar Actions Help Box */}
                <DraggableInfoBox 
                    id="info-action-buttons" 
                    initialX={270} 
                    initialY={20} 
                    targetId="container-action-buttons" 
                    updateLine={updateLine}
                >
                    <strong className="text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]">Toolbar Actions</strong>
                    <p className="leading-relaxed">
                        Configure randomiser parameters, randomly generate loadouts, or generate a shareable URL to send this exact loadout to others.
                    </p>
                </DraggableInfoBox>

                {/* 2. Loadout Manager Help Box */}
                <DraggableInfoBox 
                    id="info-loadout-manager" 
                    initialX={270} 
                    initialY={150} 
                    targetId="btn-loadout-manager" 
                    updateLine={updateLine}
                >
                    <strong className="text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]">Loadout Manager</strong>
                    <p className="leading-relaxed">
                        Save loadouts here. Click and hold then drag loadouts in the list to rearrange them. Click the faction icon to change faction.
                    </p>
                </DraggableInfoBox>

                {/* 3. Active Conditions Help Box */}
                <DraggableInfoBox 
                    id="info-conditions" 
                    initialX={safeWidth - 520} 
                    initialY={80} 
                    targetId="container-conditions" 
                    updateLine={updateLine}
                >
                    <strong className="text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]">Active Conditions</strong>
                    <p className="leading-relaxed">
                        Displays passive boosts, environmental factors, or synergies currently modifying your item stats (like Peak Physique increasing handling).
                    </p>
                </DraggableInfoBox>

                {/* 4. Active Warnings Help Box */}
                <DraggableInfoBox 
                    id="info-warnings" 
                    initialX={safeWidth - 520} 
                    initialY={350} 
                    targetId="container-warnings" 
                    updateLine={updateLine}
                >
                    <strong className="text-yellow-500 block mb-1.5 uppercase tracking-wider text-[11px]">Active Warnings</strong>
                    <p className="leading-relaxed">
                        Flags critical weaknesses in your loadout, such as missing anti-heavy damage, overlapping roles, or lacking crowd control.
                    </p>
                </DraggableInfoBox>
            </div>
        </div>
    );
};

window.InfoOverlay = InfoOverlay;