/**
 * Proxy for STS checklist forms → Hackthone backend (Zoho Creator).
 * Parses FormData from browser forms and forwards JSON to:
 *   POST/PUT → /api/sts-checklist/:apiPath
 *   GET      → /api/sts-checklist/:apiPath?operationRef=
 */
function getHackthoneBackend() {
  const raw =
    process.env.HACKTHONE_BACKEND_URL ||
    process.env.NEXT_PUBLIC_HACKTHONE_BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    "http://localhost:4000";
  return raw.replace(/\/$/, "").replace(/\/api\/sts-checklist$/, "");
}

function buildBackendHeaders(contentType) {
  const headers = {};
  if (contentType) headers["Content-Type"] = contentType;
  const apiKey = process.env.HACKTHONE_API_KEY || process.env.API_KEY;
  if (apiKey) headers["X-API-Key"] = apiKey;
  return headers;
}

async function parseSubmissionPayload(request) {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const dataRaw = formData.get("data");
    if (typeof dataRaw === "string") {
      try {
        return JSON.parse(dataRaw);
      } catch {
        return { raw: dataRaw };
      }
    }
    return {};
  }

  if (contentType.includes("application/json")) {
    const body = await request.json();
    if (body?.data && typeof body.data === "object") return body.data;
    if (typeof body?.data === "string") {
      try {
        return JSON.parse(body.data);
      } catch {
        return { raw: body.data };
      }
    }
    return body || {};
  }

  const text = await request.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed?.data && typeof parsed.data === "object") return parsed.data;
    return parsed;
  } catch {
    return { raw: text };
  }
}

async function forwardJson(method, url, payload) {
  const res = await fetch(url, {
    method,
    headers: buildBackendHeaders("application/json"),
    body: JSON.stringify({ data: payload }),
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || res.statusText };
  }

  return Response.json(data, {
    status: res.status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function forwardGet(url) {
  const res = await fetch(url, {
    method: "GET",
    headers: buildBackendHeaders(),
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text || res.statusText };
  }

  return Response.json(data, {
    status: res.status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function handleRequest(request, context, method) {
  const params = await Promise.resolve(context.params || {});
  const pathSegment = Array.isArray(params.path) ? params.path.join("/") : "";
  const requestUrl = new URL(request.url);
  const queryString = requestUrl.search;
  const backend = getHackthoneBackend();

  const url = pathSegment
    ? `${backend}/api/sts-checklist/${pathSegment}${queryString}`
    : `${backend}/api/sts-checklist${queryString}`;

  if (process.env.NODE_ENV === "development") {
    console.info("[sts-proxy]", method, "→", url);
  }

  try {
    if (method === "GET") {
      return forwardGet(url);
    }

    const payload = await parseSubmissionPayload(request);
    return forwardJson(method, url, payload);
  } catch (err) {
    console.error("[sts-proxy]", err);
    return Response.json(
      {
        error:
          err.message ||
          "Cannot reach Hackthone backend. Start it with: cd Hackthone/backend && npm run dev",
      },
      { status: 502 }
    );
  }
}

export async function GET(request, context) {
  return handleRequest(request, context, "GET");
}

export async function POST(request, context) {
  return handleRequest(request, context, "POST");
}

export async function PUT(request, context) {
  return handleRequest(request, context, "PUT");
}
