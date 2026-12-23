// 3D o'yinlar uchun umumiy sahna: renderer, kamera, quyosh, zarrachalar va ism yozuvi.
import * as THREE from "three";

export { THREE };

export function stage(K, { sky = ["#7fb8ff", "#dff0ff"], fog, fov = 60, sun = 2, hemi = 1.3, area = 14, bit = new THREE.BoxGeometry(1, 1, 1) } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  K.box.style.background = `linear-gradient(180deg, ${sky[0]}, ${sky[1]})`;
  K.box.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 900);
  if (fog) scene.fog = new THREE.Fog(...fog);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a4460, hemi));
  const light = new THREE.DirectionalLight(0xfff2dd, sun);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -area, right: area, top: area, bottom: -area, far: 90 });
  scene.add(light, light.target);

  const resize = () => {
    const w = K.el.clientWidth || 1, h = K.el.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? fov * 1.18 : fov; // tor telefon ekranida ko'proq joy ko'rinsin
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(K.el);
  resize();

  // zarrachalar (bit — shakli): bitta InstancedMesh, shuning uchun yuzlab uchqun ham telefonni qiynamaydi
  const N = 260, inst = new THREE.InstancedMesh(bit, new THREE.MeshBasicMaterial(), N);
  inst.frustumCulled = false;
  const parts = Array.from({ length: N }, () => ({ life: 0, t: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 0, g: 0 }));
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { inst.setMatrixAt(i, m4.makeScale(0, 0, 0)); inst.setColorAt(i, c.set("#fff")); }
  scene.add(inst);
  let next = 0;
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(), hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0));

  return {
    /** Ekrandagi (px, py) nuqta ostidagi joy: y balandlikdagi tekislikda [x, z]. */
    pick(px, py, y = 0) {
      ray.setFromCamera(nd.set((px / (K.el.clientWidth || 1)) * 2 - 1, 1 - (py / (K.el.clientHeight || 1)) * 2), camera);
      plane.constant = -y;
      return ray.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null;
    },
    renderer, scene, camera, light,
    mat: (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...x }),
    /** Qutili model: [[w,h,d, x,y,z, rang], ...] */
    boxes(list, parent = new THREE.Group()) {
      for (const [w, h, d, x, y, z, color, em] of list) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7, emissive: em || 0, emissiveIntensity: em ? 1.4 : 0 }));
        m.position.set(x, y, z);
        m.castShadow = m.receiveShadow = true;
        parent.add(m);
      }
      return parent;
    },
    burst(x, y, z, { n = 16, colors = ["#ffd23f", "#ffffff"], speed = 4, up = 2, size = 0.12, life = 0.7, g = 9 } = {}) {
      for (let k = 0; k < n; k++) {
        const i = next++ % N, q = parts[i], a = Math.random() * 6.283, b = Math.random() * 2 - 1, sp = speed * (0.4 + Math.random() * 0.8);
        q.p.set(x, y, z);
        q.v.set(Math.cos(a) * sp, b * sp + up, Math.sin(a) * sp);
        Object.assign(q, { t: 0, life: life * (0.6 + Math.random() * 0.7), s: size * (0.6 + Math.random() * 0.8), g });
        inst.setColorAt(i, c.set(colors[k % colors.length]));
      }
      inst.instanceColor.needsUpdate = true;
    },
    label(text, color) {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 64;
      const g = cv.getContext("2d");
      g.font = "800 34px Manrope, sans-serif";
      g.textAlign = "center";
      g.lineWidth = 8;
      g.strokeStyle = "#0f0f13cc";
      g.strokeText(text, 128, 44, 240);
      g.fillStyle = color;
      g.fillText(text, 128, 44, 240);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true }));
      s.scale.set(3.2, 0.8, 1);
      s.onBeforeRender = (r, sc, cam) => s.scale.set(3.2, 0.8, 1).multiplyScalar(Math.min(1, cam.position.distanceTo(s.getWorldPosition(hit)) / 14)); // yaqin kelganda ekranni to'smasin
      return s;
    },
    render(dt, show = () => renderer.render(scene, camera)) {
      parts.forEach((q, i) => {
        if (q.t >= q.life) return;
        q.t += dt;
        q.v.y -= q.g * dt;
        q.p.addScaledVector(q.v, dt);
        const s = q.t >= q.life ? 0 : q.s * (1 - q.t / q.life);
        inst.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(q.p));
      });
      inst.instanceMatrix.needsUpdate = true;
      show();
    },
    destroy() {
      ro.disconnect();
      scene.traverse((x) => { x.geometry?.dispose(); [x.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); });
      renderer.dispose();
    },
  };
}
