import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

// ── Constants ────────────────────────────────────────────────────────────────
const TARGET_W_IN = 17.700;
const TARGET_H_IN = 11.250;
const DPI = 300;
const PT_PER_IN = 72;

const TARGET_W_PX = Math.round(TARGET_W_IN * DPI); // 5310
const TARGET_H_PX = Math.round(TARGET_H_IN * DPI); // 3375
const SPINE_W_IN  = 0.450;
const SPINE_PX    = Math.round(SPINE_W_IN * DPI);  // 135
const HALF_W_PX   = Math.round((TARGET_W_PX - SPINE_PX) / 2); // 2587

const SPINE_X_IN  = HALF_W_PX / DPI;               // left edge of spine in inches
const SPINE_W_IN2 = SPINE_PX / DPI;                // spine width in inches

const BG_THRESHOLD = 240;

// ── Helpers ──────────────────────────────────────────────────────────────────

function isBg(r, g, b) {
  return r >= BG_THRESHOLD && g >= BG_THRESHOLD && b >= BG_THRESHOLD;
}

function detectCropEdges(data, w, h) {
  let top = 0, bottom = h - 1, left = 0, right = w - 1;
  outerT: for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!isBg(data[i], data[i+1], data[i+2])) { top = y; break outerT; }
    }
  outerB: for (let y = h - 1; y >= 0; y--)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!isBg(data[i], data[i+1], data[i+2])) { bottom = y; break outerB; }
    }
  outerL: for (let x = 0; x < w; x++)
    for (let y = top; y <= bottom; y++) {
      const i = (y * w + x) * 4;
      if (!isBg(data[i], data[i+1], data[i+2])) { left = x; break outerL; }
    }
  outerR: for (let x = w - 1; x >= 0; x--)
    for (let y = top; y <= bottom; y++) {
      const i = (y * w + x) * 4;
      if (!isBg(data[i], data[i+1], data[i+2])) { right = x; break outerR; }
    }
  return { top, bottom, left, right };
}

function extractRegion(src, srcW, x0, y0, rW, rH) {
  const out = new Uint8ClampedArray(rW * rH * 4);
  for (let y = 0; y < rH; y++) {
    const srcRow = ((y0 + y) * srcW + x0) * 4;
    out.set(src.subarray(srcRow, srcRow + rW * 4), y * rW * 4);
  }
  return out;
}

function scaleImage(src, srcW, srcH, dstW, dstH) {
  const out = new Uint8ClampedArray(dstW * dstH * 4);
  const xr = srcW / dstW, yr = srcH / dstH;
  for (let y = 0; y < dstH; y++) {
    const sy = y * yr;
    const y0 = Math.min(Math.floor(sy), srcH - 2), y1 = y0 + 1, fy = sy - y0;
    for (let x = 0; x < dstW; x++) {
      const sx = x * xr;
      const x0 = Math.min(Math.floor(sx), srcW - 2), x1 = x0 + 1, fx = sx - x0;
      const di = (y * dstW + x) * 4;
      for (let c = 0; c < 3; c++) {
        const tl = src[(y0*srcW+x0)*4+c], tr = src[(y0*srcW+x1)*4+c];
        const bl = src[(y1*srcW+x0)*4+c], br = src[(y1*srcW+x1)*4+c];
        out[di+c] = Math.round(tl*(1-fx)*(1-fy)+tr*fx*(1-fy)+bl*(1-fx)*fy+br*fx*fy);
      }
      out[di+3] = 255;
    }
  }
  return out;
}

function scaleFill(src, srcW, srcH, targetW, targetH) {
  const scale = targetH / srcH;
  const scaledW = Math.round(srcW * scale);
  const scaled = scaleImage(src, srcW, srcH, scaledW, targetH);
  const out = new Uint8ClampedArray(targetW * targetH * 4);
  if (scaledW >= targetW) {
    const ox = Math.floor((scaledW - targetW) / 2);
    for (let y = 0; y < targetH; y++)
      out.set(scaled.subarray((y*scaledW+ox)*4, (y*scaledW+ox)*4+targetW*4), y*targetW*4);
  } else {
    const ox = Math.floor((targetW - scaledW) / 2);
    for (let y = 0; y < targetH; y++)
      for (let x = 0; x < targetW; x++) {
        let sx = x < ox ? ox-1-x : x >= ox+scaledW ? scaledW-1-(x-ox-scaledW+1) : x-ox;
        sx = Math.max(0, Math.min(scaledW-1, sx));
        const si = (y*scaledW+sx)*4, di = (y*targetW+x)*4;
        out[di]=scaled[si]; out[di+1]=scaled[si+1]; out[di+2]=scaled[si+2]; out[di+3]=255;
      }
  }
  return out;
}

