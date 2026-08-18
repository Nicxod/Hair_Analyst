import React, { useEffect, useState } from 'react';
import { X, History, Calendar, ChevronRight, Sparkles } from 'lucide-react';
import { getAnalysisHistory } from '../lib/supabase';

export default function AnalysisHistoryModal({ onClose, onLoadPastAnalysis }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true);
      const data = await getAnalysisHistory();
      setHistory(data);
      setLoading(false);
    }
    fetchHistory();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">Riwayat Analisis Tersimpan</h2>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-left">
          {loading ? (
            <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-3">
              <div className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
              <p className="text-sm">Memuat riwayat dari Supabase...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <Sparkles className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-300">Belum ada riwayat tersimpan</p>
              <p className="text-xs text-slate-500 mt-1">Lakukan analisis baru dan klik tombol "Simpan ke Supabase".</p>
            </div>
          ) : (
            history.map((item) => {
              const dateStr = new Date(item.created_at).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              });

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    onLoadPastAnalysis(item);
                    onClose();
                  }}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-emerald-500/60 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{dateStr}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {item.face_shape} • {item.jawline_type}
                    </h3>
                    <p className="text-xs text-slate-400">
                      Rambut: <span className="text-slate-300">{item.hair_type}</span>
                    </p>
                  </div>

                  <div className="w-8 h-8 rounded-full bg-slate-900 group-hover:bg-emerald-500 text-slate-400 group-hover:text-slate-950 flex items-center justify-center transition-all">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
