import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { CANADIAN_INSURERS, VERIFICATION_DATE, getInsurerById, getRealInsurers } from "../src/carriers.js";
import { CARD_COPY, EMPTY_FAMILY, LANG_MODES, PAGE_COPY, SITE_ORIGIN } from "../src/i18n.js";

const ROOT = path.resolve(import.meta.dirname, "..");

test("All 15 real insurers have structured evidence and zero mislabeled contacts", () => {
  const realCarriers = getRealInsurers();
  assert.equal(realCarriers.length, 15, `Expected 15 real Canadian insurers, got ${realCarriers.length}`);

  for (const c of realCarriers) {
    assert.ok(c.name.length > 2, `Missing name for ${c.id}`);
    assert.ok(c.productName.length > 2, `Missing productName for ${c.id}`);
    assert.ok(c.assistanceProvider.length > 2, `Missing assistanceProvider for ${c.id}`);
    assert.equal(c.lastVerifiedDate, VERIFICATION_DATE, `Missing lastVerifiedDate for ${c.id}`);
    assert.ok(["verified", "product_dependent", "needs_human_review"].includes(c.verificationStatus), `Invalid status for ${c.id}`);
    assert.ok(c.officialSourceUrl || c.officialInstructionsUrl, `Missing source URL for ${c.id}`);
    assert.ok(c.callRule.length > 15, `Missing callRule for ${c.id}`);
    if (c.collectPhone) {
      assert.notEqual(c.collectPhone, c.emergencyPhone, `Do not duplicate toll-free as collect for ${c.id}`);
    }
    if (c.claimsEmail) {
      assert.equal(/^(info@|notify@)/i.test(c.claimsEmail), false, `General/automated email mislabeled as claimsEmail for ${c.id}: ${c.claimsEmail}`);
    }
    if (c.claimsSubmissionUrl) {
      assert.ok(c.claimsSubmissionUrl.startsWith("https://"), `claimsSubmissionUrl must be HTTPS for ${c.id}`);
    }
  }

  // Verify critical PDF-backed corrections
  assert.equal(getInsurerById("rimi").emergencyPhone, "+1-855-471-4321");
  assert.equal(getInsurerById("allianz").collectPhone, "+1-416-340-0049");
  assert.equal(getInsurerById("gms").claimsEmail, "GMSAssist@robinassist.com");
  assert.equal(getInsurerById("manulife").emergencyPhone, "1-877-878-0142");
  assert.equal(getInsurerById("manulife").collectPhone, "+1-519-251-5166");
  assert.equal(getInsurerById("manulife").whatsappPhone, "+1-519-931-9751");
  assert.equal(getInsurerById("21st-century").emergencyPhone, "1-877-882-2957");
  assert.equal(getInsurerById("tugo").emergencyPhone, "+1-800-663-0399");
  assert.equal(getInsurerById("tugo").claimsEmail, "claims@tugo.com");
  assert.equal(getInsurerById("travelance").emergencyPhone, "1-800-334-7787");
  assert.equal(getInsurerById("jf").claimsSubmissionUrl, "https://eclaim.jfgroup.ca/");
  assert.equal(getInsurerById("dtgi").emergencyPhone, "1-855-286-7467");
  assert.equal(getInsurerById("dtgi").claimsSubmissionUrl, "https://www.globalexcel.com/bhspecialty");
  assert.equal(getInsurerById("2visitcanada").customerServicePhone, "1-833-366-0877");
  assert.equal(getInsurerById("insurecanada").claimsEmail, "MSHClaims@mshassistance.com");
  assert.equal(getInsurerById("travcare").emergencyPhone, "1-844-879-8379");
  assert.equal(getInsurerById("travcare").collectPhone, "+1-416-285-1722");
  assert.equal(getInsurerById("travcare").claimsEmail, "claims-tor@epicamericas.com");
  assert.equal(getInsurerById("travcare").assistanceEmail, "assist@epicamericas.com");
  assert.equal(getInsurerById("travcare").verificationStatus, "verified");
  assert.equal(getInsurerById("travelshield").emergencyPhone, "");
  assert.equal(getInsurerById("travelshield").verificationStatus, "product_dependent");

  // Explicit insurer selection required (no silent RIMI fallback)
  assert.equal(getInsurerById(""), null);
  assert.equal(getInsurerById("unknown"), null);
  assert.equal(EMPTY_FAMILY.insurerId, "");
});

