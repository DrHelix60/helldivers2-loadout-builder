/**
 * share_manager.jsx
 * High-Density Compression (Positional Array Encoding)
 * Uses URL-safe Base64 to keep links short and robust.
 * Updated: Fixed enemyCase parsing and removed auto-fill so empty slots stay empty.
 */

// Positional order for array-based encoding
const SLOT_ORDER = ['primary', 'secondary', 'grenade', 'strat1', 'strat2', 'strat3', 'strat4', 'armour', 'booster'];

const useShareManager = () => {

    /**
     * Encodes a string to URL-safe Base64
     */
    const toUrlSafeB64 = (str) => {
        return btoa(str)
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    };

    /**
     * Decodes URL-safe Base64 back to a string
     */
    const fromUrlSafeB64 = (base64) => {
        let b64 = base64.replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        return atob(b64);
    };

    /**
     * Generates a high-density share link.
     * Payload structure: [factionIndex, caseName, ...itemIdentifiers]
     */
    const generateShareLink = (loadout, faction, enemyCase, FACTIONS) => {
        const payload = [
            FACTIONS.indexOf(faction),
            enemyCase,
            ...SLOT_ORDER.map(slotId => loadout[slotId]?.item || null)
        ];

        try {
            const json = JSON.stringify(payload);
            const encoded = toUrlSafeB64(json);
            return `?v=${encoded}`;
        } catch (e) {
            console.error("Share generation failed", e);
            return null;
        }
    };

    /**
     * Parses the compact URL parameters to restore state.
     */
    const parseShareUrl = (data, FACTIONS, SLOT_DEFS) => {
        const params = new URLSearchParams(window.location.search);
        const vParam = params.get('v');

        if (!vParam) return null;

        try {
            const json = fromUrlSafeB64(vParam);
            const payload = JSON.parse(json);

            if (!Array.isArray(payload)) return null;

            const fIndex = payload[0];
            const restoredFaction = FACTIONS[fIndex] || 'bugs';
            
            // Directly use the string saved in the payload (avoids validation against missing lists)
            const restoredCase = typeof payload[1] === 'string' ? payload[1] : null;

            // Initialize all slots to null first, so they stay empty if they aren't in the URL
            const restoredLoadout = {};
            SLOT_ORDER.forEach(slot => restoredLoadout[slot] = null);

            SLOT_ORDER.forEach((slotId, index) => {
                const identifier = payload[index + 2];
                if (!identifier) return;

                const slotDef = SLOT_DEFS.find(s => s.id === slotId);
                if (!slotDef) return;

                const items = data.allItems[restoredFaction]?.[slotDef.type] || [];
                // Match by item name first (most reliable), fallback to loose ID comparison
                const itemObj = items.find(i => i.item === identifier) || items.find(i => String(i.id) === String(identifier));
                
                if (itemObj) restoredLoadout[slotId] = itemObj;
            });

            return {
                faction: restoredFaction,
                enemyCase: restoredCase,
                loadout: restoredLoadout
            };
        } catch (e) {
            console.error("Failed to parse compact link:", e);
            return null;
        }
    };

    return { generateShareLink, parseShareUrl };
};

window.useShareManager = useShareManager;