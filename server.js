const http = require('http');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const PORT = process.env.PORT || 3000;
const DIST = path.join(__dirname, 'dist');

// Env vars
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
const STRIPE_PRICE_ID   = process.env.STRIPE_PRICE_ID;
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
const APP_URL           = process.env.APP_URL || `http://localhost:${PORT}`;
const SUPABASE_URL      = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY; // service_role key — server only
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ADMIN_USER        = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS        = process.env.ADMIN_PASS || 'vnc2024';
// RV Global (rv-catalog on Railway) — sync approved artists automatically
const RV_CATALOG_URL      = process.env.RV_CATALOG_URL || 'https://rv-catalog-production.up.railway.app';
const RV_CATALOG_PASSWORD = process.env.RV_CATALOG_PASSWORD; // matches LOOKUP_PASSWORD env var on rv-catalog

// Supabase admin client (service role — bypasses RLS)
const supabaseAdmin = (SUPABASE_URL && SUPABASE_SERVICE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
  : null;

const mime = {
  '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function jsonRes(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

function readBodyRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readBodyJson(req) {
  const raw = await readBodyRaw(req);
  try { return JSON.parse(raw.toString() || '{}'); } catch { return {}; }
}

// ─── ROUTE HANDLER ───────────────────────────────────────────────────────────
http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost`);
  const pathname = url.pathname;

  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    });
    res.end();
    return;
  }

  // ── 1. STRIPE WEBHOOK ───────────────────────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/webhook') {
    const rawBody = await readBodyRaw(req);
    const sig = req.headers['stripe-signature'];
    try {
      const stripe = require('stripe')(STRIPE_SECRET_KEY);
      const event = stripe.webhooks.constructEvent(rawBody, sig, STRIPE_WEBHOOK_SECRET);

      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;
        if (session.payment_status === 'paid' && session.metadata?.userId && supabaseAdmin) {
          await supabaseAdmin
            .from('listeners')
            .update({ subscribed: true, stripe_customer_id: session.customer })
            .eq('id', session.metadata.userId);
          console.log('Webhook: marked listener subscribed', session.metadata.userId);
        }
      }

      if (event.type === 'customer.subscription.deleted' || event.type === 'invoice.payment_failed') {
        const obj = event.data.object;
        const customerId = obj.customer;
        if (customerId && supabaseAdmin) {
          await supabaseAdmin
            .from('listeners')
            .update({ subscribed: false })
            .eq('stripe_customer_id', customerId);
          console.log('Webhook: revoked subscription for customer', customerId);
        }
      }

      res.writeHead(200); res.end('ok');
    } catch (err) {
      console.error('Webhook error:', err.message);
      res.writeHead(400); res.end(`Webhook error: ${err.message}`);
    }
    return;
  }

  // ── 2. CREATE STRIPE CHECKOUT SESSION ──────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/create-checkout-session') {
    try {
      if (!STRIPE_SECRET_KEY) { jsonRes(res, 500, { error: 'Stripe not configured' }); return; }
      const { userId, email } = await readBodyJson(req);
      const stripe = require('stripe')(STRIPE_SECRET_KEY);

      // Look up or create Stripe customer to enable portal later
      let customerId;
      if (supabaseAdmin) {
        const { data: listener } = await supabaseAdmin
          .from('listeners').select('stripe_customer_id').eq('id', userId).single();
        if (listener?.stripe_customer_id) {
          customerId = listener.stripe_customer_id;
        }
      }

      const sessionParams = {
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: STRIPE_PRICE_ID, quantity: 1 }],
        success_url: `${APP_URL}/?checkout=success&session_id={CHECKOUT_SESSION_ID}&user_id=${userId}`,
        cancel_url: `${APP_URL}/?checkout=cancel`,
        metadata: { userId },
      };
      if (customerId) {
        sessionParams.customer = customerId;
      } else {
        sessionParams.customer_email = email;
      }

      const session = await stripe.checkout.sessions.create(sessionParams);
      jsonRes(res, 200, { url: session.url });
    } catch (err) {
      console.error('Checkout error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 3. VERIFY CHECKOUT (browser return) ────────────────────────────────────
  if (req.method === 'GET' && pathname === '/api/verify-checkout') {
    try {
      if (!STRIPE_SECRET_KEY) { jsonRes(res, 500, { error: 'Stripe not configured' }); return; }
      const sessionId = url.searchParams.get('session_id');
      const stripe = require('stripe')(STRIPE_SECRET_KEY);
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status === 'paid' && session.metadata?.userId && supabaseAdmin) {
        await supabaseAdmin
          .from('listeners')
          .update({ subscribed: true, stripe_customer_id: session.customer })
          .eq('id', session.metadata.userId);
      }
      jsonRes(res, 200, { paid: session.payment_status === 'paid', userId: session.metadata?.userId });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 4. STRIPE CUSTOMER PORTAL ──────────────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/customer-portal') {
    try {
      if (!STRIPE_SECRET_KEY) { jsonRes(res, 500, { error: 'Stripe not configured' }); return; }
      const { userId } = await readBodyJson(req);
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const { data: listener } = await supabaseAdmin
        .from('listeners').select('stripe_customer_id').eq('id', userId).single();
      if (!listener?.stripe_customer_id) {
        jsonRes(res, 400, { error: 'No subscription found' }); return;
      }
      const stripe = require('stripe')(STRIPE_SECRET_KEY);
      const portal = await stripe.billingPortal.sessions.create({
        customer: listener.stripe_customer_id,
        return_url: APP_URL,
      });
      jsonRes(res, 200, { url: portal.url });
    } catch (err) {
      console.error('Portal error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 5. ADMIN LOGIN ─────────────────────────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/admin-login') {
    const { user, pass } = await readBodyJson(req);
    if (user === ADMIN_USER && pass === ADMIN_PASS) {
      jsonRes(res, 200, { ok: true });
    } else {
      jsonRes(res, 401, { ok: false, msg: 'Invalid credentials' });
    }
    return;
  }

  // ── 6a. ARTIST PROFILE FETCH (service-role, bypasses RLS) ───────────────
  if (req.method === 'GET' && pathname === '/api/artist-profile') {
    try {
      const id = new URL(req.url, 'http://localhost').searchParams.get('id');
      if (!id) { jsonRes(res, 400, { error: 'Missing id' }); return; }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const { data: artist, error } = await supabaseAdmin.from('artists').select('*').eq('id', id).single();
      if (error) { jsonRes(res, 404, { error: 'Artist not found' }); return; }
      jsonRes(res, 200, { artist });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 6b. ARTIST PROFILE INSERT (service-role, bypasses RLS) ───────────────
  if (req.method === 'POST' && pathname === '/api/register-artist-profile') {
    try {
      const { userId, artistName, name, genre, label } = await readBodyJson(req);
      if (!userId || !artistName) { jsonRes(res, 400, { error: 'Missing fields' }); return; }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      // Upsert so duplicate calls don't error
      // Note: no email column in artists table
      const { error } = await supabaseAdmin.from('artists').upsert({
        id: userId,
        artist_name: artistName,
        name: name || artistName,
        genre: genre || 'Unknown',
        label: label || 'Independent',
        status: 'pending',
      }, { onConflict: 'id' });
      if (error) { jsonRes(res, 500, { error: error.message }); return; }
      jsonRes(res, 200, { ok: true });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 6. ARTIST APPROVAL (admin action) ─────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/approve-artist') {
    try {
      const { artistId, action, adminUser, adminPass } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const status = action === 'approve' ? 'approved' : 'rejected';
      // Fetch artist profile before updating so we have their details
      const { data: artist } = await supabaseAdmin.from('artists').select('*').eq('id', artistId).single();
      await supabaseAdmin.from('artists').update({ status }).eq('id', artistId);

      // ── RV Global sync: add approved artist to rv-catalog vault ──
      if (action === 'approve' && artist && RV_CATALOG_PASSWORD) {
        try {
          const rvRes = await fetch(`${RV_CATALOG_URL}/api/add-artist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Basic ' + Buffer.from(':' + RV_CATALOG_PASSWORD).toString('base64'),
            },
            body: JSON.stringify({
              artistName: artist.artist_name || artist.name,
              email: artist.email || '',
              genre: artist.genre || '',
              label: artist.label || 'Independent',
              vncRadioId: artistId,
            }),
          });
          const rvData = await rvRes.json().catch(() => ({}));
          console.log(`RV Global sync for ${artist.artist_name}:`, rvData);
        } catch (rvErr) {
          console.error('RV Global sync error (non-fatal):', rvErr.message);
          // Non-fatal — artist is still approved on VNC Radio
        }
      }

      jsonRes(res, 200, { ok: true, status });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 6b. GET ARTISTS (no-auth, used by admin dashboard) ────────────────────
  if (req.method === 'GET' && pathname === '/api/artists') {
    try {
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const { data: artists } = await supabaseAdmin.from('artists').select('*');
      jsonRes(res, 200, { artists: artists || [] });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 7. BACKFILL APPROVED ARTISTS → RV GLOBAL (admin, one-time/idempotent) ──
  if (req.method === 'POST' && pathname === '/api/sync-rv-global') {
    try {
      const { adminUser, adminPass } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      if (!RV_CATALOG_PASSWORD) { jsonRes(res, 500, { error: 'RV_CATALOG_PASSWORD not set' }); return; }

      const { data: artists, error } = await supabaseAdmin
        .from('artists')
        .select('*')
        .eq('status', 'approved');

      if (error) { jsonRes(res, 500, { error: error.message }); return; }

      const results = [];
      for (const artist of artists) {
        const name = artist.artist_name || artist.name || 'Unknown';
        try {
          const rvRes = await fetch(`${RV_CATALOG_URL}/api/add-artist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Basic ' + Buffer.from(':' + RV_CATALOG_PASSWORD).toString('base64'),
            },
            body: JSON.stringify({
              artistName: name,
              email: artist.email || '',
              genre: artist.genre || '',
              label: artist.label || 'Independent',
              vncRadioId: artist.id,
            }),
          });
          const rvData = await rvRes.json().catch(() => ({}));
          results.push({ name, ok: rvData.ok, detail: rvData });
          console.log(`RV sync backfill — ${name}:`, rvData);
        } catch (err) {
          results.push({ name, ok: false, detail: err.message });
          console.error(`RV sync backfill error — ${name}:`, err.message);
        }
      }

      jsonRes(res, 200, { ok: true, total: artists.length, results });
    } catch (e) {
      jsonRes(res, 500, { error: e.message });
    }
    return;
  }

  // ── 7a. RV GLOBAL FEED — rv-catalog pulls approved artists, uploaded tracks and play counts ──
  // Auth: Basic with RV_CATALOG_PASSWORD (the same password RV Global uses as LOOKUP_PASSWORD).
  if (req.method === 'GET' && pathname === '/api/rv-feed') {
    try {
      const h = req.headers.authorization || '';
      const pw = h.startsWith('Basic ') ? Buffer.from(h.slice(6), 'base64').toString().split(':').slice(1).join(':') : '';
      if (!RV_CATALOG_PASSWORD || pw !== RV_CATALOG_PASSWORD) { jsonRes(res, 401, { error: 'Unauthorized' }); return; }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const now = new Date();
      const def = [0, 1].map(k => { const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - k, 1)); return d.toISOString().slice(0, 7); });
      const months = (new URL(req.url, 'http://x').searchParams.get('months') || def.join(',')).split(',').filter(m => /^\d{4}-\d{2}$/.test(m)).slice(0, 12);
      const { data: artistRows } = await supabaseAdmin.from('artists').select('*').eq('status', 'approved');
      const artists = (artistRows || []).map(a => ({ id: a.id, name: a.artist_name || a.name || '', genre: a.genre || '', label: a.label || 'Independent' }));
      // Tracks: every station folder in Storage; file names are Artist--Title[_feat_X]--Year[_E].ext
      const parse = (name) => {
        const parts = name.replace(/\.(mp3|m4a)$/i, '').split('--');
        if (parts.length < 2) return { artist: '', title: parts[0].replace(/_/g, ' '), featuring: '', year: '', explicit: false };
        const titleRaw = (parts[1] || '').replace(/_E$/, ''), fm = titleRaw.match(/^(.+?)_feat_(.+)$/);
        return { artist: parts[0].replace(/_/g, ' '), title: (fm ? fm[1] : titleRaw).replace(/_/g, ' '), featuring: fm ? fm[2].replace(/_/g, ' ') : '',
          year: (parts[2] || '').replace(/_E$/, ''), explicit: (parts[2] || '').endsWith('_E') || (parts[1] || '').endsWith('_E') };
      };
      const { data: root } = await supabaseAdmin.storage.from('radio-tracks').list('', { limit: 100 });
      const folders = [...new Set([...(root || []).filter(f => !f.id && /^[a-z]+$/.test(f.name)).map(f => f.name), 'hiphop', 'trap', 'rnb', 'gospel', 'reggae', 'oldschool'])];
      const tracks = [];
      for (const folder of folders) {
        const { data: files } = await supabaseAdmin.storage.from('radio-tracks').list(folder + '/', { limit: 1000 });
        for (const f of files || []) if (/\.(mp3|m4a)$/i.test(f.name || '')) tracks.push({ ...parse(f.name), station: folder, file: `${folder}/${f.name}`, uploadedAt: f.created_at || '' });
      }
      const plays = {};
      for (const m of months) {
        const [y, mo] = m.split('-').map(Number);
        const { data: logs, error } = await supabaseAdmin.from('play_logs').select('artist,title,station')
          .gte('played_at', new Date(Date.UTC(y, mo - 1, 1)).toISOString()).lt('played_at', new Date(Date.UTC(y, mo, 1)).toISOString()).limit(100000);
        if (error) throw new Error(error.message);
        const agg = {};
        for (const r of logs || []) { const k = `${r.artist}|||${r.title}`; (agg[k] ||= { artist: r.artist, title: r.title, plays: 0, stations: new Set() }).plays++; agg[k].stations.add(r.station); }
        plays[m] = { total: (logs || []).length, rows: Object.values(agg).map(r => ({ ...r, stations: [...r.stations] })).sort((a, b) => b.plays - a.plays) };
      }
      jsonRes(res, 200, { ok: true, generatedAt: new Date().toISOString(), artists, tracks, plays });
    } catch (e) { jsonRes(res, 500, { error: e.message }); }
    return;
  }

  // ── 7a2. RV GLOBAL SIGN-IN LINK — an approved artist gets a one-time link (5 min) into their own RV Global page ──
  if (req.method === 'POST' && pathname === '/api/rv-portal-link') {
    try {
      if (!supabaseAdmin || !RV_CATALOG_PASSWORD) { jsonRes(res, 500, { error: 'RV Global is not connected' }); return; }
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const { data: auth } = token ? await supabaseAdmin.auth.getUser(token) : { data: null };
      const uid = auth?.user?.id; if (!uid) { jsonRes(res, 401, { error: 'Sign in again to open RV Global' }); return; }
      const { data: artist } = await supabaseAdmin.from('artists').select('*').eq('id', uid).single();
      if (!artist || artist.status !== 'approved') { jsonRes(res, 403, { error: 'RV Global opens once your artist account is approved' }); return; }
      const body = Buffer.from(JSON.stringify({ a: artist.artist_name || artist.name, id: uid, exp: Date.now() + 5 * 60 * 1000 })).toString('base64url');
      const sig = require('crypto').createHmac('sha256', 'sso:' + RV_CATALOG_PASSWORD).update(body).digest('base64url');
      jsonRes(res, 200, { url: `${RV_CATALOG_URL}/sso?t=${body}.${sig}` });
    } catch (e) { jsonRes(res, 500, { error: e.message }); }
    return;
  }

  // ── 7b. RV GLOBAL TRACK — an approved artist's upload (with ISRC) goes to RV Global ──
  if (req.method === 'POST' && pathname === '/api/rv-track') {
    try {
      if (!supabaseAdmin || !RV_CATALOG_PASSWORD) { jsonRes(res, 200, { ok: false, skipped: 'RV Global not configured' }); return; }
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const { data: auth } = token ? await supabaseAdmin.auth.getUser(token) : { data: null };
      const uid = auth?.user?.id; if (!uid) { jsonRes(res, 401, { error: 'Sign in again' }); return; }
      const { data: artist } = await supabaseAdmin.from('artists').select('*').eq('id', uid).single();
      if (!artist || artist.status !== 'approved') { jsonRes(res, 403, { error: 'Artist not approved' }); return; }
      const b = await readBodyJson(req);
      const rvRes = await fetch(`${RV_CATALOG_URL}/api/add-track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Basic ' + Buffer.from(':' + RV_CATALOG_PASSWORD).toString('base64') },
        body: JSON.stringify({ artistName: artist.artist_name || artist.name, vncRadioId: uid, title: String(b.title || '').slice(0, 200), featuring: String(b.featuring || '').slice(0, 200),
          isrc: String(b.isrc || '').slice(0, 20), year: String(b.year || '').slice(0, 4), explicit: String(b.explicit || ''), station: String(b.station || '').slice(0, 30), file: String(b.file || '').slice(0, 300) }),
      });
      const rv = await rvRes.json().catch(() => ({}));
      console.log(`RV Global track sync for ${artist.artist_name}: ${b.title}`, rv);
      jsonRes(res, 200, { ok: !!rv.ok });
    } catch (e) { console.error('rv-track error (non-fatal):', e.message); jsonRes(res, 200, { ok: false }); }
    return;
  }

  // ── 7c. SOUNDOVAULT SSO LINK — artist gets a one-time magic link into SoundoVault ──
  if (req.method === 'POST' && pathname === '/api/soundovault-link') {
    try {
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const SOUNDOVAULT_URL = process.env.SOUNDOVAULT_URL || 'https://soundovault-app-production.up.railway.app';
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const { data: auth } = token ? await supabaseAdmin.auth.getUser(token) : { data: null };
      const uid = auth?.user?.id; if (!uid) { jsonRes(res, 401, { error: 'Sign in again' }); return; }
      const { data: artist } = await supabaseAdmin.from('artists').select('*').eq('id', uid).single();
      if (!artist) { jsonRes(res, 403, { error: 'No artist account found' }); return; }

      // Both apps share the same Supabase project, so the artist's current
      // access_token (JWT) is already valid on SoundoVault. We generate a
      // magic link to get a fresh OTP token, extract it from the action_link,
      // then call Supabase's token-exchange endpoint directly from the server
      // to get a fresh access_token + refresh_token. We then send the artist
      // straight to SoundoVault with those tokens in the URL hash.
      // This bypasses Supabase's Site URL and redirect allowlist entirely.
      const SUPABASE_PROJECT_URL = 'https://zrpabinyptvfpwneumof.supabase.co';
      const VITE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

      const { data: linkData, error: linkErr } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: auth.user.email,
        options: { redirectTo: SOUNDOVAULT_URL + '/portal' },
      });
      if (linkErr || !linkData?.properties?.action_link) {
        jsonRes(res, 500, { error: linkErr?.message || 'Could not generate sign-in link' }); return;
      }

      // Extract the OTP token from the action_link query string
      let sessionUrl;
      try {
        const actionParsed = new URL(linkData.properties.action_link);
        // action_link: .../auth/v1/verify?token=<otp>&type=magiclink&redirect_to=...
        const otp = actionParsed.searchParams.get('token');
        const type = actionParsed.searchParams.get('type') || 'magiclink';

        if (otp && VITE_ANON_KEY) {
          // Exchange the OTP for a real session via Supabase REST API
          const verifyRes = await fetch(`${SUPABASE_PROJECT_URL}/auth/v1/verify`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'apikey': VITE_ANON_KEY,
            },
            body: JSON.stringify({ token: otp, type, email: auth.user.email }),
          });
          if (verifyRes.ok) {
            const verifyData = await verifyRes.json();
            const access = verifyData.access_token;
            const refresh = verifyData.refresh_token;
            if (access && refresh) {
              // Build the SoundoVault URL with tokens in the hash —
              // Supabase JS client auto-detects and sets the session
              const params = new URLSearchParams({
                access_token: access,
                refresh_token: refresh,
                token_type: 'bearer',
                type: 'magiclink',
              });
              sessionUrl = `${SOUNDOVAULT_URL}/portal#${params.toString()}`;
              console.log('[soundovault-link] direct token handoff to SoundoVault');
            }
          }
        }
      } catch (verifyErr) {
        console.warn('[soundovault-link] direct token exchange failed, falling back:', verifyErr.message);
      }

      // Fallback: rewrite the action_link host to the real Supabase project URL
      if (!sessionUrl) {
        let actionLink = linkData.properties.action_link;
        try {
          const parsed = new URL(actionLink);
          const supaHost = new URL(SUPABASE_PROJECT_URL);
          parsed.protocol = supaHost.protocol;
          parsed.host = supaHost.host;
          actionLink = parsed.toString();
        } catch (_) {}
        sessionUrl = actionLink;
        console.log('[soundovault-link] fallback: action_link host:', new URL(sessionUrl).host);
      }

      jsonRes(res, 200, { url: sessionUrl });
    } catch (e) { jsonRes(res, 500, { error: e.message }); }
    return;
  }

  // ── 7d. RESET ALL USER PASSWORDS (admin only) ──────────────────────────────
  if (req.method === 'POST' && pathname === '/api/admin-reset-passwords') {
    try {
      const { adminUser, adminPass, newPassword } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      // List all auth users and reset their password + set must_change_password flag
      const { data: { users }, error: listErr } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
      if (listErr) { jsonRes(res, 500, { error: listErr.message }); return; }
      const results = [];
      for (const u of users) {
        const { error: upErr } = await supabaseAdmin.auth.admin.updateUserById(u.id, {
          password: newPassword,
          user_metadata: { ...u.user_metadata, must_change_password: true },
        });
        results.push({ email: u.email, ok: !upErr, err: upErr?.message });
      }
      const failed = results.filter(r => !r.ok);
      jsonRes(res, 200, { total: results.length, failed: failed.length, results });
    } catch (e) { jsonRes(res, 500, { error: e.message }); }
    return;
  }

  // ── 7e. CHANGE PASSWORD (authenticated user) ───────────────────────────────
  if (req.method === 'POST' && pathname === '/api/change-password') {
    try {
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      const { data: auth } = token ? await supabaseAdmin.auth.getUser(token) : { data: null };
      const uid = auth?.user?.id; if (!uid) { jsonRes(res, 401, { error: 'Not signed in' }); return; }
      const { newPassword } = await readBodyJson(req);
      if (!newPassword || newPassword.length < 6) { jsonRes(res, 400, { error: 'Password must be at least 6 characters' }); return; }
      const { error } = await supabaseAdmin.auth.admin.updateUserById(uid, {
        password: newPassword,
        user_metadata: { ...auth.user.user_metadata, must_change_password: false },
      });
      if (error) { jsonRes(res, 500, { error: error.message }); return; }
      jsonRes(res, 200, { ok: true });
    } catch (e) { jsonRes(res, 500, { error: e.message }); }
    return;
  }

  // ── 8. FETCH ALL USERS (admin) ─────────────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/admin-users') {
    try {
      const { adminUser, adminPass } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const [listenersRes, artistsRes] = await Promise.all([
        supabaseAdmin.from('listeners').select('*'),
        supabaseAdmin.from('artists').select('*'),
      ]);
      console.log('[admin-data] artists result:', JSON.stringify(artistsRes));
      jsonRes(res, 200, { listeners: listenersRes.data || [], artists: artistsRes.data || [] });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 8. AI CHAT PROXY ────────────────────────────────────────────────────────
  if (req.method === 'POST' && pathname === '/api/ai-chat') {
    try {
      if (!ANTHROPIC_API_KEY) { jsonRes(res, 500, { error: 'AI not configured' }); return; }
      const { messages } = await readBodyJson(req);

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5',
          max_tokens: 1024,
          system: 'You are the VNC Radio AI Growth Assistant. You help radio station managers and artists with social media campaigns, brand pitches, station copy, artist outreach, ad partnerships, and growth strategy. Keep answers concise and practical. VNC Radio is an urban music platform featuring Hip-Hop, R&B, Trap, Gospel, Reggae, and Classic Hip-Hop stations.',
          messages: messages.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })),
        }),
      });

      const data = await response.json();
      if (data.content?.[0]?.text) {
        jsonRes(res, 200, { reply: data.content[0].text });
      } else {
        jsonRes(res, 500, { error: 'No response from AI' });
      }
    } catch (err) {
      console.error('AI error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 9. LOG A PLAY (called by Liquidsoap on_metadata) ──────────────────────
  if (req.method === 'POST' && pathname === '/api/log-play') {
    try {
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const { station, title, artist, duration_seconds } = await readBodyJson(req);
      if (!station || !title) { jsonRes(res, 400, { error: 'station and title required' }); return; }
      const { error } = await supabaseAdmin.from('play_logs').insert({
        station,
        title: title || 'Unknown',
        artist: artist || 'Unknown',
        played_at: new Date().toISOString(),
        duration_seconds: duration_seconds || null,
      });
      if (error) throw new Error(error.message);
      jsonRes(res, 200, { ok: true });
    } catch (err) {
      console.error('log-play error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 10. PLAY REPORT (admin — ASCAP/BMI/SoundExchange CSV) ──────────────────
  if (req.method === 'POST' && pathname === '/api/play-report') {
    try {
      const { adminUser, adminPass, year, month } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }

      // Build date range
      const y = parseInt(year) || new Date().getFullYear();
      const m = parseInt(month) || new Date().getMonth() + 1;
      const start = new Date(y, m - 1, 1).toISOString();
      const end   = new Date(y, m, 1).toISOString();

      const { data: logs, error } = await supabaseAdmin
        .from('play_logs')
        .select('*')
        .gte('played_at', start)
        .lt('played_at', end)
        .order('played_at', { ascending: true });

      if (error) throw new Error(error.message);

      // Aggregate plays per artist+title for licensing reports
      const agg = {};
      (logs || []).forEach(row => {
        const key = `${row.artist}|||${row.title}`;
        if (!agg[key]) agg[key] = { artist: row.artist, title: row.title, play_count: 0, stations: new Set() };
        agg[key].play_count++;
        agg[key].stations.add(row.station);
      });

      const summary = Object.values(agg).map(r => ({
        artist: r.artist,
        title: r.title,
        play_count: r.play_count,
        stations: [...r.stations].join(', '),
      })).sort((a, b) => b.play_count - a.play_count);

      // Also build CSV for export
      const csvRows = ['Artist,Title,Plays,Stations'];
      summary.forEach(r => {
        csvRows.push(`"${r.artist}","${r.title}",${r.play_count},"${r.stations}"`);
      });
      const csv = csvRows.join('\n');

      jsonRes(res, 200, {
        period: `${y}-${String(m).padStart(2,'0')}`,
        total_plays: (logs || []).length,
        unique_tracks: summary.length,
        summary,
        csv,
      });
    } catch (err) {
      console.error('play-report error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 11b. STATION TRACKS — list tracks for a station from Storage (service role bypasses RLS) ─
  if (req.method === 'GET' && pathname === '/api/station-tracks') {
    try {
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const folder = new URL(req.url, 'http://localhost').searchParams.get('folder') || '';
      if (!folder || !/^[a-z]+$/.test(folder)) { jsonRes(res, 400, { error: 'invalid folder' }); return; }
      const { data, error } = await supabaseAdmin.storage
        .from('radio-tracks')
        .list(folder + '/', { limit: 200, sortBy: { column: 'name', order: 'asc' } });
      if (error) { jsonRes(res, 500, { error: error.message }); return; }
      const files = (data || []).filter(f => f.name && f.name !== '.emptyFolderPlaceholder' && /\.(mp3|m4a)$/i.test(f.name));
      // Generate signed URLs (1 hour) — works even if bucket is not public
      const paths = files.map(f => `${folder}/${f.name}`);
      let tracks = [];
      if (paths.length > 0) {
        const { data: signed, error: signErr } = await supabaseAdmin.storage
          .from('radio-tracks')
          .createSignedUrls(paths, 3600);
        if (signErr) {
          // Fall back to public URLs
          tracks = files.map(f => {
            const { data: { publicUrl } } = supabaseAdmin.storage.from('radio-tracks').getPublicUrl(`${folder}/${f.name}`);
            return { name: f.name, url: publicUrl };
          });
        } else {
          tracks = (signed || []).map((s, i) => ({ name: files[i].name, url: s.signedUrl }));
        }
      }
      jsonRes(res, 200, { tracks });
    } catch (err) {
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 11. REFRESH TRACKS (admin — redeploys Liquidsoap to pick up new uploads) ─
  if (req.method === 'POST' && pathname === '/api/refresh-tracks') {
    try {
      const { adminUser, adminPass } = await readBodyJson(req);
      if (adminUser !== ADMIN_USER || adminPass !== ADMIN_PASS) {
        jsonRes(res, 401, { error: 'Unauthorized' }); return;
      }
      const RAILWAY_API_TOKEN    = process.env.RAILWAY_API_TOKEN;
      const LIQUIDSOAP_SERVICE_ID = process.env.LIQUIDSOAP_SERVICE_ID;
      const ENV_ID               = process.env.RAILWAY_ENVIRONMENT_ID;
      if (!RAILWAY_API_TOKEN || !LIQUIDSOAP_SERVICE_ID || !ENV_ID) {
        jsonRes(res, 500, { error: 'Railway redeploy not configured' }); return;
      }

      // Railway GraphQL API — trigger redeploy of Liquidsoap
      const mutation = `
        mutation {
          serviceInstanceRedeploy(
            environmentId: "${ENV_ID}",
            serviceId: "${LIQUIDSOAP_SERVICE_ID}"
          )
        }
      `;
      const railwayRes = await fetch('https://backboard.railway.com/graphql/v2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${RAILWAY_API_TOKEN}`,
        },
        body: JSON.stringify({ query: mutation }),
      });
      const railwayData = await railwayRes.json();
      if (railwayData.errors) {
        throw new Error(railwayData.errors[0].message);
      }
      console.log('Liquidsoap redeploy triggered via /api/refresh-tracks');
      jsonRes(res, 200, { ok: true, message: 'Stations refreshing — new tracks will be live in ~60 seconds' });
    } catch (err) {
      console.error('refresh-tracks error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 12. ARTIST REFRESH (approved artists — redeploys Liquidsoap after upload) ─
  if (req.method === 'POST' && pathname === '/api/artist-refresh') {
    try {
      const { artistId } = await readBodyJson(req);
      if (!artistId) { jsonRes(res, 400, { error: 'artistId required' }); return; }

      // Verify artist is approved in Supabase
      if (!supabaseAdmin) { jsonRes(res, 500, { error: 'DB not configured' }); return; }
      const { data: artist, error: artistErr } = await supabaseAdmin
        .from('artists')
        .select('id, status')
        .eq('id', artistId)
        .single();
      if (artistErr || !artist) { jsonRes(res, 404, { error: 'Artist not found' }); return; }
      if (artist.status !== 'approved') { jsonRes(res, 403, { error: 'Artist not approved' }); return; }

      const RAILWAY_API_TOKEN    = process.env.RAILWAY_API_TOKEN;
      const LIQUIDSOAP_SERVICE_ID = process.env.LIQUIDSOAP_SERVICE_ID;
      const ENV_ID               = process.env.RAILWAY_ENVIRONMENT_ID;
      if (!RAILWAY_API_TOKEN || !LIQUIDSOAP_SERVICE_ID || !ENV_ID) {
        jsonRes(res, 500, { error: 'Railway redeploy not configured' }); return;
      }
      const mutation = `
        mutation {
          serviceInstanceRedeploy(
            environmentId: "${ENV_ID}",
            serviceId: "${LIQUIDSOAP_SERVICE_ID}"
          )
        }
      `;
      const railwayRes = await fetch('https://backboard.railway.com/graphql/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${RAILWAY_API_TOKEN}` },
        body: JSON.stringify({ query: mutation }),
      });
      const railwayData = await railwayRes.json();
      if (railwayData.errors) throw new Error(railwayData.errors[0].message);
      console.log(`Liquidsoap redeploy triggered by artist ${artistId}`);
      jsonRes(res, 200, { ok: true, message: 'Stations refreshing — new tracks will be live in ~60 seconds' });
    } catch (err) {
      console.error('artist-refresh error:', err.message);
      jsonRes(res, 500, { error: err.message });
    }
    return;
  }

  // ── 13. STATIC FILE SERVING ─────────────────────────────────────────────────
  let filePath = path.join(DIST, pathname === '/' ? 'index.html' : pathname);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, 'index.html');
  }

  const ext = path.extname(filePath);
  const contentType = mime[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });

}).listen(PORT, '0.0.0.0', () => {
  console.log(`VNC Radio running on port ${PORT}`);
});
