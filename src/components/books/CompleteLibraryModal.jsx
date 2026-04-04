import React, { useState, useRef, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Loader2, CheckCircle2, XCircle, PauseCircle, PlayCircle, X, BookOpen, Image, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

const STORAGE_KEY = 'completeLibrary_progress';

export default function CompleteLibraryModal({ onClose, onDone }) {
  const [phase, setPhase] = useState('idle'); // idle | scanning | running | paused | done
  const [resumeData, setResumeData] = useState(null);

  // Scan results
  const [incompleteBooks, setIncompleteBooks] = useState([]);
  const [totalMissingPages, setTotalMissingPages] = useState(0);

  // Progress
  const [currentBookIndex, setCurrentBookIndex] = useState(0);
  const [currentBookName, setCurrentBookName] = useState('');
  const [currentPageLabel, setCurrentPageLabel] = useState('');
  const [completedPages, setCompletedPages] = useState(0);
  const [failedPages, setFailedPages] = useState(0);
  const [completedBooks, setCompletedBooks] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [log, setLog] = useState([]);

  const pausedRef = useRef(false);
  const cancelledRef = useRef(false);
  const wakeLockRef = useRef(null);
  const completedPagesRef = useRef(0);
  const failedPagesRef = useRef(0);
  const incompleteBooksRef = useRef([]);

  // Check for interrupted session on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data = JSON.parse(saved);
        if (data && data.timestamp && Date.now() - data.timestamp < 24 * 60 * 60 * 1000) {
          setResumeData(data);
        }
      } catch {}
    }
  }, []);

  // Elapsed timer
  useEffect(() => {
    if (!startTime || phase === 'done') return;
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime, phase]);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  };

  const formatEstimate = (pages) => {
    const seconds = pages * 5;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h} ore e ${m} minuti`;
    if (m > 0) return `${m} minuti`;
    return `${seconds} secondi`;
  };

  const addLog = (msg) => setLog(prev => [...prev.slice(-99), msg]);

  const saveProgress = (bookIdx, pagesDone, pagesFailed) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      timestamp: Date.now(),
      bookIndex: bookIdx,
      completedPages: pagesDone,
      failedPages: pagesFailed,
    }));
  };

  const acquireWakeLock = async () => {
    try {
      if (navigator.wakeLock) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch {}
  };

  const releaseWakeLock = () => {
    try { wakeLockRef.current?.release(); } catch {}
  };

  const waitIfPaused = async () => {
    while (pausedRef.current && !cancelledRef.current) {
      await new Promise(r => setTimeout(r, 300));
    }
  };

  const scanBooks = async () => {
    setPhase('scanning');
    addLog('📚 Scansione libreria in corso...');

    const allBooks = await base44.entities.Book.list('-created_date', 500);
    addLog(`✅ ${allBooks.length} libri trovati. Controllo pagine...`);

    const incomplete = [];
    let totalMissing = 0;

    for (let i = 0; i < allBooks.length; i++) {
      const book = allBooks[i];
      addLog(`🔍 [${i + 1}/${allBooks.length}] Controllo "${book.titolo}"...`);
      const pages = await base44.entities.BookPage.filter({ book_id: book.id }, 'numero_pagina', 500);
      const missing = pages.filter(p => !p.immagine_url || p.stato === 'da_generare');
      if (missing.length > 0) {
        incomplete.push({ book, missingPages: missing, totalPages: pages.length });
        totalMissing += missing.length;
        addLog(`  ⚠️ ${missing.length} pagine mancanti`);
      }
    }

    setIncompleteBooks(incomplete);
    incompleteBooksRef.current = incomplete;
    setTotalMissingPages(totalMissing);

    if (incomplete.length === 0) {
      addLog('🎉 Tutti i libri sono già completi!');
      setPhase('done');
      onDone();
      return;
    }

    addLog(`\n📊 Trovati ${incomplete.length} libri incompleti con ${totalMissing} pagine da generare.`);
    setPhase('ready');
  };

  const startProcessing = async (startBookIdx = 0, startCompleted = 0, startFailed = 0) => {
    pausedRef.current = false;
    cancelledRef.current = false;
    completedPagesRef.current = startCompleted;
    failedPagesRef.current = startFailed;

    setCompletedPages(startCompleted);
    setFailedPages(startFailed);
    setStartTime(Date.now());
    setPhase('running');
    await acquireWakeLock();

    const books = incompleteBooksRef.current;

    for (let bi = startBookIdx; bi < books.length; bi++) {
      if (cancelledRef.current) break;
      await waitIfPaused();

      const { book, missingPages } = books[bi];
      setCurrentBookIndex(bi + 1);
      setCurrentBookName(book.titolo);
      addLog(`\n📖 Elaborazione: "${book.titolo}" (${missingPages.length} pagine mancanti)`);

      for (const page of missingPages) {
        if (cancelledRef.current) break;
        await waitIfPaused();

        setCurrentPageLabel(`Pagina ${page.numero_pagina} di ${book.numero_pagine || '?'}`);

        let attempts = 0;
        let success = false;

        while (attempts < 3 && !success && !cancelledRef.current) {
          attempts++;
          try {
            const pagePrompt = `Children's coloring book page, toddlers 2-5 years. PURE BLACK AND WHITE LINE ART ONLY.
