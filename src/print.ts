import type { SlipcoverState } from "./types";

export function forPrint<T extends Pick<SlipcoverState, "showBleedGuides">>(state: T) {
  return { ...state, showBleedGuides: false };
}
