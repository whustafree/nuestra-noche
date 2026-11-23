import * as SQLite from 'expo-sqlite';
import { FREE_POSTCARDS_PER_MONTH } from '../theme';
import type { DailyAnswer, Member, Plan, SentPostcard } from '../types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = SQLite.openDatabaseAsync('nuestra-noche.db');
  return dbPromise;
}

export async function initDb(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT
    );
    CREATE TABLE IF NOT EXISTS usage (
      month TEXT PRIMARY KEY NOT NULL,
      count INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sent (
      id TEXT PRIMARY KEY NOT NULL,
      postcard_id TEXT NOT NULL,
      recipient TEXT,
      message TEXT,
      month TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS quiz_answers (
      question_id TEXT NOT NULL,
      member TEXT NOT NULL,
      option_id TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (question_id, member)
    );
    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY NOT NULL,
      payload TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS daily (
      date TEXT PRIMARY KEY NOT NULL,
      question_id TEXT NOT NULL,
      yo TEXT,
      pareja TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_sent_month ON sent(month);
  `);
}

export function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function monthKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function dayKey(date = new Date()): string {
  return `${monthKey(date)}-${String(date.getDate()).padStart(2, '0')}`;
}

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [key, value]);
}

/* ---------------- cuota mensual ---------------- */

export async function getUsage(date = new Date()): Promise<{ count: number; limit: number }> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>('SELECT count FROM usage WHERE month = ?', [
    monthKey(date),
  ]);
  return { count: row?.count ?? 0, limit: FREE_POSTCARDS_PER_MONTH };
}

export async function canCreatePostcard(vip: boolean, date = new Date()): Promise<boolean> {
  if (vip) return true;
  const { count, limit } = await getUsage(date);
  return count < limit;
}

export async function recordPostcard(input: {
  postcardId: string;
  recipient: string;
  message: string;
}): Promise<void> {
  const db = await getDb();
  const now = new Date();
  const month = monthKey(now);
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO sent (id, postcard_id, recipient, message, month, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [makeId(), input.postcardId, input.recipient, input.message, month, now.toISOString()],
    );
    await db.runAsync(
      `INSERT INTO usage (month, count) VALUES (?, 1)
       ON CONFLICT(month) DO UPDATE SET count = count + 1`,
      [month],
    );
  });
}

export async function listSent(limit = 50): Promise<SentPostcard[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SentPostcard>(
    'SELECT * FROM sent ORDER BY created_at DESC LIMIT ?',
    [limit],
  );
  return rows;
}

/* ---------------- encuesta ---------------- */

export async function saveQuizAnswer(
  questionId: string,
  member: Member,
  optionId: string,
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO quiz_answers (question_id, member, option_id, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(question_id, member) DO UPDATE SET option_id = excluded.option_id,
       updated_at = excluded.updated_at`,
    [questionId, member, optionId, new Date().toISOString()],
  );
}

export async function getQuizAnswers(member: Member): Promise<Record<string, string>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ question_id: string; option_id: string }>(
    'SELECT question_id, option_id FROM quiz_answers WHERE member = ?',
    [member],
  );
  const out: Record<string, string> = {};
  for (const row of rows) out[row.question_id] = row.option_id;
  return out;
}

export async function clearQuizAnswers(member?: Member): Promise<void> {
  const db = await getDb();
  if (member) await db.runAsync('DELETE FROM quiz_answers WHERE member = ?', [member]);
  else await db.runAsync('DELETE FROM quiz_answers');
}

/* ---------------- planes ---------------- */

export async function savePlan(plan: Plan): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO plans (id, payload, created_at) VALUES (?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload = excluded.payload`,
    [plan.id, JSON.stringify(plan), plan.createdAt],
  );
}

export async function listPlans(): Promise<Plan[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ payload: string }>(
    'SELECT payload FROM plans ORDER BY created_at DESC',
  );
  const out: Plan[] = [];
  for (const row of rows) {
    try {
      out.push(JSON.parse(row.payload) as Plan);
    } catch {
      // registro corrupto: se ignora
    }
  }
  return out;
}

export async function removePlan(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM plans WHERE id = ?', [id]);
}

/* ---------------- momento del día ---------------- */

export async function setDailyAnswer(
  date: string,
  questionId: string,
  member: Member,
  value: string,
): Promise<void> {
  const db = await getDb();
  const column = member === 'yo' ? 'yo' : 'pareja';
  await db.runAsync(
    `INSERT INTO daily (date, question_id, ${column}) VALUES (?, ?, ?)
     ON CONFLICT(date) DO UPDATE SET ${column} = excluded.${column},
       question_id = excluded.question_id`,
    [date, questionId, value],
  );
}

export async function getDaily(date: string): Promise<DailyAnswer | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    date: string;
    question_id: string;
    yo: string | null;
    pareja: string | null;
  }>('SELECT * FROM daily WHERE date = ?', [date]);
  if (!row) return null;
  return {
    date: row.date,
    questionId: row.question_id,
    yo: row.yo,
    pareja: row.pareja,
  };
}

export async function registerDailyActivity(date: string): Promise<number> {
  const current = Number((await getMeta('streak')) ?? 0);
  const last = await getMeta('last_daily_date');
  if (last === date) return current;
  const yesterday = new Date(`${date}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = dayKey(yesterday);
  const next = last === yKey ? current + 1 : 1;
  await setMeta('streak', String(next));
  await setMeta('last_daily_date', date);
  return next;
}
