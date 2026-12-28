import { CANADIAN_INSURERS, getInsurerById } from "./carriers.js";
import { CARD_COPY, CARD_LANG_MODES, EMPTY_FAMILY, PAGE_COPY } from "./i18n.js";
import {
  drawLockscreenToCanvas,
  drawWalletBackToCanvas,
  drawWalletFrontToCanvas,
  ensureFontsLoaded,
  formatExpiry,
  renderLockscreenCanvas,
  renderWalletCardCanvas,
  triggerCanvasDownload,
} from "./card-canvas.js";

const DRAFT_STORAGE_KEY = "bti_lang_draft";
const pageLang = document.documentElement.getAttribute("data-page-lang") || "en-CA";
const copy = PAGE_COPY[pageLang] || PAGE_COPY["en-CA"];

const state = {
  ...EMPTY_FAMILY,
  cardLang: pageLang === "pa" ? "en-pa" : pageLang === "hi" ? "en-hi" : "en",
};
let ackNotProof = false;
let previewTab = "wallet";
let stage3d = null;
let is3dOpen = false;

const el = {
  search: document.getElementById("dir-search"),
  clearSearch: document.getElementById("btn-clear-search"),
  dirCount: document.getElementById("dir-count"),
  dirEmpty: document.getElementById("dir-empty"),
  insurerItems: Array.from(document.querySelectorAll(".insurer-item")),
  insurerSelect: document.getElementById("f-insurer"),
  selectedSummary: document.getElementById("selected-insurer-summary"),
  customPhoneWrap: document.getElementById("custom-phone-wrap"),
  customPhone: document.getElementById("f-custom-phone"),
  parent: document.getElementById("f-parent"),
  contactName: document.getElementById("f-contact-name"),
  contactPhone: document.getElementById("f-contact-phone"),
  policy: document.getElementById("f-policy"),
  expiry: document.getElementById("f-expiry"),
  address: document.getElementById("f-address"),
  largeText: document.getElementById("f-large-text"),
  hidePolicy: document.getElementById("f-hide-policy"),
  hideAddress: document.getElementById("f-hide-address"),
  langBar: document.getElementById("lang-bar"),
  preview2dWrap: document.getElementById("preview-2d-wrap"),
  previewCanvas: document.getElementById("preview-canvas"),
  stage3dBox: document.getElementById("webgl-stage-box"),
  stage3dStatus: document.getElementById("stage-3d-status"),
  tabWallet: document.getElementById("tab-wallet"),
  tabBack: document.getElementById("tab-back"),
  tabLock: document.getElementById("tab-lock"),
  btnToggle3d: document.getElementById("btn-toggle-3d"),
  btnFlip: document.getElementById("btn-flip"),
  btnResetView: document.getElementById("btn-reset-view"),
  ackNotProof: document.getElementById("f-ack-not-proof"),
  exportGateHint: document.getElementById("export-gate-hint"),
  btnClear: document.getElementById("btn-clear"),
  btnDlLockscreen: document.getElementById("btn-dl-lockscreen"),
  btnDlWallet: document.getElementById("btn-dl-wallet"),
  btnPrint: document.getElementById("btn-print"),
  statusToast: document.getElementById("status-toast"),
  printSheet: document.getElementById("print-sheet"),
};

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  if (el.statusToast) el.statusToast.textContent = msg;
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
    showToast(`${copy.actions.copied}: ${label}`);
  } catch {
    showToast(text);
  }
}

function formatInsurerClipboard(ins) {
  const lines = [`${ins.name} (${ins.assistanceProvider})`];
  if (ins.emergencyPhone) lines.push(`24/7 Emergency (Toll-Free): ${ins.emergencyPhone}`);
  if (ins.collectPhone) lines.push(`Collect Worldwide: ${ins.collectPhone}`);
  if (ins.whatsappPhone) lines.push(`Global WhatsApp: ${ins.whatsappPhone}`);
  if (ins.directDialPhone) lines.push(`Direct Dial: ${ins.directDialPhone}`);
  if (ins.claimsEmail) lines.push(`Claims Email: ${ins.claimsEmail}`);
  if (ins.assistanceEmail && ins.assistanceEmail !== ins.claimsEmail) lines.push(`Assistance Email: ${ins.assistanceEmail}`);
  if (ins.claimsSubmissionUrl) lines.push(`Claims Portal: ${ins.claimsSubmissionUrl}`);
  if (ins.customerServicePhone) lines.push(`Customer Service (Non-Emergency): ${ins.customerServicePhone}`);
  if (ins.callRule) lines.push(`Rule: ${ins.callRule}`);
  return lines.join("\n");
}

function readAndClearDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return;
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      for (const key of Object.keys(EMPTY_FAMILY)) {
        if (key in parsed) state[key] = parsed[key];
      }
      if (parsed.ackNotProof === true) ackNotProof = true;
    }
  } catch {
    // Ignore storage errors safely
  }
}

function saveDraftForLangSwitch() {
  try {
    const payload = { ...state, ackNotProof };
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors safely
  }
}

function filterDirectory() {
  if (!el.search) return;
  const q = el.search.value.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  let visible = 0;

  for (const item of el.insurerItems) {
    const blob = item.getAttribute("data-search") || "";
    const match = terms.every((t) => blob.includes(t));
    item.hidden = !match;
    if (match) visible += 1;
  }

  if (el.dirCount) {
    el.dirCount.textContent = `${visible} ${visible === 1 ? copy.resultsCountOne : copy.resultsCountMany}`;
  }
  if (el.dirEmpty) {
    el.dirEmpty.hidden = visible !== 0;
  }
}

function renderCardLangButtons() {
  if (!el.langBar) return;
  el.langBar.innerHTML = CARD_LANG_MODES.map(
    (m) =>
      `<button type="button" class="lang-btn" data-card-lang="${esc(m.id)}" aria-pressed="${
        state.cardLang === m.id ? "true" : "false"
      }">${esc(m.label)}</button>`
  ).join("");

  el.langBar.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cardLang = btn.getAttribute("data-card-lang") || "en";
      renderCardLangButtons();
      renderAll(true);
    });
  });
}

function syncInputsFromState() {
  if (el.insurerSelect) el.insurerSelect.value = state.insurerId;
  if (el.customPhone) el.customPhone.value = state.customEmergencyPhone;
  if (el.parent) el.parent.value = state.parentName;
  if (el.contactName) el.contactName.value = state.contactName;
  if (el.contactPhone) el.contactPhone.value = state.contactPhone;
  if (el.policy) el.policy.value = state.policyNumber;
  if (el.expiry) el.expiry.value = state.expiryDate;
  if (el.address) el.address.value = state.canadaAddress;
  if (el.largeText) el.largeText.checked = Boolean(state.largeText);
  if (el.hidePolicy) el.hidePolicy.checked = Boolean(state.hidePolicyOnLockscreen);
  if (el.hideAddress) el.hideAddress.checked = Boolean(state.hideAddressOnLockscreen);
  if (el.ackNotProof) el.ackNotProof.checked = Boolean(ackNotProof);
  renderCardLangButtons();
}

function isExportReady() {
  const hasInsurer = Boolean(getInsurerById(state.insurerId));
  const hasName = state.parentName.trim().length >= 2;
  const hasPhone = state.contactPhone.replace(/\D/g, "").length >= 7;
  return hasInsurer && hasName && hasPhone && ackNotProof;
}

function syncExportButtons() {
  const ready = isExportReady();
  if (el.btnDlLockscreen) el.btnDlLockscreen.disabled = !ready;
  if (el.btnDlWallet) el.btnDlWallet.disabled = !ready;
  if (el.btnPrint) el.btnPrint.disabled = !ready;
  if (el.exportGateHint) {
    el.exportGateHint.textContent = ready ? copy.gateHintReady : copy.gateHintNotSelected;
    el.exportGateHint.classList.toggle("is-ready", ready);
  }
}

