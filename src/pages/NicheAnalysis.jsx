import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { TrendingUp, Search, RefreshCw, Zap, ArrowRight, Star, AlertCircle, BookText, Sparkles, Copy, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const DEMAND_COLORS = {
  alta: 'bg-green-100 text-green-700 border-green-200',
  media: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  bassa: 'bg-red-100 text-red-700 border-red-200',
};

const COMPETITION_COLORS = {
  alta: 'text-red-600',
  media: 'text-yellow-600',
  bassa: 'text-green-600',
};

const DIFFICULTY_CONFIG = {
  bassa:   { color: 'bg-green-100 text-green-700 border-green-200', bar: 'bg-green-500', label: '🟢 Bassa' },
  media:   { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', bar: 'bg-yellow-500', label: '🟡 Media' },
  alta:    { color: 'bg-red-100 text-red-700 border-red-200', bar: 'bg-red-500', label: '🔴 Alta' },
};

export default function NicheAnalysis() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Keyword analyzer state
  const [kwInput, setKwInput] = useState('');
  const [kwLoading, setKwLoading] = useState(false);
  const [kwResult, setKwResult] = useState(null);
  const [copied, setCopied] = useState(null);

  const analyzeKeyword = async () => {
    const kw = kwInput.trim();
    if (!kw) return;
    setKwLoading(true);
    setKwResult(null);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Sei un esperto di Amazon KDP e SEO per libri da colorare per bambini.
L'utente vuole pubblicare un libro su Amazon KDP nella seguente nicchia/keyword: "${kw}"

Analizza la competizione su Amazon per questa keyword e restituisci:

1. difficolta_competizione: livello di difficoltà competitiva ("bassa", "media", "alta")
2. punteggio_difficolta: numero da 0 a 100 (100 = massima difficoltà)
3. stima_concorrenti: stima numero di libri concorrenti su Amazon
4. motivazione_difficolta: 2-3 frasi che spiegano il livello di difficoltà e cosa determina la concorrenza
5. opportunita: 1-2 frasi che descrivono l'opportunità reale per un nuovo entrante
6. titoli_suggeriti: array di 5 titoli ottimizzati SEO per Amazon KDP, originali e pronti da usare
7. sottotitoli_suggeriti: array di 5 sottotitoli descrittivi e persuasivi (uno per ogni titolo)
8. keywords_correlate: array di 7 keyword correlate ad alto potenziale per Amazon
9. prezzo_consigliato: prezzo USD consigliato per questo tipo di libro ($X.99)
10. fascia_eta_consigliata: fascia d'età target ideale per questa nicchia
11. consiglio_differenziazione: suggerimento su come differenziarsi dai competitor esistenti`,
      response_json_schema: {
        type: 'object',
        properties: {
          difficolta_competizione: { type: 'string' },
          punteggio_difficolta: { type: 'number' },
          stima_concorrenti: { type: 'number' },
          motivazione_difficolta: { type: 'string' },
          opportunita: { type: 'string' },
          titoli_suggeriti: { type: 'array', items: { type: 'string' } },
          sottotitoli_suggeriti: { type: 'array', items: { type: 'string' } },
          keywords_correlate: { type: 'array', items: { type: 'string' } },
          prezzo_consigliato: { type: 'string' },
          fascia_eta_consigliata: { type: 'string' },
          consiglio_differenziazione: { type: 'string' },
        },
      },
    });
    setKwResult({ ...result, keyword: kw });
    setKwLoading(false);
  };

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const fetchAnalysis = async () => {
    setLoading(true);
    setData(null);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `Sei un esperto di Amazon KDP e ricerca di mercato per libri da colorare per bambini.
Analizza le tendenze di ricerca ATTUALI su Amazon (marzo 2026) per libri da colorare per bambini 2-5 anni.
Usa la tua conoscenza aggiornata di Amazon Best Sellers, Google Trends, ricerche keyword tool e social media.

Per ciascuna delle seguenti nicchie fornisci dati realistici e aggiornati:
animali, dinosauri, unicorni, veicoli, natura, cibo_carino, mondo_marino, fattoria, spazio, stagioni

Per ogni nicchia fornisci:
- nome: nome visualizzato in italiano con emoji
- categoria: slug (uno tra: animali, dinosauri, unicorni, veicoli, natura, cibo_carino, mondo_marino, fattoria, spazio, stagioni)
- domanda: livello di domanda ("alta", "media", "bassa")
- competizione: livello di competizione ("alta", "media", "bassa")
- punteggio_opportunita: da 1 a 100 (alto = alta domanda + bassa competizione)
- volume_ricerche_mensili: stima numero ricerche mensili Amazon (numero intero)
- trend: direzione tendenza ("↑ In crescita", "→ Stabile", "↓ In calo")
- motivo_trend: breve spiegazione in 1-2 frasi del perché questo trend sta accadendo ora
- sotto_nicchie: array di 3 idee specifiche e originali per sotto-nicchie con alto potenziale
- prezzo_medio_competitor: prezzo medio USD dei top competitor
- keywords_top: array di 4 keyword di ricerca Amazon più usate per questa nicchia

Poi fornisci:
- insight_generale: 2-3 frasi di analisi del mercato complessivo attuale
- nicchia_consigliata: categoria slug della nicchia più promettente in questo momento
- motivo_consiglio: spiegazione dettagliata del perché

Rispondi con dati realistici basati sulle tendenze reali di Amazon 2025-2026.`,
      add_context_from_internet: true,
      response_json_schema: {
        type: "object",
        properties: {
          nicchie: {
            type: "array",
            items: {
              type: "object",
              properties: {
                nome: { type: "string" },
                categoria: { type: "string" },
                domanda: { type: "string" },
                competizione: { type: "string" },
                punteggio_opportunita: { type: "number" },
                volume_ricerche_mensili: { type: "number" },
                trend: { type: "string" },
                motivo_trend: { type: "string" },
                sotto_nicchie: { type: "array", items: { type: "string" } },
                prezzo_medio_competitor: { type: "number" },
                keywords_top: { type: "array", items: { type: "string" } },
              },
            },
          },
          insight_generale: { type: "string" },
          nicchia_consigliata: { type: "string" },
          motivo_consiglio: { type: "string" },
        },
      },
      model: "gemini_3_flash",
    });
    setData(result);
    setLastUpdated(new Date());
    setLoading(false);
  };

  const sorted = data?.nicchie
    ? [...data.nicchie].sort((a, b) => b.punteggio_opportunita - a.punteggio_opportunita)
    : [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-heading font-bold flex items-center gap-2">
          <TrendingUp className="w-7 h-7 text-primary" /> Analisi Nicchie Amazon KDP
        </h1>
        <p className="text-muted-foreground mt-1">
          Analizza keyword personalizzate e scopri le nicchie più redditizie con dati di mercato reali
        </p>
      </div>

      {/* Empty state */}
      {!data && !loading && (
        <Card className="p-12 text-center border-dashed border-2">
          <div className="text-5xl mb-4">📊</div>
          <h2 className="font-heading font-bold text-xl mb-2">Scopri le Nicchie più Redditizie</h2>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            L'AI analizza Amazon, Google Trends e i dati di mercato reali per dirti esattamente
            dove c'è più opportunità di guadagno con i libri da colorare.
          </p>
          <Button onClick={fetchAnalysis} size="lg" className="gap-2 rounded-xl">
            <Search className="w-4 h-4" /> Avvia Analisi Gratuita
          </Button>
          <p className="text-xs text-muted-foreground mt-3">Usa dati di ricerca live da internet · ~30 secondi</p>
        </Card>
      )}

      {/* Loading */}
      {loading && (
        <Card className="p-10 text-center border-0 shadow-sm">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4 animate-float">
            <TrendingUp className="w-8 h-8 text-primary animate-pulse" />
          </div>
          <h2 className="font-heading font-bold text-xl mb-2">Analizzando il mercato Amazon...</h2>
          <p className="text-muted-foreground text-sm">
            Raccolta dati da Amazon Best Sellers, Google Trends e keyword research live
          </p>
          <div className="flex justify-center gap-1.5 mt-4">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </Card>
      )}

      {/* ── KEYWORD ANALYZER ── */}
      <div className="border-t border-border pt-6">
        <div className="mb-4">
          <h2 className="text-xl font-heading font-bold flex items-center gap-2">
            <BookText className="w-5 h-5 text-accent" /> Analisi Keyword Personalizzata
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Inserisci una keyword o nicchia specifica per ricevere titoli ottimizzati, sottotitoli e stima della concorrenza
          </p>
        </div>

        <div className="flex gap-3">
          <Input
            value={kwInput}
            onChange={e => setKwInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !kwLoading && analyzeKeyword()}
            placeholder="Es: dinosauri kawaii, unicorni spazio, cani poliziotti, Halloween bambini..."
            className="rounded-xl flex-1"
          />
          <Button
            onClick={analyzeKeyword}
            disabled={kwLoading || !kwInput.trim()}
            className="gap-2 rounded-xl shadow shadow-primary/20 whitespace-nowrap"
          >
            {kwLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {kwLoading ? 'Analisi...' : 'Analizza'}
          </Button>
        </div>

        {/* KW Loading */}
        {kwLoading && (
          <Card className="mt-4 p-8 text-center border-0 shadow-sm">
            <div className="flex justify-center gap-1.5 mb-3">
              {[0,1,2,3].map(i => (
                <div key={i} className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: `${i * 0.12}s` }} />
              ))}
            </div>
            <p className="text-sm text-muted-foreground">Analizzando la competizione su Amazon per <strong>"{kwInput}"</strong>...</p>
          </Card>
        )}

        {/* KW Result */}
        {kwResult && !kwLoading && (
          <div className="mt-5 space-y-4">
            {/* Difficulty header */}
            <Card className="p-5 border-0 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground mb-1">Keyword analizzata</p>
                  <h3 className="font-heading font-bold text-lg">"{kwResult.keyword}"</h3>
                </div>
                <div className="flex items-center gap-6 flex-wrap">
                  <div className="text-center">
                    <div className="text-3xl font-heading font-bold text-primary">{kwResult.punteggio_difficolta}</div>
                    <div className="text-[10px] text-muted-foreground">difficoltà /100</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-heading font-bold">{kwResult.stima_concorrenti?.toLocaleString('it-IT')}</div>
                    <div className="text-[10px] text-muted-foreground">concorrenti stimati</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl font-heading font-bold text-green-600">{kwResult.prezzo_consigliato}</div>
                    <div className="text-[10px] text-muted-foreground">prezzo consigliato</div>
                  </div>
                </div>
              </div>

              {/* Difficulty bar */}
              <div className="mt-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Difficoltà competizione</span>
                  <Badge className={cn('border text-xs', DIFFICULTY_CONFIG[kwResult.difficolta_competizione]?.color || '')}>
                    {DIFFICULTY_CONFIG[kwResult.difficolta_competizione]?.label || kwResult.difficolta_competizione}
                  </Badge>
                </div>
                <div className="w-full h-2 bg-muted rounded-full">
                  <div
                    className={cn('h-full rounded-full transition-all', DIFFICULTY_CONFIG[kwResult.difficolta_competizione]?.bar || 'bg-primary')}
                    style={{ width: `${kwResult.punteggio_difficolta}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-muted/50 rounded-xl p-3">
                  <p className="text-xs font-semibold mb-1 text-foreground">📊 Analisi Concorrenza</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{kwResult.motivazione_difficolta}</p>
                </div>
                <div className="bg-green-50 border border-green-100 rounded-xl p-3">
                  <p className="text-xs font-semibold mb-1 text-green-800">💡 Opportunità</p>
                  <p className="text-xs text-green-700 leading-relaxed">{kwResult.opportunita}</p>
                </div>
              </div>

              {kwResult.consiglio_differenziazione && (
                <div className="mt-3 bg-primary/5 border border-primary/20 rounded-xl p-3">
                  <p className="text-xs font-semibold mb-1 text-primary">🎯 Come Differenziarti</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{kwResult.consiglio_differenziazione}</p>
                </div>
              )}

              <div className="flex gap-3 mt-3 flex-wrap text-xs text-muted-foreground">
                <span>👶 Età: <strong>{kwResult.fascia_eta_consigliata}</strong></span>
              </div>
            </Card>

            {/* Titles & Subtitles */}
            <Card className="p-5 border-0 shadow-sm">
              <h4 className="font-heading font-semibold mb-4 flex items-center gap-2">
                <BookText className="w-4 h-4 text-primary" /> Titoli e Sottotitoli Ottimizzati
              </h4>
              <div className="space-y-3">
                {(kwResult.titoli_suggeriti || []).map((titolo, i) => (
                  <div key={i} className="border border-border rounded-xl p-3 hover:border-primary/40 transition-all">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <p className="font-semibold text-sm flex-1">{titolo}</p>
                      <button
                        onClick={() => copyText(titolo, `titolo-${i}`)}
                        className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
                        title="Copia titolo"
                      >
                        {copied === `titolo-${i}` ? <CheckCheck className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    {kwResult.sottotitoli_suggeriti?.[i] && (
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-muted-foreground italic flex-1">{kwResult.sottotitoli_suggeriti[i]}</p>
                        <button
                          onClick={() => copyText(kwResult.sottotitoli_suggeriti[i], `sub-${i}`)}
                          className="text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
                          title="Copia sottotitolo"
                        >
                          {copied === `sub-${i}` ? <CheckCheck className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            {/* Related keywords */}
            {kwResult.keywords_correlate?.length > 0 && (
              <Card className="p-5 border-0 shadow-sm">
                <h4 className="font-heading font-semibold mb-3 flex items-center gap-2">
                  🔑 Keywords Correlate ad Alto Potenziale
                </h4>
                <div className="flex flex-wrap gap-2">
                  {kwResult.keywords_correlate.map((kw, i) => (
                    <button
                      key={i}
                      onClick={() => { setKwInput(kw); setKwResult(null); }}
                      className="text-xs bg-muted hover:bg-primary/10 hover:text-primary border border-border hover:border-primary/30 px-3 py-1.5 rounded-full transition-all"
                      title="Analizza questa keyword"
                    >
                      {kw} →
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2">Clicca su una keyword per analizzarla</p>
              </Card>
            )}

            {/* CTA */}
            <div className="flex justify-center">
              <Button
                onClick={() => navigate('/auto')}
                className="gap-2 rounded-xl shadow-lg shadow-primary/25"
              >
                <Zap className="w-4 h-4" /> Crea Libro su "{kwResult.keyword}"
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Divider before market analysis */}
      <div className="border-t border-border pt-2">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div>
            <h2 className="text-xl font-heading font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Analisi di Mercato Generale
            </h2>
            {lastUpdated && (
              <p className="text-xs text-muted-foreground mt-0.5">Aggiornato: {lastUpdated.toLocaleTimeString('it-IT')}</p>
            )}
          </div>
          <Button onClick={fetchAnalysis} disabled={loading} className="gap-2 rounded-xl shadow shadow-primary/20" size="sm">
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {loading ? 'Analisi in corso...' : data ? 'Aggiorna' : 'Avvia Analisi Mercato'}
          </Button>
        </div>
      </div>

      {/* Results */}
      {data && !loading && (
        <>
          {/* Insight box */}
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-r from-primary/5 via-accent/5 to-primary/5">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-heading font-semibold text-sm mb-1">📊 Analisi Mercato Attuale</p>
                <p className="text-sm text-muted-foreground">{data.insight_generale}</p>
                {data.nicchia_consigliata && (
                  <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-xl">
                    <p className="text-sm font-semibold text-green-800 flex items-center gap-1.5">
                      <Star className="w-4 h-4 text-yellow-500" />
                      Nicchia Consigliata: <span className="capitalize">{data.nicchia_consigliata.replace('_', ' ')}</span>
                    </p>
                    <p className="text-xs text-green-700 mt-1">{data.motivo_consiglio}</p>
                    <Button
                      size="sm"
                      className="mt-2 gap-1.5 rounded-lg text-xs"
                      onClick={() => navigate(`/auto?categoria=${data.nicchia_consigliata}`)}
                    >
                      <Zap className="w-3 h-3" /> Crea Libro in questa Nicchia
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Nicchie grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sorted.map((nicchia, idx) => (
              <Card key={nicchia.categoria} className={cn(
                "p-5 border shadow-sm hover:shadow-md transition-all",
                nicchia.categoria === data.nicchia_consigliata && "border-primary/40 ring-2 ring-primary/20"
              )}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading font-bold text-base">{nicchia.nome}</h3>
                      {nicchia.categoria === data.nicchia_consigliata && (
                        <Badge className="bg-yellow-400 text-yellow-900 text-[10px]">⭐ TOP</Badge>
                      )}
                      {idx === 0 && nicchia.categoria !== data.nicchia_consigliata && (
                        <Badge variant="outline" className="text-[10px]">🏆 #1</Badge>
                      )}
                    </div>
                    <p className="text-xs text-primary font-medium mt-0.5">{nicchia.trend}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-heading font-bold text-primary">{nicchia.punteggio_opportunita}</div>
                    <div className="text-[10px] text-muted-foreground">opportunità</div>
                  </div>
                </div>

                {/* Score bar */}
                <div className="w-full h-1.5 bg-muted rounded-full mb-3">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${nicchia.punteggio_opportunita}%` }}
                  />
                </div>

                <div className="flex gap-2 mb-3 flex-wrap">
                  <Badge className={cn("border text-xs", DEMAND_COLORS[nicchia.domanda])}>
                    Domanda {nicchia.domanda}
                  </Badge>
                  <Badge variant="outline" className={cn("text-xs", COMPETITION_COLORS[nicchia.competizione])}>
                    Concorrenza {nicchia.competizione}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    ~{nicchia.volume_ricerche_mensili?.toLocaleString('it-IT')} ric/mese
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{nicchia.motivo_trend}</p>

                {nicchia.sotto_nicchie?.length > 0 && (
                  <div className="mb-3">
                    <p className="text-xs font-semibold text-foreground mb-1.5">💡 Idee Specifiche:</p>
                    <div className="space-y-1">
                      {nicchia.sotto_nicchie.map((sn, i) => (
                        <p key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                          <span className="text-primary mt-0.5">•</span> {sn}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {nicchia.keywords_top?.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-foreground mb-1.5">🔑 Keywords Amazon:</p>
                    <div className="flex flex-wrap gap-1">
                      {nicchia.keywords_top.map((kw, i) => (
                        <span key={i} className="text-[10px] bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">
                    Prezzo medio competitor: <strong>${nicchia.prezzo_medio_competitor}</strong>
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 rounded-lg text-xs h-7"
                    onClick={() => navigate(`/auto?categoria=${nicchia.categoria}`)}
                  >
                    <Zap className="w-3 h-3" /> Crea Libro
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}