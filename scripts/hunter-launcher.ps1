$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $RootDir "frontend"
$LogsDir = Join-Path $RootDir "logs"

if (-not (Test-Path $LogsDir)) {
  New-Item -ItemType Directory -Force -Path $LogsDir | Out-Null
}

$script:BackendProc = $null
$script:FrontendProc = $null

function Show-Banner {
  Clear-Host
  Write-Host ""
  Write-Host "  ============================================================" -ForegroundColor Cyan
  Write-Host "     _   _ _   _ _   _ _____ _____ ____  " -ForegroundColor Cyan
  Write-Host "    | | | | | | | \ | |_   _| ____|  _ \ " -ForegroundColor Cyan
  Write-Host "    | |_| | | | |  \| | | | |  _| | |_) |" -ForegroundColor Cyan
  Write-Host "    |  _  | |_| | |\  | | | | |___|  _ < " -ForegroundColor Cyan
  Write-Host "    |_| |_|\___/|_| \_| |_| |_____|_| \_\" -ForegroundColor Cyan
  Write-Host "                                         "
  Write-Host "     Hunter B2B Intelligence - Localhost Launcher" -ForegroundColor White
  Write-Host "  ============================================================" -ForegroundColor Cyan
  Write-Host ""
}

function Assert-Prerequisites {
  $candidateDirs = @('D:\tools\node', 'C:\Program Files\nodejs', "$env:LOCALAPPDATA\Programs\nodejs")
  foreach ($dir in $candidateDirs) {
    if (Test-Path (Join-Path $dir "node.exe")) {
      if ($env:PATH -notlike "*$dir*") { $env:PATH = "$dir;$env:PATH" }
    }
  }
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERRO] Node.js nao encontrado neste PC!" -ForegroundColor Red
    Write-Host "Instale o Node.js 20+ em: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Pressione ENTER para sair"
    exit 1
  }
  if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "[ERRO] npm nao encontrado neste PC!" -ForegroundColor Red
    Read-Host "Pressione ENTER para sair"
    exit 1
  }
  $nodeVer = (& node -v)
  Write-Host "[OK] Node.js detectado: $nodeVer" -ForegroundColor Green
}

function Stop-HunterProcesses {
  Write-Host ""
  Write-Host "[*] Encerrando processos do Hunter (Backend + Frontend)..." -ForegroundColor Yellow

  foreach ($proc in @($script:BackendProc, $script:FrontendProc)) {
    if ($null -ne $proc -and -not $proc.HasExited) {
      try {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        Write-Host "    - Processo encerrado (PID $($proc.Id))" -ForegroundColor Gray
      } catch {}
    }
  }

  # Also kill any lingering listeners on ports 3000 (API) and 5175 (Frontend)
  foreach ($port in @(3000, 5175)) {
    try {
      $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
      foreach ($c in $conns) {
        if ($c.OwningProcess -and $c.OwningProcess -gt 0) {
          Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
          Write-Host "    - Porta $port liberada (PID $($c.OwningProcess))" -ForegroundColor Gray
        }
      }
    } catch {}
  }

  $script:BackendProc = $null
  $script:FrontendProc = $null
  Write-Host "[OK] Todos os terminais e servidores foram encerrados." -ForegroundColor Green
}

function Install-And-Build {
  param([switch]$ForceInstall)

  if ($ForceInstall -or -not (Test-Path (Join-Path $RootDir "node_modules"))) {
    Write-Host "[1/3] Instalando dependencias do Backend (API + Puppeteer)..." -ForegroundColor Cyan
    Push-Location $RootDir
    & npm install
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Falha no npm install do backend" }
    Pop-Location
  } else {
    Write-Host "[1/3] Dependencias do Backend ja instaladas." -ForegroundColor DarkGray
  }

  if ($ForceInstall -or -not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
    Write-Host "[2/3] Instalando dependencias do Frontend (React + Vite)..." -ForegroundColor Cyan
    Push-Location $FrontendDir
    & npm install
    if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Falha no npm install do frontend" }
    Pop-Location
  } else {
    Write-Host "[2/3] Dependencias do Frontend ja instaladas." -ForegroundColor DarkGray
  }

  # Ensure local tokens exist and wire frontend/.env.local if missing
  $tokensFile = Join-Path $RootDir "data\api_tokens.json"
  if (-not (Test-Path $tokensFile)) {
    Write-Host "[*] Gerando tokens iniciais da API..." -ForegroundColor Cyan
    Push-Location $RootDir
    & node -e "require('./src/middleware/auth').loadTokens()"
    Pop-Location
  }

  $envLocal = Join-Path $FrontendDir ".env.local"
  if (-not (Test-Path $envLocal) -and (Test-Path $tokensFile)) {
    $tokens = Get-Content $tokensFile -Raw | ConvertFrom-Json
    $agentTok = ($tokens | Where-Object { $_.id -eq "agent" } | Select-Object -First 1).token
    if ($agentTok) {
      Set-Content -Path $envLocal -Value "VITE_API_URL=http://127.0.0.1:3000`nVITE_API_TOKEN=$agentTok" -Encoding UTF8
      Write-Host "[OK] frontend/.env.local configurado automaticamente para localhost." -ForegroundColor Green
    }
  }

  Write-Host "[3/3] Executando npm run build no Frontend..." -ForegroundColor Cyan
  Push-Location $FrontendDir
  & npm run build
  if ($LASTEXITCODE -ne 0) { Pop-Location; throw "Falha no npm run build do frontend" }
  Pop-Location

  Write-Host "[OK] Build de producao concluido!" -ForegroundColor Green
}

