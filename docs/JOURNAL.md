# The journal

Posts live as Markdown files in `src/content/journal/`. The site reads them at
build time and renders them as real pages on growwithkma.com — there is no
database and no server to keep running.

Two ways to write:

- **The editor at [growwithkma.com/admin](https://www.growwithkma.com/admin)** — a
  normal web form. This is the one to use day to day.
- **Directly in the repo** — add a `.md` file to `src/content/journal/`.

Both end up in the same place: a commit on `main`, which Vercel then deploys.

---

## Part 1 — One-time setup

The editor signs in with GitHub, so there is no password to store anywhere.
Three steps, done once.

### 1. Create a GitHub OAuth app

Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**
and fill in:

| Field | Value |
| --- | --- |
| Application name | `DilDaily Journal Editor` |
| Homepage URL | `https://www.growwithkma.com` |
| Authorization callback URL | `https://www.growwithkma.com/api/oauth/callback` |

The callback URL has to match exactly — that is the address GitHub is allowed
to send people back to after they sign in.

Then **Generate a new client secret**. Copy both the **Client ID** and the
**secret**; the secret is only shown once.

### 2. Add them to Vercel

In **Vercel → the project → Settings → Environment Variables**, add:

| Name | Value |
| --- | --- |
| `GITHUB_CLIENT_ID` | the Client ID |
| `GITHUB_CLIENT_SECRET` | the secret |

Tick Production, Preview and Development. Then **redeploy** — environment
variables are only picked up by a new build.

### 3. Give the writer access

Anyone who can sign in to the editor is anyone with **write access to the
`starksinclair/kma-site` repository**. That is the whole access-control story:
there is no separate user list to maintain.

To let the owner in: **GitHub → the repo → Settings → Collaborators → Add
people**, with the **Write** role.

Turning someone's access off later means removing them there, and nothing else.

That's it. The editor is at **https://www.growwithkma.com/admin**.

---

## Part 2 — Writing a post

1. Go to **growwithkma.com/admin** and click **Sign In with GitHub**.
2. Click **New Post**.
3. Fill in the fields:

   - **Headline** — the title. Under 70 characters reads best in Google.
   - **Publish date** — posts are listed newest first.
   - **Summary** — one or two sentences. This is what shows on the journal
     page and in the preview when somebody shares the link. Write it for a
     stranger.
   - **Tag** — pick from the list. To add a new tag, see "Changing the
     fields" below.
   - **Author** — defaults to DilDaily.
   - **Draft** — **on by default.** Nothing goes live while this is on.
   - **Lead image** — optional. Also used as the share image.
   - **External link** — leave empty. Only for a post published somewhere
     else, in which case the journal links straight out to it.
   - **Post** — the body.

4. Click **Save**. That commits the file to GitHub.
5. When it's ready, turn **Draft** off and save again.

Vercel rebuilds automatically. The post is live in about a minute at
`growwithkma.com/dildaily/<the-headline-as-a-slug>`.

### Seeing a draft before it's live

Drafts are hidden on the live site. To read one the way it will look, run the
site locally (`npm run dev`) — drafts are visible there.

There is a template post, **"How to write a post"**, which is a permanent draft
so it never appears publicly. Open it in the editor to see the formatting
options.

### Images

Images dropped into a post are committed to `public/posts/` and served from
`/posts/...`. Resize anything large before uploading — these are committed to
git, so a 6 MB photo is 6 MB in the repository forever.

---

## Part 3 — How it fits together

```
src/content/journal/*.md     the posts
src/content/config.ts        what fields a post has, and their rules
src/lib/journal.ts           sorting, draft filtering, date formatting
src/pages/dildaily/index.astro   the journal list
src/pages/dildaily/[slug].astro  one post's page
src/pages/admin/index.astro  loads the editor
public/admin/config.yml      what the editor shows
src/pages/api/oauth/         GitHub sign-in for the editor
```

### Changing the fields

A field has to be declared in **two** places, or the build will reject the post:

- `src/content/config.ts` — the site's rules for it
- `public/admin/config.yml` — the form the editor shows

To add a tag, add it to the `options:` list under the `tag` field in
`public/admin/config.yml`.

### Why not a database and a password

The site is static, so each post is a prerendered page — good for the search
rankings that are the business's own product. A database would mean either
server-rendered pages or extra wiring to get back to the same place.

Sign-in goes through GitHub rather than a password this site stores, so there
is no password to leak and GitHub enforces whatever 2FA the account has. Git
history doubles as backup: a deleted post is one revert away.

### Notes on the moving parts

- The editor is [Sveltia CMS](https://github.com/sveltia/sveltia-cms), loaded
  from a CDN at a **pinned version** in `src/pages/admin/index.astro`. To
  upgrade, bump the version after reading the release notes.
- Its config format matches [Decap CMS](https://decapcms.org/), so swapping to
  Decap would be a one-line change to that script tag.
- `/admin` is `noindex`, so it won't turn up in search results. That hides it;
  it doesn't protect it — the repo permissions do that.
- `OAUTH_ALLOWED_ORIGINS` is optional. The site's own address can always
  receive a sign-in token; set this only to also edit from a preview
  deployment or from `http://localhost:4321`.
