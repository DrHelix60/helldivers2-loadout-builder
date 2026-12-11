function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/* ── item_special.jsx ──────────────────────────────────────────────── */
{
  window.SpecialItemRegistry = (() => {
    const REGISTRY = {
      "RS-422 RAILGUN": {
        hasCharge: true,
        defaults: {
          charge: 60,
          mode: 'standard'
        },
        modes: [{
          id: 'standard',
          name: 'Standard',
          maxCharge: 100
        }],
        predicate: (itemName, comp) => {
          const iName = String(itemName || "").toUpperCase();
          const cName = String(comp.name || comp.item_part || "").toUpperCase();
          return iName.includes("RAILGUN") && (cName.includes("RAILGUN") || cName.includes("PROJECTILE"));
        },
        calculate: stats => {
          // Resolve Charge: Use passed charge, or default to 60 (Safe Max)
          const currentCharge = stats.charge !== undefined ? parseFloat(stats.charge) : 60;
          const c = Math.min(100, Math.max(0, currentCharge));
          let mult = 1.0;
          // Default AP to 5 if not in DB, but allow DB to source it.
          // We use 'ap_direct' as a reference for the base capability, or 'ap' if direct is missing.
          let ap = parseFloat(stats.ap_direct || stats.ap || 5);
          const safeThreshold = 60;
          if (c <= safeThreshold) {
            mult = c / safeThreshold;
          } else {
            const progress = (c - safeThreshold) / (100 - safeThreshold);
            mult = 1.0 + progress * 1.5;
            ap = 5 + Math.floor(progress * 3); // Dynamic AP Scaling
          }
          return {
            ...stats,
            charge: currentCharge,
            // Return resolved charge so UI sees it
            ap: ap,
            // Set generic AP override (Strategy will pick this up)
            base: Math.floor(parseFloat(stats.base || 0) * mult),
            durable: Math.floor(parseFloat(stats.durable || 0) * mult)
          };
        }
      },
      "LAS-17 DOUBLE-EDGE SICKLE": {
        hasCharge: true,
        defaults: {
          charge: 100,
          mode: 'standard'
        },
        modes: [{
          id: 'standard',
          name: 'Auto',
          maxCharge: 100
        }],
        predicate: (itemName, comp) => String(itemName || "").toUpperCase().includes("SICKLE"),
        calculate: stats => {
          const currentCharge = stats.charge !== undefined ? parseFloat(stats.charge) : 100;
          let ap = 2,
            dmgMult = 1.0;
          if (currentCharge < 25) {
            ap = 2;
          } else if (currentCharge < 50) {
            ap = 3;
          } else if (currentCharge < 90) {
            ap = 3;
            dmgMult = 1.5;
          } else {
            ap = 4;
            dmgMult = 1.5;
          }
          return {
            ...stats,
            charge: currentCharge,
            ap: ap,
            base: Math.floor(parseFloat(stats.base || 0) * dmgMult),
            durable: Math.floor(parseFloat(stats.durable || 0) * dmgMult)
          };
        }
      },
      "PLAS-45 EPOCH": {
        hasCharge: true,
        defaults: {
          charge: 0,
          mode: 'standard'
        },
        modes: [{
          id: 'standard',
          name: 'Standard',
          maxCharge: 100
        }],
        predicate: (itemName, comp) => String(itemName || "").toUpperCase().includes("EPOCH"),
        calculate: stats => {
          const currentCharge = stats.charge !== undefined ? parseFloat(stats.charge) : 0;
          const c = currentCharge / 100.0;
          const mult = 1.0 + c;
          const ap = parseFloat(stats.ap_direct || stats.ap || 4);
          return {
            ...stats,
            charge: currentCharge,
            ap: ap,
            base: Math.floor(parseFloat(stats.base || 0) * mult),
            durable: Math.floor(parseFloat(stats.durable || 0) * mult)
          };
        }
      },
      "PLAS-101 PURIFIER": {
        hasCharge: true,
        defaults: {
          charge: 0,
          mode: 'standard'
        },
        modes: [{
          id: 'standard',
          name: 'Standard',
          maxCharge: 100
        }],
        predicate: (itemName, comp) => String(itemName || "").toUpperCase().includes("PURIFIER"),
        calculate: stats => {
          const currentCharge = stats.charge !== undefined ? parseFloat(stats.charge) : 0;
          const c = currentCharge / 100.0;
          const mult = 1.0 + c * 2.0;
          const ap = parseFloat(stats.ap_direct || stats.ap || 3);
          return {
            ...stats,
            charge: currentCharge,
            ap: ap,
            base: Math.floor(parseFloat(stats.base || 0) * mult),
            durable: Math.floor(parseFloat(stats.durable || 0) * mult)
          };
        }
      }
    };
    const get = (itemName, component) => {
      if (!itemName) return null;
      const search = itemName.toUpperCase().trim();
      if (component) {
        const entryKey = Object.keys(REGISTRY).find(key => REGISTRY[key].predicate(search, component));
        return entryKey ? REGISTRY[entryKey] : null;
      }
      const entryKey = Object.keys(REGISTRY).find(key => search.includes(key) || key.includes(search));
      return entryKey ? REGISTRY[entryKey] : null;
    };
    return {
      get
    };
  })();
}

/* ── damage_strategy.jsx ───────────────────────────────────────────── */
{
  window.DamageStrategies = (() => {
    const React = window.React;
    if (!React) return {};
    const safeParseFloat = (val, fallback = 0) => {
      if (val === 'Infinite') return Infinity;
      if (val == null || val === '') return fallback;
      const str = String(val);
      const num = parseFloat(str.replace(/[^0-9.-]/g, ''));
      return isNaN(num) ? fallback : str.includes('%') ? num / 100 : num;
    };
    return {
      Explosion: {
        id: 'Explosion',
        label: 'Explosion',
        calculate: (item, target, dist, angle, context) => {
          const innerR = safeParseFloat(item.inner_radius);
          const outerR = safeParseFloat(item.outer_radius);
          let ap = item.ap !== undefined ? parseFloat(item.ap) : safeParseFloat(item.ap_direct || 0);
          let falloffMult = 0.0;
          if (dist <= innerR) falloffMult = 1.0;else if (dist <= outerR) {
            falloffMult = Math.max(0, 1.0 - (dist - innerR) / (outerR - innerR));
            if (ap >= 2) ap -= 1;
          }
          return {
            falloffMult,
            totalModMult: falloffMult * safeParseFloat(target.expl_mult, 1.0),
            ap,
            extraData: {
              innerR,
              outerR,
              isExplosion: true,
              directPart: true,
              // Hits Part
              directMain: true,
              // Hits Main 1:1
              isContinuous: false
            }
          };
        }
      },
      Beam: {
        id: 'Beam',
        label: 'Beam',
        calculate: (item, target, dist, angle, context) => {
          const falloffMult = 1 - safeParseFloat(item[context.selectedDistanceKey], 0);
          const ap = item.ap !== undefined ? parseFloat(item.ap) : safeParseFloat(item[context.selectedAngleKey]);
          return {
            falloffMult,
            totalModMult: dist <= 0.5 ? falloffMult : 0.0,
            ap,
            extraData: {
              isBeam: true,
              directPart: true,
              directMain: true,
              isContinuous: true
            }
          };
        }
      },
      Fire: {
        id: 'Fire',
        label: 'Fire',
        calculate: (item, target, dist, angle, context) => {
          const falloffMult = 1 - safeParseFloat(item[context.selectedDistanceKey], 0);
          const ap = item.ap !== undefined ? parseFloat(item.ap) : safeParseFloat(item[context.selectedAngleKey]);
          return {
            falloffMult,
            totalModMult: dist <= 0.1 ? falloffMult : 0.0,
            ap,
            extraData: {
              isFire: true,
              fireResist: safeParseFloat(target.fire, 1.0),
              directPart: false,
              // Bypasses Part
              directMain: true,
              // Hits Main 1:1
              isContinuous: true
            }
          };
        }
      },
      Gas: {
        id: 'Gas',
        label: 'Gas Cloud',
        calculate: (item, target, dist, angle, context) => {
          const radius = safeParseFloat(item.outer_radius, 5.0);
          const inCloud = dist <= radius;
          return {
            falloffMult: inCloud ? 1.0 : 0.0,
            totalModMult: (inCloud ? 1.0 : 0.0) * safeParseFloat(target.gas_mult, 1.0),
            ap: item.ap !== undefined ? parseFloat(item.ap) : 6,
            extraData: {
              isGas: true,
              radius,
              directPart: false,
              directMain: true,
              isContinuous: true
            }
          };
        }
      },
      Projectile: {
        id: 'Projectile',
        label: 'Projectile',
        calculate: (item, target, dist, angle, context) => {
          const falloffMult = 1 - safeParseFloat(item[context.selectedDistanceKey], 0);
          const ap = item.ap !== undefined ? parseFloat(item.ap) : safeParseFloat(item[context.selectedAngleKey]);
          return {
            falloffMult,
            totalModMult: dist <= 0.1 ? falloffMult : 0.0,
            ap,
            extraData: {
              isStandard: true,
              directPart: true,
              directMain: false,
              // Uses Transfer Mod
              isContinuous: false
            }
          };
        }
      }
    };
  })();
}

