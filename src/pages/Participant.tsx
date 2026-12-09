import { useEffect, useRef, useState } from 'react';
import { ExperienceView, type Sources } from '../components/ExperienceView';
import { COPY } from '../copy';
import { CollectiveAudio } from '../lib/audio';
import { DEFAULT_CONFIG, mergeConfig, type Config } from '../lib/config';
import { GpsTracker } from '../lib/gps';
import { Compass } from '../lib/orientation';
import type { ModelOutput, PeerInput } from '../lib/model';
import { readSpotParam } from '../lib/spots';
import { SAMPLE_S } from '../lib/stats';
import { configured, errText, getSession, heartbeat, joinSession, leaveSession, logEvent, participantAuth, serverClockOffset, sessionInfo, type SessionPayload } from '../lib/supabase';

const deviceKind = () => (/iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios' : /Android/i.test(navigator.userAgent) ? 'android' : 'other');
type Phase = 'loading' | 'intro' | 'joining' | 'waiting' | 'running' | 'ending' | 'ended' | 'notfound' | 'error';

export function Participant({ code, layerKey }: { code: string; layerKey: string }) {
  const layer: 0 | 1 = layerKey.toLowerCase() === 'b' ? 1 : 0;
  const [phase, setPhase] = useState<Phase>('loading');
  const [err, setErr] = useState('');
  const [sess, setSess] = useState<SessionPayload | null>(null);
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [panel, setPanel] = useState(false);
  const [problem, setProblem] = useState('');
  const [online, setOnline] = useState(true);
  const [left, setLeft] = useState(false);
  const [agree, setAgree] = useState(false); // optional: allows anonymous measurement events to be stored

  const cfgRef = useRef(config); cfgRef.current = config;
  const gps = useRef<GpsTracker | null>(null); if (!gps.current) gps.current = new GpsTracker(() => cfgRef.current.fixMaxAccuracy);
  const compass = useRef(new Compass());
  const audio = useRef<CollectiveAudio | null>(null);
  const peers = useRef<{ list: PeerInput[]; at: number }>({ list: [], at: 0 });
  const derived = useRef<ModelOutput | null>(null);
  const sessRef = useRef<SessionPayload | null>(null);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);
  const offset = useRef(0);
  const ended = useRef(false);
  const consent = useRef(false);
  const spot = useRef(readSpotParam(window.location.search)); // which QR sticker was scanned
  const wasBlocked = useRef(false); const offlineSince = useRef<number | null>(null); const hiddenAt = useRef<number | null>(null); const compassLogged = useRef(false);

  // Start page is white: make the browser's status-bar tint and page background white too, so no dark band shows above/below the poster.
  useEffect(() => {
    if (phase !== 'intro') return;
    const meta = document.querySelector('meta[name="theme-color"]'); const prev = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', '#ffffff'); document.documentElement.style.background = '#fff'; document.body.style.background = '#fff';
    return () => { if (prev) meta?.setAttribute('content', prev); document.documentElement.style.background = ''; document.body.style.background = ''; };
  }, [phase]);

  const teardown = (keepAudio: boolean) => {
    gps.current?.stop(); compass.current.stop();
    if (!keepAudio) { audio.current?.dispose(); audio.current = null; }
    void wake.current?.release().catch(() => undefined); wake.current = null;
  };

  // Anonymous measurement events. The server stores them only for participants who ticked the box; skipped here too.
  const ev = (name: string, meta?: Record<string, unknown>) => { const s = sessRef.current; if (s && consent.current) logEvent(s.id, name, meta); };

  useEffect(() => {
    if (!configured) { setErr('This installation is not connected to Supabase yet.'); setPhase('error'); return; }
    void (async () => {
      try {
        await participantAuth();
        const i = await sessionInfo(code);
        if (!i) { setPhase('notfound'); return; }
        setPhase(i.status === 'ended' ? 'ended' : 'intro');
      } catch (e) { setErr(errText(e)); setPhase('error'); }
    })();
    return () => teardown(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // Begin: audio unlock, compass and location prompts all start synchronously inside the tap (iOS requirement).
  const begin = () => {
    const a = new CollectiveAudio(); audio.current = a;
    const unlocked = a.unlock().then(() => true, () => false);
    void compass.current.request().catch(() => undefined);
    gps.current!.start();
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    void nav.wakeLock?.request('screen').then(l => { wake.current = l; }).catch(() => undefined);
    consent.current = agree; setPhase('joining');
    void (async () => {
      try {
        const ok = await unlocked;
        const [joined] = await Promise.all([joinSession(code, layer, agree), a.prepare(layer)]);
        if (joined.status === 'ended') { teardown(false); setPhase('ended'); return; }
        const s = joined as SessionPayload;
        sessRef.current = s; setSess(s); setConfig(mergeConfig(s.config));
        ev('joined', { spot: spot.current, dev: deviceKind() });
        if (!ok) setProblem('Sound is blocked. Tap the screen to enable it.');
        if (s.status === 'active') await run(s); else setPhase('waiting');
      } catch (e) { setErr(errText(e)); setPhase('error'); teardown(false); }
    })();
  };
  const run = async (s: SessionPayload) => {
    try { offset.current = await serverClockOffset(); } catch { offset.current = s.server_ms - Date.now(); }
    audio.current?.play(s.started_at_ms, offset.current);
    sessRef.current = s; setSess(s); setConfig(mergeConfig(s.config));
    ev('audio_activated', { ctx: audio.current?.state ?? 'none' });
    setPhase('running');
  };
  const finish = (byUser: boolean) => {
    if (ended.current) return; ended.current = true;
    setLeft(byUser); setPhase('ending'); setPanel(false);
    const s = sessRef.current;
    if (s) { ev(byUser ? 'left_early' : 'experience_ended'); void leaveSession(s.id).catch(() => undefined); }
    window.setTimeout(() => { teardown(false); setPhase('ended'); }, 6500);
  };

  // Leave before the experience has started (waiting screen): frees the server-side presence and stops everything.
  const leaveWaiting = () => {
    if (ended.current) return; ended.current = true;
    const s = sessRef.current; if (s) { ev('left_waiting'); void leaveSession(s.id).catch(() => undefined); }
    teardown(false); setLeft(true); setPhase('ended');
  };

  useEffect(() => {
    if (phase !== 'waiting' || !sess) return;
    const id = window.setInterval(() => {
      void getSession(sess.id).then(s => { if (s.status === 'active') void run(s); else if (s.status === 'ended') finish(false); }).catch(() => undefined);
    }, 3000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, sess?.id]);

  useEffect(() => {
    if (phase !== 'running' || !sess) return;
    let fails = 0;
    const beat = () => {
      const g = gps.current!.snapshot(), d = derived.current;
      const fixOk = !!g.fix && g.fixAgeS <= 15;
      void heartbeat(sess.id, { lat: fixOk ? g.fix!.lat : null, lon: fixOk ? g.fix!.lon : null, accuracy: fixOk ? g.fix!.accuracy : null,
        arrived: d?.arrived ?? false, collective: d?.collective ?? 'none', nearest: d?.nearestDist ?? null, gpsOk: d?.gpsOk ?? false })
        .then(r => { fails = 0; setOnline(true); if (offlineSince.current !== null) { ev('connection_restored', { down_s: Math.round((Date.now() - offlineSince.current) / 1000) }); offlineSince.current = null; } peers.current = { list: r.peers, at: Date.now() }; if (r.status !== 'active') finish(false); })
        .catch(() => { if (++fails >= 3) { setOnline(false); offlineSince.current ??= Date.now(); } });
    };
    beat();
    const hb = window.setInterval(beat, 3000);
    const hint = window.setInterval(() => {
      const g = gps.current!.snapshot(); let p = '';
      if (g.status === 'denied') p = 'Location is off. Allow location for this site to follow the light.';
      else if (g.status === 'unsupported' || g.status === 'unavailable') p = 'Location is unavailable on this device.';
      else if ((g.status === 'weak' || g.status === 'stale') && !derived.current?.arrived) p = 'Looking for a stronger location signal…';
      const blocked = !!audio.current && audio.current.isPlaying && audio.current.state !== 'running';
      if (blocked) p = 'Tap the screen to restore sound.';
      if (blocked && !wasBlocked.current) ev('audio_blocked');
      wasBlocked.current = blocked;
      setProblem(p);
    }, 1500);
    const vis = () => {
      if (document.visibilityState === 'hidden') { hiddenAt.current = Date.now(); return; }
      void audio.current?.resume();
      if (hiddenAt.current !== null) { ev('returned', { away_s: Math.round((Date.now() - hiddenAt.current) / 1000) }); hiddenAt.current = null; }
      beat();
    };
    // Walk pattern every 10 s: distance to the destination (5 m steps), speed, GPS state, nearest opposite participant (5 m steps), stage. No coordinates.
    const sample = window.setInterval(() => {
      const d = derived.current; if (!d) return;
      const g = gps.current!.snapshot();
      if (!compassLogged.current) { compassLogged.current = true; ev('compass_status', { ok: compass.current.snapshot().reliable }); }
      ev('walk_sample', { d: d.distToDest == null ? null : Math.round(d.distToDest / 5) * 5, v: Math.round(g.speed * 10) / 10, g: d.gpsOk,
        n: d.nearestDist == null ? null : Math.round(d.nearestDist / 5) * 5, c: d.collective, s: d.stage, p: Math.round(d.proximity * 100) / 100, a: d.arrived });
    }, SAMPLE_S * 1000);
    document.addEventListener('visibilitychange', vis);
    return () => { window.clearInterval(hb); window.clearInterval(hint); window.clearInterval(sample); document.removeEventListener('visibilitychange', vis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, sess?.id]);

  const getSources = (): Sources => {
    const g = gps.current!.snapshot(), c = compass.current.snapshot(), el = (Date.now() - peers.current.at) / 1000;
    return { fix: g.fix, fixAgeS: g.fixAgeS, speed: g.speed, heading: c.heading, headingReliable: c.reliable, peers: peers.current.list.map(p => ({ ...p, ageS: p.ageS + el })) };
  };
  const tapped = () => { void audio.current?.resume(); setPanel(p => !p); window.setTimeout(() => setPanel(false), 7000); };

  if (phase === 'running' || phase === 'ending') {
    const dest = sess && sess.dest_lat !== null && sess.dest_lon !== null ? { lat: sess.dest_lat, lon: sess.dest_lon } : null;
    return (
      <ExperienceView layer={layer} dest={dest} config={config} getSources={getSources} audio={audio.current} ending={phase === 'ending'}
        onEvent={ev} onDerived={o => { derived.current = o; }} onTap={tapped}
        overlay={o => (<>
          {(problem || !online) && phase === 'running' && <p className="hint">{!online ? 'Connection lost. Reconnecting…' : problem}</p>}
          {panel && phase === 'running' && (
            <div className="panel" onClick={e => e.stopPropagation()}>
              <button onClick={() => finish(true)}>{COPY.leave}</button>
            </div>)}
        </>)} />
    );
  }
  if (phase === 'intro') return (
    <div className="start">
      <section className="poster"><img src={COPY.posterFor[layer]} alt="We might meet…" /><span className="scrollcue" aria-hidden="true">⌄</span></section>
      <section className="startBody">
        <p className="about">{COPY.about}</p>
        <p className="qs">We might meet… {COPY.questions.map(q => <span key={q}>{q} </span>)}</p>
        <div className="perms">
          <h2>{COPY.permTitle}</h2><p>{COPY.permIntro}</p>
          <ul>{COPY.perms.map(([k, v]) => <li key={k}><b>{k}</b> {v}</li>)}</ul>
          <p className="reassure">{COPY.reassure}</p>
        </div>
        <section className="consentCard">
          <h2>{COPY.consentTitle}</h2><p>{COPY.consentBody}</p>
          <label className="opt consent"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>{COPY.consentLabel}</span></label>
        </section>
        <button className="solid big" onClick={begin}>{COPY.begin}</button>
        <p className="beginNote">{COPY.beginNote}</p>
      </section>
    </div>
  );
  return (
    <main className="screen">
      {phase === 'loading' && <p className="muted">Loading…</p>}
      {phase === 'notfound' && <p>{COPY.notFound}</p>}
      {phase === 'error' && <div><p>Something went wrong.</p><p className="muted">{err}</p></div>}
      {phase === 'joining' && <p className="muted pulse">Preparing sound…</p>}
      {phase === 'waiting' && <div><p className="muted pulse">{COPY.waiting}</p><button onClick={leaveWaiting}>{COPY.leave}</button></div>}
      {phase === 'ended' && <p className="lead">{left ? COPY.left : COPY.ended}</p>}
    </main>
  );
}
