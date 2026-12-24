export const config = { runtime: 'edge' };

const API_BASE = 'https://top-tools-ai.com/api/v1';
const API_KEY  = 'sk-d29a3f5b0f334fdff4ed0c09bb7d96be6f2fda9b7ca7dfc338f3f915c50ffcb7';

const ALLOWED = new Set([
  'Top-Tools-Ai-Basic',
  'Top-Tools-Ai-Pro',
  'Top-Tools-Ai-Max',
]);

export default async function handler(req) {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body;
  try { body = await req.json(); }
  catch { return json({ error: 'Invalid JSON' }, 400); }

  const messages = body?.messages;
  if (!Array.isArray(messages) || !messages.length) {
    return json({ error: 'messages required' }, 400);
  }

  const model = ALLOWED.has(body.model) ? body.model : 'Top-Tools-Ai-Basic';

  let upstream;
  try {
    upstream = await fetch(`${API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({ model, messages, stream: true }),
    });
  } catch (e) {
    return json({ error: `Upstream failed: ${e.message}` }, 502);
  }

  if (!upstream.ok) {
    const text = await upstream.text();
    return new Response(
      JSON.stringify({ error: `Upstream ${upstream.status}`, detail: text }),
      { status: upstream.status, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
