export const config = { runtime: 'edge' };

const API_KEY =
  'sk-d29a3f5b0f334fdff4ed0c09bb7d96be6f2fda9b7ca7dfc338f3f915c50ffcb7';

export default async function handler(req) {
  const { searchParams } = new URL(req.url);
  const target = searchParams.get('url');

  if (!target) return new Response('Missing url', { status: 400 });

  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }

  if (!parsed.hostname.endsWith('top-tools-ai.com')) {
    return new Response('Forbidden host', { status: 403 });
  }

  // প্রথমে API key দিয়ে চেষ্টা
  let res = await fetch(target, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });

  // 401/403 হলে key ছাড়া চেষ্টা (যদি temp URL পাবলিক হয়)
  if (!res.ok && (res.status === 401 || res.status === 403)) {
    res = await fetch(target);
  }

  if (!res.ok) {
    return new Response(`Image fetch failed: ${res.status}`, {
      status: res.status,
    });
  }

  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': res.headers.get('content-type') || 'image/png',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
