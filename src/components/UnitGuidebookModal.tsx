'use client';

import React from 'react';
import { X, BookOpen, Volume2, CheckCircle2, Lightbulb } from 'lucide-react';
import { UnitGuidebook } from '@/db/seed-curriculum';
import { playPhraseAudio } from '@/lib/audio-player';
import { useApp } from './AppContext';

interface UnitGuidebookModalProps {
  guidebook: UnitGuidebook | null;
  onClose: () => void;
}

export default function UnitGuidebookModal({ guidebook, onClose }: UnitGuidebookModalProps) {
  const { settings } = useApp();
  React.useEffect(() => {
    if (!guidebook) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [guidebook, onClose]);
  if (!guidebook) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06241cb3] backdrop-blur-sm p-4"
      data-testid="guidebook-modal"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div role="dialog" aria-modal="true" aria-label="Panduan level" className="w-full max-w-2xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-brand-green" />
            <div>
              <h2 className="text-lg font-black">
                Unit {guidebook.unitNumber} Guidebook: {guidebook.unitTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                CEFR {guidebook.cefrLevel} • Stages {guidebook.stageRange[0]}–{guidebook.stageRange[1]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {guidebook.summary}
          </p>

          {/* Can-Do Objectives */}
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-brand-green">
              What You Will Master
            </h3>
            <ul className="space-y-2">
              {guidebook.canDo.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Key Phrases with Instant TTS */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-wider text-brand-blue">
              Key Phrases (Tap to Listen)
            </h3>
            <div className="space-y-2">
              {guidebook.keyPhrases.map((kp, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-sm">&ldquo;{kp.phrase}&rdquo;</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{kp.note}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      playPhraseAudio(kp.phrase, {
                        rate: settings.speechRate,
                        voiceName: settings.ttsVoice,
                        accent: settings.tutorAccent,
                      })
                    }
                    className="p-2.5 rounded-xl bg-brand-blue/15 text-brand-blue hover:bg-brand-blue/25 shrink-0 transition"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Grammar & Pronunciation Tips */}
          <div className="space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-amber-500">
              Grammar & Prosody Tips
            </h3>
            <div className="space-y-2">
              {guidebook.grammarTips.map((tip, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200"
                >
                  <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
