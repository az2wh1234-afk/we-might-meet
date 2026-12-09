/** Turns the anonymous event rows into per-participant summaries and per-start-spot statistics. Pure, so it is unit-tested. */
export type EventRow = { created_at: string; run: number; pid: string; layer: number | null; event: string; meta: Record<string, unknown> | null };
export const SAMPLE_S = 10; // walk_sample interval used by the participant app
export type Outcome = 'reached' | 'left early' | 'session ended' | 'dropped';
export type Summary = {
  run: number; pid: string; layer: 0 | 1; spot: string; device: string; started: boolean; durS: number; outcome: Outcome;
  reached: boolean; timeToReachS: number | null; stage2AtS: number | null; metOther: boolean; minPeerM: number | null; maxProximity: number;
  collectiveS: number; gpsWeakPct: number | null; avgSpeed: number | null; audioBlocked: number; backgrounded: number; backgroundS: number;
  connLost: number; connDownS: number; compassOk: boolean | null; samples: number;
};
export type Sample = { run: number; pid: string; layer: 0 | 1; spot: string; t_s: number; d: number | null; v: number | null; g: boolean | null; n: number | null; c: string | null; s: number | null; p: number | null };
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const round = (x: number, k = 1) => Math.round(x * 10 ** k) / 10 ** k;

type Group = { run: number; pid: string; layer: 0 | 1; rows: (EventRow & { t: number })[] };
function groupRows(rows: EventRow[]): Group[] {
  const m = new Map<string, Group>();
  for (const r of rows) {
    const t = Date.parse(r.created_at); if (!Number.isFinite(t)) continue;
    const k = `${r.run}|${r.pid}`; let g = m.get(k);
    if (!g) { g = { run: r.run, pid: r.pid, layer: r.layer === 1 ? 1 : 0, rows: [] }; m.set(k, g); }
    g.rows.push({ ...r, t });
  }
  for (const g of m.values()) g.rows.sort((a, b) => a.t - b.t);
  return [...m.values()];
}

export function summarize(rows: EventRow[]): { summaries: Summary[]; samples: Sample[] } {
  const summaries: Summary[] = []; const samples: Sample[] = [];
  for (const g of groupRows(rows)) {
    const ev = (name: string) => g.rows.filter(r => r.event === name);
    const joined = ev('joined')[0];
    const spot = typeof joined?.meta?.spot === 'string' ? joined.meta.spot : '';
    const device = typeof joined?.meta?.dev === 'string' ? joined.meta.dev : '';
    const start = ev('audio_activated')[0]?.t ?? null;
    const last = g.rows[g.rows.length - 1].t;
    const reachedAt = ev('destination_reached')[0]?.t ?? null;
    const stage2At = ev('stage2_entered')[0]?.t ?? null;
    const walk = ev('walk_sample');
    const ds = walk.map(w => w.meta ?? {});
    const withG = ds.filter(m => typeof m.g === 'boolean');
    const moving = ds.map(m => num(m.v)).filter((v): v is number => v !== null && v >= 0.3);
    const peers = ds.map(m => num(m.n)).filter((v): v is number => v !== null);
    const prox = ds.map(m => num(m.p) ?? 0);
    const collectiveEvents = g.rows.some(r => r.event === 'collective_transition_started' || r.event === 'collective_full_entered');
    const returned = ev('returned'), restored = ev('connection_restored');
    const reached = reachedAt !== null;
    const outcome: Outcome = reached ? 'reached' : (ev('left_early').length || ev('left_waiting').length) ? 'left early' : ev('experience_ended').length ? 'session ended' : 'dropped';
    summaries.push({
      run: g.run, pid: g.pid, layer: g.layer, spot, device, started: start !== null,
      durS: start === null ? 0 : Math.round((last - start) / 1000), outcome, reached,
      timeToReachS: reachedAt !== null && start !== null ? Math.round((reachedAt - start) / 1000) : null,
      stage2AtS: stage2At !== null && start !== null ? Math.round((stage2At - start) / 1000) : null,
      metOther: collectiveEvents || ds.some(m => m.c === 'transition' || m.c === 'full'),
      minPeerM: peers.length ? Math.min(...peers) : null, maxProximity: prox.length ? round(Math.max(...prox), 2) : 0,
      collectiveS: ds.filter(m => m.c === 'full').length * SAMPLE_S,
      gpsWeakPct: withG.length ? Math.round((withG.filter(m => m.g === false).length / withG.length) * 100) : null,
      avgSpeed: moving.length ? round(moving.reduce((a, b) => a + b, 0) / moving.length, 2) : null,
      audioBlocked: ev('audio_blocked').length, backgrounded: returned.length,
      backgroundS: returned.reduce((a, r) => a + (num(r.meta?.away_s) ?? 0), 0),
      connLost: restored.length, connDownS: restored.reduce((a, r) => a + (num(r.meta?.down_s) ?? 0), 0),
      compassOk: (() => { const c = ev('compass_status')[0]; return typeof c?.meta?.ok === 'boolean' ? c.meta.ok : null; })(),
      samples: walk.length,
    });
    for (const w of walk) {
      const m = w.meta ?? {};
      samples.push({ run: g.run, pid: g.pid, layer: g.layer, spot, t_s: Math.round((w.t - (start ?? w.t)) / 1000), d: num(m.d), v: num(m.v),
        g: typeof m.g === 'boolean' ? m.g : null, n: num(m.n), c: typeof m.c === 'string' ? m.c : null, s: num(m.s), p: num(m.p) });
    }
  }
  return { summaries, samples };
}

export type SpotStat = { layer: 0 | 1; spot: string; joined: number; started: number; reached: number; reachedPct: number | null; medianReachS: number | null;
  metOtherPct: number | null; leftEarly: number; avgGpsWeakPct: number | null };
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2); };
const mean = (a: number[]) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);

/** One row per (layer, spot) plus the order layer 01 spots, then layer 02 spots. Percentages are of participants whose experience started. */
export function bySpot(sums: Summary[]): SpotStat[] {
  const m = new Map<string, Summary[]>();
  for (const s of sums) { const k = `${s.layer}|${s.spot}`; m.set(k, [...(m.get(k) ?? []), s]); }
  return [...m.entries()].map(([k, list]) => {
    const [l, ...rest] = k.split('|'); const started = list.filter(s => s.started);
    return {
      layer: (l === '1' ? 1 : 0) as 0 | 1, spot: rest.join('|'), joined: list.length, started: started.length, reached: started.filter(s => s.reached).length,
      reachedPct: started.length ? Math.round((started.filter(s => s.reached).length / started.length) * 100) : null,
      medianReachS: median(started.map(s => s.timeToReachS).filter((v): v is number => v !== null)),
      metOtherPct: started.length ? Math.round((started.filter(s => s.metOther).length / started.length) * 100) : null,
      leftEarly: list.filter(s => s.outcome === 'left early').length,
      avgGpsWeakPct: mean(started.map(s => s.gpsWeakPct).filter((v): v is number => v !== null)),
    };
  }).sort((a, b) => a.layer - b.layer || a.spot.localeCompare(b.spot));
}
