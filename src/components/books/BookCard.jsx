import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Clock, CheckCircle2, Loader2, FileCheck, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { base44 } from '@/api/base44Client';
import { toast } from 'sonner';

const statusConfig = {
  bozza: { label: 'Bozza', icon: Clock, className: 'bg-muted text-muted-foreground' },
  in_lavorazione: { label: 'In Lavorazione', icon: Loader2, className: 'bg-yellow-100 text-yellow-700' },
  copertina_pronta: { label: 'Copertina Pronta', icon: FileCheck, className: 'bg-blue-100 text-blue-700' },
  pronto_kdp: { label: 'Pronto KDP', icon: CheckCircle2, className: 'bg-green-100 text-green-700' },
  pubblicato: { label: 'Pubblicato', icon: CheckCircle2, className: 'bg-purple-100 text-purple-700' },
};

const categoryEmojis = {
  dinosauri: '🦕', unicorni: '🦄', veicoli: '🚗',
  natura: '🌸', cibo_carino: '🍕', mondo_marino: '🐠', fattoria: '🐄',
  spazio: '🚀', stagioni: '🌈', bilingue: '🌍',
};

export default function BookCard({ book, onMetadataGenerated }) {
  const status = statusConfig[book.stato] || statusConfig.bozza;
  const StatusIcon = status.icon;
  const [generating, setGenerating] = useState(false);

  const handleGenerateMetadata = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setGenerating(true);
    try {
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: `Sei un esperto Amazon KDP. Crea i metadati per un libro da colorare per bambini 2-5 anni.
Tema: "${book.titolo}" — categoria: ${book.categoria}

Genera in ITALIANO:
- titolo: titolo accattivante e ottimizzato SEO Amazon KDP (max 80 caratteri)
- sottotitolo: descrittivo e persuasivo, max 100 caratteri
- descrizione: 200-250 parole, persuasiva, ottimizzata SEO Amazon KDP`,
        response_json_schema: {
          type: "object",
          properties: {
            titolo: { type: "string" },
            sottotitolo: { type: "string" },
            descrizione: { type: "string" },
          },
        },
      });
      // Correggi ortografia titolo e sottotitolo
      const spellCheck = await base44.integrations.Core.InvokeLLM({
        prompt: `Correggi SOLO gli errori ortografici nei testi seguenti (italiano/inglese). Non cambiare le parole, non parafrasare.
Titolo: "${res.titolo || book.titolo}"
Sottotitolo: "${res.sottotitolo || ''}"
Restituisci JSON con "titolo" e "sottotitolo" corretti.`,
        response_json_schema: {
          type: "object",
          properties: { titolo: { type: "string" }, sottotitolo: { type: "string" } }
        }
      });
      await base44.entities.Book.update(book.id, {
        titolo: spellCheck?.titolo || res.titolo || book.titolo,
        sottotitolo: spellCheck?.sottotitolo || res.sottotitolo || '',
        descrizione: res.descrizione || '',
      });
      toast.success('Metadata generati!');
      if (onMetadataGenerated) onMetadataGenerated();
    } catch (err) {
      toast.error('Errore: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card className="group overflow-hidden border-0 shadow-sm hover:shadow-xl transition-all duration-300">
      {/* Cover — clickable to navigate */}
      <Link to={`/libri/${book.id}`}>
        <div className="aspect-[3/4] relative bg-gradient-to-br from-primary/5 to-accent/5 overflow-hidden cursor-pointer">
          {book.copertina_fronte_url ? (
            <img
              src={book.copertina_fronte_url}
              alt={book.titolo}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3">
              <span className="text-5xl">{categoryEmojis[book.categoria] || '📚'}</span>
              <BookOpen className="w-8 h-8 text-muted-foreground/30" />
            </div>
          )}
          <div className="absolute top-3 right-3">
            <Badge className={cn("text-[10px] font-medium shadow-sm", status.className)}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {status.label}
            </Badge>
          </div>
        </div>
      </Link>

      {/* Info */}
      <div className="p-4 space-y-3">
        <Link to={`/libri/${book.id}`}>
          <div>
            <h3 className="font-heading font-semibold text-sm leading-tight line-clamp-2 hover:text-primary transition-colors cursor-pointer">
              {book.titolo}
            </h3>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-muted-foreground">{book.fascia_eta || '2-5 anni'}</span>
              <span className="text-muted-foreground/30">·</span>
              <span className="text-xs text-muted-foreground">{book.numero_pagine || 50} pagine</span>
            </div>
          </div>
        </Link>
        <Button
          size="sm"
          variant="outline"
          className="w-full text-xs rounded-lg gap-1.5"
          onClick={handleGenerateMetadata}
          disabled={generating}
        >
          {generating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
          {generating ? 'Generando...' : 'Genera Metadata'}
        </Button>
      </div>
    </Card>
  );
}