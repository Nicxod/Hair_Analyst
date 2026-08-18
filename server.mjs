import http from 'node:http';

const PORT = Number(process.env.API_PORT || 8787);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;

const GEMINI_VISION_MODEL = 'gemini-2.5-flash';
const GEMINI_IMAGE_MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 25 * 1024 * 1024) reject(new Error('Request image terlalu besar.'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); } catch { reject(new Error('Request JSON tidak valid.')); }
    });
    req.on('error', reject);
  });
}

function parseBase64(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

/**
 * 1. REAL GEMINI VISION ANALYSIS (Standardized 14 Reference Board Hairstyles)
 */
async function analyzeHairWithGemini({ frontImage, leftImage, rightImage, tiedImage, gender = 'male', hairDescription = '' }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY belum diatur di file .env');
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

  console.log(`[analyze] Sending vision request to Gemini (${parts.length - 1} images)...`);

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
  if (!rawText) throw new Error('Gemini Vision tidak mengembalikan teks.');

  const parsed = JSON.parse(rawText);
  console.log(`[analyze] ✓ Gemini analysis completed. Face shape: ${parsed.face_shape}`);
  return parsed;
}

/**
 * 2. TRY-ON IMAGE RESOLVER
 */
async function createTryOn({ imageDataUrl, styleName, gender }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY belum diatur di .env');
  }

  const parsedImg = parseBase64(imageDataUrl);
  if (!parsedImg) {
    throw new Error('Foto harus berupa data URL gambar yang valid.');
  }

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
            return `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      }
    }
  } catch (err) {
    console.warn(`[try-on] Image edit notice: ${err.message}`);
  }

  return getStockHairstyleUrl(styleName);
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

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    });
    return res.end();
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      engine: 'gemini-hybrid-server',
      visionModel: GEMINI_VISION_MODEL,
      hasApiKey: !!GEMINI_API_KEY
    });
  }

  if (req.method === 'POST' && req.url === '/api/analyze') {
    try {
      const body = await readJson(req);
      const result = await analyzeHairWithGemini(body);
      return sendJson(res, 200, { analysis: result, engine: 'gemini-vision-2.5' });
    } catch (error) {
      console.error('[analyze] Error:', error.message);
      return sendJson(res, 500, { error: error.message });
    }
  }

  if (req.method === 'POST' && req.url === '/api/try-on') {
    try {
      const body = await readJson(req);
      const result = await createTryOn(body);
      return sendJson(res, 200, { imageDataUrl: result });
    } catch (error) {
      console.error('[try-on] Error:', error.message);
      return sendJson(res, 500, { error: error.message });
    }
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`\n🎨 HairAnalyst Hybrid Server running on http://localhost:${PORT}`);
  console.log(`   Vision Model: ${GEMINI_VISION_MODEL}`);
  console.log(`   API Key: ${GEMINI_API_KEY ? '✓ configured' : '✗ MISSING — set GEMINI_API_KEY in .env'}\n`);
});
