"""Build relief, normal and ORM maps from the segmented scan. One group per run."""
import json
from pathlib import Path

import cv2 as cv
import numpy as np
from scipy.spatial import cKDTree


# Roughness and metal fraction. These are artistic estimates, not measurements.
FINISH = dict(linen=(.81, 0), velvet=(.94, 0), flesh=(.58, 0), wood=(.64, 0),
              stone=(.86, 0), iron=(.46, .65), leather=(.52, 0), bristle=(.76, 0),
              glaze=(.41, 0))

# Landmarks on the 950 px study of half.png[3145:4895, :1800].
# Each lobe has a centre, two radii, a tilt and a height in study pixels.
# Pins locate the lines of contact with the panel, including overlaps.
FIRST = {
    'devil-pillow': (
        [(190, 790, 171, 72, 7, 27), (115, 747, 51, 46, -12, 43),
         (209, 748, 88, 48, -7, 45), (306, 741, 113, 34, 7, 28),
         (276, 610, 125, 84, 29, 62), (184, 516, 59, 50, 12, 54),
         (154, 623, 21, 92, 9, 57), (208, 635, 23, 105, 30, 65)],
        dict(linen=[(172, 500), (201, 758)], flesh=[(203, 543), (148, 703),
             (102, 745), (270, 747), (401, 757)], velvet=[(231, 581), (315, 627),
             (302, 711), (174, 828), (151, 850)], leather=[(436, 721)]),
        [(60, 802, 208, 859), (208, 859, 332, 840), (418, 748, 468, 752)]),
    'pillar-biter': (
        [(119, 383, 46, 244, 0, 44), (53, 375, 43, 42, 0, 54),
         (81, 464, 69, 42, 41, 59), (139, 423, 54, 28, -26, 63),
         (123, 584, 80, 39, 8, 34)],
        dict(wood=[(116, 292), (103, 377), (124, 449)], linen=[(63, 460), (170, 378)],
             velvet=[(84, 223), (54, 536)], flesh=[(54, 371), (129, 418)],
             stone=[(87, 588), (93, 608)]),
        [(55, 598, 114, 624)]),
    'fire-water': (
        [(332, 167, 40, 48, 24, 45), (299, 257, 58, 92, 12, 49),
         (244, 281, 19, 99, 12, 42), (358, 273, 19, 90, -6, 35),
         (309, 424, 89, 160, -6, 47), (379, 422, 37, 68, -10, 29)],
        dict(linen=[(320, 148), (291, 248), (294, 381), (339, 486), (269, 461)],
             iron=[(270, 395), (289, 428), (213, 319)], flesh=[(344, 175), (233, 347)],
             wood=[(394, 435)], velvet=[(337, 542)], leather=[(421, 563)]),
        [(259, 541, 374, 549), (379, 562, 447, 572)]),
    'brick-wall': (
        [(748, 351, 39, 45, 24, 40), (661, 413, 64, 92, 43, 57),
         (638, 537, 71, 122, 25, 49), (689, 486, 29, 106, 32, 64),
         (539, 646, 26, 97, 35, 33), (692, 619, 23, 95, 8, 37)],
        dict(iron=[(646, 412), (674, 388), (694, 548), (711, 536)],
             linen=[(620, 491), (609, 578), (683, 492), (715, 425), (684, 656)],
             leather=[(754, 348), (695, 723)], flesh=[(527, 659), (708, 587), (653, 574)]),
        [(492, 708, 536, 734), (669, 741, 736, 724), (781, 341, 760, 390)]),
    'sow-bung': (
        [(564, 186, 133, 143, 21, 45), (704, 218, 130, 70, -13, 61),
         (567, 243, 79, 35, 9, 67), (544, 316, 63, 44, 10, 37),
         (541, 405, 67, 34, -16, 34), (428, 252, 22, 77, 1, 25)],
        dict(wood=[(516, 160), (587, 135), (575, 83), (474, 214)],
             bristle=[(431, 245), (560, 238), (720, 209), (522, 403), (678, 307)],
             glaze=[(519, 321), (545, 349), (576, 305)]),
        [(411, 328, 454, 327), (464, 293, 532, 332), (510, 347, 586, 362),
         (478, 458, 504, 474), (539, 460, 575, 465), (632, 352, 665, 319)]),
}


def blur(a, radius):
    return cv.GaussianBlur(a, (0, 0), radius)


def unit(a):
    return np.clip(a, 0, 1)


