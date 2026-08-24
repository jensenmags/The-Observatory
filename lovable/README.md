# The Observatory — front end

A Vite + React + TypeScript app. It renders readings; it computes nothing.

```bash
npm install
npm run dev        # http://localhost:5173
```

Open `/preview` first. It renders a complete example dispatch from frozen data
with no backend at all, so you can see the design before deploying anything.

`/dispatch` needs the backend. Copy `.env.example` to `.env` and fill in:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Both are safe in the browser. The secrets that are not — the Anthropic key and
the chart-service token — live in the Supabase edge function.

Full deployment, including the two services this talks to and how to attach a
domain: [`../docs/DEPLOYING.md`](../docs/DEPLOYING.md).

## Layout

| Path | What |
| --- | --- |
| `src/pages/Home.tsx` | The doorway. |
| `src/pages/Dispatch.tsx` | Two-birth intake, and the finished dispatch. |
| `src/pages/Preview.tsx` | The static example. No backend. |
| `src/components/DispatchDocument.tsx` | The document itself: chart tables, discoveries, tapasya, practice. |
| `src/components/BirthFields.tsx` | One person's birth details, with place lookup. |
| `src/lib/api.ts` | The only place that talks to the backend. |
| `src/index.css` | The whole design system, as custom properties. |
