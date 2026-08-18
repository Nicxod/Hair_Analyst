import React, { useState } from 'react';
import PhotoUploader from './components/PhotoUploader';
import AnalysisReport from './components/AnalysisReport';
import AnalysisHistoryModal from './components/AnalysisHistoryModal';
import { analyzeHairAndFace } from './services/aiAnalyzer';
import { saveAnalysisToDatabase, uploadImageToSupabase } from './lib/supabase';
import { Scissors, History } from 'lucide-react';

export default function App() {
  const [step, setStep] = useState('upload'); // 'upload' | 'report'
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [userPhotos, setUserPhotos] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const handleStartAnalysis = async (photosData) => {
    setIsAnalyzing(true);
    setUserPhotos(photosData);

    try {
      // 1. Call the local HairAnalyst analyzer
      const result = await analyzeHairAndFace({
        frontImage: photosData.front,
        leftImage: photosData.left,
        rightImage: photosData.right,
        tiedImage: photosData.tied,
        gender: photosData.gender,
        hairDescription: photosData.hairDescription
      });

      setAnalysisData(result);
      setStep('report');
    } catch (err) {
      console.error('Analysis error:', err);
      alert('Terjadi kesalahan saat merespons AI. Silakan coba lagi.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToSupabase = async () => {
    if (!analysisData || !userPhotos) return { success: false };

    setIsSaving(true);
    try {
      // Upload photos to storage if needed
      const frontUrl = await uploadImageToSupabase(userPhotos.front, 'front');
      const leftUrl = await uploadImageToSupabase(userPhotos.left, 'left');
      const rightUrl = await uploadImageToSupabase(userPhotos.right, 'right');
      const tiedUrl = await uploadImageToSupabase(userPhotos.tied, 'tied');

      const res = await saveAnalysisToDatabase({
        gender: userPhotos.gender,
        frontImageUrl: frontUrl,
        leftImageUrl: leftUrl,
        rightImageUrl: rightUrl,
        tiedHairImageUrl: tiedUrl,
        hairDescription: userPhotos.hairDescription,
        aiResults: analysisData
      });

      return res;
    } catch (err) {
      console.error('Failed to save:', err);
      return { success: false, error: err.message };
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadPastAnalysis = (record) => {
    // Reconstruct analysis object from Supabase DB record
    const reconstructed = {
      face_shape: record.face_shape,
      jawline_type: record.jawline_type,
      hair_type: record.hair_type,
      best_features: record.best_features || [],
      hair_guide: record.hair_guide || {},
      quick_tips: record.quick_tips || [],
      key_takeaway: record.key_takeaway || '',
      best_matches: [],
      good_alternatives: [],
      avoid: []
    };

    if (record.recommendations) {
      record.recommendations.forEach(r => {
        const item = {
          name: r.style_name,
          min_length: r.min_hair_length,
          needs_perm: r.needs_perming,
          perm_details: r.perming_details,
          styling_guide: r.styling_method,
          why_recommended: r.why_recommended_or_avoided,
          preview_image_url: r.preview_image_url
        };
        if (r.category === 'best_match') reconstructed.best_matches.push(item);
        else if (r.category === 'good_alternative') reconstructed.good_alternatives.push(item);
        else if (r.category === 'avoid') reconstructed.avoid.push(item);
      });
    }

    setUserPhotos({
      gender: record.gender || 'unspecified',
      front: record.front_image_url,
      left: record.left_image_url,
      right: record.right_image_url,
      tied: record.tied_hair_image_url,
      hairDescription: record.hair_description
    });
    setAnalysisData(reconstructed);
    setStep('report');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-slate-950">
      {/* Header Navigation */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div
          onClick={() => setStep('upload')}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center font-bold shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg text-white tracking-tight flex items-center gap-1.5">
              HairAnalyst<span className="text-emerald-400">.AI</span>
            </span>
            <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase hidden sm:block">
              Precision Face & Hairstyle Consultant
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowHistoryModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-bold transition-all cursor-pointer"
        >
          <History className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">Riwayat Supabase</span>
        </button>
      </header>

      {/* Main View Body */}
      <main className="flex-1 py-8 px-2 sm:px-4">
        {step === 'upload' ? (
          <PhotoUploader
            onStartAnalysis={handleStartAnalysis}
            isAnalyzing={isAnalyzing}
          />
        ) : (
          <AnalysisReport
            analysisData={analysisData}
            userPhotos={userPhotos}
            onNewAnalysis={() => setStep('upload')}
            onSaveToSupabase={handleSaveToSupabase}
            isSaving={isSaving}
          />
        )}
      </main>

      {/* History Modal */}
      {showHistoryModal && (
        <AnalysisHistoryModal
          onClose={() => setShowHistoryModal(false)}
          onLoadPastAnalysis={handleLoadPastAnalysis}
        />
      )}

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-400 bg-slate-950">
        <p>© 2026 HairAnalyst.AI • Powered by Local Hair AI & Supabase Database</p>
      </footer>
    </div>
  );
}
