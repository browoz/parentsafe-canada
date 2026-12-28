import { CARD_COPY } from "./i18n.js";

const FONT_STACK = '"Hanken Grotesk", "Noto Sans Gurmukhi", "Noto Sans Devanagari", system-ui, sans-serif';

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Draws the official Buy Travel Insurance Canada shield emblem vector (no external fetch / CORS risk).
 */
function drawShieldEmblem(ctx, x, y, size) {
  const s = size / 512;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Protective Shield (Deep Canadian Navy)
  ctx.beginPath();
  ctx.moveTo(256, 32);
  ctx.lineTo(452, 88);
  ctx.lineTo(452, 248);
  ctx.bezierCurveTo(452, 368, 368, 436, 256, 480);
  ctx.bezierCurveTo(144, 436, 60, 368, 60, 248);
  ctx.lineTo(60, 88);
  ctx.closePath();
  ctx.fillStyle = "#0A1F38";
  ctx.fill();

  // Ascending White Wings
  ctx.beginPath();
  ctx.moveTo(256, 100);
  ctx.lineTo(404, 248);
  ctx.lineTo(404, 304);
  ctx.lineTo(256, 188);
  ctx.lineTo(108, 304);
  ctx.lineTo(108, 248);
  ctx.closePath();
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();

  // Alpine Azure Rib
  ctx.beginPath();
  ctx.moveTo(256, 224);
  ctx.lineTo(372, 340);
  ctx.lineTo(338, 374);
  ctx.lineTo(256, 292);
  ctx.lineTo(174, 374);
  ctx.lineTo(140, 340);
  ctx.closePath();
  ctx.fillStyle = "#3B9AE1";
  ctx.fill();

  // Maple Crimson Keystone
  ctx.beginPath();
  ctx.moveTo(256, 334);
  ctx.lineTo(306, 384);
  ctx.lineTo(256, 434);
  ctx.lineTo(206, 384);
  ctx.closePath();
  ctx.fillStyle = "#D92D20";
  ctx.fill();

  ctx.restore();
}