/* ── damage_ui.jsx ─────────────────────────────────────────────────── */
{
  window.DamageUI = (() => {
    const React = window.React;
    if (!React) return {
      Panel: () => null
    };
    const {
      useMemo,
      useEffect,
      useState
    } = React;
    const parse = (v, f = 0) => {
      if (v == null || v === '') return f;
      const n = parseFloat(String(v).replace(/[^0-9.-]/g, ''));
      return isNaN(n) ? f : n;
    };

    // --- Phase Data Display ---
    const PhaseBox = ({
      data,
      title,
      accent = '#eab308'
    }) => {
      if (!data || typeof data !== 'object') return null;
      const compType = data.component_type ? String(data.component_type).toLowerCase() : null;
      const fmtVal = val => {
        if (val === true) return /*#__PURE__*/React.createElement("span", {
          style: {
            color: '#4ade80'
          }
        }, "true");
        if (val === false) return /*#__PURE__*/React.createElement("span", {
          style: {
            color: '#f87171'
          }
        }, "false");
        if (typeof val === 'number') return Number.isInteger(val) ? val : val.toFixed(3);
        return val === null ? '—' : String(val);
      };
      return /*#__PURE__*/React.createElement("div", {
        className: "bg-white/[0.02] rounded border border-white/[0.04] overflow-hidden transition-colors duration-150 hover:bg-white/[0.04]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "px-3 py-1.5 border-b border-white/[0.04]",
        style: {
          fontFamily: "'Inter', sans-serif"
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] uppercase tracking-wider",
        style: {
          color: accent
        }
      }, title)), /*#__PURE__*/React.createElement("div", {
        className: "divide-y divide-white/[0.03]"
      }, Object.entries(data).map(([key, val]) => {
        let crossed = false;
        if (compType) {
          if (key === 'fire_modifier' && !compType.includes('fire')) crossed = true;
          if (key === 'explosive_modifier' && !compType.includes('explosion')) crossed = true;
        }
        return /*#__PURE__*/React.createElement("div", {
          key: key,
          className: `flex justify-between items-baseline px-3 py-1.5 ${crossed ? 'opacity-30' : ''}`
        }, /*#__PURE__*/React.createElement("span", {
          className: `text-[11px] text-white/50 leading-tight ${crossed ? 'line-through decoration-red-500' : ''}`,
          style: {
            fontFamily: "'Inter', sans-serif"
          }
        }, key), /*#__PURE__*/React.createElement("span", {
          className: `text-[12px] text-white tabular-nums text-right ml-3 shrink-0 ${crossed ? 'line-through decoration-red-500' : ''}`,
          style: {
            fontFamily: "'Inter', sans-serif",
            fontVariantNumeric: 'tabular-nums'
          }
        }, fmtVal(val)));
      })));
    };

    // --- Compact Slider ---
    const CompactSlider = ({
      label,
      value,
      max,
      min = 0,
      color,
      onChange
    }) => {
      const display = label === 'Charge' ? `${value}%` : `${value}/${max}`;
      return /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3 px-3 py-1.5 rounded border border-white/[0.06] bg-white/[0.02]",
        style: {
          fontFamily: "'Inter', sans-serif"
        }
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-[#eab308] uppercase tracking-wider shrink-0 w-12"
      }, label), /*#__PURE__*/React.createElement("input", {
        type: "range",
        min: min,
        max: max,
        value: value,
        onChange: e => onChange(parseInt(e.target.value)),
        className: "flex-grow h-[3px] bg-white/10 rounded-full appearance-none cursor-pointer accent-[#eab308] min-w-0"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-white shrink-0 min-w-[36px] text-right tabular-nums"
      }, display));
    };

    // --- Main Panel ---
    const AnalysisPanel = ({
      targetPart,
      allEnemyParts,
      allComponents,
      selectedAngle,
      selectedDistance,
      explosionDist,
      onActiveComponentChange,
      constitutionMode,
      itemIcon,
      selectedItemName,
      overrides = {},
      onOverridesChange,
      activeCompIdx = 0,
      activeCalc: activeCalcProp
    }) => {
      const [activeIdx, setActiveIdx] = useState(0);
      useEffect(() => {
        if (activeCompIdx !== undefined && activeCompIdx !== activeIdx) setActiveIdx(activeCompIdx);
      }, [activeCompIdx]);
      const handleTabClick = idx => {
        setActiveIdx(idx);
        onActiveComponentChange?.(idx);
      };
      const results = useMemo(() => {
        if (activeCalcProp) return activeCalcProp;
        if (!window.DamageCalc?.calculateHit || !targetPart || !allComponents?.length) return null;
        const si = Math.min(Math.max(0, activeIdx), allComponents.length - 1);
        return window.DamageCalc.calculateHit(allComponents, overrides, {
          distance: selectedDistance,
          angle: selectedAngle,
          explosionDist,
          itemName: selectedItemName,
          fullItemManifest: allComponents,
          activeComponentId: allComponents[si]?.id
        }, targetPart, null);
      }, [activeCalcProp, targetPart, allComponents, selectedAngle, selectedDistance, explosionDist, overrides, selectedItemName, activeIdx]);
      if (!results || !results.componentResults || results.componentResults.length === 0) {
        return /*#__PURE__*/React.createElement("div", {
          className: "flex items-center justify-center h-full opacity-30"
        }, /*#__PURE__*/React.createElement("div", {
          className: "text-center"
        }, /*#__PURE__*/React.createElement("i", {
          className: "fa-solid fa-calculator text-2xl text-white/20 mb-2 block"
        }), /*#__PURE__*/React.createElement("span", {
          className: "text-[10px] uppercase tracking-widest text-white/30",
          style: {
            fontFamily: "'Inter', sans-serif"
          }
        }, "Awaiting Selection")));
      }
      const si = Math.min(Math.max(0, activeIdx), results.componentResults.length - 1);
      const compResult = results.componentResults[si];
      const activeC = allComponents?.[si];
      if (!compResult || !activeC) return null;
      const special = window.SpecialItemRegistry?.get(selectedItemName, activeC);
      const displayName = compResult?.name || activeC?.name || activeC?.item_part || "Unknown";
      const displayType = compResult?.type || activeC?.type || "Standard";
      const updateOverride = (key, val) => {
        onOverridesChange?.({
          ...overrides,
          [si]: {
            ...(overrides[si] || {}),
            [key]: val
          }
        });
      };

      // Build P1 display
      let p1 = null;
      if (compResult.p1) {
        const {
          base,
          durable,
          ...rest
        } = compResult.p1;
        const fmt = n => typeof n === 'number' ? Number.isInteger(n) ? n : parseFloat(n.toFixed(2)) : '—';
        p1 = {
          "Initial (Base | Dur)": `${fmt(base)} | ${fmt(durable)}`,
          ...rest
        };
      }

      // Active tab index for highlight
      const tabCount = results.componentResults.length;
      return /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col h-full w-full overflow-hidden",
        style: {
          fontFamily: "'Inter', sans-serif",
          fontWeight: 400
        }
      }, /*#__PURE__*/React.createElement("style", null, `
                    .calc-scroll::-webkit-scrollbar { width: 3px; }
                    .calc-scroll::-webkit-scrollbar-track { background: transparent; }
                    .calc-scroll::-webkit-scrollbar-thumb { background: rgba(234,179,8,0.2); border-radius: 2px; }
                    .calc-scroll { scrollbar-width: thin; scrollbar-color: rgba(234,179,8,0.2) transparent; }
                `), /*#__PURE__*/React.createElement("div", {
        className: "px-3 py-2 border-b border-white/[0.06] shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-calculator text-[#eab308] text-[10px]"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] uppercase tracking-widest text-[#eab308]"
      }, "Calculation"))), /*#__PURE__*/React.createElement("div", {
        className: "px-2 py-1.5 border-b border-white/[0.04] shrink-0 overflow-x-auto no-scrollbar"
      }, /*#__PURE__*/React.createElement("div", {
        className: "relative inline-flex items-center bg-black rounded border border-white/[0.08]",
        style: {
          padding: '2px'
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute rounded-sm pointer-events-none",
        style: {
          top: 2,
          bottom: 2,
          width: `calc(${100 / tabCount}% - 2px)`,
          left: `calc(${si / tabCount * 100}% + 1px)`,
          background: '#eab308',
          transition: 'left 0.3s cubic-bezier(0.34,1.56,0.64,1), width 0.3s cubic-bezier(0.34,1.56,0.64,1)',
          zIndex: 0
        }
      }), results.componentResults.map((c, i) => /*#__PURE__*/React.createElement("button", {
        key: i,
        onClick: () => handleTabClick(i),
        className: `relative z-10 px-3 py-1 text-[9px] uppercase tracking-wider transition-colors duration-200 shrink-0 whitespace-nowrap cursor-pointer ${!c.isIncluded ? 'opacity-40 line-through decoration-red-500' : ''}`,
        style: {
          color: si === i ? '#000' : 'rgba(255,255,255,0.35)'
        }
      }, (c?.name || 'Item').split(' ')[0])))), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 overflow-y-auto overflow-x-hidden calc-scroll px-2 pt-3 pb-16 space-y-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: "px-2 py-2 rounded bg-white/[0.02] border border-white/[0.04]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2.5"
      }, itemIcon && /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${itemIcon}`,
        className: "w-5 h-5 object-contain",
        alt: ""
      }), /*#__PURE__*/React.createElement("span", {
        className: `text-[13px] text-white uppercase leading-tight ${!compResult?.isIncluded ? 'line-through decoration-red-500' : ''}`
      }, displayName)), /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-[#eab308] uppercase tracking-widest mt-1 pl-0.5"
      }, displayType, !compResult?.isIncluded && /*#__PURE__*/React.createElement("span", {
        className: "text-red-500 ml-2"
      }, "(excluded)"))), (parse(activeC?.maxUnits, 1) > 1 || parse(activeC?.units, 1) > 1) && /*#__PURE__*/React.createElement(CompactSlider, {
        label: "Units",
        color: "blue",
        value: parse(overrides[si]?.units || activeC?.units, 1),
        max: parse(activeC?.maxUnits || activeC?.units, 1),
        min: 1,
        onChange: v => updateOverride('units', v)
      }), special?.hasCharge && /*#__PURE__*/React.createElement(CompactSlider, {
        label: "Charge",
        color: "orange",
        value: parse(overrides[si]?.charge || special.defaults?.charge, 0),
        max: 100,
        onChange: v => updateOverride('charge', v)
      }), /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-white/20 uppercase tracking-widest px-1"
      }, "Component Phases"), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P1 \u2014 Falloff & Scaling",
        data: p1,
        accent: "#60a5fa"
      }), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P2 \u2014 Penetration",
        data: compResult?.p2,
        accent: "#60a5fa"
      }), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P3 \u2014 Durability",
        data: compResult?.p3,
        accent: "#60a5fa"
      }), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P4 \u2014 Resistances",
        data: compResult?.p4,
        accent: "#60a5fa"
      }), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P5 \u2014 To Main Transfer",
        data: compResult?.p5,
        accent: "#60a5fa"
      })), /*#__PURE__*/React.createElement("div", {
        className: "space-y-2 pt-3 border-t border-white/[0.06]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-white/20 uppercase tracking-widest px-1"
      }, "Aggregate Totals"), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P6 \u2014 Part Totals",
        data: results.phase6_part_metrics,
        accent: "#eab308"
      }), /*#__PURE__*/React.createElement(PhaseBox, {
        title: "P7 \u2014 Main Totals",
        data: results.phase7_main_metrics,
        accent: "#eab308"
      }))));
    };
    return {
      Panel: AnalysisPanel
    };
  })();
  window.DamageCalc = window.DamageCalc || {};
  window.DamageCalc.Panel = window.DamageUI.Panel;
}

/* ── damage_model.jsx ──────────────────────────────────────────────── */
{
  window.DamageModel = {
    // Tunable constants consumed by the calc (part_damage.jsx).
    C: {
      equalArmorMult: 0.65,
      // AP == AV  -> 65% damage (white hitmarker)
      falloffKCoeff: 0.00095,
      // drag coefficient in the velocity fall-off term K
      falloffScale: 0.75,
      // fall-off = scale * e^(-K*d) + floor
      falloffFloor: 0.25 // fraction of damage retained at long range
    },
    phases: [{
      id: 'P1',
      name: 'Falloff & Scaling',
      def: 'Applies pellet/unit count and charge scaling, then damage fall-off with distance (ballistic) or blast radius (explosion).'
    }, {
      id: 'P2',
      name: 'Penetration',
      def: 'Compares weapon AP at the aim angle to the part armour value. AP > AV = full, AP = AV = 65%, AP < AV = nothing (ricochet).'
    }, {
      id: 'P3',
      name: 'Durability',
      def: 'Splits the shot between standard and durable damage by the part durability: standard*(1-dur) + durable*dur.'
    }, {
      id: 'P4',
      name: 'Resistances',
      def: 'Applies element resistances (fire / gas / explosion multipliers) to the part damage.'
    }, {
      id: 'P5',
      name: 'To-Main Transfer',
      def: 'Damage into a part also drains Main HP by the part "to main" percentage, plus a 1:1 bypass for explosions.'
    }, {
      id: 'P6',
      name: 'Part Totals',
      def: 'Aggregates every included component into part damage per shot and shots-to-break, with a time-to-kill.'
    }, {
      id: 'P7',
      name: 'Main Totals',
      def: 'Aggregates every component Main damage per shot.'
    }],
    params: [{
      k: 'Armour (AV)',
      v: 'Part armour value 0-10. Needs weapon AP greater than AV for full damage.'
    }, {
      k: 'AP (direct/slight/large/extreme)',
      v: 'Weapon armour penetration at four hit angles (<25, 26-60, 61-80, 81-90 degrees). Explosions use ap_direct only, minus 1 in the outer radius.'
    }, {
      k: 'Durability',
      v: 'Fraction 0-1 of the shot that uses the weapon durable damage instead of standard. 100% durable = only durable damage lands.'
    }, {
      k: 'Standard / Durable damage',
      v: 'Two damage values per weapon; durable is what durable parts and large-volume bodies take.'
    }, {
      k: 'To main',
      v: 'Fraction of part damage also applied to Main HP.'
    }, {
      k: 'Main transfer (Capped/Overflow)',
      v: 'Capped: transfer to Main is limited to the part HP. Overflow: excess damage carries past the part into Main.'
    }, {
      k: 'Constitution / Decay',
      v: 'A second "bleed" pool behind a part HP; decay is how fast it drains once HP is gone (0 = acts as extra HP).'
    }, {
      k: 'expl_mult / ExDR',
      v: 'Explosion multiplier for the part. ExDR = 1 - mult. 100% ExDR (mult 0) is explosion-immune, and the blast redirects to Main instead.'
    }, {
      k: 'Fire / Gas / Arc multipliers',
      v: 'Per-part element multipliers scaling the corresponding damage or DoT.'
    }, {
      k: 'Inner / Outer radius',
      v: 'Explosion blast radii. Full damage inside the inner radius; linear fall-off to 0 by the outer radius.'
    }, {
      k: 'Calibre / Mass / Drag / Velocity',
      v: 'Ballistic inputs to fall-off: higher calibre and drag increase fall-off; higher mass reduces it.'
    }],
    rules: ['Penetration gate: AP > AV = 100% (red), AP = AV = 65% (white), AP < AV = 0 (ricochet, no damage).', 'Explosions ignore durability (treated as fully durable) and use the ap_direct value only.', 'Fire and Gas are Damage-over-Time: they damage MAIN health only, against MAIN armour, scaled by the enemy element multiplier.', 'Beam / Fire / Gas are continuous: damage is a per-second rate (DPS), modelled as ~60 pseudo-shots per minute.', 'A destroyed part only kills the enemy if it is fatal, or if Main HP reaches 0 through transfer.', 'The targeting arc is green when AP > AV, orange when AP = AV, red when AP < AV.'],
    // Formula bodies; {equalArmorMult} etc. are filled from C by the info panel so they stay in sync.
    formulas: [{
      name: 'Durability split',
      expr: 'dmg = standard*(1 - durability) + durable*durability'
    }, {
      name: 'Penetration',
      expr: 'mult = AP>AV ? 1 : AP==AV ? {equalArmorMult} : 0'
    }, {
      name: 'Ballistic fall-off',
      expr: 'K = {falloffKCoeff} * drag * calibre^2 / mass ;  mult = {falloffScale}*e^(-K*d) + {falloffFloor}'
    }, {
      name: 'Explosion fall-off',
      expr: '1 inside inner radius, linear to 0 at outer radius (AP -1 past inner)'
    }, {
      name: 'To-Main transfer',
      expr: 'mainDmg = partDmg * to_main   (+ partDmg for explosion bypass)'
    }]
  };
}

/* ── part_damage.jsx ───────────────────────────────────────────────── */
{
  console.log("[PartDamage.jsx] V4.8 (Explicit Multipliers) Loaded");
  (function () {
    try {
      const EPSILON = 0.00001;
      const safeFloat = (val, fallback = 0) => {
        if (val === 'Infinite') return Infinity;
        if (val == null || val === '') return fallback;
        const str = String(val);
        if (str.includes('%')) {
          const n = parseFloat(str.replace(/[^0-9.-]/g, ''));
          return isNaN(n) ? fallback : n / 100;
        }
        const n = parseFloat(str.replace(/[^0-9.-]/g, ''));
        return isNaN(n) ? fallback : n;
      };
      const calculateHit = (includedComponentsArg, overrides = {}, context = {}, target, mainTarget = null) => {
        if (!includedComponentsArg || !target) return null;
        const includedComponents = Array.isArray(includedComponentsArg) ? includedComponentsArg : [includedComponentsArg];
        const fullItemManifest = context.fullItemManifest || includedComponents;
        const activeViewId = String(context.activeComponentId || "");
        const itemName = context.itemName || fullItemManifest[0]?.item || "Unknown Item";
        const targetStats = {
          armor: safeFloat(target.armour),
          durability: safeFloat(target.durability),
          health: safeFloat(target.hp),
          main_cap: safeFloat(target.main_cap),
          to_main: safeFloat(target.to_main),
          constitution: safeFloat(target.constitution),
          fireResist: safeFloat(target.fire_mult || target.fire, 1.0),
          explResist: target.expl_mult !== undefined ? safeFloat(target.expl_mult, 1.0) : target.exdr !== undefined ? Math.max(0, 1 - safeFloat(target.exdr, 0)) : 1.0,
          lethal: (target.lethal || '').toLowerCase() === 'yes'
        };
        const mainHP = mainTarget ? safeFloat(mainTarget.hp) : 0;

        // --- PER-COMPONENT CALCULATION (PHASES 1 - 5) ---
        const componentResults = fullItemManifest.map((comp, index) => {
          const compId = String(comp.id);
          const isIncluded = includedComponents.some(ic => String(ic.id) === compId);
          const isActive = compId === activeViewId;
          const cTypeLower = (comp.type || 'Ballistic').toLowerCase();

          // Early-exit: excluded components skip all phase calculations.
          // They still appear in the results array (for the UI tab list) but with
          // zeroed outputs so they don't affect aggregation.
          if (!isIncluded) {
            return {
              name: comp.item || comp.name,
              type: comp.type,
              isIncluded: false,
              isActive,
              ispartdamageallowed: false,
              component_potential: 0,
              p1: null,
              p2: null,
              p3: null,
              p4: {
                p4_part_damage: 0,
                component_type: comp.type,
                resistance_used: 1,
                fire_modifier: 1,
                explosive_modifier: 1
              },
              p5: {
                ismaindamageallowed: true,
                ismainbypassallowed: false,
                main_cap: 0,
                to_main: 0,
                constitution: 0,
                main_transfer_damage: 0,
                main_bypass_damage: 0,
                total_component_main_damage: 0
              }
            };
          }

          // ⚡ SOURCING OVERRIDES (Units & Charge)
          const compOverride = overrides[compId] || overrides[index] || {};
          const specialLogic = window.SpecialItemRegistry?.get(itemName, comp);
          const hasChargeRules = specialLogic && specialLogic.hasCharge;
          const activeCharge = hasChargeRules ? compOverride.charge !== undefined ? safeFloat(compOverride.charge) : context.specialCharge !== undefined ? context.specialCharge : specialLogic.defaults?.charge || 0 : "N/A";
          const activeUnits = compOverride.units !== undefined ? safeFloat(compOverride.units) : safeFloat(comp.units, 1);

          // Permissions
          const ispartdamageallowed = !['fire', 'gas'].includes(cTypeLower);
          const ismaindamageallowed = true;
          const ismainbypassallowed = cTypeLower === 'explosion';

          // Run Registry Calculation
          const baseStatsForRegistry = {
            ...comp,
            charge: hasChargeRules ? activeCharge : 0,
            base: safeFloat(comp.base),
            durable: safeFloat(comp.durable)
          };
          const scaledStats = hasChargeRules ? specialLogic.calculate(baseStatsForRegistry) : baseStatsForRegistry;

          // --- PHASE 1: FALLOFF & SCALING ---
          const chargeModifier = hasChargeRules && baseStatsForRegistry.base > 0 ? safeFloat(scaledStats.base) / baseStatsForRegistry.base : 1.0;
          const isExplosion = cTypeLower === 'explosion';
          const isProjectile = cTypeLower === 'projectile' || cTypeLower === 'ballistic';
          const muzzleBase = activeUnits * safeFloat(scaledStats.base);
          const muzzleDurable = activeUnits * safeFloat(scaledStats.durable);
          let currentBase = muzzleBase;
          let currentDurable = muzzleDurable;
          const impact_dist = safeFloat(context.explosionDist || 0);
          let nullified = impact_dist > 0 && isProjectile;
          if (nullified) {
            currentBase = 0;
            currentDurable = 0;
          }
          const engagementDist = safeFloat(context.distance?.match(/[\d.]+/)?.[0] || 1);
          const currentMode = isExplosion ? 'Radial' : 'Engineered';
          let p1 = {
            base: muzzleBase,
            durable: muzzleDurable,
            units: activeUnits,
            charge: activeCharge,
            charge_modifier: chargeModifier,
            falloff_mode: currentMode,
            engagement_distance: engagementDist,
            impact_distance: impact_dist,
            nullified,
            k: 0,
            falloff_modifier: 1,
            modifiedBase: currentBase,
            modifiedDurable: currentDurable,
            falloffModifiedBase: currentBase,
            falloffModifiedDurable: currentDurable
          };
          if (currentMode === 'Engineered' && !nullified) {
            const K = (window.DamageModel?.C?.falloffKCoeff ?? 0.00095) * (safeFloat(comp.drag) * Math.pow(safeFloat(comp.calibre ?? comp.caliber), 2)) / (safeFloat(comp.mass) || 1); // DB column is British 'calibre'
            const modifier = (window.DamageModel?.C?.falloffScale ?? 0.75) * Math.exp(-K * engagementDist) + (window.DamageModel?.C?.falloffFloor ?? 0.25);
            p1.k = K;
            p1.falloff_modifier = modifier;
            p1.falloffModifiedBase = currentBase * modifier;
            p1.falloffModifiedDurable = currentDurable * modifier;
          } else if (currentMode === 'Radial') {
            // --- EXPLOSION FALLOFF LOGIC ---
            const innerR = safeFloat(comp.inner_radius || comp.innerR || 0);
            const outerR = safeFloat(comp.outer_radius || comp.outerR || 0);
            let modifier = 1.0;
            if (outerR > 0) {
              if (impact_dist <= innerR) {
                modifier = 1.0;
              } else if (impact_dist >= outerR) {
                modifier = 0.0;
              } else {
                const range = outerR - innerR;
                if (range > 0) {
                  modifier = (outerR - impact_dist) / range;
                } else {
                  modifier = 0.0;
                }
              }
            }
            p1.falloff_modifier = modifier;
            p1.falloffModifiedBase = currentBase * modifier;
            p1.falloffModifiedDurable = currentDurable * modifier;
          }

          // Phase 2: Penetration
          const angleKey = isExplosion ? 'ap_direct' : context.angle || 'ap_direct';
          const resolvedAP = safeFloat(scaledStats[angleKey] || scaledStats.ap || comp[angleKey]);
          const penMod = resolvedAP > targetStats.armor ? 1.0 : resolvedAP === targetStats.armor ? window.DamageModel?.C?.equalArmorMult ?? 0.65 : 0;
          const p2 = {
            angle_used: angleKey,
            component_ap: resolvedAP,
            target_armour: targetStats.armor,
            penetration_modifier: penMod,
            armourModifiedBase: p1.falloffModifiedBase * penMod,
            armourModifiedDurable: p1.falloffModifiedDurable * penMod
          };

          // Phase 3: Durability
          const dur = targetStats.durability;
          const p3 = {
            target_durability: dur,
            durabilityModifiedBase: (1 - dur) * p2.armourModifiedBase,
            durabilityModifiedDurable: dur * p2.armourModifiedDurable,
            p3_part_damage: (1 - dur) * p2.armourModifiedBase + dur * p2.armourModifiedDurable
          };

          // Phase 4: Resistances
          let resMod = 1.0;
          // Standard resistance check + explicit map
          if (cTypeLower === 'fire') resMod = targetStats.fireResist;else if (cTypeLower === 'explosion') resMod = targetStats.explResist;else if (target[cTypeLower + '_mod']) resMod = safeFloat(target[cTypeLower + '_mod']);
          const p4 = {
            component_type: comp.type,
            resistance_used: resMod,
            fire_modifier: targetStats.fireResist,
            explosive_modifier: targetStats.explResist,
            p4_part_damage: p3.p3_part_damage * resMod
          };

          // Phase 5: Damage to Main
          const main_transfer_damage = ismaindamageallowed ? targetStats.to_main * p4.p4_part_damage : 0;
          const main_bypass_damage = ismaindamageallowed && ismainbypassallowed ? p4.p4_part_damage : 0;
          const p5 = {
            ismaindamageallowed,
            ismainbypassallowed,
            main_cap: targetStats.main_cap,
            to_main: targetStats.to_main,
            constitution: targetStats.constitution,
            main_transfer_damage,
            main_bypass_damage,
            total_component_main_damage: main_transfer_damage + main_bypass_damage
          };
          return {
            name: comp.item || comp.name,
            type: comp.type,
            isIncluded,
            isActive,
            ispartdamageallowed,
            component_potential: muzzleBase + muzzleDurable,
            p1,
            p2,
            p3,
            p4,
            p5
          };
        });

        // --- AGGREGATION ---
        const primary = fullItemManifest[0];
        const rpm = safeFloat(primary.rpm);
        const mag_size = safeFloat(primary.mag_size, 1);
        const isContinuous = fullItemManifest.some(c => ['beam', 'fire', 'gas'].includes((c.type || '').toLowerCase()));
        let p6_part_damage = 0;
        let item_potential = 0;
        let p7_main_damage = 0;
        componentResults.forEach(res => {
          const isCompCont = ['beam', 'fire', 'gas'].includes(res.type.toLowerCase());
          const potential = res.component_potential;
          const partOut = res.isIncluded && res.ispartdamageallowed ? res.p4.p4_part_damage : 0;
          const mainOut = res.isIncluded && res.p5.ismaindamageallowed ? res.p5.total_component_main_damage : 0;
          if (isContinuous && !isCompCont) {
            item_potential += potential * (rpm / 60);
            p6_part_damage += partOut * (rpm / 60);
            p7_main_damage += mainOut * (rpm / 60);
          } else {
            item_potential += potential;
            p6_part_damage += partOut;
            p7_main_damage += mainOut;
          }
        });
        const part_efficiency = item_potential > 0 ? p6_part_damage / item_potential : 0;
        let shots_to_break = "N/A",
          ttk = 0;
        if (p6_part_damage > 0 && targetStats.health !== Infinity) {
          if (isContinuous) {
            // burn = seconds to deplete the part's HP at the current DPS rate
            const burn = targetStats.health / p6_part_damage;
            // mag duration in seconds: how long one full magazine lasts
            // Dividing burn (seconds) by mag_size (rounds) was dimensionally wrong —
            // use time-per-mag instead so reloads is unitless (seconds / seconds).
            const magDurationSec = rpm > 0 ? mag_size / (rpm / 60) : Infinity;
            const reloads = Math.floor(burn / magDurationSec);
            ttk = burn + reloads * safeFloat(primary.reload) + (reloads + 1) * safeFloat(primary.buildup);
          } else {
            shots_to_break = Math.ceil(targetStats.health / p6_part_damage);
            const reloads = Math.floor((shots_to_break - 1) / mag_size);
            const interval = rpm > 0 ? 60 / rpm : 0;
            const buildup = primary.buildup_freq === 'shot' ? shots_to_break * safeFloat(primary.buildup) : (reloads + 1) * safeFloat(primary.buildup);
            ttk = (shots_to_break - 1) * interval + reloads * safeFloat(primary.reload) + buildup;
          }
        }
        const phase6_part_metrics = {
          p6_part_damage,
          item_potential,
          part_efficiency,
          is_continuous: isContinuous,
          shots_to_break,
          ttk,
          rpm,
          mag_size
        };
        const phase7_main_metrics = {
          p7_main_damage
        };
        if (window.DamageLogger?.print) {
          const enhancedContext = {
            ...context,
            overrides
          };
          window.DamageLogger.print({
            includedComponents,
            fullItemManifest,
            target,
            context: enhancedContext
          }, {
            componentResults,
            phase6_part_metrics,
            phase7_main_metrics
          });
        }
        return {
          componentResults,
          targetStats,
          phase6_part_metrics,
          phase7_main_metrics,
          // --- FLAT API ---
          totalHitDmg: p6_part_damage,
          dmgToMainPerShot: p7_main_damage,
          shotsToBreak: shots_to_break,
          ttk,
          partHP: targetStats.health,
          coreHP: mainHP,
          isLethalPart: targetStats.lethal,
          partName: target.part,
          isContinuous
        };
      };

      // SAFE MERGE: Ensure we don't overwrite the Panel if it was attached earlier
      window.DamageCalc = Object.assign(window.DamageCalc || {}, {
        calculateHit,
        safeFloat
      });

      // Alias for compatibility
      window.PartDamageCalculator = window.DamageCalc;
    } catch (err) {
      console.error("[PartDamage.jsx] Error:", err);
    }
  })();
}

/* ── damage_log.jsx ────────────────────────────────────────────────── */
{
  window.DamageLogger = (() => {
    const print = (rawInputs, resolvedData) => {
      if (typeof window === 'undefined') return;
      const {
        includedComponents,
        fullItemManifest,
        target,
        context
      } = rawInputs;
      const {
        componentResults,
        phase6_part_metrics,
        phase7_main_metrics
      } = resolvedData;
      try {
        const itemName = fullItemManifest?.[0]?.item || "Weapon Analysis";
        console.group(`Tactical Analysis: ${itemName}`);

        // 1. Initial Raw Objects
        console.log("--- Initial Input Objects ---");
        console.log("Full Item Manifest:", fullItemManifest);
        console.log("Included (Checked) Components:", includedComponents);
        console.log("Target Part Data:", target);
        console.log("Overrides & Context:", context); // Context now contains the 'overrides' object

        // 5. Final Summary Objects
        console.groupCollapsed("Resolved Data Summary Objects");
        console.log("Component Results Array:", componentResults);
        console.log("Part Metrics (P6):", phase6_part_metrics);
        console.log("Main Metrics (P7):", phase7_main_metrics);
        console.groupEnd();
        console.groupEnd();
      } catch (e) {
        console.warn("Logger Error:", e);
      }
    };
    return {
      print
    };
  })();
}

/* ── overlays.jsx ──────────────────────────────────────────────────── */
{
  window.OverlayManager = (() => {
    // --- COLOR PALETTES (Synced with UI) ---

    // Matches SHIELD_COLORS from damage_ui.jsx
    const ARMOUR_COLORS = {
      0: 0xa3d2e3,
      // Unarmoured I
      1: 0x636363,
      // Unarmoured II
      2: 0xcccccc,
      // Light
      3: 0xa0522d,
      // Medium
      4: 0xffa500,
      // Heavy
      5: 0xff4500,
      // Tank I
      6: 0xff0000,
      // Tank II
      7: 0xb22222,
      // Tank III
      8: 0x4c0000,
      // Tank IV
      9: 0x1c1c1c,
      // Tank V
      10: 0x000000,
      // Tank VI
      99: 0x000000 // Indestructible
    };
    const getArmourColor = val => {
      // Fallback for high tank levels if not explicitly listed
      if (val > 10 && val < 99) return 0x000000;
      return ARMOUR_COLORS[val] !== undefined ? ARMOUR_COLORS[val] : 0xffffff;
    };
    const getDurabilityColor = val => {
      // Matches durabilityLevels in overlay_info.jsx
      // 0% -> 100%
      const v = Math.min(1, Math.max(0, parseFloat(val) || 0));
      if (v === 0) return 0x00ff55; // NO DURABILITY (0%) - Green
      if (v <= 0.25) return 0xf5ee1a; // STANDARD (0-25%) - Yellow
      if (v <= 0.50) return 0xff8400; // MIXED (25-50%) - Orange
      if (v <= 0.75) return 0xff0000; // DURABLE (50-75%) - Red
      return 0x850000; // HIGHLY DURABLE (75-100%) - Dark Red
    };
    const getExResColor = val => {
      // Matches exResLevels in overlay_info.jsx
      // Multiplier: 1.0 (Normal) -> 0.0 (Immune)
      const v = parseFloat(val);
      if (isNaN(v)) return 0xcccccc;
      if (v > 1.0) return 0xff00c8; // EXTRA VULNERABLE (>1.0) - Pink
      if (v === 1.0) return 0xcccccc; // NO RESISTANCE (1.0) - Grey
      if (v >= 0.6) return 0xb3ff00; // RESISTANT (0.6-1.0) - Lime
      if (v >= 0.3) return 0xffe100; // HIGHLY RESISTANT (0.3-0.6) - Yellow
      if (v > 0.0) return 0xff7b00; // EXTREME RESISTANCE (0.0-0.3) - Orange
      return 0xff0000; // IMMUNITY (0.0) - Red
    };
    const colorForPart = (mode, ps) => {
      if (mode === 'armour') {
        const v = ps.armour;
        return v !== null && v !== undefined && v !== '' ? getArmourColor(parseInt(v)) : null;
      }
      if (mode === 'durability') {
        const v = ps.durability;
        return v !== null && v !== undefined && v !== '' ? getDurabilityColor(v) : null;
      }
      if (mode === 'exRes') {
        const v = ps.expl_mult;
        return v !== null && v !== undefined && v !== '' ? getExResColor(v) : null;
      }
      return null;
    };
    const getMap = (mode, parts, meshMappings, selectedEnemy) => {
      if (!mode || mode === 'none' || !parts) return null;
      const colorMap = {};
      const normalize = s => (s || '').toLowerCase().trim().replace(/_/g, '').replace(/ /g, '');
      let enemyMap = null;
      if (meshMappings && meshMappings.factions && selectedEnemy) {
        const targetEnemy = normalize(selectedEnemy);
        for (const faction of meshMappings.factions) {
          enemyMap = faction.enemies.find(e => normalize(e.enemy) === targetEnemy);
          if (enemyMap) break;
        }
      }
      if (enemyMap) {
        // Real model: colour by GLTF mesh names.
        parts.forEach(ps => {
          const mapEntry = enemyMap.parts.find(pp => pp.enemy_stats_db_part === ps.part);
          if (mapEntry && mapEntry.meshes) {
            const color = colorForPart(mode, ps);
            if (color !== null) mapEntry.meshes.forEach(m => {
              colorMap[m] = color;
            });
          }
        });
      } else {
        // Procedural placeholder: colour by DB part name (== facet mesh name).
        parts.forEach(ps => {
          const color = colorForPart(mode, ps);
          if (color !== null && ps.part) colorMap[ps.part] = color;
        });
      }
      return colorMap;
    };
    return {
      getMap
    };
  })();
}

/* ── procedural_model.jsx ──────────────────────────────────────────── */
{
  window.ProceduralModel = (() => {
    // Evenly distributed unit vectors on a sphere (Fibonacci spiral).
    const fibSphere = (n, THREE) => {
      const pts = [];
      if (n <= 0) return pts;
      if (n === 1) {
        pts.push(new THREE.Vector3(0, 0, 1));
        return pts;
      }
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < n; i++) {
        const y = 1 - i / (n - 1) * 2; // 1 .. -1
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const t = golden * i;
        pts.push(new THREE.Vector3(Math.cos(t) * r, y, Math.sin(t) * r));
      }
      return pts;
    };
    const isFatal = p => String(p.fatal).toLowerCase() === 'yes' || String(p.fatal) === '1';
    const partName = p => String(p.part || p.name || '').toLowerCase().trim();
    const build = (parts, THREE, meshNameCache, opts = {}) => {
      const group = new THREE.Group();
      group.name = 'ProceduralHologram';
      group.userData.isProcedural = true;
      group.userData.layers = {};
      const list = Array.isArray(parts) ? parts.filter(p => partName(p)) : [];
      const baseR = opts.baseRadius || 2.2;
      const gap = opts.layerGap || 0.9;

      // Faint wireframe core so an empty inner layer still reads as a body.
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(baseR * 0.55, 1), new THREE.MeshBasicMaterial({
        color: 0xff5f00,
        wireframe: true,
        transparent: true,
        opacity: 0.12
      }));
      core.name = '__core__';
      group.add(core);
      if (!list.length) {
        // No part data at all — fall back to a single translucent hull.
        const g = new THREE.IcosahedronGeometry(baseR, 1);
        group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({
          color: 0xff5f00,
          transparent: true,
          opacity: 0.15
        })));
        group.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({
          color: 0xff5f00,
          transparent: true,
          opacity: 0.6
        })));
        return group;
      }

      // Group parts by layer; layer 0 = innermost, higher layers = outer plating.
      const byLayer = {};
      list.forEach(p => {
        const L = parseInt(p.layer);
        (byLayer[Number.isFinite(L) ? L : 0] ||= []).push(p);
      });
      const layers = Object.keys(byLayer).map(Number).sort((a, b) => a - b);
      const outer = layers[layers.length - 1];
      layers.forEach(L => {
        const lp = byLayer[L];
        const R = baseR + L * gap;
        const dirs = fibSphere(lp.length, THREE);
        // panel radius so the shell is roughly tiled (scales with shell size, shrinks with count)
        const panelR = Math.max(0.28, R * 1.9 / Math.sqrt(lp.length + 2));
        const layerGroup = new THREE.Group();
        layerGroup.name = 'layer_' + L;
        layerGroup.userData.layer = L;
        lp.forEach((p, i) => {
          const dir = dirs[i].clone();
          const fatal = isFatal(p);
          const isOuter = L === outer && layers.length > 1;

          // Hexagonal facet plate.
          const geo = new THREE.CircleGeometry(panelR, 6);
          const col = fatal ? 0xff3b30 : isOuter ? 0x8899aa : 0x2f9bff;
          const mat = new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.18,
            transparent: true,
            opacity: isOuter ? 0.55 : 0.9,
            roughness: 0.45,
            metalness: 0.1,
            side: THREE.DoubleSide
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.name = partName(p); // <-- integrates with overlay/highlight/pick
          mesh.userData = {
            part: p.part,
            layer: L,
            fatal,
            dbPart: p
          };
          const pos = dir.multiplyScalar(R);
          mesh.position.copy(pos);
          mesh.lookAt(pos.clone().multiplyScalar(2)); // face outward

          // facet edge outline
          mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.22
          })));
          layerGroup.add(mesh);
          (group.userData.layers[L] ||= []).push(mesh);
          if (meshNameCache && mesh.name) meshNameCache.set(mesh.name, mesh);
        });
        group.add(layerGroup);
      });
      return group;
    };

    // Layer visibility (drives the toggle buttons).
    const setLayerVisibility = (model, layer, visible) => {
      if (!model) return;
      const g = model.children.find(c => c.name === 'layer_' + layer);
      if (g) g.visible = !!visible;
    };
    const getLayers = model => {
      if (!model || !model.userData || !model.userData.layers) return [];
      return Object.keys(model.userData.layers).map(Number).sort((a, b) => a - b);
    };
    return {
      build,
      setLayerVisibility,
      getLayers
    };
  })();
}

/* ── scene.jsx ─────────────────────────────────────────────────────── */
{
  window.SceneEngine = (() => {
    let state = {
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      composer: null,
      outlinePass: null,
      currentModel: null,
      figure: null,
      rings: [],
      initialized: false,
      activeCurve: null,
      time: 0,
      mixer: null,
      clock: null,
      animationsEnabled: true,
      originalMaterials: new Map(),
      meshNameCache: new Map(),
      debugHelpers: null,
      arcLine: null,
      arcLineMat: null,
      angleLine: null,
      angleLabel: null,
      _arcSegments: 0,
      _arcLinePositions: null,
      // Lighting & env
      ambientLight: null,
      keyLight: null,
      spotlight: null,
      spotBeam: null,
      starField: null,
      arena: null,
      cloudsTexture: null,
      currentEnv: 'clouds',
      stripeMat: null
    };

    // Scratch Vector3s reused per frame — zero allocations
    let _scratchA = null;
    let _scratchB = null;
    let modelLoadedCallbacks = [];
    let progressCallbacks = [];
    const disposeNode = node => {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());else node.material.dispose();
      }
    };
    const createPlaceholder = () => {
      const THREE = window.THREE;
      const group = new THREE.Group();
      const geometry = new THREE.BoxGeometry(2.5, 5, 2.5);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({
        color: 0xFF5F00,
        transparent: true,
        opacity: 0.6
      })));
      group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
        color: 0xFF5F00,
        transparent: true,
        opacity: 0.15
      })));
      return group;
    };
    const getControllingBone = mesh => {
      if (!mesh.isSkinnedMesh || !mesh.skeleton) return null;
      if (mesh.geometry.attributes.skinIndex) {
        const index = mesh.geometry.attributes.skinIndex.getX(0);
        if (mesh.skeleton.bones[index]) return mesh.skeleton.bones[index];
      }
      const cleanMeshName = mesh.name.toLowerCase().replace(/^biti_|^cha_/, '');
      return mesh.skeleton.bones.find(b => {
        const cleanBoneName = b.name.toLowerCase().replace(/^biti_|^cha_/, '');
        return cleanBoneName.includes(cleanMeshName) || cleanMeshName.includes(cleanBoneName);
      });
    };
    let _cornerPool = null;
    const getBoxCorners = box => {
      const xs = [box.min.x, box.max.x],
        ys = [box.min.y, box.max.y],
        zs = [box.min.z, box.max.z];
      let i = 0;
      for (let xi = 0; xi < 2; xi++) for (let yi = 0; yi < 2; yi++) for (let zi = 0; zi < 2; zi++) {
        _cornerPool[i].set(xs[xi], ys[yi], zs[zi]);
        i++;
      }
      return _cornerPool;
    };
    const init = containerId => {
      const THREE = window.THREE;
      if (state.initialized || !THREE) return;
      const container = document.getElementById(containerId);
      if (!container) return;
      _cornerPool = Array.from({
        length: 8
      }, () => new THREE.Vector3());
      _scratchA = new THREE.Vector3();
      _scratchB = new THREE.Vector3();
      state.scene = new THREE.Scene();
      state.clock = new THREE.Clock();

      // Load clouds texture (cached for switching back)
      new THREE.TextureLoader().load('skyboxes/clouds.jpeg', texture => {
        texture.mapping = THREE.EquirectangularReflectionMapping;
        state.cloudsTexture = texture;
        state.scene.background = texture;
      });
      state.camera = new THREE.PerspectiveCamera(65, container.clientWidth / container.clientHeight, 0.1, 2000);
      state.camera.position.set(25, 18, 25);
      state.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true
      });
      state.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      state.renderer.setSize(container.clientWidth, container.clientHeight);
      state.renderer.setClearColor(0x000000, 1);
      state.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      state.renderer.toneMappingExposure = 1.0;
      // Physically correct light falloff — SpotLight distance/decay work realistically
      // r150: physicallyCorrectLights, r155+: useLegacyLights (inverted)
      if (state.renderer.useLegacyLights !== undefined) state.renderer.useLegacyLights = false;else state.renderer.physicallyCorrectLights = true;
      // Enable shadow maps for spotlight
      state.renderer.shadowMap.enabled = true;
      state.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(state.renderer.domElement);
      state.renderer.domElement.style.touchAction = 'none';

      // --- SMOOTH ZOOM ---
      if (window.OrbitControls) {
        state.controls = new window.OrbitControls(state.camera, state.renderer.domElement);
        state.controls.enableDamping = true;
        state.controls.dampingFactor = 0.08;
        state.controls.target.set(0, 1.5, 0);
        state.controls.zoomSpeed = 1.5;
        state.controls.minDistance = 5;
        state.controls.maxDistance = 300;
      }

      // --- LIGHTING (refs stored for environment switching) ---
      // With useLegacyLights=false, intensities are physically based (lm, cd)
      state.ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
      state.scene.add(state.ambientLight);
      state.keyLight = new THREE.DirectionalLight(0xffffff, 3.0);
      state.keyLight.position.set(100, 200, 150);
      state.scene.add(state.keyLight);

      // --- SPOTLIGHT RIG (hidden until starfield mode) ---
      const spotPos = new THREE.Vector3(25, 40, -15);
      const spotTarget = new THREE.Vector3(0, 2, 0);
      state.spotlight = new THREE.SpotLight(0xffffff, 0, 120, Math.PI / 7, 0.4, 1.5);
      state.spotlight.position.copy(spotPos);
      state.spotlight.target.position.copy(spotTarget);
      state.spotlight.castShadow = true;
      state.spotlight.shadow.mapSize.width = 1024;
      state.spotlight.shadow.mapSize.height = 1024;
      state.spotlight.shadow.bias = -0.002;
      state.spotlight.shadow.camera.near = 5;
      state.spotlight.shadow.camera.far = 120;
      state.spotlight.visible = false;
      state.scene.add(state.spotlight);
      state.scene.add(state.spotlight.target);

      // --- VISIBLE VOLUMETRIC BEAM ---
      // Direction from light source to target
      const beamDir = new THREE.Vector3().subVectors(spotTarget, spotPos);
      const beamLen = beamDir.length();
      beamDir.normalize();

      // Cone radius at the ground end
      const coneAngle = Math.PI / 7;
      const beamRadius = Math.tan(coneAngle) * beamLen * 0.5;

      // Cylinder from tip (source) to wide end (target), default Y-axis
      const beamGeo = new THREE.CylinderGeometry(0.15, beamRadius, beamLen, 48, 1, true);
      // Shift so top of cylinder is at local origin (the light source)
      beamGeo.translate(0, -beamLen / 2, 0);
      state.spotBeam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
        uniforms: {
          uTime: {
            value: 0
          }
        },
        vertexShader: `
                varying vec3 vLocalPos;
                varying vec2 vUv;
                varying float vHeight;
                void main() {
                    vLocalPos = position;
                    vUv = uv;
                    // Height: 0 at source (top), 1 at ground (bottom)
                    vHeight = clamp(-position.y / ${beamLen.toFixed(1)}, 0.0, 1.0);
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`,
        fragmentShader: `
                uniform float uTime;
                varying vec3 vLocalPos;
                varying vec2 vUv;
                varying float vHeight;
                void main() {
                    // Core beam: brighter near centre, fading to edges
                    float radial = length(vLocalPos.xz) / (${beamRadius.toFixed(1)} * vHeight + 0.01);
                    float coreFade = exp(-radial * radial * 3.0);

                    // Height fade: bright near source, dimming toward ground
                    float heightFade = mix(0.8, 0.15, vHeight * vHeight);

                    // Dust/particulate noise — scrolling 3D noise approximation
                    float nx = vLocalPos.x * 1.5 + uTime * 0.3;
                    float ny = vLocalPos.y * 0.8 - uTime * 0.5;
                    float nz = vLocalPos.z * 1.5;
                    float noise = fract(sin(nx * 12.9898 + ny * 78.233 + nz * 45.164) * 43758.5453);
                    float dust = 0.7 + noise * 0.3;

                    float alpha = coreFade * heightFade * dust * 0.12;

                    // White with very slight warmth
                    vec3 col = vec3(1.0, 0.98, 0.95);

                    gl_FragColor = vec4(col, alpha);
                }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      }));

      // Orient: rotate from default Y-down to actual beam direction
      const yAxis = new THREE.Vector3(0, -1, 0);
      state.spotBeam.quaternion.setFromUnitVectors(yAxis, beamDir);
      state.spotBeam.position.copy(spotPos);
      state.spotBeam.visible = false;
      state.scene.add(state.spotBeam);

      // Starfield particles (created hidden)
      const starCount = 2000;
      const starGeo = new THREE.BufferGeometry();
      const starPositions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 400 + Math.random() * 200;
        starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        starPositions[i * 3 + 2] = r * Math.cos(phi);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
      state.starField = new THREE.Points(starGeo, new THREE.PointsMaterial({
        color: 0xffffff,
        size: 1.5,
        sizeAttenuation: true,
        transparent: true,
        opacity: 0.8
      }));
      state.starField.visible = false;
      state.scene.add(state.starField);
      const createDistanceLabelLocal = text => {
        const canvas = document.createElement('canvas');
        canvas.width = 128;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.font = 'bold 32px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(text, 64, 40);
        const texture = new THREE.CanvasTexture(canvas);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
          map: texture,
          transparent: true,
          opacity: 0.8,
          depthWrite: false
        }));
        sprite.scale.set(4, 2, 1);
        sprite.renderOrder = 10;
        return sprite;
      };

      // --- ARENA ---
      const arenaHeight = 4;
      state.arena = new THREE.Mesh(new THREE.CylinderGeometry(160, 160, arenaHeight, 48), new THREE.MeshStandardMaterial({
        color: 0x222222,
        transparent: true,
        opacity: 0.7,
        roughness: 0.9,
        metalness: 0.0
      }));
      state.arena.position.y = -(arenaHeight / 2);
      state.arena.renderOrder = 1;
      state.arena.receiveShadow = true;
      state.scene.add(state.arena);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide
      });
      for (let d = 10; d <= 150; d += 10) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(d - 0.15, d + 0.15, 48), ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.01;
        state.scene.add(ring);
        const label = createDistanceLabelLocal(`${d}M`);
        label.position.set(5, 0.2, -d);
        state.scene.add(label);
      }

      // --- PLAYER FIGURE ---
      const personMat = new THREE.MeshStandardMaterial({
        color: 0x0088FF,
        emissive: 0x0088FF,
        emissiveIntensity: 1.0
      });
      state.figure = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 0.6), personMat);
      body.position.y = 1.0;
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), personMat);
      head.position.y = 2.4;
      head.castShadow = true;
      state.figure.add(body, head);
      state.scene.add(state.figure);

      // --- ARC LINE WITH TRAVELING PULSE ---
      // A static glowing line along the trajectory. A bright pulse sweeps along it.
      const ARC_SEGMENTS = 120;
      state.arcLineMat = new THREE.ShaderMaterial({
        uniforms: {
          uBaseColor: {
            value: new THREE.Color(0xeab308)
          },
          uPulseColor: {
            value: new THREE.Color(0xffffff)
          },
          uPulseT: {
            value: 0.0
          },
          // 0→1 primary pulse position
          uPulse2T: {
            value: 0.5
          },
          // second staggered pulse
          uBaseAlpha: {
            value: 0.15
          },
          // dim static line
          uPulseWidth: {
            value: 0.06
          } // gaussian width of pulse
        },
        vertexShader: `
                attribute float arcT;
                varying float vT;
                void main() {
                    vT = arcT;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }`,
        fragmentShader: `
                uniform vec3 uBaseColor;
                uniform vec3 uPulseColor;
                uniform float uPulseT;
                uniform float uPulse2T;
                uniform float uBaseAlpha;
                uniform float uPulseWidth;
                varying float vT;
                void main() {
                    float d1 = abs(vT - uPulseT);
                    float d2 = abs(vT - uPulse2T);
                    float pulse1 = exp(-d1 * d1 / (2.0 * uPulseWidth * uPulseWidth));
                    float pulse2 = exp(-d2 * d2 / (2.0 * uPulseWidth * uPulseWidth)) * 0.5;
                    float pulse = max(pulse1, pulse2);
                    vec3 col = mix(uBaseColor, uPulseColor, pulse);
                    float alpha = uBaseAlpha + pulse * 0.85;
                    gl_FragColor = vec4(col, alpha);
                }`,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      // Pre-allocate arc line geometry (positions + arcT attribute updated in updateEngagement)
      const arcLinePositions = new Float32Array((ARC_SEGMENTS + 1) * 3);
      const arcLineT = new Float32Array(ARC_SEGMENTS + 1);
      for (let i = 0; i <= ARC_SEGMENTS; i++) arcLineT[i] = i / ARC_SEGMENTS;
      const arcLineGeo = new THREE.BufferGeometry();
      const arcPosAttr = new THREE.BufferAttribute(arcLinePositions, 3);
      arcPosAttr.setUsage(THREE.DynamicDrawUsage);
      arcLineGeo.setAttribute('position', arcPosAttr);
      arcLineGeo.setAttribute('arcT', new THREE.BufferAttribute(arcLineT, 1));
      state.arcLine = new THREE.Line(arcLineGeo, state.arcLineMat);
      state.arcLine.frustumCulled = false;
      state.arcLine.visible = false;
      state.scene.add(state.arcLine);

      // Store segment count for animation
      state._arcSegments = ARC_SEGMENTS;
      state._arcLinePositions = arcLinePositions;

      // --- ANGLE ANNOTATION LINE on base disk ---
      const angleLineGeo = new THREE.BufferGeometry();
      angleLineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.05, 0, 0, 0.05, 0], 3));
      state.angleLine = new THREE.Line(angleLineGeo, new THREE.LineBasicMaterial({
        color: 0xeab308,
        transparent: true,
        opacity: 0.5
      }));
      state.scene.add(state.angleLine);
      state.angleLabel = null;

      // --- UNMAPPED MESH BARBER STRIPE MATERIAL ---
      // Canvas-based texture — works with both regular Mesh and SkinnedMesh
      const stripeCanvas = document.createElement('canvas');
      stripeCanvas.width = 64;
      stripeCanvas.height = 64;
      const sCtx = stripeCanvas.getContext('2d');
      // Fill black
      sCtx.fillStyle = '#0d0d0d';
      sCtx.fillRect(0, 0, 64, 64);
      // Draw yellow diagonal stripes
      sCtx.strokeStyle = '#eab308';
      sCtx.lineWidth = 8;
      for (let i = -64; i < 128; i += 20) {
        sCtx.beginPath();
        sCtx.moveTo(i, 0);
        sCtx.lineTo(i + 64, 64);
        sCtx.stroke();
      }
      const stripeTex = new THREE.CanvasTexture(stripeCanvas);
      stripeTex.wrapS = THREE.RepeatWrapping;
      stripeTex.wrapT = THREE.RepeatWrapping;
      stripeTex.repeat.set(3, 3);
      state.stripeMat = new THREE.MeshStandardMaterial({
        map: stripeTex,
        emissive: 0xeab308,
        emissiveIntensity: 0.15,
        transparent: true,
        opacity: 0.85,
        roughness: 0.6,
        metalness: 0.0
      });

      // --- POST-PROCESSING ---
      if (window.EffectComposer && window.RenderPass && window.OutlinePass) {
        state.composer = new window.EffectComposer(state.renderer);
        state.composer.addPass(new window.RenderPass(state.scene, state.camera));
        state.outlinePass = new window.OutlinePass(new THREE.Vector2(container.clientWidth, container.clientHeight), state.scene, state.camera);
        state.outlinePass.visibleEdgeColor.set('#FF5F00');
        state.outlinePass.edgeStrength = 6;
        state.composer.addPass(state.outlinePass);
      }

      // --- ANIMATION LOOP ---
      const animate = () => {
        requestAnimationFrame(animate);
        if (!state.renderer) return;
        const delta = Math.min(state.clock.getDelta(), 0.1);
        state.time += delta;
        if (state.mixer && state.animationsEnabled) state.mixer.update(delta);

        // --- ARC PULSE ANIMATION ---
        if (state.activeCurve && state.arcLineMat) {
          const speed1 = 0.4;
          const speed2 = 0.55;
          const t1 = state.time * speed1 % 1.0;
          const t2 = (state.time * speed2 + 0.5) % 1.0;
          state.arcLineMat.uniforms.uPulseT.value = t1;
          state.arcLineMat.uniforms.uPulse2T.value = t2;
        }

        // --- BEAM DUST ANIMATION ---
        if (state.spotBeam?.visible && state.spotBeam.material?.uniforms?.uTime) {
          state.spotBeam.material.uniforms.uTime.value = state.time;
        }
        if (state.controls) state.controls.update();
        if (state.composer) state.composer.render();else state.renderer.render(state.scene, state.camera);
      };
      animate();
      state.initialized = true;
      window.addEventListener('resize', () => {
        if (!state.camera || !state.renderer) return;
        state.camera.aspect = container.clientWidth / container.clientHeight;
        state.camera.updateProjectionMatrix();
        state.renderer.setSize(container.clientWidth, container.clientHeight);
        if (state.composer) state.composer.setSize(container.clientWidth, container.clientHeight);
      });
    };

    // --- MODEL LOADING ---
    const loadModel = (name, parts) => {
      const THREE = window.THREE;
      if (!THREE || !state.scene) return;
      if (state.currentModel) {
        state.currentModel.traverse(disposeNode);
        state.scene.remove(state.currentModel);
      }
      if (state.debugHelpers) {
        state.scene.remove(state.debugHelpers);
        disposeNode(state.debugHelpers);
        state.debugHelpers = null;
      }
      if (state.mixer) {
        state.mixer.stopAllAction();
        state.mixer = null;
      }
      state.originalMaterials.clear();
      state.meshNameCache.clear();
      if (!name) return;
      const loader = new window.GLTFLoader();
      loader.load(`models/${name.toLowerCase().replace(/ /g, '_')}.glb`, gltf => {
        state.currentModel = gltf.scene;
        state.currentModel.name = name;
        state.currentModel.scale.set(1.5, 1.5, 1.5);
        state.currentModel.position.y = 0.1;
        state.scene.add(state.currentModel);
        if (gltf.animations?.length > 0) {
          state.mixer = new THREE.AnimationMixer(state.currentModel);
          state.mixer.clipAction(gltf.animations[0]).play();
        }
        state.meshNameCache.clear();
        state.currentModel.traverse(child => {
          if (child.isMesh) {
            state.meshNameCache.set(child.name.toLowerCase().trim(), child);
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        progressCallbacks.forEach(cb => cb(100));
        modelLoadedCallbacks.forEach(cb => cb(state.currentModel));
        window.dispatchEvent(new CustomEvent('tactical-model-loaded', {
          detail: {
            model: name
          }
        }));
      }, xhr => {
        if (xhr.lengthComputable) progressCallbacks.forEach(cb => cb(Math.round(xhr.loaded / xhr.total * 100)));
      }, error => {
        console.error("Model Error:", error);
        // No GLTF model -> build a representative per-part polyhedron (named meshes
        // register into meshNameCache, so overlay/highlight/pick work on it).
        if (window.ProceduralModel && parts && parts.length) {
          state.currentModel = window.ProceduralModel.build(parts, THREE, state.meshNameCache);
        } else {
          state.currentModel = createPlaceholder();
        }
        state.currentModel.name = "Hologram";
        state.currentModel.position.y = 2.5;
        state.scene.add(state.currentModel);
        progressCallbacks.forEach(cb => cb(100));
        modelLoadedCallbacks.forEach(cb => cb(state.currentModel));
        window.dispatchEvent(new CustomEvent('tactical-model-loaded', {
          detail: {
            model: name,
            procedural: !!(window.ProceduralModel && parts && parts.length)
          }
        }));
      });
    };

    // --- OVERLAY ---
    const setMeshOverlay = colorMap => {
      if (!state.currentModel) return;
      const THREE = window.THREE;
      const norm = {};
      Object.keys(colorMap).forEach(k => norm[k.toLowerCase().trim()] = colorMap[k]);
      state.currentModel.traverse(child => {
        if (child.isMesh) {
          if (!state.originalMaterials.has(child.uuid)) state.originalMaterials.set(child.uuid, child.material);
          const c = norm[child.name.toLowerCase().trim()];
          if (c !== undefined) {
            // Mapped mesh — solid overlay color
            const m = new THREE.MeshStandardMaterial({
              color: c,
              emissive: c,
              emissiveIntensity: 0.6,
              transparent: true,
              opacity: 0.95,
              roughness: 0.3,
              metalness: 0.1
            });
            if (child.isSkinnedMesh) m.skinning = true;
            child.material = m;
          } else {
            // Unmapped mesh — yellow/black barber stripes
            child.material = state.stripeMat;
          }
        }
      });
    };

    // --- HIGHLIGHT ---
    const highlight = names => {
      if (!state.outlinePass) return;
      if (!names || !state.currentModel) {
        state.outlinePass.selectedObjects = [];
        return;
      }
      const list = Array.isArray(names) ? names : [names];
      const objects = [];
      for (const n of list) {
        const obj = state.meshNameCache.get(n.toLowerCase().trim());
        if (obj) objects.push(obj);
      }
      state.outlinePass.selectedObjects = objects;
    };

    // --- MESH DETECTION ---
    const getDistancesToParts = (impactPoint, partMapping) => {
      if (!state.currentModel || !partMapping) return {};
      const THREE = window.THREE;
      const distances = {};
      const point = new THREE.Vector3().copy(impactPoint);
      const meshToPart = {};
      partMapping.forEach(pm => {
        (pm.meshes || []).forEach(m => meshToPart[m.toLowerCase().trim()] = pm.enemy_stats_db_part);
      });
      state.currentModel.traverse(child => {
        if (child.isMesh) {
          const targetPart = meshToPart[child.name.toLowerCase().trim()];
          if (targetPart) {
            if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
            const corners = getBoxCorners(child.geometry.boundingBox);
            let minDistSq = Infinity;
            let mat = child.matrixWorld;
            const bone = getControllingBone(child);
            if (bone) mat = bone.matrixWorld;
            for (let i = 0; i < corners.length; i++) {
              corners[i].applyMatrix4(mat);
              const dSq = corners[i].distanceToSquared(point);
              if (dSq < minDistSq) minDistSq = dSq;
            }
            const dist = Math.sqrt(minDistSq);
            if (distances[targetPart] === undefined || dist < distances[targetPart]) distances[targetPart] = dist;
          }
        }
      });
      return distances;
    };

    // --- DEBUG HELPERS ---
    const toggleDebugHelpers = () => {
      const THREE = window.THREE;
      if (!state.scene || !state.currentModel) return;
      if (state.debugHelpers) {
        state.scene.remove(state.debugHelpers);
        disposeNode(state.debugHelpers);
        state.debugHelpers = null;
        console.log("Debug Helpers: OFF");
        return;
      }
      state.debugHelpers = new THREE.Group();
      const skelHelper = new THREE.SkeletonHelper(state.currentModel);
      skelHelper.material.linewidth = 2;
      state.debugHelpers.add(skelHelper);
      state.currentModel.traverse(child => {
        if (!child.isMesh) return;
        if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
        const corners = getBoxCorners(child.geometry.boundingBox);
        let mat = child.matrixWorld,
          color = 0xffff00;
        const bone = getControllingBone(child);
        if (bone) {
          mat = bone.matrixWorld;
          color = 0x00ffff;
        }
        const idx = [0, 1, 1, 3, 3, 2, 2, 0, 4, 5, 5, 7, 7, 6, 6, 4, 0, 4, 1, 5, 2, 6, 3, 7];
        const verts = corners.map(c => c.clone().applyMatrix4(mat));
        const pos = [];
        idx.forEach(i => pos.push(verts[i].x, verts[i].y, verts[i].z));
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        state.debugHelpers.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
          color,
          depthTest: false,
          transparent: true,
          opacity: 0.6
        })));
      });
      state.scene.add(state.debugHelpers);
      console.log("Debug Helpers: ON");
    };

    // --- ENGAGEMENT UPDATE ---
    const createAngleLabel = text => {
      const THREE = window.THREE;
      const canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#eab308';
      ctx.font = '600 28px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, 96, 40);
      const texture = new THREE.CanvasTexture(canvas);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      }));
      sprite.scale.set(5, 1.7, 1);
      sprite.renderOrder = 15;
      return sprite;
    };
    const updateEngagement = (angleSlug, distanceSlug) => {
      const THREE = window.THREE;
      if (!THREE || !state.figure || !state.arcLine) return;

      // Parse continuous distance
      const distMatch = distanceSlug?.match?.(/([\d.]+)/);
      const distance = distMatch ? Math.max(3, parseFloat(distMatch[1])) : 5;
      const angleMap = {
        'ap_direct': 0,
        'ap_slight': 25 * Math.PI / 180,
        'ap_large': 60 * Math.PI / 180,
        'ap_extreme': 80 * Math.PI / 180
      };
      const angle = angleMap[angleSlug] || 0;
      const x = Math.sin(angle) * distance;
      const z = Math.cos(angle) * distance;
      state.figure.position.set(x, 0, z);
      state.figure.lookAt(0, 0, 0);

      // --- BUILD ARC CURVE ---
      const arcHeight = Math.max(8, distance * 0.35);
      const startY = 2.4,
        endY = 3.5;
      state.activeCurve = new THREE.CubicBezierCurve3(new THREE.Vector3(x, startY, z), new THREE.Vector3(x * 0.7, startY + arcHeight, z * 0.7), new THREE.Vector3(x * 0.3, endY + arcHeight * 0.8, z * 0.3), new THREE.Vector3(0, endY, 0));

      // Populate arc line positions from curve
      const segs = state._arcSegments;
      const positions = state._arcLinePositions;
      for (let i = 0; i <= segs; i++) {
        state.activeCurve.getPointAt(i / segs, _scratchA);
        positions[i * 3] = _scratchA.x;
        positions[i * 3 + 1] = _scratchA.y;
        positions[i * 3 + 2] = _scratchA.z;
      }
      state.arcLine.geometry.attributes.position.needsUpdate = true;
      state.arcLine.visible = true;

      // --- ANGLE ANNOTATION on base disk ---
      if (state.angleLine) {
        const lineLen = Math.min(distance, 40);
        const lp = state.angleLine.geometry.attributes.position;
        lp.setXYZ(0, 0, 0.05, 0);
        lp.setXYZ(1, Math.sin(angle) * lineLen, 0.05, Math.cos(angle) * lineLen);
        lp.needsUpdate = true;
      }
      if (state.angleLabel) {
        state.scene.remove(state.angleLabel);
      }
      const angleDeg = Math.round(angle * 180 / Math.PI);
      if (angleDeg > 0) {
        state.angleLabel = createAngleLabel(`${angleDeg}°`);
        const labelDist = Math.min(distance * 0.35, 18);
        state.angleLabel.position.set(Math.sin(angle * 0.5) * labelDist, 1.5, Math.cos(angle * 0.5) * labelDist);
        state.scene.add(state.angleLabel);
      } else {
        state.angleLabel = null;
      }
    };

    // --- ENVIRONMENT SWITCHING ---
    const setEnvironment = envId => {
      const THREE = window.THREE;
      if (!THREE || !state.scene) return;
      if (envId === state.currentEnv) return;
      state.currentEnv = envId;
      if (envId === 'starfield') {
        // Dark sky
        state.scene.background = new THREE.Color(0x020208);
        // Very low ambient — barely visible silhouettes
        state.ambientLight.intensity = 0.15;
        state.ambientLight.color.set(0x182030);
        // Faint blue-ish rim fill
        state.keyLight.intensity = 0.5;
        state.keyLight.color.set(0x4466aa);
        // Spotlight — physically based candela, bright white
        state.spotlight.visible = true;
        state.spotlight.intensity = 800;
        state.spotlight.distance = 120;
        state.spotlight.angle = Math.PI / 7;
        state.spotlight.penumbra = 0.4;
        state.spotlight.decay = 2.0;
        state.spotlight.color.set(0xffffff);
        // Tone mapping exposure boost for starfield
        state.renderer.toneMappingExposure = 1.2;
        // Visible beam cone
        state.spotBeam.visible = true;
        // Stars
        state.starField.visible = true;
      } else {
        // Clouds (default)
        if (state.cloudsTexture) state.scene.background = state.cloudsTexture;else state.scene.background = new THREE.Color(0x111111);
        state.ambientLight.intensity = 1.2;
        state.ambientLight.color.set(0xffffff);
        state.keyLight.intensity = 3.0;
        state.keyLight.color.set(0xffffff);
        state.renderer.toneMappingExposure = 1.0;
        state.spotlight.visible = false;
        state.spotBeam.visible = false;
        state.starField.visible = false;
      }
    };

    // --- PUBLIC API ---
    return {
      init,
      loadModel,
      highlight,
      updateEngagement,
      setEnvironment,
      onModelLoaded: cb => modelLoadedCallbacks.push(cb),
      onProgress: cb => progressCallbacks.push(cb),
      getInternalState: () => state,
      setAnimationsEnabled: e => {
        state.animationsEnabled = e;
      },
      setMeshOverlay,
      clearMeshOverlay: () => {
        if (!state.currentModel) return;
        state.meshNameCache.forEach(child => {
          if (state.originalMaterials.has(child.uuid)) child.material = state.originalMaterials.get(child.uuid);
        });
      },
      getDistancesToParts,
      toggleDebugHelpers,
      setLayerVisibility: (layer, on) => window.ProceduralModel?.setLayerVisibility?.(state.currentModel, layer, on),
      getLayers: () => window.ProceduralModel?.getLayers?.(state.currentModel) || [],
      // Colour the targeting arc by penetration verdict vs the aimed part.
      setArcColor: verdict => {
        if (!state.arcLineMat || !state.arcLineMat.uniforms) return;
        const THREE = window.THREE;
        const base = {
          pen: 0x22c55e,
          equal: 0xf59e0b,
          ricochet: 0xef4444
        }[verdict] ?? 0xeab308;
        state.arcLineMat.uniforms.uBaseColor.value = new THREE.Color(base);
        state.arcLineMat.uniforms.uPulseColor.value = new THREE.Color(base).lerp(new THREE.Color(0xffffff), 0.55);
      }
    };
  })();
}

