import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Wand2, Loader2, Plus, Trash2, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function PageGrid({ bookId, pages, book }) {
  const queryClient = useQueryClient();
  const [newSubject, setNewSubject] = useState('');
  const [generatingPageId, setGeneratingPageId] = useState(null);
  const [bulkGenerating, setBulkGenerating] = useState(false);

  const createPageMutation = useMutation({
    mutationFn: (data) => base44.entities.BookPage.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] }),
  });

  const deletePageMutation = useMutation({
    mutationFn: (id) => base44.entities.BookPage.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] }),
  });

  const addPage = () => {
    if (!newSubject.trim()) return;
    createPageMutation.mutate({
      book_id: bookId,
      soggetto: newSubject.trim(),
      numero_pagina: pages.length + 1,
      stato: 'da_generare',
    });
    setNewSubject('');
  };

  const generatePageImage = async (page) => {
    setGeneratingPageId(page.id);
    const stileDesc = { bold_easy: 'Bold and Easy style with very thick black outlines, simple shapes, large areas to color', kawaii: 'Kawaii cute style with big eyes and round shapes', realistico_semplice: 'Simple realistic style', geometrico: 'Geometric shapes style', cartoon: 'Fun cartoon style' };
    const stile = stileDesc[book?.stile] || stileDesc.bold_easy;
    
    const prompt = `A children's coloring book page. Subject: ${page.soggetto}. 
    Style: ${stile}. Black and white line art only, no shading, no gray areas. 
    Single large illustration centered on page. White background. 
    Designed for toddlers aged 2-5 years. Very simple, cute, and appealing.
    Professional quality suitable for print. No text.`;

    const result = await base44.integrations.Core.GenerateImage({ prompt });
    await base44.entities.BookPage.update(page.id, { immagine_url: result.url, stato: 'generata', prompt_usato: prompt });
    queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] });
    setGeneratingPageId(null);
    toast.success(`Pagina "${page.soggetto}" generata!`);
  };

  const generateAllMissingImages = async () => {
    const missing = pages.filter(p => !p.immagine_url);
    if (missing.length === 0) { toast.info('Tutte le pagine hanno già un\'immagine!'); return; }
    setBulkGenerating(true);
    toast.info(`Generando ${missing.length} immagini mancanti...`);
    let generated = 0;
    for (let i = 0; i < missing.length; i++) {
      try {
        const page = missing[i];
        const stileDesc = { bold_easy: 'Bold and Easy style with very thick black outlines, simple shapes', kawaii: 'Kawaii cute style with big eyes and round shapes', cartoon: 'Fun cartoon style', geometrico: 'Geometric shapes style', realistico_semplice: 'Simple realistic style' };
        const stile = stileDesc[book?.stile] || stileDesc.bold_easy;
        const prompt = `Children's coloring book page, toddlers 2-5 years. PURE BLACK AND WHITE LINE ART ONLY. Subject: ${page.soggetto}. ${stile}. Very thick bold black outlines, simple large cute shapes. Single large centered illustration. Pure white background. NO shading, NO gray, NO color. Only clean black lines on white. Professional coloring book.`;
        const result = await base44.integrations.Core.GenerateImage({ prompt });
        await base44.entities.BookPage.update(page.id, { immagine_url: result.url, stato: 'generata', prompt_usato: prompt });
        queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] });
        generated++;
        // Delay di 1 secondo tra richieste per evitare rate limiting
        if (i < missing.length - 1) await new Promise(r => setTimeout(r, 1000));
      } catch (err) {
        toast.error(`Errore generazione pagina ${i + 1}: ${err.message}`);
      }
    }
    setBulkGenerating(false);
    toast.success(`${generated}/${missing.length} immagini generate!`);
  };

  const generateBulkSubjects = async () => {
    setBulkGenerating(true);
    const catMap = { animali:'animali adorabili', dinosauri:'dinosauri divertenti', unicorni:'unicorni e fate', veicoli:'veicoli e mezzi di trasporto', natura:'fiori e natura', cibo_carino:'cibo kawaii sorridente', mondo_marino:'creature del mare', fattoria:'animali della fattoria', spazio:'spazio e avventure', stagioni:'le quattro stagioni' };
    const tema = catMap[book?.categoria] || 'animali';
    const TARGET = 80;
    const BATCH = 20;
    let allSubjects = [];

    while (allSubjects.length < TARGET) {
      const count = Math.min(BATCH, TARGET - allSubjects.length);
      const existing = allSubjects.length > 0 ? `\nGià generati (NON ripetere): ${allSubjects.slice(-15).join(', ')}` : '';
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Genera ESATTAMENTE ${count} soggetti NUOVI e UNICI per pagine da colorare per bambini 2-5 anni.
Tema: ${tema}. Semplici, grandi, adorabili, perfetti per bambini piccoli.${existing}
L'array "soggetti" deve contenere ESATTAMENTE ${count} elementi.`,
        response_json_schema: {
          type: "object",
          properties: { soggetti: { type: "array", items: { type: "string" } } },
        },
        model: "claude_sonnet_4_6",
      });
      const batch = (result.soggetti || []).slice(0, count);
      if (batch.length === 0) break;
      allSubjects = [...allSubjects, ...batch];
    }

    if (allSubjects.length > 0) {
      const CHUNK = 10;
      for (let c = 0; c < allSubjects.length; c += CHUNK) {
        const chunk = allSubjects.slice(c, c + CHUNK).map((s, j) => ({
          book_id: bookId,
          soggetto: s,
          numero_pagina: pages.length + c + j + 1,
          stato: 'da_generare',
        }));
        await base44.entities.BookPage.bulkCreate(chunk);
      }
      queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] });
      toast.success(`${allSubjects.length} pagine aggiunte!`);
    }
    setBulkGenerating(false);
  };

  const completeToEighty = async () => {
    if (pages.length >= 80) { toast.info('Il libro ha già 80+ pagine!'); return; }
    setBulkGenerating(true);
    const catMap = { animali:'animali adorabili', dinosauri:'dinosauri divertenti', unicorni:'unicorni e fate', veicoli:'veicoli e mezzi di trasporto', natura:'fiori e natura', cibo_carino:'cibo kawaii sorridente', mondo_marino:'creature del mare', fattoria:'animali della fattoria', spazio:'spazio e avventure', stagioni:'le quattro stagioni' };
    const tema = catMap[book?.categoria] || 'animali';
    const MISSING = 80 - pages.length;
    let allSubjects = [];

    while (allSubjects.length < MISSING) {
      const count = Math.min(20, MISSING - allSubjects.length);
      const existing = allSubjects.length > 0 ? `\nNON ripetere: ${allSubjects.slice(-15).join(', ')}` : '';
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Genera ESATTAMENTE ${count} soggetti NUOVI e UNICI per pagine da colorare per bambini 2-5 anni.
Tema: ${tema}.${existing}
L'array "soggetti" deve avere ESATTAMENTE ${count} elementi.`,
        response_json_schema: { type: "object", properties: { soggetti: { type: "array", items: { type: "string" } } } },
        model: "claude_sonnet_4_6",
      });
      const batch = (result.soggetti || []).slice(0, count);
      if (batch.length === 0) break;
      allSubjects = [...allSubjects, ...batch];
    }

    // Inserisci in chunk da 10
    const CHUNK = 10;
    for (let c = 0; c < allSubjects.length; c += CHUNK) {
      const chunk = allSubjects.slice(c, c + CHUNK).map((s, j) => ({
        book_id: bookId,
        soggetto: s,
        numero_pagina: pages.length + c + j + 1,
        stato: 'da_generare',
      }));
      await base44.entities.BookPage.bulkCreate(chunk);
    }
    queryClient.invalidateQueries({ queryKey: ['bookPages', bookId] });
    toast.success(`${allSubjects.length} pagine aggiunte! Ora hai 80 pagine.`);
    setBulkGenerating(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-heading font-semibold text-lg">🎨 Pagine ({pages.length})</h2>
          {pages.filter(p => !p.immagine_url).length > 0 && (
            <p className="text-xs text-amber-600 mt-0.5">{pages.filter(p => !p.immagine_url).length} pagine senza immagine</p>
          )}
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {pages.filter(p => !p.immagine_url).length > 0 && (
            <Button onClick={generateAllMissingImages} disabled={bulkGenerating} variant="default" className="gap-2 rounded-xl text-xs">
              {bulkGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
              Genera {pages.filter(p => !p.immagine_url).length} immagini mancanti
            </Button>
          )}
          {pages.length < 80 && (
            <Button onClick={completeToEighty} disabled={bulkGenerating} variant="outline" className="gap-2 rounded-xl text-xs">
              {bulkGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
              Completa a 80 pagine
            </Button>
          )}
        </div>
      </div>

      {/* Add page */}
      <div className="flex gap-2 mb-4">
        <Input value={newSubject} onChange={e => setNewSubject(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPage()} placeholder="Aggiungi soggetto (es. Gattino con fiocco)..." className="rounded-xl" />
        <Button onClick={addPage} disabled={!newSubject.trim()} className="gap-2 rounded-xl"><Plus className="w-4 h-4" /> Aggiungi</Button>
      </div>

      {/* Pages grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {pages.map(page => (
          <Card key={page.id} className="overflow-hidden border-0 shadow-sm group">
            <div className="aspect-square relative bg-muted">
              {page.immagine_url ? (
                <img src={page.immagine_url} alt={page.soggetto} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl opacity-20">🎨</div>
              )}
              {generatingPageId === page.id && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-white" />
                </div>
              )}
              <div className="absolute top-2 left-2">
                <span className="bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full">#{page.numero_pagina}</span>
              </div>
            </div>
            <div className="p-3">
              <p className="text-xs font-medium line-clamp-1">{page.soggetto}</p>
              <div className="flex gap-1 mt-2">
                {!page.immagine_url ? (
                  <Button size="sm" variant="default" onClick={() => generatePageImage(page)} disabled={generatingPageId === page.id} className="text-[10px] h-7 rounded-lg flex-1 gap-1">
                    <Wand2 className="w-3 h-3" /> Genera
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => generatePageImage(page)} disabled={generatingPageId === page.id} className="text-[10px] h-7 rounded-lg flex-1 gap-1">
                    <Wand2 className="w-3 h-3" /> Rigenera
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => deletePageMutation.mutate(page.id)} className="text-[10px] h-7 w-7 p-0 rounded-lg text-destructive">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {pages.length === 0 && (
        <Card className="border-dashed border-2 p-8 text-center">
          <p className="text-muted-foreground text-sm">Nessuna pagina ancora. Aggiungi soggetti manualmente o genera con AI!</p>
        </Card>
      )}
    </div>
  );
}