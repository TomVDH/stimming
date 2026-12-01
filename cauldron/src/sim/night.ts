import { KIND } from '../things/kinds.ts';

// Soup of the Night: each night the date picks one recipe of three ingredients and a heat.
// The soup takes when all three are in the pot together, cooked through,
// with the heat in the recipe's band for three seconds. Once a night.

export type Heat = 'low' | 'medium' | 'high';
export type Recipe = { name: string; kinds: [string, string, string]; heat: Heat; color: [number, number, number]; hint: string };

// The heat bands on the Heat slider, 0 to 1.
const BAND: Record<Heat, [number, number]> = { low: [0, 0.35], medium: [0.35, 0.7], high: [0.7, 1.01] };
// A cooked piece counts as its whole.
const WHOLE: Record<string, string> = { coin: 'carrot', ring: 'onion', bones: 'fish', cube: 'beet', chunk: 'tomato', slice: 'mushroom', pcube: 'potato', lring: 'leek', clove: 'garlic' };


// Colours are OKLCH.
export const RECIPES: Recipe[] = [
  { name: "Witch's Broth", kinds: ['bat', 'wolf', 'stone'], heat: 'low', color: [0.42, 0.12, 150], hint: 'Something that flies, something that blooms, something that shines.' },
  { name: 'Harvest Pot', kinds: ['carrot', 'potato', 'leek'], heat: 'medium', color: [0.62, 0.13, 70], hint: 'Three that grew in the ground, all the way soft.' },
  { name: 'Red Sky Soup', kinds: ['tomato', 'chilli', 'beet'], heat: 'high', color: [0.48, 0.18, 22], hint: 'Everything red, and a fire to match.' },
  { name: 'Forest Floor', kinds: ['mushroom', 'bay', 'toad'], heat: 'low', color: [0.4, 0.06, 80], hint: 'Two from under the trees, one you should not eat.' },
  { name: 'Fisherman’s Supper', kinds: ['fish', 'shrimp', 'onion'], heat: 'medium', color: [0.7, 0.07, 75], hint: 'Two from the sea, one that makes you cry.' },
  { name: 'Moonlit Stock', kinds: ['moon', 'egg', 'garlic'], heat: 'low', color: [0.82, 0.03, 95], hint: 'Pale things only, on a gentle flame.' },
  { name: 'Storm in a Pot', kinds: ['cloud', 'jar', 'magnet'], heat: 'medium', color: [0.45, 0.06, 250], hint: 'Rain, lightning, and something that pulls.' },
  { name: 'Graveyard Gumbo', kinds: ['bone', 'eye', 'mandrake'], heat: 'low', color: [0.38, 0.08, 40], hint: 'What the old cellar keeps. Do not boil it.' },
  { name: 'Garden Party', kinds: ['pea', 'leek', 'seed'], heat: 'medium', color: [0.66, 0.15, 135], hint: 'Green, greener, and one that is still growing.' },
  { name: 'Lazy Sunday', kinds: ['noodles', 'egg', 'onion'], heat: 'medium', color: [0.8, 0.1, 85], hint: 'Strands, a yolk, and rings. Nothing fancy.' },
  { name: 'Alchemist’s Gold', kinds: ['sun', 'quick', 'star'], heat: 'high', color: [0.82, 0.16, 85], hint: 'A bright one, a silver one, a falling one.' },
  { name: 'Frog and Candle', kinds: ['frog', 'candle', 'newt'], heat: 'low', color: [0.55, 0.12, 140], hint: 'Two that crawl, and a little light to see them by.' },
  { name: 'Cold Snap', kinds: ['ice', 'moon', 'feather'], heat: 'low', color: [0.78, 0.04, 230], hint: 'Ice, a moon, and a raven passing over.' },
  { name: 'Dumpling Night', kinds: ['dumpling', 'shrimp', 'garlic'], heat: 'medium', color: [0.76, 0.06, 80], hint: 'Something folded, something curled, something sharp.' },
  { name: 'Slow Clock Stew', kinds: ['clock', 'snail', 'potato'], heat: 'low', color: [0.5, 0.07, 70], hint: 'Take your time. Three slow things.' },
  { name: 'Hot Rubber Soup', kinds: ['duck', 'boot', 'chilli'], heat: 'high', color: [0.6, 0.16, 50], hint: 'Two that should never be in soup, and heat.' },
  { name: 'Rainbow Broth', kinds: ['prism', 'pea', 'tomato'], heat: 'medium', color: [0.7, 0.14, 300], hint: 'Bend the light, then add a red and a green.' },
  { name: 'Void Consommé', kinds: ['hole', 'anti', 'star'], heat: 'medium', color: [0.25, 0.08, 290], hint: 'Nothing, less than nothing, and a falling light.' },
  { name: 'Root Cellar', kinds: ['beet', 'carrot', 'mandrake'], heat: 'medium', color: [0.45, 0.15, 10], hint: 'Three roots. One of them screams.' },
  { name: 'Spellbook Soup', kinds: ['rune', 'candle', 'feather'], heat: 'low', color: [0.55, 0.1, 60], hint: 'Something written, something lit, something to write with.' },
  { name: 'Lightning Chowder', kinds: ['jar', 'fish', 'potato'], heat: 'high', color: [0.76, 0.05, 220], hint: 'Fish and potato, struck by something bright.' },
  { name: 'Floating Feast', kinds: ['lift', 'cloud', 'feather'], heat: 'low', color: [0.82, 0.08, 170], hint: 'Three things that would rather not be in the pot.' },
  { name: 'Morning After', kinds: ['egg', 'tomato', 'mushroom'], heat: 'medium', color: [0.62, 0.15, 40], hint: 'A breakfast, but in a cauldron.' },
  { name: 'Nightshade Brew', kinds: ['wolf', 'toad', 'eye'], heat: 'low', color: [0.35, 0.12, 320], hint: 'A flower, a cap and a stare, all poisonous.' },
  { name: 'Magnetic North', kinds: ['magnet', 'quick', 'ice'], heat: 'low', color: [0.6, 0.03, 230], hint: 'Something that points, something that runs, something frozen.' },
  { name: 'Sprout Soup', kinds: ['seed', 'bay', 'garlic'], heat: 'medium', color: [0.6, 0.12, 125], hint: 'Plant something, then season it.' },
  { name: 'Fever Pot', kinds: ['chilli', 'sun', 'garlic'], heat: 'high', color: [0.6, 0.2, 35], hint: 'As hot as it gets, on the highest fire.' },
  { name: 'Snail Bisque', kinds: ['snail', 'shrimp', 'onion'], heat: 'medium', color: [0.7, 0.08, 55], hint: 'Two with shells, one with layers.' },
  { name: 'Star Supper', kinds: ['star', 'moon', 'sun'], heat: 'medium', color: [0.78, 0.12, 90], hint: 'Everything you can see in the sky.' },
  { name: 'Haunted Hotpot', kinds: ['bone', 'candle', 'bat'], heat: 'low', color: [0.4, 0.07, 30], hint: 'A bone, a candle, a wing at the window.' },
];

