import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Sparkles, Loader2, CheckCircle2, ArrowRight, TrendingUp, Brain, Rocket, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const steps = [
  { id: 1, label: '🔍 Analisi Mercato', desc: 'Scansione Amazon Best Sellers live' },
  { id: 2, label: '💡 Idea Unica', desc: 'Creazione concept originale' },
  { id: 3, label: '✍️ Metadati KDP', desc: 'Titolo, descrizione, keywords' },
  { id: 4, label: '📝 80 Soggetti', desc: 'Generazione pagine in batch' },
  { id: 5, label: '🎨 Copertina Front', desc: 'Illustrazione AI professionale' },
  { id: 6, label: '🖼️ Copertina Retro', desc: 'Design posteriore KDP' },
  { id: 7, label: '✅ Finalizzazione', desc: 'Libro pronto per KDP' },
];

async function generateSubjectsInBatches(concept, totalPages, addLog) {
  const BATCH = 20;
  let allSubjects = [];
  while (allSubjects.length < totalPages) {
    const count = Math.min(BATCH, totalPages - allSubjects.length);
    const existing = allSubjects.length > 0
      ? `\nNON ripetere: ${allSubjects.slice(-15).join(', ')}`
      : '';
    addLog(`  → Batch ${Math.floor(allSubjects.length / BATCH) + 1}: ${allSubjects.length}/${totalPages} soggetti...`);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Sei un esperto di libri da colorare per bambini Amazon KDP.
Libro: "${concept.titolo}" — ${concept.desc}
Categoria: ${concept.categoria}, Stile: ${concept.stile}
${existing}

Genera ESATTAMENTE ${count} soggetti CREATIVI e UNICI per pagine da colorare (bambini 2-5 anni).
Ogni soggetto: breve descrizione di UN disegno (5-15 parole), originale e adatto al tema.
L'array "soggetti" deve avere ESATTAMENTE ${count} elementi.`,
      response_json_schema: {
        type: "object",
        properties: { soggetti: { type: "array", items: { type: "string" } } },
      },
      model: "claude_sonnet_4_6",
    });
    const batch = (res.soggetti || []).slice(0, count);
    if (batch.length === 0) break;
    allSubjects = [...allSubjects, ...batch];
  }
  return allSubjects.slice(0, totalPages);
}

