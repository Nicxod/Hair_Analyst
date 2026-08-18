const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';

function parseBase64(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function getStockHairstyleUrl(styleName = '') {
  const name = styleName.toLowerCase().trim();

  // Avoid (5)
  if (name.includes('mullet')) return '/hairstyles/extreme_mullet.jpg';
  if (name.includes('afro')) return '/hairstyles/oversized_afro.jpg';
  if (name.includes('bangs') || name.includes('bowl')) return '/hairstyles/heavy_straight_bangs.jpg';
  if (name.includes('flat') || name.includes('long')) return '/hairstyles/long_flat.jpg';
  if (name.includes('spiky') || name.includes('high fade') || name.includes('undercut') || name.includes('high volume')) {
    return '/hairstyles/high_fade_spiky.jpg';
  }

  // Good Alternatives (4)
  if (name.includes('fringe up')) return '/hairstyles/fringe_up.jpg';
  if (name.includes('crop') || name.includes('french')) return '/hairstyles/messy_crop.jpg';
  if (name.includes('curtain') || name.includes('flow')) return '/hairstyles/curtain_flow.jpg';
  if (name.includes('taper')) return '/hairstyles/tapered_side.jpg';
  if (name.includes('side swept')) return '/hairstyles/side_swept_fringe.jpg';

  // Best Matches (5)
  if (name.includes('comma')) return '/hairstyles/comma_hair.jpg';
  if (name.includes('middle part') || name.includes('mid part')) return '/hairstyles/middle_part.jpg';
  if (name.includes('quiff')) return '/hairstyles/textured_quiff.jpg';
  if (name.includes('slick back')) return '/hairstyles/slick_back.jpg';
  if (name.includes('side part')) return '/hairstyles/classic_side_part.jpg';

  return '/hairstyles/classic_side_part.jpg';
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageDataUrl, styleName = '', gender = 'male' } = req.body || {};

    if (!GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured.');
    }

    const parsedImg = parseBase64(imageDataUrl);

    if (parsedImg) {
      try {
        const prompt = [
          `Edit this portrait photo of a ${gender === 'female' ? 'woman' : 'man'}.`,
          `Keep the exact same face identity, face shape, eyes, nose, mouth, skin tone, background, and camera angle.`,
          `Change only the hairstyle to: "${styleName}".`,
          `Make the new hair photorealistic, naturally attached to the head and scalp.`
        ].join(' ');

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { inlineData: parsedImg },
                { text: prompt }
              ]
            }],
            generationConfig: {
              responseModalities: ['IMAGE', 'TEXT']
            }
          })
        });

        const payload = await response.json();

        if (response.ok) {
          const candidates = payload?.candidates || [];
          for (const candidate of candidates) {
            const parts = candidate?.content?.parts || [];
            for (const part of parts) {
              if (part?.inlineData?.data) {
                const mime = part.inlineData.mimeType || 'image/jpeg';
                return res.status(200).json({ imageDataUrl: `data:${mime};base64,${part.inlineData.data}` });
              }
            }
          }
        }
      } catch (err) {
        console.warn(`[Vercel API Try-on] Notice:`, err.message);
      }
    }

    return res.status(200).json({ imageDataUrl: getStockHairstyleUrl(styleName) });
  } catch (error) {
    console.error('[Vercel API Try-on] Error:', error.message);
    return res.status(500).json({ error: error.message });
  }
}
