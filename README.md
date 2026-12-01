# NivaranAI: Don't Just Resolve. Predict. Prevent. Prove.
All data is **synthetic demo data**. No access to CM Helpline or any government database.
Zero-dependency Node 20+ app (built-in `http`), static SPA, JSON-file store.

## Run locally (Windows PowerShell)
    cd nivaranai
    npm start
    # open http://localhost:8080
    # local demo password: Demo@1234 (all demo roles share it; production uses DEMO_PASSWORD)

## Demo roles
- `admin@nivaran.demo` — district-wide overview and system operations.
- `department@nivaran.demo` — Water Supply department workspace, complaints, analysis and action tracking; district-wide intelligence is restricted to Admin/Analyst.
- Field Officer sees complaint operations, evidence, map and action tracking; Citizen sees only their own complaint services.
- `officer@nivaran.demo` — field operations, complaint updates and evidence linking.
- `citizen@nivaran.demo` — submit complaints and track only complaints created by that account.
- `viewer@nivaran.demo` — read-only analyst workspace.

All demo roles use `Demo@1234` locally. In production, set a strong `DEMO_PASSWORD`. Citizens can create accounts through Sign Up; new accounts are always assigned the Citizen role. Staff/admin/analyst roles remain provisioned demo accounts and cannot be self-selected during registration. Registered accounts are stored in the same JSON database as demo records. This is not a verified government identity system.
    npm run check
    npm test

The built-in server does not auto-load .env; .env.example is a reference template. Local demo defaults are development-only. In production, configure AUTH_SECRET and DEMO_PASSWORD in the host's environment settings.

## GitHub
    git init; git add .; git commit -m "NivaranAI"; git branch -M main
    git remote add origin https://github.com/<you>/nivaranai.git; git push -u origin main

## Google Cloud Run
    gcloud auth login; gcloud config set project <PROJECT_ID>
    gcloud services enable run.googleapis.com cloudbuild.googleapis.com
    gcloud run deploy nivaranai --source . --region asia-south1 --allow-unauthenticated --set-env-vars AUTH_SECRET=<random>,DEMO_PASSWORD=<strong-password>
Production requires `AUTH_SECRET` (random, at least 32 characters) and `DEMO_PASSWORD` (unique, at least 12 characters); the app refuses to start without them. Never commit real secrets. Use Secret Manager (or your host's secret environment settings). Cloud Run disk is ephemeral: data resets to the seed on cold start (swap `load/save` for Firestore/Cloud SQL for durability).

## Honest limits
Rule-based NLP (no external AI); radar and simulator are labelled simulated; image analysis is demo mode (no vision model); duplicate matching is token-overlap and does not link Hindi to English.

## v2 additions
Voice complaint entry (hi-IN / en-IN), spoken results, voice navigation, Leaflet map (OpenStreetMap, synthetic coordinates), optional Gemini analysis (set `GEMINI_API_KEY`; complaint text is then sent to Google), complaint history/edit, evidence linking, deadlines and verification on actions, Critical risk level, complaint-level priority planner, adjustable simulator, quality breakdown, print/PDF.
Env vars: `PORT`, `AUTH_SECRET`, `DEMO_PASSWORD`, `DATA_DIR`, `GEMINI_API_KEY` (optional), `GEMINI_MODEL` (optional).
Voice uses the browser's Web Speech API (Chrome/Edge); the browser vendor may process audio. Firestore, React/Vite/Tailwind/Recharts are NOT implemented.
