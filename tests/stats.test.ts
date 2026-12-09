import { bySpot, summarize, type EventRow } from '../src/lib/stats';
import { joinSpots, parseSpots, readSpotParam, spotUrl } from '../src/lib/spots';
import { toCsv } from '../src/lib/csv';
let fails = 0;
const ok = (name: string, cond: boolean, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };

// spots
ok('parseSpots trims, dedupes, drops blanks', JSON.stringify(parseSpots('  Library steps \n\nMain St\r\nLibrary   steps\n')) === JSON.stringify(['Library steps', 'Main St']));
ok('parseSpots limits length', parseSpots('x'.repeat(80))[0].length === 40);
ok('joinSpots empty → null', joinSpots([]) === null && joinSpots(['a', 'b']) === 'a\nb');
ok('spotUrl tags the link and encodes the name', spotUrl('https://x.app', 'ABC', 'a', 'Library steps & café') === 'https://x.app/j/ABC/a?s=Library%20steps%20%26%20caf%C3%A9');
ok('untagged link stays as before', spotUrl('https://x.app', 'ABC', 'b', null) === 'https://x.app/j/ABC/b');
ok('readSpotParam round-trips', readSpotParam('?s=Library%20steps%20%26%20caf%C3%A9') === 'Library steps & café' && readSpotParam('') === '' && readSpotParam('?s=%20%20') === '');

// fabricate events for 4 participants over one run
let clock = Date.parse('2026-12-12T15:00:00Z'); const rows: EventRow[] = [];
const add = (pid: string, layer: number, event: string, atS: number, meta: Record<string, unknown> = {}) => rows.push({ created_at: new Date(clock + atS * 1000).toISOString(), run: 1, pid, layer, event, meta });
function walker(pid: string, layer: number, spot: string | null, opts: { reachAtS?: number; leaveAtS?: number; endAtS?: number; weak?: boolean; peerAtS?: number }) {
  add(pid, layer, 'session_joined', 0); add(pid, layer, 'joined', 1, spot === null ? { dev: 'ios' } : { spot, dev: 'ios' });
  add(pid, layer, 'audio_activated', 5, { ctx: 'running' }); add(pid, layer, 'stage2_entered', 65, { dist: 60 }); add(pid, layer, 'compass_status', 15, { ok: true });
  const stop = opts.reachAtS ?? opts.leaveAtS ?? opts.endAtS ?? 100;
  for (let t = 15, d = 200; t <= stop; t += 10, d = Math.max(0, d - 10)) {
    const peer = opts.peerAtS !== undefined && t >= opts.peerAtS;
    add(pid, layer, 'walk_sample', t, { d, v: t % 20 === 5 ? 0 : 1.4, g: opts.weak ? t % 20 !== 5 : true, n: peer ? 15 : null, c: peer ? 'full' : 'none', s: 2, p: peer ? 1 : 0, a: false });
  }
  if (opts.reachAtS !== undefined) add(pid, layer, 'destination_reached', opts.reachAtS);
  if (opts.leaveAtS !== undefined) add(pid, layer, 'left_early', opts.leaveAtS);
  if (opts.endAtS !== undefined) add(pid, layer, 'experience_ended', opts.endAtS);
}
walker('p1', 0, 'Library', { reachAtS: 305, peerAtS: 95 });
walker('p2', 0, 'Library', { reachAtS: 205 });
walker('p3', 0, 'Library', { leaveAtS: 55 });
walker('p4', 1, 'Park', { endAtS: 125, weak: true });
walker('p5', 1, null, { reachAtS: 105 });
add('p5', 1, 'audio_blocked', 40); add('p5', 1, 'returned', 60, { away_s: 12 }); add('p5', 1, 'connection_restored', 70, { down_s: 9 });
add('p6', 0, 'session_joined', 0); add('p6', 0, 'joined', 1, { spot: 'Library', dev: 'android' }); add('p6', 0, 'left_waiting', 20);

const { summaries, samples } = summarize(rows);
const S = (pid: string) => summaries.find(s => s.pid === pid)!;
ok('one summary per participant', summaries.length === 6);
ok('spot tag and layer come from the joined event', S('p1').spot === 'Library' && S('p1').layer === 0 && S('p4').spot === 'Park' && S('p4').layer === 1 && S('p5').spot === '');
ok('reached + time to reach measured from experience start', S('p1').reached && S('p1').timeToReachS === 300 && S('p2').timeToReachS === 200, `${S('p1').timeToReachS}/${S('p2').timeToReachS}`);
ok('outcomes', S('p1').outcome === 'reached' && S('p3').outcome === 'left early' && S('p4').outcome === 'session ended' && S('p6').outcome === 'left early');
ok('waiting-room leaver counts as joined but not started', !S('p6').started && S('p6').durS === 0);
ok('met other layer detected from samples', S('p1').metOther && !S('p2').metOther && S('p1').minPeerM === 15 && S('p2').minPeerM === null);
ok('time in collective state = samples × 10 s', S('p1').collectiveS === 220, String(S('p1').collectiveS));
const weak = S('p4').gpsWeakPct ?? -1;
ok('GPS weak % from samples', weak > 40 && S('p2').gpsWeakPct === 0, String(weak));
ok('avg walking speed ignores standing samples', S('p2').avgSpeed === 1.4);
ok('audio / background / connection counters', S('p5').audioBlocked === 1 && S('p5').backgrounded === 1 && S('p5').backgroundS === 12 && S('p5').connLost === 1 && S('p5').connDownS === 9);
ok('compass flag and stage-2 time', S('p1').compassOk === true && S('p1').stage2AtS === 60);
ok('walk samples flattened with time since start', samples.length > 20 && samples.every(x => typeof x.t_s === 'number') && samples.find(x => x.pid === 'p2')!.t_s === 10);

const st = bySpot(summaries); const lib = st.find(x => x.spot === 'Library')!;
ok('per-spot: Library joined 4 / started 3 / reached 2', lib.joined === 4 && lib.started === 3 && lib.reached === 2 && lib.reachedPct === 67, JSON.stringify(lib));
ok('per-spot: median time to reach', lib.medianReachS === 250, String(lib.medianReachS));
ok('per-spot: left early counts waiting-room and mid-walk leavers', lib.leftEarly === 2);
ok('per-spot: Park (Layer 02) and untagged are separate rows, layers sorted first', st.length === 3 && st[0].layer === 0 && st.some(x => x.spot === 'Park' && x.layer === 1 && x.reached === 0) && st.some(x => x.spot === '' && x.reached === 1));
ok('different runs never mix', summarize([...rows, { ...rows[0], run: 2 }]).summaries.length === 7);

const csv = toCsv([{ a: 'x,y', b: 'say "hi"', c: { k: 1 }, d: null }], ['a', 'b', 'c', 'd']);
ok('csv quoting', csv === 'a,b,c,d\r\n"x,y","say ""hi""","{""k"":1}",');
console.log(fails ? `\n${fails} FAILED` : '\nAll stats checks passed'); process.exit(fails ? 1 : 0);
