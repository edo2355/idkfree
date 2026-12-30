import type { Layout, Element, Level, Sector, Focus, Shell } from 'venuekit';
import type { WizardData } from './venuePresets';
import { innerFraction, containerOutline } from './zoneGeometry';

const UNITS_PER_METER = 100;

function curveForPattern(pattern?: string): number {
  if (!pattern || pattern === 'straight') return 0;
  if (pattern === 'radial_sectors') return 15;
  if (pattern === 'arcs') return 45;
  if (pattern === 'fan_with_center') return 55;
  if (pattern === 'fan') return 60;
  if (pattern === 'bowl_360') return 75;
  return 0;
}

function labelRule(start: string, direction: 'ltr' | 'rtl' = 'ltr'): any {
  const isNumeric = /^\d+$/.test(start);
  return isNumeric
    ? { kind: 'numbers', start, direction }
    : { kind: 'letters', start, direction };
}

function buildShell(shape: string | undefined, W: number, H: number, stageDims: { w: number; d: number; h: number }): Shell {
  const stage = { width: stageDims.w, depth: stageDims.d, height: stageDims.h };
  if (shape === 'rectangular') {
    return {
      kind: 'rect',
      x: W / 2, y: H / 2,
      width: W * 0.9, depth: H * 0.9,
      ceiling: 15, rotation: 0,
      stage,
    } as Shell;
  }
  const radius = Math.min(W, H) * 0.4;
  return {
    kind: 'horseshoe',
    x: W / 2, y: H * 0.55,
    radius, straight: radius * 0.5,
    ceiling: 15, rotation: 0,
    stage,
  } as Shell;
}

