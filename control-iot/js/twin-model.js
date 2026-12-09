import * as THREE from 'three';
import { joints, modelSpec } from './twin-config.js';

/** Modelo procedural de la unidad 970, adaptado a las cuatro fotos del propietario.
 * Las proporciones se estiman a partir de las vistas; no son mediciones físicas. */
export function createExcavator() {
  const root = new THREE.Group(); root.name = 'excavator';
  root.userData = { lengthMeters: modelSpec.length, fidelity: modelSpec.fidelity, units: 'meters', reference: 'owner-970-four-photos',
    observedFeatures: ['orange_body', 'white_cabin', 'gray_cabin_cage', 'silver_bucket', 'six_teeth', '970_markings', 'gray_track_guards'] };
  const nodes = {}, rollers = [], treads = [], pistons = [];
  const material = (color, roughness = .55, metalness = .15) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const paint = material(0xed961c, .42, .16), white = material(0xe8e7de, .50, .12);
  const dark = material(0x252d2d, .72, .18), steel = material(0xaab0ad, .30, .82);
  const guard = material(0x747d79, .48, .48), rubber = material(0x353b39, .90, .03);
  const glass = material(0x172225, .22, .28), red = material(0xa92724, .35, .12);
  const ink = material(0x302a22, .8, 0);
  const light = new THREE.MeshStandardMaterial({ color: 0xc5ce23, emissive: 0xc8d72b, emissiveIntensity: .3, roughness: .3 });
  function group(name, parent, x = 0, y = 0, z = 0) {
    const g = nodes[name] = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g;
  }
  function mesh(parent, geometry, mat, x = 0, y = 0, z = 0, name = '') {
    const m = new THREE.Mesh(geometry, mat); m.position.set(x, y, z); m.name = name;
    m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  }
  function box(parent, w, h, d, mat, x = 0, y = 0, z = 0, name) {
    return mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, name);
  }
  function rod(parent, a, b, radius = .001, mat = guard) {
    const v = new THREE.Vector3(...a), end = new THREE.Vector3(...b), diff = end.sub(v);
    const m = mesh(parent, new THREE.CylinderGeometry(radius, radius, diff.length(), 8), mat);
    m.position.copy(v).addScaledVector(diff, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize()); return m;
  }
  function pin(parent, x, y, z, radius = .003, depth = .024, mat = steel) {
    const m = mesh(parent, new THREE.CylinderGeometry(radius, radius, depth, 12), mat, x, y, z);
    m.rotation.x = Math.PI / 2; return m;
  }
  function screw(parent, x, y, depth = .024, radius = .0025) {
    pin(parent, x, y, 0, radius, depth);
    for (const sign of [-1, 1]) {
      box(parent, radius * 1.3, .00045, .0002, dark, x, y, sign * (depth / 2 + .0001));
      box(parent, .00045, radius * 1.3, .0002, dark, x, y, sign * (depth / 2 + .0001));
    }
  }
  function extrude(parent, shape, depth, mat, z = -depth / 2, bevel = false, name) {
    return mesh(parent, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel, bevelSize: .001, bevelThickness: .0006, bevelSegments: 2, curveSegments: 8, steps: 1 }), mat, 0, 0, z, name);
  }
  // Letras vectoriales, sin texturas externas ni Canvas; una malla por rótulo.
  const font = {
    '9':['111','101','111','001','111'], '7':['111','001','010','010','010'], '0':['111','101','101','101','111'],
    'T':['111','010','010','010','010'], 'O':['111','101','101','101','111'], 'P':['110','101','110','100','100'],
    'E':['111','100','110','100','111'], 'X':['101','101','010','101','101'], 'C':['111','100','100','100','111'],
    'A':['010','101','111','101','101'], 'V':['101','101','101','101','010'], 'R':['110','101','110','101','101'],
    'U':['101','101','101','101','111'], 'K':['101','110','100','110','101'] };
  function label(parent, text, width, height, x, y, z, mat = ink, rotation = 0, name = '') {
    const vertices = [], count = text.length * 4 - 1, px = width / count, py = height / 5;
    for (const [i, ch] of [...text].entries()) for (let row = 0; row < 5; row++) for (let col = 0; col < 3; col++) {
      if (font[ch]?.[row]?.[col] !== '1') continue;
      const a = -width / 2 + (i * 4 + col) * px, b = height / 2 - row * py, w = px * .88, h = py * .88;
      vertices.push(a,b,0, a,b-h,0, a+w,b-h,0, a,b,0, a+w,b-h,0, a+w,b,0);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geo.computeVertexNormals();
    const m = mesh(parent, geo, mat, x, y, z, name); m.rotation.y = rotation; return m;
  }

  const chassis = group('chassis', root);
  box(chassis, .088, .013, .043, guard, -.003, .023, 0);
  // Puentes delantero/trasero con la abertura central visible entre las orugas.
  for (const x of [-.037, .037]) box(chassis, .012, .008, .059, guard, x, .020, 0);
  const a = .040, r = .014, perimeter = 4 * a + 2 * Math.PI * r;
  function trackPoint(t) {
    let s = ((t % 1 + 1) % 1) * perimeter;
    if (s < 2 * a) return { x: -a + s, y: r, angle: 0 };
    s -= 2 * a;
    if (s < Math.PI * r) { const q = Math.PI / 2 - s / r; return { x: a + Math.cos(q) * r, y: Math.sin(q) * r, angle: q - Math.PI / 2 }; }
    s -= Math.PI * r;
    if (s < 2 * a) return { x: a - s, y: -r, angle: Math.PI };
    s -= 2 * a; const q = -Math.PI / 2 - s / r;
    return { x: -a + Math.cos(q) * r, y: Math.sin(q) * r, angle: q - Math.PI / 2 };
  }
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    const track = group('track_' + side, chassis, 0, .016, sign * modelSpec.trackSeparation / 2);
    box(track, .082, .021, .015, rubber);
    for (let i = 0; i < 5; i++) {
      const wheel = pin(track, -.038 + i * .019, 0, 0, i === 0 || i === 4 ? .0118 : .009, .016, guard);
      rollers.push({ wheel, side });
    }
    const cover = new THREE.Shape(); cover.moveTo(-a, -.010);
    cover.lineTo(a, -.010); cover.absarc(a, 0, .010, -Math.PI / 2, Math.PI / 2, false);
    cover.lineTo(-a, .010); cover.absarc(-a, 0, .010, Math.PI / 2, Math.PI * 1.5, false); cover.closePath();
    extrude(track, cover, .0012, guard, sign > 0 ? .009 : -.0102, false, 'track_guard_' + side);
    const faceZ = sign * .0103;
    for (let i = 0; i < 4; i++) {
      box(track, .010, .010, .0005, dark, -.023 + i * .015, 0, faceZ);
      box(track, .007, .009, .0007, guard, -.023 + i * .015, 0, faceZ + sign * .0003);
    }
    pin(track, -.039, 0, faceZ, .006, .0015, steel); pin(track, -.039, 0, faceZ + sign * .001, .0028, .0015, dark);
    const blocks = [];
    for (let i = 0; i < 42; i++) blocks.push(box(track, .0051, .003, .019, rubber));
    treads.push({ side, blocks });
  }
  const swivel = pin(chassis, -.010, .034, 0, .018, .009, guard); swivel.rotation.x = 0;
  const turret = group('turret_pivot', chassis, -.008, .038, 0);
  const body = new THREE.Shape();
  body.moveTo(-.051,-.034); body.quadraticCurveTo(-.063,-.034,-.063,-.022);
  body.lineTo(-.063,.022); body.quadraticCurveTo(-.063,.034,-.051,.034);
  // El frente izquierdo queda abierto para que la cabina blanca sea visible.
  body.lineTo(-.003,.034); body.lineTo(-.003,.007); body.lineTo(.031,.007); body.lineTo(.031,-.034); body.closePath();
  const housing = extrude(turret, body, .027, paint, 0, true, 'orange_housing');
  housing.position.y = .031; housing.rotation.x = Math.PI / 2;
  box(turret,.092,.005,.066,paint,-.014,.004,0,'platform_deck');
  for (const sign of [-1, 1]) {
    box(turret, .079, .0012, .0005, guard, -.014, .014, sign * .035);
    label(turret,'970',.018,.0055,-.014,.008,sign*.0355,ink,sign>0?0:Math.PI,'side_970_' + sign);
    // Las barandillas grises rodean el compartimiento de motor.
    for (const x of [-.053,-.027,-.005]) rod(turret,[x,.031,sign*.029],[x,.037,sign*.029],.0009);
    rod(turret,[-.053,.037,sign*.029],[-.005,.037,sign*.029],.001);
  }
  const engine = group('engine_cover',turret,-.034,.033,0);
  const lid = box(engine,.036,.006,.044,guard,0,.003,0,'engine_lid');
  for (const z of [-.010,.010]) for (let row=0;row<5;row++) for (let col=0;col<4;col++)
    box(engine,.0015,.0004,.0015,dark,-.010+row*.004,.0064,z+(col-1.5)*.003);
  box(engine,.0007,.0004,.043,steel,0,.0066,0);
  for (const z of [-.014,.014]) for (const x of [-.015,.015]) box(engine,.003,.0008,.0015,steel,x,.0066,z);
  rod(turret,[-.053,.030,-.018],[-.053,.043,-.018],.0017,guard);
  // Rejilla lateral metálica y ventilaciones moldeadas del compartimiento.
  for (let i=0;i<6;i++) box(turret,.018,.0008,.0007,guard,-.041,.009+i*.0029,-.0354);
  for (let i=0;i<6;i++) box(turret,.0007,.015,.0008,steel,-.049+i*.003,.016,-.0356);
  for (const sign of [-1,1]) {
    const rearLight=box(turret,.0012,.009,.006,red,-.063,.016,sign*.026,'rear_light_' + sign);
    rearLight.rotation.x=sign*.3;
  }
  label(turret,'970',.026,.007,-.0643,.022,0,ink,-Math.PI/2,'rear_970');
  label(turret,'TOP',.009,.0027,-.0645,.016,-.007,ink,-Math.PI/2,'rear_top');
  box(turret,.0013,.007,.044,dark,-.064,.008,0,'rear_excavator_plate');
  label(turret,'EXCAVATOR',.039,.0048,-.0648,.008,0,paint,-Math.PI/2,'rear_excavator');

  const cabin = group('cabin',turret,.013,.022,.020);
  box(cabin,.027,.028,.022,white,0,0,0,'white_cabin');
  box(cabin,.0005,.020,.017,glass,.0138,.001,0,'windshield');
  for (const sign of [-1,1]) {
    box(cabin,.020,.019,.0005,glass,-.001,.001,sign*.0114,'side_window');
    box(cabin,.002,.022,.0008,white,.003,.001,sign*.0118);
    box(cabin,.003,.017,.0008,white,-.011,.002,sign*.0118);
  }
  box(cabin,.028,.004,.023,white,0,-.013,0);
  box(cabin,.002,.0015,.005,guard,.0145,-.010,0,'door_handle');
  // Estructura protectora gris, con huecos, sobre techo y parabrisas.
  box(cabin,.032,.001,.027,dark,0,.015,0);
  const cage=group('cabin_cage',cabin);
  for (let i=0;i<5;i++) box(cage,.0018,.0017,.029,guard,-.015+i*.0075,.0165,0);
  for (let i=0;i<5;i++) box(cage,.033,.0017,.0018,guard,0,.0165,-.014+i*.007);
  for (let i=0;i<4;i++) box(cage,.0018,.034,.0018,guard,.017,-.0005,-.013+i*.0087);
  for (let i=0;i<6;i++) box(cage,.002,.0018,.029,guard,.017,.016-i*.006,0);
  mesh(cage,new THREE.SphereGeometry(.0019,10,6),light,0,.019,0,'roof_beacon');
  for (const z of [-.030,-.017]) rod(turret,[.027,.008,z],[.027,.041,z],.0011);
  rod(turret,[.027,.041,-.030],[.027,.041,-.017],.0011);

  const boom = group('boom_pivot',turret,.020,.038,-.010);
  function armShape(length, main) {
    const s = new THREE.Shape();
    s.moveTo(-.005,-.009); s.lineTo(length-.005,-.006);
    s.quadraticCurveTo(length+.006,-.006,length+.006,.002);
    s.quadraticCurveTo(length+.006,.011,length-.005,.009);
    s.lineTo(main?.018:.012,main?.017:.012); s.quadraticCurveTo(-.008,.021,-.008,.006); s.closePath(); return s;
  }
  function armPlates(parent,length,main,name) {
    const shape=armShape(length,main);
    for (const sign of [-1,1]) extrude(parent,shape,.0024,paint,sign>0?.007:-.0094,true,name+'_'+sign);
    for (const x of [.018,length*.62]) box(parent,.008,.004,.017,paint,x,.007,0);
    screw(parent,0,0,.024,main?.003:.0027);
  }
  armPlates(boom,modelSpec.boomLength,true,'boom_cheek');
  for (const sign of [-1,1]) label(boom,'TRUCK',.027,.005,.041,.0005,sign*.0102,ink,sign>0?0:Math.PI,'boom_truck_' + sign);
  box(boom,.004,.009,.005,guard,.039,.0005,.012,'boom_side_bracket');
  const stick = group('stick_pivot',boom,modelSpec.boomLength,0,0);
  armPlates(stick,modelSpec.stickLength,false,'stick_cheek');
  const bucket = group('bucket_pivot',stick,modelSpec.stickLength,0,0);
  screw(bucket,0,0,.029,.0027);
  // Cucharón cóncavo metálico abierto: pared curva y dos placas laterales.
  const sideShape = new THREE.Shape(); sideShape.moveTo(-.004,.001);
  sideShape.lineTo(.018,.004); sideShape.bezierCurveTo(.038,.002,.042,-.027,.005,-.036);
  sideShape.lineTo(-.005,-.036); sideShape.closePath();
  for (const sign of [-1,1]) extrude(bucket,sideShape,.0012,steel,sign>0?.016:-.0172,false,'bucket_side_' + sign);
  const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(.017,.003,0),new THREE.Vector3(.039,.002,0),new THREE.Vector3(.041,-.026,0),new THREE.Vector3(-.005,-.036,0));
  const shellPositions=[];
  for (let i=0;i<16;i++) {
    const a=curve.getPoint(i/16),b=curve.getPoint((i+1)/16),z=.016;
    shellPositions.push(a.x,a.y,-z, b.x,b.y,-z, b.x,b.y,z, a.x,a.y,-z, b.x,b.y,z, a.x,a.y,z);
  }
  const shellGeo=new THREE.BufferGeometry(); shellGeo.setAttribute('position',new THREE.Float32BufferAttribute(shellPositions,3)); shellGeo.computeVertexNormals();
  const shellMat=steel.clone(); shellMat.side=THREE.DoubleSide;
  mesh(bucket,shellGeo,shellMat,0,0,0,'bucket_shell');
  box(bucket,.003,.002,.035,steel,-.005,-.0355,0,'bucket_cutting_edge');
  const teeth=group('bucket_teeth',bucket);
  const toothShape=new THREE.Shape(); toothShape.moveTo(-.005,-.035); toothShape.lineTo(-.012,-.039); toothShape.lineTo(-.008,-.032); toothShape.closePath();
  for (let i=0;i<6;i++) extrude(teeth,toothShape,.0025,steel,-.015+i*.0055,false,'tooth_'+i);
  for (const sign of [-1,1]) {
    rod(bucket,[0,.003,sign*.014],[.010,.008,sign*.014],.0017,dark);
    pin(bucket,.010,.008,sign*.014,.0024,.003,steel);
  }
  function piston(parentA, pointA, parentB, pointB) {
    const anchorA=new THREE.Object3D(); anchorA.position.fromArray(pointA); parentA.add(anchorA);
    const anchorB=new THREE.Object3D(); anchorB.position.fromArray(pointB); parentB.add(anchorB);
    const barrel=mesh(root,new THREE.CylinderGeometry(.0025,.0025,1,10),guard);
    const rod=mesh(root,new THREE.CylinderGeometry(.0013,.0013,1,10),steel);
    barrel.name='piston_barrel'; rod.name='piston_rod'; pistons.push({anchorA,anchorB,barrel,rod});
  }
  piston(turret,[.010,.012,-.024],boom,[.015,-.007,-.013]);
  piston(boom,[.007,.024,0],stick,[.004,.013,0]);
  piston(stick,[.009,-.008,-.012],bucket,[.010,.008,-.012]);
  const v1=new THREE.Vector3(),v2=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
  function update(p) {
    root.position.set(p.x,0,p.z); root.rotation.y=p.heading;
    turret.rotation.y=p.turret; boom.rotation.z=p.boom; stick.rotation.z=p.stick; bucket.rotation.z=p.bucket;
    for (const {wheel,side} of rollers) wheel.rotation.y=p[side]/.012;
    for (const {blocks,side} of treads) for (let i=0;i<blocks.length;i++) {
      const q=trackPoint(i/blocks.length+p[side]/perimeter); blocks[i].position.set(q.x,q.y,0); blocks[i].rotation.z=q.angle;
    }
    root.updateMatrixWorld(true);
    for (const {anchorA,anchorB,barrel,rod} of pistons) {
      root.worldToLocal(anchorA.getWorldPosition(v1)); root.worldToLocal(anchorB.getWorldPosition(v2));
      const diff=v2.clone().sub(v1),length=diff.length();
      for (const [part,t,fraction] of [[barrel,.30,.60],[rod,.80,.40]]) {
        part.position.copy(v1).addScaledVector(diff,t); part.quaternion.setFromUnitVectors(axis,diff.clone().normalize());
        part.scale.set(1,Math.max(.0001,length*fraction),1);
      }
    }
  }
  const initial={x:0,z:0,heading:0,left:0,right:0,...Object.fromEntries(Object.entries(joints).map(([k,j])=>[k,j.initial]))};
  update(initial);
  const bounds=new THREE.Box3().setFromObject(root),scale=modelSpec.length/(bounds.max.x-bounds.min.x);
  root.scale.setScalar(scale); root.updateMatrixWorld(true); update(initial);
  root.userData.assumedDimensions=new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).toArray();
  return {root,nodes,update,light,scale};
}
