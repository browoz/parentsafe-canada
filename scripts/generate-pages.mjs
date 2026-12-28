import fs from "node:fs";
import path from "node:path";
import { CANADIAN_INSURERS, VERIFICATION_DATE, getRealInsurers } from "../src/carriers.js";
import { PAGE_COPY, SITE_LOCALES, SITE_ORIGIN } from "../src/i18n.js";

const ROOT = path.resolve(import.meta.dirname, "..");

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function phoneHref(num) {
  const clean = String(num || "").replace(/[^0-9+]/g, "");
  return clean.replace(/\D/g, "").length >= 7 ? `tel:${clean}` : "";
}

function safeHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function renderAlternateLinks() {
  const lines = SITE_LOCALES.map(
    (loc) => `  <link rel="alternate" hreflang="${loc.hreflang}" href="${SITE_ORIGIN}${loc.path}" />`
  );
  lines.push(`  <link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />`);
  return lines.join("\n");
}

function renderJsonLd(copy) {
  const canonicalUrl = `${SITE_ORIGIN}${copy.canonicalPath}`;
  const webApp = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: copy.h1,
    url: canonicalUrl,
    applicationCategory: "UtilityApplication",
    operatingSystem: "Web",
    inLanguage: copy.langAttr,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "CAD",
    },
    description: copy.description,
    publisher: {
      "@type": "Organization",
      name: "Buy Travel Insurance Canada",
      url: "https://buytravelinsurance.ca/",
      email: "support@buytravelinsurance.ca",
      telephone: "+1-249-444-0202",
      identifier: "FSRA Ontario #24229985",
      address: {
        "@type": "PostalAddress",
        streetAddress: "56 Lakeside Terrace",
        addressLocality: "Barrie",
        addressRegion: "ON",
        postalCode: "L4M 0L4",
        addressCountry: "CA",
      },
    },
  };

  const faqPage = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: copy.langAttr,
    mainEntity: copy.faqs.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  const safeJson = (obj) => JSON.stringify(obj, null, 2).replace(/</g, "\\u003c");
  return `  <script type="application/ld+json">\n${safeJson(webApp)}\n  </script>\n  <script type="application/ld+json">\n${safeJson(faqPage)}\n  </script>`;
}

function renderLanguageNav(copy) {
  return `<nav class="lang-switch" aria-label="${esc(copy.langNavLabel)}">
        ${SITE_LOCALES.map((loc) => {
          const isCurrent = loc.code === copy.langAttr;
          return `<a class="lang-switch-link${isCurrent ? " is-current" : ""}" href="${loc.path}" hreflang="${loc.hreflang}" lang="${loc.hreflang}"${isCurrent ? ' aria-current="page"' : ""} data-switch-lang="${loc.code}">${esc(loc.nativeLabel)}</a>`;
        }).join("\n        ")}
      </nav>`;
}

