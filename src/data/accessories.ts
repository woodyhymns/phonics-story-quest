export interface MeadowAccessory {
  id: string;
  unitId: string;
  name: string;
  color: string;
  icon: 'crown' | 'glasses' | 'flower' | 'bow' | 'hat' | 'star' | 'wand' | 'heart' | 'umbrella' | 'compass';
}

export const MEADOW_ACCESSORIES: MeadowAccessory[] = [
  { id: 'acc-crown', unitId: 'unit-1', name: 'Gold Crown', color: '#E6A93B', icon: 'crown' },
  { id: 'acc-glasses', unitId: 'unit-2', name: 'Cool Shades', color: '#6395B8', icon: 'glasses' },
  { id: 'acc-flower', unitId: 'unit-3', name: 'Sunny Flower', color: '#D97757', icon: 'flower' },
  { id: 'acc-bow', unitId: 'unit-4', name: 'Berry Bow', color: '#D87A88', icon: 'bow' },
  { id: 'acc-hat', unitId: 'unit-5', name: 'Captain Hat', color: '#446D8A', icon: 'hat' },
  { id: 'acc-wand', unitId: 'unit-6', name: 'Magic Wand', color: '#9B82B8', icon: 'wand' },
  { id: 'acc-star', unitId: 'unit-7', name: 'Sparkle Star', color: '#E6A93B', icon: 'star' },
  { id: 'acc-heart', unitId: 'unit-8', name: 'Farm Ribbon', color: '#6B9B7B', icon: 'heart' },
  { id: 'acc-umbrella', unitId: 'unit-9', name: 'Rain Umbrella', color: '#5A92B5', icon: 'umbrella' },
  { id: 'acc-compass', unitId: 'unit-10', name: 'Explorer Badge', color: '#7A6855', icon: 'compass' },
  { id: 'acc-lantern', unitId: 'unit-11', name: 'Kyoto Blossom', color: '#D87A88', icon: 'flower' },
  { id: 'acc-nile-star', unitId: 'unit-12', name: 'Nile Stargazer', color: '#E6A93B', icon: 'star' },
  { id: 'acc-space-helm', unitId: 'unit-13', name: 'Space Explorer', color: '#6395B8', icon: 'compass' },
  { id: 'acc-reef-crown', unitId: 'unit-14', name: 'Coral Crown', color: '#4C9B8A', icon: 'crown' },
  { id: 'acc-venice-hat', unitId: 'unit-15', name: 'Venice Ribbon', color: '#D97757', icon: 'hat' },
  { id: 'acc-panda-charm', unitId: 'unit-16', name: 'Bamboo Charm', color: '#6B9B7B', icon: 'heart' },
  { id: 'acc-arctic-star', unitId: 'unit-17', name: 'Arctic Snowflake', color: '#6395B8', icon: 'star' },
  { id: 'acc-whale-compass', unitId: 'unit-18', name: 'Ocean Compass', color: '#446D8A', icon: 'compass' },
  { id: 'acc-paris-beret', unitId: 'unit-19', name: 'Paris Beret', color: '#C96B84', icon: 'hat' },
  { id: 'acc-andes-ribbon', unitId: 'unit-20', name: 'Andes Rainbow', color: '#D97757', icon: 'bow' },
];
