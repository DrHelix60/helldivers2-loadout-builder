param(
    [int]$Port = 8787
)

$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$BuilderDir = Join-Path $Root "builder"
$DataDir = Join-Path $BuilderDir "data"
$CacheDir = Join-Path $Root "cache"
$RemoteBase = "https://democracy-hub.net"

New-Item -ItemType Directory -Force -Path $CacheDir | Out-Null

function Get-ContentType([string]$Path) {
    switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        ".html" { return "text/html; charset=utf-8" }
        ".htm"  { return "text/html; charset=utf-8" }
        ".php"  { return "text/html; charset=utf-8" }
        ".js"   { return "application/javascript; charset=utf-8" }
        ".jsx"  { return "text/babel; charset=utf-8" }
        ".css"  { return "text/css; charset=utf-8" }
        ".json" { return "application/json; charset=utf-8" }
        ".png"  { return "image/png" }
        ".jpg"  { return "image/jpeg" }
        ".jpeg" { return "image/jpeg" }
        ".webp" { return "image/webp" }
        ".glb"  { return "model/gltf-binary" }
        ".gltf" { return "model/gltf+json" }
        ".mp4"  { return "video/mp4" }
        ".gif"  { return "image/gif" }
        ".svg"  { return "image/svg+xml" }
        ".ico"  { return "image/x-icon" }
        ".woff2"{ return "font/woff2" }
        ".woff" { return "font/woff" }
        ".ttf"  { return "font/ttf" }
        default { return "application/octet-stream" }
    }
}

