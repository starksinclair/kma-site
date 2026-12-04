/**
 * GitHub sign-in for the /admin editor.
 *
 * The editor opens /api/oauth in a popup; that redirects to GitHub; GitHub
 * sends the reader back to /api/oauth/callback, which swaps the code for a
 * token and hands it to the editor window over postMessage.
 *
 * This is the protocol Decap and Sveltia CMS expect, implemented here so the
 * site needs no third-party auth service — and no password of its own. GitHub
 * holds the credentials and enforces whatever 2FA the account has.
 */

export const PROVIDER = "github";
export const GITHUB_ORIGIN = "https://github.com";
export const CSRF_COOKIE = "csrf-token";

/** Astro exposes .env locally; Vercel injects process.env in production. */
export function env(name: string): string | undefined {
  const fromVite = (import.meta.env as Record<string, string | undefined>)[name];
  return fromVite || process.env[name];
}

/**
 * Scopes the editor may ask for. A public repo only needs `public_repo`;
 * anything unrecognised falls back to the default rather than being passed
 * through to GitHub.
 */
const ALLOWED_SCOPES = new Set([
  "repo",
  "public_repo",
  "user",
  "read:user",
  "user:email",
]);
const DEFAULT_SCOPE = "public_repo,user";

export function resolveScope(requested: string | null): string {
  if (!requested) return DEFAULT_SCOPE;
  const parts = requested.split(/[,\s]+/).filter(Boolean);
  if (!parts.length || parts.some((p) => !ALLOWED_SCOPES.has(p))) {
    return DEFAULT_SCOPE;
  }
  return parts.join(",");
}

/**
 * Origins allowed to receive a token. The editor is served from this same
 * site, so its own origin is the only one needed; OAUTH_ALLOWED_ORIGINS can
 * add others (a preview deployment, or http://localhost:4321 for local work).
 */
export function trustedOrigins(url: URL): string[] {
  const extra = (env("OAUTH_ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return Array.from(new Set([url.origin, ...extra]));
}

/** Serialise for embedding in a <script>, with "<" escaped so it can't close the tag. */
function jsLiteral(value: unknown): string {
  // U+2028/U+2029 are valid in JSON but act as line breaks in JS source.
  return JSON.stringify(value).replace(
    /[<\u2028\u2029]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")
  );
}

type Outcome =
  | { status: "success"; token: string }
  | { status: "error"; error: string; errorCode?: string };

/**
 * The page GitHub returns to. It performs the handshake the CMS listens for:
 * post "authorizing:github", wait for the editor to echo it back, then send
 * the result to that window — and only if its origin is trusted.
 */
export function handshakeResponse(
  outcome: Outcome,
  trusted: string[],
  httpStatus = 200
): Response {
  const content =
    outcome.status === "success"
      ? { provider: PROVIDER, token: outcome.token }
      : {
          provider: PROVIDER,
          error: outcome.error,
          ...(outcome.errorCode ? { errorCode: outcome.errorCode } : {}),
        };

  const message = `authorization:${PROVIDER}:${outcome.status}:${JSON.stringify(content)}`;
  const visible =
    outcome.status === "success"
      ? "Signing you in…"
      : `Sign-in failed: ${outcome.error}`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Signing in… — DilDaily</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        padding: 24px;
        background: #08070a;
        color: #f5f3f7;
        font: 16px/1.6 "Helvetica Neue", Arial, sans-serif;
        text-align: center;
      }
      p { max-width: 42ch; }
      a { color: #e6a817; }
    </style>
  </head>
  <body>
    <p id="status">${visible.replace(/</g, "&lt;")}</p>
    <script>
      (function () {
        var handshake = "authorizing:${PROVIDER}";
        var message = ${jsLiteral(message)};
        var trusted = ${jsLiteral(trusted)};
        var sent = false;
        var el = document.getElementById("status");
        function say(text) { if (el) { el.textContent = text; } }

        if (!window.opener) {
          say("Open the editor at /admin and start sign-in from there.");
          return;
        }

        window.addEventListener("message", function (event) {
          if (sent || event.data !== handshake) return;
          if (trusted.indexOf(event.origin) === -1) {
            say("Sign-in blocked: " + event.origin + " is not an allowed address for this editor.");
            return;
          }
          sent = true;
          window.opener.postMessage(message, event.origin);
          say("Done. You can close this window.");
          setTimeout(function () { window.close(); }, 800);
        }, false);

        // No token in the handshake itself, so "*" is safe here.
        window.opener.postMessage(handshake, "*");
      })();
    </script>
  </body>
</html>`;

  return new Response(html, {
    status: httpStatus,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      // The CSRF cookie has done its job either way.
      "Set-Cookie": `${CSRF_COOKIE}=deleted; HttpOnly; Max-Age=0; Path=/; SameSite=Lax`,
    },
  });
}

export function errorResponse(
  errorCode: string,
  error: string,
  trusted: string[],
  httpStatus = 400
): Response {
  return handshakeResponse({ status: "error", error, errorCode }, trusted, httpStatus);
}
