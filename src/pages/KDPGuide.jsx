import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, FileText, Image, Ruler, Printer, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const specs = [
  {
    icon: Ruler,
    title: 'Formato & Dimensioni',
    items: [
      'Formato consigliato: 8.5" × 11" (215.9 × 279.4 mm)',
      'Formato con bleed: 8.75" × 11.25"',
      'Margini interni: minimo 0.375" (9.6mm)',
      'Margini esterni: minimo 0.25" (6.4mm)',
      'Bleed: 0.125" (3.175mm) su tutti i lati',
    ],
  },
  {
    icon: Image,
    title: 'Immagini & Risoluzione',
    items: [
      'Risoluzione minima: 300 DPI',
      'Formato file: PDF (interno) + PDF (copertina)',
      'Colori interno: bianco e nero (per pagine da colorare)',
      'Colori copertina: CMYK o RGB',
      'Nessuna trasparenza nelle immagini',
    ],
  },
  {
    icon: FileText,
    title: 'Manoscritto',
    items: [
      'File PDF singolo per tutte le pagine interne',
      'Pagine contate: solo le pagine stampate',
      'Minimo 24 pagine, massimo 828 pagine',
      'Il conteggio pagine deve essere pari',
      'Prima pagina = lato destro del libro aperto',
    ],
  },
  {
    icon: Printer,
    title: 'Copertina',
    items: [
      'Copertina frontale + dorso + copertina posteriore in un unico file',
      'Usa il Calcolatore di Copertine KDP per le dimensioni esatte',
      'Il dorso dipende dal numero di pagine e tipo di carta',
      'Includi codice a barre ISBN sul retro (KDP lo aggiunge gratis)',
      'Risoluzione: 300 DPI minimo',
    ],
  },
];

const faqs = [
  {
    q: 'Quante pagine deve avere un libro da colorare?',
    a: 'Per bambini 2-5 anni, 40-60 pagine da colorare sono ideali. Considera che ogni pagina da colorare avrà un retro bianco, quindi il conteggio totale sarà il doppio (es. 50 pagine da colorare = 100 pagine totali nel PDF).',
  },
  {
    q: 'Quale tipo di carta scegliere?',
    a: 'Per libri da colorare, scegli "carta bianca" (white paper) e NON "carta color crema" (cream paper). La carta bianca fa risaltare meglio i colori dei bambini.',
  },
  {
    q: 'Come prezzare il libro?',
    a: 'Per un libro da colorare 8.5x11 con 50 pagine: $5.99-$7.99 è la fascia più competitiva. Per libri premium con più pagine: $8.99-$12.99. Considera il costo di stampa KDP per calcolare il tuo royalty.',
  },
  {
    q: 'Quante keywords posso usare?',
    a: 'Amazon KDP permette fino a 7 keywords (o frasi chiave). Usa combinazioni come "libro da colorare bambini", "coloring book toddlers", ecc. Include sia italiano che inglese se vendi su Amazon.com.',
  },
  {
    q: 'Devo avere un ISBN?',
    a: 'No! KDP assegna gratuitamente un ISBN. Puoi anche usare il tuo ISBN se ne hai uno. L\'ISBN gratuito di KDP è specifico per Amazon.',
  },
  {
    q: 'Come creo il file del dorso (spine)?',
    a: 'Lo spessore del dorso dipende dal numero di pagine. Usa il Calcolatore di Copertine KDP (https://kdp.amazon.com/cover-calculator) per ottenere le dimensioni esatte del template.',
  },
];

const checklist = [
  'File PDF interno: dimensioni corrette con bleed',
  'Risoluzione 300 DPI per tutte le immagini',
  'Margini rispettati (nessun contenuto tagliato)',
  'Numero pagine pari',
  'Copertina: dimensioni calcolate con il tool KDP',
  'Titolo e sottotitolo pronti',
  'Descrizione Amazon ottimizzata',
  '7 keywords SEO inserite',
  'Categorie BISAC selezionate',
  'Prezzo impostato',
  'Preview controllata con KDP Previewer',
];

export default function KDPGuide() {
  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-heading font-bold">📘 Guida KDP</h1>
        <p className="text-muted-foreground mt-1">Specifiche tecniche e consigli per pubblicare su Amazon KDP</p>
      </div>

      {/* Specs grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {specs.map((spec, i) => (
          <Card key={i} className="p-5 border-0 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <spec.icon className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-heading font-semibold">{spec.title}</h3>
            </div>
            <ul className="space-y-2">
              {spec.items.map((item, j) => (
                <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-primary mt-1">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      {/* Checklist */}
      <Card className="p-6 border-0 shadow-sm">
        <h2 className="font-heading font-semibold text-lg flex items-center gap-2 mb-4">
          <CheckCircle2 className="w-5 h-5 text-green-500" /> Checklist Pre-Pubblicazione
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {checklist.map((item, i) => (
            <label key={i} className="flex items-center gap-2 text-sm p-2 rounded-lg hover:bg-muted/50 cursor-pointer">
              <input type="checkbox" className="rounded border-muted-foreground/30" />
              <span>{item}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* FAQ */}
      <Card className="p-6 border-0 shadow-sm">
        <h2 className="font-heading font-semibold text-lg mb-4">❓ Domande Frequenti</h2>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`}>
              <AccordionTrigger className="text-sm font-medium text-left">{faq.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Card>

      {/* Pro tip */}
      <Card className="p-6 border-0 shadow-sm bg-gradient-to-r from-accent/5 to-primary/5">
        <div className="flex gap-3">
          <Lightbulb className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-heading font-semibold">Consiglio Pro</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Prima di pubblicare, ordina sempre una <strong>copia autore</strong> per verificare la qualità di stampa. 
              Costa solo il prezzo di stampa + spedizione. Controlla i colori della copertina, la qualità delle linee 
              e che i margini siano corretti. Un investimento piccolo per evitare recensioni negative!
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}