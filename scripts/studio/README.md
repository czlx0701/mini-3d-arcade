# Summer Pop

The static page at `games/studio/real.html` uses two locally baked assets.
The original Blender character and its scripts still serve the cartoon studio.

To rebuild, use a Python 3.12 environment with NumPy, SciPy, embreex and
[GNM Shape](https://github.com/google/GNM/tree/main/gnm/shape) installed.
Use the official Head v3.0 and Body v4.0 preview NPZs locally. From the arcade root run

```sh
python scripts/studio/portrait.py /path/to/gnm_head.npz games/studio/face.bin
python scripts/studio/tailor.py /path/to/gnm_body.npz games/studio/rig.bin
python scripts/generate-precache.py
```

The projected UVs are fitted to the fictional portrait in `summer.jpg`.
Body v4 supplies joint measurements and hands. The custom rig uses a
shortened skeleton, skinned garments and shoes, with no hidden body surface
under the clothes. Hair, the dance and foot placement are built in real.js.
The character is an artistic approximation, not an age-calibrated GNM model.
The studio background and portrait are generated textures. Summer Pop is an
original instrumental loop generated with Sound, 32 beats at 120 BPM.

The bake uses Embree to estimate short-range ambient occlusion separately for each arm, leg, the torso and the face. The browser only reads the baked vertex colors. The two shoulder helper bones are created at runtime.

The portrait bake samples the skin at 257 angles and 73 heights, excluding the ears. It stores a hairline and scalp radii after the triangle indices. The seven relative targets are smile, left and right eye closure, brow lift, asymmetric brow lift, jaw opening and lateral lip movement. The choreography combines them using beat position, wrist positions and jump height. Rebuild the portrait and update the matching reader in real.js together when changing this layout.

The body bake retains three GNM joints per digit and the two strongest weights per hand vertex. At runtime each dance phrase drives coordinated finger curl, spread and wrist rotation. The eyelash anchors in real.js use the original GNM Head v3 vertex order and mirror correspondence. If the topology changes, update the lid indices before rebuilding. Expression normals are calculated once at load time from the relative targets.

The browser builds seven relative garment targets from the bind pose. Left and right arm elevation pull the sweater, elbow and knee flexion compress the fabric locally, and a delayed beat and jump signal moves the hem. These are pose corrections without cloth collision simulation. The embroidered star and raglan stitching use bind-space coordinates so the pattern follows the fabric. Keep their placement in sync with the torso profile in tailor.py.
