function fileToDataUrl(fileOrDataUrl) {
  if (!fileOrDataUrl) return Promise.resolve(null);
  if (typeof fileOrDataUrl === 'string' && fileOrDataUrl.startsWith('data:')) {
    return Promise.resolve(fileOrDataUrl);
  }
  if (!(fileOrDataUrl instanceof File) && !(fileOrDataUrl instanceof Blob)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(fileOrDataUrl);
  });
}

/**
 * Send user photos & description to /api/analyze for Gemini 2.5 Flash Vision Analysis.
 */
export async function analyzeHairAndFace({
  frontImage,
  leftImage,
  rightImage,
  tiedImage,
  gender,
  hairDescription
}) {
  try {
    const [front, left, right, tied] = await Promise.all([
      fileToDataUrl(frontImage),
      fileToDataUrl(leftImage),
      fileToDataUrl(rightImage),
      fileToDataUrl(tiedImage)
    ]);

    console.log('[aiAnalyzer] Requesting Gemini Vision Hair & Face Analysis...');

    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        frontImage: front,
        leftImage: left,
        rightImage: right,
        tiedImage: tied,
        gender,
        hairDescription
      })
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !payload.analysis) {
      throw new Error(payload.error || `Analysis error (${response.status})`);
    }

    console.log('[aiAnalyzer] ✓ Analysis received from Gemini Vision!');
    return payload.analysis;
  } catch (error) {
    console.warn('[aiAnalyzer] Gemini Vision error, using standard fallback:', error.message);
    return getLocalFallbackAnalysis(hairDescription);
  }
}

function getLocalFallbackAnalysis(hairDescription = '') {
  const text = (hairDescription || '').toLowerCase();
  const hairType = text.includes('keriting') || text.includes('curly')
    ? 'CURLY HAIR'
    : text.includes('gelombang') || text.includes('wavy')
      ? 'WAVY HAIR'
      : 'STRAIGHT HAIR';

  return {
    face_shape: 'OBLONG FACE',
    jawline_type: 'BALANCED JAWLINE',
    hair_type: hairType,
    best_features: ['BALANCED JAWLINE', 'CLEAN HAIRLINE', hairType],
    hair_guide: {
      sides: 'MEDIUM TAPER / SCISSOR CUT',
      length_top: 'MEDIUM (7 - 12 cm)',
      styling: 'MATTE CLAY / POMADE'
    },
    best_matches: [
      {
        name: 'Classic Side Part',
        min_length: '8 - 12 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming. Bentuk alami dengan sisir dan clay.',
        styling_guide: 'Blow dry ke samping mengikuti arah pusar rambut, gunakan matte clay.',
        why_recommended: 'Menyeimbangkan proporsi dahi dan mempertegas garis rahang secara proporsional.'
      },
      {
        name: 'Textured Quiff',
        min_length: '7 - 10 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming.',
        styling_guide: 'Keringkan rambut ke atas dengan hair dryer, gunakan hair powder untuk tekstur.',
        why_recommended: 'Memberikan tekstur modern teratur tanpa membuat rambut terlalu tinggi.'
      },
      {
        name: 'Middle Part',
        min_length: '10 - 14 cm',
        needs_perm: true,
        perm_details: 'Direkomendasikan perm ringan agar belahan rambut jatuh simetris.',
        styling_guide: 'Bagi rambut 50/50, blow dry melengkung ke samping belakang.',
        why_recommended: 'Menyamarkan panjang dahi dan memberi dimensi wajah yang stylish.'
      },
      {
        name: 'Comma Hair',
        min_length: '8 - 12 cm',
        needs_perm: true,
        perm_details: 'Perm C-curl di poni membuat bentuk koma tahan seharian.',
        styling_guide: 'Bentuk salah satu sisi poni melengkung ke dalam menyerupai tanda koma.',
        why_recommended: 'Model Korea terpopuler yang sangat serasi dengan dahi dan bentuk wajah.'
      },
      {
        name: 'Slick Back',
        min_length: '10 - 14 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming.',
        styling_guide: 'Sisir ke belakang dengan pomade natural bervolume sedang.',
        why_recommended: 'Tampilan maskulin formal yang rapi dan elegan.'
      }
    ],
    good_alternatives: [
      {
        name: 'Fringe Up',
        min_length: '6 - 9 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming.',
        styling_guide: 'Sisir poni ke atas sedikit bertekstur messy.',
        why_recommended: 'Praktis dan segar untuk aktivitas sehari-hari.'
      },
      {
        name: 'Messy Crop',
        min_length: '5 - 8 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming.',
        styling_guide: 'Gunakan matte wax, acak lembut bagian atas ke arah depan.',
        why_recommended: 'Poni depan menutup bagian atas dahi sehingga wajah lebih seimbang.'
      },
      {
        name: 'Curtain Flow',
        min_length: '10 - 15 cm',
        needs_perm: true,
        perm_details: 'Down perm / wave perm direkomendasikan.',
        styling_guide: 'Biarkan jatuh alami mengalir di samping pelipis.',
        why_recommended: 'Pilihan bagus bagi yang menyukai rambut sedang dengan tekstur bergelombang.'
      },
      {
        name: 'Tapered Side',
        min_length: '7 - 10 cm',
        needs_perm: false,
        perm_details: 'Tidak wajib perming.',
        styling_guide: 'Sisir rapi samping dan rapikan bagian atas.',
        why_recommended: 'Potongan klasik yang aman dan cocok untuk berbagai acara.'
      }
    ],
    avoid: [
      {
        name: 'Heavy Straight Bangs',
        min_length: '-',
        needs_perm: false,
        perm_details: '-',
        styling_guide: '-',
        why_avoided: 'Poni mangkuk rata tebal memotong proporsi wajah secara tidak alami.'
      },
      {
        name: 'Long & Flat',
        min_length: '-',
        needs_perm: false,
        perm_details: '-',
        styling_guide: '-',
        why_avoided: 'Rambut lurus kempes panjang membuat wajah tampak semakin jatuh dan lonjong.'
      },
      {
        name: 'Oversized Afro',
        min_length: '-',
        needs_perm: false,
        perm_details: '-',
        styling_guide: '-',
        why_avoided: 'Volume kribo bulat berlebihan membuat bentuk kepala tidak proporsional.'
      },
      {
        name: 'High Fade + Spiky',
        min_length: '-',
        needs_perm: false,
        perm_details: '-',
        styling_guide: '-',
        why_avoided: 'Rambut menjulang terlalu tinggi ke atas dan samping terlalu tipis mengecilkan wajah.'
      },
      {
        name: 'Extreme Mullet',
        min_length: '-',
        needs_perm: false,
        perm_details: '-',
        styling_guide: '-',
        why_avoided: 'Ekor panjang di belakang menarik fokus ke bawah dan memperpanjang visual wajah.'
      }
    ],
    quick_tips: [
      'BLOW DRY FOR VOLUME',
      'USE MATTE PRODUCTS',
      'KEEP TOP LIGHT & TEXTURED'
    ],
    key_takeaway: 'KEEP SIDES CLEAN & TAPERED. KEEP TOP MEDIUM & STYLED BACK OR PARTED.'
  };
}
