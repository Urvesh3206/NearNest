import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const USERS_FILE = path.join(process.cwd(), 'src', 'data', 'users.json');

interface StoredUser {
  uid: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'RESIDENT' | 'SERVICE_PROVIDER' | 'BUSINESS' | 'ADMIN';
  phone?: string;
  society?: string;
  unit?: string;
  city?: string;
  bio?: string;
  photoURL?: string;
  coverURL?: string;
  businessName?: string;
  businessCategory?: string;
  serviceCategory?: string;
  hourlyRate?: string;
  joinedDate?: string;
  createdAt: string;
}

function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function getDefaultUsers(): StoredUser[] {
  return [
    {
      uid: 'usr_admin_001',
      name: 'Urvesh Rane',
      email: 'urveshrane3206@gmail.com',
      passwordHash: hashPassword('Admin@123'),
      role: 'ADMIN',
      phone: '+91 9373571631',
      society: 'Ajeenkya Residency & Central Society',
      unit: 'Tower A 401',
      city: 'Pune, Maharashtra',
      bio: 'Founder & Super Administrator of NearNest.',
      photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=400&auto=format&fit=crop',
      coverURL: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1600&auto=format&fit=crop',
      joinedDate: 'January 2024',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ];
}

function readUsers(): StoredUser[] {
  try {
    const dir = path.dirname(USERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(USERS_FILE)) {
      const defaults = getDefaultUsers();
      fs.writeFileSync(USERS_FILE, JSON.stringify(defaults, null, 2), 'utf-8');
      return defaults;
    }
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : getDefaultUsers();
  } catch {
    return getDefaultUsers();
  }
}

function writeUsers(users: StoredUser[]) {
  try {
    const dir = path.dirname(USERS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist users.json:', err);
  }
}

function sanitizeUser(u: StoredUser) {
  const { passwordHash: _removed, ...safe } = u;
  return safe;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'signup') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const name = String(body.name || '').trim();
      const role = body.role || 'RESIDENT';

      if (!email || !email.includes('@') || !password || password.length < 6 || !name) {
        return NextResponse.json(
          { success: false, error: 'Name, valid email, and password (min 6 chars) are required.' },
          { status: 400 }
        );
      }

      const users = readUsers();
      if (users.some((u) => u.email.toLowerCase() === email)) {
        return NextResponse.json(
          { success: false, error: 'An account with this email already exists. Please log in.' },
          { status: 409 }
        );
      }

      const newUser: StoredUser = {
        uid: `usr_${Date.now()}`,
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        phone: body.phone || '+91 98000 00000',
        society: body.society || 'Ajeenkya Residency',
        unit: body.unit || (role === 'RESIDENT' ? 'Unit 101' : role === 'BUSINESS' ? 'Local Shop' : 'Service Zone'),
        city: body.city || 'Pune, India',
        bio: body.bio || `${name} (${role}) on NearNest.`,
        businessName: body.businessName,
        businessCategory: body.businessCategory,
        serviceCategory: body.serviceCategory,
        hourlyRate: body.hourlyRate,
        joinedDate: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
        createdAt: new Date().toISOString(),
      };

      users.push(newUser);
      writeUsers(users);

      return NextResponse.json({ success: true, user: sanitizeUser(newUser) }, { status: 201 });
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!email || !password) {
        return NextResponse.json(
          { success: false, error: 'Email and password are required.' },
          { status: 400 }
        );
      }

      const users = readUsers();
      const found = users.find((u) => u.email.toLowerCase() === email);

      if (!found) {
        return NextResponse.json(
          { success: false, error: 'No account found with this email. Please sign up first.' },
          { status: 401 }
        );
      }

      if (found.passwordHash !== hashPassword(password)) {
        return NextResponse.json(
          { success: false, error: 'Incorrect password. Please try again.' },
          { status: 401 }
        );
      }

      return NextResponse.json({ success: true, user: sanitizeUser(found) }, { status: 200 });
    }

    if (action === 'update') {
      const email = String(body.email || '').trim().toLowerCase();
      const users = readUsers();
      const idx = users.findIndex((u) => u.email.toLowerCase() === email);
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'User not found.' }, { status: 404 });
      }
      const { passwordHash: _ignore, role: _ignoreRole, uid: _ignoreUid, ...allowedUpdates } = body.updates || {};
      users[idx] = { ...users[idx], ...allowedUpdates };
      writeUsers(users);
      return NextResponse.json({ success: true, user: sanitizeUser(users[idx]) }, { status: 200 });
    }

    return NextResponse.json({ success: false, error: 'Invalid auth action.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Authentication failed' },
      { status: 500 }
    );
  }
}
