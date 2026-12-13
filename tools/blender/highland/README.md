# Highland Isle assets

From the project root, run the following with Blender 5.3 on your PATH. The generator clears the scene in its own background Blender process.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/blender/highland/generate.py
npm run build
```

The generators use metres and take game-space coordinates with Y up. The mesh helper converts them to Blender coordinates before glTF export. All five GLBs use Draco. The existing harbor models use Meshopt.

- `terrain.py` writes 30 terrain tiles with three resolutions and shared edge heights and normals, plus a centimetre height grid with 1 m spacing. Walking, boat grounding and shoreline foam sample that same triangulated surface.
- `landmarks.py` writes the airfield, glacier formations, castle, and the castle's wall, stair and floor data. Keep the gate hinge and the openings aligned when editing the castle.
- `aircraft.py` builds the lofted fuselage, cockpit and hinged flight surfaces. `nature.py` models the trees, flowers and articulated animals. `masonry.py` builds the round towers, stone arches and vaulted hangar.
- `objects.py` writes the aircraft and its control pivots, the board, two foliage detail levels, and the articulated animal hierarchies with stride clips. Wildlife AI drives the limb pivots at runtime.
- The outputs live in `lantern-cay/highland/assets/`. The renderer switches terrain resolution at 45 m and 115 m, landmark models at 74 m, the airplane at 48 m, and animals at 27 m. Foliage instances share geometry and materials inside 24 m patches.

The normal game starts at the harbor. Append `?start=highland` to the game URL to start beside the airplane or `?start=summit` to start at the wingsuit launch. The chart marks the airport, surf beach, glacier and castle.
