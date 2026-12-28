"""Bake a fully clothed dance rig using Google GNM Body v4 (Apache-2.0)."""

import numpy as np
from occlusion import visibility
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation
import json, struct, sys

d = np.load(sys.argv[1])
J = dict(zip(d["joint_names"], d["template_joint_positions"]))
bones = {}


def bone(name, parent, xyz):
    bones[name] = [parent, list(map(float, xyz))]


bone("Hips", None, [0, 1.04, 0])
bone("Chest", "Hips", [0, 1.22, 0])
bone("Head", "Chest", [0, 1.818, 0])
# Retarget joint spans to the shorter limbs of the stage character.
for s, side in [(-1, "right_"), (1, "left_")]:
    k = str(s)

    def span(a, b):
        return np.linalg.norm(J[side + a] - J[side + b])

    x = 0.221 * s
    elbow = 1.657 - span("arm", "elbow") * 1.22
    wrist = elbow - span("elbow", "hand") * 1.14
    knee = 1.04 - span("leg", "knee") * 1.12
    ankle = knee - span("knee", "foot") * 1.17
    bone("Arm" + k, "Chest", [x, 1.657, 0])
    bone("Elbow" + k, "Arm" + k, [x, elbow, 0])
    bone("Wrist" + k, "Elbow" + k, [x, wrist, 0])
    bone("Leg" + k, "Hips", [0.118 * s, 1.04, 0])
    bone("Knee" + k, "Leg" + k, [0.118 * s, knee, 0])
    bone("Foot" + k, "Knee" + k, [0.118 * s, ankle, 0])
chunks = []
faces = []
count = 0


def color(hex):
    return (np.array(list(bytes.fromhex(hex))) / 255) ** 2.2


def mesh(p, f, c, b, other=None, weight=0):
    global count
    n = len(p)
    # Attach the top of each trouser leg to the waistband.

    c = np.broadcast_to(c, (n, 3))
    chunks.append(
        np.column_stack(
            [
                p,
                c,
                np.full(n, list(bones).index(b)),
                np.full(n, list(bones).index(other or b)),
                np.broadcast_to(weight, (n,)),
                (
                    (1 - smooth(p[:, 1], 0.961, 0.095))
                    if b.startswith("Leg")
                    else np.zeros(n)
                ),
            ]
        )
    )
    faces.append(f + count)
    count += n


def grid(n, m):
    a = np.arange(n * m).reshape(m, n)
    b = np.roll(a, -1, axis=1)
    return np.stack([a[:-1], b[:-1], a[1:], b[:-1], b[1:], a[1:]], -1).reshape(-1, 3)


def smooth(y, center, r):
    t = np.clip(0.5 + 0.5 * (center - y) / r, 0, 1)
    return t * t * (3 - 2 * t)


def cloth(rows, c, b, child=None, joint=0, fold=None, n=64, m=44, offset=0, side=1):
    rows = np.array(rows)
    a, y = np.meshgrid(np.arange(n) * np.pi * 2 / n, np.linspace(*rows[[0, -1], 0], m))
    a = a.ravel()
    y = y.ravel()
    w, r, z = PchipInterpolator(rows[:, 0], rows[:, 1:])(y).T
    shade = np.ones_like(a)
    if fold:
        dr, shade = fold(a, y)
        w = w + dr
        r = r + dr
    x = w * np.sin(a)
    z = z + r * np.cos(a)
    # Let the knit hem follow the gathers in the sweatshirt.
    if b == "Chest" and y.max() < 1.17:
        y += 0.005 * np.sin(3 * a + 0.5) + 0.003 * np.sin(7 * a - 1)
        x *= 1 + 0.009 * np.cos(6 * a)
    if b.startswith("Arm"):
        # A rounded cap and a soft gathered seam at the shoulder.
        cap = np.clip((y - 1.61) / 0.126, 0, 1)
        # Slope the sleeve cap inward under the raglan panel.
        x -= np.sign(offset) * 0.047 * cap**2
        y += 0.008 * cap - 0.017 * cap * np.sin(a) * np.sign(offset)
    p = np.c_[x + offset, y, z]
    col = color(c) * shade[:, None]
    if b == "Chest" and c == ivory:
        # Keep the raglan panel seam continuous even at large arm angles.
        pull = np.clip((y - 1.54) / 0.14, 0, 1) * np.clip((1.73 - y) / 0.04, 0, 1)
        p[:, 1] += 0.012 * pull * (x / 0.26) ** 2
    if b == "Chest" and c == ivory:
        # Raglan panel continues from sleeve to neckline.
        panel = smooth(0.212 - abs(x), 1.03 * (y - 1.605), 0.012)
        stitch = np.exp(-(((0.212 - abs(x) - 1.03 * (y - 1.605) - 0.01) / 0.0038) ** 2))
        col *= 1 - 0.18 * stitch[:, None]
        col = col * (1 - panel[:, None]) + color(red) * shade[:, None] * panel[:, None]
    mesh(p, grid(n, m), col, b, child, smooth(y, joint, 0.107) if child else 0)


