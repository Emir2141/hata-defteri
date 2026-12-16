$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

Write-Host "1/3 Frontend uretim derlemesi hazirlaniyor..." -ForegroundColor Cyan
if (Test-Path "C:\Program Files\nodejs") {
    $env:PATH = "C:\Program Files\nodejs;" + $env:PATH
}
$npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npmCmd) {
    $npmCmd = Get-Command npm -ErrorAction SilentlyContinue
}
if (-not $npmCmd) {
    throw "npm bulunamadi! Lutfen Node.js kurun."
}

& $npmCmd.Source --prefix frontend run build
if ($LASTEXITCODE -ne 0) {
    throw "Frontend build basarisiz oldu."
}

Write-Host "2/3 Temiz paylasim klasoru hazirlaniyor..." -ForegroundColor Cyan
$StagingDir = Join-Path $env:TEMP "hata-defteri-staging"
$ZipPath = Join-Path $Root "hata-defteri-paylasim.zip"

if (Test-Path $StagingDir) { Remove-Item -Recurse -Force $StagingDir }
if (Test-Path $ZipPath) { Remove-Item -Force $ZipPath }

New-Item -ItemType Directory -Path $StagingDir | Out-Null
New-Item -ItemType Directory -Path (Join-Path $StagingDir "backend") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $StagingDir "backend\data") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $StagingDir "backend\uploads") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $StagingDir "frontend") | Out-Null

# Kök dosyalar
foreach ($f in @("baslat.bat", "baslat.sh", "README.md", "AGENTS.md", "Dockerfile", "render.yaml")) {
    if (Test-Path $f) { Copy-Item $f -Destination $StagingDir }
}

# Backend (kişisel .db, .env, .venv, __pycache__ hariç)
Copy-Item "backend\app" -Destination (Join-Path $StagingDir "backend\app") -Recurse
Get-ChildItem -Path (Join-Path $StagingDir "backend\app") -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
Copy-Item "backend\requirements.txt" -Destination (Join-Path $StagingDir "backend\")
if (Test-Path "backend\.env.example") {
    Copy-Item "backend\.env.example" -Destination (Join-Path $StagingDir "backend\")
}

# Frontend (yalnızca derlenmiş dist/ klasörü - arkadaşların Node.js kurmasına gerek yok)
Copy-Item "frontend\dist" -Destination (Join-Path $StagingDir "frontend\dist") -Recurse

Write-Host "3/3 ZIP paketi olusturuluyor..." -ForegroundColor Cyan
Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory(
    $StagingDir,
    $ZipPath,
    [System.IO.Compression.CompressionLevel]::Optimal,
    $false
)
Remove-Item -Recurse -Force $StagingDir

$sizeMb = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)
Write-Host ""
Write-Host "Tamamlandi! Arkadaslarina gonderebilecegin dosya:" -ForegroundColor Green
Write-Host "  $ZipPath ($sizeMb MB)" -ForegroundColor Yellow
Write-Host "Arkadaslarin ZIP'i acip sadece baslat.bat (Mac/Linux: baslat.sh) calistirmali." -ForegroundColor Gray
