import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Loader2, TrendingUp, Globe, Layers } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const CATEGORY_COLORS = ['#8b5cf6','#ec4899','#f59e0b','#10b981','#3b82f6','#f97316','#06b6d4','#ef4444','#6366f1','#84cc16'];
const LANG_COLORS = ['#8b5cf6','#3b82f6','#f59e0b','#10b981','#ec4899','#f97316'];

const STATUS_LABELS = {
  bozza: 'Bozza',
  in_lavorazione: 'In Lavorazione',
  copertina_pronta: 'Copertina Pronta',
  pronto_kdp: 'Pronto KDP',
  pubblicato: 'Pubblicato',
};

const STATUS_COLORS = {
  bozza: '#94a3b8',
  in_lavorazione: '#f59e0b',
  copertina_pronta: '#3b82f6',
  pronto_kdp: '#10b981',
  pubblicato: '#8b5cf6',
};

function StatCard({ icon: Icon, label, value, color = 'text-primary' }) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-3xl font-heading font-bold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: books = [], isLoading } = useQuery({
    queryKey: ['books-dashboard'],
    queryFn: () => base44.entities.Book.list('-created_date', 500),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const total = books.length;
  const published = books.filter(b => b.stato === 'pubblicato').length;
  const readyKdp = books.filter(b => b.stato === 'pronto_kdp').length;

  // Category distribution
  const catCount = {};
  books.forEach(b => {
    const cat = b.categoria || 'altro';
    catCount[cat] = (catCount[cat] || 0) + 1;
  });
  const catData = Object.entries(catCount)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name: name.replace('_', ' '), value }));

  // Language distribution
  const langCount = {};
  books.forEach(b => {
    const lang = b.lingua || 'italiano';
    langCount[lang] = (langCount[lang] || 0) + 1;
  });
  const langData = Object.entries(langCount)
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({ name, value }));

  // Status distribution
  const statusCount = {};
  books.forEach(b => {
    const s = b.stato || 'bozza';
    statusCount[s] = (statusCount[s] || 0) + 1;
  });
  const statusData = Object.entries(statusCount).map(([key, value]) => ({
    name: STATUS_LABELS[key] || key,
    value,
    color: STATUS_COLORS[key] || '#94a3b8',
  }));

  // Books created per month (last 6 months)
  const now = new Date();
  const monthlyData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const label = d.toLocaleString('it-IT', { month: 'short', year: '2-digit' });
    const count = books.filter(b => {
      const cd = new Date(b.created_date);
      return cd.getFullYear() === d.getFullYear() && cd.getMonth() === d.getMonth();
    }).length;
    monthlyData.push({ name: label, libri: count });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-heading font-bold">📊 Dashboard</h1>
        <p className="text-muted-foreground mt-1">Panoramica dei tuoi libri KDP</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Totale Libri" value={total} color="text-primary" />
        <StatCard icon={Layers} label="Categorie" value={catData.length} color="text-accent" />
        <StatCard icon={TrendingUp} label="Pronti KDP" value={readyKdp} color="text-green-500" />
        <StatCard icon={Globe} label="Pubblicati" value={published} color="text-blue-500" />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category bar chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Libri per Categoria</CardTitle>
          </CardHeader>
          <CardContent>
            {catData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nessun dato</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={catData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={110} />
                  <Tooltip />
                  <Bar dataKey="value" name="Libri" radius={[0, 6, 6, 0]}>
                    {catData.map((_, i) => (
                      <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Language pie chart */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Distribuzione Lingue</CardTitle>
          </CardHeader>
          <CardContent>
            {langData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nessun dato</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={langData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {langData.map((_, i) => (
                      <Cell key={i} fill={LANG_COLORS[i % LANG_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Monthly creation */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Libri Creati (ultimi 6 mesi)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthlyData}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="libri" name="Libri" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Status pie */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-heading">Stato dei Libri</CardTitle>
          </CardHeader>
          <CardContent>
            {statusData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Nessun dato</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`} labelLine={false} fontSize={11}>
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}