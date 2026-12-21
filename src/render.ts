import { FORMATS } from "./formats";
import {
  px,
  type FormatSpec,
  type PanelDef,
  type PlacedImage,
  type SlipcoverState,
} from "./types";

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

const luminance = (hex: string) => {
  const m = hex.replace("#", "");
  const r = parseInt(m.slice(0, 2), 16) / 255;
  const g = parseInt(m.slice(2, 4), 16) / 255;
  const b = parseInt(m.slice(4, 6), 16) / 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

const drawGrid = (
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  bgColor: string,
) => {
  const isLight = luminance(bgColor) > 0.5;
  const lineColor = isLight ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.06)";
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = lineColor;
  const step = px(0.125);
  ctx.beginPath();
  for (let x = step; x < W; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
  }
  for (let y = step; y < H; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
  }
  ctx.stroke();
  ctx.restore();
};

const coverFitSize = (
  img: HTMLImageElement,
  panelW: number,
  panelH: number,
) => {
  const imgAR = img.width / img.height;
  const panelAR = panelW / panelH;
  if (imgAR > panelAR) {
    return { w: panelH * imgAR, h: panelH };
  }
  return { w: panelW, h: panelW / imgAR };
};

const drawTransformedImage = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  drawW: number,
  drawH: number,
  transform: { x: number; y: number; scale: number },
) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.translate(transform.x, transform.y);
  ctx.scale(transform.scale, transform.scale);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
};

const drawPanelImage = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  transform: PlacedImage,
) => {
  if (w <= 0 || h <= 0) return;
  const { w: dW, h: dH } = coverFitSize(img, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  drawTransformedImage(ctx, img, x + w / 2, y + h / 2, dW, dH, transform);
  ctx.restore();
};

const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] => {
  const out: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.split(/\s+/).filter(Boolean);
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        out.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    out.push(current);
  }
  return out;
};

const panelByKey = (spec: FormatSpec, key: string): PanelDef | undefined =>
  spec.panels.find((p) => p.key === key);

const panelRect = (spec: FormatSpec, panel: PanelDef) => ({
  x: px(spec.bleed + panel.x),
  y: px(spec.bleed + panel.y),
  w: px(panel.w),
  h: px(panel.h),
});

type Rect = { x: number; y: number; w: number; h: number };

