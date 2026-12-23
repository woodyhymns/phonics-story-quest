import React from 'react';
import { Star, Flame, Sparkles, CheckCircle2, BookMarked } from 'lucide-react';
import { getDailyGoalProgress, getProfileStreak } from '../data/profiles';

interface Props {
  profileId: string;
  readerName?: string;
  refreshKey?: number | string;
  tappedWordsCount?: number;
  onOpenPracticeWords?: () => void;
}

export const DailyGoalBanner: React.FC<Props> = ({
  profileId,
  readerName,
  tappedWordsCount = 0,
  onOpenPracticeWords,
}) => {
  const { todayCount, goal } = getDailyGoalProgress(profileId);
  const { streakDays } = getProfileStreak(profileId);
  const clampedCount = Math.min(todayCount, goal);
  const isGoalComplete = todayCount >= goal;
  const pct = Math.round((clampedCount / Math.max(1, goal)) * 100);
  const steps = Array.from({ length: goal }, (_, i) => i < clampedCount);

  return (
    <section
      aria-label="Daily reading goal"
      className="w-full storybook-card rounded-3xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* 3 Golden Star Dots */}
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          {steps.map((filled, idx) => (
            <div
              key={idx}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                filled
                  ? 'bg-[#FAF0DC] border-[#E6A93B] scale-105 shadow-xs'
                  : 'bg-[#FAF5EC] border-[#E4D9C6]'
              }`}
            >
              <Star
                className={`w-4 h-4 ${
                  filled
                    ? 'text-[#E6A93B] fill-[#E6A93B]'
                    : 'text-[#CFC2AE]'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Progress Copy & Bar */}
        <div className="min-w-0 flex-1 max-w-xs">
          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-display font-bold">
            <span className="text-[#3D322A] truncate">
              {readerName && readerName !== 'Reader'
                ? `${readerName}'s Daily Goal`
                : 'Daily Reading Goal'}
            </span>
            <span className="text-[#8A611C] shrink-0 whitespace-nowrap">
              {clampedCount} / {goal} today
            </span>
          </div>
          <div className="w-full h-2.5 bg-[#F0E6D6] rounded-full overflow-hidden mt-1.5 relative">
            <div
              className={`h-full rounded-full transition-all duration-300 relative overflow-hidden ${
                isGoalComplete ? 'bg-[#6B9B7B] animate-shimmer' : 'bg-[#E6A93B]'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Right Badges: Streak Flame + Goal Complete Pill */}
      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        {streakDays > 0 && (
          <span
            className="inline-flex items-center gap-1 bg-[#FDF0E6] border border-[#EAC6B0] text-[#C45E3E] font-display font-bold text-xs sm:text-sm px-3 py-1 rounded-full whitespace-nowrap"
            title={`${streakDays}-day reading streak`}
          >
            <Flame className="w-4 h-4 text-[#D97757] fill-[#E6A93B]" />
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </span>
        )}
        {tappedWordsCount > 0 && onOpenPracticeWords && (
          <button
            type="button"
            onClick={onOpenPracticeWords}
            className="wood-btn inline-flex items-center gap-1.5 bg-[#EBF3F8] hover:bg-[#DCEAF4] border border-[#C7DCEB] text-[#446D8A] font-display font-bold text-xs sm:text-sm px-3 py-1 rounded-full cursor-pointer whitespace-nowrap"
          >
            <BookMarked className="w-3.5 h-3.5" />
            Review {tappedWordsCount} {tappedWordsCount === 1 ? 'Word' : 'Words'}
          </button>
        )}
        {isGoalComplete ? (
          <span className="inline-flex items-center gap-1.5 bg-[#EBF4EE] border border-[#B7D4C1] text-[#4E7A5E] font-display font-bold text-xs sm:text-sm px-3.5 py-1 rounded-full animate-pop whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4 text-[#6B9B7B]" />
            Daily Goal Complete!
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 bg-[#FAF5EC] border border-[#EAE0D0] text-[#8A7B6E] font-display font-bold text-xs px-3 py-1 rounded-full whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 text-[#E6A93B]" />
            {goal - clampedCount} more to go
          </span>
        )}
      </div>
    </section>
  );
};
