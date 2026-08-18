import React from 'react';
import { getHairstyleImage } from '../data/hairstyleVisuals';

/**
 * Renders high-definition photorealistic hairstyle catalog model portrait
 * matching the reference screenshot layout.
 */
export default function UserHairstyleCard({
  styleName,
  category = 'best_match',
  previewUrl = ''
}) {
  const isAvoid = category === 'avoid';
  const isBest = category === 'best_match';

  // Get realistic model photo matching hairstyle
  const modelImageUrl = previewUrl || getHairstyleImage(styleName);

  return (
    <div className="relative w-full h-full aspect-[3/4] bg-slate-950 overflow-hidden flex items-center justify-center">
      {/* 1. Photorealistic Hairstyle Model Image */}
      <img
        src={modelImageUrl}
        alt={`Model ${styleName}`}
        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
      />

      {/* Subtle overlay shading at top and bottom */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/20 pointer-events-none" />

      {/* 2. Category Badge Icon (Top Right) */}
      <div className="absolute top-2 right-2 z-20">
        {isAvoid ? (
          <div className="w-5 h-5 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shadow-md border border-rose-400">
            ✕
          </div>
        ) : isBest ? (
          <div className="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-bold text-[10px] flex items-center justify-center shadow-md border border-emerald-300">
            ✓
          </div>
        ) : (
          <div className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold text-[10px] flex items-center justify-center shadow-md border border-amber-300">
            ★
          </div>
        )}
      </div>
    </div>
  );
}
