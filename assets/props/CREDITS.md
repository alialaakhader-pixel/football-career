# Street props — sources and licences

All models in this folder come from the tevy.dev free asset library
(https://tevy.dev, catalogue: https://tevy.dev/models.json). Every entry below is
licensed **CC0 1.0 Universal** (public domain dedication): free for commercial use,
no attribution required. Credits are listed anyway so the source is traceable.

Download pattern used: `https://tevy.dev/models/<slug>/v1/lod0.glb`
(lod1 / lod2 exist for the same slugs and are used where a lower triangle count is needed).

| File | Slug | Licence | Triangles | Draw calls | Bytes |
|---|---|---|---|---|---|
| black-steel-street-bollard.glb | black-steel-street-bollard | CC0-1.0 | 408 | 1 | 199,752 |
| traffic-cone.glb | traffic-cone | CC0-1.0 | 1,679 | 1 | 475,116 |
| city-street-lamp.glb | city-street-lamp | CC0-1.0 | 3,600 | 2 | 882,800 |
| fire-hydrant.glb | fire-hydrant | CC0-1.0 | 4,425 | 1 | 783,604 |
| traffic-light.glb | traffic-light | CC0-1.0 | 3,488 | 4 | 643,256 |
| city-litter-bin.glb | city-litter-bin | CC0-1.0 | 56,790 | 2 | 6,587,784 |

Notes:
- These files use `EXT_meshopt_compression`, `KHR_mesh_quantization` and
  `KHR_texture_basisu`. They load in three.js only with `KTX2Loader`
  (transcoder at `lib/addons/libs/basis/`) and `MeshoptDecoder`.
- `city-litter-bin.glb` is 56,790 triangles, too heavy to repeat around the map.
  Use its lod1/lod2 for instancing, or drop it from the scene.
- `goal.glb` in this folder is not from tevy.dev; it is this project's own asset.

Intended replacements (primitives currently in the scene → model):
- box "buildings" / "barriers" / "benches" → road-barrier, benches (to be added)
- sphere/circle "trees" → apple-tree, cherry-blossom-tree, clipped-hedge (to be added)
- box "cars" → family-minivan, delivery-van, city-bus (to be added)
- box "street lamps" / "bins" / "bollards" / "traffic lights" → the six above
