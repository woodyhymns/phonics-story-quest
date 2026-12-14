import React from 'react';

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
};

export const Illustration: React.FC<Props> = ({ name, className = 'w-28 h-28' }) => {
  const rel = STORYBOOK_ART[name] ?? 'images/cover_cat.jpg';
  return (
    <img
      src={`${BASE}${rel}`}
      alt={name}
      draggable={false}
      className={`${className} object-cover rounded-2xl`}
    />
  );
};
