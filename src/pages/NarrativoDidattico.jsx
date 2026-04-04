import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Sparkles, Loader2, CheckCircle2, ArrowRight, Lightbulb, Wand2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { value: 'italiano', flag: '🇮🇹', name: 'Italiano' },
  { value: 'inglese', flag: '🇬🇧', name: 'English' },
  { value: 'tedesco', flag: '🇩🇪', name: 'Deutsch' },
  { value: 'francese', flag: '🇫🇷', name: 'Français' },
  { value: 'spagnolo', flag: '🇪🇸', name: 'Español' },
];

const PAGE_OPTIONS = [
  { value: 60, label: '60 pagine', desc: 'Standard — storia + 2 progetti completi' },
  { value: 70, label: '70 pagine', desc: 'Arricchito — storia + esercizi extra' },
  { value: 80, label: '80 pagine', desc: 'Premium — storia completa + 2 progetti + attività bonus' },
];

const STORY_STRUCTURES = [
  { value: 'avventura', label: '🗺️ Avventura', desc: 'I personaggi affrontano un viaggio o una missione' },
  { value: 'problema_soluzione', label: '💡 Problema e Soluzione', desc: 'I personaggi risolvono un problema insieme' },
  { value: 'stagioni', label: '🍂 Le Stagioni', desc: 'La storia segue il ciclo delle stagioni' },
  { value: 'amicizia', label: '💛 Amicizia', desc: "I personaggi imparano il valore dell'amicizia" },
];

const STEPS = [
  { id: 1, label: 'Struttura & Metadati' },
  { id: 2, label: 'Copertina Frontale' },
  { id: 3, label: 'Copertina Posteriore' },
  { id: 4, label: 'Illustrazioni' },
  { id: 5, label: 'Finalizzazione' },
];

