import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wand2, Loader2, RefreshCw, Image } from 'lucide-react';

export default function CoverPreview({ label, imageUrl, isGenerating, onGenerate }) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <div className="aspect-[3/4] relative bg-gradient-to-br from-muted to-muted/50">
        {imageUrl ? (
          <img src={imageUrl} alt={label} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Image className="w-12 h-12 opacity-30" />
            <p className="text-sm">Nessuna copertina</p>
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <div className="text-center text-white">
              <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
              <p className="text-sm">Generando...</p>
            </div>
          </div>
        )}
      </div>
      <div className="p-4 flex items-center justify-between">
        <p className="font-heading font-semibold text-sm">{label}</p>
        <Button
          size="sm"
          variant={imageUrl ? "outline" : "default"}
          onClick={onGenerate}
          disabled={isGenerating}
          className="gap-2 rounded-xl text-xs"
        >
          {imageUrl ? <RefreshCw className="w-3 h-3" /> : <Wand2 className="w-3 h-3" />}
          {imageUrl ? 'Rigenera' : 'Genera con AI'}
        </Button>
      </div>
    </Card>
  );
}