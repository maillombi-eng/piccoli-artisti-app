import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();

    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { bookId } = await req.json();
    if (!bookId) {
      return Response.json({ error: 'bookId required' }, { status: 400 });
    }

    // Fetch book
    const book = await base44.entities.Book.get(bookId);
    if (!book) {
      return Response.json({ error: 'Book not found' }, { status: 404 });
    }

    // Generate metadata with AI
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Sei un esperto Amazon KDP. Crea i metadati per un libro da colorare per bambini 2-5 anni.

Titolo attuale: "${book.titolo || ''}"
Categoria: "${book.categoria}"
Stile: "${book.stile}"
Formato: "${book.formato}"
Numero pagine: ${book.numero_pagine}

Se il titolo è già buono, mantienilo. Altrimenti migioralo per Amazon KDP.
Genera in ITALIANO:
- titolo: breve e accattivante, max 60 caratteri, DEVE essere coerente con la categoria "${book.categoria}"
- sottotitolo: descrittivo, max 100 caratteri
- descrizione: 200-250 parole, persuasiva, ottimizzata SEO Amazon KDP, deve menzionare il tema "${book.categoria}"`,
      response_json_schema: {
        type: "object",
        properties: {
          titolo: { type: "string" },
          sottotitolo: { type: "string" },
          descrizione: { type: "string" },
        },
      },
    });

    // Update book
    await base44.entities.Book.update(bookId, {
      titolo: res.titolo || book.titolo,
      sottotitolo: res.sottotitolo || '',
      descrizione: res.descrizione || '',
    });

    return Response.json({
      titolo: res.titolo || book.titolo,
      sottotitolo: res.sottotitolo || '',
      descrizione: res.descrizione || '',
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});