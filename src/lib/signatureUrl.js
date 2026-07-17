/**
 * Resolve signature image URLs for update-mode prefill.
 * Hackthone stores base64 in JSON; legacy /uploads paths resolve against this app origin.
 */
export function getSignatureUrl(signature) {
  if (!signature) return "";

  if (
    signature.startsWith("http://") ||
    signature.startsWith("https://") ||
    signature.startsWith("data:")
  ) {
    return signature;
  }

  if (signature.startsWith("/uploads") || signature.startsWith("/")) {
    const baseUrl =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_FORMS_BASE_URL ||
          process.env.NEXT_PUBLIC_HACKTHONE_FORMS_URL ||
          "http://localhost:3001";
    const cleanBaseUrl = baseUrl.replace(/\/$/, "");
    return `${cleanBaseUrl}${signature}`;
  }

  return signature;
}
