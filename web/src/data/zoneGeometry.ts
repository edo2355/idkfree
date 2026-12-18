// zoneGeometry.ts — paths parametrizados por forma del contenedor.
// t = fracción de tamaño desde el centro (0 = centro, 1 = borde del contenedor).
// ringPath(shape, t0, t1) devuelve un anillo cuya silueta SIGUE la forma del contenedor.

export function shapePath(shape: string, cx: number, cy: number, w: number, h: number, t: number): string {
  const sw = w * t;
  const sh = h * t;
  const x = cx - sw / 2;
  const y = cy - sh / 2;

  switch (shape) {
    case 'rectangular':
    case 'custom':
      return `M ${x},${y} H ${x + sw} V ${y + sh} H ${x} Z`;

    case 'octagonal': {
      const c = Math.min(sw, sh) * 0.15;
      return `M ${x + c},${y} H ${x + sw - c} L ${x + sw},${y + c} V ${y + sh - c} L ${x + sw - c},${y + sh} H ${x + c} L ${x},${y + sh - c} V ${y + c} Z`;
    }

    case 'capsule': {
      // rect con puntas semicirculares (radio = min(w,h)/2)
      const r = Math.min(sw, sh) / 2;
      return `M ${x + r},${y} H ${x + sw - r} A ${r},${r} 0 0,1 ${x + sw - r},${y + sh} H ${x + r} A ${r},${r} 0 0,1 ${x + r},${y} Z`;
    }

    case 'circular_bowl':
    case 'horseshoe': {
      const rx = sw / 2;
      const ry = sh / 2;
      return `M ${cx - rx},${cy} A ${rx},${ry} 0 1,0 ${cx + rx},${cy} A ${rx},${ry} 0 1,0 ${cx - rx},${cy} Z`;
    }

    default:
      return `M ${x},${y} H ${x + sw} V ${y + sh} H ${x} Z`;
  }
}

// Anillo entre fracción t0 y t1 (usar fill-rule="evenodd")
export function ringPath(shape: string, cx: number, cy: number, w: number, h: number, t0: number, t1: number): string {
  return `${shapePath(shape, cx, cy, w, h, t1)} ${shapePath(shape, cx, cy, w, h, t0)}`;
}

// Contenedor outline completo (t=1)
export function containerOutline(shape: string, cx: number, cy: number, w: number, h: number): string {
  return shapePath(shape, cx, cy, w, h, 1);
}

// Rectángulo como path (para clipPath/mask)
export function rectPath(x: number, y: number, w: number, h: number): string {
  return `M ${x},${y} H ${x + w} V ${y + h} H ${x} Z`;
}

// Fracción interior: dónde empieza el área de asientos (justo fuera del stage)
export function innerFraction(
  containerW_m: number, containerH_m: number,
  stageW_m: number, stageD_m: number
): number {
  const fx = stageW_m / Math.max(containerW_m, 1);
  const fy = stageD_m / Math.max(containerH_m, 1);
  return Math.min(0.85, Math.max(fx, fy) * 1.15);
}

// Etiqueta: punto medio angular de un anillo/wedge
export function labelMid(cx: number, cy: number, rMid: number, midAngleRad: number): { x: number; y: number } {
  return { x: cx + Math.cos(midAngleRad) * rMid, y: cy + Math.sin(midAngleRad) * rMid };
}

// Wedge path (sector radial) con clip de contenedor (se dibuja más grande, el clip recorta)
export function wedgePath(
  cx: number, cy: number,
  rIn: number, rOut: number,
  startDeg: number, endDeg: number
): string {
  const s = (startDeg * Math.PI) / 180;
  const e = (endDeg * Math.PI) / 180;
  const x1 = cx + Math.cos(s) * rIn, y1 = cy + Math.sin(s) * rIn;
  const x2 = cx + Math.cos(s) * rOut, y2 = cy + Math.sin(s) * rOut;
  const x3 = cx + Math.cos(e) * rOut, y3 = cy + Math.sin(e) * rOut;
  const x4 = cx + Math.cos(e) * rIn, y4 = cy + Math.sin(e) * rIn;
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1},${y1} L ${x2},${y2} A ${rOut},${rOut} 0 ${large},1 ${x3},${y3} L ${x4},${y4} A ${rIn},${rIn} 0 ${large},0 ${x1},${y1} Z`;
}