// Build spine by blending edge columns of back and front
function buildSpine(backData, frontData) {
  const out = new Uint8ClampedArray(SPINE_PX * TARGET_H_PX * 4);
  for (let y = 0; y < TARGET_H_PX; y++) {
    const bBase = (y * HALF_W_PX + HALF_W_PX - 1) * 4;
    const fBase = y * HALF_W_PX * 4;
    for (let x = 0; x < SPINE_PX; x++) {
      const t = SPINE_PX > 1 ? x / (SPINE_PX - 1) : 0;
      const di = (y * SPINE_PX + x) * 4;
      out[di]   = Math.round(backData[bBase]   * (1-t) + frontData[fBase]   * t);
      out[di+1] = Math.round(backData[bBase+1] * (1-t) + frontData[fBase+1] * t);
      out[di+2] = Math.round(backData[bBase+2] * (1-t) + frontData[fBase+2] * t);
      out[di+3] = 255;
    }
  }
  return out;
}

// RGBA flat array → PNG buffer via pure-JS (uses Jimp)
async function rgbaToJpegBase64(rgba, w, h, Jimp) {
  const img = new Jimp({ data: Buffer.from(rgba), width: w, height: h });
  const buf = await img.getBuffer('image/jpeg', { quality: 95 });
  return buf.toString('base64');
}

function toBase64(buf) {
  const u8 = new Uint8Array(buf instanceof ArrayBuffer ? buf : buf.buffer);
  let str = '';
  for (let i = 0; i < u8.length; i += 8192)
    str += String.fromCharCode(...u8.subarray(i, i + 8192));
  return btoa(str);
}

