# Mando IoT Usuarios 1.8

Aplicación Android nativa (`io.vehiculoiot.usuarios`, versión 1.8, código 9).
Usa vistas Android y Canvas para las palancas; no incorpora WebView ni abre
el sitio para controlar. Conserva el acceso comercial, Mis vehículos y el
control del vehículo asignado mediante los contratos existentes de la API.

La versión conserva el diseño recuperado de 1.3. La cabecera verde, fondo
claro, tarjetas, botones, tipografía sans-serif y palancas toman como referencia
`control-iot/index.html` y `control-iot/css/styles.css`. DETENER es un botón
nativo de 52 dp en la cabecera fija. Solicita el código 0 y cierra el canal.
Los mensajes distinguen el envío de una orden de la confirmación física.
La descarga de APK aparece solo en el sitio web.

Las palancas reflejan las órdenes de los cuatro modos: desplazamiento del mando,
resalte ámbar e indicación de dirección en la tarjeta correspondiente. La otra
palanca queda centrada. Se centran al detener, cancelar, desconectar o terminar
la duración solicitada de un paso de voz. El recorrido manual sigue al dedo.
Estos indicadores representan órdenes solicitadas, no confirmaciones físicas.

## Acceso y modos de movimiento

Los campos de acceso tienen IDs de recurso estables, indicaciones de usuario y
contraseña para Autofill y cierre explícito del contexto tras un acceso válido.
No se guarda la contraseña en preferencias ni en archivos. El sitio publica
`/.well-known/assetlinks.json` con la firma original para asociar sus credenciales
con esta app. El proveedor de autollenado sigue siendo el elegido por el usuario.
Cuando Opera está seleccionado como servicio de autocompletado, la versión 1.8
usa directamente AutofillManager y el botón **Autocompletar con Opera** solicita
el llenado del formulario al servicio de Opera. En este caso se retiran las
solicitudes de Credential Manager de ambos campos para evitar que Android 15/16
redirija la selección al proveedor de credenciales. Se conservan las mismas vistas
y sus IDs al regresar de la autenticación de Opera, y se vuelve a detectar el
proveedor al reanudar la app.

Con otros proveedores, cada campo declara una solicitud de Credential Manager:
su callback coloca explícitamente el correo y la contraseña seleccionados en
ambos campos. El botón **Usar contraseña guardada** abre el mismo proveedor
mediante la API nativa, como alternativa a las sugerencias del teclado. La
selección puede pausar la actividad sin perderse; las respuestas atrasadas de
una pantalla anterior se descartan. Cancelar conserva lo escrito manualmente.
La app no inicia sesión ni envía la contraseña a la API hasta pulsar **Iniciar
sesión**. Google confirmó la asociación pública sitio/app durante esta entrega.

- **Manual:** las dos palancas y las funciones Silencio, Velocidad, Luces,
  Encender y Apagar. Los códigos y pulsos existentes se conservan.
- **Cámara:** reconocimiento de manos local con MediaPipe, sin subir imágenes.
  Palma abierta controla el vehículo; índice levantado controla la pala. Cada
  gesto requiere centrar la mano primero. Se conservan los umbrales y la
  histéresis de `control-iot/js/assist.js`. Sin mano, con varias manos o con
  seguimiento atrasado se solicita la detención y se vuelve a exigir centrado.
- **Kiwi · Voz:** reconocimiento nativo de Android en español. Di «Kiwi» y una
  orden, junta o dentro de siete segundos. «Kiwi, para» y «alto» desarman el mando.
  Los planes proceden del contrato existente `POST /ia/plan`; se validan de
  nuevo antes de enviar cada paso por WSS. El servicio de voz instalado puede
  necesitar conexión, y el planificador requiere la configuración existente de
  la API. La app no contiene claves del proveedor de IA.
- **Giroscopio:** calibración de la posición neutra, selección de Vehículo/Pala
  y movimientos por inclinación en los cuatro sentidos. Zona neutra de 7°, inicio
  a 12° y detención al superar 65° o interrumpirse el sensor. La orientación se
  adapta a la pantalla. Este modo se incorpora en Android; no se encontró una
  implementación previa de giroscopio en el historial web revisado.
  Desde 1.6, con pantalla hacia arriba y borde inferior hacia el usuario,
  bajar el borde superior solicita avanzar; subirlo solicita retroceder.
  Desde 1.7, el mismo sentido se aplica a la pala: bajar el borde superior
  solicita agarrar; subirlo solicita soltar. Los giros conservan su dirección.

Los modos son excluyentes. DETENER, salir, perder el foco o cambiar de orientación
cancelan la entrada y las secuencias pendientes. Cámara y micrófono solo se piden
al activar sus modos. Los controles físicos de una unidad siguen sujetos a la
autorización del servidor; no se modifica el backend.

## Compilar en Windows

Requiere JDK 21, Android SDK Platform 35 y Build Tools 35.0.0. El wrapper descarga
Gradle 8.11.1 y comprueba su SHA-256. Configura
`JAVA_HOME`, `ANDROID_SDK_ROOT` y estas variables privadas en el entorno:

- `MANDO_KEYSTORE`: ruta a un almacén privado fuera del repositorio.
- `MANDO_KEY_ALIAS`: alias de la clave original.
- `MANDO_KEYSTORE_PASSWORD`: contraseña del almacén y de la clave.

Desde la raíz del repositorio:

```powershell
& .\android-usuarios\build.ps1
```

`build.sh` ofrece la compilación para Bash. Ambos scripts rechazan una firma
distinta de la versión 1.2 antes de copiar el resultado a las descargas.
No generan claves. Nunca agregues almacenes ni contraseñas al repositorio.

Certificado original, SHA-256:

```text
2859fec97082924edeba22a4840e9783fe45841f91caf9c2eb2f38dd2f7bf3df
```

## Verificación de esta entrega

El proceso de entrega ejecuta `testDebugUnitTest`, `lintRelease` y
`assembleRelease`. Las pruebas Android con Robolectric comprueban la escritura
de valores Autofill y la selección de credenciales en los campos reales en
Android 8, 15 y 16. Cubren sugerencias de ambos campos, regreso del selector,
cancelación y respuestas atrasadas con credenciales de prueba. El proveedor
se sustituye por una selección controlada; no se accede a una cuenta de Google
real en estas pruebas. Nueve casos adicionales verifican la ruta de Opera en
Android 9, 15 y 16, incluyendo cambio de proveedor y regreso de autenticación.
El ensayo con Opera real en el emulador Android 16 no pudo completarse: Opera
rechazó la arquitectura del emulador, por lo que no constituye una prueba del
llenado de su gestor. Las pruebas de movimiento comprueban
los ocho códigos, pérdida y cambio de gesto, zona neutra, límites y palabra Kiwi.
El script verifica firma y alineación antes de generar la descarga y su
archivo `.apk.sha256`. La descarga pública se compara con el archivo compilado.

El modelo incluido procede de
`https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task`.
Su SHA-256 es `97952348cf6a6a4915c2ea1496b4b37ebabc50cbbf80571435643c455f2b0482`.
Las versiones de las bibliotecas están fijadas en `build.gradle`.

Las pruebas automáticas no verifican la selección en la interfaz de Opera o Google
Password Manager, la cámara, el micrófono ni el sensor de un teléfono real.
Tampoco prueban movimientos físicos del vehículo; estos requieren el dispositivo.
