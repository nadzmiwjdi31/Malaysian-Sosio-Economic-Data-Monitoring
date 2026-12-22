# MESID

Malaysia economic dashboard: React, TypeScript, Tailwind and Recharts, built with Vite. A Python pipeline (standard library only) writes `public/data/*.json`. See `README.md`.

- Setup `npm ci`. Run `npm run dev`. Test `npm test`. Build `npm run build`.
- Core rule: never show a figure that was not ingested from a cited source. Missing data reads "Awaiting integration". Every panel shows source, period and update date.
- Editorial text (agreements, strategies, scenarios) is labelled as such and never presented as data.
- Look: navy, off-white and muted blue; dense and plain. No gradients, oversized headings or rounded cards.
- Do not hand-edit `public/data/*.json`; change `pipeline/` and run the ingest.
- The site is published from `dist/`, never from the source folder.
- The repository is public: no personal details or keys. The assistant key lives in the server environment only.
