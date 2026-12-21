export const DPI = 300;
export const px = (inches: number) => Math.round(inches * DPI);

export type FormatId =
  | "vhs-slipcover"
  | "vhs-label"
  | "dvd-wrap"
  | "bluray-wrap"
  | "cassette-jcard"
  | "cassette-label"
  | "cd-label"
  | "cd-insert"
  | "cd-tray";

export type TextFieldKey =
  | "title"
  | "subtitle"
  | "byline"
  | "spineTitle"
  | "synopsis"
  | "catalogNumber"
  | "duration"
  | "trackListA"
  | "trackListB";

export type PlacedImage = {
  src: string;
  x: number;
  y: number;
  scale: number;
};

export type TextOffset = { x: number; y: number };

export type SlipcoverState = {
  format: FormatId;
  title: string;
  subtitle: string;
  byline: string;
  spineTitle: string;
  synopsis: string;
  catalogNumber: string;
  duration: string;
  trackListA: string;
  trackListB: string;
  images: Record<string, PlacedImage | null>;
  textOffsets: Record<string, TextOffset>;
  bgColor: string;
  textColor: string;
  accentColor: string;
  titleFont: string;
  showBleedGuides: boolean;
  showGrid: boolean;
};

export type PanelDef = {
  key: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type FieldDef = {
  key: TextFieldKey;
  label: string;
  type: "text" | "textarea";
  group: string;
  placeholder?: string;
};

export type FormatSpec = {
  id: FormatId;
  label: string;
  category: "video" | "audio" | "data";
  shape: "rect" | "circle";
  trimW: number;
  trimH: number;
  bleed: number;
  innerHoleD?: number;
  panels: PanelDef[];
  fields: FieldDef[];
  defaults?: Partial<SlipcoverState>;
};