function updateSelectedInsurerSummary(insurer) {
  if (!el.selectedSummary) return;
  if (!insurer) {
    el.selectedSummary.hidden = true;
    el.selectedSummary.innerHTML = "";
    if (el.customPhoneWrap) el.customPhoneWrap.hidden = true;
    return;
  }

  const needsCustom = !insurer.emergencyPhone;
  if (el.customPhoneWrap) el.customPhoneWrap.hidden = !needsCustom;

  const phoneDisplay = insurer.emergencyPhone || state.customEmergencyPhone.trim() || copy.labels.noEmergencyListed;
  const parts = [`<strong>${esc(insurer.name)}</strong> (${esc(insurer.assistanceProvider)})`];
  parts.push(`<div class="selected-phone tabular">${esc(phoneDisplay)}</div>`);
  if (insurer.collectPhone) {
    parts.push(`<div class="selected-sub">${esc(copy.labels.collectPhone)}: ${esc(insurer.collectPhone)}</div>`);
  }
  if (insurer.claimsEmail) {
    parts.push(`<div class="selected-sub">${esc(copy.labels.claimsEmail)}: ${esc(insurer.claimsEmail)}</div>`);
  } else if (insurer.assistanceEmail) {
    parts.push(`<div class="selected-sub">${esc(copy.labels.assistanceEmail)}: ${esc(insurer.assistanceEmail)}</div>`);
  }
  parts.push(`<div class="selected-rule">${esc(insurer.callRule)}</div>`);

  el.selectedSummary.innerHTML = `<div class="selected-insurer-box">${parts.join("")}</div>`;
  el.selectedSummary.hidden = false;
}

function render2DPreview(insurer) {
  if (!el.previewCanvas) return;
  if (previewTab === "back") {
    el.previewCanvas.className = "preview-canvas-wallet";
    drawWalletBackToCanvas(el.previewCanvas, state, insurer);
  } else if (previewTab === "lock") {
    el.previewCanvas.className = "preview-canvas-lock";
    drawLockscreenToCanvas(el.previewCanvas, state, insurer);
  } else {
    el.previewCanvas.className = "preview-canvas-wallet";
    drawWalletFrontToCanvas(el.previewCanvas, state, insurer);
  }
}

function renderPrintSheet(insurer) {
  if (!el.printSheet) return;
  const parentDisplay = state.parentName.trim() || "—";
  const contactDisplay = [state.contactName.trim(), state.contactPhone.trim()].filter(Boolean).join(" • ") || "—";
  const addrDisplay = state.canadaAddress.trim() || "—";
  const policyDisplay = state.policyNumber.trim() || "—";
  const expDisplay = state.expiryDate ? formatExpiry(state.expiryDate) : "—";
  const emPhone = (insurer && insurer.emergencyPhone) || state.customEmergencyPhone.trim() || "Check certificate";
  const collectDisplay = insurer && insurer.collectPhone ? insurer.collectPhone : "";
  const claimsLabel = insurer
    ? insurer.claimsEmail
      ? "Claims Email"
      : insurer.assistanceEmail
        ? "Assistance Email"
        : insurer.claimsSubmissionUrl
          ? "Claims Portal"
          : ""
    : "";
  const claimsContact = insurer
    ? insurer.claimsEmail || insurer.assistanceEmail || insurer.claimsSubmissionUrl || ""
    : "";
  const largeClass = state.largeText ? " is-large-text" : "";

  el.printSheet.innerHTML = `
    <p class="print-instructions"><strong>PERSONAL EMERGENCY REFERENCE ONLY — NOT PROOF OF INSURANCE.</strong> Cut along the outer dashed border, fold in half along the centre line, and keep beside your official insurer certificate.</p>
    <div class="print-fold-wrap${largeClass}">
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-crimson"><span>IN CASE OF EMERGENCY • CANADA</span><span>DIAL 911</span></div>
        <div class="print-body">
          <div class="print-strong">${esc(parentDisplay)}</div>
          <div><strong>Family:</strong> ${esc(contactDisplay)}</div>
          <div><strong>Address:</strong> ${esc(addrDisplay)}</div>
          <div><strong>Policy:</strong> ${esc(policyDisplay)} (${esc(expDisplay)})</div>
          ${claimsContact ? `<div><strong>${esc(claimsLabel)}:</strong> ${esc(claimsContact)}</div>` : ""}
        </div>
        <div class="print-hotline">24/7 ${esc(insurer ? insurer.name : "Insurer")}: ${esc(emPhone)}</div>
      </div>
      <div class="print-card-half">
        <div class="print-not-proof">PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE</div>
        <div class="print-head-ink">EMERGENCY STEPS • PARENT GUIDE</div>
        <div class="print-body">
          ${state.cardLang === "en-pa" ? `<div class="print-native"><strong>${esc(CARD_COPY.pa.showNurse)}</strong><br/>${esc(CARD_COPY.pa.dial911)}</div>` : ""}
          ${state.cardLang === "en-hi" ? `<div class="print-native"><strong>${esc(CARD_COPY.hi.showNurse)}</strong><br/>${esc(CARD_COPY.hi.dial911)}</div>` : ""}
          <div>${CARD_COPY.en.steps.map((s) => esc(s)).join("<br/>")}</div>
          ${collectDisplay ? `<div><strong>Collect:</strong> ${esc(collectDisplay)}</div>` : ""}
          <div><strong>Advisor:</strong> BuyTravelInsurance.ca • (249) 444-0202</div>
        </div>
      </div>
    </div>`;
}

