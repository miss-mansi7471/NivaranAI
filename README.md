# NivaranAI: Don't Just Resolve. Predict. Prevent. Prove.
All data is **synthetic demo data**. No access to CM Helpline or any government database.
Zero-dependency Node 20+ app (built-in `http`), static SPA, JSON-file store.

## Run locally (Windows PowerShell)
    cd nivaranai
    copy .env.example .env      # optional; set AUTH_SECRET
    $env:AUTH_SECRET="long-random-string"; npm start
    # open http://localhost:8080   login: officer@nivaran.demo / Demo@1234 (admin@, viewer@ too)
    npm test

## GitHub
    git init; git add .; git commit -m "NivaranAI"; git branch -M main
    git remote add origin https://github.com/<you>/nivaranai.git; git push -u origin main

## Google Cloud Run
    gcloud auth login; gcloud config set project <PROJECT_ID>
    gcloud services enable run.googleapis.com cloudbuild.googleapis.com
    gcloud run deploy nivaranai --source . --region asia-south1 --allow-unauthenticated --set-env-vars AUTH_SECRET=<random>,DEMO_PASSWORD=<strong-password>
Use Secret Manager for secrets in production. Cloud Run disk is ephemeral: data resets to the seed on cold start (swap `load/save` for Firestore/Cloud SQL for durability).

## Honest limits
Rule-based NLP (no external AI); radar and simulator are labelled simulated; image analysis is demo mode (no vision model); duplicate matching is token-overlap and does not link Hindi to English.

## v2 additions
Voice complaint entry (hi-IN / en-IN), spoken results, voice navigation, Leaflet map (OpenStreetMap, synthetic coordinates), optional Gemini analysis (set `GEMINI_API_KEY`; complaint text is then sent to Google), complaint history/edit, evidence linking, deadlines and verification on actions, Critical risk level, complaint-level priority planner, adjustable simulator, quality breakdown, print/PDF.
Env vars: `PORT`, `AUTH_SECRET`, `DEMO_PASSWORD`, `DATA_DIR`, `GEMINI_API_KEY` (optional), `GEMINI_MODEL` (optional).
Voice uses the browser's Web Speech API (Chrome/Edge); the browser vendor may process audio. Firestore, React/Vite/Tailwind/Recharts are NOT implemented.
