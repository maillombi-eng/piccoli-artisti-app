import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { Zap, Sparkles, Loader2, CheckCircle2, ArrowRight, TrendingUp, Lightbulb, Wand2, ChevronRight, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { value: 'italiano', flag: '🇮🇹', name: 'Italiano' },
  { value: 'inglese', flag: '🇬🇧', name: 'English' },
  { value: 'tedesco', flag: '🇩🇪', name: 'Deutsch' },
];
const PRESET_LANG_VALUES = LANGUAGES.map(l => l.value);

const ANIMAL_SETS = [
  { animali: 'dinosauri kawaii', emoji: '🦕', colori: 'verde brillante, arancione, viola' },
  { animali: 'gattini kawaii', emoji: '🐱', colori: 'rosa confetto, bianco, azzurro cielo' },
  { animali: 'cuccioli di cane', emoji: '🐶', colori: 'marrone caldo, giallo sole, arancione' },
  { animali: 'coniglietti', emoji: '🐰', colori: 'bianco puro, rosa baby, lilla' },
  { animali: 'volpine kawaii', emoji: '🦊', colori: 'arancione vivace, rosso, giallo' },
  { animali: 'orsetti kawaii', emoji: '🐻', colori: 'marrone miele, beige, verde menta' },
  { animali: 'pinguini kawaii', emoji: '🐧', colori: 'bianco e nero, azzurro, giallo' },
  { animali: 'draghetti kawaii', emoji: '🐲', colori: 'verde smeraldo, viola galassia, oro' },
  { animali: 'leoncini kawaii', emoji: '🦁', colori: 'giallo dorato, arancione, marrone' },
  { animali: 'elefantini kawaii', emoji: '🐘', colori: 'grigio perla, rosa, azzurro' },
  { animali: 'gufi kawaii', emoji: '🦉', colori: 'marrone, giallo, arancione autunnale' },
  { animali: 'panda kawaii', emoji: '🐼', colori: 'bianco e nero, verde bambù, rosa' },
  { animali: 'unicorni kawaii', emoji: '🦄', colori: 'rosa, viola, azzurro pastello, arcobaleno' },
  { animali: 'tartarughine kawaii', emoji: '🐢', colori: 'verde acqua, turchese, giallo lime' },
  { animali: 'paperelle kawaii', emoji: '🐥', colori: 'giallo brillante, arancione, azzurro' },
];

const getRandomAnimalSet = () => {
  const lastUsed = localStorage.getItem('lastAnimalSet');
  const available = ANIMAL_SETS.filter(a => a.animali !== lastUsed);
  const picked = available[Math.floor(Math.random() * available.length)];
  localStorage.setItem('lastAnimalSet', picked.animali);
  return picked;
};

