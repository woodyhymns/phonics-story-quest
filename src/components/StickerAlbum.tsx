import React, { useState } from 'react';
import {
  X,
  Star,
  Volume2,
  Lock,
  Sparkles,
  Crown,
  Glasses,
  Flower2,
  Heart,
  Umbrella,
  Compass,
  Wand2,
  Award,
  Gift,
} from 'lucide-react';
import { UNITS } from '../data/units';
import { MEADOW_ACCESSORIES, MeadowAccessory } from '../data/accessories';
import { Illustration } from './Illustrations';
import { playPopSfx, playWord, playSuccessSfx } from '../utils/audio';

interface Props {
  readerName?: string;
  unlockedStickers: string[];
  meadowGear: Record<string, string>; // stickerId -> accessoryId
  onEquipAccessory: (stickerId: string, accessoryId: string | null) => void;
  onClose: () => void;
}

export function AccessoryIcon({
  icon,
  className = 'w-5 h-5',
  color,
}: {
  icon: MeadowAccessory['icon'];
  className?: string;
  color?: string;
}) {
  const style = color ? { color } : undefined;
  switch (icon) {
    case 'crown':
      return <Crown className={className} style={style} />;
    case 'glasses':
      return <Glasses className={className} style={style} />;
    case 'flower':
      return <Flower2 className={className} style={style} />;
    case 'bow':
      return <Gift className={className} style={style} />;
    case 'hat':
      return <Award className={className} style={style} />;
    case 'wand':
      return <Wand2 className={className} style={style} />;
    case 'star':
      return <Star className={className} style={style} />;
    case 'heart':
      return <Heart className={className} style={style} />;
    case 'umbrella':
      return <Umbrella className={className} style={style} />;
    case 'compass':
      return <Compass className={className} style={style} />;
  }
}

