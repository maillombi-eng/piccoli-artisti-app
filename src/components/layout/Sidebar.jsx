import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Upload, ChevronLeft, ChevronRight, Star, TrendingUp, Brain, PackageOpen, BarChart2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  { icon: BarChart2, label: 'Dashboard', path: '/dashboard' },
  { icon: BookOpen, label: 'I Miei Libri', path: '/libri' },
  { icon: TrendingUp, label: 'Analisi Nicchie', path: '/nicchie' },
  { icon: PackageOpen, label: 'Export & KDP', path: '/kdp-export' },
  { icon: Upload, label: 'Guida KDP', path: '/guida-kdp' },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  const location = useLocation();

  return (
    <aside className={cn(
      "fixed left-0 top-0 h-screen bg-primary z-40 transition-all duration-300 flex flex-col",
      collapsed ? "w-[72px]" : "w-[240px]"
    )}>
      {/* Logo */}
      <div className="p-4 flex items-center gap-3 border-b border-white/10">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
          <Star className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="font-heading text-white font-bold text-lg leading-tight">KipScout</h1>
            <p className="text-white/60 text-[10px] uppercase tracking-wider">Libri KDP</p>
          </div>
        )}
      </div>

      {/* CTAs */}
      <div className="px-3 py-2 space-y-1.5">
        <Link to="/smart" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400/40 text-purple-100 hover:opacity-90 transition-all">
          <Brain className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span className="text-sm font-bold font-heading">🧠 Smart Book AI</span>}
        </Link>
        <Link to="/auto" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-yellow-400/20 border border-yellow-400/40 text-yellow-200 hover:bg-yellow-400/30 transition-all">
          <span className="text-lg leading-none">⚡</span>
          {!collapsed && <span className="text-sm font-bold font-heading">Crea Libro AI</span>}
        </Link>
        <Link to="/didattica" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-green-400/20 border border-green-400/40 text-green-200 hover:bg-green-400/30 transition-all">
          <span className="text-lg leading-none">📚</span>
          {!collapsed && <span className="text-sm font-bold font-heading">Didattici</span>}
        </Link>
        <Link to="/prerequisiti" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-blue-400/20 border border-blue-400/40 text-blue-200 hover:bg-blue-400/30 transition-all">
          <span className="text-lg leading-none">🎓</span>
          {!collapsed && <span className="text-sm font-bold font-heading">Prerequisiti</span>}
        </Link>
        <Link to="/narrativo" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-400/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-400/30 transition-all">
          <span className="text-lg leading-none">🌲</span>
          {!collapsed && <span className="text-sm font-bold font-heading">Narrativi Didattici</span>}
        </Link>
        <Link to="/percorso" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-orange-400/20 border border-orange-400/40 text-orange-200 hover:bg-orange-400/30 transition-all">
          <span className="text-lg leading-none">📖</span>
          {!collapsed && <span className="text-sm font-bold font-heading">Genera Percorso</span>}
        </Link>
        <Link to="/percorsi-salvati" className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-orange-300/20 border border-orange-300/40 text-orange-100 hover:bg-orange-300/30 transition-all">
          <span className="text-lg leading-none">📚</span>
          {!collapsed && <span className="text-sm font-bold font-heading">I Miei Percorsi</span>}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path === '/libri' && location.pathname === '/');
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
                isActive
                  ? "bg-white/20 text-white shadow-lg"
                  : "text-white/60 hover:text-white hover:bg-white/10"
              )}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "text-white")} />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="p-4 border-t border-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
      >
        {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
      </button>
    </aside>
  );
}