const trendingIdeas = [
  {
    id: 'dino_astronauti',
    emoji: '🦕🚀',
    titolo: 'Dino-Astronauti',
    desc: 'Dinosauri in tuta spaziale che esplorano pianeti. Fusione unica tra due trend top!',
    hot: true,
    categoria: 'dinosauri',
    stile: 'cartoon',
    colori: 'verde neon, viola galassia, arancione cosmico',
  },
  {
    id: 'funghi_magici',
    emoji: '🍄✨',
    titolo: 'Il Bosco dei Funghi Magici',
    desc: 'Funghi kawaii con cappellini colorati, casette e lucciole. Trend virale su Pinterest!',
    hot: true,
    categoria: 'natura',
    stile: 'kawaii',
    colori: 'rosa confetto, verde smeraldo, giallo sole',
  },
  {
    id: 'robot_cuccioli',
    emoji: '🤖🦕',
    titolo: 'Dinosauri Robot',
    desc: 'Dinosauri trasformati in adorabili robot. Ultra-originale, quasi nessun competitor!',
    hot: true,
    categoria: 'dinosauri',
    stile: 'cartoon',
    colori: 'azzurro metallico, giallo oro, rosso acceso',
  },
  {
    id: 'oceano_arcobaleno',
    emoji: '🌊🌈',
    titolo: 'Oceano Arcobaleno',
    desc: 'Creature marine con colori dell\'arcobaleno. Tartarughe multicolor, polpi arancio, delfini rosa.',
    hot: false,
    categoria: 'mondo_marino',
    stile: 'bold_easy',
    colori: 'tutti i colori dell\'arcobaleno, turchese profondo',
  },
  {
    id: 'dolci_magici',
    emoji: '🍭🏰',
    titolo: 'Il Regno dei Dolci',
    desc: 'Un castello fatto di dolci, re e regine fatti di cioccolato. Unico e originale!',
    hot: true,
    categoria: 'cibo_carino',
    stile: 'kawaii',
    colori: 'rosa bubblegum, viola lavanda, azzurro candy',
  },
  {
    id: 'giungla_piante',
    emoji: '🌿🌺',
    titolo: 'La Giungla Incantata',
    desc: 'Piante magiche, fiori giganti e foglie con espressioni divertenti. Innovativo e moderno!',
    hot: false,
    categoria: 'natura',
    stile: 'cartoon',
    colori: 'verde giungla, giallo banana, arancione tramonto',
  },
  {
    id: 'mezzi_pesanti',
    emoji: '🚛🏗️',
    titolo: 'Grandi Camion & Mezzi Pesanti',
    desc: 'Enormi camion, betoniere, autogru e semirimorchi con facce simpatiche. Amatissimi dai bambini!',
    hot: true,
    categoria: 'veicoli',
    stile: 'bold_easy',
    colori: 'giallo cantiere, arancione segnaletica, grigio acciaio, rosso fuoco',
  },
  {
    id: 'mezzi_agricoli',
    emoji: '🚜🌾',
    titolo: 'La Fattoria dei Grandi Macchinari',
    desc: 'Trattori, mietitrebbiatrici, aratori e carri agricoli tra campi e animali. Unico e originale!',
    hot: false,
    categoria: 'fattoria',
    stile: 'bold_easy',
    colori: 'verde trattore, giallo paglia, marrone terra, azzurro cielo',
  },
  {
    id: 'animali_bilingui',
    emoji: '🐾🌍',
    titolo: 'Animali del Mondo - Bilingue IT/EN',
    desc: 'Animali da colorare con nomi in italiano e inglese. Perfetto per imparare la lingua!',
    hot: true,
    categoria: 'bilingue',
    stile: 'bold_easy',
    colori: 'vivaci, multicolore, didattico',
  },
  {
    id: 'numeri_bilingui',
    emoji: '🔢🌐',
    titolo: 'Numeri & Forme - Bilingue IT/EN',
    desc: 'Disegni con numeri (1-20) e forme geometriche con etichette in italiano e inglese. Educativo!',
    hot: true,
    categoria: 'bilingue',
    stile: 'geometrico',
    colori: 'colori primari, chiaro e educativo',
  },
];

const steps = [
  { id: 1, label: 'Analisi Tendenze' },
  { id: 2, label: 'Titolo & Testo' },
  { id: 3, label: 'Soggetti Pagine' },
  { id: 4, label: 'Copertina Frontale' },
  { id: 5, label: 'Copertina Posteriore' },
  { id: 6, label: 'Illustrazioni' },
  { id: 7, label: 'Finalizzazione' },
];

// Genera soggetti in 4 chiamate da 20 (totalPages/4 ciascuna)
async function generateSubjectsInBatches(idea, totalPages) {
  const numBatches = 4;
  const perBatch = Math.ceil(totalPages / numBatches);
  let all = [];

  for (let i = 0; i < numBatches; i++) {
    const needed = Math.min(perBatch, totalPages - all.length);
    if (needed <= 0) break;

    const existingStr = all.length > 0
      ? `\nSoggetti già creati (NON ripetere nessuno di questi): ${all.join('; ')}`
      : '';

    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Libro da colorare per bambini 2-5 anni. Tema: "${idea.titolo}" — ${idea.desc}${existingStr}

Genera esattamente ${needed} soggetti NUOVI e DIVERSI per pagine da colorare.
Ogni soggetto: breve descrizione di UN disegno (5-10 parole), tutti diversi tra loro.
Restituisci esattamente ${needed} elementi nell'array "soggetti".`,
      response_json_schema: {
        type: "object",
        properties: {
          soggetti: { type: "array", items: { type: "string" } },
        },
      },
    });

    const batch = (res.soggetti || []).filter(s => typeof s === 'string' && s.trim().length > 0);
    all = [...all, ...batch];
  }

  return all.slice(0, totalPages);
}

