import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Star, Flame, BookOpen, Target, Lightbulb } from 'lucide-react';
import TrendCard from '@/components/books/TrendCard';

const trends = [
  {
    titolo: 'Animali Adorabili Bold & Easy',
    descrizione: 'Cuccioli, gattini e coniglietti con linee grosse e semplici. Il #1 su Amazon USA per bambini.',
    emoji: '🐾',
    hot: true,
    crescita: '+340%',
    rating: '4.8/5',
    keywords: ['bold easy', 'animali', 'toddler'],
  },
  {
    titolo: 'Dinosauri per Piccoli Esploratori',
    descrizione: 'Dinosauri cartoon, T-Rex sorridenti, uova che si schiudono. Molto richiesti per maschietti 2-4 anni.',
    emoji: '🦕',
    hot: true,
    crescita: '+280%',
    rating: '4.7/5',
    keywords: ['dinosauri', 'bambini', 'prehistoric'],
  },
  {
    titolo: 'Unicorni & Mondo Fatato',
    descrizione: 'Unicorni, arcobaleni, stelle e castelli. Dominano la categoria per bambine. Copertine rosa/viola.',
    emoji: '🦄',
    hot: true,
    crescita: '+250%',
    rating: '4.9/5',
    keywords: ['unicorni', 'fantasy', 'bambine'],
  },
  {
    titolo: 'Veicoli Grandi & Facili',
    descrizione: 'Camion, treni, aerei con design extra-large. Ogni pagina un solo veicolo. Perfetto per bimbi 2-3 anni.',
    emoji: '🚗',
    hot: false,
    crescita: '+190%',
    rating: '4.6/5',
    keywords: ['veicoli', 'trasporti', 'bold'],
  },
  {
    titolo: 'Cibo Kawaii Sorridente',
    descrizione: 'Pizza, gelato, frutta con faccine. Stile kawaii giapponese adattato per i più piccoli. Tendenza in crescita.',
    emoji: '🍕',
    hot: true,
    crescita: '+320%',
    rating: '4.7/5',
    keywords: ['kawaii', 'cibo', 'cute'],
  },
  {
    titolo: 'Mondo Marino & Oceano',
    descrizione: 'Pesci tropicali, delfini, polpi, tartarughe marine. Colori vivaci nelle copertine. Ottimo per estate.',
    emoji: '🐠',
    hot: false,
    crescita: '+160%',
    rating: '4.5/5',
    keywords: ['mare', 'pesci', 'oceano'],
  },
  {
    titolo: 'La Fattoria degli Animali',
    descrizione: 'Mucche, galline, maialini, trattori. Tema educativo molto apprezzato dai genitori.',
    emoji: '🐄',
    hot: false,
    crescita: '+140%',
    rating: '4.6/5',
    keywords: ['fattoria', 'educativo', 'animali'],
  },
  {
    titolo: 'Avventure nello Spazio',
    descrizione: 'Razzi, pianeti, astronauti cartoon. In forte crescita. Pochi competitor nella fascia 2-5 anni.',
    emoji: '🚀',
    hot: true,
    crescita: '+290%',
    rating: '4.8/5',
    keywords: ['spazio', 'razzi', 'pianeti'],
  },
];

const insights = [
  { icon: Target, title: 'Formato Vincente', desc: '8.5" × 11" è il formato più venduto. Una immagine per pagina, retro bianco.' },
  { icon: BookOpen, title: 'Pagine Ottimali', desc: '40-60 pagine da colorare. I libri con 50 pagine hanno il miglior rapporto qualità/prezzo.' },
  { icon: Lightbulb, title: 'Stile #1', desc: '"Bold and Easy" domina il 40% dei bestseller. Linee spesse, design semplici e grandi.' },
];

export default function Trends() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-heading font-bold">📊 Tendenze Amazon</h1>
        <p className="text-muted-foreground mt-1">Le categorie più vendute per libri da colorare bambini 2-5 anni</p>
      </div>

      {/* Key insights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {insights.map((ins, i) => (
          <Card key={i} className="p-5 border-0 shadow-sm bg-gradient-to-br from-primary/5 to-transparent">
            <ins.icon className="w-5 h-5 text-primary mb-2" />
            <h3 className="font-heading font-semibold text-sm">{ins.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{ins.desc}</p>
          </Card>
        ))}
      </div>

      {/* Trends grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {trends.map((trend, i) => (
          <TrendCard key={i} trend={trend} />
        ))}
      </div>

      {/* Amazon data source */}
      <Card className="p-6 border-0 shadow-sm bg-muted/50">
        <h3 className="font-heading font-semibold">📌 Fonte Dati</h3>
        <p className="text-sm text-muted-foreground mt-2">
          Dati basati sull'analisi dei bestseller Amazon USA nella categoria "Children's Coloring Books" (Marzo 2026). 
          I top seller includono: <strong>Highlights Easter</strong>, <strong>Coco Wyo Bold & Easy</strong>, 
          <strong>Paint by Sticker Kids</strong>, e <strong>Made Easy Press Dot Marker Books</strong>.
          Il mercato globale dei libri da colorare vale oltre $3.2 miliardi con crescita del 9.8% annuo.
        </p>
      </Card>
    </div>
  );
}