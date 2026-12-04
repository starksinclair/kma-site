import type { APIRoute } from "astro";
// From node:crypto rather than the global, which is not available by
// default on Node 18 runtimes.
import { randomUUID } from "node:crypto";
import {
  CSRF_COOKIE,
  GITHUB_ORIGIN,
  PROVIDER,
  env,
  errorResponse,
  resolveScope,
  trustedOrigins,
} from "../../../lib/oauth";

export const prerender = false;

/**
 * Step 1 of sign-in. The editor opens this in a popup; we hand the reader to
 * GitHub with a one-time `state` value, kept in an HttpOnly cookie so the
 * callback can prove the response belongs to this request.
 */
export const GET: APIRoute = async ({ url }) => {
  const trusted = trustedOrigins(url);
  const provider = url.searchParams.get("provider") ?? PROVIDER;

  if (provider !== PROVIDER) {
    return errorResponse(
      "UNSUPPORTED_BACKEND",
      "Only the GitHub backend is supported by this site.",
      trusted
    );
  }

  const clientId = env("GITHUB_CLIENT_ID");
  const clientSecret = env("GITHUB_CLIENT_SECRET");

  if (!clientId || !clientSecret) {
    return errorResponse(
      "MISCONFIGURED_CLIENT",
      "GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET is not set on the server.",
      trusted,
      500
    );
  }

  const csrfToken = randomUUID().replaceAll("-", "");

  const authorize = new URL("/login/oauth/authorize", GITHUB_ORIGIN);
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("scope", resolveScope(url.searchParams.get("scope")));
  authorize.searchParams.set("state", csrfToken);
  // No redirect_uri on purpose: GitHub uses the callback URL registered on the
  // OAuth app, so that URL is defined in exactly one place.

  const secure = url.protocol === "https:" ? "; Secure" : "";

  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.href,
      "Cache-Control": "no-store",
      "Set-Cookie":
        `${CSRF_COOKIE}=github_${csrfToken}; HttpOnly; Path=/; Max-Age=600; SameSite=Lax${secure}`,
    },
  });
};
