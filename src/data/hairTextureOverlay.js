/**
 * Photorealistic hair strand texture SVG generator for virtual hair try-on.
 * Dynamically overlays haircuts, volume, sideburns, and shading directly
 * onto WHATEVER face photo the current user uploaded!
 */

export function getHairstyleTextureSVG(styleName, offsetY = 0, scale = 1.0) {
  const sName = (styleName || '').toLowerCase().trim();

  // Realistic Dark Hair Gradient & Hair Strands Filter
  const defs = `
    <defs>
      <linearGradient id="hairBaseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#0a0e17" stop-opacity="0.98" />
        <stop offset="35%" stop-color="#1e293b" stop-opacity="0.95" />
        <stop offset="80%" stop-color="#111827" stop-opacity="0.98" />
        <stop offset="100%" stop-color="#030712" stop-opacity="0.90" />
      </linearGradient>

      <linearGradient id="hairHighlightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#475569" stop-opacity="0.80" />
        <stop offset="50%" stop-color="#334155" stop-opacity="0.50" />
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0.85" />
      </linearGradient>

      <filter id="softHairBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.2" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>

      <filter id="hairStrandShadow" x="-10%" y="-10%" width="120%" height="120%">
        <feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000000" flood-opacity="0.6" />
      </filter>
    </defs>
  `;

  let hairContent = '';

  if (sName.includes('classic side part') || sName.includes('side part')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <!-- Main Crown & Scalp Cover -->
        <path d="M 60,180 C 65,75 120,42 200,42 C 280,42 335,75 340,180 C 310,135 270,95 205,95 C 145,95 95,135 60,180 Z" fill="url(#hairBaseGrad)" />
        <path d="M 75,165 C 115,105 185,90 245,92 C 290,94 320,120 325,165 C 315,130 285,102 245,102 C 190,102 125,120 75,165 Z" fill="url(#hairHighlightGrad)" />
        <path d="M 120,110 Q 160,85 210,85 M 130,130 Q 175,100 230,100 M 140,150 Q 190,115 250,112" stroke="#334155" stroke-width="2" fill="none" opacity="0.8" />
        <path d="M 60,175 C 60,225 70,250 85,260 L 55,260 L 45,175 Z" fill="url(#hairBaseGrad)" opacity="0.9" />
        <path d="M 340,175 C 340,225 330,250 315,260 L 345,260 L 355,175 Z" fill="url(#hairBaseGrad)" opacity="0.9" />
      </g>
    `;
  } else if (sName.includes('textured quiff') || sName.includes('quiff')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 10}) scale(${scale})">
        <path d="M 65,185 C 70,55 125,20 195,15 C 270,10 335,45 335,185 C 310,140 275,70 195,65 C 135,70 90,140 65,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 130,70 Q 155,25 195,20 Q 235,25 265,65" fill="none" stroke="url(#hairHighlightGrad)" stroke-width="12" stroke-linecap="round" />
        <path d="M 150,65 L 140,20 M 180,60 L 180,10 M 215,62 L 225,15 M 250,68 L 265,25" stroke="#475569" stroke-width="3" stroke-linecap="round" />
        <path d="M 120,100 Q 160,70 200,65 Q 240,70 280,100" stroke="#334155" stroke-width="3" fill="none" />
        <path d="M 65,180 L 80,250 L 50,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
        <path d="M 335,180 L 320,250 L 350,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
      </g>
    `;
  } else if (sName.includes('comma hair') || sName.includes('comma')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 65,185 C 70,65 130,38 200,38 C 270,38 335,65 335,185 C 300,140 255,88 200,88 C 168,88 140,108 130,135 C 125,155 142,165 148,148 C 152,128 168,102 200,102 C 260,102 300,140 335,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 130,135 C 120,158 138,172 150,152" stroke="#64748b" stroke-width="7" fill="none" stroke-linecap="round" />
        <path d="M 100,145 C 140,95 200,85 260,90" stroke="url(#hairHighlightGrad)" stroke-width="8" fill="none" />
      </g>
    `;
  } else if (sName.includes('middle part') || sName.includes('curtain')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 60,195 C 65,70 125,40 198,52 C 202,52 270,40 340,70 C 340,195 305,140 245,110 C 215,125 205,145 202,175 C 198,175 195,125 155,110 C 95,140 60,195 60,195 Z" fill="url(#hairBaseGrad)" />
        <line x1="200" y1="52" x2="200" y2="105" stroke="#475569" stroke-width="4" />
        <path d="M 85,175 C 115,125 155,110 195,115 C 155,128 120,148 85,175 Z" fill="url(#hairHighlightGrad)" />
        <path d="M 315,175 C 285,125 245,110 205,115 C 245,128 280,148 315,175 Z" fill="url(#hairHighlightGrad)" />
      </g>
    `;
  } else if (sName.includes('slick back')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 70,185 C 70,48 135,32 200,32 C 265,32 330,48 330,185 C 295,128 255,82 200,82 C 145,82 105,128 70,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 120,70 Q 200,45 280,70 M 135,95 Q 200,65 265,95 M 150,120 Q 200,90 250,120" stroke="#475569" stroke-width="2.5" fill="none" opacity="0.9" />
        <path d="M 65,180 L 80,250 L 50,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
        <path d="M 335,180 L 320,250 L 350,250 Z" fill="url(#hairBaseGrad)" opacity="0.85" />
      </g>
    `;
  } else if (sName.includes('crop') || sName.includes('french')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 65,190 C 70,70 120,38 200,38 C 280,38 330,70 335,190 C 310,165 260,150 200,150 C 140,150 90,165 65,190 Z" fill="url(#hairBaseGrad)" />
        <path d="M 100,155 L 110,172 L 125,155 L 140,174 L 155,155 L 170,175 L 185,155 L 200,176 L 215,155 L 230,174 L 245,155 L 260,172 L 275,155 L 290,170 L 300,155" stroke="#1e293b" stroke-width="4" fill="url(#hairBaseGrad)" />
      </g>
    `;
  } else if (sName.includes('fringe up') || sName.includes('fringe')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 65,185 C 70,60 125,30 200,30 C 275,30 330,60 335,185 C 300,140 250,85 200,85 C 150,85 100,140 65,185 Z" fill="url(#hairBaseGrad)" />
        <path d="M 130,80 L 145,55 L 160,80 L 180,50 L 200,80 L 220,50 L 240,80 L 255,55 L 270,80" stroke="#475569" stroke-width="4" fill="none" stroke-linecap="round" />
      </g>
    `;
  } else if (sName.includes('afro')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY - 20}) scale(${scale * 1.15})">
        <circle cx="200" cy="150" r="175" fill="url(#hairBaseGrad)" opacity="0.95" />
      </g>
    `;
  } else if (sName.includes('mullet')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 80,185 C 85,75 135,50 200,50 C 265,50 315,75 320,185 C 290,150 250,120 200,120 C 150,120 110,150 80,185 Z" fill="url(#hairBaseGrad)" />
        <!-- Long Back Tail -->
        <path d="M 80,200 C 60,260 50,340 70,420 L 110,420 C 100,340 100,260 120,200 Z" fill="url(#hairBaseGrad)" />
        <path d="M 320,200 C 340,260 350,340 330,420 L 290,420 C 300,340 300,260 280,200 Z" fill="url(#hairBaseGrad)" />
      </g>
    `;
  } else if (sName.includes('flat') || sName.includes('long')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 85,180 C 85,60 135,45 200,45 C 265,45 315,60 315,180 C 285,140 245,115 200,115 C 155,115 115,140 85,180 Z" fill="url(#hairBaseGrad)" />
        <path d="M 85,180 L 65,390 L 105,390 L 115,180 Z" fill="url(#hairBaseGrad)" />
        <path d="M 315,180 L 335,390 L 295,390 L 285,180 Z" fill="url(#hairBaseGrad)" />
      </g>
    `;
  } else if (sName.includes('bangs') || sName.includes('bowl')) {
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 60,185 C 65,65 125,35 200,35 C 275,35 335,65 340,185 C 340,205 310,195 200,195 C 90,195 60,205 60,185 Z" fill="url(#hairBaseGrad)" />
        <rect x="70" y="170" width="260" height="25" fill="url(#hairBaseGrad)" rx="5" />
      </g>
    `;
  } else {
    // Default Clean Barber Cut Silhouette
    hairContent = `
      <g filter="url(#hairStrandShadow)" transform="translate(0, ${offsetY}) scale(${scale})">
        <path d="M 65,180 C 70,70 120,40 200,40 C 280,40 330,70 335,180 C 300,140 250,90 200,90 C 150,90 100,140 65,180 Z" fill="url(#hairBaseGrad)" />
      </g>
    `;
  }

  return `
    <svg viewBox="0 0 400 500" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
      ${defs}
      ${hairContent}
    </svg>
  `;
}
