window.MECHANICS_DATA = {
  hitmarkers: [
    {
      condition: 'AP > AV',
      multiplier: '100% Damage',
      badge: 'RED HITMARKER',
      color: 'text-red-400 border-red-700/50 bg-red-950/30',
      desc: 'Full standard and durable damage applied. Ideal penetration for fast kills and zero wasted ammo.'
    },
    {
      condition: 'AP == AV',
      multiplier: '65% Damage',
      badge: 'WHITE HITMARKER',
      color: 'text-gray-200 border-gray-600/60 bg-gray-900/60',
      desc: 'Partial penetration: 35% damage penalty on direct hits and DoTs. Still kills reliably if fire rate or base damage is high.'
    },
    {
      condition: 'AP < AV',
      multiplier: '0% Damage',
      badge: 'RICOCHET SHIELD',
      color: 'text-amber-400 border-amber-700/50 bg-amber-950/30',
      desc: 'Projectile bounces off with zero direct damage. Reposition to hit a lower-AV weakspot, use explosions, or bring higher AP.'
    }
  ],
  apScale: [
    { level: -1, name: 'No Hitbox', enemies: 'N/A', weapons: 'Stim Pistol, Smoke, Shield' },
    { level: 0, name: 'Unarmored', enemies: 'Charger/Spewer Butts, Bile Titan Sacs, Troopers, Voteless, Fleshmob', weapons: 'Mortar / EMS / Gas Mortar Projectiles' },
    { level: 1, name: 'Very Light', enemies: 'Devastator Head/Arms/Pelvis, Hulk Heatsinks, Warriors, Stalkers', weapons: 'Melee / light sidearms' },
    { level: 2, name: 'Light', enemies: 'Berserker Chest, Shrieker Nest, Spore Spewer, Overseer Torso', weapons: 'Liberator, Stalwart, Scythe, Sickle, Breaker' },
    { level: 3, name: 'Medium', enemies: 'Devastator Torso, Gunship, Tank Heatsink/Tracks, Harvester Joints, Hive Guard Head', weapons: 'Liberator Penetrator, MG-43, GL-21, Dominator, DCS, Blitzer' },
    { level: 4, name: 'Heavy', enemies: 'Hulk, Charger, Bile Titan, Impaler, Factory Strider Legs, Scout Strider Faceplate', weapons: 'Autocannon, AMR, Laser Cannon, HMG, Flamethrower, Senator, Eruptor' },
    { level: 5, name: 'Anti-Tank I (Tank I)', enemies: 'Annihilator Tank, Automaton Fabricator, Cannon Turret, Dropship, Leviathan', weapons: 'Railgun, Rocket Sentry, Eagle Strafing, Orbital Gatling/Napalm, Epoch' },
    { level: 6, name: 'Anti-Tank II (Tank II)', enemies: 'Command Bunker, Hive Lord Head/Mandibles', weapons: 'EAT-17, Recoilless Rifle, Quasar, Commando, Ultimatum, Orbital Laser, WASP, AT Emplacement' },
    { level: 7, name: 'Anti-Tank III (Tank III)', enemies: 'Heavy Bunkers / Armored Hulls', weapons: 'Eagle 500kg, Eagle Airstrike, 110mm Rocket Pods, Eagle Napalm, Spear, Thermite, Orbital Railcannon, 120mm Barrage, Arc Thrower' },
    { level: 8, name: 'Anti-Tank IV (Tank IV)', enemies: 'Fortified Structures', weapons: '380mm Barrage, Orbital Precision Strike, Walking Barrage, Bastion Main Gun' },
    { level: 9, name: 'Anti-Tank V (Tank V)', enemies: 'Gazer Spire', weapons: 'Solo Silo 1st Explosion' },
    { level: 10, name: 'Anti-Tank VI (Tank VI)', enemies: 'Hive Lord Crown, Illuminate Overship', weapons: 'Hellbomb, SEAF Mini-Nuke, Hellpod Impact' },
    { level: 11, name: 'Indestructible', enemies: 'World Geometry', weapons: 'FRV Mounted HMG / Cremator' }
  ],
  demolition: [
    {
      force: 20,
      badge: 'Light Demo',
      noBadr: ['Cargo Container', 'Gazer', 'Lightning Spire'],
      badr: ['Bug Hole (Inner)', 'Automaton Fabricator (Vent)', 'Bulk Fabricator (Vent)', 'Grounded Warp Ship (Door)'],
      sources: 'Frag Grenade, Crossbow / Eruptor explosion, Autocannon Flak (Non-explosive AP4 like Laser Cannon / HMG Emplacement has 20 Demo Force but FAILS BaDR spawners).'
    },
    {
      force: 30,
      badge: 'Standard Demo',
      noBadr: ['Illegal Broadcast Tower', 'Cognitive Disruptor PSU'],
      badr: [],
      sources: 'Grenade Pistol, GL-21, Crossbow / Eruptor direct, Gas/Incendiary/HE/Impact/Thermite/Seeker grenades, EAT-17, Recoilless Rifle, Quasar, Eagle Strafing Run.'
    },
    {
      force: 40,
      badge: 'Heavy Demo',
      noBadr: ['Colony Wall', 'Defense Gate', 'Defense Generator', 'Megacity Structures', 'Bile Titan Bug Hole', 'Bug Hole (Outer)', 'Bio-Processor', 'Automaton Fabricator (Outer)', 'Megafactory Gates'],
      badr: [],
      sources: 'Ultimatum, Giga Grenade, Dynamite, Anti-Tank Seeker, Leveller, Spear projectile, C4 Pack, Anti-Tank Mines, Eagle Airstrike, Hellpod Impact.'
    },
    {
      force: 50,
      badge: 'Orbital / Structure Demo',
      noBadr: ['Rogue Research Station', 'Infested Tower', 'Spore Spewer', 'Bulk Fabricator (Outer)', 'Detector Tower', 'Stratagem Jammer', 'Grounded Warp Ship (Outer)'],
      badr: ['Grounded Warp Ship (Shield — Explosive required)'],
      sources: 'Orbital Precision Strike, 120mm / 380mm / Walking Barrage, Orbital Railcannon, Orbital Laser / Gas / Smoke, SEAF Artillery Explosive & High-Yield.'
    },
    {
      force: 60,
      badge: 'Maximum / Hellbomb Demo',
      noBadr: ['Shrieker Nest Tower', 'Fuel Reserve', 'Gunship Facility', 'Orbital Cannon', 'Gazer Spire', 'Monolith'],
      badr: [],
      sources: 'NUX-223 Hellbomb, SEAF Mini-Nuke, SEAF SAM Explosion, Planetary Defense Cannon Projectile.'
    }
  ],
  statuses: [
    {
      name: 'Fire & Burning Heavy',
      tag: 'AP4 DoT + Panic',
      color: 'text-orange-400 border-orange-700/50',
      points: [
        'Standard Fire DoT: 100 Fire dmg/s (Standard & Durable) at AP4 (Heavy) for 3s. Diving or going prone immediately extinguishes Helldivers.',
        'Burning Heavy: 200 Fire dmg/s at AP4 for 1s (applied by Eagle Napalm, Orbital Napalm Barrage, Expendable Napalm).',
        'Scales with Enhanced Combustion (+25% Stratagem Fire dmg) and enemy size multipliers (Warrior 0.8x, Brood Commander 1.0x, Charger 1.5x, Bile Titan/Impaler 1.7x).',
        'Direct-flame weapons (Flamethrower, Torcher, Flame Sentry) also apply 1s Fire Panic + 0.5s Flamer Slow.'
      ]
    },
    {
      name: 'Gas (Mk1 & Mk2)',
      tag: 'AP6 DoT + Confusion',
      color: 'text-lime-400 border-lime-700/50',
      points: [
        'Deals 25 Gas dmg/s (Standard & Durable) directly to Main health at AP6 (Anti-Tank II).',
        'Gas Mk1 (6s DoT, 5s Confusion): G-4 Gas Grenade, Gas Mines, Orbital Gas Strike, Eagle Gas Airstrike, Gas Mortar Sentry, S-11 Speargun, P-35 Re-Educator.',
        'Gas Mk2 (10s DoT, 9s Confusion): TX-41 Sterilizer, AX/TX-13 "Guard Dog" Dog Breath.',
        'Confusion makes enemies wander/attack randomly (usually away from Helldivers) and slows all affected units by 25%.'
      ]
    },
    {
      name: 'Stun & EMS Tiers',
      tag: 'Crowd Control',
      color: 'text-cyan-400 border-cyan-700/50',
      points: [
        'Stun 1 [Small] (1.5s): Blitzer, Arc Thrower, Tesla Tower, K-9 Guard Dog, G-31 Arc, GL-52 De-Escalator, CQC-9 Defoliation Tool.',
        'Stun 2 [Medium] (3.0s): A/M-23 EMS Mortar Sentry, SMG-72 Pummeler, AR-32 Pacifier.',
        'Stun 3 [Large] (5.0s): G-23 Stun, G-109 Urchin, SG-20 Halt, Stun Lance, Stun Baton, CQC-1 One True Flag.',
        'Stun 4 [Massive] (10.0s): Stun Pods booster.',
        'EMS Clouds (Orbital EMS Strike, EMS Mortar, SEAF Static Field): Immobilizes most enemies inside the static field and slows/drains stamina on Helldivers.'
      ]
    }
  ]
};
