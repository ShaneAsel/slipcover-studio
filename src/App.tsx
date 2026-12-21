import {
  ChevronDown,
  Disc3,
  Download,
  Film,
  Info,
  Moon,
  Music2,
  Sun,
  Tag,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { forPrint } from "./print";
import { FORMATS, FORMAT_LIST } from "./formats";
import { renderSlipcover } from "./render";
import { getTextBlocks, type TextBlock } from "./textBlocks";
import type {
  FormatId,
  FormatSpec,
  PlacedImage,
  SlipcoverState,
  TextOffset,
} from "./types";

const placeImage = (src: string): PlacedImage => ({
  src,
  x: 0,
  y: 0,
  scale: 1,
});

const DEFAULT_STATE: SlipcoverState = {
  format: "vhs-slipcover",
  title: "Untitled",
  subtitle: "A motion picture experience",
  byline: "Starring no one",
  spineTitle: "UNTITLED",
  synopsis:
    "Drop images on the panels, fill in the fields, and export a print-ready PDF at 300 DPI.",
  catalogNumber: "VHS-001",
  duration: "120 min",
  trackListA: "1. First track\n2. Second track\n3. Third track",
  trackListB: "1. Fourth track\n2. Fifth track",
  images: {},
  textOffsets: {},
  bgColor: "#f6f1e1",
  textColor: "#1c1917",
  accentColor: "#b45309",
  titleFont: "Instrument Serif",
  showBleedGuides: true,
  showGrid: true,
};

type FontOption = {
  family: string;
  category: "serif" | "sans";
  weight?: number;
};

const FONTS: FontOption[] = [
  { family: "Instrument Serif", category: "serif" },
  { family: "Playfair Display", category: "serif", weight: 600 },
  { family: "DM Serif Display", category: "serif" },
  { family: "Bodoni Moda", category: "serif", weight: 700 },
  { family: "Bebas Neue", category: "sans" },
  { family: "Anton", category: "sans" },
  { family: "Oswald", category: "sans", weight: 600 },
  { family: "Archivo Black", category: "sans" },
  { family: "Space Grotesk", category: "sans", weight: 700 },
];

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const CATEGORY_META: Record<
  FormatSpec["category"],
  { label: string; icon: typeof Film }
> = {
  video: { label: "Video", icon: Film },
  audio: { label: "Audio", icon: Music2 },
  data: { label: "Disc", icon: Disc3 },
};

type DropPanelProps = {
  label: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  shape: "rect" | "circle";
  placed: PlacedImage | null;
  isDragging: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onFile: (dataUrl: string) => void;
  onPick: () => void;
  onClear: () => void;
  onTransform: (patch: Partial<PlacedImage>) => void;
};

const DropPanel = ({
  label,
  leftPct,
  topPct,
  widthPct,
  heightPct,
  shape,
  placed,
  isDragging,
  canvasRef,
  onFile,
  onPick,
  onClear,
  onTransform,
}: DropPanelProps) => {
  const [over, setOver] = useState(false);
  const [panning, setPanning] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hasImage = !!placed;

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setOver(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) onFile(await fileToDataUrl(file));
  };

  const onPanStart = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placed) return;
    if ((e.target as HTMLElement).closest("[data-overlay-button]")) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = canvas.width / rect.width;
    const startX = e.clientX;
    const startY = e.clientY;
    const startTransform = placed;
    setPanning(true);
    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) * ratio;
      const dy = (ev.clientY - startY) * ratio;
      onTransform({ x: startTransform.x + dx, y: startTransform.y + dy });
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      setPanning(false);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const onResetTransform = () => {
    if (!placed) return;
    onTransform({ x: 0, y: 0, scale: 1 });
  };

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !placed) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0015);
      const nextScale = Math.max(0.25, Math.min(8, placed.scale * factor));
      onTransform({ scale: nextScale });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [placed, onTransform]);

  const showFrame = isDragging || over || !hasImage;
  const radius = shape === "circle" ? "rounded-full" : "rounded-md";
  const cursor = !hasImage
    ? "cursor-pointer"
    : panning
      ? "cursor-grabbing"
      : "cursor-grab";

  return (
    <div
      ref={wrapperRef}
      className={`absolute group select-none ${cursor}`}
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      onMouseDown={onPanStart}
      onDoubleClick={onResetTransform}
    >
      {showFrame && (
        <div
          className={[
            "absolute inset-1 sm:inset-1.5 flex flex-col items-center justify-center pointer-events-none transition-all",
            radius,
            over
              ? "border-2 border-solid border-[var(--color-brand)] bg-[var(--color-brand)]/15 backdrop-blur-[1px]"
              : isDragging
                ? "border-2 border-dashed border-[var(--color-brand)]/70 bg-white/30 backdrop-blur-[1px]"
                : hasImage
                  ? "opacity-0 group-hover:opacity-100 border-2 border-dashed border-white/70 bg-black/35 backdrop-blur-[1px]"
                  : "border border-dashed border-white/30",
          ].join(" ")}
        >
          {(over || isDragging || hasImage) && (
            <Upload
              className={`w-4 h-4 sm:w-5 sm:h-5 mb-1 ${
                over
                  ? "text-[var(--color-brand-700)]"
                  : hasImage
                    ? "text-white"
                    : "text-[var(--color-brand-700)]/80"
              }`}
            />
          )}
          <span
            className={[
              "font-semibold uppercase tracking-widest whitespace-nowrap",
              over || isDragging || hasImage
                ? "text-[10px] sm:text-xs"
                : "text-[9px] sm:text-[10px]",
              over
                ? "text-[var(--color-brand-700)]"
                : isDragging
                  ? "text-[var(--color-brand-700)]/80"
                  : hasImage
                    ? "text-white"
                    : "text-white/40 absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-[1px]",
            ].join(" ")}
          >
            {over
              ? `Drop · ${label}`
              : hasImage
                ? `Drop to replace`
                : `Drop ${label}`}
          </span>
        </div>
      )}

      {!hasImage && !isDragging && !over && (
        <button
          type="button"
          onClick={onPick}
          className={`absolute inset-0 cursor-pointer ${radius}`}
          aria-label={`Choose ${label} image`}
        />
      )}

      {hasImage && !isDragging && !over && (
        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
          <button
            type="button"
            data-overlay-button
            onClick={(e) => {
              e.stopPropagation();
              onTransform({ scale: Math.min(8, placed.scale * 1.2) });
            }}
            className="px-1.5 py-1 rounded-md bg-white/90 text-zinc-800 hover:bg-white shadow-sm text-xs font-mono leading-none"
            title="Zoom in"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            data-overlay-button
            onClick={(e) => {
              e.stopPropagation();
              onTransform({ scale: Math.max(0.25, placed.scale / 1.2) });
            }}
            className="px-1.5 py-1 rounded-md bg-white/90 text-zinc-800 hover:bg-white shadow-sm text-xs font-mono leading-none"
            title="Zoom out"
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            type="button"
            data-overlay-button
            onClick={(e) => {
              e.stopPropagation();
              onResetTransform();
            }}
            className="px-1.5 py-1 rounded-md bg-white/90 text-zinc-800 hover:bg-white shadow-sm text-[10px] uppercase tracking-wider font-semibold leading-none"
            title="Reset position and zoom"
            aria-label="Reset"
          >
            Fit
          </button>
          <button
            type="button"
            data-overlay-button
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
            className="p-1 rounded-md bg-white/90 text-zinc-800 hover:bg-white shadow-sm"
            title="Remove image"
            aria-label={`Remove ${label} image`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

const FormatPicker = ({
  current,
  onChange,
}: {
  current: FormatId;
  onChange: (id: FormatId) => void;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const grouped = useMemo(() => {
    const map = new Map<FormatSpec["category"], FormatSpec[]>();
    for (const f of FORMAT_LIST) {
      const arr = map.get(f.category) ?? [];
      arr.push(f);
      map.set(f.category, arr);
    }
    return Array.from(map.entries());
  }, []);

  const spec = FORMATS[current];
  const Icon = CATEGORY_META[spec.category].icon;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 rounded-full shadow-sm transition"
      >
        <Icon className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" />
        <span>{spec.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>
      {open && (
        <div className="absolute left-1/2 -translate-x-1/2 mt-2 w-[420px] max-w-[calc(100vw-1rem)] bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl z-30 overflow-hidden">
          {grouped.map(([cat, items]) => {
            const CatIcon = CATEGORY_META[cat].icon;
            return (
              <div
                key={cat}
                className="px-2 py-2 border-b border-zinc-100 dark:border-zinc-700 last:border-b-0"
              >
                <div className="flex items-center gap-1.5 px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                  <CatIcon className="w-3 h-3" />
                  {CATEGORY_META[cat].label}
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {items.map((f) => {
                    const active = f.id === current;
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          onChange(f.id);
                          setOpen(false);
                        }}
                        className={[
                          "text-left text-xs font-medium px-2.5 py-1.5 rounded-md transition flex items-center justify-between gap-2",
                          active
                            ? "bg-[var(--color-brand)] text-white"
                            : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700",
                        ].join(" ")}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`text-[10px] tabular-nums ${
                            active
                              ? "text-white/70"
                              : "text-zinc-400 dark:text-zinc-500"
                          }`}
                        >
                          {f.trimW}″×{f.trimH}″
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const Field = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <label className="flex flex-col gap-1">
    <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
      {label}
      {hint && (
        <span className="ml-1.5 font-normal normal-case tracking-normal text-zinc-400 dark:text-zinc-500">
          {hint}
        </span>
      )}
    </span>
    {children}
  </label>
);

const inputCls =
  "bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md px-2.5 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:border-[var(--color-brand)] focus:ring-2 focus:ring-[var(--color-brand)]/20 transition";

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mt-1">
    <h2 className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
      {children}
    </h2>
    <div className="flex-1 h-px bg-zinc-200 dark:bg-zinc-800" />
  </div>
);

const TextDragHandle = ({
  block,
  spec,
  totalW,
  totalH,
  offset,
  canvasRef,
  onChange,
  onReset,
}: {
  block: TextBlock;
  spec: FormatSpec;
  totalW: number;
  totalH: number;
  offset: TextOffset;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onChange: (offset: TextOffset) => void;
  onReset: () => void;
}) => {
  const [dragging, setDragging] = useState(false);
  const panel = spec.panels.find((p) => p.key === block.panel);
  if (!panel) return null;
  const xIn = spec.bleed + panel.x + block.x + offset.x;
  const yIn = spec.bleed + panel.y + block.y + offset.y;
  const leftPct = (xIn / totalW) * 100;
  const topPct = (yIn / totalH) * 100;
  const widthPct = (block.w / totalW) * 100;
  const heightPct = (block.h / totalH) * 100;

  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const screenPxToInches = canvas.width / rect.width / 300;
    const startX = e.clientX;
    const startY = e.clientY;
    const startOffset = offset;
    setDragging(true);
    const onMove = (ev: MouseEvent) => {
      const dx = (ev.clientX - startX) * screenPxToInches;
      const dy = (ev.clientY - startY) * screenPxToInches;
      onChange({ x: startOffset.x + dx, y: startOffset.y + dy });
    };
    const onUp = () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      setDragging(false);
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const moved = offset.x !== 0 || offset.y !== 0;

  return (
    <div
      className={`absolute group/text z-20 ${dragging ? "cursor-grabbing" : "cursor-move"}`}
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        height: `${heightPct}%`,
      }}
      onMouseDown={onMouseDown}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onReset();
      }}
    >
      <div
        className={[
          "absolute inset-0 rounded transition-colors",
          dragging
            ? "border-2 border-solid border-[var(--color-brand)] bg-[var(--color-brand)]/10"
            : "border border-dashed border-transparent group-hover/text:border-[var(--color-brand)]/70 group-hover/text:bg-[var(--color-brand)]/5",
        ].join(" ")}
      />
      <div
        className={[
          "absolute -top-5 left-0 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap pointer-events-none transition-opacity",
          dragging
            ? "opacity-100 bg-[var(--color-brand)] text-white"
            : "opacity-0 group-hover/text:opacity-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900",
        ].join(" ")}
      >
        {block.label}
        {moved && <span className="ml-1 opacity-70">·</span>}
      </div>
    </div>
  );
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SlipcoverState>(DEFAULT_STATE);
  const [windowDragging, setWindowDragging] = useState(false);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    try {
      const stored = localStorage.getItem("slipcover-theme");
      if (stored === "dark" || stored === "light") return stored;
    } catch {
      // Storage may be blocked in an embedded browser.
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem("slipcover-theme", theme);
    } catch {
      // Keep the selection in memory for this visit.
    }
  }, [theme]);
  const dragDepth = useRef(0);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const spec = FORMATS[state.format];
  const totalW = spec.trimW + spec.bleed * 2;
  const totalH = spec.trimH + spec.bleed * 2;

  const update = <K extends keyof SlipcoverState>(
    key: K,
    value: SlipcoverState[K],
  ) => setState((s) => ({ ...s, [key]: value }));

  const setImage = (panelKey: string, value: PlacedImage | null) =>
    setState((s) => ({ ...s, images: { ...s.images, [panelKey]: value } }));

  const updateTransform = (panelKey: string, patch: Partial<PlacedImage>) =>
    setState((s) => {
      const cur = s.images[panelKey];
      if (!cur) return s;
      return {
        ...s,
        images: { ...s.images, [panelKey]: { ...cur, ...patch } },
      };
    });

  const setTextOffset = (key: string, offset: TextOffset) =>
    setState((s) => ({
      ...s,
      textOffsets: { ...s.textOffsets, [key]: offset },
    }));

  const resetTextOffset = (key: string) =>
    setState((s) => {
      if (!(key in s.textOffsets)) return s;
      const next = { ...s.textOffsets };
      delete next[key];
      return { ...s, textOffsets: next };
    });

  const setFormat = (id: FormatId) => setState((s) => ({ ...s, format: id }));

  const handlePickFile =
    (panelKey: string) => async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setImage(panelKey, placeImage(await fileToDataUrl(file)));
      e.target.value = "";
    };

  useEffect(() => {
    if (!canvasRef.current) return;
    renderSlipcover(canvasRef.current, state);
  }, [state]);

  useEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const ar = totalW / totalH;
    const recompute = () => {
      const { width: pw, height: ph } = el.getBoundingClientRect();
      if (pw === 0 || ph === 0) return;
      let w = pw;
      let h = pw / ar;
      if (h > ph) {
        h = ph;
        w = ph * ar;
      }
      setFit({ w: Math.floor(w), h: Math.floor(h) });
    };
    recompute();
    const ro = new ResizeObserver(recompute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [totalW, totalH]);

  useEffect(() => {
    const onEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      dragDepth.current += 1;
      setWindowDragging(true);
    };
    const onLeave = () => {
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (dragDepth.current === 0) setWindowDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth.current = 0;
      setWindowDragging(false);
    };
    const onWindowBlur = () => {
      dragDepth.current = 0;
      setWindowDragging(false);
    };
    const onOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("drop", onDrop);
    window.addEventListener("dragover", onOver);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("drop", onDrop);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, []);

  const exportArtwork = async (kind: "pdf" | "png") => {
    // The preview can still be drawing when the export button is clicked.
    const canvas = document.createElement("canvas");
    const filename = state.title || spec.id;
    try {
      await renderSlipcover(canvas, forPrint(state), true);
      if (kind === "pdf") {
        const { exportPdf } = await import("./exportPdf");
        exportPdf(canvas, state.format, filename);
      } else {
        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = filename + ".png";
        link.click();
      }
    } catch {
      window.alert("Couldn’t finish the export. Check your images and try again.");
    }
  };

  const fieldsByGroup = useMemo(() => {
    const map = new Map<string, typeof spec.fields>();
    for (const f of spec.fields) {
      const arr = map.get(f.group) ?? [];
      arr.push(f);
      map.set(f.group, arr);
    }
    return Array.from(map.entries());
  }, [spec]);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="flex-shrink-0 border-b border-zinc-200/80 dark:border-zinc-700/80 bg-white/80 dark:bg-zinc-900/80 backdrop-blur z-20">
        <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="h-7 w-7 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 grid place-items-center font-mono text-[10px] font-bold tracking-tight">
              {state.format.split("-")[0].toUpperCase()}
            </div>
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 hidden sm:inline">
              slipcover
            </span>
          </div>
          <div className="flex-1 flex justify-center min-w-0">
            <FormatPicker current={state.format} onChange={setFormat} />
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              className="inline-flex items-center justify-center p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-700 rounded-md transition"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              aria-label="Export PNG"
              onClick={() => void exportArtwork("png")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:text-zinc-100 dark:hover:bg-zinc-700 rounded-md transition"
            >
              <Tag className="w-4 h-4" />
              <span className="hidden sm:inline">PNG</span>
            </button>
            <button
              aria-label="Export PDF"
              onClick={() => void exportArtwork("pdf")}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm font-semibold text-white bg-[var(--color-brand)] hover:bg-[var(--color-brand-700)] rounded-full transition shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span> PDF
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 grid lg:grid-cols-[minmax(0,1fr)_360px] min-h-0">
        <section className="px-4 sm:px-8 py-4 flex flex-col items-stretch min-h-0 min-w-0">
          <div className="text-center text-[10px] font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-2">
            {spec.label} · {totalW.toFixed(2)}″ × {totalH.toFixed(2)}″ · 300 DPI
          </div>
          <div ref={fitRef} className="flex-1 min-h-0 grid place-items-center">
            <div
              className="relative rounded-xl overflow-hidden bg-white dark:bg-zinc-800 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.4),0_8px_24px_rgba(0,0,0,0.5)] ring-1 ring-zinc-200 dark:ring-zinc-700"
              style={
                fit
                  ? { width: fit.w, height: fit.h }
                  : { aspectRatio: `${totalW} / ${totalH}`, width: "100%" }
              }
            >
              <canvas
                ref={canvasRef}
                className="w-full h-full block bg-zinc-50"
              />
              {spec.shape === "circle" ? (
                <DropPanel
                  label="Disc"
                  leftPct={(spec.bleed / totalW) * 100}
                  topPct={(spec.bleed / totalH) * 100}
                  widthPct={(spec.trimW / totalW) * 100}
                  heightPct={(spec.trimH / totalH) * 100}
                  shape="circle"
                  placed={state.images["front"] ?? null}
                  isDragging={windowDragging}
                  canvasRef={canvasRef}
                  onFile={(url) => setImage("front", placeImage(url))}
                  onPick={() => fileInputRefs.current["front"]?.click()}
                  onClear={() => setImage("front", null)}
                  onTransform={(patch) => updateTransform("front", patch)}
                />
              ) : (
                spec.panels.map((p) => (
                  <DropPanel
                    key={p.key}
                    label={p.label}
                    leftPct={((spec.bleed + p.x) / totalW) * 100}
                    topPct={((spec.bleed + p.y) / totalH) * 100}
                    widthPct={(p.w / totalW) * 100}
                    heightPct={(p.h / totalH) * 100}
                    shape="rect"
                    placed={state.images[p.key] ?? null}
                    isDragging={windowDragging}
                    canvasRef={canvasRef}
                    onFile={(url) => setImage(p.key, placeImage(url))}
                    onPick={() => fileInputRefs.current[p.key]?.click()}
                    onClear={() => setImage(p.key, null)}
                    onTransform={(patch) => updateTransform(p.key, patch)}
                  />
                ))
              )}
              {getTextBlocks(spec, state).map((block) => (
                <TextDragHandle
                  key={block.key}
                  block={block}
                  spec={spec}
                  totalW={totalW}
                  totalH={totalH}
                  offset={state.textOffsets[block.key] ?? { x: 0, y: 0 }}
                  canvasRef={canvasRef}
                  onChange={(o) => setTextOffset(block.key, o)}
                  onReset={() => resetTextOffset(block.key)}
                />
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <Info className="w-3 h-3 flex-shrink-0" />
            <p>Drop images on panels · drag text labels to reposition · double-click text to reset.</p>
          </div>

          {spec.panels.map((p) => (
            <input
              key={p.key}
              ref={(el) => {
                fileInputRefs.current[p.key] = el;
              }}
              type="file"
              accept="image/*"
              onChange={handlePickFile(p.key)}
              className="hidden"
            />
          ))}
        </section>

        <aside className="border-t lg:border-t-0 lg:border-l border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 overflow-y-auto">
          <div className="p-4 flex flex-col gap-3">
            {fieldsByGroup.map(([group, fields]) => (
              <div key={group} className="flex flex-col gap-2.5">
                <SectionLabel>{group}</SectionLabel>
                {fields.map((f) => (
                  <Field key={f.key} label={f.label}>
                    {f.type === "textarea" ? (
                      <textarea
                        rows={4}
                        placeholder={f.placeholder}
                        className={
                          inputCls + " resize-y min-h-[72px] font-mono text-xs"
                        }
                        value={state[f.key]}
                        onChange={(e) => update(f.key, e.target.value)}
                      />
                    ) : (
                      <input
                        placeholder={f.placeholder}
                        className={inputCls}
                        value={state[f.key]}
                        onChange={(e) => update(f.key, e.target.value)}
                      />
                    )}
                  </Field>
                ))}
              </div>
            ))}

            <div className="flex flex-col gap-2.5">
              <SectionLabel>Style</SectionLabel>
              <div className="grid grid-cols-3 gap-2">
                <Field label="BG">
                  <input
                    type="color"
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md h-8 w-full cursor-pointer"
                    value={state.bgColor}
                    onChange={(e) => update("bgColor", e.target.value)}
                  />
                </Field>
                <Field label="Text">
                  <input
                    type="color"
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md h-8 w-full cursor-pointer"
                    value={state.textColor}
                    onChange={(e) => update("textColor", e.target.value)}
                  />
                </Field>
                <Field label="Accent">
                  <input
                    type="color"
                    className="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-md h-8 w-full cursor-pointer"
                    value={state.accentColor}
                    onChange={(e) => update("accentColor", e.target.value)}
                  />
                </Field>
              </div>
              <Field label="Title font">
                <div className="grid grid-cols-2 gap-1">
                  {FONTS.map((f) => {
                    const active = f.family === state.titleFont;
                    return (
                      <button
                        key={f.family}
                        type="button"
                        onClick={() => update("titleFont", f.family)}
                        style={{
                          fontFamily: `"${f.family}", ${f.category}`,
                          fontWeight: f.weight ?? 400,
                        }}
                        className={[
                          "text-left px-2.5 py-1.5 rounded-md border transition truncate",
                          f.category === "serif" ? "text-base" : "text-sm tracking-wide",
                          active
                            ? "bg-[var(--color-brand)] border-[var(--color-brand)] text-white"
                            : "bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-700",
                        ].join(" ")}
                      >
                        {f.family}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 select-none mt-1">
                <input
                  type="checkbox"
                  checked={state.showGrid}
                  onChange={(e) => update("showGrid", e.target.checked)}
                  className="accent-[var(--color-brand)]"
                />
                Grid paper background
              </label>
              <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300 select-none">
                <input
                  type="checkbox"
                  checked={state.showBleedGuides}
                  onChange={(e) => update("showBleedGuides", e.target.checked)}
                  className="accent-[var(--color-brand)]"
                />
                Show bleed &amp; fold guides
              </label>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
