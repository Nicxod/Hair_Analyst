import argparse
import json
import os
import random
from pathlib import Path

import numpy as np
import torch
from datasets import load_dataset
from PIL import Image, ImageEnhance
from torch.utils.data import DataLoader, Dataset

from local_ai.hair_segmenter import INPUT_SIZE, TinyHairUNet


class FigaroDataset(Dataset):
    def __init__(self, dataset, augment=False):
        self.dataset = dataset
        self.augment = augment

    def __len__(self):
        return len(self.dataset)

    def __getitem__(self, index):
        row = self.dataset[index]
        image = row['control_images'][0].convert('RGB')
        mask = row['target_image'].convert('L')
        image = image.resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
        mask = mask.resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.NEAREST)
        if self.augment and random.random() < 0.5:
            image = image.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            mask = mask.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if self.augment and random.random() < 0.25:
            image = ImageEnhance.Brightness(image).enhance(random.uniform(0.85, 1.15))
        image_tensor = torch.from_numpy(np.asarray(image).copy()).permute(2, 0, 1).float().div(255)
        mask_tensor = torch.from_numpy(np.asarray(mask).copy()).float().div(255).unsqueeze(0)
        return image_tensor, (mask_tensor > 0.5).float()


def dice_loss(logits, target):
    probability = torch.sigmoid(logits)
    intersection = (probability * target).sum(dim=(1, 2, 3))
    denominator = probability.sum(dim=(1, 2, 3)) + target.sum(dim=(1, 2, 3))
    return (1 - ((2 * intersection + 1) / (denominator + 1))).mean()


def dice_score(logits, target):
    with torch.no_grad():
        probability = torch.sigmoid(logits) > 0.5
        truth = target > 0.5
        intersection = (probability & truth).sum().item()
        total = probability.sum().item() + truth.sum().item()
        return (2 * intersection + 1) / (total + 1)


def main():
    parser = argparse.ArgumentParser(description='Train the local hair segmentation model on Figaro 1K.')
    parser.add_argument('--epochs', type=int, default=int(os.getenv('LOCAL_AI_TRAIN_EPOCHS', '6')))
    parser.add_argument('--batch-size', type=int, default=4)
    parser.add_argument('--limit', type=int, default=0, help='Use a smaller subset for a quick smoke test.')
    parser.add_argument('--output', type=Path, default=Path('local_ai/models/hair_segmenter.pt'))
    args = parser.parse_args()
    torch.set_num_threads(min(8, max(1, (os.cpu_count() or 2) - 1)))
    torch.manual_seed(42)
    random.seed(42)

    dataset = load_dataset('TsienDragon/figaro_hair_segmentation_1k')
    train_rows = dataset['train']
    test_rows = dataset['test']
    if args.limit:
        train_rows = train_rows.select(range(min(args.limit, len(train_rows))))
    train_loader = DataLoader(FigaroDataset(train_rows, augment=True), batch_size=args.batch_size, shuffle=True, num_workers=0)
    test_loader = DataLoader(FigaroDataset(test_rows), batch_size=args.batch_size, shuffle=False, num_workers=0)

    model = TinyHairUNet()
    optimizer = torch.optim.AdamW(model.parameters(), lr=2e-3, weight_decay=1e-4)
    bce = torch.nn.BCEWithLogitsLoss()
    best_score = 0.0
    history = []
    for epoch in range(1, args.epochs + 1):
        model.train()
        train_loss = 0.0
        for images, masks in train_loader:
            optimizer.zero_grad(set_to_none=True)
            logits = model(images)
            loss = bce(logits, masks) + dice_loss(logits, masks)
            loss.backward()
            optimizer.step()
            train_loss += loss.item()
        model.eval()
        score = 0.0
        batches = 0
        with torch.inference_mode():
            for images, masks in test_loader:
                score += dice_score(model(images), masks)
                batches += 1
        score /= max(1, batches)
        history.append({'epoch': epoch, 'train_loss': train_loss / max(1, len(train_loader)), 'test_dice': score})
        print(f'epoch={epoch}/{args.epochs} loss={history[-1]["train_loss"]:.4f} test_dice={score:.4f}', flush=True)
        if score >= best_score:
            best_score = score
            args.output.parent.mkdir(parents=True, exist_ok=True)
            torch.save({'model': model.state_dict(), 'input_size': INPUT_SIZE, 'test_dice': score}, args.output)

    metrics_path = args.output.with_suffix('.metrics.json')
    metrics_path.write_text(json.dumps({'dataset': 'TsienDragon/figaro_hair_segmentation_1k', 'history': history}, indent=2), encoding='utf-8')
    print(f'SAVED {args.output} best_test_dice={best_score:.4f}', flush=True)


if __name__ == '__main__':
    main()