// The local date as YYYY-MM-DD.
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// The night's recipe: a hash of the local date picks it.
export function recipeFor(d: Date): Recipe {
  const s = dayKey(d);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return RECIPES[(h >>> 0) % RECIPES.length];
}

type BodyLike = { kind: string; cook: number; fly: unknown; gone: number };

// served: true when tonight's soup is already made.
export function createNight(recipe: Recipe, served: boolean) {
  let hold = 0;
  const n = {
    recipe,
    served,
    // How many of the three are in, cooked through: 0 to 3.
    have: 0,
    // Each frame: the bodies in the pot and the heat; true on the frame the soup takes.
    step(dt: number, bodies: BodyLike[], heat: number): boolean {
      if (n.served) return false;
      const ok = new Set<string>();
      for (const b of bodies) {
        if (b.fly || b.gone) continue;
        const k = WHOLE[b.kind] ?? b.kind;
        // A piece, a thing that never cooks, or a thing cooked through counts.
        if (b.kind !== k || !(KIND[k]?.cook > 0) || b.cook >= 0.8) ok.add(k);
      }
      n.have = recipe.kinds.filter(k => ok.has(k)).length;
      const [lo, hi] = BAND[recipe.heat];
      hold = n.have === 3 && heat >= lo && heat < hi ? hold + dt : 0;
      if (hold >= 3) { n.served = true; return true; }
      return false;
    },
  };
  return n;
}
