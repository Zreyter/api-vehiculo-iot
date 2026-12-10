import { abrirSecuencias } from './secuencias.js';
import config from '../config.js';
import { buyerKey, VehicleApi } from './api.js';

const api = new VehicleApi();
const $ = id => document.getElementById(id);
let version = 0;
const volver = () => location.replace('./iniciar-sesion.html');

function tarjeta(unidad) {
  const card = document.createElement('article');
  card.className = 'card';
  const title = document.createElement('h2'), model = document.createElement('p');
  title.textContent = unidad.nombre;
  model.textContent = unidad.modelo + ' · Unidad ' + unidad.id_vehiculo;
  card.append(title, model);
  for (const [nombre, ruta] of [['Controlar', './'], ['Monitorear', './monitor.html'], ['Gemelo 3D', './gemelo.html']]) {
    const link = document.createElement('a');
    link.href = ruta + '?unidad=' + encodeURIComponent(unidad.id_vehiculo);
    link.textContent = nombre;
    link.setAttribute('aria-label', nombre + ' ' + unidad.nombre);
    card.append(link);
  }
  const editar = document.createElement('button');
  editar.textContent = 'Mis demos';
  editar.onclick = () => abrirSecuencias(api,unidad);
  card.append(editar);
  return card;
}

async function actualizar() {
  const actual = ++version;
  $('aviso').textContent = 'Consultando tus vehículos…';
  $('unidades').replaceChildren();
  try {
    const unidades = await api.get('/comercial/mis-vehiculos');
    if (actual !== version) return;
    $('unidades').replaceChildren(...unidades.map(tarjeta));
    $('aviso').textContent = unidades.length ? '' : 'Todavía no tienes vehículos asignados.';
  } catch (err) {
    if (actual !== version) return;
    if (err.status === 401 || err.status === 403) {
      sessionStorage.removeItem(buyerKey);
      volver();
      return;
    }
    $('aviso').textContent = err.message;
  }
}

$('salir').onclick = async () => {
  $('salir').disabled = true;
  try {
    await api.request('/comercial/sesion', { method: 'DELETE' });
    sessionStorage.removeItem(buyerKey);
    volver();
  } catch (err) {
    $('aviso').textContent = err.message;
    $('salir').disabled = false;
  }
};
$('actualizar').onclick = actualizar;
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
api.token = config.comercial ? sessionStorage.getItem(buyerKey) : '';
if (api.token) {
  $('salir').hidden = $('actualizar').hidden = false;
  void actualizar();
} else volver();
