// Shared chart utilities used by both the full Trends view and the grid of
// thumbnail MiniCharts. Pulled out of Trends.tsx so the two renderers stay in
// sync on date alignment, color selection, and year grouping.

import {
  REFERENCE_BASELINE,
  variableOf,
  type BaselineId,
  type DatasetId,
  type Variable,
} from '../stores/appState';
import type { DatasetSeries } from './data/timeseries';

export type { DatasetSeries };

export interface YearSeries {
  year: number;
  // [day-of-year (leap-aligned), value]. A `null` value is a deliberate break
  // marker inserted where consecutive days are missing, so a data gap renders
  // as a break rather than a straight line interpolated across it.
  data: [number, number | null][];
  // Index into `data` of the first provisional point, or -1 if this year has
  // none. An index rather than a date because `data` interleaves break markers,
  // so there is no longer a 1:1 correspondence with the source dates.
  prelimIndex: number;
}

export interface ThemeColors {
  yearOld: string;
  yearRecent: string;
  yearCurrent: string;
  yearPrev: string;
  yearPrev2: string;
  yearRecord: string;
  axis: string;
  grid: string;
  text: string;
  subtitle: string;
  tooltipBg: string;
  tooltipBorder: string;
}

// Days-before-month index for a leap year. Used to align all years' day-of-year
// onto a common 0..365 axis so non-leap and leap years overlay cleanly,
// matching ymd_to_year_day_for_graph() in sea-surface-temps.py.
export const LEAP_DAYS_BEFORE_MONTH = [
  0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335,
];

export function leapAlignedDayOfYear(dateStr: string): number {
  const [, m, d] = dateStr.split('-').map(Number);
  return LEAP_DAYS_BEFORE_MONTH[m - 1] + d - 1;
}

/** Fraction of the year at the middle of a leap-aligned day of year. */
export function yearFraction(doy: number): number {
  return (doy + 0.5) / 366;
}

/**
 * A baseline offset on a given day from its seasonal coefficients
 * [a0, a1, b1, a2, b2]: a0 + a1·cos 2πτ + b1·sin 2πτ + a2·cos 4πτ + b2·sin 4πτ.
 * The globe shader evaluates the same formula per pixel; the graphs use it only
 * for payloads that predate the daily tables (see
 * sea-surface-temp-viz/doc/baselines.md).
 */
export function seasonalOffset(coefficients: number[], doy: number): number {
  const angle = 2 * Math.PI * yearFraction(doy);
  const [a0, a1, b1, a2, b2] = coefficients;
  return (
    a0 + a1 * Math.cos(angle) + b1 * Math.sin(angle)
    + a2 * Math.cos(2 * angle) + b2 * Math.sin(2 * angle)
  );
}

export interface BaselinedSeries {
  series: DatasetSeries;
  // The baseline `series` is actually measured against — the reference when
  // the payload has no offsets for the one requested (raw datasets, or JSON
  // exported before baselines existed).
  baseline: BaselineId;
}

const rebaselined = new WeakMap<DatasetSeries, Map<BaselineId, DatasetSeries>>();

/** The offset to add on each leap-aligned day of year to re-baseline `series`. */
function dailyOffsets(series: DatasetSeries, baseline: BaselineId): number[] | undefined {
  if (baseline === REFERENCE_BASELINE) return undefined;
  const daily = series.baseline_daily_offsets?.[baseline];
  if (daily) return daily;
  const coefficients = series.baseline_offsets?.[baseline];
  return coefficients && Array.from({ length: 366 }, (_, doy) => seasonalOffset(coefficients, doy));
}

/** `series` re-measured against `baseline` by adding its daily offsets. */
export function withBaseline(series: DatasetSeries, baseline: BaselineId): BaselinedSeries {
  const offsets = dailyOffsets(series, baseline);
  if (!offsets) return { series, baseline: REFERENCE_BASELINE };

  let byBaseline = rebaselined.get(series);
  if (!byBaseline) rebaselined.set(series, (byBaseline = new Map()));
  let shifted = byBaseline.get(baseline);
  if (!shifted) {
    shifted = {
      dates: series.dates,
      values: series.values.map(
        (v, i) => v + offsets[leapAlignedDayOfYear(series.dates[i])],
      ),
    };
    byBaseline.set(baseline, shifted);
  }
  return { series: shifted, baseline };
}

/** Whether the latest value is higher than every earlier one: a new all-time
 * high for the series, not just a record for its day of year. */
export function latestIsRecord(values: number[]): boolean {
  const latest = values.at(-1);
  if (latest === undefined || !Number.isFinite(latest)) return false;
  return values.length > 1 && values.slice(0, -1).every((v) => !(v >= latest));
}

