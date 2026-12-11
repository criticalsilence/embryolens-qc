# EmbryoLens QC — MVP

**Live Demo (PWA)**: https://cukka.org/embryolens-qc/

**EmbryoLens QC** is a mobile-first Progressive Web App (PWA) built for IVF Laboratory Quality Control (QC), multi-expert grading calibration, developmental biology education, and anonymized longitudinal research data collection.

> **Strict Non-Diagnostic Disclaimer**: EmbryoLens QC is strictly an **Education, Laboratory QC, and Anonymized Research Platform**. It is **NOT** a clinical medical device (SaMD) and never provides embryo transfer recommendations or clinical diagnoses.

---

## Key Capabilities

1. **Fast Mobile Calibration & QC Grading (`/grade`)**
   - Thumb-friendly (`min-h-12`) one-handed grading for **Gardner Blastocyst** (`Expansion 1–6`, `ICM A/B/C`, `TE A/B/C`) and **Istanbul Consensus Day 3 Cleavage** (`Cell Count`, `Fragmentation`, `Symmetry`), plus **Confidence (`1–5`)** and morphological flag chips (`Vacuoles`, `Multinucleation`, `Arrest Risk`, `Out of Focus`).
   - Interactive **Microscopy Viewer** with mobile **pinch-to-zoom**, double-tap zoom, desktop wheel/pan, contrast boost, optical reticle grid, and **Longitudinal Trajectory (`Day 3 → Day 5`)** sibling frame switching.
   - Silently tracks `time_to_grade_ms` and reveals an **Instant Multi-Expert Consensus & Uncertainty Card** showing normalized Shannon entropy (`Low / Medium / High Disagreement`), per-parameter consensus distribution, and bilingual biological notes.
2. **Mobile Camera Capture & Client-Side Privacy Sanitizer (`/upload`)**
   - Supports direct mobile camera capture (`capture="environment"`) and multi-file gallery upload (single image or Day 3 → Day 5 longitudinal series).
   - **Mandatory Client-Side HTML5 `<canvas>` Sanitizer**: Re-encodes every image before upload to **strip 100% of EXIF/GPS/camera metadata**, with touch-friendly **Black-Out Mask**, **Pixelate Blur Brush**, and **Crop Box** tools + explicit confirmation checkbox.
3. **Developmental Atlas & Virtual Embryo Benchmark Layer (`/atlas`)**
   - Interactive pre-implantation timeline (`Zygote` → `Cleavage` → `Morula/Compaction` → `Early/Expanded/Hatching Blastocyst`) with lineage events and key marker genes (*OCT4/POU5F1*, *CDX2*, *NANOG*, *GATA6*, *YAP1*, *SOX2*).
   - Modular TypeScript `BenchmarkAdapter` (`src/lib/benchmark.ts`) outputting **T1 Temporal**, **T2 Spatiotemporal Lineage**, and **T3 In-Silico Perturbation** JSON payloads, plus a slide-over **"Ask Atlas Assistant"** stub grounded in local Atlas JSON.
4. **Personal QC Dashboard (`/dashboard`) & Lab Admin Research Export (`/admin`)**
   - Personal consensus alignment %, calibration streak, systematic peer bias detection (e.g., stricter/lenient TE/ICM calibration), and Recharts visualizations.
   - Per-case inter-observer agreement summary and **One-Click CSV / JSONL Export** with salted SHA-256 `anonymized_user_hash` IDs (consented users only).
5. **Bilingual (Turkish default / English)** + **Mobile-First PWA** (`manifest.json`, service worker, bottom navigation bar).

---

## Quick Start (Local SQLite — Zero External Setup)

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client, push SQLite schema, and seed 10 cases + 67 grades + 6 atlas stages
npm run db:setup

# 3. Start development server
npm run dev
```

Open `http://localhost:3000`. Use the **Quick Demo User Switcher** in the onboarding modal (or sign in with `dr.ayse@embryolens.demo` / `admin@embryolens.demo`, password `embryolens2026`).

---

## Migrating to Supabase (PostgreSQL + Storage)

The database and storage layers are cleanly abstracted for production migration:

1. **PostgreSQL (`prisma/schema.prisma`)**:
   - Change `datasource db { provider = "postgresql" }` and uncomment `directUrl = env("DIRECT_URL")`.
   - Set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) in `.env` from your Supabase project settings.
   - Run `npx prisma db push && npm run db:seed`.
2. **Supabase Storage (`src/lib/storage.ts`)**:
   - Create a Supabase Storage bucket (e.g. `embryo-cases`).
   - Set `STORAGE_PROVIDER="supabase"`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in `.env`.
   - `getStorageAdapter()` automatically switches from `LocalStorageAdapter` (`/public/uploads`) to `SupabaseStorageAdapter`.
3. **External Virtual Embryo / Spatiotemporal Models (`src/lib/benchmark.ts`)**:
   - Implement the `BenchmarkAdapter` interface (`predictTemporalT1`, `predictSpatiotemporalT2`, `simulatePerturbationT3`) against your external prediction API and export it from `src/lib/benchmark.ts`.
