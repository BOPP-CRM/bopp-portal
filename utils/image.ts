/**
 * Browser <img> helper for partner-uploaded images.
 *
 * S3/CloudFront URLs are loaded through `/media/proxy-image` (allowlisted).
 * Backend attachment URLs (e.g. `https://odoo-dev.bopp.digital/api/portal/...`)
 * must load directly — the proxy previously only allowed `amazonaws.com`, which
 * broke Broadcast hero previews after the S3→ir.attachment fallback.
 */
export function getProxiedImageUrl(url: string | false | null | undefined) {
  if (!url) return null;
  const trimmed = String(url).trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.hostname.endsWith("amazonaws.com")) {
      return `/media/proxy-image?url=${encodeURIComponent(trimmed)}`;
    }
  } catch {
    // Non-absolute URLs: return as-is.
  }

  return trimmed;
}
