"""Make a vivid copy of each muted sketch by raising the saturation of its
colored areas. The dark outlines and the white paper are left alone."""
import sys, os, colorsys
import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
CAP, GAIN = 0.92, 3.4
for name in sorted(os.listdir(src)):
    if not name.endswith('.png'):
        continue
    rgb = np.asarray(Image.open(os.path.join(src, name)).convert('RGB')).astype(float) / 255
    mx, mn = rgb.max(-1), rgb.min(-1)
    v = mx
    s = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    target = CAP * np.tanh(GAIN * s / CAP)
    # 0 on the ink outlines (dark), 1 on the washes
    t = np.clip((v - 0.25) / 0.25, 0, 1)
    w = t * t * (3 - 2 * t)
    s2 = s + (target - s) * w
    # Same hue and value with the new saturation: scale each channel's distance from the max
    scale = np.where(s > 1e-6, s2 / np.maximum(s, 1e-6), 1)
    out = mx[..., None] - (mx[..., None] - rgb) * scale[..., None]
    Image.fromarray((np.clip(out, 0, 1) * 255).round().astype('uint8')).save(os.path.join(dst, name), optimize=True)
    print(name)
