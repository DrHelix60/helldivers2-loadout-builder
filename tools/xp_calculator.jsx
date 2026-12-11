// xp_calculator.jsx
// XP curve + level table for Helldivers 2. Data: helldivers.wiki.gg/wiki/Levels (levels 1-300).
// Cumulative XP is a hand-authored lookup table in-game (no exact closed-form formula), so the
// exact wiki values are embedded. "To advance" is derived from the cumulative column (the wiki's
// own per-level column has a couple of typos at L253/L257 that disagree with its totals).

const XP_TOTAL = [
    0,0,100,350,850,1600,2600,3600,4600,5850,7100,8400,9900,11400,12900,14400,15900,17900,19900,21900,
    23900,25900,28400,30900,33400,35900,38400,41400,44400,47400,50400,53400,56900,60400,63900,67400,70900,74900,78900,82900,
    86900,90900,95400,99900,104400,108900,113400,118400,123400,128400,133400,138900,144400,149900,155400,161000,167000,173000,179000,185000,
    191000,197500,204000,210500,217000,223500,230500,237500,244500,251500,258500,266000,273500,281000,288500,296000,304000,312000,320000,328000,
    336000,344500,353000,361500,370000,378500,387500,396500,405500,414500,423500,433000,442500,452000,461500,471000,481000,491000,501000,511000,
    521000,531500,542000,552500,563000,573500,585000,596500,608000,619500,631000,642500,654000,665500,677500,689500,701500,713500,725500,738000,
    750500,763000,775500,788000,801000,814000,827000,840000,853000,866500,880000,893500,907000,920500,934500,948500,962500,976500,990500,1005000,
    1019500,1034000,1048500,1063000,1078000,1093000,1108000,1123000,1138000,1153000,1168000,1184000,1201000,1218500,1236500,1255500,1275000,1295500,1316000,1337500,
    1360000,1382500,1406500,1430500,1455500,1481000,1507000,1534000,1561500,1590000,1618500,1648500,1678500,1709500,1741000,1773000,1806000,1839500,1874000,1909000,
    1944500,1981000,2017500,2055500,2093500,2132500,2172000,2212500,2253500,2295000,2337500,2380500,2424000,2468500,2513000,2559000,2605000,2652000,2700000,2748000,
    2797000,2847000,2897000,2948000,3000000,3052000,3105000,3159000,3213500,3268500,3324000,3380500,3437500,3495000,3553500,3612500,3672000,3732500,3793500,3855500,
    3918000,3981000,4044500,4109000,4174000,4240000,4306000,4373500,4441000,4509500,4578500,4648500,4719000,4790000,4861500,4934000,5007000,5081000,5155500,5230500,
    5306500,5383000,5460000,5538000,5616500,5695500,5775000,5855500,5937000,6018500,6101000,6184500,6268000,6352500,6438000,6523500,6610000,6697500,6785000,6874000,
    6963000,7053000,7143500,7234500,7326500,7419000,7512000,7606000,7700500,7796000,7891500,7988500,8085500,8183500,8282000,8381000,8481000,8581500,8683000,8785000,
    8887500,8990500,9094500,9199500,9304500,9410500,9517000,9624500,9732500,9841000,9950000,10060000,10171000,10282000,10394000,10506500,10620000,10734000,10848500,10964000,
    11080000,
];

const RANKS = {1:"Cadet", 5:"Space Cadet", 10:"Sergeant", 15:"Master Sergeant", 20:"Chief", 25:"Space Chief Prime", 30:"Death Captain", 35:"Marshal", 40:"Star Marshal", 45:"Admiral", 50:"Skull Admiral", 60:"Fleet Admiral", 70:"Admirable Admiral", 80:"Commander", 90:"Galactic Commander", 100:"Hell Commander", 110:"General", 120:"5-Star General", 130:"10-Star General", 140:"Private", 150:"Super Private", 160:"5-Star Super Private", 170:"10-Star Super Private", 180:"Ranger", 190:"Ranger, Eagle Class", 200:"Ranger, Bald Eagle Class", 210:"Divemaster", 220:"First Divemaster", 230:"Divemaster Major", 240:"Command Divemaster Major", 250:"Master Divemaster", 260:"Master Divemaster Major Omega", 270:"Max Rank", 280:"Max Rank Infinity", 290:"Max Rank Infinity +1", 300:"Rank 300"};