function Start-LocalServers {
  Stop-HunterProcesses

  $apiOut = Join-Path $LogsDir "api-out.log"
  $apiErr = Join-Path $LogsDir "api-err.log"
  $webOut = Join-Path $LogsDir "web-out.log"
  $webErr = Join-Path $LogsDir "web-err.log"

  Write-Host "[*] Iniciando Backend Hunter API (http://127.0.0.1:3000)..." -ForegroundColor Cyan
  $script:BackendProc = Start-Process -FilePath "node" `
    -ArgumentList "src/server.js" `
    -WorkingDirectory $RootDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $apiOut `
    -RedirectStandardError $apiErr `
    -PassThru

  Start-Sleep -Seconds 2

  Write-Host "[*] Iniciando Frontend Localhost (http://127.0.0.1:5175)..." -ForegroundColor Cyan
  $script:FrontendProc = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c", "npm run preview -- --port 5175 --host 127.0.0.1" `
    -WorkingDirectory $FrontendDir `
    -WindowStyle Hidden `
    -RedirectStandardOutput $webOut `
    -RedirectStandardError $webErr `
    -PassThru

  Start-Sleep -Seconds 2
  Write-Host "[OK] Sistema Self-Hosted rodando em http://127.0.0.1:3000 e http://127.0.0.1:5175" -ForegroundColor Green
  Start-Process "http://127.0.0.1:3000"
}

# === MAIN FLOW ===
Show-Banner
Assert-Prerequisites
Install-And-Build
Start-LocalServers

while ($true) {
  Show-Banner
  $apiAlive = ($null -ne $script:BackendProc -and -not $script:BackendProc.HasExited)
  $webAlive = ($null -ne $script:FrontendProc -and -not $script:FrontendProc.HasExited)

  Write-Host ("  Backend API (3000):  " + $(if ($apiAlive) { "ONLINE (PID $($script:BackendProc.Id))" } else { "PARADO" })) -ForegroundColor $(if ($apiAlive) { "Green" } else { "Red" })
  Write-Host ("  Frontend Web (5175): " + $(if ($webAlive) { "ONLINE (PID $($script:FrontendProc.Id))" } else { "PARADO" })) -ForegroundColor $(if ($webAlive) { "Green" } else { "Red" })
  Write-Host ""
  Write-Host "  [1] Abrir painel no navegador (http://127.0.0.1:3000)"
  Write-Host "  [2] Ver token da API local e logs recentes"
  Write-Host "  [3] Reinstalar todas as dependencias + npm run build"
  Write-Host "  [4] Matar terminais e encerrar tudo" -ForegroundColor Red
  Write-Host ""

  $choice = Read-Host "Escolha uma opcao"
  switch ($choice) {
    "1" {
      Start-Process "http://127.0.0.1:3000"
    }
    "2" {
      $tokensFile = Join-Path $RootDir "data\api_tokens.json"
      if (Test-Path $tokensFile) {
        $tokens = Get-Content $tokensFile -Raw | ConvertFrom-Json
        $agentTok = ($tokens | Where-Object { $_.id -eq "agent" } | Select-Object -First 1).token
        Write-Host ""
        Write-Host "  Token Agent: $agentTok" -ForegroundColor Yellow
      }
      $apiOut = Join-Path $LogsDir "api-out.log"
      if (Test-Path $apiOut) {
        Write-Host ""
        Write-Host "--- Ultimas linhas da API ---" -ForegroundColor Cyan
        Get-Content $apiOut -Tail 12
      }
      Write-Host ""
      Read-Host "Pressione ENTER para voltar"
    }
    "3" {
      Stop-HunterProcesses
      Install-And-Build -ForceInstall
      Start-LocalServers
    }
    "4" {
      Stop-HunterProcesses
      exit 0
    }
    default {
      Write-Host "Opcao invalida." -ForegroundColor Yellow
      Start-Sleep -Seconds 1
    }
  }
}
