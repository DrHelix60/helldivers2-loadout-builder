/**
 * prism.jsx
 * Tactical 3D Prism Navigation System.
 * Optimized for high-fidelity desktop dragging and mobile swiping.
 * Updated: Redesigned Tactical Switcher to w-8 w-8 with a high-contrast 
 * #ffe710 yellow finish, black iconography, and a physical "depress" 
 * scale effect on interaction.
 */

const PrismView = ({ face1, face2, face3 }) => {
    const prismContainerRef = React.useRef(null);

    // 3D Prism State
    const [faceIndex, setFaceIndex] = React.useState(0);
    const [prismDepth, setPrismDepth] = React.useState(200);
    
    // UI states to drive the animation
    const [isDragging, setIsDragging] = React.useState(false);
    const [dragStartX, setDragStartX] = React.useState(0);
    const [dragCurrentX, setDragCurrentX] = React.useState(0);

    // Refs for internal logic to avoid stale closures during high-frequency drag
    const dragStartXRef = React.useRef(0);
    const dragCurrentXRef = React.useRef(0);

    // PRISM RESIZE OBSERVER & DEPTH CALCULATION
    React.useLayoutEffect(() => {
        const el = prismContainerRef.current;
        if (!el) return;

        const updateDepth = () => {
            const rect = el.getBoundingClientRect();
            const w = rect.width;
            // Precise mathematical depth for equilateral triangular geometry
            const depth = w / (2 * Math.sqrt(3));
            setPrismDepth(depth);
        };

        const observer = new ResizeObserver(updateDepth);
        observer.observe(el);
        updateDepth();

        return () => observer.disconnect();
    }, []);

    // Manual navigation helper
    const rotateRight = () => setFaceIndex(prev => prev + 1);

    // --- INTERACTION LOGIC ---
    const handleStart = (clientX) => {
        setIsDragging(true);
        dragStartXRef.current = clientX;
        dragCurrentXRef.current = clientX;
        setDragStartX(clientX);
        setDragCurrentX(clientX);
    };

    const handleMove = (clientX) => {
        if (!isDragging) return;
        dragCurrentXRef.current = clientX;
        setDragCurrentX(clientX);
    };

    const handleEnd = () => {
        if (!isDragging) return;
        const diff = dragCurrentXRef.current - dragStartXRef.current;
        const threshold = window.innerWidth < 768 ? 80 : 150; 
        
        if (Math.abs(diff) >= threshold) {
            if (diff > 0) {
                setFaceIndex(prev => prev - 1);
            } else {
                setFaceIndex(prev => prev + 1);
            }
        }

        setIsDragging(false);
        setDragStartX(0);
        setDragCurrentX(0);
        dragStartXRef.current = 0;
        dragCurrentXRef.current = 0;
    };

    const onMouseDown = (e) => { 
        if (e.button === 0) {
            // Check if clicking the button before starting drag
            if (e.target.closest('button')) return;
            handleStart(e.clientX);
        }
    };
    
    const onTouchStart = (e) => {
        if (e.target.closest('button')) return;
        handleStart(e.touches[0].clientX);
    };
    
    const onTouchMove = (e) => handleMove(e.touches[0].clientX);

    React.useEffect(() => {
        const onMouseMove = (e) => handleMove(e.clientX);
        const onMouseUp = () => handleEnd();
        if (isDragging) {
            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        };
    }, [isDragging]);

    const width = prismContainerRef.current ? prismContainerRef.current.clientWidth : 1;
    const dragOffsetDeg = isDragging ? ((dragCurrentX - dragStartX) / width) * 160 : 0;
    const currentRotation = (faceIndex * -120) + dragOffsetDeg;
    
    // Determine which face is currently "front-facing"
    const activeFace = ((faceIndex % 3) + 3) % 3;

    const faceStyle = (deg, faceId) => {
        const isActive = activeFace === faceId;
        return {
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0, 
            width: '100%',
            transform: `rotateY(${deg}deg) translateZ(${prismDepth}px)`,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transformStyle: 'flat', 
            background: '#000',
            willChange: 'transform',
            pointerEvents: isActive ? 'auto' : 'none',
            zIndex: isActive ? 100 : 1
        };
    };

    return (
        <div 
            ref={prismContainerRef}
            className="perspective-container relative w-full h-full perspective-[2000px] overflow-hidden bg-black select-none"
            onMouseDown={onMouseDown}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={handleEnd}
        >
            <style>{`
                @media (max-width: 767px) {
                    .mobile-chart-scroll-container .grid,
                    .mobile-chart-scroll-container [class*="grid-cols-"] {
                        display: flex !important;
                        flex-direction: column !important;
                        gap: 8px !important;
                        padding-bottom: 120px !important;
                    }
                    .mobile-chart-scroll-container .grid > *,
                    .mobile-chart-scroll-container [class*="grid-cols-"] > * {
                        min-height: 300px !important;
                        width: 100% !important;
                        flex-shrink: 0 !important;
                    }
                    .mobile-chart-scroll-container {
                        overflow-y: auto !important;
                        -webkit-overflow-scrolling: touch;
                        pointer-events: auto !important;
                    }
                }
                .mobile-chart-scroll-container {
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                }
            `}</style>

            <div 
                className="prism-stage relative w-full h-full transform-gpu"
                style={{ 
                    transform: `translateZ(${-prismDepth}px) rotateY(${currentRotation}deg)`,
                    transition: isDragging ? 'none' : 'transform 0.65s cubic-bezier(0.15, 0.85, 0.35, 1)',
                    transformStyle: 'preserve-3d',
                    pointerEvents: 'none'
                }}
            >
                {/* FACE 1: Main Dashboard (0 deg) */}
                <div className="prism-face pointer-events-auto" style={faceStyle(0, 0)}>
                    <div className="w-full h-full relative overflow-hidden min-h-0 min-w-0">
                        <div className="mobile-chart-scroll-container custom-scrollbar">
                            {face1}
                        </div>
                    </div>
                </div>

                {/* FACE 2: Extended Stats (120 deg) */}
                <div className="prism-face pointer-events-auto" style={faceStyle(120, 1)}>
                    <div className="w-full h-full relative overflow-hidden min-h-0 min-w-0">
                        {face2}
                    </div>
                </div>

                {/* FACE 3: Data Matrix (240 deg) */}
                <div className="prism-face pointer-events-auto" style={faceStyle(240, 2)}>
                    <div className="w-full h-full relative overflow-hidden min-h-0 min-w-0">
                        {face3}
                    </div>
                </div>
            </div>

            {/* Tactical Switcher - High Visibility Tactical Design */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[5000] pointer-events-none flex items-center justify-center">
                <button 
                    onClick={(e) => { e.stopPropagation(); rotateRight(); }}
                    // w-8 h-8 is 32px. bg-[#ffe710] is the requested yellow.
                    // text-black for the icon. hover:bg-[#fff566] for the lighter yellow.
                    className="pointer-events-auto w-8 h-8 rounded-full bg-[#ffe710] text-black flex items-center justify-center transition-all duration-150 opacity-100 hover:bg-[#fff566] shadow-[0_0_15px_rgba(255,231,16,0.3)] active:scale-75 active:shadow-none"
                >
                    <i className="fas fa-sync-alt text-xs"></i>
                </button>
            </div>
        </div>
    );
};

window.PrismView = PrismView;