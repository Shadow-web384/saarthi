/**
 * Types for voyage-core.js — the dependency-free canvas voyage.
 * Generated alongside the module by tools/build.js.
 */

export interface VoyageStats {
  /** cumulative ms spent inside render() */
  renderMs: number;
  /** number of rendered frames */
  samples: number;
  /** 1 / last frame delta, i.e. current fps */
  fps: number;
}

export interface VoyageState {
  /** smoothed scroll progress 0..1 that drives the voyage */
  p: number;
  /** target progress (unsmoothed) */
  pRaw: number;
  /** elapsed animation clock, seconds */
  t: number;
  /** sea state 0..1 (0 = harbour calm, 1 = monsoon) */
  sea: number;
  /** 0 = day, 1 = night (drives lit windows and nav lights) */
  night: number;
  /** vessel centre in px */
  shipX: number;
  /** vessel scale in px per metre */
  k: number;
  /** vessel's waterline band, 0 = horizon, 1 = foreground */
  bandF: number;
  /** containers currently on deck (0..22) */
  load: number;
}

export interface VoyagePalette {
  zen: string; mid: string; hor: string; sun: string; glow: string;
  seaT: string; seaM: string; seaD: string; cloud: string;
  star: number; fog: number; kontrast: number;
}

export interface VoyageOptions {
  /** sizing reference; defaults to the viewport */
  container?: HTMLElement | null;
  /** force reduced motion instead of reading the media query */
  reducedMotion?: boolean;
  /** drive progress from your own state (0..1) instead of scroll */
  getProgress?: () => number;
  /** element whose scroll span maps to the voyage (default: document) */
  scrollTarget?: HTMLElement | null;
}

export interface Voyage {
  /** cancel rAF, detach listeners, release the canvas */
  destroy(): void;
  /** recompute canvas size — call after a layout change the resize event misses */
  resize(): void;
  stats: VoyageStats;
  state: VoyageState;
  /** drive the voyage from a value (e.g. a slider or a scroll library); null hands control back to scroll */
  setProgress(value: number | null): void;
  /** current smoothed progress 0..1 */
  getProgress(): number;
  /** interpolated sky/sea palette for the current progress — handy for theming UI to match */
  palette(): VoyagePalette;
}

export function createVoyage(canvas: HTMLCanvasElement, options?: VoyageOptions): Voyage | null;
export default createVoyage;
