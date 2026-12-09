import { DEFAULT_CONFIG, mergeConfig, type Config } from '../src/lib/config';
import { filterCutoffHz } from '../src/lib/filter';
import { ExperienceModel } from '../src/lib/model';
import { offsetLatLon } from '../src/lib/geo';
let fails = 0;
const ok = (name: string, cond: boolean, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;
const D = DEFAULT_CONFIG;
const fp = (c: Config) => ({ stillHz: c.filterStillHz, speedStart: c.filterSpeedStart, speedFull: c.filterSpeedFull });
const orig = (speed: number) => 180 * Math.pow(14000 / 180, 0.2 + 0.8 * Math.min(1, Math.max(0, speed) / 2)); // the previous hard-coded curve

// Filter: defaults reproduce the old behaviour
for (const v of [0, 0.3, 0.7, 1, 1.5, 2, 3]) ok(`default filter equals original curve at ${v} m/s`, near(filterCutoffHz(v, fp(D)) / orig(v), 1, 0.002), `${filterCutoffHz(v, fp(D)).toFixed(0)} Hz`);
// Filter: new controls
const slow = { stillHz: 200, speedStart: 1, speedFull: 3 };
ok('below start speed the filter stays at the still cutoff', near(filterCutoffHz(0.5, slow), 200) && near(filterCutoffHz(1, slow), 200));
ok('at full speed the filter is fully open (14 kHz)', near(filterCutoffHz(3, slow), 14000) && near(filterCutoffHz(9, slow), 14000));
ok('midway speed is the geometric midpoint (log interpolation)', near(filterCutoffHz(2, slow) / Math.sqrt(200 * 14000), 1, 1e-9));
ok('stronger filter (lower still cutoff) is darker when standing', filterCutoffHz(0, { ...slow, stillHz: 150 }) < filterCutoffHz(0, { ...slow, stillHz: 900 }));
let mono = true; for (let v = 0; v < 4; v += 0.05) if (filterCutoffHz(v + 0.05, slow) < filterCutoffHz(v, slow)) mono = false;
ok('cutoff never decreases as speed rises', mono);
ok('degenerate range (full <= start) gives finite values', Number.isFinite(filterCutoffHz(1, { stillHz: 300, speedStart: 2, speedFull: 2 })) && Number.isFinite(filterCutoffHz(-1, slow)));

// mergeConfig: old sessions (saved before these parameters existed) keep the old behaviour; bad values are clamped
const old = mergeConfig({ stage2Distance: 80, ownColor: '#112233' });
ok('old session config gets default base light + filter values', old.walkLightBase === 0.3 && old.walkLightGain === 0.35 && old.filterStillHz === 430 && old.filterSpeedStart === 0 && old.filterSpeedFull === 2);
ok('old session config keeps its own values', old.stage2Distance === 80 && old.ownColor === '#112233');
const wild = mergeConfig({ walkLightBase: 5, filterStillHz: 1, filterSpeedStart: 3, filterSpeedFull: 0.5 });
ok('out-of-range values are clamped', wild.walkLightBase === 1 && wild.filterStillHz === 100);
ok('speedFull is kept above speedStart', wild.filterSpeedFull >= wild.filterSpeedStart + 0.1 - 1e-9, `start ${wild.filterSpeedStart} full ${wild.filterSpeedFull}`);

// Walking light: base brightness and growth toward the destination are configurable
const dest = { lat: 41.8268, lon: -71.4025 };
function walk(cfg: Config, dist: number) {
  const m = new ExperienceModel(cfg); let o = null as ReturnType<ExperienceModel['update']> | null;
  for (let t = 0; t <= 30; t += 0.25) {
    const d = t < 2 ? 200 : dist; const me = offsetLatLon(dest, d, 90);
    o = m.update({ fix: { ...me, accuracy: 6 }, fixAgeS: 0, speed: 1.4, heading: null, headingReliable: false, dest, peers: [] }, t * 1000);
  }
  return o!.walkLevel;
}
ok('default start brightness is 0.30 (unchanged)', near(walk(D, 200), 0.3, 0.01), String(walk(D, 200).toFixed(3)));
ok('default grows toward the destination (0.30 → ~0.65)', walk(D, 40) > 0.5 && walk(D, 40) <= 0.65 + 0.01, String(walk(D, 40).toFixed(3)));
ok('higher base brightness raises the starting light', near(walk({ ...D, walkLightBase: 0.6 }, 200), 0.6, 0.01));
ok('gain 0 keeps brightness constant while approaching', near(walk({ ...D, walkLightGain: 0 }, 40), 0.3, 0.01));
ok('base + gain cannot exceed 1', walk({ ...D, walkLightBase: 1, walkLightGain: 1 }, 40) <= 1);
ok('base 0 allows a fully dark start', walk({ ...D, walkLightBase: 0 }, 200) < 0.02);

console.log(fails ? `\n${fails} FAILED` : '\nAll config checks passed'); process.exit(fails ? 1 : 0);
