window.MISSIONS_DATA = {
  factions: [
    { id: 'common',     label: 'Common / Super Earth', icon: '../common/icons/wiki/Helldiver_Icon.svg',  accent: '#eab308' },
    { id: 'terminids',  label: 'Terminids',            icon: '../common/icons/wiki/Terminid_Icon.svg',  accent: '#f59e0b' },
    { id: 'automatons', label: 'Automatons',           icon: '../common/icons/wiki/Automaton_Icon.svg', accent: '#ef4444' },
    { id: 'illuminate', label: 'Illuminate',           icon: '../common/icons/wiki/Illuminate_Icon.svg',accent: '#a855f7' }
  ],

  missions: {
    common: [
      {
        title: 'Launch ICBM',
        icon: 'Launch_ICBM_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Prepare and launch a nuclear Intercontinental Ballistic Missile to annihilate high-density enemy concentrations.',
        subObjectives: ['Power up Generator / Pump Fuel at sub-sites (higher diffs)', 'Retrieve Launch Codes from Bunker / Sub-station', 'At Silo: align radar, enter launch code, open blast doors, confirm launch'],
        lore: 'Super Earth retains strategic nuclear silos across frontier colonies to erase entrenched alien infestations when conventional firepower is insufficient.'
      },
      {
        title: 'Conduct Geological Survey',
        icon: 'Conduct_Geological_Survey_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Sample planetary crust composition for future Super Earth resource extraction and E-710 / mineral prospecting.',
        subObjectives: ['Call in Seismic Probe stratagem at 2–3 sub-sites and run scans', 'Call in Prospecting Drill at the main vein', 'Defend the drill from guaranteed breach/dropship waves during 3 scan phases'],
        lore: 'Even under active invasion, the Ministry of Expansion prioritizes mineral mapping to fund the war machine.'
      },
      {
        title: 'Retrieve Valuable Data',
        icon: 'Retrieve_Valuable_Data_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Recover encrypted Super Earth intelligence SSSD drives and transmit them to orbit before enemy forces compromise them.',
        subObjectives: ['Locate fallen Relay / Bunker and extract the SSSD Hard Drive (one-handed carry)', 'Carry SSSD to the Uplink Station (or power generator first on some maps)', 'Insert SSSD, align satellite dish, and complete upload'],
        lore: 'Critical strategic telemetry and citizen census records stored on hardened SSSD drives must never fall into enemy hands.'
      },
      {
        title: 'Emergency Evacuation',
        icon: 'Emergency_Evacuation_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Rescue stranded priority citizens from besieged colonies via emergency shuttle.',
        subObjectives: ['Complete 1–2 power/fuel sub-objectives to unlock the Evacuate Compound', 'Activate terminal and press bunker doors to release groups of citizens', 'Escort civilians safely into the shuttle bay (lost citizens incur Req penalties)'],
        lore: 'Class-A and Class-B Super Earth citizens are evacuated ahead of planetary bombardment or full occupation.'
      },
      {
        title: 'Evacuate High-Value Assets',
        icon: 'Evacuate_High-Value_Assets_Mission_Icon.svg',
        type: 'Defense',
        diff: '5–10',
        intention: 'Hold fortified defensive gates for 8 rocket launches containing classified Super Earth assets (Defense Campaigns).',
        subObjectives: ['Defend outer and inner blast gates across 8 missile launch cycles', 'Use sentries, mines, and AT emplacements to hold choke points', 'No extraction required if generators fall? No — generators must survive until all 8 rockets launch'],
        lore: 'During planetary defense campaigns, Helldivers act as the last line of defense while cryogenic/classified war assets lift off.'
      },
      {
        title: 'Spread Democracy',
        icon: 'Spread_Democracy_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Reclaim planetary sovereignty by raising the Flag of Super Earth under hostile fire.',
        subObjectives: ['Call in the Super Earth Flag stratagem at 1–3 designated plazas', 'Stay near the flagpole while the flag rises (triggers continuous enemy waves)', 'Salute the flag to slightly speed up progress; clear remaining hostiles to finish'],
        lore: 'Symbolically and broadcasts live across the Galactic War network to inspire SEAF recruits and assert Super Earth dominion.'
      },
      {
        title: 'Retrieve Essential Personnel',
        icon: 'Retrieve_Essential_Personnel_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–9',
        intention: 'Evacuate key scientific and administrative personnel from frontline outposts.',
        subObjectives: ['Activate evacuation terminal at the main compound', 'Open citizen shelter doors in waves', 'Escort personnel to the shuttle bay while holding off patrols'],
        lore: 'Researchers and logistics officers carry irreplaceable operational knowledge for Super Earth ministries.'
      },
      {
        title: 'Upload Escape Pod Data',
        icon: 'Upload_Escape_Pod_Data_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–2',
        intention: 'Recover black-box data from a downed SEAF escape pod.',
        subObjectives: ['Locate crashed pod', 'Interact with terminal and defend perimeter during 100% data uplink'],
        lore: 'Downed reconnaissance pods often hold early-warning telemetry from the initial hours of an invasion.'
      },
      {
        title: 'Terminate Illegal Broadcast',
        icon: 'Terminate_Illegal_Broadcast_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–2',
        intention: 'Silence unauthorized anti-Super Earth transmissions.',
        subObjectives: ['Destroy the broadcast tower with any explosive/AT weapon from range OR override it at the terminal'],
        lore: 'Dissident relays spread dangerous falsehoods that undermine Managed Democracy.'
      },
      {
        title: 'Start Fuel Pumps',
        icon: 'Activate_E-710_Pumps_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–2',
        intention: 'Restore local E-710 fuel flow at an outpost.',
        subObjectives: ['Turn manual pipeline valves at the pump station', 'Activate terminal to restart fuel pressure'],
        lore: 'E-710 keeps Super Destroyers and Eagle-1 airborne across every sector.'
      },
      {
        title: 'Retrieve Recon Craft Intel',
        icon: 'Retrieve_Valuable_Data_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Locate a downed reconnaissance aircraft and recover its flight intel.',
        subObjectives: ['Reach crash site and extract intel drive', 'Upload or extract with recovered telemetry'],
        lore: 'Provides High Command with enemy movement vectors prior to major offensives.'
      }
    ],

    terminids: [
      {
        title: 'Purge Hatcheries',
        icon: 'Purge_Hatcheries_Mission_Icon.svg',
        type: 'Primary',
        diff: '2–10',
        intention: 'Destroy Terminid egg clusters across multiple breeding grounds before they hatch.',
        subObjectives: ['Visit 2–3 hatchery zones', 'Destroy all glowing orange Terminid eggs using explosives, fire, cluster strikes, or gunfire'],
        lore: 'Preventative culling keeps Terminid brood populations from reaching critical swarm density.'
      },
      {
        title: 'Nuke Nursery',
        icon: 'Nuke_Nursery_Drill_Icon.png',
        type: 'Primary',
        diff: '4–10',
        intention: 'Detonate tectonic nuclear charges inside deep subterranean Terminid nurseries.',
        subObjectives: ['Call down Hive Breaker Drill at 2–3 nursery chambers', 'Activate drill terminal and defend against intense underground breaches', 'Evacuate blast radius before nuclear detonation'],
        lore: 'High Command authorized tectonic-yield drills after surface bombings failed to collapse deep nursery caverns.'
      },
      {
        title: 'Destroy Spore Lung',
        icon: 'Destroy_Spore_Lung_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Enter Hive World caverns to destroy the central Spore Lung generating Gloom-dense fog.',
        subObjectives: ['Navigate underground cave networks (limited/no Super Destroyer support)', 'Locate the massive pulsing Spore Lung', 'Arm a Portable Hellbomb or heavy demolition at the organ and escape'],
        lore: 'Discovered during Gloom Research Expeditions; Spore Lungs act as planetary respiration organs for Hive Worlds.'
      },
      {
        title: 'Blitz: Search and Destroy (Terminid)',
        icon: 'Purge_Hatcheries_Mission_Icon.svg',
        type: 'Blitz',
        diff: '2–10',
        intention: 'Rapidly seal a quota of Bug Holes within a strict 12-minute timer.',
        subObjectives: ['Destroy required number of Bug Holes (usually 6–12+) before the 12:00 timer ends', 'Use Grenade Pistol, Crossbow, Eruptor, Autocannon, or Eagle/Orbital barrages', 'Emergency extraction triggers automatically at 0:00'],
        lore: 'High-tempo shock raids designed to collapse Terminid nests before reinforcements can mobilize.'
      },
      {
        title: 'Eradicate Terminid Swarm',
        icon: 'Eradicate_Terminid_Swarm_Mission_Icon.svg',
        type: 'Eradicate',
        diff: '2–10',
        intention: 'Eliminate a fixed quota of Terminids in a small arena.',
        subObjectives: ['Kill Terminids until progress reaches 100% within 15 minutes', 'Heavy sentries, barrages, and AT weapons accelerate completion', 'Pelican-1 arrives automatically at 100%'],
        lore: 'Attritional extermination drops meant to break localized swarm concentrations.'
      },
      {
        title: 'Enable Oil Extraction / E-710 Pumps',
        icon: 'Enable_E-710_Extraction_Mission_Icon.svg',
        type: 'Primary',
        diff: '4–10',
        intention: 'Restore and defend planetary E-710 refineries.',
        subObjectives: ['Turn manual valves along clogged pipes', 'Operate terminal to align pumps and start extraction', 'Transfer E-710 at shuttle pad'],
        lore: 'Terminids naturally decompose into Element-710, Super Earth’s primary FTL fuel.'
      },
      {
        title: 'Conduct Mobile E-711 Extraction',
        icon: 'Conduct_Mobile_E-711_Extraction_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Escort and operate a mobile extraction rig across Gloom/Hive terrain to harvest E-711.',
        subObjectives: ['Locate and activate the mobile E-711 rig', 'Drive/escort it between extraction nodes and defend during pumping', 'Complete final transfer'],
        lore: 'E-711 is a hyper-dense Gloom-mutated derivative of E-710 prized by the Ministry of Science.'
      },
      {
        title: 'Deploy Dark Fluid',
        icon: 'Deploy_Dark_Fluid_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–9',
        intention: 'Inject Dark Fluid into Terminid tectonic faults (Meridia Supercolony campaign).',
        subObjectives: ['Call in Dark Fluid Vessel (backpack) and Tectonic Drill', 'Insert vessel into drill and defend against Shrieker/Terminid swarms'],
        lore: 'Used to collapse the Meridia Supercolony into a black hole—creating the Meridian Singularity.'
      },
      {
        title: 'Activate / Deactivate TCS & TCS+',
        icon: 'Activate_Terminid_Control_System_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Activate or shut down Terminid Control System termicide towers.',
        subObjectives: ['Activate 3 battery silos around the central tower', 'Press central TCS button while defending from waves'],
        lore: 'The original TCS induced rapid Terminid mutations on Meridia; later TCS+ variants were deployed with revised formulas.'
      },
      {
        title: 'Chart Terminid Tunnels',
        icon: 'Conduct_Geological_Survey_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Map subterranean cave networks using seismic probes.',
        subObjectives: ['Deploy seismic/mapping probes at tunnel intersections', 'Hold position until mapping telemetry completes'],
        lore: 'Essential reconnaissance before sending heavy demolition teams into Hive Worlds.'
      },
      {
        title: 'Restore Air Quality',
        icon: 'Restore_Air_Quality_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Reactivate atmospheric scrubbers to clear Gloom spores.',
        subObjectives: ['Locate scrubber towers, restore power, and clear spore buildup'],
        lore: 'Keeps planetary atmospheres breathable for SEAF garrisons and colonists.'
      },
      {
        title: 'Cleanse Infested District',
        icon: 'Cleanse_Infested_Icon.svg',
        type: 'Primary',
        diff: '4–10',
        intention: 'Eradicate Terminid biomass overgrowth inside occupied colony districts.',
        subObjectives: ['Clear infested nests and spore clusters across urban blocks'],
        lore: 'Reclaims Super Earth cities overrun by rapid Terminid terraforming.'
      },
      {
        title: 'Eliminate Brood Commanders / Chargers / Bile Titans / Impaler',
        icon: 'Eliminate_Bile_Titans_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–5',
        intention: 'Low/mid-difficulty assassination contracts targeting specific alpha Terminids.',
        subObjectives: ['Track marked target(s) on the map and eliminate them'],
        lore: 'Used to train Helldivers against heavy armor threats before higher-difficulty operations.'
      }
    ],

    automatons: [
      {
        title: 'Destroy Command Bunkers',
        icon: 'Destroy_Command_Bunkers_Mission_Icon.svg',
        type: 'Primary',
        diff: '5–10',
        intention: 'Demolish heavily fortified Automaton command bunkers bristling with laser turrets.',
        subObjectives: ['Approach 3–4 reinforced Command Bunkers', 'Destroy each bunker with 380mm/120mm Barrages, Orbital Laser, 500kg, Solo Silo, or Hellbomb'],
        lore: 'Command Bunkers house local tactical AI nodes coordinating Automaton sector assaults.'
      },
      {
        title: 'Sabotage Air Base',
        icon: 'Sabotage_Air_Base_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Eliminate Automaton dropship fleets and air control towers before reinforcements launch.',
        subObjectives: ['Destroy grounded Dropships and Control Towers using Hellbombs, 500kg, Orbital Lasers, or AT weapons'],
        lore: 'Crippling air bases reduces Automaton deployment capacity across neighboring sectors.'
      },
      {
        title: 'Sabotage Supply Bases',
        icon: 'Sabotage_Supply_Bases_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Destroy Automaton fuel depots and munitions stockpiles.',
        subObjectives: ['Destroy marked Fuel Silos and Ammo Depots via explosives, AT, or Hellbombs'],
        lore: 'Starves Automaton frontlines of refined alloy and plasma fuel.'
      },
      {
        title: 'Blitz: Search and Destroy (Automaton)',
        icon: 'Destroy_Command_Bunkers_Mission_Icon.svg',
        type: 'Blitz',
        diff: '3–10',
        intention: 'Destroy a quota of Automaton Fabricators within 12 minutes.',
        subObjectives: ['Destroy required Fabricators (vents, open doors, AT, Eagle Airstrike, 500kg, Walking Barrage)', 'Extract when Pelican-1 arrives'],
        lore: 'Fast surgical strikes to cripple Automaton production before heavy armor responds.'
      },
      {
        title: 'Eradicate Automaton Forces',
        icon: 'Eradicate_Automaton_Forces_Mission_Icon.svg',
        type: 'Eradicate',
        diff: '2–10',
        intention: 'Hold a fortified compound and destroy wave after wave of Automaton dropships.',
        subObjectives: ['Reach 100% kill quota within 15 minutes', 'Anti-Tank Emplacement, Recoilless Rifle, Rocket/AC Sentries, and 380mm Barrages excel here'],
        lore: 'Defensive meat-grinder designed to exhaust local Automaton landing forces.'
      },
      {
        title: 'Neutralize Ground-to-Orbit Defenses',
        icon: 'Neutralize_Orbital_Defenses_Mission_Icon.svg',
        type: 'Primary',
        diff: '4–10',
        intention: 'Destroy massive Automaton orbital defense cannons threatening Super Destroyers.',
        subObjectives: ['Assault fortified cannon batteries', 'Detonate Hellbombs or heavy demolition charges on the orbital guns'],
        lore: 'Essential to keep Super Earth naval superiority intact over Automaton worlds.'
      },
      {
        title: 'Halt Cyborg Production / Seize Industrial Complex',
        icon: 'Seize_Industrial_Complex_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Shut down or capture Automaton / Cyborg Legion Megafactory assembly lines.',
        subObjectives: ['Infiltrate Megafactory zones', 'Destroy heavy production cores and Bulk Fabricators'],
        lore: 'Tied to the Machinery of Oppression / Cyberstan campaigns against Cyborg Legion forces.'
      },
      {
        title: 'Rapid Acquisition & Confiscate Assets',
        icon: 'Rapid_Acquisition_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Seize and extract valuable Automaton prototypes or ore reserves.',
        subObjectives: ['Secure cargo/asset containers and activate extraction/transfer'],
        lore: 'Ministry of Science repurposes captured Automaton tech to reverse-engineer weapons.'
      },
      {
        title: 'Commando: Extract Intel / Acquire Evidence / Secure Black Box',
        icon: 'Commando_Extract_Intel_Mission_Icon.svg',
        type: 'Commando',
        diff: '1–10',
        intention: 'High-stakes stealth/commando operations with severely limited Super Destroyer support (and no Operation Modifiers).',
        subObjectives: ['Operate under tight orbital restrictions', 'Infiltrate Automaton data centers, acquire evidence/black box, and extract'],
        lore: 'Covert Helldiver operations behind enemy lines in low-orbit interdiction zones.'
      },
      {
        title: 'Blitz: Destroy Bio-Processors',
        icon: 'Enemy_Bio-Processors_TO_Icon.svg',
        type: 'Blitz',
        diff: '5–10',
        intention: 'Rapidly demolish Automaton bio-processing vats on a short timer.',
        subObjectives: ['Destroy target Bio-Processors across outposts before timer expires'],
        lore: 'Stops Automatons from harvesting captured colonists for synthetic fuel.'
      },
      {
        title: 'Sabotage Orgo-Plasma Synthesis',
        icon: 'Sabotage_Orgo-Plasma_Synthesis_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Disrupt Automaton chemical/plasma synthesis refineries.',
        subObjectives: ['Sabotage plasma reactors and cooling conduits'],
        lore: 'Reduces heavy plasma weaponry availability across the Automaton front.'
      },
      {
        title: 'Eliminate Devastators / Hulks / Factory Strider',
        icon: 'Eliminate_Automaton_Factory_Strider_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–6',
        intention: 'Targeted assassination of high-value Automaton armor.',
        subObjectives: ['Locate marked Factory Strider / Hulk / Devastator squad and destroy it'],
        lore: 'Eliminating Factory Striders deprives local garrisons of mobile fabricator support.'
      }
    ],

    illuminate: [
      {
        title: 'Take Down Overship',
        icon: 'Take_Down_Overship_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Shoot down a massive hovering Illuminate Overship using planetary defense artillery.',
        subObjectives: ['Locate and activate the Planetary Defense Cannon (SEAF Orbital Cannon)', 'Aim/align the cannon and fire shots to strip shields and bring down the Overship'],
        lore: 'Illuminate Overships coordinate city invasions and dark-energy harvesting operations.'
      },
      {
        title: 'Repel Invasion Fleet',
        icon: 'Repel_Invasion_Fleet_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Destroy waves of landing Illuminate Warp Ships before the city falls.',
        subObjectives: ['Strip energy shields on landed Warp Ships (rapid fire / lasers)', 'Throw grenade/explosive through open doorway or use 500kg/Orbital Precision/Laser'],
        lore: 'Fast-paced urban defense deployed during major Illuminate invasions of Super Earth worlds.'
      },
      {
        title: 'Extract Anomalous Material',
        icon: 'Extract_Anomalous_Material_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Locate the GATER mobile rig, drive it to extraction sites, and harvest anomalous Void material.',
        subObjectives: ['Locate and board the GATER vehicle', 'Drive to extraction sites, run extraction cycles while defending against Illuminate', 'Deliver extracted material'],
        lore: 'Ministry of Science studies Void/Dark Energy anomalies to counter Illuminate psionic tech.'
      },
      {
        title: 'Destroy Illuminate Warp Ships (Blitz)',
        icon: 'Destroy_Illuminate_Warp_Ships_Mission_Icon.svg',
        type: 'Blitz',
        diff: '1–10',
        intention: 'Destroy a quota of landed Illuminate Warp Ships within 12 minutes.',
        subObjectives: ['Break shields and destroy Warp Ships via doorway or heavy strikes before 0:00'],
        lore: 'Deprives Illuminate raiding parties of local teleportation staging grounds.'
      },
      {
        title: 'Destroy Exospire & Destroy Gazer Spire',
        icon: 'Destroy_Exospire_Mission_Icon.svg',
        type: 'Primary',
        diff: '3–10',
        intention: 'Demolish towering Illuminate Exospires and Gazer Spires.',
        subObjectives: ['Push through shielded Illuminate perimeters and destroy the spires with Hellbombs or heavy demolition'],
        lore: 'Spires anchor Illuminate void-storms and surveillance beams over occupied sectors.'
      },
      {
        title: 'Infiltrate Illuminate Lair & Democratize the Void',
        icon: 'Destroy_Monolith_Primary_Objective_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Strike deep into Void-corrupted Illuminate strongholds.',
        subObjectives: ['Destroy core monoliths/structures and clear void anchor points'],
        lore: 'Part of Void Exploration Campaigns investigating the source of Illuminate dark-energy anomalies.'
      },
      {
        title: 'Evacuate Colonists & Free Colony',
        icon: 'Evacuate_High-Value_Assets_Mission_Icon.svg',
        type: 'Primary',
        diff: '1–10',
        intention: 'Rescue colonists before Illuminate forces convert them into Voteless.',
        subObjectives: ['Secure evacuation terminals and escort citizens to shuttle'],
        lore: 'Every rescued citizen is one less mind-controlled Voteless in the Illuminate ranks.'
      },
      {
        title: 'Eradicate Illuminate Forces & Destroy Harvesters',
        icon: 'Destroy_Harvesters_Mission_Icon.svg',
        type: 'Eradicate',
        diff: '3',
        intention: 'Eliminate Illuminate assault waves or target Harvester walkers.',
        subObjectives: ['Break Harvester shields with rapid fire, then strike weak hip/eye joints with Medium/Heavy pen or AT'],
        lore: 'Clears heavy Illuminate walker patrols from contested districts.'
      }
    ]
  },

  sideObjectives: [
    { faction: 'Super Earth', title: 'SEAF Artillery', icon: 'SEAF_Artillery_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Activate terminal, hand-load 5 of up to 7 scattered shells, and raise signal to 100%. Grants 5 stratagem uses (14s CD) that fire in loaded order—works through Stratagem Jammers, Ion Storms, and after mission timer expires.' },
    { faction: 'Super Earth', title: 'SEAF SAM Site', icon: 'SEAF_SAM_Site_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Activate terminal to bring anti-air missile battery online. Automatically shoots down Automaton Dropships, Gunships, and Illuminate Warp Ships.' },
    { faction: 'Super Earth', title: 'LiDAR Station', icon: 'Lidar_Station_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Activate terminal, rotate radar dish to the target quadrant, and upload. Reveals ALL remaining Side Objectives and Minor POIs across the entire map.' },
    { faction: 'Super Earth', title: 'Mobile Radar (Hive World)', icon: 'Mobile_Radar_TO_Icon.png', diff: '2–10', reward: '200 Req / 50 XP', how: 'Hive World-exclusive objective hidden inside caves. Simply press ONE button (no alignment); updates the map 1s later revealing Optional Objectives (great for Stalker Lairs) & POIs. On Proto Hive Worlds, both Mobile Radar and LiDAR can spawn.', linkTab: 'hive' },
    { faction: 'Super Earth', title: 'Destroy Rogue Research Station', icon: 'Destroy_Rogue_Research_Station_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Call a Hellbomb at the lab or destroy the main building with 500kg, Orbital Precision, 380mm, or Ultimatum.' },
    { faction: 'Generic',     title: 'Terminate Illegal Broadcast', icon: 'Terminate_Illegal_Broadcast_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Destroy the broadcast tower from afar with any explosive/AT weapon (Autocannon, Eruptor, Quasar, Grenade) or hack terminal.' },
    { faction: 'Generic',     title: 'Upload Escape Pod Data', icon: 'Upload_Escape_Pod_Data_TO_Icon.svg', diff: '3–10', reward: '200 Req / 50 XP', how: 'Interact with downed pod and defend until upload completes.' },
    { faction: 'Terminids',   title: 'Spore Spewer', icon: 'Spore_Spewer_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Shrouds area in fog & hides minimap. Snipe from across the map with any medium/heavy-pen or explosive weapon.' },
    { faction: 'Terminids',   title: 'Shrieker Nest', icon: 'Shrieker_Nest_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Spawns continuous Shriekers while standing. Destroy all fungal towers from long range with AT/Autocannon or up close with Hellbomb.' },
    { faction: 'Terminids',   title: 'Stalker Lair', icon: 'Stalker_Lair_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Spawns cloaked Stalkers that ambush players. Follow their direction back and seal all 1–2 bug holes inside the lair.' },
    { faction: 'Terminids',   title: 'Retrieve Mutant Larva', icon: 'Retrieve_Mutant_Larva_TO_Icon.svg', diff: '3–10', reward: '200 Req / 50 XP', how: 'Pick up the Larva backpack (7,500 HP, Unarmored) and EXTRACT with it. Nearby bug holes spawn faster; objective fails if destroyed.' },
    { faction: 'Terminids',   title: 'Hive Lord (Destroy High-Value Target)', icon: 'Hive_Lord_TO_Icon.svg', diff: '7–10', reward: '0 Req / 222 XP', how: 'Hidden on map until slain. Requires massive concentrated AT/Heavy firepower (150,000 HP).' },
    { faction: 'Automatons',  title: 'Stratagem Jammer', icon: 'Stratagem_Jammer_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Disables all stratagems in a wide radius. Infiltrate, disable via terminal, then destroy with Hellbomb/explosives (or Portable Hellbomb / SEAF Artillery).' },
    { faction: 'Automatons',  title: 'Detector Tower', icon: 'Detector_Tower_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Calls infinite dropships when its beam spots a Helldiver. Destroy with Hellbomb, 500kg, Orbital Precision/380mm/Laser, or Ultimatum.' },
    { faction: 'Automatons',  title: 'Gunship Facility', icon: 'Gunship_Facility_TO_Icon.svg', diff: '6–10', reward: '200 Req / 50 XP', how: 'Continuously spawns Gunships. Can ONLY be destroyed by a Hellbomb (or Portable Hellbomb / SEAF Mini-Nuke).' },
    { faction: 'Automatons',  title: 'Anti-Air Emplacement', icon: 'Anti-Air_Emplacement_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Blocks Eagle stratagems in radius (Orbitals still work). Destroy all flak guns with explosives, AT, or Orbitals.' },
    { faction: 'Automatons',  title: 'Mortar Emplacement', icon: 'Mortar_Emplacement_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Shells players in range. Destroy mortars with grenades, AT, or strikes.' },
    { faction: 'Automatons',  title: 'Intercept Convoy', icon: 'Intercept_Convoy_TO_Icon.svg', diff: '7–10', reward: '200 Req / 50 XP', how: 'Ambush and destroy a moving armored Automaton convoy (including Factory Strider) before it reaches its destination.' },
    { faction: 'Automatons',  title: 'Compromise Automaton Defenses', icon: 'Compromise_Automaton_Defenses_TO_Icon.svg', diff: '4–10', reward: '200 Req / 50 XP', how: 'Deliver SSSD, complete terminal cipher, and upload 11-digit override to scramble ALL Automaton turrets across the map.' },
    { faction: 'Illuminate',  title: 'Cognitive Disruptor', icon: 'Cognitive_Disruptor_TO_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Scrambles stratagem input codes in radius. Destroy all 4 glowing power nodes/relays around the compound.' },
    { faction: 'Illuminate',  title: 'Destroy Monolith', icon: 'Destroy_Monolith_Primary_Objective_Icon.svg', diff: '2–10', reward: '200 Req / 50 XP', how: 'Approach base and detonate a Hellbomb (or equivalent heavy demolition) to shatter the alien obelisk.' }
  ],

  seafShells: [
    { name: 'Mini-Nuke',            color: '#9ca3af', ring: 'Black',  effect: 'Equivalent to a Hellbomb explosion (Demolition Force 50). Destroys Gunship Facilities, Detector Towers, Jammers, and Command Bunkers.' },
    { name: 'High-Yield Explosive', color: '#f97316', ring: 'Orange', effect: 'Large blast radius (~500kg equivalent, Demolition 50). Clears heavy packs and structures.' },
    { name: 'Explosive',            color: '#84cc16', ring: 'Olive',  effect: 'Precision Strike equivalent (Demolition 50). Good single-target AT/structure killer.' },
    { name: 'Napalm',               color: '#ef4444', ring: 'Red',    effect: 'Leaves burning fire pool for area denial against Terminid/Voteless swarms. Needs direct hit for Demolition 50.' },
    { name: 'Static Field',         color: '#38bdf8', ring: 'Blue',   effect: 'EMS stun field freezing Chargers, Hulks, and swarms in place. Needs direct hit for Demolition 50.' },
    { name: 'Smoke',                color: '#cbd5e1', ring: 'Gray',   effect: 'Deploys wide smoke screen breaking enemy line of sight. Needs direct hit for Demolition 50.' }
  ],

  conditions: [
    { name: 'Acid Storms',       icon: 'Acid_Storms_Environmental_Condition_Icon.svg',       effect: 'Corrosive acid storms temporarily reduce armor effectiveness AND visibility for both Helldivers and enemies.' },
    { name: 'Blizzards',         icon: 'Blizzards_Environmental_Condition_Icon.svg',         effect: 'Intense blizzards reduce movement mobility and moderately reduce visibility for both friendlies and enemies.' },
    { name: 'Extreme Cold',      icon: 'Extreme_Cold_Environmental_Condition_Icon.svg',      effect: 'Lowers weapon rate of fire slightly, but delays heat buildup and speeds cooling on Laser/energy weapons (S-tier for Sickle/Quasar/Laser Cannon).' },
    { name: 'Fire Tornados',     icon: 'Fire_Tornados_Environmental_Condition_Icon.svg',     effect: 'Deadly roving fire tornados sweep terrain and leave burning trails (Inflammable armor helps greatly).' },
    { name: 'Intense Heat',      icon: 'Intense_Heat_Environmental_Condition_Icon.svg',      effect: 'Increases stamina drain while sprinting and causes Laser/heat weapons to overheat faster.' },
    { name: 'Ion Storms',        icon: 'Ion_Storms_Environmental_Condition_Icon.svg',        effect: 'Intermittently disables ALL Super Destroyer stratagems for ~30s (SEAF Artillery still works!).' },
    { name: 'Meteor Storms',     icon: 'Meteor_Storms_Environmental_Condition_Icon.svg',     effect: 'Meteors impact the surface dealing massive damage—watch for glowing blue ground telegraph circles.' },
    { name: 'Rainstorms',        icon: 'Rainstorms_Environmental_Condition_Icon.svg',        effect: 'Torrential rain reduces long-range visibility.' },
    { name: 'Sandstorms',        icon: 'Sandstorms_Environmental_Condition_Icon.svg',        effect: 'Reduces movement mobility and greatly reduces visibility (enemy detection range also drops—great for stealth).' },
    { name: 'Thick Fog',         icon: 'Thick_Fog_Environmental_Condition_Icon.svg',         effect: 'Lightly reduces visibility for both players and enemies.' },
    { name: 'Tremors',           icon: 'Tremors_Environmental_Condition_Icon.svg',           effect: 'Periodic earthquakes stagger and slow both Helldivers and enemies.' },
    { name: 'Volcanic Activity', icon: 'Volcanic_Activity_Environmental_Condition_Icon.svg', effect: 'Volcanoes launch burning boulders across the map.' }
  ],

  biomes: [
    { group: 'Sandy',      name: 'Acidic Badlands',    conditions: 'Acid Storms',                notes: 'Open rocky basins; Acid Storms lower armor ratings for both sides.' },
    { group: 'Sandy',      name: 'Desert Cliffs',      conditions: 'Intense Heat + Tremors',     notes: 'Steep cliffs create choke points; stamina drains fast.' },
    { group: 'Sandy',      name: 'Desert Dunes',       conditions: 'Intense Heat + Sandstorms',  notes: 'Sandstorms allow stealthy approaches past patrols.' },
    { group: 'Sandy',      name: 'Moon',               conditions: 'Extreme Cold + Meteor Storms', notes: 'Great sightlines and laser cooling; watch for meteor telegraphs.' },
    { group: 'Sandy',      name: 'Rocky Canyons',      conditions: 'Tremors (some Thick Fog)',   notes: 'Narrow canyon corridors favor sentries and barrages.' },
    { group: 'Primordial', name: 'Deadlands / Ethereal Jungle', conditions: 'Thick Fog / None', notes: 'Dense alien flora and hills.' },
    { group: 'Primordial', name: 'Ionic Jungle',       conditions: 'Ion Storms',                 notes: 'Expect periodic stratagem blackouts; bring reliable primary/support weapons.' },
    { group: 'Primordial', name: 'Volcanic Jungle',    conditions: 'Rainstorms + Volcanic Activity', notes: 'Jungle cover plus falling volcanic rocks.' },
    { group: 'Arctic',     name: 'Icy Glaciers',       conditions: 'Extreme Cold + Blizzards',   notes: 'Muscle Enhancement helps in deep snow; lasers shine here.' },
    { group: 'Arctic',     name: 'Boneyard / Cyberstan Megafactory', conditions: 'Extreme Cold (+ Meteors on Tien Kwan)', notes: 'Industrial/frozen battlefields.' },
    { group: 'Moor',       name: 'Plains / Tundra',    conditions: 'Rainstorms / None',          notes: 'Wide open sightlines with Moor Mushrooms.' },
    { group: 'Moor',       name: 'Scorched Moor',      conditions: 'Intense Heat + Fire Tornados', notes: 'Fire-resistant armor strongly recommended.' },
    { group: 'Moor',       name: 'Ionic Crimson',      conditions: 'Ion Storms',                 notes: 'Red moorland with periodic Ion Storms.' },
    { group: 'Swamp',      name: 'Basic / Haunted Swamp', conditions: 'Rainstorms / Thick Fog',  notes: 'Tall canopy trees frequently intercept Eagle airstrikes—Orbitals & Strafing Run work more reliably.' },
    { group: 'Forest',     name: 'Deciduous / Autumn / Crimson Forest', conditions: 'None',      notes: 'Balanced terrain with moderate tree cover.' },
    { group: 'Oasis',      name: 'Desert / Bleak Oasis', conditions: 'Intense Heat / None',      notes: 'Shallow water pools and desert ridges.' },
    { group: 'Special',    name: 'Hive World (Terminid)', conditions: 'None',                    notes: 'Subterranean cave delves block Super Destroyer stratagems; bring Portable Hellbomb & self-sufficient gear.' },
    { group: 'Special',    name: 'Magma Desert (Automaton)', conditions: 'Intense Heat',         notes: 'Lava rivers and extreme heat.' },
    { group: 'Special',    name: 'Metropolis / Megafactory', conditions: 'Rainstorms / None',    notes: 'Tall skyscrapers force Super Destroyers to reposition, delaying orbital angles.' }
  ],

  operationModifiers: [
    { name: 'Complex Stratagem Plotting', scope: 'General (Diff 5+)', effect: '+50% stratagem call-in time.' },
    { name: 'Orbital Fluctuations',       scope: 'General (Diff 5+)', effect: '+25% stratagem cooldown.' },
    { name: 'Poor Intel',                 scope: 'General (Diff 5+)', effect: 'Main/map objective markers are obscured until scouted.' },
    { name: 'Atmospheric Spores',         scope: 'Terminids',         effect: 'Spore haze obscures the minimap across the operation.' },
    { name: 'Roving Shriekers',           scope: 'Terminids',         effect: 'Extra Shrieker patrols roam the map even without nests.' },
    { name: 'Gunship Patrols',            scope: 'Automatons',        effect: 'Extra Gunship patrols spawn independently of Gunship Facilities.' },
    { name: 'Leviathan Blockade',         scope: 'Illuminate',        effect: 'Leviathan aerial units patrol the battlefield.' },
    { name: 'Defense & Commando Ops',     scope: 'Special Rule',      effect: 'Defense Campaigns and Commando Operations have NO Operation Modifiers.' }
  ],

  highValueItems: [
    {
      name: 'Mutated Egg (High-Value Pickup)',
      icon: 'Retrieve_Mutant_Larva_TO_Icon.svg',
      where: 'Difficulty 10 (Super Helldive) — Terminid Mega Nest',
      reward: '+4 Rare Samples & +2 Super Samples on extraction',
      mechanics: 'Found inside a glowing orange Bile Titan corpse structure. Carried in one hand (blocks two-handed weapons and stratagem call-ins; SMGs & Crossbow work). Must extract with it.'
    },
    {
      name: 'Confidential Data / Bot Head (High-Value Pickup)',
      icon: 'Commando_Extract_Intel_Mission_Icon.svg',
      where: 'Difficulty 10 (Super Helldive) — Automaton Fortress',
      reward: '+4 Rare Samples & +2 Super Samples on extraction',
      mechanics: 'Severed Automaton Commissar head housing a glowing CPU. Carried in one hand (blocks two-handed weapons & stratagems) and must be extracted.'
    },
    {
      name: 'Mutant Larva (Backpack)',
      icon: 'Retrieve_Mutant_Larva_TO_Icon.svg',
      where: 'Difficulty 3+ — Terminid Side Objective',
      reward: '200 Req / 50 XP on extraction',
      mechanics: 'Occupies backpack slot and has 7,500 HP (Unarmored). If destroyed by enemy hits or friendly explosions, the objective FAILS. Nearby Bug Holes spawn faster and bugs prioritize the carrier.'
    }
  ],

  minorPois: [
    { name: 'Rescue Pods (Salute Pods)', icon: 'Reinforcement_Pods_TO_Icon.svg', access: 'Interact (1s) OR Salute emote within 5m', loot: '1 loot slot (Support Weapon, 10–100 Super Credits, 100–1000 Req, 1–3 Medals, or Rare Sample). Emits beacon beam >=11m and audio pulse <=65m.' },
    { name: 'Cargo Containers',            icon: 'Package_TO_Icon.svg', access: 'Demolition Force >= 20 (Grenade, Autocannon, Crossbow, Eruptor)', loot: '2 loot slots (Super Credits, Req Slips, Medals, Support Weapons, or Rare Samples).' },
    { name: 'Buddy Bunkers',               icon: 'Destroy_Command_Bunkers_Mission_Icon.svg', access: 'Requires 2 Helldivers pressing buttons simultaneously', loot: '3 loot slots + ammo/stims/grenades.' },
    { name: 'Uranium / Super Sample Rock', icon: 'Conduct_Geological_Survey_TO_Icon.svg', access: 'Silvery bulbous rock (Diff 6+)', loot: 'Holds all wild Super Samples on standard maps (2–7 depending on difficulty). Note: Crashed FRV variant also spawns.' },
    { name: 'Colony / City Super Sample POIs', icon: 'City_Operation_Icon.svg', access: 'Colonies & Cities (Diff 6+)', loot: 'Burning Convoy (3–4 Super), Pelican Crashsite (6 Super), City Memorial (0–4 Super), Urban Automaton Flag (3 Super), Illuminate Fortification (5 Super).' },
    { name: 'Hive World Cave POIs',        icon: 'Purge_Hatcheries_TO_Icon.svg', access: 'Cave Outposts & Overgrowths', loot: 'Loot spawns directly on the ground instead of sealed containers/bunkers.' }
  ],

  sampleRates: [
    { diff: '1 Trivial',         common: '12–15', rare: '0',     super: '0' },
    { diff: '2 Easy',            common: '14–16', rare: '0',     super: '0' },
    { diff: '3 Medium',          common: '17–20', rare: '0',     super: '0' },
    { diff: '4 Challenging',     common: '18–21', rare: '12–13', super: '0' },
    { diff: '5 Hard',            common: '21–24', rare: '15–16', super: '0' },
    { diff: '6 Extreme',         common: '25–28', rare: '18–20', super: '2–3' },
    { diff: '7 Suicide Mission', common: '30–34', rare: '22–26', super: '3–4' },
    { diff: '8 Impossible',      common: '36–40', rare: '28–32', super: '5' },
    { diff: '9 Helldive',        common: '36–40', rare: '32–36', super: '6' },
    { diff: '10 Super Helldive', common: '40',    rare: '35–41', super: '3–7 (+2 w/ HVP)' }
  ],

  commandoOps: {
    summary: 'Automaton-exclusive stealth operations appearing on Liberation Campaigns. Zero Operation Modifiers apply on any difficulty, but Super Destroyer support is severely restricted and Helldivers deploy with 0 Reinforcements.',
    rules: [
      { title: '60-Second Super Destroyer Window', icon: 'Commando_Operation_Icon.svg', text: 'On initial drop, the Super Destroyer remains in low orbit for only 60 seconds before departing. Each Helldiver can manually recall it ONCE per mission for another 60-second window (plan support weapons, backpacks, and resupplies carefully!).' },
      { title: '0 Starting Reinforcements & Reinforcement Pods', icon: 'Reinforcement_Pods_TO_Icon.svg', text: 'You drop with 0 Reinforcements, and Reinforcement Boosters cannot be equipped. 4 sets of Reinforcement Pods spawn on the map (up to 12 total reinforcements). Entering the 10s "Link Hellpods to Destroyer" code turns the ring solid green and grants +3 Reinforcements (200 Req / 50 XP). Respawns deploy from the nearest linked pod.' },
      { title: 'Escalating Threat Level', icon: 'Detector_Tower_TO_Icon.svg', text: 'Missions start with reduced enemy density and fewer heavies across outposts, POIs, and patrols. Every enemy Bot Drop permanently raises the Threat Level map-wide, increasing patrol density and spawning Hulks / Reinforced Scout Striders more often—stealth and fast kills prevent escalation.' },
      { title: 'Allowed Side Objectives', icon: 'Intercept_Convoy_TO_Icon.svg', text: 'Always spawns 4 sets of Reinforcement Pods plus 1 scaling Optional Objective (from Eliminate Hulks up to Intercept Convoy at Medium+). Excludes friendly SEAF sites (Artillery / SAM) and Hellbomb objectives (Stratagem Jammer / Detector Tower).' }
    ],
    missions: [
      { title: 'Commando: Extract Intel', icon: 'Commando_Extract_Intel_Mission_Icon.svg', desc: 'Infiltrate heavily guarded Automaton data hubs under Destroyer blackout, extract encrypted intel, and reach extraction before Threat Level spirals.' },
      { title: 'Commando: Acquire Evidence', icon: 'Commando_Acquire_Evidence_Mission_Icon.svg', desc: 'Locate and secure Automaton war-crime / production evidence inside fortified bases using self-sufficient stealth loadouts.' },
      { title: 'Commando: Secure Black Box', icon: 'Commando_Secure_Black_Box_Mission_Icon.svg', desc: 'Recover downed Super Earth black-box telemetry from contested Automaton territory while managing your single 60s Destroyer recall.' }
    ]
  },

  hiveWorlds: {
    summary: 'Special Terminid-exclusive subterranean worlds (bug_hiveworld) featuring massive underground cave networks, unique Gloom modifiers, exclusive missions, and cave-only POIs.',
    variants: [
      { name: 'Full Hive Worlds', planets: 'Zagon Prime, Oshaune, Omicron', desc: 'Completely infested and terraformed: yellow sand, giant spore towers, sickly yellow water, and sprawling cave networks leaving little trace of the original biome.' },
      { name: 'Proto Hive Worlds', planets: 'Fori Prime, Crimsica, Achernar Secundus, Darius II, Fronteria, Grand Errant', desc: 'Retain the original planet biome on the surface (never Arctic) while housing the same underground cave megastructures. Can spawn BOTH Mobile Radar and LiDAR Station in the same mission.' }
    ],
    rules: [
      { title: 'Cave Ceilings & Stratagem Rules', icon: 'Nuke_Nursery_Drill_Icon.png', text: 'Cave ceilings block all Hellpods and Stratagems EXCEPT Reinforce (drops at nearest cave entrance or ceiling hole). Ceiling openings allow normal Stratagems (Vehicle Pelicans need wide openings), and Super Destroyers reposition directly overhead to fire Orbitals vertically.' },
      { title: 'Gloom Source & Roving Shriekers', icon: 'Thick_Fog_Environmental_Condition_Icon.svg', text: 'Inside the Gloom, "Gloom Source" applies -20% Reinforcements, +30% Eagle Re-arm time, and -50% Ammo from supply/world pickups. "Roving Shriekers" is always active on Hard+.' },
      { title: 'Cave Hazards & Unique POIs', icon: 'Purge_Hatcheries_TO_Icon.svg', text: 'Watch for underground ravines with destructible organic bridges and Bug Mines. Cave POIs spawn loot (Super Credits, Medals, Req) directly on the ground with little to no Supplies; larger POIs are always guarded.' },
      { title: 'Mobile Radar (Cave Exclusive)', icon: 'Mobile_Radar_TO_Icon.png', text: 'Hidden inside caves until spotted. Press a single button to update the map 1s later, revealing Optional Objectives (crucial for finding Stalker Lairs) and POIs.' }
    ],
    exclusives: [
      { title: 'Destroy Spore Lung', icon: 'Destroy_Spore_Lung_Icon.svg', type: 'Main Mission (3–10)' },
      { title: 'Conduct Mobile E-711 Extraction', icon: 'Conduct_Mobile_E-711_Extraction_Icon.svg', type: 'Main Mission (1–10)' },
      { title: 'Extract E-711 / Restart Pumps', icon: 'Enable_E-710_Extraction_Mission_Icon.svg', type: 'Main Mission (1–10)' },
      { title: 'Mobile Radar', icon: 'Mobile_Radar_TO_Icon.png', type: 'Side Objective (2–10)' },
      { title: 'Recover SSSD', icon: 'Upload_Escape_Pod_Data_TO_Icon.svg', type: 'Side Objective (3–10)' }
    ]
  },

  cityOps: {
    summary: 'Urban campaigns spanning Colonies (partial grid towns) and Metropolises / Mega Cities (100% urban regions). Securing a Region deals a massive 1.5x Region HP liberation burst to the planet, while tall skyscrapers, tight sightlines, Civilians, and SEAF squads reshape every fight.',
    types: [
      {
        name: 'Colonies',
        badge: 'Partial Urban Grid',
        desc: 'Grid-based settlements covering part of a standard map behind a destructible perimeter wall (Checkpoints need Demolition Force 40). Generous supplies and natural white-and-blue Gunner FRV spawns near SEAF SAM Sites, SEAF Artillery, or Cognitive Disruptors.'
      },
      {
        name: 'Metropolises (Defense vs Liberation)',
        badge: '100% Urban Region',
        desc: 'Covers the entire playable area with skyscrapers, polygonal roads, and park blocks. Defense: power/lights on, intact buildings, more parks, Civilians + SEAF. Liberation: power out/darkness, pre-destroyed buildings, rare parks, SEAF active, NO Civilians.'
      },
      {
        name: 'Regions & Liberation Impact',
        badge: '1.5x Planet Bonus',
        desc: '4 Region tiers: Settlement (★ 100k HP), Town (★★ 200k), City (★★★ 400k), Mega City (★★★★ 600k). Each Region has its own ~1% resistance, and liberating it deals a one-time 1.5x Region HP hit to the planet (e.g. +900k for a Mega City). Automaton Megafactories work identically (~70–80% walled factory + 20–30% outer extraction).'
      }
    ],
    mechanics: [
      {
        title: 'Skyscrapers, Short Sightlines & Stratagems',
        icon: 'City_Operation_Icon.svg',
        text: 'Narrow streets and tall buildings cut long-range sightlines and create ambush corners. Super Destroyers take several seconds to reposition for Orbital line-of-sight, Eagle runs redirect around skyscrapers, and Exosuit/FRV Pelicans relocate to nearby open spots. Hellpods (weapons, sentries, supplies) drop normally.'
      },
      {
        title: 'Civilians, SEAF Squads & Traitor Rule',
        icon: 'Evacuate_High-Value_Assets_Mission_Icon.svg',
        text: 'Killing Civilians (70 HP) or SEAF Soldiers deducts -25 Requisition Slips each (sentries & Guard Dogs count!). 9 friendly/civilian kills flags you as a Traitor (380mm bombardment). SEAF squads (5–7, green dots): tell the Squad Leader to follow to command Riflemen (AR-23P), Specialists (MG-43 + EAT-17), and Medics (Stim Pistol).'
      },
      {
        title: 'Urban Bunkers & Super Sample POIs',
        icon: 'Spread_Democracy_Mission_Icon.svg',
        text: 'Bunkers only spawn in low-density park blocks ("L"-shaped square on minimap, common in Defense). Urban Super Samples: City Memorial (0–4), Urban Automaton Flag (3), Illuminate Fortification (5 + EAT-17/Ammo), Colony Burning Convoy (3–4), Pelican Crashsite (6).'
      },
      {
        title: 'Megafactory Environmental Hazards',
        icon: 'Seize_Industrial_Complex_Mission_Icon.svg',
        text: 'Automaton Megafactories replace open streets with 6,000 HP Gates/Culverts, Lava cutouts (Fire), Acid spills (DoT), Tar slicks (slow), and Steam vents (knockdown).'
      }
    ],
    missions: [
      { faction: 'Common',     icon: 'Evacuate_High-Value_Assets_Mission_Icon.svg', title: 'Evacuate High-Value Assets / Retrieve Recon Intel / Spread Democracy', note: 'City/Colony briefing & urban layouts (Defense-exclusive except Illuminate Regions).' },
      { faction: 'Terminids',  icon: 'Cleanse_Infested_Icon.svg',                   title: 'Cleanse Infested District & Restore Air Quality',                      note: 'Mega City exclusives: clear infested skyscrapers/Shrieker towers & fog-emitting Spore Spewers.' },
      { faction: 'Automatons', icon: 'Seize_Industrial_Complex_Mission_Icon.svg',    title: 'Halt Cyborg Production / Sabotage Air Base / Command Bunkers / Blitz', note: 'Megafactory & City variants; Compromise Automaton Defenses disables AA in Megafactories/Colonies.' },
      { faction: 'Illuminate', icon: 'Repel_Invasion_Fleet_Mission_Icon.svg',       title: 'Repel Invasion Fleet / Take Down Overship / Evacuate Citizens',        note: 'Repel Invasion Fleet is City Defense-exclusive; Planetary Cannons can spawn in parks/playgrounds; Leviathan Blockade at Diff 8+.' }
    ]
  }
};
