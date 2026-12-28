// Cloudflare Pages Function: /api/sync
// 可选功能：如果你将网站部署到 Cloudflare Pages，并在设置中绑定一个免费 KV 命名空间（变量名设为 QUIZ_KV），
// 即可在网站「☁️ 云同步 → Cloudflare 口令同步」中输入自定义口令实现免 Token 多端自动同步。

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

function sanitizeCode(raw) {
  const code = (raw || "").trim();
  if (code.length < 6 || code.length > 64) return null;
  if (!/^[a-zA-Z0-9_-]+$/.test(code)) return null;
  return `quiz_progress_${code}`;
}

export async function onRequestGet({ request, env }) {
  if (!env || !env.QUIZ_KV) {
    return new Response(
      JSON.stringify({ error: "未绑定 QUIZ_KV 命名空间" }),
      { status: 501, headers: CORS_HEADERS }
    );
  }
  const url = new URL(request.url);
  const key = sanitizeCode(url.searchParams.get("code"));
  if (!key) {
    return new Response(
      JSON.stringify({ error: "同步口令需为 6~64 位字母、数字、下划线或短横线" }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
  const stored = await env.QUIZ_KV.get(key, { type: "json" });
  if (!stored) {
    return new Response(JSON.stringify({ data: null }), { status: 404, headers: CORS_HEADERS });
  }
  return new Response(JSON.stringify({ data: stored }), { status: 200, headers: CORS_HEADERS });
}

export async function onRequestPut({ request, env }) {
  if (!env || !env.QUIZ_KV) {
    return new Response(
      JSON.stringify({ error: "未绑定 QUIZ_KV 命名空间" }),
      { status: 501, headers: CORS_HEADERS }
    );
  }
  const url = new URL(request.url);
  const key = sanitizeCode(url.searchParams.get("code"));
  if (!key) {
    return new Response(
      JSON.stringify({ error: "同步口令需为 6~64 位字母、数字、下划线或短横线" }),
      { status: 400, headers: CORS_HEADERS }
    );
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "无效的 JSON 数据" }), { status: 400, headers: CORS_HEADERS });
  }
  if (!body || !body.data || typeof body.data !== "object") {
    return new Response(JSON.stringify({ error: "缺少 data 字段" }), { status: 400, headers: CORS_HEADERS });
  }
  await env.QUIZ_KV.put(key, JSON.stringify(body.data));
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: CORS_HEADERS });
}
