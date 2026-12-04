# MAINT. UNIT 01 · rig spec for the Kanji Archive

The maintenance robot in the archive is animated procedurally in `robot.js`. Nothing is keyframed:
foot placement, gait, arm swing, lean, head look and the capsule work pose are solved every frame on a
small canonical skeleton, then written onto whatever skeleton is bound. Today that is the blocky
placeholder; later it is your model, loaded from a `.glb` and matched to the canonical joints by name.

You can name and orient your joints however you like. Only four things must hold: units, facing, T-pose
bind, and a joint for each required canonical joint.

## 1. Canonical joints (23, no fingers)

```
root                         (optional: the motion happens on a parent group)
└─ pelvis                    REQUIRED, also takes the hip bob / sway translation
   ├─ spine_01               optional
   │  └─ spine_02            optional
   │     └─ chest            REQUIRED
   │        ├─ neck          optional
   │        │  └─ head       REQUIRED
   │        ├─ clavicle_l    optional
   │        │  └─ upperarm_l REQUIRED
   │        │     └─ lowerarm_l REQUIRED
   │        │        └─ hand_l  REQUIRED (one piece, no finger joints)
   │        └─ clavicle_r … (mirror)
   ├─ thigh_l                REQUIRED
   │  └─ calf_l              REQUIRED
   │     └─ foot_l           REQUIRED (ankle pivot)
   │        └─ toe_l         optional (ball of the foot)
   └─ thigh_r … (mirror)
```

`_l` is the character's own left, which is +X when it faces +Z. A joint you skip just loses its share of
the motion (for example, no `spine_02` means the chest twist sits on the other spine joints). Extra
joints in your rig (twist, armour, antenna, fingers) are fine: they follow their parent and are left
alone. Fingers are not driven: the hands are single pieces.

Placeholder rest positions in metres (from your `karatto_rook.fbx`: 1.85 m tall, shoulders at 1.47 m,
hips at 0.95 m, knees at 0.53 m, ankles at 0.10 m, wrists at ±0.72 m in T-pose):

| joint | x | y | z |
|---|---|---|---|
| pelvis | 0 | 0.97 | 0 |
| spine_01 / spine_02 / chest | 0 | 1.08 / 1.21 / 1.34 | 0 |
| neck / head | 0 | 1.57 / 1.65 | 0 |
| clavicle / upperarm / lowerarm / hand (left) | 0.05 / 0.20 / 0.46 / 0.72 | 1.48 / 1.47 / 1.47 / 1.47 | 0 |
| thigh / calf / foot / toe (left) | 0.10 | 0.93 / 0.53 / 0.10 / 0.03 | 0 / 0 / 0 / 0.13 |

Your rig does not need these exact positions. The solver reads leg and arm lengths, hip width and ankle
height from your bind pose.

## 2. Space, scale and bind pose

- **Up axis Y, facing +Z**, character's left on +X. This is Maya's default and glTF's convention, and
  your FBX already matches.
- **Feet on the ground plane, centred on the origin.**
- **Bind pose = T-pose**, arms horizontal and straight, palms down, legs straight down, feet pointing +Z.
  The canonical rotations are deltas from a T-pose, so an A-pose bind would make every arm angle wrong.
- **Joint orients: anything.** Maya's X-down-the-bone, Y-up, mirrored behaviour: all fine. The binding
  computes each joint's rest rotation in character space and converts the deltas (tested with random
  joint orients and different names: same motion).
- **Scale:** export in real-world size if you can (1.85 m). Your FBX is 1.846 units tall with the FBX unit
  set to centimetres, which means it is 1.85 cm in Maya terms. Either set the scene to metres before
  modelling further, or scale to 185 cm. The loader also rescales the model to `height` (default 1.85 m)
  using its bounding box, so a wrong unit won't break it, it only adds a scale node.
- Freeze transforms on meshes and delete history before binding. No scale on joints.

## 3. Skinning and meshes

- Rigid weights (one joint per vertex) suit hard-surface parts and are cheapest. Up to 4 influences per
  vertex are supported if you want soft areas.
- Meshes can also be parented straight under joints instead of being skinned. Both work.
- Budget: under ~15k triangles, one or a few meshes. The corridor already draws a lot.
- Materials: only the base colour (factor and optional texture) is used. The archive relights the robot
  with its own banded light, rim and haze so it matches the corridor. Glowing parts (visor, status
  lights) can come later as a named material we map to emissive.

