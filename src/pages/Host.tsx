import { useCallback, useEffect, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { ConfigForm } from '../components/ConfigForm';
import { DEFAULT_CONFIG, mergeConfig, type Config } from '../lib/config';
import { downloadText, toCsv } from '../lib/csv';
import { go } from '../nav';
import { joinSpots, parseSpots, slug, spotUrl } from '../lib/spots';
import { bySpot, summarize } from '../lib/stats';
import { adminOverview, configured, createHostSession, errText, fetchEvents, getHostSession, hostAuth, listSessions, sessionAction, updateHostSession, type HostSession, type Overview } from '../lib/supabase';

/** Gate for every artist page: password login + membership in cm2_admins (enforced by the database, not just the UI). */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'checking' | 'login' | 'denied' | 'ok' | 'config'>('checking');
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [err, setErr] = useState('');
  const check = useCallback(async () => {
    if (!configured) { setState('config'); return; }
    try { if (!(await hostAuth.hasSession())) { setState('login'); return; } setState((await hostAuth.isAdmin()) ? 'ok' : 'denied'); }
    catch (e) { setErr(errText(e)); setState('login'); }
  }, []);
  useEffect(() => { void check(); }, [check]);
  if (state === 'ok') return <>{children}</>;
  return (
    <main className="host narrow">
      <h1>Collective Music · Artist</h1>
      {state === 'checking' && <p className="muted">Checking access…</p>}
      {state === 'config' && <p className="error">Supabase environment variables are missing (see README_V20.md).</p>}
      {state === 'denied' && <div><p className="error">This account is not authorised as an artist. Add it to cm2_admins (README_V20.md, step 3).</p><button onClick={() => void hostAuth.signOut().then(check)}>Sign out</button></div>}
      {state === 'login' && (
        <form onSubmit={e => { e.preventDefault(); setErr(''); void hostAuth.signIn(email, password).then(check).catch(x => setErr(errText(x))); }}>
          <label>Email<input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
          <label>Password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
          <button className="solid" type="submit">Sign in</button>
          {err && <p className="error">{err}</p>}
        </form>
      )}
    </main>
  );
}

export function HostHome() {
  const [rows, setRows] = useState<HostSession[]>([]); const [name, setName] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { void listSessions().then(setRows).catch(e => setErr(errText(e))); }, []);
  return (
    <main className="host">
      <header className="bar"><h1>Sessions</h1><span><button onClick={() => go('/test')}>Test mode</button> <button onClick={() => void hostAuth.signOut().then(() => window.location.assign('/host'))}>Sign out</button></span></header>
      <form className="row" onSubmit={e => { e.preventDefault(); setErr(''); void createHostSession(name).then(s => go(`/host/${s.id}`)).catch(x => setErr(errText(x))); }}>
        <input placeholder="New session name" value={name} onChange={e => setName(e.target.value)} />
        <button className="solid" type="submit">Create session</button>
      </form>
      {err && <p className="error">{err}</p>}
      <table><thead><tr><th>Name</th><th>Code</th><th>Status</th><th>Destination</th><th>Created</th></tr></thead>
        <tbody>{rows.map(r => (
          <tr key={r.id} className="link" onClick={() => go(`/host/${r.id}`)}>
            <td>{r.name}</td><td>{r.code}</td><td><span className={`pill ${r.status}`}>{r.status}</span></td>
            <td>{r.dest_lat !== null ? `${r.dest_name || 'unnamed'} (${r.dest_lat.toFixed(5)}, ${r.dest_lon?.toFixed(5)})` : 'not set'}</td>
            <td>{new Date(r.created_at).toLocaleString()}</td></tr>))}</tbody></table>
      {!rows.length && <p className="muted">No sessions yet.</p>}
    </main>
  );
}

const numOrNull = (s: string) => (s.trim() === '' ? null : Number(s));
const validLat = (n: number | null) => n === null || (Number.isFinite(n) && Math.abs(n) <= 90);
const validLon = (n: number | null) => n === null || (Number.isFinite(n) && Math.abs(n) <= 180);