function Send-Bytes($Response, [int]$StatusCode, [string]$ContentType, [byte[]]$Bytes, [bool]$NoCache = $false) {
    $Response.StatusCode = $StatusCode
    $Response.ContentType = $ContentType
    if ($NoCache) {
        $Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
    }
    $Response.ContentLength64 = $Bytes.Length
    $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Response.OutputStream.Close()
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://127.0.0.1:$Port/"
$listener.Prefixes.Add($prefix)
$listener.Start()
Write-Host "Local Loadout Builder running at ${prefix}builder/"
Write-Host "Press Ctrl+C to stop."

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $resp = $ctx.Response

        try {
            $rawPath = $req.Url.AbsolutePath
            if ($rawPath -eq "/" -or $rawPath -eq "/index.php") {
                $homeFile = Join-Path $Root "index.php"
                if (-not (Test-Path $homeFile)) { $homeFile = Join-Path $BuilderDir "index.html" }
                $bytes = [System.IO.File]::ReadAllBytes($homeFile)
                Send-Bytes $resp 200 "text/html; charset=utf-8" $bytes $true
                continue
            }
            if ($rawPath -eq "/builder" -or $rawPath -eq "/builder/" -or $rawPath -eq "/builder/builder.php") {
                $indexFile = Join-Path $BuilderDir "index.html"
                $bytes = [System.IO.File]::ReadAllBytes($indexFile)
                Send-Bytes $resp 200 "text/html; charset=utf-8" $bytes $true
                continue
            }

            if ($rawPath -eq "/builder/fetch_builder.php") {
                $faction = $req.QueryString["faction"]
                if ([string]::IsNullOrWhiteSpace($faction)) { $faction = "bugs" }
                $faction = $faction.ToLowerInvariant()
                if ($faction -notin @("bugs", "bots", "squids")) { $faction = "bugs" }
                $jsonFile = Join-Path $DataDir "$faction.json"
                if (Test-Path $jsonFile) {
                    $bytes = [System.IO.File]::ReadAllBytes($jsonFile)
                    Send-Bytes $resp 200 "application/json; charset=utf-8" $bytes $true
                } else {
                    $err = [System.Text.Encoding]::UTF8.GetBytes("{`"error`":`"missing $faction.json`"}")
                    Send-Bytes $resp 404 "application/json; charset=utf-8" $err $true
                }
                continue
            }

            if ($rawPath -eq "/rankings/fetch_rankings.php") {
                $rFile = Join-Path $Root "rankings\rankings_data.json"
                if (Test-Path $rFile) {
                    Send-Bytes $resp 200 "application/json; charset=utf-8" ([System.IO.File]::ReadAllBytes($rFile)) $true
                } else {
                    Send-Bytes $resp 404 "application/json; charset=utf-8" ([System.Text.Encoding]::UTF8.GetBytes("{}")) $true
                }
                continue
            }

            if ($rawPath -eq "/featured/fetch_loadouts.php") {
                $fFile = Join-Path $Root "featured\loadouts_data.json"
                if (Test-Path $fFile) {
                    Send-Bytes $resp 200 "application/json; charset=utf-8" ([System.IO.File]::ReadAllBytes($fFile)) $true
                } else {
                    Send-Bytes $resp 404 "application/json; charset=utf-8" ([System.Text.Encoding]::UTF8.GetBytes("[]")) $true
                }
                continue
            }

            if ($rawPath -eq "/stats/fetch_stats.php") {
                $action = $req.QueryString["action"]
                $faction = $req.QueryString["faction"]
                $sFile = $null
                switch ($action) {
                    "enemy_stats"      { $sFile = Join-Path $Root "stats\data\enemy_stats.json" }
                    "noise_data"       { $sFile = Join-Path $Root "stats\data\noise_data.json" }
                    "enemy_hearing"    { $sFile = Join-Path $Root "stats\data\enemy_hearing.json" }
                    "all_items"        { $sFile = Join-Path $Root "stats\data\all_items.json" }
                    "demolition_stats" { $sFile = Join-Path $Root "stats\data\demolition_stats.json" }
                    "armour_passives"  { $sFile = Join-Path $Root "stats\data\armour_passives.json" }
                    "field_stats"      {
                        if ([string]::IsNullOrWhiteSpace($faction)) { $faction = "bugs" }
                        $f = $faction.ToLowerInvariant()
                        if ($f -notin @("bugs","bots","squids")) { $f = "bugs" }
                        $sFile = Join-Path $Root "stats\data\field_stats_$f.json"
                    }
                }
                if ($sFile -and (Test-Path $sFile)) {
                    Send-Bytes $resp 200 "application/json; charset=utf-8" ([System.IO.File]::ReadAllBytes($sFile)) $true
                } else {
                    Send-Bytes $resp 200 "application/json; charset=utf-8" ([System.Text.Encoding]::UTF8.GetBytes("[]")) $true
                }
                continue
            }

            if ($rawPath -eq "/simulator/simulator_fetch.php") {
                $faction = $req.QueryString["faction"]
                if ([string]::IsNullOrWhiteSpace($faction)) {
                    $simFile = Join-Path $Root "simulator\data\default.json"
                } else {
                    $f = $faction.ToLowerInvariant()
                    if ($f -notin @("bugs","bots","squids")) { $f = "default" }
                    $simFile = Join-Path $Root "simulator\data\$f.json"
                }
                if (Test-Path $simFile) {
                    Send-Bytes $resp 200 "application/json; charset=utf-8" ([System.IO.File]::ReadAllBytes($simFile)) $true
                } else {
                    Send-Bytes $resp 404 "application/json; charset=utf-8" ([System.Text.Encoding]::UTF8.GetBytes("{}")) $true
                }
                continue
            }

            $rel = $rawPath.TrimStart('/') -replace '/', '\'
            if ($rel -match '\.\.') {
                $err = [System.Text.Encoding]::UTF8.GetBytes("Forbidden")
                Send-Bytes $resp 403 "text/plain" $err
                continue
            }

            $localFile = Join-Path $Root $rel
            $cacheFile = Join-Path $CacheDir $rel

            if (Test-Path $localFile -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($localFile)
                $ct = Get-ContentType $localFile
                $noCache = ($rel.EndsWith(".jsx") -or $rel.EndsWith(".html") -or $rel.EndsWith(".js"))
                Send-Bytes $resp 200 $ct $bytes $noCache
                continue
            }

            if (Test-Path $cacheFile -PathType Leaf) {
                $bytes = [System.IO.File]::ReadAllBytes($cacheFile)
                Send-Bytes $resp 200 (Get-ContentType $cacheFile) $bytes $false
                continue
            }

            # On-demand cache from remote for missing images/assets
            $ext = [System.IO.Path]::GetExtension($rel).ToLowerInvariant()
            if ($ext -in @(".png",".jpg",".jpeg",".webp",".gif",".svg",".ico",".woff",".woff2",".ttf")) {
                try {
                    $remoteUrl = "$RemoteBase$rawPath"
                    $cdir = Split-Path -Parent $cacheFile
                    if (-not (Test-Path $cdir)) { New-Item -ItemType Directory -Force -Path $cdir | Out-Null }
                    Invoke-WebRequest -Uri $remoteUrl -OutFile $cacheFile -UseBasicParsing -ErrorAction Stop
                    $bytes = [System.IO.File]::ReadAllBytes($cacheFile)
                    Send-Bytes $resp 200 (Get-ContentType $cacheFile) $bytes $false
                    continue
                } catch {
                    # Fall through to 404
                }
            }

            $notFound = [System.Text.Encoding]::UTF8.GetBytes("Not Found: $rawPath")
            Send-Bytes $resp 404 "text/plain" $notFound
        } catch {
            try {
                $errBytes = [System.Text.Encoding]::UTF8.GetBytes("Server Error")
                Send-Bytes $resp 500 "text/plain" $errBytes
            } catch {}
        }
    }
} finally {
    $listener.Stop()
}
