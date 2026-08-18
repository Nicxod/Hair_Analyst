import React, { useState } from 'react';
import {
  CheckCircle2,
  Star,
  XCircle,
  Scissors,
  RefreshCw,
  Save,
  Check,
  MoveUp,
  MoveDown,
  Sliders
} from 'lucide-react';
import UserVirtualTryOnCard from './UserVirtualTryOnCard';
import HairstyleDetailModal from './HairstyleDetailModal';

export default function AnalysisReport({
  analysisData,
  userPhotos,
  onNewAnalysis,
  onSaveToSupabase,
  isSaving
}) {
  const [selectedHairstyle, setSelectedHairstyle] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('best_match');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [hairOffsetY, setHairOffsetY] = useState(0);

  if (!analysisData) return null;

  const {
    gender = userPhotos?.gender || 'male',
    face_shape = 'OVAL FACE',
    jawline_type = 'STRONG JAWLINE',
    hair_type = 'THICK HAIR',
    hair_guide = {
      sides: 'TAPER / FADE',
      length_top: 'MEDIUM (2″–4″)',
      styling: 'MATTE CLAY / POMADE'
    },
    best_matches = [],
    good_alternatives = [],
    avoid = [],
    quick_tips = [
      'BLOW DRY FOR VOLUME',
      'USE MATTE PRODUCTS',
      'KEEP TOP LIGHT & TEXTURED'
    ],
    key_takeaway = 'KEEP SIDES CLEAN & TAPERED. KEEP TOP MEDIUM & STYLED BACK OR PARTED.'
  } = analysisData;

  const handleCardClick = (item, cat) => {
    setSelectedHairstyle(item);
    setSelectedCategory(cat);
  };

  const handleSave = async () => {
    if (onSaveToSupabase) {
      const res = await onSaveToSupabase();
      if (res && res.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      }
    }
  };

  // Main User Actual Face Photo (Front or Tied hair photo)
  const mainPhoto = userPhotos?.front || userPhotos?.tied || '';

  return (
    <div className="report-wrapper max-w-5xl mx-auto p-3 sm:p-6 space-y-6 text-slate-100 animate-fade-in">
      {/* Top Action Bar & Hair Fit Fine-Tuning */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onNewAnalysis}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-emerald-400" /> Analisis Ulang
          </button>

          {/* Quick Hair Alignment Adjustment */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-xs">
            <Sliders className="w-3.5 h-3.5 text-slate-400 mr-1" />
            <span className="text-slate-400 font-semibold hidden sm:inline">Posisi Rambut:</span>
            <button
              onClick={() => setHairOffsetY(prev => prev - 8)}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              title="Naikkan posisi rambut"
            >
              <MoveUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setHairOffsetY(prev => prev + 8)}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-white cursor-pointer"
              title="Turunkan posisi rambut"
            >
              <MoveDown className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setHairOffsetY(0)}
              className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-300 hover:text-white cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {saveSuccess ? (
            <span className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
              <Check className="w-4 h-4 text-emerald-400" /> Tersimpan di Supabase DB!
            </span>
          ) : (
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm transition-all shadow-md shadow-emerald-500/10 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {isSaving ? 'Menyimpan...' : 'Simpan ke Supabase'}
            </button>
          )}
        </div>
      </div>

      {/* Main Report Card (Matching Reference Screenshot) */}
      <div className="report-card bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Banner Title */}
        <div className="bg-slate-950 border-b border-slate-800 py-3.5 px-6 text-center">
          <h1 className="text-xl sm:text-2xl font-black tracking-widest text-white uppercase drop-shadow">
            HAIRSTYLE ANALYSIS
          </h1>
        </div>

        {/* Section 1: Main User Actual Photo + Best Features & Hair Guide */}
        <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-900/90">
          {/* Main User Actual Portrait */}
          <div className="md:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 aspect-[4/3] flex items-center justify-center shadow-lg">
            {mainPhoto ? (
              <img
                src={mainPhoto}
                alt="Foto Asli Anda"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-slate-500 text-xs font-semibold">[Foto Wajah Asli Anda]</div>
            )}
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950/90 to-transparent flex justify-between items-end">
              <span className="text-xs font-extrabold text-emerald-400 bg-slate-950/80 px-2.5 py-1 rounded-full border border-emerald-500/30">
                FOTO ASLI USER TERANALISIS
              </span>
            </div>
          </div>

          {/* Right Column: Best Features + Hair Guide */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-4">
            {/* BEST FEATURES BOX */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-center text-xs font-black tracking-widest text-slate-300 uppercase">
                BEST FEATURES
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="w-8 h-8 rounded-full border border-emerald-500/40 text-emerald-400 flex items-center justify-center font-bold text-xs mb-1">
                    ◯
                  </div>
                  <span className="text-[11px] font-black text-slate-200 tracking-tight leading-tight">
                    {face_shape}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="w-8 h-8 rounded-full border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-1">
                    👤
                  </div>
                  <span className="text-[11px] font-black text-slate-200 tracking-tight leading-tight">
                    {jawline_type}
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="w-8 h-8 rounded-full border border-emerald-500/40 text-emerald-400 flex items-center justify-center mb-1">
                    💇‍♂️
                  </div>
                  <span className="text-[11px] font-black text-slate-200 tracking-tight leading-tight">
                    {hair_type}
                  </span>
                </div>
              </div>
            </div>

            {/* HAIR GUIDE BOX */}
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h3 className="text-center text-xs font-black tracking-widest text-slate-300 uppercase">
                HAIR GUIDE
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <Scissors className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">SIDES</span>
                    <span className="font-extrabold text-white">{hair_guide.sides || 'TAPER / FADE'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="w-4 h-4 text-emerald-400 font-bold flex items-center justify-center flex-shrink-0">
                    💇
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">LENGTH TOP</span>
                    <span className="font-extrabold text-white">{hair_guide.length_top || 'MEDIUM (2″–4″)'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="w-4 h-4 text-emerald-400 font-bold flex items-center justify-center flex-shrink-0">
                    🧴
                  </div>
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase tracking-wider">STYLING</span>
                    <span className="font-extrabold text-white">{hair_guide.styling || 'MATTE CLAY / POMADE'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: BEST MATCHES */}
        <div className="border-t border-slate-800">
          <div className="bg-emerald-800/80 px-6 py-2.5 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
            <h2 className="text-xs sm:text-sm font-black tracking-widest text-emerald-100 uppercase">
              BEST MATCHES
            </h2>
            <span className="text-[11px] text-emerald-200/80 font-normal ml-auto">
              (Klik model untuk detail panjang & perming)
            </span>
          </div>

          <div className="p-4 bg-slate-900 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {best_matches.map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleCardClick(item, 'best_match')}
                className="group relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden hover:border-emerald-500/80 transition-all duration-300 hover:scale-[1.03] focus:outline-none text-left cursor-pointer"
              >
                <UserVirtualTryOnCard
                  userPhotoUrl={mainPhoto}
                  styleName={item.name}
                  category="best_match"
                  gender={gender}
                  hairOffsetY={hairOffsetY}
                />
                <div className="p-2 bg-slate-950 text-center border-t border-slate-800/80">
                  <p className="text-[10px] sm:text-xs font-black text-slate-200 tracking-tight uppercase truncate">
                    {item.name}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* SECTION 3: GOOD ALTERNATIVES & QUICK TIPS */}
        <div className="border-t border-slate-800 grid grid-cols-1 md:grid-cols-12">
          {/* GOOD ALTERNATIVES GRID */}
          <div className="md:col-span-8 border-b md:border-b-0 md:border-r border-slate-800">
            <div className="bg-amber-700/80 px-6 py-2.5 flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-200 fill-amber-200" />
              <h2 className="text-xs sm:text-sm font-black tracking-widest text-amber-100 uppercase">
                GOOD ALTERNATIVES
              </h2>
            </div>
            <div className="p-4 bg-slate-900 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {good_alternatives.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleCardClick(item, 'good_alternative')}
                  className="group relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden hover:border-amber-500/80 transition-all duration-300 hover:scale-[1.03] focus:outline-none text-left cursor-pointer"
                >
                  <UserVirtualTryOnCard
                    userPhotoUrl={mainPhoto}
                    styleName={item.name}
                    category="good_alternative"
                    gender={gender}
                    hairOffsetY={hairOffsetY}
                  />
                  <div className="p-2 bg-slate-950 text-center border-t border-slate-800/80">
                    <p className="text-[10px] sm:text-xs font-black text-slate-200 tracking-tight uppercase truncate">
                      {item.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* QUICK TIPS PANEL */}
          <div className="md:col-span-4 bg-slate-950 p-4 space-y-3 flex flex-col justify-center">
            <div className="bg-slate-800/90 py-2 px-3 text-center rounded-lg border border-slate-700">
              <h3 className="text-xs font-black tracking-widest text-slate-200 uppercase">
                QUICK TIPS
              </h3>
            </div>
            <div className="space-y-2">
              {quick_tips.map((tip, idx) => (
                <div key={idx} className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-extrabold text-slate-300">
                  <span className="text-amber-400 font-bold text-xs">⚡</span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 4: AVOID & KEY TAKEAWAY */}
        <div className="border-t border-slate-800 grid grid-cols-1 md:grid-cols-12">
          {/* AVOID GRID */}
          <div className="md:col-span-8 border-b md:border-b-0 md:border-r border-slate-800">
            <div className="bg-rose-900/90 px-6 py-2.5 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-300" />
              <h2 className="text-xs sm:text-sm font-black tracking-widest text-rose-100 uppercase">
                AVOID
              </h2>
            </div>
            <div className="p-4 bg-slate-900 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {avoid.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleCardClick(item, 'avoid')}
                  className="group relative rounded-xl border border-rose-950/80 bg-slate-950 overflow-hidden hover:border-rose-500/80 transition-all duration-300 hover:scale-[1.03] focus:outline-none text-left cursor-pointer"
                >
                  <UserVirtualTryOnCard
                    userPhotoUrl={mainPhoto}
                    styleName={item.name}
                    category="avoid"
                    gender={gender}
                    hairOffsetY={hairOffsetY}
                  />
                  <div className="p-2 bg-slate-950 text-center border-t border-slate-800/80">
                    <p className="text-[10px] sm:text-xs font-black text-rose-200 tracking-tight uppercase truncate">
                      {item.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* KEY TAKEAWAY PANEL */}
          <div className="md:col-span-4 bg-slate-950 p-4 space-y-3 flex flex-col justify-center">
            <div className="bg-slate-800/90 py-2 px-3 text-center rounded-lg border border-slate-700">
              <h3 className="text-xs font-black tracking-widest text-slate-200 uppercase">
                KEY TAKEAWAY
              </h3>
            </div>
            <div className="p-4 rounded-xl bg-slate-900 border border-emerald-500/30 text-center space-y-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                ✓
              </div>
              <p className="text-xs font-extrabold text-slate-200 leading-relaxed uppercase">
                {key_takeaway}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Detail Modal */}
      {selectedHairstyle && (
        <HairstyleDetailModal
          item={selectedHairstyle}
          category={selectedCategory}
          userPhotoUrl={mainPhoto}
          gender={gender}
          onClose={() => setSelectedHairstyle(null)}
        />
      )}
    </div>
  );
}