/* ── mesh.jsx ──────────────────────────────────────────────────────── */
{
  window.MeshInspector = (() => {
    let raycaster = null;
    let mouse = null;
    let dragStart = {
      x: 0,
      y: 0,
      time: 0
    };
    let meshMappings = null;
    let partStats = [];
    let currentSelectedMeshes = null;
    let isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    let _initialized = false;
    let _hoverRAF = null;
    let _projVec = null;
    const HOVER_RADIUS_PX = 70;
    const clean = s => (s || "").toLowerCase().trim().replace(/_/g, '').replace(/ /g, '');
    const init = async () => {
      if (_initialized) return;
      _initialized = true;
      const engine = window.SceneEngine;
      if (!engine || !window.THREE) return;
      raycaster = new window.THREE.Raycaster();
      if (raycaster.params.Mesh) raycaster.params.Mesh.threshold = 0.5;
      mouse = new window.THREE.Vector2();
      _projVec = new window.THREE.Vector3();
      try {
        const response = await fetch('meshes.json?v=' + Date.now());
        meshMappings = await response.json();
        const state = engine.getInternalState();
        if (state.currentModel) tagModelHierarchy(state.currentModel);
      } catch (err) {
        console.error("MeshInspector: Data Sync Failure:", err);
      }
      engine.onModelLoaded(model => {
        currentSelectedMeshes = null;
        dispatchHover(null);
        if (model) setTimeout(() => tagModelHierarchy(model), 100);
      });
      const container = document.getElementById('viewer-container');
      if (container) {
        container.style.touchAction = 'none';
        container.addEventListener('pointerdown', e => {
          dragStart.x = e.clientX;
          dragStart.y = e.clientY;
          dragStart.time = Date.now();
        });
        container.addEventListener('pointerup', onViewportAction);
        if (!isMobile) {
          container.addEventListener('pointermove', onViewportHover);
          container.addEventListener('pointerleave', () => {
            dispatchHover(null);
            if (window.SceneEngine) window.SceneEngine.highlight(currentSelectedMeshes);
          });
        }
      }
    };
    const setSelectedPart = dbName => {
      const engine = window.SceneEngine;
      if (!engine) return;
      const state = engine.getInternalState();
      if (!state.currentModel) return;
      currentSelectedMeshes = null;
      if (dbName) {
        const meshes = [];
        state.currentModel.traverse(node => {
          if (node.isMesh && (node.userData.tacticalPartName === dbName || node.name === dbName)) meshes.push(node.name);
        });
        if (meshes.length > 0) currentSelectedMeshes = meshes;
      }
      engine.highlight(currentSelectedMeshes);
    };
    const tagModelHierarchy = model => {
      const cleanedModelName = clean(model.name);
      let enemyData = null;
      if (meshMappings) {
        for (const faction of meshMappings.factions) {
          enemyData = faction.enemies.find(e => clean(e.enemy) === cleanedModelName);
          if (enemyData) break;
        }
      }
      model.traverse(node => {
        if (node.isMesh) {
          node.userData.tacticalPartName = node.name;
          node.userData.allMeshes = [node.name];
          if (enemyData) {
            const cleanedMeshName = clean(node.name);
            const partMatch = enemyData.parts.find(p => p.meshes.some(m => clean(m) === cleanedMeshName));
            if (partMatch) {
              node.userData.tacticalPartName = partMatch.enemy_stats_db_part;
              node.userData.allMeshes = partMatch.meshes;
            }
          }
        }
      });
    };
    const dispatchHover = (data, x = 0, y = 0) => {
      window.dispatchEvent(new CustomEvent('tactical-mesh-hover', {
        detail: {
          partName: data ? data.dbPartName : null,
          x,
          y,
          rect: {
            top: y,
            left: x,
            right: x,
            bottom: y
          }
        }
      }));
    };
    const onViewportHover = event => {
      if (isMobile) return;

      // Store latest pointer coords for the RAF callback
      _lastHoverX = event.clientX;
      _lastHoverY = event.clientY;
      if (_hoverRAF) return; // Already queued
      _hoverRAF = requestAnimationFrame(processHover);
    };
    let _lastHoverX = 0,
      _lastHoverY = 0;
    const processHover = () => {
      _hoverRAF = null;
      const engine = window.SceneEngine;
      if (!engine) return;
      const engineState = engine.getInternalState();
      if (!engineState.currentModel || !engineState.camera || !engineState.renderer) return;
      const rendererRect = engineState.renderer.domElement.getBoundingClientRect();
      const camera = engineState.camera;
      const W = rendererRect.width;
      const H = rendererRect.height;
      const mX = _lastHoverX;
      const mY = _lastHoverY;
      let bestScore = Infinity;
      let bestMesh = null;
      engineState.currentModel.traverse(node => {
        if (!node.isMesh) return;
        node.getWorldPosition(_projVec);
        _projVec.project(camera);
        if (_projVec.z > 1) return;
        const sx = (_projVec.x + 1) / 2 * W + rendererRect.left;
        const sy = (-_projVec.y + 1) / 2 * H + rendererRect.top;
        const dx = mX - sx;
        const dy = mY - sy;
        const pixelDist = Math.sqrt(dx * dx + dy * dy);

        // Compute screen-projected bounding sphere radius for this mesh
        let effectiveRadius = HOVER_RADIUS_PX;
        if (node.geometry.boundingSphere) {
          const sphere = node.geometry.boundingSphere;
          const worldRadius = sphere.radius * Math.max(node.matrixWorld.elements[0], node.matrixWorld.elements[5], node.matrixWorld.elements[10]);
          // Project radius to screen pixels (approximate)
          const camDist = camera.position.distanceTo(_projVec.set(sx, sy, 0).unproject(camera)) || 1;
          const projectedRadius = worldRadius / camDist * H * 0.5;
          effectiveRadius = Math.max(HOVER_RADIUS_PX, projectedRadius * 1.2);
        }
        if (pixelDist < effectiveRadius) {
          // Score: prefer closer pixel distance, with tie-breaking by z-depth
          const score = pixelDist + _projVec.z * 10;
          if (score < bestScore) {
            bestScore = score;
            bestMesh = node;
          }
        }
      });
      if (bestMesh) {
        const dbName = bestMesh.userData.tacticalPartName || bestMesh.name;
        const meshesToHighlight = bestMesh.userData.allMeshes || [bestMesh.name];
        engine.highlight(meshesToHighlight);
        dispatchHover({
          dbPartName: dbName
        }, mX, mY);
      } else {
        dispatchHover(null);
        engine.highlight(currentSelectedMeshes);
      }
    };
    const onViewportAction = event => {
      const moveDistance = Math.sqrt(Math.pow(event.clientX - dragStart.x, 2) + Math.pow(event.clientY - dragStart.y, 2));
      const duration = Date.now() - dragStart.time;
      if (moveDistance > 10 || duration > 250) return;
      const engine = window.SceneEngine;
      if (!engine) return;
      const engineState = engine.getInternalState();
      if (!engineState.currentModel || !engineState.camera || !engineState.renderer) return;
      const rect = engineState.renderer.domElement.getBoundingClientRect();
      mouse.x = (event.clientX - rect.left) / rect.width * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, engineState.camera);
      const intersects = raycaster.intersectObject(engineState.currentModel, true);
      if (intersects.length > 0) {
        const obj = intersects[0].object;
        const dbName = obj.userData.tacticalPartName || obj.name;
        currentSelectedMeshes = obj.userData.allMeshes || [obj.name];
        window.dispatchEvent(new CustomEvent('tactical-mesh-select', {
          detail: {
            partName: dbName
          }
        }));
        engine.highlight(currentSelectedMeshes);
        if (isMobile) dispatchHover({
          dbPartName: dbName
        }, event.clientX, event.clientY);
      } else {
        currentSelectedMeshes = null;
        engine.highlight(null);
        dispatchHover(null);
      }
    };
    return {
      init,
      setStats: s => {
        partStats = s;
      },
      refresh: () => {},
      setSelectedPart
    };
  })();
  if (document.readyState === 'complete') window.MeshInspector.init();else window.addEventListener('load', () => window.MeshInspector.init());
}