export function wizardToLayout(data: WizardData, eventName: string = 'Mi recinto'): Layout {
  const dims = data.container_dimensions || { width_m: 25, height_m: 20 };
  const W = dims.width_m * UNITS_PER_METER;
  const H = dims.height_m * UNITS_PER_METER;
  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const stageConfig = data.stage_config || {};

  const stageW = (stageConfig.width_m || 15) * UNITS_PER_METER;
  const stageD = (stageConfig.depth_m || 10) * UNITS_PER_METER;
  const stageH = stageConfig.height_m || 8;

  // Levels
  const uniqueLevels = [...new Set(zones.map((z) => z.level))].sort((a, b) => a - b);
  const levelList: Level[] = (uniqueLevels.length > 0 ? uniqueLevels : [1]).map((n, i) => ({
    id: 'level_' + n,
    name: n === 1 ? 'Platea' : n === 2 ? 'Balcón' : `Nivel ${n}`,
    elevation: i * 3,
    order: i,
  }));

  // Focus (stage point)
  const focusY = stageConfig.position === 'center' ? H * 0.5
    : stageConfig.position === 'back' ? H * 0.9
    : stageConfig.position === 'thrust' ? H * 0.15
    : H * 0.1;

  const focus: Focus = {
    levelId: levelList[0].id,
    x: W / 2,
    y: focusY,
    height: stageH,
  };

  const shell = buildShell(data.container_shape, W, H, { w: stageW, d: stageD, h: stageH });

  const sectors: Sector[] = [];
  const elements: Element[] = [];

  // Zone grid placement
  const cols = Math.min(3, Math.max(1, zones.length));
  const rowsCount = Math.ceil(zones.length / cols);
  const contentTop = H * 0.25;
  const contentH = H * 0.7;
  const cellW = W / cols;
  const cellH = contentH / Math.max(1, rowsCount);
    // Contorno del recinto como zona-anillo (VenueDesigner no pinta shell)
    


  const __zonesByLevel = new Map<number, any[]>();
for (const zz of zones) {
  const lv = zz.level || 1;
  if (!__zonesByLevel.has(lv)) __zonesByLevel.set(lv, []);
  __zonesByLevel.get(lv)!.push(zz);
}
const __sortedLevels = Array.from(__zonesByLevel.keys()).sort((a, b) => a - b);
const __domPat = curves.find((cc: any) => cc.pattern)?.pattern || 'straight';
const __isRadialP = __domPat === 'radial_sectors';
const __isRingP = __domPat === 'arcs' || __domPat === 'bowl_360' || __domPat === 'fan' || __domPat === 'fan_with_center';
const __isFullRingP = __domPat === 'bowl_360' || __isRadialP || (__domPat === 'fan_with_center' && stageConfig.position === 'center');
const __arcSpan = __isFullRingP ? Math.PI * 2 : Math.PI * 1.25;
const __centerAngle = __isFullRingP ? -Math.PI / 2 : Math.PI / 2;

    zones.forEach((zone, i) => {
    let px: number;
    let py: number;
    let rot = 0;
    const _domPattern = curves.find((c: any) => c.pattern)?.pattern || 'straight';
    const _isRadial = _domPattern === 'radial_sectors';
    const _isRing = _domPattern === 'arcs' || _domPattern === 'bowl_360' || _domPattern === 'fan' || _domPattern === 'fan_with_center';
    if ((__isRingP || __isRadialP) && zones.length >= 1) {
      const _lvlNum = zone.level || 1;
      const _grp = __zonesByLevel.get(_lvlNum) || [];
      const _idxInLevel = Math.max(0, _grp.indexOf(zone));
      const _cntInLevel = Math.max(1, _grp.length);
      const _lvlIdx = Math.max(0, __sortedLevels.indexOf(_lvlNum));
      const _perGap = _cntInLevel > 1 ? __arcSpan * 0.08 : 0;
      const _perSize = (__arcSpan - _perGap * (_cntInLevel - 1)) / _cntInLevel;
      const _angle = __centerAngle - __arcSpan / 2 + _perSize / 2 + _idxInLevel * (_perSize + _perGap);
      const _innerT = innerFraction(W, H, stageW, stageD);
      const _basePct = _innerT + (1 - _innerT) * 0.14;
      const _stepPct = (1 - _innerT) * 0.20;
      const _rFactor = _basePct + _lvlIdx * _stepPct;
      const _rx = _rFactor * W;
      const _ry = _rFactor * H;
      px = W / 2 + Math.cos(_angle) * _rx;
      py = H / 2 + Math.sin(_angle) * _ry;
      rot = (_angle * 180 / Math.PI) + 90;
    } else {
      const col = i % cols;
      const row = Math.floor(i / cols);
      px = col * cellW + cellW / 2;
      py = contentTop + row * cellH + cellH / 2;
    }
    const lvl = levelList.find((l) => l.id === 'level_' + zone.level) || levelList[0];

    const isStanding = zone.seating_type === 'standing';
    const isTable = zone.seating_type === 'table_whole' || zone.seating_type === 'table_per_place';
    const placeType = isStanding ? null : { ref: zone.id, name: zone.name };

    if (!isStanding) {
      sectors.push({
        ref: zone.id,
        name: zone.name,
        accepts: zone.seating_type === 'table_whole' ? 'tableWhole'
          : zone.seating_type === 'table_per_place' ? 'tablePerPlace'
          : 'seats',
        color: zone.color,
      } as Sector);
    }

    const curveConf = curves.find((c) => c.zone_id === zone.id);
    const rowConf = rows.find((r) => r.zone_id === zone.id);

    if (isStanding) {
      elements.push({
        id: 'el_' + zone.id.slice(0, 12),
        type: 'zone',
        levelId: lvl.id,
        transform: { x: px, y: py, rotation: rot },
        width: cellW * 0.8,
        height: cellH * 0.8,
        curve: 0,
        placeType: { ref: zone.id, name: zone.name } as any,
      } as Element);
    } else if (isTable) {
      const nRows = rowConf?.row_count || 3;
      const nCols = rowConf?.seats_per_row || 5;
      const isWhole = zone.seating_type === 'table_whole';
      const placesPer = isWhole ? 8 : 6;
      const spacing = 150;
      const gridW = nCols * spacing;
      const gridH = nRows * spacing;
      const fitScale = Math.min(1, (cellW * 0.8) / gridW, (cellH * 0.8) / gridH);
      const useS = spacing * Math.max(0.3, fitScale);

      for (let tr = 0; tr < nRows; tr++) {
        for (let tc = 0; tc < nCols; tc++) {
          elements.push({
            id: `el_${zone.id.slice(0, 8)}_t${tr}_${tc}`,
            type: 'table',
            levelId: lvl.id,
            transform: {
              x: px - (nCols - 1) * useS / 2 + tc * useS,
              y: py - (nRows - 1) * useS / 2 + tr * useS,
              rotation: rot,
            },
            shape: 'round',
            places: placesPer,
            label: `T${tr * nCols + tc + 1}`,
            mode: isWhole ? 'whole' : 'perPlace',
            scale: 1,
            placeType,
          } as Element);
        }
      }
    } else {
      const seatCols = rowConf?.seats_per_row || 20;
      const seatRows = rowConf?.row_count || 10;
      const spX = rowConf?.spacing?.x || 55;
      const spY = rowConf?.spacing?.y || 80;
      const blockW = seatCols * spX;
      const blockH = seatRows * spY;
      const fitScale = Math.min(2, (cellW * 0.95) / Math.max(blockW, 1), (cellH * 0.95) / Math.max(blockH, 1));
      const _scaleMod = (__isRingP || __isRadialP) ? 0.65 : 1;
      const scale = Math.max(0.2, Math.min(2, fitScale * _scaleMod));
      const dir = rowConf?.direction || 'ltr';
      const startLabel = rowConf?.start_label || 'A';

      elements.push({
        id: 'el_' + zone.id.slice(0, 12),
        type: 'seatBlock',
        levelId: lvl.id,
        transform: { x: px, y: py, rotation: rot },
        rows: seatRows,
        cols: seatCols,
        rowLabels: labelRule(startLabel, dir),
        seatLabels: labelRule('1', dir),
        spacing: { x: spX, y: spY },
        curve: curveForPattern(curveConf?.pattern),
        scale,
        removed: [],
        placeType,
      } as Element);
    }
  });

  // Exits as landmarks
  const __LM_SIZE: Record<string, { w: number; h: number }> = {
      stage: { w: 220, h: 120 },
      main: { w: 100, h: 100 },
      emergency: { w: 100, h: 100 },
      vip: { w: 90, h: 90 },
      accessible: { w: 110, h: 110 },
      door: { w: 100, h: 100 },
      bar: { w: 180, h: 90 },
      bathroom: { w: 100, h: 100 },
      dj: { w: 140, h: 100 },
      screen: { w: 180, h: 70 },
      default: { w: 90, h: 90 },
    };
    (data.exits || []).forEach((ex, i) => {
      const sz = __LM_SIZE[ex.type] || __LM_SIZE.default;
      elements.push({
        id: `landmark_exit_${i}_${ex.type}`,
        type: 'landmark',
        levelId: levelList[0].id,
        transform: {
          x: W * (ex.x_pct / 100),
          y: H * (ex.y_pct / 100),
          rotation: 0,
        },
        kind: ex.type === 'stage' ? 'stage' : 'door',
        name: ex.label || `Salida ${i + 1}`,
        width: sz.w,
        height: sz.h,
      } as Element);
    });
  // Stage removable seats
  (data.stage_seats || []).forEach((s, i) => {
    const nearStageY = focusY + stageD / 2 + 150 + i * 200;
    if (s.type === 'standing') {
      elements.push({
        id: `el_stage_stand_${i}`,
        type: 'zone',
        levelId: levelList[0].id,
        transform: { x: W / 2, y: nearStageY, rotation: 0 },
        width: s.seats_per_row * 50,
        height: s.rows * 60,
        curve: 0,
        placeType: null,
      } as Element);
    } else if (s.type === 'vip_tables') {
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.seats_per_row; c++) {
          elements.push({
            id: `el_stage_vip_${i}_${r}_${c}`,
            type: 'table',
            levelId: levelList[0].id,
            transform: {
              x: W / 2 - (s.seats_per_row - 1) * 80 + c * 160,
              y: nearStageY + r * 160,
              rotation: 0,
            },
            shape: 'round',
            places: 6,
            label: `VIP${r * s.seats_per_row + c + 1}`,
            mode: 'whole',
            scale: 1,
            placeType: null,
          } as Element);
        }
      }
    } else {
      elements.push({
        id: `el_stage_block_${i}`,
        type: 'seatBlock',
        levelId: levelList[0].id,
        transform: { x: W / 2, y: nearStageY, rotation: 0 },
        rows: s.rows,
        cols: s.seats_per_row,
        rowLabels: labelRule('A', 'ltr'),
        seatLabels: labelRule('1', 'ltr'),
        spacing: { x: 55, y: 80 },
        curve: 0,
        scale: 1,
        removed: [],
        placeType: null,
      } as Element);
    }
  });

  return {
    meta: {
      id: 'layout_' + Math.random().toString(36).slice(2, 10),
      name: eventName || 'Mi recinto',
      version: 3 as const,
      width: W,
      height: H,
      background: null,
      unitsPerMeter: UNITS_PER_METER,
    },
    levels: levelList,
    elements,
    sectors: sectors.length > 0 ? sectors : undefined,
    focus,
    shell,
  } as Layout;
}


export function containerSvgDataUrl(shape: string, W: number, H: number): string {
  const cx = W / 2, cy = H / 2;
  const path = containerOutline(shape, cx, cy, W * 0.92, H * 0.92);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<path d="${path}" fill="rgba(59,130,246,0.06)" stroke="#3b82f6" stroke-width="3" stroke-dasharray="8 6"/>` +
    `</svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