function renderAll(pulse = false) {
  const insurer = getInsurerById(state.insurerId);
  updateSelectedInsurerSummary(insurer);
  syncExportButtons();
  render2DPreview(insurer);
  renderPrintSheet(insurer);
  if (stage3d && is3dOpen) {
    const adapter = insurer || {
      id: "unselected",
      name: "Select insurer first",
      assistanceProvider: "Check policy certificate",
      emergencyPhone: state.customEmergencyPhone.trim(),
      collectPhone: "",
      claimsEmail: "",
      assistanceEmail: "",
      claimsSubmissionUrl: "",
    };
    stage3d.updateTextures(state, adapter, pulse);
  }
}

function setPreviewTab(tab) {
  previewTab = tab;
  if (el.tabWallet) el.tabWallet.setAttribute("aria-selected", tab === "wallet" ? "true" : "false");
  if (el.tabBack) el.tabBack.setAttribute("aria-selected", tab === "back" ? "true" : "false");
  if (el.tabLock) el.tabLock.setAttribute("aria-selected", tab === "lock" ? "true" : "false");

  if (stage3d && is3dOpen) {
    stage3d.setMode(tab === "lock" ? "phone" : "pass");
  }
  renderAll(false);
}

async function toggle3DPreview() {
  if (!el.stage3dBox || !el.preview2dWrap || !el.btnToggle3d) return;

  if (is3dOpen) {
    is3dOpen = false;
    el.stage3dBox.hidden = true;
    el.preview2dWrap.hidden = false;
    el.btnToggle3d.textContent = copy.open3dBtn;
    renderAll(false);
    return;
  }

  is3dOpen = true;
  el.preview2dWrap.hidden = true;
  el.stage3dBox.hidden = false;
  el.btnToggle3d.textContent = copy.close3dBtn;

  if (stage3d) {
    stage3d.setMode(previewTab === "lock" ? "phone" : "pass");
    renderAll(true);
    return;
  }

  if (el.stage3dStatus) {
    el.stage3dStatus.textContent = copy.loading3d;
    el.stage3dStatus.hidden = false;
  }

  try {
    await ensureFontsLoaded();
    const mod = await import("./scene-3d.js");
    stage3d = mod.createParentSafe3DStage(el.stage3dBox);
    if (el.stage3dStatus) el.stage3dStatus.hidden = true;
    stage3d.playIntro();
    stage3d.setMode(previewTab === "lock" ? "phone" : "pass");
    renderAll(false);
  } catch {
    is3dOpen = false;
    el.stage3dBox.hidden = true;
    el.preview2dWrap.hidden = false;
    el.btnToggle3d.textContent = copy.open3dBtn;
    showToast(copy.webglFallback);
  }
}

function selectInsurerAndScroll(id) {
  state.insurerId = id;
  if (el.insurerSelect) el.insurerSelect.value = id;
  renderAll(true);
  const studio = document.getElementById("card-studio");
  if (studio) studio.scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => {
    if (el.parent) el.parent.focus();
  }, 320);
}

