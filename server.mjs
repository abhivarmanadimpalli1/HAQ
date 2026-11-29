import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, unlink } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openStore } from './lib/store.mjs';
import { makeCase, mutate, fault, event } from './lib/domain.mjs';
import { speechLanguages, transcribe } from './lib/speech.mjs';
import { createProviders } from './lib/providers.mjs';
import { liveRoutes } from './lib/live-routes.mjs';
const root = fileURLToPath(new URL('.', import.meta.url));
export function createApp({ directory = resolve(root, 'data'), services = createProviders() } = {}) {
  if (!['demo','local'].includes(process.env.APP_MODE || 'demo')) throw new Error('Production is blocked: verified authentication, PostgreSQL, private object storage and live adapter configuration are required.');
  const store = openStore(directory);
  const windows = new Map();
  const activeTurns = new Map();
  const server = createServer(async (req, res) => {
    const requestId = randomUUID();
    const send = (status, body, headers = {}) => { if(res.destroyed)return;res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      if(!/^(127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(req.headers.host||''))fault('HOST_REJECTED','Use the localhost address shown by the server.',403);
      const url = new URL(req.url, 'http://localhost');
      const parts = url.pathname.split('/').filter(Boolean);
      if (!url.pathname.startsWith('/api/')) {
        if (url.pathname.startsWith('/data/')) return send(404, {error:{message:'Not found.'}});
        if (!['GET', 'HEAD'].includes(req.method)) return send(405, { error: { message: 'Method not allowed.' } });
        const path = url.pathname === '/' || !extname(url.pathname) ? 'index.html' : decodeURIComponent(url.pathname).slice(1);
        const full = resolve(root, 'public', path);
        if (!full.startsWith(resolve(root, 'public') + '\\') && !full.startsWith(resolve(root, 'public') + '/')) return send(404, {});
        const bytes = await readFile(full).catch(() => null); if (!bytes) return send(404, { error: { message: 'Not found.' } });
        res.writeHead(200, { 'Content-Type': ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' })[extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        return res.end(req.method === 'HEAD' ? undefined : bytes);
      }
      if (url.pathname === '/api/v1/health') return send(200, { app:'HaqVoice', version:'0.2.0', mode: process.env.APP_MODE||'demo', persistence: 'sqlite', providers:services.configured(), government:'not_integrated' });
      if (!['GET', 'HEAD'].includes(req.method)) {
        const origin = req.headers.origin;
        if (req.headers['x-haqvoice-request'] !== '1' || (origin && origin !== `http://${req.headers.host}`)) fault('ORIGIN_REJECTED', 'Request origin not allowed.', 403);
        const key = req.socket.remoteAddress;
        const now = Date.now(); let bucket = windows.get(key); if (!bucket || now - bucket.start > 60000) { bucket = { start: now, count: 0 }; windows.set(key, bucket); }
        if (++bucket.count > 120) fault('RATE_LIMIT', 'Too many requests. Try again in a minute.', 429);
      }
      let body = {};
      if (!['GET', 'HEAD', 'DELETE'].includes(req.method)) {
        let bytes = 0; const chunks = [];
        for await (const chunk of req) { bytes += chunk.length; if (bytes > 14 * 1024 * 1024) fault('TOO_LARGE', 'File exceeds the 10 MB limit.', 413); chunks.push(chunk); }
        try { body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { fault('INVALID_JSON', 'Invalid request.'); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) fault('INVALID_BODY', 'Expected a JSON object.');
      }
      const token = req.headers.cookie?.match(/(?:^|;\s*)hv_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (url.pathname === '/api/v1/guest-sessions' && req.method === 'POST') {
        if (store.session(token)) return send(200, { active: true });
        const next = store.createSession(); return send(201, { active: true, expiresInDays: 7 }, { 'Set-Cookie': `hv_session=${next}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800` });
      }
      if (!store.session(token)) fault('SESSION_EXPIRED', 'Start a new session to continue.', 401);
      if(url.pathname==='/api/v1/capabilities'&&req.method==='GET')return send(200,services.configured());
      if (url.pathname === '/api/v1/me') {
        if(req.method==='GET')return send(200,{profile:store.profile(token)});
        if(req.method==='POST'){
          if(body.storageConsent!==true)fault('CONSENT_REQUIRED','Consent to local guest-profile storage is required.');
          if(typeof body.state!=='string'||body.state.trim().length<2||body.state.length>100||!speechLanguages.includes(body.language))fault('INVALID_PROFILE','Enter a state and choose a supported language.');
          if(body.name!==undefined&&(typeof body.name!=='string'||body.name.length>80))fault('INVALID_PROFILE','Name must be under 80 characters.');
          const profile={state:body.state.trim(),language:body.language,name:(body.name||'').trim(),consentAt:new Date().toISOString(),notice:'guest-onboarding-v1'};
          store.setProfile(token,profile);return send(200,{profile});
        }
        if(req.method==='DELETE'){store.db.prepare('DELETE FROM guest_profiles WHERE owner=(SELECT token FROM sessions WHERE token=?)').run((await import('node:crypto')).createHash('sha256').update(token).digest('hex'));return send(200,{deleted:true});}
      }
      if(url.pathname==='/api/v1/speech/status'&&req.method==='GET')return send(200,{configured:Boolean(process.env.SARVAM_API_KEY),verified:false,voiceMode:'continuous',protocolVersion:2,languages:speechLanguages,transport:'PCM WAV REST',maxRecordingSeconds:24});
      if(url.pathname==='/api/v1/speech/transcribe'&&req.method==='POST'){
        const controller=new AbortController();res.on('close',()=>{if(!res.writableEnded)controller.abort();});
        const result=await transcribe(body,{signal:controller.signal});
        return send(200,result);
      }
      if (url.pathname === '/api/v1/cases') {
        if (req.method === 'GET') return send(200, store.list(token));
        if (req.method === 'POST') {
          if (body.storageConsent !== true) fault('CONSENT_REQUIRED', 'Consent to local demonstration storage is required.');
          if (store.list(token).length >= 50) fault('CASE_LIMIT', 'This demonstration supports up to 50 cases.', 429);
          const c = makeCase(['en', 'te', 'hi'].includes(body.locale) ? body.locale : 'en');
          c.journey=body.journey==='voice'?'voice':'guided';
          if(process.env.APP_MODE==='local')c.events[0].detail='Local guest case opened. No government records accessed.';
          c.consent = { storage: true, at: new Date().toISOString(), notice: 'demo-local-v1', externalProcessing: false };
          store.create(c, token); return send(201, c);
        }
      }
      if (parts[2] === 'cases' && parts[3]) {
        const c = store.get(parts[3], token); if (!c) fault('NOT_FOUND', 'Case not found.', 404);
        if(await liveRoutes({req,res,parts,body,c,token,store,services,send,activeTurns,directory}))return;
        if (req.method === 'DELETE' && !parts[4]) {
          for (const d of c.documents) await unlink(resolve(directory, 'quarantine', d.id)).catch(error => { if (error.code !== 'ENOENT') throw error; });
          store.remove(c.id, token); return send(200, { deleted: true });
        }
        if (req.method === 'GET' && !parts[4]) return send(200, c);
        if (req.method === 'GET' && parts[4] === 'download') {
          if (!c.draft?.exported || c.draft.approvedHash !== c.draft.hash) fault('APPROVAL_REQUIRED', 'Approve and prepare this export first.', 403);
          return send(200, c.draft.content.replace(/^DRAFT — REVIEW REQUIRED/, 'REVIEWED COPY — NOT SUBMITTED'), { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Disposition': `attachment; filename="HaqVoice-${c.id.slice(0,8)}.txt"` });
        }
        if (req.method === 'POST' && parts[4] === 'documents') {
          if (body.version !== c.version) fault('STALE_VERSION', 'Reload this case before uploading.', 409);
          if (!body.documentConsent) fault('CONSENT_REQUIRED', 'Consent to document storage is required.');
          if (c.documents.length >= 10) fault('FILE_LIMIT', 'Maximum 10 documents per case.');
          if (typeof body.base64 !== 'string' || body.base64.length > 14 * 1024 * 1024) fault('INVALID_FILE', 'Choose a supported file.');
          const bytes = Buffer.from(body.base64, 'base64');
          if (!bytes.length || bytes.length > 10 * 1024 * 1024) fault('TOO_LARGE', 'Choose a file up to 10 MB.', 413);
          const pdf = bytes.subarray(0,5).toString() === '%PDF-';
          const png = bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
          const jpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
          if (!pdf && !png && !jpg) fault('UNSUPPORTED_FILE', 'Only JPEG, PNG and PDF content is accepted.');
          const id = randomUUID(); await mkdir(resolve(directory, 'quarantine'), { recursive: true });
          await writeFile(resolve(directory, 'quarantine', id), bytes, { flag: 'wx' });
          c.documents.push({ id, name: String(body.name || 'Document').slice(0,160), bytes: bytes.length, status: 'quarantined', extraction: 'Unavailable — no scanner or OCR configured', at: new Date().toISOString() });
          c.draft = null; c.plan = null; c.status = 'needs_information'; event(c, 'Document quarantined', 'Not scanned or extracted. Existing plan and draft invalidated.');
          const old = c.version++; if (!store.save(c, token, old)) { await unlink(resolve(directory, 'quarantine', id)); fault('STALE_VERSION', 'Case changed. Retry the upload.', 409); }
          return send(201, c);
        }
        if (req.method === 'POST' && parts[4]) {
          // Turn retries return the committed result even when the client version is old.
          if (parts[4] === 'turns' && c.turns.some(t => t.id === body.turnId)) return send(200, c);
          const previous = c.version; mutate(c, parts[4], body);
          if (!store.save(c, token, previous)) fault('STALE_VERSION', 'This case changed. Reload before saving.', 409);
          return send(200, c);
        }
      }
      fault('NOT_FOUND', 'Route not found.', 404);
    } catch (err) { send(err.status || 500, { error: { code: err.code || 'INTERNAL_ERROR', message: err.status ? err.message : 'Something went wrong. Please retry.', requestId } }); }
  });
  server.on('close', () => store.db.close()); return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST || '127.0.0.1';
  if (!['127.0.0.1', 'localhost', '::1'].includes(host)) throw new Error('Demo server must bind to loopback. Public hosting requires production controls.');
  createApp().listen(Number(process.env.PORT || 4317), host, () => console.log(`HaqVoice · local demo · http://${host}:${process.env.PORT || 4317}`));
}


