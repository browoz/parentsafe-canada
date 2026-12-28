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
  backup: document.getElementById("f-backup"),
  address: document.getElementById("f-address"),
  hospital: document.getElementById("f-hospital"),
  insurer: document.getElementById("f-insurer"),
  policy: document.getElementById("f-policy"),
  expiry: document.getElementById("f-expiry"),
  calloutName: document.getElementById("callout-name"),
  calloutPhone: document.getElementById("callout-phone"),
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
      state.langMode = btn.getAttribute("data-lang") || "en-pa";
      renderLangButtons();
      renderAll(true);
    });
  });
}

function syncInputsFromState() {
  el.parent.value = state.parentName;
  el.contactName.value = state.contactName;
  el.contactPhone.value = state.contactPhone;
  el.backup.value = state.backupContact;
  el.address.value = state.canadaAddress;
  el.hospital.value = state.nearestHospital;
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
  const parentDisplay = state.parentName.trim() || "Enter visiting parent's name";
  const contactDisplay = [state.contactName.trim(), state.contactPhone.trim()]
    .filter(Boolean)
    .join(" • ") || "Family contact & phone";
  const addrDisplay = state.canadaAddress.trim() || "Enter Canadian address";
  const policyDisplay = state.policyNumber.trim() || "Copy from insurer email";
  const expDisplay = state.expiryDate ? formatExpiry(state.expiryDate) : "Check email";

  el.printSheet.innerHTML = `
    <p class="print-instructions"><strong>PERSONAL EMERGENCY REFERENCE ONLY — NOT PROOF OF INSURANCE.</strong> Cut along the outer dashed border, fold in half along the centre line, and keep alongside your official insurer certificate.</p>
    <div class="print-fold-wrap">
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-crimson"><span>IN CASE OF EMERGENCY • CANADA</span><span>DIAL 911</span></div>
        <div class="print-body">
          <div class="print-strong">${esc(parentDisplay)}</div>
          <div><strong>Family:</strong> ${esc(contactDisplay)}</div>
          ${state.backupContact.trim() ? `<div><strong>Backup:</strong> ${esc(state.backupContact.trim())}</div>` : ""}
          <div><strong>Address:</strong> ${esc(addrDisplay)}</div>
          ${state.nearestHospital.trim() ? `<div><strong>Hospital:</strong> ${esc(state.nearestHospital.trim())}</div>` : ""}
          <div><strong>Policy:</strong> ${esc(policyDisplay)} (Valid until ${esc(expDisplay)})</div>
        </div>
        <div class="print-hotline">24/7 ${esc(insurer.name)}: ${esc(insurer.tollFree)}</div>
      </div>
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-ink">EMERGENCY STEPS • PARENT GUIDE</div>
        <div class="print-body">
          ${state.langMode === "en-pa" || state.langMode === "all" ? `<div><strong>${esc(CARD_COPY.pa.showNurse)}</strong><br/>${esc(CARD_COPY.pa.dial911)}</div>` : ""}
          ${state.langMode === "en-hi" || state.langMode === "all" ? `<div><strong>${esc(CARD_COPY.hi.showNurse)}</strong><br/>${esc(CARD_COPY.hi.dial911)}</div>` : ""}
          <div>${CARD_COPY.en.steps.map((s) => esc(s)).join("<br/>")}</div>
          <div><strong>Collect:</strong> ${esc(insurer.collect || insurer.tollFree)} • BuyTravelInsurance.ca • (249) 444-0202</div>
        </div>
      </div>
    </div>`;
}

function renderAll(pulse = false) {
  const insurer = getInsurerById(state.insurerId);
  el.calloutName.textContent = `${insurer.name} (${insurer.assistanceName})`;
  el.calloutPhone.textContent = insurer.tollFree;
  el.calloutRule.textContent = insurer.callRule;
  el.noCoverageNote.hidden = insurer.id !== "none";

  syncExportButtons();
  renderPrintSheet(insurer);

  const pageUrl = window.location.origin + window.location.pathname;
  const shareText = `Make a free bilingual (English, Punjabi, Hindi) emergency lockscreen and wallet reminder card for parents visiting Canada — free tool by BuyTravelInsurance.ca: ${pageUrl}`;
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
    [el.backup, "backupContact", false],
    [el.address, "canadaAddress", false],
    [el.hospital, "nearestHospital", false],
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
    triggerCanvasDownload(canvas, "parentsafe-canada-lockscreen.png");
    showToast("Downloaded parentsafe-canada-lockscreen.png (1170 x 2532 px).");
  });

  el.btnDlWallet.addEventListener("click", async () => {
    if (!isExportReady()) return;
    showToast("Rendering printable wallet card PNG...");
    const insurer = getInsurerById(state.insurerId);
    const canvas = await renderWalletCardCanvas(state, insurer);
    triggerCanvasDownload(canvas, "parentsafe-canada-wallet-card.png");
    showToast("Downloaded parentsafe-canada-wallet-card.png (Front + Back).");
  });

  el.btnPrint.addEventListener("click", () => {
    if (!isExportReady()) return;
    showToast("Opening print dialog for CR80 wallet card...");
    window.print();
  });

  window.addEventListener("beforeunload", () => stage3d.dispose());
}

// Coordinated GSAP UI entrance respecting prefers-reduced-motion
const mm = gsap.matchMedia();
mm.add("(prefers-reduced-motion: no-preference)", () => {
  gsap.from(".gs-reveal", {
    y: 16,
    autoAlpha: 0,
    duration: 0.65,
    stagger: 0.08,
    ease: "power3.out",
    clearProps: "transform,opacity,visibility",
  });
});

populateInsurers();
syncInputsFromState();
bindEvents();
stage3d.playIntro();
renderAll(false);

// Silently refresh 3D CanvasTextures once Google Fonts (Gurmukhi/Devanagari/Plus Jakarta Sans) finish loading
if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => renderAll(false));
}
