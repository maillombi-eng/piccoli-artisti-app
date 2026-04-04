import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, Upload, Menu, X, Star, TrendingUp, Brain } from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  { icon: BookOpen, label: 'I Miei Libri', path: '/libri' },
  { icon: TrendingUp, label: 'Analisi Nicchie', path: '/nicchie' },
  { icon: Upload, label: 'Pubblica su KDP', path: '/guida-kdp' },
];

export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-16 bg-primary z-50 flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <Star className="w-4 h-4 text-white" />
          </div>
          <span className="font-heading text-white font-bold">KipScout</span>
        </div>
        <button onClick={() => setOpen(!open)} className="text-white p-2">
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 pt-16 bg-primary/95 backdrop-blur-sm">
          <nav className="p-4 space-y-2">
            <Link to="/smart" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-400/40 text-purple-100">
              <Brain className="w-5 h-5" />
              <span className="font-bold">🧠 Smart Book AI</span>
            </Link>
            <Link to="/auto" onClick={() => setOpen(false)} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-yellow-400/20 border border-yellow-400/40 text-yellow-200">
              <span className="text-lg">⚡</span>
              <span className="font-bold">Crea Libro AI</span>
            </Link>
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                    isActive ? "bg-white/20 text-white" : "text-white/60"
                  )}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}