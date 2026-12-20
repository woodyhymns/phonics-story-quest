import React from 'react';
import { X, Compass, Star, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { UNITS, PhonicsUnit } from '../data/units';
import { Illustration } from './Illustrations';
import { playPopSfx } from '../utils/audio';

interface Props {
  readerName?: string;
  completedStages: Record<string, number[]>;
  unlockedStickers: string[];
  onJumpToUnit: (unit: PhonicsUnit) => void;
  onClose: () => void;
}

const TIERS = [
  { title: '1. First Readers (CVC & CCVC)', ids: ['unit-1', 'unit-2', 'unit-3', 'unit-4'] },
  { title: '2. Growing Readers (Digraphs to Bossy R)', ids: ['unit-5', 'unit-6', 'unit-7', 'unit-8'] },
  { title: '3. Science & Nature Explorers', ids: ['unit-9', 'unit-10', 'unit-13', 'unit-14'] },
  { title: '4. Around the World · Culture & Geography', ids: ['unit-11', 'unit-12', 'unit-15', 'unit-16'] },
  { title: '5. Curious Explorers (RAZ H/I Bridge)', ids: ['unit-17', 'unit-18', 'unit-19', 'unit-20'] },
];

export const ProgressMapModal: React.FC<Props> = ({
  readerName,
  completedStages,
  unlockedStickers,
  onJumpToUnit,
  onClose,
}) => {
  const totalPossibleStars = UNITS.length * 4;
  const earnedStars = Object.values(completedStages).reduce((s, a) => s + a.length, 0);
  const pct = Math.round((earnedStars / totalPossibleStars) * 100);

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 animate-pop space-y-5"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-7 h-7 text-[#6395B8]" />
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-[#3D322A]">
                {readerName && readerName !== 'Reader'
                  ? `${readerName}'s Reading Passport`
                  : 'My Reading Passport'}
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Tap any phonics skill or destination below to jump right in
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Overall Mastery Bar */}
        <div className="bg-[#FAF5EC] rounded-3xl border-2 border-[#EAE0D0] p-4 space-y-2">
          <div className="flex items-center justify-between text-sm font-display font-bold">
            <span className="text-[#3D322A] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#E6A93B]" />
              Phonics Mastery: {pct}%
            </span>
            <span className="text-[#6B9B7B]">
              {earnedStars} / {totalPossibleStars} Stars · {unlockedStickers.length} / {UNITS.length} Books
            </span>
          </div>
          <div className="w-full h-3.5 rounded-full bg-[#EAE0D0] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#D97757] via-[#E6A93B] to-[#6B9B7B] transition-all duration-500"
              style={{ width: `${Math.max(4, pct)}%` }}
            />
          </div>
        </div>

        {/* 4 Skill Tiers */}
        <div className="space-y-4">
          {TIERS.map((tier) => {
            const tierUnits = tier.ids
              .map((id) => UNITS.find((u) => u.id === id))
              .filter((u): u is PhonicsUnit => Boolean(u));
            return (
              <div key={tier.title} className="space-y-2">
                <h4 className="text-xs font-display font-bold uppercase tracking-wider text-[#9A8B7C]">
                  {tier.title}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {tierUnits.map((unit) => {
                    const doneCount = (completedStages[unit.id] ?? []).length;
                    const mastered = unlockedStickers.includes(unit.stickerId);
                    return (
                      <button
                        key={unit.id}
                        onClick={() => {
                          playPopSfx();
                          onClose();
                          onJumpToUnit(unit);
                        }}
                        className={`text-left rounded-2xl p-3 border-2 flex items-center gap-2.5 transition-all cursor-pointer hover:-translate-y-0.5 ${
                          mastered
                            ? 'bg-[#F2F8F4] border-[#BBD6C4]'
                            : doneCount > 0
                            ? 'bg-[#FAF0DC]/60 border-[#E6C994]'
                            : 'bg-[#FFFDF9] border-[#EAE0D0] hover:border-[#D97757]/60'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#EAE0D0] shrink-0">
                          <Illustration name={unit.mascot} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-display font-bold text-[#9A8B7C] truncate">
                              {unit.focusBadge}
                            </span>
                            {mastered ? (
                              <CheckCircle2 className="w-4 h-4 text-[#6B9B7B] shrink-0" />
                            ) : (
                              <ArrowRight className="w-3.5 h-3.5 text-[#B0A293] shrink-0" />
                            )}
                          </div>
                          <p className="font-display font-bold text-sm text-[#3D322A] truncate">
                            {unit.title}
                          </p>
                          <div className="flex items-center gap-0.5 mt-0.5">
                            {[0, 1, 2, 3].map((i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < doneCount
                                    ? 'text-[#E6A93B] fill-[#E6A93B]'
                                    : 'text-[#EAE0D0] fill-[#EAE0D0]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
