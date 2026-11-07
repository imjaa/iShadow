import type { CueWord } from "@shadowspeak/shared";
import { colors } from "@shadowspeak/ui-tokens";

export type DuetLayout = "split" | "pip";

export const OUT_W = 1080;
export const OUT_H = 1920;
export const OUT_FPS = 30;

export interface Source {
  el: CanvasImageSource;
  width: number;
  height: number;
}

export interface FrameInput {
  layout: DuetLayout;
  scene: Source | null;
  camera: Source | null;
  mirrorCamera: boolean;
  /** The active line, or null in gaps between lines. */
  line: { text: string; words?: CueWord[] } | null;
  t: number;
}

const SUB_FONT = `600 58px "Inter Variable", Inter, system-ui, sans-serif`;
const SUB_LINE_H = 74;
const MARK_FONT = `44px "Bebas Neue", Oswald, Impact, sans-serif`;

/** Get a playable source from a <video>/<img>, or null if it has no frame yet. */
export function sourceFrom(el: HTMLVideoElement | HTMLImageElement | null | undefined): Source | null {
  if (!el) return null;
  if (el instanceof HTMLVideoElement) {
    return el.readyState >= 2 && el.videoWidth > 0 ? { el, width: el.videoWidth, height: el.videoHeight } : null;
  }
  return el.complete && el.naturalWidth > 0 ? { el, width: el.naturalWidth, height: el.naturalHeight } : null;
}

