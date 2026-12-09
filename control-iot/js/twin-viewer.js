import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createExcavator } from './twin-model.js';

export class TwinViewer {
  constructor(container, motion, stats = () => {}, { followVehicle = false } = {}) {
    this.container = container; this.motion = motion;
    this.followVehicle = followVehicle;
    this.vehicleOffset = new THREE.Vector3(motion.pose.x, 0, motion.pose.z);
    const cameraShift = new THREE.Vector3();
    const scene = this.scene = new THREE.Scene(); scene.background = new THREE.Color('#182c29');
    scene.fog = new THREE.Fog('#182c29', 1, 3);
    const renderer = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.35;
    renderer.domElement.setAttribute('aria-label', 'Modelo 3D de la excavadora naranja 970, adaptado a fotografías, de aproximadamente 20 centímetros');
    renderer.domElement.setAttribute('role', 'img'); renderer.domElement.tabIndex = 0;
    container.prepend(renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(36, 1, .001, 10);
    const controls = this.controls = new OrbitControls(this.camera, renderer.domElement);
    controls.enableDamping = true; controls.minDistance = .14; controls.maxDistance = .9;
    controls.maxPolarAngle = Math.PI * .94; controls.target.set(.025, .055, 0);
    scene.add(new THREE.HemisphereLight(0xf6f5e9, 0x344b43, 3));
    const sun = new THREE.DirectionalLight(0xffedcb, 4); sun.position.set(.3, .7, .3); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -.4, right: .4, top: .4, bottom: -.4, near: .01, far: 2 });
    sun.shadow.bias = -.0003; scene.add(sun);
    const rim = new THREE.DirectionalLight(0xb2dcd3, 2); rim.position.set(-.4, .3, -.4); scene.add(rim);
    const ground = this.ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0x273e36, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.position.y = -.001; scene.add(ground);
    const grid = this.grid = new THREE.GridHelper(1, 50, 0x527066, 0x334e43); grid.position.y = -.0005; scene.add(grid);
    this.model = createExcavator(); scene.add(this.model.root);
    this.view('perspective');
    this.resize = new ResizeObserver(() => {
      const { width, height } = container.getBoundingClientRect();
      this.visible = width > 0 && height > 0;
      if (!this.visible) return;
      renderer.setSize(width, height);
      this.camera.aspect = width / height;
      // Conserva el encuadre horizontal en un panel estrecho.
      this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(18)) / Math.min(1, this.camera.aspect)));
      this.camera.updateProjectionMatrix();
    });
    this.resize.observe(container);
    let last, count = 0, elapsed = 0;
    const loop = now => {
      this.frame = requestAnimationFrame(loop);
      const delta = last == null ? 0 : (now - last) / 1000; last = now;
      if (document.hidden || this.lost || !this.visible) return;
      motion.step(delta); this.model.update(motion.pose);
      if (followVehicle) {
        cameraShift.set(motion.pose.x - this.vehicleOffset.x, 0, motion.pose.z - this.vehicleOffset.z);
        this.vehicleOffset.add(cameraShift);
        this.camera.position.add(cameraShift);
        controls.target.add(cameraShift);
      }
      controls.update(); renderer.render(scene, this.camera);
      if (++count && (elapsed += delta) >= 1) {
        stats({ fps: Math.round(count / elapsed), triangles: renderer.info.render.triangles,
          renderAt: now, pose: motion.pose }); count = elapsed = 0;
      }
      this.onRendered?.(now);
    };
    this.frame = requestAnimationFrame(loop);
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; motion.stop(); this.onContextLost?.(); });
    renderer.domElement.addEventListener('webglcontextrestored', () => { this.lost = false; });
  }
  view(name) {
    this.ground.visible = this.grid.visible = name !== 'bottom';
    const views = { perspective: [.30, .22, .30], front: [.4, .09, 0], rear: [-.4, .09, 0],
      left: [0, .09, .4], right: [0, .09, -.4], top: [0, .46, .0001], bottom: [0, -.40, .0001] };
    this.controls.target.set(.025, .055, 0);
    this.camera.position.fromArray(views[name] || views.perspective);
    if (this.followVehicle) {
      this.controls.target.add(this.vehicleOffset);
      this.camera.position.add(this.vehicleOffset);
    }
    this.controls.update();
  }
  dispose() {
    cancelAnimationFrame(this.frame); this.resize.disconnect(); this.controls.dispose();
    const geometries = new Set(), materials = new Set();
    this.scene.traverse(o => { if (o.geometry) geometries.add(o.geometry); if (o.material) for (const m of [].concat(o.material)) materials.add(m); });
    for (const g of geometries) g.dispose(); for (const m of materials) m.dispose(); this.renderer.dispose();
  }
}
