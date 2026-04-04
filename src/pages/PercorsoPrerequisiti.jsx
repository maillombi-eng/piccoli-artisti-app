import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Download, Database, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { jsPDF } from 'jspdf';

const AGE_GROUPS = [
  { value: '3', label: '3 anni — Primo anno' },
  { value: '4', label: '4 anni — Secondo anno' },
  { value: '5', label: '5 anni — Ultimo anno pre-primaria' },
  { value: '3-5', label: '3-5 anni — Percorso triennale' },
];

const UNITS_OPTIONS = [5, 8, 10, 12];

const THEMES = [
  { value: 'natura', label: '🌿 Natura e Stagioni' },
  { value: 'animali_bosco', label: '🦔 Animali del Bosco' },
  { value: 'fiabe', label: '📚 Fiabe e Racconti' },
  { value: 'mare', label: '🌊 Il Mare' },
  { value: 'spazio', label: '🚀 Spazio e Pianeti' },
  { value: 'personalizzato', label: '✏️ Tema Personalizzato' },
];

export default function PercorsoPrerequisiti() {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState('config');
  const [ageGroup, setAgeGroup] = useState('5');
  const [unitsCount, setUnitsCount] = useState(8);
  const [theme, setTheme] = useState('natura');
  const [customTheme, setCustomTheme] = useState('');
  const [log, setLog] = useState([]);
  const [percorso, setPercorso] = useState(null);
  const [percorsoId, setPercorsoId] = useState(null);

  const addLog = (msg) => setLog(prev => [...prev, msg]);

  const generatePercorso = async () => {
    try {
      const themeLabel = theme === 'personalizzato' ? customTheme.trim() : theme;
      if (theme === 'personalizzato' && !customTheme.trim()) {
        toast.error('Inserisci il tema personalizzato!');
        return;
      }

      setPhase('generating');
      setLog([]);

      // STEP 1 — Generate base structure, metadata and characters
      addLog('📝 Generando struttura base...');
      const step1 = await base44.integrations.Core.InvokeLLM({
        prompt: `Sei una pedagogista esperta di Scuola dell'Infanzia italiana.

Crea la struttura base di un percorso educativo sui prerequisiti per bambini di ${ageGroup} anni, tema: ${themeLabel}.
Genera SOLO:
- titolo_progetto: titolo professionale
- sottotitolo: sottotitolo
- presentazione: 150 parole
- obiettivi_generali: array di 8 obiettivi (stringhe brevi)
- competenze_attese: array di 6 competenze (stringhe brevi)
- personaggi: array di 2 oggetti con "nome" e "descrizione" (2-3 righe)
- guida_insegnante: 200 parole
- bibliografia: array di 5 stringhe

IMPORTANTE: Crea 2 personaggi ORIGINALI e NON famosi (NON usare Cappuccetto Rosso, NON usare il Gatto con gli Stivali, NON usare personaggi Disney o fiabe note). Inventa nomi nuovi come "Lillo il leprotto", "Stella la lucciola" ecc.

Tutto in italiano.`,
        response_json_schema: {
          type: "object",
          properties: {
            titolo_progetto: { type: "string" },
            sottotitolo: { type: "string" },
            presentazione: { type: "string" },
            obiettivi_generali: { type: "array", items: { type: "string" } },
            competenze_attese: { type: "array", items: { type: "string" } },
            personaggi: { type: "array", items: { type: "object" } },
            guida_insegnante: { type: "string" },
            bibliografia: { type: "array", items: { type: "string" } },
          }
        }
      });
      addLog('✅ Struttura base generata!');

      // STEP 2 — Generate units one by one
      const unitaGenerate = [];
      const personaggiStr = step1.personaggi.map(p => p.nome || p.name).join(' e ');

      for (let i = 1; i <= unitsCount; i++) {
        addLog(`📖 Generando unità ${i} di ${unitsCount}...`);

        const unitaRes = await base44.integrations.Core.InvokeLLM({
          prompt: `Sei una pedagogista esperta di Scuola dell'Infanzia.

Crea la SINGOLA UNITÀ DI LAVORO numero ${i} di un percorso sui prerequisiti.
Fascia età: ${ageGroup} anni. Tema: ${themeLabel}.
Personaggi ricorrenti: ${personaggiStr}.
Titolo percorso: "${step1.titolo_progetto}".

Progressione pregrafismo unità ${i}:
${i <= 2 ? 'Linee orizzontali e verticali — esercizi base' :
  i <= 4 ? 'Linee oblique e curve — difficoltà media' :
  i <= 6 ? 'Figure geometriche semplici — difficoltà avanzata' :
  'Sequenze miste e combinazioni — difficoltà massima'}

Genera SOLO questa unità con:
- numero: ${i}
- titolo: titolo dell'unità (collegato al tema)
- obiettivi_specifici: array di 3 stringhe
- racconto: storia completa 15-20 righe con ${personaggiStr}, collegata al pregrafismo
- domande_comprensione: array di 4 stringhe
- collegamento_pregrafismo: 1 frase che collega storia a esercizi
- giochi_motori: array di 2 oggetti con {nome, obiettivo_motorio, descrizione, materiali, variante_semplificata, variante_avanzata, collegamento_pregrafismo}
- schede_pregrafismo: array di 3 oggetti con {titolo, istruzione_bambino, descrizione_esercizio, collegamento_storia, materiali_necessari, livello_difficolta, suggerimenti_insegnante}
- attivita_logica: array di 2 oggetti con {titolo, obiettivo_matematico, descrizione, materiali, istruzione_bambino, varianti}
- scheda_osservazione: oggetto con {indicatori: array di 6 stringhe}
- allegati: array di 2 oggetti con {nome, descrizione, istruzioni}

CRITICAL: Use EXACTLY these field names — never variations:
- suggerimenti_insegnante (NOT suggestioni_insegnante)
- descrizione_esercizio (NOT description_esercizio)
- livello_difficolta must be a NUMBER: 1=facile, 2=medio, 3=difficile (NOT text like "Facile" or "Alto")

Tutto in italiano.`,
          response_json_schema: {
            type: "object",
            properties: {
              numero: { type: "number" },
              titolo: { type: "string" },
              obiettivi_specifici: { type: "array", items: { type: "string" } },
              racconto: { type: "string" },
              domande_comprensione: { type: "array", items: { type: "string" } },
              collegamento_pregrafismo: { type: "string" },
              giochi_motori: { type: "array", items: { type: "object" } },
              schede_pregrafismo: { type: "array", items: { type: "object" } },
              attivita_logica: { type: "array", items: { type: "object" } },
              scheda_osservazione: { type: "object" },
              allegati: { type: "array", items: { type: "object" } },
            }
          }
        });

        unitaGenerate.push(unitaRes);
        addLog(`✅ Unità ${i} completata!`);

        // Wait 2 seconds between calls to avoid overload
        await new Promise(r => setTimeout(r, 2000));
      }

      // STEP 3 — Assemble and save
      addLog('💾 Assemblando e salvando nel database...');
      const percorsoCompleto = {
        ...step1,
        unita: unitaGenerate,
        strumenti_osservazione: {
          titolo: 'Scheda Riassuntiva Annuale',
          descrizione: 'Monitoraggio del percorso completo per ogni bambino',
        },
      };

      const saved = await base44.entities.PercorsoPrerequisiti.create({
        titolo_progetto: percorsoCompleto.titolo_progetto,
        sottotitolo: percorsoCompleto.sottotitolo,
        presentazione: percorsoCompleto.presentazione,
        obiettivi_generali: percorsoCompleto.obiettivi_generali,
        competenze_attese: percorsoCompleto.competenze_attese,
        personaggi: step1.personaggi || [],
        guida_insegnante: percorsoCompleto.guida_insegnante,
        bibliografia: percorsoCompleto.bibliografia,
        strumenti_osservazione: percorsoCompleto.strumenti_osservazione,
        unita: percorsoCompleto.unita,
        fascia_eta: ageGroup + ' anni',
        tema: themeLabel,
        numero_unita: unitsCount,
        lingua: 'italiano',
        stato: 'completato',
      });

      setPercorso(percorsoCompleto);
      setPercorsoId(saved.id);
      setPhase('done');
      addLog('🎉 Percorso completo generato!');
      toast.success('Percorso creato con successo!');
      queryClient.invalidateQueries({ queryKey: ['percorsi'] });
    } catch (error) {
      console.error('Errore:', error);
      addLog(`❌ Errore: ${error.message}`);
      setPhase('error');
      toast.error(error.message);
    }
  };

  const generateFullPDF = () => {
    if (!percorso) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    let y = 20;

    const addPage = () => { pdf.addPage(); return 20; };
    const addText = (text, x, yPos, maxW = 170, fontSize = 10, style = 'normal') => {
      pdf.setFontSize(fontSize); pdf.setFont('helvetica', style);
      const lines = pdf.splitTextToSize(text, maxW);
      pdf.text(lines, x, yPos);
      return yPos + lines.length * (fontSize * 0.35) + 4;
    };

    // COVER PAGE
    pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 60, 'F');
    pdf.setTextColor(255, 255, 255); pdf.setFontSize(20); pdf.setFont('helvetica', 'bold');
    pdf.text(percorso.titolo_progetto, 105, 25, { align: 'center', maxWidth: 180 });
    pdf.setFontSize(12); pdf.setFont('helvetica', 'normal');
    pdf.text(percorso.sottotitolo, 105, 40, { align: 'center', maxWidth: 180 });
    pdf.setTextColor(0, 0, 0);
    y = 70;
    y = addText(percorso.presentazione, 20, y, 170, 10, 'normal'); y += 5;

    // OBJECTIVES PAGE
    y = addPage();
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('OBIETTIVI GENERALI', 20, y); y += 10;
    percorso.obiettivi_generali.forEach((obj, i) => {
      y = addText(`${i + 1}. ${obj}`, 25, y, 165, 10); if (y > 270) y = addPage();
    });
    y += 5;
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('COMPETENZE ATTESE', 20, y); y += 10;
    percorso.competenze_attese.forEach((comp, i) => {
      y = addText(`${i + 1}. ${comp}`, 25, y, 165, 10); if (y > 270) y = addPage();
    });

    // TEACHER GUIDE PAGE
    y = addPage();
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text("GUIDA PER L'INSEGNANTE", 20, y); y += 10;
    y = addText(percorso.guida_insegnante, 20, y, 170, 10);

    // CHARACTERS PAGE
    y = addPage();
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('I PERSONAGGI', 20, y); y += 10;
    percorso.personaggi.forEach(p => {
      pdf.setFontSize(12); pdf.setFont('helvetica', 'bold'); pdf.text(p.nome || p.name, 20, y); y += 7;
      y = addText(p.descrizione || p.description || '', 25, y, 165, 10); y += 5;
    });

    // EACH UNIT
    percorso.unita.forEach((unita) => {
      // Unit header
      y = addPage();
      pdf.setFillColor(232, 234, 246); pdf.rect(0, y - 5, 210, 20, 'F');
      pdf.setFontSize(16); pdf.setFont('helvetica', 'bold');
      pdf.text(`UNITÀ ${unita.numero}: ${unita.titolo}`, 20, y + 8); y += 25;
      unita.obiettivi_specifici?.forEach((obj, i) => {
        y = addText(`• ${obj}`, 25, y, 165, 10); if (y > 270) y = addPage();
      });

      // Story
      y = addPage();
      pdf.setFontSize(13); pdf.setFont('helvetica', 'bold'); pdf.text(`📖 IL RACCONTO — ${unita.titolo}`, 20, y); y += 10;
      pdf.setFillColor(255, 248, 225); pdf.rect(15, y - 3, 180, 3, 'F');
      y = addText(unita.racconto, 20, y, 170, 10, 'italic'); y += 8;
      pdf.setFontSize(11); pdf.setFont('helvetica', 'bold'); pdf.text('Domande di comprensione:', 20, y); y += 7;
      unita.domande_comprensione?.forEach((d, i) => {
        y = addText(`${i + 1}. ${d}`, 25, y, 165, 10); if (y > 270) y = addPage();
      });
      y += 5;
      if (unita.collegamento_pregrafismo) {
        pdf.setFont('helvetica', 'bold'); pdf.text('Collegamento al pregrafismo:', 20, y); y += 6;
        y = addText(unita.collegamento_pregrafismo, 25, y, 165, 10, 'italic');
      }

      // Motor games
      y = addPage();
      pdf.setFontSize(13); pdf.setFont('helvetica', 'bold'); pdf.text('🏃 GIOCHI MOTORI', 20, y); y += 10;
      unita.giochi_motori?.forEach((g, gi) => {
        if (y > 240) y = addPage();
        pdf.setFillColor(232, 245, 233); pdf.rect(15, y - 3, 180, 8, 'F');
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        pdf.text(`Gioco ${gi + 1}: ${g.nome}`, 20, y + 3); y += 12;
        pdf.setFontSize(9);
        if (g.obiettivo_motorio) y = addText(`🎯 Obiettivo: ${g.obiettivo_motorio}`, 25, y, 165, 9);
        y = addText(g.descrizione, 25, y, 165, 9);
        if (g.materiali) y = addText(`📦 Materiali: ${g.materiali}`, 25, y, 165, 9);
        if (g.variante_semplificata) y = addText(`➖ Variante semplice: ${g.variante_semplificata}`, 25, y, 165, 9);
        if (g.variante_avanzata) y = addText(`➕ Variante avanzata: ${g.variante_avanzata}`, 25, y, 165, 9);
        y += 5; if (y > 270) y = addPage();
      });

      // Pregrafismo worksheets
      unita.schede_pregrafismo?.forEach((scheda, si) => {
        y = addPage();
        pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 15, 'F');
        pdf.setTextColor(255, 255, 255); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        pdf.text(`✏️ SCHEDA PREGRAFISMO ${si + 1} — Unità ${unita.numero}`, 20, 10);
        pdf.setTextColor(0, 0, 0); y = 22;
        pdf.setFontSize(12); pdf.setFont('helvetica', 'bold');
        pdf.text(scheda.titolo, 20, y); y += 8;
        pdf.setFontSize(9); pdf.setFont('helvetica', 'italic');
        if (scheda.collegamento_storia) { pdf.text(`📖 ${scheda.collegamento_storia}`, 20, y); y += 6; }
        const stars = '⭐'.repeat(scheda.livello_difficolta || 1);
        pdf.text(`Difficoltà: ${stars}`, 20, y); y += 6;
        if (scheda.materiali_necessari) { pdf.text(`📦 Materiali: ${scheda.materiali_necessari}`, 20, y); y += 8; }
        pdf.setFillColor(255, 243, 224); pdf.roundedRect(15, y, 180, 18, 3, 3, 'F');
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        const instrLines = pdf.splitTextToSize(scheda.istruzione_bambino || scheda.descrizione_esercizio, 170);
        pdf.text(instrLines, 20, y + 7); y += 24;
        pdf.setDrawColor(150, 150, 150); pdf.setLineWidth(0.5);
        pdf.roundedRect(15, y, 180, 155, 3, 3);
        pdf.setFontSize(8); pdf.setFont('helvetica', 'italic'); pdf.setTextColor(180, 180, 180);
        const descLines = pdf.splitTextToSize(scheda.descrizione_esercizio, 160);
        pdf.text(descLines, 20, y + 10); 
        pdf.setTextColor(0, 0, 0); y += 160;
        if (scheda.suggerimenti_insegnante) {
          pdf.setFontSize(8); pdf.setFont('helvetica', 'italic');
          pdf.setTextColor(100, 100, 100);
          y = addText(`💡 Per l'insegnante: ${scheda.suggerimenti_insegnante}`, 20, y, 170, 8);
          pdf.setTextColor(0, 0, 0);
        }
        pdf.setFontSize(9); pdf.setFont('helvetica', 'normal');
        pdf.text('Nome: ________________________________  Data: ___________', 20, 280);
      });

      // Logical-mathematical activities
      y = addPage();
      pdf.setFontSize(13); pdf.setFont('helvetica', 'bold'); pdf.text('🔢 ATTIVITÀ LOGICO MATEMATICHE', 20, y); y += 10;
      unita.attivita_logica?.forEach((att, ai) => {
        if (y > 230) y = addPage();
        pdf.setFillColor(243, 229, 245); pdf.rect(15, y - 3, 180, 8, 'F');
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        pdf.text(`Attività ${ai + 1}: ${att.titolo}`, 20, y + 3); y += 12;
        if (att.obiettivo_matematico) y = addText(`🎯 ${att.obiettivo_matematico}`, 25, y, 165, 9);
        y = addText(att.descrizione, 25, y, 165, 9);
        if (att.materiali) y = addText(`📦 Materiali: ${att.materiali}`, 25, y, 165, 9);
        if (att.istruzione_bambino) y = addText(`👶 Istruzione: ${att.istruzione_bambino}`, 25, y, 165, 9);
        y += 5;
      });

      // Attachments
      if (unita.allegati?.length > 0) {
        if (y > 230) y = addPage();
        pdf.setFontSize(13); pdf.setFont('helvetica', 'bold'); pdf.text('📎 ALLEGATI E MATERIALI', 20, y); y += 10;
        unita.allegati.forEach((all, ai) => {
          y = addText(`${ai + 1}. ${all.nome || all.descrizione || all}`, 25, y, 165, 9);
          if (all.istruzioni) y = addText(`   → ${all.istruzioni}`, 30, y, 160, 9, 'italic');
          y += 3; if (y > 270) y = addPage();
        });
      }

      // Observation sheet
      y = addPage();
      pdf.setFillColor(225, 245, 254); pdf.rect(0, 0, 210, 20, 'F');
      pdf.setFontSize(13); pdf.setFont('helvetica', 'bold');
      pdf.text(`📋 SCHEDA DI OSSERVAZIONE — Unità ${unita.numero}`, 105, 13, { align: 'center' });
      y = 28;
      pdf.setFontSize(10);
      pdf.text('Nome bambino/a: _______________________________', 20, y); y += 8;
      pdf.text('Data: _______________  Insegnante: ____________________________', 20, y); y += 12;
      pdf.setFillColor(200, 220, 255); pdf.rect(15, y, 180, 8, 'F');
      pdf.setFontSize(9); pdf.setFont('helvetica', 'bold');
      pdf.text('INDICATORE', 20, y + 5);
      pdf.text('✅ Raggiunto', 115, y + 5);
      pdf.text('🔄 In corso', 143, y + 5);
      pdf.text('⭕ Da pot.', 168, y + 5); y += 10;
      unita.scheda_osservazione?.indicatori?.forEach((ind, ii) => {
        if (y > 260) y = addPage();
        if (ii % 2 === 0) { pdf.setFillColor(248, 248, 248); pdf.rect(15, y - 4, 180, 9, 'F'); }
        const indLines = pdf.splitTextToSize(ind, 90);
        pdf.setFontSize(8); pdf.text(indLines, 20, y);
        pdf.rect(118, y - 3, 10, 7); pdf.rect(147, y - 3, 10, 7); pdf.rect(172, y - 3, 10, 7);
        y += indLines.length > 1 ? indLines.length * 4 + 2 : 9;
      });
      y += 8;
      pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.text('NOTE:', 20, y); y += 6;
      pdf.rect(15, y, 180, 25);
    });

    // BIBLIOGRAPHY
    y = addPage();
    pdf.setFontSize(14); pdf.setFont('helvetica', 'bold'); pdf.text('BIBLIOGRAFIA', 20, y); y += 12;
    percorso.bibliografia?.forEach((bib, i) => {
      y = addText(`${i + 1}. ${bib}`, 20, y, 170, 9); y += 2;
    });

    pdf.save(`${percorso.titolo_progetto}.pdf`);
    toast.success('PDF completo generato!');
  };

  const generateSchede = () => {
    if (!percorso) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    percorso.unita.forEach((unita, ui) => {
      unita.schede_pregrafismo?.forEach((scheda, si) => {
        if (ui > 0 || si > 0) pdf.addPage();
        pdf.setFillColor(63, 81, 181); pdf.rect(0, 0, 210, 15, 'F');
        pdf.setTextColor(255, 255, 255); pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        pdf.text(`✏️ SCHEDA ${si + 1} — Unità ${unita.numero}`, 105, 10, { align: 'center' });
        pdf.setTextColor(0, 0, 0);
        let y = 22;
        pdf.setFontSize(12); pdf.setFont('helvetica', 'bold'); pdf.text(scheda.titolo, 20, y); y += 8;
        pdf.setFontSize(9); pdf.setFont('helvetica', 'italic');
        if (scheda.collegamento_storia) { pdf.text(`📖 ${scheda.collegamento_storia}`, 20, y); y += 6; }
        pdf.setFillColor(255, 243, 224); pdf.roundedRect(15, y, 180, 16, 3, 3, 'F');
        pdf.setFontSize(11); pdf.setFont('helvetica', 'bold');
        const instrLines = pdf.splitTextToSize(scheda.istruzione_bambino || scheda.descrizione_esercizio, 170);
        pdf.text(instrLines, 105, y + 7, { align: 'center' }); y += 22;
        pdf.setDrawColor(150, 150, 150); pdf.roundedRect(15, y, 180, 165, 3, 3);
        pdf.setFontSize(9); pdf.setFont('helvetica', 'normal');
        pdf.text('Nome: ________________________________  Data: ___________', 20, 280);
      });
    });
    pdf.save(`schede_pregrafismo_${percorso.titolo_progetto}.pdf`);
    toast.success('Schede generate!');
  };

  const generateOsservazioni = () => {
    if (!percorso) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    percorso.unita.forEach((unita, ui) => {
      if (ui > 0) pdf.addPage();
      pdf.setFillColor(225, 245, 254); pdf.rect(0, 0, 210, 20, 'F');
      pdf.setFontSize(13); pdf.setFont('helvetica', 'bold');
      pdf.text(`📋 SCHEDA OSSERVAZIONE — Unità ${unita.numero}`, 105, 13, { align: 'center' });
      let y = 28;
      pdf.setFontSize(10);
      pdf.text('Nome bambino/a: _______________________________', 20, y); y += 8;
      pdf.text('Data: _______________  Insegnante: ____________________________', 20, y); y += 12;
      pdf.setFillColor(200, 220, 255); pdf.rect(15, y, 180, 8, 'F');
      pdf.setFontSize(9); pdf.setFont('helvetica', 'bold');
      pdf.text('INDICATORE', 20, y + 5); pdf.text('✅ Raggiunto', 115, y + 5);
      pdf.text('🔄 In corso', 143, y + 5); pdf.text('⭕ Da pot.', 168, y + 5); y += 10;
      unita.scheda_osservazione?.indicatori?.forEach((ind, ii) => {
        if (ii % 2 === 0) { pdf.setFillColor(248, 248, 248); pdf.rect(15, y - 4, 180, 9, 'F'); }
        const indLines = pdf.splitTextToSize(ind, 90);
        pdf.setFontSize(8); pdf.setFont('helvetica', 'normal'); pdf.text(indLines, 20, y);
        pdf.rect(118, y - 3, 10, 7); pdf.rect(147, y - 3, 10, 7); pdf.rect(172, y - 3, 10, 7);
        y += indLines.length > 1 ? indLines.length * 4 + 2 : 9;
      });
      y += 8;
      pdf.setFontSize(9); pdf.setFont('helvetica', 'bold'); pdf.text('NOTE:', 20, y); y += 6;
      pdf.rect(15, y, 180, 30);
    });
    pdf.save(`schede_osservazione_${percorso.titolo_progetto}.pdf`);
    toast.success('Schede osservazione generate!');
  };

  const generateRacconti = () => {
    if (!percorso) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    percorso.unita.forEach((unita, ui) => {
      if (ui > 0) pdf.addPage();
      pdf.setFontSize(14); pdf.setFont('helvetica', 'bold');
      pdf.text(`📖 RACCONTO — Unità ${unita.numero}: ${unita.titolo}`, 20, 20);
      let y = 32;
      pdf.setFontSize(10); pdf.setFont('helvetica', 'italic');
      const storyLines = pdf.splitTextToSize(unita.racconto, 170);
      pdf.text(storyLines, 20, y); y += storyLines.length * 4 + 10;
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10);
      pdf.text('Domande di comprensione:', 20, y); y += 7;
      unita.domande_comprensione?.forEach((d, i) => {
        pdf.setFont('helvetica', 'normal');
        const dLines = pdf.splitTextToSize(`${i + 1}. ${d}`, 165);
        pdf.text(dLines, 25, y); y += dLines.length * 4 + 3;
      });
    });
    pdf.save(`racconti_${percorso.titolo_progetto}.pdf`);
    toast.success('Racconti generati!');
  };

  const saveToDatabase = async () => {
    if (percorsoId) {
      toast.success('Già salvato nel database!');
    }
  };

  const reset = () => {
    setPhase('config');
    setPercorso(null);
    setPercorsoId(null);
    setLog([]);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-6">
      {phase === 'config' && (
        <>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-heading font-bold mb-2">📖 Percorso Prerequisiti</h1>
            <p className="text-muted-foreground">Crea un percorso educativo completo per la Scuola dell'Infanzia</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-heading font-semibold mb-3">👶 Fascia d'Età</h3>
              <div className="space-y-2">
                {AGE_GROUPS.map(ag => (
                  <button key={ag.value} onClick={() => setAgeGroup(ag.value)}
                    className={cn('w-full p-3 rounded-lg border-2 text-left transition-all',
                      ageGroup === ag.value ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50')}>
                    <p className="font-medium text-sm">{ag.label}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-heading font-semibold mb-3">📚 Numero di Unità</h3>
              <div className="space-y-2">
                {UNITS_OPTIONS.map(units => (
                  <button key={units} onClick={() => setUnitsCount(units)}
                    className={cn('w-full p-3 rounded-lg border-2 text-left transition-all',
                      unitsCount === units ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50')}>
                    <p className="font-medium text-sm">{units} Unità di Lavoro</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-heading font-semibold mb-3">🎨 Tema Narrativo</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {THEMES.map(t => (
                <button key={t.value} onClick={() => setTheme(t.value)}
                  className={cn('p-3 rounded-lg border-2 text-left transition-all',
                    theme === t.value ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50')}>
                  <p className="font-medium text-sm">{t.label}</p>
                </button>
              ))}
            </div>
            {theme === 'personalizzato' && (
              <div className="mt-4">
                <Textarea value={customTheme} onChange={e => setCustomTheme(e.target.value)}
                  placeholder="Es: Il mondo dei dinosauri, La fattoria, Il circo..."
                  rows={3} className="rounded-lg" />
              </div>
            )}
          </div>

          <Button onClick={generatePercorso} size="lg" className="w-full rounded-lg py-6 font-heading"
            disabled={theme === 'personalizzato' && !customTheme.trim()}>
            <BookOpen className="w-5 h-5 mr-2" />
            📖 Genera Percorso Completo ({unitsCount} unità)
          </Button>
        </>
      )}

      {phase === 'generating' && (
        <Card className="p-8 text-center border-0">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4 text-primary" />
          <h2 className="font-heading font-bold text-xl mb-2">Creazione in corso...</h2>
          <p className="text-muted-foreground mb-6">L'AI sta generando il percorso educativo</p>
          <div className="bg-muted/50 rounded-lg p-4 space-y-1 max-h-48 overflow-y-auto text-left">
            {log.map((entry, i) => <p key={i} className="text-xs text-muted-foreground font-mono">{entry}</p>)}
          </div>
        </Card>
      )}

      {phase === 'error' && (
        <Card className="p-8 border-0 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="font-heading font-bold text-xl text-red-600 mb-4">Errore durante la generazione</h2>
          <div className="bg-red-50 rounded-lg p-4 text-left max-h-40 overflow-y-auto mb-4">
            {log.map((entry, i) => <p key={i} className="text-xs text-red-700 font-mono">{entry}</p>)}
          </div>
          <Button onClick={reset} variant="outline">Riprova</Button>
        </Card>
      )}

      {phase === 'done' && percorso && (
        <div className="space-y-6">
          <Card className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 border-0">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h2 className="font-heading font-bold text-xl text-green-800">{percorso.titolo_progetto}</h2>
                <p className="text-green-700 mt-1">{percorso.sottotitolo}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge className="bg-green-200 text-green-800">{ageGroup} anni</Badge>
                  <Badge className="bg-blue-200 text-blue-800">{unitsCount} Unità</Badge>
                  <Badge className="bg-purple-200 text-purple-800">{theme}</Badge>
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button onClick={generateFullPDF} className="gap-2 rounded-lg" size="lg">
              <Download className="w-4 h-4" /> 📄 Percorso Completo
            </Button>
            <Button onClick={generateSchede} variant="outline" className="gap-2 rounded-lg" size="lg">
              <Download className="w-4 h-4" /> ✏️ Solo Schede Pregrafismo
            </Button>
            <Button onClick={generateOsservazioni} variant="outline" className="gap-2 rounded-lg" size="lg">
              <Download className="w-4 h-4" /> 📋 Solo Osservazioni
            </Button>
            <Button onClick={generateRacconti} variant="outline" className="gap-2 rounded-lg" size="lg">
              <Download className="w-4 h-4" /> 📖 Solo Racconti
            </Button>
          </div>

          <Button onClick={saveToDatabase} className="w-full gap-2 rounded-lg" size="lg" variant="secondary">
            <Database className="w-4 h-4" /> 💾 Salvato nel Database
          </Button>

          <Button onClick={reset} variant="outline" className="w-full rounded-lg">
            Crea un Altro Percorso
          </Button>
        </div>
      )}
    </div>
  );
}