export function HostSessionPage({ id }: { id: string }) {
  const [s, setS] = useState<HostSession | null>(null);
  const [tab, setTab] = useState<'setup' | 'qr' | 'monitor' | 'data'>('setup');
  const [err, setErr] = useState(''); const [msg, setMsg] = useState('');
  const [f, setF] = useState({ name: '', destName: '', lat: '', lon: '', aSpots: '', bSpots: '' });
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const load = useCallback(async () => {
    const r = await getHostSession(id); setS(r);
    setF({ name: r.name, destName: r.dest_name ?? '', lat: r.dest_lat?.toString() ?? '', lon: r.dest_lon?.toString() ?? '',
      aSpots: r.start_a_name ?? '', bSpots: r.start_b_name ?? '' });
    setCfg(mergeConfig(r.config));
  }, [id]);
  useEffect(() => { void load().catch(e => setErr(errText(e))); }, [load]);
  if (!s) return <main className="host"><p className="error">{err}</p>{!err && <p className="muted">Loading…</p>}</main>;
  const locked = s.status !== 'draft';
  const act = async (fn: () => Promise<unknown>, ok = '') => { setErr(''); setMsg(''); try { await fn(); await load(); if (ok) setMsg(ok); } catch (e) { setErr(errText(e)); } };
  const save = () => act(async () => {
    const lat = numOrNull(f.lat), lon = numOrNull(f.lon);
    if (!validLat(lat) || !validLon(lon)) throw new Error('Latitude must be within ±90 and longitude within ±180.');
    if ((lat === null) !== (lon === null)) throw new Error('Enter both latitude and longitude for the destination.');
    const r = await updateHostSession(s.id, { name: f.name, dest_name: f.destName || null, dest_lat: lat, dest_lon: lon,
      start_a_name: joinSpots(parseSpots(f.aSpots)), start_b_name: joinSpots(parseSpots(f.bSpots)), config: cfg });
    if (lat !== null && (r.dest_lat !== lat || r.dest_lon !== lon)) throw new Error('Saved destination does not match what you entered.');
  }, 'Saved. The server returned exactly the values shown below.');
  const useGps = () => {
    setMsg('Reading this device’s location…');
    navigator.geolocation.getCurrentPosition(p => { setF(o => ({ ...o, lat: p.coords.latitude.toFixed(6), lon: p.coords.longitude.toFixed(6) })); setMsg(`Location read (accuracy about ${Math.round(p.coords.accuracy)} m). Press Save to store it.`); },
      e => setErr(`Location failed: ${e.message}`), { enableHighAccuracy: true, timeout: 20000 });
  };
  const lat = numOrNull(f.lat), lon = numOrNull(f.lon), hasDest = lat !== null && lon !== null && validLat(lat) && validLon(lon);
  const inp = (k: keyof typeof f, label: string, type = 'text') => <label>{label}<input type={type} disabled={locked} value={f[k]} onChange={e => setF(o => ({ ...o, [k]: e.target.value }))} /></label>;
  return (
    <main className="host">
      <header className="bar"><h1><a onClick={() => go('/host')}>Sessions</a> / {s.name}</h1><span className={`pill ${s.status}`}>{s.status}{s.run > 1 ? ` · run ${s.run}` : ''}</span></header>
      <nav className="tabs">{(['setup', 'qr', 'monitor', 'data'] as const).map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'qr' ? 'QR codes' : t[0].toUpperCase() + t.slice(1)}</button>)}</nav>
      {err && <p className="error">{err}</p>}{msg && <p className="ok">{msg}</p>}
      {tab === 'setup' && <section>
        {locked && <p className="notice">Settings are locked while a session is {s.status}. {s.status === 'active' ? 'End it' : 'Reset it'} to change the destination.</p>}
        <h2>Session</h2>{inp('name', 'Session name')}
        <h2>Final destination</h2>{inp('destName', 'Destination name')}
        <div className="two">{inp('lat', 'Latitude', 'number')}{inp('lon', 'Longitude', 'number')}</div>
        <button disabled={locked} onClick={useGps}>Use this device’s current location</button>
        {hasDest && <div className="preview">
          <p>Preview: <strong>{f.destName || 'Destination'}</strong> at {lat!.toFixed(6)}, {lon!.toFixed(6)} · <a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`}>open map</a></p>
          <iframe title="Destination preview" loading="lazy" src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon! - 0.002}%2C${lat! - 0.0012}%2C${lon! + 0.002}%2C${lat! + 0.0012}&layer=mapnik&marker=${lat}%2C${lon}`} />
        </div>}
        <h2>Start spots</h2>
        <p className="muted">One name per line, for each place where you will put a QR sticker. Each sticker gets its own tag so the Data tab can show which start spot reached the destination. They never restrict who can join.</p>
        <label>Layer 01 spots (QR A)<textarea rows={4} disabled={locked} placeholder={'Library steps\nMain St corner'} value={f.aSpots} onChange={e => setF(o => ({ ...o, aSpots: e.target.value }))} /></label>
        <label>Layer 02 spots (QR B)<textarea rows={4} disabled={locked} placeholder={'Park gate\nBridge'} value={f.bSpots} onChange={e => setF(o => ({ ...o, bSpots: e.target.value }))} /></label>
        <h2>Parameters</h2><ConfigForm value={cfg} onChange={setCfg} disabled={locked} />
        <div className="row">
          <button className="solid" disabled={locked} onClick={() => void save()}>Save settings</button>
          {s.status === 'draft' && <button disabled={s.dest_lat === null} onClick={() => { if (window.confirm('Start the experiment? The destination and parameters will lock.')) void act(() => sessionAction(s.id, 'start'), 'Experiment started.'); }}>Start experiment</button>}
        </div>
        {s.dest_lat === null && s.status === 'draft' && <p className="muted">Save a destination before starting.</p>}
        {s.dest_lat !== null && <p className="muted">Stored on server: {s.dest_name || 'unnamed'} · {s.dest_lat.toFixed(6)}, {s.dest_lon?.toFixed(6)}</p>}
      </section>}
      {tab === 'qr' && <QrTab s={s} />}
      {tab === 'monitor' && <Monitor s={s} act={act} />}
      {tab === 'data' && <DataTab s={s} />}
    </main>
  );
}

