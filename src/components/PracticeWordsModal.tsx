import React from 'react';
import { X, Volume2, Sparkles, Check, BookMarked } from 'lucide-react';
import { playWord, playPopSfx } from '../utils/audio';

interface Props {
  words: string[];
  onRemoveWord: (word: string) => void;
  onClose: () => void;
}

export const PracticeWordsModal: React.FC<Props> = ({ words, onRemoveWord, onClose }) => {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-xl w-full p-6 animate-pop max-h-[85vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5 text-[#6395B8]">
            <BookMarked className="w-6 h-6" />
            <div>
              <h3 className="text-xl font-display font-bold text-[#3D322A]">
                My Practice Words
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Words you tapped while reading stories appear here for easy review
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {words.length === 0 ? (
          <div className="bg-[#FAF5EC] rounded-3xl border-2 border-dashed border-[#DFD3C0] p-8 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-[#E6A93B] mx-auto" />
            <p className="font-display font-bold text-lg text-[#3D322A]">
              No practice words yet!
            </p>
            <p className="text-sm font-semibold text-[#8A7B6E]">
              Tap any tricky word inside a storybook and it will be saved right here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {words.map((word) => (
              <div
                key={word}
                className="bg-[#FAF5EC] border-2 border-[#EAE0D0] rounded-2xl p-3 flex flex-col items-center gap-2"
              >
                <button
                  onClick={() => {
                    playPopSfx();
                    playWord(word);
                  }}
                  className="w-full py-1.5 flex items-center justify-center gap-1.5 font-literacy font-bold text-2xl text-[#3D322A] hover:text-[#D97757] cursor-pointer"
                >
                  <span>{word}</span>
                  <Volume2 className="w-4 h-4 text-[#6395B8]" />
                </button>
                <button
                  onClick={() => onRemoveWord(word)}
                  className="text-xs font-display font-bold text-[#6B9B7B] hover:text-[#4C7A5C] bg-[#E8F3EC] px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> I know it!
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
