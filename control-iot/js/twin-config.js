/** Metros, +X frente, +Y arriba. Solo el largo fue indicado por el propietario. */
export const modelSpec = Object.freeze({
  length: .20, trackSeparation: .058, trackLength: .112, trackWidth: .018,
  boomLength: .063, stickLength: .050,
  reference: 'Largo total aproximado indicado por el propietario: 20 cm.',
  fidelity: 'Prototipo provisional. Proporciones, colores y articulaciones pendientes de fotografías.',
});
export const joints = Object.freeze({
  turret: { min: -Math.PI, max: Math.PI, initial: 0, speed: .8 },
  boom: { min: .25, max: 1.25, initial: .80, speed: .45 },
  stick: { min: -1.8, max: -.35, initial: -1.1, speed: .6 },
  bucket: { min: -1.1, max: .65, initial: -.45, speed: .9 },
});
/** Códigos del controlador existente. No se inventan órdenes para brazo/antebrazo. */
export const motionCodes = Object.freeze([1, 2, 3, 4, 10, 11, 12, 13]);
export const codeNames = Object.freeze({
  0: 'Parar', 1: 'Pala izquierda', 2: 'Avanzar', 3: 'Retroceder', 4: 'Pala derecha',
  5: 'Silencio', 6: 'Velocidad', 7: 'Luces', 8: 'Demo de placa', 9: 'Encendido / apagado',
  10: 'Carro izquierda', 11: 'Agarrar pala', 12: 'Soltar pala', 13: 'Carro derecha',
});