function wrapLines(ctx, text, maxWidth, maxLines = 3) {
  const clean = String(text || "").trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

export function formatExpiry(iso) {
  if (!iso) return "Check certificate";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export async function ensureFontsLoaded(timeoutMs = 1800) {
  if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  }
}

/**
 * Draws the crisp CR80 Front face onto a 1200 x 756 canvas (used both as live 3D texture & export).
 */
export function drawWalletFrontToCanvas(canvas, state, insurer) {
  const W = 1200;
  const H = 756;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Pure alpine card surface with subtle cool sheen
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#FFFFFF");
  bg.addColorStop(1, "#F1F5F9");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle metallic micro-grid pattern on top right
  ctx.strokeStyle = "rgba(15, 23, 42, 0.035)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < W; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 130);
    ctx.lineTo(gx, H - 160);
    ctx.stroke();
  }

  // Signal Crimson Emergency Header Band
  const headGrad = ctx.createLinearGradient(0, 0, W, 130);
  headGrad.addColorStop(0, "#B80D29");
  headGrad.addColorStop(0.65, "#C8102E");
  headGrad.addColorStop(1, "#9E0B23");
  ctx.fillStyle = headGrad;
  ctx.fillRect(0, 0, W, 134);

  // Official Buy Travel Insurance Canada shield emblem badge
  drawRoundedRect(ctx, 44, 31, 72, 72, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  drawShieldEmblem(ctx, 51, 38, 58);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 34px ${FONT_STACK}`;
  ctx.fillText("IN CASE OF EMERGENCY • CANADA", 136, 66);
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText("Personal Emergency Reference  •  NOT Proof of Insurance", 136, 102);

  // White DIAL 911 pill
  drawRoundedRect(ctx, W - 252, 34, 208, 66, 33);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = "#C8102E";
  ctx.font = `800 32px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("DIAL 911", W - 148, 79);
  ctx.textAlign = "left";

  // Visitor Name
  ctx.fillStyle = "#475569";
  ctx.font = `700 23px ${FONT_STACK}`;
  ctx.fillText("VISITING PARENT", 44, 184);
  ctx.fillStyle = state.parentName.trim() ? "#0F172A" : "#94A3B8";
  ctx.font = `800 46px ${FONT_STACK}`;
  ctx.fillText(state.parentName.trim() || "—", 44, 240);

  // Divider hairline
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(44, 268, W - 88, 2);

  // Family Contact + Policy # 2-column row
  ctx.fillStyle = "#475569";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText("CANADIAN FAMILY CONTACT", 44, 310);
  const contactRaw = [state.contactName.trim(), state.contactPhone.trim()].filter(Boolean).join(" • ");
  ctx.fillStyle = contactRaw ? "#0F172A" : "#94A3B8";
  ctx.font = `700 31px ${FONT_STACK}`;
  const contactLines = wrapLines(ctx, contactRaw || "—", 650, 2);
  contactLines.forEach((ln, i) => ctx.fillText(ln, 44, 352 + i * 38));

  ctx.fillStyle = "#475569";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText("POLICY # & EXPIRY", 730, 310);
  const policyRaw = state.policyNumber.trim();
  ctx.fillStyle = policyRaw ? "#0F172A" : "#94A3B8";
  ctx.font = `700 30px ${FONT_STACK}`;
  ctx.fillText(policyRaw || "—", 730, 352);
  ctx.fillStyle = "#475569";
  ctx.font = `600 23px ${FONT_STACK}`;
  ctx.fillText(state.expiryDate ? `Valid until ${formatExpiry(state.expiryDate)}` : "Valid until —", 730, 390);

  // Staying At Address
  ctx.fillStyle = "#475569";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText("STAYING AT (CANADA ADDRESS)", 44, 448);
  const addrRaw = state.canadaAddress.trim();
  ctx.fillStyle = addrRaw ? "#0F172A" : "#94A3B8";
  ctx.font = `700 28px ${FONT_STACK}`;
  const addrLines = wrapLines(ctx, addrRaw || "—", W - 88, 1);
  addrLines.forEach((ln, i) => ctx.fillText(ln, 44, 486 + i * 34));

  // Claims Email / Portal subtle line
  const portalHost = insurer.claimsPortal ? insurer.claimsPortal.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const claimsContact = insurer.claimsEmail || portalHost;
  if (claimsContact) {
    ctx.fillStyle = "#475569";
    ctx.font = `600 21px ${FONT_STACK}`;
    ctx.fillText(`${insurer.claimsEmail ? "Claims Email" : "Claims Portal"}: ${claimsContact}`, 44, 532);
  }

  // Amber Anti-Fake-Card Warning Bar
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(0, H - 202, W, 46);
  ctx.fillStyle = "#F59E0B";
  ctx.fillRect(0, H - 202, W, 2);
  ctx.fillStyle = "#92400E";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE. VERIFY ACTIVE COVERAGE WITH INSURER.", W / 2, H - 172);
  ctx.textAlign = "left";

  // Bottom Crimson 24/7 Insurer Strip
  ctx.fillStyle = "#FEF2F2";
  ctx.fillRect(0, H - 156, W, 156);
  ctx.fillStyle = "#FECACA";
  ctx.fillRect(0, H - 156, W, 3);

  ctx.fillStyle = "#9B0C23";
  ctx.font = `700 24px ${FONT_STACK}`;
  ctx.fillText(`24/7 TRAVEL MEDICAL ASSISTANCE — ${insurer.name}`, 44, H - 108);

  ctx.fillStyle = "#C8102E";
  ctx.font = `800 44px ${FONT_STACK}`;
  ctx.fillText(insurer.tollFree, 44, H - 48);

  if (insurer.collect && insurer.collect !== insurer.tollFree) {
    ctx.fillStyle = "#475569";
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.textAlign = "right";
    ctx.fillText("COLLECT WORLDWIDE", W - 44, H - 106);
    ctx.fillStyle = "#0F172A";
    ctx.font = `800 32px ${FONT_STACK}`;
    ctx.fillText(insurer.collect, W - 44, H - 54);
    ctx.textAlign = "left";
  }

  return canvas;
}

/**
 * Draws the crisp CR80 Back face (Bilingual Punjabi / Hindi + English emergency steps)
 * onto a 1200 x 756 canvas (used both as live 3D back texture & export).
 */
export function drawWalletBackToCanvas(canvas, state, insurer) {
  const W = 1200;
  const H = 756;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  // Dark Obsidian Header Band
  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, 0, W, 112);
  ctx.fillStyle = "#C8102E";
  ctx.fillRect(0, 112, W, 6);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 32px ${FONT_STACK}`;
  ctx.fillText("EMERGENCY STEPS  •  PARENT GUIDE", 44, 70);
  ctx.font = `600 24px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.textAlign = "right";
  ctx.fillText("BuyTravelInsurance.ca", W - 44, 70);
  ctx.textAlign = "left";

  let y = 152;

  if (state.langMode === "en-pa" || state.langMode === "all") {
    const bh = state.langMode === "all" ? 150 : 176;
    drawRoundedRect(ctx, 40, y, W - 80, bh, 18);
    ctx.fillStyle = "#FEF2F2";
    ctx.fill();
    ctx.fillStyle = "#C8102E";
    ctx.fillRect(40, y, 10, bh);

    ctx.fillStyle = "#0F172A";
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(CARD_COPY.pa.showNurse, 70, y + 48);
    ctx.font = `600 26px ${FONT_STACK}`;
    ctx.fillStyle = "#9B0C23";
    ctx.fillText(CARD_COPY.pa.dial911, 70, y + 96);
    ctx.fillStyle = "#334155";
    ctx.fillText(CARD_COPY.pa.callInsurer, 70, y + 138);
    y += bh + 20;
  }

  if (state.langMode === "en-hi" || state.langMode === "all") {
    const bh = state.langMode === "all" ? 150 : 176;
    drawRoundedRect(ctx, 40, y, W - 80, bh, 18);
    ctx.fillStyle = "#FEF2F2";
    ctx.fill();
    ctx.fillStyle = "#C8102E";
    ctx.fillRect(40, y, 10, bh);

    ctx.fillStyle = "#0F172A";
    ctx.font = `700 30px ${FONT_STACK}`;
    ctx.fillText(CARD_COPY.hi.showNurse, 70, y + 48);
    ctx.font = `600 26px ${FONT_STACK}`;
    ctx.fillStyle = "#9B0C23";
    ctx.fillText(CARD_COPY.hi.dial911, 70, y + 96);
    ctx.fillStyle = "#334155";
    ctx.fillText(CARD_COPY.hi.callInsurer, 70, y + 138);
    y += bh + 20;
  }

  // English step summary
  ctx.fillStyle = "#0F172A";
  ctx.font = `700 24px ${FONT_STACK}`;
  for (const step of CARD_COPY.en.steps) {
    if (y < H - 108) {
      const lines = wrapLines(ctx, step, W - 88, 2);
      for (const ln of lines) {
        ctx.fillText(ln, 44, y + 22);
        y += 36;
      }
      y += 6;
    }
  }

  const backPortalHost = insurer.claimsPortal ? insurer.claimsPortal.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const backContact = insurer.claimsEmail || backPortalHost;
  if (y < H - 84) {
    ctx.fillStyle = "#1B4D6E";
    ctx.font = `700 22px ${FONT_STACK}`;
    const lineParts = [`24/7 Phone: ${insurer.tollFree}`];
    if (backContact) lineParts.push(`${insurer.claimsEmail ? "Email" : "Portal"}: ${backContact}`);
    ctx.fillText(lineParts.join("  •  "), 44, H - 82);
  }

  // Footer strip
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = "#F59E0B";
  ctx.fillRect(0, H - 56, W, 2);
  ctx.fillStyle = "#92400E";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillText("NOT PROOF OF INSURANCE • BuyTravelInsurance.ca • (249) 444-0202 • support@buytravelinsurance.ca", 44, H - 20);

  return canvas;
}

