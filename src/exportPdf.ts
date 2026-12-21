import jsPDF from "jspdf";
import { FORMATS } from "./formats";
import type { FormatId } from "./types";

export const exportPdf = (
  canvas: HTMLCanvasElement,
  formatId: FormatId,
  filename: string,
) => {
  const spec = FORMATS[formatId];
  const w = spec.trimW + spec.bleed * 2;
  const h = spec.trimH + spec.bleed * 2;
  const pdf = new jsPDF({
    orientation: w >= h ? "landscape" : "portrait",
    unit: "in",
    format: [w, h],
  });
  const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
  pdf.addImage(dataUrl, "JPEG", 0, 0, w, h);
  pdf.save(`${filename || "slipcover"}.pdf`);
};
