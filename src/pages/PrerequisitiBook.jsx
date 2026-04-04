import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { GraduationCap, Sparkles, Loader2, CheckCircle2, ArrowRight, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { value: 'italiano', flag: '🇮🇹', name: 'Italiano' },
  { value: 'inglese', flag: '🇬🇧', name: 'English' },
  { value: 'tedesco', flag: '🇩🇪', name: 'Deutsch' },
];

const MODES = [
  { value: 'completo', label: '📚 Libro Completo', desc: 'Tutti i prerequisiti in un unico libro' },
  { value: 'personalizzato', label: '✏️ Tema Libero', desc: 'Scrivo io cosa deve contenere il libro' },
];

const PREREQUISITE_AREAS = [
  {
    value: 'grafomotorio',
    label: '✏️ Grafomotorio',
    desc: 'Tracciare linee, curve, zigzag, cerchi — pregrafismo',
    examples: ['Traccia la linea tratteggiata', 'Completa il disegno', 'Colora dentro i bordi'],
  },
  {
    value: 'logico',
    label: '🧩 Logico',
    desc: 'Sequenze, classificazione, corrispondenze, seriazioni',
    examples: ['Cosa viene dopo?', 'Trova il diverso', 'Collega uguale a uguale'],
  },
  {
    value: 'linguistico',
    label: '🔤 Linguistico',
    desc: 'Riconoscere lettere, suoni iniziali, sillabe, parole',
    examples: ['Cerchia la lettera A', 'Quale parola inizia con B?', 'Conta le sillabe'],
  },
  {
    value: 'matematico',
    label: '🔢 Matematico',
    desc: 'Quantità, numeri 1-10, più/meno, forme geometriche',
    examples: ['Conta e scrivi il numero', 'Quale gruppo ha più elementi?', 'Disegna 5 stelle'],
  },
  {
    value: 'attenzione',
    label: '🎯 Attenzione e Memoria',
    desc: 'Trova le differenze, labirinti, memoria visiva',
    examples: ['Trova le 5 differenze', 'Esci dal labirinto', 'Cosa manca nel disegno?'],
  },
];

const PAGE_OPTIONS = [
  { value: 40, label: '40 pagine', desc: 'Introduttivo — 1-2 aree' },
  { value: 60, label: '60 pagine', desc: 'Standard — 3-4 aree' },
  { value: 80, label: '80 pagine', desc: 'Completo — tutte le aree' },
  { value: 100, label: '100 pagine', desc: 'Premium — tutte le aree con progressione' },
];

const steps = [
  { id: 1, label: 'Metadati & Pagine' },
  { id: 2, label: 'Copertina Frontale' },
  { id: 3, label: 'Copertina Posteriore' },
  { id: 4, label: 'Illustrazioni' },
  { id: 5, label: 'Finalizzazione' },
];

