import { driveMinutesForRoadKm, roadKmBetween } from "./mobileService";
import { bestOrder, routeKm, type Point } from "./routePlan";

/*
 * "Optimize my route" (mobile groomers, Pro): a shorter driving order for
 * one day, with new appointment times the groomer can propose to clients.
 * Pure, safe in the browser and on the server.
 *
 * Rules:
 * - Only from MIN_DAYS_AHEAD days before the day, so clients can answer.
 * - No client is asked to move more than MAX_SHIFT_MINUTES.
 * - The day never starts earlier than it does now, and stays inside the
 *   working hours (the weekly schedule when set).
 * - Visits without a map location, at the groomer's place, done, or
 *   "keep this time" (ticked off by the groomer) never move.
 * - Times are on the quarter hour; between two visits there is at least
 *   the estimated drive between them (same estimate as travel fees).
 * Times are minutes after midnight, business-local.
 */

export const MIN_DAYS_AHEAD = 3;
export const MAX_SHIFT_MINUTES = 120;
export const ROUND_MINUTES = 15;
const MAX_PERMUTE = 8; // every order up to 8 stops (40,320), a shortlist above

export type OptStop = {
  id: string;
  start: number; // minutes after midnight
  duration: number;
  point: Point | null; // null: not on the map (never moves)
  canMove: boolean; // false: at your place, done, or kept by the groomer
};

export type OptInput = {
  base: Point | null;
  stops: OptStop[];
  // Working hours for that day (minutes); null: no weekly schedule.
  window: { start: number; end: number } | null;
};

export type OptChange = {
  id: string;
  oldStart: number;
  newStart: number;
  shift: number; // minutes, + later / - earlier
};

export type OptResult = {
  kmBefore: number;
  kmAfter: number;
  savedKm: number;
  savedPct: number;
  driveBefore: number; // minutes of driving (estimate)
  driveAfter: number;
  order: string[]; // stop ids on the route, new order
  changes: OptChange[]; // only stops whose time changes
};

export type SavingTier = "great" | "good" | "small";

/* Colour of the saving: green worth it, amber maybe, grey not worth asking. */
export function savingTier(savedKm: number, savedPct: number): SavingTier {
  if (savedKm >= 10 || (savedKm >= 5 && savedPct >= 20)) return "great";
  if (savedKm >= 3) return "good";
  return "small";
}

const roundUp = (m: number) => Math.ceil(m / ROUND_MINUTES) * ROUND_MINUTES;
const hop = (a: Point | null, b: Point | null) => (a && b ? driveMinutesForRoadKm(roadKmBetween(a, b)) : 0);

type Timed = { id: string; start: number; duration: number; point: Point | null };
type GapFn = (a: Timed, b: Timed) => number;

/*
 * Minutes needed between two visits: the drive estimate, but never more
 * than the gap the groomer already has between them today (their own
 * schedule shows that gap works), so the current day always fits.
 */
function gapRule(visits: Timed[]): GapFn {
  const sorted = [...visits].sort((a, b) => a.start - b.start);
  const allowed = new Map<string, number>();
  for (let i = 0; i + 1 < sorted.length; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    allowed.set(`${a.id}>${b.id}`, Math.max(0, b.start - (a.start + a.duration)));
  }
  return (a, b) => {
    const drive = hop(a.point, b.point);
    const own = allowed.get(`${a.id}>${b.id}`);
    return own === undefined ? drive : Math.min(drive, own);
  };
}
const driveOf = (km: number) => Math.round((km / 40) * 60);

/* First day the optimizer can be used: today + MIN_DAYS_AHEAD (YYYY-MM-DD). */
export function firstOptimizableDate(today: string): string {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + MIN_DAYS_AHEAD);
  return d.toISOString().slice(0, 10);
}

/*
 * Times for one order of the route stops, or null if it can't be done.
 * "keep" mode leaves a stop at its own time whenever that still works
 * (fewer clients to ask); "pack" mode starts each one as early as allowed.
 */
function scheduleOrder(
  order: OptStop[],
  input: OptInput,
  blocks: { start: number; end: number }[],
  dayStart: number,
  gapOf: GapFn,
  mode: "keep" | "pack"
): Map<string, number> | null {
  const times = new Map<string, number>();
  const dayEnd = input.window ? Math.max(input.window.end, ...order.map((s) => s.start + s.duration)) : 24 * 60;
  let prevEnd = -Infinity;

  for (let i = 0; i < order.length; i++) {
    const s = order[i];
    const gap = i === 0 ? 0 : gapOf(order[i - 1], s);
    const ready = i === 0 ? dayStart : prevEnd + gap;

    let start: number;
    if (!s.canMove) {
      if (s.start < ready) return null;
      start = s.start;
    } else {
      let earliest = roundUp(Math.max(ready, dayStart, s.start - MAX_SHIFT_MINUTES));
      // Step past visits that never move and have no place on the map.
      for (let guard = 0; guard < 20; guard++) {
        const hit = blocks.find((b) => earliest < b.end && earliest + s.duration > b.start);
        if (!hit) break;
        earliest = roundUp(hit.end);
      }
      const ownFits =
        s.start >= earliest && !blocks.some((b) => s.start < b.end && s.start + s.duration > b.start);
      start = mode === "keep" && ownFits ? s.start : earliest;
      if (start > s.start + MAX_SHIFT_MINUTES || start + s.duration > dayEnd) return null;
    }

    times.set(s.id, start);
    prevEnd = start + s.duration;
  }
  return times;
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items.slice();
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const p of permutations(rest)) yield [items[i], ...p];
  }
}

