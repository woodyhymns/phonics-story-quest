import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  name: string;
  className?: string;
}

const BASE = import.meta.env.BASE_URL || '/';

// 100% cohesive hand-painted gouache & colored-pencil picture-book artwork (8 units, 48 pages!)
const STORYBOOK_ART: Record<string, string> = {
  // 8 Mascot & Cover Portraits
  cat: 'images/cover_cat.jpg',
  pig: 'images/cover_pig.jpg',
  dog: 'images/cover_dog.jpg',
  frog: 'images/cover_frog.jpg',
  fish: 'images/cover_fish.jpg',
  cake: 'images/cover_cake.jpg',
  bee: 'images/cover_bee.jpg',
  farm: 'images/cover_farm.jpg',
  rain: 'images/cover_rain.jpg',
  toad: 'images/cover_toad.jpg',
  kyoto: 'images/cover_kyoto.jpg',
  nile: 'images/cover_nile.jpg',
  space: 'images/cover_space.jpg',
  reef: 'images/cover_reef.jpg',
  venice: 'images/cover_venice.jpg',
  panda: 'images/cover_panda.jpg',
  polar: 'images/cover_polar.jpg',
  whale: 'images/cover_whale.jpg',
  paris: 'images/cover_paris.jpg',
  peru: 'images/cover_peru.jpg',

  // Unit 1-4 Word Cards
  sat: 'images/word_sat.jpg',
  mat: 'images/word_mat.jpg',
  fat: 'images/word_fat.jpg',
  hat: 'images/word_hat.jpg',
  rat: 'images/word_rat.jpg',
  nap: 'images/word_nap.jpg',
  sit: 'images/word_sit.jpg',
  pit: 'images/word_pit.jpg',
  big: 'images/word_big.jpg',
  dig: 'images/word_dig.jpg',
  win: 'images/word_win.jpg',
  sun: 'images/word_sun.jpg',
  fun: 'images/word_fun.jpg',
  run: 'images/word_run.jpg',
  log: 'images/word_log.jpg',
  hot: 'images/word_hot.jpg',
  swim: 'images/word_swim.jpg',
  spot: 'images/word_spot.jpg',
  stop: 'images/word_stop.jpg',
  plum: 'images/word_plum.jpg',
  clap: 'images/word_clap.jpg',

  // Unit 5-8 Word Cards (cohesive gouache artwork)
  ship: 'images/u5_p2.jpg',
  shop: 'images/u5_p1.jpg',
  chip: 'images/u5_p5.jpg',
  chat: 'images/u5_p4.jpg',
  moth: 'images/u5_p3.jpg',
  bake: 'images/u6_p3.jpg',
  lake: 'images/u6_p4.jpg',
  bike: 'images/u6_p1.jpg',
  kite: 'images/u6_p2.jpg',
  line: 'images/word_line.jpg',
  tree: 'images/u7_p1.jpg',
  seed: 'images/u7_p2.jpg',
  moon: 'images/u7_p5.jpg',
  boot: 'images/u7_p3.jpg',
  zoo: 'images/u7_p4.jpg',
  car: 'images/u8_p1.jpg',
  star: 'images/u8_p5.jpg',
  barn: 'images/u8_p2.jpg',
  corn: 'images/u8_p3.jpg',
  fork: 'images/u8_p4.jpg',

  // Unit 9-10 Non-Fiction Word Cards (100% distinct per word)
  rain_drop: 'images/u9_p2.jpg',
  trail: 'images/u9_p1.jpg',
  snail: 'images/u9_p3.jpg',
  rain_play: 'images/u9_p4.jpg',
  rain_day: 'images/u9_p5.jpg',
  rain_gray: 'images/u9_p6.jpg',
  toad_hide: 'images/u10_p2.jpg',
  boat: 'images/u10_p1.jpg',
  road: 'images/u10_p3.jpg',
  coat: 'images/u10_p4.jpg',
  snow: 'images/u10_p5.jpg',
  grow: 'images/u10_p6.jpg',

  // Unit 11-12 World Geography & Culture Word Cards (100% distinct per word)
  kyoto_soil: 'images/u11_p1.jpg',
  kyoto_koi: 'images/u11_p2.jpg',
  kyoto_boy: 'images/u11_p3.jpg',
  kyoto_coin: 'images/u11_p4.jpg',
  kyoto_joy: 'images/u11_p5.jpg',
  kyoto_toy: 'images/u11_p6.jpg',
  nile_sky: 'images/u12_p1.jpg',
  nile_high: 'images/u12_p2.jpg',
  nile_fly: 'images/u12_p3.jpg',
  nile_bright: 'images/u12_p4.jpg',
  nile_light: 'images/u12_p5.jpg',
  nile_night: 'images/u12_p6.jpg',

  // Unit 13-16 Science & World Culture Word Cards (100% distinct per word)
  space_town: 'images/u13_p1.jpg',
  space_loud: 'images/u13_p2.jpg',
  space_cloud: 'images/u13_p3.jpg',
  space_round: 'images/u13_p4.jpg',
  space_out: 'images/u13_p5.jpg',
  space_down: 'images/u13_p6.jpg',
  reef_surf: 'images/u14_p1.jpg',
  reef_bird: 'images/u14_p2.jpg',
  reef_fern: 'images/u14_p3.jpg',
  reef_swirl: 'images/u14_p4.jpg',
  reef_turn: 'images/u14_p5.jpg',
  reef_curl: 'images/u14_p6.jpg',
  venice_sea: 'images/u15_p1.jpg',
  venice_seat: 'images/u15_p2.jpg',
  venice_clean: 'images/u15_p3.jpg',
  venice_heat: 'images/u15_p4.jpg',
  venice_feast: 'images/u15_p5.jpg',
  venice_gleam: 'images/u15_p6.jpg',
  panda_long: 'images/u16_p1.jpg',
  panda_rock: 'images/u16_p2.jpg',
  panda_wing: 'images/u16_p3.jpg',
  panda_back: 'images/u16_p4.jpg',
  panda_ring: 'images/u16_p5.jpg',
  panda_song: 'images/u16_p6.jpg',

  // Unit 17-20 Curious Explorers Word Cards (100% distinct per word)
  polar_paw: 'images/u17_p1.jpg',
  polar_claw: 'images/u17_p2.jpg',
  polar_dawn: 'images/u17_p3.jpg',
  polar_thaw: 'images/u17_p4.jpg',
  polar_crawl: 'images/u17_p5.jpg',
  polar_yawn: 'images/u17_p6.jpg',
  whale_blue: 'images/u18_p1.jpg',
  whale_clue: 'images/u18_p2.jpg',
  whale_new: 'images/u18_p3.jpg',
  whale_grew: 'images/u18_p4.jpg',
  whale_flew: 'images/u18_p5.jpg',
  whale_true: 'images/u18_p6.jpg',
  paris_city: 'images/u19_p1.jpg',
  paris_race: 'images/u19_p2.jpg',
  paris_nice: 'images/u19_p3.jpg',
  paris_page: 'images/u19_p4.jpg',
  paris_stage: 'images/u19_p5.jpg',
  paris_huge: 'images/u19_p6.jpg',
  peru_knot: 'images/u20_p1.jpg',
  peru_knit: 'images/u20_p2.jpg',
  peru_know: 'images/u20_p3.jpg',
  peru_knee: 'images/u20_p4.jpg',
  peru_wrap: 'images/u20_p5.jpg',
  peru_wrist: 'images/u20_p6.jpg',

  // 48 Full Storybook Scenes (8 Units x 6 Pages)
  u1_p1: 'images/u1_p1.jpg',
  u1_p2: 'images/u1_p2.jpg',
  u1_p3: 'images/u1_p3.jpg',
  u1_p4: 'images/u1_p4.jpg',
  u1_p5: 'images/u1_p5.jpg',
  u1_p6: 'images/u1_p6.jpg',
  u2_p1: 'images/u2_p1.jpg',
  u2_p2: 'images/u2_p2.jpg',
  u2_p3: 'images/u2_p3.jpg',
  u2_p4: 'images/u2_p4.jpg',
  u2_p5: 'images/u2_p5.jpg',
  u2_p6: 'images/u2_p6.jpg',
  u3_p1: 'images/u3_p1.jpg',
  u3_p2: 'images/u3_p2.jpg',
  u3_p3: 'images/u3_p3.jpg',
  u3_p4: 'images/u3_p4.jpg',
  u3_p5: 'images/u3_p5.jpg',
  u3_p6: 'images/u3_p6.jpg',
  u4_p1: 'images/u4_p1.jpg',
  u4_p2: 'images/u4_p2.jpg',
  u4_p3: 'images/u4_p3.jpg',
  u4_p4: 'images/u4_p4.jpg',
  u4_p5: 'images/u4_p5.jpg',
  u4_p6: 'images/u4_p6.jpg',
  u5_p1: 'images/u5_p1.jpg',
  u5_p2: 'images/u5_p2.jpg',
  u5_p3: 'images/u5_p3.jpg',
  u5_p4: 'images/u5_p4.jpg',
  u5_p5: 'images/u5_p5.jpg',
  u5_p6: 'images/u5_p6.jpg',
  u6_p1: 'images/u6_p1.jpg',
  u6_p2: 'images/u6_p2.jpg',
  u6_p3: 'images/u6_p3.jpg',
  u6_p4: 'images/u6_p4.jpg',
  u6_p5: 'images/u6_p5.jpg',
  u6_p6: 'images/u6_p6.jpg',
  u7_p1: 'images/u7_p1.jpg',
  u7_p2: 'images/u7_p2.jpg',
  u7_p3: 'images/u7_p3.jpg',
  u7_p4: 'images/u7_p4.jpg',
  u7_p5: 'images/u7_p5.jpg',
  u7_p6: 'images/u7_p6.jpg',
  u8_p1: 'images/u8_p1.jpg',
  u8_p2: 'images/u8_p2.jpg',
  u8_p3: 'images/u8_p3.jpg',
  u8_p4: 'images/u8_p4.jpg',
  u8_p5: 'images/u8_p5.jpg',
  u8_p6: 'images/u8_p6.jpg',
  u9_p1: 'images/u9_p1.jpg',
  u9_p2: 'images/u9_p2.jpg',
  u9_p3: 'images/u9_p3.jpg',
  u9_p4: 'images/u9_p4.jpg',
  u9_p5: 'images/u9_p5.jpg',
  u9_p6: 'images/u9_p6.jpg',
  u10_p1: 'images/u10_p1.jpg',
  u10_p2: 'images/u10_p2.jpg',
  u10_p3: 'images/u10_p3.jpg',
  u10_p4: 'images/u10_p4.jpg',
  u10_p5: 'images/u10_p5.jpg',
  u10_p6: 'images/u10_p6.jpg',
  u11_p1: 'images/u11_p1.jpg',
  u11_p2: 'images/u11_p2.jpg',
  u11_p3: 'images/u11_p3.jpg',
  u11_p4: 'images/u11_p4.jpg',
  u11_p5: 'images/u11_p5.jpg',
  u11_p6: 'images/u11_p6.jpg',
  u12_p1: 'images/u12_p1.jpg',
  u12_p2: 'images/u12_p2.jpg',
  u12_p3: 'images/u12_p3.jpg',
  u12_p4: 'images/u12_p4.jpg',
  u12_p5: 'images/u12_p5.jpg',
  u12_p6: 'images/u12_p6.jpg',
  u13_p1: 'images/u13_p1.jpg',
  u13_p2: 'images/u13_p2.jpg',
  u13_p3: 'images/u13_p3.jpg',
  u13_p4: 'images/u13_p4.jpg',
  u13_p5: 'images/u13_p5.jpg',
  u13_p6: 'images/u13_p6.jpg',
  u14_p1: 'images/u14_p1.jpg',
  u14_p2: 'images/u14_p2.jpg',
  u14_p3: 'images/u14_p3.jpg',
  u14_p4: 'images/u14_p4.jpg',
  u14_p5: 'images/u14_p5.jpg',
  u14_p6: 'images/u14_p6.jpg',
  u15_p1: 'images/u15_p1.jpg',
  u15_p2: 'images/u15_p2.jpg',
  u15_p3: 'images/u15_p3.jpg',
  u15_p4: 'images/u15_p4.jpg',
  u15_p5: 'images/u15_p5.jpg',
  u15_p6: 'images/u15_p6.jpg',
  u16_p1: 'images/u16_p1.jpg',
  u16_p2: 'images/u16_p2.jpg',
  u16_p3: 'images/u16_p3.jpg',
  u16_p4: 'images/u16_p4.jpg',
  u16_p5: 'images/u16_p5.jpg',
  u16_p6: 'images/u16_p6.jpg',
  u17_p1: 'images/u17_p1.jpg',
  u17_p2: 'images/u17_p2.jpg',
  u17_p3: 'images/u17_p3.jpg',
  u17_p4: 'images/u17_p4.jpg',
  u17_p5: 'images/u17_p5.jpg',
  u17_p6: 'images/u17_p6.jpg',
  u18_p1: 'images/u18_p1.jpg',
  u18_p2: 'images/u18_p2.jpg',
  u18_p3: 'images/u18_p3.jpg',
  u18_p4: 'images/u18_p4.jpg',
  u18_p5: 'images/u18_p5.jpg',
  u18_p6: 'images/u18_p6.jpg',
  u19_p1: 'images/u19_p1.jpg',
  u19_p2: 'images/u19_p2.jpg',
  u19_p3: 'images/u19_p3.jpg',
  u19_p4: 'images/u19_p4.jpg',
  u19_p5: 'images/u19_p5.jpg',
  u19_p6: 'images/u19_p6.jpg',
  u20_p1: 'images/u20_p1.jpg',
  u20_p2: 'images/u20_p2.jpg',
  u20_p3: 'images/u20_p3.jpg',
  u20_p4: 'images/u20_p4.jpg',
  u20_p5: 'images/u20_p5.jpg',
  u20_p6: 'images/u20_p6.jpg',
};

