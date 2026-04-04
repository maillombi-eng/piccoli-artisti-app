import { jsPDF } from 'jspdf';

// KDP 8.5x11 in points (1 inch = 72 pt)
// With 0.125" bleed on all sides: (8.5 + 0.25) x (11 + 0.25) = 8.75 x 11.25 inches
export const BLEED = 9;        // 0.125" = 9pt
export const PAGE_W = 630;     // 8.75" with bleed
export const PAGE_H = 810;     // 11.25" with bleed
export const TRIM_W = 612;     // 8.5" trim size
export const TRIM_H = 792;     // 11" trim size
export const MARGIN = 54;      // ~0.75 inch safety margin per KDP

export const categoryPalettes = {
  animali:      { bg: ['#FF6B9D','#FFB347','#A8E6CF'], accent: '#FF1493', star: '#FFD700' },
  dinosauri:    { bg: ['#56AB2F','#A8E063','#F7971E'], accent: '#228B22', star: '#FFD700' },
  unicorni:     { bg: ['#DA70D6','#FFB6C1','#B0C4DE'], accent: '#9400D3', star: '#FFD700' },
  veicoli:      { bg: ['#2193B0','#6DD5ED','#FFB347'], accent: '#003366', star: '#FFFF00' },
  natura:       { bg: ['#56AB2F','#FF69B4','#FFD700'], accent: '#2E7D32', star: '#FF6B35' },
  cibo_carino:  { bg: ['#FF6B9D','#FFB347','#FF69B4'], accent: '#E91E63', star: '#FFD700' },
  mondo_marino: { bg: ['#00B4DB','#0083B0','#A8E6CF'], accent: '#006994', star: '#FFD700' },
  fattoria:     { bg: ['#F7971E','#FFD200','#A8E6CF'], accent: '#8B4513', star: '#FFD700' },
  spazio:       { bg: ['#0F0C29','#302B63','#24243E'], accent: '#9C27B0', star: '#FFD700' },
  stagioni:     { bg: ['#FF6B9D','#FFB347','#A8E6CF'], accent: '#FF4500', star: '#FFD700' },
};

export function hexToRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return [r,g,b];
}

