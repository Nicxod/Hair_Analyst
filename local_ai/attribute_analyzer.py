"""Small, fully local hair/face attribute estimator.

The segmentation network is trained on Figaro 1K.  The remaining attributes
are measured from that mask and a local OpenCV face detector; no image leaves
the machine.  These measurements are intentionally exposed in the API so the
UI can show confidence instead of presenting a guess as a medical fact.
"""

from functools import lru_cache

import numpy as np
from PIL import Image

from .hair_segmenter import predict_hair_mask
from .hair_attributes import predict_texture


def _pil_to_bgr(image: Image.Image):
    try:
        import cv2
    except ImportError:
        return None, None
    rgb = np.asarray(image.convert('RGB'))
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), cv2


@lru_cache(maxsize=1)
def _face_detector():
    try:
        import cv2
        cascade = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        detector = cv2.CascadeClassifier(cascade)
        return detector if not detector.empty() else None
    except ImportError:
        return None


@lru_cache(maxsize=1)
def _face_mesh():
    """Load MediaPipe's bundled face landmark graph entirely on the host."""
    try:
        import mediapipe as mp
        return mp.solutions.face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=True,
            min_detection_confidence=0.5,
        )
    except Exception:
        return None


def detect_face(image: Image.Image):
    frame, cv2 = _pil_to_bgr(image)
    detector = _face_detector()
    if frame is None or detector is None:
        return None
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = detector.detectMultiScale(gray, scaleFactor=1.08, minNeighbors=5, minSize=(60, 60))
    if len(faces) == 0:
        return None
    return max(faces, key=lambda item: item[2] * item[3])


def estimate_face(image: Image.Image) -> dict:
    frame, cv2 = _pil_to_bgr(image)
    mesh = _face_mesh()
    if frame is not None and cv2 is not None and mesh is not None:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = mesh.process(rgb)
        if result.multi_face_landmarks:
            points = result.multi_face_landmarks[0].landmark

            def point(index):
                return np.array([points[index].x * image.width, points[index].y * image.height])

            cheek_width = np.linalg.norm(point(234) - point(454))
            face_height = np.linalg.norm(point(10) - point(152))
            jaw_width = np.linalg.norm(point(172) - point(397))
            all_points = np.array([[landmark.x * image.width, landmark.y * image.height] for landmark in points])
            min_x, min_y = all_points.min(axis=0)
            max_x, max_y = all_points.max(axis=0)
            ratio = face_height / max(cheek_width, 1.0)
            jaw_ratio = jaw_width / max(cheek_width, 1.0)
            if ratio < 1.1:
                shape = 'ROUND FACE'
            elif ratio > 1.38:
                shape = 'OBLONG FACE'
            elif jaw_ratio < 0.68:
                shape = 'HEART FACE'
            elif ratio > 1.22:
                shape = 'OVAL FACE'
            else:
                shape = 'SQUARE FACE'
            jawline = 'SOFT JAWLINE' if jaw_ratio > 0.78 else 'ANGULAR JAWLINE'
            confidence = min(0.94, max(0.62, 0.9 - abs(ratio - 1.22) * 0.6))
            return {
                'face_shape': shape,
                'jawline_type': jawline,
                'confidence': round(confidence, 3),
                'face_ratio': round(ratio, 3),
                'jaw_ratio': round(jaw_ratio, 3),
                'face_bbox': [round(float(min_x)), round(float(min_y)), round(float(max_x - min_x)), round(float(max_y - min_y))],
                'landmark_model': 'MediaPipe Face Mesh (local)',
            }
    face = detect_face(image)
    if face is None:
        return {'face_shape': 'OVAL FACE', 'jawline_type': 'BALANCED JAWLINE', 'confidence': 0.35}
    x, y, width, height = [int(value) for value in face]
    ratio = width / max(height, 1)
    # A conservative proportion-based classifier.  It is a local visual
    # estimator, not a claim of clinical or biometric accuracy.
    if ratio >= 0.92:
        shape, jawline = 'ROUND FACE', 'SOFT JAWLINE'
    elif ratio <= 0.66:
        shape, jawline = 'OBLONG FACE', 'STRAIGHT JAWLINE'
    elif ratio <= 0.78:
        shape, jawline = 'RECTANGLE FACE', 'ANGULAR JAWLINE'
    elif ratio >= 0.84:
        shape, jawline = 'OVAL FACE', 'BALANCED JAWLINE'
    else:
        shape, jawline = 'HEART FACE', 'ANGULAR JAWLINE'
    confidence = min(0.92, max(0.52, 1.0 - abs(ratio - 0.78) * 0.8))
    return {
        'face_shape': shape,
        'jawline_type': jawline,
        'confidence': round(confidence, 3),
        'face_bbox': [x, y, width, height],
        'face_ratio': round(ratio, 3),
    }


