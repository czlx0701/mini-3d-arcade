"""Bake Head v3 offsets and portrait UVs for this specific character."""

import sys
from pathlib import Path
import numpy as np
from gnm.shape import semantic_sampler as ss

d = np.load(sys.argv[1])
sampler = ss.IdentitySampler()
ids = sampler.sample_identity(
    ss.Gender.FEMALE, ss.Ethnicity.ASIAN, 100, rng=np.random.default_rng(32)
).mean(0)
v = 1000 * (
    d["template_vertex_positions"]
    + np.einsum("i,ijk->jk", ids, d["vertex_identity_basis"])
)
g = dict(zip(d["vertex_group_names"], d["vertex_groups"].astype(bool)))
k = np.loadtxt(Path(ss.__file__).parent / "data/landmarks/head_sparse_68.txt")
l = (v[k[:, ::2].astype(int)] * k[:, 1::2, None]).sum(1)

import struct
from scipy.interpolate import RBFInterpolator

target = np.array(
    [
        (423, 477),
        (466, 458),
        (503, 456),
        (552, 465),
        (587, 484),
        (679, 484),
        (714, 465),
        (763, 456),
        (800, 458),
        (843, 477),
        (633, 519),
        (633, 579),
        (633, 619),
        (635, 655),
        (568, 672),
        (600, 675),
        (635, 690),
        (669, 675),
        (702, 672),
        (464, 535),
        (500, 512),
        (544, 512),
        (571, 547),
        (544, 549),
        (499, 546),
        (695, 547),
        (722, 512),
        (766, 512),
        (802, 535),
        (767, 546),
        (722, 549),
        (545, 754),
        (574, 747),
        (605, 735),
        (635, 739),
        (665, 735),
        (696, 747),
        (725, 754),
        (699, 773),
        (674, 786),
        (635, 793),
        (596, 786),
        (571, 773),
    ]
)


def project(p):
    x, y, z = p.T
    return np.c_[633 + x * 3.63, 530 - (y - 302) * 3.36 - np.maximum(y - 302, 0) * 0.71]


q = l[17:60]
uv = project(v) + RBFInterpolator(
    q, target - project(q), kernel="gaussian", epsilon=0.048, smoothing=0.035, degree=-1
)(v)
x, y, z = v.T
pos = np.c_[uv[:, 0] - 633, 905 - uv[:, 1], (z - 22) * 3.18]
mix = np.clip((z - 40) / 38, 0, 1) * np.clip((907 - uv[:, 1]) / 17, 0, 1)

