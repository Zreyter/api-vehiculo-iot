# Mando IoT Usuarios 1.3

Aplicación Android nativa (`io.vehiculoiot.usuarios`, versión 1.3, código 4).
Usa vistas Android y Canvas para las palancas; no incorpora WebView ni abre
el sitio para controlar. Conserva el acceso comercial, Mis vehículos y el
control del vehículo asignado mediante los contratos existentes de la API.

La versión integra las fuentes recuperadas de 1.3. La cabecera verde, fondo
claro, tarjetas, botones, tipografía sans-serif y palancas toman como referencia
`control-iot/index.html` y `control-iot/css/styles.css`. DETENER es un botón
nativo de 52 dp en la cabecera fija. Solicita el código 0 y cierra el canal.
Los mensajes distinguen el envío de una orden de la confirmación física.
La descarga de APK aparece solo en el sitio web.

## Compilar en Windows

Requiere JDK 21, Android SDK Platform 35 y Build Tools 35.0.0. Configura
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

La APK publicada se recompiló a partir de las fuentes finales de este directorio
en Windows. Se verificaron el manifiesto, la firma con `apksigner`, la alineación,
los contratos conservados en el código y la compilación del sitio estático.
La APK 1.2 de producción coincidía con la conservada en Git y usa el mismo
certificado. El SHA-256 de la APK 1.3 está en el archivo `.apk.sha256` contiguo.

No se ejecutó la app en un teléfono ni se verificaron movimientos físicos del
vehículo. La compilación y la revisión del código no sustituyen esas pruebas.
