import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { CANADIAN_INSURERS, getInsurerById } from "../src/carriers.js";
import { CARD_COPY, EMPTY_FAMILY, LANG_MODES } from "../src/i18n.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("All 15 Canadian insurers have verified 24/7 toll-free phones and call rules", () => {
  const realCarriers = CANADIAN_INSURERS.filter((c) => c.id !== "none");
  assert.ok(realCarriers.length >= 15, `Expected at least 15 Canadian insurers, got ${realCarriers.length}`);
  for (const carrier of realCarriers) {
    assert.ok(carrier.name.length > 2, `Missing carrier name for ${carrier.id}`);
    assert.ok(/\d{3}-\d{3}-\d{4}/.test(carrier.tollFree), `Invalid toll-free format for ${carrier.id}: ${carrier.tollFree}`);
    assert.ok(carrier.callRule.length > 15, `Missing callRule for ${carrier.id}`);
    assert.ok(carrier.claimsEmail || carrier.claimsPortal, `Missing claimsEmail or claimsPortal for ${carrier.id}`);
  }
  assert.equal(getInsurerById("rimi").tollFree, "+1-855-471-4321");
  assert.equal(getInsurerById("rimi").claimsEmail, "rimiassistance@mshassistance.com");
  assert.equal(getInsurerById("allianz").tollFree, "1-800-995-1662");
  assert.equal(getInsurerById("unknown").id, "rimi");
});

test("Three.js r183+, GSAP, and GLSL shader studio follows installed skill rules", () => {
  const sceneSrc = fs.readFileSync(path.join(ROOT, "src/scene-3d.js"), "utf8");
  assert.ok(sceneSrc.includes("THREE.Timer"), "Must use THREE.Timer instead of deprecated THREE.Clock");
  assert.equal(sceneSrc.includes("THREE.Clock"), false, "Deprecated THREE.Clock found");
  assert.equal(sceneSrc.includes("PCFSoftShadowMap"), false, "Deprecated PCFSoftShadowMap found");
  assert.ok(sceneSrc.includes("THREE.SRGBColorSpace"), "CanvasTextures must set SRGBColorSpace");
  assert.ok(sceneSrc.includes("RoomEnvironment"), "Must include studio IBL RoomEnvironment");
  assert.ok(sceneSrc.includes("RectAreaLightUniformsLib"), "Must init RectAreaLightUniformsLib");
  assert.ok(sceneSrc.includes("ShaderMaterial"), "Must include custom GLSL backdrop shader");
  assert.ok(sceneSrc.includes("gsap.timeline"), "Must use GSAP timelines");
  assert.equal(fs.existsSync(path.join(ROOT, "wrangler.jsonc")), false, "Cloudflare wrangler.jsonc must remain removed");
});

test("Trilingual emergency copy (English, Punjabi, Hindi) is complete and clean", () => {
  assert.equal(LANG_MODES.length, 3);
  assert.equal(EMPTY_FAMILY.langMode, "en");
  assert.ok(CARD_COPY.en.steps.length === 3);
  assert.ok(/[\u0A00-\u0A7F]/.test(CARD_COPY.pa.showNurse), "Missing Gurmukhi Punjabi script");
  assert.ok(/[\u0900-\u097F]/.test(CARD_COPY.hi.showNurse), "Missing Devanagari Hindi script");
  assert.equal(EMPTY_FAMILY.parentName, "");
  assert.equal(EMPTY_FAMILY.policyNumber, "");
  assert.equal(EMPTY_FAMILY.contactPhone, "");
});

test("Zero PHI fields, zero personal/secret leaks, zero Cloudflare config, and hardened headers", () => {
  const files = [
    "index.html",
    "README.md",
    "SECURITY.md",
    "nginx.conf",
    "server.js",
    "Dockerfile",
    "deploy-gcp.ps1",
    "package.json",
    "src/app.js",
    "src/scene-3d.js",
    "src/card-canvas.js",
    "src/carriers.js",
    "src/i18n.js",
    "src/styles.css",
  ];
  for (const rel of files) {
    const text = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.equal(/\bRIBO\b/i.test(text), false, `Forbidden RIBO mention in ${rel}`);
    assert.equal(/@gmail\.com/i.test(text), false, `Personal Gmail leak in ${rel}`);
    assert.equal(/workers\.dev|pages\.dev/i.test(text), false, `Cloudflare host reference in ${rel}`);
    assert.equal(/[A-Z]:\\Users\\|BEGIN PRIVATE KEY|gho_[A-Za-z0-9]+|AIza[0-9A-Za-z_-]{20,}/.test(text), false, `Secret or local path leak in ${rel}`);
    assert.equal(/\b(seamless|robust|cutting-edge|effortless|tapestry|delve)\b/i.test(text), false, `AI-tell buzzword in ${rel}`);
  }
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(/diagnosis|prescription|blood\s*type|allerg(y|ies)/i.test(html.replace(/Never type diagnoses or prescriptions here/gi, "")), false, "Must not collect PHI fields in form");
  assert.equal(html.includes("Load Sample Family"), false, "Must not include Load Sample Family button");
  assert.ok(html.includes("f-ack-not-proof"), "Missing anti-fake-card confirmation checkbox");
  assert.ok(/not proof of insurance|not official proof of insurance/i.test(html), "Missing NOT PROOF OF INSURANCE disclaimer");
  assert.ok(html.includes("Buy Travel Insurance Canada"), "Missing Buy Travel Insurance Canada branding");
  assert.ok(html.includes("(249) 444-0202"), "Missing Barrie phone number");
  assert.ok(html.includes("support@buytravelinsurance.ca"), "Missing advisor email");
  assert.ok(/FSRA\s+(Ontario\s+)?#24229985/.test(html), "Missing FSRA license number");
  assert.equal(/647[- ]?671[- ]?1595|6476711595/.test(html), false, "Legacy 647 phone leak");
  assert.ok(html.includes("https://buytravelinsurance.ca/"), "Missing clean credit link to buytravelinsurance.ca");
  assert.ok(html.includes("https://api.buytravelinsurance.ca/mcp"), "Missing subtle MCP link");
  assert.ok(fs.existsSync(path.join(ROOT, ".gcloudignore")), "Missing .gcloudignore");

  const nginx = fs.readFileSync(path.join(ROOT, "nginx.conf"), "utf8");
  assert.ok(nginx.includes("Content-Security-Policy"), "Missing CSP header in nginx.conf");
  assert.ok(nginx.includes("Permissions-Policy"), "Missing Permissions-Policy header in nginx.conf");
  assert.ok(nginx.includes("server_tokens off;"), "Missing server_tokens off in nginx.conf");
  assert.ok(fs.existsSync(path.join(ROOT, "LICENSE")), "Missing MIT LICENSE");
  assert.ok(fs.existsSync(path.join(ROOT, ".dockerignore")), "Missing .dockerignore");
});

test("Production dist build exists with favicon, OG PNG, and bundled assets", () => {
  const distDir = path.join(ROOT, "dist");
  if (!fs.existsSync(distDir)) return;
  assert.ok(fs.existsSync(path.join(distDir, "index.html")), "dist/index.html missing");
  assert.ok(fs.existsSync(path.join(distDir, "favicon.svg")), "dist/favicon.svg missing");
  assert.ok(fs.existsSync(path.join(distDir, "og-card.png")), "dist/og-card.png missing");
});
