"""Deterministic local hairstyle ranker driven by measured user attributes."""

STYLE_CATALOG = {
    'male': [
        ('Classic Side Part', 8, 10, False, 'Menonjolkan garis wajah dengan rapi.'),
        ('Textured Quiff', 7, 9, False, 'Memberi volume terarah tanpa menutupi wajah.'),
        ('Middle Part', 10, 14, True, 'Membingkai dahi dan pipi dengan belahan simetris.'),
        ('Comma Hair', 9, 12, True, 'Poni melengkung memberi aksen lembut di dahi.'),
        ('Slick Back', 10, 15, False, 'Menampilkan kontur wajah untuk tampilan formal.'),
        ('Fringe Up', 6, 8, False, 'Praktis dan ringan untuk pemakaian harian.'),
        ('Messy Crop', 5, 7, False, 'Low-maintenance dengan tekstur natural.'),
        ('Curtain Flow', 12, 16, True, 'Memberi gerakan rambut yang natural.'),
        ('Tapered Side', 7, 10, False, 'Klasik dan mudah dirawat.'),
        ('Heavy Straight Bangs', 8, 10, False, 'Poni berat dapat menutup proporsi wajah.'),
        ('Long & Flat', 18, 24, False, 'Panjang tanpa volume dapat membuat wajah terlihat turun.'),
        ('Oversized Afro', 12, 20, False, 'Volume ekstrem mengubah keseimbangan siluet.'),
        ('High Fade + Spiky', 4, 6, False, 'Fade sangat tinggi membuat sisi wajah terlalu kosong.'),
        ('Extreme Mullet', 8, 20, False, 'Kontras panjang depan-belakang terlalu ekstrem.'),
    ],
    'female': [
        ('Layered Lob', 18, 28, False, 'Layer membingkai wajah tanpa membuatnya berat.'),
        ('Curtain Bangs', 12, 20, False, 'Membuka tengah dahi dan melembutkan garis wajah.'),
        ('Soft Wolf Cut', 18, 30, False, 'Layer memberi volume dan gerakan natural.'),
        ('Long Layers', 25, 40, False, 'Layer panjang menjaga rambut tetap ringan.'),
        ('Blunt Bob', 12, 18, False, 'Garis bob memberi struktur yang bersih.'),
        ('Soft Shag', 15, 24, True, 'Tekstur ringan memberi volume yang tidak kaku.'),
        ('Face-Framing Layers', 16, 26, False, 'Helai depan mengikuti kontur pipi.'),
        ('Textured Pixie', 5, 9, False, 'Potongan pendek menonjolkan mata dan tulang pipi.'),
        ('Sleek Ponytail', 20, 32, False, 'Tampilan rapi dengan garis wajah yang terbuka.'),
    ],
}


def rank_styles(profile: dict, gender: str = 'male') -> dict:
    shape = profile.get('face_shape', 'OVAL FACE')
    hair_type = profile.get('hair_type', 'STRAIGHT HAIR')
    length = profile.get('length', 'MEDIUM')
    description = (profile.get('description') or '').lower()
    target = {'SHORT': 7, 'MEDIUM': 11, 'LONG': 24}.get(length, 11)
    scored = []
    for name, minimum, maximum, needs_perm, reason in STYLE_CATALOG.get(gender, STYLE_CATALOG['male']):
        score = 55.0
        if minimum <= target <= maximum:
            score += 22
        else:
            score -= min(18, abs(target - min(maximum, max(minimum, target))) * 1.5)
        if shape == 'ROUND FACE' and name in ('Textured Quiff', 'Classic Side Part', 'Layered Lob', 'Long Layers'):
            score += 10
        if shape in ('OBLONG FACE', 'RECTANGLE FACE') and name in ('Middle Part', 'Comma Hair', 'Curtain Bangs', 'Soft Wolf Cut'):
            score += 9
        if shape == 'OVAL FACE' and name in ('Classic Side Part', 'Textured Quiff', 'Layered Lob', 'Blunt Bob'):
            score += 8
        if shape == 'SQUARE FACE' and name in ('Classic Side Part', 'Textured Quiff', 'Slick Back', 'Tapered Side'):
            score += 11
        if name in ('Heavy Straight Bangs', 'Long & Flat', 'Oversized Afro', 'High Fade + Spiky', 'Extreme Mullet'):
            score -= 10
        if 'curly' in hair_type.lower() or 'wavy' in hair_type.lower():
            if name in ('Textured Quiff', 'Messy Crop', 'Curtain Flow', 'Soft Wolf Cut', 'Soft Shag'):
                score += 8
        if any(word in description for word in ('tipis', 'fine', 'lepek')) and name in ('Long & Flat', 'Heavy Straight Bangs'):
            score -= 15
        scored.append((score, name, minimum, maximum, needs_perm, reason))
    scored.sort(reverse=True)
    avoid_names = {'Heavy Straight Bangs', 'Long & Flat', 'Oversized Afro', 'High Fade + Spiky', 'Extreme Mullet'}
    recommended = [entry for entry in scored if entry[1] not in avoid_names]
    avoided = [entry for entry in scored if entry[1] in avoid_names]

    def item(entry, avoided=False):
        score, name, minimum, maximum, needs_perm, reason = entry
        result = {
            'name': name,
            'score': round(max(0, min(99, score)), 1),
            'min_length': f'{minimum} - {maximum} cm',
            'needs_perm': needs_perm,
            'perm_details': 'Perm opsional untuk mempertahankan bentuk.' if needs_perm else 'Tidak wajib perming.',
            'styling_guide': 'Blow dry mengikuti arah model lalu gunakan produk matte ringan.',
        }
        result['why_avoided' if avoided else 'why_recommended'] = reason
        return result

    return {
        'best_matches': [item(entry) for entry in recommended[:5]],
        'good_alternatives': [item(entry) for entry in recommended[5:9]],
        'avoid': [item(entry, True) for entry in avoided],
    }
