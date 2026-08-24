# Running The Observatory under your own domain

This walks through putting the dispatch feature live, with the front end on
Lovable and your domain pointed at it.

Read the first section before starting. It explains why this is three
deployments rather than one, which is the only genuinely surprising part.

---

## Why Lovable cannot host all of it

Lovable builds Vite + React front ends and deploys Supabase edge functions. Two
things here do not fit inside that:

**The astronomy.** Positions come from the Swiss Ephemeris via `pyswisseph`, a
compiled C extension that reads `.se1` data files from disk. There is no
JavaScript or Deno equivalent that produces the same numbers, and the numbers
are the entire basis of the product — the calibration fixture matches a
hand-prepared reading to within one arcminute. So the chart service stays a
small Python service, deployed once, somewhere that runs containers.

**The secrets.** A Vite build is public. Anything in it — the Anthropic key, the
chart-service token — is readable by anyone who opens the site. So the browser
never talks to Anthropic or to the chart service; it talks to an edge function
that holds those keys server-side.

That gives three pieces:

```
  Browser (your domain, hosted by Lovable)
      │  POST /functions/v1/dispatch
      ▼
  Supabase edge function          ← ANTHROPIC_API_KEY, ASTRO_API_TOKEN live here
      │  1. POST /vedic/synastry
      ▼
  Chart service (Railway/Fly/Render)   ← Swiss Ephemeris; computes everything
      │  returns ranked, evidence-bearing findings
      ▼
  Edge function: Claude writes prose over those findings, the guard checks it
      │
      ▼
  Browser renders the dispatch
```

The chart service is the only piece that must run containers. It is stateless
and stores nothing — birth data arrives, positions leave, nothing is written
down.

---

## 1. Deploy the chart service

Any container host works. Railway is the least setup; `astro-data-api/` already
has a `Dockerfile` and a `railway.json`.

```bash
cd astro-data-api
railway init
railway up
```

Then set two variables on the service:

| Variable | Value |
| --- | --- |
| `SERVICE_TOKEN` | A long random string you invent. The edge function must send the same one. |
| `ALLOWED_ORIGINS` | Leave empty. Only the edge function calls this, server to server. |

Generate the token with `openssl rand -hex 32`.

Check it is alive:

```bash
curl https://YOUR-SERVICE.up.railway.app/health
# {"status":"ok","ephemeris_files_present":true,...}
```

`ephemeris_files_present: false` means the ephemeris data did not download
during the build. The `Dockerfile` fetches it at build time on purpose, so the
running service never needs the network; re-run the build if this is false.

> **Do not skip the token.** Without `SERVICE_TOKEN` the service answers anyone
> who finds the URL. It is not expensive to run, but it is yours.

---

## 2. Deploy the edge functions

Create a Supabase project (the free tier is enough), then from this repository:

```bash
npm install
npm run sync:frameworks        # refresh the vendored copy, see note below
supabase link --project-ref YOUR-PROJECT-REF
supabase secrets set \
  ANTHROPIC_API_KEY=sk-ant-... \
  ASTRO_API_URL=https://YOUR-SERVICE.up.railway.app \
  ASTRO_API_TOKEN=the-same-token-from-step-1 \
  ALLOWED_ORIGIN=https://your-domain.com
supabase functions deploy dispatch places
```

| Secret | Purpose |
| --- | --- |
| `ANTHROPIC_API_KEY` | Writes the prose. Charts compute fine without it; you just get an error instead of a reading. |
| `ASTRO_API_URL` | Where step 1 landed. |
| `ASTRO_API_TOKEN` | Must match `SERVICE_TOKEN` exactly. |
| `ALLOWED_ORIGIN` | Your domain. Unset means `*`, which is fine while testing and should be set before launch. |

Both functions run with `verify_jwt = false` (see `supabase/config.toml`) because
the site calls them without a signed-in user. They are protected by the origin
allow-list, a honeypot field, and a rate limiter instead.

Verify:

```bash
curl "https://YOUR-PROJECT.supabase.co/functions/v1/places?q=mobile" \
  -H "apikey: YOUR-ANON-KEY"
```

