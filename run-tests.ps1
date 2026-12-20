$ErrorActionPreference = 'Stop'

function Invoke-TestStep {
  param(
    [Parameter(Mandatory = $true)][string]$Name,
    [Parameter(Mandatory = $true)][string]$Directory,
    [Parameter(Mandatory = $true)][string]$Executable,
    [Parameter(Mandatory = $true)][string[]]$CommandArgs
  )

  Write-Host "`n== $Name ==" -ForegroundColor Cyan
  Push-Location $Directory
  try {
    & $Executable @CommandArgs
    if ($LASTEXITCODE -ne 0) {
      throw "$Name failed with exit code $LASTEXITCODE."
    }
  }
  finally {
    Pop-Location
  }
}

$root = $PSScriptRoot

Invoke-TestStep -Name 'Farmer PWA tests' `
  -Directory (Join-Path $root 'apps\farmer-pwa') `
  -Executable 'npm.cmd' -CommandArgs @('test')

Invoke-TestStep -Name 'Farmer PWA production build' `
  -Directory (Join-Path $root 'apps\farmer-pwa') `
  -Executable 'npm.cmd' -CommandArgs @('run', 'build')

Invoke-TestStep -Name 'Analytics tests and coverage' `
  -Directory (Join-Path $root 'analytics') `
  -Executable 'python' `
  -CommandArgs @('-m', 'pytest', '-q', '--cov=aquasentry_analytics', '--cov-report=term-missing', '--cov-fail-under=60')

Invoke-TestStep -Name 'Firebase Functions unit tests' `
  -Directory (Join-Path $root 'firebase\functions') `
  -Executable 'npm.cmd' -CommandArgs @('test')

Invoke-TestStep -Name 'Firebase Emulator integration and latency tests' `
  -Directory (Join-Path $root 'firebase\functions') `
  -Executable 'npm.cmd' -CommandArgs @('run', 'test:integration')

$pwaDirectory = Join-Path $root 'apps\farmer-pwa'
$serverLog = Join-Path $env:TEMP "aquasentry-vite-$PID.log"
$serverErrorLog = Join-Path $env:TEMP "aquasentry-vite-error-$PID.log"
$server = $null
try {
  $server = Start-Process -FilePath 'node' `
    -ArgumentList @('node_modules\vite\bin\vite.js', '--host', '127.0.0.1', '--port', '5174', '--strictPort') `
    -WorkingDirectory $pwaDirectory `
    -PassThru `
    -RedirectStandardOutput $serverLog `
    -RedirectStandardError $serverErrorLog

  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if ($server.HasExited) {
      throw "Vite exited before it became ready. See $serverErrorLog."
    }
    try {
      Invoke-WebRequest -Uri 'http://127.0.0.1:5174/' -TimeoutSec 2 -UseBasicParsing | Out-Null
      $ready = $true
      break
    }
    catch {
      Start-Sleep -Seconds 1
    }
  }
  if (-not $ready) {
    throw "Vite did not become ready. See $serverErrorLog."
  }

  $env:AQUASENTRY_TEST_URL = 'http://127.0.0.1:5174/'
  Invoke-TestStep -Name 'Lighthouse mobile accessibility at 360px' `
    -Directory $pwaDirectory -Executable 'npm.cmd' -CommandArgs @('run', 'test:a11y')
}
finally {
  Remove-Item Env:\AQUASENTRY_TEST_URL -ErrorAction SilentlyContinue
  if ($server -and -not $server.HasExited) {
    Stop-Process -Id $server.Id
  }
  Remove-Item $serverLog, $serverErrorLog -ErrorAction SilentlyContinue
}

Write-Host "`nAll AquaSentry checks passed." -ForegroundColor Green
