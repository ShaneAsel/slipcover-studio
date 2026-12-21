import type { FormatSpec, SlipcoverState } from "./types";

export type TextBlock = {
  key: string;
  label: string;
  panel: string;
  // Default bbox relative to panel top-left (in inches)
  x: number;
  y: number;
  w: number;
  h: number;
};

export const getTextBlocks = (
  spec: FormatSpec,
  state: SlipcoverState,
): TextBlock[] => {
  const get = (k: string) => spec.panels.find((p) => p.key === k);
  const blocks: TextBlock[] = [];

  switch (spec.id) {
    case "vhs-slipcover":
    case "dvd-wrap":
    case "bluray-wrap": {
      const front = get("front");
      const back = get("back");
      const spine = get("spine");
      if (front) {
        if (state.title)
          blocks.push({
            key: "title",
            label: "Title",
            panel: "front",
            x: 0.2,
            y: front.h - 1.85,
            w: front.w - 0.4,
            h: 1.4,
          });
        if (state.subtitle)
          blocks.push({
            key: "subtitle",
            label: "Subtitle",
            panel: "front",
            x: 0.2,
            y: front.h - 0.7,
            w: front.w - 0.4,
            h: 0.3,
          });
        if (state.byline)
          blocks.push({
            key: "byline",
            label: "Byline",
            panel: "front",
            x: 0.2,
            y: front.h - 0.35,
            w: front.w - 0.4,
            h: 0.22,
          });
      }
      if (spine && state.spineTitle) {
        blocks.push({
          key: "spineTitle",
          label: "Spine title",
          panel: "spine",
          x: 0,
          y: 0,
          w: spine.w,
          h: spine.h,
        });
      }
      if (back) {
        if (state.synopsis)
          blocks.push({
            key: "synopsis",
            label: "Synopsis",
            panel: "back",
            x: 0.2,
            y: 0.2,
            w: back.w - 0.4,
            h: 4.0,
          });
        if (state.catalogNumber)
          blocks.push({
            key: "catalogNumber",
            label: "Catalog #",
            panel: "back",
            x: back.w - 1.6,
            y: back.h - 0.45,
            w: 1.4,
            h: 0.25,
          });
        if (state.duration)
          blocks.push({
            key: "duration",
            label: "Duration",
            panel: "back",
            x: 0.2,
            y: back.h - 0.45,
            w: 1.5,
            h: 0.25,
          });
      }
      return blocks;
    }

    case "vhs-label": {
      const front = get("front");
      if (!front) return blocks;
      if (state.title)
        blocks.push({
          key: "title",
          label: "Title",
          panel: "front",
          x: 0.18,
          y: front.h / 2 - 0.45,
          w: front.w - 0.36,
          h: 0.6,
        });
      if (state.subtitle)
        blocks.push({
          key: "subtitle",
          label: "Subtitle",
          panel: "front",
          x: 0.18,
          y: front.h - 0.6,
          w: front.w - 0.36,
          h: 0.25,
        });
      if (state.duration)
        blocks.push({
          key: "duration",
          label: "Duration",
          panel: "front",
          x: front.w - 1.0,
          y: front.h - 0.32,
          w: 0.85,
          h: 0.22,
        });
      if (state.catalogNumber)
        blocks.push({
          key: "catalogNumber",
          label: "Catalog #",
          panel: "front",
          x: 0.15,
          y: front.h - 0.32,
          w: 0.85,
          h: 0.22,
        });
      return blocks;
    }

    case "cassette-jcard": {
      const front = get("front");
      const spine = get("spine");
      const flap = get("flap");
      if (front) {
        if (state.title)
          blocks.push({
            key: "title",
            label: "Title",
            panel: "front",
            x: 0.2,
            y: 0.2,
            w: front.w - 0.4,
            h: 0.55,
          });
        if (state.byline)
          blocks.push({
            key: "byline",
            label: "Byline",
            panel: "front",
            x: 0.2,
            y: front.h - 0.35,
            w: front.w - 0.4,
            h: 0.22,
          });
        if (state.trackListA)
          blocks.push({
            key: "trackListA",
            label: "Side A",
            panel: "front",
            x: front.w / 2,
            y: 0.15,
            w: front.w / 2 - 0.15,
            h: front.h - 0.5,
          });
      }
      if (spine && state.spineTitle)
        blocks.push({
          key: "spineTitle",
          label: "Spine",
          panel: "spine",
          x: 0,
          y: 0,
          w: spine.w,
          h: spine.h,
        });
      if (flap && state.trackListB)
        blocks.push({
          key: "trackListB",
          label: "Side B",
          panel: "flap",
          x: 0.15,
          y: 0.15,
          w: flap.w - 0.3,
          h: flap.h - 0.3,
        });
      return blocks;
    }

    case "cassette-label": {
      const sideA = get("sideA");
      const sideB = get("sideB");
      if (sideA) {
        blocks.push({
          key: "sideA-label",
          label: "A",
          panel: "sideA",
          x: 0.1,
          y: 0.05,
          w: 0.5,
          h: 0.6,
        });
        if (state.title)
          blocks.push({
            key: "sideA-title",
            label: "Title (A)",
            panel: "sideA",
            x: 0.5,
            y: 0.15,
            w: sideA.w - 0.6,
            h: 0.25,
          });
        if (state.trackListA)
          blocks.push({
            key: "sideA-list",
            label: "Tracks A",
            panel: "sideA",
            x: 0.1,
            y: 0.55,
            w: sideA.w - 0.2,
            h: sideA.h - 0.6,
          });
      }
      if (sideB) {
        blocks.push({
          key: "sideB-label",
          label: "B",
          panel: "sideB",
          x: 0.1,
          y: 0.05,
          w: 0.5,
          h: 0.6,
        });
        if (state.title)
          blocks.push({
            key: "sideB-title",
            label: "Title (B)",
            panel: "sideB",
            x: 0.5,
            y: 0.15,
            w: sideB.w - 0.6,
            h: 0.25,
          });
        if (state.trackListB)
          blocks.push({
            key: "sideB-list",
            label: "Tracks B",
            panel: "sideB",
            x: 0.1,
            y: 0.55,
            w: sideB.w - 0.2,
            h: sideB.h - 0.6,
          });
      }
      return blocks;
    }

    case "cd-label": {
      const front = get("front");
      if (!front) return blocks;
      const cx = front.w / 2;
      if (state.title)
        blocks.push({
          key: "title",
          label: "Title",
          panel: "front",
          x: 0.5,
          y: 0.3,
          w: front.w - 1.0,
          h: 0.5,
        });
      if (state.subtitle)
        blocks.push({
          key: "subtitle",
          label: "Subtitle",
          panel: "front",
          x: 0.7,
          y: 0.85,
          w: front.w - 1.4,
          h: 0.25,
        });
      if (state.byline)
        blocks.push({
          key: "byline",
          label: "Byline",
          panel: "front",
          x: cx - 1.2,
          y: front.h - 0.6,
          w: 2.4,
          h: 0.22,
        });
      if (state.catalogNumber)
        blocks.push({
          key: "catalogNumber",
          label: "Catalog #",
          panel: "front",
          x: cx - 1.0,
          y: front.h - 0.35,
          w: 2.0,
          h: 0.2,
        });
      return blocks;
    }

    case "cd-insert": {
      const front = get("front");
      if (!front) return blocks;
      if (state.subtitle)
        blocks.push({
          key: "subtitle",
          label: "Subtitle",
          panel: "front",
          x: 0.2,
          y: 0.2,
          w: front.w - 0.4,
          h: 0.3,
        });
      if (state.title)
        blocks.push({
          key: "title",
          label: "Title",
          panel: "front",
          x: 0.2,
          y: front.h - 1.5,
          w: front.w - 0.4,
          h: 1.1,
        });
      if (state.byline)
        blocks.push({
          key: "byline",
          label: "Byline",
          panel: "front",
          x: 0.2,
          y: front.h - 0.4,
          w: front.w - 0.4,
          h: 0.22,
        });
      return blocks;
    }

    case "cd-tray": {
      const back = get("back");
      const spineL = get("spineLeft");
      const spineR = get("spineRight");
      if (back) {
        if (state.trackListA)
          blocks.push({
            key: "trackListA",
            label: "Tracks",
            panel: "back",
            x: 0.2,
            y: 0.2,
            w: back.w / 2 - 0.3,
            h: back.h - 0.5,
          });
        if (state.synopsis)
          blocks.push({
            key: "synopsis",
            label: "Synopsis",
            panel: "back",
            x: back.w / 2,
            y: 0.2,
            w: back.w / 2 - 0.2,
            h: back.h - 0.5,
          });
        if (state.catalogNumber)
          blocks.push({
            key: "catalogNumber",
            label: "Catalog #",
            panel: "back",
            x: back.w - 1.6,
            y: back.h - 0.35,
            w: 1.4,
            h: 0.22,
          });
      }
      if (spineL && state.spineTitle)
        blocks.push({
          key: "spineLeft-title",
          label: "Spine L",
          panel: "spineLeft",
          x: 0,
          y: 0,
          w: spineL.w,
          h: spineL.h,
        });
      if (spineR && state.spineTitle)
        blocks.push({
          key: "spineRight-title",
          label: "Spine R",
          panel: "spineRight",
          x: 0,
          y: 0,
          w: spineR.w,
          h: spineR.h,
        });
      return blocks;
    }
  }

  return blocks;
};