def seam(points, r, c, b, child=None, joint=0, n=7):
    p = np.array(points)

    def unit(v):
        return v / np.maximum(1e-8, np.linalg.norm(v, axis=-1, keepdims=True))

    axis = unit(np.gradient(p, axis=0))
    u = unit(np.cross(axis, [0.01, 0.04, 1]))
    v = np.cross(axis, u)
    a = np.arange(n) * 2 * np.pi / n
    q = (
        p[:, None, :]
        + r * (np.cos(a)[:, None] * u[:, None, :] + np.sin(a)[:, None] * v[:, None, :])
    ).reshape(-1, 3)
    mesh(
        q,
        grid(n, len(p)),
        color(c),
        b,
        child,
        smooth(q[:, 1], joint, 0.107) if child else 0,
    )


def ripple(a, y):
    f = (
        np.sin(9 * a + 3 * y)
        + 0.53 * np.sin(17 * a - 8 * y)
        + 0.34 * np.cos(23 * a + 13 * y)
    )
    return f


def torso(a, y):
    t = np.exp(-(((y - 1.21) / 0.12) ** 2))
    g = np.sin(67 * y + 3 * np.sin(2 * a + y) + 1.5 * np.sin(3 * a))
    f = ripple(a, y)
    return 0.003 * f + 0.007 * t * g, 0.97 + 0.028 * f + 0.045 * t * g - 0.17 * np.exp(
        -(((y - 1.15) / 0.024) ** 2)
    )