### About the vendored frameworks copy

`packages/frameworks/` is the single source for the doctrine, the output schema
and the guard. `supabase/functions/_shared/frameworks/` is a **generated copy**,
committed because the Supabase CLI bundles only what lives under
`supabase/functions/`.

After changing anything in `packages/frameworks/`, run `npm run sync:frameworks`
and commit the result. `npm run check:frameworks` fails if the two have drifted —
worth putting in CI.

---

## 3. Put the front end on Lovable

The app in `lovable/` is a plain Vite + React + TypeScript project, which is
exactly the shape Lovable expects — but Lovable's GitHub sync wants the app at
the **root** of its repository, not in a subdirectory.

The cleanest way to get it there, keeping this repository as the source:

```bash
# One-off: create an empty repo for Lovable, then
git remote add lovable https://github.com/YOU/observatory-app.git
git subtree push --prefix lovable lovable main
```

`lovable/` becomes the root of that repository. Repeat that command whenever you
want to ship front-end changes. In Lovable, choose **New project → Import from
GitHub** and pick it.

Then set two variables in Lovable's project settings:

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://YOUR-PROJECT.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The project's anon key |

Both are safe in the browser. The anon key identifies the project; it does not
grant anything the functions do not already allow.

> If you would rather not use Lovable's GitHub sync at all, `npm run build` in
> `lovable/` produces a `dist/` folder that any static host will serve. Nothing
> in the front end is Lovable-specific.

---

## 4. Point your domain at it

In Lovable: **Project → Settings → Domains → Connect domain.** Lovable issues the
certificate and gives you the DNS records to add at your registrar — an `A`
record for the apex and a `CNAME` for `www`, or a single `CNAME` if you are on a
provider that supports flattening.

Once the domain resolves, go back and set `ALLOWED_ORIGIN` on the Supabase
secrets to that domain, then redeploy the functions:

```bash
supabase secrets set ALLOWED_ORIGIN=https://your-domain.com
supabase functions deploy dispatch places
```

---

## 5. Check it end to end

In order, because each step depends on the one before:

1. **`/preview` renders.** This page is entirely static — frozen charts, fixed
   prose. If it looks wrong, the problem is the front end alone.
2. **The place field suggests cities.** That proves the browser can reach the
   edge functions and CORS is right.
3. **A real dispatch completes.** Use two births you know. It takes under a
   minute; most of that is the writing.
4. **The chart tables match something you can check.** The numbers are the
   product. If a lagna looks wrong, check the birth time and the timezone before
   anything else.

### When something fails

| Symptom | Cause |
| --- | --- |
| "No backend configured" on `/dispatch` | `VITE_SUPABASE_URL` not set at build time. Vite inlines env vars during the build, so set it and rebuild. |
| Place field never suggests anything | CORS. Check `ALLOWED_ORIGIN` matches the domain exactly, scheme included. |
| "The chart service could not be reached" | `ASTRO_API_URL` wrong, or `ASTRO_API_TOKEN` does not match `SERVICE_TOKEN`. |
| "ANTHROPIC_API_KEY is not set" | The key did not reach the function. `supabase secrets list` to confirm. |
| "The draft broke the frameworks twice and was not sent" | Working as intended — the guard refused prose that violated the doctrine. The response lists which rules. Retry; if it repeats for the same charts, the findings are probably unusual and worth looking at. |

---

## What it costs to run

- **Chart service** — a few dollars a month on Railway's smallest instance. It
  is idle almost all the time and the computation itself takes milliseconds.
- **Supabase** — the free tier covers this comfortably.
- **Anthropic** — one dispatch is roughly 8–15k input tokens and 2–4k output.
  The doctrine block is identical on every request and is cached, so repeat
  readings cost noticeably less than the first. The guard's repair loop can
  double a single reading's cost in the worst case, which is the price of not
  shipping prose that broke the rules.

Set a spend limit in the Anthropic console before the domain is public. The rate
limiter in the edge function bounds one isolate, not your account.
