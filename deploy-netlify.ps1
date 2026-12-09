param(
    [Parameter(Mandatory = $false)]
    [string]$DatabaseUrl,

    [Parameter(Mandatory = $false)]
    [string]$AuthSecret
)

$ErrorActionPreference = "Stop"

Write-Host "=== Sparkle Dance Studio, Nelamangala — Netlify Deploy Helper ===" -ForegroundColor Cyan

if (-not $DatabaseUrl) {
    $DatabaseUrl = Read-Host "Paste your cloud PostgreSQL DATABASE_URL (from Neon or Supabase)"
}

if (-not $DatabaseUrl.StartsWith("postgres")) {
    Write-Error "DATABASE_URL must start with postgresql:// or postgres://"
}

if (-not $AuthSecret) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $AuthSecret = [Convert]::ToBase64String($bytes)
}

Write-Host "`n[1/5] Pushing PostgreSQL schema to cloud database..." -ForegroundColor Yellow
$env:DATABASE_URL = $DatabaseUrl
npx prisma db push --schema=prisma/schema.postgres.prisma

Write-Host "`n[2/5] Seeding initial Sparkle Dance Studio data..." -ForegroundColor Yellow
npx tsx prisma/seed.ts

Write-Host "`n[3/5] Signing in to Netlify (browser window will open if needed)..." -ForegroundColor Yellow
npx --yes netlify-cli status 2>$null
if ($LASTEXITCODE -ne 0) {
    npx --yes netlify-cli login
}

Write-Host "`n[4/5] Linking or creating Netlify site..." -ForegroundColor Yellow
if (-not (Test-Path ".netlify/state.json")) {
    npx --yes netlify-cli sites:create --name ("sparkle-dance-nelamangala-" + (Get-Random -Minimum 100 -Maximum 999))
    npx --yes netlify-cli link
}

Write-Host "`n[5/5] Setting Netlify environment variables & deploying to production..." -ForegroundColor Yellow
npx --yes netlify-cli env:set DATABASE_URL "$DatabaseUrl"
npx --yes netlify-cli env:set AUTH_SECRET "$AuthSecret"
npx --yes netlify-cli deploy --build --prod

Write-Host "`nDeployment complete!" -ForegroundColor Green
