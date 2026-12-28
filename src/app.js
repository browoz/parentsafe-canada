import gsap from "gsap";
import { CANADIAN_INSURERS, getInsurerById } from "./carriers.js";
import { CARD_COPY, EMPTY_FAMILY, LANG_MODES } from "./i18n.js";
import {
  formatExpiry,
  renderLockscreenCanvas,
  renderWalletCardCanvas,
  triggerCanvasDownload,
} from "./card-canvas.js";
import { createParentSafe3DStage } from "./scene-3d.js";

const state = { ...EMPTY_FAMILY };
let ackNotProof = false;

const el = {
  stageBox: document.getElementById("webgl-stage-box"),
  langBar: document.getElementById("lang-bar"),
  parent: document.getElementById("f-parent"),
  contactName: document.getElementById("f-contact-name"),
  contactPhone: document.getElementById("f-contact-phone"),
  address: document.getElementById("f-address"),
  insurer: document.getElementById("f-insurer"),
  policy: document.getElementById("f-policy"),
  expiry: document.getElementById("f-expiry"),
  calloutName: document.getElementById("callout-name"),
  calloutPhone: document.getElementById("callout-phone"),
  calloutCollectRow: document.getElementById("callout-collect-row"),
  calloutCollect: document.getElementById("callout-collect"),
  calloutEmailRow: document.getElementById("callout-email-row"),
  calloutEmailLabel: document.getElementById("callout-email-label"),
  calloutEmailLink: document.getElementById("callout-email-link"),
  btnCopyPhone: document.getElementById("btn-copy-phone"),
  btnCopyEmail: document.getElementById("btn-copy-email"),
  calloutRule: document.getElementById("callout-rule"),
  noCoverageNote: document.getElementById("no-coverage-note"),
  tabPass: document.getElementById("tab-pass"),
  tabPhone: document.getElementById("tab-phone"),
  btnFlip: document.getElementById("btn-flip"),
  btnResetView: document.getElementById("btn-reset-view"),
  printSheet: document.getElementById("print-sheet"),
  ackNotProof: document.getElementById("f-ack-not-proof"),
  exportGateHint: document.getElementById("export-gate-hint"),
  btnClear: document.getElementById("btn-clear"),
  btnDlLockscreen: document.getElementById("btn-dl-lockscreen"),
  btnDlWallet: document.getElementById("btn-dl-wallet"),
  btnPrint: document.getElementById("btn-print"),
  btnShareWa: document.getElementById("btn-share-wa"),
  statusToast: document.getElementById("status-toast"),
};

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  el.statusToast.textContent = msg;
}

async function copyText(text, label) {
  if (!text) return;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    showToast(`Copied ${label}`);
  } catch {
    showToast(`Select and copy: ${text}`);
  }
}

const stage3d = createParentSafe3DStage(el.stageBox);

function populateInsurers() {
  el.insurer.innerHTML = CANADIAN_INSURERS.map(
    (c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`
  ).join("");
}

function renderLangButtons() {
  el.langBar.innerHTML = LANG_MODES.map(
    (m) =>
      `<button type="button" class="lang-btn" data-lang="${esc(m.id)}" aria-pressed="${
        state.langMode === m.id ? "true" : "false"
      }">${esc(m.label)}</button>`
  ).join("");
  el.langBar.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.langMode = btn.getAttribute("data-lang") || "en";
      renderLangButtons();
      renderAll(true);
    });
  });
}

function syncInputsFromState() {
  el.parent.value = state.parentName;
  el.contactName.value = state.contactName;
  el.contactPhone.value = state.contactPhone;
  el.address.value = state.canadaAddress;
  el.insurer.value = state.insurerId;
  el.policy.value = state.policyNumber;
  el.expiry.value = state.expiryDate;
  renderLangButtons();
}

function isExportReady() {
  const hasName = state.parentName.trim().length >= 2;
  const hasPhone = state.contactPhone.replace(/\D/g, "").length >= 7;
  return hasName && hasPhone && ackNotProof;
}

function syncExportButtons() {
  const ready = isExportReady();
  el.btnDlLockscreen.disabled = !ready;
  el.btnDlWallet.disabled = !ready;
  el.btnPrint.disabled = !ready;
  if (el.exportGateHint) {
    if (ready) {
      el.exportGateHint.textContent = "Ready to download or print your personal emergency reminder card.";
      el.exportGateHint.classList.add("is-ready");
    } else {
      el.exportGateHint.textContent =
        "Enter parent name, Canadian family phone, and check the box above to enable download and print.";
      el.exportGateHint.classList.remove("is-ready");
    }
  }
}

