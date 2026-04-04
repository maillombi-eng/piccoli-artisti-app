import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Zap, Search, Edit2, Loader2, X, CalendarRange, RefreshCw, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import BookCard from '@/components/books/BookCard';
import BookSections from '@/components/books/BookSections';
import SyncLibraryModal from '@/components/books/SyncLibraryModal';
import CompleteLibraryModal from '@/components/books/CompleteLibraryModal';

const categories = [
  { value: 'all', label: 'Tutte le Categorie' },
  { value: 'dinosauri', label: '🦕 Dinosauri' },
  { value: 'unicorni', label: '🦄 Unicorni' },
  { value: 'veicoli', label: '🚗 Veicoli' },
  { value: 'natura', label: '🌸 Natura' },
  { value: 'cibo_carino', label: '🍕 Cibo Carino' },
  { value: 'mondo_marino', label: '🐠 Mondo Marino' },
  { value: 'fattoria', label: '🐄 Fattoria' },
  { value: 'spazio', label: '🚀 Spazio' },
  { value: 'stagioni', label: '🌈 Stagioni' },
  { value: 'bilingue', label: '🌍 Bilingue' },
];

const statuses = [
  { value: 'all', label: 'Tutti gli Stati' },
  { value: 'bozza', label: 'Bozza' },
  { value: 'in_lavorazione', label: 'In Lavorazione' },
  { value: 'copertina_pronta', label: 'Copertina Pronta' },
  { value: 'pronto_kdp', label: 'Pronto KDP' },
  { value: 'pubblicato', label: 'Pubblicato' },
];

