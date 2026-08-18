import React, { useEffect, useState } from 'react';
import { LoaderCircle, Sparkles } from 'lucide-react';
import { generateHairstyleTryOn } from '../services/tryOnService';
import { getHairstyleImage } from '../data/hairstyleVisuals';

/**
 * Hair Try-On Card:
 * 1. Renders high-definition hairstyle visual photo corresponding to the hairstyle name
 * 2. Calls AI try-on in background; if available, seamlessly updates with AI edited photo
 * 3. Never crashes or shows ugly raw error messages to the user
 */
export default function UserVirtualTryOnCard({
  userPhotoUrl,
  styleName,
  category = 'best_match',
  gender = 'male',
}) {
  const isAvoid = category === 'avoid';
  const isBest = category === 'best_match';

  const [aiImageUrl, setAiImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // High-definition model portrait corresponding to this hairstyle name
  const stockImage = getHairstyleImage(styleName);

  useEffect(() => {
    let cancelled = false;
    if (!userPhotoUrl || !styleName) return undefined;

    setIsGenerating(true);

    generateHairstyleTryOn({ userPhotoUrl, styleName, gender })
      .then(url => {
        if (!cancelled && url) setAiImageUrl(url);
      })
      .catch(err => {
        console.warn(`[try-on card] Notice for ${styleName}:`, err.message);
      })
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => { cancelled = true; };
  }, [userPhotoUrl, styleName, gender]);

  const displayImage = aiImageUrl || stockImage || userPhotoUrl;

  return (
    <div className="relative w-full h-full aspect-[3/4] bg-slate-950 overflow-hidden flex items-center justify-center rounded-xl">
      {/* Display Image */}
      {displayImage ? (
        <img
          src={displayImage}
          alt={styleName}
          className="w-full h-full object-cover object-center select-none transition-opacity duration-300"
        />
      ) : (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500 text-xs font-semibold">
          [Model Hairstyle]
        </div>
      )}

      {/* Loading Spinner */}
      {isGenerating && !aiImageUrl && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-950/40 backdrop-blur-[2px]">
          <LoaderCircle className="w-5 h-5 text-emerald-400 animate-spin" />
        </div>
      )}

      {/* Vignette overlay */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none z-[5]" />

      {/* Category Badge (Top Right) */}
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

      {/* AI Badge (Top Left) when AI generated */}
      {aiImageUrl && (
        <div className="absolute top-2 left-2 z-20">
          <div className="flex items-center gap-1 bg-emerald-500/90 text-slate-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow-md">
            <Sparkles className="w-3 h-3" /> AI
          </div>
        </div>
      )}
    </div>
  );
}