export function optimizeRoute(input: OptInput): OptResult | null {
  const route = input.stops.filter((s) => s.point).sort((a, b) => a.start - b.start);
  if (route.length < 2) return null;
  const blocks = input.stops.filter((s) => !s.point).map((s) => ({ start: s.start, end: s.start + s.duration }));
  const dayStart = Math.min(...route.map((s) => s.start));

  const kmOf = (o: OptStop[]) => routeKm(input.base, o.map((s) => s.point!));
  const kmBefore = kmOf(route);
  const gapOf = gapRule(input.stops);

  type Plan = { order: OptStop[]; times: Map<string, number>; km: number; moved: number; shift: number };
  // Shortest drive first; then the fewest clients to ask; then the smallest moves.
  const better = (a: Plan, b: Plan | null) =>
    !b ||
    a.km < b.km - 0.05 ||
    (Math.abs(a.km - b.km) <= 0.05 && (a.moved < b.moved || (a.moved === b.moved && a.shift < b.shift)));

  const evaluate = (order: OptStop[], bound: Plan | null): Plan | null => {
    const km = kmOf(order);
    if (bound && km > bound.km + 0.05) return null;
    let best: Plan | null = null;
    for (const mode of ["keep", "pack"] as const) {
      const times = scheduleOrder(order, input, blocks, dayStart, gapOf, mode);
      if (!times) continue;
      let moved = 0;
      let shift = 0;
      for (const s of order) {
        const d = Math.abs((times.get(s.id) ?? s.start) - s.start);
        if (d) moved++;
        shift += d;
      }
      const plan = { order, times, km, moved, shift };
      if (better(plan, best)) best = plan;
    }
    return best;
  };

  // Today's order always works (it's the groomer's own schedule).
  let pick: Plan | null = evaluate(route, null);

  if (route.length <= MAX_PERMUTE) {
    // A normal day: try every order.
    for (const order of permutations(route)) {
      const plan = evaluate(order, pick);
      if (plan && better(plan, pick)) pick = plan;
    }
  } else {
    // A busy day: start from today's order and the shortest one, and keep
    // reversing / moving stops while the drive gets shorter.
    const shortest = bestOrder(input.base, route.map((s) => s.point!)).map((i) => route[i]);
    const seed = evaluate(shortest, null);
    if (seed && better(seed, pick)) pick = seed;
    for (let round = 0; round < 200 && pick; round++) {
      const cur: Plan = pick;
      let next: Plan | null = null;
      const n = cur.order.length;
      for (let i = 0; i < n - 1 && !next; i++) {
        for (let j = i + 1; j < n && !next; j++) {
          const reversed = [...cur.order.slice(0, i), ...cur.order.slice(i, j + 1).reverse(), ...cur.order.slice(j + 1)];
          const movedOne = [...cur.order];
          movedOne.splice(j, 0, movedOne.splice(i, 1)[0]);
          for (const order of [reversed, movedOne]) {
            const plan = evaluate(order, cur);
            if (plan && plan.km < cur.km - 0.05) {
              next = plan;
              break;
            }
          }
        }
      }
      if (!next) break;
      pick = next;
    }
  }
  if (!pick) return null;

  const kmAfter = Math.round(pick.km * 10) / 10;
  const savedKm = Math.max(0, Math.round((kmBefore - kmAfter) * 10) / 10);
  const changes: OptChange[] = route
    .map((s) => ({ id: s.id, oldStart: s.start, newStart: pick!.times.get(s.id) ?? s.start, shift: 0 }))
    .filter((c) => c.newStart !== c.oldStart)
    .map((c) => ({ ...c, shift: c.newStart - c.oldStart }));

  return {
    kmBefore,
    kmAfter,
    savedKm,
    savedPct: kmBefore > 0 ? Math.round((savedKm / kmBefore) * 100) : 0,
    driveBefore: driveOf(kmBefore),
    driveAfter: driveOf(kmAfter),
    order: pick.order.map((s) => s.id),
    // Under 1 km isn't worth asking anyone to move.
    changes: savedKm >= 1 ? changes : [],
  };
}

/*
 * Accepted moves that can be applied now. A move waits while it would
 * clash with a visit that hasn't moved yet (e.g. two clients swapping
 * times: both must accept). Checks the whole day as it would be:
 * no overlap, and the drive between consecutive visits fits.
 */
export type DayVisit = { id: string; start: number; duration: number; point: Point | null };

export function applicableMoves(day: DayVisit[], accepted: Map<string, number>): Set<string> {
  const gapOf = gapRule(day);
  let movable = new Set([...accepted.keys()].filter((id) => day.some((v) => v.id === id)));
  for (let guard = 0; guard < 50; guard++) {
    const placed = day
      .map((v) => ({ ...v, start: movable.has(v.id) ? accepted.get(v.id)! : v.start }))
      .sort((a, b) => a.start - b.start);
    const bad = new Set<string>();
    // In time order, each visit must end (plus the drive) before the next starts.
    for (let i = 0; i + 1 < placed.length; i++) {
      const a = placed[i];
      const b = placed[i + 1];
      if (b.start >= a.start + a.duration + gapOf(a, b)) continue;
      if (movable.has(a.id)) bad.add(a.id);
      if (movable.has(b.id)) bad.add(b.id);
    }
    if (!bad.size) return movable;
    movable = new Set([...movable].filter((id) => !bad.has(id)));
  }
  return movable;
}
