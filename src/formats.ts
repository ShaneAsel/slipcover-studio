import type { FieldDef, FormatId, FormatSpec } from "./types";

const F: Record<string, FieldDef> = {
  title: { key: "title", label: "Title", type: "text", group: "Front" },
  subtitle: {
    key: "subtitle",
    label: "Subtitle",
    type: "text",
    group: "Front",
  },
  byline: { key: "byline", label: "Byline", type: "text", group: "Front" },
  spineTitle: {
    key: "spineTitle",
    label: "Spine title",
    type: "text",
    group: "Spine",
  },
  synopsis: {
    key: "synopsis",
    label: "Synopsis",
    type: "textarea",
    group: "Back",
  },
  catalog: {
    key: "catalogNumber",
    label: "Catalog number",
    type: "text",
    group: "Meta",
  },
  duration: {
    key: "duration",
    label: "Duration",
    type: "text",
    group: "Meta",
    placeholder: "120 min",
  },
  trackListA: {
    key: "trackListA",
    label: "Side A / tracklist",
    type: "textarea",
    group: "Tracklist",
  },
  trackListB: {
    key: "trackListB",
    label: "Side B",
    type: "textarea",
    group: "Tracklist",
  },
};

export const FORMATS: Record<FormatId, FormatSpec> = {
  "vhs-slipcover": {
    id: "vhs-slipcover",
    label: "VHS Slipcover",
    category: "video",
    shape: "rect",
    trimW: 9.25,
    trimH: 7.5,
    bleed: 0.125,
    panels: [
      { key: "back", label: "Back", x: 0, y: 0, w: 4.125, h: 7.5 },
      { key: "spine", label: "Spine", x: 4.125, y: 0, w: 1.0, h: 7.5 },
      { key: "front", label: "Front", x: 5.125, y: 0, w: 4.125, h: 7.5 },
    ],
    fields: [
      F.title,
      F.subtitle,
      F.byline,
      F.spineTitle,
      F.synopsis,
      F.catalog,
      F.duration,
    ],
  },

  "vhs-label": {
    id: "vhs-label",
    label: "VHS Face Label",
    category: "video",
    shape: "rect",
    trimW: 3.45,
    trimH: 1.875,
    bleed: 0.0625,
    panels: [
      { key: "front", label: "Label", x: 0, y: 0, w: 3.45, h: 1.875 },
    ],
    fields: [F.title, F.subtitle, F.duration, F.catalog],
  },

  "dvd-wrap": {
    id: "dvd-wrap",
    label: "DVD Cover Wrap",
    category: "video",
    shape: "rect",
    trimW: 10.75,
    trimH: 7.25,
    bleed: 0.125,
    panels: [
      { key: "back", label: "Back", x: 0, y: 0, w: 5.0625, h: 7.25 },
      { key: "spine", label: "Spine", x: 5.0625, y: 0, w: 0.625, h: 7.25 },
      { key: "front", label: "Front", x: 5.6875, y: 0, w: 5.0625, h: 7.25 },
    ],
    fields: [
      F.title,
      F.subtitle,
      F.byline,
      F.spineTitle,
      F.synopsis,
      F.catalog,
      F.duration,
    ],
  },

  "bluray-wrap": {
    id: "bluray-wrap",
    label: "Blu-ray Cover Wrap",
    category: "video",
    shape: "rect",
    trimW: 10.625,
    trimH: 6.75,
    bleed: 0.125,
    panels: [
      { key: "back", label: "Back", x: 0, y: 0, w: 5.0625, h: 6.75 },
      { key: "spine", label: "Spine", x: 5.0625, y: 0, w: 0.5, h: 6.75 },
      { key: "front", label: "Front", x: 5.5625, y: 0, w: 5.0625, h: 6.75 },
    ],
    fields: [
      F.title,
      F.subtitle,
      F.byline,
      F.spineTitle,
      F.synopsis,
      F.catalog,
      F.duration,
    ],
  },

  "cassette-jcard": {
    id: "cassette-jcard",
    label: "Cassette J-card",
    category: "audio",
    shape: "rect",
    trimW: 5.5,
    trimH: 2.5625,
    bleed: 0.0625,
    panels: [
      { key: "flap", label: "Flap", x: 0, y: 0, w: 1.0, h: 2.5625 },
      { key: "spine", label: "Spine", x: 1.0, y: 0, w: 0.5, h: 2.5625 },
      { key: "front", label: "Front", x: 1.5, y: 0, w: 4.0, h: 2.5625 },
    ],
    fields: [
      F.title,
      F.subtitle,
      F.byline,
      F.spineTitle,
      F.trackListA,
      F.trackListB,
      F.catalog,
      F.duration,
    ],
  },

  "cassette-label": {
    id: "cassette-label",
    label: "Cassette Label",
    category: "audio",
    shape: "rect",
    trimW: 4.0,
    trimH: 1.625,
    bleed: 0.0625,
    panels: [
      { key: "sideA", label: "Side A", x: 0, y: 0, w: 1.875, h: 1.625 },
      { key: "sideB", label: "Side B", x: 2.125, y: 0, w: 1.875, h: 1.625 },
    ],
    fields: [F.title, F.byline, F.trackListA, F.trackListB, F.catalog],
  },

  "cd-label": {
    id: "cd-label",
    label: "CD Disc Label",
    category: "data",
    shape: "circle",
    trimW: 4.724,
    trimH: 4.724,
    bleed: 0.0625,
    innerHoleD: 0.625,
    panels: [
      { key: "front", label: "Disc", x: 0, y: 0, w: 4.724, h: 4.724 },
    ],
    fields: [F.title, F.subtitle, F.byline, F.catalog],
  },

  "cd-insert": {
    id: "cd-insert",
    label: "CD Cover Insert",
    category: "data",
    shape: "rect",
    trimW: 4.75,
    trimH: 4.75,
    bleed: 0.0625,
    panels: [
      { key: "front", label: "Front", x: 0, y: 0, w: 4.75, h: 4.75 },
    ],
    fields: [F.title, F.subtitle, F.byline, F.catalog],
  },

  "cd-tray": {
    id: "cd-tray",
    label: "CD Back Tray",
    category: "data",
    shape: "rect",
    trimW: 5.875,
    trimH: 4.625,
    bleed: 0.0625,
    panels: [
      {
        key: "spineLeft",
        label: "Spine L",
        x: 0,
        y: 0,
        w: 0.27,
        h: 4.625,
      },
      {
        key: "back",
        label: "Back",
        x: 0.27,
        y: 0,
        w: 5.335,
        h: 4.625,
      },
      {
        key: "spineRight",
        label: "Spine R",
        x: 5.605,
        y: 0,
        w: 0.27,
        h: 4.625,
      },
    ],
    fields: [
      F.title,
      F.spineTitle,
      F.trackListA,
      F.synopsis,
      F.catalog,
      F.duration,
    ],
  },
};

export const FORMAT_LIST: FormatSpec[] = Object.values(FORMATS);
