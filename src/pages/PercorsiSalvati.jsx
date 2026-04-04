import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Eye, Loader2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

export default function PercorsiSalvati() {
  const [selectedPercorso, setSelectedPercorso] = useState(null);

  const { data: percorsi, isLoading } = useQuery({
    queryKey: ['percorsi'],
    queryFn: () => base44.entities.PercorsoPrerequisiti.list(),
    initialData: [],
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (percorsi.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <BookOpen className="w-16 h-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-heading font-bold mb-2">Nessun Percorso Salvato</h1>
        <p className="text-muted-foreground">Crea il tuo primo percorso per iniziare</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-heading font-bold mb-2">📖 I Miei Percorsi Prerequisiti</h1>
        <p className="text-muted-foreground">Gestisci e stampa i tuoi percorsi educativi</p>
      </div>

      <div className="grid gap-4">
        {percorsi.map((percorso) => (
          <Card key={percorso.id} className="p-6 border-0 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-heading font-bold text-lg mb-2">{percorso.titolo_progetto}</h3>
                <p className="text-muted-foreground text-sm mb-4">{percorso.sottotitolo}</p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{percorso.fascia_eta}</Badge>
                  <Badge variant="outline">{percorso.numero_unita} Unità</Badge>
                  <Badge variant="outline" className="capitalize">{percorso.tema}</Badge>
                  <Badge className="bg-green-100 text-green-800">{percorso.stato}</Badge>
                </div>
              </div>
              <Button onClick={() => setSelectedPercorso(percorso)} className="gap-2 rounded-lg">
                <Eye className="w-4 h-4" />
                Apri e Stampa
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {selectedPercorso && (
        <PrintModal percorso={selectedPercorso} onClose={() => setSelectedPercorso(null)} />
      )}
    </div>
  );
}

function PrintModal({ percorso, onClose }) {
  const [loading, setLoading] = useState(false);

  const handlePrintFull = async () => {
    setLoading(true);
    try {
      generateFullPDF(percorso);
      onClose();
    } catch (error) {
      toast.error('Errore nella generazione del PDF');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintSchede = () => {
    setLoading(true);
    try {
      generateSchede(percorso);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handlePrintOsservazioni = () => {
    setLoading(true);
    try {
      generateOsservazioni(percorso);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  const handlePrintRacconti = () => {
    setLoading(true);
    try {
      generateRacconti(percorso);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-md border-0">
        <div className="p-6 space-y-4">
          <h2 className="font-heading font-bold text-xl">{percorso.titolo_progetto}</h2>
          <p className="text-muted-foreground text-sm">Scegli cosa stampare:</p>
          <div className="space-y-3">
            <Button onClick={handlePrintFull} disabled={loading} className="w-full gap-2 rounded-lg" size="lg">
              📄 Percorso Completo
            </Button>
            <Button onClick={handlePrintSchede} disabled={loading} variant="outline" className="w-full gap-2 rounded-lg">
              ✏️ Solo Schede Pregrafismo
            </Button>
            <Button onClick={handlePrintOsservazioni} disabled={loading} variant="outline" className="w-full gap-2 rounded-lg">
              📋 Solo Osservazioni
            </Button>
            <Button onClick={handlePrintRacconti} disabled={loading} variant="outline" className="w-full gap-2 rounded-lg">
              📖 Solo Racconti
            </Button>
          </div>
          <Button onClick={onClose} variant="outline" className="w-full rounded-lg">
            Annulla
          </Button>
        </div>
      </Card>
    </div>
  );
}

function generateFullPDF(percorso) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 20;

  const addPage = () => { pdf.addPage(); return 20; };
  const addText = (text, x, yPos, maxW = 170, fontSize = 10, style = 'normal') => {
    pdf.setFontSize(fontSize); pdf.setFont('helvetica', style);
    const lines = pdf.splitTextToSize(text, maxW);
    pdf.text(lines, x, yPos);
    return yPos + lines.length * (fontSize * 0.35) + 4;
  };

  // COVER
  pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 60, 'F');
  pdf.setTextColor(255, 255, 255); pdf.setFontSize(20); pdf.setFont('helvetica', 'bold');
  pdf.text(percorso.titolo_progetto, 105, 25, { align: 'center', maxWidth: 180 });
  pdf.setFontSize(12); pdf.setFont('helvetica', 'normal');
  pdf.text(percorso.sottotitolo, 105, 40, { align: 'center', maxWidth: 180 });
  pdf.setTextColor(0, 0, 0);
  y = 70;
  y = addText(percorso.presentazione, 20, y, 170, 10, 'normal');

  // OBJECTIVES
  y = addPage();
  pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('OBIETTIVI GENERALI', 20, y); y += 10;
  percorso.obiettivi_generali?.forEach((obj) => {
    y = addText(`• ${obj}`, 25, y, 165, 10); if (y > 270) y = addPage();
  });

  // COMPETENCIES
  y += 5;
  pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('COMPETENZE ATTESE', 20, y); y += 10;
  percorso.competenze_attese?.forEach((comp) => {
    y = addText(`• ${comp}`, 25, y, 165, 10); if (y > 270) y = addPage();
  });

  // TEACHER GUIDE
  y = addPage();
  pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text("GUIDA PER L'INSEGNANTE", 20, y); y += 10;
  y = addText(percorso.guida_insegnante, 20, y, 170, 10);

  // EACH UNIT
  percorso.unita?.forEach((unita) => {
    y = addPage();
    pdf.setFillColor(232, 234, 246); pdf.rect(0, y - 5, 210, 20, 'F');
    pdf.setFontSize(16); pdf.setFont('helvetica', 'bold');
    pdf.text(`UNITÀ ${unita.numero}: ${unita.titolo}`, 20, y + 8); y += 25;

    // Story
    pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
    pdf.text('📖 IL RACCONTO', 20, y); y += 8;
    pdf.setFontSize(9); pdf.setFont('helvetica', 'italic');
    const storyLines = pdf.splitTextToSize(unita.racconto, 170);
    pdf.text(storyLines, 20, y); y += storyLines.length * 4 + 8;

    // Motor games
    pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
    pdf.text('🏃 GIOCHI MOTORI', 20, y); y += 8;
    unita.giochi_motori?.forEach((g) => {
      pdf.setFontSize(10);
      y = addText(`${g.nome}: ${g.descrizione}`, 25, y, 165, 9); if (y > 270) y = addPage();
    });

    // Pregrafismo worksheets
    unita.schede_pregrafismo?.forEach((scheda) => {
      y = addPage();
      pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 15, 'F');
      pdf.setTextColor(255, 255, 255); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
      pdf.text(`✏️ SCHEDA PREGRAFISMO: ${scheda.titolo}`, 105, 10, { align: 'center' });
      pdf.setTextColor(0, 0, 0); y = 22;
      pdf.setFillColor(255, 243, 224); pdf.roundedRect(15, y, 180, 18, 3, 3, 'F');
      pdf.setFontSize(10); pdf.setFont('helvetica', 'bold');
      const instrLines = pdf.splitTextToSize(scheda.istruzione_bambino || '', 170);
      pdf.text(instrLines, 105, y + 7, { align: 'center' }); y += 24;
      pdf.setDrawColor(150, 150, 150); pdf.roundedRect(15, y, 180, 155, 3, 3);
      pdf.setFontSize(9); pdf.setFont('helvetica', 'normal');
      pdf.text('Nome: ________________________________  Data: ___________', 20, 280);
    });

    // Mathematical activities
    pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
    pdf.text('🔢 ATTIVITÀ LOGICO MATEMATICHE', 20, y); y += 8;
    unita.attivita_logica?.forEach((att) => {
      y = addText(`${att.titolo}: ${att.descrizione}`, 25, y, 165, 9); if (y > 270) y = addPage();
    });

    // Observation
    y = addPage();
    pdf.setFillColor(225, 245, 254); pdf.rect(0, 0, 210, 20, 'F');
    pdf.setFontSize(13); pdf.setFont('helvetica', 'bold');
    pdf.text(`📋 OSSERVAZIONE — Unità ${unita.numero}`, 105, 13, { align: 'center' });
    y = 28;
    pdf.setFontSize(10);
    pdf.text('Nome: _______________________________', 20, y); y += 8;
    unita.scheda_osservazione?.indicatori?.forEach((ind) => {
      if (y > 260) y = addPage();
      const indLines = pdf.splitTextToSize(ind, 90);
      pdf.setFontSize(8); pdf.text(indLines, 20, y);
      pdf.rect(118, y - 3, 10, 7); pdf.rect(147, y - 3, 10, 7); pdf.rect(172, y - 3, 10, 7);
      y += indLines.length > 1 ? indLines.length * 4 + 2 : 9;
    });
  });

  // BIBLIOGRAPHY
  y = addPage();
  pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('BIBLIOGRAFIA', 20, y); y += 12;
  percorso.bibliografia?.forEach((bib) => {
    y = addText(bib, 20, y, 170, 9);
  });

  pdf.save(`${percorso.titolo_progetto}.pdf`);
  toast.success('PDF generato!');
}

function generateSchede(percorso) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  percorso.unita?.forEach((unita, ui) => {
    unita.schede_pregrafismo?.forEach((scheda, si) => {
      if (ui > 0 || si > 0) pdf.addPage();
      pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 15, 'F');
      pdf.setTextColor(255, 255, 255); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
      pdf.text(`✏️ SCHEDA ${si + 1}`, 105, 10, { align: 'center' });
      pdf.setTextColor(0, 0, 0);
      let y = 22;
      pdf.setFillColor(255, 243, 224); pdf.roundedRect(15, y, 180, 16, 3, 3, 'F');
      pdf.setFontSize(10); pdf.setFont('helvetica', 'bold');
      pdf.text(scheda.istruzione_bambino || '', 105, y + 7, { align: 'center' }); y += 22;
      pdf.setDrawColor(150, 150, 150); pdf.roundedRect(15, y, 180, 165, 3, 3);
      pdf.setFontSize(9);
      pdf.text('Nome: ________________________________  Data: ___________', 20, 280);
    });
  });
  pdf.save(`schede_pregrafismo_${percorso.titolo_progetto}.pdf`);
  toast.success('Schede generate!');
}

function generateOsservazioni(percorso) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  percorso.unita?.forEach((unita, ui) => {
    if (ui > 0) pdf.addPage();
    pdf.setFillColor(225, 245, 254); pdf.rect(0, 0, 210, 20, 'F');
    pdf.setFontSize(13); pdf.setFont('helvetica', 'bold');
    pdf.text(`📋 OSSERVAZIONE — Unità ${unita.numero}`, 105, 13, { align: 'center' });
    let y = 28;
    unita.scheda_osservazione?.indicatori?.forEach((ind) => {
      const indLines = pdf.splitTextToSize(ind, 90);
      pdf.setFontSize(8); pdf.text(indLines, 20, y);
      pdf.rect(118, y - 3, 10, 7); pdf.rect(147, y - 3, 10, 7); pdf.rect(172, y - 3, 10, 7);
      y += indLines.length > 1 ? indLines.length * 4 + 2 : 9;
    });
  });
  pdf.save(`schede_osservazione_${percorso.titolo_progetto}.pdf`);
  toast.success('Osservazioni generate!');
}

function generateRacconti(percorso) {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  percorso.unita?.forEach((unita, ui) => {
    if (ui > 0) pdf.addPage();
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold');
    pdf.text(`📖 RACCONTO: ${unita.titolo}`, 20, 20);
    let y = 32;
    pdf.setFontSize(10); pdf.setFont('helvetica', 'italic');
    const storyLines = pdf.splitTextToSize(unita.racconto, 170);
    pdf.text(storyLines, 20, y);
  });
  pdf.save(`racconti_${percorso.titolo_progetto}.pdf`);
  toast.success('Racconti generati!');
}