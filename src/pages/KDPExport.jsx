import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Download, FileText, Copy, CheckCircle2, Loader2, ArrowLeft, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { categoryPalettes, createDoc, buildFrontCover, addBlankPage, drawColoringPage, buildBackCover } from '@/lib/kdp-pdf';

// Genera descrizione HTML ottimizzata per Amazon KDP
async function generateKDPDescription(book) {
  const res = await base44.integrations.Core.InvokeLLM({
    prompt: `Sei un esperto di Amazon KDP e copywriting per libri da colorare per bambini.
Genera una descrizione in HTML ottimizzato per Amazon KDP per questo libro:

Titolo: "${book.titolo}"
Sottotitolo: "${book.sottotitolo || ''}"
Categoria: ${book.categoria}
Fascia età: ${book.fascia_eta || '2-5 anni'}
Descrizione base: "${book.descrizione || ''}"
Keywords: ${(book.keywords || []).join(', ')}

L'HTML deve usare SOLO i tag ammessi da Amazon KDP:
<h4>, <h5>, <h6>, <p>, <br>, <b>, <i>, <ul>, <li>, <strong>, <em>

Struttura:
- Titolo accattivante con <h4>
- Paragrafo di hook emotivo per i genitori
- Lista <ul> con 5-7 benefici chiave con emoji ✅
- Paragrafo sulla qualità delle illustrazioni  
- Call to action finale
- Keyword naturalmente inserite nel testo

Output: solo il codice HTML, nessun altro testo.`,
    model: "claude_sonnet_4_6",
  });
  return res;
}

// Genera package JSON metadati per automazione
function buildMetadataPackage(book, pages, htmlDescription) {
  return {
    kdp_metadata: {
      title: book.titolo,
      subtitle: book.sottotitolo || '',
      description_html: htmlDescription || book.descrizione || '',
      keywords: book.keywords || [],
      categories: [book.categoria],
      age_range: book.fascia_eta || '2-5 anni',
      language: 'it',
      price_usd: book.prezzo_suggerito || 7.99,
      format: book.formato || '8.5x11',
      pages_count: book.numero_pagine || pages.length,
      interior_color: 'Black and White',
      paper_type: 'white',
      binding_type: 'perfect',
    },
    book_id: book.id,
    generated_at: new Date().toISOString(),
    pages_ready: pages.filter(p => p.stato === 'approvata' || p.stato === 'generata').length,
    total_pages: pages.length,
  };
}