test("Three.js r183+, GSAP lazy-loading, and GLSL shader rules hold", () => {
  const appSrc = fs.readFileSync(path.join(ROOT, "src/app.js"), "utf8");
  assert.equal(/^import\s.*["'](three|gsap|\.\/scene-3d\.js)/m.test(appSrc), false, "app.js must not statically import three, gsap, or scene-3d.js");
  assert.ok(appSrc.includes('import("./scene-3d.js")'), "app.js must lazily import scene-3d.js on demand");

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

test("Trilingual website copy and bilingual emergency card copy are complete", () => {
  assert.equal(LANG_MODES.length, 3);
  assert.equal(EMPTY_FAMILY.cardLang, "en");
  assert.equal(EMPTY_FAMILY.parentName, "");
  assert.equal(EMPTY_FAMILY.policyNumber, "");
  assert.equal(EMPTY_FAMILY.contactPhone, "");
  assert.ok(CARD_COPY.en.steps.length === 3);
  assert.ok(/[\u0A00-\u0A7F]/.test(CARD_COPY.pa.showNurse), "Missing Gurmukhi Punjabi script");
  assert.ok(/[\u0900-\u097F]/.test(CARD_COPY.hi.showNurse), "Missing Devanagari Hindi script");
  assert.equal(PAGE_COPY["en-CA"].faqs.length, 7);
  assert.equal(PAGE_COPY.pa.faqs.length, 7);
  assert.equal(PAGE_COPY.hi.faqs.length, 7);
  assert.ok(PAGE_COPY.pa.reviewBanner.length > 20, "Punjabi draft review banner required");
  assert.ok(PAGE_COPY.hi.reviewBanner.length > 20, "Hindi draft review banner required");
});

test("Static multilingual HTML, canonicals, hreflang, schema, sitemap, robots, and clean OG image", () => {
  const pages = [
    ["index.html", "en-CA", `${SITE_ORIGIN}/`, "Travel Insurance Emergency Contacts in Canada"],
    ["pa/index.html", "pa", `${SITE_ORIGIN}/pa/`, "ਕੈਨੇਡਾ ਵਿੱਚ ਟ੍ਰੈਵਲ ਇੰਸ਼ੋਰੈਂਸ ਐਮਰਜੈਂਸੀ ਨੰਬਰ"],
    ["hi/index.html", "hi", `${SITE_ORIGIN}/hi/`, "कनाडा में ट्रैवल इंश्योरेंस आपातकालीन नंबर"],
  ];

  for (const [rel, lang, canonical, h1] of pages) {
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(html.includes(`<html lang="${lang}"`), `${rel} missing lang=${lang}`);
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}" />`), `${rel} missing self-canonical`);
    assert.ok(html.includes(`hreflang="en-CA" href="${SITE_ORIGIN}/"`), `${rel} missing en-CA hreflang`);
    assert.ok(html.includes(`hreflang="pa" href="${SITE_ORIGIN}/pa/"`), `${rel} missing pa hreflang`);
    assert.ok(html.includes(`hreflang="hi" href="${SITE_ORIGIN}/hi/"`), `${rel} missing hi hreflang`);
    assert.ok(html.includes(`hreflang="x-default" href="${SITE_ORIGIN}/"`), `${rel} missing x-default hreflang`);
    assert.ok(html.includes(`<h1>${h1}</h1>`), `${rel} missing localized H1`);
    assert.ok(html.includes("1-800-995-1662"), `${rel} missing Allianz phone in initial HTML`);
    assert.ok(html.includes("+1-800-663-0399"), `${rel} missing TuGo phone in initial HTML`);
    assert.ok(html.includes("1-855-286-7467"), `${rel} missing DTGI phone in initial HTML`);
    assert.ok(html.includes('"@type": "WebApplication"'), `${rel} missing WebApplication schema`);
    assert.ok(html.includes('"@type": "FAQPage"'), `${rel} missing FAQPage schema`);
    assert.equal(/aggregateRating|reviewCount/i.test(html), false, `${rel} must not invent ratings/reviews`);
    assert.ok(html.includes("f-ack-not-proof"), `${rel} missing anti-fake-card confirmation checkbox`);
    assert.ok(html.includes("(249) 444-0202"), `${rel} missing Barrie phone`);
    assert.ok(html.includes("support@buytravelinsurance.ca"), `${rel} missing advisor email`);
    assert.ok(html.includes("FSRA Ontario #24229985"), `${rel} missing FSRA license`);
  }

  const robots = fs.readFileSync(path.join(ROOT, "public/robots.txt"), "utf8");
  assert.ok(robots.includes("Allow: /"));
  assert.ok(robots.includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`));

  const sitemap = fs.readFileSync(path.join(ROOT, "public/sitemap.xml"), "utf8");
  assert.ok(sitemap.startsWith('<?xml version="1.0"'));
  assert.ok(sitemap.includes(`<loc>${SITE_ORIGIN}/</loc>`));
  assert.ok(sitemap.includes(`<loc>${SITE_ORIGIN}/pa/</loc>`));
  assert.ok(sitemap.includes(`<loc>${SITE_ORIGIN}/hi/</loc>`));
  assert.ok(sitemap.includes('hreflang="x-default"'));

  const ogSvg = fs.readFileSync(path.join(ROOT, "public/og-card.svg"), "utf8");
  assert.equal(/Gurmeet|Harpreet|555-0148|SV-849201/.test(ogSvg), false, "OG SVG must not contain fake sample person data");
});

test("Zero PHI fields, zero personal/secret leaks, zero AI-tell buzzwords, hardened configs", () => {
  const files = [
    "index.html",
    "pa/index.html",
    "hi/index.html",
    "404.html",
    "README.md",
    "SECURITY.md",
    "nginx.conf",
    "server.js",
    "Dockerfile",
    "deploy-gcp.ps1",
    "package.json",
    "scripts/generate-pages.mjs",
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
    assert.equal(/647[- ]?671[- ]?1595|6476711595/.test(text), false, `Legacy 647 phone leak in ${rel}`);
    assert.equal(/workers\.dev|pages\.dev/i.test(text), false, `Cloudflare host reference in ${rel}`);
    assert.equal(/[A-Z]:\\Users\\|BEGIN PRIVATE KEY|gho_[A-Za-z0-9]+|AIza[0-9A-Za-z_-]{20,}/.test(text), false, `Secret or local path leak in ${rel}`);
    assert.equal(/\b(seamless|robust|cutting-edge|effortless|tapestry|delve)\b/i.test(text), false, `AI-tell buzzword in ${rel}`);
  }

  const enHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.equal(/Load Sample Family/i.test(enHtml), false, "Must not include Load Sample Family button");
  assert.equal(/<input[^>]+(diagnosis|prescription|blood\s*type|allerg)/i.test(enHtml), false, "Must not collect PHI fields");

  const nginx = fs.readFileSync(path.join(ROOT, "nginx.conf"), "utf8");
  assert.ok(nginx.includes("Content-Security-Policy"), "Missing CSP header in nginx.conf");
  assert.ok(nginx.includes("Permissions-Policy"), "Missing Permissions-Policy header in nginx.conf");
  assert.ok(nginx.includes("server_tokens off;"), "Missing server_tokens off in nginx.conf");
  assert.ok(nginx.includes("error_page 404 /404.html;"), "Missing real 404 handler in nginx.conf");
  assert.ok(nginx.includes("try_files $uri $uri/ =404;"), "nginx.conf must return 404 instead of homepage fallback");
  assert.ok(fs.existsSync(path.join(ROOT, "LICENSE")), "Missing MIT LICENSE");
  assert.ok(fs.existsSync(path.join(ROOT, ".dockerignore")), "Missing .dockerignore");
  assert.ok(fs.existsSync(path.join(ROOT, ".gcloudignore")), "Missing .gcloudignore");
});

function fetchLocal(port, reqPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port, path: reqPath }, (res) => {
      let body = "";
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on("error", reject);
  });
}

test("Local production server serves multilingual pages, redirects, sitemap, robots, and genuine 404s", async () => {
  const distDir = path.join(ROOT, "dist");
  if (!fs.existsSync(distDir)) return;

  assert.ok(fs.existsSync(path.join(distDir, "index.html")), "dist/index.html missing");
  assert.ok(fs.existsSync(path.join(distDir, "pa/index.html")), "dist/pa/index.html missing");
  assert.ok(fs.existsSync(path.join(distDir, "hi/index.html")), "dist/hi/index.html missing");
  assert.ok(fs.existsSync(path.join(distDir, "404.html")), "dist/404.html missing");
  assert.ok(fs.existsSync(path.join(distDir, "robots.txt")), "dist/robots.txt missing");
  assert.ok(fs.existsSync(path.join(distDir, "sitemap.xml")), "dist/sitemap.xml missing");
  assert.ok(fs.existsSync(path.join(distDir, "og-card.png")), "dist/og-card.png missing");

  const port = 18123;
  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port) },
    stdio: "ignore",
  });

  try {
    // Wait until ready
    let ready = false;
    for (let i = 0; i < 30; i++) {
      try {
        await fetchLocal(port, "/");
        ready = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 150));
      }
    }
    assert.ok(ready, "server.js failed to start on test port");

    const en = await fetchLocal(port, "/");
    assert.equal(en.status, 200);
    assert.match(String(en.headers["content-type"]), /text\/html/);
    assert.ok(en.body.includes('<html lang="en-CA"'));
    assert.ok(en.headers["content-security-policy"]);

    const pa = await fetchLocal(port, "/pa/");
    assert.equal(pa.status, 200);
    assert.ok(pa.body.includes('<html lang="pa"'));

    const hi = await fetchLocal(port, "/hi/");
    assert.equal(hi.status, 200);
    assert.ok(hi.body.includes('<html lang="hi"'));

    const paNoSlash = await fetchLocal(port, "/pa");
    assert.equal(paNoSlash.status, 301);
    assert.equal(paNoSlash.headers.location, "/pa/");

    const hiNoSlash = await fetchLocal(port, "/hi");
    assert.equal(hiNoSlash.status, 301);
    assert.equal(hiNoSlash.headers.location, "/hi/");

    const idxDup = await fetchLocal(port, "/index.html");
    assert.equal(idxDup.status, 301);
    assert.equal(idxDup.headers.location, "/");

    const robots = await fetchLocal(port, "/robots.txt");
    assert.equal(robots.status, 200);
    assert.match(String(robots.headers["content-type"]), /^text\/plain/);
    assert.ok(robots.body.includes("Sitemap:"));

    const sitemap = await fetchLocal(port, "/sitemap.xml");
    assert.equal(sitemap.status, 200);
    assert.match(String(sitemap.headers["content-type"]), /application\/xml/);
    assert.ok(sitemap.body.includes("<urlset"));

    const missing = await fetchLocal(port, "/this-page-does-not-exist-test/");
    assert.equal(missing.status, 404);
    assert.match(String(missing.headers["content-type"]), /text\/html/);
    assert.equal(missing.headers["x-robots-tag"], "noindex, nofollow");
    assert.ok(missing.body.includes("Page not found"));
  } finally {
    child.kill();
  }
});
