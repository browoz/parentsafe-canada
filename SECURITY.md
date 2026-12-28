# Security & Privacy Policy

## Client-Side Privacy Guarantee

ParentSafe Canada is a static client-side web application:

- All form inputs stay inside browser memory and local HTML5 Canvas / WebGL buffers.
- No family names, phone numbers, addresses, or policy numbers are sent to any API, analytics service, or database.
- The application intentionally excludes personal health information (PHI) fields such as diagnoses, prescriptions, or medical history.

## Container & HTTP Hardening

Production deployments via the included `Dockerfile` and `nginx.conf` enforce:

- `Content-Security-Policy` restricting scripts to `'self'` and blocking object/frame injection.
- `Permissions-Policy` disabling camera, microphone, and geolocation access.
- `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and `server_tokens off`.

## Reporting a Security Issue

If you find a security issue or an outdated Canadian insurer 24/7 assistance phone number, email **support@buytravelinsurance.ca** with details so we can verify and patch it promptly.