/* ── simulator_tooltips.jsx ────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef,
    useMemo
  } = React;
  window.TooltipSystem = (() => {
    // Debug Log to confirm loading sequence
    console.log("Tactical Tooltip System: Online");
    const TooltipPortal = ({
      isOpen,
      anchorRect,
      children,
      className = "",
      isMobile = false
    }) => {
      const [pos, setPos] = useState({
        top: 0,
        left: 0
      });
      const portalRef = useRef(null);
      useEffect(() => {
        if (isOpen && anchorRect) {
          if (isMobile) {
            // Mobile: Fixed top center
            setPos({
              top: 70,
              left: 0
            });
          } else {
            const padding = 12;
            let top = anchorRect.top;
            let left = anchorRect.right + 15;
            if (portalRef.current) {
              const rect = portalRef.current.getBoundingClientRect();
              // Prevent overflow right
              if (left + rect.width > window.innerWidth - padding) {
                left = anchorRect.left - rect.width - 15;
              }
              // Prevent overflow bottom
              if (top + rect.height > window.innerHeight - padding) {
                top = window.innerHeight - rect.height - padding;
              }
              // Prevent overflow top
              if (top < padding) top = padding;
            }
            setPos({
              top,
              left
            });
          }
        }
      }, [isOpen, anchorRect, children, isMobile]);

      // Safety: Ensure we have an anchor
      if (!isOpen || !anchorRect) return null;

      // Mobile layout: Fixed top centered
      if (isMobile) {
        return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
          className: `fixed top-[70px] left-1/2 -translate-x-1/2 z-[9999] bg-black/70 border border-white/10 shadow-2xl rounded-sm overflow-hidden flex flex-col pointer-events-none transition-opacity duration-300 ease-in-out ${className}`,
          style: {
            opacity: isOpen ? 1 : 0
          }
        }, children), document.body);
      }

      // Desktop layout: Anchor-based
      return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
        ref: portalRef,
        className: `fixed z-[9999] bg-black/70 border border-white/10 shadow-2xl rounded-sm overflow-hidden flex flex-col pointer-events-none transition-opacity duration-300 ease-in-out ${className}`,
        style: {
          top: pos.top,
          left: pos.left,
          opacity: pos.top === 0 ? 0 : 1
        }
      }, children), document.body);
    };
    const ShieldIcon = ({
      value
    }) => {
      const colors = {
        0: '#a3d2e3',
        1: '#636363',
        2: '#cccccc',
        3: '#a0522d',
        4: '#ffa500',
        5: '#ff4500',
        6: '#ff0000',
        7: '#b22222',
        8: '#4c0000',
        9: '#1c1c1c',
        10: '#000000'
      };
      const color = colors[value] || '#ffffff';
      return /*#__PURE__*/React.createElement("div", {
        className: "relative inline-flex items-center justify-center w-5 h-5 shrink-0",
        style: {
          fontSize: '0.65rem'
        }
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 24 24",
        className: "w-full h-full drop-shadow-md"
      }, /*#__PURE__*/React.createElement("path", {
        d: "M12 1.4L3.5 5.2v5.6c0 5.2 3.6 9.8 8.5 11.2 4.9-1.4 8.5-6 8.5-11.2V5.2L12 1.4z",
        fill: color,
        stroke: "rgba(255,255,255,0.2)",
        strokeWidth: "1"
      })), /*#__PURE__*/React.createElement("span", {
        className: `absolute font-bold ${value >= 5 ? 'text-white' : 'text-black'}`
      }, value));
    };
    const StatRow = ({
      label,
      value,
      valueColor = "text-white"
    }) => /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center gap-6 text-[13px] border-b border-white/[0.04] py-1.5 px-2",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "uppercase text-white/50 tracking-tight"
    }, label), /*#__PURE__*/React.createElement("span", {
      className: `${valueColor}`
    }, value));

    // Armour as 10 dots with the shield glyph sitting at the part's armour level.
    const ArmourDots = ({
      level
    }) => {
      const L = parseInt(level) || 0;
      const spots = [];
      if (L < 1) spots.push(/*#__PURE__*/React.createElement(ShieldIcon, {
        key: "s0",
        value: L
      }));
      for (let i = 1; i <= 10; i++) {
        if (i === L) spots.push(/*#__PURE__*/React.createElement(ShieldIcon, {
          key: i,
          value: L
        }));else spots.push(/*#__PURE__*/React.createElement("span", {
          key: i,
          className: "inline-block rounded-full",
          style: {
            width: 7,
            height: 7,
            background: i < L ? '#eab308' : 'rgba(255,255,255,0.12)'
          }
        }));
      }
      return /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-[3px] flex-wrap py-1 px-1.5 border-b border-white/[0.04]"
      }, /*#__PURE__*/React.createElement("span", {
        className: "uppercase text-white/50 tracking-tight text-[11px] w-[72px] shrink-0"
      }, "armour"), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-[3px] flex-wrap"
      }, spots));
    };

    // Horizontal intensity bar (green->red by value) with the numeric value on the right.
    const IntensityBar = ({
      label,
      frac,
      display,
      color
    }) => {
      const v = Math.max(0, Math.min(1, frac));
      const c = color || `hsl(${Math.round(120 - v * 120)}, 72%, 50%)`;
      return /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2 py-1 px-1.5 border-b border-white/[0.04]"
      }, /*#__PURE__*/React.createElement("span", {
        className: "uppercase text-white/50 tracking-tight text-[11px] w-[72px] shrink-0"
      }, label), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 h-[7px] rounded-full bg-white/[0.06] overflow-hidden"
      }, /*#__PURE__*/React.createElement("div", {
        className: "h-full rounded-full transition-all",
        style: {
          width: `${v * 100}%`,
          background: c
        }
      })), /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] text-white tabular-nums w-[46px] text-right shrink-0",
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }, display));
    };
    const PartTooltip = ({
      part,
      visible,
      rect,
      isMobile
    }) => {
      if (!visible || !part) return null;
      const isLethal = String(part.fatal).toLowerCase() === 'yes' || String(part.fatal) === '1';
      const has = v => v !== undefined && v !== null && v !== '' && v !== '-';
      const num = v => {
        const n = parseFloat(v);
        return isNaN(n) ? null : n;
      };
      const Sec = ({
        title
      }) => /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-white/25 uppercase tracking-[0.18em] px-2 pt-2 pb-1"
      }, title);
      const dur = num(part.durability),
        tomain = num(part.to_main),
        exdr = has(part.expl_mult) ? 1 - Math.min(1, num(part.expl_mult) ?? 1) : null,
        bres = num(part.ballistic_resist);
      const statusRows = [['fire', part.fire_min_max_mult], ['gas', part.gas_min_max_mult], ['arc', part.arc_min_max_mult], ['thermite', part.thermite_min_max_mult], ['stun', part.stun_min_max_mult], ['confusion', part.confusion_min_max_mult]].filter(([, v]) => has(v) && num(v) !== null && num(v) !== 1);
      return /*#__PURE__*/React.createElement(TooltipPortal, {
        isOpen: true,
        anchorRect: rect,
        isMobile: isMobile,
        className: "!p-2 min-w-[280px] max-w-[320px] border-[#eab308]/40 backdrop-blur-sm"
      }, /*#__PURE__*/React.createElement("div", {
        className: "mb-1 pb-1.5 border-b border-white/10 flex items-center justify-between gap-2"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[#eab308] uppercase tracking-tight text-[14px] leading-tight"
      }, (part.part || part.name || part.id || "Unknown").replace(/_/g, ' '), num(part.part_count) > 1 && /*#__PURE__*/React.createElement("span", {
        className: "text-white/40 text-[11px] ml-1.5"
      }, "\\u00d7", part.part_count)), has(part.layer) && /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] uppercase tracking-wider text-white/40 border border-white/15 rounded px-1.5 py-0.5 shrink-0"
      }, "Layer ", part.layer)), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col"
      }, /*#__PURE__*/React.createElement(Sec, {
        title: "Defense"
      }), /*#__PURE__*/React.createElement(StatRow, {
        label: "hp",
        value: part.integrity ?? part.hp ?? "N/A"
      }), /*#__PURE__*/React.createElement(ArmourDots, {
        level: part.armour ?? 0
      }), dur !== null && /*#__PURE__*/React.createElement(IntensityBar, {
        label: "durability",
        frac: dur,
        display: `${Math.round(dur * 100)}%`
      }), bres !== null && bres !== 1 && /*#__PURE__*/React.createElement(IntensityBar, {
        label: " balli. resist",
        frac: 1 - bres,
        display: `${Math.round((1 - bres) * 100)}%`
      }), /*#__PURE__*/React.createElement(StatRow, {
        label: "constitution",
        value: has(part.constitution) && num(part.constitution) ? part.constitution : "\u2014"
      }), has(part.constitution_decay) && num(part.constitution_decay) > 0 && /*#__PURE__*/React.createElement(StatRow, {
        label: "const. decay",
        value: `${part.constitution_decay}/s`
      }), /*#__PURE__*/React.createElement(Sec, {
        title: "Transfer & Lethality"
      }), tomain !== null && /*#__PURE__*/React.createElement(IntensityBar, {
        label: "to main",
        frac: tomain,
        display: `${Math.round(tomain * 100)}%`
      }), /*#__PURE__*/React.createElement(StatRow, {
        label: "main transfer",
        value: String(part.main_cap) === '1' ? 'Capped' : 'Overflow',
        valueColor: String(part.main_cap) === '1' ? 'text-white/70' : 'text-emerald-400'
      }), /*#__PURE__*/React.createElement(StatRow, {
        label: "fatal",
        value: isLethal ? 'Yes' : 'No',
        valueColor: isLethal ? 'text-red-500' : 'text-white/60'
      }), has(part.reveals) && /*#__PURE__*/React.createElement(StatRow, {
        label: "reveals",
        value: String(part.reveals).replace(/_/g, ' '),
        valueColor: "text-[#eab308]"
      }), exdr !== null && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Sec, {
        title: "Explosion"
      }), /*#__PURE__*/React.createElement(IntensityBar, {
        label: "expl. resist",
        frac: exdr,
        display: `${Math.round(exdr * 100)}%`
      }), has(part.ex_target) && /*#__PURE__*/React.createElement(StatRow, {
        label: "expl-targetable",
        value: part.ex_target
      })), statusRows.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Sec, {
        title: "Status Multipliers"
      }), statusRows.map(([k, v]) => {
        const m = num(v);
        return /*#__PURE__*/React.createElement(IntensityBar, {
          key: k,
          label: k,
          frac: Math.min(1, m / 2),
          display: `${m}\u00d7`,
          color: m > 1 ? '#f97316' : '#38bdf8'
        });
      }))));
    };
    const Tooltip = ({
      text,
      children
    }) => {
      const [visible, setVisible] = useState(false);
      const [rect, setRect] = useState(null);
      return /*#__PURE__*/React.createElement("div", {
        onMouseEnter: e => {
          setRect(e.currentTarget.getBoundingClientRect());
          setVisible(true);
        },
        onMouseLeave: () => setVisible(false),
        className: "inline-block relative"
      }, children, visible && /*#__PURE__*/React.createElement(TooltipPortal, {
        isOpen: true,
        anchorRect: rect,
        className: "!bg-zinc-900/70 !p-1.5 !border-[#eab308]/50"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[12px] text-[#eab308] uppercase tracking-wider whitespace-nowrap",
        style: {
          fontFamily: "'Inter', sans-serif"
        }
      }, text)));
    };
    return {
      Tooltip,
      PartTooltip,
      StatRow
    };
  })();
}

/* ── info_panel.jsx ────────────────────────────────────────────────── */
{
  window.InfoPanelUI = (() => {
    const React = window.React;
    if (!React) return {
      Panel: () => null
    };
    const Row = ({
      k,
      v
    }) => /*#__PURE__*/React.createElement("div", {
      className: "py-1.5 px-2 border-b border-white/[0.05]",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] text-[#eab308] uppercase tracking-tight"
    }, k), /*#__PURE__*/React.createElement("div", {
      className: "text-[11px] text-white/60 leading-snug mt-0.5"
    }, v));
    const Section = ({
      title,
      children
    }) => /*#__PURE__*/React.createElement("div", {
      className: "mb-4"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[10px] text-white/30 uppercase tracking-[0.2em] px-2 pb-1 mb-1 border-b border-white/10"
    }, title), children);
    const fillC = (expr, C) => expr.replace(/\{(\w+)\}/g, (_, key) => C && C[key] !== undefined ? C[key] : `{${key}}`);
    const Panel = ({
      open,
      onClose
    }) => {
      if (!open) return null;
      const M = window.DamageModel || {};
      const C = M.C || {};
      return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 z-[10000] flex items-center justify-center p-4",
        style: {
          background: 'rgba(0,0,0,0.6)',
          pointerEvents: 'auto'
        },
        onClick: onClose
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-[560px] max-h-[85vh] flex flex-col bg-[#0a0a0a] border border-[#eab308]/30 rounded-lg shadow-2xl overflow-hidden",
        style: {
          fontFamily: "'Inter', sans-serif"
        },
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between px-4 py-2.5 border-b border-white/10 shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-circle-info text-[#eab308] text-[12px]"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[12px] uppercase tracking-widest text-[#eab308]"
      }, "Damage Model")), /*#__PURE__*/React.createElement("button", {
        onClick: onClose,
        className: "w-6 h-6 rounded text-white/40 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-xmark text-[12px]"
      }))), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 overflow-y-auto p-3 scroll-tech"
      }, /*#__PURE__*/React.createElement(Section, {
        title: "Constants"
      }, Object.entries(C).map(([k, v]) => /*#__PURE__*/React.createElement("div", {
        key: k,
        className: "flex justify-between items-baseline py-1 px-2 border-b border-white/[0.05] text-[11px]"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-white/50"
      }, k), /*#__PURE__*/React.createElement("span", {
        className: "text-white tabular-nums",
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }, v)))), M.phases && /*#__PURE__*/React.createElement(Section, {
        title: "Calculation Phases"
      }, M.phases.map(p => /*#__PURE__*/React.createElement(Row, {
        key: p.id,
        k: `${p.id} — ${p.name}`,
        v: p.def
      }))), M.params && /*#__PURE__*/React.createElement(Section, {
        title: "Parameters"
      }, M.params.map((p, i) => /*#__PURE__*/React.createElement(Row, {
        key: i,
        k: p.k,
        v: p.v
      }))), M.rules && /*#__PURE__*/React.createElement(Section, {
        title: "Rules"
      }, /*#__PURE__*/React.createElement("ul", {
        className: "space-y-1.5 px-2"
      }, M.rules.map((r, i) => /*#__PURE__*/React.createElement("li", {
        key: i,
        className: "text-[11px] text-white/60 leading-snug flex gap-2"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[#eab308] shrink-0"
      }, "\u2022"), /*#__PURE__*/React.createElement("span", null, r))))), M.formulas && /*#__PURE__*/React.createElement(Section, {
        title: "Formulas"
      }, M.formulas.map((f, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "py-1.5 px-2 border-b border-white/[0.05]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] text-white/40 uppercase tracking-wide"
      }, f.name), /*#__PURE__*/React.createElement("code", {
        className: "text-[11px] text-emerald-300 block mt-0.5",
        style: {
          fontFamily: "'Inter', monospace"
        }
      }, fillC(f.expr, C)))))))), document.body);
    };
    return {
      Panel
    };
  })();
}

/* ── dropdown.jsx ──────────────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef,
    useCallback
  } = React;
  window.DropdownSystem = (() => {
    const useDropdown = () => {
      const [activeId, setActiveId] = useState(null);
      const [anchorRect, setAnchorRect] = useState(null);
      const open = useCallback((id, event) => {
        if (event && event.stopPropagation) event.stopPropagation();
        if (activeId === id) {
          setActiveId(null);
          setAnchorRect(null);
        } else {
          if (event && event.currentTarget) {
            setAnchorRect(event.currentTarget.getBoundingClientRect());
          }
          setActiveId(id);
        }
      }, [activeId]);
      const close = useCallback(() => {
        setActiveId(null);
        setAnchorRect(null);
      }, []);
      useEffect(() => {
        const handleGlobalClick = () => close();
        window.addEventListener('click', handleGlobalClick);
        return () => window.removeEventListener('click', handleGlobalClick);
      }, [close]);
      return {
        activeId,
        anchorRect,
        open,
        close,
        isOpen: id => activeId === id
      };
    };
    const DropdownPortal = ({
      isOpen,
      anchorRect,
      children,
      style = {},
      className = ""
    }) => {
      if (!isOpen || !anchorRect) return null;
      const [pos, setPos] = useState({
        top: 0,
        left: 0
      });
      const [ready, setReady] = useState(false);
      const portalRef = useRef(null);
      useEffect(() => {
        setReady(false); // Hide while repositioning
        if (!portalRef.current) return;

        // rAF ensures the portal has been painted and measured before we position it
        requestAnimationFrame(() => {
          if (!portalRef.current) return;
          const rect = portalRef.current.getBoundingClientRect();
          const padding = 15;
          let top = anchorRect.top;
          let left = anchorRect.right + 12;
          if (rect.width > window.innerWidth * 0.8) {
            left = (window.innerWidth - rect.width) / 2;
            top = (window.innerHeight - rect.height) / 2;
          } else {
            if (left + rect.width > window.innerWidth - padding) left = anchorRect.left - rect.width - 12;
            if (left < padding) left = padding;
            if (top + rect.height > window.innerHeight - padding) top = window.innerHeight - rect.height - padding;
            if (top < padding) top = padding;
          }
          setPos({
            top,
            left
          });
          setReady(true);
        });
      }, [anchorRect, isOpen, children]);
      return ReactDOM.createPortal(/*#__PURE__*/React.createElement("div", {
        ref: portalRef,
        className: `fixed z-[9999] bg-[#050505] border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.95)] rounded-md flex flex-col pointer-events-auto ${className}`,
        style: {
          top: pos.top,
          left: pos.left,
          visibility: ready ? 'visible' : 'hidden',
          opacity: ready ? 1 : 0,
          transition: 'opacity 0.15s ease, transform 0.15s ease',
          transform: ready ? 'translateY(0)' : 'translateY(8px)',
          ...style
        },
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "overflow-y-auto scroll-tech flex-grow p-1"
      }, children)), document.body);
    };
    return {
      useDropdown,
      DropdownPortal
    };
  })();
}

