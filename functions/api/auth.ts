// Cloudflare Pages Function for /api/auth using Cloudflare D1 SQL
interface Env {
  DB?: any;
}

async function hashPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function ensureUsersTable(db: any) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'RESIDENT',
      phone TEXT,
      society TEXT,
      unit TEXT,
      city TEXT,
      bio TEXT,
      photoURL TEXT,
      coverURL TEXT,
      businessName TEXT,
      businessCategory TEXT,
      serviceCategory TEXT,
      hourlyRate TEXT,
      joinedDate TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `).run();

  const adminHash = await hashPassword('Admin@123');
  await db.prepare(`
    INSERT OR IGNORE INTO users (uid, name, email, passwordHash, role, phone, society, unit, city, bio, joinedDate)
    VALUES (?, ?, ?, ?, 'ADMIN', ?, ?, ?, ?, ?, ?)
  `).bind(
    'usr_admin_001',
    'Urvesh Rane',
    'urveshrane3206@gmail.com',
    adminHash,
    '+91 9373571631',
    'Ajeenkya Residency & Central Society',
    'Tower A 401',
    'Pune, Maharashtra',
    'Founder & Super Administrator of NearNest.',
    'January 2024'
  ).run();
}

function sanitizeUser(u: any) {
  const { passwordHash: _removed, ...safe } = u;
  return safe;
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    if (!context.env?.DB) {
      return new Response(JSON.stringify({ success: false, error: 'D1 database not bound' }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    await ensureUsersTable(context.env.DB);
    const body = (await context.request.json()) as any;
    const { action } = body;

    if (action === 'signup') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || '').trim();
      const role = body.role || 'RESIDENT';

      if (!email || !email.includes('@') || !password || password.length < 6 || !name) {
        return new Response(
          JSON.stringify({ success: false, error: 'Name, valid email, and password (min 6 chars) are required.' }),
          { status: 400, headers: corsHeaders }
        );
      }

      const existing = await context.env.DB.prepare('SELECT uid FROM users WHERE LOWER(email) = ?').bind(email).first();
      if (existing) {
        return new Response(
          JSON.stringify({ success: false, error: 'An account with this email already exists. Please log in.' }),
          { status: 409, headers: corsHeaders }
        );
      }

      const uid = `usr_${Date.now()}`;
      const passwordHash = await hashPassword(password);
      const joinedDate = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
      const phone = body.phone || '+91 98000 00000';
      const society = body.society || 'Ajeenkya Residency';
      const unit = body.unit || (role === 'RESIDENT' ? 'Unit 101' : role === 'BUSINESS' ? 'Local Shop' : 'Service Zone');
      const city = body.city || 'Pune, India';
      const bio = body.bio || `${name} (${role}) on NearNest.`;

      await context.env.DB.prepare(`
        INSERT INTO users (uid, name, email, passwordHash, role, phone, society, unit, city, bio, joinedDate)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(uid, name, email, passwordHash, role, phone, society, unit, city, bio, joinedDate).run();

      const created = await context.env.DB.prepare('SELECT * FROM users WHERE uid = ?').bind(uid).first();
      return new Response(JSON.stringify({ success: true, user: sanitizeUser(created) }), {
        status: 201,
        headers: corsHeaders,
      });
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      const found = await context.env.DB.prepare('SELECT * FROM users WHERE LOWER(email) = ?').bind(email).first();
      if (!found) {
        return new Response(
          JSON.stringify({ success: false, error: 'No account found with this email. Please sign up first.' }),
          { status: 401, headers: corsHeaders }
        );
      }

      const incomingHash = await hashPassword(password);
      if (found.passwordHash !== incomingHash) {
        return new Response(
          JSON.stringify({ success: false, error: 'Incorrect password. Please try again.' }),
          { status: 401, headers: corsHeaders }
        );
      }

      return new Response(JSON.stringify({ success: true, user: sanitizeUser(found) }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (action === 'update') {
      const email = String(body.email || '').trim().toLowerCase();
      const updates = body.updates || {};
      await context.env.DB.prepare(`
        UPDATE users SET
          name = COALESCE(?, name),
          phone = COALESCE(?, phone),
          society = COALESCE(?, society),
          unit = COALESCE(?, unit),
          city = COALESCE(?, city),
          bio = COALESCE(?, bio)
        WHERE LOWER(email) = ?
      `).bind(
        updates.name ?? null,
        updates.phone ?? null,
        updates.society ?? null,
        updates.unit ?? null,
        updates.city ?? null,
        updates.bio ?? null,
        email
      ).run();

      const updated = await context.env.DB.prepare('SELECT * FROM users WHERE LOWER(email) = ?').bind(email).first();
      return new Response(JSON.stringify({ success: true, user: sanitizeUser(updated) }), {
        status: 200,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({ success: false, error: 'Invalid auth action.' }), {
      status: 400,
      headers: corsHeaders,
    });
  } catch (err: any) {
    return new Response(
      JSON.stringify({ success: false, error: err?.message || 'Authentication failed' }),
      { status: 500, headers: corsHeaders }
    );
  }
}
