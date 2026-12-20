# Chroma Glass Study

A standalone browser study of a chromatic beryllium optical-glass voxel. The original shader study is at `/`; `/physical.html` is a separate Three.js physically based lighting study with 48 closed tetrahedral cells, a studio environment, adjustable softboxes, a receiving floor and a directional cast shadow.

## Run locally

Install dependencies and serve this folder locally:

```sh
npm install
python3 -m http.server 4322
```

Then open <http://localhost:4322> for the shader study or <http://localhost:4322/physical.html> for the physical studio. Drag to orbit and scroll to zoom.

## Physical studio

The physical studio builds each tetrahedron as a closed mesh with individually tinted triangular faces and narrow geometric bevel facets. Per-face `MeshPhysicalMaterial` instances provide transmission, attenuation, clearcoat and environment reflections. A procedural studio environment supplies cyan, amber, white and violet softbox reflections. The WebGL preview adds a live planar floor reflection, shadows cast by the tetrahedral meshes, and cyan, amber and violet floor-light pools that follow their corresponding softbox controls. The controls tune the lights, glass transmission and roughness, floor reflection strength and shadow opacity. This is a real-time rasterized Three.js material study: the glass uses environment-based reflections and raster transmission, while the floor mirror is rendered from the live scene; it is not a path-traced optical simulation.

## Material study

The default camera is the logo lockup: its 24 visible triangle colors and centroid map come from the Chroma mark palette. Six named face directions and a seventh internal-face group carry stable IDs, while each triangle stores its own base color and facet ID. The shader uses those colors directly at the default angle. As the camera or geometry moves, it gradually blends into wavelength-dependent refraction, Beer-Lambert absorption, view-dependent studio reflection and beveled cell geometry. The clean logo shell uses an analytic ray-through-box path; the optical view carries each tetrahedron's four vertices into the shader and traces the refracted path to that cell's exit face. Neither path uses recursive scene ray tracing.

The mesh builder keeps both the clean outside shell and all 48 closed tetrahedral cells. Face IDs are ordered `+X`, `-X`, `+Y`, `-Y`, `+Z`, `-Z`, and `internal`; triangle IDs are deterministic within each built mesh. The resting logo uses the clean shell. As the optical view engages, the clean shell crossfades into the closed tetrahedra over the camera rotation range; internal triangular interfaces and narrow geometric bevel faces fade in with the glass response, avoiding a sudden topology switch. The Studio controls can disable this face replacement to keep the logo shell during rotation. Vertex inputs also support a radial cube-to-sphere morph, a tetra cell explode, and a time-driven hover offset; the cell exit geometry follows those deformations. Per-direction dispersion, reflection and thickness multipliers are kept in `renderer.faces` for local material tuning. Three studio lights have independent direction, color and power, and each adds a reflected rectangular panel in the glass. A procedural equirectangular studio environment adds broad cyan, amber, violet and white softbox reflections; roughness samples its mip levels to soften those reflections. The Studio controls adjust cell spread, morph and hover, each light source, environment fill, facet lighting, glass reflection, thickness, roughness, bevel reflection, tetrahedron seam separation, cast-shadow strength and a fading floor reflection. The cube's vertical axis stays upright and its bottom face remains level; the floor backdrop begins at the projected bottom contact point. A screen-space contact shadow follows that point; in the rotated optical view, a second soft directional cast and tighter contact shade make it read against the floor, shifting opposite the cyan and amber keys as the gem rotates or deforms. Cyan, amber and violet light pools spread across the dark floor beneath it and respond to their corresponding light controls. The floor, reflection and shadows are screen-space treatments behind the 3D glass mesh, not a ray-traced floor plane.

URL parameters are available for visual studies: `dispersion` from -3 to 3, `reflection` from 0 to 1, `saturation` from 0.6 to 4, `thickness` from 0 to 1, `roughness` from 0.02 to 0.8, `edge` from 0 to 2, `separation` from 0 to 0.08, `density` from 0 to 3, `optical` from 0 to 1 to force the material blend, `faceReplacement` from 0 to 1, `explode` from 0 to 1.5, `morph` from 0 to 1, `hover` from 0 to 0.15, `cyan`, `amber` and `violet` light power from 0 to 3, `environment` fill from 0 to 3, `surface` facet light from 0 to 2, `shadow` from 0 to 1, and `floorReflection` from 0 to 0.8. Saturation is applied after the optical tone curve so rotated glass retains chroma without changing the exact face-on logo palette. Without `optical`, the shader selects logo colors at the default camera and increases the glass response as the camera or geometry changes. Example: `?dispersion=-0.5&reflection=0.78&saturation=3.2&thickness=0.82&roughness=0.06&edge=1.7&separation=0.012&density=0.56&explode=0.7&cyan=1.6&amber=1.55&violet=0.45&environment=2.1&surface=1&shadow=0.48&floorReflection=0.56`.

## License

MIT © Zach Shallbetter
