import React from 'react';
import BookCard from './BookCard';

const COLORING_CATS = ['dinosauri', 'unicorni', 'veicoli', 'natura', 'cibo_carino', 'mondo_marino', 'fattoria', 'spazio', 'stagioni', 'bilingue'];
const DIDATTICO_CATS = ['didattico', 'prerequisiti'];
const NARRATIVO_CATS = ['narrativo_didattico'];

function Section({ emoji, title, books, color, onRefresh }) {
  if (books.length === 0) return null;
  return (
    <div>
      <div className={`flex items-center gap-2 mb-3 pb-2 border-b-2 ${color}`}>
        <span className="text-xl">{emoji}</span>
        <h2 className="font-heading font-bold text-lg">{title}</h2>
        <span className="ml-auto text-sm text-muted-foreground font-medium">{books.length} libri</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {books.map(book => (
          <BookCard key={book.id} book={book} onMetadataGenerated={onRefresh} />
        ))}
      </div>
    </div>
  );
}

export default function BookSections({ books, onRefresh }) {
  const coloring = books.filter(b => !b.categoria || COLORING_CATS.includes(b.categoria));
  const didattici = books.filter(b => DIDATTICO_CATS.includes(b.categoria));
  const narrativi = books.filter(b => NARRATIVO_CATS.includes(b.categoria));

  return (
    <div className="space-y-10">
      <Section
        emoji="🎨"
        title="Libri da Colorare"
        books={coloring}
        color="border-pink-400"
        onRefresh={onRefresh}
      />
      <Section
        emoji="✏️"
        title="Didattici & Prerequisiti"
        books={didattici}
        color="border-blue-400"
        onRefresh={onRefresh}
      />
      <Section
        emoji="📖"
        title="Narrativi Didattici"
        books={narrativi}
        color="border-green-500"
        onRefresh={onRefresh}
      />
    </div>
  );
}