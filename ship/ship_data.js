window.SHIP_DATA = {
  totals: {
    common: 3830,
    rare: 2920,
    super: 305,
    req: 335000,
    count: 30
  },
  sections: [
    {
      id: 'pac',
      name: 'Patriotic Administration Center',
      icon: 'fa-box-open',
      color: 'text-sky-400',
      modules: [
        { id: 'pac-1', level: 1, name: 'Donation Access License', common: 60, rare: 0, super: 0, req: 0, priority: false, effect: 'Support Weapons deploy with the maximum number of carriable magazines.' },
        { id: 'pac-2', level: 2, name: 'Streamlined Request Process', common: 80, rare: 40, super: 0, req: 0, priority: false, effect: 'Decreases Support Weapon stratagem cooldown by 10%.' },
        { id: 'pac-3', level: 3, name: 'Hand Carts', common: 80, rare: 60, super: 5, req: 0, priority: false, effect: 'Decreases cooldown for all Backpack stratagems by 10%.' },
        { id: 'pac-4', level: 4, name: 'Superior Packing Methodology', common: 150, rare: 150, super: 15, req: 20000, priority: true, effect: 'Resupply Stratagem boxes refill Support Weapons with the maximum number of carriable magazines.' },
        { id: 'pac-5', level: 5, name: 'Payroll Management System', common: 200, rare: 200, super: 20, req: 30000, priority: false, effect: 'Reduces reload time for all Support Weapons by 10%.' }
      ]
    },
    {
      id: 'orbital',
      name: 'Orbital Cannons',
      icon: 'fa-meteor',
      color: 'text-red-400',
      modules: [
        { id: 'orb-1', level: 1, name: 'Exploding Shrapnel', common: 100, rare: 0, super: 0, req: 0, priority: false, effect: 'Reduces damage falloff from center of explosions caused by Orbital Stratagems.' },
        { id: 'orb-2', level: 2, name: 'More Guns', common: 80, rare: 60, super: 0, req: 0, priority: true, effect: 'Barrage orbitals fire 1 additional salvo per barrage.' },
        { id: 'orb-3', level: 3, name: 'Zero-G Breech Loading', common: 80, rare: 80, super: 10, req: 0, priority: false, effect: 'Orbital stratagem cooldown time reduced by 10%.' },
        { id: 'orb-4', level: 4, name: 'Atmospheric Monitoring', common: 200, rare: 150, super: 15, req: 25000, priority: true, effect: 'Orbital HE barrage spread reduced by 15%.' },
        { id: 'orb-5', level: 5, name: 'High-Density Explosives', common: 250, rare: 200, super: 20, req: 35000, priority: false, effect: 'Increases the damage radius on explosions caused by Orbital Stratagems by 10%.' }
      ]
    },
    {
      id: 'hangar',
      name: 'Hangar',
      icon: 'fa-jet-fighter',
      color: 'text-amber-400',
      modules: [
        { id: 'hng-1', level: 1, name: 'Liquid-Ventilated Cockpit', common: 80, rare: 0, super: 0, req: 0, priority: true, effect: 'Eagle stratagem cooldown time reduced by 50%.' },
        { id: 'hng-2', level: 2, name: 'Pit Crew Hazard Pay', common: 80, rare: 40, super: 0, req: 0, priority: false, effect: 'Reduces Eagle Rearm time by 20%.' },
        { id: 'hng-3', level: 3, name: 'Expanded Weapons Bay', common: 80, rare: 80, super: 10, req: 0, priority: true, effect: 'Increases number of Eagle stratagem uses per Rearm by 1.' },
        { id: 'hng-4', level: 4, name: 'XXL Weapons Bay', common: 150, rare: 150, super: 15, req: 25000, priority: true, effect: 'Eagle stratagems that drop multiple bombs will drop 1 additional bomb.' },
        { id: 'hng-5', level: 5, name: 'Advanced Crew Training', common: 200, rare: 250, super: 25, req: 30000, priority: false, effect: 'Eagle Rearm cooldown further reduced by 10% if called in while Eagle uses still remain.' }
      ]
    },
    {
      id: 'bridge',
      name: 'Bridge',
      icon: 'fa-compass',
      color: 'text-emerald-400',
      modules: [
        { id: 'brd-1', level: 1, name: 'Targeting Software Upgrade', common: 60, rare: 0, super: 0, req: 0, priority: true, effect: '1-second reduction in call-in time for all Orbital Stratagems.' },
        { id: 'brd-2', level: 2, name: 'Nuclear Radar', common: 80, rare: 40, super: 0, req: 0, priority: false, effect: 'Increases minimap enemy ping radius by 50%.' },
        { id: 'brd-3', level: 3, name: 'Power Steering', common: 80, rare: 80, super: 10, req: 0, priority: true, effect: 'Improves steering for Helldivers during Hellpod deployment.' },
        { id: 'brd-4', level: 4, name: 'Enhanced Combustion', common: 200, rare: 150, super: 15, req: 25000, priority: false, effect: 'Fire damage from Stratagems increased by 25%.' },
        { id: 'brd-5', level: 5, name: 'Morale Augmentation', common: 250, rare: 200, super: 20, req: 35000, priority: true, effect: 'Reduces cooldown time for all Stratagems by 5%.' }
      ]
    },
    {
      id: 'eng',
      name: 'Engineering Bay',
      icon: 'fa-wrench',
      color: 'text-cyan-400',
      modules: [
        { id: 'eng-1', level: 1, name: 'Synthetic Supplementation', common: 60, rare: 10, super: 0, req: 0, priority: false, effect: 'Reduces cooldown time for Sentry, Emplacement, and Resupply stratagems by 10%.' },
        { id: 'eng-2', level: 2, name: 'Advanced Construction', common: 80, rare: 60, super: 5, req: 0, priority: false, effect: 'Increases health of Sentry stratagems by 50%.' },
        { id: 'eng-3', level: 3, name: 'Rapid Launch System', common: 80, rare: 80, super: 10, req: 0, priority: false, effect: 'All Emplacement stratagems launch immediately once called in, reducing overall deployment time.' },
        { id: 'eng-4', level: 4, name: 'Circuit Expansion', common: 200, rare: 150, super: 20, req: 20000, priority: false, effect: 'Lightning arcs, fired from weapons and turrets, jump to one additional enemy.' },
        { id: 'eng-5', level: 5, name: 'Streamlined Launch Process', common: 250, rare: 200, super: 25, req: 30000, priority: false, effect: 'All Support Weapon stratagems launch immediately once called in, reducing overall deployment time.' }
      ]
    },
    {
      id: 'robo',
      name: 'Robotics Workshop',
      icon: 'fa-robot',
      color: 'text-purple-400',
      modules: [
        { id: 'rob-1', level: 1, name: 'Dynamic Tracking', common: 60, rare: 20, super: 0, req: 0, priority: false, effect: 'All Sentry stratagems launch immediately once called in, reducing overall deployment time.' },
        { id: 'rob-2', level: 2, name: 'Shock Absorption Gel', common: 80, rare: 40, super: 5, req: 0, priority: true, effect: 'Increases ammo for all Sentry stratagems by 50%.' },
        { id: 'rob-3', level: 3, name: 'High-Quality Lubricant', common: 80, rare: 80, super: 10, req: 0, priority: false, effect: 'Sentries rotate towards new targets more quickly.' },
        { id: 'rob-4', level: 4, name: 'Blast Absorption', common: 150, rare: 150, super: 20, req: 25000, priority: false, effect: 'Sentries take 50% less damage from explosions.' },
        { id: 'rob-5', level: 5, name: 'Cross-Platform Compatibility', common: 250, rare: 200, super: 30, req: 35000, priority: false, effect: 'Mortar Sentries prioritize fire at marked targets.' }
      ]
    }
  ]
};
