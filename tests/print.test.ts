import { expect, test } from "bun:test";
import { FORMAT_LIST } from "../src/formats";
import { forPrint } from "../src/print";
import { px } from "../src/types";

test("hide the guides on paper without changing the preview or the grid background", () => {
  for (const showGrid of [true, false]) {
    const preview = Object.freeze({ showBleedGuides: true, showGrid });
    expect(forPrint(preview)).toEqual({ showBleedGuides: false, showGrid });
    expect(preview.showBleedGuides).toBe(true);
  }
});

test("sheet dimensions include bleed on both sides at 300 pixels per inch", () => {
  const sizes = Object.fromEntries(FORMAT_LIST.map(({ id, trimW, trimH, bleed }) => [
    id, [px(trimW + 2 * bleed), px(trimH + 2 * bleed)],
  ]));
  expect(sizes).toEqual({
    "vhs-slipcover": [2850, 2325],
    "vhs-label": [1073, 600],
    "dvd-wrap": [3300, 2250],
    "bluray-wrap": [3263, 2100],
    "cassette-jcard": [1688, 806],
    "cassette-label": [1238, 525],
    "cd-label": [1455, 1455],
    "cd-insert": [1463, 1463],
    "cd-tray": [1800, 1425],
  });
});
