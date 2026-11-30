import type { IncomingHttpHeaders } from "node:http";

const PORT = 3777;
const LOCAL_HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);

export function isTrustedDashboardRequest(
  method: string | undefined,
  headers: IncomingHttpHeaders,
): boolean {
  const host = headers.host?.toLowerCase();
  if (!host || !LOCAL_HOSTS.has(host)) return false;

  const origin = headers.origin;
  if (origin && origin !== `http://${host}`) return false;

  const fetchSite = headers["sec-fetch-site"];
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return false;

  // Browsers send Origin on same-origin POSTs. Requiring it also blocks HTML
  // form posts from an unrelated webpage, which do not need a CORS preflight.
  if (method && !["GET", "HEAD", "OPTIONS"].includes(method) && origin !== `http://${host}`) {
    return false;
  }

  return true;
}
