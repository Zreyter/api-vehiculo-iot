import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./three-loader.mjs', import.meta.url);
const { createExcavator } = await import('../control-iot/js/twin-model.js');
const { Box3, Vector3 } = await import('../control-iot/vendor/three/three.module.min.js');
const { TwinMotion } = await import('../control-iot/js/twin-motion.js');

test('el largo neutro mide 0.20 m y la jerarquía conserva sus pivotes', () => {
  const { root, nodes } = createExcavator();
  const dimensions = new Box3().setFromObject(root).getSize(new Vector3());
  assert.ok(Math.abs(dimensions.x - .2) < 1e-7);
  assert.ok(new Box3().setFromObject(root).min.y >= 0, 'La pose inicial debe quedar sobre el suelo');
  for (const name of ['chassis','track_left','track_right','turret_pivot','boom_pivot','stick_pivot','bucket_pivot']) assert.equal(nodes[name].name, name);
  assert.equal(nodes.boom_pivot.parent, nodes.turret_pivot);
  assert.equal(nodes.stick_pivot.parent, nodes.boom_pivot);
  assert.equal(nodes.bucket_pivot.parent, nodes.stick_pivot);
});

test('la adaptación conserva cabina protegida, seis dientes y marcas de la unidad 970', () => {
  const { root, nodes } = createExcavator();
  assert.equal(root.userData.reference, 'owner-970-six-photos');
  assert.equal(nodes.bucket_teeth.children.length, 6);
  assert.equal(nodes.cabin_cage.parent, nodes.cabin);
  for (const name of ['orange_housing','white_cabin','bucket_shell','rear_970','rear_excavator','roof_beacon']) {
    assert.ok(root.getObjectByName(name), name);
  }
});

test('las dos bielas conservan longitud y unión al cucharón en todo su recorrido visual', () => {
  const model=createExcavator(),motion=new TwinMotion();
  const {rockerLength,linkLength}=model.root.userData.linkage;
  for (const angle of [-.55,-.3,0,.25,.5,.75,1]) {
    motion.setJoint('bucket',angle);model.update(motion.pose);model.root.updateMatrixWorld(true);
    const rockerEnd=model.nodes.bucket_bellcrank.localToWorld(new Vector3(rockerLength,0,0));
    const linkStart=model.nodes.bucket_link.getWorldPosition(new Vector3());
    const linkEnd=model.nodes.bucket_link.localToWorld(new Vector3(linkLength,0,0));
    const eye=model.nodes.bucket_link_eye.getWorldPosition(new Vector3());
    assert.ok(rockerEnd.distanceTo(linkStart)<1e-8,'El pasador entre bielas no debe separarse');
    assert.ok(linkEnd.distanceTo(eye)<1e-8,'La biela debe terminar en el ojo del cucharón');
    assert.ok(Math.abs(linkEnd.distanceTo(linkStart)-linkLength*model.scale)<1e-8);
  }
});
test('girar un padre no cambia las posiciones locales ni separa los hijos', () => {
  const model = createExcavator(), motion = new TwinMotion();
  const stick = model.nodes.stick_pivot.position.clone(), bucket = model.nodes.bucket_pivot.position.clone();
  const before = model.nodes.bucket_pivot.getWorldPosition(new Vector3());
  motion.setJoint('boom', 1.2); motion.setJoint('stick', -.5); motion.setJoint('turret', .8); model.update(motion.pose);
  assert.ok(model.nodes.stick_pivot.position.equals(stick)); assert.ok(model.nodes.bucket_pivot.position.equals(bucket));
  assert.ok(model.nodes.bucket_pivot.getWorldPosition(new Vector3()).distanceTo(before) > .01);
  const bounds = new Box3().setFromObject(model.root);
  assert.ok([bounds.min.x,bounds.max.x,bounds.min.y,bounds.max.y].every(Number.isFinite));
  model.root.traverse(node => { if (node.name.startsWith('piston_')) assert.ok(node.scale.y > 0 && Number.isFinite(node.scale.y)); });
});
