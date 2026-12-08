# RePair

RePair **repairs** and it **pairs**. Snap a photo of an old device and RePair's AI decides its best route: pair it with someone in Singapore who needs it, point you to a repair shop, or show you exactly which recycling point takes it.

Built for HackRift 2026.

## Tech stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Supabase (Postgres) · Vercel.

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

## Map data

The map reads the `map_points` table. To fill it, run these in the Supabase SQL Editor after `003_tables.sql`:

1. `supabase/sql/006_map_points_nea.sql`: ALBA e-waste bins and other e-waste recyclers from NEA.
2. `supabase/sql/007_map_points_repair.sql`: repair shops and Repair Kopitiam venues, entered by hand.

To refresh the NEA points from data.gov.sg, run `node scripts/import-ewaste-points.mjs` (it rewrites `006`), then run `006` again. Add `--inspect` to see what's in the data without writing anything.

## Secrets

Real keys go in `.env.local` only. It is git-ignored. `.env.example` lists the variable names without values.