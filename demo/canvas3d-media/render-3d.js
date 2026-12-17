/* 3D avatars: VRM (0.x and 1.0), glTF / GLB and FBX, with extra animations from .vrma, .glb and .fbx files.
 * Mixamo FBX animations are retargeted onto VRM humanoids. Uses window.SkyNetThree (vendor-three.js). */
(function () {
  "use strict";
  const K = window.SkyNetThree;
  const { THREE } = K;
  const DEG = Math.PI / 180;

  // Mixamo bone -> VRM humanoid bone (for FBX animations on VRM models).
  const MIXAMO = {
    mixamorigHips: "hips", mixamorigSpine: "spine", mixamorigSpine1: "chest", mixamorigSpine2: "upperChest", mixamorigNeck: "neck", mixamorigHead: "head",
    mixamorigLeftShoulder: "leftShoulder", mixamorigLeftArm: "leftUpperArm", mixamorigLeftForeArm: "leftLowerArm", mixamorigLeftHand: "leftHand",
    mixamorigLeftHandThumb1: "leftThumbMetacarpal", mixamorigLeftHandThumb2: "leftThumbProximal", mixamorigLeftHandThumb3: "leftThumbDistal",
    mixamorigLeftHandIndex1: "leftIndexProximal", mixamorigLeftHandIndex2: "leftIndexIntermediate", mixamorigLeftHandIndex3: "leftIndexDistal",
    mixamorigLeftHandMiddle1: "leftMiddleProximal", mixamorigLeftHandMiddle2: "leftMiddleIntermediate", mixamorigLeftHandMiddle3: "leftMiddleDistal",
    mixamorigLeftHandRing1: "leftRingProximal", mixamorigLeftHandRing2: "leftRingIntermediate", mixamorigLeftHandRing3: "leftRingDistal",
    mixamorigLeftHandPinky1: "leftLittleProximal", mixamorigLeftHandPinky2: "leftLittleIntermediate", mixamorigLeftHandPinky3: "leftLittleDistal",
    mixamorigRightShoulder: "rightShoulder", mixamorigRightArm: "rightUpperArm", mixamorigRightForeArm: "rightLowerArm", mixamorigRightHand: "rightHand",
    mixamorigRightHandThumb1: "rightThumbMetacarpal", mixamorigRightHandThumb2: "rightThumbProximal", mixamorigRightHandThumb3: "rightThumbDistal",
    mixamorigRightHandIndex1: "rightIndexProximal", mixamorigRightHandIndex2: "rightIndexIntermediate", mixamorigRightHandIndex3: "rightIndexDistal",
    mixamorigRightHandMiddle1: "rightMiddleProximal", mixamorigRightHandMiddle2: "rightMiddleIntermediate", mixamorigRightHandMiddle3: "rightMiddleDistal",
    mixamorigRightHandRing1: "rightRingProximal", mixamorigRightHandRing2: "rightRingIntermediate", mixamorigRightHandRing3: "rightRingDistal",
    mixamorigRightHandPinky1: "rightLittleProximal", mixamorigRightHandPinky2: "rightLittleIntermediate", mixamorigRightHandPinky3: "rightLittleDistal",
    mixamorigLeftUpLeg: "leftUpperLeg", mixamorigLeftLeg: "leftLowerLeg", mixamorigLeftFoot: "leftFoot", mixamorigLeftToeBase: "leftToes",
    mixamorigRightUpLeg: "rightUpperLeg", mixamorigRightLeg: "rightLowerLeg", mixamorigRightFoot: "rightFoot", mixamorigRightToeBase: "rightToes",
  };

  const stem = (p) => String(p).split("/").pop().replace(/\.(vrma|glb|gltf|fbx|vrm)$/i, "");
  /** FBX takes: drop Mixamo's empty "Take 001", name a lone "mixamo.com" take after the file (same rule as the scan). */
  function fbxClips(clips, file) {
    let list = clips.slice();
    if (list.length > 1) list = list.filter((c) => !(c.name === "Take 001" && c.duration <= 1.05));
    for (const c of list) if (c.name === "mixamo.com" && list.length === 1) c.name = stem(file);
    return list;
  }

  // Gestures every VRM humanoid gets without animation files. Keys: [seconds, {bone: [x, y, z] degrees}], on top
  // of the relaxed pose (arms down). Bones not named keep the relaxed pose.
  const REST = { leftUpperArm: [0, 0, -70], rightUpperArm: [0, 0, 70], leftLowerArm: [0, -14, 0], rightLowerArm: [0, 14, 0], leftHand: [0, 0, 5], rightHand: [0, 0, -5] };
  const GESTURES = {
    wave: { d: 2.6, k: [[0, {}], [0.45, { rightUpperArm: [-50, 0, 62], rightLowerArm: [0, 125, 0] }], [0.75, { rightUpperArm: [-50, 0, 62], rightLowerArm: [-18, 125, 0], rightHand: [0, 0, 15] }],
      [1.05, { rightUpperArm: [-50, 0, 62], rightLowerArm: [18, 125, 0], rightHand: [0, 0, -15] }], [1.35, { rightUpperArm: [-50, 0, 62], rightLowerArm: [-18, 125, 0], rightHand: [0, 0, 15] }],
      [1.65, { rightUpperArm: [-50, 0, 62], rightLowerArm: [18, 125, 0], rightHand: [0, 0, -15] }], [1.95, { rightUpperArm: [-50, 0, 62], rightLowerArm: [0, 125, 0] }], [2.6, {}]] },
    nod: { d: 1.4, k: [[0, {}], [0.3, { head: [22, 0, 0], neck: [8, 0, 0] }], [0.6, { head: [-4, 0, 0] }], [0.9, { head: [18, 0, 0], neck: [6, 0, 0] }], [1.4, {}]] },
    shake: { d: 1.6, k: [[0, {}], [0.3, { head: [0, 22, 0] }], [0.65, { head: [0, -22, 0] }], [1.0, { head: [0, 18, 0] }], [1.3, { head: [0, -8, 0] }], [1.6, {}]] },
    shrug: { d: 1.8, k: [[0, {}], [0.45, { leftShoulder: [0, 0, 14], rightShoulder: [0, 0, -14], leftUpperArm: [0, 25, -62], rightUpperArm: [0, -25, 62], leftLowerArm: [0, -70, 0], rightLowerArm: [0, 70, 0], head: [0, 0, 10] }],
      [1.2, { leftShoulder: [0, 0, 14], rightShoulder: [0, 0, -14], leftUpperArm: [0, 25, -62], rightUpperArm: [0, -25, 62], leftLowerArm: [0, -70, 0], rightLowerArm: [0, 70, 0], head: [0, 0, 10] }], [1.8, {}]] },
    bow: { d: 2.2, k: [[0, {}], [0.6, { spine: [18, 0, 0], chest: [14, 0, 0], head: [8, 0, 0] }], [1.4, { spine: [18, 0, 0], chest: [14, 0, 0], head: [8, 0, 0] }], [2.2, {}]] },
    think: { d: 3.2, k: [[0, {}], [0.6, { rightUpperArm: [0, 30, 72], rightLowerArm: [0, 135, 0], rightHand: [0, 0, -20], head: [8, 0, -8], leftUpperArm: [0, -25, -72], leftLowerArm: [0, -95, 0] }],
      [2.5, { rightUpperArm: [0, 30, 72], rightLowerArm: [0, 135, 0], rightHand: [0, 0, -20], head: [8, 8, -10], leftUpperArm: [0, -25, -72], leftLowerArm: [0, -95, 0] }], [3.2, {}]] },
    cheer: { d: 2.0, k: [[0, {}], [0.4, { leftUpperArm: [0, 0, 55], rightUpperArm: [0, 0, -55], leftLowerArm: [0, 0, 20], rightLowerArm: [0, 0, -20], head: [-8, 0, 0] }],
      [0.7, { leftUpperArm: [0, 0, 45], rightUpperArm: [0, 0, -45], head: [-4, 0, 0] }], [1.0, { leftUpperArm: [0, 0, 55], rightUpperArm: [0, 0, -55], head: [-8, 0, 0] }], [1.4, { leftUpperArm: [0, 0, 45], rightUpperArm: [0, 0, -45] }], [2.0, {}]] },
    point: { d: 2.2, k: [[0, {}], [0.5, { rightUpperArm: [0, 75, 12], rightLowerArm: [0, 5, 0], head: [0, -6, 0] }], [1.6, { rightUpperArm: [0, 75, 12], rightLowerArm: [0, 5, 0], head: [0, -6, 0] }], [2.2, {}]] },
    "hands on hips": { d: 2.6, k: [[0, {}], [0.5, { leftUpperArm: [0, -15, -50], rightUpperArm: [0, 15, 50], leftLowerArm: [0, 0, -85], rightLowerArm: [0, 0, 85] }],
      [2.0, { leftUpperArm: [0, -15, -50], rightUpperArm: [0, 15, 50], leftLowerArm: [0, 0, -85], rightLowerArm: [0, 0, 85] }], [2.6, {}]] },
    "look around": { d: 3.0, k: [[0, {}], [0.7, { head: [0, 35, 0], neck: [0, 10, 0] }], [1.5, { head: [0, 35, 0], neck: [0, 10, 0] }], [2.2, { head: [0, -30, 0], neck: [0, -8, 0] }], [3.0, {}]] },
  };

  // Read the normalized rig, not the model's world orientation after rotateVRM0.
  // Animated shoulder angles are authored for arms extending horizontally in a T-pose.
  function armRotation(vrm, bone, degrees) {
    if (!/^(left|right)(UpperArm|LowerArm|Hand)$/.test(bone)) return degrees;
    const side = bone.startsWith("left") ? "left" : "right";
    const expected = side === "left" ? 1 : -1;
    const shoulder = vrm.humanoid.getNormalizedBoneNode(side + "UpperArm");
    const elbow = vrm.humanoid.getNormalizedBoneNode(side + "LowerArm");
    if (!shoulder || !elbow) return degrees;
    const local = elbow.parent === shoulder ? elbow.position :
      shoulder.worldToLocal(elbow.getWorldPosition(new THREE.Vector3()));
    if (Math.abs(local.x) < 0.0001) return degrees;
    const actual = Math.sign(local.x);
    const mirror = expected * actual;
    const elevation = bone.endsWith("UpperArm") ? Math.atan2(local.y, Math.hypot(local.x, local.z)) / DEG : 0;
    return [degrees[0] * mirror, degrees[1], degrees[2] * mirror - actual * elevation];
  }

  function gestureClip(name, g, vrm) {
    const bones = new Set(Object.keys(REST));
    for (const [, keys] of g.k) for (const b of Object.keys(keys)) bones.add(b);
    const tracks = [], e = new THREE.Euler(), q = new THREE.Quaternion();
    for (const b of bones) {
      const node = vrm.humanoid.getNormalizedBoneNode(b);
      if (!node) continue;
      const times = [], values = [];
      for (const [t, keys] of g.k) {
        const r = armRotation(vrm, b, keys[b] || REST[b] || [0, 0, 0]);
        e.set(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180);
        q.setFromEuler(e);
        times.push(t); values.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.quaternion`, times, values));
    }
    return new THREE.AnimationClip(name, g.d, tracks);
  }

  function retargetMixamo(asset, clip, vrm) {
    const tracks = [];
    const restInv = new THREE.Quaternion(), parentRest = new THREE.Quaternion(), q = new THREE.Quaternion(), v = new THREE.Vector3();
    const hipsNode = asset.getObjectByName("mixamorigHips");
    if (!hipsNode) return null;
    const motionHips = hipsNode.position.y;
    const vrmHips = vrm.humanoid.getNormalizedBoneNode("hips").getWorldPosition(v).y;
    const vrmRoot = vrm.scene.getWorldPosition(v).y;
    const scale = Math.abs(vrmHips - vrmRoot) / (motionHips || 1);
    const v0 = vrm.meta && vrm.meta.metaVersion === "0";
    for (const track of clip.tracks) {
      const [rig, prop] = track.name.split(".");
      const bone = MIXAMO[rig];
      const node = bone && vrm.humanoid.getNormalizedBoneNode(bone);
      const src = asset.getObjectByName(rig);
      if (!node || !src) continue;
      src.getWorldQuaternion(restInv).invert();
      src.parent.getWorldQuaternion(parentRest);
      if (track instanceof THREE.QuaternionKeyframeTrack) {
        const values = track.values.slice();
        for (let i = 0; i < values.length; i += 4) {
          q.fromArray(values, i).premultiply(parentRest).multiply(restInv);
          q.toArray(values, i);
        }
        tracks.push(new THREE.QuaternionKeyframeTrack(`${node.name}.${prop}`, track.times, values.map((x, i) => (v0 && i % 2 === 0 ? -x : x))));
      } else if (track instanceof THREE.VectorKeyframeTrack && bone === "hips") {
        tracks.push(new THREE.VectorKeyframeTrack(`${node.name}.${prop}`, track.times, track.values.map((x, i) => (v0 && i % 3 !== 1 ? -x : x) * scale)));
      }
    }
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  }

  const R = {
    nativeCamera: true,
    async load(ctx) {
      this.ctx = ctx;
      const stage = ctx.stage;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, premultipliedAlpha: false });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(innerWidth, innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      stage.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(28, innerWidth / Math.max(1, innerHeight), 0.05, 100);
      const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.4);
      scene.add(hemi);
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(1, 2, 2.5);
      scene.add(sun);
      Object.assign(this, { renderer, scene, camera, hemi, sun, cam: null, spin: 0, clock: new THREE.Clock(), clips: {}, joints: {}, expr: {}, lookCmd: null, blink: 0, nextBlink: 2 + Math.random() * 3, mouth: 0 });

      const kind = ctx.caps.kind;
      const model = ctx.view.model;
      const gl = new K.GLTFLoader();
      gl.register((p) => new K.VRMLoaderPlugin(p));
      gl.register((p) => new K.VRMAnimationLoaderPlugin(p));
      let root, animations = [];
      if (kind === "fbx") {
        const fbx = await new K.FBXLoader().loadAsync(ctx.url(model));
        root = fbx;
        animations = fbxClips(fbx.animations || [], model);
        this.fbxScale = true;
      } else {
        const gltf = await gl.loadAsync(ctx.url(model));
        this.parser = gltf.parser;   // glTF material variants (KHR_materials_variants) are skins
        this.vrm = gltf.userData.vrm || null;
        if (this.vrm) {
          K.VRMUtils.removeUnnecessaryVertices(gltf.scene);
          K.VRMUtils.combineSkeletons ? K.VRMUtils.combineSkeletons(gltf.scene) : null;
          K.VRMUtils.rotateVRM0(this.vrm);
          this.vrm.scene.traverse((o) => { o.frustumCulled = false; });
          root = this.vrm.scene;
        } else {
          root = gltf.scene;
        }
        animations = gltf.animations || [];
      }
      // "rotate": turn the model (degrees around the vertical axis), e.g. a side-on animal to three-quarters.
      if (ctx.view.rotate) root.rotation.y += (+ctx.view.rotate || 0) * Math.PI / 180;
      this.baseYaw = root.rotation.y;
      this.basePos = root.position.clone();
      this.glow(root);
      scene.add(root);
      this.root = root;
      this.mixer = new THREE.AnimationMixer(root);
      for (const c of animations) this.clips[c.name] = c;
      // VRM humanoids: built-in gestures (unless the manifest says "gestures": false, or a clip has the name).
      if (this.vrm && this.vrm.humanoid && ctx.view.gestures !== false)
        for (const [name, g] of Object.entries(GESTURES)) if (!this.clips[name]) { const c = gestureClip(name, g, this.vrm); c.gesture = true; this.clips[name] = c; }

      // Extra animation files.
      for (const a of ctx.view.animations || []) {
        const file = typeof a === "string" ? a : a && a.file;
        if (!file) continue;
        try {
          let list = [];
          if (/\.fbx$/i.test(file)) {
            const asset = await new K.FBXLoader().loadAsync(ctx.url(file));
            list = fbxClips(asset.animations || [], file);
            if (this.vrm) list = list.map((c) => retargetMixamo(asset, c, this.vrm)).filter(Boolean);
          } else {
            const g = await gl.loadAsync(ctx.url(file));
            const vrmas = g.userData.vrmAnimations || [];
            if (vrmas.length && this.vrm) list = vrmas.map((va, i) => { const c = K.createVRMAnimationClip(va, this.vrm); c.name = vrmas.length > 1 ? `${stem(file)} ${i + 1}` : stem(file); return c; });
            else list = (g.animations || []).map((c, i, all) => { if (!c.name) c.name = all.length > 1 ? `${stem(file)} ${i + 1}` : stem(file); return c; });
          }
          if (a && typeof a === "object" && a.name && list.length === 1) list[0].name = a.name;
          for (const c of list) this.clips[c.name] = c;
        } catch (e) {
          ctx.status(`Animation ${file} didn't load: ${e.message}`);
        }
      }

      this.frame(ctx.view.fit || (this.vrm ? "upper" : "full"));
      this.target = new THREE.Object3D();
      this.target.position.copy(camera.position);
      scene.add(this.target);
      if (this.vrm && this.vrm.lookAt) this.vrm.lookAt.target = this.target;
      this.headBone = this.vrm ? this.vrm.humanoid.getNormalizedBoneNode("head") : this.find(["Head", "head", "mixamorig:Head", "mixamorigHead", "J_Bip_C_Head"]);
      this.pickMeshes();
      this.bindTouch();
      this.loop();

      // What the running model really has.
      const expressions = this.vrm && this.vrm.expressionManager ? this.vrm.expressionManager.expressions.map((e) => ({ name: e.expressionName })) : [];
      const morphs = [];
      root.traverse((o) => { if (o.morphTargetDictionary) for (const n of Object.keys(o.morphTargetDictionary)) if (!morphs.some((m) => m.name === n)) morphs.push({ name: n }); });
      return { animations: Object.values(this.clips).map((c) => ({ name: c.name, duration: Math.round(c.duration * 1000) / 1000 })), expressions, morphs, skins: this.skinList(),
        look_at: true, lip_sync: !!(this.vrm || this.mouthMorph) };
    },

    // ---- skins: the model's glTF material variants, and the manifest's "skins" (textures, colors, parts shown or hidden)
    // "skins": [{"name": "Winter", "textures": {"Body": "skins/winter.png"}, "colors": {"*": "#88aaff"}, "hide": ["Hat"], "show": ["Scarf"]}]
    // Keys are material or mesh names ("*" = all). [[skin:default]] goes back to how the model came.
    variants() {
      const ext = this.parser && this.parser.json.extensions && this.parser.json.extensions.KHR_materials_variants;
      return ext && Array.isArray(ext.variants) ? ext.variants.map((v) => v.name) : [];
    },
    skinList() {
      const list = [{ name: "default", description: "How the model came" }];
      for (const n of this.variants()) list.push({ name: n, description: "Material variant in the model" });
      for (const s of this.ctx.view.skins || []) if (s && s.name) list.push({ name: s.name, description: s.description || "" });
      return list;
    },
    meshes() { const out = []; this.root.traverse((o) => { if (o.isMesh) out.push(o); }); return out; },
    remember() {
      if (this.orig) return;
      this.orig = new Map();
      for (const o of this.meshes()) this.orig.set(o, { material: o.material, visible: o.visible });
    },
    restore() {
      this.remember();
      for (const [o, v] of this.orig) { o.material = v.material; o.visible = v.visible; }
    },
    async skin(cmd) {
      const want = String(cmd.name || "").toLowerCase();
      this.remember();
      if (!want || want === "default" || want === "reset") { this.restore(); return true; }
      const vi = this.variants().findIndex((n) => n.toLowerCase() === want);
      if (vi >= 0) {
        this.restore();
        const json = this.parser.json;
        for (const o of this.meshes()) {
          const a = this.parser.associations && this.parser.associations.get(o);
          if (!a || a.meshes === undefined || a.primitives === undefined) continue;
          const prim = ((json.meshes[a.meshes] || {}).primitives || [])[a.primitives] || {};
          const maps = ((prim.extensions || {}).KHR_materials_variants || {}).mappings || [];
          const m = maps.find((x) => (x.variants || []).includes(vi));
          if (m) try { o.material = await this.parser.getDependency("material", m.material); } catch (e) { /* keep */ }
        }
        return true;
      }
      const s = (this.ctx.view.skins || []).find((x) => x && String(x.name).toLowerCase() === want);
      if (!s) { this.ctx.status(`No skin ${cmd.name}`); return false; }
      this.restore();
      const hit = (key, o, mat) => key === "*" || key === o.name || (mat && key === mat.name);
      const loader = new THREE.TextureLoader();
      const tex = {};
      for (const [key, file] of Object.entries(s.textures || {})) {
        try { const t = await loader.loadAsync(this.ctx.url(file)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; tex[key] = t; }
        catch (e) { this.ctx.status(`Skin texture ${file} didn't load`); }
      }
      for (const o of this.meshes()) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const changed = mats.map((mat) => {
          if (!mat) return mat;
          const t = Object.keys(tex).find((k) => hit(k, o, mat)), c = Object.keys(s.colors || {}).find((k) => hit(k, o, mat));
          if (!t && !c) return mat;
          const m = mat.clone();   // the original stays as it was for "default"
          if (t && "map" in m) m.map = tex[t];
          if (c && m.color) m.color.set(s.colors[c]);
          m.needsUpdate = true;
          return m;
        });
        o.material = Array.isArray(o.material) ? changed : changed[0];
        if ((s.hide || []).includes(o.name)) o.visible = false;
        if ((s.show || []).includes(o.name)) o.visible = true;
      }
      return true;
    },

    find(names) {
      for (const n of names) { const o = this.root.getObjectByName(n); if (o) return o; }
      return null;
    },
    bone(name) {
      if (this.vrm && this.vrm.humanoid) {
        const b = this.vrm.humanoid.getNormalizedBoneNode(name);
        if (b) return b;
      }
      return this.root.getObjectByName(name) || this.root.getObjectByName(String(name).replace(/:/g, "")) || null;
    },
    frame(fit) {
      const box = new THREE.Box3().setFromObject(this.root);
      const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      if (!isFinite(size.y) || size.y <= 0) return;
      let h = size.y, cy = center.y;
      if (fit === "upper") { h = size.y * 0.42; cy = box.max.y - h * 0.55; }
      else if (fit === "face") { h = size.y * 0.16; cy = box.max.y - h * 0.6; }
      // Fit the height, and the width for the screen's shape (wide models like the robot).
      const w = fit === "full" ? Math.max(size.x, size.z * 0.6) : h * 0.75;   // upper / face: arms held out don't widen it
      const vfov = this.camera.fov * DEG, hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
      const dist = Math.max((h / 2) / Math.tan(vfov / 2), (w / 2) / Math.tan(hfov / 2)) * 1.15;
      // A narrow stage shows more height than asked for: keep the head near the top instead of the middle.
      if (fit !== "full") {
        const half = dist * Math.tan(vfov / 2) / 1.15;
        cy = Math.max(cy, Math.min(center.y, box.max.y + h * 0.08 - half));
        cy = Math.min(cy, box.max.y + h * 0.08 - half);
      }
      const cam = this.ctx.view.camera || {};
      const back = dist * (cam.zoom ? 1 / cam.zoom : 1) + (box.max.z - center.z);
      this.camera.position.set(center.x + (cam.x || 0), cy + (cam.y || 0), center.z + back);
      this.camera.lookAt(center.x, cy, center.z);
      this.camera.near = Math.max(0.01, dist / 100);
      this.camera.far = dist * 100;
      this.camera.updateProjectionMatrix();
      this.lookCenter = new THREE.Vector3(center.x, cy, center.z);
      // What the chat's camera settings move from: the framed spot, the distance, and the model's size.
      this.base = { fit, fov: this.camera.fov, target: new THREE.Vector3(center.x + (cam.x || 0), cy + (cam.y || 0), center.z), dist: back, height: size.y };
    },
    // The chat's camera (cam_* settings): framing, zoom, turning round the model, moving, field of view, a slow
    // spin, following the head, and the light. Eased toward every frame, so commands and dragging glide.
    applyCamera(dt) {
      const S = this.ctx.settings || {}, n = (k, d) => (S[k] === undefined || S[k] === "" || isNaN(+S[k]) ? d : +S[k]);
      const fit = S.cam_fit || this.ctx.view.fit || (this.vrm ? "upper" : "full");
      const fov = n("cam_fov", 28);
      if (!this.base || this.base.fit !== fit || Math.abs(this.base.fov - fov) > 0.01) {
        const keep = this.root.position.clone(), rot = this.root.rotation.y;
        this.root.position.copy(this.basePos); this.root.rotation.y = this.baseYaw;
        this.root.updateMatrixWorld(true);
        this.camera.fov = fov; this.camera.updateProjectionMatrix();
        this.frame(fit);
        this.root.position.copy(keep); this.root.rotation.y = rot;
        this.headRest = null;
      }
      const B = this.base;
      this.spin += n("cam_spin", 0) * dt;
      const goal = { zoom: n("cam_zoom", 1), yaw: n("cam_yaw", 0) + this.spin, pitch: n("cam_pitch", 0), x: n("cam_x", 0), y: n("cam_y", 0) };
      if (!this.cam) this.cam = Object.assign({}, goal);
      const k = Math.min(1, dt * 6);
      for (const key of Object.keys(goal)) this.cam[key] += (goal[key] - this.cam[key]) * k;
      const c = this.cam, dist = B.dist / Math.max(0.1, c.zoom);
      const target = B.target.clone();
      // Moving the camera: a share of what's in view, so it feels the same close up and far away.
      const span = dist * Math.tan(this.camera.fov * DEG / 2);
      const yawR = c.yaw * DEG, pitchR = c.pitch * DEG;
      const right = new THREE.Vector3(Math.cos(yawR), 0, -Math.sin(yawR));
      target.addScaledVector(right, -c.x * span * this.camera.aspect).add(new THREE.Vector3(0, -c.y * span, 0));
      // The free camera's forward and back (cam_z, Avatar Viewer): along the view, a share of the framing distance.
      const fz = n("cam_z", 0);
      if (fz) target.add(new THREE.Vector3(-Math.sin(yawR) * Math.cos(pitchR), Math.sin(pitchR), -Math.cos(yawR) * Math.cos(pitchR)).multiplyScalar(fz * B.dist * 0.5));
      // A floor grid and the axes (cam_grid, Avatar Viewer), for checking size, feet and facing.
      const grid = S.cam_grid === true || S.cam_grid === "true";
      if (grid && !this.grid && THREE.GridHelper) {
        const size = Math.max(2, Math.ceil(B.dist * 2));
        this.grid = new THREE.Group();
        const g = new THREE.GridHelper(size, size * 4, 0x5aa0d0, 0x34404c);
        g.position.copy(this.basePos);
        this.grid.add(g);
        if (THREE.AxesHelper) { const ax = new THREE.AxesHelper(Math.max(0.5, B.dist * 0.25)); ax.position.copy(this.basePos); this.grid.add(ax); }
        this.scene.add(this.grid);
      }
      if (this.grid) this.grid.visible = grid;
      if (S.cam_follow === true || S.cam_follow === "true") {
        const head = this.headBone && this.headBone.getWorldPosition(new THREE.Vector3());
        if (head) { if (!this.headRest) this.headRest = head.clone().sub(this.root.position); target.add(head.sub(this.root.position).sub(this.headRest).multiplyScalar(0.6)); }
        target.x += this.root.position.x - this.basePos.x; target.z += this.root.position.z - this.basePos.z;
      }
      this.camera.position.set(target.x + dist * Math.sin(yawR) * Math.cos(pitchR), target.y - dist * Math.sin(pitchR), target.z + dist * Math.cos(yawR) * Math.cos(pitchR));
      this.camera.lookAt(target);
      this.lookCenter = target;
      // The light: how bright, and which side it comes from.
      const L = n("cam_light", 1), a = n("cam_light_angle", 30) * DEG;
      this.hemi.intensity = 1.4 * L; this.sun.intensity = 1.6 * L;
      this.sun.position.set(Math.sin(a) * 2.7, 2, Math.cos(a) * 2.7);
    },
    // ---- walking: the host moves ctx.walk (x, z from -1 to 1); the model goes there, facing the way it walks.
    applyWalk(dt, t) {
      const w = this.ctx.walk;
      if (!w || !this.base) return;
      // How far it goes: most of what's in view at the framing (so it stays on screen however narrow the stage).
      const half = this.base.dist * Math.tan(this.camera.fov * DEG / 2);
      this.walkSpan = { x: Math.max(0.02, half * this.camera.aspect * 0.5), z: Math.min(this.base.height * 0.6, this.base.dist * 0.3) };
      const gx = this.basePos.x + w.x * this.walkSpan.x, gz = this.basePos.z + w.z * this.walkSpan.z;
      this.root.position.x = gx; this.root.position.z = gz;
      const face = w.moving ? this.baseYaw + w.dir : this.baseYaw;
      let d = face - this.root.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.root.rotation.y += d * Math.min(1, dt * (w.moving ? 8 : 3));
      // No walking animation: swing the legs and arms (humanoids), or bob along (anything else).
      if (!w.moving && this.legsSwung && this.vrm) {
        for (const b of ["leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg"]) { const nd = this.bone(b); if (nd) nd.rotation.x = 0; }
        this.legsSwung = false;
      }
      if (w.moving && !w.anim) {
        this.legsSwung = true;
        const ph = t * 7 * Math.max(0.5, w.speed || 1);
        if (this.vrm) {
          const set = (b, x, z) => { const nd = this.bone(b); if (nd) { nd.rotation.x = x; if (z !== undefined) nd.rotation.z = z; } };
          set("leftUpperLeg", Math.sin(ph) * 0.45); set("rightUpperLeg", -Math.sin(ph) * 0.45);
          set("leftLowerLeg", Math.max(0, -Math.sin(ph)) * 0.6); set("rightLowerLeg", Math.max(0, Math.sin(ph)) * 0.6);
          const la = this.bone("leftUpperArm"), ra = this.bone("rightUpperArm");
          if (la) la.rotation.x = -Math.sin(ph) * 0.35; if (ra) ra.rotation.x = Math.sin(ph) * 0.35;
        } else {
          this.root.position.y = this.basePos.y + Math.abs(Math.sin(ph)) * this.base.height * 0.03;
        }
      } else if (!this.vrm) this.root.position.y = this.basePos.y;
    },
    pickMeshes() {
      // Mouth and blink blend shapes on plain glTF / FBX models: every mesh that has the shape (a model split into
      // several meshes or primitives, like a face and its teeth, moves together).
      const pick = (re) => { let name = null; this.root.traverse((o) => { if (name || !o.morphTargetDictionary) return; name = Object.keys(o.morphTargetDictionary).find((n) => re.test(n)) || null; }); return name ? this.morphMeshes(name) : null; };
      if (!this.vrm) { this.mouthMorph = pick(/^(jawopen|mouthopen|mouth_open|viseme_aa|aa|a)$/i); this.blinkMorph = pick(/^(eyeblink|blink|eyesclosed|eyes_closed|blink_both)$/i); }
    },
    morphMeshes(name) {
      const list = [];
      this.root.traverse((o) => { if (o.morphTargetDictionary && o.morphTargetDictionary[name] !== undefined && o.morphTargetInfluences) list.push({ mesh: o, index: o.morphTargetDictionary[name] }); });
      return list.length ? list : null;
    },
    setMorph(list, value) { if (list) for (const m of list) m.mesh.morphTargetInfluences[m.index] = value; },
    // Materials can ask for a hologram look with extras.skynet (glTF material extras):
    //   {"glow": "points", "size": 0.012}  round glowing particles, size in metres; {"glow": "lines"} additive lines;
    //   {"facing": true}  fades points and lines whose normal faces away from the camera (a see-through shell);
    //   {"occluder": true}  a mesh that only hides what is behind it (an invisible head inside a particle head).
    glow(root) {
      let sprite = null;
      const dot = () => {
        if (sprite) return sprite;
        const c = document.createElement("canvas"); c.width = c.height = 64;
        const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.16, "rgba(255,255,255,0.9)"); g.addColorStop(0.4, "rgba(255,255,255,0.25)"); g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        sprite = new THREE.CanvasTexture(c); sprite.colorSpace = THREE.SRGBColorSpace;
        return sprite;
      };
      const facing = (sh) => {
        sh.vertexShader = "varying float vSkFace;\n" + sh.vertexShader.replace("#include <project_vertex>",
          "#include <project_vertex>\n  vSkFace = smoothstep(-0.02, 0.18, dot(normalize(normalMatrix * normal), normalize(-mvPosition.xyz)));");
        sh.fragmentShader = "varying float vSkFace;\n" + sh.fragmentShader.replace("vec4 diffuseColor = vec4( diffuse, opacity );",
          "vec4 diffuseColor = vec4( diffuse, opacity * vSkFace );");
      };
      root.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
          const s = m.userData && m.userData.skynet;
          if (!s || typeof s !== "object") continue;
          if (s.glow) { m.transparent = true; m.depthWrite = false; m.blending = THREE.AdditiveBlending; o.renderOrder = 2; }
          if (o.isPoints && s.size) { m.size = +s.size; m.sizeAttenuation = true; m.map = dot(); }
          if (s.facing) { m.onBeforeCompile = facing; m.customProgramCacheKey = () => "skynet-facing"; }
          if (s.occluder) { m.colorWrite = false; m.depthWrite = true; m.transparent = false; m.side = THREE.FrontSide; o.renderOrder = 1; }   // hides what's behind it, draws nothing
          m.needsUpdate = true;
        }
      });
    },
    bindTouch() {
      const ray = new THREE.Raycaster(), p = new THREE.Vector2();
      ray.params.Points.threshold = 0.015; ray.params.Line.threshold = 0.01;   // point-cloud and line models: hits near the model, not a metre away
      const areas = (this.ctx.caps.hit_areas || []).filter((h) => h.node);
      // On release, so dragging the camera isn't a touch.
      this.renderer.domElement.addEventListener("pointerup", (e) => {
        if (this.ctx.dragged && this.ctx.dragged()) return;
        p.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        ray.setFromCamera(p, this.camera);
        const hit = ray.intersectObject(this.root, true)[0];
        if (!hit) return;
        // A node marked as a touch area, among the hit object's parents.
        for (let o = hit.object; o; o = o.parent) {
          const a = areas.find((h) => h.node === o.name);
          if (a) return this.ctx.emit(a.name, { x: p.x, y: p.y }, "touch");
        }
        // Humanoids: the nearest bone ("head", "chest", "left hand"…).
        if (this.vrm) {
          let best = null, bd = Infinity;
          const w = new THREE.Vector3();
          for (const b of ["head", "neck", "chest", "spine", "hips", "leftHand", "rightHand", "leftLowerArm", "rightLowerArm", "leftUpperArm", "rightUpperArm", "leftUpperLeg", "rightUpperLeg"]) {
            const n = this.vrm.humanoid.getRawBoneNode(b);
            if (!n) continue;
            const d = n.getWorldPosition(w).distanceTo(hit.point);
            if (d < bd) { bd = d; best = b; }
          }
          if (best) this.ctx.emit(best, { x: p.x, y: p.y }, "touch");
        } else {
          this.ctx.emit("model", { x: p.x, y: p.y }, "touch");
        }
      });
    },

    loop() {
      const tick = () => {
        requestAnimationFrame(tick);
        const dt = Math.min(0.1, this.clock.getDelta());
        const t = this.clock.elapsedTime;
        // Joints turned by commands go back to their pose first; the mixer and the offsets apply on top.
        for (const j of Object.values(this.joints)) j.node.quaternion.copy(j.base);
        this.mixer.update(dt);
        if (!this.playing) this.breathe(t);
        this.applyWalk(dt, t);
        this.applyCamera(dt);
        this.applyLook(dt);
        this.applyJoints(dt);
        this.applyFace(dt, t);
        if (this.vrm) this.vrm.update(dt);
        this.renderer.render(this.scene, this.camera);
      };
      tick();
    },
    breathe(t) {
      // No clip playing: arms down from the T-pose, and a little life in the chest.
      if (this.vrm) {
        const D = Math.PI / 180, sway = Math.sin(t * 0.9) * 1.7;
        for (const [b, r] of Object.entries(REST)) {
          const bone = this.bone(b);
          if (!bone) continue;
          const offset = b.endsWith("UpperArm") ? (b.startsWith("left") ? sway : -sway) : 0;
          const [x, y, z] = armRotation(this.vrm, b, [r[0], r[1], r[2] + offset]);
          bone.rotation.set(x * D, y * D, z * D);
        }
      }
      const chest = this.bone("chest") || this.bone("spine");
      if (chest) chest.rotation.x = Math.sin(t * 1.4) * 0.012;
    },
    applyLook(dt) {
      const c = this.camera.position, center = this.lookCenter || new THREE.Vector3();
      let goal = c.clone();
      const now = performance.now();
      if (this.lookCmd && now < this.lookCmd.until) {
        const l = this.lookCmd;
        const off = { left: [-1, 0], right: [1, 0], up: [0, 0.8], down: [0, -0.8], away: [1.6, 0.2], center: [0, 0], user: [0, 0] }[l.target] || [l.x || 0, l.y || 0];
        // left / right from the avatar's point of view
        goal = new THREE.Vector3(c.x - off[0] * 1.2, center.y + off[1] * 0.8, c.z);
      } else if (this.ctx.voice.state !== "speaking") {
        const p = this.ctx.pointer;
        goal = new THREE.Vector3(c.x + p.x * 0.6, c.y + p.y * 0.35, c.z);
      }
      this.target.position.lerp(goal, Math.min(1, dt * 4));
      if (!this.vrm && this.headBone) {
        // Plain models: turn the head a little toward the target.
        const dir = this.target.position.clone().sub(center);
        const yaw = Math.atan2(dir.x, dir.z), pitch = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
        this.headBone.rotation.y += (Math.max(-0.5, Math.min(0.5, yaw)) - this.headBone.rotation.y) * Math.min(1, dt * 3) * 0.3;
        this.headBone.rotation.x += (Math.max(-0.3, Math.min(0.3, pitch)) - this.headBone.rotation.x) * Math.min(1, dt * 3) * 0.3;
      }
    },
    applyJoints(dt) {
      const now = performance.now();
      for (const [name, j] of Object.entries(this.joints)) {
        const done = j.until && now > j.until;
        j.w += ((done ? 0 : 1) - j.w) * Math.min(1, dt * 5);
        if (done && j.w < 0.01) { j.node.quaternion.copy(j.base); delete this.joints[name]; continue; }
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(j.x * DEG * j.w, j.y * DEG * j.w, j.z * DEG * j.w));
        j.node.quaternion.multiply(q);
      }
    },
    applyFace(dt, t) {
      const em = this.vrm && this.vrm.expressionManager;
      const now = performance.now();
      // Held expressions fade in and out.
      for (const [name, e] of Object.entries(this.expr)) {
        const goal = e.until && now > e.until ? 0 : e.weight;
        e.cur += (goal - e.cur) * Math.min(1, dt * 6);
        if (em) em.setValue(name, e.cur);
        else this.setMorph(e.meshes, e.cur);
        if (goal === 0 && e.cur < 0.01) { if (em) em.setValue(name, 0); else this.setMorph(e.meshes, 0); delete this.expr[name]; }
      }
      // Blinking
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) { this.blink = 1; this.nextBlink = 2.5 + Math.random() * 4; }
      const b = this.blink > 0 ? Math.sin(Math.min(1, this.blink) * Math.PI) : 0;
      this.blink = Math.max(0, this.blink - dt * 7);
      if (em && !this.expr.blink) em.setValue("blink", b);
      else this.setMorph(this.blinkMorph, b);
      // Lip sync from the speech level.
      const v = this.ctx.voice;
      const goal = v.state === "speaking" ? Math.min(1, v.level * 1.6) * (0.6 + 0.4 * Math.abs(Math.sin(t * 13))) : 0;
      this.mouth += (goal - this.mouth) * Math.min(1, dt * 18);
      if (em) { em.setValue("aa", this.mouth); em.setValue("oh", this.mouth * 0.25); }
      else this.setMorph(this.mouthMorph, this.mouth);
      // A manual GLB face preview shares the same weights with idle speech/blink.
      // Keep its contribution instead of overwriting it at the end of every frame.
      if (!this.vrm) for (const e of Object.values(this.expr)) {
        for (const {mesh, index} of e.meshes || []) {
          const weights = mesh.morphTargetInfluences;
          weights[index] = Math.max(weights[index], e.cur);
        }
      }
    },

    // ---- commands
    play(cmd) {
      const clip = this.clips[cmd.name] || Object.values(this.clips).find((c) => c.name.toLowerCase() === String(cmd.name).toLowerCase());
      if (!clip) { this.ctx.status(`No animation ${cmd.name}`); return false; }
      const action = this.mixer.clipAction(clip);
      action.reset();
      action.setLoop(cmd.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      action.clampWhenFinished = !cmd.loop;
      if (this.current && this.current !== action) { action.crossFadeFrom(this.current, 0.35, false); }
      action.play();
      this.current = action;
      this.playing = true;
      if (!cmd.loop) {
        const done = (e) => { if (e.action === action) { this.mixer.removeEventListener("finished", done); if (this.current === action) { action.fadeOut(0.4); this.current = null; this.playing = false; } } };
        this.mixer.addEventListener("finished", done);
      }
      if (cmd.seconds && cmd.loop) setTimeout(() => { if (this.current === action) { action.fadeOut(0.4); this.current = null; this.playing = false; } }, cmd.seconds * 1000);
      return true;
    },
    expression(cmd) {
      const em = this.vrm && this.vrm.expressionManager;
      const weight = cmd.weight === undefined ? 1 : cmd.weight;
      const until = cmd.seconds ? performance.now() + cmd.seconds * 1000 : 0;
      const found = em && (em.getExpression(cmd.name) ||
        em.expressions.find((e) => e.expressionName.toLowerCase() === String(cmd.name).toLowerCase()));
      if (found) {
        const name = found.expressionName;
        // One emotion at a time; blink and speech stay on their own channels.
        for (const n of Object.keys(this.expr)) if (n !== name) this.expr[n].until = 1;
        this.expr[name] = Object.assign(this.expr[name] || { cur: 0 }, { weight, until });
        return true;
      }
      const meshes = this.morphMeshes(cmd.name);
      if (!meshes) { this.ctx.status(`No expression ${cmd.name}`); return false; }
      this.expr[cmd.name] = Object.assign(this.expr[cmd.name] || { cur: 0 }, { weight, until, meshes });
      return true;
    },
    look(cmd) {
      this.lookCmd = { target: cmd.target, x: cmd.x, y: cmd.y, until: performance.now() + (cmd.seconds || 3) * 1000 };
      return true;
    },
    joint(cmd) {
      const node = this.bone(cmd.name);
      if (!node) { this.ctx.status(`No joint ${cmd.name}`); return false; }
      const prev = this.joints[cmd.name];
      this.joints[cmd.name] = { node, base: prev ? prev.base : node.quaternion.clone(), x: cmd.x || 0, y: cmd.y || 0, z: cmd.z || 0, w: prev ? prev.w : 0, until: cmd.seconds ? performance.now() + cmd.seconds * 1000 : 0 };
      return true;
    },
    stop() {
      if (this.current) this.current.fadeOut(0.4);
      this.current = null;
      this.playing = false;
      for (const e of Object.values(this.expr)) e.until = 1;
      for (const j of Object.values(this.joints)) j.until = 1;
      this.lookCmd = null;
    },
    chatState(s) {
      // Listening: look at the person.
      if (s === "listening") this.lookCmd = { target: "user", until: performance.now() + 4000 };
    },
    resize(w, h) {
      this.renderer.setSize(w, h);
      this.camera.aspect = w / Math.max(1, h);
      this.camera.updateProjectionMatrix();
    },
  };
  SkyNetAvatarHost.renderer(R);
})();
