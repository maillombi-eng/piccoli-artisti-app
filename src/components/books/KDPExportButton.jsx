import React, { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { categoryPalettes, createDoc, drawColoringPage } from '@/lib/kdp-pdf';

export default function KDPExportButton({ book, pages }) {
  const [loading, setLoading] = useState(false);

  const generatePDF = async () => {
    setLoading(true);
    toast.info('Generando PDF completo per KDP...');
    try {
      const palette = categoryPalettes[book.categoria] || categoryPalettes.animali;
      const doc = createDoc();

      // All pages sorted (no front/back cover — KDP uses the wrap-around cover file separately)
      const sortedPages = [...pages].sort((a, b) => (a.numero_pagina || 0) - (b.numero_pagina || 0));

      let firstPage = true;
      for (let i = 0; i < sortedPages.length; i++) {
        if (!firstPage) doc.addPage();
        firstPage = false;
        await drawColoringPage(doc, sortedPages[i], i, palette);
        // Blank back of each page
        doc.addPage();
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 612, 792, 'F');
      }

      const safeTitle = (book.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
      doc.save(`${safeTitle}_KDP.pdf`);
      toast.success('PDF completo scaricato!');
    } catch (err) {
      toast.error('Errore export PDF: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <Button
      onClick={generatePDF}
      disabled={loading}
      size="lg"
      className="gap-2 rounded-xl font-heading"
    >
      {loading ? (
        <><Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Generando PDF...</span></>
      ) : (
        <><Download className="w-5 h-5" />Scarica PDF KDP</>
      )}
    </Button>
  );
}