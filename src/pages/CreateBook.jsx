import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles, Wand2, Loader2, ArrowLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const LANGUAGES = [
  { value: 'italiano', flag: '🇮🇹', name: 'Italiano', locale: 'it' },
  { value: 'inglese', flag: '🇬🇧', name: 'English', locale: 'en' },
  { value: 'tedesco', flag: '🇩🇪', name: 'Deutsch', locale: 'de' },
];
const PRESET_LANG_VALUES = LANGUAGES.map(l => l.value);

const T = {
  italiano: {
    title: '✨ Crea Nuovo Libro',
    subtitle: 'Configura il tuo libro da colorare per Amazon KDP',
    pickCategory: 'Scegli la Categoria',
    aiGenerate: 'Genera con AI',
    aiSubtitle: 'Genera titolo, descrizione e keywords automaticamente',
    generate: 'Genera',
    generating: 'Generando...',
    bookDetails: 'Dettagli del Libro',
    titleLabel: 'Titolo *',
    titlePlaceholder: 'Il mio libro da colorare...',
    subtitleLabel: 'Sottotitolo',
    subtitlePlaceholder: 'Disegni grandi e facili per bambini...',
    descLabel: 'Descrizione Amazon',
    descPlaceholder: 'Descrizione completa del libro...',
    ageLabel: "Fascia d'Età",
    pagesLabel: 'N° Pagine',
    formatLabel: 'Formato KDP',
    styleLabel: 'Stile',
    priceLabel: 'Prezzo (USD)',
    keywordsLabel: 'Keywords Amazon',
    addKeyword: 'Aggiungi keyword...',
    cancel: 'Annulla',
    create: 'Crea Libro',
    errorFill: 'Compila almeno titolo e categoria',
    errorCat: 'Seleziona prima una categoria',
    success: 'Libro creato con successo!',
  },
  inglese: {
    title: '✨ Create New Book',
    subtitle: 'Configure your coloring book for Amazon KDP',
    pickCategory: 'Choose Category',
    aiGenerate: 'Generate with AI',
    aiSubtitle: 'Auto-generate title, description and keywords',
    generate: 'Generate',
    generating: 'Generating...',
    bookDetails: 'Book Details',
    titleLabel: 'Title *',
    titlePlaceholder: 'My coloring book...',
    subtitleLabel: 'Subtitle',
    subtitlePlaceholder: 'Big easy designs for kids...',
    descLabel: 'Amazon Description',
    descPlaceholder: 'Full book description...',
    ageLabel: 'Age Range',
    pagesLabel: 'No. of Pages',
    formatLabel: 'KDP Format',
    styleLabel: 'Style',
    priceLabel: 'Price (USD)',
    keywordsLabel: 'Amazon Keywords',
    addKeyword: 'Add keyword...',
    cancel: 'Cancel',
    create: 'Create Book',
    errorFill: 'Please fill in title and category',
    errorCat: 'Please select a category first',
    success: 'Book created successfully!',
  },
  tedesco: {
    title: '✨ Neues Buch Erstellen',
    subtitle: 'Konfiguriere dein Malbuch für Amazon KDP',
    pickCategory: 'Kategorie Wählen',
    aiGenerate: 'Mit KI Generieren',
    aiSubtitle: 'Titel, Beschreibung und Keywords automatisch generieren',
    generate: 'Generieren',
    generating: 'Wird generiert...',
    bookDetails: 'Buchdetails',
    titleLabel: 'Titel *',
    titlePlaceholder: 'Mein Malbuch...',
    subtitleLabel: 'Untertitel',
    subtitlePlaceholder: 'Große einfache Designs für Kinder...',
    descLabel: 'Amazon Beschreibung',
    descPlaceholder: 'Vollständige Buchbeschreibung...',
    ageLabel: 'Altersgruppe',
    pagesLabel: 'Seitenanzahl',
    formatLabel: 'KDP Format',
    styleLabel: 'Stil',
    priceLabel: 'Preis (USD)',
    keywordsLabel: 'Amazon Keywords',
    addKeyword: 'Keyword hinzufügen...',
    cancel: 'Abbrechen',
    create: 'Buch Erstellen',
    errorFill: 'Bitte Titel und Kategorie ausfüllen',
    errorCat: 'Bitte zuerst eine Kategorie auswählen',
    success: 'Buch erfolgreich erstellt!',
  },
};

const categories = [
  { value: 'animali', label: '🐾 Animali Adorabili' },
  { value: 'dinosauri', label: '🦕 Dinosauri Fantastici' },
  { value: 'unicorni', label: '🦄 Unicorni Magici' },
  { value: 'veicoli', label: '🚗 Veicoli & Mezzi' },
  { value: 'natura', label: '🌸 Natura & Fiori' },
  { value: 'cibo_carino', label: '🍕 Cibo Kawaii' },
  { value: 'mondo_marino', label: '🐠 Mondo Marino' },
  { value: 'fattoria', label: '🐄 La Fattoria' },
  { value: 'spazio', label: '🚀 Spazio' },
  { value: 'stagioni', label: '🌈 Stagioni' },
];

