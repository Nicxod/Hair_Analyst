STYLE_PROMPTS = {
    'classic side part': 'a realistic classic side part haircut, clean tapered sides, natural side-swept top, medium length hair',
    'textured quiff': 'a realistic textured quiff haircut, short tapered sides, lifted textured top with natural volume',
    'middle part': 'a realistic modern middle part haircut, medium-length curtain hair, soft face-framing sides',
    'comma hair': 'a realistic Korean comma hairstyle, medium-length fringe with one curved comma-shaped bang',
    'slick back': 'a realistic slick back haircut, clean tapered sides, medium-length hair combed backward',
    'fringe up': 'a realistic short fringe-up haircut, neat tapered sides, textured front lifted slightly upward',
    'messy crop': 'a realistic messy textured crop haircut, short sides, choppy textured fringe',
    'curtain flow': 'a realistic curtain flow haircut, longer wavy curtains framing the face naturally',
    'tapered side': 'a realistic tapered side haircut, clean gradual taper and neat side-swept top',
    'heavy straight bangs': 'a realistic heavy straight bangs haircut, thick blunt fringe across the forehead',
    'long & flat': 'realistic long flat straight hair falling beside the face with minimal volume',
    'oversized afro': 'a realistic oversized rounded afro hairstyle with dense natural curls',
    'high fade + spiky': 'a realistic high skin fade with a short tall spiky textured top',
    'extreme mullet': 'a realistic extreme mullet with short textured top and long back sections'
}


def get_style_prompt(style_name: str) -> str:
    key = (style_name or '').lower().strip()
    for name, prompt in STYLE_PROMPTS.items():
        if key == name or name in key or key in name:
            return prompt
    return f'a realistic modern hairstyle called {style_name}'