export async function loadImageAsBase64(url) {
  const res = await fetch(url, { mode: 'cors' });
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function drawGradientBg(doc, palette) {
  const colors = palette.bg;
  const [r0,g0,b0] = hexToRgb(colors[0]);
  const [r1,g1,b1] = hexToRgb(colors[1]);
  const [r2,g2,b2] = hexToRgb(colors[2]);
  doc.setFillColor(r0,g0,b0);
  doc.rect(-BLEED, -BLEED, PAGE_W + 2*BLEED, (PAGE_H + 2*BLEED) * 0.45, 'F');
  doc.setFillColor(r1,g1,b1);
  doc.rect(-BLEED, (PAGE_H + 2*BLEED) * 0.4, PAGE_W + 2*BLEED, (PAGE_H + 2*BLEED) * 0.25, 'F');
  doc.setFillColor(r2,g2,b2);
  doc.rect(-BLEED, (PAGE_H + 2*BLEED) * 0.6, PAGE_W + 2*BLEED, (PAGE_H + 2*BLEED) * 0.45, 'F');
}

export function drawStars(doc, count) {
  doc.setFillColor(255, 255, 255);
  for (let i = 0; i < count; i++) {
    const x = Math.random() * PAGE_W;
    const y = Math.random() * PAGE_H;
    const size = 1 + Math.random() * 3;
    doc.circle(x, y, size / 2, 'F');
  }
}

export function drawDecorativeBorder(doc, palette) {
  // Border inside trim area (starts at BLEED offset)
  doc.setDrawColor(255,255,255);
  doc.setLineWidth(4);
  doc.roundedRect(BLEED + 8, BLEED + 8, TRIM_W - 16, TRIM_H - 16, 12, 12, 'S');
  doc.setLineWidth(1.5);
  doc.roundedRect(BLEED + 14, BLEED + 14, TRIM_W - 28, TRIM_H - 28, 8, 8, 'S');
}

export function drawFrontCoverLayout(doc, book, palette, pages) {
  const [ra,ga,ba] = hexToRgb(palette.accent);
  const centerX = BLEED + TRIM_W / 2;

  // Header band (inside trim area)
  doc.setFillColor(ra,ga,ba);
  doc.roundedRect(BLEED + 20, BLEED + 20, TRIM_W - 40, 36, 8, 8, 'F');
  doc.setTextColor(255,255,255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('LIBRO DA COLORARE', centerX, BLEED + 44, { align: 'center' });

  // Title text
  doc.setTextColor(255,255,255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  const titleLines = doc.splitTextToSize(book.titolo || 'Libro da Colorare', TRIM_W - 72);
  const titleY = BLEED + TRIM_H * 0.68;
  doc.text(titleLines.slice(0,2), centerX, titleY, { align: 'center', lineHeightFactor: 1.3 });

  if (book.sottotitolo) {
    doc.setTextColor(255,255,255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const subLines = doc.splitTextToSize(book.sottotitolo, TRIM_W - 80);
    doc.text(subLines.slice(0,2), centerX, titleY + (titleLines.length * 26) + 4, { align: 'center' });
  }

  // Bottom info band
  doc.setFillColor(ra,ga,ba);
  doc.roundedRect(BLEED + 20, BLEED + TRIM_H - 38, TRIM_W - 40, 22, 6, 6, 'F');
  doc.setTextColor(255,255,255);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`${book.numero_pagine || pages?.length || 0} pagine  |  ${book.formato || '8.5x11'}  |  Bold & Easy`, centerX, BLEED + TRIM_H - 23, { align: 'center' });
}

export async function drawBackCoverLayout(doc, book, palette) {
  const [ra,ga,ba] = hexToRgb(palette.accent);
  const [rs,gs,bs] = hexToRgb(palette.star);





  // Logo centrato verticalmente nel retro
  const logoSize = 100;
  const logoCenterY = PAGE_H * 0.38;
  await drawKawaiiLogo(doc, PAGE_W / 2, logoCenterY, logoSize);

  // Scritta sotto il logo
  doc.setTextColor(255,255,255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Piccoli Artisti Edizioni', PAGE_W / 2, logoCenterY + logoSize / 2 + 20, { align: 'center' });
}

export async function drawColoringPage(doc, page, idx, palette) {
  const [ra,ga,ba] = hexToRgb(palette.accent);
  const [rs,gs,bs] = hexToRgb(palette.star);

  doc.setFillColor(255,255,255);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');

  // Corner accents
  doc.setDrawColor(ra,ga,ba);
  doc.setLineWidth(3);
  doc.line(MARGIN, MARGIN, MARGIN + 20, MARGIN);
  doc.line(MARGIN, MARGIN, MARGIN, MARGIN + 20);
  doc.line(PAGE_W - MARGIN - 20, MARGIN, PAGE_W - MARGIN, MARGIN);
  doc.line(PAGE_W - MARGIN, MARGIN, PAGE_W - MARGIN, MARGIN + 20);
  doc.line(MARGIN, PAGE_H - MARGIN - 20, MARGIN, PAGE_H - MARGIN);
  doc.line(MARGIN, PAGE_H - MARGIN, MARGIN + 20, PAGE_H - MARGIN);
  doc.line(PAGE_W - MARGIN - 20, PAGE_H - MARGIN, PAGE_W - MARGIN, PAGE_H - MARGIN);
  doc.line(PAGE_W - MARGIN, PAGE_H - MARGIN - 20, PAGE_W - MARGIN, PAGE_H - MARGIN);

  // Page number
  doc.setFillColor(rs,gs,bs);
  doc.circle(PAGE_W / 2, PAGE_H - MARGIN + 8, 12, 'F');
  doc.setTextColor(80,20,0);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(String(idx + 1), PAGE_W / 2, PAGE_H - MARGIN + 12, { align: 'center' });

  const imgX = MARGIN;
  const imgY = MARGIN + 20;
  const imgW = PAGE_W - 2 * MARGIN;
  const imgH = PAGE_H - 2 * MARGIN - 60;

  if (page.immagine_url) {
    try {
      const b64 = await loadImageAsBase64(page.immagine_url);
      const fmt = page.immagine_url.includes('.png') ? 'PNG' : 'JPEG';
      doc.addImage(b64, fmt, imgX, imgY, imgW, imgH, undefined, 'FAST');
    } catch {
      drawPlaceholder(doc, page, palette, imgX, imgY, imgW, imgH);
    }
  } else {
    drawPlaceholder(doc, page, palette, imgX, imgY, imgW, imgH);
  }

  // Subject label
  if (page.soggetto) {
    doc.setTextColor(ra,ga,ba);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    const subjectLines = doc.splitTextToSize(page.soggetto, PAGE_W - 2 * MARGIN);
    doc.text(subjectLines.slice(0,1), PAGE_W / 2, imgY + imgH + 14, { align: 'center' });
  }


}

function drawPlaceholder(doc, page, palette, imgX, imgY, imgW, imgH) {
  const [ra,ga,ba] = hexToRgb(palette.accent);
  doc.setDrawColor(ra,ga,ba);
  doc.setLineWidth(1.5);
  doc.setLineDash([4,4]);
  doc.roundedRect(imgX, imgY, imgW, imgH, 8, 8, 'S');
  doc.setLineDash([]);
  doc.setTextColor(ra,ga,ba);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  const subjectLines = doc.splitTextToSize(page.soggetto || '', imgW - 20);
  doc.text(subjectLines, PAGE_W / 2, PAGE_H / 2 - 10, { align: 'center' });
  doc.setFontSize(18);
  doc.text('[ da colorare ]', PAGE_W / 2, PAGE_H / 2 + 28, { align: 'center' });
}

export const LOGO_URL_PLACEHOLDER = 'https://media.base44.com/images/public/69bec59474430607babfff7d/2969c8226_Gemini_Generated_Image_8atieu8atieu8ati.png';
export let customLogoUrl = LOGO_URL_PLACEHOLDER;
export function setLogoUrl(url) { customLogoUrl = url; }

async function drawKawaiiLogo(doc, x, y, size = 70) {
  try {
    const logob64 = await loadImageAsBase64(customLogoUrl);
    doc.addImage(logob64, 'PNG', x - size / 2, y - size / 2, size, size, undefined, 'FAST');
  } catch (e) {
    doc.setTextColor(186, 117, 23);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Piccoli Artisti Edizioni', x, y, { align: 'center' });
  }
}

export async function addBlankPage(doc, book, palette) {
  doc.addPage();
  doc.setFillColor(255,255,255);
  doc.rect(0, 0, PAGE_W, PAGE_H, 'F');
  const [ra,ga,ba] = hexToRgb(palette.accent);
  doc.setTextColor(ra,ga,ba);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(book.titolo || '', PAGE_W / 2, PAGE_H / 2 - 16, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(150,150,150);
  doc.text('Buon divertimento!', PAGE_W / 2, PAGE_H / 2, { align: 'center' });
  await drawKawaiiLogo(doc, PAGE_W / 2, PAGE_H / 2 + 50);
}

export async function buildFrontCover(doc, book, palette, pages) {
  drawGradientBg(doc, palette);
  drawStars(doc, 30);
  if (book.copertina_fronte_url) {
    try {
      const b64 = await loadImageAsBase64(book.copertina_fronte_url);
      // Full bleed: image covers entire page including bleed area
      doc.addImage(b64, 'JPEG', 0, 0, PAGE_W, PAGE_H, undefined, 'FAST');
    } catch {}
  }
  drawDecorativeBorder(doc, palette);
  drawFrontCoverLayout(doc, book, palette, pages);
}

export async function buildBackCover(doc, book, palette) {
   drawGradientBg(doc, palette);
   drawStars(doc, 20);
   if (book.copertina_retro_url) {
     try {
       const b64 = await loadImageAsBase64(book.copertina_retro_url);
       doc.addImage(b64, 'JPEG', 0, 0, PAGE_W, PAGE_H, undefined, 'FAST');
     } catch {}
   }
   drawDecorativeBorder(doc, palette);
   await drawBackCoverLayout(doc, book, palette);
}

export function createDoc() {
  // Page format includes bleed: 8.75" x 11.25"
  return new jsPDF({ orientation: 'portrait', unit: 'pt', format: [PAGE_W, PAGE_H], putOnlyUsedFonts: true, compress: true });
}