const preloadedUrls = new Set<string>();

export function getIllustrationUrl(name: string): string {
  const rel = STORYBOOK_ART[name] ?? 'images/cover_cat.jpg';
  return `${BASE}${rel}`;
}

/**
 * Quietly preloads a unit's illustrations in the background (e.g. while the child plays
 * Stage 1 Sound Bubbles) so Stage 2 Blend, Stage 3 Spell, and Stage 4 Book appear instantly.
 */
export function preloadIllustrations(names: string[]): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const name of names) {
    const url = getIllustrationUrl(name);
    if (preloadedUrls.has(url)) continue;
    preloadedUrls.add(url);
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

const MAX_AUTO_RETRIES = 2;

export const Illustration: React.FC<Props> = ({ name, className = 'w-28 h-28' }) => {
  const baseUrl = getIllustrationUrl(name);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const retryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    setAttempt(0);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setStatus('loaded');
    } else {
      setStatus('loading');
    }
    return () => {
      if (retryTimerRef.current !== null) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [baseUrl]);

  const src = attempt === 0 ? baseUrl : `${baseUrl}?r=${attempt}`;

  const handleError = () => {
    if (attempt < MAX_AUTO_RETRIES) {
      const delay = attempt === 0 ? 800 : 2000;
      retryTimerRef.current = window.setTimeout(() => {
        retryTimerRef.current = null;
        setAttempt((a) => a + 1);
      }, delay);
    } else {
      setStatus('error');
    }
  };

  return (
    <div className={`${className} relative overflow-hidden rounded-2xl bg-[#F3ECE0]`}>
      {status === 'loading' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#F7F1E5] via-[#EFE5D4] to-[#F7F1E5] animate-pulse"
        />
      )}
      {status === 'error' ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setStatus('loading');
            setAttempt((a) => a + 1);
          }}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-[#8A7B6E] hover:text-[#3D322A] p-2 cursor-pointer"
          aria-label={`Reload ${name} picture`}
        >
          <RefreshCw className="w-5 h-5" />
          <span className="font-display font-bold text-[11px] leading-tight">Tap to reload</span>
        </button>
      ) : (
        <img
          ref={imgRef}
          src={src}
          alt={name}
          decoding="async"
          draggable={false}
          onLoad={() => setStatus('loaded')}
          onError={handleError}
          className={`w-full h-full object-cover rounded-2xl transition-opacity duration-200 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};
