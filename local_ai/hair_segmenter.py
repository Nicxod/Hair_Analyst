from functools import lru_cache
from pathlib import Path

import torch
from PIL import Image, ImageFilter


MODEL_PATH = Path(__file__).with_name('models') / 'hair_segmenter.pt'
INPUT_SIZE = 256


class DoubleConv(torch.nn.Module):
    def __init__(self, input_channels: int, output_channels: int):
        super().__init__()
        self.block = torch.nn.Sequential(
            torch.nn.Conv2d(input_channels, output_channels, 3, padding=1, bias=False),
            torch.nn.BatchNorm2d(output_channels),
            torch.nn.ReLU(inplace=True),
            torch.nn.Conv2d(output_channels, output_channels, 3, padding=1, bias=False),
            torch.nn.BatchNorm2d(output_channels),
            torch.nn.ReLU(inplace=True),
        )

    def forward(self, value):
        return self.block(value)


class TinyHairUNet(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.down1 = DoubleConv(3, 16)
        self.down2 = DoubleConv(16, 32)
        self.down3 = DoubleConv(32, 64)
        self.down4 = DoubleConv(64, 128)
        self.pool = torch.nn.MaxPool2d(2)
        self.bottleneck = DoubleConv(128, 192)
        self.up4 = torch.nn.ConvTranspose2d(192, 128, 2, stride=2)
        self.conv4 = DoubleConv(256, 128)
        self.up3 = torch.nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.conv3 = DoubleConv(128, 64)
        self.up2 = torch.nn.ConvTranspose2d(64, 32, 2, stride=2)
        self.conv2 = DoubleConv(64, 32)
        self.up1 = torch.nn.ConvTranspose2d(32, 16, 2, stride=2)
        self.conv1 = DoubleConv(32, 16)
        self.output = torch.nn.Conv2d(16, 1, 1)

    def forward(self, value):
        first = self.down1(value)
        second = self.down2(self.pool(first))
        third = self.down3(self.pool(second))
        fourth = self.down4(self.pool(third))
        center = self.bottleneck(self.pool(fourth))

        value = self.up4(center)
        value = self.conv4(torch.cat([value, fourth], dim=1))
        value = self.up3(value)
        value = self.conv3(torch.cat([value, third], dim=1))
        value = self.up2(value)
        value = self.conv2(torch.cat([value, second], dim=1))
        value = self.up1(value)
        value = self.conv1(torch.cat([value, first], dim=1))
        return self.output(value)


@lru_cache(maxsize=1)
def load_trained_segmenter():
    if not MODEL_PATH.is_file():
        return None
    payload = torch.load(MODEL_PATH, map_location='cpu')
    model = TinyHairUNet()
    model.load_state_dict(payload['model'])
    model.eval()
    return model


def predict_hair_mask(image: Image.Image, output_size: int) -> Image.Image | None:
    model = load_trained_segmenter()
    if model is None:
        return None
    original_size = image.size
    resized = image.convert('RGB').resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    pixels = torch.from_numpy(__import__('numpy').array(resized)).permute(2, 0, 1).float().div(255).unsqueeze(0)
    with torch.inference_mode():
        probability = torch.sigmoid(model(pixels))[0, 0]
    # Lower threshold retains fine hair contours on webcam images, where dark
    # strands often receive lower confidence than the smooth training masks.
    mask = (probability > 0.15).mul(255).byte().numpy()
    result = Image.fromarray(mask, mode='L').resize(original_size, Image.Resampling.BILINEAR)
    result = result.filter(ImageFilter.GaussianBlur(radius=2))
    return result.resize((output_size, output_size), Image.Resampling.BILINEAR)
