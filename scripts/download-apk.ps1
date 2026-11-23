# Descarga la APK del último build correcto de GitHub Actions.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\download-apk.ps1
$ErrorActionPreference = 'Stop'

$cred = "protocol=https`nhost=github.com`n`n" | git credential fill 2>$null
$token = ($cred | Where-Object { $_ -like 'password=*' }) -replace '^password=',''
if (-not $token) { throw 'No hay credenciales de GitHub configuradas en git' }

$headers = @{ Authorization = "Bearer $token"; 'User-Agent' = 'opencode' }
$repo = 'whustafree/nuestra-noche'

$runs = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/actions/runs?status=success&per_page=1" -Headers $headers
if ($runs.total_count -eq 0) { throw 'Todavía no hay ningún build correcto' }

$runId = $runs.workflow_runs[0].id
$artifacts = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/actions/runs/$runId/artifacts" -Headers $headers
$apk = $artifacts.artifacts | Where-Object { $_.name -like '*apk*' } | Select-Object -First 1
if (-not $apk) { throw "El run $runId no tiene artefacto de APK" }

$zip = Join-Path (Get-Location) 'apk-build.zip'
Invoke-WebRequest -Uri $apk.archive_download_url -Headers $headers -OutFile $zip -MaximumRedirection 10 -UseBasicParsing

$dest = Join-Path (Get-Location) 'apk'
Expand-Archive -Path $zip -DestinationPath $dest -Force
"APK descargada en: $dest\app-release.apk"
