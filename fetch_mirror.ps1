$ErrorActionPreference = "Stop"
$BaseUrl = "https://democracy-hub.net"
$Root = $PSScriptRoot
$BuilderDir = Join-Path $Root "builder"
$DataDir = Join-Path $BuilderDir "data"
$StylesDir = Join-Path $Root "styles"

New-Item -ItemType Directory -Force -Path $BuilderDir, $DataDir, $StylesDir | Out-Null

function Download-File($Url, $OutPath) {
    $dir = Split-Path -Parent $OutPath
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    Invoke-WebRequest -Uri $Url -OutFile $OutPath -UseBasicParsing -TimeoutSec 30
}

function Resolve-LocalRel([string]$PageRel, [string]$AssetRef) {
    $clean = ($AssetRef -split '\?')[0]
    if ($clean -match '^https?://' -or $clean -match '^//') { return $null }
    $pageDir = Split-Path -Parent $PageRel
    if ($clean.StartsWith('/')) {
        return $clean.TrimStart('/')
    }
    $combined = if ([string]::IsNullOrEmpty($pageDir)) { $clean } else { "$pageDir/$clean" }
    # Normalize .. segments
    $parts = New-Object System.Collections.Generic.List[string]
    foreach ($seg in ($combined -split '/')) {
        if ($seg -eq '' -or $seg -eq '.') { continue }
        if ($seg -eq '..') {
            if ($parts.Count -gt 0) { $parts.RemoveAt($parts.Count - 1) }
        } else {
            $parts.Add($seg)
        }
    }
    return ($parts -join '/')
}

$pages = @(
    "index.php",
    "builder/builder.php",
    "enemies/enemies.php",
    "stats/stats.php",
    "simulator/simulator.php",
    "rankings/rankings.php",
    "theory/theory.php",
    "resources/resources.php",
    "tools/tools.php",
    "featured/featured.php",
    "war/war.php"
)

$downloadedAssets = @{}

foreach ($pageRel in $pages) {
    Write-Host "Downloading $pageRel..."
    $url = "$BaseUrl/$pageRel"
    $html = (Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 30).Content
    $outHtml = Join-Path $Root ($pageRel -replace '/', '\')
    $dir = Split-Path -Parent $outHtml
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
    [System.IO.File]::WriteAllText($outHtml, $html, [System.Text.Encoding]::UTF8)

    if ($pageRel -eq "builder/builder.php") {
        [System.IO.File]::WriteAllText((Join-Path $BuilderDir "index.html"), $html, [System.Text.Encoding]::UTF8)
    }

    # Find local script and stylesheet references
    $refs = New-Object System.Collections.Generic.List[string]
    foreach ($m in [regex]::Matches($html, '<script[^>]+src="([^"]+)"')) { $refs.Add($m.Groups[1].Value) }
    foreach ($m in [regex]::Matches($html, '<link[^>]+href="([^"]+\.css(?:\?[^"]*)?)"')) { $refs.Add($m.Groups[1].Value) }

    foreach ($r in $refs) {
        $relAsset = Resolve-LocalRel $pageRel $r
        if (-not $relAsset) { continue }
        if ($downloadedAssets.ContainsKey($relAsset)) { continue }
        $downloadedAssets[$relAsset] = $true
        $outAsset = Join-Path $Root ($relAsset -replace '/', '\')
        try {
            Download-File "$BaseUrl/$relAsset" $outAsset
            Write-Host "  + $relAsset"
        } catch {
            Write-Warning "  ! Failed $relAsset : $($_.Exception.Message)"
        }
    }
}

foreach ($faction in @("bugs", "bots", "squids")) {
    $url = "$BaseUrl/builder/fetch_builder.php?faction=$faction"
    $out = Join-Path $DataDir "$faction.json"
    Write-Host "Downloading $faction.json..."
    Download-File $url $out
    $len = (Get-Item $out).Length
    if ($len -lt 1000) { throw "Unexpected small response for $faction.json ($len bytes)" }
    Write-Host "  -> $faction.json ($len bytes)"
}

Write-Host "Full site mirror complete!"
