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

Copy-Item "prisma\schema.prisma" "prisma\schema.sqlite.bak" -Force
try {
    Write-Host "`n[1/5] Preparing PostgreSQL Prisma client & pushing tables..." -ForegroundColor Yellow
    Copy-Item "prisma\schema.postgres.prisma" "prisma\schema.prisma" -Force
    $env:DATABASE_URL = $DatabaseUrl
    npx prisma generate
    npx prisma db push

    Write-Host "`n[2/5] Seeding initial Sparkle Dance Studio data..." -ForegroundColor Yellow
    npx tsx prisma/seed.ts

    Write-Host "`n[3/5] Signing in to Netlify (browser window will open if needed)..." -ForegroundColor Yellow
    npx --yes netlify-cli status 2>$null
    if ($LASTEXITCODE -ne 0) {
        npx --yes netlify-cli login
    }

    Write-Host "`n[4/5] Linking or creating Netlify site..." -ForegroundColor Yellow
    if (-not (Test-Path ".netlify/state.json")) {
        $siteName = "sparkle-dance-nelamangala-" + (Get-Random -Minimum 100 -Maximum 999)
        npx --yes netlify-cli sites:create --name $siteName
        npx --yes netlify-cli link --name $siteName
    }

    Write-Host "`n[5/5] Setting Netlify environment variables & deploying to production..." -ForegroundColor Yellow
    npx --yes netlify-cli env:set DATABASE_URL "$DatabaseUrl"
    npx --yes netlify-cli env:set AUTH_SECRET "$AuthSecret"
    npx --yes netlify-cli deploy --build --prod
}
finally {
    if (Test-Path "prisma\schema.sqlite.bak") {
        Move-Item "prisma\schema.sqlite.bak" "prisma\schema.prisma" -Force
    }
    $env:DATABASE_URL = "file:./dev.db"
    npx prisma generate | Out-Null
}

Write-Host "`nDeployment complete!" -ForegroundColor Green
