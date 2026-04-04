import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function StatCard({ icon: Icon, label, value, color, subtitle }) {
  return (
    <Card className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-0 shadow-sm">
      <div className={cn("absolute top-0 right-0 w-24 h-24 rounded-full -translate-y-6 translate-x-6 opacity-10", color)} />
      <div className="p-5">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", color, "bg-opacity-10")}>
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <p className="text-2xl font-bold font-heading">{value}</p>
        <p className="text-sm text-muted-foreground mt-0.5">{label}</p>
        {subtitle && <p className="text-xs text-muted-foreground/70 mt-1">{subtitle}</p>}
      </div>
    </Card>
  );
}