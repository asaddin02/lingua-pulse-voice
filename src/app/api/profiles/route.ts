export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDbInitialized, ensureProfileInitialized, getActiveProfileId } from '@/db';
import { profiles, userStats } from '@/db/schema';
import { asc, eq } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    ensureDbInitialized();
    const activeProfileId = getActiveProfileId(req);
    const list = db.select().from(profiles).orderBy(asc(profiles.id)).all();
    const statsList = db.select().from(userStats).all();
    const statsById = new Map(statsList.map((s) => [s.id, s]));

    return NextResponse.json({
      activeProfileId,
      profiles: list.map((p) => {
        const st = statsById.get(p.id);
        return {
          ...p,
          xp: st?.xp ?? 0,
          streakDays: st?.streakDays ?? 0,
          detectedCefr: st?.detectedCefr ?? 'A1',
        };
      }),
    });
  } catch (error) {
    console.error('GET /api/profiles error:', error);
    return NextResponse.json({ error: 'Failed to load profiles' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureDbInitialized();
    const body = await req.json();
    const name = String(body.name || '').trim().slice(0, 40) || 'New Learner';
    const avatar = String(body.avatar || '🌱').trim().slice(0, 8);
    const timezone = String(body.timezone || 'UTC').trim();

    const inserted = db
      .insert(profiles)
      .values({ name, avatar, timezone })
      .run();
    const newId = Number(inserted.lastInsertRowid);
    ensureProfileInitialized(newId);

    const created = db.select().from(profiles).where(eq(profiles.id, newId)).get();
    return NextResponse.json({ profile: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/profiles error:', error);
    return NextResponse.json({ error: 'Failed to create profile' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    ensureDbInitialized();
    const body = await req.json();
    const id = Number(body.id || getActiveProfileId(req));
    const existing = db.select().from(profiles).where(eq(profiles.id, id)).get();
    if (!existing) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const name = body.name !== undefined ? String(body.name).trim().slice(0, 40) || existing.name : existing.name;
    const avatar = body.avatar !== undefined ? String(body.avatar).trim().slice(0, 8) || existing.avatar : existing.avatar;
    const timezone = body.timezone !== undefined ? String(body.timezone).trim() || existing.timezone : existing.timezone;

    db.update(profiles)
      .set({ name, avatar, timezone })
      .where(eq(profiles.id, id))
      .run();

    db.update(userStats)
      .set({ timezone })
      .where(eq(userStats.id, id))
      .run();

    const updated = db.select().from(profiles).where(eq(profiles.id, id)).get();
    return NextResponse.json({ profile: updated });
  } catch (error) {
    console.error('PATCH /api/profiles error:', error);
    return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
  }
}