function QrTab({ s }: { s: HostSession }) {
  const base = window.location.origin;
  const make = (layerKey: 'a' | 'b', raw: string | null) => { const spots = parseSpots(raw); return (spots.length ? spots : [null]).map(sp => ({ layerKey, spot: sp, url: spotUrl(base, s.code, layerKey, sp) })); };
  const links = [...make('a', s.start_a_name), ...make('b', s.start_b_name)];
  const [imgs, setImgs] = useState<Record<string, string>>({});
  useEffect(() => { void Promise.all(links.map(async l => [l.url, await QRCode.toDataURL(l.url, { width: 800, margin: 3, errorCorrectionLevel: 'M' })] as const)).then(e => setImgs(Object.fromEntries(e))); }, [s.code, s.start_a_name, s.start_b_name]); // eslint-disable-line react-hooks/exhaustive-deps
  const dl = (l: { layerKey: string; spot: string | null; url: string }) => { const a = document.createElement('a'); a.href = imgs[l.url]; a.download = `collective-music-${s.code}-${l.layerKey.toUpperCase()}${l.spot ? `-${slug(l.spot)}` : ''}.png`; a.click(); };
  return (
    <section>
      <p className="muted">QR A always assigns Layer 01 and QR B always assigns Layer 02. Each start spot gets its own sticker; the tag in the link is how the Data tab knows where someone started. Add spots in Setup (before starting). People who scan before you press Start see a quiet waiting screen and begin automatically.</p>
      {!parseSpots(s.start_a_name).length && !parseSpots(s.start_b_name).length && <p className="notice">No start spots entered, so there is one untagged QR per layer. Add spot names in Setup to get one QR per place.</p>}
      <div className="qrs">{links.map(l => (
        <div key={l.url} className="qr">
          <h3>{l.layerKey === 'a' ? 'QR A → Layer 01' : 'QR B → Layer 02'}{l.spot ? ` · ${l.spot}` : ''}</h3>
          {imgs[l.url] ? <img alt={`QR ${l.layerKey.toUpperCase()} ${l.spot ?? ''}`} src={imgs[l.url]} /> : <p className="muted">Generating…</p>}
          <p className="mono">{l.url}</p>
          <div className="row">
            <button disabled={!imgs[l.url]} onClick={() => dl(l)}>Download PNG</button>
            <button onClick={() => void navigator.clipboard.writeText(l.url)}>Copy link</button>
            <a className="btn" href={l.url} target="_blank" rel="noreferrer">Preview participant page</a>
          </div>
        </div>))}</div>
    </section>
  );
}

