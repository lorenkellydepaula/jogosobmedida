// Paleta e formas compartilhadas entre a prévia (HTML) e o PDF.
export const PALETTE = [
  "#D1495B", "#00798C", "#C77D0A", "#3E8E41",
  "#6A4C93", "#1D6FA5", "#D35D9E", "#B5532B",
];
export const KINDS = ["circle", "square", "triangle", "diamond", "star", "hexagon", "cross", "pentagon"];

export function polyFor(kind, r) {
  const reg = (n, rot = -90, rad = r) =>
    Array.from({ length: n }, (_, i) => {
      const a = ((rot + (360 / n) * i) * Math.PI) / 180;
      return [rad * Math.cos(a), rad * Math.sin(a)];
    });
  switch (kind) {
    case "circle": return null;
    case "square": return [[-r * .85, -r * .85], [r * .85, -r * .85], [r * .85, r * .85], [-r * .85, r * .85]];
    case "triangle": return [[0, -r], [r * .95, r * .75], [-r * .95, r * .75]];
    case "diamond": return [[0, -r], [r * .8, 0], [0, r], [-r * .8, 0]];
    case "hexagon": return reg(6);
    case "pentagon": return reg(5);
    case "star": {
      const pts = [];
      for (let i = 0; i < 10; i++) {
        const a = ((-90 + 36 * i) * Math.PI) / 180;
        const rad = i % 2 ? r * 0.45 : r;
        pts.push([rad * Math.cos(a), rad * Math.sin(a)]);
      }
      return pts;
    }
    case "cross": {
      const t = r * 0.35;
      return [[-t, -r], [t, -r], [t, -t], [r, -t], [r, t], [t, t], [t, r], [-t, r], [-t, t], [-r, t], [-r, -t], [-t, -t]];
    }
    default: return null;
  }
}

// Caminho SVG centrado em (0,0), eixo y para baixo.
export function shapePath(kind, r) {
  const p = polyFor(kind, r);
  if (!p) return `M ${-r} 0 A ${r} ${r} 0 1 0 ${r} 0 A ${r} ${r} 0 1 0 ${-r} 0 Z`;
  return "M " + p.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join(" L ") + " Z";
}
