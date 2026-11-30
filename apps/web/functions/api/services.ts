// Cloudflare Pages Function for /api/services using Cloudflare D1 SQL
interface Env {
  DB?: any;
}

const corsHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

async function ensureServicesTable(db: any) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      location TEXT,
      lat REAL,
      lng REAL,
      rating REAL DEFAULT 5.0,
      reviews INTEGER DEFAULT 0,
      rate TEXT,
      experience TEXT,
      availableToday INTEGER DEFAULT 1,
      avatar TEXT,
      speciality TEXT,
      phone TEXT,
      email TEXT,
      status TEXT DEFAULT 'APPROVED',
      verified INTEGER DEFAULT 1,
      isCustom INTEGER DEFAULT 1,
      submittedBy TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestGet(context: { request: Request; env: Env }) {
  try {
    if (!context.env?.DB) {
      return new Response(JSON.stringify({ success: true, services: [] }), { headers: corsHeaders });
    }
    await ensureServicesTable(context.env.DB);
    const { results } = await context.env.DB.prepare('SELECT * FROM services ORDER BY created_at DESC').all();
    const services = (results || []).map((s: any) => ({
      ...s,
      verified: Boolean(s.verified ?? 1),
      availableToday: Boolean(s.availableToday ?? 1),
      isCustom: Boolean(s.isCustom ?? 1),
      status: s.status || 'APPROVED',
    }));
    return new Response(JSON.stringify({ success: true, services, source: 'cloudflare-d1' }), { headers: corsHeaders });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err?.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  try {
    if (!context.env?.DB) {
      return new Response(JSON.stringify({ success: false, error: 'D1 not bound' }), { status: 500, headers: corsHeaders });
    }
    await ensureServicesTable(context.env.DB);
    const body = (await context.request.json()) as any;
    const { name, category, location, lat, lng, rate, experience, speciality, phone, email, avatar, availableToday, submittedBy } = body;

    if (!name || !category) {
      return new Response(JSON.stringify({ success: false, error: 'Name and Category are required' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const id = `srv_custom_${Date.now()}`;
    const finalAvatar =
      avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}&backgroundColor=b6e3f4`;

    await context.env.DB.prepare(`
      INSERT INTO services (id, name, category, location, lat, lng, rate, experience, speciality, phone, email, avatar, availableToday, submittedBy, status, verified, isCustom)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', 1, 1)
    `)
      .bind(
        id,
        name.trim(),
        category.trim(),
        location?.trim() || 'Ajeenkya Residency & Society',
        typeof lat === 'number' ? lat : null,
        typeof lng === 'number' ? lng : null,
        rate?.trim() || '₹350/hr',
        experience?.trim() || '3 years',
        speciality?.trim() || `Professional ${category} services`,
        phone?.trim() || '+91 98000 00000',
        email?.trim() || '',
        finalAvatar,
        availableToday !== undefined ? (availableToday ? 1 : 0) : 1,
        submittedBy || name
      )
      .run();

    const newService = await context.env.DB.prepare('SELECT * FROM services WHERE id = ?').bind(id).first();
    return new Response(JSON.stringify({ success: true, service: newService, source: 'cloudflare-d1' }), {
      status: 201,
      headers: corsHeaders,
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err?.message }), { status: 500, headers: corsHeaders });
  }
}

export async function onRequestDelete(context: { request: Request; env: Env }) {
  try {
    const url = new URL(context.request.url);
    const id = url.searchParams.get('id');
    if (context.env?.DB && id) {
      await context.env.DB.prepare('DELETE FROM services WHERE id = ?').bind(id).run();
    }
    return new Response(JSON.stringify({ success: true }), { headers: corsHeaders });
  } catch (err: any) {
    return new Response(JSON.stringify({ success: false, error: err?.message }), { status: 500, headers: corsHeaders });
  }
}
