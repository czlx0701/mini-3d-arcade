"""Run with Google GNM on PYTHONPATH and v3_0/gnm_head.npz as argument.
Use the bundled semantic sampler and sparse 68 landmark definition to reduce
the 383 expression weights to measurements usable on our stylized rig.
"""

import json, sys
from pathlib import Path
import numpy as np
from gnm.shape import semantic_sampler as ss

d = np.load(sys.argv[1])
marks = np.loadtxt(Path(ss.__file__).parent / "data/landmarks/head_sparse_68.txt")
indices = marks[:, ::2].astype(int)
weights = marks[:, 1::2]


def landmarks(v):
    return (v[indices] * weights[:, :, None]).sum(axis=1)


neutral = landmarks(d["template_vertex_positions"])
sampler = ss.ExpressionSampler()


def measure(p):
    return np.array(
        [
            p[54, 0] - p[48, 0],
            p[62, 1] - p[66, 1],
            p[37, 1] - p[41, 1],
            p[44, 1] - p[46, 1],
            p[19, 1],
            p[24, 1],
            (p[48, 1] + p[54, 1]) / 2,
            p[8, 1],
        ]
    )


out = {}
for mood in ["HAPPY", "SURPRISE", "WINK_LEFT", "SMILE_WIDE", "PUCKER"]:
    coeff = sampler.sample_expression(
        ss.Expression[mood], 64, rng=np.random.default_rng(42)
    ).mean(axis=0)
    p = neutral + landmarks(np.einsum("i,ijk->jk", coeff, d["expression_basis"]))
    out[mood] = (measure(p) - measure(neutral)).round(5).tolist()
print(json.dumps(out, indent=2))