/* ── controls.jsx ──────────────────────────────────────────────────── */
{
  const TacticalControls = ({
    angle,
    setAngle,
    distance,
    setDistance,
    animationsEnabled,
    setAnimationsEnabled,
    visualFilter,
    setVisualFilter,
    impactDist,
    setImpactDist,
    activeCompIdx = 0,
    overrides = {},
    onOverridesChange
  }) => {
    const React = window.React;
    const {
      useCallback
    } = React;
    const overlayOptions = window.TacticalRegistry?.overlays || [{
      id: 'none',
      icon: 'fa-eye-slash',
      label: 'Off'
    }, {
      id: 'armour',
      icon: 'fa-shield',
      label: 'Armour'
    }, {
      id: 'durability',
      icon: 'fa-heart',
      label: 'Durability'
    }, {
      id: 'exRes',
      icon: 'fa-burst',
      label: 'Expl Res'
    }];
    const ANGLES = [{
      id: 'ap_direct',
      label: 'Direct'
    }, {
      id: 'ap_slight',
      label: 'Slight'
    }, {
      id: 'ap_large',
      label: 'Large'
    }, {
      id: 'ap_extreme',
      label: 'Extreme'
    }];
    const currentAngleIdx = ANGLES.findIndex(a => a.id === angle);
    const currentRangeM = parseFloat(distance?.match?.(/[\d.]+/)?.[0] || 1);
    const activeOverlayIdx = overlayOptions.findIndex(o => o.id === visualFilter);
    const syncSetting = (key, value, globalSetter) => {
      globalSetter(value);
      onOverridesChange?.({
        ...overrides,
        [activeCompIdx]: {
          ...(overrides[activeCompIdx] || {}),
          [key]: value
        }
      });
    };
    React.useEffect(() => {
      const saved = overrides[activeCompIdx];
      if (saved) {
        if (saved.angle && saved.angle !== angle) setAngle(saved.angle);
        if (saved.distance && saved.distance !== distance) setDistance(saved.distance);
        if (saved.impactDist !== undefined && saved.impactDist !== impactDist) setImpactDist(saved.impactDist);
      }
    }, [activeCompIdx]);
    const ptr = e => {
      e.target.setPointerCapture(e.pointerId);
      e.stopPropagation();
    };
    const onAngle = useCallback(e => {
      const s = Math.min(3, Math.max(0, Math.round(parseInt(e.target.value))));
      if (ANGLES[s] && ANGLES[s].id !== angle) syncSetting('angle', ANGLES[s].id, setAngle);
    }, [angle]);
    const onRange = useCallback(e => {
      const v = parseFloat(parseFloat(e.target.value).toFixed(1));
      const d = `fall_off_${v}m`;
      if (d !== distance) syncSetting('distance', d, setDistance);
    }, [distance]);
    const Label = ({
      text
    }) => /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/20 uppercase tracking-[0.12em] shrink-0"
    }, text);
    const Sep = () => /*#__PURE__*/React.createElement("div", {
      className: "w-px h-4 bg-white/[0.06] shrink-0"
    });
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full flex items-center gap-3 px-4 h-[38px] bg-black border-t border-white/[0.08] pointer-events-auto select-none overflow-x-auto no-scrollbar shrink-0",
      style: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400
      }
    }, /*#__PURE__*/React.createElement("button", {
      title: animationsEnabled ? 'Pause' : 'Play',
      onClick: () => setAnimationsEnabled(!animationsEnabled),
      className: `w-7 h-7 rounded-sm border flex items-center justify-center transition-all shrink-0 ${animationsEnabled ? 'bg-[#eab308] border-[#eab308] text-black' : 'bg-black border-white/10 text-white/35 hover:text-white/60'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${animationsEnabled ? 'fa-play' : 'fa-pause'} text-[9px]`
    })), /*#__PURE__*/React.createElement(Sep, null), /*#__PURE__*/React.createElement(Label, {
      text: "View"
    }), /*#__PURE__*/React.createElement("div", {
      className: "relative flex items-center bg-black rounded border border-white/[0.08] h-[26px] shrink-0",
      style: {
        padding: '2px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute rounded-sm pointer-events-none",
      style: {
        top: 2,
        bottom: 2,
        width: `calc(${100 / overlayOptions.length}%)`,
        transform: `translateX(${activeOverlayIdx * 100}%)`,
        background: '#eab308',
        transition: 'transform 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        zIndex: 0
      }
    }), overlayOptions.map(l => /*#__PURE__*/React.createElement("button", {
      key: l.id,
      title: l.label,
      onClick: () => setVisualFilter(l.id),
      className: "relative z-10 flex items-center gap-1 px-2.5 h-full text-[9px] uppercase tracking-wider transition-colors duration-200 cursor-pointer shrink-0",
      style: {
        color: visualFilter === l.id ? '#000' : 'rgba(255,255,255,0.35)'
      }
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${l.icon} text-[8px]`
    }), /*#__PURE__*/React.createElement("span", {
      className: "hidden sm:inline"
    }, l.label)))), /*#__PURE__*/React.createElement(Sep, null), /*#__PURE__*/React.createElement(Label, {
      text: "Angle"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 shrink-0"
    }, /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "3",
      step: "1",
      value: currentAngleIdx >= 0 ? currentAngleIdx : 0,
      onInput: onAngle,
      onPointerDown: ptr,
      className: "w-[60px] h-[3px] rounded-full bg-white/10 appearance-none cursor-pointer accent-[#eab308]",
      style: {
        touchAction: 'none'
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-[#eab308] uppercase w-[44px] text-center tracking-wider"
    }, ANGLES[currentAngleIdx >= 0 ? currentAngleIdx : 0]?.label)), /*#__PURE__*/React.createElement(Sep, null), /*#__PURE__*/React.createElement(Label, {
      text: "Range"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 shrink-0"
    }, /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "200",
      step: "0.1",
      value: currentRangeM,
      onInput: onRange,
      onPointerDown: ptr,
      className: "w-[80px] h-[3px] rounded-full bg-white/10 appearance-none cursor-pointer accent-[#eab308]",
      style: {
        touchAction: 'none'
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-[#eab308] w-[40px] text-right",
      style: {
        fontVariantNumeric: 'tabular-nums'
      }
    }, currentRangeM.toFixed(1), "m")), /*#__PURE__*/React.createElement(Sep, null), /*#__PURE__*/React.createElement(Label, {
      text: "Impact"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2 shrink-0"
    }, /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "60",
      step: "0.1",
      value: impactDist || 0,
      onInput: e => syncSetting('impactDist', parseFloat(e.target.value), setImpactDist),
      onPointerDown: ptr,
      className: "w-[60px] h-[3px] rounded-full bg-white/10 appearance-none cursor-pointer accent-[#eab308]",
      style: {
        touchAction: 'none'
      }
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-[#eab308] w-[36px] text-right",
      style: {
        fontVariantNumeric: 'tabular-nums'
      }
    }, (impactDist || 0).toFixed(1), "m")));
  };
  window.TacticalControls = TacticalControls;
}

/* ── shared_components.jsx ─────────────────────────────────────────── */
{
  window.TacticalComponents = (() => {
    const {
      useState,
      useEffect
    } = React;
    const SmartIcon = ({
      src,
      className,
      fallback = "fa-solid fa-microchip"
    }) => {
      const [error, setError] = useState(!src);
      useEffect(() => {
        setError(!src);
      }, [src]);
      if (error) return /*#__PURE__*/React.createElement("div", {
        className: `${className} flex items-center justify-center bg-white/5 rounded-sm`
      }, /*#__PURE__*/React.createElement("i", {
        className: `${fallback} text-white/20`,
        style: {
          fontSize: '0.8em'
        }
      }));
      return /*#__PURE__*/React.createElement("img", {
        src: src,
        className: className,
        onError: () => setError(true),
        alt: ""
      });
    };
    const ShieldIcon = ({
      value,
      size = "w-9 h-9",
      fontSize = "0.85rem",
      highlight = false
    }) => {
      const colors = {
        0: '#a3d2e3',
        1: '#636363',
        2: '#cccccc',
        3: '#a0522d',
        4: '#ffa500',
        5: '#ff4500',
        6: '#ff0000',
        7: '#b22222',
        8: '#4c0000',
        9: '#1c1c1c',
        10: '#000000'
      };
      const color = colors[value] || '#ffffff';
      return /*#__PURE__*/React.createElement("div", {
        className: `relative inline-flex items-center justify-center ${size} shrink-0 transition-all duration-300 ${highlight ? 'scale-110 z-10' : 'opacity-40'}`,
        style: {
          fontSize
        }
      }, /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 24 24",
        className: "w-full h-full drop-shadow-md"
      }, /*#__PURE__*/React.createElement("path", {
        d: "M12 1.4L3.5 5.2v5.6c0 5.2 3.6 9.8 8.5 11.2 4.9-1.4 8.5-6 8.5-11.2V5.2L12 1.4z",
        fill: color,
        stroke: highlight ? "#FFF" : "rgba(255,255,255,0.2)",
        strokeWidth: highlight ? "2" : "1"
      })), /*#__PURE__*/React.createElement("span", {
        className: `absolute font-bold ${value >= 5 ? 'text-white' : 'text-black'}`
      }, value));
    };
    const PanelHeader = ({
      title,
      icon,
      onDetail,
      showDetail,
      colorClass = "text-[#eab308]",
      children
    }) => /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-1 border-b border-white/[0.06] pb-1",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: `${icon} text-[10px] ${colorClass}`
    }), /*#__PURE__*/React.createElement("h2", {
      className: `text-[10px] uppercase tracking-widest ${colorClass}`
    }, title)), /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-1"
    }, children, onDetail && /*#__PURE__*/React.createElement("button", {
      onClick: e => {
        e.stopPropagation();
        onDetail();
      },
      title: showDetail ? 'Hide details' : 'Show details',
      className: `w-6 h-6 rounded-sm border flex items-center justify-center transition-all ${showDetail ? 'bg-[#eab308] text-black border-[#eab308]' : 'bg-white/5 text-white/30 border-white/10 hover:border-white/30 hover:text-white/60'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${showDetail ? 'fa-compress' : 'fa-expand'} text-[8px]`
    }))));

    // Backward compat — state.jsx reads window.TargetPanels.SmartIcon etc.
    if (!window.TargetPanels) window.TargetPanels = {};
    window.TargetPanels.SmartIcon = SmartIcon;
    window.TargetPanels.ShieldIcon = ShieldIcon;
    return {
      SmartIcon,
      ShieldIcon,
      PanelHeader
    };
  })();
}

/* ── setup_panel.jsx ───────────────────────────────────────────────── */
{
  (() => {
    const {
      useState,
      useEffect,
      useRef
    } = React;
    const {
      SmartIcon,
      ShieldIcon,
      PanelHeader
    } = window.TacticalComponents;
    const SCENES = [{
      id: 'clouds',
      icon: 'fa-cloud',
      label: 'Clouds'
    }, {
      id: 'starfield',
      icon: 'fa-star',
      label: 'Starfield'
    }];
    const ScenePicker = ({
      sceneEnv,
      setSceneEnv
    }) => {
      const [open, setOpen] = useState(false);
      const ref = useRef(null);
      useEffect(() => {
        if (!open) return;
        const handler = e => {
          if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('pointerdown', handler);
        return () => document.removeEventListener('pointerdown', handler);
      }, [open]);
      const current = SCENES.find(s => s.id === sceneEnv) || SCENES[0];
      return /*#__PURE__*/React.createElement("div", {
        ref: ref,
        className: "relative"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: e => {
          e.stopPropagation();
          setOpen(!open);
        },
        title: `Scene: ${current.label}`,
        className: "w-6 h-6 rounded-sm border border-white/10 bg-white/5 flex items-center justify-center text-white/40 hover:text-white/70 hover:border-white/20 transition-all"
      }, /*#__PURE__*/React.createElement("i", {
        className: `fa-solid ${current.icon} text-[8px]`
      })), open && /*#__PURE__*/React.createElement("div", {
        className: "absolute top-full mt-1 left-0 bg-black border border-white/[0.08] rounded-sm shadow-xl overflow-hidden z-[200]",
        style: {
          minWidth: '110px'
        }
      }, SCENES.map(s => /*#__PURE__*/React.createElement("button", {
        key: s.id,
        onClick: e => {
          e.stopPropagation();
          setSceneEnv(s.id);
          setOpen(false);
        },
        className: `w-full flex items-center gap-2 px-2.5 py-1.5 text-[9px] uppercase tracking-wider transition-colors cursor-pointer ${sceneEnv === s.id ? 'text-[#eab308] bg-[#eab308]/10' : 'text-white/40 hover:bg-white/[0.04] hover:text-white/70'}`
      }, /*#__PURE__*/React.createElement("i", {
        className: `fa-solid ${s.icon} text-[8px] w-3 text-center`
      }), s.label))));
    };
    const SetupPanel = ({
      faction,
      selectedEnemy,
      parts,
      selectedPartName,
      items,
      selectedItemName,
      itemComponents,
      activeComponentIds,
      setActiveComponentIds,
      toggleDropdown,
      showDetail,
      setShowDetail,
      angle,
      engagementDistance,
      activeCalc,
      activeCompIdx,
      setActiveCompIdx,
      sceneEnv,
      setSceneEnv
    }) => {
      const [showInfo, setShowInfo] = useState(false);
      const handleComponentClick = comp => {
        const strId = String(comp.id);
        const isIncluded = activeComponentIds.has(strId);
        const includedList = itemComponents.filter(c => activeComponentIds.has(String(c.id)));
        const currentActiveComp = includedList[activeCompIdx];
        const isCurrentlySelected = currentActiveComp && String(currentActiveComp.id) === strId;
        let nextIds = new Set(activeComponentIds);
        if (!isIncluded) {
          nextIds.add(strId);
          setActiveComponentIds(nextIds);
          const nextList = itemComponents.filter(c => nextIds.has(String(c.id)));
          const newIdx = nextList.findIndex(c => String(c.id) === strId);
          if (newIdx !== -1 && setActiveCompIdx) setActiveCompIdx(newIdx);
        } else if (!isCurrentlySelected) {
          const newIdx = includedList.findIndex(c => String(c.id) === strId);
          if (newIdx !== -1 && setActiveCompIdx) setActiveCompIdx(newIdx);
        } else {
          nextIds.delete(strId);
          setActiveComponentIds(nextIds);
          if (setActiveCompIdx) setActiveCompIdx(0);
        }
      };
      return /*#__PURE__*/React.createElement("div", {
        className: "terminal-card ui-panel flex flex-col min-h-0 h-full !bg-black/95 border-white/10 !p-1.5 overflow-hidden",
        style: {
          fontFamily: "'Inter', sans-serif",
          fontWeight: 400
        }
      }, /*#__PURE__*/React.createElement(PanelHeader, {
        title: "Simulator Setup",
        icon: "fa-solid fa-sliders",
        onDetail: () => setShowDetail(!showDetail),
        showDetail: showDetail
      }, setSceneEnv && /*#__PURE__*/React.createElement(ScenePicker, {
        sceneEnv: sceneEnv,
        setSceneEnv: setSceneEnv
      }), /*#__PURE__*/React.createElement("button", {
        onClick: () => setShowInfo(true),
        title: "Damage model info",
        className: "w-6 h-6 rounded-sm border border-[#eab308]/30 bg-[#eab308]/10 text-[#eab308] hover:bg-[#eab308]/20 transition-all flex items-center justify-center text-[10px]"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-circle-info"
      })), window.SimulatorShare && /*#__PURE__*/React.createElement("div", {
        className: "[&_button]:w-6 [&_button]:h-6 [&_button]:p-0 [&_button]:rounded-sm [&_button]:border [&_button]:border-[#eab308]/30 [&_button]:bg-[#eab308]/10 [&_button]:text-[#eab308] [&_button]:hover:bg-[#eab308]/20 [&_button]:transition-all [&_span]:hidden [&_button]:flex [&_button]:items-center [&_button]:justify-center [&_button]:text-[9px]"
      }, /*#__PURE__*/React.createElement(window.SimulatorShare, {
        faction: faction,
        enemy: selectedEnemy,
        enemyPart: selectedPartName,
        item: selectedItemName,
        components: Array.from(activeComponentIds),
        angle: angle,
        distance: engagementDistance
      }))), window.InfoPanelUI && /*#__PURE__*/React.createElement(window.InfoPanelUI.Panel, {
        open: showInfo,
        onClose: () => setShowInfo(false)
      }), /*#__PURE__*/React.createElement("div", {
        className: "flex-grow overflow-y-auto scroll-tech pr-1 pb-1 mt-0.5 space-y-1.5"
      }, /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 gap-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "custom-select-trigger h-[38px] bg-black/40 border-white/10 px-2 flex items-center justify-between",
        onClick: e => toggleDropdown('faction', e)
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3 text-white text-[11px] uppercase font-normal"
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: `../common/icons/${faction.toLowerCase()}.png`,
        className: "w-6 h-6 object-contain"
      }), " ", faction), /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-chevron-down text-white/10 text-[10px]"
      })), /*#__PURE__*/React.createElement("div", {
        className: "custom-select-trigger h-[38px] bg-black/40 border-white/10 px-2 flex items-center justify-between",
        onClick: e => toggleDropdown('enemy', e)
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3"
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: `images/${selectedEnemy.toLowerCase().replace(/ /g, '_')}.png`,
        className: "w-7 h-7 object-contain shrink-0"
      }), /*#__PURE__*/React.createElement("span", {
        className: `text-[11px] uppercase font-normal leading-tight ${selectedEnemy ? 'text-white' : 'text-white/20'}`
      }, selectedEnemy || 'Target')), /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-chevron-down text-white/10 text-[10px]"
      })), (() => {
        const selectedPart = parts.find(p => p.part === selectedPartName);
        const selectedItem = items.find(i => i.item === selectedItemName);
        return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
          className: "custom-select-trigger h-[38px] bg-black/40 border-white/10 px-2 flex items-center justify-between",
          onClick: e => toggleDropdown('part', e)
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-3"
        }, /*#__PURE__*/React.createElement(SmartIcon, {
          src: selectedPart?.icon ? `images/${selectedPart.icon}` : null,
          className: "w-5 h-5 object-contain shrink-0"
        }), /*#__PURE__*/React.createElement("span", {
          className: `text-[11px] uppercase font-normal leading-tight ${selectedPartName ? 'text-white' : 'text-white/20'}`
        }, selectedPartName ? selectedPartName.replace(/_/g, ' ') : 'Target Part')), /*#__PURE__*/React.createElement("i", {
          className: "fa-solid fa-chevron-down text-white/10 text-[10px]"
        })), /*#__PURE__*/React.createElement("div", {
          className: "custom-select-trigger h-[38px] bg-black/40 border-white/10 px-2 flex items-center justify-between",
          onClick: e => toggleDropdown('item', e)
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-3"
        }, /*#__PURE__*/React.createElement(SmartIcon, {
          src: selectedItem?.icon ? `../common/icons/${selectedItem.icon}` : null,
          className: "w-5 h-5 object-contain shrink-0"
        }), /*#__PURE__*/React.createElement("span", {
          className: `text-[11px] uppercase font-normal leading-tight ${selectedItemName ? 'text-white' : 'text-white/20'}`
        }, selectedItemName || 'Equipment')), /*#__PURE__*/React.createElement("i", {
          className: "fa-solid fa-chevron-down text-white/10 text-[10px]"
        })));
      })()), /*#__PURE__*/React.createElement("div", {
        className: "space-y-1 mt-1 border-t border-white/[0.04] pt-1.5"
      }, (() => {
        const includedList = itemComponents.filter(ic => activeComponentIds.has(String(ic.id)));
        const currentActiveComp = includedList[activeCompIdx];
        return itemComponents.map(c => {
          const isIncluded = activeComponentIds.has(String(c.id));
          const isSelected = isIncluded && currentActiveComp && String(currentActiveComp.id) === String(c.id);
          return /*#__PURE__*/React.createElement("div", {
            key: c.id,
            className: `flex flex-col rounded-sm border cursor-pointer transition-all overflow-hidden relative ${isSelected ? 'bg-[#eab308]/10 border-[#eab308]/40' : 'bg-white/[0.03] border-white/[0.04] hover:bg-white/[0.06]'}`,
            onClick: () => handleComponentClick(c)
          }, isSelected && /*#__PURE__*/React.createElement("div", {
            className: "absolute right-0 top-0 w-2 h-2 bg-[#eab308]"
          }), /*#__PURE__*/React.createElement("div", {
            className: "flex items-center gap-2.5 p-2"
          }, /*#__PURE__*/React.createElement("i", {
            className: `${isIncluded ? 'fa-solid fa-square-check text-white' : 'fa-regular fa-square text-white/10'} text-[11px]`
          }), /*#__PURE__*/React.createElement("div", {
            className: "flex flex-col min-w-0"
          }, /*#__PURE__*/React.createElement("div", {
            className: `text-[10px] uppercase leading-tight ${isSelected ? 'text-[#eab308]' : 'text-white'}`
          }, c.item_part), /*#__PURE__*/React.createElement("div", {
            className: "text-[8px] text-white/30 uppercase tracking-tighter"
          }, c.type))), /*#__PURE__*/React.createElement("div", {
            className: `grid transition-all duration-300 ${showDetail && isIncluded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`
          }, /*#__PURE__*/React.createElement("div", {
            className: "overflow-hidden px-1.5 pb-1.5 pt-0.5 border-t border-white/[0.04] space-y-1"
          }, /*#__PURE__*/React.createElement("div", {
            className: "flex justify-between text-[8px] text-white/40 px-0.5",
            style: {
              fontVariantNumeric: 'tabular-nums'
            }
          }, /*#__PURE__*/React.createElement("span", null, "B: ", /*#__PURE__*/React.createElement("span", {
            className: "text-white"
          }, c.base)), /*#__PURE__*/React.createElement("span", null, "D: ", /*#__PURE__*/React.createElement("span", {
            className: "text-white"
          }, c.durable))), /*#__PURE__*/React.createElement("div", {
            className: "flex justify-between items-center bg-black/60 p-1 rounded-sm border border-white/[0.04]"
          }, /*#__PURE__*/React.createElement(ShieldIcon, {
            value: parseInt(c.ap_direct || 0),
            size: "w-4 h-4",
            fontSize: "0.5rem",
            highlight: angle === 'ap_direct'
          }), /*#__PURE__*/React.createElement(ShieldIcon, {
            value: parseInt(c.ap_slight || 0),
            size: "w-4 h-4",
            fontSize: "0.5rem",
            highlight: angle === 'ap_slight'
          }), /*#__PURE__*/React.createElement(ShieldIcon, {
            value: parseInt(c.ap_large || 0),
            size: "w-4 h-4",
            fontSize: "0.5rem",
            highlight: angle === 'ap_large'
          }), /*#__PURE__*/React.createElement(ShieldIcon, {
            value: parseInt(c.ap_extreme || 0),
            size: "w-4 h-4",
            fontSize: "0.5rem",
            highlight: angle === 'ap_extreme'
          })))));
        });
      })())));
    };
    if (!window.TargetPanels) window.TargetPanels = {};
    window.TargetPanels.Setup = SetupPanel;
  })();
}

/* ── target_intel.jsx ──────────────────────────────────────────────── */
{
  (() => {
    const {
      ShieldIcon,
      PanelHeader
    } = window.TacticalComponents;
    const renderStats = (data, title) => {
      if (!data) return null;
      const skipKeys = new Set(['id', 'enemy', 'faction', 'icon', 'meshes', 'part', 'enemy_stats_db_part']);
      const keys = Object.keys(data).filter(k => !skipKeys.has(k));
      return /*#__PURE__*/React.createElement("div", {
        className: "space-y-1.5 bg-white/[0.03] p-2 rounded-sm border border-white/[0.06] mb-2"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[9px] text-[#eab308]/60 tracking-widest mb-1 border-b border-white/[0.04] pb-0.5"
      }, title, ": ", data.part ? data.part.replace(/_/g, ' ') : 'Unknown'), data.armour !== undefined && /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between items-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-white/40 uppercase"
      }, "Armour:"), /*#__PURE__*/React.createElement(ShieldIcon, {
        value: parseInt(data.armour || 0),
        size: "w-5 h-5",
        fontSize: "0.6rem",
        highlight: title.includes('Component')
      })), keys.map(key => {
        if (key === 'armour') return null;
        let displayValue = data[key];
        let valueClass = "";
        if (key === 'durability' || key === 'to_main') {
          displayValue = Math.round(parseFloat(displayValue || 0) * 100) + '%';
          if (key === 'to_main') valueClass = "text-emerald-400";
        }
        if (key === 'fatal') valueClass = String(displayValue).toLowerCase().includes('yes') ? 'text-red-500' : 'text-white/50';
        if (key === 'constitution') valueClass = "text-blue-400";
        if (displayValue === null || displayValue === undefined || displayValue === '') return null;
        return /*#__PURE__*/React.createElement("div", {
          key: key,
          className: "flex justify-between items-center text-[10px]"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-white/40 uppercase"
        }, key.replace(/_/g, ' '), ":"), /*#__PURE__*/React.createElement("span", {
          className: valueClass || 'text-white'
        }, displayValue));
      }));
    };
    const TargetIntelPanel = ({
      selectedPartName,
      targetPart,
      mainPart
    }) => /*#__PURE__*/React.createElement("div", {
      className: "terminal-card ui-panel flex flex-col flex-grow min-h-0 h-full !bg-black/95 border-white/10 !p-1.5 overflow-hidden",
      style: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400
      }
    }, /*#__PURE__*/React.createElement(PanelHeader, {
      title: "Target Intel",
      icon: "fa-solid fa-bullseye"
    }), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow overflow-y-auto scroll-tech pr-1"
    }, selectedPartName ? /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col text-[10px] uppercase text-white space-y-2 pt-0.5"
    }, renderStats(targetPart, "Component"), mainPart && renderStats(mainPart, "Main Core")) : /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center h-full opacity-10 py-12"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fa-solid fa-satellite text-[32px] mb-2 animate-pulse"
    }), /*#__PURE__*/React.createElement("p", {
      className: "text-[8px] uppercase tracking-[0.2em]"
    }, "Establish Tactical Link..."))));
    if (!window.TargetPanels) window.TargetPanels = {};
    window.TargetPanels.Intel = TargetIntelPanel;
  })();
}

/* ── overlay_info.jsx ──────────────────────────────────────────────── */
{
  const {
    useState,
    useEffect
  } = React;
  window.ArmourInfoPanel = (() => {
    const {
      ShieldIcon
    } = window.TargetPanels;
    const armourLevels = [{
      val: 0,
      label: "None I"
    }, {
      val: 1,
      label: "None II"
    }, {
      val: 2,
      label: "Light"
    }, {
      val: 3,
      label: "Medium"
    }, {
      val: 4,
      label: "Heavy"
    }, {
      val: 5,
      label: "Tank I"
    }, {
      val: 6,
      label: "Tank II"
    }, {
      val: 7,
      label: "Tank III"
    }, {
      val: 8,
      label: "Tank IV"
    }, {
      val: 9,
      label: "Tank V"
    }, {
      val: 10,
      label: "Tank VI"
    }, {
      val: 99,
      label: "Immune"
    }];
    const durabilityLevels = [{
      color: '#850000',
      label: "High",
      range: "75-100%"
    }, {
      color: '#ff0000',
      label: "Durable",
      range: "50-75%"
    }, {
      color: '#ff8400',
      label: "Mixed",
      range: "25-50%"
    }, {
      color: '#f5ee1a',
      label: "Standard",
      range: "0-25%"
    }, {
      color: '#00ff55',
      label: "None",
      range: "0%"
    }];
    const exResLevels = [{
      color: '#ff00c8',
      label: "Vuln",
      range: "> 1.0x"
    }, {
      color: '#cccccc',
      label: "None",
      range: "1.0x"
    }, {
      color: '#b3ff00',
      label: "Resist",
      range: "0.6-1.0"
    }, {
      color: '#ffe100',
      label: "High",
      range: "0.3-0.6"
    }, {
      color: '#ff7b00',
      label: "Extreme",
      range: "0-0.3"
    }, {
      color: '#ff0000',
      label: "Immune",
      range: "0.0x"
    }];
    const Panel = ({
      visible,
      type = 'armour',
      isMobile = false
    }) => {
      let levels = armourLevels;
      let isColor = false;
      if (type === 'durability') {
        levels = durabilityLevels;
        isColor = true;
      } else if (type === 'exRes') {
        levels = exResLevels;
        isColor = true;
      }

      // Compact Container Style - No Title, No Background
      const containerClass = `flex flex-col items-center p-1.5 transition-all duration-300 select-none ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'}`;
      return /*#__PURE__*/React.createElement("div", {
        className: containerClass,
        style: {
          fontFamily: "'Inter', sans-serif",
          fontWeight: 400
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-start gap-3 px-1"
      }, !isColor ? levels.map(lvl => /*#__PURE__*/React.createElement("div", {
        key: lvl.val,
        className: "flex flex-col items-center gap-0.5 group"
      }, /*#__PURE__*/React.createElement(ShieldIcon, {
        value: lvl.val,
        size: "w-6 h-6",
        fontSize: "0.6rem",
        highlight: true
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-white/60 uppercase text-center w-full leading-tight mt-0.5 max-w-[40px] drop-shadow-md"
      }, lvl.label))) : levels.map((lvl, i) => /*#__PURE__*/React.createElement("div", {
        key: i,
        className: "flex flex-col items-center gap-1 min-w-[32px]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-3.5 h-3.5 rounded-full border border-white/20 shadow-lg",
        style: {
          backgroundColor: lvl.color,
          boxShadow: `0 0 6px ${lvl.color}40`
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-center leading-none"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-white uppercase drop-shadow-md"
      }, lvl.label), /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-white/50 mt-0.5 drop-shadow-md",
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }, lvl.range))))));
    };
    return Panel;
  })();
}

