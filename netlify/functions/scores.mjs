import { getStore } from '@netlify/blobs';

export default async (req) => {
  const store = getStore({ name: 'scores', consistency: 'strong' });
  if (req.method === 'POST') {
    const b = await req.json().catch(() => ({}));
    const name = String(b.name || '').trim().slice(0, 40);
    const surname = String(b.surname || '').trim().slice(0, 40);
    const { score, seconds } = b;
    if (!name || !surname || !Number.isInteger(score) || score < 0 || score > 60 ||
        !Number.isInteger(seconds) || seconds < 0 || seconds > 86400)
      return new Response('Invalid entry', { status: 400 });
    await store.setJSON(crypto.randomUUID(), { name, surname, score, seconds });
  }
  const { blobs } = await store.list();
  const rows = (await Promise.all(blobs.map((x) => store.get(x.key, { type: 'json' })))).filter(Boolean);
  rows.sort((a, b) => b.score - a.score || a.seconds - b.seconds);
  const seen = new Set();
  const top = rows.filter((r) => {
    const k = `${r.name} ${r.surname}`.toLowerCase();
    return !seen.has(k) && seen.add(k);
  }).slice(0, 20);
  return Response.json(top.map((r) => ({ name: `${r.name} ${r.surname[0]}.`, score: r.score, seconds: r.seconds })));
};

export const config = { path: '/api/scores' };