// Regions that carry only one variable; mirrors `variables` in
// sea-surface-temp-viz/regions.py. A whole-globe SST mean would be mostly
// masked sea ice near the poles, so "world" exists for air temp only.
const REGION_VARIABLES: Partial<Record<string, Variable>> = { world: 't2m' };

// Display order for regions: the global means first (most familiar), then the
// other bbox regions, then ocean basins. Unrecognized IDs go last, by name.
const REGION_ORDER = [
  'world', 'global', 'trop', 'n_hemi', 's_hemi', 'nino_3_4',
  'pacific', 'atlantic', 'indian', 'arctic', 'antarctic',
];

/** Comparator putting region IDs in display order. */
export function byRegionOrder(a: string, b: string): number {
  const rank = (id: string) => {
    const i = REGION_ORDER.indexOf(id);
    return i === -1 ? REGION_ORDER.length : i;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

/** Whether the pipeline publishes `dataset` for `region`. */
export function regionHasDataset(region: string, dataset: DatasetId): boolean {
  const only = REGION_VARIABLES[region];
  return !only || only === variableOf(dataset);
}

// Day-of-year (leap-aligned) → "Mon D" label.
export function dayLabel(doy: number): string {
  const refStart = Date.UTC(2000, 0, 1); // 2000 is a leap year
  const date = new Date(refStart + doy * 86400000);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

// A temperature reading as the Trends chart labels it: three decimals, since
// records and day-to-day changes often differ only in the third.
export function tempLabel(value: number): string {
  return `${value.toFixed(3)}°C`;
}

// Linear interpolation between two color stops in CSS hex. Sufficient for the
// year-gradient; not perceptually uniform but visually acceptable for the
// 44-year fade.
export function lerpHex(a: string, b: string, t: number): string {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const out = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}

function parseHex(c: string): [number, number, number] {
  const h = c.trim().replace(/^#/, '');
  const full = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.padEnd(6, '0');
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function readVar(name: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function readThemeColors(): ThemeColors {
  return {
    yearOld: readVar('--year-old', '#cccccc'),
    yearRecent: readVar('--year-recent', '#1a3a96'),
    yearCurrent: readVar('--year-current', '#d92020'),
    yearPrev: readVar('--year-prev', '#c66400'),
    yearPrev2: readVar('--year-prev2', '#1f7a3a'),
    yearRecord: readVar('--year-record', '#000000'),
    axis: readVar('--chart-axis', 'rgba(0,0,0,0.4)'),
    grid: readVar('--chart-grid', 'rgba(0,0,0,0.08)'),
    text: readVar('--chart-text', 'rgba(0,0,0,0.8)'),
    subtitle: readVar('--chart-subtitle', 'rgba(0,0,0,0.55)'),
    tooltipBg: readVar('--chart-tooltip-bg', 'rgba(255,255,255,0.96)'),
    tooltipBorder: readVar('--chart-tooltip-border', 'rgba(0,0,0,0.18)'),
  };
}

// Whole calendar days between two 'YYYY-MM-DD' strings (b - a).
function calendarDaysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

// Group a (dates, values) series into per-year arrays of [day-of-year, value]
// points, sorted oldest year first. Where consecutive days are missing — a
// dropped/unavailable date, or a NaN value filtered out below — a [doy, null]
// break is inserted so the renderer shows a gap instead of interpolating a
// straight line across it. Gap detection uses real calendar dates, not the
// day-of-year delta, so the legitimate non-leap-year Feb 28 → Mar 1 jump
// (leap-aligned doy 58 → 60) is not mistaken for a gap.
//
// `preliminaryFrom` is the payload's per-source date from which values are
// still provisional; each year records where that tail starts so renderers can
// draw it dotted.
export function groupByYear(series: DatasetSeries, preliminaryFrom?: string): YearSeries[] {
  const byYear = new Map<number, { doy: number; value: number; date: string }[]>();
  for (let i = 0; i < series.dates.length; i++) {
    const date = series.dates[i];
    const value = series.values[i];
    if (!Number.isFinite(value)) continue;
    const year = Number(date.slice(0, 4));
    const doy = leapAlignedDayOfYear(date);
    const arr = byYear.get(year) ?? [];
    arr.push({ doy, value, date });
    byYear.set(year, arr);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => a - b)
    .map(([year, pts]) => {
      pts.sort((p, q) => p.doy - q.doy);
      const data: [number, number | null][] = [];
      let prelimIndex = -1;
      for (let i = 0; i < pts.length; i++) {
        if (i > 0 && calendarDaysBetween(pts[i - 1].date, pts[i].date) > 1) {
          data.push([pts[i - 1].doy + 1, null]);
        }
        if (prelimIndex === -1 && preliminaryFrom && pts[i].date >= preliminaryFrom) {
          prelimIndex = data.length;
        }
        data.push([pts[i].doy, pts[i].value]);
      }
      return { year, data, prelimIndex };
    });
}