function renderDirectoryCards(copy) {
  const realInsurers = getRealInsurers();
  return realInsurers
    .map((ins) => {
      const emHref = phoneHref(ins.emergencyPhone);
      const colHref = ins.collectPhone && ins.collectPhone !== ins.emergencyPhone ? phoneHref(ins.collectPhone) : "";
      const directHref = ins.directDialPhone ? phoneHref(ins.directDialPhone) : "";
      const secHref = ins.secondaryEmergencyPhone ? phoneHref(ins.secondaryEmergencyPhone) : "";
      const csHref = ins.customerServicePhone ? phoneHref(ins.customerServicePhone) : "";
      const statusText = copy.statusLabels[ins.verificationStatus] || copy.statusLabels.product_dependent;
      const statusClass =
        ins.verificationStatus === "verified"
          ? "status-verified"
          : ins.verificationStatus === "needs_human_review"
            ? "status-review"
            : "status-dependent";

      const searchBlob = [
        ins.name,
        ins.productName,
        ins.assistanceProvider,
        ins.emergencyPhone,
        ins.collectPhone,
        ins.claimsEmail,
        ins.assistanceEmail,
        ins.wordingRef,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const contactRows = [];
      if (ins.emergencyPhone && emHref) {
        contactRows.push(`<div class="dir-contact-row is-primary">
          <span class="dir-label">${esc(copy.labels.emergencyPhone)}</span>
          <a class="dir-phone tabular" href="${esc(emHref)}">${esc(ins.emergencyPhone)}</a>
        </div>`);
      } else {
        contactRows.push(`<div class="dir-contact-row is-warning">
          <span class="dir-label">${esc(copy.labels.emergencyPhone)}</span>
          <span class="dir-note-inline">${esc(copy.labels.noEmergencyListed)}</span>
        </div>`);
      }
      if (ins.collectPhone && colHref) {
        contactRows.push(`<div class="dir-contact-row">
          <span class="dir-label">${esc(copy.labels.collectPhone)}</span>
          <a class="dir-val-link tabular" href="${esc(colHref)}">${esc(ins.collectPhone)}</a>
        </div>`);
      }
      if (ins.whatsappPhone) {
        const waDigits = ins.whatsappPhone.replace(/\D/g, "");
        contactRows.push(`<div class="dir-contact-row">
          <span class="dir-label">${esc(copy.labels.whatsappPhone)}</span>
          <a class="dir-val-link tabular" href="https://wa.me/${esc(waDigits)}" target="_blank" rel="noopener">${esc(ins.whatsappPhone)}</a>
        </div>`);
      }
      if (ins.directDialPhone && directHref) {
        contactRows.push(`<div class="dir-contact-row">
          <span class="dir-label">${esc(copy.labels.directDial)}</span>
          <a class="dir-val-link tabular" href="${esc(directHref)}">${esc(ins.directDialPhone)}</a>
        </div>`);
      }
      if (ins.secondaryEmergencyPhone && secHref) {
        contactRows.push(`<div class="dir-contact-row">
          <span class="dir-label">${esc(copy.labels.secondaryEmergency)}</span>
          <a class="dir-val-link tabular" href="${esc(secHref)}">${esc(ins.secondaryEmergencyPhone)}</a>
        </div>`);
      }
      if (ins.claimsEmail) {
        contactRows.push(`<div class="dir-contact-row is-wide">
          <span class="dir-label">${esc(copy.labels.claimsEmail)}</span>
          <a class="dir-val-link" href="mailto:${esc(ins.claimsEmail)}">${esc(ins.claimsEmail)}</a>
        </div>`);
      }
      if (ins.assistanceEmail && ins.assistanceEmail !== ins.claimsEmail) {
        contactRows.push(`<div class="dir-contact-row is-wide">
          <span class="dir-label">${esc(copy.labels.assistanceEmail)}</span>
          <a class="dir-val-link" href="mailto:${esc(ins.assistanceEmail)}">${esc(ins.assistanceEmail)}</a>
        </div>`);
      }
      if (ins.customerServicePhone && csHref) {
        contactRows.push(`<div class="dir-contact-row">
          <span class="dir-label">${esc(copy.labels.customerService)}</span>
          <a class="dir-val-link tabular" href="${esc(csHref)}">${esc(ins.customerServicePhone)}</a>
        </div>`);
      }
      if (ins.generalEmail) {
        contactRows.push(`<div class="dir-contact-row is-wide">
          <span class="dir-label">${esc(copy.labels.generalEmail)}</span>
          <span class="dir-val-muted">${esc(ins.generalEmail)}</span>
        </div>`);
      }

      const actionLinks = [];
      if (ins.emergencyPhone && emHref) {
        actionLinks.push(`<a class="btn btn-primary btn-sm" href="${esc(emHref)}">${esc(copy.actions.callEmergency)}</a>`);
      }
      if (ins.collectPhone && colHref) {
        actionLinks.push(`<a class="btn btn-light btn-sm" href="${esc(colHref)}">${esc(copy.actions.callCollect)}</a>`);
      }
      if (ins.claimsEmail) {
        actionLinks.push(`<a class="btn btn-light btn-sm" href="mailto:${esc(ins.claimsEmail)}">${esc(copy.actions.emailClaims)}</a>`);
      } else if (ins.assistanceEmail) {
        actionLinks.push(`<a class="btn btn-light btn-sm" href="mailto:${esc(ins.assistanceEmail)}">${esc(copy.actions.emailAssistance)}</a>`);
      }
      if (ins.claimsSubmissionUrl) {
        actionLinks.push(`<a class="btn btn-light btn-sm" href="${esc(ins.claimsSubmissionUrl)}" target="_blank" rel="noopener">${esc(copy.actions.submitClaim)}</a>`);
      }
      if (ins.officialInstructionsUrl && ins.officialInstructionsUrl !== ins.claimsSubmissionUrl) {
        actionLinks.push(`<a class="btn btn-ghost btn-sm" href="${esc(ins.officialInstructionsUrl)}" target="_blank" rel="noopener">${esc(copy.actions.viewInstructions)}</a>`);
      }
      actionLinks.push(`<button type="button" class="btn btn-ghost btn-sm js-copy-insurer" data-insurer-id="${esc(ins.id)}">${esc(copy.actions.copyDetails)}</button>`);
      actionLinks.push(`<a class="btn btn-harbour btn-sm js-pick-insurer" href="#card-studio" data-insurer-id="${esc(ins.id)}">${esc(copy.actions.createCard)}</a>`);

      const sourceHost = safeHost(ins.officialSourceUrl);
      const sourceMeta = [
        ins.wordingRef ? `${copy.labels.wording}: ${ins.wordingRef}` : "",
        ins.pdfPage ? `${copy.labels.pdfPage}: ${ins.pdfPage}` : "",
        `${copy.labels.verifiedOn}: ${ins.lastVerifiedDate}`,
      ]
        .filter(Boolean)
        .join(" • ");

      return `<details class="insurer-item" data-insurer-id="${esc(ins.id)}" data-search="${esc(searchBlob)}">
          <summary class="insurer-summary">
            <div class="insurer-sum-main">
              <span class="insurer-name">${esc(ins.name)}</span>
              <span class="insurer-sub">${esc(ins.productName)} &bull; ${esc(ins.assistanceProvider)}</span>
            </div>
            <div class="insurer-sum-right">
              <span class="status-badge ${statusClass}">${esc(statusText)}</span>
              ${ins.emergencyPhone ? `<span class="sum-phone tabular">${esc(ins.emergencyPhone)}</span>` : `<span class="sum-phone sum-phone-check">${esc(copy.statusLabels.product_dependent)}</span>`}
            </div>
          </summary>
          <div class="insurer-panel">
            <div class="dir-contact-grid">
              ${contactRows.join("\n              ")}
            </div>
            <p class="insurer-call-rule">${esc(ins.callRule)}</p>
            <div class="insurer-actions">
              ${actionLinks.join("\n              ")}
            </div>
            <p class="insurer-meta">${esc(sourceMeta)}${ins.officialSourceUrl ? ` &bull; <a href="${esc(ins.officialSourceUrl)}" target="_blank" rel="noopener">${esc(copy.labels.sourceNote)}: ${esc(sourceHost || "official PDF")}</a>` : ""}</p>
          </div>
        </details>`;
    })
    .join("\n        ");
}

function renderSelectOptions(copy) {
  const opts = [`<option value="">${esc(copy.selectedInsurerPlaceholder)}</option>`];
  for (const ins of CANADIAN_INSURERS) {
    opts.push(`<option value="${esc(ins.id)}">${esc(ins.name)}</option>`);
  }
  return opts.join("\n                ");
}

function renderFaqItems(copy) {
  return copy.faqs
    .map(
      (item, idx) => `<details class="faq-item"${idx === 0 ? " open" : ""}>
          <summary class="faq-q">${esc(item.q)}</summary>
          <p class="faq-a">${esc(item.a)}</p>
        </details>`
    )
    .join("\n        ");
}

function renderPage(copy) {
  const canonicalUrl = `${SITE_ORIGIN}${copy.canonicalPath}`;
  const ogImageUrl = `${SITE_ORIGIN}/og-card.png`;
  const realCount = getRealInsurers().length;

  return `<!DOCTYPE html>
<html lang="${esc(copy.langAttr)}" data-page-lang="${esc(copy.langAttr)}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(copy.title)}</title>
  <meta name="description" content="${esc(copy.description)}" />
  <meta name="theme-color" content="#F4F2ED" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
${renderAlternateLinks()}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:locale" content="${esc(copy.langAttr.replace("-", "_"))}" />
  <meta property="og:title" content="${esc(copy.ogTitle)}" />
  <meta property="og:description" content="${esc(copy.ogDescription)}" />
  <meta property="og:image" content="${esc(ogImageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(copy.ogTitle)}" />
  <meta name="twitter:description" content="${esc(copy.ogDescription)}" />
  <meta name="twitter:image" content="${esc(ogImageUrl)}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400..500;1,6..72,400&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Gurmukhi:wght@400;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/src/styles.css" />
${renderJsonLd(copy)}
</head>
<body>
  <a class="skip-link" href="#directory">${esc(copy.skipToContent)}</a>

  <div class="emergency-topstrip" role="note">
    <div class="shell-inner">
      <a class="dial-911-pill" href="tel:911">911</a>
      <span>${esc(copy.emergencyStrip)}</span>
    </div>
  </div>

  <header class="topbar">
    <div class="shell-inner topbar-inner">
      <a class="brand" href="${esc(copy.canonicalPath)}">
        <img class="brand-logo" src="/emblem.svg" alt="${esc(copy.brandTitle)}" width="34" height="34" />
        <span>
          <span class="brand-title">${esc(copy.brandTitle)}</span>
          <span class="brand-sub">${esc(copy.brandSub)}</span>
        </span>
      </a>
      ${renderLanguageNav(copy)}
    </div>
  </header>

  <main class="shell-inner main-flow">
    ${copy.reviewBanner ? `<div class="review-banner" role="note"><strong>Draft:</strong> ${esc(copy.reviewBanner)}</div>` : ""}

    <section class="hero-block">
      <h1>${esc(copy.h1)}</h1>
      <p class="hero-lead">${esc(copy.lead)}</p>
      <nav class="step-nav" aria-label="${esc(copy.stepNavLabel)}">
        ${copy.stepNav.map((s) => `<a class="step-pill" href="${esc(s.href)}">${esc(s.label)}</a>`).join("\n        ")}
      </nav>
    </section>

    <section id="directory" class="section-block" aria-labelledby="dir-heading">
      <div class="section-head">
        <div>
          <h2 id="dir-heading">${esc(copy.dirHeading)}</h2>
          <p class="section-intro">${esc(copy.dirIntro)}</p>
        </div>
      </div>

      <div class="search-toolbar">
        <div class="search-field-wrap">
          <label for="dir-search">${esc(copy.searchLabel)}</label>
          <div class="search-input-row">
            <input id="dir-search" type="search" placeholder="${esc(copy.searchPlaceholder)}" aria-controls="insurer-list" autocomplete="off" />
            <button type="button" id="btn-clear-search" class="btn btn-ghost btn-sm">${esc(copy.clearSearch)}</button>
          </div>
        </div>
        <p id="dir-count" class="dir-count" role="status" aria-live="polite">${realCount} ${esc(copy.resultsCountMany)}</p>
      </div>

      <div id="insurer-list" class="insurer-list">
        ${renderDirectoryCards(copy)}
      </div>
      <p id="dir-empty" class="dir-empty" hidden>${esc(copy.noResults)}</p>
    </section>

    <section id="card-studio" class="section-block" aria-labelledby="studio-heading">
      <div class="section-head">
        <div>
          <h2 id="studio-heading">${esc(copy.studioHeading)}</h2>
          <p class="section-intro">${esc(copy.studioIntro)}</p>
        </div>
      </div>

      <div class="studio-grid">
        <div class="preview-column">
          <div class="preview-card">
            <div class="preview-toolbar">
              <div class="mode-tabs" role="tablist" aria-label="${esc(copy.previewHeading)}">
                <button type="button" id="tab-wallet" class="mode-tab" role="tab" aria-selected="true">${esc(copy.previewTabWallet)}</button>
                <button type="button" id="tab-back" class="mode-tab" role="tab" aria-selected="false">${esc(copy.previewTabBack)}</button>
                <button type="button" id="tab-lock" class="mode-tab" role="tab" aria-selected="false">${esc(copy.previewTabLock)}</button>
              </div>
              <button type="button" id="btn-toggle-3d" class="btn btn-ghost btn-sm">${esc(copy.open3dBtn)}</button>
            </div>

            <div class="preview-stage-2d" id="preview-2d-wrap">
              <canvas id="preview-canvas" width="1200" height="756" aria-label="${esc(copy.previewHeading)}"></canvas>
            </div>

            <div class="webgl-stage-box" id="webgl-stage-box" hidden>
              <div class="stage-hud-top">
                <span class="drag-hint">${esc(copy.drag3dHint)}</span>
                <div class="stage-hud-actions">
                  <button type="button" id="btn-flip" class="hud-pill-btn">${esc(copy.flip3dBtn)}</button>
                  <button type="button" id="btn-reset-view" class="hud-pill-btn">${esc(copy.reset3dBtn)}</button>
                </div>
              </div>
              <p id="stage-3d-status" class="stage-3d-status" role="status" aria-live="polite" hidden></p>
            </div>

            <div class="card-lang-bar" role="group" aria-label="${esc(copy.cardLangLabel)}" id="lang-bar"></div>
          </div>

          <div class="ack-box">
            <label class="ack-label" for="f-ack-not-proof">
              <input type="checkbox" id="f-ack-not-proof" />
              <span>${esc(copy.ackText)}</span>
            </label>
            <p id="export-gate-hint" class="export-gate-hint">${esc(copy.gateHintNotSelected)}</p>
          </div>

          <div class="export-bar">
            <button type="button" id="btn-dl-lockscreen" class="btn btn-primary" disabled>${esc(copy.dlLockscreen)}</button>
            <button type="button" id="btn-print" class="btn btn-light" disabled>${esc(copy.printCard)}</button>
          </div>
          <div class="export-bar-sub">
            <button type="button" id="btn-dl-wallet" class="btn btn-ghost btn-sm" disabled>${esc(copy.dlWallet)}</button>
            <p id="status-toast" class="status-toast" role="status" aria-live="polite"></p>
          </div>
        </div>

        <div class="form-column">
          <div class="form-card">
            <div class="form-card-head">
              <h3>${esc(copy.selectedInsurerLabel)}</h3>
              <button type="button" id="btn-clear" class="btn-link-clear">${esc(copy.clearForm)}</button>
            </div>

            <div class="field-grid">
              <div class="field field-full">
                <label for="f-insurer">${esc(copy.selectedInsurerLabel)} <span class="req-mark">*</span></label>
                <select id="f-insurer" required>
                ${renderSelectOptions(copy)}
                </select>
                <p class="field-hint">${esc(copy.selectedInsurerHint)}</p>
              </div>

              <div class="field field-full" id="selected-insurer-summary" hidden></div>

              <div class="field field-full" id="custom-phone-wrap" hidden>
                <label for="f-custom-phone">${esc(copy.customPhoneLabel)}</label>
                <input id="f-custom-phone" type="tel" maxlength="32" class="tabular" placeholder="${esc(copy.customPhonePlaceholder)}" autocomplete="off" />
              </div>

              <div class="field field-full">
                <label for="f-parent">${esc(copy.parentLabel)} <span class="req-mark">*</span></label>
                <input id="f-parent" type="text" maxlength="64" placeholder="${esc(copy.parentPlaceholder)}" autocomplete="off" />
              </div>

              <div class="field">
                <label for="f-contact-name">${esc(copy.contactNameLabel)}</label>
                <input id="f-contact-name" type="text" maxlength="54" placeholder="${esc(copy.contactNamePlaceholder)}" autocomplete="off" />
              </div>

              <div class="field">
                <label for="f-contact-phone">${esc(copy.contactPhoneLabel)} <span class="req-mark">*</span></label>
                <input id="f-contact-phone" type="tel" maxlength="28" class="tabular" placeholder="${esc(copy.contactPhonePlaceholder)}" autocomplete="off" />
              </div>

              <div class="field">
                <label for="f-policy">${esc(copy.policyLabel)}</label>
                <input id="f-policy" type="text" maxlength="40" class="tabular" placeholder="${esc(copy.policyPlaceholder)}" autocomplete="off" />
              </div>

              <div class="field">
                <label for="f-expiry">${esc(copy.expiryLabel)}</label>
                <input id="f-expiry" type="date" class="tabular" />
              </div>

              <div class="field field-full">
                <label for="f-address">${esc(copy.addressLabel)}</label>
                <input id="f-address" type="text" maxlength="84" placeholder="${esc(copy.addressPlaceholder)}" autocomplete="off" />
              </div>

              <div class="field field-full toggle-stack">
                <label class="inline-check" for="f-large-text">
                  <input type="checkbox" id="f-large-text" />
                  <span>${esc(copy.largeTextLabel)}</span>
                </label>
                <label class="inline-check" for="f-hide-policy">
                  <input type="checkbox" id="f-hide-policy" />
                  <span>${esc(copy.hidePolicyLabel)}</span>
                </label>
                <label class="inline-check" for="f-hide-address">
                  <input type="checkbox" id="f-hide-address" />
                  <span>${esc(copy.hideAddressLabel)}</span>
                </label>
              </div>
            </div>
          </div>

          <div class="zero-phi-bar">
            <svg class="shield-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="m9 12 2 2 4-4"/>
            </svg>
            <div>
              <strong>${esc(copy.privacyTitle)}.</strong> ${esc(copy.privacyBody)}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="faq" class="section-block" aria-labelledby="faq-heading">
      <h2 id="faq-heading">${esc(copy.faqHeading)}</h2>
      <div class="faq-list">
        ${renderFaqItems(copy)}
      </div>
    </section>

    <section id="advisor" class="section-block advisor-card" aria-labelledby="advisor-heading">
      <p class="advisor-badge">${esc(copy.advisorBadge)}</p>
      <h2 id="advisor-heading">${esc(copy.advisorHeading)}</h2>
      <p class="advisor-body">${esc(copy.advisorBody)}</p>
      <div class="advisor-actions">
        <a class="btn btn-harbour" href="tel:+12494440202">${esc(copy.advisorCall)}</a>
        <a class="btn btn-light" href="mailto:support@buytravelinsurance.ca">${esc(copy.advisorEmail)}</a>
      </div>
      <p class="advisor-compare">
        <a href="https://buytravelinsurance.ca/" target="_blank" rel="noopener">${esc(copy.advisorCompare)} &rarr;</a>
      </p>
    </section>
  </main>

  <footer class="site-footer">
    <div class="shell-inner footer-inner">
      <div class="footer-credit">
        <div>
          <a href="https://buytravelinsurance.ca/" target="_blank" rel="noopener">Buy Travel Insurance Canada</a> &bull; Harjap Singh Kahlon (FSRA Ontario #24229985) &bull; ${esc(copy.footerAddress)} &bull; <a href="tel:+12494440202">(249) 444-0202</a> &bull; <a href="mailto:support@buytravelinsurance.ca">support@buytravelinsurance.ca</a>
        </div>
        <nav class="footer-links" aria-label="Resources">
          <a href="/" hreflang="en-CA">English</a>
          <span aria-hidden="true">&middot;</span>
          <a href="/pa/" hreflang="pa">ਪੰਜਾਬੀ</a>
          <span aria-hidden="true">&middot;</span>
          <a href="/hi/" hreflang="hi">हिन्दी</a>
          <span aria-hidden="true">&middot;</span>
          <a href="https://api.buytravelinsurance.ca/mcp" target="_blank" rel="noopener">MCP Server</a>
        </nav>
      </div>
      <div class="footer-note">${esc(copy.footerDisclaimer)}</div>
    </div>
  </footer>

  <section class="print-sheet" id="print-sheet" aria-hidden="true"></section>

  <script type="module" src="/src/app.js"></script>
</body>
</html>
`;
}

function render404Page() {
  const en = PAGE_COPY["en-CA"];
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(en.notFoundTitle)}</title>
  <meta name="robots" content="noindex, nofollow" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/src/styles.css" />
</head>
<body>
  <header class="topbar">
    <div class="shell-inner topbar-inner">
      <a class="brand" href="/">
        <img class="brand-logo" src="/emblem.svg" alt="Buy Travel Insurance Canada" width="34" height="34" />
        <span>
          <span class="brand-title">Buy Travel Insurance Canada</span>
          <span class="brand-sub">FSRA Ontario #24229985</span>
        </span>
      </a>
    </div>
  </header>
  <main class="shell-inner not-found-box">
    <h1>${esc(en.notFoundHeading)}</h1>
    <p>${esc(en.notFoundBody)}</p>
    <div class="advisor-actions">
      <a class="btn btn-harbour" href="/">English Directory (/)</a>
      <a class="btn btn-light" href="/pa/" hreflang="pa">ਪੰਜਾਬੀ (/pa/)</a>
      <a class="btn btn-light" href="/hi/" hreflang="hi">हिन्दी (/hi/)</a>
    </div>
  </main>
</body>
</html>
`;
}

function renderRobotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

function renderSitemapXml() {
  const entries = SITE_LOCALES.map((loc) => {
    const alternates = SITE_LOCALES.map(
      (alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${SITE_ORIGIN}${alt.path}" />`
    ).join("\n");
    return `  <url>
    <loc>${SITE_ORIGIN}${loc.path}</loc>
    <lastmod>${VERIFICATION_DATE}</lastmod>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/" />
  </url>`;
  }).join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;
}

function renderOgSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" fill="none">
  <rect width="1200" height="630" fill="#F4F2ED"/>
  <rect x="0" y="0" width="1200" height="14" fill="#1B4D6E"/>
  <rect x="0" y="616" width="1200" height="14" fill="#B80D29"/>

  <g transform="translate(76, 86) scale(0.14)">
    <path d="M256 32L452 88V248C452 368 368 436 256 480C144 436 60 368 60 248V88L256 32Z" fill="#0A1F38"/>
    <path d="M256 100L404 248V304L256 188L108 304V248L256 100Z" fill="#FFFFFF"/>
    <path d="M256 224L372 340L338 374L256 292L174 374L140 340L256 224Z" fill="#3B9AE1"/>
    <path d="M256 334L306 384L256 434L206 384L256 334Z" fill="#D92D20"/>
  </g>
  <text x="164" y="128" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#181F29">Buy Travel Insurance Canada</text>
  <text x="164" y="158" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="500" fill="#5C6775">FSRA Ontario #24229985 • (249) 444-0202</text>

  <text x="76" y="256" font-family="Georgia, serif" font-size="54" font-weight="400" fill="#181F29">Travel Insurance</text>
  <text x="76" y="320" font-family="Georgia, serif" font-size="54" font-weight="400" fill="#1B4D6E">Emergency Contacts</text>
  <text x="76" y="384" font-family="Georgia, serif" font-size="54" font-weight="400" fill="#181F29">in Canada</text>

  <text x="76" y="452" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="500" fill="#424E5E">Verified 24/7 assistance hotlines and claims instructions</text>
  <text x="76" y="490" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="500" fill="#424E5E">Free English • ਪੰਜਾਬੀ • हिन्दी emergency reference cards</text>

  <rect x="76" y="528" width="320" height="48" rx="24" fill="#DCFCE7" stroke="#86EFAC" stroke-width="2"/>
  <text x="236" y="559" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700" fill="#166534">100% Browser-Private Utility</text>

  <rect x="772" y="102" width="352" height="426" rx="22" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/>
  <rect x="772" y="102" width="352" height="82" rx="18" fill="#B80D29"/>
  <rect x="772" y="148" width="352" height="36" fill="#B80D29"/>
  <text x="802" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="800" fill="#FFFFFF">EMERGENCY CARD</text>
  <rect x="1008" y="124" width="90" height="38" rx="19" fill="#FFFFFF"/>
  <text x="1053" y="149" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800" fill="#B80D29">DIAL 911</text>

  <rect x="802" y="214" width="292" height="58" rx="10" fill="#F4F2ED" stroke="#E2E8F0" stroke-width="2"/>
  <text x="820" y="238" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#5C6775">VISITING PARENT</text>
  <text x="820" y="261" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#181F29">Enter name in your browser</text>

  <rect x="802" y="288" width="292" height="58" rx="10" fill="#F4F2ED" stroke="#E2E8F0" stroke-width="2"/>
  <text x="820" y="312" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#5C6775">24/7 INSURER HOTLINE</text>
  <text x="820" y="335" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="#B80D29">15 Canadian insurers verified</text>

  <rect x="802" y="362" width="292" height="84" rx="10" fill="#FEF3C7" stroke="#F59E0B" stroke-width="2"/>
  <text x="948" y="396" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="800" fill="#78350F">PERSONAL REFERENCE ONLY</text>
  <text x="948" y="422" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" fill="#92400E">Not official proof of insurance</text>

  <text x="948" y="492" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="700" fill="#1B4D6E">English • ਪੰਜਾਬੀ • हिन्दी</text>
</svg>
`;
}

function writeUtf8(relPath, content) {
  const full = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
  console.log(`Generated ${relPath} (${Buffer.byteLength(content, "utf8")} bytes)`);
}

writeUtf8("index.html", renderPage(PAGE_COPY["en-CA"]));
writeUtf8("pa/index.html", renderPage(PAGE_COPY.pa));
writeUtf8("hi/index.html", renderPage(PAGE_COPY.hi));
writeUtf8("404.html", render404Page());
writeUtf8("public/robots.txt", renderRobotsTxt());
writeUtf8("public/sitemap.xml", renderSitemapXml());
writeUtf8("public/og-card.svg", renderOgSvg());
