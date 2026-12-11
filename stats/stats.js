/**
 * TACTICAL STATISTICS CONTROLLER
 * Orchestrates view switching and lazy-loads sub-modules.
 */

import { init as initGameDataView } from './game_data_view.js';
import { init as initFieldStatsView } from './field_stats_view.js';
import { load as loadObjectiveData } from './objective_data_view.js';
import { load as loadSiegeReadyData } from './armour_passive_stats.js';
import { load as loadNoiseData } from './noise_view.js';
import { init as initEnemyStatsView } from './enemy_stats_view.js';

document.addEventListener("DOMContentLoaded", function () {
    // Registry of available data views
    const views = {
        'game': { 
            btn: document.querySelector('[data-target="game"]'), 
            container: document.getElementById('game-view'), 
            loader: initGameDataView 
        },
        'enemy': {
            btn: document.querySelector('[data-target="enemy"]'),
            container: document.getElementById('enemy-view'),
            loader: initEnemyStatsView
        },
        'field': { 
            btn: document.querySelector('[data-target="field"]'), 
            container: document.getElementById('field-view'), 
            loader: initFieldStatsView 
        },
        'noise': { 
            btn: document.querySelector('[data-target="noise"]'), 
            container: document.getElementById('noise-view'), 
            loader: loadNoiseData 
        },
        'objective': { 
            btn: document.querySelector('[data-target="objective"]'), 
            container: document.getElementById('objective-view'), 
            loader: loadObjectiveData 
        },
        'siege': { 
            btn: document.querySelector('[data-target="siege"]'), 
            container: document.getElementById('siege-view'), 
            loader: loadSiegeReadyData 
        }
    };

    /**
     * Executes tactical view switching
     * @param {string} targetKey 
     */
    const switchView = (targetKey) => {
        const target = views[targetKey];
        if (!target) return;

        // Reset UI state for all views
        Object.values(views).forEach(v => {
            v.btn.classList.remove('active');
            v.container.classList.add('hidden');
            v.container.classList.remove('active');
        });

        // Activate target view
        target.btn.classList.add('active');
        target.container.classList.remove('hidden');
        
        // Use animation frame for smooth opacity fade
        requestAnimationFrame(() => {
            target.container.classList.add('active');
        });

        // lazy-load data for the view if not already established
        if (target.loader && !target.container.dataset.loaded) {
            target.loader();
            target.container.dataset.loaded = 'true';
        }
    };

    // Attach interaction listeners to navigation links
    Object.keys(views).forEach(key => {
        views[key].btn.addEventListener('click', () => switchView(key));
    });

    // Default Initialization: Load Game Data Profile
    initGameDataView();
});