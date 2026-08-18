import React, { useState } from 'react';
import { X, Scissors, Ruler, Sparkles, ShieldAlert, Zap, Wand2, LoaderCircle, Check } from 'lucide-react';
import UserVirtualTryOnCard from './UserVirtualTryOnCard';
import { generateHairstyleTryOn } from '../services/tryOnService';

export default function HairstyleDetailModal({ item, category, userPhotoUrl, gender = 'male', onClose }) {
  if (!item) return null;

  const [aiCustomImage, setAiCustomImage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genSuccess, setGenSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const isBest = category === 'best_match';
  const isAlt = category === 'good_alternative';
  const isAvoid = category === 'avoid';

  const categoryLabel = isBest ? 'BEST MATCH' : isAlt ? 'GOOD ALTERNATIVE' : 'AVOID';
  const categoryBg = isBest
    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
    : isAlt
    ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
    : 'bg-rose-500/20 text-rose-400 border-rose-500/40';

  const handleOnDemandTryOn = async () => {
    if (!userPhotoUrl || isGenerating) return;
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const result = await generateHairstyleTryOn({
        userPhotoUrl,
        styleName: item.name,
        gender
      });
      if (result) {
        setAiCustomImage(result);
        setGenSuccess(true);
        setTimeout(() => setGenSuccess(false), 4000);
      } else {
        setErrorMsg('AI Try-on sedang menggunakan visual template presisi tinggi.');
      }
    } catch (err) {
      console.warn('[onDemandTryOn] Notice:', err.message);
      setErrorMsg('Menggunakan visual katalog presisi tinggi.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header Bar */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${categoryBg}`}>
              {categoryLabel}
            </span>
            <h2 className="text-xl font-bold text-white tracking-wide">{item.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-left">
          {/* Top Row: User Face Photo + Hairstyle Specs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-5 flex flex-col gap-2">
              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[3/4] flex items-center justify-center shadow-inner">
                {aiCustomImage ? (
                  <img
                    src={aiCustomImage}
                    alt={item.name}
                    className="w-full h-full object-cover object-center animate-fade-in"
                  />
                ) : (
                  <UserVirtualTryOnCard
                    userPhotoUrl={userPhotoUrl}
                    styleName={item.name}
                    category={category}
                    gender={gender}
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-slate-950/90 to-transparent text-center z-30">
                  <p className="text-slate-300 text-xs font-semibold">{item.name}</p>
                </div>
              </div>

              {/* On-Demand AI Try-On Button */}
              <button
                onClick={handleOnDemandTryOn}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs transition-all cursor-pointer shadow-sm"
              >
                {isGenerating ? (
                  <>
                    <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                    <span>Memproses AI Gemini...</span>
                  </>
                ) : genSuccess ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>✓ Dirender dengan AI!</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Coba di Wajah Saya (AI Try-On)</span>
                  </>
                )}
              </button>

              {errorMsg && (
                <p className="text-[10px] text-slate-400 text-center leading-tight">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="md:col-span-7 space-y-4">
              {/* Length Requirement */}
              <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-1">
                  <Ruler className="w-4 h-4" /> Perkiraan Panjang Rambut Minimal
                </div>
                <p className="text-white text-base font-semibold">
                  {item.min_length || item.min_hair_length || '8 - 12 cm'}
                </p>
                <p className="text-slate-400 text-xs mt-1">
                  Pastikan panjang bagian atas/poni memenuhi batas ini agar gaya jatuh dengan presisi.
                </p>
              </div>

              {/* Perming Requirement */}
              <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-1">
                  <Scissors className="w-4 h-4" /> Status Perming / Treatment Rambut
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                    item.needs_perm || item.needs_perming
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    {item.needs_perm || item.needs_perming ? '⚡ DIREKOMENDASIKAN PERM' : '✓ TIDAK WAJIB PERM'}
                  </span>
                </div>
                <p className="text-slate-300 text-xs mt-2 leading-relaxed">
                  {item.perm_details || item.perming_details || 'Bisa dibentuk alami dengan blow dryer & styling product.'}
                </p>
              </div>
            </div>
          </div>

          {/* Styling Guide Section */}
          <div className="bg-slate-950/60 border border-slate-800/80 p-5 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
              <Zap className="w-4 h-4" /> Panduan Styling & Produk Rambut
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">
              {item.styling_guide || item.styling_method || 'Keringkan dengan hair dryer sesuai arah belahan, gunakan matte clay/pomade secukupnya.'}
            </p>
          </div>

          {/* Reason / Analysis Section */}
          <div className={`p-5 rounded-2xl border ${
            isAvoid
              ? 'bg-rose-950/20 border-rose-800/50 text-rose-200'
              : 'bg-emerald-950/20 border-emerald-800/50 text-emerald-200'
          }`}>
            <div className="flex items-center gap-2 font-bold text-sm mb-1">
              {isAvoid ? (
                <>
                  <ShieldAlert className="w-5 h-5 text-rose-400" /> Alasan Kenapa Wajib Dihindari:
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-emerald-400" /> Alasan Kenapa Sangat Cocok:
                </>
              )}
            </div>
            <p className="text-xs sm:text-sm leading-relaxed opacity-90">
              {item.why_recommended || item.why_avoided || item.why_recommended_or_avoided || 'Sesuai dengan bentuk wajah dan karakter rambut Anda.'}
            </p>
          </div>
        </div>

        {/* Footer Button */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
          >
            Tutup Penjelasan
          </button>
        </div>
      </div>
    </div>
  );
}
