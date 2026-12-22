"""Build local detail assets from a completed handoff run. See docs/toys/dwaasheid.md."""
import os
from pathlib import Path
import runpy
import subprocess
import sys

import cv2
import numpy as np
from surfaces import FIRST, batch


def tiles(plate, out):
    # Reuse the exact removal mask. Never restore a lifted figure.
    w, h = 1024, 1040
    size = (10 * w, 7 * h)
    scan = np.memmap(plate['WORK'] + '/full.npy.raw', np.uint8, 'r',
                     shape=(plate['FH'], plate['FW'], 3))
    detail = cv2.resize(scan, size, interpolation=cv2.INTER_AREA)
    fill = cv2.resize(plate['up'].clip(0, 255).astype(np.uint8), size,
                      interpolation=cv2.INTER_CUBIC)
    alpha = cv2.resize(plate['f'], size, interpolation=cv2.INTER_LINEAR)
    pad = 8
    for y in range(7):
        for x in range(10):
            x0, y0 = x*w - pad, y*h - pad
            x1, y1 = x0 + w + 2*pad, y0 + h + 2*pad
            region = np.s_[max(0, y0):y1, max(0, x0):x1]
            a = alpha[region][..., None]
            rgb = (detail[region]*(1-a) + fill[region]*a).astype(np.uint8)
            # Overlap keeps the filters on adjacent patches in agreement.
            rgb = cv2.copyMakeBorder(rgb, max(0, -y0), max(0, y1-size[1]),
                                     max(0, -x0), max(0, x1-size[0]), cv2.BORDER_REPLICATE)
            if not cv2.imwrite(str(out / f'{x}-{y}.webp'), rgb, [cv2.IMWRITE_WEBP_QUALITY, 88]):
                raise OSError('Could not write tile')


if __name__ == '__main__':
    pipeline = Path(sys.argv[1]).resolve() / 'pipeline'
    site = Path(__file__).resolve().parent / 'paint'
    out = site / 'tiles'
    out.mkdir(parents=True, exist_ok=True)
    os.environ.update(DW_WORK=str(Path(sys.argv[2]).resolve()), DW_SITE=str(site),
                      DW_CUTMAX='3000', DW_GROUNDW='4096', PYTHONDONTWRITEBYTECODE='1')
    for step in ['compose', 'depth', 'ground', 'build', 'relief', 'cover', 'sheet2']:
        if step == 'ground':
            tiles(runpy.run_path(str(pipeline / 'ground.py')), out)
        else:
            subprocess.run([sys.executable, pipeline / (step + '.py')], check=True)
    batch(site, Path(sys.argv[2]), FIRST)
