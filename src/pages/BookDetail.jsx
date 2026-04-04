import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Wand2, Loader2, Trash2, Image, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import CoverPreview from '@/components/books/CoverPreview';
import Book3DMockup from '@/components/books/Book3DMockup';
import PageGrid from '@/components/books/PageGrid';
import KDPExportButton from '@/components/books/KDPExportButton.jsx';
import KDPPreviewButton from '@/components/books/KDPPreviewButton.jsx';
import KDPCoverButton from '@/components/books/KDPCoverButton.jsx';

const CoverDimensionBadge = ({ url }) => {
  const [dims, setDims] = useState(null);
  useEffect(() => {
    const img = new window.Image();
    img.onload = () => setDims({ w: img.naturalWidth, h: img.naturalHeight });
    img.src = url;
  }, [url]);
  if (!dims) return null;
  return (
    <p className="text-xs mt-1 text-blue-500">
      ℹ️ {dims.w}x{dims.h}px — Usa "Scarica PDF KDP" per le misure finali 17.700x11.250"
    </p>
  );
};

export default function BookDetail() {
  const urlParams = new URLSearchParams(window.location.search);
  const bookId = window.location.pathname.split('/').pop();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [generatingCover, setGeneratingCover] = useState(null);
  const [showMetadata, setShowMetadata] = useState(false);
  const [showEditTitle, setShowEditTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState('');
  const [metadata, setMetadata] = useState({
    titolo: '',
    sottotitolo: '',
    descrizione: ''
  });
  const [savingMetadata, setSavingMetadata] = useState(false);

  const { data: book, isLoading } = useQuery({
    queryKey: ['book', bookId],
    queryFn: async () => {
      const books = await base44.entities.Book.list();
      return books.find(b => b.id === bookId);
    },
    enabled: !!bookId,
  });

  useEffect(() => {
    if (!book) return;
    setMetadata({
      titolo: book.titolo || '',
      sottotitolo: book.sottotitolo || '',
      descrizione: book.descrizione || ''
    });
    setEditingTitle(book.titolo || '');
    if (!book.titolo || !book.sottotitolo || !book.descrizione) {
      setShowMetadata(true);
    }
    if (!book.copertina_fronte_url) generateCover('fronte');
    if (!book.copertina_retro_url) generateCover('retro');
  }, [book?.id]);

  const { data: pages = [] } = useQuery({
    queryKey: ['bookPages', bookId],
    queryFn: async () => {
      const all = await base44.entities.BookPage.filter({ book_id: bookId }, 'numero_pagina', 500);
      return all;
    },
    enabled: !!bookId,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Book.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['book', bookId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => base44.entities.Book.delete(bookId),
    onSuccess: () => { navigate('/libri'); toast.success('Libro eliminato'); },
  });

  const handleSaveMetadata = async () => {
    setSavingMetadata(true);
    try {
      await base44.entities.Book.update(bookId, metadata);
      queryClient.invalidateQueries({ queryKey: ['book', bookId] });
      toast.success('Metadati salvati!');
      setShowMetadata(false);
    } catch (err) {
      toast.error('Errore: ' + err.message);
    } finally {
      setSavingMetadata(false);
    }
  };

  const handleSaveTitle = async () => {
    if (!editingTitle.trim()) {
      toast.error('Il titolo non può essere vuoto');
      return;
    }
    try {
      // Correggi ortografia prima di salvare
      toast.info('Correzione ortografica in corso...');
      const corrected = await base44.integrations.Core.InvokeLLM({
        prompt: `Correggi SOLO gli errori ortografici nel titolo seguente (italiano o inglese). 
Non cambiare le parole, non parafrasare, non tradurre — correggi solo refusi e errori di battitura.
Titolo: "${editingTitle.trim()}"
Restituisci SOLO il titolo corretto, nient'altro.`,
        response_json_schema: {
          type: "object",
          properties: { titolo: { type: "string" } }
        }
      });
      const finalTitle = corrected?.titolo?.trim() || editingTitle.trim();
      if (finalTitle !== editingTitle.trim()) {
        toast.success(`Corretto: "${editingTitle.trim()}" → "${finalTitle}"`);
        setEditingTitle(finalTitle);
      }
      await base44.entities.Book.update(bookId, { titolo: finalTitle });
      queryClient.invalidateQueries({ queryKey: ['book', bookId] });
      toast.success('Titolo salvato! Generazione copertine in corso...');
      setShowEditTitle(false);
      setTimeout(() => {
        generateCover('fronte');
        generateCover('retro');
      }, 500);
    } catch (err) {
      toast.error('Errore: ' + err.message);
    }
  };



  const generateCover = async (side) => {
    if (generatingCover === side) return;
    setGeneratingCover(side);
    try {
      const prompt = side === 'fronte'
        ? `Professional Amazon KDP children's coloring book FRONT COVER.
           Portrait format 8.5x11 inches at 300 DPI — target size 2587x3375 pixels.
           Title: "${book.titolo}". Category: ${book.categoria}. Style: ${book.stile} kawaii cartoon.
           Vibrant colorful illustration filling EVERY pixel from edge to edge.
           Large bold title "${book.titolo}" at top. Age badge "${book.fascia_eta}" visible.
           Publisher "Piccoli Artisti Edizioni" at bottom.
           300 DPI. RGB. Portrait 8.5x11.
           CRITICAL: NO white areas, NO empty spaces, NO placeholder boxes anywhere.
           DO NOT DRAW: barcode, ISBN, QR code, white rectangle.`
        : `Amazon KDP children's coloring book BACK COVER.
           Portrait format 8.5x11 inches at 300 DPI — target size 2587x3375 pixels.
           SAME style, characters and color palette as the front cover.
           Category: ${book.categoria}. Style: ${book.stile} kawaii cartoon.
           Full-page colorful illustration filling EVERY pixel from edge to edge.
           Different scene but identical art style and characters as front cover.
           300 DPI. RGB. Portrait 8.5x11.
           CRITICAL: NO white areas, NO empty spaces, NO placeholder boxes anywhere.
           DO NOT DRAW: barcode, ISBN, QR code, white rectangle, any text.`;

      const result = await base44.integrations.Core.GenerateImage({ prompt });

      await base44.entities.Book.update(book.id, {
        [side === 'fronte' ? 'copertina_fronte_url' : 'copertina_retro_url']: result.url,
        stato: book.copertina_fronte_url && book.copertina_retro_url ? 'copertina_pronta' : book.stato
      });

      queryClient.invalidateQueries({ queryKey: ['book', book.id] });
      toast.success(`Copertina ${side} generata!`);
    } catch (err) {
      toast.error(`Errore copertina ${side}: ${err.message}`);
    } finally {
      setGeneratingCover(null);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!book) {
    return <div className="text-center py-16"><p>Libro non trovato</p></div>;
  }

  return (
    <>
    {/* Edit Title Dialog */}
    <Dialog open={showEditTitle} onOpenChange={setShowEditTitle}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Modifica Titolo</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Input
            value={editingTitle}
            onChange={(e) => setEditingTitle(e.target.value)}
            placeholder="Titolo del libro"
            className="rounded-lg"
          />
          <p className="text-xs text-muted-foreground">{editingTitle.length}/60 caratteri</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowEditTitle(false)}>Annulla</Button>
          <Button onClick={handleSaveTitle} className="gap-2">
            Salva e Genera Copertine
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Metadata Dialog */}
    <Dialog open={showMetadata && !!book} onOpenChange={setShowMetadata}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Metadati per Amazon KDP</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-5 py-4">
          <div>
            <label className="text-sm font-semibold block mb-2">Titolo *</label>
            <Input
              value={metadata.titolo}
              onChange={(e) => setMetadata({ ...metadata, titolo: e.target.value })}
              className="rounded-lg"
              placeholder="Titolo del libro"
            />
            <p className="text-xs text-muted-foreground mt-1">{metadata.titolo.length}/60 caratteri</p>
          </div>

          <div>
            <label className="text-sm font-semibold block mb-2">Sottotitolo</label>
            <Input
              value={metadata.sottotitolo}
              onChange={(e) => setMetadata({ ...metadata, sottotitolo: e.target.value })}
              className="rounded-lg"
              placeholder="Sottotitolo descrittivo"
            />
            <p className="text-xs text-muted-foreground mt-1">{metadata.sottotitolo.length}/100 caratteri</p>
          </div>

          <div>
            <label className="text-sm font-semibold block mb-2">Descrizione</label>
            <textarea
              value={metadata.descrizione}
              onChange={(e) => setMetadata({ ...metadata, descrizione: e.target.value })}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Descrizione per Amazon KDP (200-250 parole)"
              rows="8"
            />
            <p className="text-xs text-muted-foreground mt-1">{metadata.descrizione.length} caratteri</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setShowMetadata(false)}>Chiudi</Button>
          <Button 
            onClick={handleSaveMetadata} 
            disabled={savingMetadata || !metadata.titolo.trim()}
            className="gap-2"
          >
            {savingMetadata && <Loader2 className="w-4 h-4 animate-spin" />}
            Salva Metadati
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/libri')} className="rounded-xl">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
           <div className="flex items-center gap-2">
             <h1 className="text-2xl font-heading font-bold">{book.titolo}</h1>
             <Button variant="ghost" size="sm" onClick={() => setShowEditTitle(true)} className="rounded-lg">
               ✏️
             </Button>
           </div>
           <p className="text-muted-foreground text-sm">{book.sottotitolo}</p>
        </div>
        <Select value={book.stato} onValueChange={(v) => updateMutation.mutate({ id: bookId, data: { stato: v } })}>
          <SelectTrigger className="w-44 rounded-xl"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="bozza">Bozza</SelectItem>
            <SelectItem value="in_lavorazione">In Lavorazione</SelectItem>
            <SelectItem value="copertina_pronta">Copertina Pronta</SelectItem>
            <SelectItem value="pronto_kdp">Pronto KDP</SelectItem>
            <SelectItem value="pubblicato">Pubblicato</SelectItem>
          </SelectContent>
        </Select>
        <KDPPreviewButton book={book} pages={pages} />
        <KDPCoverButton book={book} pages={pages} />
        <KDPExportButton book={book} pages={pages} />
        <Button variant="destructive" size="icon" onClick={() => { if(confirm('Eliminare questo libro?')) deleteMutation.mutate(); }} className="rounded-xl">
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Book info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="p-4 border-0 shadow-sm">
          <p className="text-xs text-muted-foreground">Categoria</p>
          <p className="font-semibold font-heading mt-1 capitalize">{book.categoria?.replace('_', ' ')}</p>
        </Card>
        <Card className="p-4 border-0 shadow-sm">
          <p className="text-xs text-muted-foreground">Età Target</p>
          <p className="font-semibold font-heading mt-1">{book.fascia_eta}</p>
        </Card>
        <Card className="p-4 border-0 shadow-sm">
          <p className="text-xs text-muted-foreground">Formato</p>
          <p className="font-semibold font-heading mt-1">{book.formato}</p>
        </Card>
        <Card className="p-4 border-0 shadow-sm">
          <p className="text-xs text-muted-foreground mb-1">Lingua</p>
          <Select value={book.lingua || 'italiano'} onValueChange={(v) => updateMutation.mutate({ id: bookId, data: { lingua: v } })}>
            <SelectTrigger className="h-7 text-sm font-semibold font-heading rounded-lg border-0 px-0 shadow-none focus:ring-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="italiano">🇮🇹 Italiano</SelectItem>
              <SelectItem value="inglese">🇬🇧 Inglese</SelectItem>
              <SelectItem value="spagnolo">🇪🇸 Spagnolo</SelectItem>
              <SelectItem value="francese">🇫🇷 Francese</SelectItem>
              <SelectItem value="tedesco">🇩🇪 Tedesco</SelectItem>
              <SelectItem value="portoghese">🇵🇹 Portoghese</SelectItem>
            </SelectContent>
          </Select>
        </Card>
      </div>

      {/* Covers */}
      <div>
        <h2 className="font-heading font-semibold text-lg mb-4">📖 Copertine</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <CoverPreview
              label="Copertina Frontale"
              imageUrl={book.copertina_fronte_url}
              isGenerating={generatingCover === 'fronte'}
              onGenerate={() => generateCover('fronte')}
            />
            {book.copertina_fronte_url && <CoverDimensionBadge url={book.copertina_fronte_url} />}
          </div>
          <div>
            <CoverPreview
              label="Copertina Posteriore"
              imageUrl={book.copertina_retro_url}
              isGenerating={generatingCover === 'retro'}
              onGenerate={() => generateCover('retro')}
            />
            {book.copertina_retro_url && <CoverDimensionBadge url={book.copertina_retro_url} />}
          </div>
        </div>


      </div>

      {/* 3D Mockup */}
      {(book.copertina_fronte_url || book.copertina_retro_url) && (
        <div>
          <h2 className="font-heading font-semibold text-lg mb-4">📦 Anteprima 3D — Mock-up KDP</h2>
          <Book3DMockup
            frontUrl={book.copertina_fronte_url}
            backUrl={book.copertina_retro_url}
            title={book.titolo}
          />
        </div>
      )}

      {/* Pages */}
      <PageGrid bookId={bookId} pages={pages} book={book} />

      {/* Description */}
      {book.descrizione && (
        <Card className="p-6 border-0 shadow-sm">
          <h2 className="font-heading font-semibold text-lg mb-3">📝 Descrizione Amazon</h2>
          <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
            {book.descrizione}
          </div>
        </Card>
      )}

      {/* Keywords */}
      {book.keywords?.length > 0 && (
        <Card className="p-6 border-0 shadow-sm">
          <h2 className="font-heading font-semibold text-lg mb-3">🔑 Keywords SEO</h2>
          <div className="flex flex-wrap gap-2">
            {book.keywords.map((kw, i) => (
              <Badge key={i} variant="secondary" className="text-sm">{kw}</Badge>
            ))}
          </div>
        </Card>
      )}
    </div>
    </>
  );
}