function bindEvents() {
  document.querySelectorAll("[data-switch-lang]").forEach((link) => {
    link.addEventListener("click", () => {
      saveDraftForLangSwitch();
    });
  });

  if (el.search) {
    el.search.addEventListener("input", filterDirectory);
    el.search.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        el.search.value = "";
        filterDirectory();
      }
    });
  }

  if (el.clearSearch) {
    el.clearSearch.addEventListener("click", () => {
      if (el.search) {
        el.search.value = "";
        el.search.focus();
      }
      filterDirectory();
    });
  }

  document.querySelectorAll(".js-copy-insurer").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-insurer-id") || "";
      const ins = getInsurerById(id);
      if (ins) copyText(formatInsurerClipboard(ins), ins.name);
    });
  });

  document.querySelectorAll(".js-pick-insurer").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const id = link.getAttribute("data-insurer-id") || "";
      if (id) selectInsurerAndScroll(id);
    });
  });

  const inputBindings = [
    [el.insurerSelect, "insurerId", "change", true],
    [el.customPhone, "customEmergencyPhone", "input", false],
    [el.parent, "parentName", "input", false],
    [el.contactName, "contactName", "input", false],
    [el.contactPhone, "contactPhone", "input", false],
    [el.policy, "policyNumber", "input", false],
    [el.expiry, "expiryDate", "change", false],
    [el.address, "canadaAddress", "input", false],
  ];

  for (const [node, key, evt, pulse] of inputBindings) {
    if (!node) continue;
    node.addEventListener(evt, () => {
      state[key] = node.value;
      renderAll(pulse);
    });
  }

  const checkBindings = [
    [el.largeText, "largeText"],
    [el.hidePolicy, "hidePolicyOnLockscreen"],
    [el.hideAddress, "hideAddressOnLockscreen"],
  ];

  for (const [node, key] of checkBindings) {
    if (!node) continue;
    node.addEventListener("change", () => {
      state[key] = Boolean(node.checked);
      renderAll(false);
    });
  }

  if (el.ackNotProof) {
    el.ackNotProof.addEventListener("change", () => {
      ackNotProof = Boolean(el.ackNotProof.checked);
      syncExportButtons();
    });
  }

  if (el.tabWallet) el.tabWallet.addEventListener("click", () => setPreviewTab("wallet"));
  if (el.tabBack) el.tabBack.addEventListener("click", () => setPreviewTab("back"));
  if (el.tabLock) el.tabLock.addEventListener("click", () => setPreviewTab("lock"));
  if (el.btnToggle3d) el.btnToggle3d.addEventListener("click", toggle3DPreview);

  if (el.btnFlip) {
    el.btnFlip.addEventListener("click", () => {
      if (!stage3d) return;
      const flipped = stage3d.flipPass();
      el.btnFlip.textContent = flipped ? copy.front3dBtn : copy.flip3dBtn;
    });
  }

  if (el.btnResetView) {
    el.btnResetView.addEventListener("click", () => {
      if (stage3d) stage3d.resetRotation();
    });
  }

  if (el.btnClear) {
    el.btnClear.addEventListener("click", () => {
      const keepCardLang = state.cardLang;
      Object.assign(state, EMPTY_FAMILY, { cardLang: keepCardLang });
      ackNotProof = false;
      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      syncInputsFromState();
      renderAll(true);
      showToast(copy.clearForm);
    });
  }

  if (el.btnDlLockscreen) {
    el.btnDlLockscreen.addEventListener("click", async () => {
      if (!isExportReady()) return;
      const insurer = getInsurerById(state.insurerId);
      const canvas = await renderLockscreenCanvas(state, insurer);
      triggerCanvasDownload(canvas, `emergency-lockscreen-${state.cardLang}.png`);
      showToast(copy.dlLockscreen);
    });
  }

  if (el.btnDlWallet) {
    el.btnDlWallet.addEventListener("click", async () => {
      if (!isExportReady()) return;
      const insurer = getInsurerById(state.insurerId);
      const canvas = await renderWalletCardCanvas(state, insurer);
      triggerCanvasDownload(canvas, `emergency-wallet-card-${state.cardLang}.png`);
      showToast(copy.dlWallet);
    });
  }

  if (el.btnPrint) {
    el.btnPrint.addEventListener("click", async () => {
      if (!isExportReady()) return;
      await ensureFontsLoaded();
      renderPrintSheet(getInsurerById(state.insurerId));
      window.print();
    });
  }

  window.addEventListener("beforeunload", () => {
    if (stage3d) stage3d.dispose();
  });
}

// Keep reference list loaded cleanly
if (CANADIAN_INSURERS.length > 0) {
  readAndClearDraft();
  syncInputsFromState();
  bindEvents();
  filterDirectory();
  renderAll(false);
  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderAll(false));
  }
}
