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

function drawShieldEmblem(ctx, x, y, size) {
  const s = size / 512;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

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
      if (lines.length >= maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function getEffectiveCardLang(state) {
  return state.cardLang || state.langMode || "en";
}

function getEffectiveInsurerPhone(state, insurer) {
  const custom = String(state.customEmergencyPhone || "").trim();
  if (insurer && insurer.emergencyPhone) return insurer.emergencyPhone;
  if (custom) return custom;
  return "Check certificate";
}

function getEffectiveCollect(insurer) {
  if (!insurer) return "";
  if (insurer.collectPhone && insurer.collectPhone !== insurer.emergencyPhone) return insurer.collectPhone;
  return "";
}

function getEffectiveClaimsLine(insurer) {
  if (!insurer) return "";
  if (insurer.claimsEmail) return `Claims Email: ${insurer.claimsEmail}`;
  if (insurer.assistanceEmail) return `Assistance Email: ${insurer.assistanceEmail}`;
  if (insurer.claimsSubmissionUrl) {
    const host = insurer.claimsSubmissionUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `Claims: ${host}`;
  }
  return "";
}

export function formatExpiry(iso) {
  if (!iso) return "Check certificate";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

export async function ensureFontsLoaded(timeoutMs = 3000) {
  if (typeof document !== "undefined" && document.fonts) {
    const targets = [
      '400 24px "Hanken Grotesk"',
      '700 24px "Hanken Grotesk"',
      '600 24px "Noto Sans Gurmukhi"',
      '600 24px "Noto Sans Devanagari"',
    ];
    try {
      await Promise.race([
        Promise.allSettled(targets.map((f) => document.fonts.load(f))).then(() => document.fonts.ready),
        new Promise((resolve) => setTimeout(resolve, timeoutMs)),
      ]);
    } catch {
      // Fall back to already loaded system fonts cleanly
    }
  }
}

/**
 * CR80 Wallet Front (1200 x 756) — used in fast 2D preview, lazy 3D texture, and PNG export.
 */
export function drawWalletFrontToCanvas(canvas, state, insurer) {
  const W = 1200;
  const H = 756;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  const large = Boolean(state.largeText);
  const scale = large ? 1.12 : 1.0;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#FFFFFF");
  bg.addColorStop(1, "#F4F2ED");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "rgba(24, 31, 41, 0.035)";
  ctx.lineWidth = 1;
  for (let gx = 40; gx < W; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 134);
    ctx.lineTo(gx, H - 204);
    ctx.stroke();
  }

  const headGrad = ctx.createLinearGradient(0, 0, W, 134);
  headGrad.addColorStop(0, "#B80D29");
  headGrad.addColorStop(1, "#9E0B23");
  ctx.fillStyle = headGrad;
  ctx.fillRect(0, 0, W, 134);

  drawRoundedRect(ctx, 44, 31, 72, 72, 16);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  drawShieldEmblem(ctx, 51, 38, 58);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 33px ${FONT_STACK}`;
  ctx.fillText("IN CASE OF EMERGENCY • CANADA", 136, 65);
  ctx.font = `600 21px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.fillText("Personal Emergency Reference • NOT Proof of Insurance", 136, 101);

  drawRoundedRect(ctx, W - 252, 34, 208, 66, 33);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = "#B80D29";
  ctx.font = `800 32px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("DIAL 911", W - 148, 79);
  ctx.textAlign = "left";

  // Visiting parent name
  ctx.fillStyle = "#424E5E";
  ctx.font = `700 21px ${FONT_STACK}`;
  ctx.fillText("VISITING PARENT", 44, 178);
  const parentName = state.parentName.trim();
  ctx.fillStyle = parentName ? "#181F29" : "#94A3B8";
  ctx.font = `800 ${Math.round(44 * scale)}px ${FONT_STACK}`;
  const parentLines = wrapLines(ctx, parentName || "Enter parent name", W - 88, 1);
  ctx.fillText(parentLines[0] || "—", 44, 232);

  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(44, 258, W - 88, 2);

  // Family contact + Policy #
  ctx.fillStyle = "#424E5E";
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText("CANADIAN FAMILY CONTACT", 44, 296);
  const contactRaw = [state.contactName.trim(), state.contactPhone.trim()].filter(Boolean).join(" • ");
  ctx.fillStyle = contactRaw ? "#181F29" : "#94A3B8";
  ctx.font = `700 ${Math.round(29 * scale)}px ${FONT_STACK}`;
  const contactLines = wrapLines(ctx, contactRaw || "Enter Canadian family phone", 640, 2);
  contactLines.forEach((ln, i) => ctx.fillText(ln, 44, 338 + i * Math.round(38 * scale)));

  ctx.fillStyle = "#424E5E";
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText("POLICY # & EXPIRY", 726, 296);
  const policyRaw = state.policyNumber.trim();
  ctx.fillStyle = policyRaw ? "#181F29" : "#94A3B8";
  ctx.font = `700 ${Math.round(28 * scale)}px ${FONT_STACK}`;
  ctx.fillText(policyRaw || "See certificate", 726, 338);
  ctx.fillStyle = "#424E5E";
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillText(state.expiryDate ? `Valid until ${formatExpiry(state.expiryDate)}` : "Valid until —", 726, 378);

  // Address
  ctx.fillStyle = "#424E5E";
  ctx.font = `700 20px ${FONT_STACK}`;
  ctx.fillText("STAYING AT (CANADA ADDRESS)", 44, 434);
  const addrRaw = state.canadaAddress.trim();
  ctx.fillStyle = addrRaw ? "#181F29" : "#94A3B8";
  ctx.font = `700 ${Math.round(26 * scale)}px ${FONT_STACK}`;
  const addrLines = wrapLines(ctx, addrRaw || "—", W - 88, 1);
  ctx.fillText(addrLines[0] || "—", 44, 474);

  const claimsLine = getEffectiveClaimsLine(insurer);
  if (claimsLine) {
    ctx.fillStyle = "#1B4D6E";
    ctx.font = `600 20px ${FONT_STACK}`;
    const cLines = wrapLines(ctx, claimsLine, W - 88, 1);
    ctx.fillText(cLines[0] || "", 44, 520);
  }

  // Anti-fake-card banner
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(0, H - 202, W, 46);
  ctx.fillStyle = "#D97706";
  ctx.fillRect(0, H - 202, W, 2);
  ctx.fillStyle = "#78350F";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("PERSONAL REFERENCE ONLY — NOT PROOF OF INSURANCE. CARRY OFFICIAL CERTIFICATE.", W / 2, H - 172);
  ctx.textAlign = "left";

  // Bottom 24/7 insurer strip
  ctx.fillStyle = "#FEF2F2";
  ctx.fillRect(0, H - 156, W, 156);
  ctx.fillStyle = "#FECACA";
  ctx.fillRect(0, H - 156, W, 3);

  const insName = insurer ? insurer.name : "Select insurer first";
  const emPhone = getEffectiveInsurerPhone(state, insurer);
  const collect = getEffectiveCollect(insurer);

  ctx.fillStyle = "#9B0C23";
  ctx.font = `700 22px ${FONT_STACK}`;
  ctx.fillText(`24/7 TRAVEL MEDICAL ASSISTANCE — ${insName}`, 44, H - 108);

  ctx.fillStyle = "#B80D29";
  ctx.font = `800 ${Math.round(42 * scale)}px ${FONT_STACK}`;
  ctx.fillText(emPhone, 44, H - 46);

  if (collect) {
    ctx.fillStyle = "#424E5E";
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.textAlign = "right";
    ctx.fillText("COLLECT WORLDWIDE", W - 44, H - 106);
    ctx.fillStyle = "#181F29";
    ctx.font = `800 30px ${FONT_STACK}`;
    ctx.fillText(collect, W - 44, H - 52);
    ctx.textAlign = "left";
  }

  return canvas;
}

/**
 * CR80 Wallet Back (1200 x 756) — generous line-height prevents Gurmukhi/Devanagari clipping.
 */
export function drawWalletBackToCanvas(canvas, state, insurer) {
  const W = 1200;
  const H = 756;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  const cardLang = getEffectiveCardLang(state);
  const large = Boolean(state.largeText);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#181F29";
  ctx.fillRect(0, 0, W, 108);
  ctx.fillStyle = "#B80D29";
  ctx.fillRect(0, 108, W, 6);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 31px ${FONT_STACK}`;
  ctx.fillText("EMERGENCY STEPS • PARENT GUIDE", 44, 68);
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.textAlign = "right";
  ctx.fillText("BuyTravelInsurance.ca", W - 44, 68);
  ctx.textAlign = "left";

  let y = 140;

  if (cardLang === "en-pa" || cardLang === "en-hi") {
    const loc = cardLang === "en-pa" ? CARD_COPY.pa : CARD_COPY.hi;
    const fHead = large ? 32 : 28;
    const fBody = large ? 27 : 24;
    const lineH = Math.round(fBody * 1.56);

    const headLines = wrapLines(ctx, loc.showNurse, W - 140, 2);
    const dialLines = wrapLines(ctx, loc.dial911, W - 140, 2);
    const callLines = wrapLines(ctx, loc.callInsurer, W - 140, 2);
    const boxH = 34 + headLines.length * Math.round(fHead * 1.52) + dialLines.length * lineH + callLines.length * lineH + 26;

    drawRoundedRect(ctx, 40, y, W - 80, boxH, 18);
    ctx.fillStyle = "#FEF2F2";
    ctx.fill();
    ctx.fillStyle = "#B80D29";
    ctx.fillRect(40, y, 10, boxH);

    let ty = y + 48;
    ctx.fillStyle = "#181F29";
    ctx.font = `700 ${fHead}px ${FONT_STACK}`;
    for (const ln of headLines) {
      ctx.fillText(ln, 70, ty);
      ty += Math.round(fHead * 1.52);
    }

    ctx.fillStyle = "#9B0C23";
    ctx.font = `600 ${fBody}px ${FONT_STACK}`;
    for (const ln of dialLines) {
      ctx.fillText(ln, 70, ty);
      ty += lineH;
    }

    ctx.fillStyle = "#334155";
    for (const ln of callLines) {
      ctx.fillText(ln, 70, ty);
      ty += lineH;
    }

    y += boxH + 26;
  }

  const enFont = large ? 27 : 24;
  const enLineH = Math.round(enFont * 1.48);
  ctx.fillStyle = "#181F29";
  ctx.font = `700 ${enFont}px ${FONT_STACK}`;
  for (const step of CARD_COPY.en.steps) {
    const lines = wrapLines(ctx, step, W - 88, 2);
    for (const ln of lines) {
      if (y < H - 122) {
        ctx.fillText(ln, 44, y + 20);
        y += enLineH;
      }
    }
    y += 10;
  }

  const emPhone = getEffectiveInsurerPhone(state, insurer);
  const claimsLine = getEffectiveClaimsLine(insurer);
  ctx.fillStyle = "#1B4D6E";
  ctx.font = `700 21px ${FONT_STACK}`;
  const bottomParts = [`24/7 Phone: ${emPhone}`];
  if (claimsLine) bottomParts.push(claimsLine);
  const bottomText = wrapLines(ctx, bottomParts.join("  •  "), W - 88, 1)[0] || "";
  ctx.fillText(bottomText, 44, H - 82);

  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(0, H - 56, W, 56);
  ctx.fillStyle = "#D97706";
  ctx.fillRect(0, H - 56, W, 2);
  ctx.fillStyle = "#78350F";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.fillText("NOT PROOF OF INSURANCE • BuyTravelInsurance.ca • (249) 444-0202 • support@buytravelinsurance.ca", 44, H - 20);

  return canvas;
}

/**
 * Retina Phone Lockscreen (1170 x 2532) with safe top clock area, privacy toggles,
 * larger-text accessibility mode, and proper Gurmukhi/Devanagari vertical clearance.
 */
export function drawLockscreenToCanvas(canvas, state, insurer) {
  const W = 1170;
  const H = 2532;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  const cardLang = getEffectiveCardLang(state);
  const large = Boolean(state.largeText);
  const scale = large ? 1.12 : 1.0;

  const topGrad = ctx.createLinearGradient(0, 0, 0, 790);
  topGrad.addColorStop(0, "#090D16");
  topGrad.addColorStop(1, "#1B3448");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 790);

  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = `600 22px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("PERSONAL EMERGENCY REFERENCE — NOT PROOF OF INSURANCE", W / 2, 738);
  ctx.textAlign = "left";

  ctx.fillStyle = "#F4F2ED";
  ctx.fillRect(0, 790, W, H - 790);

  ctx.fillStyle = "#B80D29";
  ctx.fillRect(0, 790, W, 148);

  drawRoundedRect(ctx, 56, 824, 80, 80, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  drawShieldEmblem(ctx, 64, 832, 64);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 38px ${FONT_STACK}`;
  ctx.fillText("IN CASE OF EMERGENCY", 158, 862);
  ctx.font = `600 25px ${FONT_STACK}`;
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.fillText("Personal Emergency Reference • Canada", 158, 902);

  drawRoundedRect(ctx, W - 266, 830, 210, 68, 34);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.fillStyle = "#B80D29";
  ctx.font = `800 34px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("DIAL 911", W - 161, 876);
  ctx.textAlign = "left";

  let y = 980;
  const padX = 56;
  const cardW = W - padX * 2;

  function drawInfoBox(label, primaryText, secondaryText, opts = {}) {
    const isCrimson = Boolean(opts.crimson);
    const pSize = Math.round((opts.big ? 44 : 38) * scale);
    const pLineH = Math.round(pSize * 1.28);
    const sSize = Math.round(28 * scale);
    const sLineH = Math.round(sSize * 1.38);

    ctx.font = `800 ${pSize}px ${FONT_STACK}`;
    const lines1 = wrapLines(ctx, primaryText || "Not provided", cardW - 64, opts.maxLines || 2);
    ctx.font = `600 ${sSize}px ${FONT_STACK}`;
    const lines2 = secondaryText ? wrapLines(ctx, secondaryText, cardW - 64, 2) : [];

    const boxH = 60 + lines1.length * pLineH + (lines2.length ? 12 + lines2.length * sLineH : 0) + 28;
    drawRoundedRect(ctx, padX, y, cardW, boxH, 24);
    ctx.fillStyle = isCrimson ? "#FEF2F2" : "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = isCrimson ? 3 : 2;
    ctx.strokeStyle = isCrimson ? "#FECACA" : "#CBD5E1";
    ctx.stroke();

    ctx.fillStyle = isCrimson ? "#9B0C23" : "#424E5E";
    ctx.font = `700 24px ${FONT_STACK}`;
    ctx.fillText(label, padX + 32, y + 46);

    ctx.fillStyle = isCrimson ? "#B80D29" : "#181F29";
    ctx.font = `800 ${pSize}px ${FONT_STACK}`;
    let ty = y + 54 + pSize;
    for (const ln of lines1) {
      ctx.fillText(ln, padX + 32, ty);
      ty += pLineH;
    }

    if (lines2.length) {
      ctx.fillStyle = "#334155";
      ctx.font = `600 ${sSize}px ${FONT_STACK}`;
      ty += 6;
      for (const ln of lines2) {
        ctx.fillText(ln, padX + 32, ty);
        ty += sLineH;
      }
    }
    y += boxH + 22;
  }

  drawInfoBox(CARD_COPY.en.parentLabel, state.parentName.trim() || "—", "", { big: true, maxLines: 1 });

  const contactLine = [state.contactName.trim(), state.contactPhone.trim()].filter(Boolean).join(" • ");
  drawInfoBox(CARD_COPY.en.contactLabel, contactLine || "—", "", { maxLines: 2 });

  if (!state.hideAddressOnLockscreen && state.canadaAddress.trim()) {
    drawInfoBox(CARD_COPY.en.addressLabel, state.canadaAddress.trim(), "", { maxLines: 2 });
  }

  const insName = insurer ? insurer.name : "Select insurer first";
  const emPhone = getEffectiveInsurerPhone(state, insurer);
  const collect = getEffectiveCollect(insurer);
  const claimsLine = getEffectiveClaimsLine(insurer);

  const policySummary = [
    insName,
    !state.hidePolicyOnLockscreen && state.policyNumber.trim() ? `Policy ${state.policyNumber.trim()}` : "",
    state.expiryDate ? `Valid ${formatExpiry(state.expiryDate)}` : "",
    claimsLine,
  ]
    .filter(Boolean)
    .join(" • ");

  drawInfoBox(
    `24/7 TRAVEL INSURANCE (${insurer ? insurer.assistanceProvider : "Policy certificate"})`,
    emPhone + (collect ? ` | Collect: ${collect}` : ""),
    policySummary,
    { crimson: true, maxLines: 2 }
  );

  const nativeLines = [];
  if (cardLang === "en-pa") {
    nativeLines.push(CARD_COPY.pa.showNurse, CARD_COPY.pa.dial911, CARD_COPY.pa.callInsurer);
  } else if (cardLang === "en-hi") {
    nativeLines.push(CARD_COPY.hi.showNurse, CARD_COPY.hi.dial911, CARD_COPY.hi.callInsurer);
  } else {
    nativeLines.push(CARD_COPY.en.showNurse, CARD_COPY.en.emergencyBanner);
  }

  const nFont = Math.round(31 * scale);
  const nLineH = Math.round(nFont * 1.56);
  ctx.font = `600 ${nFont}px ${FONT_STACK}`;
  const wrappedNative = nativeLines.flatMap((ln) => wrapLines(ctx, ln, cardW - 64, 2));
  const maxAvail = Math.max(180, H - 104 - y);
  const nativeBoxH = Math.min(maxAvail, 56 + wrappedNative.length * nLineH + 28);

  drawRoundedRect(ctx, padX, y, cardW, nativeBoxH, 24);
  ctx.fillStyle = "#181F29";
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = `600 ${nFont}px ${FONT_STACK}`;
  let ny = y + 40 + nFont;
  for (const wl of wrappedNative) {
    if (ny < y + nativeBoxH - 18) {
      ctx.fillText(wl, padX + 32, ny);
      ny += nLineH;
    }
  }

  ctx.fillStyle = "#78350F";
  ctx.font = `700 18px ${FONT_STACK}`;
  ctx.textAlign = "center";
  ctx.fillText("NOT PROOF OF INSURANCE • BuyTravelInsurance.ca • (249) 444-0202", W / 2, H - 44);
  ctx.textAlign = "left";

  return canvas;
}

export async function renderLockscreenCanvas(state, insurer) {
  await ensureFontsLoaded();
  const canvas = document.createElement("canvas");
  return drawLockscreenToCanvas(canvas, state, insurer);
}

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

  ctx.fillStyle = "#F4F2ED";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#78350F";
  ctx.font = `700 21px ${FONT_STACK}`;
  ctx.fillText("PERSONAL EMERGENCY REFERENCE ONLY (NOT PROOF OF INSURANCE). Cut, fold, and keep beside your official certificate.", pad, 38);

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
