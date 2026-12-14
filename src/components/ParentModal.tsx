import React, { useState } from 'react';
import { X, BookHeart, Volume2, RotateCcw, Target, Lightbulb } from 'lucide-react';
import { PhonicsUnit } from '../data/units';

interface Props {
  unit: PhonicsUnit | null;
  onClose: () => void;
  onResetProgress: () => void;
}

export const ParentModal: React.FC<Props> = ({ unit, onClose, onResetProgress }) => {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetAnswer, setResetAnswer] = useState('');

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2rem] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 animate-pop"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[#D97757]">
            <BookHeart className="w-6 h-6" />
            <h3 className="text-xl font-display font-bold text-[#3D322A]">Parent Guide</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {unit ? (
          <div className="space-y-3.5 text-[#5C4E43] text-sm leading-relaxed">
            <div className="bg-[#FAF5EC] rounded-2xl p-4 border border-[#EAE0D0]">
              <p className="font-display font-bold text-[#3D322A] mb-1 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-[#D97757]" />
                Unit {unit.number}: {unit.title}
              </p>
              <p>{unit.parentGuide.goal}</p>
            </div>

            <div className="bg-[#F0F5F9] rounded-2xl p-4 border border-[#D4E2EC]">
              <p className="font-display font-bold text-[#446D8A] mb-1 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" /> Pronunciation Tip
              </p>
              <p>{unit.parentGuide.soundTip}</p>
            </div>

            <div className="bg-[#F2F8F4] rounded-2xl p-4 border border-[#CFE3D6]">
              <p className="font-display font-bold text-[#4C7A5C] mb-1 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4" /> How to Help
              </p>
              <p>{unit.parentGuide.howToHelp}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 text-[#5C4E43] text-sm leading-relaxed">
            <p>
              Built on <strong>Science of Reading (Systematic Synthetic Phonics)</strong> for 6-year-old early readers:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>5–10 minutes a day</strong> keeps learning joyful and high-energy.</li>
              <li><strong>Decode first, pictures second</strong>: Slide & Blend reveals pictures only after blending.</li>
              <li><strong>Full-screen on Android Tablet</strong>: Tap Chrome menu → Add to Home screen.</li>
            </ul>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[#EAE0D0] flex flex-wrap items-center justify-between gap-2">
          {confirmingReset ? (
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-[#8A7B6E]">
                Grown-up check: 3 + 4 =
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={resetAnswer}
                onChange={(e) => setResetAnswer(e.target.value)}
                aria-label="Reset grown-up check"
                className="w-12 rounded-xl bg-[#FAF5EC] border-2 border-[#EAE0D0] px-2 py-1 text-xs font-bold text-center text-[#3D322A]"
              />
              <button
                onClick={() => {
                  if (resetAnswer.trim() === '7') {
                    onResetProgress();
                    onClose();
                  }
                }}
                disabled={resetAnswer.trim() !== '7'}
                className="px-3 py-1 rounded-xl bg-[#D87A88] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => {
                  setConfirmingReset(false);
                  setResetAnswer('');
                }}
                className="text-xs text-[#9A8B7C] font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingReset(true)}
              className="text-xs text-[#9A8B7C] hover:text-[#D87A88] font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Progress
            </button>
          )}
          <button
            onClick={onClose}
            className="wood-btn bg-[#D97757] text-[#FFFDF9] font-display font-bold px-6 py-2 rounded-2xl cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
