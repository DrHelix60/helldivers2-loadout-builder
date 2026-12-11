/**
 * team_charts.jsx
 * Centralized Chart.js engine for the Squad Analyser.
 * Implements smooth data mutation to prevent jarring redraws.
 */

window.TeamChartEngine = {
    init: function(refs) {
        if (typeof Chart === 'undefined') {
            console.error("TeamChartEngine: Chart.js is not loaded.");
            return null;
        }
        if (typeof ChartDataLabels !== 'undefined') Chart.register(ChartDataLabels);

        const CHART_COLORS = ['#FBBF24', '#3B82F6', '#10B981', '#EC4899'];
        const CHART_LABELS = ['AL', 'AM', 'AH', 'SURV', 'UTIL', 'CTRL', 'TAC'];
        
        const interFont = { family: 'Inter, sans-serif', size: 9, weight: 'bold' };
        const interFontSm = { family: 'Inter, sans-serif', size: 7, weight: 'bold' };

        const teamOpts = (withLabels) => ({
            responsive: true, maintainAspectRatio: false, 
            animation: { duration: 600, easing: 'easeOutQuart' },
            scales: {
                r: {
                    suggestedMin: 0, suggestedMax: 15,
                    grid: { color: 'rgba(255,255,255,0.06)' },
                    angleLines: { color: 'rgba(255,255,255,0.10)' },
                    ticks: { display: false },
                    pointLabels: { color: '#94a3b8', font: interFont }
                }
            },
            plugins: {
                legend: { display: false },
                datalabels: {
                    display: withLabels, color: '#fff',
                    backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 3,
                    padding: { top: 2, bottom: 2, left: 4, right: 4 },
                    font: interFont,
                    formatter: v => v > 0 ? v.toFixed(1) : ''
                }
            }
        });

        const slotOpts = () => ({
            responsive: true, maintainAspectRatio: false, 
            animation: { duration: 600, easing: 'easeOutQuart' },
            scales: {
                r: {
                    suggestedMin: 0, suggestedMax: 15,
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    angleLines: { color: 'rgba(255,255,255,0.08)' },
                    ticks: { display: false },
                    pointLabels: { display: true, color: '#475569', font: interFontSm }
                }
            },
            plugins: { legend: { display: false }, datalabels: { display: false } }
        });

        const instances = { slots: [null, null, null, null] };

        // Pre-allocate exactly 4 datasets for smooth morphing
        const initCombinedDatasets = CHART_COLORS.map(color => ({
            label: '',
            data: [0,0,0,0,0,0,0],
            borderColor: color,
            backgroundColor: `${color}22`,
            borderWidth: 2,
            pointRadius: 2,
            hidden: true
        }));

        if (refs.combined) {
            instances.combined = new Chart(refs.combined, { 
                type: 'radar', 
                data: { labels: CHART_LABELS, datasets: initCombinedDatasets }, 
                options: teamOpts(false) 
            });
        }

        if (refs.summed) {
            instances.summed = new Chart(refs.summed, { 
                type: 'radar', 
                data: { labels: CHART_LABELS, datasets: [{ data: [0,0,0,0,0,0,0], borderColor: '#A78BFA', backgroundColor: '#A78BFA33', borderWidth: 2 }] }, 
                options: teamOpts(true) 
            });
        }

        if (refs.slots && Array.isArray(refs.slots)) {
            refs.slots.forEach((ref, i) => {
                if (ref) {
                    instances.slots[i] = new Chart(ref, {
                        type: 'radar',
                        data: { labels: CHART_LABELS, datasets: [{ data: [0,0,0,0,0,0,0], borderColor: CHART_COLORS[i], backgroundColor: `${CHART_COLORS[i]}18`, borderWidth: 1.5, pointRadius: 1.5 }] },
                        options: slotOpts()
                    });
                }
            });
        }

        return instances;
    },

    update: function(instances, stats) {
        if (!stats || !instances) return;

        // Smooth dataset morphing (finds existing matching line and moves the points)
        if (instances.combined && stats.combinedDatasets) {
            const chart = instances.combined;
            chart.data.datasets.forEach(ds => {
                ds.data = [0,0,0,0,0,0,0];
                ds.hidden = true;
            });
            stats.combinedDatasets.forEach(activeDs => {
                const targetIdx = chart.data.datasets.findIndex(ds => ds.borderColor === activeDs.borderColor);
                if (targetIdx !== -1) {
                    chart.data.datasets[targetIdx].data = activeDs.data;
                    chart.data.datasets[targetIdx].label = activeDs.label;
                    chart.data.datasets[targetIdx].hidden = false;
                }
            });
            chart.update();
        }

        if (instances.summed && stats.summedMetrics) {
            instances.summed.data.datasets[0].data = stats.summedMetrics;
            instances.summed.update();
        }

        if (stats.individualMetrics && instances.slots) {
            stats.individualMetrics.forEach((m, i) => {
                if (instances.slots[i]) {
                    instances.slots[i].data.datasets[0].data = m || [0,0,0,0,0,0,0];
                    instances.slots[i].update();
                }
            });
        }
    },

    destroy: function(instances) {
        if (!instances) return;
        if (instances.combined) instances.combined.destroy();
        if (instances.summed) instances.summed.destroy();
        if (instances.slots) instances.slots.forEach(c => c && c.destroy());
    }
};