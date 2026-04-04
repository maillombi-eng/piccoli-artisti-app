import React, { useState, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, CheckCircle2, XCircle, PauseCircle, PlayCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const checkImageSize = (url) => {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
};

export default function SyncLibraryModal({ onClose, onDone }) {
  const [phase, setPhase] = useState('idle'); // idle | running | paused | done
  const [allBooks, setAllBooks] = useState([]);
  const [current, setCurrent] = useState(0);
  const [currentBook, setCurrentBook] = useState(null);
  const [currentSide, setCurrentSide] = useState('');
  const [log, setLog] = useState([]);
  const [stats, setStats] = useState({ skipped: 0, fixed: 0, failed: 0 });
  const pausedRef = useRef(false);
  const cancelledRef = useRef(false);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const generateCoverForBook = async (book, side) => {
    const prompt = side === 'fronte'
      ? `Professional Amazon KDP children's coloring book FRONT COVER. Portrait 8.5x11 inches.
         Title: "${book.titolo}". Category: ${book.categoria}. Style: ${book.stile || 'kawaii'} kawaii cartoon.
         Vibrant illustration filling every pixel edge to edge. No white spaces. No barcode. No text boxes.
         300 DPI. RGB. CRITICAL: NO white areas anywhere.`
      : `Amazon KDP children's coloring book BACK COVER. Portrait 8.5x11 inches.
         Same style and characters as front cover. Category: ${book.categoria}.
         Full-page colorful kawaii illustration edge to edge. No white spaces. No barcode. No text.
         300 DPI. RGB. CRITICAL: NO white areas anywhere.`;

    const result = await base44.integrations.Core.GenerateImage({ prompt });
    await base44.entities.Book.update(book.id, {
      [side === 'fronte' ? 'copertina_fronte_url' : 'copertina_retro_url']: result.url,
    });
  };

  const waitIfPaused = async () => {
    while (pausedRef.current && !cancelledRef.current) {
      await new Promise(r => setTimeout(r, 300));
    }
  };

  const startSync = async () => {
    cancelledRef.current = false;
    pausedRef.current = false;
    setLog([]);
    setStats({ skipped: 0, fixed: 0, failed: 0 });
    setCurrent(0);
    setPhase('running');

    addLog('📚 Caricamento libri in corso...');
    const books = await base44.entities.Book.list('-created_date', 500);
    setAllBooks(books);
    addLog(`✅ ${books.length} libri trovati. Inizio controllo copertine...`);

    let skipped = 0, fixed = 0, failed = 0;

    for (let i = 0; i < books.length; i++) {
      if (cancelledRef.current) break;
      await waitIfPaused();

      const book = books[i];
      setCurrent(i + 1);
      setCurrentBook(book);

      // Check front cover
      try {
        setCurrentSide('Copertina Frontale');
        if (book.copertina_fronte_url) {
          const size = await checkImageSize(book.copertina_fronte_url);
          if (!size || size.width !== 2587 || size.height !== 3375) {
            addLog(`🔄 [${i+1}/${books.length}] "${book.titolo}" — fronte (${size ? `${size.width}x${size.height}` : 'errore caricamento'})`);
            await generateCoverForBook(book, 'fronte');
            fixed++;
            setStats(s => ({ ...s, fixed: fixed }));
            addLog(`  ✅ Copertina frontale rigenerata`);
          } else {
            skipped++;
            setStats(s => ({ ...s, skipped: skipped }));
            addLog(`  ⏭️ [${i+1}/${books.length}] "${book.titolo}" — fronte OK`);
          }
        } else {
          addLog(`🔄 [${i+1}/${books.length}] "${book.titolo}" — fronte mancante`);
          await generateCoverForBook(book, 'fronte');
          fixed++;
          setStats(s => ({ ...s, fixed: fixed }));
          addLog(`  ✅ Copertina frontale generata`);
        }
      } catch (err) {
        failed++;
        setStats(s => ({ ...s, failed: failed }));
        addLog(`  ❌ "${book.titolo}" fronte — errore: ${err.message}`);
      }

      if (cancelledRef.current) break;
      await waitIfPaused();

      // Check back cover
      try {
        setCurrentSide('Copertina Posteriore');
        if (book.copertina_retro_url) {
          const size = await checkImageSize(book.copertina_retro_url);
          if (!size || size.width !== 2587 || size.height !== 3375) {
            addLog(`🔄 [${i+1}/${books.length}] "${book.titolo}" — retro (${size ? `${size.width}x${size.height}` : 'errore caricamento'})`);
            await generateCoverForBook(book, 'retro');
            fixed++;
            setStats(s => ({ ...s, fixed: fixed }));
            addLog(`  ✅ Copertina posteriore rigenerata`);
          } else {
            skipped++;
            setStats(s => ({ ...s, skipped: skipped }));
          }
        } else {
          addLog(`🔄 [${i+1}/${books.length}] "${book.titolo}" — retro mancante`);
          await generateCoverForBook(book, 'retro');
          fixed++;
          setStats(s => ({ ...s, fixed: fixed }));
          addLog(`  ✅ Copertina posteriore generata`);
        }
      } catch (err) {
        failed++;
        setStats(s => ({ ...s, failed: failed }));
        addLog(`  ❌ "${book.titolo}" retro — errore: ${err.message}`);
      }

      await new Promise(r => setTimeout(r, 2000));
    }

    setPhase('done');
    setCurrentBook(null);
    addLog(`\n🎉 Sincronizzazione completata!`);
    onDone();
  };

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPhase(pausedRef.current ? 'paused' : 'running');
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    setPhase('done');
    onDone();
  };

  const progress = allBooks.length > 0 ? Math.round((current / allBooks.length) * 100) : 0;
  const remaining = allBooks.length - current;
  const estMinutes = Math.ceil((remaining * 2 * 2) / 60); // ~2 covers * 2s delay

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border flex items-center justify-between">
          <div>
            <h2 className="font-heading font-bold text-xl flex items-center gap-2">
              {phase === 'done' ? '✅' : <Loader2 className="w-5 h-5 animate-spin text-primary" />}
              {phase === 'done' ? 'Sincronizzazione Completata' : 'Sincronizzazione Libreria in corso...'}
            </h2>
            {phase !== 'idle' && phase !== 'done' && allBooks.length > 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                Libro {current} di {allBooks.length} — ~{estMinutes} min rimanenti
              </p>
            )}
          </div>
          {phase === 'done' && (
            <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl">
              <X className="w-5 h-5" />
            </Button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Start button */}
          {phase === 'idle' && (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-6">
                Controlla tutti i libri e rigenera le copertine con dimensioni errate (2587×3375px richiesti).
              </p>
              <Button onClick={startSync} size="lg" className="gap-2 rounded-xl shadow-lg shadow-primary/25 font-heading px-8">
                <Loader2 className="w-5 h-5" /> Avvia Sincronizzazione
              </Button>
            </div>
          )}

          {/* Progress */}
          {phase !== 'idle' && allBooks.length > 0 && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{progress}%</span>
                <span>{current}/{allBooks.length}</span>
              </div>
              <Progress value={progress} className="h-3 rounded-full" />
            </div>
          )}

          {/* Current book */}
          {currentBook && phase !== 'done' && (
            <div className="bg-primary/5 rounded-xl p-4 border border-primary/20">
              <p className="text-xs text-muted-foreground font-medium mb-1">IN ELABORAZIONE</p>
              <p className="font-heading font-semibold">{currentBook.titolo}</p>
              <p className="text-sm text-primary">{currentSide}</p>
            </div>
          )}

          {/* Stats */}
          {phase !== 'idle' && (
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-muted rounded-xl p-4 text-center">
                <p className="text-2xl font-heading font-bold text-green-600">{stats.skipped}</p>
                <p className="text-xs text-muted-foreground mt-1">Già corretti</p>
              </div>
              <div className="bg-primary/5 rounded-xl p-4 text-center border border-primary/20">
                <p className="text-2xl font-heading font-bold text-primary">{stats.fixed}</p>
                <p className="text-xs text-muted-foreground mt-1">Corretti</p>
              </div>
              <div className="bg-red-50 rounded-xl p-4 text-center">
                <p className="text-2xl font-heading font-bold text-red-500">{stats.failed}</p>
                <p className="text-xs text-muted-foreground mt-1">Falliti</p>
              </div>
            </div>
          )}

          {/* Done summary */}
          {phase === 'done' && (
            <div className="bg-green-50 rounded-xl p-5 border border-green-200 text-center space-y-1">
              <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
              <p className="font-heading font-semibold text-green-800">Libreria sincronizzata!</p>
              <p className="text-sm text-green-700">{stats.fixed} copertine corrette · {stats.skipped} già ok · {stats.failed} falliti</p>
            </div>
          )}

          {/* Log */}
          {log.length > 0 && (
            <div className="bg-muted/50 rounded-xl p-4 max-h-52 overflow-y-auto space-y-1">
              {log.map((entry, i) => (
                <p key={i} className="text-xs font-mono text-muted-foreground whitespace-pre-wrap">{entry}</p>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border flex gap-3 justify-end">
          {(phase === 'running' || phase === 'paused') && (
            <>
              <Button variant="outline" onClick={togglePause} className="gap-2 rounded-xl">
                {phase === 'paused' ? <><PlayCircle className="w-4 h-4" /> Riprendi</> : <><PauseCircle className="w-4 h-4" /> Pausa</>}
              </Button>
              <Button variant="destructive" onClick={handleCancel} className="gap-2 rounded-xl">
                <XCircle className="w-4 h-4" /> Annulla
              </Button>
            </>
          )}
          {phase === 'done' && (
            <Button onClick={onClose} className="rounded-xl gap-2">
              <CheckCircle2 className="w-4 h-4" /> Chiudi
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}