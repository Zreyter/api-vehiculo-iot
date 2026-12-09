import * as THREE from 'three';
import { joints, modelSpec } from './twin-config.js';

/** Geometría original paramétrica. Las proporciones pendientes no son mediciones. */
export function createExcavator() {
  const root = new THREE.Group(); root.name = 'excavator';
  root.userData = { lengthMeters: modelSpec.length, fidelity: modelSpec.fidelity, units: 'meters' };
  const nodes = {}, rollers = [], treads = [], pistons = [];
  const paint = new THREE.MeshStandardMaterial({ color: 0xf1b32c, roughness: .39, metalness: .25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x202a2a, roughness: .78, metalness: .18 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9ba6ab, roughness: .28, metalness: .85 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x161d20, roughness: .94 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x244e58, roughness: .13, metalness: .48 });
  const light = new THREE.MeshStandardMaterial({ color: 0xffefc0, emissive: 0xffd276, emissiveIntensity: .35 });
  function group(name, parent, x = 0, y = 0, z = 0) {
    const g = nodes[name] = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g;
  }
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function box(parent, w, h, d, material, x, y, z) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
  }
  function pin(parent, x, y, z, radius = .003, depth = .024) {
    const m = mesh(parent, new THREE.CylinderGeometry(radius, radius, depth, 12), steel, x, y, z);
    m.rotation.x = Math.PI / 2; return m;
  }
  function beam(parent, length, width, depth) {
    const s = new THREE.Shape(); s.moveTo(0, -width * .65); s.lineTo(length, -width * .4);
    s.lineTo(length, width * .4); s.lineTo(0, width * .65); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: .001, bevelThickness: .0007, bevelSegments: 1, steps: 1 });
    return mesh(parent, g, paint, 0, 0, -depth / 2);
  }
  const chassis = group('chassis', root);
  box(chassis, .098, .016, .055, dark, 0, .025, 0);
  const a = .040, r = .014;
  const trackPath = new THREE.CurvePath();
  trackPath.add(new THREE.LineCurve3(new THREE.Vector3(-a, r, 0), new THREE.Vector3(a, r, 0)));
  // Perímetro de cada oruga: tramos rectos y dos extremos semicirculares.
  function trackPoint(t) {
    const length = 4 * a + 2 * Math.PI * r;
    let s = ((t % 1 + 1) % 1) * length;
    if (s < 2 * a) return { x: -a + s, y: r, angle: 0 };
    s -= 2 * a;
    if (s < Math.PI * r) { const q = Math.PI / 2 - s / r; return { x: a + Math.cos(q) * r, y: Math.sin(q) * r, angle: q - Math.PI / 2 }; }
    s -= Math.PI * r;
    if (s < 2 * a) return { x: a - s, y: -r, angle: Math.PI };
    s -= 2 * a;
    const q = -Math.PI / 2 - s / r;
    return { x: -a + Math.cos(q) * r, y: Math.sin(q) * r, angle: q - Math.PI / 2 };
  }
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    const track = group('track_' + side, chassis, 0, .016, sign * modelSpec.trackSeparation / 2);
    box(track, .082, .021, .015, rubber, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      const wheel = pin(track, -.038 + i * .019, 0, 0, i === 0 || i === 4 ? .012 : .009, .016);
      rollers.push({ wheel, side });
      for (const z of [-.0085, .0085]) pin(track, wheel.position.x, 0, z, .003, .001);
    }
    const blocks = [];
    for (let i = 0; i < 40; i++) blocks.push(box(track, .005, .003, .019, rubber, 0, 0, 0));
    treads.push({ side, blocks });
  }
  const swivel = pin(chassis, -.009, .040, 0, .020, .009); swivel.rotation.x = 0;
  const turret = group('turret_pivot', chassis, -.008, .045, 0);
  box(turret, .076, .012, .052, paint, -.006, .006, 0);
  const cabin = group('cabin', turret, -.013, .028, .014);
  box(cabin, .031, .034, .026, dark, 0, 0, 0);
  box(cabin, .027, .026, .027, glass, 0, .001, 0);
  box(cabin, .032, .004, .029, paint, 0, .018, 0);
  for (const x of [-.015, .015]) for (const z of [-.013, .013]) box(cabin, .002, .035, .002, dark, x, 0, z);
  box(cabin, .033, .006, .028, paint, 0, -.015, 0);
  box(cabin, .009, .002, .002, steel, .007, -.005, .015);
  box(turret, .026, .025, .045, paint, -.033, .018, -.003);
  for (let i = 0; i < 5; i++) box(turret, .013, .0014, .001, dark, -.031, .012 + i * .003, -.026);
  const exhaust = mesh(turret, new THREE.CylinderGeometry(.0015, .0015, .026, 8), dark, -.035, .044, -.014);
  exhaust.name = 'exhaust';
  box(cabin, .008, .003, .005, light, .016, .019, 0);
  const boom = group('boom_pivot', turret, .021, .022, -.007);
  beam(boom, modelSpec.boomLength, .013, .014);
  pin(boom, 0, 0, 0);
  const stick = group('stick_pivot', boom, modelSpec.boomLength, 0, 0);
  beam(stick, modelSpec.stickLength, .009, .011); pin(stick, 0, 0, 0, .0025, .019);
  const bucket = group('bucket_pivot', stick, modelSpec.stickLength, 0, 0);
  pin(bucket, 0, 0, 0, .0023, .022);
  const shape = new THREE.Shape();
  shape.moveTo(-.003, .005); shape.lineTo(.009, .003); shape.lineTo(.023, -.011);
  shape.lineTo(.019, -.017); shape.lineTo(.001, -.016); shape.lineTo(-.005, -.007); shape.closePath();
  const sideGeo = new THREE.ExtrudeGeometry(shape, { depth: .0015, bevelEnabled: false });
  for (const z of [-.015, .0135]) mesh(bucket, sideGeo, dark, 0, 0, z);
  const floor = box(bucket, .020, .002, .030, dark, .008, -.014, 0); floor.rotation.z = -.12;
  box(bucket, .003, .016, .028, dark, -.004, -.005, 0);
  for (let i = 0; i < 5; i++) {
    const tooth = box(bucket, .009, .0025, .004, steel, .023, -.015, -.012 + i * .006); tooth.rotation.z = -.18;
  }
  function piston(parentA, pointA, parentB, pointB) {
    const anchorA = new THREE.Object3D(); anchorA.position.fromArray(pointA); parentA.add(anchorA);
    const anchorB = new THREE.Object3D(); anchorB.position.fromArray(pointB); parentB.add(anchorB);
    const barrel = mesh(root, new THREE.CylinderGeometry(.0028, .0028, 1, 8), dark);
    const rod = mesh(root, new THREE.CylinderGeometry(.0014, .0014, 1, 8), steel);
    barrel.name = 'piston_barrel'; rod.name = 'piston_rod';
    pistons.push({ anchorA, anchorB, barrel, rod });
  }
  piston(turret, [.012, .016, -.019], boom, [.040, -.006, -.012]);
  piston(boom, [.023, .009, .010], stick, [.027, .005, .010]);
  piston(stick, [.014, -.006, .010], bucket, [.006, .004, .010]);
  let scale = 1;
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), axis = new THREE.Vector3(0, 1, 0);
  function update(p) {
    root.position.set(p.x, 0, p.z); root.rotation.y = p.heading;
    turret.rotation.y = p.turret;
    boom.rotation.z = p.boom; stick.rotation.z = p.stick; bucket.rotation.z = p.bucket;
    for (const { wheel, side } of rollers) wheel.rotation.y = p[side] / .012;
    for (const { blocks, side } of treads) for (let i = 0; i < blocks.length; i++) {
      const q = trackPoint(i / blocks.length + p[side] / (4 * a + 2 * Math.PI * r));
      blocks[i].position.set(q.x, q.y, 0); blocks[i].rotation.z = q.angle;
    }
    root.updateMatrixWorld(true);
    for (const { anchorA, anchorB, barrel, rod } of pistons) {
      root.worldToLocal(anchorA.getWorldPosition(v1)); root.worldToLocal(anchorB.getWorldPosition(v2));
      const diff = v2.clone().sub(v1), length = diff.length();
      for (const [part, t, fraction] of [[barrel, .30, .60], [rod, .80, .40]]) {
        part.position.copy(v1).addScaledVector(diff, t);
        part.quaternion.setFromUnitVectors(axis, diff.clone().normalize());
        part.scale.set(1, Math.max(.0001, length * fraction), 1);
      }
    }
  }
  const initial = { x: 0, z: 0, heading: 0, left: 0, right: 0,
    ...Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.initial])) };
  update(initial);
  const bounds = new THREE.Box3().setFromObject(root);
  scale = modelSpec.length / (bounds.max.x - bounds.min.x);
  root.scale.setScalar(scale); root.updateMatrixWorld(true);
  update(initial);
  root.userData.assumedDimensions = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).toArray();
  return { root, nodes, update, light, scale };
}
