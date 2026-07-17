/**
 * Direct proxy to Hackthone backend form submit API (optional shortcut).
 * POST /api/hackthone/:slug/submit → backend /api/forms/:slug/submit
 */
function getHackthoneBackend() {
  const raw =
    process.env.HACKTHONE_BACKEND_URL ||
    process.env.NEXT_PUBLIC_HACKTHONE_BACKEND_URL ||
    "http://localhost:4000";
  return raw.replace(/\/$/, "");
}

function buildHeaders(contentType) {
  const headers = {};
  if (contentType) headers["Content-Type"] = contentType;
  const apiKey = process.env.HACKTHONE_API_KEY || process.env.API_KEY;
  if (apiKey) headers["X-API-Key"] = apiKey;
  return headers;
}

export async function POST(request, context) {
  const params = await context.params;
  const slug = params.slug;
  const backend = getHackthoneBackend();
  const url = `${backend}/api/forms/${encodeURIComponent(slug)}/submit`;

  try {
    const body = await request.text();
    const res = await fetch(url, {
      method: "POST",
      headers: buildHeaders("application/json"),
      body,
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return Response.json({ error: err.message || "Backend unavailable" }, { status: 502 });
  }
}
