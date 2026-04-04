import React, { useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { categoryPalettes, createDoc, buildFrontCover, addBlankPage, drawColoringPage, buildBackCover } from '@/lib/kdp-pdf';

const PREVIEW_PAGES = 5; // Numero di pagine nel demo

export default function KDPPreviewButton({ book, pages }) {
  const [loading, setLoading] = useState(false);

  const generatePreview = async () => {
    setLoading(true);
    toast.info(`Generando anteprima PDF con copertine + ${PREVIEW_PAGES} pagine...`);
    try {
      const palette = categoryPalettes[book.categoria] || categoryPalettes.animali;
      const doc = createDoc();

      // Front cover
      await buildFrontCover(doc, book, palette, pages);

      // Blank inside front
      addBlankPage(doc, book, palette);

      // Prime N pagine come campione
      const sortedPages = [...pages].sort((a,b) => (a.numero_pagina||0)-(b.numero_pagina||0));
      const samplePages = sortedPages.slice(0, PREVIEW_PAGES);

      for (let i = 0; i < samplePages.length; i++) {
        doc.addPage();
        await drawColoringPage(doc, samplePages[i], i, palette);
        // White back
        doc.addPage();
        doc.setFillColor(255,255,255);
        doc.rect(0, 0, 612, 792, 'F');
      }

      // Pagina "Anteprima" watermark
      doc.addPage();
      doc.setFillColor(248, 248, 255);
      doc.rect(0, 0, 612, 792, 'F');
      const [ra,ga,ba] = [147, 0, 211]; // purple
      doc.setTextColor(ra,ga,ba);
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text('ANTEPRIMA PDF', 306, 320, { align: 'center' });
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100,100,100);
      doc.text(`Questa è un'anteprima con le prime ${samplePages.length} pagine.`, 306, 370, { align: 'center' });
      doc.text(`Il libro completo contiene ${book.numero_pagine || pages.length} pagine da colorare.`, 306, 390, { align: 'center' });
      doc.text('Usa "Scarica PDF Completo" per generare il file finale per KDP.', 306, 420, { align: 'center' });

      // Back cover
      doc.addPage();
      await buildBackCover(doc, book, palette);

      const safeTitle = (book.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
      doc.save(`${safeTitle}_ANTEPRIMA.pdf`);
      toast.success(`Anteprima scaricata! (copertine + ${samplePages.length} pagine campione)`);
    } catch (err) {
      toast.error('Errore anteprima: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <Button
      onClick={generatePreview}
      disabled={loading}
      size="lg"
      variant="outline"
      className="gap-2 rounded-xl border-primary/40 text-primary hover:bg-primary/5 font-heading"
    >
      {loading ? (
        <><Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Generando anteprima...</span></>
      ) : (
        <><Eye className="w-5 h-5" />Anteprima PDF Demo</>
      )}
    </Button>
  );
}