function renderPrintSheet(insurer) {
  const parentDisplay = state.parentName.trim() || "—";
  const contactDisplay = [state.contactName.trim(), state.contactPhone.trim()]
    .filter(Boolean)
    .join(" • ") || "—";
  const addrDisplay = state.canadaAddress.trim() || "—";
  const policyDisplay = state.policyNumber.trim() || "—";
  const expDisplay = state.expiryDate ? formatExpiry(state.expiryDate) : "—";
  const portalHost = insurer.claimsPortal ? insurer.claimsPortal.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const claimsText = insurer.claimsEmail || portalHost || "—";

  el.printSheet.innerHTML = `
    <p class="print-instructions"><strong>PERSONAL EMERGENCY REFERENCE ONLY — NOT PROOF OF INSURANCE.</strong> Cut along the outer dashed border, fold in half along the centre line, and keep alongside your official insurer certificate.</p>
    <div class="print-fold-wrap">
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-crimson"><span>IN CASE OF EMERGENCY • CANADA</span><span>DIAL 911</span></div>
        <div class="print-body">
          <div class="print-strong">${esc(parentDisplay)}</div>
          <div><strong>Family:</strong> ${esc(contactDisplay)}</div>
          <div><strong>Address:</strong> ${esc(addrDisplay)}</div>
          <div><strong>Policy:</strong> ${esc(policyDisplay)} (Valid until ${esc(expDisplay)})</div>
          <div><strong>${insurer.claimsEmail ? "Claims Email" : "Claims Portal"}:</strong> ${esc(claimsText)}</div>
        </div>
        <div class="print-hotline">24/7 ${esc(insurer.name)}: ${esc(insurer.tollFree)}</div>
      </div>
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-ink">EMERGENCY STEPS • PARENT GUIDE</div>
        <div class="print-body">
          ${state.langMode === "en-pa" ? `<div><strong>${esc(CARD_COPY.pa.showNurse)}</strong><br/>${esc(CARD_COPY.pa.dial911)}</div>` : ""}
          ${state.langMode === "en-hi" ? `<div><strong>${esc(CARD_COPY.hi.showNurse)}</strong><br/>${esc(CARD_COPY.hi.dial911)}</div>` : ""}
          <div>${CARD_COPY.en.steps.map((s) => esc(s)).join("<br/>")}</div>
          <div><strong>Collect:</strong> ${esc(insurer.collect || insurer.tollFree)}</div>
          <div><strong>Advisor:</strong> BuyTravelInsurance.ca • (249) 444-0202 • support@buytravelinsurance.ca</div>
        </div>
      </div>
    </div>`;
}

function updateCallout(insurer) {
  el.calloutName.textContent = `${insurer.name} (${insurer.assistanceName})`;
  const phoneDigits = String(insurer.tollFree || "").replace(/[^0-9+]/g, "");
  const isRealPhone = phoneDigits.replace(/\D/g, "").length >= 7;

  el.calloutPhone.textContent = insurer.tollFree;
  if (isRealPhone) {
    el.calloutPhone.href = `tel:${phoneDigits}`;
    el.btnCopyPhone.hidden = false;
  } else {
    el.calloutPhone.removeAttribute("href");
    el.btnCopyPhone.hidden = true;
  }

  if (insurer.collect && insurer.collect !== insurer.tollFree) {
    el.calloutCollect.textContent = insurer.collect;
    el.calloutCollectRow.hidden = false;
  } else {
    el.calloutCollectRow.hidden = true;
  }

  const portalHost = insurer.claimsPortal ? insurer.claimsPortal.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  if (insurer.claimsEmail) {
    el.calloutEmailLabel.textContent = "Claims Email";
    el.calloutEmailLink.textContent = insurer.claimsEmail;
    el.calloutEmailLink.href = `mailto:${insurer.claimsEmail}`;
    el.calloutEmailLink.removeAttribute("target");
    el.calloutEmailRow.hidden = false;
    el.btnCopyEmail.hidden = false;
  } else if (insurer.claimsPortal) {
    el.calloutEmailLabel.textContent = "Claims Portal";
    el.calloutEmailLink.textContent = portalHost;
    el.calloutEmailLink.href = insurer.claimsPortal;
    el.calloutEmailLink.target = "_blank";
    el.calloutEmailLink.rel = "noopener";
    el.calloutEmailRow.hidden = false;
    el.btnCopyEmail.hidden = false;
  } else {
    el.calloutEmailRow.hidden = true;
    el.btnCopyEmail.hidden = true;
  }

  el.calloutRule.textContent = insurer.callRule;
  el.noCoverageNote.hidden = insurer.id !== "none";
}