/** Draw `src` to fill the box (like object-fit: cover), optionally mirrored. */
function drawCover(ctx: CanvasRenderingContext2D, src: Source, x: number, y: number, w: number, h: number, mirror = false) {
  const scale = Math.max(w / src.width, h / src.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (src.width - sw) / 2;
  const sy = (src.height - sh) / 2;
  ctx.save();
  if (mirror) {
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(src.el, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    ctx.drawImage(src.el, sx, sy, sw, sh, x, y, w, h);
  }
  ctx.restore();
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}

function drawPlaceholder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: string) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, colors.iron);
  g.addColorStop(1, colors.void);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = colors.steel[500];
  ctx.font = `500 40px "Inter Variable", Inter, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2);
}

interface LaidWord {
  text: string;
  x: number;
  width: number;
  line: number;
  timing?: CueWord;
}

/** Greedy word wrap. Returns positioned words relative to a centered block. */
function layoutWords(ctx: CanvasRenderingContext2D, line: NonNullable<FrameInput["line"]>, maxWidth: number) {
  const tokens = line.words?.length ? line.words.map((w) => ({ text: w.text, timing: w })) : line.text.split(/\s+/).map((text) => ({ text, timing: undefined }));
  const space = ctx.measureText(" ").width;
  const lines: { words: LaidWord[]; width: number }[] = [{ words: [], width: 0 }];
  for (const tok of tokens) {
    const width = ctx.measureText(tok.text).width;
    let cur = lines[lines.length - 1]!;
    const needed = cur.words.length ? cur.width + space + width : width;
    if (needed > maxWidth && cur.words.length) {
      cur = { words: [], width: 0 };
      lines.push(cur);
    }
    const x = cur.words.length ? cur.width + space : 0;
    cur.words.push({ text: tok.text, x, width, line: lines.length - 1, timing: tok.timing });
    cur.width = x + width;
  }
  return lines;
}

/** Burn the subtitle line, karaoke-colored, centered on `cy`. */
function drawSubtitle(ctx: CanvasRenderingContext2D, line: NonNullable<FrameInput["line"]>, t: number, cy: number) {
  ctx.font = SUB_FONT;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const lines = layoutWords(ctx, line, OUT_W - 160).slice(0, 3);
  const blockW = Math.max(...lines.map((l) => l.width));
  const blockH = lines.length * SUB_LINE_H;
  const padX = 44;
  const padY = 26;

  ctx.save();
  ctx.fillStyle = "rgba(5, 6, 8, 0.72)";
  roundRectPath(ctx, (OUT_W - blockW) / 2 - padX, cy - blockH / 2 - padY, blockW + padX * 2, blockH + padY * 2, 32);
  ctx.fill();
  ctx.restore();

  lines.forEach((l, li) => {
    const x0 = (OUT_W - l.width) / 2;
    const y = cy - blockH / 2 + SUB_LINE_H * (li + 0.5);
    for (const w of l.words) {
      const tm = w.timing;
      const isActive = tm && t >= tm.start && t < tm.end;
      const isPast = !tm || t >= tm.end;
      ctx.save();
      if (isActive) {
        ctx.fillStyle = colors.ember[500];
        ctx.shadowColor = "rgba(255, 138, 31, 0.65)";
        ctx.shadowBlur = 24;
      } else {
        ctx.fillStyle = isPast ? colors.steel[50] : "rgba(199, 207, 216, 0.55)";
      }
      ctx.fillText(w.text, x0 + w.x, y);
      ctx.restore();
    }
  });
}

function drawWatermark(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.font = MARK_FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(242, 245, 248, 0.7)";
  ctx.shadowColor = "rgba(0,0,0,.6)";
  ctx.shadowBlur = 12;
  ctx.fillText("SHADOW", x, y);
  const w = ctx.measureText("SHADOW").width;
  ctx.fillStyle = colors.ember[500];
  ctx.fillText("SPEAK", x + w + 4, y);
  ctx.restore();
}

/** Render one 1080×1920 frame of the duet. */
export function drawFrame(ctx: CanvasRenderingContext2D, f: FrameInput) {
  ctx.fillStyle = colors.void;
  ctx.fillRect(0, 0, OUT_W, OUT_H);

  if (f.layout === "split") {
    const half = OUT_H / 2;
    if (f.scene) drawCover(ctx, f.scene, 0, 0, OUT_W, half);
    else drawPlaceholder(ctx, 0, 0, OUT_W, half, "Loading scene…");
    if (f.camera) drawCover(ctx, f.camera, 0, half, OUT_W, half, f.mirrorCamera);
    else drawPlaceholder(ctx, 0, half, OUT_W, half, "Camera off");

    // seam
    const g = ctx.createLinearGradient(0, 0, OUT_W, 0);
    g.addColorStop(0, "rgba(255,138,31,0)");
    g.addColorStop(0.5, "rgba(255,138,31,0.8)");
    g.addColorStop(1, "rgba(255,138,31,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, half - 1.5, OUT_W, 3);

    drawWatermark(ctx, 48, 48);
    if (f.line) drawSubtitle(ctx, f.line, f.t, half);
  } else {
    if (f.scene) drawCover(ctx, f.scene, 0, 0, OUT_W, OUT_H);
    else drawPlaceholder(ctx, 0, 0, OUT_W, OUT_H, "Loading scene…");

    // bottom vignette for subtitle legibility
    const v = ctx.createLinearGradient(0, OUT_H * 0.55, 0, OUT_H);
    v.addColorStop(0, "rgba(5,6,8,0)");
    v.addColorStop(1, "rgba(5,6,8,0.85)");
    ctx.fillStyle = v;
    ctx.fillRect(0, OUT_H * 0.55, OUT_W, OUT_H * 0.45);

    // camera bubble, top-right
    const w = 380;
    const h = 676;
    const x = OUT_W - w - 48;
    const y = 140;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.7)";
    ctx.shadowBlur = 40;
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.fillStyle = colors.night;
    ctx.fill();
    ctx.restore();
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.clip();
    if (f.camera) drawCover(ctx, f.camera, x, y, w, h, f.mirrorCamera);
    else drawPlaceholder(ctx, x, y, w, h, "Camera off");
    ctx.restore();
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 36);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255,138,31,0.7)";
    ctx.stroke();
    ctx.restore();

    drawWatermark(ctx, 48, 56);
    if (f.line) drawSubtitle(ctx, f.line, f.t, OUT_H - 340);
  }
}
