param(
    [string]$SdkRoot = $env:ANDROID_SDK_ROOT,
    [string]$OutputApk = (Join-Path $PSScriptRoot '..\control-iot\assets\downloads\Mando-IoT-Usuarios-1.3.apk')
)
$ErrorActionPreference = 'Stop'
foreach ($name in 'MANDO_KEYSTORE', 'MANDO_KEY_ALIAS', 'MANDO_KEYSTORE_PASSWORD') {
    if (-not [Environment]::GetEnvironmentVariable($name)) { throw "Falta $name en el entorno." }
}
if (-not $SdkRoot) { throw 'Indica ANDROID_SDK_ROOT o -SdkRoot.' }
$tools = Join-Path $SdkRoot 'build-tools\35.0.0'
$platform = Join-Path $SdkRoot 'platforms\android-35\android.jar'
$javaBin = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin' } else { Split-Path (Get-Command javac).Source }
$work = Join-Path ([IO.Path]::GetTempPath()) ('mando-usuarios-' + [guid]::NewGuid())
$null = New-Item -ItemType Directory -Path $work, (Join-Path $work 'classes'), (Join-Path $work 'dex')
function Invoke-Checked([string]$Program, [string[]]$Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Falló $([IO.Path]::GetFileName($Program)) (código $LASTEXITCODE)." }
}
try {
    $maven = 'https://repo.maven.apache.org/maven2'
    $dependencies = @(
        @('org/java-websocket/Java-WebSocket/1.5.7/Java-WebSocket-1.5.7.jar', 'websocket.jar', '28d8392a882660e636603c0a72d3e1ed5da1993210214645754e93655c0d806a'),
        @('org/slf4j/slf4j-api/2.0.6/slf4j-api-2.0.6.jar', 'slf4j.jar', '2f2a92d410b268139d7d63b75ed25e21995cfe4100c19bf23577cfdbc8077bda')
    )
    foreach ($dependency in $dependencies) {
        $jar = Join-Path $work $dependency[1]
        Invoke-WebRequest "$maven/$($dependency[0])" -OutFile $jar
        if ((Get-FileHash -LiteralPath $jar -Algorithm SHA256).Hash.ToLowerInvariant() -ne $dependency[2]) {
            throw "SHA-256 incorrecto: $($dependency[1])."
        }
    }
    $websocket = Join-Path $work 'websocket.jar'
    $slf4j = Join-Path $work 'slf4j.jar'
    $base = Join-Path $work 'base.apk'
    $aligned = Join-Path $work 'aligned.apk'
    $signed = Join-Path $work 'signed.apk'
    $resources = Join-Path $work 'res.zip'
    $classes = Join-Path $work 'classes'
    $dex = Join-Path $work 'dex'
    Invoke-Checked (Join-Path $tools 'aapt2.exe') @('compile', '--dir', (Join-Path $PSScriptRoot 'res'), '-o', $resources)
    Invoke-Checked (Join-Path $tools 'aapt2.exe') @('link', '-I', $platform, '--manifest', (Join-Path $PSScriptRoot 'AndroidManifest.xml'), '-o', $base, $resources)
    Invoke-Checked (Join-Path $javaBin 'javac.exe') @('-encoding', 'UTF-8', '--release', '8', '-classpath', "$platform;$websocket;$slf4j", '-d', $classes, (Join-Path $PSScriptRoot 'src\io\vehiculoiot\usuarios\MainActivity.java'))
    $classFiles = @(Get-ChildItem -LiteralPath $classes -Filter '*.class' -Recurse | ForEach-Object FullName)
    Invoke-Checked (Join-Path $tools 'd8.bat') (@('--min-api', '24', '--lib', $platform, '--output', $dex, $websocket, $slf4j) + $classFiles)
    Push-Location $dex
    try { Invoke-Checked (Join-Path $javaBin 'jar.exe') @('uf', $base, 'classes.dex') }
    finally { Pop-Location }
    Invoke-Checked (Join-Path $tools 'zipalign.exe') @('-f', '4', $base, $aligned)
    Invoke-Checked (Join-Path $tools 'apksigner.bat') @('sign', '--ks', $env:MANDO_KEYSTORE, '--ks-key-alias', $env:MANDO_KEY_ALIAS, '--ks-pass', 'env:MANDO_KEYSTORE_PASSWORD', '--key-pass', 'env:MANDO_KEYSTORE_PASSWORD', '--out', $signed, $aligned)
    $certificate = & (Join-Path $tools 'apksigner.bat') verify --print-certs $signed
    if ($LASTEXITCODE -ne 0) { throw 'La firma de la APK no es válida.' }
    $expected = '2859fec97082924edeba22a4840e9783fe45841f91caf9c2eb2f38dd2f7bf3df'
    if (-not ($certificate -match "certificate SHA-256 digest: $expected")) {
        throw 'La firma no coincide con Mando IoT Usuarios 1.2. No se publica la APK.'
    }
    Invoke-Checked (Join-Path $tools 'zipalign.exe') @('-c', '4', $signed)
    Copy-Item -LiteralPath $signed -Destination $OutputApk
    Write-Output $certificate
    Get-FileHash -LiteralPath $OutputApk -Algorithm SHA256
}
finally {
    # $work siempre es el directorio temporal único creado por esta ejecución.
    $resolvedWork = [IO.Path]::GetFullPath($work)
    $tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
    if ($resolvedWork.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $resolvedWork -Recurse -Force
    }
}
