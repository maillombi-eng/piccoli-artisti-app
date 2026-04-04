import React, { useState } from 'react';
import { Layers, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { generateKDPCoverPDF } from '@/lib/kdp-cover';

export default function KDPCoverButton({ book, pages }) {
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    toast.info('Generando copertina KDP PDF 300 DPI...');
    try {
      const pageCount = book.numero_pagine || (pages ? pages.length : 50);
      const doc = await generateKDPCoverPDF(book, pages);
      const safe = (book.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
      doc.save(`${safe}_KDP_COVER_300DPI.pdf`);
      toast.success('Copertina KDP PDF scaricata!');
    } catch (err) {
      console.error('KDPCover error:', err);
      toast.error('Errore: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <Button
      onClick={handleGenerate}
      disabled={loading}
      variant="outline"
      size="lg"
      className="gap-2 rounded-xl font-heading border-primary text-primary hover:bg-primary/10"
    >
      {loading ? (
        <><Loader2 className="w-4 h-4 animate-spin" /><span className="text-sm">Generando PDF...</span></>
      ) : (
        <><Layers className="w-5 h-5" />Copertina KDP PDF</>
      )}
    </Button>
  );
}