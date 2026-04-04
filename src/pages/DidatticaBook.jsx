import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Sparkles, Loader2, CheckCircle2, ArrowRight, ArrowLeft, ChevronRight, Lightbulb, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { value: 'italiano', flag: '🇮🇹', name: 'Italiano' },
  { value: 'inglese', flag: '🇬🇧', name: 'English' },
  { value: 'tedesco', flag: '🇩🇪', name: 'Deutsch' },
];

const AGE_RANGES = [
  { value: '3', label: '3 anni', desc: 'Forme, colori, animali base' },
  { value: '4', label: '4 anni', desc: 'Alfabeto, numeri 1-10, parole' },
  { value: '5', label: '5 anni', desc: 'Numeri 1-20, frasi semplici, logica' },
  { value: '3-5', label: '3-5 anni', desc: 'Contenuto progressivo per tutte le età' },
];

const DIDACTIC_TYPES = [
  { value: 'alfabeto', label: '🔤 Alfabeto', desc: 'Imparo le lettere A-Z con immagini kawaii' },
  { value: 'numeri', label: '🔢 Numeri', desc: 'Imparo i numeri 1-20 con oggetti da contare' },
  { value: 'colori', label: '🎨 Colori', desc: 'Imparo i colori con oggetti colorati' },
  { value: 'forme', label: '⭐ Forme', desc: 'Cerchio, quadrato, triangolo e altre forme' },
  { value: 'animali', label: '🐾 Animali', desc: 'Imparo gli animali con nomi IT/EN' },
  { value: 'stagioni', label: '🍂 Stagioni', desc: 'Primavera, Estate, Autunno, Inverno' },
  { value: 'mestieri', label: '👨‍🚒 Mestieri', desc: 'Pompiere, dottore, cuoco e altri lavori' },
  { value: 'emozioni', label: '😊 Emozioni', desc: 'Felice, triste, arrabbiato, sorpreso' },
  { value: 'corpo', label: '🧒 Corpo Umano', desc: 'Testa, braccia, gambe e parti del corpo' },
  { value: 'contrari', label: '↔️ Contrari', desc: 'Grande/piccolo, alto/basso, veloce/lento' },
  { value: 'personalizzato', label: '✏️ Tema Libero', desc: 'Scrivi tu il tema che vuoi' },
];

const PAGE_OPTIONS = [
  { value: 26, label: '26 pagine', desc: 'Una pagina per lettera (Alfabeto)' },
  { value: 40, label: '40 pagine', desc: 'Ideale per numeri e forme' },
  { value: 60, label: '60 pagine', desc: 'Contenuto completo e dettagliato' },
  { value: 80, label: '80 pagine', desc: 'Premium con esercizi e attività' },
];

const steps = [
  { id: 1, label: 'Metadati & Soggetti' },
  { id: 2, label: 'Copertina Frontale' },
  { id: 3, label: 'Copertina Posteriore' },
  { id: 4, label: 'Illustrazioni' },
  { id: 5, label: 'Finalizzazione' },
];

