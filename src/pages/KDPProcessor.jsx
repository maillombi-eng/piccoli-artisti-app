import React, { useState, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle, Download, Layers, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export default function KDPProcessor() {
  const [file, setFile] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef();

  const handleFile = async (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf') {
      setError('Solo file PDF sono accettati.');
      toast.error('Formato non valido — carica solo file PDF.');
      return;
    }
    setError(null);
    setResult(null);
    setFile(f);
    setFileUrl(null);

    // Upload immediately
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file: f });
      setFileUrl(file_url);
      toast.success('PDF caricato, pronto per la generazione!');
    } catch (e) {
      setError('Errore durante il caricamento: ' + e.message);
      toast.error('Errore upload');
    }
    setUploading(false);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  }, []);

  const onDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const onDragLeave = useCallback(() => setDragOver(false), []);

  const handleGenerate = async () => {
    if (!fileUrl) return;
    setProcessing(true);
    setError(null);
    setResult(null);
    try {
      const response = await base44.functions.invoke('processKDPCover', { file_url: fileUrl });
      const data = response.data;
      if (data.error) throw new Error(data.error);
      setResult(data);
      toast.success('Copertina KDP generata con successo!');
    } catch (e) {
      setError('Errore: ' + e.message);
      toast.error('Errore durante la generazione');
    }
    setProcessing(false);
  };

  const handleDownload = () => {
    if (!result?.pdf_data_uri) return;
    const a = document.createElement('a');
    a.href = result.pdf_data_uri;
    const safeName = (file?.name || 'cover').replace(/\.pdf$/i, '');
    a.download = `${safeName}_KDP_17700x11250.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleReset = () => {
    setFile(null);
    setFileUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-background flex items-start justify-center p-6 pt-12">
      <div className="w-full max-w-2xl space-y-6">

        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
            <Layers className="w-4 h-4" /> KDP Cover Processor
          </div>
          <h1 className="text-4xl font-heading font-bold">Genera Copertina KDP</h1>
          <p className="text-muted-foreground mt-2">
            Carica il PDF della copertina — il sistema rileva e ritaglia i bordi, scala a <strong>17.700 × 11.250"</strong> a 300 DPI ed estende i margini con mirror.
          </p>
        </div>

        {/* Upload area */}
        {!result && (
          <Card
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onClick={() => !file && inputRef.current?.click()}
            className={cn(
              'border-2 border-dashed transition-all duration-200 cursor-pointer rounded-2xl p-10',
              dragOver ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-border hover:border-primary/50 hover:bg-muted/30',
              file ? 'cursor-default' : 'cursor-pointer'
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={e => handleFile(e.target.files?.[0])}
            />

            {!file ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
                  <Upload className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <p className="font-heading font-semibold text-lg">Trascina il PDF qui</p>
                  <p className="text-muted-foreground text-sm mt-1">oppure clicca per selezionare</p>
                </div>
                <p className="text-xs text-muted-foreground bg-muted px-3 py-1 rounded-full">Solo file PDF</p>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-6 h-6 text-red-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  {uploading && <p className="text-xs text-primary mt-1 flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /> Caricando...</p>}
                  {fileUrl && !uploading && <p className="text-xs text-green-600 mt-1 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Caricato</p>}
                </div>
                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleReset(); }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </Card>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Generate button */}
        {fileUrl && !result && (
          <Button
            onClick={handleGenerate}
            disabled={processing}
            size="lg"
            className="w-full py-6 text-lg rounded-2xl shadow-xl shadow-primary/25 font-heading gap-3"
          >
            {processing ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Elaborando copertina KDP...</>
            ) : (
              <><Layers className="w-5 h-5" /> Generate KDP</>
            )}
          </Button>
        )}

        {/* Processing info */}
        {processing && (
          <Card className="p-5 border-0 shadow-sm bg-gradient-to-br from-primary/5 to-accent/5">
            <div className="space-y-2 text-sm text-muted-foreground">
              <p className="flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin text-primary" /> Rasterizzando il PDF a 300 DPI...</p>
              <p className="text-xs opacity-60 ml-5">Rilevamento bordi → ritaglio → scala → mirror-extend → export PDF</p>
            </div>
          </Card>
        )}

        {/* Result */}
        {result && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700">
              <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Copertina KDP generata con successo!</p>
                <p className="text-xs mt-0.5 opacity-80">17.700 × 11.250 in | 300 DPI | {result.stats?.final_px}</p>
              </div>
            </div>

            {/* Thumbnail */}
            {result.thumbnail && (
              <Card className="overflow-hidden border-0 shadow-lg rounded-2xl">
                <img src={result.thumbnail} alt="Preview copertina KDP" className="w-full h-auto" />
              </Card>
            )}

            {/* Stats */}
            <Card className="p-4 border-0 shadow-sm bg-muted/40 rounded-xl">
              <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Dettagli elaborazione</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">Originale:</span> <span className="font-mono">{result.stats?.original_px}</span></div>
                <div><span className="text-muted-foreground">Ritagliato:</span> <span className="font-mono">{result.stats?.cropped_px}</span></div>
                <div><span className="text-muted-foreground">Scalato:</span> <span className="font-mono">{result.stats?.scaled_px}</span></div>
                <div><span className="text-muted-foreground">Mirror px:</span> <span className="font-mono">{result.stats?.extended_px} px</span></div>
              </div>
            </Card>

            {/* Actions */}
            <div className="flex gap-3">
              <Button onClick={handleDownload} size="lg" className="flex-1 rounded-2xl gap-2 font-heading">
                <Download className="w-5 h-5" /> Scarica PDF KDP
              </Button>
              <Button variant="outline" onClick={handleReset} size="lg" className="rounded-2xl">
                Nuovo File
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}