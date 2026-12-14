import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  MessageSquareHeart,
  Star,
  Send,
  Copy,
  Check,
  ExternalLink,
  Mic,
  Square,
} from 'lucide-react';
import { PhonicsUnit } from '../data/units';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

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
  const [isListening, setIsListening] = useState(false);
  const [speechLang, setSpeechLang] = useState<'en-US' | 'zh-CN'>('en-US');
  const [interimText, setInterimText] = useState('');
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      setInterimText('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    try {
      const rec = new Ctor();
      rec.lang = speechLang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const t = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalChunk += t;
          } else {
            interimChunk += t;
          }
        }
        if (finalChunk.trim()) {
          setMessage((prev) => (prev ? `${prev} ${finalChunk.trim()}` : finalChunk.trim()));
        }
        setInterimText(interimChunk);
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimText('');
      };
      rec.onerror = () => {
        setIsListening(false);
        setInterimText('');
      };

      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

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
    if (gateAnswer.trim() !== '9') {
      setGateError(true);
      return;
    }
    setGateError(false);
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

            {/* Message Input + Voice-to-Text */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="feedback-message"
                  className="block text-xs font-display font-bold text-[#6E6054]"
                >
                  Your suggestion or idea
                </label>

                {speechSupported && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSpeechLang((l) => (l === 'en-US' ? 'zh-CN' : 'en-US'))}
                      disabled={isListening}
                      className="px-2.5 py-1 rounded-xl bg-[#F3ECE0] text-[#6E6054] font-display font-bold text-[11px] border border-[#EAE0D0] disabled:opacity-50 cursor-pointer"
                      title="Switch voice language"
                    >
                      {speechLang === 'en-US' ? 'EN' : 'ZH'}
                    </button>
                    <button
                      type="button"
                      onClick={handleToggleSpeech}
                      className={`px-3 py-1 rounded-xl font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all ${
                        isListening
                          ? 'bg-[#D85A6A] text-white animate-pulse'
                          : 'bg-[#EBF3F8] hover:bg-[#DCEAF4] text-[#446D8A]'
                      }`}
                    >
                      {isListening ? (
                        <>
                          <Square className="w-3 h-3 fill-white" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          Speak
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <textarea
                id="feedback-message"
                rows={3}
                value={interimText ? (message ? `${message} ${interimText}` : interimText) : message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isListening
                    ? 'Listening... speak your idea!'
                    : 'Tap Speak or type an idea (e.g. a unicorn story!)'
                }
                className="w-full rounded-2xl bg-[#FAF5EC] border-2 border-[#EAE0D0] focus:border-[#D97757] focus:outline-none p-3.5 text-sm font-semibold text-[#3D322A] placeholder:text-[#B0A293] resize-none select-text"
              />
            </div>

            {/* Lightweight Grown-up Gate before posting to public GitHub */}
            <div className="bg-[#FAF5EC] border border-[#EAE0D0] rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
              <label
                htmlFor="parent-gate"
                className="text-xs font-display font-bold text-[#6E6054]"
              >
                Grown-up check (for public GitHub): 4 + 5 =
              </label>
              <input
                id="parent-gate"
                type="text"
                inputMode="numeric"
                value={gateAnswer}
                onChange={(e) => {
                  setGateAnswer(e.target.value);
                  setGateError(false);
                }}
                placeholder="?"
                className={`w-16 text-center rounded-xl bg-[#FFFDF9] border-2 px-2 py-1 text-sm font-display font-bold text-[#3D322A] focus:outline-none select-text ${
                  gateError ? 'border-[#D85A6A] animate-shake' : 'border-[#EAE0D0] focus:border-[#D97757]'
                }`}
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
