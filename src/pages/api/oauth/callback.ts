import type { APIRoute } from "astro";
import {
  CSRF_COOKIE,
  GITHUB_ORIGIN,
  env,
  errorResponse,
  handshakeResponse,
  trustedOrigins,
} from "../../../lib/oauth";

export const prerender = false;

/**
 * Step 2 of sign-in. GitHub sends the reader here with a short-lived code.
 * We check it came from the request we started, swap it for an access token,
 * and hand that token to the editor window.
 */
export const GET: APIRoute = async ({ url, request }) => {
  const trusted = trustedOrigins(url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // GitHub reports a refusal (e.g. the user cancelled) here rather than in `code`.
  const denied = url.searchParams.get("error");
  if (denied) {
    return errorResponse(
      "AUTH_CODE_REQUEST_FAILED",
      url.searchParams.get("error_description") ?? denied,
      trusted
    );
  }

  if (!code || !state) {
    return errorResponse(
      "AUTH_CODE_REQUEST_FAILED",
      "GitHub did not return an authorization code. Please try again.",
      trusted
    );
  }

  const cookie = request.headers.get("cookie") ?? "";
  const expected = cookie.match(/\bcsrf-token=github_([0-9a-f]{32})\b/);

  if (!expected || expected[1] !== state) {
    return errorResponse(
      "CSRF_DETECTED",
      "This sign-in did not match the request that started it. Please try again from /admin.",
      trusted,
      403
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

  let payload: { access_token?: string; error?: string; error_description?: string };

  try {
    const response = await fetch(new URL("/login/oauth/access_token", GITHUB_ORIGIN), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });
    payload = await response.json();
  } catch (err) {
    console.error("GitHub token exchange failed:", err);
    return errorResponse(
      "TOKEN_REQUEST_FAILED",
      "Could not reach GitHub to complete sign-in. Please try again.",
      trusted,
      502
    );
  }

  if (payload.error) {
    return errorResponse(
      "TOKEN_REQUEST_FAILED",
      payload.error_description ?? payload.error,
      trusted
    );
  }

  if (!payload.access_token) {
    return errorResponse(
      "MALFORMED_RESPONSE",
      "GitHub's response did not contain an access token.",
      trusted,
      502
    );
  }

  return handshakeResponse({ status: "success", token: payload.access_token }, trusted);
};