export default function KDPExport() {
  const navigate = useNavigate();
  const [selectedBookId, setSelectedBookId] = useState('');
  const [htmlDescription, setHtmlDescription] = useState('');
  const [generatingHtml, setGeneratingHtml] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [copied, setCopied] = useState(false);
  const [metadataCopied, setMetadataCopied] = useState(false);

  const { data: books = [] } = useQuery({
    queryKey: ['books'],
    queryFn: () => base44.entities.Book.list('-updated_date', 100),
  });

  const { data: pages = [] } = useQuery({
    queryKey: ['bookPages', selectedBookId],
    queryFn: () => base44.entities.BookPage.filter({ book_id: selectedBookId }, 'numero_pagina', 200),
    enabled: !!selectedBookId,
  });

  const selectedBook = books.find(b => b.id === selectedBookId);

  const handleGenerateHtml = async () => {
    if (!selectedBook) return;
    setGeneratingHtml(true);
    try {
      const html = await generateKDPDescription(selectedBook);
      setHtmlDescription(typeof html === 'string' ? html : JSON.stringify(html));
      toast.success('Descrizione HTML generata!');
    } catch (err) {
      toast.error('Errore: ' + err.message);
    }
    setGeneratingHtml(false);
  };

  const handleCopyHtml = () => {
    navigator.clipboard.writeText(htmlDescription);
    setCopied(true);
    toast.success('HTML copiato negli appunti!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyMetadata = () => {
    const pkg = buildMetadataPackage(selectedBook, pages, htmlDescription);
    navigator.clipboard.writeText(JSON.stringify(pkg, null, 2));
    setMetadataCopied(true);
    toast.success('Metadati JSON copiati!');
    setTimeout(() => setMetadataCopied(false), 2000);
  };

  const handleDownloadMetadata = () => {
    const pkg = buildMetadataPackage(selectedBook, pages, htmlDescription);
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedBook.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_')}_kdp_metadata.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Metadati scaricati!');
  };

  const handleDownloadPdf = async () => {
    if (!selectedBook) return;
    setGeneratingPdf(true);
    toast.info('Generando PDF completo KDP...');
    try {
      const palette = categoryPalettes[selectedBook.categoria] || categoryPalettes.animali;
      const doc = createDoc();
      await buildFrontCover(doc, selectedBook, palette, pages);
      addBlankPage(doc, selectedBook, palette);
      const sortedPages = [...pages].sort((a, b) => (a.numero_pagina || 0) - (b.numero_pagina || 0));
      for (let i = 0; i < sortedPages.length; i++) {
        doc.addPage();
        await drawColoringPage(doc, sortedPages[i], i, palette);
        doc.addPage();
        doc.setFillColor(255, 255, 255);
        doc.rect(0, 0, 612, 792, 'F');
      }
      doc.addPage();
      await buildBackCover(doc, selectedBook, palette);
      const safeTitle = (selectedBook.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_').substring(0, 30);
      doc.save(`${safeTitle}_KDP_FINALE.pdf`);
      toast.success('PDF completo scaricato!');
    } catch (err) {
      toast.error('Errore PDF: ' + err.message);
    }
    setGeneratingPdf(false);
  };

  const readyBooks = books.filter(b => b.stato === 'pronto_kdp' || b.stato === 'copertina_pronta');

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-heading font-bold">📦 Export & Automazione KDP</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Esporta PDF, metadati e descrizione HTML ottimizzata per Amazon KDP</p>
        </div>
      </div>

      {/* Book selector */}
      <Card className="p-6 border-0 shadow-sm">
        <h2 className="font-heading font-semibold mb-3">1. Seleziona il Libro</h2>
        <Select value={selectedBookId} onValueChange={setSelectedBookId}>
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder="Scegli un libro..." />
          </SelectTrigger>
          <SelectContent>
            {books.map(b => (
              <SelectItem key={b.id} value={b.id}>
                <span className="font-medium">{b.titolo}</span>
                <span className="text-muted-foreground ml-2 text-xs">— {b.stato}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedBook && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge variant="secondary">{selectedBook.categoria}</Badge>
            <Badge variant="secondary">{selectedBook.fascia_eta}</Badge>
            <Badge variant="secondary">{pages.length} pagine caricate</Badge>
            <Badge variant={selectedBook.stato === 'pronto_kdp' ? 'default' : 'outline'}>
              {selectedBook.stato?.replace('_', ' ')}
            </Badge>
          </div>
        )}
      </Card>

      {selectedBook && (
        <>
          {/* HTML Description */}
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-heading font-semibold">2. Descrizione HTML per Amazon</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Genera testo ottimizzato SEO con tag HTML supportati da KDP</p>
              </div>
              <Button onClick={handleGenerateHtml} disabled={generatingHtml} className="gap-2 rounded-xl">
                {generatingHtml ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
                {generatingHtml ? 'Generando...' : 'Genera con AI'}
              </Button>
            </div>

            {htmlDescription ? (
              <div className="space-y-3">
                <div className="bg-muted/50 rounded-xl p-4 font-mono text-xs max-h-64 overflow-y-auto text-muted-foreground whitespace-pre-wrap">
                  {htmlDescription}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCopyHtml} className="gap-2 rounded-xl">
                    {copied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copiato!' : 'Copia HTML'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => {
                    const blob = new Blob([htmlDescription], { type: 'text/html' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${(selectedBook.titolo || 'libro').replace(/[^a-zA-Z0-9]/g, '_')}_description.html`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }} className="gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> Scarica HTML
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground text-sm border-2 border-dashed border-border rounded-xl">
                Clicca "Genera con AI" per creare la descrizione HTML ottimizzata per KDP
              </div>
            )}
          </Card>

          {/* Metadata package */}
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-heading font-semibold">3. Pacchetto Metadati JSON</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Tutti i dati strutturati pronti per automazioni (Make, Zapier, n8n, ecc.)</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleCopyMetadata} className="gap-2 rounded-xl">
                  {metadataCopied ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  {metadataCopied ? 'Copiato!' : 'Copia JSON'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleDownloadMetadata} className="gap-2 rounded-xl">
                  <Download className="w-4 h-4" /> Scarica JSON
                </Button>
              </div>
            </div>
            <div className="bg-muted/50 rounded-xl p-4 font-mono text-xs max-h-48 overflow-y-auto text-muted-foreground">
              <pre>{JSON.stringify(buildMetadataPackage(selectedBook, pages, htmlDescription), null, 2)}</pre>
            </div>
          </Card>

          {/* PDF Export */}
          <Card className="p-6 border-0 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="font-heading font-semibold">4. Esporta PDF Completo KDP</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  PDF pronto per upload su KDP — copertine + {pages.length} pagine interni + logo "Sicy Book"
                </p>
              </div>
              <Button onClick={handleDownloadPdf} disabled={generatingPdf} size="lg" className="gap-2 rounded-xl shadow-lg shadow-primary/25 font-heading">
                {generatingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-5 h-5" />}
                {generatingPdf ? 'Generando PDF...' : 'Scarica PDF KDP'}
              </Button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[
                { label: 'Pagine totali', value: pages.length },
                { label: 'Con immagine', value: pages.filter(p => p.immagine_url).length },
                { label: 'Approvate', value: pages.filter(p => p.stato === 'approvata').length },
              ].map(({ label, value }) => (
                <div key={label} className="bg-muted/50 rounded-xl p-3">
                  <p className="text-2xl font-heading font-bold text-primary">{value}</p>
                  <p className="text-xs text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Automation guide */}
          <Card className="p-6 border-0 shadow-sm bg-gradient-to-r from-primary/5 to-accent/5">
            <h2 className="font-heading font-semibold mb-3">🤖 Flusso di Automazione KDP</h2>
            <ol className="space-y-2 text-sm text-muted-foreground">
              {[
                'Genera la descrizione HTML ottimizzata con AI (Step 2)',
                'Scarica il pacchetto JSON metadati (Step 3)',
                'Scarica il PDF completo del libro (Step 4)',
                'Su Amazon KDP: crea nuova bozza → carica PDF interno → carica copertina',
                'Incolla la descrizione HTML nel campo "Descrizione" di KDP',
                'Copia title, subtitle e keywords dal JSON → incollali in KDP',
                'Imposta prezzo suggerito e pubblica!',
              ].map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        </>
      )}
    </div>
  );
}