export default function PrerequisitiBook() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState('config');
  const [selectedLang, setSelectedLang] = useState('italiano');
  const [mode, setMode] = useState('completo');
  const [customContent, setCustomContent] = useState('');
  const [selectedAreas, setSelectedAreas] = useState(['grafomotorio', 'logico', 'linguistico', 'matematico', 'attenzione']);
  const [numPages, setNumPages] = useState(60);
  const [progressione, setProgressione] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDone, setStepDone] = useState([]);
  const [log, setLog] = useState([]);
  const [resultBookId, setResultBookId] = useState(null);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const toggleArea = (val) => {
    setSelectedAreas(prev =>
      prev.includes(val) ? prev.filter(a => a !== val) : [...prev, val]
    );
  };

  const reset = () => {
    setPhase('config');
    setResultBookId(null);
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
  };

  const generateBook = async () => {
    if (selectedAreas.length === 0) { toast.error('Seleziona almeno un\'area!'); return; }

    setPhase('generating');
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
    setResultBookId(null);

    const langName = LANGUAGES.find(l => l.value === selectedLang)?.name || 'Italian';

    // STEP 1 — Metadata + page subjects
    setCurrentStep(1);
    addLog('📝 Generando metadati e struttura del libro...');

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a professional Italian early childhood education expert and Amazon KDP publisher.

CRITICAL LANGUAGE RULE: Generate ALL text — titles, instructions, exercise descriptions, page subjects, labels — EXCLUSIVELY in ${langName}. No mixing of languages. No English words if language is Italian. No Italian words if language is English. Every single word must be in ${langName} only.

IMPORTANT RULES FOR PAGE SUBJECTS:
- Every exercise must be doable by a child aged 5-6 years WITHOUT adult help reading
- Each page must have MAXIMUM 1 clear simple task
- NO writing exercises (children this age cannot write)
- NO reading exercises (children this age cannot read)
- Only visual tasks: trace, circle, match, count, color, find, sort
- Keep descriptions SHORT: maximum 15 words per subject
- NO complex multi-step exercises
- All text ONLY in ${langName}
- Never generate empty or incomplete subjects

Create a complete educational workbook for children aged 5-6 years (last year of kindergarten) to prepare them for primary school.

${customContent ? `SPECIFIC INSTRUCTIONS FROM THE AUTHOR: ${customContent}` : ''}

Selected prerequisite areas: ${selectedAreas.join(', ')}
Language: ${langName}
Total pages: ${numPages}
Difficulty progression: ${progressione ? 'yes — start easy, gradually increase difficulty' : 'mixed'}

Generate:
- titolo: professional educational title, Amazon KDP SEO optimized
- sottotitolo: descriptive subtitle mentioning the prerequisite areas
- descrizione: 250 words persuasive Amazon description mentioning teachers, parents, kindergarten, primary school preparation
- keywords: 7 SEO keywords (include: prerequisiti scuola primaria, workbook bambini 5 anni, esercizi prescolare)

IMPORTANT: The title must NEVER contain "da colorare", "coloring book", or any reference to coloring. This is a professional educational prerequisite workbook for kindergarten children.
- introduzione_maestra: 1 page introduction for teachers explaining how to use the book
- introduzione_genitori: 1 page introduction for parents
- pagine: array of exactly ${numPages} page descriptions, each containing:
  * area: which prerequisite area (grafomotorio/logico/linguistico/matematico/attenzione)
  * titolo_pagina: short page title shown at top (es: "Traccia il percorso!")
  * istruzione: clear instruction for the child (es: "Aiuta il coniglietto a trovare la strada!")
  * descrizione_esercizio: detailed description of the exercise and illustration needed
  * livello: 1=facile, 2=medio, 3=difficile
  * materiale_necessario: what the child needs (es: "matita, pastelli")`,
      response_json_schema: {
        type: 'object',
        properties: {
          titolo: { type: 'string' },
          sottotitolo: { type: 'string' },
          descrizione: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          introduzione_maestra: { type: 'string' },
          introduzione_genitori: { type: 'string' },
          pagine: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                area: { type: 'string' },
                titolo_pagina: { type: 'string' },
                istruzione: { type: 'string' },
                descrizione_esercizio: { type: 'string' },
                livello: { type: 'number' },
                materiale_necessario: { type: 'string' },
              },
            },
          },
        },
      },
    });

    const bookMeta = res;
    if (!bookMeta.titolo) {
      const areeLabel = selectedAreas.join(', ');
      bookMeta.titolo = `Workbook Prerequisiti ${areeLabel} — Bambini 5-6 Anni`;
    }
    const rawPagine = (bookMeta.pagine || []).slice(0, numPages);
    const pagine = rawPagine.filter(p =>
      p.descrizione_esercizio && p.descrizione_esercizio.trim().length > 10
    );
    addLog(`✅ Titolo: "${bookMeta.titolo}" — ${pagine.length} pagine valide (filtrate da ${rawPagine.length})`);
    setStepDone(p => [...p, 1]);

    // Create book record
    const book = await base44.entities.Book.create({
      titolo: bookMeta.titolo,
      sottotitolo: bookMeta.sottotitolo || '',
      descrizione: bookMeta.descrizione || '',
      categoria: 'prerequisiti',
      fascia_eta: '5-6 anni',
      numero_pagine: pagine.length,
      formato: '8.5x11',
      stile: 'educativo',
      stato: 'in_lavorazione',
      lingua: selectedLang,
      keywords: bookMeta.keywords || [],
      note: `Aree: ${selectedAreas.join(', ')}${customContent ? ' | Tema: ' + customContent : ''}`,
    });

    // STEP 2 — Front cover
    setCurrentStep(2);
    addLog('🎨 Generando copertina frontale...');
    const frontPrompt = `Professional Amazon KDP EDUCATIONAL WORKBOOK cover. Portrait 8.5x11 inches.
Title: "${bookMeta.titolo}".
Subtitle: "${bookMeta.sottotitolo}".
This is a PREREQUISITE WORKBOOK — NOT a coloring book.
Style: bright, colorful, professional educational book cover.
Show cute kawaii children characters happily doing school activities (writing, counting, reading, learning).
Include visual elements representing: ${selectedAreas.join(', ')}.
Large bold title prominently displayed at top.
Subtitle clearly visible below title.
Age badge "5-6 anni" in corner.
Publisher name "Piccoli Artisti Edizioni" at bottom.
Colorful professional educational border.
Fill every pixel edge to edge. No white spaces. 300 DPI RGB.
CRITICAL: Do NOT write "Libro da Colorare" anywhere — this is an educational workbook.
DO NOT DRAW: barcode, ISBN, QR code, white boxes, "coloring book" text.`;
    const frontResult = await base44.integrations.Core.GenerateImage({ prompt: frontPrompt });
    await base44.entities.Book.update(book.id, { copertina_fronte_url: frontResult.url });
    addLog('✅ Copertina frontale generata!');
    setStepDone(p => [...p, 2]);

    // STEP 3 — Back cover
    setCurrentStep(3);
    addLog('🎨 Generando copertina posteriore...');
    const backPrompt = `Amazon KDP EDUCATIONAL WORKBOOK back cover. Portrait 8.5x11.
Same kawaii educational style as front. Prerequisite workbook for children 5-6 years.
Different scene but matching art style — children learning together.
Full-page colorful kawaii illustration edge to edge.
No white spaces. No barcode. No text. 300 DPI RGB.`;
    const backResult = await base44.integrations.Core.GenerateImage({ prompt: backPrompt });
    await base44.entities.Book.update(book.id, { copertina_retro_url: backResult.url, stato: 'copertina_pronta' });
    addLog('✅ Copertina posteriore generata!');
    setStepDone(p => [...p, 3]);

    // STEP 4 — Page illustrations
    setCurrentStep(4);
    addLog(`🖼️ Generando ${pagine.length} illustrazioni di esercizi...`);

    const CHUNK = 10;
    for (let c = 0; c < pagine.length; c += CHUNK) {
      const chunk = pagine.slice(c, c + CHUNK).map((p, j) => ({
        book_id: book.id,
        soggetto: (`[${p.area}] ${p.titolo_pagina} — ${p.descrizione_esercizio}`).trim() || `Pagina ${c + j + 1}`,
        numero_pagina: c + j + 1,
        stato: 'da_generare',
      })).filter(p => p.soggetto.length > 5);
      await base44.entities.BookPage.bulkCreate(chunk);
    }
    await base44.entities.Book.update(book.id, { numero_pagine: pagine.length });

    const allPages = await base44.entities.BookPage.filter({ book_id: book.id }, 'numero_pagina', 200);

    for (let i = 0; i < pagine.length; i++) {
      const pagina = pagine[i];
      addLog(`🖌️ ${i + 1}/${pagine.length}: [${pagina.area}] ${pagina.titolo_pagina}`);

      const pagePrompt = `Simple clean educational children's book page illustration for ${langName}.
Exercise type: ${pagina.area}
Subject: ${pagina.titolo_pagina}
Instruction for child: "${pagina.istruzione}"

PAGE LAYOUT (strict):
- TOP 30%: ONE single simple kawaii character or object — clean white background, NO background scenery, NO decorations
- MIDDLE 55%: Clean exercise area with simple bold elements:
  * Lines must be THICK and CLEAR (minimum 4px)
  * Shapes must be LARGE and SIMPLE (circles, squares, basic animals)
  * Maximum 5-6 elements on the page — never crowded
  * Dotted lines for tracing must be clearly visible and well spaced
  * Numbers must be LARGE and in a simple clear font
  * Exercise boxes must have thick clear borders
- BOTTOM 15%: Simple instruction text in large clear font + difficulty dots

STYLE RULES — MANDATORY:
- Pure WHITE background everywhere
- Maximum 3 simple flat colors total
- NO gradients, NO shadows, NO textures, NO patterns
- NO complex backgrounds, NO scenery, NO multiple characters
- NO decorative borders, NO frames, NO ornaments
- Lines must be simple, bold, and clearly visible
- Think "simple kindergarten worksheet" not "artistic illustration"
- Similar to simple Montessori or Tratto Allegro style worksheets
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
    addLog(`✅ ${pagine.length} illustrazioni completate!`);
    setStepDone(p => [...p, 4]);

    // STEP 5 — Finalize
    setCurrentStep(5);
    await base44.entities.Book.update(book.id, { stato: 'pronto_kdp' });
    setStepDone(p => [...p, 5]);
    setResultBookId(book.id);
    queryClient.invalidateQueries({ queryKey: ['books'] });
    addLog('🎉 Libro Prerequisiti completato e pronto per Amazon KDP!');
    toast.success('Libro Prerequisiti creato con successo!');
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
              <GraduationCap className="w-4 h-4" /> Scuola dell'Infanzia → Scuola Primaria
            </div>
            <h1 className="text-4xl font-heading font-bold">🎓 Crea Libro Prerequisiti</h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Workbook professionale per bambini 5-6 anni — pronto per Amazon KDP
            </p>
          </div>

          {/* Language */}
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

          {/* Mode */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">📋 Modalità</h2>
            <div className="grid grid-cols-2 gap-3">
              {MODES.map(m => (
                <button
                  key={m.value}
                  onClick={() => setMode(m.value)}
                  className={cn(
                    'p-4 rounded-xl border-2 text-left transition-all',
                    mode === m.value
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <p className={cn('font-heading font-bold', mode === m.value ? 'text-primary' : '')}>{m.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Custom content */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-2">
              💬 {mode === 'personalizzato' ? 'Descrivi il contenuto del libro' : 'Istruzioni aggiuntive (opzionale)'}
            </h2>
            <Textarea
              value={customContent}
              onChange={e => setCustomContent(e.target.value)}
              placeholder="Es: Voglio un libro con esercizi di pregrafismo, riconoscimento delle lettere maiuscole e counting fino a 10 con illustrazioni di animali kawaii..."
              rows={4}
              className="rounded-xl"
            />
          </div>

          {/* Prerequisite areas */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">🏫 Aree Prerequisito</h2>
            <div className="space-y-3">
              {PREREQUISITE_AREAS.map(area => (
                <button
                  key={area.value}
                  onClick={() => toggleArea(area.value)}
                  className={cn(
                    'w-full p-4 rounded-xl border-2 text-left transition-all flex items-start gap-4',
                    selectedAreas.includes(area.value)
                      ? 'border-primary bg-primary/5 shadow-sm'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <div className={cn(
                    'w-5 h-5 rounded border-2 flex-shrink-0 mt-0.5 flex items-center justify-center',
                    selectedAreas.includes(area.value) ? 'border-primary bg-primary' : 'border-muted-foreground'
                  )}>
                    {selectedAreas.includes(area.value) && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn('font-heading font-semibold', selectedAreas.includes(area.value) ? 'text-primary' : '')}>{area.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{area.desc}</p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {area.examples.map(ex => (
                        <Badge key={ex} variant="outline" className="text-[10px] px-1.5 py-0">{ex}</Badge>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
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

          {/* Progressione */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50 border border-border">
            <Switch checked={progressione} onCheckedChange={setProgressione} />
            <div>
              <p className="font-medium text-sm">Progressione difficoltà (facile → difficile)</p>
              <p className="text-xs text-muted-foreground">Gli esercizi inizieranno semplici e aumenteranno gradualmente</p>
            </div>
          </div>

          {/* Info card */}
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-l-blue-400">
            <div className="flex gap-3">
              <Lightbulb className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold text-sm text-blue-800 mb-2">🎓 Perché i libri prerequisiti vendono bene su KDP:</p>
                <div className="space-y-1">
                  {[
                    '✅ Target preciso: maestre scuola infanzia + genitori',
                    '✅ Prezzo premium: $16.99-$24.99',
                    '✅ Poca concorrenza su Amazon Italia',
                    '✅ Mercato scuole: acquisti multipli per classe',
                    '✅ Sempre richiesti: ogni anno nuovi bambini iniziano la scuola',
                    '✅ Puoi creare serie per ogni area (grafomotorio Vol.1, Vol.2...)',
                  ].map(item => (
                    <p key={item} className="text-xs text-blue-700">{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* CTA */}
          <div className="flex justify-center pb-4">
            <Button
              onClick={generateBook}
              disabled={selectedAreas.length === 0}
              size="lg"
              className="gap-3 px-8 py-6 text-lg rounded-2xl shadow-xl shadow-primary/30 font-heading"
            >
              <GraduationCap className="w-5 h-5" />
              🎓 Genera Libro Prerequisiti ({numPages} pagine)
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
            <p className="text-muted-foreground text-sm mt-1">L'AI sta costruendo il tuo workbook educativo professionale</p>
          </div>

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

          <div className="bg-muted/50 rounded-xl p-4 space-y-1.5 max-h-56 overflow-y-auto">
            {log.map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
            <p className="text-xs text-primary font-mono animate-pulse">▌</p>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Non chiudere questa pagina. La generazione può richiedere fino a {numPages <= 40 ? '30' : numPages <= 60 ? '45' : numPages <= 80 ? '60' : '75'} minuti.
          </p>
        </Card>
      )}

      {/* ── DONE ── */}
      {phase === 'done' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-green-700">Workbook Prerequisiti Pronto! 🎉</h2>
          <p className="text-muted-foreground mt-2 mb-6">
            Il tuo libro educativo è completo con {numPages} pagine di esercizi e copertine professionali!
          </p>
          <div className="bg-muted/50 rounded-xl p-4 mb-6 text-left max-h-40 overflow-y-auto">
            {log.slice(-10).map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
          </div>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={reset} className="rounded-xl">Crea un Altro</Button>
            <Button onClick={() => navigate(`/libri/${resultBookId}`)} className="gap-2 rounded-xl shadow-lg shadow-primary/25">
              Apri il Libro <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}