const MAX_LEVEL = XP_TOTAL.length - 1;

const XPCalculator = () => {
    const { useState, useMemo, useEffect, useRef } = React;

    const [subView, setSubView]           = useState('graph');
    const [currentLevel, setCurrentLevel] = useState('');
    const [targetLevel, setTargetLevel]   = useState('');
    const [stats, setStats]               = useState({ totalXp: '', missions: '', h: '', m: '', s: '' });

    // Sub-tab slider highlight (matches the page nav slider)
    const subSliderRef = useRef(null);
    const subHlRef     = useRef(null);
    useEffect(() => {
        const c = subSliderRef.current, h = subHlRef.current;
        if (!c || !h) return;
        const active = c.querySelector('.slider-option.active');
        if (!active) return;
        const cr = c.getBoundingClientRect(), ar = active.getBoundingClientRect();
        h.style.width     = ar.width + 'px';
        h.style.transform = 'translateX(' + (ar.left - cr.left - 2) + 'px)';
    }, [subView]);

    const clampLvl = (v) => {
        const n = parseInt(v);
        if (!n || n < 1) return 0;
        return Math.min(n, MAX_LEVEL);
    };

    const xpNeeded = useMemo(() => {
        const c = clampLvl(currentLevel), t = clampLvl(targetLevel);
        if (c > 0 && t > c && t <= MAX_LEVEL) return XP_TOTAL[t] - XP_TOTAL[c];
        return 0;
    }, [currentLevel, targetLevel]);

    const estimates = useMemo(() => {
        const totalXp = parseInt(stats.totalXp) || 0;
        const missions = parseInt(stats.missions) || 0;
        const h = parseInt(stats.h) || 0, m = parseInt(stats.m) || 0, s = parseInt(stats.s) || 0;
        const totalSeconds = (h * 3600) + (m * 60) + s;
        if (totalXp > 0 && missions > 0 && totalSeconds > 0 && xpNeeded > 0) {
            const xpPerMission = totalXp / missions;
            const missionsNeeded = Math.ceil(xpNeeded / xpPerMission);
            const xpPerHour = totalXp / (totalSeconds / 3600);
            const timeToLevel = (xpNeeded / xpPerHour) * 3600;
            const days = Math.floor(timeToLevel / 86400);
            const remH = Math.floor((timeToLevel % 86400) / 3600);
            const remM = Math.floor((timeToLevel % 3600) / 60);
            return { xpPerMission, missionsNeeded, days, remH, remM };
        }
        return null;
    }, [stats, xpNeeded]);

    // Chart (graph view only)
    const chartRef = useRef(null);
    const chartInstance = useRef(null);
    useEffect(() => {
        if (subView !== 'graph') return;
        if (!chartRef.current || !window.Chart) return;
        if (chartInstance.current) chartInstance.current.destroy();
        const cLvl = clampLvl(currentLevel), tLvl = clampLvl(targetLevel);
        const ctx = chartRef.current.getContext('2d');
        chartInstance.current = new window.Chart(ctx, {
            type: 'line',
            data: {
                labels: Array.from({ length: MAX_LEVEL + 1 }, (_, i) => i),
                datasets: [
                    { label: 'Total XP', data: XP_TOTAL, borderColor: '#FBBF24', backgroundColor: 'rgba(251,191,36,0.1)', fill: true, tension: 0.1, pointRadius: 0 },
                    { label: 'Current', data: (cLvl > 0) ? [{ x: cLvl, y: XP_TOTAL[cLvl] }] : [], borderColor: '#3B82F6', backgroundColor: '#3B82F6', pointRadius: 6, type: 'scatter' },
                    { label: 'Target',  data: (tLvl > 0) ? [{ x: tLvl, y: XP_TOTAL[tLvl] }] : [], borderColor: '#10B981', backgroundColor: '#10B981', pointRadius: 6, type: 'scatter' }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#9CA3AF' } }, tooltip: { callbacks: { title: (i) => 'Level ' + i[0].label, label: (c) => Number(c.raw.y ?? c.raw).toLocaleString() + ' XP' } } },
                scales: {
                    x: { grid: { color: '#333' }, ticks: { color: '#9CA3AF', maxTicksLimit: 12 }, title: { display: true, text: 'Level', color: '#6B7280' } },
                    y: { grid: { color: '#333' }, ticks: { color: '#9CA3AF', callback: (v) => v >= 1e6 ? (v/1e6)+'M' : v >= 1e3 ? (v/1e3)+'k' : v } }
                }
            }
        });
        return () => { if (chartInstance.current) { chartInstance.current.destroy(); chartInstance.current = null; } };
    }, [currentLevel, targetLevel, subView]);

    // Table rows
    const rows = useMemo(() => {
        const out = [];
        for (let L = 1; L <= MAX_LEVEL; L++) {
            out.push({ level: L, total: XP_TOTAL[L], inc: L < MAX_LEVEL ? XP_TOTAL[L + 1] - XP_TOTAL[L] : null, rank: RANKS[L] || null });
        }
        return out;
    }, []);

    const inputCls = "w-full bg-black border border-[#333] rounded py-2.5 px-4 text-white placeholder-gray-600 focus:border-amber-500 outline-none transition-all";

    return (
        <div className="h-full overflow-y-auto animate-in fade-in duration-300">
            {/* Sub-tab slider */}
            <div className="flex justify-center mb-6">
                <div className="slider-container" ref={subSliderRef}>
                    <div className="slider-highlight" ref={subHlRef}></div>
                    {[{ k: 'graph', l: 'XP Graph' }, { k: 'table', l: 'Level Table' }].map(t => (
                        <div key={t.k} className={"slider-option" + (subView === t.k ? " active" : "")} onClick={() => setSubView(t.k)}>{t.l}</div>
                    ))}
                </div>
            </div>

            {subView === 'graph' ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Inputs */}
                    <div className="lg:col-span-1 terminal-card">
                        <div className="space-y-6">
                            <div>
                                <h3 className="t-subhead mb-2 text-amber-500">Level Progression</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Current Level</label>
                                        <input type="number" min="1" max={MAX_LEVEL} placeholder="e.g., 50" value={currentLevel} onChange={e => setCurrentLevel(e.target.value)} className={inputCls} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Target Level</label>
                                        <input type="number" min="1" max={MAX_LEVEL} placeholder="e.g., 150" value={targetLevel} onChange={e => setTargetLevel(e.target.value)} className={inputCls} />
                                    </div>
                                    <div className="text-center bg-black/50 border border-[#333] p-4 rounded">
                                        <p className="text-[10px] font-bold text-gray-500 uppercase">XP Needed</p>
                                        <p className="text-2xl font-black text-amber-500">{xpNeeded.toLocaleString()}</p>
                                    </div>
                                </div>
                            </div>
                            <hr className="border-[#333]" />
                            <div>
                                <h3 className="t-subhead mb-2 text-amber-500">Personal Stats</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Total XP</label>
                                        <input type="number" placeholder="500000" value={stats.totalXp} onChange={e => setStats({ ...stats, totalXp: e.target.value })} className={inputCls} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Missions</label>
                                        <input type="number" placeholder="200" value={stats.missions} onChange={e => setStats({ ...stats, missions: e.target.value })} className={inputCls} />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Time (H/M/S)</label>
                                        <div className="grid grid-cols-3 gap-2">
                                            <input type="number" placeholder="H" value={stats.h} onChange={e => setStats({ ...stats, h: e.target.value })} className="bg-black border border-[#333] rounded py-2 px-2 text-center text-white outline-none focus:border-amber-500" />
                                            <input type="number" placeholder="M" value={stats.m} onChange={e => setStats({ ...stats, m: e.target.value })} className="bg-black border border-[#333] rounded py-2 px-2 text-center text-white outline-none focus:border-amber-500" />
                                            <input type="number" placeholder="S" value={stats.s} onChange={e => setStats({ ...stats, s: e.target.value })} className="bg-black border border-[#333] rounded py-2 px-2 text-center text-white outline-none focus:border-amber-500" />
                                        </div>
                                    </div>
                                    <div className="text-center bg-black/50 border border-[#333] p-4 rounded grid grid-cols-1 gap-2">
                                        {estimates ? (
                                            <>
                                                <div><p className="text-[10px] font-bold text-gray-500">AVG XP/MISSION</p><p className="font-bold">{Math.round(estimates.xpPerMission).toLocaleString()}</p></div>
                                                <div><p className="text-[10px] font-bold text-gray-500">MISSIONS TO GO</p><p className="font-bold">{estimates.missionsNeeded.toLocaleString()}</p></div>
                                                <div><p className="text-[10px] font-bold text-gray-500">EST. TIME</p><p className="font-bold text-emerald-500">{estimates.days}d {estimates.remH}h {estimates.remM}m</p></div>
                                            </>
                                        ) : <p className="text-xs text-gray-600 italic">Enter stats for estimates</p>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Chart */}
                    <div className="lg:col-span-2 terminal-card min-h-[400px]">
                        <canvas ref={chartRef}></canvas>
                    </div>
                </div>
            ) : (
                <div className="terminal-card">
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="t-subhead text-amber-500">Experience Table</h3>
                        <p className="text-[10px] text-gray-600 font-mono uppercase">Levels 1&ndash;{MAX_LEVEL} &middot; ranks at milestones</p>
                    </div>
                    <div className="max-h-[520px] overflow-y-auto border border-[#333] rounded">
                        <table className="w-full text-sm border-collapse">
                            <thead className="sticky top-0 bg-black z-10">
                                <tr className="text-[10px] uppercase tracking-widest text-gray-500 border-b border-[#333]">
                                    <th className="text-left py-2 px-3 font-black">Lvl</th>
                                    <th className="text-left py-2 px-3 font-black">Rank / Title</th>
                                    <th className="text-right py-2 px-3 font-black">Total XP</th>
                                    <th className="text-right py-2 px-3 font-black">To Advance</th>
                                </tr>
                            </thead>
                            <tbody className="font-mono">
                                {rows.map(r => (
                                    <tr key={r.level} className={"border-b border-[#1a1a1a] " + (r.rank ? "bg-amber-500/5 border-l-2 border-l-amber-500" : "hover:bg-white/[0.02]")}>
                                        <td className="py-1.5 px-3 text-gray-400">{r.level}</td>
                                        <td className="py-1.5 px-3">
                                            {r.rank
                                                ? <span className="inline-flex items-center gap-1.5 text-amber-400 font-sans font-bold text-xs"><i className="fas fa-star text-[9px]"></i>{r.rank}</span>
                                                : <span className="text-gray-700">&middot;</span>}
                                        </td>
                                        <td className="py-1.5 px-3 text-right text-white">{r.total.toLocaleString()}</td>
                                        <td className="py-1.5 px-3 text-right text-gray-500">{r.inc !== null ? r.inc.toLocaleString() : '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <p className="text-[10px] text-gray-600 mt-2 font-mono">Source: helldivers.wiki.gg &middot; cumulative XP is a fixed in-game table.</p>
                </div>
            )}
        </div>
    );
};

window.XPCalculator = XPCalculator;
