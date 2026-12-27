import { Hono } from 'hono';
import { subjectSchema } from '../../shared/schemas';
import type { AppEnv } from '../env';
import { audit } from '../lib/audit';
import { ApiError, nowIso, parseJson } from '../lib/http';
import { staffOnly } from '../middleware';

export const subjects = new Hono<AppEnv>();

subjects.get('/', async (c) => {
  const staff = c.get('user').role !== 'STUDENT';
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, is_active AS isActive FROM subjects ${staff ? '' : 'WHERE is_active = 1'} ORDER BY sort_order, name`,
  ).all();
  return c.json({ items: results.map((r) => ({ ...r, isActive: r.isActive === 1 })) });
});

// SQLite NOCASE only folds ASCII; also treat "Hoá"/"Hóa" (same tone mark, different letter) as one name.
const subjectKey = (name: string) =>
  name.normalize('NFD').toLocaleLowerCase('vi').split(/\s+/)
    .map((w) => w.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '') + (w.match(/[\u0300\u0301\u0303\u0309\u0323]/g)?.join('') ?? ''))
    .join(' ');

async function assertNameFree(db: D1Database, name: string, exceptId = '') {
  const { results } = await db.prepare('SELECT name FROM subjects WHERE id <> ?').bind(exceptId).all<{ name: string }>();
  if (results.some((r) => subjectKey(r.name) === subjectKey(name))) {
    throw new ApiError(409, 'Môn học đã tồn tại.', 'DUPLICATE', { name: 'Môn học đã tồn tại.' });
  }
}

subjects.post('/', staffOnly, async (c) => {
  const body = await parseJson(c, subjectSchema);
  await assertNameFree(c.env.DB, body.name);
  const id = crypto.randomUUID();
  const max = (await c.env.DB.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM subjects').first<{ m: number }>())?.m ?? 0;
  await c.env.DB.prepare('INSERT INTO subjects (id, name, is_active, sort_order, created_at) VALUES (?, ?, 1, ?, ?)')
    .bind(id, body.name, max + 1, nowIso())
    .run();
  await audit(c.env, c.get('user').id, 'SUBJECT_CREATED', 'subject', id, { name: body.name });
  return c.json({ id }, 201);
});

subjects.patch('/:id', staffOnly, async (c) => {
  const id = c.req.param('id');
  const body = await parseJson(c, subjectSchema.partial());
  if (body.name !== undefined) await assertNameFree(c.env.DB, body.name, id);
  const res = await c.env.DB.prepare('UPDATE subjects SET name = COALESCE(?, name), is_active = COALESCE(?, is_active) WHERE id = ?')
    .bind(body.name ?? null, body.isActive === undefined ? null : body.isActive ? 1 : 0, id)
    .run();
  if (!res.meta.changes) throw new ApiError(404, 'Không tìm thấy môn học.', 'NOT_FOUND');
  await audit(c.env, c.get('user').id, 'SUBJECT_UPDATED', 'subject', id, { ...body });
  return c.json({ ok: true });
});
