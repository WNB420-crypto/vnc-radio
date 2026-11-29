#!/usr/bin/env node
/**
 * One-time backfill: sync all approved VNC Radio artists to RV Global.
 * Run with:  node scripts/sync-approved-to-rv.js
 * Env vars needed: SUPABASE_URL, SUPABASE_SERVICE_KEY, RV_CATALOG_URL, RV_CATALOG_PASSWORD
 */

require('dotenv').config({ path: __dirname + '/../.env' });
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL      = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;
const RV_CATALOG_URL    = process.env.RV_CATALOG_URL || 'https://rv-catalog-production.up.railway.app';
const RV_CATALOG_PASSWORD = process.env.RV_CATALOG_PASSWORD;

async function main() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !RV_CATALOG_PASSWORD) {
    console.error('Missing SUPABASE_URL, SUPABASE_SERVICE_KEY or RV_CATALOG_PASSWORD');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // Fetch all approved artists
  const { data: artists, error } = await supabase
    .from('artists')
    .select('*')
    .eq('status', 'approved');

  if (error) {
    console.error('Supabase error:', error.message);
    process.exit(1);
  }

  console.log(`Found ${artists.length} approved artist(s).`);

  let synced = 0, skipped = 0, failed = 0;

  for (const artist of artists) {
    const name = artist.artist_name || artist.name || 'Unknown';
    try {
      const res = await fetch(`${RV_CATALOG_URL}/api/add-artist`, {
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

      const data = await res.json().catch(() => ({}));

      if (data.ok) {
        console.log(`  ✓ Synced: ${name}`);
        synced++;
      } else {
        console.log(`  ⚠ Already exists or error for ${name}:`, data.error || JSON.stringify(data));
        skipped++;
      }
    } catch (err) {
      console.error(`  ✗ Failed: ${name} —`, err.message);
      failed++;
    }
  }

  console.log(`\nDone. Synced: ${synced} | Skipped/exists: ${skipped} | Failed: ${failed}`);
}

main();
