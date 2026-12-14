import React, { useState } from 'react';
import {
  X,
  MessageSquareHeart,
  Star,
  Send,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { PhonicsUnit } from '../data/units';

interface Props {
  unit: PhonicsUnit | null;
  stageName: string | null;
  onClose: () => void;
}

type Category = 'Story Idea' | 'Pronunciation' | 'Difficulty' | 'Bug';

interface SavedFeedback {
  id: string;
  category: Category;
  rating: number;
  message: string;
  context: string;
  createdAt: string;
}

const STORAGE_KEY = 'phonics_feedback_history_v1';
const REPO_ISSUES_URL = 'https://github.com/woodyhymns/phonics-story-quest/issues/new';

const CATEGORIES: Category[] = ['Story Idea', 'Pronunciation', 'Difficulty', 'Bug'];

function loadHistory(): SavedFeedback[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [];
}

export const FeedbackModal: React.FC<Props> = ({ unit, stageName, onClose }) => {
  const [category, setCategory] = useState<Category>('Story Idea');
  const [rating, setRating] = useState<number>(5);
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<SavedFeedback[]>(loadHistory);

  const contextLabel = unit
    ? `Unit ${unit.number}: ${unit.title}${stageName ? ` (${stageName})` : ''}`
    : 'Home Bookshelf';

  const buildFormattedBody = () => {
    return [
      `Category: ${category}`,
      `Rating: ${rating}/5`,
      `Screen: ${contextLabel}`,
      '',
      'Feedback:',
      message.trim(),
    ].join('\n');
  };

  const buildGitHubUrl = () => {
    const title = `[${category}] ${message.trim().slice(0, 60)}`;
    const params = new URLSearchParams({
      title,
      body: buildFormattedBody(),
    });
    return `${REPO_ISSUES_URL}?${params.toString()}`;
  };

  const saveLocally = () => {
    const entry: SavedFeedback = {
      id: `${Date.now()}`,
      category,
      rating,
      message: message.trim(),
      context: contextLabel,
      createdAt: new Date().toLocaleDateString('en-US'),
    };
    const next = [entry, ...history].slice(0, 10);
    setHistory(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSubmitGitHub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    saveLocally();
    setSubmitted(true);
    window.open(buildGitHubUrl(), '_blank', 'noopener,noreferrer');
  };

  const handleCopy = async () => {
    if (!message.trim()) return;
    saveLocally();
    try {
      await navigator.clipboard.writeText(buildFormattedBody());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#3D322A]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="storybook-card rounded-[2rem] max-w-lg w-full p-6 animate-pop max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-[#D97757]">
            <MessageSquareHeart className="w-6 h-6" />
            <h3 className="text-xl font-display font-bold text-[#3D322A]">
              Share Feedback
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#F3ECE0] text-[#8A7B6E] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs font-semibold text-[#8A7B6E] mb-4">
          Current spot: <span className="text-[#5C4E43] font-bold">{contextLabel}</span>
        </p>

        {submitted ? (
          <div className="bg-[#F2F8F4] border border-[#CFE3D6] rounded-3xl p-6 text-center space-y-3 animate-pop">
            <div className="w-12 h-12 rounded-full bg-[#6B9B7B] text-white flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <h4 className="font-display font-bold text-xl text-[#3D322A]">
              Thank you for your note!
            </h4>
            <p className="text-sm font-semibold text-[#6E6054]">
              Your feedback was saved and opened in GitHub so we can use it to make the stories even better.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="wood-btn px-5 py-2 rounded-2xl bg-[#F3ECE0] text-[#5C4E43] font-display font-bold text-sm cursor-pointer"
              >
                Write Another
              </button>
              <button
                onClick={onClose}
                className="wood-btn px-6 py-2 rounded-2xl bg-[#D97757] text-[#FFFDF9] font-display font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitGitHub} className="space-y-4">
            {/* Category Pills */}
            <div>
              <label className="block text-xs font-display font-bold text-[#6E6054] mb-2">
                Topic
              </label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-2xl font-display font-bold text-xs border-2 transition-all cursor-pointer ${
                      category === cat
                        ? 'bg-[#D97757] text-[#FFFDF9] border-[#C66546]'
                        : 'bg-[#FAF5EC] text-[#6E6054] border-[#EAE0D0] hover:border-[#D97757]/50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Star Rating */}
            <div>
              <label className="block text-xs font-display font-bold text-[#6E6054] mb-1.5">
                How is it feeling?
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`Rate ${n} stars`}
                    className="p-1 cursor-pointer transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        n <= rating
                          ? 'text-[#E6A93B] fill-[#E6A93B]'
                          : 'text-[#DFD3C0] fill-[#DFD3C0]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input */}
            <div>
              <label
                htmlFor="feedback-message"
                className="block text-xs font-display font-bold text-[#6E6054] mb-1.5"
              >
                Your suggestion or idea
              </label>
              <textarea
                id="feedback-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="e.g. A unicorn story, slower blending speed, or a word that sounded off..."
                className="w-full rounded-2xl bg-[#FAF5EC] border-2 border-[#EAE0D0] focus:border-[#D97757] focus:outline-none p-3.5 text-sm font-semibold text-[#3D322A] placeholder:text-[#B0A293] resize-none select-text"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!message.trim()}
                className="wood-btn px-4 py-2.5 rounded-2xl bg-[#F3ECE0] hover:bg-[#EAE0D0] text-[#5C4E43] font-display font-bold text-sm flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-[#6B9B7B]" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Note'}
              </button>

              <button
                type="submit"
                disabled={!message.trim()}
                className="wood-btn px-5 py-2.5 rounded-2xl bg-[#D97757] text-[#FFFDF9] font-display font-bold text-sm flex items-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send via GitHub
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>
          </form>
        )}

        {/* Local Feedback History */}
        {history.length > 0 && (
          <div className="mt-5 pt-4 border-t border-[#EAE0D0]">
            <p className="text-xs font-display font-bold text-[#8A7B6E] mb-2">
              Recent Notes Saved on This Device ({history.length})
            </p>
            <div className="space-y-2 max-h-28 overflow-y-auto pr-1">
              {history.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FAF5EC] rounded-xl px-3 py-2 border border-[#EAE0D0] text-xs"
                >
                  <div className="flex items-center justify-between text-[#8A7B6E] font-bold mb-0.5">
                    <span>{item.category} · {item.rating}/5</span>
                    <span>{item.createdAt}</span>
                  </div>
                  <p className="text-[#3D322A] font-semibold truncate">{item.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
