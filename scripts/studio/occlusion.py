"""Bake near-field contact shading into linear vertex colors."""

import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from scipy.sparse import coo_matrix


def unit(v):
    return v / np.maximum(1e-9, np.linalg.norm(v, axis=1, keepdims=True))


def visibility(p, faces, radius):
    p = np.ascontiguousarray(p, dtype="f")
    f = np.ascontiguousarray(faces, dtype="i")
    scene = EmbreeScene()
    mesh = TriangleMesh(scene, p, f)
    a, b, c = p[f.T]
    normals = np.zeros_like(p)
    cross = np.cross(b - a, c - a)
    for i in f.T:
        np.add.at(normals, i, cross)
    normals = unit(normals)
    # Cosine-distributed Fibonacci samples in each vertex's tangent frame.
    tangent = unit(np.cross(normals, [0.041, 1, 0.11]))
    bitangent = np.cross(normals, tangent)
    origin = p + normals * (radius * 0.017)
    occ = np.zeros(len(p))
    samples = 56
    for i in range(samples):
        r = np.sqrt((i + 0.5) / samples)
        angle = i * 2.39996323
        direction = (
            r * (np.cos(angle) * tangent + np.sin(angle) * bitangent)
            + np.sqrt(1 - r * r) * normals
        )
        hit = scene.run(origin, direction.astype("f"), query="DISTANCE")
        occ += np.clip(1 - hit / radius, 0, 1) ** 2
    occ /= samples
    adjacency = coo_matrix(
        (np.ones(f.size), (f.ravel(), np.roll(f, 1, axis=1).ravel())),
        shape=(len(p), len(p)),
    ).tocsr()
    blur = (adjacency @ occ) / np.maximum(1, adjacency.sum(axis=1).A1)
    return np.clip(1 - 1.04 * (0.58 * occ + 0.42 * blur), 0.35, 1)