function Monitor({ s, act }: { s: HostSession; act: (fn: () => Promise<unknown>, ok?: string) => Promise<void> }) {
  const [o, setO] = useState<Overview | null>(null); const [err, setErr] = useState('');
  useEffect(() => {
    let dead = false; const pull = () => void adminOverview(s.id).then(r => { if (!dead) { setO(r); setErr(''); } }).catch(e => { if (!dead) setErr(errText(e)); });
    pull(); const t = window.setInterval(pull, 3000); return () => { dead = true; window.clearInterval(t); };
  }, [s.id, s.status]);
  const P = o?.participants ?? [], active = P.filter(p => p.age_s !== null && p.age_s <= 20);
  const by = (l: number) => ({ joined: P.filter(p => p.layer === l).length, active: active.filter(p => p.layer === l).length });
  const a = by(0), b = by(1);
  const presence = active.some(p => p.layer === 0) && active.some(p => p.layer === 1);
  const coll = active.filter(p => p.collective === 'full').length, trans = active.filter(p => p.collective === 'transition').length;
  return (
    <section>
      {err && <p className="error">{err}</p>}
      <div className="stats">
        <div><strong>{a.active}/{a.joined}</strong><small>Layer 01 active / joined</small></div>
        <div><strong>{b.active}/{b.joined}</strong><small>Layer 02 active / joined</small></div>
        <div><strong>{active.filter(p => p.arrived).length}</strong><small>at destination</small></div>
        <div><strong>{presence ? 'yes' : 'no'}</strong><small>both layers connected</small></div>
        <div><strong>{coll}{trans ? ` (+${trans})` : ''}</strong><small>in collective state</small></div>
      </div>
      <table><thead><tr><th>ID</th><th>Layer</th><th>Seen</th><th>GPS</th><th>Accuracy</th><th>Arrived</th><th>Nearest opposite</th><th>Collective</th></tr></thead>
        <tbody>{P.map(p => (<tr key={p.pid} className={p.age_s !== null && p.age_s <= 20 ? '' : 'dim'}>
          <td className="mono">{p.pid}</td><td>{p.layer + 1}</td><td>{p.age_s === null ? '—' : `${Math.round(p.age_s)}s ago`}</td>
          <td>{p.gps_ok ? 'ok' : 'weak/none'}</td><td>{p.accuracy ? `${Math.round(p.accuracy)} m` : '—'}</td><td>{p.arrived ? 'yes' : ''}</td>
          <td>{p.nearest_m !== null ? `${Math.round(p.nearest_m)} m` : '—'}</td><td>{p.collective}</td></tr>))}</tbody></table>
      {!P.length && <p className="muted">No participants have joined this run.</p>}
      <div className="row">
        {s.status === 'active' && <button className="danger" onClick={() => { if (window.confirm('End the session for everyone? Music and light will fade out.')) void act(() => sessionAction(s.id, 'end'), 'Session ended.'); }}>End session</button>}
        {s.status === 'ended' && <button onClick={() => { if (window.confirm('Reset for a new run? Settings unlock.')) void act(() => sessionAction(s.id, 'reset'), 'Reset. Participants must scan again.'); }}>Reset for a new run</button>}
        {s.status === 'draft' && <p className="muted">Start the experiment from the Setup tab.</p>}
      </div>
    </section>
  );
}

