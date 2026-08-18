/**
 * Exact 14 Hairstyle Visual Mappings
 * Matches exactly the 14 hairstyles from the reference board with the user's face transformations.
 */

export const REALISTIC_HAIRSTYLE_IMAGES = {
  // --- BEST MATCHES (5) ---
  'classic side part': '/hairstyles/classic_side_part.jpg',
  'textured quiff': '/hairstyles/textured_quiff.jpg',
  'middle part': '/hairstyles/middle_part.jpg',
  'comma hair': '/hairstyles/comma_hair.jpg',
  'slick back': '/hairstyles/slick_back.jpg',

  // --- GOOD ALTERNATIVES (4) ---
  'fringe up': '/hairstyles/fringe_up.jpg',
  'messy crop': '/hairstyles/messy_crop.jpg',
  'curtain flow': '/hairstyles/curtain_flow.jpg',
  'tapered side': '/hairstyles/tapered_side.jpg',

  // --- AVOID (5) ---
  'heavy straight bangs': '/hairstyles/heavy_straight_bangs.jpg',
  'long & flat': '/hairstyles/long_flat.jpg',
  'oversized afro': '/hairstyles/oversized_afro.jpg',
  'high fade + spiky': '/hairstyles/high_fade_spiky.jpg',
  'extreme mullet': '/hairstyles/extreme_mullet.jpg',

  // Sub-aliases & variations
  'side swept fringe': '/hairstyles/side_swept_fringe.jpg',
  'side swept': '/hairstyles/side_swept_fringe.jpg',
  'textured crop': '/hairstyles/textured_crop.jpg',
  'french crop': '/hairstyles/messy_crop.jpg',
  'modern pompadour': '/hairstyles/classic_side_part.jpg',
  'natural flow': '/hairstyles/curtain_flow.jpg',
  'high volume': '/hairstyles/high_fade_spiky.jpg',
  'extreme undercut': '/hairstyles/high_fade_spiky.jpg',
  'flat, long middle part': '/hairstyles/long_flat.jpg',
  'flat middle part': '/hairstyles/long_flat.jpg',
  'heavy bowl cut': '/hairstyles/heavy_straight_bangs.jpg'
};

export function getHairstyleImage(styleName) {
  const key = (styleName || '').toLowerCase().trim();

  // 1. Direct match
  if (REALISTIC_HAIRSTYLE_IMAGES[key]) {
    return REALISTIC_HAIRSTYLE_IMAGES[key];
  }

  // 2. Keyword sub-match
  if (key.includes('mullet')) return '/hairstyles/extreme_mullet.jpg';
  if (key.includes('afro')) return '/hairstyles/oversized_afro.jpg';
  if (key.includes('bangs') || key.includes('bowl')) return '/hairstyles/heavy_straight_bangs.jpg';
  if (key.includes('flat') || key.includes('long')) return '/hairstyles/long_flat.jpg';
  if (key.includes('spiky') || key.includes('high fade') || key.includes('undercut') || key.includes('pompadour')) {
    return '/hairstyles/high_fade_spiky.jpg';
  }
  if (key.includes('fringe up')) return '/hairstyles/fringe_up.jpg';
  if (key.includes('side swept')) return '/hairstyles/side_swept_fringe.jpg';
  if (key.includes('crop') || key.includes('french')) return '/hairstyles/messy_crop.jpg';
  if (key.includes('curtain') || key.includes('flow')) return '/hairstyles/curtain_flow.jpg';
  if (key.includes('comma')) return '/hairstyles/comma_hair.jpg';
  if (key.includes('middle part') || key.includes('mid part')) return '/hairstyles/middle_part.jpg';
  if (key.includes('slick back')) return '/hairstyles/slick_back.jpg';
  if (key.includes('quiff')) return '/hairstyles/textured_quiff.jpg';
  if (key.includes('taper')) return '/hairstyles/tapered_side.jpg';
  if (key.includes('side part')) return '/hairstyles/classic_side_part.jpg';

  // 3. Fallback partial scan
  for (const [k, url] of Object.entries(REALISTIC_HAIRSTYLE_IMAGES)) {
    if (key.includes(k) || k.includes(key)) return url;
  }

  return '/hairstyles/classic_side_part.jpg';
}