Subject: ${page.soggetto}. Theme: ${book.titolo}. Category: ${book.categoria}.
Very thick bold black outlines, simple large cute rounded shapes, kawaii cartoon style.
Single large centered illustration. Pure white background only.
NO shading, NO gray, NO color. Only clean black lines on white. Full page illustration.
DO NOT DRAW: barcode, ISBN, QR code, price, any text, any numbers in boxes.`;

            const result = await base44.integrations.Core.GenerateImage({ prompt: pagePrompt });

            await base44.entities.BookPage.update(page.id, {
              immagine_url: result.url,
              stato: 'generata',
              prompt_usato: pagePrompt,
            });

            completedPagesRef.current += 1;
            setCompletedPages(completedPagesRef.current);
            addLog(`  ✅ Pagina ${page.numero_pagina} completata`);
            success = true;

            if (completedPagesRef.current % 10 === 0) {
              saveProgress(bi, completedPagesRef.current, failedPagesRef.current);
            }
          } catch (err) {
            if (attempts < 3) {
              const waitMs = err?.response?.status === 429 ? 30000 : 10000 * attempts;
              addLog(`  ⚠️ Pagina ${page.numero_pagina} tentativo ${attempts} fallito (${err?.response?.status || 'errore'}), attendo ${waitMs/1000}s...`);
              await new Promise(r => setTimeout(r, waitMs));
            }
          }
        }

        if (!success) {
          await base44.entities.BookPage.update(page.id, { stato: 'errore' });
          failedPagesRef.current += 1;
          setFailedPages(failedPagesRef.current);
          addLog(`  ❌ Pagina ${page.numero_pagina} fallita dopo 3 tentativi`);
        }

        await new Promise(r => setTimeout(r, 8000));
      }

      if (!cancelledRef.current) {
        await base44.entities.Book.update(book.id, { stato: 'pronto_kdp' });
        setCompletedBooks(prev => prev + 1);
        addLog(`🎉 Libro "${book.titolo}" completato!`);
      }
    }

    localStorage.removeItem(STORAGE_KEY);
    releaseWakeLock();
    setPhase('done');
    setCurrentBookName('');
    setCurrentPageLabel('');
    onDone();
    addLog('\n✅ Completamento libreria terminato!');
  };

  const handleStart = () => {
    startProcessing(0, 0, 0);
  };

  const handleResume = () => {
    if (resumeData) {
      setCompletedPages(resumeData.completedPages || 0);
      setFailedPages(resumeData.failedPages || 0);
      startProcessing(resumeData.bookIndex || 0, resumeData.completedPages || 0, resumeData.failedPages || 0);
      setResumeData(null);
    }
  };

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;
    setPhase(pausedRef.current ? 'paused' : 'running');
  };

  const handleCancel = () => {
    cancelledRef.current = true;
    releaseWakeLock();
    setPhase('done');
    onDone();
  };

  const totalBooks = incompleteBooks.length;
  const remainingPages = Math.max(0, totalMissingPages - completedPages - failedPages);
  const estimatedRemaining = remainingPages * 5;
  const bookProgress = totalBooks > 0 ? Math.round((currentBookIndex / totalBooks) * 100) : 0;
  const pageProgress = totalMissingPages > 0 ? Math.round(((completedPages + failedPages) / totalMissingPages) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="font-heading font-bold text-xl flex items-center gap-2">
                {phase === 'done' ? '🎉' : phase === 'scanning' ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : '🌙'}
                {phase === 'done' ? 'Libreria Completata!' : 'Completamento Automatico Libreria'}
              </h2>
              {phase !== 'done' && (
                <p className="text-sm text-muted-foreground mt-1">
                  Lascia il browser aperto — il sistema lavorerà automaticamente
                </p>
              )}
            </div>
            {phase === 'done' && (
              <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl">
                <X className="w-5 h-5" />
              </Button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* Resume banner */}
          {phase === 'idle' && resumeData && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-amber-800 text-sm">Sessione interrotta trovata</p>
                <p className="text-xs text-amber-600 mt-0.5">{resumeData.completedPages} pagine già completate</p>
              </div>
              <Button size="sm" onClick={handleResume} className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white gap-1.5">
                <PlayCircle className="w-4 h-4" /> Riprendi
              </Button>
            </div>
          )}

          {/* Scan / Start */}
          {phase === 'idle' && (
            <div className="text-center py-6 space-y-4">
              <p className="text-muted-foreground">
                Analizza tutti i libri e genera automaticamente le illustrazioni mancanti.
              </p>
              <Button onClick={scanBooks} size="lg" className="gap-2 rounded-xl shadow-lg shadow-primary/25 font-heading px-8">
                <Loader2 className="w-5 h-5" /> Avvia Scansione
              </Button>
            </div>
          )}

          {/* Ready — show summary before starting */}
          {phase === 'ready' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-muted rounded-xl p-4 text-center">
                  <p className="text-2xl font-heading font-bold text-primary">{incompleteBooks.length}</p>
                  <p className="text-xs text-muted-foreground mt-1">Libri incompleti</p>
                </div>
                <div className="bg-muted rounded-xl p-4 text-center">
                  <p className="text-2xl font-heading font-bold text-accent">{totalMissingPages}</p>
                  <p className="text-xs text-muted-foreground mt-1">Pagine da generare</p>
                </div>
                <div className="bg-muted rounded-xl p-4 text-center">
                  <p className="text-lg font-heading font-bold text-muted-foreground">{formatEstimate(totalMissingPages)}</p>
                  <p className="text-xs text-muted-foreground mt-1">Tempo stimato</p>
                </div>
              </div>
              <div className="text-center pt-2">
                <Button onClick={handleStart} size="lg" className="gap-2 rounded-xl shadow-lg shadow-primary/25 font-heading px-10">
                  <PlayCircle className="w-5 h-5" /> Inizia Completamento
                </Button>
              </div>
            </div>
          )}

          {/* Running / Paused */}
          {(phase === 'running' || phase === 'paused') && (
            <div className="space-y-4">
              {/* Progress bars */}
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Libri — {currentBookIndex}/{totalBooks}</span>
                    <span>{bookProgress}%</span>
                  </div>
                  <Progress value={bookProgress} className="h-2.5 rounded-full" />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>Pagine — {completedPages + failedPages}/{totalMissingPages}</span>
                    <span>{pageProgress}%</span>
                  </div>
                  <Progress value={pageProgress} className="h-2.5 rounded-full" />
                </div>
              </div>

              {/* Current status card */}
              {currentBookName && (
                <div className={`rounded-xl p-4 border ${phase === 'paused' ? 'bg-amber-50 border-amber-200' : 'bg-primary/5 border-primary/20'}`}>
                  {phase === 'paused' && (
                    <p className="text-xs font-semibold text-amber-600 mb-2">IN PAUSA</p>
                  )}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Libro in elaborazione</p>
                        <p className="font-medium truncate">{currentBookName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Image className="w-4 h-4 text-accent shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Pagina corrente</p>
                        <p className="font-medium">{currentPageLabel}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Tempo trascorso</p>
                        <p className="font-medium">{formatTime(elapsed)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Tempo rimanente</p>
                        <p className="font-medium">{formatEstimate(remainingPages)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Counters */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-heading font-bold text-green-600">{completedPages}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Completate</p>
                </div>
                <div className="bg-red-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-heading font-bold text-red-500">{failedPages}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Fallite</p>
                </div>
                <div className="bg-muted rounded-xl p-3 text-center">
                  <p className="text-xl font-heading font-bold text-muted-foreground">{remainingPages}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Rimanenti</p>
                </div>
              </div>
            </div>
          )}

          {/* Done summary */}
          {phase === 'done' && (
            <div className="bg-green-50 rounded-xl p-6 border border-green-200 text-center space-y-2">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto mb-3" />
              <p className="font-heading font-bold text-green-800 text-lg">Libreria Completata!</p>
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div>
                  <p className="text-2xl font-bold text-green-700">{completedBooks}</p>
                  <p className="text-xs text-green-600">Libri completati</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-700">{completedPages}</p>
                  <p className="text-xs text-green-600">Pagine generate</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-red-500">{failedPages}</p>
                  <p className="text-xs text-red-400">Errori</p>
                </div>
              </div>
            </div>
          )}

          {/* Log */}
          {log.length > 0 && (
            <div className="bg-muted/50 rounded-xl p-4 max-h-48 overflow-y-auto space-y-0.5">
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