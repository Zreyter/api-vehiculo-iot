import test from 'node:test';
import assert from 'node:assert/strict';
import { TwinMotion } from '../control-iot/js/twin-motion.js';
import { TwinSync } from '../control-iot/js/twin-sync.js';
import { joints } from '../control-iot/js/twin-config.js';

const now = Date.parse('2026-12-09T18:00:00Z');
const event = (code, extra = {}) => ({ tipo: 'orden_sin_envio', codigo: code, id_vehiculo: 1,
  marca_temporal: new Date(now).toISOString(), duracion_ms: 450, ...extra });
function live() { const motion = new TwinMotion(), sync = new TwinSync(motion, 1, () => {}, () => now); sync.connect(); sync.arm(); return { motion, sync }; }

test('avanza por delta y se detiene por vencimiento sin STOP', () => {
  const a = new TwinMotion(), b = new TwinMotion();
  a.command(2, 400); b.command(2, 400);
  for (let i = 0; i < 40; i++) a.step(.01);
  for (let i = 0; i < 20; i++) b.step(.02);
  assert.ok(Math.abs(a.pose.x - .027) < 1e-10);
  assert.ok(Math.abs(a.pose.x - b.pose.x) < 1e-10);
  const end = a.pose.x; a.step(1); assert.equal(a.pose.x, end); assert.equal(a.code, 0);
});
test('retroceso, giro diferencial y separación de orugas', () => {
  const m = new TwinMotion(); m.command(3); m.step(.05); assert.ok(m.pose.x < 0);
  m.command(10); m.step(.05); assert.ok(m.pose.heading > 0); assert.ok(m.pose.left < m.pose.right);
  const heading = m.pose.heading; m.command(13); m.step(.05); assert.ok(m.pose.heading < heading);
});
test('la velocidad rápida multiplica por 1.5 el desplazamiento y giro del chasis', () => {
  for (const [code, axis] of [[2, 'x'], [3, 'x'], [10, 'heading'], [13, 'heading']]) {
    const motion = new TwinMotion();
    motion.hold(code);
    motion.step(.025);
    const normal = motion.pose[axis];
    motion.toggleTravelSpeed();
    motion.step(.025);
    assert.ok(Math.abs(motion.pose[axis] - normal * 2.5) < 1e-10);
    motion.toggleTravelSpeed();
    motion.step(.025);
    assert.ok(Math.abs(motion.pose[axis] - normal * 3.5) < 1e-10);
    motion.toggleTravelSpeed();
    motion.reset();
    assert.equal(motion.travelMultiplier, 1);
  }
});
test('límites articulares y códigos desconocidos', () => {
  const m = new TwinMotion();
  for (const [name, j] of Object.entries(joints)) { m.setJoint(name, 100); assert.equal(m.pose[name], j.max); m.setJoint(name, -100); assert.equal(m.pose[name], j.min); }
  m.setJoint('turret', 0); m.command(1); m.step(.05); assert.ok(m.pose.turret > 0);
  m.command(4); m.step(.05); assert.ok(Math.abs(m.pose.turret) < 1e-9);
  assert.equal(m.command(99), false); assert.equal(m.command(11, NaN), false); assert.equal(m.setJoint('boom', NaN), false);
});
test('agarrar y soltar articulan el brazo, antebrazo y cucharón en sentidos opuestos', () => {
  const m = new TwinMotion(), initial = { ...m.pose };
  m.hold(11); m.step(.05);
  assert.ok(m.pose.boom > initial.boom, 'Agarrar debe elevar el brazo');
  assert.ok(m.pose.stick < initial.stick, 'Agarrar debe recoger el antebrazo');
  assert.ok(m.pose.bucket < initial.bucket, 'Agarrar debe cerrar el cucharón');
  const grasp = { ...m.pose };
  m.hold(12);
  assert.deepEqual(m.pose, grasp, 'Cambiar de orden no debe saltar de pose');
  m.step(.02);
  assert.ok(m.pose.boom < grasp.boom, 'Soltar debe bajar el brazo');
  assert.ok(m.pose.stick > grasp.stick, 'Soltar debe desplegar el antebrazo');
  assert.ok(m.pose.bucket > grasp.bucket, 'Soltar debe abrir el cucharón');
  for (const name of ['x', 'z', 'heading', 'left', 'right', 'turret']) assert.equal(m.pose[name], initial[name]);
});
test('STOP y el vencimiento detienen todas las articulaciones sin completar la pose', () => {
  for (const code of [11, 12]) {
    const m = new TwinMotion();
    m.hold(11);
    for (let i = 0; i < 5; i++) m.step(.05);
    m.hold(code); m.step(.05); m.stop();
    const stopped = { ...m.pose };
    m.step(.05); assert.deepEqual(m.pose, stopped);
    m.command(code, 100);
    m.step(.05); m.step(.05);
    const expired = { ...m.pose };
    m.step(.05); assert.deepEqual(m.pose, expired); assert.equal(m.code, 0);
  }
});
test('la articulación coordinada respeta límites, tiempo y una pose estable al mantener la orden', () => {
  const a = new TwinMotion(), b = new TwinMotion();
  for (const code of [11, 12]) {
    a.hold(code); b.hold(code);
    for (let i = 0; i < 40; i++) a.step(.01);
    for (let i = 0; i < 20; i++) b.step(.02);
    for (const name of ['boom', 'stick', 'bucket']) assert.ok(Math.abs(a.pose[name] - b.pose[name]) < 1e-10);
    for (let i = 0; i < 100; i++) a.step(.05);
    const end = { ...a.pose };
    for (let i = 0; i < 100; i++) a.step(.05);
    assert.deepEqual(a.pose, end, 'Mantener la orden no debe sobrepasar la pose final');
    for (const [name, j] of Object.entries(joints)) assert.ok(a.pose[name] >= j.min && a.pose[name] <= j.max);
    b.pose = { ...a.pose };
  }
  assert.equal(a.pose.boom, joints.boom.initial);
  assert.equal(a.pose.stick, joints.stick.initial);
  assert.equal(a.pose.bucket, joints.bucket.max);
});
test('los ajustes individuales del gemelo no arrastran las demás articulaciones', () => {
  const m = new TwinMotion(), initial = { ...m.pose };
  m.setJoint('bucket', .3);
  assert.equal(m.pose.boom, initial.boom); assert.equal(m.pose.stick, initial.stick);
  m.setJoint('boom', .8);
  assert.equal(m.pose.bucket, .3); assert.equal(m.pose.stick, initial.stick);
});
test('una pausa larga no acumula desplazamiento y STOP es inmediato', () => {
  const m = new TwinMotion(); m.command(2, 20000); m.step(20);
  assert.ok(m.pose.x <= .0675 * .05); assert.equal(m.code, 0);
  m.command(3); m.stop(); const x = m.pose.x; m.step(.05); assert.equal(m.pose.x, x);
});
test('REAL no anima una solicitud ni un snapshot de estado', () => {
  const { motion, sync } = live();
  assert.equal(sync.receive(event(2, { tipo: 'orden_recibida' })), false);
  assert.equal(sync.receive(event(2, { tipo: 'estado' })), false); assert.equal(motion.code, 0);
  assert.equal(sync.receive(event(2)), true); assert.equal(motion.code, 2);
});
test('rechaza otra unidad, eventos anónimos, atrasados, futuros y duplicados', () => {
  const { motion, sync } = live();
  for (const bad of [event(2, { id_vehiculo: 2 }), event(2, { id_vehiculo: undefined }),
    event(2, { marca_temporal: 'invalid' }), event(2, { marca_temporal: new Date(now - 3000).toISOString() }),
    event(2, { marca_temporal: new Date(now + 2000).toISOString() })]) assert.equal(sync.receive(bad), false);
  assert.equal(motion.code, 0); assert.equal(sync.receive(event(2)), true);
  assert.equal(sync.receive(event(2)), false);
  assert.equal(sync.receive(event(3, { marca_temporal: new Date(now - 500).toISOString() })), false);
});
test('desconexión, reconexión y rearme no reproducen el movimiento anterior', () => {
  const { motion, sync } = live(); sync.receive(event(2)); sync.disconnect(); assert.equal(motion.code, 0);
  sync.connect(); assert.equal(sync.armed, false); assert.equal(motion.known, false);
  assert.equal(sync.receive(event(2, { intencion: 2 })), false); assert.equal(motion.code, 0);
  sync.arm(); assert.equal(sync.receive(event(3, { intencion: 3 })), true);
});
test('STOP permanece prioritario y un movimiento tardío no lo anula', () => {
  const { motion, sync } = live(); sync.expect(2); sync.receive(event(2));
  sync.expect(0); assert.equal(motion.code, 0);
  assert.equal(sync.receive(event(2, { intencion: 2 })), false); assert.equal(motion.code, 0);
  sync.disarm(); assert.equal(sync.receive(event(0)), true);
});
test('una trama renueva el plazo y el registro posterior no duplica la animación', () => {
  const { motion, sync } = live();
  const frame = { tipo: 'trama_dispositivo', id_vehiculo: 1, direccion: 'api → esp8266', marca_temporal: new Date(now).toISOString(), trama: { tipo: 'orden', codigo: 11, ttl_ms: 800, seq: 1 } };
  assert.equal(sync.receive(frame), true); motion.step(.05); const remaining = motion.remaining;
  assert.ok(motion.pose.boom > joints.boom.initial);
  assert.ok(motion.pose.stick < joints.stick.initial);
  assert.ok(motion.pose.bucket < joints.bucket.initial);
  assert.equal(sync.receive({ ...frame, marca_temporal: new Date(now + 100).toISOString(), trama: { tipo: 'latido', ttl_ms: 800 } }), true);
  assert.ok(motion.remaining > remaining);
  assert.equal(sync.receive(event(11, { tipo: 'movimiento_individual', marca_temporal: new Date(now + 200).toISOString() })), false);
});

test('un error desarma y una duración no numérica o un código booleano se rechazan', () => {
  const { motion, sync } = live();
  assert.equal(sync.receive(event(2,{duracion_ms:'450'})),false);
  assert.equal(sync.receive(event(true,{tipo:'movimiento_individual'})),false);
  sync.receive(event(2,{intencion:1})); assert.equal(motion.code,2);
  sync.receive(event(null,{tipo:'error',mensaje:'Registro no disponible'}));
  assert.equal(motion.code,0); assert.equal(sync.armed,false);
});
