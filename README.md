# RePair

RePair **repairs** and it **pairs**. Snap a photo of an old device and RePair's AI decides its best route: pair it with someone in Singapore who needs it, point you to a repair shop, or show you exactly which recycling point takes it.

Built for HackRift 2026. The full plan is in [`SPEC.md`](./SPEC.md), which is the source of truth.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui. Supabase, the AI API, Leaflet and Vercel are added in later setup tasks (see SPEC §11 and §13).

## Run it locally

You need **Node.js 20.9 or newer** (check with `node -v`) and npm.

```bash
git clone https://github.com/Seannnnl/RePair.git
cd RePair
npm install
cp .env.example .env.local   # Windows (cmd or PowerShell): copy .env.example .env.local
npm run dev
```

Then open http://localhost:3000.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (run before pushing to catch errors) |
| `npm run start` | Run the production build |
| `npm run lint` | Run ESLint |

## Adding UI components

We use [shadcn/ui](https://ui.shadcn.com). Add components with:

```bash
npx shadcn@latest add card dialog input
```

They are written to `components/ui/` and committed like any other code.

## Secrets

Real keys go in `.env.local` only. It is git-ignored. `.env.example` lists the variable names without values.