function DataTab({ s }: { s: HostSession }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof fetchEvents>> | null>(null); const [err, setErr] = useState('');
  const [o, setO] = useState<Overview | null>(null); const [run, setRun] = useState<number | 'all'>(s.run);
  const load = () => { setErr(''); void fetchEvents(s.id).then(setRows).catch(e => setErr(errText(e))); void adminOverview(s.id).then(setO).catch(() => undefined); };
  useEffect(load, [s.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const sel = (rows ?? []).filter(r => run === 'all' || r.run === run);
  const { summaries, samples } = summarize(sel);
  const stats = bySpot(summaries);
  const P = o?.participants ?? [], joinedAll = P.length, shared = P.filter(p => p.consent).length;
  const runs = Array.from({ length: s.run }, (_, i) => i + 1);
  const tag = run === 'all' ? 'all-runs' : `run${run}`;
  const lay = (l: number) => (l === 0 ? 'Layer 01' : 'Layer 02');
  const dash = (v: number | null, suf = '') => (v === null ? '—' : `${v}${suf}`);
  const mmss = (v: number | null) => (v === null ? '—' : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`);
  return (
    <section>
      {err && <p className="error">{err}</p>}
      <p className="muted">Anonymous measurements from participants who ticked “count me in”. No names, no map positions. {run === s.run && joinedAll > 0 ? `This run: ${shared} of ${joinedAll} participants shared data, so the numbers below describe those ${shared}.` : ''}</p>
      <div className="row">
        <label>Run <select value={String(run)} onChange={e => setRun(e.target.value === 'all' ? 'all' : Number(e.target.value))}>{runs.map(r => <option key={r} value={r}>{r}{r === s.run ? ' (current)' : ''}</option>)}<option value="all">All runs</option></select></label>
        <button onClick={load}>Refresh</button>
      </div>
      {rows && !summaries.length && <p className="muted">No data yet for this selection.</p>}
      {stats.length > 0 && <table><thead><tr><th>Layer</th><th>Start spot</th><th>Joined</th><th>Started</th><th>Reached</th><th>Reached %</th><th>Median time to reach</th><th>Met other layer %</th><th>Left early</th><th>GPS weak %</th></tr></thead>
        <tbody>{stats.map(r => (<tr key={`${r.layer}|${r.spot}`}><td>{lay(r.layer)}</td><td>{r.spot || '(no tag)'}</td><td>{r.joined}</td><td>{r.started}</td><td>{r.reached}</td><td>{dash(r.reachedPct, '%')}</td><td>{mmss(r.medianReachS)}</td><td>{dash(r.metOtherPct, '%')}</td><td>{r.leftEarly}</td><td>{dash(r.avgGpsWeakPct, '%')}</td></tr>))}</tbody></table>}
      <div className="row">
        <button className="solid" disabled={!summaries.length} onClick={() => downloadText(`collective-music-${s.code}-${tag}-participants.csv`, toCsv(summaries.map(x => ({ ...x, spot: x.spot || '(no tag)' })), ['run', 'pid', 'layer', 'spot', 'device', 'started', 'outcome', 'reached', 'timeToReachS', 'stage2AtS', 'durS', 'metOther', 'minPeerM', 'maxProximity', 'collectiveS', 'avgSpeed', 'gpsWeakPct', 'audioBlocked', 'backgrounded', 'backgroundS', 'connLost', 'connDownS', 'compassOk', 'samples']))}>Export participants CSV</button>
        <button disabled={!samples.length} onClick={() => downloadText(`collective-music-${s.code}-${tag}-walk-samples.csv`, toCsv(samples.map(x => ({ ...x, spot: x.spot || '(no tag)' })), ['run', 'pid', 'layer', 'spot', 't_s', 'd', 'v', 'g', 'n', 'c', 's', 'p']))}>Export walk samples CSV</button>
        <button disabled={!sel.length} onClick={() => downloadText(`collective-music-${s.code}-${tag}-events.csv`, toCsv(sel, ['created_at', 'run', 'pid', 'layer', 'event', 'meta']))}>Export raw events CSV</button>
      </div>
      <p className="muted">Walk samples: every 10 s, distance to the destination (5 m steps) and speed, so you can compare approach curves, pauses and walking speed between start spots. “Started” = the experience actually began for that person.</p>
    </section>
  );
}
