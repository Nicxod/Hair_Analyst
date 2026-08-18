/**
 * Photorealistic hair strand texture SVG generator for virtual hair try-on.
 * Blends dark hair textures, realistic strand highlights, hair volume, sideburns,
 * and haircut shapes directly onto the user's actual uploaded face photo.
 */

export function getHairstyleTextureSVG(styleName, offsetY = 0, scale = 1.0) {
  const sName = (styleName || '').toLowerCase().trim();

  // Dark hair realistic color definitions & gradients
  const defs = `
    <defs>
      <linearGradient id="hairBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0a0e17" stop-opacity="0.98" />
        <stop offset="40%" stop-color="#1e293b" stop-opacity="0.95" />
        <stop offset="85%" stop-color="#111827" stop-opacity="0.98" />
        <stop offset="100%" stop-color="#030712" stop-opacity="0.90" />
      </linearGradient>

      <linearGradient id="hairHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#475569" stop-opacity="0.75" />
        <stop offset="50%" stop-color="#334155" stop-opacity="0.45" />
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.85" />
      </linearGradient>

      <linearGradient id="fadeSideGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#0f172a" stop-opacity="0.8" />
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.0" />
      </linearGradient>

      <filter id="softHairBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.5" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>

      <filter id="hairStrandShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000000" flood-opacity="0.5" />
      </filter>
    </defs>
  `;

  let hairContent = '';

  if (sName.includes('classic side part')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Main Crown & Scalp Cover -->
        <path d="M 60,180 C 65,75 120,42 200,42 C 280,42 335,75 340,180 C 310,135 270,95 205,95 C 145,95 95,135 60,180 Z" fill="url(#hairBaseGrad)" />
        {/* Side Part Comb Over Strands */}
        <path d="M 205,44 C 200,75 202,93 205,95" stroke="#475569" stroke-width="3" stroke-dasharray="3,3" />
        <path d="M 75,165 C 115,105 185,90 245,92 C 290,94 320,120 325,165 C 315,130 285,102 245,102 C 190,102 125,120 75,165 Z" fill="url(#hairHighlightGrad)" />
        {/* Hair Strand Lines */}
        <path d="M 120,110 Q 160,85 210,85 M 130,130 Q 175,100 230,100 M 140,150 Q 190,115 250,112" stroke="#334155" stroke-width="2" fill="none" opacity="0.8" />
        {/* Tapered Temple Sides */}
        <path d="M 60,175 C 60,225 70,250 85,260 L 55,260 L 45,175 Z" fill="url(#hairBaseGrad)" opacity="0.9" />
        <path d="M 340,175 C 340,225 330,250 315,260 L 345,260 L 355,175 Z" fill="url(#hairBaseGrad)" opacity="0.9" />
      </g>
    `;
  } else if (sName.includes('textured quiff')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 10}) scale(${scale})">
        <!-- Upward Lifted Quiff Volume -->
        <path d="M 65,185 C 70,55 125,20 195,15 C 270,10 335,45 335,185 C 310,140 275,70 195,65 C 135,70 90,140 65,185 Z" fill="url(#hairBaseGrad)" />
        {/* Upward Spiked Front Strands */}
        <path d="M 130,70 Q 155,25 195,20 Q 235,25 265,65" fill="none" stroke="url(#hairHighlightGrad)" stroke-width="12" stroke-linecap="round" />
        <path d="M 150,65 L 140,20 M 180,60 L 180,10 M 215,62 L 225,15 M 250,68 L 265,25" stroke="#475569" stroke-width="3" stroke-linecap="round" />
        <path d="M 120,100 Q 160,70 200,65 Q 240,70 280,100" stroke="#334155" stroke-width="3" fill="none" />
        {/* Side Clean Taper */}
        <path d="M 65,180 L 80,250 L 50,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
        <path d="M 335,180 L 320,250 L 350,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
      </g>
    `;
  } else if (sName.includes('middle part')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- 50/50 Curtain Split Strands -->
        <path d="M 60,195 C 65,70 125,40 198,52 C 202,52 270,40 340,70 C 340,195 305,140 245,110 C 215,125 205,145 202,175 C 198,175 195,125 155,110 C 95,140 60,195 60,195 Z" fill="url(#hairBaseGrad)" />
        <line x1="200" y1="52" x2="200" y2="105" stroke="#475569" stroke-width="4" />
        {/* Curved Left & Right Curtains */}
        <path d="M 85,175 C 115,125 155,110 195,115 C 155,128 120,148 85,175 Z" fill="url(#hairHighlightGrad)" />
        <path d="M 315,175 C 285,125 245,110 205,115 C 245,128 280,148 315,175 Z" fill="url(#hairHighlightGrad)" />
        <path d="M 120,145 Q 160,120 190,120 M 280,145 Q 240,120 210,120" stroke="#334155" stroke-width="3" fill="none" />
      </g>
    `;
  } else if (sName.includes('comma hair')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Korean Comma Hair C-Curl Bangs -->
        <path d="M 65,185 C 70,65 130,38 200,38 C 270,38 335,65 335,185 C 300,140 255,88 200,88 C 168,88 140,108 130,135 C 125,155 142,165 148,148 C 152,128 168,102 200,102 C 260,102 300,140 335,185 Z" fill="url(#hairBaseGrad)" />
        {/* Prominent C-Shape Comma Curve */}
        <path d="M 130,135 C 120,158 138,172 150,152" stroke="#475569" stroke-width="7" fill="none" stroke-linecap="round" />
        <path d="M 132,137 C 123,158 140,170 148,154" stroke="#64748b" stroke-width="3" fill="none" stroke-linecap="round" />
        <path d="M 100,145 C 140,95 200,85 260,90" stroke="url(#hairHighlightGrad)" stroke-width="8" fill="none" />
      </g>
    `;
  } else if (sName.includes('slick back')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Sleek Combed Back Hair -->
        <path d="M 70,185 C 70,48 135,32 200,32 C 265,32 330,48 330,185 C 295,128 255,82 200,82 C 145,82 105,128 70,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 110,82 C 145,58 200,58 290,82" stroke="#475569" stroke-width="4" fill="none" />
        <path d="M 120,102 C 155,78 200,78 280,102" stroke="#475569" stroke-width="4" fill="none" />
        <path d="M 130,122 C 165,98 200,98 270,122" stroke="#334155" stroke-width="3" fill="none" />
      </g>
    `;
  } else if (sName.includes('fringe up')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 5}) scale(${scale})">
        <!-- Short Spiked Upward Front Fringe -->
        <path d="M 70,180 C 70,60 130,42 200,42 C 270,42 330,60 330,180 C 295,148 255,108 200,108 C 145,108 105,148 70,180 Z" fill="url(#hairBaseGrad)" />
        <path d="M 155,42 L 145,10 L 175,32 L 195,5 L 215,32 L 245,10 L 235,42" fill="url(#hairBaseGrad)" />
        <path d="M 165,38 L 155,18 M 195,28 L 195,8 M 225,38 L 235,18" stroke="#475569" stroke-width="3" stroke-linecap="round" />
      </g>
    `;
  } else if (sName.includes('messy crop')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Textured Crop Bangs over forehead -->
        <path d="M 70,185 C 70,65 130,42 200,42 C 270,42 330,65 330,185 C 305,155 265,128 200,128 C 135,128 95,155 70,185 Z" fill="url(#hairBaseGrad)" />
        <rect x="100" y="118" width="200" height="28" fill="url(#hairBaseGrad)" rx="5" />
        <path d="M 110,142 L 115,130 M 145,142 L 150,128 M 185,142 L 190,125 M 225,142 L 230,128 M 265,142 L 270,130 M 290,142 L 295,132" stroke="#334155" stroke-width="3" stroke-linecap="round" />
      </g>
    `;
  } else if (sName.includes('curtain flow')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Wavy Long Curtain Flow framing cheeks -->
        <path d="M 60,235 C 60,68 125,38 200,38 C 275,38 340,68 340,235 C 315,170 275,108 200,108 C 125,108 85,170 60,235 Z" fill="url(#hairBaseGrad)" />
        <path d="M 65,230 C 85,165 125,122 190,112" stroke="#475569" stroke-width="6" fill="none" stroke-linecap="round" />
        <path d="M 335,230 C 315,165 275,122 210,112" stroke="#475569" stroke-width="6" fill="none" stroke-linecap="round" />
      </g>
    `;
  } else if (sName.includes('tapered side')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Clean Tapered Business Side Comb -->
        <path d="M 75,185 C 75,70 130,48 200,48 C 270,48 325,70 325,185 C 295,148 255,108 200,108 C 145,108 105,148 75,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 85,170 C 130,118 190,112 295,122" stroke="url(#hairHighlightGrad)" stroke-width="7" fill="none" />
      </g>
    `;
  } else if (sName.includes('heavy straight bangs')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Thick Straight Blunt Bangs covering forehead completely -->
        <path d="M 65,190 C 65,58 125,42 200,42 C 275,42 335,58 335,190 C 335,160 335,140 335,145 L 65,145 C 65,140 65,160 65,190 Z" fill="url(#hairBaseGrad)" />
        <rect x="70" y="112" width="260" height="42" fill="url(#hairBaseGrad)" rx="4" />
        <line x1="72" y1="154" x2="328" y2="154" stroke="#111827" stroke-width="2" />
      </g>
    `;
  } else if (sName.includes('long & flat')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Long Straight Flat Hair framing face sides -->
        <path d="M 55,320 C 55,58 125,38 200,38 C 275,38 345,58 345,320 C 315,210 275,112 200,112 C 125,112 85,210 55,320 Z" fill="url(#hairBaseGrad)" />
        <path d="M 65,315 L 65,110 M 335,315 L 335,110" stroke="#334155" stroke-width="4" opacity="0.6" />
      </g>
    `;
  } else if (sName.includes('oversized afro')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 15}) scale(${scale})">
        <!-- Voluminous Rounded Afro Crown -->
        <circle cx="200" cy="110" r="115" fill="url(#hairBaseGrad)" />
        <circle cx="110" cy="140" r="65" fill="url(#hairBaseGrad)" />
        <circle cx="290" cy="140" r="65" fill="url(#hairBaseGrad)" />
        <circle cx="200" cy="45" r="65" fill="url(#hairBaseGrad)" />
        <circle cx="200" cy="110" r="105" fill="none" stroke="#1e293b" stroke-width="8" opacity="0.5" />
      </g>
    `;
  } else if (sName.includes('high fade') || sName.includes('spiky')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 10}) scale(${scale})">
        <!-- High Skin Fade Temples + Tall Spiky Top -->
        <path d="M 125,108 C 135,55 168,30 200,30 C 232,30 265,55 275,108 Z" fill="url(#hairBaseGrad)" />
        <path d="M 145,30 L 135,0 L 165,22 L 185,-5 L 205,22 L 225,0 L 245,30" fill="url(#hairBaseGrad)" />
        <path d="M 70,190 L 125,108 M 330,190 L 275,108" stroke="#030712" stroke-width="32" opacity="0.85" />
      </g>
    `;
  } else if (sName.includes('extreme mullet')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Crop Top + Long Back Mullet Tail -->
        <path d="M 75,175 C 75,68 130,48 200,48 C 270,48 325,68 325,175 C 295,142 255,108 200,108 C 145,108 105,142 75,175 Z" fill="url(#hairBaseGrad)" />
        <path d="M 65,180 L 45,300 C 85,310 125,300 125,255 L 105,180 Z" fill="url(#hairBaseGrad)" />
        <path d="M 335,180 L 355,300 C 315,310 275,300 275,255 L 295,180 Z" fill="url(#hairBaseGrad)" />
      </g>
    `;
  } else {
    // Default Clean Top Hair Cover
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 70,180 C 70,62 130,42 200,42 C 270,42 330,62 330,180 C 295,140 255,95 200,95 C 145,95 105,140 70,180 Z" fill="url(#hairBaseGrad)" />
      </g>
    `;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" class="w-full h-full object-cover">
      ${defs}
      ${hairContent}
    </svg>
  `;
}
