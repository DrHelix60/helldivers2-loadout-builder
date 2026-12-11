// review_tool.jsx
// Full implementation of Review Tool functionality from review_tool.php

const RingsLoader = ({ pct, label, eta }) => (
    <div className="mt-2 flex flex-col items-center gap-1.5">
        <style>{"@keyframes rtcw{to{transform:rotate(360deg)}}@keyframes rtccw{to{transform:rotate(-360deg)}}"}</style>
        <div className="relative w-11 h-11">
            <div className="absolute inset-0 rounded-full border-2 border-transparent" style={{ borderTopColor:'#eab308', borderRightColor:'#eab308', animation:'rtcw 0.85s linear infinite' }}></div>
            <div className="absolute inset-[6px] rounded-full border-2 border-transparent" style={{ borderBottomColor:'#22d3ee', borderLeftColor:'#22d3ee', animation:'rtccw 1.25s linear infinite' }}></div>
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-white">{pct!=null?`${pct}%`:''}</div>
        </div>
        <div className="text-[10px] text-emerald-500 font-bold text-center leading-tight">{label}</div>
        {eta!=null && <div className="text-[9px] text-gray-500 font-mono">~{eta}s remaining</div>}
    </div>
);

const ReviewTool = () => {
    const { useState, useMemo, useRef, useEffect } = React;

    // --- LIB LOADING ---
    useEffect(() => {
        if (!window.jspdf) console.warn("jsPDF not loaded");
        if (!window.pdfjsLib && !document.querySelector('script[src*="pdf.min.js"]')) {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            s.async = true;
            s.onload = () => {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            };
            document.body.appendChild(s);
        }
    }, []);

    // --- DATA ---
    const reviewItems = window.reviewItems || [
         { item: 'Liberator', icon: 'liberator.png' },
         { item: 'Breaker', icon: 'breaker.png' },
         { item: 'Diligence', icon: 'diligence.png' }
    ];
    const rawScores = window.rawScores || {};
    const enemyMap = window.enemyMap || {};
    
    // Fallback objectives list if PHP injection fails
    const objectivesList = window.objectivesList || [
        'hole', 'spore_spewer', 'shrieker_nest', 'research_station', 'broadcast_tower', 
        'fabricator', 'aa_emplacement', 'mortar_emplacement', 'detector_tower', 'stratagem_jammer', 
        'ground_ships_shield', 'ground_ships_body', 'monolith'
    ];

    // --- Dynamic enemy-class ordering: Light < Medium < Heavy < Elite < Class 5 < Class 6 ... ---
    const paramIcons = window.paramIcons || {};
    const CLASS_TIER = { light: 1, medium: 2, heavy: 3, elite: 4 };
    const CLASS_NAME = { 1: 'Light', 2: 'Medium', 3: 'Heavy', 4: 'Elite' };
    const classInfo = (raw) => {
        const c = String(raw || '').trim().toLowerCase();
        if (CLASS_TIER[c]) return { rank: CLASS_TIER[c], label: CLASS_NAME[CLASS_TIER[c]] };
        const num = parseInt((c.match(/\d+/) || [])[0]);
        if (num) return { rank: num, label: CLASS_NAME[num] || ('Class ' + num) };
        return { rank: 900, label: c ? c.replace(/\b\w/g, ch => ch.toUpperCase()) : 'Unclassed' };
    };

    // Objective columns come from the objectives table (dynamic). No hardcoded categories:
    // anything that is neither an enemy stat_group nor an objective falls into "Other".
    const isObjective = (k) =>
        objectivesList.includes(k) ||
        objectivesList.includes(k.replace(/s$/, '')) ||
        objectivesList.some(o => o && k.includes(o));

    // Faction columns shown as icons (../common/icons/<key>.png) with a text fallback.
    const FACTIONS = [
        { key: 'bugs',   label: 'Terminids',   icon: 'bugs.png',   short: 'BUG', color: 'text-emerald-500' },
        { key: 'bots',   label: 'Automatons',  icon: 'bots.png',   short: 'BOT', color: 'text-red-500' },
        { key: 'squids', label: 'Illuminates', icon: 'squids.png', short: 'SQD', color: 'text-blue-500' },
    ];
    const factionHead = (f, size) => (
        <span className="inline-flex items-center justify-center" title={f.label}>
            <img src={`../common/icons/${f.icon}`} className={(size || 'w-5 h-5') + ' object-contain'}
                 onError={e => { e.target.style.display = 'none'; const t = e.target.nextElementSibling; if (t) t.style.display = 'inline'; }} />
            <span className={'text-[9px] font-bold ' + f.color} style={{ display: 'none' }}>{f.short}</span>
        </span>
    );

    // Parameter icon (enemy / objective) with graceful fallback.
    const paramIcon = (key, size) => {
        const ic = paramIcons[String(key).toLowerCase()] || (String(key).toLowerCase().replace(/ /g,'_') + '.png');
        return (
            <span className="inline-flex items-center justify-center shrink-0" title={key}>
                <img src={`../common/icons/${ic}`} className={(size||'w-4 h-4')+' object-contain'}
                     onError={e => { e.target.style.display='none'; const t=e.target.nextElementSibling; if(t) t.style.display='inline-flex'; }} />
                <span className="text-gray-600" style={{display:'none'}}><i className="fas fa-crosshairs text-[9px]"></i></span>
            </span>
        );
    };

    // --- STATE ---
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusMsg, setStatusMsg] = useState('');
    const [progress, setProgress] = useState(null);   // {pct,label,eta} while exporting
    
    // Proposals & Config
    const [proposal1, setProposal1] = useState({ scores: {}, descs: {} });
    const [proposal2, setProposal2] = useState({ scores: {}, descs: {} });
    const [reviewer1, setReviewer1] = useState('Proposal 1');
    const [reviewer2, setReviewer2] = useState('Proposal 2');
    const [mode, setMode] = useState('single');            // 'single' | 'batch'
    const [batchParams, setBatchParams] = useState([]);    // chosen parameter keys (columns)
    const [batchScores, setBatchScores] = useState({});    // { 'ITEMKEY|param': value }
    const [batchNotes, setBatchNotes]   = useState({});    // { 'ITEMKEY|param': note }
    const [batchScores2, setBatchScores2] = useState({});  // reviewer 2's scores
    const [paramSearch, setParamSearch] = useState('');

    const fileInputRef = useRef(null); // For JSON
    const pdfInputRef = useRef(null);  // For PDF

    // --- FILTERING ---
    const filteredItems = useMemo(() => {
        return reviewItems.filter(i => i.item.toLowerCase().includes(searchQuery.toLowerCase()));
    }, [reviewItems, searchQuery]);

    // --- BATCH: master parameter list (enemies + objectives) across every item ---
    const allParams = useMemo(() => {
        const map = {};
        Object.values(rawScores).forEach(byF => {
            FACTIONS.forEach(f => {
                const fs = byF[f.key]; if (!fs) return;
                Object.keys(fs).forEach(k => {
                    if (map[k]) return;
                    const kl = k.toLowerCase();
                    let group, rank;
                    if (enemyMap[kl] != null && enemyMap[kl] !== '') { const info = classInfo(enemyMap[kl]); group = info.label; rank = info.rank; }
                    else if (isObjective(kl)) { group = 'Objectives'; rank = 10000; }
                    else { group = 'Other'; rank = 20000; }
                    map[k] = { key: k, label: k.replace(/_/g,' '), faction: f.key, group, rank };
                });
            });
        });
        return Object.values(map).sort((a,b)=>(a.rank-b.rank)||a.label.localeCompare(b.label));
    }, [rawScores]);
    const paramByKey = useMemo(() => Object.fromEntries(allParams.map(p=>[p.key,p])), [allParams]);
    const filteredParams = useMemo(() => {
        const t = paramSearch.toLowerCase();
        return allParams.filter(p => !batchParams.includes(p.key) && (p.label.toLowerCase().includes(t) || p.group.toLowerCase().includes(t)));
    }, [allParams, paramSearch, batchParams]);
    const toggleParam = (k) => setBatchParams(prev => prev.includes(k) ? prev.filter(x=>x!==k) : [...prev, k]);
    const bScore = (ik, pk) => batchScores[`${ik}|${pk}`] ?? '';
    const setBScore = (ik, pk, v) => setBatchScores(prev => ({...prev, [`${ik}|${pk}`]: v}));
    const bNote  = (ik, pk) => batchNotes[`${ik}|${pk}`] ?? '';
    const setBNote  = (ik, pk, v) => setBatchNotes(prev => ({...prev, [`${ik}|${pk}`]: v}));
    const bScore2 = (ik, pk) => batchScores2[`${ik}|${pk}`] ?? '';
    const setBScore2 = (ik, pk, v) => setBatchScores2(prev => ({...prev, [`${ik}|${pk}`]: v}));
    const curScore = (ik, p) => (rawScores[ik] && rawScores[ik][p.faction] && rawScores[ik][p.faction][p.key]) ?? '-';

    // --- GROUPED TABLE DATA (enemy classes in tier order, then Objectives, then Other) ---
    const { tableRows, groupOrder } = useMemo(() => {
        if (!selectedItem) return { tableRows: {}, groupOrder: [] };
        const itemKey = selectedItem.item.toUpperCase();
        const data = rawScores[itemKey] || { bugs: {}, bots: {}, squids: {} };

        const allKeys = [];
        const seen = new Set();
        FACTIONS.forEach(f => {
            if (data[f.key]) Object.keys(data[f.key]).forEach(k => { if (!seen.has(k)) { seen.add(k); allKeys.push(k); } });
        });

        const grouped = {};
        const rankOf = {};
        allKeys.forEach(k => {
            const kl = k.toLowerCase();
            let group, rank;
            if (enemyMap[kl] != null && enemyMap[kl] !== '') {
                const info = classInfo(enemyMap[kl]);
                group = info.label; rank = info.rank;
            } else if (isObjective(kl)) {
                group = 'Objectives'; rank = 10000;
            } else {
                group = 'Other'; rank = 20000;
            }
            rankOf[group] = rank;
            (grouped[group] = grouped[group] || []).push({
                key: k,
                label: k.replace(/_/g, ' '),
                bugScore:   data.bugs?.[k]   ?? '-',
                botScore:   data.bots?.[k]   ?? '-',
                squidScore: data.squids?.[k] ?? '-'
            });
        });

        const order = Object.keys(grouped).sort((a, b) => (rankOf[a] - rankOf[b]) || a.localeCompare(b));
        return { tableRows: grouped, groupOrder: order };
    }, [selectedItem, rawScores]);

    // --- HANDLERS ---
    const handleItemSelect = (item) => {
        setSelectedItem(item);
        setIsDropdownOpen(false);
        setProposal1({ scores: {}, descs: {} });
        setProposal2({ scores: {}, descs: {} });
    };

    const updateProp = (pNum, type, key, val) => {
        const setter = pNum === 1 ? setProposal1 : setProposal2;
        setter(prev => ({
            ...prev,
            [type]: { ...prev[type], [key]: val }
        }));
    };

    // --- HELPERS ---
    const getImageData = (url, maxSize) => {
        return new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.src = url;
            img.onload = () => {
                let w = img.width, h = img.height;
                if (maxSize && Math.max(w, h) > maxSize) { const sc = maxSize / Math.max(w, h); w = Math.max(1, Math.round(w*sc)); h = Math.max(1, Math.round(h*sc)); }
                const canvas = document.createElement('canvas');
                canvas.width = w; canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => resolve(null);
        });
    };

    // --- EXPORTS ---
    const yieldUI = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 24)));

    const handleExportPDF = async () => {
        if (mode === 'single' && !selectedItem) return alert("Select an item first.");
        if (mode === 'batch' && batchParams.length === 0) return alert("Select parameters first.");
        if (!window.jspdf) return alert("PDF Library not ready.");

        try {
            setStatusMsg('');
            setProgress({ pct: 5, label: 'Preparing\u2026', eta: null });
            await yieldUI();

            const { jsPDF } = window.jspdf;
            const doc = new jsPDF(mode === 'batch' ? { orientation: 'landscape' } : undefined);
            const pageWidth = doc.internal.pageSize.getWidth();
            const logoUrl = '../common/icons/ministry_of_science.png';
            const itemUrl = selectedItem ? `../common/icons/${selectedItem.icon}` : null;

            const jsonPayload = JSON.stringify({
                app: "HelldiversScienceReviewTool", version: "3.4", mode,
                item: selectedItem ? selectedItem.item : null, date: new Date().toISOString(),
                p1: { name: reviewer1, ...proposal1 }, p2: { name: reviewer2, ...proposal2 },
                batchParams, batchScores, batchScores2, batchNotes
            });
            doc.setProperties({
                title: selectedItem ? `Review: ${selectedItem.item}` : `Batch Review (${batchParams.length})`,
                subject: jsonPayload, author: "Ministry of Science", creator: "Democracy Hub"
            });

            setProgress({ pct: 20, label: 'Loading icons\u2026', eta: null });
            await yieldUI();
            const [logoData, itemData] = await Promise.all([
                getImageData(logoUrl),
                itemUrl ? getImageData(itemUrl) : Promise.resolve(null)
            ]);

            if (logoData) doc.addImage(logoData, 'PNG', 10, 10, 20, 20);
            doc.setFontSize(16); doc.setTextColor(234, 179, 8);
            doc.text("MINISTRY OF SCIENCE", 35, 18);
            doc.setFontSize(10); doc.setTextColor(80, 80, 80);
            const now = new Date();
            const dateStr = `${now.getFullYear()}/${(now.getMonth()+1).toString().padStart(2,'0')}/${now.getDate().toString().padStart(2,'0')}`;
            const timeStr = `${now.getHours().toString().padStart(2,'0')}${now.getMinutes().toString().padStart(2,'0')}`;
            doc.text(mode === 'batch' ? `Batch Review: ${batchParams.length} parameter${batchParams.length!==1?'s':''}` : `Official Review: ${selectedItem.item}`, 35, 24);
            doc.text(`Reference: ${dateStr}-${timeStr}`, 35, 29);
            if (itemData) doc.addImage(itemData, 'PNG', pageWidth - 30, 10, 20, 20);

            if (mode === 'batch') {
                const uniqueIcons = [...new Set(reviewItems.map(i => i.icon).filter(Boolean))];
                const iconMap = {}; let loaded = 0;
                await Promise.all(uniqueIcons.map(async ic => {
                    iconMap[ic] = await getImageData(`../common/icons/${ic}`, 24);   // downscaled -> tiny PDF
                    loaded++;
                    if (loaded % 25 === 0) setProgress({ pct: 20 + Math.round(loaded / uniqueIcons.length * 18), label: `Loading icons ${loaded}/${uniqueIcons.length}`, eta: null });
                }));

                setProgress({ pct: 40, label: 'Preparing rows\u2026', eta: null });
                await yieldUI();
                const r1Lbl = (reviewer1 || 'R1').slice(0, 10), r2Lbl = (reviewer2 || 'R2').slice(0, 10);
                const head = [
                    [{ content: 'Item', rowSpan: 2, styles: { valign: 'middle' } },
                     ...batchParams.map(pk => ({ content: ((paramByKey[pk]||{}).label || pk).toUpperCase(), colSpan: 4, styles: { halign: 'center' } }))],
                    [].concat(...batchParams.map(() => [
                        { content: 'Cur',  styles: { halign: 'center' } },
                        { content: r1Lbl, styles: { halign: 'center', textColor: [200,100,0] } },
                        { content: r2Lbl, styles: { halign: 'center', textColor: [0,150,200] } },
                        { content: 'Note', styles: { halign: 'left' } }
                    ]))
                ];
                const body = reviewItems.map(it => {
                    const ik = it.item.toUpperCase();
                    const row = [it.item];
                    batchParams.forEach(pk => {
                        const p = paramByKey[pk] || {}; const cur = curScore(ik, p);
                        row.push({ content: cur === '-' ? '' : String(cur), styles: { halign: 'center', textColor: [120,120,120] } });
                        row.push({ content: bScore(ik, pk) || '',  styles: { halign: 'center', textColor: [200,100,0], fontStyle: 'bold' } });
                        row.push({ content: bScore2(ik, pk) || '', styles: { halign: 'center', textColor: [0,150,200], fontStyle: 'bold' } });
                        row.push({ content: bNote(ik, pk) || '',   styles: { halign: 'left',   textColor: [0,0,0] } });
                    });
                    return row;
                });
                const cols = { 0: { cellWidth: 30, fontStyle: 'bold', valign: 'middle', textColor: [0,0,0], cellPadding: { left: 6, top: 1, right: 1, bottom: 1 } } };
                batchParams.forEach((_, i) => { const b = 1 + i*4; cols[b] = { cellWidth: 7, halign: 'center' }; cols[b+1] = { cellWidth: 8, halign: 'center' }; cols[b+2] = { cellWidth: 8, halign: 'center' }; cols[b+3] = { cellWidth: 'auto' }; });

                setProgress({ pct: 45, label: 'Rendering table\u2026', eta: Math.max(1, Math.round(reviewItems.length * batchParams.length / 700)) });
                await yieldUI();
                doc.autoTable({
                    startY: 40, head, body, theme: 'grid',
                    styles: { fontSize: 6, cellPadding: 1, overflow: 'linebreak', textColor: [0,0,0], lineColor: [210,210,210] },
                    headStyles: { fillColor: [0,0,0], textColor: [255,255,255], fontSize: 6, halign: 'center' },
                    margin: { left: 8, right: 8 },
                    columnStyles: cols,
                    didDrawCell: (d) => {
                        if (d.section === 'body' && d.column.index === 0) {
                            const it = reviewItems[d.row.index]; const ic = it && iconMap[it.icon];
                            if (ic) { try { doc.addImage(ic, 'PNG', d.cell.x + 0.8, d.cell.y + (d.cell.height - 4.5)/2, 4.5, 4.5); } catch(e){} }
                        }
                    }
                });
            } else {
                const body = [];
                groupOrder.forEach(group => {
                    if (tableRows[group] && tableRows[group].length > 0) {
                        body.push([{ content: group.toUpperCase(), colSpan: 8, styles: { fillColor: [20,20,20], textColor: [255,150,0], fontStyle: 'bold' } }]);
                        tableRows[group].forEach(row => {
                            body.push([row.label, row.bugScore, row.botScore, row.squidScore,
                                proposal1.scores[row.key] || '', proposal1.descs[row.key] || '',
                                proposal2.scores[row.key] || '', proposal2.descs[row.key] || '']);
                        });
                    }
                });
                setProgress({ pct: 45, label: 'Rendering table\u2026', eta: 1 });
                await yieldUI();
                doc.autoTable({
                    startY: 40,
                    head: [['Parameter', 'Bug', 'Bot', 'Squ', reviewer1, 'Reason', reviewer2, 'Reason']],
                    body, theme: 'grid',
                    styles: { fontSize: 7, cellPadding: 2, overflow: 'linebreak' },
                    headStyles: { fillColor: [0,0,0], textColor: [255,255,255] },
                    margin: { left: 10, right: 10 },
                    columnStyles: {
                        0: { cellWidth: 25, fontStyle: 'bold' },
                        1: { cellWidth: 8, halign: 'center' }, 2: { cellWidth: 8, halign: 'center' }, 3: { cellWidth: 8, halign: 'center' },
                        4: { cellWidth: 12, halign: 'center', textColor: [200,100,0] }, 5: { cellWidth: 'auto' },
                        6: { cellWidth: 12, halign: 'center', textColor: [0,150,200] }, 7: { cellWidth: 'auto' }
                    }
                });
            }

            setProgress({ pct: 90, label: 'Finalising\u2026', eta: null });
            await yieldUI();
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(6); doc.setTextColor(150);
                doc.text("Source data embedded in document metadata. Upload this PDF to the Review Tool to restore session.", pageWidth / 2, doc.internal.pageSize.getHeight() - 5, { align: 'center' });
            }
            const safeDate = dateStr.replace(/\//g, '-');
            const fname = mode === 'batch' ? `${safeDate}-${timeStr} batch review.pdf` : `${safeDate}-${timeStr} ${selectedItem.item}.pdf`;
            doc.save(fname);

            setProgress({ pct: 100, label: 'Done', eta: null });
            setTimeout(() => { setProgress(null); setStatusMsg('PDF Exported!'); setTimeout(() => setStatusMsg(''), 2500); }, 400);
        } catch (err) {
            console.error(err);
            setProgress(null);
            setStatusMsg('Export failed \u2014 see console.');
            setTimeout(() => setStatusMsg(''), 4000);
        }
    };

    const sessionPayload = () => ({
        app: "HelldiversScienceReviewTool", version: "3.4", date: new Date().toISOString(),
        mode, reviewer1, reviewer2,
        item: selectedItem ? selectedItem.item : null, proposal1, proposal2,
        batchParams, batchScores, batchScores2, batchNotes
    });

    const handleExportJSON = () => {
        if (!selectedItem && batchParams.length === 0) return alert("Nothing to export yet.");
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessionPayload()));
        const dl = document.createElement('a');
        dl.setAttribute("href", dataStr);
        const fname = mode === 'batch' ? `review_batch_${batchParams.length}param.json` : `review_${selectedItem ? selectedItem.item : 'session'}.json`;
        dl.setAttribute("download", fname);
        document.body.appendChild(dl); dl.click(); dl.remove();
    };

    const handleImportJSON = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = (evt) => {
            try {
                const d = JSON.parse(evt.target.result);
                loadData(d);
            } catch(err) { alert("Invalid File"); }
        };
        r.readAsText(file);
        e.target.value = '';
    };

    // --- PDF IMPORT LOGIC ---
    const handleImportPDF = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!window.pdfjsLib) {
            alert("PDF Library loading... please wait a moment.");
            return;
        }

        setStatusMsg("Reading PDF Metadata...");
        const reader = new FileReader();
        reader.onload = async function() {
            try {
                const typedarray = new Uint8Array(this.result);
                const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
                const metadata = await pdf.getMetadata();
                
                if (metadata && metadata.info && metadata.info.Subject) {
                    try {
                        const jsonStr = metadata.info.Subject;
                        if (jsonStr.includes("HelldiversScienceReviewTool")) {
                            const data = JSON.parse(jsonStr);
                            loadData(data);
                            setStatusMsg("Data Restored Successfully!");
                            setTimeout(() => setStatusMsg(""), 3000);
                        } else {
                            throw new Error("Metadata found but not formatted correctly.");
                        }
                    } catch (parseErr) {
                        console.error(parseErr);
                        alert("Could not extract valid session data from this PDF.");
                        setStatusMsg("");
                    }
                } else {
                    alert("No embedded session data found in this PDF.");
                    setStatusMsg("");
                }
            } catch (err) {
                console.error(err);
                alert("Error reading PDF.");
                setStatusMsg("");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = '';
    };

    const loadData = (d) => {
        if(d.p1?.name) setReviewer1(d.p1.name); else if(d.reviewer1) setReviewer1(d.reviewer1);
        if(d.p2?.name) setReviewer2(d.p2.name); else if(d.reviewer2) setReviewer2(d.reviewer2);
        if(Array.isArray(d.batchParams)) setBatchParams(d.batchParams);
        if(d.batchScores && typeof d.batchScores === 'object') setBatchScores(d.batchScores);
        if(d.batchNotes && typeof d.batchNotes === 'object') setBatchNotes(d.batchNotes);
        if(d.batchScores2 && typeof d.batchScores2 === 'object') setBatchScores2(d.batchScores2);
        if(d.item) {
            const i = reviewItems.find(x => x.item === d.item);
            if(i) {
                setSelectedItem(i);
                setProposal1(d.p1 || d.proposal1 || {scores:{}, descs:{}});
                setProposal2(d.p2 || d.proposal2 || {scores:{}, descs:{}});
            } else if(!(Array.isArray(d.batchParams) && d.batchParams.length)) {
                alert("Item not found in current database: " + d.item);
            }
        }
        if(d.mode) setMode(d.mode);
        else if(Array.isArray(d.batchParams) && d.batchParams.length) setMode('batch');
    };

    return (
        <div className="flex h-full w-full font-sans border-t border-gray-800">
            {/* SIDEBAR */}
            <div className="w-80 flex-shrink-0 bg-black border-r border-gray-800 flex flex-col z-20">
                <div className="p-4 border-b border-gray-800">
                    <h1 className="t-subhead mb-1">Review Terminal</h1>
                    <p className="text-[10px] text-gray-500 font-mono">MINISTRY OF SCIENCE // V.3.4</p>
                    <div className="mt-3 flex gap-1 bg-[#0a0a0a] border border-gray-800 rounded p-1">
                        {[['single','Single','fa-box-open'],['batch','Batch','fa-layer-group']].map(m=>(
                            <button key={m[0]} onClick={()=>setMode(m[0])}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded text-[10px] font-bold uppercase tracking-wide transition-colors ${mode===m[0]?'bg-amber-500/15 text-amber-400':'text-gray-500 hover:text-gray-300'}`}>
                                <i className={`fas ${m[2]} text-[10px]`}></i>{m[1]}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="p-4 space-y-4 flex-grow overflow-y-auto">
                    {/* CONFIGURATION */}
                    <div className="terminal-card p-3 mb-2 space-y-3">
                         <label className="text-[10px] font-bold text-gray-500 uppercase block text-center border-b border-gray-800 pb-1">Configuration</label>
                         <div>
                            <label className="text-[9px] text-amber-600 uppercase font-bold block mb-1">P1 Reviewer Name</label>
                            <input type="text" className="w-full bg-[#111] border border-gray-700 rounded p-1 text-xs text-amber-500 focus:border-amber-500 outline-none" value={reviewer1} onChange={e => setReviewer1(e.target.value)} />
                         </div>
                         <div>
                            <label className="text-[9px] text-cyan-600 uppercase font-bold block mb-1">P2 Reviewer Name</label>
                            <input type="text" className="w-full bg-[#111] border border-gray-700 rounded p-1 text-xs text-cyan-500 focus:border-cyan-500 outline-none" value={reviewer2} onChange={e => setReviewer2(e.target.value)} />
                         </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="terminal-card p-3 mb-2">
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-2 text-center border-b border-gray-800 pb-1">Session Actions</label>
                        <div className="grid grid-cols-2 gap-2 mb-2">
                            <button onClick={() => fileInputRef.current.click()} className="btn-standard btn-type-3 text-xs !min-w-0 flex flex-col gap-1 h-auto py-2" title="Restore Data from JSON">
                                <i className="fas fa-file-code text-lg"></i>
                                <span className="text-[9px]">IMPORT JSON</span>
                            </button>
                            <button onClick={() => pdfInputRef.current.click()} className="btn-standard btn-type-3 text-xs !min-w-0 flex flex-col gap-1 h-auto py-2" title="Restore Data from PDF Metadata">
                                <i className="fas fa-file-pdf text-lg"></i>
                                <span className="text-[9px]">RESTORE PDF</span>
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <button onClick={handleExportJSON} className="btn-standard btn-type-2 text-xs !min-w-0 flex flex-col gap-1 h-auto py-2" title="Save Data">
                                <i className="fas fa-download text-lg"></i>
                                <span className="text-[9px]">SAVE JSON</span>
                            </button>
                            <button onClick={handleExportPDF} className="btn-standard btn-type-1 text-xs !min-w-0 flex flex-col gap-1 h-auto py-2" title="Print Report & Embed Data">
                                <i className="fas fa-file-pdf text-lg"></i>
                                <span className="text-[9px]">EXPORT PDF</span>
                            </button>
                        </div>
                        <input type="file" ref={fileInputRef} className="hidden" accept=".json" onChange={handleImportJSON} />
                        <input type="file" ref={pdfInputRef} className="hidden" accept=".pdf" onChange={handleImportPDF} />
                        
                        {progress ? <RingsLoader pct={progress.pct} label={progress.label} eta={progress.eta} /> : (statusMsg && <div className="mt-2 text-center text-[10px] text-emerald-500 font-bold">{statusMsg}</div>)}
                    </div>

                    {/* PARAMETERS (batch mode) */}
                    {mode === 'batch' && (
                    <div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Parameters ({batchParams.length})</label>
                        {batchParams.length > 0 && (
                            <div className="flex flex-wrap gap-1 mb-2">
                                {batchParams.map(k => (
                                    <span key={k} className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[9px] uppercase px-1.5 py-0.5 rounded">
                                        {paramIcon(k,'w-3 h-3')}<span className="truncate max-w-[80px]">{(paramByKey[k]||{}).label||k}</span>
                                        <i className="fas fa-times cursor-pointer hover:text-white" onClick={()=>toggleParam(k)}></i>
                                    </span>
                                ))}
                            </div>
                        )}
                        <input type="text" className="w-full bg-gray-900 text-white text-xs p-2 rounded border border-gray-700 focus:border-amber-500 outline-none mb-1" placeholder="Search parameters..." value={paramSearch} onChange={e=>setParamSearch(e.target.value)} />
                        <div className="bg-black border border-gray-800 rounded max-h-72 overflow-y-auto">
                            {filteredParams.length === 0 ? (
                                <div className="text-[10px] text-gray-600 text-center py-3">No matches</div>
                            ) : filteredParams.map(p => (
                                <div key={p.key} onClick={()=>toggleParam(p.key)} className="flex items-center gap-2 p-1.5 hover:bg-[#1a1a1a] cursor-pointer border-b border-[#111] last:border-0">
                                    {paramIcon(p.key,'w-5 h-5')}
                                    <span className="text-[11px] text-gray-300 uppercase truncate flex-grow">{p.label}</span>
                                    <span className="text-[8px] text-gray-600 uppercase">{p.group}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                    )}
                    {/* SUBJECT ITEM (single mode) */}
                    {mode === 'single' && (<div>
                        <label className="text-[10px] font-bold text-gray-500 uppercase block mb-1">Subject Item</label>
                        <div 
                            className={`flex items-center justify-between w-full h-12 px-3 bg-[#0a0a0a] border rounded cursor-pointer transition-colors hover:bg-[#1a1a1a] ${isDropdownOpen ? 'border-amber-500' : 'border-gray-700'}`}
                            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        >
                            <div className="flex items-center overflow-hidden">
                                <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center mr-3 bg-gray-900 rounded border border-gray-800">
                                    {selectedItem ? <img src={`../common/icons/${selectedItem.icon}`} className="w-full h-full object-contain" /> : <i className="fas fa-box-open text-gray-700"></i>}
                                </div>
                                <span className={`text-sm font-bold uppercase ${selectedItem ? 'text-white' : 'text-gray-500'}`}>{selectedItem ? selectedItem.item : "Select Item..."}</span>
                            </div>
                            <i className="fas fa-chevron-down text-xs text-gray-600 ml-2"></i>
                        </div>

                        {/* DROPDOWN MENU */}
                        {isDropdownOpen && (
                            <div className="mt-1 bg-black border border-gray-700 rounded shadow-xl max-h-60 overflow-y-auto z-50 relative">
                                <div className="p-2 sticky top-0 bg-black border-b border-gray-800 z-10">
                                    <input 
                                        autoFocus
                                        type="text" 
                                        className="w-full bg-gray-900 text-white text-xs p-2 rounded border border-gray-700 focus:border-amber-500 outline-none" 
                                        placeholder="Search..." 
                                        value={searchQuery} 
                                        onChange={(e) => setSearchQuery(e.target.value)} 
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                </div>
                                {filteredItems.map(item => (
                                    <div key={item.item} onClick={() => handleItemSelect(item)} className="flex items-center p-2 hover:bg-[#262626] cursor-pointer border-b border-[#111] last:border-0">
                                        <img src={`../common/icons/${item.icon}`} className="w-6 h-6 mr-3 object-contain opacity-70" />
                                        <span className="text-xs text-gray-300 uppercase font-medium">{item.item}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>)}
                </div>
            </div>

            {/* MAIN CONTENT TABLE */}
            <div className="flex-grow flex flex-col bg-[#0c0c0c] overflow-hidden relative">
                <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

                {mode === 'batch' ? (
                    batchParams.length === 0 ? (
                        <div className="flex items-center justify-center h-full text-gray-700 flex-col">
                            <i className="fas fa-layer-group text-4xl mb-4 opacity-20"></i>
                            <span className="text-xs font-mono uppercase tracking-widest">Select parameters to review</span>
                        </div>
                    ) : (
                        <div className="flex flex-col h-full z-10">
                            <div className="grid gap-1 bg-[#0a0a0a] border-b border-gray-800 p-1 text-[10px] font-bold text-gray-500 uppercase sticky top-0"
                                 style={{gridTemplateColumns:`180px repeat(${batchParams.length}, minmax(300px,1fr))`}}>
                                <div className="pl-2 flex items-center">Item</div>
                                {batchParams.map(pk => { const p = paramByKey[pk]||{key:pk,label:pk,group:''}; return (
                                    <div key={pk} className="flex items-center justify-center gap-1 border-l border-gray-800 px-1 text-center text-gray-300" title={p.label}>
                                        {paramIcon(pk,'w-4 h-4')}<span className="truncate">{p.label}</span><span className="text-[8px] text-gray-600 normal-case">cur · r1 · r2 · note</span>
                                    </div>
                                );})}
                            </div>
                            <div className="overflow-y-auto thin-scrollbar flex-grow pb-20 bg-[#0c0c0c]">
                                {reviewItems.map(it => { const ik = it.item.toUpperCase(); return (
                                    <div key={it.item} className="grid gap-1 border-b border-[#1a1a1a] hover:bg-white/5 items-center min-h-[34px]"
                                         style={{gridTemplateColumns:`180px repeat(${batchParams.length}, minmax(300px,1fr))`}}>
                                        <div className="pl-2 flex items-center gap-2">
                                            <img src={`../common/icons/${it.icon}`} className="w-5 h-5 object-contain opacity-70 shrink-0" onError={e=>e.target.style.opacity=0.15} />
                                            <span className="text-[10px] text-gray-300 font-medium uppercase break-words leading-tight">{it.item}</span>
                                        </div>
                                        {batchParams.map(pk => { const p = paramByKey[pk]||{key:pk,faction:'bugs'}; const cur = curScore(ik,p); return (
                                            <div key={pk} className="border-l border-gray-800 h-full flex items-center gap-1 px-1">
                                                <span className={`w-5 text-center text-[10px] font-mono shrink-0 ${cur!=='-'?'text-gray-400':'text-gray-700'}`} title="current score">{cur}</span>
                                                <input type="text" title={reviewer1} className="w-8 shrink-0 bg-black/30 text-center text-amber-200 text-[10px] py-0.5 rounded focus:bg-gray-800 outline-none border border-transparent focus:border-amber-500/40" placeholder="r1" value={bScore(ik,pk)} onChange={e=>setBScore(ik,pk,e.target.value)} />
                                                <input type="text" title={reviewer2} className="w-8 shrink-0 bg-black/30 text-center text-cyan-200 text-[10px] py-0.5 rounded focus:bg-gray-800 outline-none border border-transparent focus:border-cyan-500/40" placeholder="r2" value={bScore2(ik,pk)} onChange={e=>setBScore2(ik,pk,e.target.value)} />
                                                <input type="text" title="note" className="flex-1 min-w-0 bg-transparent text-gray-400 text-[10px] px-1 focus:text-white focus:bg-gray-800/50 outline-none rounded" placeholder="note..." value={bNote(ik,pk)} onChange={e=>setBNote(ik,pk,e.target.value)} />
                                            </div>
                                        );})}
                                    </div>
                                );})}
                            </div>
                        </div>
                    )
                ) : !selectedItem ? (
                    <div className="flex items-center justify-center h-full text-gray-700 flex-col">
                        <i className="fas fa-terminal text-4xl mb-4 opacity-20"></i>
                        <span className="text-xs font-mono uppercase tracking-widest">Awaiting Item Selection</span>
                    </div>
                ) : (
                    <div className="flex flex-col h-full z-10">
                        {/* Table Header */}
                        <div className="grid grid-cols-[140px_40px_40px_40px_50px_1fr_50px_1fr] gap-1 bg-[#0a0a0a] border-b border-gray-800 p-1 text-[10px] font-bold text-gray-500 uppercase sticky top-0">
                            <div className="pl-2 flex items-center">Parameter</div>
                            <div className="flex items-center justify-center">{factionHead(FACTIONS[0])}</div>
                            <div className="flex items-center justify-center">{factionHead(FACTIONS[1])}</div>
                            <div className="flex items-center justify-center">{factionHead(FACTIONS[2])}</div>
                            <div className="flex items-center justify-center text-amber-500 border-l border-gray-800 truncate px-1" title={reviewer1}>P1</div>
                            <div className="flex items-center pl-2">Note 1</div>
                            <div className="flex items-center justify-center text-cyan-500 border-l border-gray-800 truncate px-1" title={reviewer2}>P2</div>
                            <div className="flex items-center pl-2">Note 2</div>
                        </div>

                        {/* Table Body */}
                        <div className="overflow-y-auto thin-scrollbar flex-grow pb-20 bg-[#0c0c0c]">
                            {groupOrder.map(group => {
                                if(!tableRows[group] || tableRows[group].length === 0) return null;
                                return (
                                    <React.Fragment key={group}>
                                        <div className="bg-[#111] text-amber-500 text-[10px] font-black uppercase px-2 py-1 border-y border-gray-800 sticky top-0 z-10">
                                            {group}
                                        </div>
                                        {tableRows[group].map(row => (
                                            <div key={row.key} className="grid grid-cols-[140px_40px_40px_40px_50px_1fr_50px_1fr] gap-1 border-b border-[#1a1a1a] hover:bg-white/5 items-center min-h-[30px]">
                                                <div className="pl-2 text-[10px] text-gray-300 font-medium truncate flex items-center gap-1.5" title={row.label}>{paramIcon(row.key,'w-4 h-4')}<span className="truncate">{row.label}</span></div>
                                                
                                                <div className={`text-[10px] text-center font-mono ${row.bugScore !== '-' ? 'text-gray-300 font-bold' : 'text-gray-600'}`}>{row.bugScore}</div>
                                                <div className={`text-[10px] text-center font-mono ${row.botScore !== '-' ? 'text-gray-300 font-bold' : 'text-gray-600'}`}>{row.botScore}</div>
                                                <div className={`text-[10px] text-center font-mono ${row.squidScore !== '-' ? 'text-gray-300 font-bold' : 'text-gray-600'}`}>{row.squidScore}</div>

                                                {/* P1 */}
                                                <div className="bg-black/30 border-l border-gray-800 h-full flex items-center justify-center p-0.5">
                                                    <input type="text" className="w-full bg-transparent text-center text-amber-200 text-[10px] focus:bg-gray-800 outline-none" placeholder="-" value={proposal1.scores[row.key] || ''} onChange={(e) => updateProp(1, 'scores', row.key, e.target.value)} />
                                                </div>
                                                <div className="h-full flex items-center p-0.5">
                                                    <input type="text" className="w-full bg-transparent text-gray-400 text-[10px] px-1 focus:text-white outline-none" placeholder="..." value={proposal1.descs[row.key] || ''} onChange={(e) => updateProp(1, 'descs', row.key, e.target.value)} />
                                                </div>

                                                {/* P2 */}
                                                <div className="bg-black/30 border-l border-gray-800 h-full flex items-center justify-center p-0.5">
                                                    <input type="text" className="w-full bg-transparent text-center text-cyan-200 text-[10px] focus:bg-gray-800 outline-none" placeholder="-" value={proposal2.scores[row.key] || ''} onChange={(e) => updateProp(2, 'scores', row.key, e.target.value)} />
                                                </div>
                                                <div className="h-full flex items-center p-0.5">
                                                    <input type="text" className="w-full bg-transparent text-gray-400 text-[10px] px-1 focus:text-white outline-none" placeholder="..." value={proposal2.descs[row.key] || ''} onChange={(e) => updateProp(2, 'descs', row.key, e.target.value)} />
                                                </div>
                                            </div>
                                        ))}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

window.ReviewTool = ReviewTool;