// ── Main handler ─────────────────────────────────────────────────────────────
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { file_url } = await req.json();
    if (!file_url) return Response.json({ error: 'file_url required' }, { status: 400 });

    // ── 1. Fetch PDF ──────────────────────────────────────────────────────────
    const pdfResp = await fetch(file_url);
    if (!pdfResp.ok) return Response.json({ error: 'Failed to fetch PDF' }, { status: 400 });
    const pdfBuffer = await pdfResp.arrayBuffer();

    // ── 2. Rasterize PDF via pdfjs + Jimp (pure JS, no native binaries) ───────
    const { Jimp } = await import('npm:jimp@1.6.0');
    const pdfjsLib = await import('npm:pdfjs-dist@4.9.155/legacy/build/pdf.mjs');

    const pdfDoc = await pdfjsLib.getDocument({
      data: new Uint8Array(pdfBuffer),
      isEvalSupported: false,
      disableFontFace: true,
      useWorkerFetch: false,
      isOffscreenCanvasSupported: false,
    }).promise;

    const page = await pdfDoc.getPage(1);
    const scale = DPI / 72;
    const viewport = page.getViewport({ scale });
    const srcW = Math.round(viewport.width);
    const srcH = Math.round(viewport.height);

    // Minimal DOMMatrix polyfill for pdfjs
    class FakeDOMMatrix {
      constructor(init) {
        this.a=1;this.b=0;this.c=0;this.d=1;this.e=0;this.f=0;
        this.m11=1;this.m12=0;this.m13=0;this.m14=0;
        this.m21=0;this.m22=1;this.m23=0;this.m24=0;
        this.m31=0;this.m32=0;this.m33=1;this.m34=0;
        this.m41=0;this.m42=0;this.m43=0;this.m44=1;
        this.is2D=true; this.isIdentity=true;
      }
      multiply(m) { return new FakeDOMMatrix(); }
      translate(tx,ty,tz) { const m=new FakeDOMMatrix(); m.e=tx; m.f=ty; return m; }
      scale(sx,sy) { const m=new FakeDOMMatrix(); m.a=sx; m.d=sy||sx; return m; }
      rotate(deg) { return new FakeDOMMatrix(); }
      inverse() { return new FakeDOMMatrix(); }
      transformPoint(p) { return p || {x:0,y:0}; }
    }
    if (typeof globalThis.DOMMatrix === 'undefined') {
      globalThis.DOMMatrix = FakeDOMMatrix;
    }

    // Create an ImageData-compatible object for pdfjs to render into
    const rawData = new Uint8ClampedArray(srcW * srcH * 4).fill(255);
    const _transform = new FakeDOMMatrix();
    const _stack = [];
    const fakeCtx = {
      get canvas() { return { width: srcW, height: srcH }; },
      createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
      getImageData(x, y, w, h) { return { data: rawData, width: srcW, height: srcH }; },
      putImageData(id, x, y) {
        const sa = id.data, sw = id.width, sh = id.height;
        for (let r = 0; r < sh; r++) {
          const s = r*sw*4, d = ((y+r)*srcW+x)*4;
          if (d+sw*4 <= rawData.length) rawData.set(sa.subarray(s, s+sw*4), d);
        }
      },
      save() { _stack.push({...this._s}); },
      restore() { if(_stack.length) this._s = _stack.pop(); },
      _s: {},
      scale() {}, rotate() {}, translate() {}, transform() {},
      setTransform() {}, resetTransform() {},
      getTransform() { return _transform; },
      beginPath() {}, closePath() {}, stroke() {}, fill() {}, clip() {},
      moveTo() {}, lineTo() {}, bezierCurveTo() {}, quadraticCurveTo() {},
      rect() {}, arc() {}, arcTo() {}, ellipse() {},
      fillRect() {}, clearRect() {}, strokeRect() {},
      fillText() {}, strokeText() {},
      measureText() { return { width: 0, actualBoundingBoxAscent:0, actualBoundingBoxDescent:0 }; },
      drawImage() {},
      createPattern() { return null; },
      createLinearGradient() { return { addColorStop() {} }; },
      createRadialGradient() { return { addColorStop() {} }; },
      createConicGradient() { return { addColorStop() {} }; },
      setLineDash() {}, getLineDash() { return []; },
      isPointInPath() { return false; },
      isPointInStroke() { return false; },
      set globalAlpha(_) {}, get globalAlpha() { return 1; },
      set globalCompositeOperation(_) {}, get globalCompositeOperation() { return 'source-over'; },
      set strokeStyle(_) {}, get strokeStyle() { return '#000'; },
      set fillStyle(_) {}, get fillStyle() { return '#000'; },
      set lineWidth(_) {}, get lineWidth() { return 1; },
      set lineCap(_) {}, get lineCap() { return 'butt'; },
      set lineJoin(_) {}, get lineJoin() { return 'miter'; },
      set miterLimit(_) {}, get miterLimit() { return 10; },
      set font(_) {}, get font() { return '10px sans-serif'; },
      set textAlign(_) {}, get textAlign() { return 'start'; },
      set textBaseline(_) {}, get textBaseline() { return 'alphabetic'; },
      set direction(_) {}, get direction() { return 'ltr'; },
      set shadowColor(_) {}, get shadowColor() { return 'transparent'; },
      set shadowBlur(_) {}, get shadowBlur() { return 0; },
      set shadowOffsetX(_) {}, get shadowOffsetX() { return 0; },
      set shadowOffsetY(_) {}, get shadowOffsetY() { return 0; },
      set imageSmoothingEnabled(_) {}, get imageSmoothingEnabled() { return true; },
      set imageSmoothingQuality(_) {}, get imageSmoothingQuality() { return 'low'; },
      set lineDashOffset(_) {}, get lineDashOffset() { return 0; },
      set filter(_) {}, get filter() { return 'none'; },
    };

    await page.render({ canvasContext: fakeCtx, viewport }).promise;

    // ── 3. Crop white borders ─────────────────────────────────────────────────
    const { top, bottom, left, right } = detectCropEdges(rawData, srcW, srcH);
    const cropW = right - left + 1, cropH = bottom - top + 1;
    const cropped = extractRegion(rawData, srcW, left, top, cropW, cropH);

    // ── 4. Split back / front ─────────────────────────────────────────────────
    const splitX = Math.floor(cropW / 2);
    const backSrc  = extractRegion(cropped, cropW, 0,      0, splitX,         cropH);
    const frontSrc = extractRegion(cropped, cropW, splitX, 0, cropW - splitX, cropH);

    // ── 5. Scale each half ────────────────────────────────────────────────────
    const scaledBack  = scaleFill(backSrc,  splitX,         cropH, HALF_W_PX, TARGET_H_PX);
    const scaledFront = scaleFill(frontSrc, cropW - splitX, cropH, HALF_W_PX, TARGET_H_PX);

    // ── 6. Build spine ────────────────────────────────────────────────────────
    const spineData = buildSpine(scaledBack, scaledFront);

    // ── 7. Compose final RGBA: [back | spine | front] ─────────────────────────
    const finalRGBA = new Uint8ClampedArray(TARGET_W_PX * TARGET_H_PX * 4);
    for (let y = 0; y < TARGET_H_PX; y++) {
      finalRGBA.set(scaledBack.subarray(y*HALF_W_PX*4, (y+1)*HALF_W_PX*4), y*TARGET_W_PX*4);
      finalRGBA.set(spineData.subarray(y*SPINE_PX*4, (y+1)*SPINE_PX*4), y*TARGET_W_PX*4+HALF_W_PX*4);
      finalRGBA.set(scaledFront.subarray(y*HALF_W_PX*4, (y+1)*HALF_W_PX*4), y*TARGET_W_PX*4+(HALF_W_PX+SPINE_PX)*4);
    }

    // ── 8. Convert composite image to JPEG via Jimp ───────────────────────────
    const finalJimp = new Jimp({ data: Buffer.from(finalRGBA), width: TARGET_W_PX, height: TARGET_H_PX });
    const finalJpegBuf = await finalJimp.getBuffer('image/jpeg', { quality: 95 });
    const finalJpegB64 = toBase64(finalJpegBuf);

    // ── 9. Build PDF with jsPDF, add image, then draw spine text/logo ─────────
    const { jsPDF } = await import('npm:jspdf@4.0.0');
    const pdfWpt = TARGET_W_IN * PT_PER_IN; // 1274.4 pt
    const pdfHpt = TARGET_H_IN * PT_PER_IN; //  810.0 pt

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'pt',
      format: [pdfHpt, pdfWpt],
      putOnlyUsedFonts: true,
      compress: true,
    });

    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();

    // Add the composite cover image
    doc.addImage(`data:image/jpeg;base64,${finalJpegB64}`, 'JPEG', 0, 0, pw, ph, undefined, 'FAST');

    // ── 10. Draw spine overlay in PDF ─────────────────────────────────────────
    // Spine position in pt
    const spineXpt  = SPINE_X_IN  * PT_PER_IN;
    const spineWpt  = SPINE_W_IN2 * PT_PER_IN;
    const spineMidX = spineXpt + spineWpt / 2;
    const spineMidY = ph / 2;

    // Semi-transparent dark overlay on spine
    doc.saveGraphicsState();
    doc.setFillColor(0, 0, 0);
    doc.setGState(new doc.GState({ opacity: 0.40 }));
    doc.rect(spineXpt, 0, spineWpt, ph, 'F');
    doc.restoreGraphicsState();

    // Load logo as base64
    const logoResp = await fetch('https://media.base44.com/images/public/69bec59474430607babfff7d/4d26db7b9_logo.png');
    const logoBuf  = await logoResp.arrayBuffer();
    const logoB64  = toBase64(logoBuf);

    // Logo dimensions in pt — fit within spine width with padding
    const logoPt    = spineWpt * 0.85;
    const textFontPt = spineWpt * 0.45;
    const gapPt     = spineWpt * 0.15;
    const textRunPt = ph * 0.52; // approximate text length in pt

    // Total block length along spine
    const blockLen  = logoPt + gapPt + textRunPt;
    const blockStart = spineMidY - blockLen / 2;

    // Draw logo (centered on spine, rotated — jsPDF doesn't rotate images natively,
    // so we place it square on the spine center-top of the block)
    doc.addImage(
      `data:image/png;base64,${logoB64}`,
      'PNG',
      spineMidX - logoPt / 2,
      blockStart,
      logoPt,
      logoPt
    );

    // Draw text rotated -90° along spine
    doc.saveGraphicsState();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(textFontPt);
    doc.setTextColor(255, 255, 255);

    // jsPDF text rotation: angle in degrees counter-clockwise
    // Position: after logo + gap, centered vertically on spine
    const textStartY = blockStart + logoPt + gapPt;
    doc.text(
      'Piccoli Artisti Edizioni',
      spineMidX,
      textStartY,
      { angle: 90, baseline: 'middle' }
    );
    doc.restoreGraphicsState();

    const pdfDataUri = doc.output('datauristring');

    // ── 11. Thumbnail (scale down final JPEG via Jimp) ────────────────────────
    const thumbW = 960;
    const thumbH = Math.round(thumbW * TARGET_H_PX / TARGET_W_PX);
    const thumbJimp = await Jimp.fromBuffer(finalJpegBuf);
    thumbJimp.resize({ w: thumbW, h: thumbH });
    const thumbBuf = await thumbJimp.getBuffer('image/jpeg', { quality: 80 });
    const thumbB64 = toBase64(thumbBuf);

    return Response.json({
      pdf_data_uri: pdfDataUri,
      thumbnail: `data:image/jpeg;base64,${thumbB64}`,
      stats: {
        original_px:  `${srcW} × ${srcH}`,
        cropped_px:   `${cropW} × ${cropH}`,
        final_px:     `${TARGET_W_PX} × ${TARGET_H_PX}`,
        spine_px:     SPINE_PX,
      }
    });

  } catch (err) {
    return Response.json({ error: err.message, stack: err.stack }, { status: 500 });
  }
});