const drawTextLines = (
  ctx: CanvasRenderingContext2D,
  text: string,
  rect: Rect,
  opts: {
    font: string;
    color: string;
    align?: "left" | "center" | "right";
    baseline?: "top" | "middle" | "alphabetic" | "bottom";
    lineHeight?: number;
    paddingIn?: number;
    shadow?: boolean;
  },
) => {
  if (!text) return;
  const padding = opts.paddingIn ? px(opts.paddingIn) : 0;
  ctx.font = opts.font;
  ctx.fillStyle = opts.color;
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = opts.baseline ?? "alphabetic";
  if (opts.shadow) {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = px(0.04);
    ctx.shadowOffsetY = px(0.02);
  }
  const lh = opts.lineHeight ?? 1.15;
  const sizeMatch = opts.font.match(/(\d+)px/);
  const sizePx = sizeMatch ? Number(sizeMatch[1]) : 16;
  const lineH = sizePx * lh;
  const lines = wrapText(ctx, text, rect.w - padding * 2);
  const totalH = lineH * lines.length;
  const startX =
    opts.align === "center"
      ? rect.x + rect.w / 2
      : opts.align === "right"
        ? rect.x + rect.w - padding
        : rect.x + padding;
  let startY = rect.y + padding + sizePx;
  if (opts.baseline === "middle") {
    startY = rect.y + rect.h / 2 - totalH / 2 + sizePx / 2;
  } else if (opts.baseline === "bottom" || opts.baseline === "alphabetic") {
    startY = rect.y + rect.h - padding - (lines.length - 1) * lineH;
  }
  for (const line of lines) {
    ctx.fillText(line, startX, startY);
    startY += lineH;
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
};

const drawRotatedSpine = (
  ctx: CanvasRenderingContext2D,
  text: string,
  rect: Rect,
  opts: { font: string; color: string },
) => {
  if (!text) return;
  ctx.save();
  ctx.translate(rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.font = opts.font;
  ctx.fillStyle = opts.color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 0);
  ctx.restore();
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
};

const withOffset = (
  ctx: CanvasRenderingContext2D,
  state: SlipcoverState,
  key: string,
  fn: () => void,
) => {
  const o = state.textOffsets[key];
  if (o && (o.x !== 0 || o.y !== 0)) {
    ctx.save();
    ctx.translate(px(o.x), px(o.y));
    fn();
    ctx.restore();
  } else {
    fn();
  }
};

const renderText = (
  ctx: CanvasRenderingContext2D,
  spec: FormatSpec,
  state: SlipcoverState,
) => {
  const get = (key: string) => panelByKey(spec, key);
  const r = (key: string) => {
    const p = get(key);
    return p ? panelRect(spec, p) : null;
  };

  switch (spec.id) {
    case "vhs-slipcover":
    case "dvd-wrap":
    case "bluray-wrap": {
      const front = r("front");
      const back = r("back");
      const spine = r("spine");
      if (front) {
        const titleSize = px(0.55);
        const subSize = px(0.18);
        const bySize = px(0.13);
        const padding = px(0.25);
        const bottomY = front.y + front.h - padding;
        const bylineY = state.byline ? bottomY : 0;
        const subtitleY = state.subtitle ? bottomY - (state.byline ? px(0.3) : 0) : 0;
        const titleBottomY = bottomY -
          (state.byline ? px(0.3) : 0) -
          (state.subtitle ? px(0.3) : 0);

        if (state.title) {
          withOffset(ctx, state, "title", () => {
            ctx.font = `500 ${titleSize}px "${state.titleFont}", serif, sans-serif`;
            const lines = wrapText(ctx, state.title, front.w - padding * 2);
            ctx.fillStyle = state.textColor;
            ctx.shadowColor = "rgba(0,0,0,0.6)";
            ctx.shadowBlur = px(0.04);
            ctx.shadowOffsetY = px(0.02);
            let ty = titleBottomY - (lines.length - 1) * titleSize * 1.05;
            for (const line of lines) {
              ctx.fillText(line, front.x + padding, ty);
              ty += titleSize * 1.05;
            }
            ctx.shadowBlur = 0;
            ctx.shadowOffsetY = 0;
          });
        }
        if (state.subtitle) {
          withOffset(ctx, state, "subtitle", () => {
            ctx.font = `400 italic ${subSize}px "${state.titleFont}", serif, sans-serif`;
            ctx.fillStyle = state.accentColor;
            ctx.fillText(state.subtitle, front.x + padding, subtitleY - px(0.05));
          });
        }
        if (state.byline) {
          withOffset(ctx, state, "byline", () => {
            ctx.font = `500 ${bySize}px Geist, Inter, sans-serif`;
            ctx.fillStyle = state.textColor;
            ctx.fillText(
              state.byline.toUpperCase(),
              front.x + padding,
              bylineY - px(0.02),
            );
          });
        }
      }
      if (spine && state.spineTitle) {
        withOffset(ctx, state, "spineTitle", () => {
          const size = Math.min(spine.w * 0.45, px(0.32));
          drawRotatedSpine(ctx, state.spineTitle, spine, {
            font: `500 ${size}px "${state.titleFont}", serif, sans-serif`,
            color: state.textColor,
          });
        });
      }
      if (back && state.synopsis) {
        withOffset(ctx, state, "synopsis", () => {
          const size = px(0.14);
          drawTextLines(ctx, state.synopsis, back, {
            font: `400 ${size}px Geist, Inter, sans-serif`,
            color: state.textColor,
            paddingIn: 0.25,
            baseline: "top",
            lineHeight: 1.4,
          });
        });
      }
      if (back && state.catalogNumber) {
        withOffset(ctx, state, "catalogNumber", () => {
          const size = px(0.1);
          drawTextLines(ctx, state.catalogNumber, back, {
            font: `500 ${size}px "Geist Mono", ui-monospace, monospace`,
            color: state.textColor,
            paddingIn: 0.25,
            align: "right",
            baseline: "alphabetic",
          });
        });
      }
      if (back && state.duration) {
        withOffset(ctx, state, "duration", () => {
          const size = px(0.1);
          drawTextLines(ctx, state.duration, back, {
            font: `500 ${size}px "Geist Mono", ui-monospace, monospace`,
            color: state.textColor,
            paddingIn: 0.25,
            align: "left",
            baseline: "alphabetic",
          });
        });
      }
      break;
    }

    case "vhs-label": {
      const front = r("front");
      if (!front) break;
      if (state.title) {
        withOffset(ctx, state, "title", () => {
          drawTextLines(ctx, state.title, front, {
            font: `500 ${px(0.28)}px "${state.titleFont}", serif, sans-serif`,
            color: state.textColor,
            paddingIn: 0.18,
            baseline: "middle",
            align: "left",
            lineHeight: 1.1,
          });
        });
      }
      if (state.subtitle) {
        withOffset(ctx, state, "subtitle", () => {
          const r2 = { ...front, y: front.y + front.h - px(0.55) };
          drawTextLines(ctx, state.subtitle, r2, {
            font: `400 italic ${px(0.13)}px "${state.titleFont}", serif, sans-serif`,
            color: state.accentColor,
            paddingIn: 0.18,
            baseline: "alphabetic",
          });
        });
      }
      if (state.duration) {
        withOffset(ctx, state, "duration", () => {
          drawTextLines(ctx, state.duration, front, {
            font: `500 ${px(0.1)}px "Geist Mono", monospace`,
            color: state.textColor,
            paddingIn: 0.15,
            align: "right",
            baseline: "alphabetic",
          });
        });
      }
      if (state.catalogNumber) {
        withOffset(ctx, state, "catalogNumber", () => {
          drawTextLines(ctx, state.catalogNumber, front, {
            font: `500 ${px(0.1)}px "Geist Mono", monospace`,
            color: state.textColor,
            paddingIn: 0.15,
            align: "left",
            baseline: "alphabetic",
          });
        });
      }
      break;
    }

    case "cassette-jcard": {
      const front = r("front");
      const spine = r("spine");
      const flap = r("flap");
      if (front) {
        if (state.title) {
          withOffset(ctx, state, "title", () => {
            ctx.font = `500 ${px(0.34)}px "${state.titleFont}", serif, sans-serif`;
            ctx.fillStyle = state.textColor;
            const lines = wrapText(ctx, state.title, front.w - px(0.4));
            let ty = front.y + px(0.5);
            for (const line of lines) {
              ctx.fillText(line, front.x + px(0.2), ty);
              ty += px(0.34) * 1.1;
            }
          });
        }
        if (state.byline) {
          withOffset(ctx, state, "byline", () => {
            drawTextLines(ctx, state.byline.toUpperCase(), front, {
              font: `500 ${px(0.12)}px Geist, sans-serif`,
              color: state.accentColor,
              paddingIn: 0.2,
              align: "left",
              baseline: "alphabetic",
            });
          });
        }
        if (state.trackListA) {
          withOffset(ctx, state, "trackListA", () => {
            const r2 = { ...front, x: front.x + front.w / 2, w: front.w / 2 };
            drawTextLines(ctx, "A · " + state.trackListA, r2, {
              font: `400 ${px(0.085)}px "Geist Mono", monospace`,
              color: state.textColor,
              paddingIn: 0.15,
              baseline: "top",
              lineHeight: 1.35,
            });
          });
        }
      }
      if (spine && state.spineTitle) {
        withOffset(ctx, state, "spineTitle", () => {
          drawRotatedSpine(ctx, state.spineTitle.toUpperCase(), spine, {
            font: `600 ${px(0.18)}px Geist, sans-serif`,
            color: state.textColor,
          });
        });
      }
      if (flap) {
        if (state.trackListB) {
          withOffset(ctx, state, "trackListB", () => {
            drawTextLines(ctx, "B · " + state.trackListB, flap, {
              font: `400 ${px(0.085)}px "Geist Mono", monospace`,
              color: state.textColor,
              paddingIn: 0.15,
              baseline: "top",
              lineHeight: 1.35,
            });
          });
        }
      }
      break;
    }

    case "cassette-label": {
      const sideA = r("sideA");
      const sideB = r("sideB");
      const drawSide = (
        rect: Rect | null,
        label: string,
        list: string,
        sideKey: string,
      ) => {
        if (!rect) return;
        withOffset(ctx, state, `${sideKey}-label`, () => {
          ctx.save();
          ctx.font = `500 ${px(0.5)}px "${state.titleFont}", serif, sans-serif`;
          ctx.fillStyle = state.accentColor;
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(label, rect.x + px(0.12), rect.y + px(0.08));
          ctx.restore();
        });
        if (state.title) {
          withOffset(ctx, state, `${sideKey}-title`, () => {
            ctx.font = `600 ${px(0.13)}px Geist, sans-serif`;
            ctx.fillStyle = state.textColor;
            ctx.fillText(state.title, rect.x + px(0.5), rect.y + px(0.18));
          });
        }
        if (list) {
          withOffset(ctx, state, `${sideKey}-list`, () => {
            drawTextLines(
              ctx,
              list,
              {
                x: rect.x,
                y: rect.y + px(0.55),
                w: rect.w,
                h: rect.h - px(0.55),
              },
              {
                font: `400 ${px(0.08)}px "Geist Mono", monospace`,
                color: state.textColor,
                paddingIn: 0.12,
                baseline: "top",
                lineHeight: 1.3,
              },
            );
          });
        }
      };
      drawSide(sideA, "A", state.trackListA, "sideA");
      drawSide(sideB, "B", state.trackListB, "sideB");
      break;
    }

    case "cd-label": {
      const front = r("front");
      if (!front) break;
      const cx = front.x + front.w / 2;
      const cyTop = front.y + px(0.45);
      if (state.title) {
        withOffset(ctx, state, "title", () => {
          ctx.font = `500 ${px(0.32)}px "${state.titleFont}", serif, sans-serif`;
          ctx.fillStyle = state.textColor;
          ctx.textAlign = "center";
          ctx.fillText(state.title, cx, cyTop);
        });
      }
      if (state.subtitle) {
        withOffset(ctx, state, "subtitle", () => {
          ctx.font = `400 italic ${px(0.14)}px "${state.titleFont}", serif, sans-serif`;
          ctx.fillStyle = state.accentColor;
          ctx.textAlign = "center";
          ctx.fillText(state.subtitle, cx, cyTop + px(0.28));
        });
      }
      if (state.byline) {
        withOffset(ctx, state, "byline", () => {
          ctx.font = `500 ${px(0.11)}px Geist, sans-serif`;
          ctx.fillStyle = state.textColor;
          ctx.textAlign = "center";
          ctx.fillText(
            state.byline.toUpperCase(),
            cx,
            front.y + front.h - px(0.45),
          );
        });
      }
      if (state.catalogNumber) {
        withOffset(ctx, state, "catalogNumber", () => {
          ctx.font = `500 ${px(0.09)}px "Geist Mono", monospace`;
          ctx.fillStyle = state.textColor;
          ctx.textAlign = "center";
          ctx.fillText(state.catalogNumber, cx, front.y + front.h - px(0.25));
        });
      }
      ctx.textAlign = "start";
      break;
    }

    case "cd-insert": {
      const front = r("front");
      if (!front) break;
      const padding = px(0.25);
      if (state.title) {
        withOffset(ctx, state, "title", () => {
          ctx.font = `500 ${px(0.42)}px "${state.titleFont}", serif, sans-serif`;
          ctx.fillStyle = state.textColor;
          ctx.shadowColor = "rgba(0,0,0,0.5)";
          ctx.shadowBlur = px(0.03);
          const lines = wrapText(ctx, state.title, front.w - padding * 2);
          let ty =
            front.y + front.h - padding - (lines.length - 1) * px(0.42) * 1.05;
          if (state.byline) ty -= px(0.3);
          for (const line of lines) {
            ctx.fillText(line, front.x + padding, ty);
            ty += px(0.42) * 1.05;
          }
          ctx.shadowBlur = 0;
        });
      }
      if (state.subtitle) {
        withOffset(ctx, state, "subtitle", () => {
          ctx.font = `400 italic ${px(0.16)}px "${state.titleFont}", serif, sans-serif`;
          ctx.fillStyle = state.accentColor;
          ctx.fillText(
            state.subtitle,
            front.x + padding,
            front.y + padding + px(0.16),
          );
        });
      }
      if (state.byline) {
        withOffset(ctx, state, "byline", () => {
          ctx.font = `500 ${px(0.12)}px Geist, sans-serif`;
          ctx.fillStyle = state.textColor;
          ctx.fillText(
            state.byline.toUpperCase(),
            front.x + padding,
            front.y + front.h - padding - px(0.04),
          );
        });
      }
      break;
    }

    case "cd-tray": {
      const back = r("back");
      const spineL = r("spineLeft");
      const spineR = r("spineRight");
      if (back && state.trackListA) {
        withOffset(ctx, state, "trackListA", () => {
          drawTextLines(ctx, state.trackListA, back, {
            font: `400 ${px(0.11)}px "Geist Mono", monospace`,
            color: state.textColor,
            paddingIn: 0.25,
            baseline: "top",
            lineHeight: 1.4,
          });
        });
      }
      if (back && state.synopsis) {
        withOffset(ctx, state, "synopsis", () => {
          const right = { ...back, x: back.x + back.w / 2, w: back.w / 2 };
          drawTextLines(ctx, state.synopsis, right, {
            font: `400 ${px(0.1)}px Geist, sans-serif`,
            color: state.textColor,
            paddingIn: 0.25,
            baseline: "top",
            lineHeight: 1.4,
          });
        });
      }
      if (back && state.catalogNumber) {
        withOffset(ctx, state, "catalogNumber", () => {
          drawTextLines(ctx, state.catalogNumber, back, {
            font: `500 ${px(0.09)}px "Geist Mono", monospace`,
            color: state.textColor,
            paddingIn: 0.2,
            align: "right",
            baseline: "alphabetic",
          });
        });
      }
      const drawTraySpine = (rect: Rect | null, key: string) => {
        if (!rect || !state.spineTitle) return;
        withOffset(ctx, state, key, () => {
          drawRotatedSpine(ctx, state.spineTitle.toUpperCase(), rect, {
            font: `600 ${Math.min(rect.w * 0.6, px(0.12))}px Geist, sans-serif`,
            color: state.textColor,
          });
        });
      };
      drawTraySpine(spineL, "spineLeft-title");
      drawTraySpine(spineR, "spineRight-title");
      break;
    }
  }
};

const drawCircleBackground = (
  ctx: CanvasRenderingContext2D,
  spec: FormatSpec,
  state: SlipcoverState,
  W: number,
  H: number,
) => {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const outerR = px(spec.trimW / 2);
  const innerR = px((spec.innerHoleD ?? 0.625) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fillStyle = state.bgColor;
  ctx.fill();
  ctx.restore();
  return { cx, cy, outerR, innerR };
};

const punchCircleHole = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  innerR: number,
) => {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const clipToCircle = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) => {
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
  ctx.clip("evenodd");
};

export const renderSlipcover = async (
  canvas: HTMLCanvasElement,
  state: SlipcoverState,
  requireAllImages = false,
) => {
  const spec = FORMATS[state.format];
  const totalW = spec.trimW + spec.bleed * 2;
  const totalH = spec.trimH + spec.bleed * 2;
  const W = px(totalW);
  const H = px(totalH);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  try {
    await Promise.all([
      document.fonts.load(`500 64px "${state.titleFont}"`),
      document.fonts.load(`400 italic 32px "${state.titleFont}"`),
    ]);
  } catch {
    // Canvas can still draw using the local fallback font.
  }

  if (spec.shape === "circle") {
    const { cx, cy, outerR, innerR } = drawCircleBackground(
      ctx,
      spec,
      state,
      W,
      H,
    );
    if (state.showGrid) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.clip();
      drawGrid(ctx, W, H, state.bgColor);
      ctx.restore();
    }
    const front = panelByKey(spec, "front");
    const placed = front ? state.images[front.key] : null;
    if (front && placed) {
      try {
        const img = await loadImage(placed.src);
        ctx.save();
        clipToCircle(ctx, cx, cy, outerR, innerR);
        const { w: dW, h: dH } = coverFitSize(img, outerR * 2, outerR * 2);
        drawTransformedImage(ctx, img, cx, cy, dW, dH, placed);
        ctx.restore();
      } catch (error) {
        if (requireAllImages) throw error;
        console.warn("Could not draw the disc image.");
      }
    }
    renderText(ctx, spec, state);
    punchCircleHole(ctx, cx, cy, innerR);
    if (state.showBleedGuides) {
      ctx.strokeStyle = "rgba(255, 0, 128, 0.85)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    return;
  }

  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, W, H);

  if (state.showGrid) {
    drawGrid(ctx, W, H, state.bgColor);
  }

  for (const panel of spec.panels) {
    const placed = state.images[panel.key];
    if (!placed) continue;
    try {
      const img = await loadImage(placed.src);
      const rect = panelRect(spec, panel);
      drawPanelImage(ctx, img, rect.x, rect.y, rect.w, rect.h, placed);
    } catch (error) {
      if (requireAllImages) throw error;
      console.warn("Could not draw the image on", panel.label);
    }
  }

  renderText(ctx, spec, state);

  if (state.showBleedGuides) {
    ctx.strokeStyle = "rgba(255, 0, 128, 0.85)";
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(px(spec.bleed), px(spec.bleed), px(spec.trimW), px(spec.trimH));
    ctx.beginPath();
    for (let i = 1; i < spec.panels.length; i++) {
      const panel = spec.panels[i];
      const x = px(spec.bleed + panel.x);
      ctx.moveTo(x, px(spec.bleed));
      ctx.lineTo(x, px(spec.bleed + spec.trimH));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
};
