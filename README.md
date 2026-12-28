# ParentSafe Canada

**Interactive 3D bilingual emergency phone lockscreen and printable CR80 wallet card studio for parents visiting Canada.**

Built with **Three.js (r188)**, **GSAP**, and a custom **GLSL** studio backdrop shader. Runs **100% inside the browser** with zero backend database, zero cookies, zero analytics, and zero personal health information (PHI) collection.

## What It Builds in 30 Seconds

- **Interactive 3D Wallet Pass & 3D iPhone Preview:** Inspect front and bilingual back layouts in real time with drag-to-rotate inertia and 180-degree GSAP flip choreography.
- **Trilingual Emergency Guidance:** Supports **English**, **Punjabi (ਪੰਜਾਬੀ)**, and **Hindi (हिन्दी)** so visiting parents and Canadian paramedics can act quickly without a language barrier.
- **15 Verified Canadian 24/7 Insurer Hotlines:** Auto-fills toll-free, worldwide collect, and call-before-treatment guidance for Canadian Visitors to Canada and Super Visa insurers (including RIMI Secure Travel, Allianz, Manulife, GMS, MSH, TuGo, Travelance, 21st Century, JF Insurance, Destination Travel, TruStone Health, Travcare, 2 Visit Canada, Insure Canada, and Travel Shield).
- **Retina Lockscreen PNG (`1170 x 2532`):** Reserves the top 31% safe zone for iOS and Android lockscreen clocks.
- **Printable CR80 Wallet Card (PDF & 2-Up PNG):** Standard passport-pocket card size with cut and fold guides.

## Privacy & Security Architecture

- **100% Client-Side Rendering:** Every input renders directly onto local HTML5 Canvas textures inside WebGL. Nothing is transmitted to any server.
- **Zero PHI by Design:** No medical diagnoses, medications, blood types, or allergy fields exist in the form.
- **Hardened Static Container:** Served via minimal `nginx:1.27-alpine` on port `8080` with `server_tokens off`, strict `Content-Security-Policy` (`script-src 'self'`), `Permissions-Policy`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: SAMEORIGIN`.

See [SECURITY.md](./SECURITY.md) for responsible disclosure details.

## Run Locally

```bash
npm install
npm run dev
```

## Build & Verify

```bash
npm run build
npm test
```

## Deploy to Google Cloud Run

This repository includes a multi-stage `Dockerfile`, `nginx.conf` configured for port `8080`, and a one-command deploy helper for Toronto (`northamerica-northeast2`):

```powershell
gcloud auth login
gcloud config set project YOUR_GCP_PROJECT_ID
.\deploy-gcp.ps1
```

You can also open this repository in an **Antigravity remote cloud agent** hosted on Google Cloud and deploy directly from source via Cloud Run (`gcloud run deploy parentsafe-canada --source . --region northamerica-northeast2 --allow-unauthenticated --port 8080`).

---

## About Buy Travel Insurance Canada

ParentSafe Canada is a free public family utility maintained by **[Buy Travel Insurance Canada](https://buytravelinsurance.ca/)** (FSRA Ontario #24229985), an independent Canadian travel and Super Visa insurance comparison platform.

- **Open Canadian Aggregator:** Compares **16 regulated Canadian travel insurance providers** (**68 total travel plans**, including **45 Visitors to Canada & Super Visa plans** across 12 legal underwriting entities) side by side with **zero phone number or email gate**.
- **Maximum Direct B2C Self-Checkout:** Links directly to **12 online Canadian insurer checkout portals** ([buytravelinsurance.ca/buy-online](https://buytravelinsurance.ca/buy-online/)) alongside licensed advisor help in English, Punjabi, and Hindi.
- **AI-Native Insurance Infrastructure (MCP + A2A):** Publishes Canada's open remote **Model Context Protocol (MCP) server** ([api.buytravelinsurance.ca/mcp](https://api.buytravelinsurance.ca/mcp)), an **A2A v1.0 Agent Card** ([agent-card.json](https://buytravelinsurance.ca/.well-known/agent-card.json)), and full machine-readable 2026 rate benchmarks ([llms.txt](https://buytravelinsurance.ca/llms.txt)).

## License

MIT License — see [LICENSE](./LICENSE).
