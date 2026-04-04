import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Star, Flame } from 'lucide-react';

export default function TrendCard({ trend }) {
  return (
    <Card className="overflow-hidden border-0 shadow-sm hover:shadow-lg transition-all duration-300 group">
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <span className="text-3xl">{trend.emoji}</span>
          {trend.hot && (
            <Badge className="bg-red-50 text-red-600 border-red-100 text-[10px]">
              <Flame className="w-3 h-3 mr-1" />HOT
            </Badge>
          )}
        </div>
        <h3 className="font-heading font-semibold text-base">{trend.titolo}</h3>
        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{trend.descrizione}</p>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1 text-xs text-green-600">
            <TrendingUp className="w-3 h-3" />
            <span>{trend.crescita}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-amber-600">
            <Star className="w-3 h-3" />
            <span>{trend.rating}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 mt-3">
          {trend.keywords?.slice(0, 3).map((kw) => (
            <Badge key={kw} variant="secondary" className="text-[10px] font-normal">
              {kw}
            </Badge>
          ))}
        </div>
      </div>
    </Card>
  );
}