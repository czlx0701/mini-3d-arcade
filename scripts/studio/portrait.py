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
col = np.tile([0.69, 0.374, 0.247], (len(v), 1))
inside = g["mouth_sock"] | g["tongue"] | g["gums"] | g["teeth"]
mix[inside] = 0
col[inside] = [0.13, 0.015, 0.021]
col[g["teeth"]] = [0.84, 0.75, 0.69]
tri = d["triangles"].reshape(-1, 3)
tri = tri[(y[tri].min(1) > 177)]
from occlusion import visibility

ao = visibility(pos, tri, 58)
col *= ao[:, None] ** [0.65, 0.84, 0.9]
col[g["ears"]] *= [1.04, 0.9, 0.9]
with open(sys.argv[2], "wb") as f:
    f.write(struct.pack("<II", len(v), tri.size))

    def save(a):
        f.write(np.asarray(a, "<f4").tobytes())

    save(pos)
    save(uv / 1254)
    save(col)
    save(mix)
    for mood in ["HAPPY", "WINK_LEFT"]:
        coef = (
            ss.ExpressionSampler()
            .sample_expression(ss.Expression[mood], 64, rng=np.random.default_rng(42))
            .mean(0)
        )
        delta = 1000 * np.einsum("i,ijk->jk", coef, d["expression_basis"])
        if mood == "WINK_LEFT":
            delta = (
                delta + delta[d["mirror_indices"].flatten()] * [-1, 1, 1]
            ) * np.clip((y[:, None] - 275) / 17, 0, 1)
        save(delta * [3.6, 3.4, 3.18])
    f.write(tri.astype("<u2").tobytes())