def estimate_hair(image: Image.Image, description: str = '') -> dict:
    source = image.convert('RGB')
    mask = predict_hair_mask(source, max(source.size))
    if mask is None:
        return {'hair_type': _description_type(description), 'length': 'MEDIUM', 'confidence': 0.35}

    mask_array = np.asarray(mask.resize(source.size)).astype(np.uint8)
    pixels = np.asarray(source).astype(np.uint8)
    active = mask_array > 100
    coverage = float(active.mean())
    ys, xs = np.where(active)
    bbox_height = (ys.max() - ys.min()) / max(source.height, 1) if len(ys) else 0
    bbox_width = (xs.max() - xs.min()) / max(source.width, 1) if len(xs) else 0

    # Hair texture signal: local edge density in the learned hair region.
    texture_score = 0.0
    try:
        import cv2
        gray = cv2.cvtColor(pixels, cv2.COLOR_RGB2GRAY)
        edges = cv2.Canny(gray, 60, 140) > 0
        texture_score = float(edges[active].mean()) if active.any() else 0.0
    except ImportError:
        texture_score = 0.0

    desc_type = _description_type(description)
    learned_texture = predict_texture(source)
    explicit_straight = any(word in (description or '').lower() for word in ('lurus', 'straight'))
    if explicit_straight and desc_type == 'STRAIGHT HAIR':
        hair_type = 'STRAIGHT HAIR'
        texture_confidence = 0.78
    elif desc_type != 'STRAIGHT HAIR':
        hair_type = desc_type
        texture_confidence = 0.78
    elif learned_texture is not None:
        hair_type = learned_texture['hair_type']
        texture_confidence = learned_texture['confidence']
    elif texture_score > 0.22:
        hair_type = 'CURLY / TEXTURED HAIR'
        texture_confidence = 0.55
    elif texture_score > 0.13:
        hair_type = 'WAVY HAIR'
        texture_confidence = 0.5
    else:
        hair_type = 'STRAIGHT HAIR'
        texture_confidence = 0.48

    if bbox_height < 0.24 or bbox_width < 0.24:
        length = 'SHORT'
    elif bbox_height > 0.48:
        length = 'LONG'
    else:
        length = 'MEDIUM'
    confidence = min(0.9, max(0.48, texture_confidence))
    return {
        'hair_type': hair_type,
        'length': length,
        'confidence': round(confidence, 3),
        'mask_coverage': round(coverage, 4),
        'texture_score': round(texture_score, 4),
        'texture_model': 'Figaro TinyHairTextureNet (local)' if learned_texture else 'mask texture statistics (local)',
        'mask_bbox_ratio': [round(bbox_width, 3), round(bbox_height, 3)],
    }


def _description_type(description: str) -> str:
    text = (description or '').lower()
    if any(word in text for word in ('keriting', 'curly', 'kriting', 'coily')) and not any(
        phrase in text for phrase in ('tidak keriting', 'bukan keriting', 'tidak curly', 'tanpa keriting')
    ):
        return 'CURLY HAIR'
    if any(word in text for word in ('bergelombang', 'wavy', 'gelombang')):
        return 'WAVY HAIR'
    if any(word in text for word in ('lurus', 'straight')):
        return 'STRAIGHT HAIR'
    if any(word in text for word in ('tipis', 'fine', 'lepek')):
        return 'FINE / LOW-VOLUME HAIR'
    if any(word in text for word in ('tebal', 'thick', 'mengembang')):
        return 'THICK HAIR'
    return 'STRAIGHT HAIR'


def analyze_view(image: Image.Image, description: str = '') -> dict:
    face = estimate_face(image)
    hair = estimate_hair(image, description)
    return {**face, **hair}
