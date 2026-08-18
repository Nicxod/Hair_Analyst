const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
const GEMINI_VISION_MODEL = 'gemini-2.5-flash';

function parseBase64(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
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
    const { frontImage, leftImage, rightImage, tiedImage, gender = 'male', hairDescription = '' } = req.body || {};

    if (!GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured in environment.');
    }

    const parts = [];

    const frontPart = parseBase64(frontImage);
    const leftPart = parseBase64(leftImage);
    const rightPart = parseBase64(rightImage);
    const tiedPart = parseBase64(tiedImage);

    if (frontPart) parts.push({ inlineData: frontPart });
    if (leftPart) parts.push({ inlineData: leftPart });
    if (rightPart) parts.push({ inlineData: rightPart });
    if (tiedPart) parts.push({ inlineData: tiedPart });

    const promptText = `
You are an expert barber consultant and face shape analyst.
Analyze the user's facial proportions, jawline, forehead, and hair texture from the uploaded photos.
User Gender: ${gender}
User Hair Description: "${hairDescription}"

You MUST select and categorize recommendations strictly from this 14 standardized barbershop hairstyle catalog:
Available Styles:
- "Classic Side Part"
- "Textured Quiff"
- "Middle Part"
- "Comma Hair"
- "Slick Back"
- "Fringe Up"
- "Messy Crop"
- "Curtain Flow"
- "Tapered Side"
- "Heavy Straight Bangs"
- "Long & Flat"
- "Oversized Afro"
- "High Fade + Spiky"
- "Extreme Mullet"

Select the best 4-5 for "best_matches", 3-4 for "good_alternatives", and 3-5 for "avoid" according to what best flatters the user's analyzed face shape and jawline.

Return ONLY a valid JSON object matching this schema:
{
  "face_shape": "OVAL FACE" | "ROUND FACE" | "SQUARE FACE" | "HEART FACE" | "DIAMOND FACE" | "OBLONG FACE",
  "jawline_type": "ANGULAR JAWLINE" | "SOFT JAWLINE" | "STRONG JAWLINE" | "BALANCED JAWLINE",
  "hair_type": "STRAIGHT HAIR" | "WAVY HAIR" | "CURLY HAIR" | "THICK HAIR" | "FINE HAIR",
  "best_features": ["3 specific positive face/hair attributes"],
  "hair_guide": {
    "sides": "TAPER / FADE or SCISSOR CUT recommendations",
    "length_top": "MEDIUM (7 - 12 cm)",
    "styling": "Styling products and instructions"
  },
  "best_matches": [
    {
      "name": "Exact Style Name from catalog",
      "min_length": "8 - 12 cm",
      "needs_perm": false,
      "perm_details": "Explanation of perming necessity",
      "styling_guide": "Step-by-step styling guide",
      "why_recommended": "Detailed reason based on user's exact face shape and jawline"
    }
  ],
  "good_alternatives": [
    {
      "name": "Exact Style Name from catalog",
      "min_length": "7 - 10 cm",
      "needs_perm": true,
      "perm_details": "Perm details",
      "styling_guide": "Styling instructions",
      "why_recommended": "Why it works as an alternative"
    }
  ],
  "avoid": [
    {
      "name": "Exact Style Name from catalog",
      "min_length": "-",
      "needs_perm": false,
      "perm_details": "-",
      "styling_guide": "-",
      "why_avoided": "Detailed reason why this style does not flatter user's face shape"
    }
  ],
  "quick_tips": ["BLOW DRY FOR VOLUME", "USE MATTE PRODUCTS", "KEEP TOP LIGHT & TEXTURED"],
  "key_takeaway": "One short golden rule summary in ALL CAPS"
}
`;

    parts.push({ text: promptText });

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_VISION_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload?.error?.message || `Gemini Vision error (${response.status})`);
    }

    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error('Gemini Vision did not return text.');

    const parsed = JSON.parse(rawText);
    return res.status(200).json({ analysis: parsed, engine: 'gemini-vision-2.5' });
  } catch (error) {
    console.error('[Vercel API Analyze] Error:', error.message);
    return res.status(500).json({ error: error.message });
  }
}