/**
 * Draws the crisp 1170 x 2532 retina phone lockscreen onto a canvas
 * (used both as live 3D iPhone screen texture & downloadable PNG).
 */
export function drawLockscreenToCanvas(canvas, state, insurer) {
  const W = 1170;
  const H = 2532;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");

  // Top dark slate clock safe zone (reserves top 31% for iOS / Android lockscreen clock)
  const topGrad = ctx.createLinearGradient(0, 0, 0, 810);
  topGrad.addColorStop(0, "#090D16");
  topGrad.addColorStop(1, "#1E293B");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 810);

  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("PERSONAL EMERGENCY REFERENCE — NOT PROOF OF INSURANCE", W / 2, 748);
  ctx.textAlign = "left";

  // Lower alpine paper ground
  ctx.fillStyle = "#F4F2ED";
  ctx.fillRect(0, 810, W, H - 810);

  // Signal Crimson Emergency Header Bar
  ctx.fillStyle = "#B80D29";
  ctx.fillRect(0, 810, W, 148);

  drawRoundedRect(ctx, 56, 844, 80, 80, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  drawShieldEmblem(ctx, 64, 852, 64);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 38px ${FONT_STACK}`;
  ctx.fillText("IN CASE OF EMERGENCY", 158, 882);
  ctx.font = `600 26px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fillText("Personal Emergency Reference • Canada", 158, 922);

  drawRoundedRect(ctx, W - 266, 850, 210, 68, 34);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = "#C8102E";
  ctx.font = `800 34px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("DIAL 911", W - 161, 896);
  ctx.textAlign = "left";

  let y = 1004;
  const padX = 56;
  const cardW = W - padX * 2;

  function drawInfoBox(label, primaryText, secondaryText, opts = {}) {
    const isCrimson = Boolean(opts.crimson);
    const lines1 = wrapLines(ctx, primaryText || "Not provided", cardW - 64, opts.maxLines || 2);
    const lines2 = secondaryText ? wrapLines(ctx, secondaryText, cardW - 64, 2) : [];
    const boxH = 56 + lines1.length * 48 + (lines2.length ? 12 + lines2.length * 36 : 0) + 30;

    drawRoundedRect(ctx, padX, y, cardW, boxH, 24);
    ctx.fillStyle = isCrimson ? "#FEF2F2" : "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = isCrimson ? 3 : 2;
    ctx.strokeStyle = isCrimson ? "#FECACA" : "#CBD5E1";
    ctx.stroke();

    ctx.fillStyle = isCrimson ? "#9B0C23" : "#475569";
    ctx.font = `700 26px ${FONT_STACK}`;
    ctx.fillText(label, padX + 32, y + 48);

    ctx.fillStyle = isCrimson ? "#C8102E" : "#0F172A";
    ctx.font = `800 ${opts.big ? 44 : 38}px ${FONT_STACK}`;
    let ty = y + 98;
    for (const ln of lines1) {
      ctx.fillText(ln, padX + 32, ty);
      ty += 48;
    }

    if (lines2.length) {
      ctx.fillStyle = "#334155";
      ctx.font = `600 28px ${FONT_STACK}`;
      ty += 6;
      for (const ln of lines2) {
        ctx.fillText(ln, padX + 32, ty);
        ty += 36;
      }
    }
    y += boxH + 22;
  }

  drawInfoBox(
    CARD_COPY.en.parentLabel,
    state.parentName.trim() || "—",
    "",
    { big: true }
  );

  const contactLine = [state.contactName.trim(), state.contactPhone.trim()]
    .filter(Boolean)
    .join("  •  ");
  drawInfoBox(
    CARD_COPY.en.contactLabel,
    contactLine || "—",
    "",
    { maxLines: 2 }
  );

  drawInfoBox(
    CARD_COPY.en.addressLabel,
    state.canadaAddress.trim() || "—",
    "",
    { maxLines: 2 }
  );

  const lockPortalHost = insurer.claimsPortal ? insurer.claimsPortal.replace(/^https?:\/\//, "").replace(/\/$/, "") : "";
  const lockClaimsLine = insurer.claimsEmail
    ? `Claims Email: ${insurer.claimsEmail}`
    : lockPortalHost
      ? `Claims Portal: ${lockPortalHost}`
      : "";
  const policySummary = [
    insurer.name,
    state.policyNumber.trim() ? `Policy ${state.policyNumber.trim()}` : "",
    state.expiryDate ? `Valid ${formatExpiry(state.expiryDate)}` : "",
    lockClaimsLine,
  ]
    .filter(Boolean)
    .join("  •  ");
  drawInfoBox(
    `24/7 TRAVEL INSURANCE (${insurer.assistanceName})`,
    insurer.tollFree + (insurer.collect && insurer.collect !== insurer.tollFree ? `   |   Collect: ${insurer.collect}` : ""),
    policySummary,
    { crimson: true, maxLines: 2 }
  );

  const nativeLines = [];
  if (state.langMode === "en-pa" || state.langMode === "all") {
    nativeLines.push(CARD_COPY.pa.showNurse);
    nativeLines.push(CARD_COPY.pa.dial911);
  }
  if (state.langMode === "en-hi" || state.langMode === "all") {
    nativeLines.push(CARD_COPY.hi.showNurse);
    nativeLines.push(CARD_COPY.hi.dial911);
  }
  if (nativeLines.length === 0) {
    nativeLines.push(CARD_COPY.en.showNurse);
    nativeLines.push(CARD_COPY.en.emergencyBanner);
  }

  const remainingH = Math.max(170, H - 110 - y);
  const nativeBoxH = Math.min(remainingH, 68 + nativeLines.length * 46 + 24);
  drawRoundedRect(ctx, padX, y, cardW, nativeBoxH, 24);
  ctx.fillStyle = "#0F172A";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 30px ${FONT_STACK}`;
  let ny = y + 58;
  for (const nLine of nativeLines) {
    const wrapped = wrapLines(ctx, nLine, cardW - 64, 2);
    for (const wl of wrapped) {
      if (ny < y + nativeBoxH - 18) {
        ctx.fillText(wl, padX + 32, ny);
        ny += 44;
      }
    }
  }

  ctx.fillStyle = "#92400E";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("NOT PROOF OF INSURANCE • BuyTravelInsurance.ca • (249) 444-0202 • support@buytravelinsurance.ca", W / 2, H - 46);
  ctx.textAlign = "left";

  return canvas;
}