mix *= np.clip((278 - np.abs(uv[:, 0] - 633)) / 53, 0, 1) * np.clip(
    (259 - (302 - y) * 1.88 - np.abs(x) * 1.38) / 32, 0, 1
)
width = np.interp(
    uv[:, 1], [530, 690, 762, 810, 870, 905], [246, 223, 197, 161, 100, 27]
)
mix *= np.clip((width - np.abs(pos[:, 0])) / 42, 0, 1)
mix[g["ears"]] = 0
neck = np.clip((216 - y) / 38, 0, 1) * np.clip((94 - z) / 45, 0, 1)
pos[:, 0] *= 1 - 0.38 * neck
pos[:, 2] *= 1 - 0.3 * neck
taper = np.clip((205 - y) / 27, 0, 1) * np.clip((99 - z) / 42, 0, 1)
pos[:, 0] *= 1 - 0.43 * taper
pos[:, 2] *= 1 - 0.44 * taper
# Keep frontal landmarks intact while rounding the mandibular angle.
profile = np.clip((350 - y) / 100, 0, 1)
pos[:, 2] -= np.maximum(pos[:, 2] - 90, 0) * 0.079 * profile
nape = np.clip((33 - z) / 40, 0, 1) * np.clip((214 - y) / 26, 0, 1)
pos[:, 2] *= 1 - 0.18 * nape
pos[:, 0] *= 1 - 0.12 * nape
pos[:, 1] -= np.exp(-(((y - 196) / 13) ** 2)) * np.exp(-(((z - 43) / 35) ** 2)) * 17
# The frontal landmark fit is for soft tissue. Retain the original
# dental arch behind it, reducing the depth of the incisal scallops.
upper_teeth = g["teeth"] & g["upper_teeth_and_gums"]
lower_teeth = g["teeth"] & g["lower_teeth_and_gums"]
arch = np.clip((pos[:, 2] - 210) / 65, 0, 1)
incisor = 139 + 0.0014 * pos[:, 0] ** 2
pos[upper_teeth, 1] -= (arch * (pos[:, 1] - incisor) * 0.48)[upper_teeth]
pos[lower_teeth, 1] -= (arch * (10 + 0.38 * (pos[:, 1] - 142)))[lower_teeth]
pos[lower_teeth, 2] -= 5 * arch[lower_teeth]
# Soft cheek volume and a rounder transition into the lower jaw.
cheek = np.exp(-(((np.abs(x) - 45) / 23) ** 2) - ((y - 267) / 24) ** 2) * np.clip(
    (z - 42) / 36, 0, 1
)
pos[:, 2] += cheek * 6
col = np.tile([0.647, 0.343, 0.226], (len(v), 1))
inside = g["mouth_sock"] | g["tongue"] | g["gums"] | g["teeth"]
mix[inside] = 0
col[inside] = [0.13, 0.015, 0.021]
col[g["teeth"]] = [0.84, 0.75, 0.69]
tri = d["triangles"].reshape(-1, 3)
tri = tri[(y[tri].min(1) > 177)]
from occlusion import visibility

ao = visibility(pos, tri, 58)
col *= ao[:, None] ** [0.65, 0.84, 0.9]
# Softer enamel bounce light, progressively occluded at the corners.
shade = (0.24 + 0.76 * np.clip((pos[:, 2] - 255) / 52, 0, 1)) * (0.84 + 0.16 * ao)
col[upper_teeth] = shade[upper_teeth, None] * [0.81, 0.737, 0.64]
col[lower_teeth] = shade[lower_teeth, None] * [0.335, 0.246, 0.204]
col[g["tongue"]] *= [1.41, 1.42, 1.52]
col[g["ears"]] *= [1.04, 0.9, 0.9]
# Fit a hairline to the unposed skin. Angles start at the centre
# of the forehead, sweeping past the ear to the nape.
from scipy.interpolate import PchipInterpolator, LinearNDInterpolator

angle = np.arctan2(pos[:, 0], pos[:, 2])
height = pos[:, 1]
radius = np.hypot(pos[:, 0], pos[:, 2])
skin = g["skin_exterior"] & ~g["ears"] & (height > 45)
samples = 256
az = np.linspace(-np.pi, np.pi, samples + 1)
boundary = PchipInterpolator(
    [
        0,
        0.22,
        0.48,
        0.71,
        0.89,
        1.04,
        1.14,
        1.22,
        1.30,
        1.365,
        1.44,
        1.56,
        1.69,
        1.79,
        1.89,
        2.08,
        2.36,
        2.79,
        np.pi,
    ],
    [
        625,
        620,
        603,
        562,
        508,
        475,
        450,
        399,
        362,
        381,
        396,
        404,
        390,
        342,
        269,
        185,
        129,
        89,
        84,
    ],
)


def hairline(a):
    front = PchipInterpolator(
        [
            -0.99,
            -0.85,
            -0.73,
            -0.58,
            -0.4,
            -0.13,
            0.12,
            0.29,
            0.376,
            0.47,
            0.66,
            0.82,
            1.01,
        ],
        [485, 530, 574, 605, 620, 635, 651, 674, 669, 628, 578, 513, 476],
    )
    blend = np.clip((abs(a) - 0.8) / 0.18, 0, 1)
    return (
        boundary(abs(a)) * blend
        + front(np.clip(a, -0.99, 1.01)) * (1 - blend)
        + 3 * np.sin(14 * a)
        + 1.7 * np.sin(25 * a)
    )


