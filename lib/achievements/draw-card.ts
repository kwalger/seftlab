/**
 * Renders a shareable achievement card (1080×1350, portrait, fits WhatsApp,
 * Instagram and LinkedIn) with the plain Canvas 2D API — no extra library.
 */

export interface AchievementCardData {
  studentName: string;
  university: string;
  labTitleAr: string;
  achievementAr: string;
  /** e.g. "93%" or "8 / 10" */
  scoreLabel: string;
  scoreCaptionAr: string;
  xp: number;
  /** university rank at the time the card was created, if known */
  universityRank?: number | null;
  dateLabel: string;
  verifyId: string;
  verifyUrl: string;
}

export const CARD_W = 1080;
export const CARD_H = 1350;

function fontFamily(): string {
  if (typeof document === 'undefined') return 'sans-serif';
  const f = getComputedStyle(document.body).fontFamily;
  return f || 'sans-serif';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Shrink the font until the text fits `maxWidth`. */
function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, min: number, maxWidth: number, family: string) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > min && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}

/** Wrap text into lines, at most `maxLines` (the last line keeps the remaining words). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${w}` : w;
    if (line && lines.length < maxLines - 1 && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = w;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawAchievementCard(canvas: HTMLCanvasElement, d: AchievementCardData): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // draw with whatever font is available
    }
  }
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const fam = fontFamily();
  const pad = 84;
  const right = CARD_W - pad;

  // background
  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, '#0A1630');
  bg.addColorStop(1, '#122A5C');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // soft accent circles
  ctx.fillStyle = 'rgba(47,107,255,0.22)';
  ctx.beginPath();
  ctx.arc(CARD_W - 40, 120, 260, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(16,185,129,0.12)';
  ctx.beginPath();
  ctx.arc(80, CARD_H - 120, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.direction = 'rtl';
  ctx.textBaseline = 'alphabetic';

  // brand
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 44px ${fam}`;
  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillText('SEFT Lab', right, pad + 40);
  ctx.fillStyle = '#8FB0FF';
  ctx.font = `500 24px ${fam}`;
  ctx.fillText('seftlab.com', right, pad + 78);
  ctx.direction = 'rtl';

  // badge "إنجاز موثّق"
  ctx.font = `700 26px ${fam}`;
  const badge = 'إنجاز عملي موثّق';
  const bw = ctx.measureText(badge).width + 56;
  roundRect(ctx, pad, pad + 6, bw, 56, 28);
  ctx.fillStyle = 'rgba(16,185,129,0.18)';
  ctx.fill();
  ctx.fillStyle = '#6EE7B7';
  ctx.textAlign = 'center';
  ctx.fillText(badge, pad + bw / 2, pad + 44);

  // lab title
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8FB0FF';
  ctx.font = `700 34px ${fam}`;
  ctx.fillText(d.labTitleAr, right, 300);

  // achievement (wrapped)
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 60px ${fam}`;
  const lines = wrap(ctx, d.achievementAr, CARD_W - pad * 2, 3);
  lines.forEach((l, i) => ctx.fillText(l, right, 390 + i * 78));
  // name block sits right above the stats, the stats right above the footer
  let y = Math.max(390 + (lines.length - 1) * 78 + 110, CARD_H - pad - 10 - 166 - 190 - 128);

  // student name + university
  ctx.fillStyle = '#FFFFFF';
  fitText(ctx, d.studentName, 800, 64, 36, CARD_W - pad * 2, fam);
  ctx.fillText(d.studentName, right, y);
  y += 58;
  ctx.fillStyle = '#CBD5E1';
  fitText(ctx, d.university, 500, 36, 24, CARD_W - pad * 2, fam);
  ctx.fillText(d.university, right, y);
  y += 70;

  // stat tiles
  const tiles: { value: string; label: string; accent: string }[] = [
    { value: d.scoreLabel, label: d.scoreCaptionAr, accent: '#FFFFFF' },
    { value: `+${d.xp}`, label: 'نقطة خبرة XP', accent: '#8FB0FF' },
  ];
  if (d.universityRank) tiles.push({ value: `#${d.universityRank}`, label: 'ترتيب جامعتك', accent: '#6EE7B7' });
  const gap = 24;
  const tw = (CARD_W - pad * 2 - gap * (tiles.length - 1)) / tiles.length;
  const th = 190;
  // anchor the stats just above the footer so the card is balanced
  y = Math.max(y, CARD_H - pad - 10 - 110 - 56 - th);
  tiles.forEach((t, i) => {
    const x = right - tw - i * (tw + gap);
    roundRect(ctx, x, y, tw, th, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.direction = 'ltr';
    ctx.fillStyle = t.accent;
    fitText(ctx, t.value, 800, 72, 40, tw - 32, fam);
    ctx.fillText(t.value, x + tw / 2, y + 102);
    ctx.direction = 'rtl';
    ctx.fillStyle = '#94A3B8';
    fitText(ctx, t.label, 600, 26, 18, tw - 24, fam);
    ctx.fillText(t.label, x + tw / 2, y + 150);
  });

  // footer: verification
  const fy = CARD_H - pad - 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, fy - 110);
  ctx.lineTo(right, fy - 110);
  ctx.stroke();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 26px ${fam}`;
  ctx.fillText(`تاريخ الإنجاز: ${d.dateLabel}`, right, fy - 56);
  ctx.fillText('تحقّق من البروفايل:', right, fy);

  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 26px ${fam}`;
  ctx.fillText(d.verifyId, pad, fy - 56);
  ctx.fillStyle = '#8FB0FF';
  fitText(ctx, d.verifyUrl, 500, 26, 16, CARD_W / 2 - pad, fam);
  ctx.fillText(d.verifyUrl, pad, fy);
  ctx.direction = 'rtl';
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}