export default function NarrativoDidattico() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState('config');
  const [selectedLang, setSelectedLang] = useState('italiano');
  const [customTheme, setCustomTheme] = useState('');
  const [mainCharacter, setMainCharacter] = useState('');
  const [secondaryCharacter, setSecondaryCharacter] = useState('');
  const [numPages, setNumPages] = useState(60);
  const [storyStructure, setStoryStructure] = useState('avventura');
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDone, setStepDone] = useState([]);
  const [log, setLog] = useState([]);
  const [resultBookId, setResultBookId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Auto-generate loading states
  const [loadingTheme, setLoadingTheme] = useState(false);
  const [loadingMain, setLoadingMain] = useState(false);
  const [loadingSecondary, setLoadingSecondary] = useState(false);

  const autoGenerateTheme = async () => {
    setLoadingTheme(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Genera UN'ambientazione originale e magica per un libro narrativo didattico per bambini di 4-6 anni. 
Deve essere fantasiosa, adatta alla scuola dell'infanzia, ispirata allo stile "Tratto Allegro" / "Ghiri e Goro nel Bosco".
Scrivi solo l'ambientazione in 2-3 frasi in italiano, senza titolo, senza introduzioni. 
Es: "Una fatina curiosa e un folletto dispettoso che vivono in un grande albero magico nel bosco incantato, dove ogni foglia nasconde un segreto..."`,
    });
    setCustomTheme(typeof res === 'string' ? res : res?.text || res?.content || '');
    setLoadingTheme(false);
  };

  const autoGenerateMain = async () => {
    setLoadingMain(true);
    const context = customTheme ? `Ambientazione: ${customTheme}.` : '';
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Crea UN personaggio principale originale per un libro per bambini 4-6 anni. ${context}
Scrivi solo il nome e una brevissima descrizione in italiano (es: "Lillo il draghetto verde con le ali dorate"). 
Nessuna introduzione, solo il personaggio.`,
    });
    setMainCharacter(typeof res === 'string' ? res : res?.text || res?.content || '');
    setLoadingMain(false);
  };

  const autoGenerateSecondary = async () => {
    setLoadingSecondary(true);
    const context = customTheme ? `Ambientazione: ${customTheme}.` : '';
    const mainCtx = mainCharacter ? `Personaggio principale: ${mainCharacter}.` : '';
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Crea UN personaggio secondario originale per un libro per bambini 4-6 anni. ${context} ${mainCtx}
Il personaggio secondario deve essere diverso dal principale e complementare.
Scrivi solo il nome e una brevissima descrizione in italiano (es: "Stella la civetta saggia dai grandi occhi dorati"). 
Nessuna introduzione, solo il personaggio.`,
    });
    setSecondaryCharacter(typeof res === 'string' ? res : res?.text || res?.content || '');
    setLoadingSecondary(false);
  };

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const reset = () => {
    setPhase('config');
    setResultBookId(null);
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
  };

  const getPagePrompt = (pagina) => {
    if (pagina.tipo === 'storia') {
      return `Simple children's story book page illustration for ${selectedLang}.
Scene: ${pagina.descrizione_illustrazione}
Main character: ${mainCharacter}

STYLE RULES — MANDATORY:
- ONE main character only, centered on page
- Simple flat colors, NO gradients, NO complex backgrounds
- Clean white or very light solid color background
- Character must be simple, rounded, kawaii but NOT complex
- Maximum 2-3 elements in the scene total
- Large empty white space at bottom (25% of page) for story text box
- Text box at bottom: simple rectangle with thin border
- NO crowded scenes, NO many characters, NO complex landscapes
- Simple, clean, professional educational book illustration
- 300 DPI`;
    }
    return `Simple clean educational children's book page illustration for ${selectedLang}.
Exercise type: ${pagina.tipo}
Subject: ${pagina.titolo_pagina}
Instruction for child: "${pagina.istruzione_bambino}"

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
  };

  const generateBook = async () => {
    if (!customTheme.trim()) { toast.error('Inserisci il tema del libro!'); return; }
    if (!mainCharacter.trim()) { toast.error('Inserisci il personaggio principale!'); return; }
    if (!secondaryCharacter.trim()) { toast.error('Inserisci il personaggio secondario!'); return; }

    setPhase('generating');
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
    setResultBookId(null);
    setErrorMsg(null);

    const langName = LANGUAGES.find(l => l.value === selectedLang)?.name || 'Italian';

    try {

    // STEP 1 — Metadata + structure
    setCurrentStep(1);
    addLog('📝 Generando struttura narrativa e metadati...');

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a professional Italian early childhood education expert specializing in narrative educational books for kindergarten children aged 4-6 years, inspired by the style of "Ghiri e Goro nel Bosco" by Tratto Allegro.

CRITICAL LANGUAGE RULE: Generate ALL text — titles, instructions, exercise descriptions, page subjects, labels — EXCLUSIVELY in ${langName}. No mixing of languages. No English words if language is Italian. No Italian words if language is English. Every single word must be in ${langName} only.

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

Create a complete narrative educational workbook with this structure:

THEME: ${customTheme}
MAIN CHARACTER: ${mainCharacter}
SECONDARY CHARACTER: ${secondaryCharacter}
STORY STRUCTURE: ${storyStructure}
LANGUAGE: ${langName}
TOTAL PAGES: ${numPages}

The book must include:

PART 1 — NARRATIVE THREAD (30% of pages):
A beautiful illustrated story featuring the characters. Each story page has:
- A short narrative text (3-5 simple sentences for 4-6 year olds)
- A full-page colorful illustration description
- A simple question for the child ("Cosa vedi nel disegno?")

PART 2 — PREGRAFISMO PROJECT (35% of pages):
Graphic motor exercises CONNECTED to the story. Each exercise page has:
- A brief story connection ("Aiuta ${mainCharacter} a...")
- The specific pregrafismo exercise (lines, curves, spirals, dotted paths, zigzag, loops)
- Progressive difficulty (easy → medium → hard)
- A colorful kawaii illustration as motivation

PART 3 — LOGICAL MATHEMATICAL PROJECT (35% of pages):
Logical and mathematical exercises CONNECTED to the story. Each exercise page has:
- A brief story connection ("${mainCharacter} ha bisogno del tuo aiuto per...")
- The specific exercise (counting 1-10, sorting by size, classifying by color/shape, sequences, correspondence one-to-one, more/less/equal)
- Progressive difficulty (easy → medium → hard)
- A colorful kawaii illustration

Generate:
- titolo: professional title inspired by "Ghiri e Goro" style (protagonist name + adventure). NEVER include "da colorare" or "coloring book".
- sottotitolo: mention both pregrafismo and logica matematica projects explicitly
- descrizione: 250 words Amazon description for teachers and parents
- keywords: 7 SEO keywords
- introduzione_educatori: 1 page professional introduction for teachers explaining the educational methodology
- introduzione_genitori: 1 page warm introduction for parents
- obiettivi_educativi: list of 8-10 specific educational objectives
- pagine: array of exactly ${numPages} pages, each with:
  * tipo: 'storia' | 'pregrafismo' | 'logica_matematica' | 'intro' | 'obiettivi'
  * numero: page number
  * titolo_pagina: page title
  * testo_narrativo: story text (only for tipo='storia')
  * istruzione_bambino: clear instruction for the child
  * descrizione_esercizio: detailed exercise description
  * descrizione_illustrazione: detailed illustration description for AI image generation
  * livello_difficolta: 1=facile, 2=medio, 3=difficile
  * collegamento_storia: how this exercise connects to the story narrative

IMPORTANT: The title must NEVER contain "da colorare", "coloring book", or any reference to coloring. This is a professional educational narrative workbook.`,
      response_json_schema: {
        type: 'object',
        properties: {
          titolo: { type: 'string' },
          sottotitolo: { type: 'string' },
          descrizione: { type: 'string' },
          keywords: { type: 'array', items: { type: 'string' } },
          introduzione_educatori: { type: 'string' },
          introduzione_genitori: { type: 'string' },
          obiettivi_educativi: { type: 'array', items: { type: 'string' } },
          pagine: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                tipo: { type: 'string' },
                numero: { type: 'number' },
                titolo_pagina: { type: 'string' },
                testo_narrativo: { type: 'string' },
                istruzione_bambino: { type: 'string' },
                descrizione_esercizio: { type: 'string' },
                descrizione_illustrazione: { type: 'string' },
                livello_difficolta: { type: 'number' },
                collegamento_storia: { type: 'string' },
              },
            },
          },
        },
      },
    });

    const bookMeta = res;
    if (!bookMeta.titolo) {
      bookMeta.titolo = `${mainCharacter} e ${secondaryCharacter} — Un'Avventura tra Pregrafismo e Logica`;
    }
    const rawPagine = (bookMeta.pagine || []).slice(0, numPages);
    const pagine = rawPagine.filter(p =>
      (p.descrizione_illustrazione && p.descrizione_illustrazione.trim().length > 10) ||
      (p.descrizione_esercizio && p.descrizione_esercizio.trim().length > 10)
    );
    addLog(`✅ Titolo: "${bookMeta.titolo}" — ${pagine.length} pagine valide (filtrate da ${rawPagine.length})`);
    setStepDone(p => [...p, 1]);

    // Create book record
    const book = await base44.entities.Book.create({
      titolo: bookMeta.titolo,
      sottotitolo: bookMeta.sottotitolo || '',
      descrizione: bookMeta.descrizione || '',
      categoria: 'narrativo_didattico',
      fascia_eta: '4-6 anni',
      numero_pagine: pagine.length,
      formato: '8.5x11',
      stile: 'educativo_narrativo',
      stato: 'in_lavorazione',
      lingua: selectedLang,
      keywords: bookMeta.keywords || [],
      note: `Personaggi: ${mainCharacter} e ${secondaryCharacter} | Tema: ${customTheme} | Struttura: ${storyStructure}`,
    });

    // STEP 2 — Front cover
    setCurrentStep(2);
    addLog('🎨 Generando copertina frontale...');
    const frontPrompt = `Professional Amazon KDP EDUCATIONAL NARRATIVE BOOK cover. Portrait 8.5x11 inches.
Title: "${bookMeta.titolo}".
Subtitle: "${bookMeta.sottotitolo}".
Main characters: ${mainCharacter} and ${secondaryCharacter}.
Theme: ${customTheme}.
Style: warm, magical, professional educational book cover — inspired by Italian kindergarten educational books like "Ghiri e Goro nel Bosco".
Show the two main characters in a magical scene related to the theme.
Warm inviting colors, kawaii but slightly more mature than toddler books.
Large elegant title at top. Subtitle visible. Age badge "4-6 anni" in corner.
Publisher "Piccoli Artisti Edizioni" at bottom.
Professional educational border with small decorative elements.
Fill every pixel. No white spaces. 300 DPI RGB.
CRITICAL: This is NOT a coloring book — do NOT write "da colorare" anywhere.
DO NOT DRAW: barcode, ISBN, QR code, white boxes.`;
    const frontResult = await base44.integrations.Core.GenerateImage({ prompt: frontPrompt });
    await base44.entities.Book.update(book.id, { copertina_fronte_url: frontResult.url });
    addLog('✅ Copertina frontale generata!');
    setStepDone(p => [...p, 2]);

    // STEP 3 — Back cover
    setCurrentStep(3);
    addLog('🎨 Generando copertina posteriore...');
    const backPrompt = `Amazon KDP EDUCATIONAL NARRATIVE BOOK back cover. Portrait 8.5x11.
Same warm magical style as front. Characters ${mainCharacter} and ${secondaryCharacter} in a calm, inviting scene.
Full-page colorful kawaii illustration edge to edge.
No white spaces. No barcode. No text. 300 DPI RGB.`;
    const backResult = await base44.integrations.Core.GenerateImage({ prompt: backPrompt });
    await base44.entities.Book.update(book.id, { copertina_retro_url: backResult.url, stato: 'copertina_pronta' });
    addLog('✅ Copertina posteriore generata!');
    setStepDone(p => [...p, 3]);

    // STEP 4 — Page illustrations
    setCurrentStep(4);
    addLog(`🖼️ Generando ${pagine.length} illustrazioni...`);

    const CHUNK = 10;
    for (let c = 0; c < pagine.length; c += CHUNK) {
      const chunk = pagine.slice(c, c + CHUNK).map((p, j) => ({
        book_id: book.id,
        soggetto: (`[${p.tipo}] ${p.titolo_pagina} — ${p.descrizione_esercizio || p.descrizione_illustrazione || ''}`).trim() || `Pagina ${c + j + 1}`,
        numero_pagina: c + j + 1,
        stato: 'da_generare',
      })).filter(p => p.soggetto.length > 5);
      await base44.entities.BookPage.bulkCreate(chunk);
    }
    await base44.entities.Book.update(book.id, { numero_pagine: pagine.length });

    const allPages = await base44.entities.BookPage.filter({ book_id: book.id }, 'numero_pagina', 200);

    for (let i = 0; i < pagine.length; i++) {
      const pagina = pagine[i];
      addLog(`🖌️ ${i + 1}/${pagine.length}: [${pagina.tipo}] ${pagina.titolo_pagina}`);
      const pagePrompt = getPagePrompt(pagina);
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
    addLog('🎉 Libro Narrativo Didattico completato e pronto per Amazon KDP!');
    toast.success('Libro Narrativo Didattico creato con successo!');
    setPhase('done');

    } catch (err) {
      const msg = err?.message || String(err);
      setErrorMsg(msg);
      addLog(`❌ ERRORE: ${msg}`);
      toast.error('Errore durante la generazione: ' + msg);
      setPhase('error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* ── CONFIG ── */}
      {phase === 'config' && (
        <>
          {/* Header */}
          <div className="text-center py-4">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
              <BookOpen className="w-4 h-4" /> Stile Tratto Allegro · Scuola dell'Infanzia
            </div>
            <h1 className="text-4xl font-heading font-bold">🌲 Crea Libro Narrativo Didattico</h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Storie con progetti di pregrafismo e logica matematica — stile Tratto Allegro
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

          {/* Theme */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="font-heading font-semibold text-lg">🎨 Tema e Ambientazione</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={autoGenerateTheme}
                disabled={loadingTheme}
                className="gap-2 rounded-xl border-primary/40 text-primary hover:bg-primary/5"
              >
                {loadingTheme ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                {loadingTheme ? 'Generando...' : '✨ Genera con AI'}
              </Button>
            </div>
            <Textarea
              value={customTheme}
              onChange={e => setCustomTheme(e.target.value)}
              placeholder="Scrivi tu l'ambientazione oppure clicca '✨ Genera con AI'...&#10;Es: Una volpe magica e un gufo saggio che vivono in un castello nel bosco incantato..."
              rows={3}
              className="rounded-xl"
            />
            {customTheme && (
              <button onClick={autoGenerateTheme} disabled={loadingTheme} className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 transition-colors">
                <RefreshCw className="w-3 h-3" /> Rigenera tema
              </button>
            )}
          </div>

          {/* Characters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>👤 Personaggio principale</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={autoGenerateMain}
                  disabled={loadingMain}
                  className="h-7 px-2 gap-1 text-xs text-primary hover:bg-primary/5"
                >
                  {loadingMain ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                  {loadingMain ? '...' : 'Auto'}
                </Button>
              </div>
              <Input
                value={mainCharacter}
                onChange={e => setMainCharacter(e.target.value)}
                placeholder="Es: Lillo il draghetto, Stella la fatina..."
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>👥 Personaggio secondario</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={autoGenerateSecondary}
                  disabled={loadingSecondary}
                  className="h-7 px-2 gap-1 text-xs text-primary hover:bg-primary/5"
                >
                  {loadingSecondary ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                  {loadingSecondary ? '...' : 'Auto'}
                </Button>
              </div>
              <Input
                value={secondaryCharacter}
                onChange={e => setSecondaryCharacter(e.target.value)}
                placeholder="Es: Pio il topolino, Luna la civetta..."
                className="rounded-xl"
              />
            </div>
          </div>

          {/* Story structure */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">📖 Struttura della Storia</h2>
            <div className="grid grid-cols-2 gap-3">
              {STORY_STRUCTURES.map(s => (
                <button
                  key={s.value}
                  onClick={() => setStoryStructure(s.value)}
                  className={cn(
                    'p-4 rounded-xl border-2 text-left transition-all',
                    storyStructure === s.value
                      ? 'border-primary bg-primary/5 shadow-md'
                      : 'border-border bg-card hover:border-primary/40'
                  )}
                >
                  <p className={cn('font-heading font-bold text-sm', storyStructure === s.value ? 'text-primary' : '')}>{s.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{s.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Projects info */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3">📚 Progetti Inclusi</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { label: '✏️ Progetto Pregrafismo', desc: 'Linee, curve, spirali, tratteggi collegati alla storia', color: 'border-blue-200 bg-blue-50' },
                { label: '🔢 Progetto Logico Matematico', desc: 'Quantità, seriazioni, classificazioni, forme collegate alla storia', color: 'border-green-200 bg-green-50' },
              ].map(p => (
                <div key={p.label} className={cn('p-4 rounded-xl border-2', p.color)}>
                  <p className="font-heading font-bold text-sm">{p.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">{p.desc}</p>
                  <Badge className="mt-2 bg-green-100 text-green-700 border-green-200 text-[10px]">✓ Sempre incluso</Badge>
                </div>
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

          {/* Info card */}
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-r from-green-50 to-emerald-50 border-l-4 border-l-green-500">
            <div className="flex gap-3">
              <Lightbulb className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold text-sm text-green-800 mb-2">🌲 Perché i libri narrativi didattici vendono bene:</p>
                <div className="space-y-1">
                  {[
                    '✅ Alta domanda: maestre scuola infanzia li cercano ogni anno',
                    '✅ Prezzo premium: $18.99-$24.99',
                    '✅ Unici su Amazon: pochissima concorrenza',
                    '✅ Mercato scuole: acquisti multipli per classe',
                    '✅ Ispirato a metodi collaudati (Tratto Allegro)',
                    '✅ Puoi creare serie con stessi personaggi (Vol.1 Bosco, Vol.2 Mare...)',
                    '✅ Usabile da maestre, genitori e logopedisti',
                  ].map(item => (
                    <p key={item} className="text-xs text-green-700">{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* CTA */}
          <div className="flex justify-center pb-4">
            <Button
              onClick={generateBook}
              disabled={!customTheme.trim() || !mainCharacter.trim() || !secondaryCharacter.trim()}
              size="lg"
              className="gap-3 px-8 py-6 text-lg rounded-2xl shadow-xl shadow-primary/30 font-heading"
            >
              <BookOpen className="w-5 h-5" />
              🌲 Genera Libro Narrativo Didattico ({numPages} pagine)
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
            <p className="text-muted-foreground text-sm mt-1">L'AI sta costruendo il tuo libro narrativo educativo professionale</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {STEPS.map(step => {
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
            Non chiudere questa pagina. La generazione può richiedere fino a {numPages <= 60 ? '45' : numPages <= 70 ? '55' : '70'} minuti.
          </p>
        </Card>
      )}

      {/* ── ERROR ── */}
      {phase === 'error' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-4xl">❌</span>
          </div>
          <h2 className="font-heading font-bold text-2xl text-red-700">Errore durante la generazione</h2>
          <p className="text-muted-foreground mt-2 mb-4 text-sm">Si è verificato un errore. Dettagli:</p>
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-left">
              <p className="text-xs text-red-700 font-mono break-all">{errorMsg}</p>
            </div>
          )}
          <div className="bg-muted/50 rounded-xl p-4 mb-6 text-left max-h-40 overflow-y-auto">
            {log.map((entry, i) => (
              <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>
            ))}
          </div>
          <Button onClick={reset} className="rounded-xl">Riprova</Button>
        </Card>
      )}

      {/* ── DONE ── */}
      {phase === 'done' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-green-700">Libro Narrativo Didattico Pronto! 🎉</h2>
          <p className="text-muted-foreground mt-2 mb-6">
            Il tuo libro educativo è completo con {numPages} pagine di storia, pregrafismo e logica matematica!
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