/* ── mobile_interface.jsx ──────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef,
    useMemo
  } = React;
  window.MobileInterface = ({
    state,
    handlers,
    components
  }) => {
    const {
      SetupPanel,
      TargetIntelPanel,
      DamageAnalysisPanel,
      SmartIcon,
      ShieldIcon
    } = components;
    const ArmourInfo = window.ArmourInfoPanel;

    // --- SEAMLESS LOOPING CAROUSEL HOOK ---
    const useInfiniteSwipe = (initialIndex, maxItems, setExternalIndex = null) => {
      // We use index + 1 internally to account for the leading ghost slide
      const [index, setIndex] = useState(initialIndex + 1);
      const [dragX, setDragX] = useState(0);
      const [isDragging, setIsDragging] = useState(false);
      const [transitionEnabled, setTransitionEnabled] = useState(true);
      const startX = useRef(0);
      const containerRef = useRef(null);

      // Handle the "Instant Snap" for infinite looping
      const handleTransitionEnd = () => {
        if (index === 0) {
          setTransitionEnabled(false);
          setIndex(maxItems);
        } else if (index === maxItems + 1) {
          setTransitionEnabled(false);
          setIndex(1);
        }
      };

      // Re-enable transition after snap
      useEffect(() => {
        if (!transitionEnabled) {
          // Small delay to allow browser to register the non-transitioned position
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              setTransitionEnabled(true);
            });
          });
        }
        if (setExternalIndex) setExternalIndex((index - 1 + maxItems) % maxItems);
      }, [index, transitionEnabled, maxItems]);
      const onStart = e => {
        startX.current = e.touches ? e.touches[0].clientX : e.clientX;
        setIsDragging(true);
        setDragX(0);
      };
      const onMove = e => {
        if (!isDragging) return;
        const currentX = e.touches ? e.touches[0].clientX : e.clientX;
        setDragX(currentX - startX.current);
      };
      const onEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);
        const threshold = 80;
        if (dragX < -threshold) setIndex(prev => prev + 1);else if (dragX > threshold) setIndex(prev => prev - 1);
        setDragX(0);
      };
      const style = {
        transform: `translateX(calc(-${index * 100}% + ${dragX}px))`,
        transition: isDragging || !transitionEnabled ? 'none' : 'transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1)',
        display: 'flex',
        height: '100%',
        width: '100%'
      };
      return {
        handlers: {
          onTouchStart: onStart,
          onTouchMove: onMove,
          onTouchEnd: onEnd,
          onMouseDown: onStart,
          onMouseMove: onMove,
          onMouseUp: onEnd,
          onMouseLeave: onEnd,
          onTransitionEnd: handleTransitionEnd
        },
        style,
        currentIndex: (index - 1 + maxItems) % maxItems
      };
    };
    const [activePanel, setActivePanel] = useState(0);
    const [activeControl, setActiveControl] = useState(0);
    const panelCarousel = useInfiniteSwipe(0, 3, setActivePanel);
    const controlCarousel = useInfiniteSwipe(0, 2, setActiveControl);
    const mainPanels = ["SETUP", "INTEL", "ANALYSIS"];

    // --- MOBILE DROPDOWN MODAL ---
    const MobileDropdownOverlay = () => {
      if (!state.openDropdown) return null;
      const type = state.openDropdown;
      const filteredItems = useMemo(() => {
        const g = {
          Primary: [],
          Secondary: [],
          Grenade: [],
          Stratagem: [],
          Armour: [],
          Booster: []
        };
        state.items.filter(i => i.item.toLowerCase().includes(state.search.toLowerCase())).forEach(i => {
          const t = i.type.toLowerCase();
          if (t.includes('primary')) g.Primary.push(i);else if (t.includes('secondary')) g.Secondary.push(i);else if (t.includes('grenade')) g.Grenade.push(i);else if (t.includes('armour') || t.includes('armor')) g.Armour.push(i);else if (t.includes('booster')) g.Booster.push(i);else g.Stratagem.push(i);
        });
        return g;
      }, [state.items, state.search]);
      return /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 z-[7000] bg-black flex flex-col p-4 pointer-events-auto select-none",
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between mb-4 border-b border-white/10 pb-3"
      }, /*#__PURE__*/React.createElement("h2", {
        className: "text-orange-500 font-black uppercase tracking-widest text-sm"
      }, "Select ", type.toUpperCase()), /*#__PURE__*/React.createElement("button", {
        onClick: () => handlers.toggleDropdown(null),
        className: "w-12 h-12 flex items-center justify-center text-white/40 active:text-white"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-xmark text-2xl"
      }))), /*#__PURE__*/React.createElement("div", {
        className: "flex-grow overflow-y-auto scroll-tech pr-1"
      }, type === 'faction' && ['Bugs', 'Bots', 'Squids'].map(f => /*#__PURE__*/React.createElement("div", {
        key: f,
        className: "p-5 mb-3 bg-white/5 border border-white/5 rounded flex items-center gap-5 active:bg-orange-500/20",
        onClick: () => handlers.handleSelection('faction', f)
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: `../common/icons/${f.toLowerCase()}.png`,
        className: "w-12 h-12 object-contain"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-white font-bold uppercase tracking-widest text-lg"
      }, f))), type === 'enemy' && state.enemies.map(e => /*#__PURE__*/React.createElement("div", {
        key: e,
        className: "p-4 mb-2 bg-white/5 border border-white/5 rounded flex items-center gap-4 active:bg-orange-500/20",
        onClick: () => handlers.handleSelection('enemy', e)
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: `images/${e.toLowerCase().replace(/ /g, '_')}.png`,
        className: "w-10 h-10 object-contain shrink-0"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-white text-sm font-bold uppercase"
      }, e))), type === 'part' && state.parts.map(p => /*#__PURE__*/React.createElement("div", {
        key: p.part,
        className: "p-4 mb-2 bg-white/5 border border-white/5 rounded flex items-center gap-4 active:bg-orange-500/20",
        onClick: () => handlers.handleSelection('part', p.part)
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: p.icon ? `images/${p.icon}` : null,
        className: "w-8 h-8 object-contain shrink-0"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-white text-sm font-bold uppercase"
      }, p.part.replace(/_/g, ' ')))), type === 'item' && Object.entries(filteredItems).map(([group, list]) => list.length > 0 && /*#__PURE__*/React.createElement("div", {
        key: group,
        className: "mb-6"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-[11px] text-white/20 font-black uppercase tracking-[0.3em] mb-4 border-b border-white/5 pb-1"
      }, group), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-3 gap-3"
      }, list.map(i => /*#__PURE__*/React.createElement("div", {
        key: i.item,
        className: "p-2 bg-white/5 border border-white/5 rounded flex flex-col items-center gap-2 text-center active:bg-orange-500/20",
        onClick: () => handlers.handleSelection('item', i.item)
      }, /*#__PURE__*/React.createElement(SmartIcon, {
        src: i.icon ? `../common/icons/${i.icon}` : null,
        className: "w-10 h-10 object-contain"
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-white/60 font-bold uppercase leading-tight"
      }, i.item))))))));
    };
    const targetPart = state.parts.find(p => p.part === state.selectedPartName);
    const mainPart = state.parts.find(p => p.part.toLowerCase().endsWith('_main'));
    const activeComps = state.itemComponents.filter(c => state.activeComponentIds.has(String(c.id)));

    // Data for carousel slides
    const panelSlides = [/*#__PURE__*/React.createElement(DamageAnalysisPanel, {
      targetPart: targetPart,
      allEnemyParts: state.parts,
      allComponents: activeComps,
      selectedAngle: state.angle,
      selectedDistance: state.distance
    }), /*#__PURE__*/React.createElement(SetupPanel, _extends({}, state, {
      setActiveComponentIds: handlers.setActiveComponentIds,
      toggleDropdown: handlers.toggleDropdown,
      setShowDetail: handlers.setShowDetail
    })), /*#__PURE__*/React.createElement(TargetIntelPanel, {
      selectedPartName: state.selectedPartName,
      targetPart: targetPart,
      mainPart: mainPart
    }), /*#__PURE__*/React.createElement(DamageAnalysisPanel, {
      targetPart: targetPart,
      allEnemyParts: state.parts,
      allComponents: activeComps,
      selectedAngle: state.angle,
      selectedDistance: state.distance
    }), /*#__PURE__*/React.createElement(SetupPanel, _extends({}, state, {
      setActiveComponentIds: handlers.setActiveComponentIds,
      toggleDropdown: handlers.toggleDropdown,
      setShowDetail: handlers.setShowDetail
    }))];

    // --- ANGLE/RANGE HELPERS ---
    const ANGLES = [{
      id: 'ap_direct',
      label: 'Direct'
    }, {
      id: 'ap_slight',
      label: 'Slight'
    }, {
      id: 'ap_large',
      label: 'Large'
    }, {
      id: 'ap_extreme',
      label: 'Extreme'
    }];
    const currentAngleIdx = ANGLES.findIndex(a => a.id === state.angle);
    const currentRangeM = parseFloat(state.distance?.match?.(/[\d.]+/)?.[0] || 1);
    const overlayModes = [{
      id: 'none',
      icon: 'fa-eye-slash',
      label: 'Off'
    }, {
      id: 'armour',
      icon: 'fa-shield',
      label: 'Armour'
    }, {
      id: 'hp',
      icon: 'fa-heart',
      label: 'HP'
    }];
    const controlSlides = [
    /*#__PURE__*/
    // Ghost: Physics (clone of Slide 2)
    React.createElement("div", {
      className: "w-full h-full flex flex-col justify-center gap-4 px-5 shrink-0",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Angle"), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-orange-500 font-semibold uppercase"
    }, ANGLES[currentAngleIdx >= 0 ? currentAngleIdx : 0]?.label)), /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "3",
      step: "1",
      value: currentAngleIdx >= 0 ? currentAngleIdx : 0,
      onInput: e => {
        const a = ANGLES[parseInt(e.target.value)];
        if (a) handlers.setAngle(a.id);
      },
      onPointerDown: e => {
        e.target.setPointerCapture(e.pointerId);
        e.stopPropagation();
      },
      className: "w-full h-[6px] rounded-full bg-white/10 appearance-none cursor-pointer accent-orange-500",
      style: {
        touchAction: 'none'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Range"), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-orange-500 font-semibold",
      style: {
        fontVariantNumeric: 'tabular-nums'
      }
    }, currentRangeM.toFixed(1), "m")), /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "200",
      step: "0.5",
      value: currentRangeM,
      onInput: e => handlers.setDistance(`fall_off_${parseFloat(e.target.value).toFixed(1)}m`),
      onPointerDown: e => {
        e.target.setPointerCapture(e.pointerId);
        e.stopPropagation();
      },
      className: "w-full h-[6px] rounded-full bg-white/10 appearance-none cursor-pointer accent-orange-500",
      style: {
        touchAction: 'none'
      }
    }))),
    /*#__PURE__*/
    // Slide 1: Overlays + Motion
    React.createElement("div", {
      className: "w-full h-full flex flex-col justify-center gap-4 px-5 shrink-0",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Overlay"), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-2"
    }, overlayModes.map(mode => /*#__PURE__*/React.createElement("button", {
      key: mode.id,
      onClick: () => handlers.setVisualFilter(mode.id),
      className: `flex items-center justify-center gap-2 py-3 rounded border transition-all ${state.visualFilter === mode.id ? 'bg-orange-500 text-black border-orange-500' : 'bg-white/5 text-white/40 border-white/10 active:bg-white/10'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${mode.icon} text-xs`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase font-semibold tracking-wider"
    }, mode.label))))), /*#__PURE__*/React.createElement("button", {
      onClick: () => handlers.setAnimationsEnabled(!state.animationsEnabled),
      className: `flex items-center justify-center gap-2 py-2.5 rounded border transition-all ${state.animationsEnabled ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : 'bg-black border-white/10 text-white/40'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${state.animationsEnabled ? 'fa-play' : 'fa-pause'} text-xs`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-semibold uppercase tracking-widest"
    }, "Motion ", state.animationsEnabled ? 'On' : 'Off'))),
    /*#__PURE__*/
    // Slide 2: Physics (Angle + Range sliders)
    React.createElement("div", {
      className: "w-full h-full flex flex-col justify-center gap-4 px-5 shrink-0",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Angle"), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-orange-500 font-semibold uppercase"
    }, ANGLES[currentAngleIdx >= 0 ? currentAngleIdx : 0]?.label)), /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "3",
      step: "1",
      value: currentAngleIdx >= 0 ? currentAngleIdx : 0,
      onInput: e => {
        const a = ANGLES[parseInt(e.target.value)];
        if (a) handlers.setAngle(a.id);
      },
      onPointerDown: e => {
        e.target.setPointerCapture(e.pointerId);
        e.stopPropagation();
      },
      className: "w-full h-[6px] rounded-full bg-white/10 appearance-none cursor-pointer accent-orange-500",
      style: {
        touchAction: 'none'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Range"), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] text-orange-500 font-semibold",
      style: {
        fontVariantNumeric: 'tabular-nums'
      }
    }, currentRangeM.toFixed(1), "m")), /*#__PURE__*/React.createElement("input", {
      type: "range",
      min: "0",
      max: "200",
      step: "0.5",
      value: currentRangeM,
      onInput: e => handlers.setDistance(`fall_off_${parseFloat(e.target.value).toFixed(1)}m`),
      onPointerDown: e => {
        e.target.setPointerCapture(e.pointerId);
        e.stopPropagation();
      },
      className: "w-full h-[6px] rounded-full bg-white/10 appearance-none cursor-pointer accent-orange-500",
      style: {
        touchAction: 'none'
      }
    }))),
    /*#__PURE__*/
    // Ghost: Overlays (clone of Slide 1)
    React.createElement("div", {
      className: "w-full h-full flex flex-col justify-center gap-4 px-5 shrink-0",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-2"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/30 uppercase tracking-widest"
    }, "Overlay"), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-3 gap-2"
    }, overlayModes.map(mode => /*#__PURE__*/React.createElement("button", {
      key: mode.id,
      onClick: () => handlers.setVisualFilter(mode.id),
      className: `flex items-center justify-center gap-2 py-3 rounded border transition-all ${state.visualFilter === mode.id ? 'bg-orange-500 text-black border-orange-500' : 'bg-white/5 text-white/40 border-white/10 active:bg-white/10'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${mode.icon} text-xs`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] uppercase font-semibold tracking-wider"
    }, mode.label))))), /*#__PURE__*/React.createElement("button", {
      onClick: () => handlers.setAnimationsEnabled(!state.animationsEnabled),
      className: `flex items-center justify-center gap-2 py-2.5 rounded border transition-all ${state.animationsEnabled ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' : 'bg-black border-white/10 text-white/40'}`
    }, /*#__PURE__*/React.createElement("i", {
      className: `fa-solid ${state.animationsEnabled ? 'fa-play' : 'fa-pause'} text-xs`
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] font-semibold uppercase tracking-widest"
    }, "Motion ", state.animationsEnabled ? 'On' : 'Off')))];
    return /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 flex flex-col pointer-events-none select-none overflow-hidden"
    }, /*#__PURE__*/React.createElement(MobileDropdownOverlay, null), /*#__PURE__*/React.createElement("div", {
      className: "h-[150px] w-full pointer-events-none z-[60] flex items-start justify-center pt-0 px-2 overflow-hidden"
    }, ArmourInfo && /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto"
    }, /*#__PURE__*/React.createElement(ArmourInfo, {
      visible: state.visualFilter !== 'none',
      type: state.visualFilter,
      isMobile: true
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow w-full pointer-events-none"
    }), /*#__PURE__*/React.createElement("div", {
      className: "h-[400px] w-full bg-black/95 border-t border-white/20 pointer-events-auto flex flex-col shadow-[0_-15px_40px_rgba(0,0,0,1)] z-[50]"
    }, /*#__PURE__*/React.createElement("div", _extends({}, controlCarousel.handlers, {
      className: "h-[150px] border-b border-white/10 relative overflow-hidden bg-white/5 p-[2px] cursor-grab active:cursor-grabbing"
    }), /*#__PURE__*/React.createElement("div", {
      style: controlCarousel.style
    }, controlSlides.map((slide, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "w-full h-full shrink-0"
    }, slide))), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-1 left-0 right-0 flex justify-center gap-1.5 pointer-events-none"
    }, [0, 1].map(i => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: `w-1 h-1 rounded-full ${activeControl === i ? 'bg-orange-500' : 'bg-white/10'}`
    })))), /*#__PURE__*/React.createElement("div", _extends({}, panelCarousel.handlers, {
      className: "flex-grow relative overflow-hidden cursor-grab active:cursor-grabbing"
    }), /*#__PURE__*/React.createElement("div", {
      style: panelCarousel.style
    }, panelSlides.map((slide, i) => /*#__PURE__*/React.createElement("div", {
      key: i,
      className: "w-full h-full shrink-0 p-2 flex flex-col overflow-hidden"
    }, slide))), /*#__PURE__*/React.createElement("div", {
      className: "absolute bottom-1.5 left-0 right-0 flex justify-center items-center gap-8 text-[9px] font-black tracking-widest text-white/10 uppercase pointer-events-none"
    }, mainPanels.map((name, i) => /*#__PURE__*/React.createElement("span", {
      key: name,
      className: `${activePanel === i ? 'text-orange-500 transition-colors duration-300' : ''}`
    }, name))))));
  };
}

/* ── simulator_share.jsx ───────────────────────────────────────────── */
{
  const SimulatorShare = ({
    faction,
    enemy,
    enemyPart,
    item,
    components = [],
    angle = 0,
    distance = 25
  }) => {
    const [status, setStatus] = React.useState('idle'); // idle, copied

    const generateUrl = () => {
      const url = new URL(window.location.origin + window.location.pathname);
      const params = new URLSearchParams();
      if (faction) params.set('f', faction);
      if (enemy) params.set('e', enemy);
      if (enemyPart) params.set('p', enemyPart);
      if (item) params.set('i', item);
      if (angle !== undefined) params.set('a', angle);
      if (distance !== undefined) params.set('d', distance);

      // Convert components array to comma-separated string
      if (components && components.length > 0) {
        params.set('c', components.join(','));
      }
      url.search = params.toString();
      return url.toString();
    };
    const handleShare = e => {
      e.preventDefault();
      e.stopPropagation();
      const shareLink = generateUrl();

      // Compatibility fallback for copying text
      const textArea = document.createElement("textarea");
      textArea.value = shareLink;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setStatus('copied');
        setTimeout(() => setStatus('idle'), 2000);
      } catch (err) {
        console.error('Failed to copy', err);
      }
      document.body.removeChild(textArea);
    };
    return /*#__PURE__*/React.createElement("button", {
      onClick: handleShare,
      className: `
                flex items-center justify-center gap-2 px-3 py-1.5 rounded border transition-all duration-200
                text-[10px] font-black uppercase tracking-wider
                ${status === 'copied' ? 'bg-green-600/20 border-green-500/50 text-green-400' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/70 hover:text-white'}
            `,
      title: "Share Configuration"
    }, /*#__PURE__*/React.createElement("i", {
      className: `fas ${status === 'copied' ? 'fa-check' : 'fa-share-alt'} text-[12px]`
    }), /*#__PURE__*/React.createElement("span", null, status === 'copied' ? 'Copied' : 'Share'));
  };

  // Expose to window for use in simulator.jsx
  window.SimulatorShare = SimulatorShare;
}

