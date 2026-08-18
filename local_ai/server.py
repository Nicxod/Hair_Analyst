import base64
import io
import os
import zlib
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from json import dumps, loads
from pathlib import Path

# Windows-friendly Hugging Face download mode. Xet can leave a zero-byte lock
# when a previous model download is interrupted.
os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
os.environ.setdefault('HF_HUB_ENABLE_HF_TRANSFER', '0')

import torch
from PIL import Image, ImageChops, ImageDraw, ImageFilter

from .attribute_analyzer import analyze_view, estimate_face
from .hair_attributes import METRICS_PATH, MIN_PRODUCTION_ACCURACY, MODEL_PATH as HAIR_ATTRIBUTES_MODEL_PATH
from .hair_segmenter import MODEL_PATH, predict_hair_mask
from .ranker import rank_styles
from .styles import get_style_prompt

HOST = os.getenv('LOCAL_AI_HOST', '127.0.0.1')
PORT = int(os.getenv('LOCAL_AI_PORT', '8000'))
MODEL_ID = os.getenv('LOCAL_AI_MODEL_ID', 'stable-diffusion-v1-5/stable-diffusion-inpainting')
IMAGE_SIZE = int(os.getenv('LOCAL_AI_IMAGE_SIZE', '384' if not torch.cuda.is_available() else '512'))
INFERENCE_STEPS = int(os.getenv('LOCAL_AI_STEPS', '16' if not torch.cuda.is_available() else '25'))


@lru_cache(maxsize=1)
def get_pipeline():
    from diffusers import StableDiffusionInpaintPipeline

    dtype = torch.float16 if torch.cuda.is_available() else torch.float32
    pipe = StableDiffusionInpaintPipeline.from_pretrained(
        MODEL_ID,
        torch_dtype=dtype,
        variant='fp16',
        use_safetensors=True,
        safety_checker=None,
    )
    if torch.cuda.is_available():
        pipe.enable_model_cpu_offload()
        pipe.enable_attention_slicing()
    else:
        pipe.to('cpu')
    return pipe


def decode_image(data_url: str) -> Image.Image:
    if not data_url or ';base64,' not in data_url:
        raise ValueError('Foto harus berupa data URL base64.')
    encoded = data_url.split(';base64,', 1)[1]
    image = Image.open(io.BytesIO(base64.b64decode(encoded))).convert('RGB')
    return image


def crop_to_square(image: Image.Image) -> Image.Image:
    """Make the SD canvas square without stretching the user's face."""
    width, height = image.size
    if width == height:
        return image
    if width > height:
        left = (width - height) // 2
        return image.crop((left, 0, left + height, height))
    top = (height - width) // 2
    return image.crop((0, top, width, top + width))


def encode_image(image: Image.Image) -> str:
    output = io.BytesIO()
    image.save(output, format='JPEG', quality=90)
    return 'data:image/jpeg;base64,' + base64.b64encode(output.getvalue()).decode('ascii')