def surface(out, scene, recipe, cut, contact):
    lobes, seeds, contacts = recipe
    left, top, width, height = scene['box']
    scale = 6895 / 1600 * 950 / 1800
    w, h = round(width * 3.6), round(height * 3.6)
    img = cv.resize(cut, (w, h), interpolation=cv.INTER_AREA)
    mask = (img[:, :, 3] > 110).astype(np.uint8)
    edge = cv.distanceTransform(mask, cv.DIST_L2, 5)
    y, x = np.indices((h, w), np.float32)
    x = (left + x * width / w) * scale
    y = (top + y * height / h - 3145 * 1600 / 6895) * scale
    # Classify by proximity in position and bilateral-filtered CIELAB colour.
    lab = cv.cvtColor(cv.bilateralFilter(img[:, :, :3], 9, 24, 5), cv.COLOR_BGR2LAB)
    features = np.dstack((x / 75, y / 75, lab / np.array([65, 20, 22])))
    samples, values = [], []
    # Coat weight and cloth sheen belong to the material, not the paint colour.
    coat = dict(leather=.52, iron=.38, glaze=.84, wood=.28, flesh=.14)
    nap = dict(velvet=.94, linen=.57, bristle=.43)
    for name, points in seeds.items():
        for px, py in points:
            i, j = np.unravel_index(np.argmin((x-px)**2 + (y-py)**2 + 1e6*(1-mask)), mask.shape)
            samples.append(features[i, j])
            values.append((*FINISH[name], coat.get(name,.045), nap.get(name,0)))
    d, idx = cKDTree(samples).query(features, k=3)
    weights = np.exp(-3 * (d - d[:, :, :1]))
    weights /= weights.sum(axis=2, keepdims=True)
    rough, metal, varnish, sheen = np.einsum('hwk,hwkc->chw', weights, np.asarray(values)[idx])
    # The scorch on the apron has almost the same colours as the tongs.
    if scene['id'] == 'fire-water':
        tongs = (np.abs(x - (.76*y - 28)) < 17) & (y < 444) & (lab[:, :, 0] < 120)
        metal[~tongs] = 0
        rough[~tongs] = np.maximum(.65, rough[~tongs])
        varnish[~tongs] = np.minimum(.16, varnish[~tongs])
    shape = np.zeros_like(x)
    for cx, cy, rx, ry, degrees, peak in lobes:
        a = np.deg2rad(degrees)
        u = ((x-cx)*np.cos(a) + (y-cy)*np.sin(a))/rx
        v = ((y-cy)*np.cos(a) - (x-cx)*np.sin(a))/ry
        np.maximum(shape, peak * unit(1-u*u-v*v)**.68, out=shape)
    pin = np.ones_like(x)
    for ax, ay, bx, by in contacts:
        dx, dy = bx-ax, by-ay
        t = unit(((x-ax)*dx + (y-ay)*dy)/(dx*dx + dy*dy))
        pin = np.minimum(pin, unit((np.hypot(x-ax-t*dx, y-ay-t*dy)-5)/26))
    # Resolve sculpted forms on the mesh. Keep paint ridges in tangent space.
    light = lab[:, :, 0].astype(np.float32)/255
    fold = blur(light, 2) - blur(light, 13)
    grain = cv.cvtColor(img[:, :, :3], cv.COLOR_BGR2GRAY).astype(np.float32)/255 - blur(light, 2)
    body = (.78*shape + 12*unit(edge/27) + 15*fold) * unit(edge/13) * pin
    # The brick wall hides the sow. Roll her relief into the cut without
    # adding contact shade on the bricks in front of her.
    if scene['id'] == 'sow-bung':
        ramp = unit(np.maximum((710-x)/164, (y-325)/48))
        body *= ramp*ramp*(3-2*ramp)
    relief = unit(blur(body, 3) / 70)
    # Bake contact on the receiving panel. The soft skirt follows actual support points.
    left_px, top_px = round(left*2), round(top*2)
    foot = cv.resize(mask * (1-pin), (round(width*2),round(height*2)), interpolation=cv.INTER_AREA)
    region = contact[top_px:top_px+foot.shape[0],left_px:left_px+foot.shape[1]]
    np.maximum(region, foot, out=region)
    gy, gx = np.gradient((fold*5 + grain*2.1) * unit(edge/6))
    normal = np.dstack((-gx, gy, np.ones_like(x)))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    cavity = unit(1 + .74*fold - .12*np.exp(-edge/6))
    orm = np.dstack((cavity, unit(rough - .3*fold + .22*grain), metal))
    coat_map = np.dstack((varnish, unit(rough*.75), np.zeros_like(sheen)))
    fibres = sheen[...,None] * (.32 + .68*img[:, :, 2::-1]/255)
    for name, data in [('normal', .5+.5*normal), ('orm', orm), ('height', relief),
                       ('finish', coat_map), ('nap', fibres)]:
        if name == 'height':
            data = cv.resize(data, (w//3, h//3), interpolation=cv.INTER_AREA)
        else:
            if name in ('finish', 'nap'):
                data = cv.resize(data,(w//2,h//2),interpolation=cv.INTER_AREA)
            data = data[:, :, ::-1]
        if not cv.imwrite(str(out / f"{scene['id']}-{name}.png"), np.rint(data*255).astype(np.uint8)):
            raise OSError(name)


def batch(site, work, recipes):
    out = site / 'surfaces'
    out.mkdir(exist_ok=True)
    scenes = {s['id']: s for s in json.loads((site/'data.json').read_text())['scenes']}
    contact = np.zeros((2272,3200), np.float32)
    for key, recipe in recipes.items():
        surface(out, scenes[key], recipe, cv.imread(str(work/'cutpng'/f'{key}.png'), -1),contact)
    coverage = .52*blur(contact, 5) + .48*blur(contact, 17)
    if not cv.imwrite(str(out/'contact.png'),np.rint((1-coverage)*255).astype(np.uint8)):
        raise OSError('contact')


if __name__ == '__main__':
    import sys
    batch(Path(__file__).resolve().parent/'paint', Path(sys.argv[1]), FIRST)
