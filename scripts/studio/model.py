"""Blender 4.3: blender -b -t 4 -P scripts/studio/model.py"""

from pathlib import Path
import bpy, math, json
from math import sin, cos, pi, sqrt, exp
from mathutils import Vector, Euler

root = Path(__file__).resolve().parent
M = json.loads((root / "expressions.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30


def xyz(p):
    return (p[0], -p[2], p[1])


def linear(h):
    return [((int(h[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in [0, 2, 4]]


skin = "ffc499"
milk = "fff5dc"
coral = "e63345"
rose = "ff6170"
wine = "ae203c"
gold = "ffb929"
hair = "47202a"
brown = "622d2a"
dark = "2b1423"
teal = "1aaba3"
bones = {
    "Hips": (None, (0, 1, 0)),
    "Chest": ("Hips", (0, 1.14, 0)),
    "Head": ("Chest", (0, 1.82, 0)),
    "Hem": ("Hips", (0, 1.35, 0)),
}
for s in (-1, 1):
    k = str(s)
    bones["Arm" + k] = ("Chest", (0.332 * s, 1.65, 0))
    bones["Elbow" + k] = ("Arm" + k, (0.456 * s, 1.32, 0.014))
    bones["Wrist" + k] = ("Elbow" + k, (0.535 * s, 1.071, 0.084))
    bones["Leg" + k] = ("Hips", (0.203 * s, 1.015, 0))
    bones["Knee" + k] = ("Leg" + k, (0.203 * s, 0.61, 0.015))
    bones["Foot" + k] = ("Knee" + k, (0.203 * s, 0.209, 0))
    bones["Curl" + k] = ("Head", (0.68 * s, 2.28, -0.242))
rig = bpy.data.armatures.new("Summer")
arm = bpy.data.objects.new("Summer", rig)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
for k, (parent, p) in bones.items():
    b = rig.edit_bones.new(k)
    b.head = xyz(p)
    b.tail = b.head + Vector((0, 0.124, 0))
    if parent:
        b.parent = rig.edit_bones[parent]
bpy.ops.object.mode_set(mode="OBJECT")
# Vertices are authored in the same Y-up system as the viewer.
parts = {}
part = "Costume"
joint = "Chest"


def surface(c, n, rows, fn, weight=None, closed=True):
    vs, fs, cs, ws, keys = parts.setdefault(
        part, ([], [], [], [], {m: [] for m in [*M, "Blink"]})
    )
    offset = len(vs)
    for j in range(rows):
        for i in range(n):
            t = i / n * 2 * pi if closed else i / (n - 1)
            p = fn(t, j, None)
            vs.append(xyz(p))
            cs.append(linear(c) if isinstance(c, str) else c(t, j, p))
            ws.append(weight(p) if weight else {joint: 1})
            if part == "Expression":
                for m, l in keys.items():
                    l.append(xyz(fn(t, j, m)))
            if j and (closed or i < n - 1):
                a = offset + (j - 1) * n + i
                b = offset + (j - 1) * n + (i + 1) % n
                fs.append((a, b, b + n, a + n))


def ball(c, x, y, z, w, h=None, d=None, tilt=0, n=14):
    h = h or w
    d = d or w

    def fn(t, j, m):
        a = (j / (n // 2) - 0.5) * (pi - 0.001)
        u = w * sin(t) * cos(a)
        v = h * sin(a)
        return (
            x + u * cos(tilt) - v * sin(tilt),
            y + u * sin(tilt) + v * cos(tilt),
            z + d * cos(t) * cos(a),
        )

    surface(c, n, n // 2 + 1, fn)


def profile(c, rows, n=32, pleat=0, weight=None):
    def fn(t, j, m):
        y, w, d, *o = rows[j]
        x, z = o or [0, 0]
        f = 1 + pleat * cos(t * 12) * (1 - j / len(rows))
        return x + w * sin(t) * f, y, z + d * cos(t) * f

    surface(c, n, len(rows), fn, weight)


def ribbon(c, path, n=10, steps=0):
    # Sweep an ellipse along a tapered three-dimensional spline.
    pts = [Vector(p[:3]) for p in path]
    radii = [p[3] for p in path]
    if steps:
        new = []
        rr = []

        def bez(u, a, b, c, d):
            return b + 0.5 * u * (
                c - a + u * (2 * a - 5 * b + 4 * c - d + u * (-a + 3 * b - 3 * c + d))
            )

        for i in range(len(pts) - 1):
            idx = [max(0, i - 1), i, i + 1, min(len(pts) - 1, i + 2)]
            for j in range(steps):
                new.append(bez(j / steps, *[pts[k] for k in idx]))
                rr.append(bez(j / steps, *[radii[k] for k in idx]))
        pts = new + [pts[-1]]
        radii = rr + [radii[-1]]
    frames = []
    axis = Vector((0, 0, 1))
    for i, p in enumerate(pts):
        v = (pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]).normalized()
        if abs(v.dot(axis)) > 0.98:
            axis = Vector((1, 0, 0))
        u = v.cross(axis).normalized()
        axis = u.cross(v).normalized()
        frames.append((u, axis))

    def fn(t, j, m):
        u, v = frames[j]
        return pts[j] + radii[j] * (u * cos(t) + v * sin(t))

    surface(c, n, len(pts), fn)


def flower(x, y, z, r):
    for k in range(5):
        a = k * 2 * pi / 5
        ball(
            milk,
            x + r * 0.56 * sin(a),
            y + r * 0.56 * cos(a),
            z,
            r * 0.334,
            r * 0.55,
            r * 0.199,
            -a,
            10,
        )
    ball(gold, x, y, z + r * 0.16, r * 0.349, n=12)


def bow(x, y, z, r, c):
    for s in [-1, 1]:
        ball(
            c,
            x + s * r * 0.67,
            y + 0.09 * r,
            z,
            0.707 * r,
            0.49 * r,
            0.322 * r,
            s * 0.34,
        )
        ball(
            c,
            x + s * r * 0.59,
            y - r * 0.513,
            z - 0.09 * r,
            0.274 * r,
            0.719 * r,
            0.101 * r,
            s * 0.46,
        )
    ball(rose, x, y, z + 0.091 * r, r * 0.365, r * 0.39, r * 0.39)


def blend(a, b, t):
    t = max(0, min(1, t))
    t = t * t * (3 - 2 * t)
    return {a: 1 - t, b: t}


def shade(a, b, t):
    t = max(0, min(1, t))
    return [x * (1 - t) + y * t for x, y in zip(a, b)]


# Continuous skinned elbows and knees, scalloped socks, straps and soles.
for s in (-1, 1):
    k = str(s)
    x = 0.203 * s
    profile(
        skin,
        [
            (y, r, r, x, z)
            for y, r, z in [
                (0.16, 0.08, 0),
                (0.29, 0.093, 0),
                (0.438, 0.119, 0),
                (0.54, 0.111, 0.01),
                (0.59, 0.111, 0.012),
                (0.635, 0.113, 0.012),
                (0.71, 0.126, 0),
                (0.88, 0.153, 0),
                (1.061, 0.141, 0),
            ]
        ],
        20,
        weight=lambda p: blend("Knee" + k, "Leg" + k, (p[1] - 0.52) / 0.18),
    )
    joint = "Foot" + k
    profile(
        milk,
        [
            (0.141, 0.12, 0.125, x, 0),
            (0.32, 0.114, 0.12, x, 0),
            (0.35, 0.139, 0.141, x, 0),
            (0.373, 0.116, 0.119, x, 0),
        ],
        20,
    )
    for j in range(10):
        t = j * pi / 5
        ball(milk, x + 0.113 * sin(t), 0.359, 0.117 * cos(t), 0.029, n=8)
    profile(
        wine,
        [
            (0.012, 0.136, 0.2, x, 0.052),
            (0.029, 0.162, 0.237, x, 0.064),
            (0.068, 0.167, 0.242, x, 0.063),
        ],
        24,
    )
    profile(
        coral,
        [
            (0.053, 0.165, 0.24, x, 0.063),
            (0.091, 0.175, 0.243, x, 0.061),
            (0.161, 0.166, 0.223, x, 0.049),
            (0.197, 0.143, 0.198, x, 0.042),
            (0.22, 0.107, 0.146, x, 0.068),
            (0.225, 0.01, 0.012, x, 0.076),
        ],
        24,
    )
    ball(milk, x, 0.206, 0.074, 0.141, 0.047, 0.158)
    ball(coral, x, 0.232, 0.097, 0.153, 0.023, 0.044)
    flower(x, 0.205, 0.199, 0.067)
    joint = "Arm" + k
    ball(milk, s * 0.341, 1.603, 0, 0.173, 0.176, 0.169, 0.28 * s, 22)
    ball("ffdcbd", s * 0.389, 1.513, 0, 0.135, 0.069, 0.141, 0.28 * s)
    profile(
        skin,
        [
            (y, r, r, x * s, z)
            for y, r, x, z in [
                (1.015, 0.065, 0.539, 0.091),
                (1.084, 0.073, 0.535, 0.084),
                (1.215, 0.092, 0.49, 0.045),
                (1.282, 0.089, 0.469, 0.023),
                (1.33, 0.085, 0.453, 0.016),
                (1.375, 0.09, 0.438, 0.011),
                (1.51, 0.103, 0.393, 0),
                (1.61, 0.105, 0.353, 0),
            ]
        ],
        20,
        weight=lambda p: blend("Elbow" + k, "Arm" + k, (p[1] - 1.225) / 0.193),
    )
    joint = "Wrist" + k
    ball(skin, 0.544 * s, 0.99, 0.103, 0.084, 0.115, 0.081)
    for i in range(4):
        l = 0.106 - 0.014 * abs(i - 1)
        ball(
            skin,
            s * (0.491 + i * 0.038),
            0.93 - l * 0.24,
            0.126,
            0.025,
            l * 0.62,
            0.043,
            s * (i - 1.5) * 0.085,
            12,
        )
    ball(skin, 0.478 * s, 0.989, 0.156, 0.039, 0.075, 0.038, -s * 0.48)
    if s == 1:
        for j in range(12):
            a = j * pi / 6
            ball(
                [gold, teal, milk][j % 3],
                s * 0.535 + 0.082 * cos(a),
                1.079,
                0.084 + 0.085 * sin(a),
                0.022,
                n=10,
            )
joint = "Chest"
profile(skin, [(1.641, 0.178, 0.154), (1.785, 0.137, 0.143), (1.95, 0.162, 0.153)], 24)
profile(
    coral,
    [
        (1.212, 0.302, 0.224),
        (1.354, 0.295, 0.216),
        (1.54, 0.365, 0.241),
        (1.657, 0.335, 0.222),
        (1.733, 0.185, 0.151),
    ],
    36,
)
joint = "Hem"
profile(
    coral,
    [
        (0.761, 0.01, 0.01),
        (0.77, 0.558, 0.461),
        (0.794, 0.583, 0.471),
        (0.846, 0.577, 0.464),
        (1.01, 0.51, 0.418),
        (1.208, 0.397, 0.313),
        (1.349, 0.291, 0.216),
    ],
    84,
    0.054,
)
profile(milk, [(0.808, 0.584, 0.477), (0.83, 0.584, 0.476)], 84, 0.042)
profile(gold, [(1.31, 0.329, 0.244), (1.327, 0.33, 0.243), (1.382, 0.317, 0.229)], 48)
for j in range(15):
    a = j * pi * 2 / 15
    for v in range(5):
        t = v * 2 * pi / 5
        ang = a + 0.048 * sin(t)
        h = 0.927 + 0.026 * cos(t)
        r = 0.561 + 0.018 * cos(12 * ang) - 0.015 * cos(t)
        ball(milk, r * sin(ang), h, 0.811 * r * cos(ang), 0.018, n=8)
    ball(
        gold,
        (0.568 + 0.018 * cos(12 * a)) * sin(a),
        0.927,
        0.816 * (0.568 + 0.018 * cos(12 * a)) * cos(a),
        0.019,
        n=8,
    )
bow(0, 1.346, -0.251, 0.168, rose)
joint = "Chest"
for s in [-1, 1]:
    ball(milk, s * 0.134, 1.666, 0.183, 0.154, 0.083, 0.066, 0.21 * s)
for i in range(3):
    ball(gold, 0, 1.587 - 0.077 * i, 0.245, 0.028, n=12)
# Cheeks, chin and forehead share a smoothly shaded surface.
part = "Portrait"
joint = "Head"


def contour(v):
    return (
        0.746
        * sqrt(max(0.00001, 1 - v * v))
        * (1 + 0.066 * exp(-(((v + 0.355) / 0.338) ** 2)) + 0.035 * max(0, -v) ** 2)
    )


def face(t, j, m):
    v = sin((j / 46 - 0.5) * (pi - 0.0005))
    return contour(v) * sin(t), 2.516 + 0.718 * v, contour(v) * 0.915 * cos(t) + 0.041


def tone(t, j, p):
    x, y, z = p
    blush = (
        0.75 * exp(-(((abs(x) - 0.465) / 0.152) ** 2) - ((y - 2.321) / 0.093) ** 2)
        if z > 0.25
        else 0
    )
    return shade(
        shade(linear(skin), linear("e58b63"), max(0, y - 2.62) * 1.52),
        linear("ff706c"),
        blush,
    )


surface(tone, 80, 47, face)
ball("ffae82", 0, 2.326, 0.74, 0.045, 0.031, 0.037, n=18)
for s in [-1, 1]:
    ball(skin, s * 0.734, 2.36, -0.014, 0.117, 0.157, 0.103, n=20)
    ball("ee8c75", s * 0.771, 2.355, 0.056, 0.061, 0.081, 0.037)
    ball(gold, s * 0.768, 2.241, 0.061, 0.042)
    for j in range(3):
        x = 0.418 + 0.05 * j
        y = 2.324 + 0.021 * (j % 2)
        z = 0.041 + 0.915 * sqrt(contour((y - 2.516) / 0.718) ** 2 - x * x)
        ball("e7815e", s * x, y, z, 0.012, n=8)
# Thick curved locks follow the skull, with two ribbon-tied curls.
ball(hair, 0, 2.603, -0.196, 0.808, 0.784, 0.622, n=40)


# Hairline curves low behind the ears, high at the temples.
def scalp(a, j, m):
    start = -1.08 + 1.465 * max(0, cos(a)) ** 0.49
    t = start + (pi / 2 - start - 0.0002) * j / 24
    return (
        0.792 * sin(a) * cos(t),
        2.524 + 0.794 * sin(t),
        0.763 * cos(t) * cos(a) - 0.002,
    )


surface(hair, 64, 25, scalp)

for s in [-1, 1]:
    for j in range(3):
        a = 0.046 * j
        ribbon(
            [hair, brown, hair][j],
            [
                (s * (0.15 + 0.11 * j), 3.22, 0.036, 0.079),
                (s * (0.47 + a), 3.006, 0.32, 0.201),
                (s * (0.624 + a), 2.78, 0.352 - a, 0.143),
                (s * (0.645 + a), 2.531, 0.301 - a, 0.105),
                (s * (0.635 + a), 2.347, 0.319 - a, 0.008),
            ],
            14,
            6,
        )
    ribbon(
        "87412f",
        [
            (s * 0.306, 3.183, 0.263, 0.002),
            (s * 0.57, 3.021, 0.452, 0.012),
            (s * 0.688, 2.81, 0.471, 0.014),
            (s * 0.712, 2.61, 0.395, 0.002),
        ],
        9,
        6,
    )
    joint = "Curl" + str(s)
    for i in range(3):
        z = -0.2 - 0.099 * i
        ribbon(
            [brown, hair, "54252a"][i],
            [
                (s * 0.645, 2.33, z, 0.101),
                (s * 0.769, 2.119, z, 0.173),
                (s * (0.795 + i * 0.051), 1.932, z - 0.016, 0.132),
                (s * 0.722, 1.829 + i * 0.039, z, 0.076),
                (s * 0.679, 1.916 + i * 0.028, z, 0.006),
            ],
            14,
            6,
        )
    bow(s * 0.756, 2.217, -0.061, 0.129, coral)
    joint = "Head"
for s in [-1, 1]:
    for j in range(3):
        ribbon(
            [hair, brown, "592429"][j],
            [
                (0.116, 3.204, 0.132, 0.123),
                (0.124 + s * 0.066 * j, 3.071, 0.38 + 0.015 * j, 0.145),
                (0.125 + s * (0.149 + 0.051 * j), 2.947, 0.522 - 0.047 * j, 0.132),
                (
                    0.11 + s * (0.37 + 0.049 * j),
                    2.811 + 0.02 * j,
                    0.49 - 0.084 * j,
                    0.118,
                ),
                (0.092 + s * (0.591 + 0.029 * j), 2.694, 0.373 - 0.065 * j, 0.016),
            ],
            16,
            5,
        )
ribbon(
    brown,
    [
        (0.135, 3.095, 0.361, 0.063),
        (0.069, 2.944, 0.555, 0.11),
        (-0.096, 2.803, 0.639, 0.086),
        (-0.345, 2.707, 0.601, 0.002),
    ],
    14,
    6,
)
part = "Sunhat"
profile(
    "ffd575",
    [
        (2.968, 0.01, 0.01),
        (2.961, 0.919, 0.846),
        (2.944, 1.024, 0.961),
        (2.963, 1.052, 0.971),
        (2.989, 1.039, 0.966),
        (3.047, 0.775, 0.743),
        (3.095, 0.729, 0.681),
        (3.264, 0.708, 0.65),
        (3.371, 0.672, 0.626),
        (3.434, 0.611, 0.559),
        (3.475, 0.481, 0.432),
        (3.499, 0.01, 0.01),
    ],
    64,
)
for i in range(6):
    r = 0.827 + 0.042 * i
    y = 3.041 - i * 0.01
    profile(
        "e59c46", [(y, r, r * 0.934), (y + 0.008, r + 0.011, r * 0.934 + 0.009)], 64
    )
profile(
    coral,
    [
        (3.058, 0.779, 0.736),
        (3.089, 0.768, 0.722),
        (3.243, 0.729, 0.675),
        (3.251, 0.708, 0.665),
    ],
    64,
)
for j in range(4):
    y = 3.283 + j * 0.032
    r = [0.709, 0.698, 0.688, 0.672][j]
    profile("edaa51", [(y, r, r * 0.927), (y + 0.008, r, r * 0.927)], 64)
bow(0, 3.174, -0.71, 0.253, coral)
for s in [-1, 1]:
    ball(teal, 0.493 + s * 0.142, 3.218, 0.585, 0.07, 0.187, 0.034, -s * 0.93)
flower(0.483, 3.153, 0.643, 0.175)
flower(0.651, 3.108, 0.547, 0.093)
# Project eyes, lashes, brows and lips onto the face instead of flat decals.
part = "Expression"
for s in [-1, 1]:

    def eye(t, j, m):
        e = M.get(m, [0] * 8)
        opening = (
            0
            if m in ("Blink", "SMILE_WIDE")
            else max(0, min(1.17, 1 + e[2 if s < 0 else 3] * 162))
        )
        if kind == "brow":
            u = t * 2 - 1
            x = 0.295 + 0.126 * u
            y = (
                2.671
                + e[4 if s < 0 else 5] * 16
                + 0.036 * (1 - u * u)
                - u * 0.009
                + (0.012 if j else -0.012) * sin(pi * t) ** 0.48
            )
            dz = 0.008
        elif kind == "lash":
            u = 2 * t - 1
            x = 0.286 + 0.151 * u
            y = (
                2.472
                + opening * (0.181 * sqrt(max(0, 1 - u * u)) + 0.007)
                + 0.046 * (1 - opening) * (1 - u * u)
                + (0.018 if j else -0.013) * sin(pi * t) ** 0.39
            )
            dz = 0.041
        else:
            r = 0.0001 + j / 4
            x = 0.286 + cx + rx * sin(t) * r
            y = 2.469 + opening * (cy + ry * cos(t) * r) + 0.043 * (1 - opening)
            dz = layer - 0.075 * (1 - opening) ** 5
        return (
            s * x,
            y,
            0.041
            + 0.915 * sqrt(max(0.01, contour((y - 2.516) / 0.718) ** 2 - x * x))
            + dz,
        )

    kind = "disc"
    for c, cx, cy, rx, ry, layer in [
        ("fff7e7", 0, 0, 0.155, 0.183, 0.009),
        (dark, 0.004, 0.008, 0.138, 0.179, 0.015),
        ("904025", 0.004, -0.013, 0.122, 0.151, 0.021),
        ("e68e33", 0.004, -0.073, 0.102, 0.079, 0.026),
        ("2a1522", 0.003, 0.033, 0.114, 0.132, 0.029),
        ("ffffff", -0.048 * s, 0.092, 0.046, 0.045, 0.039),
        (milk, 0.057 * s, -0.061, 0.019, 0.018, 0.041),
    ]:
        surface(c, 26, 5, eye)
    for kind in ("brow", "lash"):
        surface(hair if kind == "brow" else dark, 26, 2, eye, closed=False)


def mouth(t, j, m):
    width, gap, _, _, _, _, corner, jaw = M.get(m, [0] * 8)
    u = 2 * t - 1
    r = max(0.037, 0.099 + width * 5.6) if m != "SURPRISE" else 0.062
    x = r * u
    center = 2.163 + jaw * 5 + (0.035 + corner * 5.1) * u * u
    h = (0.011 + gap * (4 if m == "PUCKER" else 7)) * max(0, 1 - u * u) ** 0.68
    y = center + h * (lo if not j else hi)
    return (
        x,
        y,
        0.041 + 0.915 * sqrt(contour((y - 2.516) / 0.718) ** 2 - x * x) + offset,
    )


for c, lo, hi, offset in [("68222b", -1, 1, 0.01), ("ff7a80", -0.94, -0.42, 0.015)]:
    surface(c, 26, 2, mouth, closed=False)
# Export indexed meshes with linear vertex colors and smooth joint weights.
# Tuck flyaway locks under the brim and keep the silhouette when the hat is off.
for i, (x, y, z) in enumerate(parts["Portrait"][0]):
    if z > 2.86:
        f = min(1, (z - 2.86) / 0.135)
        r = math.hypot(x, y)
        q = 1 - max(0, r - 0.79) / r * f if r else 1
        parts["Portrait"][0][i] = (x * q, y * q, z)
# Fit the crown over the full volume of the swept locks.
for i, (x, y, z) in enumerate(parts["Sunhat"][0]):
    parts["Sunhat"][0][i] = (x * 1.109, y * 1.185 + 0.064, z + 0.023)
for name, (vs, fs, colors, weights, keys) in parts.items():
    data = bpy.data.meshes.new(name)
    data.from_pydata(vs, [], fs)
    data.update()
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    for f in data.polygons:
        f.use_smooth = True
    a = data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    for v, c in zip(a.data, colors):
        v.color = (*c, 1)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = False
    nodes = mat.node_tree.nodes
    b = nodes.get("Principled BSDF")
    b.inputs["Roughness"].default_value = 0.59
    attr = nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Color"
    mat.node_tree.links.new(attr.outputs[0], b.inputs["Base Color"])
    data.materials.append(mat)
    groups = {k: obj.vertex_groups.new(name=k) for k in bones}
    for i, w in enumerate(weights):
        for k, v in w.items():
            if v > 0:
                groups[k].add([i], v, "REPLACE")
    obj.parent = arm
    obj.modifiers.new("Pose", "ARMATURE").object = arm
    if name == "Expression":
        obj.shape_key_add(name="Basis")
        for mood, coords in keys.items():
            key = obj.shape_key_add(name=mood)
            for v, q in zip(key.data, coords):
                v.co = q


# Bake looping actions. All authored rotations below are Y-up.
def sole_height(side):
    b = arm.pose.bones["Foot" + str(side)]
    mat = b.matrix @ b.bone.matrix_local.inverted()
    return min((mat @ p).z for p in soles[side])


soles = {
    s: [
        Vector(v)
        for v, w in zip(parts["Costume"][0], parts["Costume"][3])
        if "Foot" + str(s) in w and v[2] < 0.1
    ]
    for s in [-1, 1]
}
for name, frames in [
    ("Idle", 108),
    ("Wave", 84),
    ("Walk", 32),
    ("Run", 22),
    ("Dance", 72),
]:
    action = bpy.data.actions.new(name)
    arm.animation_data_create()
    arm.animation_data.action = action
    for frame in range(0, frames + 1, 2):
        a = 2 * pi * frame / frames
        for b in arm.pose.bones:
            b.rotation_mode = "XYZ"
            b.rotation_euler = (0, 0, 0)
            b.location = (0, 0, 0)

        def rot(k, x=0, y=0, z=0):
            arm.pose.bones[k].rotation_euler = (x, -z, y)

        run = name == "Run"
        move = run or name == "Walk"
        dance = name == "Dance"
        wave = name == "Wave"
        swing = sin(a)
        bounce = (1 - cos(2 * a)) / 2
        greet = sin(a / 2) ** 2
        arm.pose.bones["Hips"].location.z = (
            (0.139 if run else 0.054) * bounce
            if move
            else (0.12 * bounce if dance else 0.016 * sin(a))
        )
        rot(
            "Chest",
            0.179 if run else 0.032 * sin(a),
            0.16 * swing if move else 0.17 * sin(2 * a) if dance else 0.04 * swing,
            0.128 * swing if dance else 0,
        )
        rot(
            "Head",
            -0.1 if run else -0.041 * cos(a),
            0.076 * swing,
            0.18 * greet if wave else 0.084 * sin(a + 0.3),
        )
        rot(
            "Hem",
            0.047 * cos(a),
            -0.128 * swing if move else 0.066 * swing,
            0.14 * sin(a - 0.7) if dance else 0.018 * swing,
        )
        for s in (-1, 1):
            k = str(s)
            phase = a + (pi if s < 0 else 0)
            rot(
                "Curl" + k,
                0.11 * sin(phase),
                0.13 * cos(phase),
                s * (0.14 * bounce if move or dance else 0.055 * sin(a)),
            )
            rot(
                "Arm" + k,
                (0.79 if run else 0.49) * sin(phase) if move else -0.12,
                0,
                s * (0.092 + 0.05 * sin(a)),
            )
            rot("Elbow" + k, -0.95 if run else -0.18)
            if wave and s == 1:
                rot("Arm" + k, -0.18, 0, 0.12 + 1.925 * greet)
                rot("Elbow" + k, -0.26, 0, (0.27 + 0.385 * sin(4 * a)) * greet)
                rot("Wrist" + k, 0, 0, 0.3 * sin(4 * a) * greet)
            if dance:
                rot("Arm" + k, -0.14, 0, s * (1.18 + 0.76 * sin(phase)))
                rot("Elbow" + k, -0.27, 0, s * 0.5)
            if move:
                rot("Leg" + k, -(0.82 if run else 0.51) * sin(phase) - 0.08)
                bend = max(0, -cos(phase))
                rot("Knee" + k, (1.26 if run else 0.68) * bend + 0.04)
                rot("Foot" + k, -0.28 * sin(phase) - 0.27 * bend)
            if dance:
                rot("Leg" + k, 0, 0, 0.28 * s * max(0, s * swing))
        # Plant the lower shoe and allow an airborne phase only for the run and dance.
        bpy.context.view_layer.update()
        lift = 0.104 * bounce if run else 0.085 * bounce if dance else 0
        arm.pose.bones["Hips"].location.z += (
            0.012 + lift - min(sole_height(1), sole_height(-1))
        )
        for b in arm.pose.bones:
            b.keyframe_insert("rotation_euler", frame=frame)
        arm.pose.bones["Hips"].keyframe_insert("location", frame=frame)
arm.animation_data.action = None
for a in bpy.data.actions:
    a.use_fake_user = True
for b in arm.pose.bones:
    b.matrix_basis.identity()
scene.frame_start = 0
scene.frame_end = 108
scene.frame_set(0)
for b in arm.pose.bones:
    b.matrix_basis.identity()
bpy.ops.wm.save_as_mainfile(filepath=str(Path.cwd() / "Summer.blend"))
bpy.ops.export_scene.gltf(
    filepath=str(root.parents[1] / "games/studio/Summer.glb"),
    export_format="GLB",
    export_animations=True,
    export_animation_mode="ACTIONS",
    export_morph_normal=False,
    export_morph=True,
    export_morph_animation=False,
    export_force_sampling=True,
    export_yup=True,
)