export default function SmartBook() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState('intro'); // intro | generating | done
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDone, setStepDone] = useState([]);
  const [log, setLog] = useState([]);
  const [resultBookId, setResultBookId] = useState(null);
  const [marketInsight, setMarketInsight] = useState(null);
  const [concept, setConcept] = useState(null);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const generate = async () => {
    setPhase('generating');
    setLog([]);
    setStepDone([]);
    setResultBookId(null);
    setMarketInsight(null);
    setConcept(null);

    try {
      // STEP 1 — Analisi mercato live
      setCurrentStep(1);
      addLog('🔍 Analizzando Amazon Best Sellers e trend di mercato...');
      const marketData = await base44.integrations.Core.InvokeLLM({
        prompt: `Sei un esperto di Amazon KDP e mercato dei libri da colorare per bambini.
Analizza le tendenze ATTUALI (marzo 2026) su Amazon per libri da colorare bambini 2-5 anni.

Identifica:
1. La nicchia con MAGGIORE opportunità (alta domanda + bassa concorrenza)
2. Un'idea di libro UNICA e ORIGINALE che si distingua dalla massa
3. I colori, stili e soggetti più di tendenza in questo momento

L'idea deve essere DAVVERO speciale: un mix creativo mai visto su Amazon,
con un concept che attragga emotivamente i genitori e diverta i bambini.
Pensa out-of-the-box: fusioni di categorie, angolazioni uniche, personaggi originali.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            nicchia_top: { type: "string" },
            motivazione: { type: "string" },
            categoria: { type: "string" },
            idea_unica: { type: "string" },
            desc: { type: "string" },
            stile: { type: "string" },
            colori: { type: "string" },
            perche_vincente: { type: "string" },
          },
        },
        model: "gemini_3_flash",
      });
      setMarketInsight(marketData);
      addLog(`✅ Nicchia top: ${marketData.nicchia_top}`);
      addLog(`💡 Idea: ${marketData.idea_unica}`);
      setStepDone(p => [...p, 1]);

      // STEP 2 — Concept unico
      setCurrentStep(2);
      addLog('💡 Definendo concept unico e impattante...');
      const conceptData = {
        titolo: marketData.idea_unica,
        desc: marketData.desc,
        categoria: marketData.categoria || 'animali',
        stile: marketData.stile || 'bold_easy',
        colori: marketData.colori || 'vivaci e brillanti',
      };
      setConcept(conceptData);
      addLog(`✅ Concept: "${conceptData.titolo}"`);
      setStepDone(p => [...p, 2]);

      // STEP 3 — Metadati libro
      setCurrentStep(3);
      addLog('✍️ Generando titolo KDP ottimizzato, descrizione e keywords...');
      let bookMeta = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `Sei un esperto Amazon KDP. Crea metadati OTTIMIZZATI per un libro da colorare unico.
Concept: "${conceptData.titolo}" — ${conceptData.desc}
Categoria: ${conceptData.categoria}, Stile: ${conceptData.stile}

Il libro deve sembrare PREMIUM e UNICO rispetto ai competitor.
CAMPO "titolo" OBBLIGATORIO — non lasciarlo mai vuoto o null.

Genera in ITALIANO:
- titolo: NON VUOTO, originale, memorabile, ottimizzato SEO, max 60 caratteri (OBBLIGATORIO)
- sottotitolo: persuasivo, con benefici per il bambino, max 100 caratteri
- descrizione: 250 parole, emotiva e persuasiva per genitori, bullet ✅, emoji, KDP-ready
- keywords: 7 keyword strategiche mix italiano/inglese ad alto volume
- prezzo_suggerito: tra 7.99 e 9.99 USD (premium positioning)`,
          response_json_schema: {
            type: "object",
            properties: {
              titolo: { type: "string" },
              sottotitolo: { type: "string" },
              descrizione: { type: "string" },
              keywords: { type: "array", items: { type: "string" } },
              prezzo_suggerito: { type: "number" },
            },
          },
          model: "claude_sonnet_4_6",
        });
        if (res.titolo && res.titolo.trim()) { bookMeta = res; break; }
        addLog(`⚠️ Tentativo ${attempt + 1} metadati, riprovando...`);
      }
      if (!bookMeta || !bookMeta.titolo) {
        bookMeta = { titolo: conceptData.titolo, sottotitolo: conceptData.desc, descrizione: '', keywords: [], prezzo_suggerito: 8.99 };
      }
      addLog(`✅ Titolo: "${bookMeta.titolo}"`);
      setStepDone(p => [...p, 3]);

      // Crea libro nel DB
      const book = await base44.entities.Book.create({
        titolo: bookMeta.titolo.trim() || conceptData.titolo,
        sottotitolo: bookMeta.sottotitolo || '',
        descrizione: bookMeta.descrizione || '',
        categoria: conceptData.categoria,
        fascia_eta: '2-5 anni',
        numero_pagine: 80,
        formato: '8.5x11',
        stile: conceptData.stile,
        stato: 'in_lavorazione',
        prezzo_suggerito: bookMeta.prezzo_suggerito || 8.99,
        keywords: bookMeta.keywords || [],
      });

      // STEP 4 — Soggetti pagine
      setCurrentStep(4);
      addLog('📝 Generando 80 soggetti unici...');
      const soggetti = await generateSubjectsInBatches(conceptData, 80, addLog);
      addLog(`✅ ${soggetti.length} soggetti pronti!`);

      // Crea pagine in chunk da 10 (limite bulkCreate)
      const CHUNK = 10;
      for (let c = 0; c < soggetti.length; c += CHUNK) {
        const chunk = soggetti.slice(c, c + CHUNK).map((s, j) => ({
          book_id: book.id,
          soggetto: s,
          numero_pagina: c + j + 1,
          stato: 'da_generare',
        }));
        await base44.entities.BookPage.bulkCreate(chunk);
        addLog(`📄 Pagine create: ${Math.min(c + CHUNK, soggetti.length)}/80`);
      }
      await base44.entities.Book.update(book.id, { numero_pagine: soggetti.length });
      setStepDone(p => [...p, 4]);

      // STEP 5 — Copertina frontale
      setCurrentStep(5);
      addLog('🎨 Generando copertina frontale premium...');
      const frontPrompt = `Professional Amazon KDP children's coloring book FRONT COVER — premium design.
Book: "${bookMeta.titolo}". Concept: ${conceptData.desc}.
Colors: ${conceptData.colori}. Style: vibrant, ultra eye-catching, professional bestseller quality.
Large adorable cartoon characters center stage. Colorful gradient background.
Bold title at top. "LIBRO DA COLORARE" label prominent. "2-5 anni" badge.
Sparkles, stars, magical atmosphere. Portrait 8.5x11. High resolution print quality.
This must look like a TOP 10 Amazon bestseller cover — stunning and unique.`;
      const frontResult = await base44.integrations.Core.GenerateImage({ prompt: frontPrompt });
      await base44.entities.Book.update(book.id, { copertina_fronte_url: frontResult.url });
      addLog('✅ Copertina frontale generata!');
      setStepDone(p => [...p, 5]);

      // STEP 6 — Copertina posteriore
      setCurrentStep(6);
      addLog('🖼️ Generando copertina posteriore...');
      const backPrompt = `Professional Amazon KDP children's coloring book BACK COVER.
Theme: ${conceptData.titolo}. Colors: ${conceptData.colori}.
Solid vibrant background matching front cover. Center: large white rounded rectangle for description.
Small cute doodle illustrations scattered around edges.
Bottom-right: empty white rectangle placeholder for ISBN barcode (no text, no barcode drawn).
Bottom center: "Pubblicato con Amazon KDP". Clean professional print quality. Portrait format.`;
      const backResult = await base44.integrations.Core.GenerateImage({ prompt: backPrompt });
      await base44.entities.Book.update(book.id, { copertina_retro_url: backResult.url, stato: 'copertina_pronta' });
      addLog('✅ Copertina posteriore generata!');
      setStepDone(p => [...p, 6]);

      // STEP 7 — Finalizzazione
      setCurrentStep(7);
      await base44.entities.Book.update(book.id, { stato: 'pronto_kdp' });
      setStepDone(p => [...p, 7]);
      setResultBookId(book.id);
      queryClient.invalidateQueries({ queryKey: ['books'] });
      addLog('🎉 Libro UNICO pronto per Amazon KDP!');
      toast.success('Libro creato con successo!');
      setPhase('done');

    } catch (err) {
      addLog(`❌ Errore: ${err.message}`);
      toast.error('Errore: ' + err.message);
      setPhase('intro');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="text-center py-4">
        <div className="inline-flex items-center gap-2 bg-gradient-to-r from-primary/10 to-accent/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
          <Brain className="w-4 h-4" /> Creatore AI Intelligente
        </div>
        <h1 className="text-4xl font-heading font-bold">🧠 Smart Book Creator</h1>
        <p className="text-muted-foreground mt-2 text-lg max-w-xl mx-auto">
          Analizza il mercato Amazon in tempo reale e crea automaticamente un libro <strong>unico e di impatto</strong> che si distingua dalla concorrenza.
        </p>
      </div>

      {/* INTRO */}
      {phase === 'intro' && (
        <div className="space-y-4">
          <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {[
                { Icon: TrendingUp, title: 'Analisi Live', desc: 'Scansiona Amazon Best Sellers in tempo reale per trovare la nicchia più redditizia' },
                { Icon: Brain, title: 'Concept Unico', desc: 'Crea un\'idea originale mai vista su Amazon, progettata per distinguersi dalla massa' },
                { Icon: Rocket, title: 'Pronto in 1 Click', desc: 'Genera automaticamente copertine, 80 soggetti e metadati SEO ottimizzati per KDP' },
              ].map(({ Icon, title, desc }) => (
                <div key={title} className="text-center p-4 bg-white rounded-xl shadow-sm">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-2">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <p className="font-heading font-bold text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
              <div className="flex gap-2 items-start">
                <Star className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-yellow-800">Cosa viene generato automaticamente:</p>
                  <div className="grid grid-cols-2 gap-1 mt-2">
                    {['✅ Analisi mercato Amazon live', '✅ Concept unico e originale', '✅ Titolo ottimizzato SEO', '✅ Descrizione Amazon 250 parole', '✅ 7 Keywords strategiche', '✅ 80 soggetti per le pagine', '✅ Copertina frontale AI', '✅ Copertina posteriore AI'].map(item => (
                      <p key={item} className="text-xs text-yellow-700">{item}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center">
              <Button
                onClick={generate}
                size="lg"
                className="gap-3 px-10 py-6 text-lg rounded-2xl shadow-xl shadow-primary/30 font-heading bg-gradient-to-r from-primary to-accent hover:opacity-90"
              >
                <Brain className="w-5 h-5" />
                Analizza & Crea il Mio Libro Unico
                <ArrowRight className="w-5 h-5" />
              </Button>
            </div>
            <p className="text-center text-xs text-muted-foreground mt-3">⏱️ Tempo stimato: ~50-60 minuti · Tutto automatico</p>
          </Card>
        </div>
      )}

      {/* GENERATING */}
      {phase === 'generating' && (
        <Card className="p-8 border-0 shadow-sm">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-float">
              <Sparkles className="w-8 h-8 text-primary animate-pulse" />
            </div>
            <h2 className="font-heading font-bold text-xl">Creazione in corso...</h2>
            <p className="text-muted-foreground text-sm mt-1">L'AI sta analizzando il mercato e costruendo il tuo libro unico</p>
          </div>

          {/* Steps */}
          <div className="space-y-2 mb-6">
            {steps.map((step) => {
              const done = stepDone.includes(step.id);
              const active = currentStep === step.id;
              return (
                <div key={step.id} className={cn(
                  "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all",
                  done ? "bg-green-50 border border-green-200" :
                  active ? "bg-primary/10 border border-primary/30" :
                  "bg-muted/30 border border-transparent"
                )}>
                  <div className="flex-shrink-0">
                    {done ? <CheckCircle2 className="w-4 h-4 text-green-600" /> :
                     active ? <Loader2 className="w-4 h-4 text-primary animate-spin" /> :
                     <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm font-medium", done ? "text-green-700" : active ? "text-primary" : "text-muted-foreground")}>
                      {step.label}
                    </p>
                    <p className="text-xs text-muted-foreground">{step.desc}</p>
                  </div>
                  {done && <Badge className="bg-green-100 text-green-700 text-[10px]">✓</Badge>}
                  {active && <Badge className="bg-primary/10 text-primary text-[10px] animate-pulse">In corso</Badge>}
                </div>
              );
            })}
          </div>

          {/* Market insight (quando disponibile) */}
          {marketInsight && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4">
              <p className="text-xs font-semibold text-blue-800 mb-1">📊 Analisi Mercato:</p>
              <p className="text-xs text-blue-700"><strong>Nicchia top:</strong> {marketInsight.nicchia_top}</p>
              <p className="text-xs text-blue-700 mt-0.5"><strong>Perché vincente:</strong> {marketInsight.perche_vincente}</p>
            </div>
          )}

          {/* Log */}
          <div className="bg-muted/50 rounded-xl p-4 space-y-1 max-h-48 overflow-y-auto">
            {log.map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
            <p className="text-xs text-primary font-mono animate-pulse">▌</p>
          </div>
        </Card>
      )}

      {/* DONE */}
      {phase === 'done' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-green-100 to-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-green-700">Libro Unico Pronto! 🎉</h2>
          {concept && (
            <p className="text-muted-foreground mt-1 text-sm font-medium">"{concept.titolo}"</p>
          )}
          <p className="text-muted-foreground mt-2 mb-4">
            Il tuo libro è completo con 80 pagine, concept originale e copertine professionali!
          </p>
          {marketInsight && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-6 text-left">
              <p className="text-xs font-semibold text-blue-800">💡 Perché questo libro può vendere bene:</p>
              <p className="text-xs text-blue-700 mt-1">{marketInsight.perche_vincente}</p>
            </div>
          )}
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => { setPhase('intro'); setStepDone([]); setLog([]); setConcept(null); setMarketInsight(null); }} className="rounded-xl">
              Crea un Altro
            </Button>
            <Button onClick={() => navigate(`/libri/${resultBookId}`)} className="gap-2 rounded-xl shadow-lg shadow-primary/25">
              Apri il Libro <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}