export const StickerAlbum: React.FC<Props> = ({
  readerName,
  unlockedStickers,
  meadowGear,
  onEquipAccessory,
  onClose,
}) => {
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [selectedAccId, setSelectedAccId] = useState<string | null>(null);

  const unlockedAccessories = MEADOW_ACCESSORIES.filter((acc) => {
    const unit = UNITS.find((u) => u.id === acc.unitId);
    return unit ? unlockedStickers.includes(unit.stickerId) : false;
  });

  const handleTapFriend = (stickerId: string, mascotWord: string) => {
    setBouncingId(stickerId);
    playPopSfx();
    if (selectedAccId) {
      const currentlyEquipped = meadowGear[stickerId];
      onEquipAccessory(stickerId, currentlyEquipped === selectedAccId ? null : selectedAccId);
      playSuccessSfx();
      setSelectedAccId(null);
    } else {
      playWord(mascotWord);
      setTimeout(() => playSuccessSfx(), 320);
    }
    setTimeout(() => setBouncingId(null), 600);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 animate-pop"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Star className="w-7 h-7 text-[#E6A93B] fill-[#E6A93B]" />
            <div>
              <h3 className="text-2xl font-display font-bold text-[#3D322A]">
                {readerName && readerName !== 'Reader'
                  ? `${readerName}'s Story Meadow`
                  : 'My Story Meadow'}
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                {unlockedAccessories.length > 0
                  ? 'Tap a gift accessory below, then tap any friend to dress them up!'
                  : 'Finish each storybook to open a gift box and invite a new friend!'}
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

        {/* Gift Accessories Dress-Up Tray */}
        {unlockedAccessories.length > 0 && (
          <div className="mb-4 bg-[#FAF5EC] border-2 border-[#EAE0D0] rounded-2xl p-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-display font-bold text-[#9A8B7C] mr-1 flex items-center gap-1">
              <Gift className="w-4 h-4 text-[#D97757]" />
              Gift Box:
            </span>
            {unlockedAccessories.map((acc) => {
              const isSelected = selectedAccId === acc.id;
              return (
                <button
                  key={acc.id}
                  onClick={() => {
                    playPopSfx();
                    setSelectedAccId(isSelected ? null : acc.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#D97757] text-white border-[#C45E3E] scale-105 shadow-xs'
                      : 'bg-[#FFFDF9] text-[#5C4E43] border-[#EAE0D0] hover:border-[#D97757]/60'
                  }`}
                >
                  <AccessoryIcon
                    icon={acc.icon}
                    className="w-4 h-4"
                    color={isSelected ? '#FFFDF9' : acc.color}
                  />
                  <span>{acc.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Storybook Meadow Canvas */}
        <div className="rounded-3xl bg-gradient-to-b from-[#EDF5F9] via-[#FAF5EC] to-[#E5F0E3] border-2 border-[#DFD3C0] p-4 sm:p-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            {[...UNITS]
              .sort((a, b) => {
                const aUnlocked = unlockedStickers.includes(a.stickerId) ? 1 : 0;
                const bUnlocked = unlockedStickers.includes(b.stickerId) ? 1 : 0;
                return bUnlocked - aUnlocked;
              })
              .map((unit) => {
              const unlocked = unlockedStickers.includes(unit.stickerId);
              const isBouncing = bouncingId === unit.stickerId;
              const equippedId = meadowGear[unit.stickerId];
              const equippedAcc = MEADOW_ACCESSORIES.find((a) => a.id === equippedId);

              return (
                <button
                  key={unit.id}
                  onClick={() => {
                    if (unlocked) {
                      handleTapFriend(unit.stickerId, unit.mascot);
                    }
                  }}
                  className={`relative rounded-3xl p-3 flex flex-col items-center justify-center gap-1.5 border-2 transition-all ${
                    unlocked
                      ? selectedAccId
                        ? 'bg-[#FFFDF9] border-[#D97757] ring-2 ring-[#D97757]/40 shadow-sm hover:-translate-y-1 cursor-pointer'
                        : 'bg-[#FFFDF9]/92 border-[#DFD3C0] shadow-sm hover:-translate-y-1 cursor-pointer'
                      : 'bg-[#FAF5EC]/55 border-dashed border-[#D8CCBA] opacity-70 cursor-default'
                  } ${isBouncing ? 'scale-108 ring-4 ring-[#E6A93B]' : ''}`}
                >
                  {/* Equipped Accessory Badge on top of friend! */}
                  {unlocked && equippedAcc && (
                    <div
                      title={equippedAcc.name}
                      className="absolute -top-2.5 right-2 w-8 h-8 rounded-full bg-[#FFFDF9] border-2 border-[#E6A93B] shadow-xs flex items-center justify-center animate-pop z-10"
                    >
                      <AccessoryIcon icon={equippedAcc.icon} className="w-4 h-4" color={equippedAcc.color} />
                    </div>
                  )}

                  <div className="flex flex-col items-center">
                    <div
                      style={unlocked && !isBouncing ? { animationDelay: `${(unit.number % 5) * 0.35}s` } : undefined}
                      className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl overflow-hidden transition-transform ${
                        unlocked ? 'animate-float' : 'grayscale opacity-35'
                      }`}
                    >
                      <Illustration name={unit.mascot} className="w-full h-full" />
                    </div>
                    {unlocked && (
                      <div
                        aria-hidden="true"
                        className="w-12 h-1.5 rounded-full bg-[#3D322A]/12 blur-[1px] mt-1"
                      />
                    )}
                  </div>
                  <div className="text-center">
                    <p className="font-display font-bold text-[#3D322A] text-xs sm:text-sm leading-tight">
                      {unlocked ? unit.stickerName : `Unit ${unit.number}`}
                    </p>
                    <p className="text-[11px] font-semibold text-[#9A8B7C] flex items-center justify-center gap-1 mt-0.5">
                      {unlocked ? (
                        selectedAccId ? (
                          <span className="text-[#D97757]">Tap to wear</span>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3 text-[#6B9B7B]" /> Tap me
                          </>
                        )
                      ) : (
                        <>
                          <Lock className="w-3 h-3" /> Read Book {unit.number}
                        </>
                      )}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#8A7B6E]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#E6A93B]" />
            {unlockedStickers.length} of {UNITS.length} story friends &amp; gifts unlocked
          </span>
          <button
            onClick={onClose}
            className="wood-btn bg-[#D97757] text-[#FFFDF9] font-display font-bold px-5 py-2 rounded-2xl text-sm cursor-pointer"
          >
            Keep Reading
          </button>
        </div>
      </div>
    </div>
  );
};
