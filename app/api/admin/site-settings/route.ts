import { now, run, settings, transaction } from '@/lib/api/db';
import { ADMIN, authorized, body, fail, json, object, text } from '@/lib/api/http';

export async function GET() {
  return authorized(ADMIN, () => json({ site_settings: settings() }));
}

export async function PUT(request: Request) {
  return authorized(ADMIN, async () => {
    const input = await body(request);
    const updates = Object.hasOwn(input, 'key') && Object.hasOwn(input, 'value')
      ? [[text(input.key, 'key', 120), input.value] as const]
      : Object.entries(Object.hasOwn(input, 'settings') ? object(input.settings, 'settings') : input);
    if (!updates.length || updates.length > 100) fail(400, 'Provide between 1 and 100 settings');
    return transaction(() => {
      const timestamp = now();
      for (const [key, value] of updates) {
        const serialized = JSON.stringify(value);
        if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/.test(key) || !serialized || serialized.length > 100_000) {
          fail(400, 'Invalid setting key or value');
        }
        run(`INSERT INTO site_settings (key, value_json, updated_at) VALUES (?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
        key, serialized, timestamp);
      }
      return json({ site_settings: settings() });
    });
  });
}