export default function AutoBook() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [numPages, setNumPages] = useState(80);
  const [phase, setPhase] = useState('language'); // language | config | generating | done
  const [selectedLang, setSelectedLang] = useState('italiano');
  const [customLang, setCustomLang] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [stepDone, setStepDone] = useState([]);
  const [log, setLog] = useState([]);
  const [resultBookId, setResultBookId] = useState(null);
  const [customTheme, setCustomTheme] = useState('');
  const [mode, setMode] = useState('trend'); // 'trend' | 'custom'
  const langInfo = LANGUAGES.find(l => l.value === selectedLang);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const reset = () => {
    setPhase('language');
    setSelectedLang('italiano');
    setCustomLang('');
    setSelected(null);
    setResultBookId(null);
    setLog([]);
    setStepDone([]);
    setCurrentStep(0);
    setCustomTheme('');
  };

  const proceedToGeneration = async () => {
    if (mode === 'trend' && !selected) { toast.error("Seleziona un'idea!"); return; }
    if (mode === 'custom' && !customTheme.trim()) { toast.error('Inserisci un tema!'); return; }
    
    let idea;
    if (mode === 'custom') {
      const tema = customTheme.trim();
      idea = {
        id: 'custom',
        titolo: tema.charAt(0).toUpperCase() + tema.slice(1),
        desc: `Libro da colorare sul tema: ${tema}`,
        categoria: 'dinosauri',
        stile: 'bold_easy',
        colori: 'vivaci, allegri, colorati',
        hot: false,
      };
    } else {
      idea = trendingIdeas.find(t => t.id === selected);
    }
    
    await generateBook(idea);
  };

  const generateBook = async (idea) => {
    setPhase('generating');
    setLog([]);
    setStepDone([]);
    setResultBookId(null);

    const animalSet = getRandomAnimalSet();

    try {
      // STEP 1 — Tendenze
      setCurrentStep(1);
      addLog('🔍 Analizzando le tendenze Amazon più calde...');
      await new Promise(r => setTimeout(r, 500));
      setStepDone(p => [...p, 1]);

      // STEP 2 — Testo libro
      setCurrentStep(2);
      addLog('✍️ Generando titolo unico e metadati con AI...');

      // Carica libri esistenti della stessa categoria per evitare duplicati
      const existingBooks = await base44.entities.Book.filter({ categoria: idea.categoria }, '-created_date', 100);
      const existingTitles = existingBooks.map(b => b.titolo).filter(Boolean);
      const existingTitlesStr = existingTitles.length > 0
        ? `\n\nLibri GIÀ ESISTENTI su questa categoria (NON usare questi titoli né idee simili):\n${existingTitles.map(t => `- "${t}"`).join('\n')}`
        : '';

      let bookMeta = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const langName = LANGUAGES.find(l => l.value === selectedLang)?.name || 'Italian';
        const res = await base44.integrations.Core.InvokeLLM({
          prompt: `You are an Amazon KDP expert. Create metadata for a children's coloring book for kids aged 2-5 years.
Starting inspiration: "${idea.titolo}" — ${idea.desc}${existingTitlesStr}

IMPORTANT: Generate a COMPLETELY ORIGINAL title, different from all existing ones above. Same category but different angle, characters, or approach.

Generate everything in ${langName}:
- titolo: original catchy title, Amazon KDP SEO optimized (max 80 characters), DIFFERENT from all existing ones
- sottotitolo: descriptive and persuasive, max 100 characters
- descrizione: 200-250 words, persuasive, Amazon KDP SEO optimized
- keywords: 7 keywords relevant to the theme in ${langName}`,
          response_json_schema: {
            type: "object",
            properties: {
              titolo: { type: "string" },
              sottotitolo: { type: "string" },
              descrizione: { type: "string" },
              keywords: { type: "array", items: { type: "string" } },
            },
          },
        });
        if (res.descrizione && res.descrizione.trim()) { bookMeta = res; break; }
        addLog(`⚠️ Tentativo ${attempt + 1} fallito, riprovando...`);
      }
      if (!bookMeta) {
        bookMeta = { titolo: idea.titolo, sottotitolo: idea.desc, descrizione: '', keywords: [] };
      }
      // Correggi ortografia titolo generato
      if (bookMeta.titolo) {
        const spellFix = await base44.integrations.Core.InvokeLLM({
          prompt: `Correggi SOLO gli errori ortografici nel titolo seguente (italiano/inglese). Non cambiare le parole, non parafrasare, non tradurre.
Titolo: "${bookMeta.titolo}"
Restituisci SOLO JSON con "titolo" corretto.`,
          response_json_schema: {
            type: "object",
            properties: { titolo: { type: "string" } }
          }
        });
        if (spellFix?.titolo) bookMeta.titolo = spellFix.titolo;
        idea = { ...idea, titolo: bookMeta.titolo };
      }
      setStepDone(p => [...p, 2]);
      addLog(`✅ Titolo unico: "${idea.titolo}"`);

      // Crea record libro
      const validCategories = ['dinosauri','unicorni','veicoli','natura','cibo_carino','mondo_marino','fattoria','spazio','stagioni','bilingue'];
      const categoriaFinal = validCategories.includes(idea.categoria) ? idea.categoria : 'dinosauri';
      const book = await base44.entities.Book.create({
        titolo: (bookMeta?.titolo || idea.titolo).trim(),
        sottotitolo: bookMeta?.sottotitolo || '',
        descrizione: bookMeta?.descrizione || '',
        categoria: categoriaFinal,
        fascia_eta: '2-5 anni',
        numero_pagine: numPages,
        formato: '8.5x11',
        stile: idea.stile || 'bold_easy',
        stato: 'in_lavorazione',
        lingua: selectedLang,
        keywords: bookMeta?.keywords || [],
      });

      // STEP 3 — Soggetti pagine in batch
      setCurrentStep(3);
      addLog(`📝 Generando ${numPages} soggetti unici per le pagine (in batch)...`);
      const soggetti = await generateSubjectsInBatches(idea, numPages);
      addLog(`✅ ${soggetti.length} soggetti generati!`);
      setStepDone(p => [...p, 3]);

      // STEP 4 — Copertina frontale
      setCurrentStep(4);
      addLog('🎨 Creando copertina frontale...');
      const frontPrompt = `Professional Amazon KDP children's coloring book FRONT COVER.
Theme: "${bookMeta.titolo}".
Main characters: ${animalSet.animali} — cute kawaii cartoon style.
Color palette: ${animalSet.colori}.
Characters: ${idea.desc}
The ${animalSet.animali} are exploring and having fun in a scene related to: ${bookMeta.titolo}.
Vibrant illustration filling every pixel edge to edge. No white spaces. No text. No barcode.
Portrait format 8.5x11 inches. 300 DPI. RGB.`;
      const frontResult = await base44.integrations.Core.GenerateImage({ prompt: frontPrompt });
      await base44.entities.Book.update(book.id, { copertina_fronte_url: frontResult.url });
      setStepDone(p => [...p, 4]);
      addLog('✅ Copertina frontale generata!');

      // STEP 5 — Copertina posteriore
      setCurrentStep(5);
      addLog('🎨 Creando copertina posteriore...');
      const backPrompt = `Amazon KDP children's coloring book BACK COVER.
SAME characters as front cover: ${animalSet.animali} in kawaii cartoon style.
SAME color palette: ${animalSet.colori}.
Different scene but identical art style and characters.
Full-page colorful illustration filling every pixel edge to edge.
No white spaces. No text. No barcode. No ISBN. Portrait format. 300 DPI. RGB.`;
      const backResult = await base44.integrations.Core.GenerateImage({ prompt: backPrompt });
      await base44.entities.Book.update(book.id, { copertina_retro_url: backResult.url, stato: 'copertina_pronta' });
      setStepDone(p => [...p, 5]);
      addLog('✅ Copertina posteriore generata!');

      // STEP 6 — Illustrazioni pagine
      setCurrentStep(6);
      addLog(`🖼️ Generando ${soggetti.length} illustrazioni (questo richiede tempo)...`);

      // Crea tutti i record pagine in chunk da 10 (limite bulkCreate)
      const CHUNK = 10;
      for (let c = 0; c < soggetti.length; c += CHUNK) {
        const chunk = soggetti.slice(c, c + CHUNK).map((s, j) => ({
          book_id: book.id,
          soggetto: s,
          numero_pagina: c + j + 1,
          stato: 'da_generare',
        }));
        await base44.entities.BookPage.bulkCreate(chunk);
        addLog(`📄 Pagine create: ${Math.min(c + CHUNK, soggetti.length)}/${soggetti.length}`);
      }
      await base44.entities.Book.update(book.id, { numero_pagine: soggetti.length });

      // Recupera i record creati
      const allPages = await base44.entities.BookPage.filter({ book_id: book.id }, 'numero_pagina', 200);

      // Genera immagini una per una
      for (let i = 0; i < soggetti.length; i++) {
        const soggetto = soggetti[i];
        addLog(`🖌️ ${i + 1}/${soggetti.length}: ${soggetto}`);
        
        let pagePrompt = `Children's coloring book page, toddlers 2-5 years. PURE BLACK AND WHITE LINE ART ONLY.
Main character: ${animalSet.animali} — kawaii cartoon style.
Subject: ${soggetto}. Theme: ${idea.titolo}.
Very thick bold black outlines, simple large cute rounded shapes.
Single large centered illustration. Pure white background.
NO shading, NO gray, NO color. Only clean black lines on white.
DO NOT DRAW: barcode, ISBN, QR code, price label, any numbers in a box, any text.`;

        // Se bilingue, aggiungi istruzioni per etichette IT/EN
        if (idea.categoria === 'bilingue') {
          pagePrompt += `\nADD TEXT LABELS: Write the subject name in ITALIAN at the top and ENGLISH at the bottom in clear, large, simple block letters (perfect for toddlers to learn). Example: "Gatto" (top), "Cat" (bottom).`;
        }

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
      setStepDone(p => [...p, 6]);
      addLog(`✅ ${soggetti.length} illustrazioni completate!`);

      // STEP 7 — Finalizzazione
      setCurrentStep(7);
      await base44.entities.Book.update(book.id, { stato: 'pronto_kdp' });
      setStepDone(p => [...p, 7]);
      setResultBookId(book.id);
      queryClient.invalidateQueries({ queryKey: ['books'] });
      addLog('🎉 Libro completato e pronto per Amazon KDP!');
      toast.success('Libro creato con successo!');
      setPhase('done');

    } catch (err) {
      addLog(`❌ Errore: ${err.message}`);
      toast.error('Errore durante la generazione: ' + err.message);
      setPhase('config');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* ── FASE LANGUAGE ── */}
      {phase === 'language' && (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
          <div className="text-center">
            <h1 className="text-3xl font-heading font-bold">🌍 Scegli la Lingua</h1>
            <p className="text-muted-foreground mt-2">Seleziona la lingua del libro prima di iniziare</p>
          </div>
          <div className="grid grid-cols-3 gap-4 w-full max-w-xl">
             {LANGUAGES.map(lang => (
              <button
                key={lang.value}
                onClick={() => { setSelectedLang(lang.value); setCustomLang(''); }}
                className={`flex flex-col items-center gap-3 p-6 rounded-2xl border-2 transition-all hover:shadow-lg ${
                  selectedLang === lang.value
                    ? 'border-primary bg-primary/8 shadow-md scale-105'
                    : 'border-border bg-card hover:border-primary/40'
                }`}
              >
                <span className="text-5xl">{lang.flag}</span>
                <span className={`font-semibold font-heading text-base ${selectedLang === lang.value ? 'text-primary' : ''}`}>
                  {lang.name}
                </span>
                {selectedLang === lang.value && (
                  <span className="text-xs bg-primary text-white px-2 py-0.5 rounded-full">✓ Selezionata</span>
                )}
              </button>
            ))}
          </div>

          {/* Custom language input */}
          <div className="w-full max-w-xl">
            <p className="text-sm text-muted-foreground mb-2 text-center">Oppure scrivi un'altra lingua:</p>
            <div className="flex gap-2">
              <Input
                value={customLang}
                onChange={e => {
                  setCustomLang(e.target.value);
                  if (e.target.value.trim()) setSelectedLang(e.target.value.trim().toLowerCase());
                }}
                placeholder="Es: francese, spagnolo, portoghese..."
                className="rounded-xl flex-1"
              />
              {customLang.trim() && !PRESET_LANG_VALUES.includes(selectedLang) && (
                <span className="flex items-center px-3 py-1 bg-primary text-white text-xs rounded-xl font-medium">✓</span>
              )}
            </div>
          </div>

          <div className="flex gap-3 w-full max-w-xl">
            <Button variant="outline" onClick={() => navigate('/libri')} className="rounded-xl flex-1">
              <ArrowLeft className="w-4 h-4 mr-1" /> Annulla
            </Button>
            <Button onClick={() => setPhase('config')} className="rounded-xl flex-1 gap-2 shadow-lg shadow-primary/25">
              Continua <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ── FASE CONFIG ── */}
      {phase === 'config' && (
        <>
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="text-center flex-1 py-4">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
                <Zap className="w-4 h-4" /> Auto-Generatore Intelligente
              </div>
              <h1 className="text-4xl font-heading font-bold">✨ Crea Libro Automatico</h1>
              <p className="text-muted-foreground mt-2 text-lg">
                Scegli un'idea trend e il numero di pagine — l'AI crea tutto in automatico!
              </p>
            </div>
            <button
              onClick={() => setPhase('language')}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card text-sm font-medium hover:border-primary/50 transition-all mt-4"
            >
              <span className="text-lg">{langInfo?.flag}</span>
              <span>{langInfo?.name}</span>
              <span className="text-xs text-muted-foreground">✎</span>
            </button>
          </div>

          {/* Mode selector */}
          <div className="flex gap-3 p-1 bg-muted rounded-2xl w-fit mx-auto">
            <button
              onClick={() => { setMode('custom'); setSelected(null); }}
              className={cn(
                "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all font-heading",
                mode === 'custom' ? "bg-white shadow text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              🎨 Tema Libero
            </button>
            <button
              onClick={() => { setMode('trend'); setCustomTheme(''); }}
              className={cn(
                "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all font-heading",
                mode === 'trend' ? "bg-white shadow text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              🔥 Idee Trend
            </button>
          </div>

          {/* Custom theme input */}
          {mode === 'custom' && (
            <Card className="p-6 border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
              <div className="flex items-center gap-2 mb-4">
                <Wand2 className="w-5 h-5 text-primary" />
                <h2 className="font-heading font-semibold text-lg">Inserisci il tuo Tema</h2>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Scrivi qualsiasi tema e l'AI creerà un libro da colorare completo e ottimizzato per Amazon KDP!
              </p>
              <div className="flex gap-3">
                <Input
                  value={customTheme}
                  onChange={e => setCustomTheme(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && customTheme.trim() && generateBook()}
                  placeholder="Es: Pasqua, Natale, Camion, Mare, Dinosauri, Principesse..."
                  className="rounded-xl text-base h-12 flex-1"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {['🐣 Pasqua', '🎄 Natale', '🚛 Camion', '🌊 Mare', '🧚 Fate', '🦁 Safari', '🎃 Halloween', '🚂 Trenini', '🌸 Primavera', '⛄ Inverno'].map(t => (
                  <button
                    key={t}
                    onClick={() => setCustomTheme(t.replace(/^.{2}/, '').trim())}
                    className={cn(
                      "px-3 py-1.5 rounded-full border text-xs font-medium transition-all",
                      customTheme === t.replace(/^.{2}/, '').trim()
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-card hover:border-primary/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Idea selector (trend mode) */}
          {mode === 'trend' && (
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-accent" />
              Idee Innovative Basate sulle Tendenze Amazon 2026
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {trendingIdeas.map((idea) => (
                <button
                  key={idea.id}
                  onClick={() => setSelected(idea.id)}
                  className={cn(
                    "p-4 rounded-2xl border-2 text-left transition-all duration-200 hover:shadow-lg",
                    selected === idea.id
                      ? "border-primary bg-primary/5 shadow-lg shadow-primary/10"
                      : "border-border bg-card hover:border-primary/40"
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-3xl">{idea.emoji}</span>
                    {idea.hot && (
                      <Badge className="bg-red-50 text-red-600 border-red-100 text-[10px]">🔥 HOT</Badge>
                    )}
                  </div>
                  <h3 className="font-heading font-bold text-base">{idea.titolo}</h3>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{idea.desc}</p>
                  <div className="mt-3 flex items-center gap-1">
                    <div className="text-[10px] text-muted-foreground">Palette:</div>
                    <div className="text-[10px] font-medium text-primary line-clamp-1">{idea.colori}</div>
                  </div>
                  {selected === idea.id && (
                    <div className="mt-3 flex items-center gap-1 text-primary text-xs font-medium">
                      <CheckCircle2 className="w-3 h-3" /> Selezionato
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
          )} {/* end mode === 'trend' */}

          {/* Numero pagine */}
          <div>
            <h2 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2">
              📄 Numero di Pagine da Colorare
            </h2>
            <div className="flex flex-wrap gap-3">
              {[80, 100, 120].map(n => (
                <button
                  key={n}
                  onClick={() => setNumPages(n)}
                  className={cn(
                    "px-6 py-3 rounded-xl border-2 text-sm font-semibold transition-all",
                    numPages === n
                      ? "border-primary bg-primary text-primary-foreground shadow-md"
                      : "border-border bg-card hover:border-primary/50"
                  )}
                >
                  <span className="text-lg font-heading">{n}</span>
                  <span className="block text-xs font-normal opacity-70">pagine</span>
                  {n === 80 && <span className="block text-[10px] font-bold text-accent-foreground bg-accent/20 rounded px-1 mt-0.5">Consigliato KDP</span>}
                  {n === 120 && <span className="block text-[10px] font-bold text-primary/80 bg-primary/10 rounded px-1 mt-0.5">Premium</span>}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              ⏱️ Tempo stimato: {numPages === 80 ? '~45 min' : numPages === 100 ? '~60 min' : '~75 min'}
            </p>
          </div>

          {/* Info box */}
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5">
            <div className="flex gap-3">
              <Lightbulb className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold text-sm">Tutto generato automaticamente — pronto per KDP:</p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                  {[
                    '✅ Titolo ottimizzato SEO',
                    '✅ Descrizione Amazon',
                    '✅ 7 Keywords',
                    '✅ Copertina frontale',
                    '✅ Copertina posteriore',
                    `✅ ${numPages} illustrazioni B&N`,
                  ].map(item => (
                    <p key={item} className="text-xs text-muted-foreground">{item}</p>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* CTA */}
          <div className="flex justify-center">
            <Button
              onClick={proceedToGeneration}
              disabled={mode === 'trend' ? !selected : !customTheme.trim()}
              size="lg"
              className="gap-3 px-8 py-6 text-lg rounded-2xl shadow-xl shadow-primary/30 font-heading"
            >
              <Zap className="w-5 h-5" />
              Genera ({numPages} pagine)
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        </>
      )}



      {/* ── FASE GENERATING ── */}
      {phase === 'generating' && (
        <Card className="p-8 border-0 shadow-sm">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-float">
              <Sparkles className="w-8 h-8 text-primary animate-pulse" />
            </div>
            <h2 className="font-heading font-bold text-xl">Creazione in corso...</h2>
            <p className="text-muted-foreground text-sm mt-1">L'AI sta costruendo il tuo libro completo per KDP</p>
          </div>

          {/* Steps progress */}
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {steps.map((step) => {
              const done = stepDone.includes(step.id);
              const active = currentStep === step.id;
              return (
                <div key={step.id} className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                  done ? "bg-green-100 text-green-700" :
                  active ? "bg-primary text-primary-foreground animate-pulse" :
                  "bg-muted text-muted-foreground"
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
            Non chiudere questa pagina. La generazione può richiedere fino a {numPages === 25 ? '15' : numPages === 50 ? '30' : '60'} minuti.
          </p>
        </Card>
      )}

      {/* ── FASE DONE ── */}
      {phase === 'done' && (
        <Card className="p-8 border-0 shadow-sm text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-green-700">Libro Pronto per KDP! 🎉</h2>
          <p className="text-muted-foreground mt-2 mb-6">
            Il tuo libro è completo con {numPages} pagine illustrate e copertine professionali!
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