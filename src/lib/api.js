/**
 * API helpers for STS Checklist forms (Hackthone → Zoho Creator).
 */

import { API_BASE_URL, HACKTHONE_BACKEND_URL } from "./config";

function buildHeaders() {
  const headers = { "Content-Type": "application/json" };
  if (typeof window === "undefined" && process.env.HACKTHONE_API_KEY) {
    headers["X-API-Key"] = process.env.HACKTHONE_API_KEY;
  }
  return headers;
}

async function parseJsonResponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: response.statusText || "Invalid response" };
  }
}

/**
 * Submit to Hackthone backend — generates PDF and uploads to Creator by Reference_Number.
 */
export async function submitToCreator(slug, operationRef, data) {
  const base =
    typeof window !== "undefined" ? "/api/hackthone" : `${HACKTHONE_BACKEND_URL}/api/forms`;
  const url = `${base}/${encodeURIComponent(slug)}/submit`;

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify({ operationRef, data }),
    });
  } catch (err) {
    throw new Error(
      err.message === "Failed to fetch"
        ? "Cannot reach Hackthone backend. Run: cd Hackthone/backend && npm run dev"
        : err.message
    );
  }

  const result = await parseJsonResponse(response);
  if (!response.ok) {
    throw new Error(result.error || `Failed to submit ${slug}`);
  }
  return result;
}

/**
 * Legacy helper — submit via sts-proxy (FormData compatible path).
 */
export async function submitChecklistForm(apiPath, data, signatureFile = null) {
  const formData = new FormData();
  formData.append("data", JSON.stringify(data));

  if (signatureFile && signatureFile instanceof File && signatureFile.name) {
    formData.append("signature", signatureFile);
  }

  const url = `${API_BASE_URL}/${apiPath}/create`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      body: formData,
    });
  } catch (err) {
    throw new Error(
      err.message === "Failed to fetch"
        ? "Cannot reach Hackthone backend. Run: cd Hackthone/backend && npm run dev"
        : err.message
    );
  }

  const result = await parseJsonResponse(response);
  if (!response.ok) {
    throw new Error(result.error || `Failed to submit ${apiPath}`);
  }
  return result;
}

export async function submitDeclarationOfSea(body) {
  const url = `${API_BASE_URL}/ops-ofd-005e/create`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify({ data: body }),
    });
  } catch (err) {
    throw new Error(
      err.message === "Failed to fetch"
        ? "Cannot reach Hackthone backend."
        : err.message
    );
  }
  const result = await parseJsonResponse(response);
  if (!response.ok) {
    throw new Error(result.error || "Failed to submit declaration");
  }
  return result;
}

export function dataURLtoFile(dataUrl, filename = "signature.png") {
  const arr = dataUrl.split(",");
  const mime = arr[0].match(/:(.*?);/)?.[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new File([u8arr], filename, { type: mime });
}
