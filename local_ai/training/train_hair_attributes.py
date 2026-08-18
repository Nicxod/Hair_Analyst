"""Train a small CPU-friendly Figaro hair texture classifier.

Figaro's original ordering is used for its seven documented categories. The
split is made locally (rather than using the HF test split, whose sample ids
overlap the train split in the mirrored dataset).
"""

import json
import random
from pathlib import Path

import numpy as np
import torch
from datasets import load_dataset
from PIL import Image
from torch.utils.data import DataLoader, Dataset

from local_ai.hair_attributes import INPUT_SIZE, LABELS, TinyHairTextureNet

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / 'models' / 'hair_attributes.pt'
METRICS_PATH = ROOT / 'models' / 'hair_attributes.metrics.json'


def label_for_index(index: int) -> int:
    # Figaro 1K mirrors the original Figaro-1K ordering in 150-image blocks.
    return min(index // 150, len(LABELS) - 1)


class FigaroTextureDataset(Dataset):
    def __init__(self, rows, indices):
        self.rows, self.indices = rows, indices

    def __len__(self):
        return len(self.indices)

    def __getitem__(self, position):
        index = self.indices[position]
        image = self.rows[index]['control_images'][0].convert('RGB').resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
        pixels = torch.from_numpy(np.asarray(image)).permute(2, 0, 1).float().div(255)
        return pixels, label_for_index(index)


def run(epochs=5):
    random.seed(42)
    torch.manual_seed(42)
    torch.set_num_threads(max(1, min(6, (torch.get_num_threads() or 2))))
    rows = load_dataset('TsienDragon/figaro_hair_segmentation_1k', split='train')
    indices = list(range(len(rows)))
    random.shuffle(indices)
    split = int(len(indices) * 0.8)
    train_indices, validation_indices = indices[:split], indices[split:]
    train_loader = DataLoader(FigaroTextureDataset(rows, train_indices), batch_size=32, shuffle=True, num_workers=0)
    validation_loader = DataLoader(FigaroTextureDataset(rows, validation_indices), batch_size=64, shuffle=False, num_workers=0)

    model = TinyHairTextureNet()
    optimizer = torch.optim.AdamW(model.parameters(), lr=0.001, weight_decay=0.0001)
    criterion = torch.nn.CrossEntropyLoss()
    best_accuracy, best_state, history = 0.0, None, []
    for epoch in range(1, epochs + 1):
        model.train()
        total_loss = 0.0
        for pixels, labels in train_loader:
            optimizer.zero_grad(set_to_none=True)
            loss = criterion(model(pixels), labels)
            loss.backward()
            optimizer.step()
            total_loss += float(loss) * len(labels)
        model.eval()
        correct = total = 0
        with torch.inference_mode():
            for pixels, labels in validation_loader:
                prediction = model(pixels).argmax(dim=1)
                correct += int((prediction == labels).sum())
                total += len(labels)
        accuracy = correct / max(total, 1)
        row = {'epoch': epoch, 'train_loss': total_loss / len(train_indices), 'validation_accuracy': accuracy}
        history.append(row)
        print(row, flush=True)
        if accuracy >= best_accuracy:
            best_accuracy, best_state = accuracy, {key: value.cpu() for key, value in model.state_dict().items()}

    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    torch.save({'model': best_state, 'labels': LABELS}, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps({'dataset': 'TsienDragon/figaro_hair_segmentation_1k', 'samples': len(rows), 'classes': LABELS, 'best_validation_accuracy': best_accuracy, 'history': history}, indent=2), encoding='utf-8')
    print({'saved': str(MODEL_PATH), 'best_validation_accuracy': best_accuracy}, flush=True)


if __name__ == '__main__':
    run()