export default function BookList() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showEditTitles, setShowEditTitles] = useState(false);
  const [editTitles, setEditTitles] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();

  const { data: books = [], isLoading } = useQuery({
    queryKey: ['books'],
    queryFn: () => base44.entities.Book.list('-created_date', 100),
  });

  const filtered = books.filter(b => {
    const matchSearch = !search || b.titolo?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'all' || b.categoria === category;
    const matchStatus = status === 'all' || b.stato === status;
    const bookDate = b.created_date ? new Date(b.created_date) : null;
    const matchFrom = !dateFrom || (bookDate && bookDate >= new Date(dateFrom));
    const matchTo = !dateTo || (bookDate && bookDate <= new Date(dateTo + 'T23:59:59'));
    return matchSearch && matchCategory && matchStatus && matchFrom && matchTo;
  });

  const activeFiltersCount = [
    search, 
    category !== 'all' ? category : '', 
    status !== 'all' ? status : '',
    dateFrom, 
    dateTo
  ].filter(Boolean).length;

  const clearFilters = () => {
    setSearch(''); setCategory('all'); setStatus('all'); setDateFrom(''); setDateTo('');
  };

  const handleOpenEditTitles = () => {
    const titles = {};
    books.forEach(b => {
      titles[b.id] = b.titolo || '';
    });
    setEditTitles(titles);
    setShowEditTitles(true);
  };

  const handleSaveTitles = async () => {
    setIsSaving(true);
    try {
      await Promise.all(
        Object.entries(editTitles).map(([bookId, titolo]) =>
          base44.entities.Book.update(bookId, { titolo: titolo.trim() })
        )
      );
      queryClient.invalidateQueries({ queryKey: ['books'] });
      toast.success('Titoli aggiornati!');
      setShowEditTitles(false);
    } catch (err) {
      toast.error('Errore: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const fixCategories = async () => {
    setIsSaving(true);
    try {
      const allBooks = await base44.entities.Book.list();
      let updated = 0;
      for (const book of allBooks) {
        const titolo = (book.titolo || '').toLowerCase();
        let categoria = 'dinosauri';
        if (titolo.includes('città') || titolo.includes('roma') || titolo.includes('venezia') || titolo.includes('milano') || titolo.includes('napoli') || titolo.includes('sicilia') || titolo.includes('firenze') || titolo.includes('palermo') || titolo.includes('torino') || titolo.includes('bologna') || titolo.includes('amalfi') || titolo.includes('puglia') || titolo.includes('toscana') || titolo.includes('sardegna') || titolo.includes('vaticano') || titolo.includes('urbino') || titolo.includes('genova') || titolo.includes('san marino') || titolo.includes('italy') || titolo.includes('venice') || titolo.includes('rome') || titolo.includes('sicily') || titolo.includes('florence') || titolo.includes('amsterdam') || titolo.includes('prague') || titolo.includes('monaco') || titolo.includes('marocco') || titolo.includes('egitto') || titolo.includes('europa')) categoria = 'natura';
        if (titolo.includes('sport') || titolo.includes('calcio') || titolo.includes('atleti')) categoria = 'veicoli';
        if (titolo.includes('camion') || titolo.includes('trattori') || titolo.includes('trasporto')) categoria = 'veicoli';
        if (titolo.includes('bilingue') || titolo.includes('italiano') || titolo.includes('inglese') || titolo.includes('numeri') || titolo.includes('forme')) categoria = 'bilingue';
        if (titolo.includes('mare') || titolo.includes('oceano') || titolo.includes('pesci')) categoria = 'mondo_marino';
        if (titolo.includes('natale') || titolo.includes('halloween') || titolo.includes('carnevale') || titolo.includes('pasqua') || titolo.includes('feste')) categoria = 'stagioni';
        if (titolo.includes('cucina') || titolo.includes('pizza') || titolo.includes('cibo') || titolo.includes('sapori')) categoria = 'cibo_carino';
        if (titolo.includes('foresta') || titolo.includes('bosco') || titolo.includes('natura') || titolo.includes('primavera') || titolo.includes('inverno')) categoria = 'natura';
        if (titolo.includes('prerequisiti') || titolo.includes('workbook') || titolo.includes('scuola')) categoria = 'prerequisiti';
        if (titolo.includes('narrativo') || titolo.includes('lumina') || titolo.includes('bosco')) categoria = 'narrativo_didattico';
        if (categoria !== book.categoria) {
          await base44.entities.Book.update(book.id, { categoria });
          updated++;
        }
        // Fix stuck books that have covers but wrong stato
        if (book.stato === 'in_lavorazione' && book.copertina_fronte_url && book.copertina_retro_url) {
          await base44.entities.Book.update(book.id, { stato: 'copertina_pronta' });
          updated++;
        }
      }
      queryClient.invalidateQueries({ queryKey: ['books'] });
      toast.success(`Libri corretti! (${updated} libri aggiornati)`);
    } catch (err) {
      toast.error('Errore: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncCategories = async () => {
    setIsSaving(true);
    try {
      const updates = books
        .filter(b => b.titolo?.toLowerCase().includes('bilingue'))
        .map(b => base44.entities.Book.update(b.id, { categoria: 'bilingue' }));
      
      if (updates.length > 0) {
        await Promise.all(updates);
        queryClient.invalidateQueries({ queryKey: ['books'] });
        toast.success(`${updates.length} libro/i sincronizzato/i!`);
      } else {
        toast.info('Nessun libro da sincronizzare');
      }
    } catch (err) {
      toast.error('Errore: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
    {/* Complete Library Modal */}
    {showCompleteModal && (
      <CompleteLibraryModal
        onClose={() => setShowCompleteModal(false)}
        onDone={() => queryClient.invalidateQueries({ queryKey: ['books'] })}
      />
    )}

    {/* Sync Library Modal */}
    {showSyncModal && (
      <SyncLibraryModal
        onClose={() => setShowSyncModal(false)}
        onDone={() => queryClient.invalidateQueries({ queryKey: ['books'] })}
      />
    )}

    {/* Edit Titles Dialog */}
    <Dialog open={showEditTitles} onOpenChange={setShowEditTitles}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifica Titoli Libri</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-4">
          {books.map(book => (
            <div key={book.id} className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-muted-foreground">{book.categoria}</label>
              <Input
                value={editTitles[book.id] || ''}
                onChange={(e) => setEditTitles({ ...editTitles, [book.id]: e.target.value })}
                placeholder="Titolo del libro"
                className="rounded-lg"
              />
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowEditTitles(false)}>Annulla</Button>
          <Button onClick={handleSaveTitles} disabled={isSaving} className="gap-2">
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Salva Titoli
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
         <div>
           <h1 className="text-3xl font-heading font-bold">I Miei Libri</h1>
           <p className="text-muted-foreground mt-1">
             {filtered.length !== books.length
               ? <>{filtered.length} risultati su {books.length} libri</>
               : <>{books.length} libri nel catalogo</>
             }
           </p>
         </div>
         <div className="flex gap-2">
           <Button variant="outline" onClick={() => setShowCompleteModal(true)} className="gap-2 rounded-xl">
             <BookOpen className="w-4 h-4" /> Completa Libri
           </Button>
           <Button variant="outline" onClick={() => setShowSyncModal(true)} className="gap-2 rounded-xl">
             <RefreshCw className="w-4 h-4" /> Sincronizza Libri
           </Button>
           <Button variant="outline" onClick={handleSyncCategories} disabled={isSaving} className="gap-2 rounded-xl">
             Sincronizza Categorie
           </Button>
           <Button variant="outline" onClick={fixCategories} disabled={isSaving} className="gap-2 rounded-xl">
             Correggi Categorie
           </Button>
           <Button variant="outline" onClick={handleOpenEditTitles} className="gap-2 rounded-xl">
             <Edit2 className="w-4 h-4" /> Modifica Titoli
           </Button>
           <Link to="/auto">
             <Button className="gap-2 rounded-xl shadow-lg shadow-primary/25">
               <Zap className="w-4 h-4" /> Crea Libro AI
             </Button>
           </Link>
         </div>
       </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Cerca per titolo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-xl"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-44 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categories.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-full sm:w-44 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statuses.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Date range row */}
        <div className="flex flex-col sm:flex-row gap-3 items-center">
          <div className="flex items-center gap-2 flex-1">
            <CalendarRange className="w-4 h-4 text-muted-foreground shrink-0" />
            <Input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="rounded-xl flex-1"
              placeholder="Da"
            />
            <span className="text-muted-foreground text-sm shrink-0">→</span>
            <Input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="rounded-xl flex-1"
              placeholder="A"
            />
          </div>
          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 text-muted-foreground rounded-xl shrink-0">
              <X className="w-3.5 h-3.5" />
              Rimuovi filtri
              <Badge variant="secondary" className="ml-1 px-1.5 py-0 text-xs">{activeFiltersCount}</Badge>
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="aspect-[3/4] rounded-xl animate-pulse bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <p className="text-muted-foreground">Nessun libro trovato con i filtri selezionati</p>
        </div>
      ) : (
        <BookSections books={filtered} onRefresh={() => queryClient.invalidateQueries({ queryKey: ['books'] })} />
      )}
    </div>
    </>
  );
}