/* ── impact_distance.jsx ───────────────────────────────────────────── */
{
  const {
    useState,
    useEffect,
    useRef
  } = React;
  const THREE = window.THREE;
  window.ImpactDistance = ({
    active,
    isExplosive,
    scene,
    camera,
    domElement,
    innerRadius = 0,
    outerRadius = 0,
    shockwaveRadius = 0,
    currentDistance,
    onDistanceChange,
    onImpactUpdate // NEW PROP: Callback for exact 3D position
  }) => {
    // Internal State for Center Position
    const [internalCenter, setInternalCenter] = useState(null);

    // Refs
    const objectsRef = useRef({
      group: null,
      distanceRing: null,
      centerMarker: null,
      centerBeam: null,
      topHandle: null,
      blastInner: null,
      blastOuter: null,
      blastShockwave: null,
      blastPulse: null,
      labelDiv: null
    });
    const frameRef = useRef(null);
    const timeRef = useRef(0);
    const planeRef = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
    const raycaster = useRef(new THREE.Raycaster());
    const mouse = useRef(new THREE.Vector2());
    const [isDragging, setIsDragging] = useState(false);

    // --- LOGIC: Calculate Center on Model Load ---
    useEffect(() => {
      const calculateCenter = () => {
        const internal = window.SceneEngine?.getInternalState ? window.SceneEngine.getInternalState() : null;
        if (internal && internal.currentModel && window.THREE) {
          const THREE = window.THREE;
          const box = new THREE.Box3().setFromObject(internal.currentModel);
          const center = new THREE.Vector3(0, box.min.y, 0);
          setInternalCenter(center);
        } else {
          setInternalCenter(null);
        }
      };
      window.addEventListener('tactical-model-loaded', calculateCenter);
      calculateCenter();
      return () => window.removeEventListener('tactical-model-loaded', calculateCenter);
    }, []);

    // ... (Helpers: createThickRing, createBrightRing, createPulseRing - unchanged) ...
    const createThickRing = (radius, thickness, color, dashCount = 30, opacity = 1.0) => {
      if (radius <= 0) return null;
      const inner = Math.max(0, radius - thickness / 2);
      const outer = radius + thickness / 2;
      const geometry = new THREE.RingGeometry(inner, outer, 128);
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uColor: {
            value: new THREE.Color(color)
          },
          uDashCount: {
            value: dashCount
          },
          uOpacity: {
            value: opacity
          }
        },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform vec3 uColor; uniform float uDashCount; uniform float uOpacity; varying vec2 vUv; void main() { vec2 centered = vUv - 0.5; float angle = atan(centered.y, centered.x); float pattern = step(0.0, sin(angle * uDashCount)); if (pattern < 0.5) discard; gl_FragColor = vec4(uColor, uOpacity); }`,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.05;
      return mesh;
    };
    const createBrightRing = (radius, color, thickness = 0.15) => {
      if (radius <= 0) return null;
      const inner = Math.max(0, radius - thickness / 2);
      const outer = radius + thickness / 2;
      const geometry = new THREE.RingGeometry(inner, outer, 128);
      const material = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.06;
      return mesh;
    };
    const createPulseRing = (radius, color) => {
      const geometry = new THREE.RingGeometry(0.01, radius, 64);
      const material = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.08;
      return mesh;
    };

    // --- INITIALIZATION (Unchanged) ---
    useEffect(() => {
      if (!scene) return;
      const group = new THREE.Group();
      scene.add(group);
      objectsRef.current.group = group;
      const distRing = createThickRing(1, 0.15, 0x000000, 40, 0.9);
      if (distRing) {
        group.add(distRing);
        objectsRef.current.distanceRing = distRing;
      }
      const markerGeo = new THREE.SphereGeometry(0.25, 32, 32);
      const markerMat = new THREE.MeshBasicMaterial({
        color: 0xffcc00
      });
      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.renderOrder = 999;
      group.add(marker);
      objectsRef.current.centerMarker = marker;
      const beamGeo = new THREE.CylinderGeometry(0.03, 0.03, 20, 16, 1, true);
      const beamMat = new THREE.ShaderMaterial({
        uniforms: {
          time: {
            value: 0
          }
        },
        vertexShader: `varying vec3 vNormal; varying vec3 vViewPosition; varying float vY; void main() { vNormal = normalize(normalMatrix * normal); vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); vViewPosition = -mvPosition.xyz; vY = position.y; gl_Position = projectionMatrix * mvPosition; }`,
        fragmentShader: `uniform float time; varying vec3 vNormal; varying vec3 vViewPosition; varying float vY; void main() { float normalizedY = (vY + 10.0) / 20.0; float speed = 2.0; float travel = 1.0 - fract(time * speed); float dist = normalizedY - travel; float trailLength = 1.5; float pulseIntensity = 0.0; if (dist > 0.0 && dist < trailLength) { float fade = 1.0 - (dist / trailLength); pulseIntensity = pow(fade, 3.0); } else if (dist <= 0.0 && dist > -0.1) { pulseIntensity = 1.0 - (abs(dist) / 0.1); } vec3 baseColor = vec3(1.0, 0.0, 0.0); vec3 pulseColor = vec3(1.0, 1.0, 1.0); vec3 finalColor = mix(baseColor, pulseColor, pulseIntensity); float alpha = 0.3 + pulseIntensity * 0.7; float taper = smoothstep(0.0, 0.05, normalizedY) * (1.0 - smoothstep(0.95, 1.0, normalizedY)); alpha *= taper; gl_FragColor = vec4(finalColor, alpha); }`,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 10;
      group.add(beam);
      objectsRef.current.centerBeam = beam;
      const handleGeo = new THREE.SphereGeometry(0.5, 16, 16);
      const handleMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9
      });
      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.position.y = 20;
      group.add(handle);
      objectsRef.current.topHandle = handle;
      if (domElement) {
        const div = document.createElement('div');
        div.className = 'absolute top-0 left-0 text-white font-mono text-[12px] font-bold bg-black/90 px-2 py-1 rounded pointer-events-none border border-white/40 shadow-xl z-[1000]';
        domElement.parentElement.appendChild(div);
        objectsRef.current.labelDiv = div;
      }
      updatePositions(currentDistance || 0);
      const animate = () => {
        timeRef.current += 0.01;
        if (objectsRef.current.centerBeam) objectsRef.current.centerBeam.material.uniforms.time.value = timeRef.current;
        if (objectsRef.current.distanceRing) objectsRef.current.distanceRing.rotation.z = timeRef.current * 0.5;
        if (objectsRef.current.blastPulse && objectsRef.current.centerMarker) {
          const phase = timeRef.current % 1.5 / 1.5;
          const maxR = outerRadius || 5;
          const s = phase * maxR;
          objectsRef.current.blastPulse.scale.set(s, s, s);
          objectsRef.current.blastPulse.material.opacity = (1.0 - phase) * 0.6;
          objectsRef.current.blastPulse.position.copy(objectsRef.current.centerMarker.position);
          objectsRef.current.blastPulse.position.y = 0.08;
        }
        if (objectsRef.current.centerMarker && objectsRef.current.labelDiv && camera) {
          const pos = objectsRef.current.centerMarker.position.clone();
          pos.y += 1.5;
          pos.project(camera);
          const x = (pos.x * .5 + .5) * domElement.clientWidth;
          const y = (pos.y * -.5 + .5) * domElement.clientHeight;
          objectsRef.current.labelDiv.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
        }
        frameRef.current = requestAnimationFrame(animate);
      };
      animate();
      return () => {
        if (frameRef.current) cancelAnimationFrame(frameRef.current);
        if (objectsRef.current.group) scene.remove(objectsRef.current.group);
        if (objectsRef.current.labelDiv && objectsRef.current.labelDiv.parentNode) objectsRef.current.labelDiv.parentNode.removeChild(objectsRef.current.labelDiv);
        markerGeo.dispose();
        markerMat.dispose();
        beamGeo.dispose();
        beamMat.dispose();
        handleGeo.dispose();
        handleMat.dispose();
        const disposeLine = l => {
          if (l) {
            l.geometry.dispose();
            l.material.dispose();
          }
        };
        disposeLine(objectsRef.current.distanceRing);
        disposeLine(objectsRef.current.blastOuter);
        disposeLine(objectsRef.current.blastInner);
        disposeLine(objectsRef.current.blastShockwave);
        disposeLine(objectsRef.current.blastPulse);
      };
    }, [scene, isExplosive, innerRadius, outerRadius, shockwaveRadius]);

    // --- REBUILD RING (Unchanged) ---
    const rebuildRing = (refKey, radius, thickness, color, dashCount, yPos, group) => {
      const oldMesh = objectsRef.current[refKey];
      if (oldMesh) {
        group.remove(oldMesh);
        oldMesh.geometry.dispose();
        oldMesh.material.dispose();
        objectsRef.current[refKey] = null;
      }
      if (radius > 0) {
        let newMesh;
        if (refKey === 'distanceRing') newMesh = createThickRing(radius, thickness, color, dashCount, 0.9);else newMesh = createBrightRing(radius, color, 0.2);
        if (newMesh) {
          newMesh.position.y = yPos;
          if (objectsRef.current.centerMarker) {
            const mk = objectsRef.current.centerMarker.position;
            if (refKey === 'distanceRing' && internalCenter) newMesh.position.set(internalCenter.x, yPos, internalCenter.z);else newMesh.position.set(mk.x, yPos, mk.z);
          }
          group.add(newMesh);
          objectsRef.current[refKey] = newMesh;
        }
      }
    };

    // --- UPDATE VISUALS ---
    const updatePositions = dist => {
      if (!internalCenter || !objectsRef.current.group) return;
      if (objectsRef.current.labelDiv) objectsRef.current.labelDiv.innerText = `${dist.toFixed(1)}m`;
      rebuildRing('distanceRing', dist, 0.15, 0x000000, 40, 0.05, objectsRef.current.group);
      let direction = new THREE.Vector3(1, 0, 0);
      if (objectsRef.current.centerMarker && objectsRef.current.centerMarker.position.lengthSq() > 0 && internalCenter.lengthSq() > 0) {
        const currentVec = new THREE.Vector3().subVectors(objectsRef.current.centerMarker.position, internalCenter);
        if (currentVec.lengthSq() > 0.1) direction = currentVec.normalize();
      }
      const impactPos = internalCenter.clone().add(direction.multiplyScalar(dist));
      if (objectsRef.current.centerMarker) objectsRef.current.centerMarker.position.copy(impactPos);
      if (objectsRef.current.centerBeam) objectsRef.current.centerBeam.position.set(impactPos.x, 10, impactPos.z);
      if (objectsRef.current.topHandle) objectsRef.current.topHandle.position.set(impactPos.x, 20, impactPos.z);

      // --- NEW: Emit impact position ---
      if (onImpactUpdate) onImpactUpdate(impactPos);
      if (isExplosive) {
        rebuildRing('blastInner', innerRadius, 0, 0xff0000, 0, 0.05, objectsRef.current.group);
        rebuildRing('blastOuter', outerRadius, 0, 0xffaa00, 0, 0.05, objectsRef.current.group);
        rebuildRing('blastShockwave', shockwaveRadius, 0, 0x00ff00, 0, 0.05, objectsRef.current.group);
        const oldPulse = objectsRef.current.blastPulse;
        if (oldPulse) {
          objectsRef.current.group.remove(oldPulse);
          oldPulse.geometry.dispose();
          oldPulse.material.dispose();
          objectsRef.current.blastPulse = null;
        }
        if (outerRadius > 0) {
          const pulse = createPulseRing(1, 0xffaa00);
          if (pulse) {
            objectsRef.current.group.add(pulse);
            objectsRef.current.blastPulse = pulse;
          }
        }
      }
    };
    useEffect(() => {
      if (!isDragging) updatePositions(currentDistance || 0);
    }, [currentDistance, internalCenter, isExplosive, innerRadius, outerRadius, shockwaveRadius]);

    // --- INTERACTION ---
    useEffect(() => {
      if (!domElement || !scene || !internalCenter) return;
      const getControls = () => window.SceneEngine && window.SceneEngine.getInternalState ? window.SceneEngine.getInternalState().controls : null;
      const handleMouseDown = e => {
        const rect = domElement.getBoundingClientRect();
        mouse.current.x = (e.clientX - rect.left) / rect.width * 2 - 1;
        mouse.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.current.setFromCamera(mouse.current, camera);
        const targets = [];
        if (objectsRef.current.centerMarker) targets.push(objectsRef.current.centerMarker);
        if (objectsRef.current.centerBeam) targets.push(objectsRef.current.centerBeam);
        if (objectsRef.current.topHandle) targets.push(objectsRef.current.topHandle);
        if (objectsRef.current.distanceRing) targets.push(objectsRef.current.distanceRing);
        if (raycaster.current.intersectObjects(targets).length > 0) {
          setIsDragging(true);
          const controls = getControls();
          if (controls) controls.enabled = false;
        }
      };
      const handleMouseMove = e => {
        if (!isDragging) return;
        const rect = domElement.getBoundingClientRect();
        mouse.current.x = (e.clientX - rect.left) / rect.width * 2 - 1;
        mouse.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.current.setFromCamera(mouse.current, camera);
        const intersection = new THREE.Vector3();
        if (raycaster.current.ray.intersectPlane(planeRef.current, intersection)) {
          let dist = intersection.distanceTo(internalCenter);
          dist = Math.round(dist * 10) / 10;
          const currentPos = intersection.clone();
          let direction = new THREE.Vector3().subVectors(currentPos, internalCenter).normalize();
          if (direction.lengthSq() < 0.001) direction.set(1, 0, 0);
          const snappedPos = internalCenter.clone().add(direction.multiplyScalar(dist));
          if (objectsRef.current.centerMarker) objectsRef.current.centerMarker.position.copy(snappedPos);
          if (objectsRef.current.centerBeam) objectsRef.current.centerBeam.position.set(snappedPos.x, 10, snappedPos.z);
          if (objectsRef.current.topHandle) objectsRef.current.topHandle.position.set(snappedPos.x, 20, snappedPos.z);
          updatePositions(dist);
          if (objectsRef.current.labelDiv) objectsRef.current.labelDiv.innerText = `${dist.toFixed(1)}m`;
          if (onDistanceChange) onDistanceChange(dist);
        }
      };
      const handleMouseUp = () => {
        if (isDragging) {
          setIsDragging(false);
          const controls = getControls();
          if (controls) controls.enabled = true;
        }
      };
      window.addEventListener('mousedown', handleMouseDown);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousedown', handleMouseDown);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }, [isDragging, scene, camera, domElement, internalCenter, isExplosive]);
    return null;
  };
}

/* ── metrics_display.jsx ───────────────────────────────────────────── */
{
  const {
    useMemo
  } = React;
  window.MetricsDisplay = ({
    currentCalculation
  }) => {
    if (!currentCalculation) return null;

    // Destructure data
    const {
      phase6_part_metrics,
      phase7_main_metrics,
      partHP,
      coreHP,
      partName
    } = currentCalculation;
    if (!phase6_part_metrics) return null;
    const {
      p6_part_damage,
      shots_to_break,
      mag_size,
      part_efficiency
    } = phase6_part_metrics;
    const {
      p7_main_damage
    } = phase7_main_metrics;

    // --- LOGIC: Ammo Usage ---
    const shots = parseFloat(shots_to_break);
    const mag = parseFloat(mag_size) || 1;
    let magsUsed = "N/A";
    let reloads = "N/A";
    if (!isNaN(shots) && shots !== Infinity) {
      magsUsed = Math.ceil(shots / mag);
      reloads = Math.floor((shots - 1) / mag);
    }

    // --- LOGIC: Health & Overkill ---
    // We calculate the state of the enemy AFTER the shots required to break the part
    const safeShots = isNaN(shots) || shots === Infinity ? 0 : shots;
    const totalPartDmg = p6_part_damage * safeShots;
    const totalMainDmg = p7_main_damage * safeShots;
    const calcHealthState = (max, totalDmg) => {
      const safeMax = max === Infinity ? 0 : max || 0;
      const remaining = safeMax - totalDmg;
      const pct = safeMax > 0 ? Math.max(0, Math.min(100, remaining / safeMax * 100)) : 0;

      // Overkill: How much into the negative did we go relative to the max?
      // Capped at 100% width for visual sanity
      const overkillPct = safeMax > 0 && remaining < 0 ? Math.min(100, Math.abs(remaining) / safeMax * 100) : 0;
      return {
        max: safeMax,
        remaining,
        pct,
        overkillPct,
        status: remaining > 0 ? "ALIVE" : "DEAD",
        statusColor: remaining > 0 ? "text-green-500" : "text-red-500"
      };
    };
    const partState = calcHealthState(partHP, totalPartDmg);
    const mainState = calcHealthState(coreHP, totalMainDmg);

    // --- FORMATTERS ---
    const fmt = n => n !== undefined && n !== null ? Number(n).toLocaleString(undefined, {
      maximumFractionDigits: 1
    }) : '-';
    const pct = val => val !== undefined && val !== null ? (val * 100).toFixed(0) + '%' : '-';

    // --- SUB-COMPONENTS ---
    const StatItem = ({
      label,
      value
    }) => /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col items-center justify-center px-3 border-r border-white/[0.06] last:border-0 h-full min-w-[70px] hover:bg-white/[0.04] transition-colors rounded-sm cursor-help"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[#eab308] text-lg leading-none",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, value), /*#__PURE__*/React.createElement("span", {
      className: "text-[9px] text-white/35 uppercase tracking-widest mt-1",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, label));
    const HealthBar = ({
      label,
      state
    }) => {
      return /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col justify-center px-4 w-[240px] h-full hover:bg-white/[0.04] transition-colors rounded-sm cursor-help"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between items-end mb-1"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-white/50 uppercase tracking-wider",
        style: {
          fontFamily: "'Inter', sans-serif"
        }
      }, label), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[9px] tracking-widest ${state.statusColor}`,
        style: {
          fontFamily: "'Inter', sans-serif"
        }
      }, state.status), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] text-white/35",
        style: {
          fontFamily: "'Inter', sans-serif",
          fontVariantNumeric: 'tabular-nums'
        }
      }, state.remaining > 0 ? fmt(state.remaining) : 0, " / ", state.max > 0 ? fmt(state.max) : '∞'))), /*#__PURE__*/React.createElement("div", {
        className: "h-1.5 w-full bg-white/10 rounded-full overflow-hidden relative"
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute top-0 left-0 h-full bg-[#eab308]/60 transition-all duration-300",
        style: {
          width: `${state.pct}%`
        }
      }), state.overkillPct > 0 && /*#__PURE__*/React.createElement("div", {
        className: "absolute top-0 left-0 h-full bg-red-600 transition-all duration-300 shadow-[0_0_8px_rgba(220,38,38,0.8)]",
        style: {
          width: `${state.overkillPct}%`,
          zIndex: 10
        }
      })), state.remaining < 0 && /*#__PURE__*/React.createElement("div", {
        className: "flex justify-start mt-0.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[8px] text-red-500 font-mono"
      }, "OVERKILL: ", fmt(Math.abs(state.remaining)))));
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "flex items-center h-[50px] bg-black/80 border border-white/[0.08] rounded-lg shadow-xl px-1 py-0 pointer-events-auto",
      style: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400
      }
    }, /*#__PURE__*/React.createElement(StatItem, {
      label: "Part Dmg",
      value: fmt(p6_part_damage)
    }), /*#__PURE__*/React.createElement(StatItem, {
      label: "Shots",
      value: shots_to_break
    }), /*#__PURE__*/React.createElement(StatItem, {
      label: "Mags",
      value: magsUsed
    }), /*#__PURE__*/React.createElement(StatItem, {
      label: "Reloads",
      value: reloads
    }), /*#__PURE__*/React.createElement(StatItem, {
      label: "Efficiency",
      value: pct(part_efficiency)
    }), /*#__PURE__*/React.createElement(StatItem, {
      label: "Main Dmg",
      value: fmt(p7_main_damage)
    }), /*#__PURE__*/React.createElement("div", {
      className: "w-px h-1/2 bg-white/10 mx-1"
    }), /*#__PURE__*/React.createElement(HealthBar, {
      label: partName || "PART",
      state: partState
    }), /*#__PURE__*/React.createElement("div", {
      className: "w-px h-1/2 bg-white/10 mx-1"
    }), /*#__PURE__*/React.createElement(HealthBar, {
      label: "MAIN CORE",
      state: mainState
    }));
  };
}

/* ── stages.jsx ────────────────────────────────────────────────────── */
{
  window.StagesPanel = ({
    stages,
    activeStageIndex,
    onAddStage,
    onSelectStage,
    onDeleteStage,
    onUpdateStage,
    cumulativeStats
  }) => {
    const React = window.React;
    const fmt = n => !n ? '0' : Math.floor(n).toLocaleString();
    const globalIsContinuous = stages.some(s => s.stats?.isContinuous);
    return /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col h-full select-none",
      style: {
        fontFamily: "'Inter', sans-serif",
        fontWeight: 400
      }
    }, /*#__PURE__*/React.createElement("style", null, `
                .stages-scroll::-webkit-scrollbar { width: 3px; }
                .stages-scroll::-webkit-scrollbar-track { background: transparent; }
                .stages-scroll::-webkit-scrollbar-thumb { background: rgba(234,179,8,0.2); border-radius: 2px; }
                .stages-scroll { scrollbar-width: thin; scrollbar-color: rgba(234,179,8,0.2) transparent; }
            `), /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 flex items-center justify-between px-3 py-2 border-b border-white/[0.06]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fa-solid fa-layer-group text-[#eab308] text-[10px]"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] tracking-widest text-[#eab308] uppercase"
    }, "Sequence")), /*#__PURE__*/React.createElement("button", {
      onClick: onAddStage,
      className: "w-6 h-6 rounded-sm border border-[#eab308]/30 bg-[#eab308]/10 text-[#eab308] hover:bg-[#eab308] hover:text-black transition-all flex items-center justify-center text-[11px]"
    }, "+")), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 overflow-y-auto stages-scroll space-y-[2px] p-1"
    }, stages.map((stage, idx) => {
      const isActive = idx === activeStageIndex;
      const isCumulative = idx <= activeStageIndex;
      const stats = stage.stats;
      const dmg = stats?.totalHitDmg || stage.damage || 0;
      const isContinuous = stats?.isContinuous;
      let displayHits = stage.hitsOverride;
      let isAuto = false;
      const autoVal = parseFloat(stats?.shotsToBreak || 1);
      if (displayHits === undefined || displayHits === null) {
        displayHits = !isNaN(autoVal) && autoVal > 0 ? isContinuous ? autoVal.toFixed(2) : Math.ceil(autoVal) : 1;
        isAuto = true;
      }
      const handleStep = delta => {
        const base = stage.hitsOverride ?? autoVal;
        onUpdateStage(idx, {
          hitsOverride: Math.max(0, base + delta)
        });
      };
      const step = isContinuous ? 0.5 : 1;
      return /*#__PURE__*/React.createElement("div", {
        key: stage.id,
        onClick: () => onSelectStage(idx),
        className: `relative flex items-center gap-1.5 p-1.5 pr-5 rounded border transition-all cursor-pointer group min-h-[34px]
                                ${isActive ? 'bg-[#eab308]/10 border-[#eab308]/30' : 'bg-white/[0.02] border-white/[0.04] hover:bg-white/[0.04]'}
                                ${isCumulative ? 'opacity-100' : 'opacity-35'}`
      }, /*#__PURE__*/React.createElement("div", {
        className: `shrink-0 w-3 text-center text-[8px] self-start pt-0.5 ${isActive ? 'text-[#eab308]' : 'text-white/25'}`,
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }, idx + 1), /*#__PURE__*/React.createElement("div", {
        className: "shrink-0 w-4 h-4 bg-black/50 rounded border border-white/[0.04] flex items-center justify-center self-start mt-0.5"
      }, stage.icon ? /*#__PURE__*/React.createElement("img", {
        src: `../common/icons/${stage.icon}`,
        className: "w-3 h-3 object-contain"
      }) : /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-crosshairs text-white/10 text-[6px]"
      })), /*#__PURE__*/React.createElement("div", {
        className: "flex-1 min-w-0 flex flex-col justify-center"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-start gap-1.5 flex-wrap"
      }, /*#__PURE__*/React.createElement("span", {
        className: `uppercase leading-tight text-[9px] whitespace-normal break-words ${isActive ? 'text-white' : 'text-white/50'}`
      }, stage.itemName || "Select weapon"), stats?.enemyStatus?.includes("Dead") && /*#__PURE__*/React.createElement("span", {
        className: "shrink-0 px-1 bg-red-500/20 text-red-500 text-[6px] rounded-sm border border-red-500/30"
      }, "KILL")), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-1.5 mt-0.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: `text-[8px] ${isActive ? 'text-[#eab308]' : 'text-white/30'}`,
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }, fmt(dmg)), stage.partName && /*#__PURE__*/React.createElement("span", {
        className: "text-[7px] text-white/15 uppercase"
      }, "@", stage.partName.split('_').pop()))), /*#__PURE__*/React.createElement("div", {
        className: "shrink-0 flex items-center gap-1 pr-1 self-center",
        onClick: e => e.stopPropagation()
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col items-end"
      }, /*#__PURE__*/React.createElement("input", {
        type: "text",
        value: displayHits,
        onChange: e => {
          const num = parseFloat(e.target.value);
          onUpdateStage(idx, {
            hitsOverride: e.target.value === '' || isNaN(num) || num === 0 ? null : num
          });
        },
        className: `w-[32px] bg-transparent text-right text-[10px] outline-none p-0 border-b border-transparent focus:border-[#eab308] transition-colors
                                            ${isAuto ? 'text-[#eab308]/70 italic' : 'text-white'}`,
        style: {
          fontVariantNumeric: 'tabular-nums'
        }
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-[5px] text-white/15 tracking-tighter -mt-0.5"
      }, isContinuous ? 'SEC' : 'HITS')), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: () => handleStep(step),
        className: "text-white/15 hover:text-[#eab308] transition-colors"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-chevron-up text-[7px]"
      })), /*#__PURE__*/React.createElement("button", {
        onClick: () => handleStep(-step),
        className: "text-white/15 hover:text-[#eab308] transition-colors"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-chevron-down text-[7px]"
      })))), stages.length > 1 && /*#__PURE__*/React.createElement("button", {
        onClick: e => {
          e.stopPropagation();
          onDeleteStage(idx);
        },
        className: "absolute top-0 right-0 w-4 h-4 bg-red-900/40 text-red-200 rounded-bl flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white transition-all z-10"
      }, /*#__PURE__*/React.createElement("i", {
        className: "fa-solid fa-times text-[7px]"
      })));
    })), cumulativeStats && /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 px-3 py-2 border-t border-white/[0.06]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center text-[9px]"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-white/30 uppercase"
    }, "Accumulated"), /*#__PURE__*/React.createElement("span", {
      className: "text-[#eab308]",
      style: {
        fontVariantNumeric: 'tabular-nums'
      }
    }, fmt(cumulativeStats.totalDmg))), /*#__PURE__*/React.createElement("div", {
      className: "w-full h-[2px] bg-white/[0.06] rounded-full mt-1 mb-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-full bg-[#eab308]/60 rounded-full transition-all",
      style: {
        width: '100%'
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-center text-[8px] text-white/20"
    }, /*#__PURE__*/React.createElement("span", null, cumulativeStats.totalShots.toFixed(2).replace(/\.00$/, ''), globalIsContinuous ? 's' : ' hits'), /*#__PURE__*/React.createElement("span", null, activeStageIndex + 1, "/", stages.length))));
  };
}

