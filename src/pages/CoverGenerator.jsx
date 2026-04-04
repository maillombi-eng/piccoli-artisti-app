import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Wand2, Loader2, Download, RefreshCw, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

const themes = [
  { value: 'animali', label: '🐾 Animali' },
  { value: 'dinosauri', label: '🦕 Dinosauri' },
  { value: 'unicorni', label: '🦄 Unicorni' },
  { value: 'veicoli', label: '🚗 Veicoli' },
  { value: 'natura', label: '🌸 Natura' },
  { value: 'cibo_kawaii', label: '🍕 Cibo Kawaii' },
  { value: 'mare', label: '🐠 Mondo Marino' },
  { value: 'spazio', label: '🚀 Spazio' },
];

const colorSchemes = [
  { value: 'rainbow', label: '🌈 Arcobaleno' },
  { value: 'pastello', label: '🎀 Pastello' },
  { value: 'vivace', label: '🎨 Vivace & Saturato' },
  { value: 'caldo', label: '🔥 Toni Caldi' },
  { value: 'freddo', label: '❄️ Toni Freddi' },
];

export default function CoverGenerator() {
  const [title, setTitle] = useState('');
  const [theme, setTheme] = useState('animali');
  const [colorScheme, setColorScheme] = useState('rainbow');
  const [customPrompt, setCustomPrompt] = useState('');
  const [side, setSide] = useState('fronte');
  const [generatedImage, setGeneratedImage] = useState(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!title.trim()) { toast.error('Inserisci un titolo'); return; }
    setLoading(true);

    const themeLabel = themes.find(t => t.value === theme)?.label || theme;
    const colorLabel = colorSchemes.find(c => c.value === colorScheme)?.label || colorScheme;

    const basePrompt = side === 'fronte'
      ? `Professional front cover for a children's coloring book (ages 2-5). Title: "${title}". 
         Theme: ${themeLabel}. Color scheme: ${colorLabel}. 
         Style: modern, vibrant, eye-catching, with cute cartoon illustrations. 
         Large title text prominently displayed. Subtitle area for "Libro da Colorare per Bambini 2-5 Anni".
         High quality, print-ready, Amazon KDP format 8.5x11 inches vertical.
         Innovative and unique design that stands out on Amazon search results.`
      : `Children's coloring book back cover illustration. Theme: ${themeLabel}. Color scheme: ${colorLabel}.
         Full-page colorful kawaii cartoon art matching the front cover style.
         Cute characters and decorative elements fill the entire page edge to edge.
         DO NOT DRAW: barcode, ISBN, QR code, price label, euro sign, dollar sign, any numbers in a box, white rectangular box, black and white striped rectangle, product code, any text whatsoever.
         Pure colorful illustration only, zero text, zero barcode-like elements. Portrait format.`;

    const finalPrompt = customPrompt ? `${basePrompt}\nAdditional instructions: ${customPrompt}` : basePrompt;

    const result = await base44.integrations.Core.GenerateImage({ prompt: finalPrompt });
    setGeneratedImage(result.url);
    setLoading(false);
    toast.success('Copertina generata!');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-heading font-bold">🎨 Generatore Copertine</h1>
        <p className="text-muted-foreground mt-1">Crea copertine professionali con AI per i tuoi libri KDP</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Controls */}
        <div className="space-y-4">
          <Card className="p-5 border-0 shadow-sm space-y-4">
            <div className="space-y-2">
              <Label>Titolo del Libro *</Label>
              <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Il Mio Libro da Colorare..." className="rounded-xl" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Lato</Label>
                <Select value={side} onValueChange={setSide}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fronte">Copertina Frontale</SelectItem>
                    <SelectItem value="retro">Copertina Posteriore</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tema</Label>
                <Select value={theme} onValueChange={setTheme}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {themes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Palette Colori</Label>
              <Select value={colorScheme} onValueChange={setColorScheme}>
                <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {colorSchemes.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Istruzioni Aggiuntive (opzionale)</Label>
              <Textarea value={customPrompt} onChange={e => setCustomPrompt(e.target.value)} placeholder="Es. Aggiungi stelle scintillanti, usa sfondo azzurro..." rows={3} className="rounded-xl" />
            </div>

            <Button onClick={generate} disabled={loading} className="w-full gap-2 rounded-xl shadow-lg shadow-primary/25">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {loading ? 'Generando copertina...' : 'Genera Copertina'}
            </Button>
          </Card>

          {/* KDP specs reminder */}
          <Card className="p-4 border-0 shadow-sm bg-muted/50">
            <p className="text-xs text-muted-foreground">
              <strong>📐 Specifiche KDP:</strong> Copertina 8.625" × 11.25" (con bleed 0.125"). 
              Risoluzione minima 300 DPI. Formato PDF per upload.
            </p>
          </Card>
        </div>

        {/* Preview */}
        <div>
          <Card className="overflow-hidden border-0 shadow-sm">
            <div className="aspect-[3/4] relative bg-gradient-to-br from-muted to-muted/50">
              {generatedImage ? (
                <img src={generatedImage} alt="Copertina generata" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
                  <Palette className="w-16 h-16 opacity-20" />
                  <p className="text-sm">L'anteprima apparirà qui</p>
                </div>
              )}
              {loading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-center text-white">
                    <Loader2 className="w-10 h-10 animate-spin mx-auto mb-3" />
                    <p className="font-heading font-semibold">Creando la magia...</p>
                    <p className="text-sm text-white/70">5-10 secondi</p>
                  </div>
                </div>
              )}
            </div>
            {generatedImage && (
              <div className="p-4 flex gap-2">
                <Button onClick={generate} variant="outline" className="flex-1 gap-2 rounded-xl">
                  <RefreshCw className="w-4 h-4" /> Rigenera
                </Button>
                <a href={generatedImage} target="_blank" rel="noopener noreferrer" className="flex-1">
                  <Button variant="default" className="w-full gap-2 rounded-xl">
                    <Download className="w-4 h-4" /> Scarica
                  </Button>
                </a>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}