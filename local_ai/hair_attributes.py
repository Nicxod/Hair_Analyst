"""Tiny local hair-texture classifier trained from Figaro 1K."""

from functools import lru_cache
from pathlib import Path

import numpy as np
import torch
from PIL import Image

MODEL_PATH = Path(__file__).with_name('models') / 'hair_attributes.pt'
METRICS_PATH = Path(__file__).with_name('models') / 'hair_attributes.metrics.json'
INPUT_SIZE = 96
LABELS = ('STRAIGHT HAIR', 'WAVY HAIR', 'CURLY HAIR', 'KINKY / COILY HAIR', 'BRAIDS', 'DREADLOCKS', 'SHORT HAIR')
MIN_PRODUCTION_ACCURACY = 0.55


class TinyHairTextureNet(torch.nn.Module):
    def __init__(self, classes=len(LABELS)):
        super().__init__()
        self.features = torch.nn.Sequential(
            torch.nn.Conv2d(3, 24, 3, padding=1), torch.nn.ReLU(), torch.nn.MaxPool2d(2),
            torch.nn.Conv2d(24, 48, 3, padding=1), torch.nn.ReLU(), torch.nn.MaxPool2d(2),
            torch.nn.Conv2d(48, 96, 3, padding=1), torch.nn.ReLU(), torch.nn.AdaptiveAvgPool2d(1),
        )
        self.classifier = torch.nn.Sequential(torch.nn.Flatten(), torch.nn.Linear(96, classes))

    def forward(self, value):
        return self.classifier(self.features(value))


@lru_cache(maxsize=1)
def load_texture_model():
    if not MODEL_PATH.is_file() or not METRICS_PATH.is_file():
        return None
    try:
        import json
        metrics = json.loads(METRICS_PATH.read_text(encoding='utf-8'))
        if float(metrics.get('best_validation_accuracy', 0)) < MIN_PRODUCTION_ACCURACY:
            return None
    except (OSError, ValueError, TypeError):
        return None
    payload = torch.load(MODEL_PATH, map_location='cpu')
    model = TinyHairTextureNet()
    model.load_state_dict(payload['model'])
    model.eval()
    return model


def predict_texture(image: Image.Image):
    model = load_texture_model()
    if model is None:
        return None
    resized = image.convert('RGB').resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    pixels = torch.from_numpy(np.asarray(resized)).permute(2, 0, 1).float().div(255)
    with torch.inference_mode():
        probabilities = torch.softmax(model(pixels.unsqueeze(0)), dim=1)[0]
    confidence, index = torch.max(probabilities, dim=0)
    return {'hair_type': LABELS[int(index)], 'confidence': round(float(confidence), 3)}