export async function renderLockscreenCanvas(state, insurer) {
  await ensureFontsLoaded();
  const canvas = document.createElement("canvas");
  return drawLockscreenToCanvas(canvas, state, insurer);
}

/**
 * Renders a 2-up CR80 printable wallet card PNG (Front + Back side by side)
 * by compositing the shared high-res Front & Back canvases.
 */
export async function renderWalletCardCanvas(state, insurer) {
  await ensureFontsLoaded();
  const frontCanvas = drawWalletFrontToCanvas(document.createElement("canvas"), state, insurer);
  const backCanvas = drawWalletBackToCanvas(document.createElement("canvas"), state, insurer);

  const cardW = 1012;
  const cardH = 638;
  const gap = 48;
  const pad = 54;
  const W = pad * 2 + cardW * 2 + gap;
  const H = pad * 2 + cardH + 64;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F8F9FA";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#92400E";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText("PERSONAL EMERGENCY REFERENCE ONLY (NOT PROOF OF INSURANCE). Cut, fold in half, and keep alongside your official insurer certificate.", pad, 36);

  const topY = 64;
  for (const [src, x] of [
    [frontCanvas, pad],
    [backCanvas, pad + cardW + gap],
  ]) {
    ctx.save();
    drawRoundedRect(ctx, x, topY, cardW, cardH, 28);
    ctx.clip();
    ctx.drawImage(src, x, topY, cardW, cardH);
    ctx.restore();
    drawRoundedRect(ctx, x, topY, cardW, cardH, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#94A3B8";
    ctx.stroke();
  }

  return canvas;
}

export function triggerCanvasDownload(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
