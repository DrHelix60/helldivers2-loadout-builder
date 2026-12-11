window.SEAF_DATA = {
  units: [
    {
      role: 'SEAF Squad Leader',
      badge: 'Command / Medium Pen',
      hp: '150 HP',
      weapons: 'AR-23P Liberator Penetrator rounds (despite visual AR-23), G-12 High Explosive Grenades',
      gear: 'Right shoulder pad, Radio Pack, helmet mic',
      behavior: 'Commands a 5–7 soldier squad (green dots on minimap). Ordering the Squad Leader with "FOLLOW ME" recruits the ENTIRE squad to follow you.'
    },
    {
      role: 'SEAF Rifleman',
      badge: 'Infantry / Medium Pen',
      hp: '150 HP',
      weapons: 'AR-23P Liberator Penetrator rounds, G-12 High Explosive Grenades',
      gear: 'Standard SEAF infantry armor (biome-matched camo, occasional backpack)',
      behavior: 'Engages hostiles within ~70m, seeks cover, and advances with the squad toward nearby objectives or extraction.'
    },
    {
      role: 'SEAF Specialist',
      badge: 'Heavy Fire / Anti-Tank',
      hp: '150 HP',
      weapons: 'MG-43 Machine Gun + EAT-17 Expendable Anti-Tank + G-12 HE Grenades',
      gear: 'Heavy SEAF armor',
      behavior: 'Crouches for sustained MG-43 bursts and fires EAT-17 rockets at armored/high-HP targets. WARNING: Will shoot straight through Helldivers standing in their line of fire.'
    },
    {
      role: 'SEAF Medic',
      badge: 'Support / Healer',
      hp: '150 HP',
      weapons: 'SMG-37 Defender, P-11 Stim Pistol, Stims, G-12 HE Grenades',
      gear: 'Light grey/red-accented (or bright orange) armor, cheek-guard helmet, medical pack',
      behavior: 'Within 20m, automatically heals injured Helldivers and SEAF Soldiers, and revives downed SEAF soldiers before they bleed out.'
    }
  ],

  tactics: [
    {
      title: 'Recruiting & Commanding Squads',
      icon: 'Heavy_SEAF_Presence_Icon.svg',
      points: [
        'Use the "FOLLOW ME" comms wheel command near SEAF soldiers (or use Casual Salute / Lockstep out of combat—they will salute back and join you).',
        'Use "WAIT" twice to disperse followers so they patrol locally or let another Helldiver recruit them.',
        'They follow until you die, extract, or dismiss them, and respond to interactive emotes (Hug, High-Five, Rock Paper Scissors).',
        'Mega Cities cap active/followable SEAF at 8; the "Heavy SEAF Presence" modifier drops 3 Pelicans × 6 soldiers (18 extra, allowing large follower groups).'
      ]
    },
    {
      title: 'Update 1.007.000 AI & Battlefield Utility',
      icon: 'Helldiver_Icon.svg',
      points: [
        'SEAF squads can now destroy Outposts, Bug Nests, and Encampments on their own.',
        'They actively flee from Offensive Stratagems, ground fire, and Pelican-1 landing/takeoff.',
        'Downed SEAF soldiers bleed out unless healed by a SEAF Medic or a Helldiver stim.',
        'They still CANNOT detect Landmines or Helldiver-armed Hellbombs—keep them clear of minefields.'
      ]
    },
    {
      title: 'Friendly Fire, Penalty & Supply Tips',
      icon: 'Spread_Democracy_Mission_Icon.svg',
      points: [
        'Direct kills by Helldivers (including Sentries & Guard Dogs) deduct -25 Requisition Slips each; 9 SEAF/Civilian kills brand you a TRAITOR (380mm barrage).',
        'Watch for glowing yellow flashes from their G-12 HE grenades and never stand in front of a crouched MG-43 Specialist.',
        'Use Medics to top up chip damage (weaker than Helldiver stims and ignores Experimental Infusion, but saves your own stims).',
        'SEAF soldiers have finite ammo and eventually aim without firing. A/ARC-3 Tesla Towers ignore SEAF proximity unless another target triggers an arc.'
      ]
    }
  ],

  tech: [
    {
      name: 'Pelican Shuttles (4 Variants)',
      icon: 'Evacuate_High-Value_Assets_Mission_Icon.svg',
      category: 'VTOL Aerospace Support',
      details: 'Tanker (unarmed belly tank for E-710/E-711/Orgo-Plasma), Cargo (nose Autocannon + rail clamps delivering Exosuits, FRVs, and Containers), Troop Transport (drops 6-man SEAF squads under Heavy SEAF Presence), and Extraction Shuttle Pelican-1 (~10,000 HP; hovers ~50m providing chin autocannon fire support if no Helldiver is near the LZ).'
    },
    {
      name: 'SEAF Artillery',
      icon: 'SEAF_Artillery_TO_Icon.svg',
      category: 'Field Support Battery (Easy+)',
      details: 'Hand-load 5 of up to 7 shells in desired firing order for 5 stratagem uses (14s base cooldown; 13.3s w/ Morale Augmentation). All shells carry Demolition Force 50. Works through Stratagem Jammers, Ion Storms, and after mission timer expires.'
    },
    {
      name: 'SEAF SAM Site',
      icon: 'SEAF_SAM_Site_TO_Icon.svg',
      category: 'Anti-Air Missile Battery (Bot & Squid)',
      details: '300m engagement radius with 24 missiles (4,000 direct AT-III + 1,000 inner AoE AT-VI). Targets Dropships, Gunships, Stingrays, Warp Ships, and Leviathans. Single-target (Warp Ship shields block 1 missile) and rear backblast can kill Helldivers.'
    },
    {
      name: 'Planetary Defense Cannon',
      icon: 'Take_Down_Overship_Mission_Icon.svg',
      category: 'Orbital Defense Artillery',
      details: 'Fires 8,400 direct AT-VI rounds (Demolition Force 60). Used in "Take Down Overship" to strip the Overship shield in 1 hit and destroy its port hole in 1 more hit (2 shots total; often hidden in Metropolis playgrounds).'
    },
    {
      name: 'M-102 Gunner FRV (SEAF / Colony)',
      icon: 'Fast_Recon_Vehicle_Icon.svg',
      category: 'Reconnaissance Vehicle — Admiral Defense',
      details: 'Manufactured by Admiral Defense (AM Defense). 4-seat recon vehicle with roof-mounted MG-206 Heavy Machine Gun (non-replenishable ammo). Spawns naturally in white-and-blue SEAF camo inside Colonies near SAM Sites, SEAF Artillery, or Cognitive Disruptors.'
    },
    {
      name: 'SEAF Branches & Specialist Corps',
      icon: 'Reinforcement_Pods_TO_Icon.svg',
      category: 'Super Earth Armed Forces Lore',
      details: 'Includes SEAF Army (Armor, Artillery, Cavalry, Mobile Infantry, Marines), SEAF Navy (Super Destroyers), Colonial Militia, Helldivers Division, Service Technician Corps, Containment Teams, Bug Wardens, Cyberwarfare Specialists, Intergalactic Medical Corps, and Excavation Corps.'
    }
  ],

  dss: {
    overview: 'The Democracy Space Station (DSS) is Super Earth’s mobile orbital battle station. Positioned by democratic Helldiver vote on the Galactic Map, it accelerates planetary campaigns and unleashes massive Tactical Actions funded by community sample and requisition donations.',
    voting: [
      {
        title: '4-Hour Voting & Warp Cycle',
        text: 'Elections run continuously on the Galactic Map every 4 hours. When the countdown ends, the DSS immediately warps to the winning planet and starts a fresh 4-hour vote.'
      },
      {
        title: 'Early Campaign Completion Rule',
        text: 'If the orbited planet’s campaign ends before the 4-hour timer expires, the DSS immediately relocates to the next highest-voted planet (or 2nd place if "Stay" won) WITHOUT resetting the 4-hour clock, and issues a fresh vote ticket.'
      },
      {
        title: 'Failed Defense Behavior',
        text: 'If a Defense Campaign fails while the DSS is in orbit, the DSS stays on that planet as long as the newly started Liberation Campaign remains accessible to Helldivers.'
      }
    ],
    passives: [
      {
        name: 'Operational Support',
        effect: 'Passively boosts Liberation Campaign progress on the orbited planet (and accelerates Defense & Invasion campaign efforts).'
      },
      {
        name: 'Exosuit Reserves',
        effect: 'Grants a passive -35% cooldown reduction to all Exosuit stratagems for Helldivers deployed on the DSS planet.'
      }
    ],
    donations: 'Each Helldiver can donate up to 75 Common Samples, 50,000 Requisition Slips, and 50 Rare Samples per 24-hour cycle (timer starts on first donation). Only ONE Tactical Action can be active at a time; once one hits 100%, other actions pause funding until its 24h duration ends.',
    actions: [
      {
        name: 'Eagle Storm',
        icon: 'DSS_Eagle_Icon.svg',
        status: 'Active Tactical Action',
        cost: '6,480,000',
        duration: '24 Hours',
        cooldown: '4 Days',
        effect: 'Deploys periodic Eagle Gas Airstrikes within 200m of Helldivers (modified on Oct 6, 2186 with C.O.B. Genetics aerosol deterrents; UI still reads Eagle Airstrikes) and pauses/slows Defense Campaign timers. Won’t trigger inside Main/Optional objective zones—fires immediately once clear.'
      },
      {
        name: 'Orbital Blockade',
        icon: 'DSS_Orbital_Blockade_Icon.svg',
        status: 'Active Tactical Action',
        cost: '4,320,000,000',
        duration: '24 Hours',
        cooldown: '2 Days',
        effect: 'Automatically grants the Hellpod Space Optimization booster on all missions and prevents new Defense Campaigns from originating from the orbited planet (cannot halt an already-active Defense).'
      },
      {
        name: 'Heavy Ordnance Distribution',
        icon: 'DSS_Heavy_Ordnance_Distribution_Icon.svg',
        status: 'Active Tactical Action',
        cost: '4,320,000',
        duration: '24 Hours',
        cooldown: '5 Days',
        effect: 'Grants every Helldiver an extra Orbital 380mm HE Barrage stratagem (uses player’s equipped 380mm first; Ship Upgrades apply after first use) and accelerates Liberation/Defense/Invasion progress. Replaced Planetary Bombardment on Jan 16, 2025.'
      },
      {
        name: 'Planetary Bombardment',
        icon: 'DSS_Planetary_Bombardment_Icon.svg',
        status: 'Historical / Revived Event',
        cost: '4,320,000',
        duration: '24 Hours',
        cooldown: '7 Days',
        effect: 'Original 77-cannon non-stop orbital barrage (+1 Reinforcement/player & FX-12 Shield Relay). Revived during Operation Valid Pretext (1.006.003) as "DSS Orbital Bombardment" with 10s warnings, ground target markers, and reduced fratricide.'
      },
      {
        name: 'Razing & Star of Peace',
        icon: 'DSS_Icon.svg',
        status: 'High Command Special',
        cost: 'Special Vote',
        duration: 'Instant / Event',
        cooldown: 'Event-Driven',
        effect: 'Special High Command votes allow the DSS to raze worlds (Lesath, Chort Bay, Merak, Acamar IV, Gacrux) or fire its ionized Dark Fluid beam (Star of Peace), which collapsed Penta into a Conventional Black Hole.'
      }
    ]
  }
};