export default function CreateBook() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [step, setStep] = useState('language'); // 'language' | 'form'
  const [selectedLang, setSelectedLang] = useState('italiano');
  const [customLang, setCustomLang] = useState('');
  const [form, setForm] = useState({
    titolo: '', sottotitolo: '', descrizione: '', categoria: '',
    fascia_eta: '2-5 anni', lingua: 'italiano', numero_pagine: 50, formato: '8.5x11',
    stile: 'bold_easy', prezzo_suggerito: 6.99, keywords: [],
  });
  const [generating, setGenerating] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');

  const t = T[selectedLang] || T.italiano;
  const langInfo = LANGUAGES.find(l => l.value === selectedLang);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Book.create(data),
    onSuccess: (book) => {
      queryClient.invalidateQueries({ queryKey: ['books'] });
      toast.success(t.success);
      navigate(`/libri/${book.id}`);
    },
  });

  const handleConfirmLanguage = () => {
    setForm(p => ({ ...p, lingua: selectedLang }));
    setStep('form');
  };

  const handleAIGenerate = async (categoriaOverride) => {
    const categoria = categoriaOverride || form.categoria;
    if (!categoria) { toast.error(t.errorCat); return; }
    setGenerating(true);
    const catLabel = categories.find(c => c.value === categoria)?.label || categoria;
    const langName = langInfo?.name || 'Italian';
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a children's book and Amazon KDP expert. Generate details for a coloring book in ${langName} for children aged ${form.fascia_eta} in the category "${catLabel}".
The book must be innovative, unique, and follow best-selling trends on Amazon.
Style: Bold and Easy - thick lines, large simple designs, perfect for young children.
Generate:
- A catchy title in ${langName} (max 60 characters)
- A descriptive subtitle (max 100 characters)
- An Amazon description (150-200 words, with bullet points) in ${langName}
- 7 Amazon SEO keywords in ${langName}
- Suggested price in USD
IMPORTANT: Title must be original and commercially appealing. Description must mention: target age, number of pages, bold & easy style, large format, perfect as a gift.`,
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
    });
    setForm(prev => ({
      ...prev,
      ...(categoriaOverride ? { categoria: categoriaOverride } : {}),
      titolo: result.titolo || prev.titolo,
      sottotitolo: result.sottotitolo || prev.sottotitolo,
      descrizione: result.descrizione || prev.descrizione,
      keywords: result.keywords || prev.keywords,
      prezzo_suggerito: result.prezzo_suggerito || prev.prezzo_suggerito,
    }));
    setGenerating(false);
  };

  const addKeyword = () => {
    if (keywordInput.trim() && form.keywords.length < 7) {
      setForm(prev => ({ ...prev, keywords: [...prev.keywords, keywordInput.trim()] }));
      setKeywordInput('');
    }
  };

  const removeKeyword = (idx) => {
    setForm(prev => ({ ...prev, keywords: prev.keywords.filter((_, i) => i !== idx) }));
  };

  const handleSubmit = () => {
    if (!form.titolo || !form.categoria) { toast.error(t.errorFill); return; }
    createMutation.mutate({ ...form, stato: 'bozza' });
  };

  // ── STEP 1: Language selection ──────────────────────────────────────────────
  if (step === 'language') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] max-w-xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-heading font-bold">🌍 Scegli la Lingua</h1>
          <p className="text-muted-foreground mt-2">Seleziona la lingua del libro prima di iniziare</p>
        </div>

        <div className="grid grid-cols-3 gap-4 w-full">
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
        <div className="w-full">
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

        <div className="flex gap-3 w-full">
          <Button variant="outline" onClick={() => navigate('/libri')} className="rounded-xl flex-1">
            <ArrowLeft className="w-4 h-4 mr-1" /> Annulla
          </Button>
          <Button onClick={handleConfirmLanguage} className="rounded-xl flex-1 gap-2 shadow-lg shadow-primary/25">
            Continua <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  // ── STEP 2: Book form ────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-heading font-bold">{t.title}</h1>
          <p className="text-muted-foreground mt-1">{t.subtitle}</p>
        </div>
        {/* Language badge + change */}
        <button
          onClick={() => setStep('language')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-card text-sm font-medium hover:border-primary/50 transition-all"
        >
          <span className="text-lg">{langInfo?.flag}</span>
          <span>{langInfo?.name}</span>
          <span className="text-xs text-muted-foreground">✎</span>
        </button>
      </div>

      {/* Category */}
      <Card className="p-6 border-0 shadow-sm">
        <h2 className="font-heading font-semibold text-lg mb-4">{t.pickCategory}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {categories.map(cat => (
            <button
              key={cat.value}
              onClick={() => { setForm(prev => ({ ...prev, categoria: cat.value })); handleAIGenerate(cat.value); }}
              className={`p-3 rounded-xl border-2 text-center transition-all hover:shadow-md ${
                form.categoria === cat.value
                  ? 'border-primary bg-primary/5 shadow-md'
                  : 'border-transparent bg-muted/50 hover:border-muted'
              }`}
            >
              <div className="text-2xl mb-1">{cat.label.split(' ')[0]}</div>
              <div className="text-xs font-medium leading-tight">{cat.label.split(' ').slice(1).join(' ')}</div>
            </button>
          ))}
        </div>
      </Card>

      {/* AI Generate */}
      <Card className="p-6 border-0 shadow-sm bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading font-semibold text-lg flex items-center gap-2">
              <Wand2 className="w-5 h-5 text-primary" /> {t.aiGenerate}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">{t.aiSubtitle}</p>
          </div>
          <Button onClick={() => handleAIGenerate()} disabled={generating || !form.categoria} className="gap-2 rounded-xl">
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {generating ? t.generating : t.generate}
          </Button>
        </div>
      </Card>

      {/* Form fields */}
      <Card className="p-6 border-0 shadow-sm space-y-5">
        <h2 className="font-heading font-semibold text-lg">{t.bookDetails}</h2>

        <div className="space-y-2">
          <Label>{t.titleLabel}</Label>
          <Input value={form.titolo} onChange={e => setForm(p => ({...p, titolo: e.target.value}))} placeholder={t.titlePlaceholder} className="rounded-xl" />
        </div>

        <div className="space-y-2">
          <Label>{t.subtitleLabel}</Label>
          <Input value={form.sottotitolo} onChange={e => setForm(p => ({...p, sottotitolo: e.target.value}))} placeholder={t.subtitlePlaceholder} className="rounded-xl" />
        </div>

        <div className="space-y-2">
          <Label>{t.descLabel}</Label>
          <Textarea value={form.descrizione} onChange={e => setForm(p => ({...p, descrizione: e.target.value}))} rows={6} placeholder={t.descPlaceholder} className="rounded-xl" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label>{t.ageLabel}</Label>
            <Select value={form.fascia_eta} onValueChange={v => setForm(p => ({...p, fascia_eta: v}))}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="2-3 anni">2-3</SelectItem>
                <SelectItem value="3-4 anni">3-4</SelectItem>
                <SelectItem value="4-5 anni">4-5</SelectItem>
                <SelectItem value="2-5 anni">2-5</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t.pagesLabel}</Label>
            <Input type="number" value={form.numero_pagine} onChange={e => setForm(p => ({...p, numero_pagine: parseInt(e.target.value) || 50}))} className="rounded-xl" />
          </div>
          <div className="space-y-2">
            <Label>{t.formatLabel}</Label>
            <Select value={form.formato} onValueChange={v => setForm(p => ({...p, formato: v}))}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="8.5x11">8.5" × 11"</SelectItem>
                <SelectItem value="8x10">8" × 10"</SelectItem>
                <SelectItem value="8.25x6">8.25" × 6"</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t.styleLabel}</Label>
            <Select value={form.stile} onValueChange={v => setForm(p => ({...p, stile: v}))}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="bold_easy">Bold & Easy</SelectItem>
                <SelectItem value="kawaii">Kawaii</SelectItem>
                <SelectItem value="realistico_semplice">Realistico</SelectItem>
                <SelectItem value="geometrico">Geometrico</SelectItem>
                <SelectItem value="cartoon">Cartoon</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t.priceLabel}</Label>
            <Input type="number" step="0.01" value={form.prezzo_suggerito} onChange={e => setForm(p => ({...p, prezzo_suggerito: parseFloat(e.target.value) || 0}))} className="rounded-xl" />
          </div>
        </div>

        {/* Keywords */}
        <div className="space-y-2">
          <Label>{t.keywordsLabel} ({form.keywords.length}/7)</Label>
          <div className="flex gap-2">
            <Input value={keywordInput} onChange={e => setKeywordInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addKeyword())} placeholder={t.addKeyword} className="rounded-xl" />
            <Button variant="outline" onClick={addKeyword} disabled={form.keywords.length >= 7} className="rounded-xl">+</Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {form.keywords.map((kw, idx) => (
              <span key={idx} className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full">
                {kw}
                <button onClick={() => removeKeyword(idx)} className="text-primary/50 hover:text-primary ml-1">×</button>
              </span>
            ))}
          </div>
        </div>
      </Card>

      {/* Submit */}
      <div className="flex gap-3 justify-end">
        <Button variant="outline" onClick={() => navigate('/libri')} className="rounded-xl">{t.cancel}</Button>
        <Button onClick={handleSubmit} disabled={createMutation.isPending} className="gap-2 rounded-xl shadow-lg shadow-primary/25">
          {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
          {t.create}
        </Button>
      </div>
    </div>
  );
}