def analyze_locally(payload: dict) -> dict:
    """Analyze the received views locally and rank styles from measurements."""
    view_inputs = {
        'front': payload.get('frontImage'),
        'left': payload.get('leftImage'),
        'right': payload.get('rightImage'),
        'tied': payload.get('tiedImage'),
    }
    view_analysis = {}
    for view_name, data_url in view_inputs.items():
        if not data_url:
            view_analysis[view_name] = {'received': False}
            continue
        image = crop_to_square(decode_image(data_url)).resize((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.LANCZOS)
        learned_mask = predict_hair_mask(image, IMAGE_SIZE)
        mask = learned_mask or create_hair_mask(IMAGE_SIZE)
        bbox = mask.getbbox()
        coverage = sum(1 for value in mask.getdata() if value > 100) / (IMAGE_SIZE * IMAGE_SIZE)
        view_analysis[view_name] = {
            **analyze_view(image, payload.get('hairDescription', '')),
            'received': True,
            'hair_mask_coverage': round(coverage, 4),
            'hair_bbox': list(bbox) if bbox else None,
        }
    front_metrics = view_analysis.get('front', {})
    profile = {**front_metrics, 'description': payload.get('hairDescription', '')}
    ranked = rank_styles(profile, payload.get('gender', 'male'))
    coverage = front_metrics.get('hair_mask_coverage', front_metrics.get('mask_coverage', 0.0))
    hair_type = front_metrics.get('hair_type', 'STRAIGHT HAIR')
    face_shape = front_metrics.get('face_shape', 'OVAL FACE')
    jawline = front_metrics.get('jawline_type', 'BALANCED JAWLINE')
    length = front_metrics.get('length', 'MEDIUM')
    return {
        'face_shape': face_shape,
        'jawline_type': jawline,
        'hair_type': hair_type,
        'best_features': [face_shape, jawline, hair_type],
        'hair_guide': {'sides': 'TAPER / FADE', 'length_top': f'{length} (berdasarkan foto)', 'styling': 'MATTE CLAY / HAIR POWDER'},
        **ranked,
        'quick_tips': ['BLOW DRY FOR VOLUME', 'USE MATTE PRODUCTS', 'KEEP TOP LIGHT & TEXTURED'],
        'key_takeaway': 'KEEP SIDES CLEAN & TAPERED. KEEP TOP MEDIUM AND TEXTURED.',
        'local_model': 'Figaro hair segmenter + OpenCV face proportions + local hairstyle ranker',
        'analysis_confidence': front_metrics.get('confidence', 0.35),
        'hair_mask_coverage': round(coverage, 4),
        'views_analyzed': [name for name, result in view_analysis.items() if result.get('received')],
        'view_analysis': view_analysis,
    }


def create_hair_mask(size: int) -> Image.Image:
    # Fallback mask for photos where no face landmarks are found.
    mask = Image.new('L', (size, size), 0)
    draw = ImageDraw.Draw(mask)
    points = [
        (int(size * 0.06), int(size * 0.32)), (int(size * 0.14), int(size * 0.17)),
        (int(size * 0.3), int(size * 0.06)), (int(size * 0.7), int(size * 0.06)),
        (int(size * 0.88), int(size * 0.17)), (int(size * 0.94), int(size * 0.32)),
        (int(size * 0.82), int(size * 0.37)), (int(size * 0.18), int(size * 0.37)),
    ]
    draw.polygon(points, fill=255)
    return mask.filter(ImageFilter.GaussianBlur(radius=3))


def get_hair_mask(source: Image.Image, style_name: str = '') -> Image.Image:
    """Create an identity-safe mask that excludes eyes, nose, mouth and cheeks."""
    learned = predict_hair_mask(source, IMAGE_SIZE)
    face = estimate_face(source)
    bbox = face.get('face_bbox') if face else None
    if not bbox or bbox[2] < 30 or bbox[3] < 30:
        return (learned or create_hair_mask(IMAGE_SIZE)).filter(ImageFilter.GaussianBlur(radius=2))

    left, top, width, height = [int(value) for value in bbox]
    style_key = (style_name or '').lower()
    # Give the generator room to change the silhouette, while ending above the
    # eyes so facial identity stays outside the editable region.
    crown_extension = 0.82 if any(word in style_key for word in ('quiff', 'spiky', 'afro')) else 0.62
    lower_extension = 0.52 if any(word in style_key for word in ('middle', 'curtain', 'long', 'mullet')) else 0.42
    allowed = Image.new('L', (IMAGE_SIZE, IMAGE_SIZE), 0)
    draw = ImageDraw.Draw(allowed)
    pad_x = int(width * 0.38)
    top_y = max(0, int(top - height * crown_extension))
    bottom_y = min(IMAGE_SIZE, int(top + height * lower_extension))
    draw.rounded_rectangle((max(0, left - pad_x), top_y, min(IMAGE_SIZE, left + width + pad_x), bottom_y), radius=28, fill=255)

    # Use the learned contour as a soft guide, but keep the larger safe region
    # so a new hairstyle is not constrained to the user's original silhouette.
    learned_contour = (learned or create_hair_mask(IMAGE_SIZE)).filter(ImageFilter.MaxFilter(41))
    candidate = ImageChops.lighter(learned_contour, allowed)
    return candidate.filter(ImageFilter.GaussianBlur(radius=3))


def generate_try_on(image_data_url: str, style_name: str, gender: str) -> str:
    source = crop_to_square(decode_image(image_data_url)).resize((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.LANCZOS)
    # Keep the positive prompt deliberately short: SD 1.5's CLIP encoder has
    # a 77-token limit. A truncated prompt was silently dropping the hairstyle
    # description and made the output look like the original messy hair.
    compact_style = ' '.join(get_style_prompt(style_name).replace(',', '').split()[:7])
    prompt = (
        f'Photorealistic same {"woman" if gender == "female" else "man"}, exact face identity unchanged. '
        f'Edit hair only and visibly change the hair silhouette: {compact_style}. Natural hair, no text.'
    )
    negative = 'different person, new face, altered identity, beautified face, changed eyes, changed nose, changed mouth, changed jaw, distorted face, hat, text, logo, cartoon, plastic hair, ponytail, bun'
    # A distinct deterministic seed per hairstyle prevents every card from
    # converging to the same hair texture while keeping refreshes repeatable.
    style_seed = 1000 + (zlib.crc32((style_name or 'default').encode('utf-8')) % 2_000_000_000)
    result = get_pipeline()(
        prompt=prompt,
        negative_prompt=negative,
        image=source,
        mask_image=get_hair_mask(source, style_name),
        strength=float(os.getenv('LOCAL_AI_INPAINT_STRENGTH', '0.80')),
        guidance_scale=7.0,
        num_inference_steps=INFERENCE_STEPS,
        generator=torch.Generator(device='cpu').manual_seed(style_seed),
    ).images[0]
    return encode_image(result)


def model_cache_ready() -> bool:
    try:
        snapshot_root = Path(os.getenv('HF_HOME', Path.home() / '.cache' / 'huggingface')) / 'hub'
        model_folder = 'models--' + MODEL_ID.replace('/', '--')
        snapshots = snapshot_root / model_folder / 'snapshots'
        required = (
            'model_index.json',
            'text_encoder/config.json',
            'text_encoder/model.fp16.safetensors',
            'unet/config.json',
            'unet/diffusion_pytorch_model.fp16.safetensors',
            'vae/config.json',
            'vae/diffusion_pytorch_model.fp16.safetensors',
        )
        return any(all((snapshot / item).is_file() and (snapshot / item).stat().st_size > 0
                       for item in required)
                   for snapshot in snapshots.glob('*'))
    except Exception:
        return False


class Handler(BaseHTTPRequestHandler):
    def _send(self, status: int, body: dict):
        payload = dumps(body).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.end_headers()

    def do_POST(self):
        if self.path not in ('/api/try-on', '/api/analyze'):
            return self._send(404, {'error': 'Not found'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length > 15 * 1024 * 1024:
                raise ValueError('Foto terlalu besar. Maksimal 15 MB.')
            payload = loads(self.rfile.read(length))
            if self.path == '/api/analyze':
                return self._send(200, {'analysis': analyze_locally(payload), 'engine': 'local-hybrid-analyzer'})
            result = generate_try_on(payload['imageDataUrl'], payload.get('styleName', ''), payload.get('gender', 'male'))
            return self._send(200, {'imageDataUrl': result, 'engine': 'local-sd-inpainting'})
        except Exception as error:
            print(f'Local AI error: {error}')
            return self._send(500, {'error': str(error)})

    def do_GET(self):
        if self.path == '/api/health':
            try:
                import diffusers
                import transformers
                return self._send(200, {
                    'ok': True,
                    'engine': 'local-sd-inpainting',
                    'model': MODEL_ID,
                    'torch': torch.__version__,
                    'cuda_available': torch.cuda.is_available(),
                    'cuda_device': torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,
                    'diffusers': diffusers.__version__,
                    'transformers': transformers.__version__,
                    'model_ready': model_cache_ready(),
                    'hair_segmenter_ready': MODEL_PATH.is_file(),
                    'hair_attributes_ready': HAIR_ATTRIBUTES_MODEL_PATH.is_file() and _hair_attributes_ready(),
                })
            except Exception as error:
                return self._send(500, {'ok': False, 'error': str(error)})
        return self._send(404, {'error': 'Not found'})


def _hair_attributes_ready():
    try:
        from json import loads as json_loads
        metrics = json_loads(METRICS_PATH.read_text(encoding='utf-8'))
        return float(metrics.get('best_validation_accuracy', 0)) >= MIN_PRODUCTION_ACCURACY
    except (OSError, ValueError, TypeError):
        return False


if __name__ == '__main__':
    print(f'Local HairAnalyst AI: http://{HOST}:{PORT} using {MODEL_ID}', flush=True)
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
