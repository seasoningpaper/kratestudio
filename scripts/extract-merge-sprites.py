"""Isolate the existing atlas sprites without changing their artwork.
Requires Pillow, numpy, scipy. Run with --check to verify committed assets.
"""
from pathlib import Path
from io import BytesIO
import json
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import ConvexHull

root = Path(__file__).resolve().parents[1] / 'games/merge'
pixels = np.array(Image.open(root / 'characters-r12.webp').convert('RGBA'))
alpha = pixels[:, :, 3]
labels, _ = ndimage.label(alpha > 16)
owners = np.zeros_like(labels)
found = set()
for label, region in enumerate(ndimage.find_objects(labels), 1):
    if region is None or np.sum(labels[region] == label) <= 500:
        continue
    y, x = ndimage.center_of_mass(labels == label)
    level = int(y // 418) * 3 + int(x // 418)
    assert level not in found
    found.add(level)
    owners[labels == label] = level + 1
assert found == set(range(9))
# Preserve the original antialiased fringe; assign detached expression marks
# to the nearest character instead of cutting across fixed grid boundaries.
distance, nearest = ndimage.distance_transform_edt(owners == 0, return_indices=True)
owners = owners[tuple(nearest)]
frames = []
checks = '--check' in sys.argv
for level in range(9):
    mask = (owners == level + 1) & ((alpha > 16) | (distance < 4)) & (alpha > 0)
    y, x = np.where(mask)
    x0, y0, x1, y1 = int(x.min()), int(y.min()), int(x.max() + 1), int(y.max() + 1)
    isolated = pixels[y0:y1, x0:x1].copy()
    isolated[~mask[y0:y1, x0:x1]] = 0
    image = Image.new('RGBA', (x1-x0+4, y1-y0+4))
    image.paste(Image.fromarray(isolated), (2, 2))
    output = BytesIO()
    image.save(output, format='PNG', optimize=True)
    target = root / 'faces-r13' / f'{level}.png'
    if checks:
        assert target.read_bytes() == output.getvalue(), f'Wrong sprite pixels: {level}'
    else:
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(output.getvalue())
    # Use the connected head silhouette, excluding detached expression marks.
    component, count = ndimage.label(np.array(image)[:, :, 3] > 16)
    sizes = np.bincount(component.ravel()); sizes[0] = 0
    yy, xx = np.where(component == sizes.argmax())
    points = np.column_stack((xx + .5, yy + .5))
    points = points[ConvexHull(points).vertices]
    # A convex, bounded-cost outline keeps collisions stable on mobile.
    while len(points) > 32:
        before, after = np.roll(points, 1, axis=0), np.roll(points, -1, axis=0)
        area = abs((points[:, 0]-before[:, 0])*(after[:, 1]-points[:, 1]) -
                   (points[:, 1]-before[:, 1])*(after[:, 0]-points[:, 0]))
        points = np.delete(points, area.argmin(), axis=0)
    points = (points - [image.width / 2, image.height / 2]) / (max(image.size) / 2)
    nxt = np.roll(points, -1, axis=0)
    cross = points[:, 0]*nxt[:, 1] - nxt[:, 0]*points[:, 1]
    centre = ((points+nxt)*cross[:, None]).sum(axis=0) / (3*cross.sum())
    frames.append(dict(src=f'/games/merge/faces-r13/{level}.png', w=image.width, h=image.height,
                       vertices=np.round(points-centre, 6).tolist(),
                       offset=np.round(-centre, 6).tolist()))
manifest = 'export const FRAMES=' + json.dumps(frames, separators=(',', ':')) + ';\n'
if checks:
    assert (root / 'sprites-r13.mjs').read_text() == manifest
else:
    (root / 'sprites-r13.mjs').write_text(manifest)
print('Verified all 9 isolated sprites and their centred dimensions.' if checks else 'Extracted 9 isolated sprites.')
