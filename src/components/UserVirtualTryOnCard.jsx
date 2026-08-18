import React, { useEffect, useState } from 'react';
import { LoaderCircle, Sparkles } from 'lucide-react';
import { generateHairstyleTryOn } from '../services/tryOnService';
import { getHairstyleTextureSVG } from '../data/hairTextureOverlay';

/**
 * Dynamic User Virtual Hair Try-On Card:
 * - Always uses the CURRENT UPLOADED USER'S FACE PHOTO (userPhotoUrl) as the base!
 * - Overlays the realistic haircut silhouette, texture, shading, and hair styling for styleName.
 * - If AI Try-On completes for this user, seamlessly replaces with the photorealistic AI render.
 * - Works dynamically for ANY person who uploads a photo!
 */
export default function UserVirtualTryOnCard({
  userPhotoUrl,
  styleName,
  category = 'best_match',
  gender = 'male',
  hairOffsetY = 0,
  enableAiAuto = false
}) {
  const isAvoid = category === 'avoid';
  const isBest = category === 'best_match';

  const [aiImageUrl, setAiImageUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Reset AI image when user photo or style changes
    setAiImageUrl('');

    if (!enableAiAuto || !userPhotoUrl || !styleName) return undefined;

    setIsGenerating(true);

    generateHairstyleTryOn({ userPhotoUrl, styleName, gender })
      .then(url => {
        if (!cancelled && url && !url.includes('/hairstyles/')) {
          setAiImageUrl(url);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => { cancelled = true; };
  }, [userPhotoUrl, styleName, gender, enableAiAuto]);

  return (
    <div className="relative w-full h-full aspect-[3/4] bg-slate-950 overflow-hidden flex items-center justify-center rounded-xl select-none group">
      {/* 1. THE CURRENT UPLOADED USER'S ACTUAL FACE PHOTO */}
      {userPhotoUrl ? (
        <img
          src={aiImageUrl || userPhotoUrl}
          alt={`Wajah Anda dengan model ${styleName}`}
          className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="w-full h-full bg-slate-900 flex items-center justify-center text-slate-500 text-xs font-semibold">
          [Unggah Foto Wajah]
        </div>
      )}

      {/* 2. DYNAMIC REALISTIC HAIRSTYLE OVERLAY (Applied directly on the current user's scalp/face) */}
      {!aiImageUrl && styleName && userPhotoUrl && (
        <div
          className="absolute inset-0 z-10 pointer-events-none opacity-90 mix-blend-multiply transition-opacity duration-300"
          style={{ transform: `translateY(${hairOffsetY}px)` }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: getHairstyleTextureSVG(styleName, hairOffsetY) }}
        />
      )}

      {/* 3. Loading Spinner if AI is rendering */}
      {isGenerating && !aiImageUrl && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950/50 backdrop-blur-[2px]">
          <LoaderCircle className="w-6 h-6 text-emerald-400 animate-spin" />
          <span className="text-[10px] font-bold text-emerald-200">Menyesuaikan rambut...</span>
        </div>
      )}

      {/* Subtle vignette at the bottom for clean card text */}
      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-slate-950/80 to-transparent pointer-events-none z-15" />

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
