import React, { useState } from 'react';
import { X, Plus, Check, Star, Award, Pencil, Trash2, Users, Flame } from 'lucide-react';
import {
  ReaderProfile,
  AVATAR_CHOICES,
  getProfileSummaryStats,
} from '../data/profiles';
import { UNITS } from '../data/units';
import { Illustration } from './Illustrations';
import { playPopSfx, playSuccessSfx } from '../utils/audio';

interface Props {
  profiles: ReaderProfile[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: (name: string, avatar: string) => void;
  onUpdate: (id: string, name: string, avatar: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const ProfileModal: React.FC<Props> = ({
  profiles,
  activeId,
  onSelect,
  onCreate,
  onUpdate,
  onDelete,
  onClose,
}) => {
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('cat');

  const startCreate = () => {
    playPopSfx();
    setMode('create');
    setEditingId(null);
    setNameInput('');
    setAvatarInput(AVATAR_CHOICES[profiles.length % AVATAR_CHOICES.length].key);
  };

  const startEdit = (profile: ReaderProfile) => {
    playPopSfx();
    setMode('edit');
    setEditingId(profile.id);
    setNameInput(profile.name === 'Reader' ? '' : profile.name);
    setAvatarInput(profile.avatar);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 18) || 'Reader';
    playSuccessSfx();
    if (mode === 'create') {
      onCreate(cleaned, avatarInput);
    } else if (mode === 'edit' && editingId) {
      onUpdate(editingId, cleaned, avatarInput);
    }
    setMode('list');
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="storybook-card rounded-[2.25rem] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 animate-pop space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 text-[#D97757]" />
            <div>
              <h3 className="text-xl sm:text-2xl font-display font-bold text-[#3D322A]">
                {mode === 'create'
                  ? 'Add a New Reader'
                  : mode === 'edit'
                  ? 'Edit Reader Profile'
                  : 'Who Is Reading Today?'}
              </h3>
              <p className="text-xs font-semibold text-[#8A7B6E]">
                Each reader keeps their own stars, meadow stickers &amp; gift accessories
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

        {mode === 'list' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {profiles.map((p) => {
                const isActive = p.id === activeId;
                const stats = getProfileSummaryStats(p.id);
                return (
                  <div
                    key={p.id}
                    className={`relative rounded-3xl border-2 p-3.5 flex items-center justify-between gap-3 transition-all ${
                      isActive
                        ? 'bg-[#FFFDF9] border-[#D97757] ring-2 ring-[#D97757]/25 shadow-xs'
                        : 'bg-[#FAF5EC] border-[#EAE0D0] hover:border-[#D97757]/50'
                    }`}
                  >
                    <button
                      onClick={() => {
                        playPopSfx();
                        onSelect(p.id);
                        onClose();
                      }}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#EAE0D0] bg-[#FAF5EC] shrink-0">
                        <Illustration name={p.avatar} className="w-full h-full" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display font-bold text-lg text-[#3D322A] truncate">
                            {p.name}
                          </span>
                          {isActive && (
                            <span className="bg-[#6B9B7B] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-bold text-[#8A7B6E]">
                          <span className="inline-flex items-center gap-1 text-[#8A611C]">
                            <Star className="w-3.5 h-3.5 text-[#E6A93B] fill-[#E6A93B]" />
                            {stats.stars}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#B85A69]">
                            <Award className="w-3.5 h-3.5 text-[#D87A88]" />
                            {stats.stickers}/{UNITS.length}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                              stats.streakDays > 0
                                ? 'bg-[#FDF0E6] text-[#C45E3E]'
                                : 'bg-[#F3ECE0] text-[#9A8B7C]'
                            }`}
                            title={
                              stats.streakDays > 0
                                ? `${stats.streakDays}-day reading streak`
                                : 'Start a reading streak today'
                            }
                          >
                            <Flame
                              className={`w-3.5 h-3.5 ${
                                stats.streakDays > 0
                                  ? 'text-[#D97757] fill-[#E6A93B]'
                                  : 'text-[#B5A798]'
                              }`}
                            />
                            {stats.streakDays}d
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-2 rounded-xl hover:bg-[#F3ECE0] text-[#8A7B6E] hover:text-[#3D322A] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {profiles.length > 1 && (
                        <button
                          onClick={() => onDelete(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="p-2 rounded-xl hover:bg-[#FBF0F2] text-[#9A8B7C] hover:text-[#D87A88] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={startCreate}
                className="wood-btn bg-[#6B9B7B] text-[#FFFDF9] font-display font-bold px-5 py-2.5 rounded-2xl text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Reader
              </button>
              <button
                onClick={onClose}
                className="wood-btn bg-[#F3ECE0] text-[#5C4E43] font-display font-bold px-5 py-2.5 rounded-2xl text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reader-name-input"
                className="block text-sm font-display font-bold text-[#3D322A]"
              >
                Reader Name
              </label>
              <input
                id="reader-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Type a name (e.g. Emma, Mia, Leo)..."
                maxLength={18}
                autoFocus
                className="w-full rounded-2xl bg-[#FAF5EC] border-2 border-[#EAE0D0] focus:border-[#D97757] focus:outline-none px-4 py-2.5 text-base font-display font-bold text-[#3D322A] select-text"
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-display font-bold text-[#3D322A]">
                Pick a Story Friend Avatar
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {AVATAR_CHOICES.map((av) => {
                  const selected = avatarInput === av.key;
                  return (
                    <button
                      key={av.key}
                      type="button"
                      onClick={() => {
                        playPopSfx();
                        setAvatarInput(av.key);
                      }}
                      className={`rounded-2xl p-2 border-2 flex flex-col items-center gap-1 cursor-pointer transition-all ${
                        selected
                          ? 'bg-[#FFFDF9] border-[#D97757] ring-2 ring-[#D97757]/30 scale-103'
                          : 'bg-[#FAF5EC] border-[#EAE0D0] hover:border-[#D97757]/50'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden">
                        <Illustration name={av.key} className="w-full h-full" />
                      </div>
                      <span className="text-[11px] font-display font-bold text-[#5C4E43] truncate w-full text-center">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="px-4 py-2 rounded-2xl bg-[#F3ECE0] text-[#6E6054] font-display font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="wood-btn bg-[#D97757] text-[#FFFDF9] font-display font-bold px-6 py-2 rounded-2xl text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Save Reader
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
