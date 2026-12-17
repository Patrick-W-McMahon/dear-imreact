# Third-party code in the avatar renderers

`vendor-three.js` and `vendor-live2d.js` are built from npm packages by `skynet-web/avatar-runtime`
(`npm install && npm run build`); their licence comments are kept at the end of each file.

| Package | Version | Licence |
|---|---|---|
| three (with GLTFLoader, FBXLoader and fflate from its add-ons) | 0.186.1 | MIT |
| @pixiv/three-vrm, @pixiv/three-vrm-animation | 3.5.5 | MIT |
| pixi.js, @pixi/unsafe-eval | 7.4.3 | MIT |
| pixi-live2d-display-lipsyncpatch (includes the Live2D Cubism Framework for Web) | 0.5.0-ls-8 | MIT; the Cubism Framework is under the Live2D Open Software License |

Not included, and shipped by the avatar's plugin when needed:

- **Live2D Cubism Core** (`live2dcubismcore.min.js`): Live2D Proprietary Software License.
- **Spine Web Player** (`spine-player.min.js`): Spine Runtimes License; using it needs a Spine licence.