export default function DidatticaBook() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState('config'); // config | generating | done
  const [selectedLang, setSelectedLang] = useState('italiano');
  const [ageRange, setAgeRange] = useState('3-5');
  const [bookType, setBookType] = useState(null);
  const [customTheme, setCustomTheme] = useState('');
  const [numPages, setNumPages] = useState(40);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDone, setStepDone] = useState([]);
  const [log, setLog] = useState([]);
  const [resultBookId, setResultBookId] = useState(null);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const reset = () => {
    setPhase('config');
    setBookType(null);
    setCustomTheme('');
    setResultBookId(null);
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
  };

  const generateBook = async () => {
    if (!bookType) { toast.error('Seleziona un tipo di libro!'); return; }
    if (bookType === 'personalizzato' && !customTheme.trim()) { toast.error('Inserisci un tema!'); return; }

    setPhase('generating');
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
    setResultBookId(null);

    const langName = LANGUAGES.find(l => l.value === selectedLang)?.name || 'Italian';
    const topic = bookType === 'personalizzato' ? customTheme.trim() : bookType;

    // STEP 1 — Metadata + subjects
    setCurrentStep(1);
    addLog('📝 Generando metadati e soggetti educativi...');

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are an Amazon KDP expert in children's educational books.
Create metadata for a didactic book for children aged ${ageRange} years.
Topic: "${topic}".
Language: ${langName}.

CRITICAL LANGUAGE RULE: Generate ALL text — titles, instructions, exercise descriptions, page subjects, labels — EXCLUSIVELY in ${langName}. No mixing of languages. Every single word must be in ${langName} only.

IMPORTANT RULES FOR PAGE SUBJECTS:
- Every exercise must be doable by a child aged 4-6 years WITHOUT adult help reading
- Each page must have MAXIMUM 1 clear simple task
- NO writing exercises (children this age cannot write)
- NO reading exercises (children this age cannot read)
- Only visual tasks: trace, circle, match, count, color, find, sort
- Keep descriptions SHORT: maximum 15 words per subject
- NO complex multi-step exercises
- All text ONLY in ${langName}
- Never generate empty or incomplete subjects

Generate:
- titolo: catchy educational title, KDP SEO optimized (max 80 chars)
- sottotitolo: descriptive subtitle max 100 chars
- descrizione: 200-250 words persuasive Amazon description in ${langName}
- keywords: 7 relevant keywords in ${langName}
- soggetti: array of exactly ${numPages} educational page subjects, each describing ONE educational concept with a kawaii illustration. Format: "Lettera A — Una mela kawaii con la A maiuscola" or "Numero 3 — Tre gattini kawaii da contare"`,
      response_json_schema: {
        type: 'object',
        properties: {
          titolo: { type: 'string' },
          sottotitolo: { type: 'string' },
          descrizione: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          soggetti: { type: 'array', items: { type: 'string' } },
        },
      },
    });

    const bookMeta = res;
    const rawSoggetti = (bookMeta.soggetti || []).slice(0, numPages);
    const soggetti = rawSoggetti.filter(s => s && s.trim().length > 10);
    addLog(`✅ Titolo: "${bookMeta.titolo}" — ${soggetti.length} soggetti validi (filtrati da ${rawSoggetti.length})`);
    setStepDone(p => [...p, 1]);

    // Create book record
    const book = await base44.entities.Book.create({
      titolo: bookMeta.titolo,
      sottotitolo: bookMeta.sottotitolo || '',
      descrizione: bookMeta.descrizione || '',
      categoria: 'didattico',
      fascia_eta: ageRange === '3-5' ? '2-5 anni' : `${ageRange} anni`,
      numero_pagine: soggetti.length,
      formato: '8.5x11',
      stile: 'bold_easy',
      stato: 'in_lavorazione',
      lingua: selectedLang,
      keywords: bookMeta.keywords || [],
    });

    // STEP 2 — Front cover
    setCurrentStep(2);
    addLog('🎨 Generando copertina frontale...');
    const frontPrompt = `Professional Amazon KDP EDUCATIONAL children's book FRONT COVER. Portrait 8.5x11.
Title: "${bookMeta.titolo}".
Topic: ${topic} for children aged ${ageRange} years.
Style: bright kawaii cartoon, educational and fun.
Show cute kawaii characters learning/interacting with the topic.
Large bold title at top. Colorful decorative border.
Age badge "${ageRange} anni" visible.
Fill every pixel edge to edge. No white spaces. 300 DPI RGB.
DO NOT DRAW: barcode, ISBN, QR code, white boxes.`;
    const frontResult = await base44.integrations.Core.GenerateImage({ prompt: frontPrompt });
    await base44.entities.Book.update(book.id, { copertina_fronte_url: frontResult.url });
    addLog('✅ Copertina frontale generata!');
    setStepDone(p => [...p, 2]);

    // STEP 3 — Back cover
    setCurrentStep(3);
    addLog('🎨 Generando copertina posteriore...');
    const backPrompt = `Amazon KDP EDUCATIONAL children's book BACK COVER. Portrait 8.5x11.
Same kawaii educational style as front. Topic: ${topic}.
Different scene but matching art style.
Full-page colorful kawaii illustration edge to edge.
No white spaces. No barcode. No text. 300 DPI RGB.`;
    const backResult = await base44.integrations.Core.GenerateImage({ prompt: backPrompt });
    await base44.entities.Book.update(book.id, { copertina_retro_url: backResult.url, stato: 'copertina_pronta' });
    addLog('✅ Copertina posteriore generata!');
    setStepDone(p => [...p, 3]);

    // STEP 4 — Pages
    setCurrentStep(4);
    addLog(`🖼️ Generando ${soggetti.length} illustrazioni educative...`);

    const CHUNK = 10;
    for (let c = 0; c < soggetti.length; c += CHUNK) {
      const chunk = soggetti.slice(c, c + CHUNK).map((s, j) => ({
        book_id: book.id,
        soggetto: (s || `Pagina ${c + j + 1}`).trim(),
        numero_pagina: c + j + 1,
        stato: 'da_generare',
      })).filter(p => p.soggetto.length > 5);
      await base44.entities.BookPage.bulkCreate(chunk);
    }
    await base44.entities.Book.update(book.id, { numero_pagine: soggetti.length });

    const allPages = await base44.entities.BookPage.filter({ book_id: book.id }, 'numero_pagina', 200);

    for (let i = 0; i < soggetti.length; i++) {
      const soggetto = soggetti[i];
      addLog(`🖌️ ${i + 1}/${soggetti.length}: ${soggetto}`);

      const pagePrompt = `Simple clean educational children's book page illustration for ${langName}.
Exercise type: didattico
Subject: ${soggetto}

PAGE LAYOUT (strict):
- TOP 30%: ONE single simple kawaii character or object — clean white background, NO background scenery, NO decorations
- MIDDLE 55%: Clean exercise area with simple bold elements:
  * Lines must be THICK and CLEAR (minimum 4px)
  * Shapes must be LARGE and SIMPLE (circles, squares, basic animals)
  * Maximum 5-6 elements on the page — never crowded
  * Dotted lines for tracing must be clearly visible and well spaced
  * Numbers must be LARGE and in a simple clear font
  * Exercise boxes must have thick clear borders
- BOTTOM 15%: Simple text label in large clear font showing the word/concept

STYLE RULES — MANDATORY:
- Pure WHITE background everywhere
- Maximum 3 simple flat colors total
- NO gradients, NO shadows, NO textures, NO patterns
- NO complex backgrounds, NO scenery, NO multiple characters
- NO decorative borders, NO frames, NO ornaments
- Lines must be simple, bold, and clearly visible
- Think "simple kindergarten worksheet" not "artistic illustration"
- Similar to simple Montessori style worksheets
- 300 DPI, black outlines, clean and minimal`;

      const imgResult = await base44.integrations.Core.GenerateImage({ prompt: pagePrompt });
      const pageRecord = allPages.find(p => p.numero_pagina === i + 1);
      if (pageRecord) {
        await base44.entities.BookPage.update(pageRecord.id, {
          immagine_url: imgResult.url,
          stato: 'generata',
          prompt_usato: pagePrompt,
        });
      }
    }
    addLog(`✅ ${soggetti.length} illustrazioni completate!`);
    setStepDone(p => [...p, 4]);

    // STEP 5 — Finalize
    setCurrentStep(5);
    await base44.entities.Book.update(book.id, { stato: 'pronto_kdp' });
    setStepDone(p => [...p, 5]);
    setResultBookId(book.id);
    queryClient.invalidateQueries({ queryKey: ['books'] });
    addLog('🎉 Libro didattico completato e pronto per Amazon KDP!');
    toast.success('Libro didattico creato con successo!');
    setPhase('done');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* ── CONFIG ── */}
      {phase === 'config' && (
        <>
          {/* Header */}
          <div className="text-center py-4">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
              <BookOpen className="w-4 h-4" /> Libri Educativi KDP
            </div>
            <h1 className="text-4xl font-heading font-bold">📚 Crea Libro Didattico</h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Libri educativi per bambini 3-5 anni — ottimizzati per Amazon KDP
            </p>
          </div>

          {/* Language selector */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">🌍 Lingua del Libro</h2>
            <div className="flex gap-3 flex-wrap">
              {LANGUAGES.map(lang => (
                <button
                  key={lang.value}
                  onClick={() => setSelectedLang(lang.value)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all font-medium',
                    selectedLang === lang.value
                      ? 'border-primary bg-primary/8 text-primary shadow-sm'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <span className="text-xl">{lang.flag}</span>
                  <span className="text-sm">{lang.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Age range */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">👶 Fascia d'Età</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {AGE_RANGES.map(age => (
                <button
                  key={age.value}
                  onClick={() => setAgeRange(age.value)}
                  className={cn(
                    'p-4 rounded-xl border-2 text-left transition-all',
                    ageRange === age.value
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <p className={cn('font-heading font-bold text-base', ageRange === age.value ? 'text-primary' : '')}>{age.label}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">{age.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Book type */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">📖 Tipo di Libro</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {DIDACTIC_TYPES.map(type => (
                <button
                  key={type.value}
                  onClick={() => setBookType(type.value)}
                  className={cn(
                    'p-4 rounded-xl border-2 text-left transition-all hover:shadow-md',
                    bookType === type.value
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <p className="font-heading font-semibold text-sm">{type.label}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">{type.desc}</p>
                  {bookType === type.value && (
                    <span className="inline-flex items-center gap-1 mt-2 text-[10px] text-primary font-medium">
                      <CheckCircle2 className="w-3 h-3" /> Selezionato
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Custom theme */}
            {bookType === 'personalizzato' && (
              <div className="mt-4">
                <Input
                  value={customTheme}
                  onChange={e => setCustomTheme(e.target.value)}
                  placeholder="Es: I mezzi di trasporto, Il cibo sano, Le piante..."
                  className="rounded-xl h-11"
                />
              </div>
            )}
          </div>

          {/* Page count */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">📄 Numero di Pagine</h2>
            <div className="flex flex-wrap gap-3">
              {PAGE_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setNumPages(opt.value)}
                  className={cn(
                    'px-5 py-3 rounded-xl border-2 text-left transition-all',
                    numPages === opt.value
                      ? 'border-primary bg-primary text-primary-foreground shadow-md'
                      : 'border-border bg-card hover:border-primary/50'
                  )}
                >
                  <span className="font-heading font-bold text-base block">{opt.label}</span>
                  <span className={cn('text-xs block mt-0.5', numPages === opt.value ? 'opacity-80' : 'text-muted-foreground')}>{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Info card */}
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-r from-amber-50 to-yellow-50 border-l-4 border-l-amber-400">
            <div className="flex gap-3">
              <Lightbulb className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold text-sm text-amber-800 mb-2">💡 I libri didattici su Amazon KDP:</p>
                <div className="space-y-1">
                  {[
                    '✅ Prezzo medio $14.99-$19.99 (più alto dei libri da colorare)',
                    '✅ Mercato genitori + maestre = doppio target',
                    '✅ Versione bilingue IT/EN molto richiesta',
                    '✅ Poca concorrenza nella nicchia kawaii educativa',
                    '✅ Ottimo per serie (Alfabeto Vol.1, Numeri Vol.1...)',
                  ].map(item => (
                    <p key={item} className="text-xs text-amber-700">{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* CTA */}
          <div className="flex justify-center pb-4">
            <Button
              onClick={generateBook}
              disabled={!bookType || (bookType === 'personalizzato' && !customTheme.trim())}
              size="lg"
              className="gap-3 px-8 py-6 text-lg rounded-2xl shadow-xl shadow-primary/30 font-heading"
            >
              <BookOpen className="w-5 h-5" />
              📚 Genera Libro Didattico ({numPages} pagine)
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        </>
      )}

      {/* ── GENERATING ── */}
      {phase === 'generating' && (
        <Card className="p-8 border-0 shadow-sm">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-float">
              <Sparkles className="w-8 h-8 text-primary animate-pulse" />
            </div>
            <h2 className="font-heading font-bold text-xl">Creazione in corso...</h2>
            <p className="text-muted-foreground text-sm mt-1">L'AI sta costruendo il tuo libro educativo completo</p>
          </div>

          {/* Steps */}
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {steps.map(step => {
              const done = stepDone.includes(step.id);
              const active = currentStep === step.id;
              return (
                <div key={step.id} className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all',
                  done ? 'bg-green-100 text-green-700' :
                  active ? 'bg-primary text-primary-foreground animate-pulse' :
                  'bg-muted text-muted-foreground'
                )}>
                  {done ? <CheckCircle2 className="w-3 h-3" /> : active ? <Loader2 className="w-3 h-3 animate-spin" /> : <span className="w-2.5 h-2.5 rounded-full bg-current opacity-30 inline-block" />}
                  {step.label}
                </div>
              );
            })}
          </div>

          {/* Log */}
          <div className="bg-muted/50 rounded-xl p-4 space-y-1.5 max-h-56 overflow-y-auto">
            {log.map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
            <p className="text-xs text-primary font-mono animate-pulse">▌</p>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Non chiudere questa pagina. La generazione può richiedere fino a {numPages <= 26 ? '20' : numPages <= 40 ? '30' : numPages <= 60 ? '45' : '60'} minuti.
          </p>
        </Card>
      )}

      {/* ── DONE ── */}
      {phase === 'done' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-green-700">Libro Didattico Pronto! 🎉</h2>
          <p className="text-muted-foreground mt-2 mb-6">
            Il tuo libro educativo è completo con {numPages} pagine illustrate e copertine professionali!
          </p>
          <div className="bg-muted/50 rounded-xl p-4 mb-6 text-left max-h-40 overflow-y-auto">
            {log.slice(-10).map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
          </div>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={reset} className="rounded-xl">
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