function renderAll(pulse = false) {
  const insurer = getInsurerById(state.insurerId);
  updateCallout(insurer);
  syncExportButtons();
  renderPrintSheet(insurer);

  const pageUrl = window.location.origin + window.location.pathname;
  const shareText = `Look up 24/7 Canadian travel insurer emergency numbers and make a free bilingual lockscreen reminder card — by BuyTravelInsurance.ca: ${pageUrl}`;
  el.btnShareWa.href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  stage3d.updateTextures(state, insurer, pulse);
}

function setMode(mode) {
  const isPass = mode === "pass";
  el.tabPass.setAttribute("aria-selected", isPass ? "true" : "false");
  el.tabPhone.setAttribute("aria-selected", isPass ? "false" : "true");
  el.btnFlip.hidden = !isPass;
  el.btnFlip.textContent = "Flip 180°";
  stage3d.setMode(mode);
}

function bindEvents() {
  const bindings = [
    [el.parent, "parentName", false],
    [el.contactName, "contactName", false],
    [el.contactPhone, "contactPhone", false],
    [el.address, "canadaAddress", false],
    [el.insurer, "insurerId", true],
    [el.policy, "policyNumber", false],
    [el.expiry, "expiryDate", false],
  ];

  for (const [inputEl, key, pulse] of bindings) {
    const evt = inputEl.tagName === "SELECT" || inputEl.type === "date" ? "change" : "input";
    inputEl.addEventListener(evt, () => {
      state[key] = inputEl.value;
      renderAll(pulse);
    });
  }

  el.btnCopyPhone.addEventListener("click", () => {
    const insurer = getInsurerById(state.insurerId);
    copyText(insurer.tollFree, insurer.tollFree);
  });

  el.btnCopyEmail.addEventListener("click", () => {
    const insurer = getInsurerById(state.insurerId);
    const val = insurer.claimsEmail || insurer.claimsPortal;
    copyText(val, val);
  });

  el.tabPass.addEventListener("click", () => setMode("pass"));
  el.tabPhone.addEventListener("click", () => setMode("phone"));

  el.btnFlip.addEventListener("click", () => {
    const flipped = stage3d.flipPass();
    el.btnFlip.textContent = flipped ? "Show Front" : "Flip 180°";
  });

  el.btnResetView.addEventListener("click", () => {
    stage3d.resetRotation();
  });

  if (el.ackNotProof) {
    el.ackNotProof.addEventListener("change", () => {
      ackNotProof = Boolean(el.ackNotProof.checked);
      syncExportButtons();
    });
  }

  el.btnClear.addEventListener("click", () => {
    Object.assign(state, EMPTY_FAMILY);
    ackNotProof = false;
    if (el.ackNotProof) el.ackNotProof.checked = false;
    syncInputsFromState();
    renderAll(true);
    showToast("Form cleared.");
  });

  el.btnDlLockscreen.addEventListener("click", async () => {
    if (!isExportReady()) return;
    showToast("Rendering retina lockscreen PNG...");
    const insurer = getInsurerById(state.insurerId);
    const canvas = await renderLockscreenCanvas(state, insurer);
    triggerCanvasDownload(canvas, "buytravelinsurance-emergency-lockscreen.png");
    showToast("Downloaded buytravelinsurance-emergency-lockscreen.png (1170 x 2532 px).");
  });

  el.btnDlWallet.addEventListener("click", async () => {
    if (!isExportReady()) return;
    showToast("Rendering printable wallet card PNG...");
    const insurer = getInsurerById(state.insurerId);
    const canvas = await renderWalletCardCanvas(state, insurer);
    triggerCanvasDownload(canvas, "buytravelinsurance-emergency-wallet-card.png");
    showToast("Downloaded buytravelinsurance-emergency-wallet-card.png (Front + Back).");
  });

  el.btnPrint.addEventListener("click", () => {
    if (!isExportReady()) return;
    showToast("Opening print dialog for CR80 wallet card...");
    window.print();
  });

  window.addEventListener("beforeunload", () => stage3d.dispose());
}

const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from(".gs-reveal", {
    y: 14,
    autoAlpha: 0,
    duration: 0.55,
    stagger: 0.06,
    ease: "power3.out",
    clearProps: "transform,opacity,visibility",
  });
});

populateInsurers();
syncInputsFromState();
bindEvents();
stage3d.playIntro();
renderAll(false);

if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => renderAll(false));
}