# Wrap the scan across the back seam.
a = angle[skin]
surface = LinearNDInterpolator(
    np.c_[np.r_[a - 2 * np.pi, a, a + 2 * np.pi], np.tile(height[skin], 3)],
    np.tile(radius[skin], 3),
)
h = hairline(az)
grid_y = np.arange(60, 781, 10)
radii = surface(az[:, None], grid_y[None, :])
assert np.isfinite(radii).all()
from scipy.ndimage import gaussian_filter

radii = gaussian_filter(radii, (1.4, 1.85), mode=("wrap", "nearest"))
# The fine, translucent growth beneath the thicker outer layers.
fringe = height - hairline(angle)
root = np.where(skin, np.clip((fringe + 28) / 75, 0, 1), 0)
forehead = np.clip((height - 465) / 75, 0, 1) * np.clip(
    (1.07 - abs(angle)) / 0.34, 0, 1
)
mix = np.maximum(mix, forehead * skin)
root *= 1 - 0.78 * forehead
# Local cartilage folds sit inside the much broader head shadow.
ear = g["ears"]
local = visibility(pos, tri, 25)
cavity = np.clip((1 - local[ear]) * 1.7, 0, 1)
col[ear] *= [1.0, 0.94, 0.92] * (1 - cavity[:, None] * [0.41, 0.62, 0.64])
col[ear] += np.clip((abs(pos[ear, 0]) - 296) / 34, 0, 1)[:, None] * [
    0.078,
    0.021,
    0.012,
]
eye = g["eyes"].astype(float)
with open(sys.argv[2], "wb") as f:
    f.write(struct.pack("<II", len(v), tri.size))

    def save(a):
        f.write(np.asarray(a, "<f4").tobytes())

    save(pos)
    save(uv / 1254)
    save(col)
    save(mix)
    save(root)
    save(eye)
    basis = d["expression_basis"]
    sampler = ss.ExpressionSampler()

    def expression(name):
        coef = sampler.sample_expression(
            ss.Expression[name], 64, rng=np.random.default_rng(42)
        ).mean(0)
        return 1000 * np.einsum("i,ijk->jk", coef, basis) * [3.6, 3.4, 3.18]

    def mirror(delta):
        return delta[d["mirror_indices"].flatten()] * [-1, 1, 1]

    wink = expression("WINK_LEFT")
    upper = np.clip((y[:, None] - 275) / 17, 0, 1)
    lower = np.clip((285 - y[:, None]) / 22, 0, 1)
    brow = np.clip((y[:, None] - 306) / 10, 0, 1)
    surprise = expression("SURPRISE")
    # Keep each eyelid independent. Isolate the brow raise from the jaw.
    closed = (wink + mirror(wink)) * upper
    left = closed * np.clip((x[:, None] + 6) / 12, 0, 1)
    smile = expression("HAPPY")
    smile[:, 1] += cheek * 4.2
    smile[:, 2] += cheek * 6.8
    save(smile)
    save(left)
    save(closed - left)
    save(surprise * brow)
    # Lateral brow emphasis for a single-eye wink, fading into forehead.
    arch = np.exp(-(((np.abs(x) - 34) / 22) ** 2) - ((y - 323) / 11) ** 2) * np.clip(
        (z - 78) / 22, 0, 1
    )
    save(np.c_[np.zeros_like(x), arch * 15 * np.sign(x), np.zeros_like(x)])
    save((0.65 * surprise + 0.35 * expression("PUCKER")) * lower)
    save(expression("MOUTH_LEFT") * lower)
    f.write(tri.astype("<u2").tobytes())
    save(h)
    save(radii)