ivory = "f0e8d9"
denim = "405576"
red = "ab3945"
cloth(
    [
        [1.07, 0.222, 0.16, 0],
        [1.14, 0.252, 0.186, 0],
        [1.2, 0.266, 0.196, 0],
        [1.34, 0.248, 0.169, 0],
        [1.54, 0.253, 0.166, 0],
        [1.647, 0.26, 0.145, 0],
        [1.699, 0.22, 0.11, 0],
        [1.742, 0.11, 0.095, 0],
        [1.75, 0.074, 0.077, 0],
    ],
    ivory,
    "Chest",
    "Hips",
    1.24,
    torso,
    96,
    72,
)
cloth(
    [
        [1.035, 0.246, 0.188, 0],
        [1.044, 0.251, 0.191, 0],
        [1.144, 0.253, 0.193, 0],
        [1.15, 0.244, 0.182, 0],
    ],
    "d4cabe",
    "Chest",
    "Hips",
    1.24,
    lambda a, y: (0.002 * np.sin(64 * a), 0.95 + 0.05 * np.sin(64 * a)),
    192,
    10,
)
cloth(
    [
        [1.688, 0.081, 0.068, -0.014],
        [1.752, 0.089, 0.082, -0.009],
        [1.793, 0.074, 0.072, -0.006],
        [1.837, 0.077, 0.077, 0],
        [1.902, 0.049, 0.054, 0.012],
    ],
    "d6a080",
    "Chest",
    "Head",
    1.84,
    lambda a, y: (
        0.0025
        * np.exp(
            -(
                (
                    (np.abs(np.arctan2(np.sin(a), np.cos(a))) - 0.58 - 8 * (y - 1.76))
                    / 0.22
                )
                ** 2
            )
        ),
        0.94
        - 0.31 * np.exp(-(((y - 1.839) / 0.039) ** 2))
        - 0.2 * np.exp(-(((y - 1.762) / 0.017) ** 2)),
    ),
)
cloth(
    [
        [1.718, 0.137, 0.126, 0],
        [1.734, 0.139, 0.124, 0],
        [1.761, 0.107, 0.107, 0],
        [1.767, 0.068, 0.071, 0],
    ],
    red,
    "Chest",
    fold=lambda a, y: (0.001 * np.sin(50 * a), 0.94 + 0.06 * np.cos(50 * a)),
    n=160,
    m=12,
)
# Stitching, the chest patch and twill are evaluated on the moving
# surface in the shader using bind-space garment coordinates.
cloth(
    [
        [0.884, 0.035, 0.032, 0],
        [0.953, 0.203, 0.128, 0],
        [1.01, 0.216, 0.15, 0],
        [1.115, 0.202, 0.121, 0],
    ],
    denim,
    "Hips",
    fold=lambda a, y: (0.002 * ripple(a, y), 0.86 + 0.08 * ripple(a, y)),
)
for s, side in [(-1, "right_"), (1, "left_")]:
    k = str(s)
    x = s * 0.221
    arm = "Arm" + k
    el = "Elbow" + k
    hand = "Wrist" + k
    wrist = bones[hand][1][1]
    elbow = bones[el][1][1]
    leg = "Leg" + k
    knee = "Knee" + k
    foot = "Foot" + k
    ky = bones[knee][1][1]

    def sleeve(a, y):
        g = np.sin(
            82 * y
            + 3.8 * np.cos(a + 3 * y)
            + 0.83 * np.sin(26 * y + a)
            + 0.9 * np.sin(3 * a + 4 * y)
        )
        t = np.exp(-(((y - elbow) / 0.091) ** 2)) + np.exp(
            -(((y - 1.164) / 0.068) ** 2)
        )
        f = ripple(a, y)
        return 0.0022 * f + 0.0052 * t * g, 0.93 + 0.035 * f + 0.064 * t * g

    cloth(
        [
            [wrist + 0.039, 0.046, 0.047, 0],
            [wrist + 0.052, 0.056, 0.057, 0],
            [1.134, 0.089, 0.092, 0],
            [1.205, 0.092, 0.095, 0],
            [1.32, 0.083, 0.092, 0],
            [1.45, 0.094, 0.098, 0],
            [1.57, 0.103, 0.115, 0],
            [1.648, 0.099, 0.106, 0],
            [1.693, 0.079, 0.089, 0],
            [1.736, 0.001, 0.001, 0],
        ],
        red,
        arm,
        el,
        elbow,
        sleeve,
        64,
        66,
        x,
    )
    cloth(
        [
            [wrist - 0.015, 0.035, 0.037, 0],
            [wrist - 0.008, 0.048, 0.05, 0],
            [wrist + 0.063, 0.067, 0.067, 0],
            [wrist + 0.07, 0.051, 0.05, 0],
        ],
        "852534",
        el,
        fold=lambda a, y: (0.001 * np.sin(33 * a), 0.88 + 0.1 * np.cos(33 * a)),
        n=100,
        m=35,
        offset=x,
    )
    # Dye the same ribbed surface so both stripes follow the cuff.
    cuff = chunks[-1]
    dy = cuff[:, 1] - wrist
    stripe = np.minimum(abs(dy - 0.014), abs(dy - 0.031))
    yarn = smooth(stripe, 0.0038, 0.0015)
    cuff[:, 3:6] *= 1 + yarn[:, None] * (color(ivory) / color("852534") - 1)
    # Fold the ribbing back into the sleeve. The lining shades the wrist
    # and masks the reverse of the bright yarn when the hand is raised.
    cloth(
        [
            [wrist - 0.015, 0.035, 0.037, 0],
            [wrist - 0.010, 0.033, 0.035, 0],
            [wrist + 0.035, 0.043, 0.045, 0],
            [wrist + 0.055, 0.046, 0.047, 0],
        ],
        "601d29",
        el,
        n=100,
        m=6,
        offset=x,
        fold=lambda a, y: (0.001 * np.sin(33 * a), 0.82 + 0.08 * np.cos(33 * a)),
    )
    # Retarget the GNM phalanges into the same vertical bind pose as the sleeve.
    v = d["template_vertex_positions"]
    idx = d["joint_names"].tolist()
    align = Rotation.from_euler("z", -s * 46, degrees=True)
    origin = J[side + "hand"]
    p = align.apply(v - origin) * 1.14
    tri = d["triangles"]
    valid = (s * v[:, 0] > 0.47) & (p[:, 1] < 0.05)
    f = tri[valid[tri].all(1)]
    ids, inv = np.unique(f, return_inverse=True)
    p = p[ids]
    weights = d["skinning_weights"][:, ids]
    influence = {
        hand: weights[idx.index(side + "hand")],
        el: weights[idx.index(side + "elbow")],
    }
    for finger in ["thumb", "index", "middle", "ring", "pinky"]:
        parent = hand
        prefix = side + "hand_" + finger + "_"
        for j in range(1, 4):
            name = f"Digit_{finger}_{j}_{k}"
            label = prefix + str(j)
            bone(name, parent, align.apply(J[label] - origin) * 1.14 + [x, wrist, 0])
            influence[name] = weights[idx.index(label)].copy()
            if j == 3:
                influence[name] += weights[idx.index(prefix + "4")]
            parent = name
    # Work in each finger's local frame so colour stays attached during flexion.
    tint = np.tile(color("d9a085"), (len(p), 1))
    palm = smooth(s * p[:, 0], -0.008, 0.017)
    tint *= 1 + palm[:, None] * [0.08, -0.045, -0.03]
    for finger in ["thumb", "index", "middle", "ring", "pinky"]:
        prefix = side + "hand_" + finger + "_"
        base, mid, end, tip = (
            align.apply(np.array([J[prefix + str(i)] for i in range(1, 5)]) - origin)
            * 1.14
        )
        for center, width in [(base, 0.013), (mid, 0.008), (end, 0.007)]:
            joint = np.exp(-np.sum(((p - center) / width) ** 2, axis=1) * 0.62)
            tint *= 1 + joint[:, None] * [0.025, -0.15, -0.115]
        axis = tip - end
        axis /= np.linalg.norm(axis)
        back = (
            np.array([s, 0, 0.1])
            if finger != "thumb"
            else np.array([0.45 * s, 1.0, 0.3])
        )
        cross = np.cross(axis, back)
        cross /= np.linalg.norm(cross)
        back = np.cross(cross, axis)
        finger_mask = influence[f"Digit_{finger}_3_{k}"] > 0.35
        q = p - end
        length = (q[finger_mask] @ axis).max()
        t = q @ axis / length
        pad = np.clip(t, 0, 1) * finger_mask
        tint *= 1 + pad[:, None] * [0.095, -0.104, -0.088]
        radius = 0.005 if finger == "pinky" else 0.0064
        shape = ((t - 0.64) / 0.306) ** 4 + ((q @ cross) / radius) ** 4
        nail = (
            smooth(shape, 1, 0.57)
            * np.clip((q @ back - 0.002) / 0.003, 0, 1)
            * finger_mask
        )
        tint += nail[:, None] * (color("f0b5a4") - tint)
    mesh(p + [x, wrist, 0], inv.reshape(-1, 3), tint, hand)
    # Keep the most influential pair and normalize to the compact rig format.
    values = np.stack(list(influence.values()), axis=1)
    slots = np.argsort(values, axis=1)[:, -2:][:, ::-1]
    best = np.take_along_axis(values, slots, axis=1)
    chunks[-1][:, 6:8] = np.array([list(bones).index(key) for key in influence])[slots]
    chunks[-1][:, 8] = best[:, 1] / np.maximum(best.sum(axis=1), 1e-8)

    def jeans(a, y):
        t = (
            0.85 * np.exp(-(((y - 0.217) / 0.066) ** 2))
            + 0.53 * np.exp(-(((y - 0.56) / 0.079) ** 2))
            + 0.07
        )
        g = np.sin(
            81 * y
            + 3 * np.cos(a + 3 * y)
            + 1.9 * np.sin(2 * a - 10 * y)
            + 0.85 * np.sin(21 * y + a)
            + s
        )
        f = ripple(a + 0.047 * np.sin(14 * y + s + 2 * a), y)
        seamline = np.exp(-(((np.cos(a) - 0.035) / 0.058) ** 2))
        return (
            0.0016 * f
            + 0.007 * t * g
            + 0.004
            * np.sin(52 * y + 3 * np.cos(a) + s)
            * np.exp(-(((y - 0.845) / 0.09) ** 2))
            + 0.002 * seamline,
            0.89
            + 0.27 * np.exp(-(((y - 0.72) / 0.17) ** 2)) * np.cos(a) ** 4
            + 0.12 * np.exp(-(((y - 0.54) / 0.06) ** 2)) * np.maximum(0, np.cos(a))
            + 0.029 * f
            + 0.105 * t * g
            + 0.16 * seamline
            - 0.28 * np.exp(-(((y - 1.04) / 0.081) ** 2)),
        )

    cloth(
        [
            [0.14, 0.078, 0.082, -0.012],
            [0.161, 0.095, 0.106, 0.001],
            [0.205, 0.111, 0.125, 0.007],
            [0.25, 0.093, 0.113, 0],
            [0.345, 0.097, 0.11, 0],
            [0.52, 0.098, 0.119, 0],
            [0.61, 0.104, 0.127, 0],
            [0.8, 0.111, 0.136, 0],
            [0.958, 0.121, 0.156, 0],
            [1.06, 0.089, 0.122, 0],
        ],
        denim,
        leg,
        knee,
        ky,
        jeans,
        84,
        96,
        s * 0.118,
    )
    y = np.linspace(0.14, 1, 135)
    dr, _ = jeans(s * np.pi / 2, y)
    for dz in [-0.008, 0.008]:
        seam(
            np.c_[
                s
                * (
                    0.118
                    + np.interp(
                        y,
                        [0.14, 0.2, 0.28, 0.55, 0.95],
                        [0.095, 0.112, 0.096, 0.101, 0.12],
                    )
                    + dr
                ),
                y,
                y * 0 + dz,
            ],
            0.0019,
            "8090a2",
            leg,
            knee,
            ky,
        )
    # Raised turned hem around the ankle.
    cloth(
        [
            [0.139, 0.086, 0.096, 0],
            [0.144, 0.093, 0.103, 0],
            [0.176, 0.108, 0.119, 0],
            [0.184, 0.106, 0.116, 0],
        ],
        "506481",
        knee,
        n=64,
        m=9,
        offset=s * 0.118,
        fold=lambda a, y: (0.002 * ripple(a, y), 0.9 + 0.05 * ripple(a, y)),
    )
    # Leather low tops with contrast outsole, toe box, lace rows and ankle opening.
    x = 0.118 * s
    for c, rows in [
        (
            "634943",
            [
                [0.001, 0.0001, 0.0001, 0.066],
                [0.002, 0.051, 0.13, 0.066],
                [0.007, 0.075, 0.17, 0.066],
                [0.021, 0.079, 0.174, 0.066],
            ],
        ),
        (
            "e5dfcf",
            [
                [0.018, 0.079, 0.174, 0.066],
                [0.029, 0.082, 0.176, 0.066],
                [0.057, 0.081, 0.174, 0.066],
                [0.06, 0.075, 0.169, 0.066],
            ],
        ),
        (
            "eee9df",
            [
                [0.052, 0.08, 0.173, 0.066],
                [0.089, 0.078, 0.167, 0.062],
                [0.108, 0.074, 0.13, 0.026],
                [0.154, 0.068, 0.09, -0.01],
                [0.186, 0.055, 0.071, -0.016],
            ],
        ),
        (
            red,
            [
                [0.053, 0.082, 0.098, -0.008],
                [0.071, 0.082, 0.105, -0.008],
                [0.085, 0.077, 0.104, -0.008],
            ],
        ),
    ]:
        cloth(rows, c, foot, n=56, m=12, offset=x)
    # Toe stitching and double row of outsole welts.
    for yy, ww, zz, rr, c in [
        (0.064, 0.080, 0.173, 0.0022, "c4b4a1"),
        (0.042, 0.082, 0.176, 0.0015, "c8bdaf"),
        (0.023, 0.081, 0.175, 0.0021, "f0e6da"),
    ]:
        t = np.linspace(-1.9, 1.9, 56)
        seam(np.c_[x + ww * np.sin(t), yy + 0 * t, 0.066 + zz * np.cos(t)], rr, c, foot)
    # Stitched leather overlays and visible lace eyelets.
    for sign in (-1, 1):
        seam(
            [
                [x + sign * dx, yy, zz]
                for dx, yy, zz in [
                    (0.064, 0.074, 0.172),
                    (0.067, 0.092, 0.155),
                    (0.067, 0.108, 0.105),
                    (0.058, 0.142, 0.05),
                ]
            ],
            0.004,
            "bbaea1",
            foot,
        )
    for i in range(5):
        z = 0.161 - i * 0.019
        y = 0.114 + i * 0.009
        for sign in [-1, 1]:
            a = np.linspace(0, 2 * np.pi, 17)
            seam(
                np.c_[
                    x + sign * 0.044 + 0.007 * np.sin(a),
                    y - 0.011 - 0.004 * np.cos(a),
                    z + 0.006 * np.cos(a),
                ],
                0.0019,
                "8e7767",
                foot,
            )
            seam(
                [
                    [x - 0.043, y - 0.012, z],
                    [x, y + 0.004, z + 0.009 * sign],
                    [x + 0.043, y - 0.01, z + 0.017 * sign],
                ],
                0.0054,
                "faf5ee",
                foot,
            )
# Keep moving limbs separate so their rest pose casts no permanent
# shadow across the torso.
vertices = np.vstack(chunks)
triangles = np.vstack(faces)
group = []
for name in bones:
    suffix = name[-2:] if "-" in name else name[-1]
    group.append(
        ("sleeve" if name.startswith(("Arm", "Elbow", "Wrist", "Digit")) else "jeans")
        + suffix
        if suffix[-1] == "1"
        else "chest"
    )
groups = np.array(group)[vertices[:, 6].astype(int)]
for part in set(groups):
    mask = groups == part
    local = np.cumsum(mask) - 1
    faces_part = local[triangles[mask[triangles[:, 0]]]]
    ao = visibility(vertices[mask, :3], faces_part, 0.069)
    vertices[mask, 3:6] *= ao[:, None] ** [0.85, 1.0, 1.08]
with open(sys.argv[2], "wb") as f:
    meta = json.dumps(bones).encode()
    meta += b" " * (-len(meta) % 4)
    f.write(struct.pack("<II", len(meta), count))
    f.write(meta)
    f.write(vertices.astype("<f4").tobytes())
    f.write(triangles.astype("<u4").tobytes())
