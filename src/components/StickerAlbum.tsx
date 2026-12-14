import React, { useState } from 'react';
import { X, Star, Volume2, Lock, Sparkles } from 'lucide-react';
import { UNITS } from '../data/units';
import { Illustration } from './Illustrations';
import { playPopSfx, playWord, playSuccessSfx } from '../utils/audio';

interface Props {
  unlockedStickers: string[];
  onClose: () => void;
}

export const StickerAlbum: React.FC<Props> = ({ unlockedStickers, onClose }) => {
  const [bouncingId, setBouncingId] = useState<string | null>(null);

  const handleTapFriend = (stickerId: string, mascotWord: string) => {
    setBouncingId(stickerId);
    playPopSfx();
    playWord(mascotWord);
    setTimeout(() => playSuccessSfx(), 320);
    setTimeout(() => setBouncingId(null), 600);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 animate-pop"
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <Star className="w-7 h-7 text-[#E6A93B] fill-[#E6A93B]" />
            <div>
              <h3 className="text-2xl font-display font-bold text-[#3D322A]">
                My Story Meadow
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Finish each storybook to invite a new friend to your meadow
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

        {/* Interactive Storybook Meadow Canvas */}
        <div className="rounded-3xl bg-gradient-to-b from-[#EDF5F9] via-[#FAF5EC] to-[#E5F0E3] border-2 border-[#DFD3C0] p-5 sm:p-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {UNITS.map((unit) => {
              const unlocked = unlockedStickers.includes(unit.stickerId);
              const isBouncing = bouncingId === unit.stickerId;
              return (
                <button
                  key={unit.id}
                  onClick={() => {
                    if (unlocked) {
                      handleTapFriend(unit.stickerId, unit.mascot);
                    }
                  }}
                  className={`rounded-3xl p-4 border-2 flex flex-col items-center gap-2.5 transition-all ${
                    unlocked
                      ? 'bg-[#FFFDF9]/95 border-[#E6C994] cursor-pointer hover:-translate-y-1 shadow-xs'
                      : 'bg-[#FFFDF9]/55 border-dashed border-[#D6C9B6] opacity-75 cursor-default'
                  } ${isBouncing ? 'scale-108 ring-4 ring-[#E6A93B]' : ''}`}
                >
                  <div
                    className={`w-26 h-26 rounded-2xl overflow-hidden ${
                      unlocked ? 'animate-float' : 'grayscale opacity-30'
                    }`}
                  >
                    <Illustration name={unit.mascot} className="w-full h-full" />
                  </div>
                  <span className="font-display font-bold text-[#3D322A] text-base">
                    {unlocked ? unit.stickerName : 'Locked'}
                  </span>
                  <span className="text-xs font-semibold text-[#8A7B6E] flex items-center gap-1">
                    {unlocked ? (
                      <>
                        <Volume2 className="w-3.5 h-3.5 text-[#D97757]" /> Say hi
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" /> {unit.title}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs font-display font-bold text-[#6B9B7B]">
            <Sparkles className="w-4 h-4 text-[#E6A93B]" />
            {unlockedStickers.length === UNITS.length
              ? 'All storybook friends are here! Amazing reader!'
              : `${unlockedStickers.length} of ${UNITS.length} storybook friends unlocked`}
          </div>
        </div>
      </div>
    </div>
  );
};