## 4. What not to export

Control curves, IK handles, constraints, locators, blendshapes, animation. Only joints and meshes.

## 5. Export to .glb from Maya

Maya has no built-in glTF exporter. Options, in order of preference:

1. **Maya2glTF** plug-in (iimachines, still maintained): select the mesh(es), export `.glb`, untick
   animation. Keeps joint names.
2. **Babylon.js Maya exporter** (glTF/GLB output): export selected, skinning on, animation off.
3. **FBX → Blender → glTF:** export FBX from Maya (Skins on, Animation off, Up axis Y, units cm or m),
   import in Blender, then File › Export › glTF 2.0 (.glb) with "+Y up", "Apply modifiers" and
   "Deform bones only" on, Animation off. Blender renames nothing, but it adds an armature node: harmless.

## 6. Joint-name map and dropping it in

Make a map from canonical name to your joint name. Anything you leave out is guessed from common names
(hips, spine, upperarm/shoulder, forearm/elbow, wrist, thigh/hip, knee, ankle, with L/R, Left/Right,
`_l`/`_r` prefixes or suffixes, Maya namespaces, `_JNT` and `C_` tags).

```json
{
  "pelvis": "C_hips_JNT",
  "spine_01": "C_spineA_JNT", "spine_02": "C_spineB_JNT", "chest": "C_chest_JNT",
  "neck": "C_neck_JNT", "head": "C_head_JNT",
  "clavicle_l": "L_clav_JNT", "upperarm_l": "L_shoulder_JNT", "lowerarm_l": "L_elbow_JNT", "hand_l": "L_wrist_JNT",
  "clavicle_r": "R_clav_JNT", "upperarm_r": "R_shoulder_JNT", "lowerarm_r": "R_elbow_JNT", "hand_r": "R_wrist_JNT",
  "thigh_l": "L_hip_JNT", "calf_l": "L_knee_JNT", "foot_l": "L_ankle_JNT", "toe_l": "L_toes_JNT",
  "thigh_r": "R_hip_JNT", "calf_r": "R_knee_JNT", "foot_r": "R_ankle_JNT", "toe_r": "R_toes_JNT"
}
```

**Test it first on the bench:** open `robot-bench.html` (next to the archive), paste the map, click
"Load .glb". It lists the joints it matched, then you can switch Idle / Walk / Run / Sprint / Work
capsule / Charge, view side, front or ¾, toggle the joints, and slow time to ×0.25.

**Then turn it on in the archive:** put the file at `kanji-archive/robot/unit01.glb` and set, in
`index.html`:

```js
const ROBOT = { glb: 'robot/unit01.glb', height: 1.85, map: { /* the map above */ } };
```

If a required joint is missing, the archive keeps the placeholder and logs which joints it could not find.

## 7. What the procedural rig does (for tuning later)

- **Feet:** two-bone IK, knees toward the heading. Each foot stays planted in the world during stance
  and swings to a landing spot predicted from velocity. Standing still, it takes small settle steps
  when a foot drifts or the body turns.
- **Gait from speed:** walk below ~2 m/s, run above (longer flight phase, more lean, pumping arms),
  sprint above ~7 m/s, used when the view warps along the deck. It stays on the ground: the legs cycle
  in place at a fast cadence (high knee drive, heel kick) with a strong forward lean and hard arm pumps,
  plus a speed-line smear and dust. A hard stop turns into a skid: it leans back, braces both legs
  forward and kicks up dust. Cadence and stride grow with speed.
- **Body:** the pelvis bobs twice per cycle, sways over the stance foot, drops to keep both feet in reach.
  The spine leans into speed and acceleration, counter-twists the hips and banks into turns.
- **Secondary:** arms are damped springs driven by the gait. The head is stabilised and looks at the
  cursor, or at the hands while working.
- **Capsule work:** when a capsule opens, the unit goes to its right side, faces it, steadies one hand
  on the rim and taps through a small pattern on the side panel with the other (arm IK).
- **Follow:** it follows the cursor along the walking lane with a dead zone and eased speed, so it is
  never glued to the pointer. "Dock" sends it back to charge. "Find" moves the view to it.
