import { jsPDF } from 'jspdf';
import { hexToRgb, loadImageAsBase64, categoryPalettes } from './kdp-pdf';

/**
 * Amazon KDP Wrap-Around Cover
 * Specs: 17.700 x 11.250 inches @ 300 DPI = 5310 x 3375 px
 * Layout: BLEED(0.125") | BACK(8.5") | SPINE | FRONT(8.5") | BLEED(0.125")
 * Height: 11" trim + 0.125" top + 0.125" bottom = 11.25"
 */

const DPI = 300;
const TOTAL_W_IN = 17.700;
const TOTAL_H_IN = 11.250;
const BLEED_IN = 0.125;
const TRIM_W_IN = 8.5;

function spineWidthInches(pageCount) {
  // KDP formula: spine = pages * 0.002252" (60# white uncoated)
  return Math.max(pageCount * 0.002252, 0.0625);
}

function totalWidthInches() {
  return TOTAL_W_IN;
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Draw an image onto ctx cropped to fill destW x destH (center crop, no distortion).
 */
function drawCoverFit(ctx, img, destX, destY, destW, destH) {
  const srcRatio = img.naturalWidth / img.naturalHeight;
  const tgtRatio = destW / destH;
  let srcX = 0, srcY = 0, srcW = img.naturalWidth, srcH = img.naturalHeight;
  if (srcRatio > tgtRatio) {
    // wider than target — crop sides
    srcW = img.naturalHeight * tgtRatio;
    srcX = (img.naturalWidth - srcW) / 2;
  } else {
    // taller than target — crop top/bottom
    srcH = img.naturalWidth / tgtRatio;
    srcY = (img.naturalHeight - srcH) / 2;
  }
  ctx.drawImage(img, srcX, srcY, srcW, srcH, destX, destY, destW, destH);
}

/**
 * Build a 300 DPI canvas with exact KDP dimensions.
 * Returns { canvas, totalWin, totalHin }
 */
export async function buildKDPCoverCanvas(book, pageCount) {
  const spineIn = spineWidthInches(pageCount);
  const totalWin = TOTAL_W_IN;

  const canvasW = Math.round(TOTAL_W_IN * DPI);  // = 5310 px
  const canvasH = Math.round(TOTAL_H_IN * DPI);  // = 3375 px

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');

  const palette = categoryPalettes[book.categoria] || categoryPalettes.dinosauri;
  const [ra, ga, ba] = hexToRgb(palette.accent);

  // KDP layout (left→right): BLEED | BACK(8.5") | SPINE | FRONT(8.5") | BLEED
  // spine is centered: remaining width after 2 bleeds and 2 trim sides
  const bleedPx = Math.round(BLEED_IN * DPI);
  const trimWpx = Math.round(TRIM_W_IN * DPI);
  const spinePx = canvasW - 2 * bleedPx - 2 * trimWpx; // exact remaining pixels
  const backX = 0;                          // back cover starts at left edge (incl. bleed)
  const spineX = bleedPx + trimWpx;        // spine starts after bleed + back trim
  const frontX = spineX + spinePx;         // front cover starts after spine

  // ── FILL BACKGROUND (fallback) ──
  ctx.fillStyle = palette.bg ? palette.bg[0] : '#ffffff';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // ── BACK COVER (left side): x=0, w=bleed+trim ──
  const backWpx = bleedPx + trimWpx;
  if (book.copertina_retro_url) {
    try {
      const img = await loadImage(book.copertina_retro_url);
      drawCoverFit(ctx, img, 0, 0, backWpx, canvasH);
    } catch {
      ctx.fillStyle = palette.bg ? palette.bg[0] : '#e0e0ff';
      ctx.fillRect(0, 0, backWpx, canvasH);
    }
  } else {
    ctx.fillStyle = palette.bg ? palette.bg[0] : '#e0e0ff';
    ctx.fillRect(0, 0, backWpx, canvasH);
  }

  // ── FRONT COVER (right side): x=frontX, w=trim+bleed ──
  const frontWpx = trimWpx + bleedPx;
  if (book.copertina_fronte_url) {
    try {
      const img = await loadImage(book.copertina_fronte_url);
      drawCoverFit(ctx, img, frontX, 0, frontWpx, canvasH);
    } catch {
      ctx.fillStyle = palette.bg ? palette.bg[2] : '#ffe0f0';
      ctx.fillRect(frontX, 0, frontWpx, canvasH);
    }
  } else {
    ctx.fillStyle = palette.bg ? palette.bg[2] : '#ffe0f0';
    ctx.fillRect(frontX, 0, frontWpx, canvasH);
  }

  // ── SPINE OVERLAY: always on top, yellow ──
  ctx.fillStyle = '#FFE033';
  ctx.fillRect(spineX, 0, spinePx, canvasH);

  // ── SPINE TEXT overlay (always on top) ──
  if (spinePx >= 20) {
    const fs = Math.min(spinePx * 0.45, 48);
    ctx.save();
    ctx.translate(spineX + spinePx / 2, canvasH / 2);
    ctx.rotate(-Math.PI / 2);

    // Publisher: "Piccoli Artisti Edizioni" al centro del dorso
    const pubFs = Math.min(spinePx * 0.25, 24);
    ctx.font = `${pubFs}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = pubFs * 0.06;
    ctx.strokeText('Piccoli Artisti Edizioni', 0, 0);
    ctx.fillText('Piccoli Artisti Edizioni', 0, 0);

    ctx.restore();
  }

  // ── BLEED / CROP GUIDES ──
  ctx.strokeStyle = 'rgba(255,0,0,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, bleedPx); ctx.lineTo(canvasW, bleedPx); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, canvasH - bleedPx); ctx.lineTo(canvasW, canvasH - bleedPx); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bleedPx, 0); ctx.lineTo(bleedPx, canvasH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(canvasW - bleedPx, 0); ctx.lineTo(canvasW - bleedPx, canvasH); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,80,255,0.5)';
  ctx.beginPath(); ctx.moveTo(spineX, 0); ctx.lineTo(spineX, canvasH); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(frontX, 0); ctx.lineTo(frontX, canvasH); ctx.stroke();

  return { canvas, totalWin: TOTAL_W_IN, totalHin: TOTAL_H_IN, canvasW, canvasH };
}

/**
 * Download the KDP cover as a high-res PNG (300 DPI).
 */
export async function downloadKDPCoverPNG(book, pageCount) {
  const { canvas } = await buildKDPCoverCanvas(book, pageCount);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) { reject(new Error('Canvas export failed')); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safe = (book.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
      a.href = url;
      a.download = `${safe}_KDP_COVER_300DPI.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      resolve();
    }, 'image/png');
  });
}

/**
 * Generate KDP cover as PDF (for backward compat).
 */
export async function generateKDPCoverPDF(book, pages) {
  const pageCount = book.numero_pagine || (pages ? pages.length : 50);
  const { canvas, totalWin, totalHin } = await buildKDPCoverCanvas(book, pageCount);

  // PDF uses points (1pt = 1/72 inch)
  const totalWpt = totalWin * 72;
  const totalHpt = totalHin * 72;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: [totalHpt, totalWpt],
    putOnlyUsedFonts: true,
    compress: true,
  });

  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  doc.addImage(dataUrl, 'JPEG', 0, 0, pw, ph, undefined, 'FAST');

  return doc;
}