import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { PALETTE, KINDS, shapePath } from "./design";

const MM = 72 / 25.4;
const PAGE_W = 210 * MM;
const PAGE_H = 297 * MM;

export const CARD_SIZES = {
  standard: { label: "Padrão · 63 × 88 mm (tamanho de baralho)", w: 63, h: 88 },
  square: { label: "Quadrada · 70 × 70 mm", w: 70, h: 70 },
  mini: { label: "Mini · 45 × 63 mm", w: 45, h: 63 },
};

const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const WHITE = rgb(1, 1, 1);
const INK = rgb(0.13, 0.13, 0.16);
const GRAY = rgb(0.45, 0.45, 0.5);

// Remove caracteres que a fonte padrão do PDF não suporta (ex.: emojis).
function safe(font, s) {
  let out = "";
  for (const ch of String(s ?? "").normalize("NFC")) {
    try { font.encodeText(ch); out += ch; } catch { /* descarta */ }
  }
  return out;
}

function wrap(font, text, size, maxW) {
  const words = text.split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (!cur || font.widthOfTextAtSize(t, size) <= maxW) cur = t;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fit(font, text, maxW, maxH, maxSize, minSize, lh = 1.15) {
  for (let s = maxSize; s >= minSize; s -= 0.5) {
    const lines = wrap(font, text, s, maxW);
    if (lines.length * s * lh <= maxH && lines.every((l) => font.widthOfTextAtSize(l, s) <= maxW)) {
      return { size: s, lines, lh };
    }
  }
  return { size: minSize, lines: wrap(font, text, minSize, maxW), lh };
}

function drawLines(page, font, f, cx, topY, color, align = "center", left = 0) {
  f.lines.forEach((line, i) => {
    const w = font.widthOfTextAtSize(line, f.size);
    const x = align === "center" ? cx - w / 2 : left;
    page.drawText(line, { x, y: topY - f.size * 0.8 - i * f.size * f.lh, size: f.size, font, color });
  });
}

const rr = (w, h, r) =>
  `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;

function roundRect(page, x, top, w, h, r, { fill = WHITE, stroke, sw = 1 } = {}) {
  page.drawSvgPath(rr(w, h, Math.min(r, h / 2, w / 2)), {
    x, y: top, color: fill, ...(stroke ? { borderColor: stroke, borderWidth: sw } : {}),
  });
}

function shape(page, kind, cx, cy, r, color) {
  page.drawSvgPath(shapePath(kind, r), { x: cx, y: cy, color });
}

// ---------- Cartas ----------
function drawFront(page, F, card, group, gi, x, top, w, h) {
  const k = Math.min(w / (63 * MM), h / (88 * MM));
  const color = hex(PALETTE[gi % PALETTE.length]);
  const kind = KINDS[gi % KINDS.length];
  const inset = 3 * MM;
  const fw = w - 2 * inset;

  roundRect(page, x + inset, top - inset, fw, h - 2 * inset, 3.5 * MM, { fill: WHITE, stroke: color, sw: 1.6 });

  const bandH = h * 0.15;
  const bx = x + inset + 1.6 * MM, bw = fw - 3.2 * MM, bt = top - inset - 1.6 * MM;
  roundRect(page, bx, bt, bw, bandH, bandH / 2, { fill: color });
  shape(page, kind, bx + bandH * 0.6, bt - bandH / 2, bandH * 0.26, WHITE);
  const gname = safe(F.bold, group.name.toUpperCase());
  const gf = fit(F.bold, gname, bw - bandH * 1.25, bandH * 0.8, 9 * k + 1, 5, 1.1);
  drawLines(page, F.bold, gf, 0, bt - (bandH - gf.lines.length * gf.size * gf.lh) / 2, WHITE, "left", bx + bandH * 1.05);

  // título + dica centralizados na área livre
  const areaTop = bt - bandH - 3 * MM * k;
  const areaBot = top - h + inset + 11 * MM * k;
  const areaH = areaTop - areaBot;
  const maxW = fw - 6 * MM;
  const tf = fit(F.bold, safe(F.bold, card.title), maxW, areaH * (card.hint ? 0.7 : 0.95), 26 * k, 8);
  const tH = tf.lines.length * tf.size * tf.lh;
  let hf = null, hH = 0;
  if (card.hint) {
    hf = fit(F.ital, safe(F.ital, card.hint), maxW, areaH * 0.28, 10 * k, 6);
    hH = hf.lines.length * hf.size * hf.lh + 2 * MM;
  }
  const blockTop = areaTop - (areaH - (tH + hH)) / 2;
  drawLines(page, F.bold, tf, x + w / 2, blockTop, INK);
  if (hf) drawLines(page, F.ital, hf, x + w / 2, blockTop - tH - 2 * MM, GRAY);

  // pontos (dificuldade)
  const n = card.points || 1;
  const dr = 1.5 * MM * k, gap = 5 * MM * k;
  const cy = top - h + inset + 5.5 * MM * k;
  for (let i = 0; i < n; i++) {
    page.drawCircle({ x: x + w / 2 + (i - (n - 1) / 2) * gap, y: cy, size: dr, color });
  }
}

function drawBack(page, F, gameName, group, gi, x, top, w, h) {
  const k = Math.min(w / (63 * MM), h / (88 * MM));
  const color = hex(PALETTE[gi % PALETTE.length]);
  const kind = KINDS[gi % KINDS.length];
  const inset = 3 * MM;
  roundRect(page, x + inset, top - inset, w - 2 * inset, h - 2 * inset, 3.5 * MM, { fill: color });
  roundRect(page, x + inset + 2 * MM, top - inset - 2 * MM, w - 2 * inset - 4 * MM, h - 2 * inset - 4 * MM, 2.5 * MM,
    { fill: color, stroke: WHITE, sw: 0.9 });
  shape(page, kind, x + w / 2, top - h * 0.42, Math.min(w, h) * 0.2, WHITE);
  const maxW = w - 16 * MM * k;
  const gf = fit(F.bold, safe(F.bold, group.name.toUpperCase()), maxW, 14 * MM * k, 12 * k + 2, 6, 1.1);
  drawLines(page, F.bold, gf, x + w / 2, top - h * 0.42 - Math.min(w, h) * 0.2 - 5 * MM * k, WHITE);
  const nf = fit(F.reg, safe(F.reg, gameName), maxW, 8 * MM, 7 * k + 1, 5, 1.1);
  drawLines(page, F.reg, nf, x + w / 2, top - h + inset + 9 * MM * k, WHITE);
}

function cropMarks(page, x0, y0, cols, rows, w, h) {
  const gap = 1.5 * MM, len = 4 * MM;
  const line = (x1, y1, x2, y2) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.4, color: rgb(0, 0, 0) });
  for (let c = 0; c <= cols; c++) {
    const x = x0 + c * w;
    line(x, y0 + gap, x, y0 + gap + len);
    line(x, y0 - rows * h - gap, x, y0 - rows * h - gap - len);
  }
  for (let r = 0; r <= rows; r++) {
    const y = y0 - r * h;
    line(x0 - gap, y, x0 - gap - len, y);
    line(x0 + cols * w + gap, y, x0 + cols * w + gap + len, y);
  }
}

export function layoutFor(sizeKey) {
  const s = CARD_SIZES[sizeKey] || CARD_SIZES.standard;
  const cols = Math.floor((210 - 18) / s.w);
  const rows = Math.floor((297 - 18) / s.h);
  return { ...s, cols, rows, perPage: cols * rows };
}

// ---------- Instruções ----------
class Writer {
  constructor(pdf, F, accent) {
    this.pdf = pdf; this.F = F; this.accent = accent;
    this.mx = 20 * MM; this.bottom = 22 * MM;
    this.width = PAGE_W - 2 * this.mx;
    this.pages = [];
    this.newPage();
  }
  newPage() {
    this.page = this.pdf.addPage([PAGE_W, PAGE_H]);
    this.pages.push(this.page);
    this.y = PAGE_H - 20 * MM;
  }
  ensure(h) { if (this.y - h < this.bottom) this.newPage(); }
  gap(mm) { this.y -= mm * MM; }
  heading(t) {
    this.ensure(26 * MM);
    this.gap(5);
    this.page.drawText(safe(this.F.bold, t), { x: this.mx, y: this.y - 12, size: 14, font: this.F.bold, color: this.accent });
    this.y -= 14 + 6;
    this.page.drawLine({ start: { x: this.mx, y: this.y }, end: { x: this.mx + 30 * MM, y: this.y }, thickness: 1.5, color: this.accent });
    this.y -= 7;
  }
  text(t, { size = 10.5, indent = 0, font = this.F.reg, color = INK, prefix } = {}) {
    const x = this.mx + indent;
    const lines = wrap(font, safe(font, t), size, this.width - indent);
    lines.forEach((l, i) => {
      this.ensure(size * 1.5);
      if (i === 0 && prefix) this.page.drawText(prefix, { x: x - 14, y: this.y - size, size, font: this.F.bold, color: this.accent });
      this.page.drawText(l, { x, y: this.y - size, size, font, color });
      this.y -= size * 1.45;
    });
    this.y -= 3;
  }
  list(items, numbered) {
    items.forEach((it, i) => this.text(it, { indent: 18, prefix: numbered ? `${i + 1}.` : "•" }));
  }
}

export async function buildPdf(game, sizeKey = "standard") {
  const pdf = await PDFDocument.create();
  const F = {
    reg: await pdf.embedFont(StandardFonts.Helvetica),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    ital: await pdf.embedFont(StandardFonts.HelveticaOblique),
  };
  pdf.setTitle(game.name);
  pdf.setCreator("Jogo Sob Medida");

  const accent = hex(PALETTE[0]);
  const L = layoutFor(sizeKey);
  const cards = game.groups.flatMap((g, gi) => g.cards.map((c) => ({ card: c, group: g, gi })));
  const total = cards.length;
  const sheets = Math.ceil(total / L.perPage);

  // ---- página 1: capa + regras
  const W = new Writer(pdf, F, accent);
  const p = W.page;
  p.drawRectangle({ x: 0, y: PAGE_H - 62 * MM, width: PAGE_W, height: 62 * MM, color: accent });
  const nf = fit(F.bold, safe(F.bold, game.name), W.width, 24 * MM, 34, 16, 1.1);
  drawLines(p, F.bold, nf, 0, PAGE_H - 14 * MM, WHITE, "left", W.mx);
  if (game.tagline) {
    const tf = fit(F.ital, safe(F.ital, game.tagline), W.width, 14 * MM, 12, 8);
    drawLines(p, F.ital, tf, 0, PAGE_H - 14 * MM - nf.lines.length * nf.size * nf.lh - 3 * MM, WHITE, "left", W.mx);
  }
  const info = `${game.players.min}–${game.players.max} jogadores   ·   ~${game.minutes} min   ·   ${game.age}   ·   ${total} cartas`;
  p.drawText(safe(F.bold, info), { x: W.mx, y: PAGE_H - 55 * MM, size: 10.5, font: F.bold, color: WHITE });
  W.y = PAGE_H - 72 * MM;

  if (game.objective) { W.heading("Objetivo"); W.text(game.objective); }
  W.heading("O que você precisa");
  W.list([
    `As ${total} cartas impressas deste PDF (${game.groups.length} grupos).`,
    ...game.extraMaterials,
  ]);
  if (game.setup.length) { W.heading("Preparação"); W.list(game.setup, true); }
  if (game.howToPlay.length) { W.heading("Como jogar"); W.list(game.howToPlay, true); }
  if (game.endGame) { W.heading("Fim de jogo"); W.text(game.endGame); }
  if (game.scoring) { W.heading("Pontuação"); W.text(game.scoring); }
  W.heading("Os grupos de cartas");
  game.groups.forEach((g, gi) => {
    W.ensure(8 * MM);
    shape(W.page, KINDS[gi % KINDS.length], W.mx + 4, W.y - 7, 4.5, hex(PALETTE[gi % PALETTE.length]));
    W.text(`${g.name} (${g.cards.length})${g.description ? " — " + g.description : ""}`, { indent: 18 });
  });
  if (game.variants.length) { W.heading("Variações"); W.list(game.variants); }
  if (game.inspiredBy.length) {
    W.gap(3);
    W.text(`Inspirado na ideia de: ${game.inspiredBy.join(", ")}. Este é um jogo original; nomes e marcas citados pertencem aos seus donos.`, { size: 8.5, font: F.ital, color: GRAY });
  }

  // ---- guia de impressão (página própria)
  W.newPage();
  const firstCardPage = pdf.getPageCount() + 1;
  W.heading("Como imprimir e montar");
  W.list([
    "Imprima em papel A4 em TAMANHO REAL (100%). Nas opções da impressora, escolha “Tamanho real” / “Escala 100%” e NUNCA “Ajustar à página”, senão as cartas mudam de tamanho.",
    `As cartas estão nas páginas ${firstCardPage} a ${firstCardPage + sheets * 2 - 1}. Cada folha tem uma página de FRENTES seguida de uma de VERSOS (${L.perPage} cartas por folha).`,
    "Frente e verso: imprima em modo duplex virando pela borda LONGA. Sem duplex? Imprima as frentes, recoloque a folha na bandeja com cuidado e imprima os versos. Faça um teste em papel comum antes.",
    "Se o verso desalinhar um pouco, sem problema: a borda branca das cartas esconde pequenas diferenças. Se ficar muito torto, use só as frentes e um verso único.",
    "Recorte nas MARCAS PRETAS das margens: ligue as marcas opostas com uma régua. Estilete e régua dão o melhor resultado; tesoura funciona bem.",
    `Dica: papel de 180 g (ou cartolina) dá mais resistência. Para durar mais, coloque as cartas em capinhas (sleeves) com uma carta de baralho comum atrás. Tamanho escolhido: ${L.label}.`,
  ], true);
  W.gap(4);
  const boxH = 30 * MM;
  W.ensure(boxH + 4 * MM);
  W.page.drawRectangle({ x: W.mx, y: W.y - boxH, width: W.width, height: boxH, color: rgb(0.97, 0.94, 0.88), borderColor: accent, borderWidth: 1 });
  const saveY = W.y;
  W.y -= 5 * MM;
  W.page.drawText("USO PESSOAL E NÃO COMERCIAL", { x: W.mx + 5 * MM, y: W.y - 10, size: 10.5, font: F.bold, color: accent });
  W.y -= 18;
  const noteLines = wrap(F.reg, "Este material foi gerado para brincar em casa, na escola ou com amigos. Não pode ser vendido, alugado nem usado para qualquer fim lucrativo.", 9, W.width - 10 * MM);
  noteLines.forEach((l, i) => W.page.drawText(l, { x: W.mx + 5 * MM, y: W.y - 9 - i * 12, size: 9, font: F.reg, color: INK }));
  W.y = saveY - boxH - 4 * MM;

  // ---- folhas de cartas
  const x0 = ((210 - L.cols * L.w) / 2) * MM;
  const topPt = ((297 - L.rows * L.h) / 2) * MM;
  const y0 = PAGE_H - topPt;
  const cw = L.w * MM, ch = L.h * MM;
  const meta = [];
  for (let s = 0; s < sheets; s++) {
    const chunk = cards.slice(s * L.perPage, (s + 1) * L.perPage);
    const front = pdf.addPage([PAGE_W, PAGE_H]);
    const back = pdf.addPage([PAGE_W, PAGE_H]);
    meta.push({ page: front, label: `FOLHA ${s + 1} de ${sheets} · FRENTES` });
    meta.push({ page: back, label: `FOLHA ${s + 1} de ${sheets} · VERSOS — imprimir frente e verso, virando pela borda LONGA` });
    cropMarks(front, x0, y0, L.cols, L.rows, cw, ch);
    cropMarks(back, x0, y0, L.cols, L.rows, cw, ch);
    chunk.forEach((it, i) => {
      const col = i % L.cols, row = Math.floor(i / L.cols);
      drawFront(front, F, it.card, it.group, it.gi, x0 + col * cw, y0 - row * ch, cw, ch);
      const bcol = L.cols - 1 - col; // espelhado para frente e verso alinharem
      drawBack(back, F, game.name, it.group, it.gi, x0 + bcol * cw, y0 - row * ch, cw, ch);
    });
  }

  // ---- rodapé em todas as páginas
  const all = pdf.getPages();
  const labelOf = new Map(meta.map((m) => [m.page, m.label]));
  all.forEach((pg, i) => {
    const foot = `Jogo Sob Medida · uso pessoal, não comercial · pág. ${i + 1}/${all.length}`;
    const fw = F.reg.widthOfTextAtSize(foot, 7);
    pg.drawText(foot, { x: (PAGE_W - fw) / 2, y: 6 * MM, size: 7, font: F.reg, color: GRAY });
    const lab = labelOf.get(pg);
    if (lab) {
      const l = safe(F.bold, lab);
      const lw = F.bold.widthOfTextAtSize(l, 7);
      pg.drawText(l, { x: (PAGE_W - lw) / 2, y: PAGE_H - 7 * MM, size: 7, font: F.bold, color: GRAY });
    }
  });

  return pdf.save();
}