/* ── state.jsx ─────────────────────────────────────────────────────── */
{
  const Api = {
    fetchInitial: () => fetch('simulator_fetch.php').then(r => r.json()),
    fetchMeshes: () => fetch(`meshes.json?v=${Date.now()}`).then(r => r.json()),
    fetchEnemies: f => fetch(`simulator_fetch.php?faction=${encodeURIComponent(f)}`).then(r => r.json()),
    fetchParts: e => fetch(`simulator_fetch.php?enemy=${encodeURIComponent(e)}`).then(r => r.json()),
    fetchItemDetails: i => fetch(`simulator_fetch.php?item_details=${encodeURIComponent(i)}`).then(r => r.json())
  };
  window.TacticalCore = (() => {
    const React = window.React;
    if (!React) return {
      useTacticalState: () => ({})
    };
    const {
      useState,
      useEffect,
      useRef,
      useMemo,
      useCallback
    } = React;
    const safeParseFloat = (val, fallback = 0) => {
      if (val === 'Infinite') return Infinity;
      if (val == null || val === '') return fallback;
      const num = parseFloat(String(val).replace(/[^0-9.-]/g, ''));
      return isNaN(num) ? fallback : num;
    };
    let _stageIdCounter = 1;
    const createStage = (overrides = {}) => ({
      id: `stage_${_stageIdCounter++}`,
      itemName: '',
      partName: '',
      icon: null,
      angle: 'ap_direct',
      distance: 'fall_off_1m',
      impactDist: 0,
      activeComponentIds: new Set(),
      componentOverrides: {},
      hitsOverride: null,
      stats: null,
      damage: 0,
      ...overrides
    });
    const useTacticalState = () => {
      const params = useMemo(() => new URLSearchParams(window.location.search), []);
      const {
        TooltipSystem,
        DropdownSystem
      } = window;
      const dropdownUI = DropdownSystem?.useDropdown() || {
        isOpen: () => false,
        open: () => {},
        close: () => {}
      };
      const components = {
        SetupPanel: window.TargetPanels?.Setup,
        TargetIntelPanel: window.TargetPanels?.Intel,
        DamageAnalysisPanel: window.DamageCalc?.Panel,
        ArmourInfo: window.ArmourInfoPanel,
        TacticalControls: window.TacticalControls,
        MobileInterface: window.MobileInterface,
        ImpactDistance: window.ImpactDistance,
        SmartIcon: window.TargetPanels?.SmartIcon,
        ShieldIcon: window.TargetPanels?.ShieldIcon
      };

      // --- CORE STATE ---
      const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
      const [faction, setFaction] = useState(params.get('f') || 'Bugs');
      const [enemies, setEnemies] = useState([]);
      const [selectedEnemy, setSelectedEnemy] = useState(params.get('e') || '');
      const [parts, setParts] = useState([]);
      const [selectedPartName, setSelectedPartName] = useState(params.get('p') || '');
      const [items, setItems] = useState([]);
      const [selectedItemName, setSelectedItemName] = useState(params.get('i') || '');
      const [itemComponents, setItemComponents] = useState([]);
      const [activeComponentIds, setActiveComponentIds] = useState(new Set());
      const [angle, setAngle] = useState(params.get('a') || 'ap_direct');
      const [distance, setDistance] = useState(params.get('d') || 'fall_off_1m');
      const [explosionDist, setExplosionDist] = useState(0);
      const [useConstitution, setUseConstitution] = useState(0);
      const [specialCharge, setSpecialCharge] = useState(0);
      const [specialMode, setSpecialMode] = useState('safe');
      const [componentOverrides, setComponentOverrides] = useState({});
      const [search, setSearch] = useState('');
      const [visualFilter, setVisualFilter] = useState('none');
      const [animationsEnabled, setAnimationsEnabled] = useState(true);
      const [showDetail, setShowDetail] = useState(false);
      const [dataLoading, setDataLoading] = useState(false);
      const [meshMappings, setMeshMappings] = useState(null);
      const [hoveredPartData, setHoveredPartData] = useState(null);
      const [hoverRect, setHoverRect] = useState(null);
      const [sceneRefs, setSceneRefs] = useState({
        scene: null,
        camera: null,
        domElement: null
      });
      const [impactPos, setImpactPos] = useState(null);
      const [activeCompIdx, setActiveCompIdx] = useState(0);
      const [sceneEnv, setSceneEnv] = useState('clouds');

      // --- STAGES STATE ---
      const [stages, setStages] = useState([createStage()]);
      const [activeStageIndex, setActiveStageIndex] = useState(0);
      const partsRef = useRef(parts);
      useEffect(() => {
        partsRef.current = parts;
      }, [parts]);

      // --- INITIALIZATION ---
      useEffect(() => {
        if (window.SceneEngine?.init) window.SceneEngine.init('viewer-container');
        const poll = setInterval(() => {
          const internal = window.SceneEngine?.getInternalState?.();
          if (internal?.scene) {
            setSceneRefs({
              scene: internal.scene,
              camera: internal.camera,
              domElement: internal.renderer.domElement
            });
            clearInterval(poll);
          }
        }, 500);
        Api.fetchInitial().then(data => setItems(data.items || []));
        Api.fetchMeshes().then(setMeshMappings).catch(console.error);
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        const handleMeshSelect = e => {
          if (e.detail.partName) setSelectedPartName(e.detail.partName);
        };
        const handleMeshHover = e => {
          const partName = e.detail.partName;
          if (partName) {
            const data = partsRef.current.find(p => p.part === partName);
            if (data) {
              setHoveredPartData(data);
              setHoverRect(e.detail.rect || {
                top: e.detail.y,
                left: e.detail.x
              });
              return;
            }
          }
          setHoveredPartData(null);
        };
        window.addEventListener('resize', handleResize);
        window.addEventListener('tactical-mesh-select', handleMeshSelect);
        window.addEventListener('tactical-mesh-hover', handleMeshHover);
        return () => {
          window.removeEventListener('resize', handleResize);
          window.removeEventListener('tactical-mesh-select', handleMeshSelect);
          window.removeEventListener('tactical-mesh-hover', handleMeshHover);
          clearInterval(poll);
        };
      }, []);
      useEffect(() => {
        setDataLoading(true);
        Api.fetchEnemies(faction).then(data => {
          setEnemies(data.enemies || []);
          setDataLoading(false);
        });
      }, [faction]);

      // Sync animation toggle to scene engine
      useEffect(() => {
        if (window.SceneEngine?.setAnimationsEnabled) window.SceneEngine.setAnimationsEnabled(animationsEnabled);
      }, [animationsEnabled]);

      // Sync scene environment
      useEffect(() => {
        if (window.SceneEngine?.setEnvironment) window.SceneEngine.setEnvironment(sceneEnv);
      }, [sceneEnv]);
      useEffect(() => {
        if (!selectedEnemy) {
          setParts([]);
          setSelectedPartName('');
          if (window.SceneEngine?.loadModel) window.SceneEngine.loadModel(null);
          return;
        }
        setDataLoading(true);
        Api.fetchParts(selectedEnemy).then(data => {
          setParts(data.parts || []);
          setDataLoading(false);
          if (window.SceneEngine?.loadModel) window.SceneEngine.loadModel(selectedEnemy, data.parts);
        });
      }, [selectedEnemy]);
      useEffect(() => {
        if (window.SceneEngine?.updateEngagement) window.SceneEngine.updateEngagement(angle, distance);
      }, [angle, distance]);
      useEffect(() => {
        const apply = () => {
          if (window.SceneEngine?.setMeshOverlay && window.OverlayManager) {
            if (visualFilter === 'none') window.SceneEngine.clearMeshOverlay();else {
              const cm = window.OverlayManager.getMap(visualFilter, parts, meshMappings, selectedEnemy);
              if (cm) window.SceneEngine.setMeshOverlay(cm);
            }
          }
        };
        apply();
        const t = setTimeout(apply, 1000);
        return () => clearTimeout(t);
      }, [visualFilter, selectedEnemy, parts, meshMappings]);
      useEffect(() => {
        if (window.MeshInspector?.setSelectedPart) window.MeshInspector.setSelectedPart(selectedPartName);
      }, [selectedPartName]);
      useEffect(() => {
        if (!selectedItemName) {
          setItemComponents([]);
          return;
        }
        Api.fetchItemDetails(selectedItemName).then(data => {
          const comps = data.stats || [];
          setItemComponents(comps);
          setActiveComponentIds(new Set(comps.map(s => String(s.id))));
          setComponentOverrides({});
          const special = window.SpecialItemRegistry?.get(selectedItemName, comps[0]);
          if (special?.defaults) {
            setSpecialMode(special.defaults.mode || 'standard');
            setSpecialCharge(special.defaults.charge || 0);
          } else if (special?.modes?.length > 0) {
            setSpecialMode(special.modes[0].id);
            setSpecialCharge(0);
          }
        });
      }, [selectedItemName]);

      // --- DERIVED ---
      const targetPart = useMemo(() => parts.find(p => p.part === selectedPartName), [parts, selectedPartName]);
      const mainPart = useMemo(() => parts.find(p => p.part.toLowerCase().endsWith('_main')), [parts]);
      const activeComps = useMemo(() => itemComponents.filter(c => activeComponentIds.has(String(c.id))), [itemComponents, activeComponentIds]);
      const finalActiveComps = useMemo(() => {
        return activeComps.map(c => {
          const compId = String(c.id);
          const override = componentOverrides[compId] || {};
          const currentCharge = override.charge !== undefined ? override.charge : specialCharge;
          const currentUnits = override.units !== undefined ? override.units : c.units || 1;
          const specialLogic = window.SpecialItemRegistry?.get(selectedItemName, c);
          const stats = {
            ...c,
            units: currentUnits,
            charge: currentCharge,
            mode: specialMode
          };
          return specialLogic ? specialLogic.calculate(stats) : stats;
        });
      }, [activeComps, selectedItemName, specialCharge, specialMode, componentOverrides]);
      const {
        innerR,
        outerR,
        staggerR,
        hasExplosive
      } = useMemo(() => {
        const sc = finalActiveComps[activeCompIdx];
        if (sc && (sc.type === 'Explosion' || sc.inner_radius && parseFloat(sc.inner_radius) > 0 || sc.outer_radius && parseFloat(sc.outer_radius) > 0)) {
          return {
            innerR: safeParseFloat(sc.inner_radius || sc.innerR),
            outerR: safeParseFloat(sc.outer_radius || sc.outerR),
            staggerR: safeParseFloat(sc.stagger_radius || sc.staggerR),
            hasExplosive: true
          };
        }
        return {
          innerR: 0,
          outerR: 0,
          staggerR: 0,
          hasExplosive: false
        };
      }, [finalActiveComps, activeCompIdx]);

      // --- CORE CALCULATION ---
      const activeCalc = useMemo(() => {
        if (!window.DamageCalc?.calculateHit || !targetPart || finalActiveComps.length === 0) return null;
        const focusedComp = activeComps[activeCompIdx];
        return window.DamageCalc.calculateHit(finalActiveComps, componentOverrides, {
          distance,
          angle,
          explosionDist,
          fullItemManifest: itemComponents,
          activeComponentId: focusedComp?.id,
          itemName: selectedItemName,
          specialCharge
        }, targetPart, mainPart);
      }, [targetPart, finalActiveComps, itemComponents, activeComps, activeCompIdx, angle, distance, explosionDist, componentOverrides, selectedItemName, mainPart, specialCharge]);

      // Drive the targeting-arc colour from the primary firing component's penetration verdict.
      useEffect(() => {
        if (!window.SceneEngine?.setArcColor) return;
        const cr = activeCalc?.componentResults?.find(c => c.isIncluded && c.ispartdamageallowed) || activeCalc?.componentResults?.[0];
        const pm = cr?.p2?.penetration_modifier;
        const verdict = pm === undefined ? null : pm >= 1 ? 'pen' : pm > 0 ? 'equal' : 'ricochet';
        window.SceneEngine.setArcColor(verdict);
      }, [activeCalc]);

      // --- STAGES: Sync active stage with current calc ---
      useEffect(() => {
        if (!activeCalc || !selectedItemName) return;
        setStages(prev => {
          const next = [...prev];
          const stage = next[activeStageIndex];
          if (!stage) return prev;
          const icon = items.find(i => i.item === selectedItemName)?.icon || null;
          next[activeStageIndex] = {
            ...stage,
            itemName: selectedItemName,
            partName: selectedPartName,
            icon,
            angle,
            distance,
            impactDist: explosionDist,
            activeComponentIds: new Set(activeComponentIds),
            componentOverrides: {
              ...componentOverrides
            },
            stats: activeCalc.phase6_part_metrics ? {
              totalHitDmg: activeCalc.phase6_part_metrics.p6_part_damage || 0,
              shotsToBreak: activeCalc.phase6_part_metrics.shots_to_break,
              isContinuous: false
            } : null,
            damage: activeCalc.phase6_part_metrics?.p6_part_damage || 0
          };
          return next;
        });
      }, [activeCalc, selectedItemName, selectedPartName, angle, distance, explosionDist, activeStageIndex]);

      // --- STAGES: Cumulative stats ---
      const cumulativeStats = useMemo(() => {
        let totalDmg = 0,
          totalShots = 0;
        for (let i = 0; i <= activeStageIndex && i < stages.length; i++) {
          const s = stages[i];
          const hits = s.hitsOverride ?? (s.stats?.shotsToBreak ? Math.ceil(parseFloat(s.stats.shotsToBreak)) : 1);
          totalDmg += (s.damage || 0) * hits;
          totalShots += hits;
        }
        return {
          totalDmg,
          totalShots
        };
      }, [stages, activeStageIndex]);

      // --- STAGES: Handlers ---
      const handleAddStage = useCallback(() => {
        const newStage = createStage({
          itemName: selectedItemName,
          partName: selectedPartName,
          icon: items.find(i => i.item === selectedItemName)?.icon || null,
          angle,
          distance,
          impactDist: explosionDist,
          activeComponentIds: new Set(activeComponentIds),
          componentOverrides: {
            ...componentOverrides
          }
        });
        setStages(prev => [...prev, newStage]);
        setActiveStageIndex(stages.length);
      }, [selectedItemName, selectedPartName, angle, distance, explosionDist, activeComponentIds, componentOverrides, items, stages.length]);
      const handleSelectStage = useCallback(idx => {
        if (idx < 0 || idx >= stages.length) return;
        setActiveStageIndex(idx);
        // Hydrate global controls from stage settings
        const s = stages[idx];
        if (s.itemName && s.itemName !== selectedItemName) setSelectedItemName(s.itemName);
        if (s.partName && s.partName !== selectedPartName) setSelectedPartName(s.partName);
        if (s.angle) setAngle(s.angle);
        if (s.distance) setDistance(s.distance);
        if (s.impactDist !== undefined) setExplosionDist(s.impactDist);
      }, [stages, selectedItemName, selectedPartName]);
      const handleDeleteStage = useCallback(idx => {
        setStages(prev => {
          if (prev.length <= 1) return prev;
          const next = prev.filter((_, i) => i !== idx);
          return next;
        });
        setActiveStageIndex(prev => Math.min(prev, stages.length - 2));
      }, [stages.length]);
      const handleUpdateStage = useCallback((idx, updates) => {
        setStages(prev => {
          const next = [...prev];
          if (next[idx]) next[idx] = {
            ...next[idx],
            ...updates
          };
          return next;
        });
      }, []);

      // --- FILTERED ITEMS ---
      const filteredItems = useMemo(() => {
        const g = {
          Primary: [],
          Secondary: [],
          Grenade: [],
          Stratagem: [],
          Armour: [],
          Booster: [],
          Other: []
        };
        items.filter(i => i.item.toLowerCase().includes(search.toLowerCase())).forEach(i => {
          const t = i.type.toLowerCase();
          if (t.includes('primary')) g.Primary.push(i);else if (t.includes('secondary')) g.Secondary.push(i);else if (t.includes('grenade')) g.Grenade.push(i);else if (t.includes('stratagem')) g.Stratagem.push(i);else if (t.includes('armour')) g.Armour.push(i);else if (t.includes('booster')) g.Booster.push(i);else g.Other.push(i);
        });
        return g;
      }, [items, search]);

      // --- RETURN ---
      return {
        state: {
          isMobile,
          faction,
          enemies,
          selectedEnemy,
          parts,
          selectedPartName,
          items,
          selectedItemName,
          itemComponents,
          activeComponentIds,
          angle,
          distance,
          explosionDist,
          search,
          dataLoading,
          visualFilter,
          animationsEnabled,
          showDetail,
          hoveredPartData,
          hoverRect,
          sceneRefs,
          impactPos,
          meshMappings,
          targetPart,
          mainPart,
          useConstitution,
          specialCharge,
          specialMode,
          activeCalc,
          finalActiveComps,
          filteredItems,
          activeCompIdx,
          activeComps,
          innerR,
          outerR,
          staggerR,
          hasExplosive,
          componentOverrides,
          // Stages
          stages,
          activeStageIndex,
          cumulativeStats,
          // Scene environment
          sceneEnv
        },
        handlers: {
          handleSelection: (type, val) => {
            if (type === 'faction') setFaction(val);
            if (type === 'enemy') setSelectedEnemy(val);
            if (type === 'part') setSelectedPartName(val);
            if (type === 'item') setSelectedItemName(val);
            dropdownUI.close();
          },
          toggleDropdown: dropdownUI.open,
          setActiveComponentIds,
          setAngle,
          setDistance,
          setExplosionDist,
          setSearch,
          setVisualFilter,
          setAnimationsEnabled,
          setSpecialCharge,
          setSpecialMode,
          setImpactPos,
          setActiveCompIdx,
          setShowDetail,
          setUseConstitution: () => setUseConstitution(p => (p + 1) % 3),
          setComponentOverrides,
          // Stage handlers
          handleAddStage,
          handleSelectStage,
          handleDeleteStage,
          handleUpdateStage,
          // Scene
          setSceneEnv
        },
        ui: {
          dropdownUI,
          DropdownPortal: DropdownSystem?.DropdownPortal,
          PartTooltip: TooltipSystem?.PartTooltip
        },
        components
      };
    };
    return {
      useTacticalState
    };
  })();
}

/* ── simulator.jsx ─────────────────────────────────────────────────── */
{
  const LayerToggles = () => {
    const React = window.React;
    const {
      useState,
      useEffect
    } = React;
    const [layers, setLayers] = useState([]);
    const [hidden, setHidden] = useState({}); // { layer: true } => turned off
    useEffect(() => {
      const refresh = () => {
        setLayers(window.SceneEngine?.getLayers?.() || []);
        setHidden({});
      };
      window.addEventListener('tactical-model-loaded', refresh);
      refresh();
      return () => window.removeEventListener('tactical-model-loaded', refresh);
    }, []);
    if (!layers || layers.length < 2) return null; // only meaningful for multi-layer procedural bodies
    const toggle = L => {
      const on = hidden[L]; // currently hidden -> turning on
      window.SceneEngine?.setLayerVisibility?.(L, !!on);
      setHidden(h => ({
        ...h,
        [L]: !on
      }));
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto flex items-center gap-1.5 bg-black/80 border border-white/[0.08] rounded-lg px-2 py-1.5 shadow-xl",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[8px] text-white/30 uppercase tracking-widest mr-1"
    }, "Layers"), layers.map(L => {
      const off = !!hidden[L];
      return /*#__PURE__*/React.createElement("button", {
        key: L,
        onClick: () => toggle(L),
        className: "text-[10px] uppercase tracking-wider rounded px-2 py-0.5 border transition-colors",
        style: {
          borderColor: off ? 'rgba(255,255,255,0.12)' : '#eab308',
          color: off ? 'rgba(255,255,255,0.35)' : '#eab308',
          background: off ? 'transparent' : 'rgba(234,179,8,0.12)'
        }
      }, "L", L);
    }));
  };
  const App = () => {
    const React = window.React;
    const tacticalCore = window.TacticalCore;
    if (!tacticalCore) return null;
    const {
      state,
      handlers,
      ui,
      components
    } = tacticalCore.useTacticalState();
    const {
      isMobile,
      faction,
      enemies,
      selectedEnemy,
      parts,
      selectedPartName,
      items,
      selectedItemName,
      itemComponents,
      activeComponentIds,
      angle,
      distance,
      animationsEnabled,
      visualFilter,
      search,
      showDetail,
      hoveredPartData,
      hoverRect,
      dataLoading,
      explosionDist,
      sceneRefs,
      targetPart,
      mainPart,
      finalActiveComps,
      hasExplosive,
      innerR,
      outerR,
      staggerR,
      filteredItems,
      activeCompIdx,
      useConstitution,
      activeCalc,
      componentOverrides,
      stages,
      activeStageIndex,
      cumulativeStats,
      sceneEnv
    } = state;
    const {
      handleSelection,
      setAngle,
      setDistance,
      setSearch,
      setAnimationsEnabled,
      setVisualFilter,
      setShowDetail,
      setActiveComponentIds,
      setExplosionDist,
      setActiveCompIdx,
      setImpactPos,
      setUseConstitution,
      setComponentOverrides,
      handleAddStage,
      handleSelectStage,
      handleDeleteStage,
      handleUpdateStage,
      setSceneEnv
    } = handlers;
    const {
      SetupPanel,
      TargetIntelPanel,
      DamageAnalysisPanel,
      ArmourInfo,
      TacticalControls,
      MobileInterface,
      SmartIcon,
      ShieldIcon,
      ImpactDistance
    } = components;
    const {
      dropdownUI,
      DropdownPortal
    } = ui;
    const MetricsDisplay = window.MetricsDisplay;

    // Read PartTooltip lazily every render so a late-loading tooltips.jsx is picked up
    // and a crash in that module doesn't permanently kill the tooltip.
    const PartTooltip = window.TooltipSystem?.PartTooltip || null;
    const sharedState = {
      faction,
      enemies,
      selectedEnemy,
      parts,
      selectedPartName,
      items,
      selectedItemName,
      itemComponents,
      activeComponentIds,
      angle,
      distance,
      animationsEnabled,
      visualFilter,
      search,
      openDropdown: dropdownUI.activeId,
      loading: dataLoading,
      showDetail,
      engagementDistance: distance,
      activeCalc,
      activeCompIdx,
      sceneEnv
    };
    const sharedHandlers = {
      handleSelection,
      toggleDropdown: dropdownUI.open,
      setAngle,
      setDistance,
      setSearch,
      setAnimationsEnabled,
      setVisualFilter,
      setShowDetail,
      setActiveComponentIds,
      setImpactDist: setExplosionDist,
      setActiveCompIdx,
      setSceneEnv
    };
    const selectedItemIcon = items.find(i => i.item === selectedItemName)?.icon;

    // Simple inline fallback tooltip — renders when TooltipSystem is unavailable
    const FallbackTooltip = ({
      part,
      rect
    }) => {
      if (!part || !rect) return null;
      const style = {
        position: 'fixed',
        top: Math.min(rect.top, window.innerHeight - 200),
        left: rect.left + 20,
        zIndex: 9999,
        pointerEvents: 'none'
      };
      return /*#__PURE__*/React.createElement("div", {
        style: style,
        className: "bg-black/95 border border-white/20 rounded p-2 text-[10px] font-mono min-w-[140px] shadow-xl"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-orange-400 font-bold uppercase mb-1"
      }, (part.part || '').replace(/_/g, ' ')), part.armour !== undefined && /*#__PURE__*/React.createElement("div", {
        className: "text-white/60"
      }, "Armour: ", /*#__PURE__*/React.createElement("span", {
        className: "text-white font-bold"
      }, part.armour)), part.hp !== undefined && /*#__PURE__*/React.createElement("div", {
        className: "text-white/60"
      }, "HP: ", /*#__PURE__*/React.createElement("span", {
        className: "text-white font-bold"
      }, part.hp)), part.lethal && /*#__PURE__*/React.createElement("div", {
        className: "text-red-400 font-bold"
      }, "LETHAL"));
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "font-normal h-full flex flex-col pointer-events-none overflow-hidden"
    }, isMobile && MobileInterface ? /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-none h-full"
    }, /*#__PURE__*/React.createElement(MobileInterface, {
      state: sharedState,
      handlers: sharedHandlers,
      components: {
        SetupPanel,
        TargetIntelPanel,
        DamageAnalysisPanel,
        SmartIcon,
        ShieldIcon
      }
    })) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-grow min-h-0 px-[5px] pb-[5px] pt-[3px] gap-[3px] relative"
    }, /*#__PURE__*/React.createElement("div", {
      className: "w-[240px] shrink-0 flex flex-col gap-[3px] h-full pointer-events-auto z-[60]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 overflow-hidden"
    }, SetupPanel && /*#__PURE__*/React.createElement(SetupPanel, _extends({}, sharedState, sharedHandlers))), /*#__PURE__*/React.createElement("div", {
      className: "shrink-0 h-[260px] terminal-card ui-panel flex flex-col !bg-black/95 border border-white/10 relative overflow-hidden !p-[2px]"
    }, TargetIntelPanel && /*#__PURE__*/React.createElement(TargetIntelPanel, {
      selectedPartName: selectedPartName,
      targetPart: targetPart,
      mainPart: mainPart
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex-grow relative pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: `absolute top-2 left-1/2 -translate-x-1/2 transition-opacity duration-300 z-[70] ${visualFilter !== 'none' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`
    }, ArmourInfo && /*#__PURE__*/React.createElement(ArmourInfo, {
      visible: true,
      type: visualFilter,
      isMobile: false
    })), ImpactDistance && sceneRefs.scene && /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto",
      onMouseDown: e => e.stopPropagation()
    }, /*#__PURE__*/React.createElement(ImpactDistance, {
      active: true,
      isExplosive: hasExplosive,
      scene: sceneRefs.scene,
      camera: sceneRefs.camera,
      domElement: sceneRefs.domElement,
      innerRadius: innerR,
      outerRadius: outerR,
      shockwaveRadius: staggerR,
      currentDistance: explosionDist,
      onDistanceChange: setExplosionDist,
      onImpactUpdate: setImpactPos
    }))), /*#__PURE__*/React.createElement("div", {
      className: "w-[260px] shrink-0 h-full flex flex-col gap-[3px] pointer-events-auto z-[60]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "h-[30%] shrink-0 terminal-card ui-panel !bg-black/95 border border-white/10 overflow-hidden !p-0"
    }, window.StagesPanel ? /*#__PURE__*/React.createElement(window.StagesPanel, {
      stages: stages || [],
      activeStageIndex: activeStageIndex || 0,
      onAddStage: handleAddStage,
      onSelectStage: handleSelectStage,
      onDeleteStage: handleDeleteStage,
      onUpdateStage: handleUpdateStage,
      cumulativeStats: cumulativeStats
    }) : /*#__PURE__*/React.createElement("div", {
      className: "h-full flex items-center justify-center opacity-20 text-[9px] uppercase tracking-widest"
    }, "Stages")), /*#__PURE__*/React.createElement("div", {
      className: "flex-1 min-h-0 terminal-card ui-panel flex flex-col !bg-black/95 border border-white/10 relative overflow-hidden !p-[2px]"
    }, DamageAnalysisPanel && /*#__PURE__*/React.createElement(DamageAnalysisPanel, {
      targetPart: targetPart,
      allEnemyParts: parts,
      allComponents: finalActiveComps,
      selectedAngle: angle,
      selectedDistance: distance,
      explosionDist: explosionDist,
      onExplosionDistChange: setExplosionDist,
      activeCompIdx: activeCompIdx,
      onActiveComponentChange: setActiveCompIdx,
      constitutionMode: useConstitution,
      onToggleConstitution: setUseConstitution,
      selectedItemName: selectedItemName,
      itemIcon: selectedItemIcon,
      overrides: componentOverrides,
      onOverridesChange: setComponentOverrides,
      onAngleChange: setAngle,
      onDistanceChange: setDistance,
      activeCalc: activeCalc
    })))), /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto shrink-0 z-[80]"
    }, TacticalControls && /*#__PURE__*/React.createElement(TacticalControls, _extends({}, sharedState, sharedHandlers, {
      impactDist: explosionDist,
      overrides: componentOverrides,
      onOverridesChange: setComponentOverrides
    })))), !isMobile && /*#__PURE__*/React.createElement("div", {
      className: "fixed bottom-[42px] left-0 right-0 p-3 flex flex-col items-center gap-2 z-[100] pointer-events-none"
    }, /*#__PURE__*/React.createElement(LayerToggles, null), /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto"
    }, MetricsDisplay && /*#__PURE__*/React.createElement(MetricsDisplay, {
      currentCalculation: activeCalc
    }))), !isMobile && DropdownPortal && /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-auto"
    }, /*#__PURE__*/React.createElement(DropdownPortal, {
      isOpen: dropdownUI.isOpen('faction'),
      anchorRect: dropdownUI.anchorRect,
      className: "w-[180px]"
    }, ['Bugs', 'Bots', 'Squids'].map(f => /*#__PURE__*/React.createElement("div", {
      key: f,
      className: "p-3 hover:bg-white/5 cursor-pointer text-[12px] uppercase flex items-center gap-3 text-white font-normal border-b border-white/5 last:border-0",
      onClick: () => handleSelection('faction', f)
    }, /*#__PURE__*/React.createElement(SmartIcon, {
      src: `../common/icons/${f.toLowerCase()}.png`,
      className: "w-7 h-7 object-contain"
    }), " ", f))), /*#__PURE__*/React.createElement(DropdownPortal, {
      isOpen: dropdownUI.isOpen('enemy'),
      anchorRect: dropdownUI.anchorRect,
      className: "w-[380px]",
      style: {
        maxHeight: '620px'
      }
    }, /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2"
    }, enemies.map(e => /*#__PURE__*/React.createElement("div", {
      key: e,
      className: "p-2.5 hover:bg-white/5 cursor-pointer flex items-center gap-3 text-white border-b border-r border-white/5 last:border-0",
      onClick: () => handleSelection('enemy', e)
    }, /*#__PURE__*/React.createElement(SmartIcon, {
      src: `images/${e.toLowerCase().replace(/ /g, '_')}.png`,
      className: "w-7 h-7 object-contain shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] uppercase font-normal"
    }, e))))), /*#__PURE__*/React.createElement(DropdownPortal, {
      isOpen: dropdownUI.isOpen('part'),
      anchorRect: dropdownUI.anchorRect,
      className: "w-[240px]",
      style: {
        maxHeight: '620px'
      }
    }, parts.map(p => /*#__PURE__*/React.createElement("div", {
      key: p.part,
      className: "p-3 hover:bg-white/5 cursor-pointer flex items-center gap-3 text-white border-b border-white/5 last:border-0",
      onClick: () => handleSelection('part', p.part)
    }, /*#__PURE__*/React.createElement(SmartIcon, {
      src: p.icon ? `images/${p.icon}` : null,
      className: "w-5 h-5 object-contain shrink-0"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] uppercase font-normal"
    }, p.part.replace(/_/g, ' '))))), /*#__PURE__*/React.createElement(DropdownPortal, {
      isOpen: dropdownUI.isOpen('item'),
      anchorRect: dropdownUI.anchorRect,
      className: "w-[1100px] max-w-[95vw]",
      style: {
        maxHeight: '70vh',
        background: 'rgba(0,0,0,0.92)',
        fontFamily: "'Inter', sans-serif"
      }
    }, /*#__PURE__*/React.createElement("style", null, `
                            .armoury-scroll::-webkit-scrollbar { width: 4px; height: 4px; }
                            .armoury-scroll::-webkit-scrollbar-track { background: transparent; }
                            .armoury-scroll::-webkit-scrollbar-thumb { background: rgba(234,179,8,0.25); border-radius: 2px; }
                            .armoury-scroll { scrollbar-width: thin; scrollbar-color: rgba(234,179,8,0.25) transparent; }
                        `), /*#__PURE__*/React.createElement("div", {
      className: "p-3 border-b border-white/10 sticky top-0 z-10 bg-black/80"
    }, /*#__PURE__*/React.createElement("input", {
      type: "text",
      className: "bg-white/5 border border-white/10 w-full p-2.5 text-[13px] rounded text-white outline-none focus:border-[#eab308]/50 font-normal",
      placeholder: "Search Armoury...",
      value: search,
      onChange: e => setSearch(e.target.value),
      onClick: e => e.stopPropagation(),
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    })), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5 p-4"
    }, Object.entries(filteredItems).map(([group, list]) => list.length > 0 && /*#__PURE__*/React.createElement("div", {
      key: group
    }, /*#__PURE__*/React.createElement("h4", {
      className: "text-[13px] text-white uppercase mb-3 pb-2 border-b border-white/10 tracking-wider",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, group), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-[2px]"
    }, list.map(i => /*#__PURE__*/React.createElement("div", {
      key: i.item,
      className: "flex items-center gap-3 px-2 py-2 rounded cursor-pointer transition-all border border-transparent hover:bg-white/[0.06] hover:border-white/10 group",
      onClick: () => handleSelection('item', i.item)
    }, /*#__PURE__*/React.createElement(SmartIcon, {
      src: i.icon ? `../common/icons/${i.icon}` : null,
      className: "w-8 h-8 object-contain shrink-0 transition-transform group-hover:scale-110"
    }), /*#__PURE__*/React.createElement("span", {
      className: "text-[11px] uppercase text-white leading-tight font-normal",
      style: {
        fontFamily: "'Inter', sans-serif"
      }
    }, i.item))))))))), /*#__PURE__*/React.createElement("div", {
      className: "pointer-events-none"
    }, hoveredPartData && (PartTooltip ? /*#__PURE__*/React.createElement(PartTooltip, {
      part: hoveredPartData,
      visible: !!hoveredPartData,
      rect: hoverRect,
      isMobile: isMobile
    }) : /*#__PURE__*/React.createElement(FallbackTooltip, {
      part: hoveredPartData,
      rect: hoverRect
    }))), dataLoading && /*#__PURE__*/React.createElement("div", {
      className: "fixed bottom-24 right-6 z-[5000] pointer-events-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "bg-black/80 border-l-2 border-[#FF5F00] px-3 py-2 text-[#FF5F00] text-[10px] uppercase tracking-widest shadow-lg backdrop-blur-md flex items-center gap-2"
    }, /*#__PURE__*/React.createElement("i", {
      className: "fas fa-satellite-dish fa-spin"
    }), " Syncing...")));
  };

  // Mounts when all required globals are ready.
  // TooltipSystem is intentionally NOT required — the app has a fallback tooltip.
  const mountApp = () => {
    const checkDeps = () => window.THREE && window.SceneEngine && window.TargetPanels && window.DropdownSystem && window.TacticalCore && window.React && window.ReactDOM;
    if (checkDeps()) {
      window.ReactDOM.createRoot(document.getElementById('react-root')).render(/*#__PURE__*/React.createElement(App, null));
    } else {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts++;
        if (checkDeps()) {
          clearInterval(timer);
          window.ReactDOM.createRoot(document.getElementById('react-root')).render(/*#__PURE__*/React.createElement(App, null));
        } else if (attempts > 100) {
          // 10s timeout
          clearInterval(timer);
          console.error('[Simulator] Dependency timeout. Check script load order.');
        }
      }, 100);
    }
  };
  mountApp();
}