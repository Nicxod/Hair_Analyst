import React, { useState } from 'react';
import { Camera, Upload, CheckCircle2, User, RefreshCw, Sparkles, HelpCircle, FileText, UserRound } from 'lucide-react';

export default function PhotoUploader({ onStartAnalysis, isAnalyzing }) {
  const [photos, setPhotos] = useState({
    front: null,
    left: null,
    right: null,
    tied: null
  });

  const [gender, setGender] = useState('');
  const [hairDescription, setHairDescription] = useState('');

  const photoSlots = [
    {
      id: 'front',
      title: '1. Wajah Depan',
      subtitle: 'Tampak lurus ke depan',
      icon: User,
      guide: 'Posisikan mata sejajar kamera, ekspresi netral.'
    },
    {
      id: 'left',
      title: '2. Hadap Kiri',
      subtitle: 'Profil samping kiri 90°',
      icon: Camera,
      guide: 'Menentukan garis rahang & bentuk kepala samping.'
    },
    {
      id: 'right',
      title: '3. Hadap Kanan',
      subtitle: 'Profil samping kanan 90°',
      icon: Camera,
      guide: 'Memastikan simetri bentuk wajah & garis rahang.'
    },
    {
      id: 'tied',
      title: '4. Rambut Diikat / Ditarik',
      subtitle: 'Wajah dengan hairline jelas',
      icon: RefreshCw,
      guide: 'Ikat atau tarik rambut ke belakang agar bentuk dahi & wajah terlihat total.'
    }
  ];

  const handleFileChange = (slotId, e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotos(prev => ({
          ...prev,
          [slotId]: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = (slotId) => {
    setPhotos(prev => ({
      ...prev,
      [slotId]: null
    }));
  };

  // Check if at least 1 photo is uploaded, preferably all 4
  const uploadedCount = Object.values(photos).filter(Boolean).length;
  const isReady = uploadedCount >= 1 && !!gender;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isReady || isAnalyzing) return;
    onStartAnalysis({
      ...photos,
      gender,
      hairDescription
    });
  };

  // Quick preset hair description chips for fast user input
  const quickDescriptors = [
    'Lurus Kaku / Jabrik',
    'Keriting Bergelombang',
    'Rambut Tebal Mengembang',
    'Rambut Tipis & Halus',
    'Mudah Berminyak',
    'Sering Samping Mekar'
  ];

  const toggleQuickChip = (chipText) => {
    if (hairDescription.includes(chipText)) {
      setHairDescription(prev => prev.replace(chipText, '').replace(/,\s*,/g, ',').replace(/^,\s*|\s*,\s*$/g, ''));
    } else {
      setHairDescription(prev => (prev ? `${prev}, ${chipText}` : chipText));
    }
  };

  return (
    <div className="upload-container max-w-4xl mx-auto p-4 sm:p-6">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
          <Sparkles className="w-3.5 h-3.5" /> AI Facial & Hair Structure Scanner
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Analisis Bentuk Wajah & Gaya Rambut Ideal
        </h1>
        <p className="text-slate-400 mt-2 max-w-xl mx-auto text-sm sm:text-base">
          Unggah 4 sudut foto wajah Anda & deskripsikan jenis rambut Anda untuk mendapatkan rekomendasi model rambut presisi dari AI.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Gender Selection */}
        <div className="max-w-xl mx-auto bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <UserRound className="w-5 h-5 text-emerald-400" />
            <h3 className="text-white font-bold text-base">Pilih kategori rekomendasi</h3>
          </div>
          <p className="text-slate-400 text-xs mb-4">
            Pilihan ini membantu AI menyesuaikan referensi model rambut dan rekomendasi styling.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: 'male', label: 'Pria', description: 'Rekomendasi gaya pria' },
              { value: 'female', label: 'Wanita', description: 'Rekomendasi gaya wanita' }
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setGender(option.value)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  gender === option.value
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                }`}
              >
                <span className="block text-sm font-extrabold">{option.label}</span>
                <span className="block text-[11px] text-slate-400 mt-1">{option.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Photo Upload Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {photoSlots.map((slot) => {
            const hasPhoto = !!photos[slot.id];
            return (
              <div
                key={slot.id}
                className={`relative rounded-2xl border transition-all duration-300 overflow-hidden flex flex-col justify-between ${
                  hasPhoto
                    ? 'border-emerald-500/60 bg-emerald-950/20 shadow-lg shadow-emerald-500/5'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
                style={{ minHeight: '260px' }}
              >
                {hasPhoto ? (
                  <div className="relative w-full h-full min-h-[260px] flex flex-col justify-between p-3">
                    <img
                      src={photos[slot.id]}
                      alt={slot.title}
                      className="absolute inset-0 w-full h-full object-cover rounded-2xl"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/40 rounded-2xl" />

                    <div className="relative z-10 flex justify-between items-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500 text-slate-950 text-xs font-bold shadow-md">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Terunggah
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(slot.id)}
                        className="bg-slate-900/80 hover:bg-rose-600 text-white p-1.5 rounded-full transition-colors backdrop-blur-md"
                        title="Hapus foto"
                      >
                        ✕
                      </button>
                    </div>

                    <div className="relative z-10 text-left">
                      <p className="text-white text-xs font-bold drop-shadow">{slot.title}</p>
                      <p className="text-slate-300 text-[10px] drop-shadow">{slot.subtitle}</p>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-5 text-center cursor-pointer h-full group">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileChange(slot.id, e)}
                    />
                    <div className="w-12 h-12 rounded-2xl bg-slate-800/80 group-hover:bg-emerald-500/20 text-slate-400 group-hover:text-emerald-400 flex items-center justify-center mb-3 transition-colors">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-white font-semibold text-sm group-hover:text-emerald-400 transition-colors">
                      {slot.title}
                    </span>
                    <span className="text-slate-400 text-xs mt-0.5">{slot.subtitle}</span>
                    <p className="text-slate-500 text-[11px] mt-3 leading-tight border-t border-slate-800/80 pt-2 w-full">
                      {slot.guide}
                    </p>
                  </label>
                )}
              </div>
            );
          })}
        </div>

        {/* Hair Description Box & Quick Chips */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-400" />
            <h3 className="text-white font-bold text-base">Deskripsi Karakter Rambut Anda</h3>
          </div>
          <p className="text-slate-400 text-xs">
            Bantu AI memahami kondisi spesifik rambut Anda (misal: keriting, lurus kaku/jabrik, mudah lepek, sisi samping sering mekar, dll).
          </p>

          <div className="flex flex-wrap gap-2">
            {quickDescriptors.map((chip, idx) => {
              const active = hairDescription.includes(chip);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleQuickChip(chip)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-semibold'
                      : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {active ? '✓ ' : '+ '} {chip}
                </button>
              );
            })}
          </div>

          <textarea
            value={hairDescription}
            onChange={(e) => setHairDescription(e.target.value)}
            placeholder="Tuliskan deskripsi tambahan tentang rambut Anda di sini... (contoh: Rambut saya bagian atas lurus tapi kalau tumbuh panjang agak mengembang di samping, butuh saran perming)."
            className="w-full h-24 bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        {/* Submit Button */}
        <div className="flex flex-col items-center justify-center gap-3">
          <button
            type="submit"
            disabled={!isReady || isAnalyzing}
            className={`w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-base transition-all flex items-center justify-center gap-3 shadow-xl ${
              isReady && !isAnalyzing
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 shadow-emerald-500/20 cursor-pointer transform hover:-translate-y-0.5'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            {isAnalyzing ? (
              <>
                <div className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                <span>Menganalisis Bentuk Wajah & Rambut dengan AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Mulai Analisis Model Rambut AI</span>
              </>
            )}
          </button>
          {!gender && (
            <p className="text-amber-400 text-xs flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" /> Pilih kategori pria atau wanita terlebih dahulu.
            </p>
          )}
          {gender && uploadedCount < 1 && (
            <p className="text-amber-4-400 text-xs text-amber-400 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4" /> Minimal unggah 1 foto (disarankan lengkap 4 foto untuk hasil paling presisi).
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
