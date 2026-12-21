param(
  [ValidateRange(1, 10)][int]$Runs = 3,
  [string[]]$Routes
)

$ErrorActionPreference = "Stop"
Push-Location (Join-Path $PSScriptRoot "..")
$servers = @()
try {
  $root = ".next-profiles/audit"
  $output = "$root/reports-$(Get-Date -Format yyyyMMdd-HHmmss)"
  $ports = @{before = 4781; after = 4782}
  if (!$Routes) {
    $pages = (Resolve-Path "$root/before/server/app").Path
    $Routes = @("/", "/dashboard") + @(Get-ChildItem $pages -Recurse -Filter "*.html" |
      ForEach-Object { $_.FullName.Substring($pages.Length).Replace("\", "/") -replace "\.html$", "" } |
      Where-Object { $_ -notmatch "^/(_|index$|dashboard$)|\[tool\]" } |
      ForEach-Object { $_.Replace("[projectId]", "audit-example") })
  }
  New-Item -ItemType Directory -Path $output | Out-Null
  # Install the CLI outside the application and use the same version for every run.
  $tools = "$root/lh-tools"
  if (!(Test-Path "$tools/node_modules/.bin/lighthouse.cmd")) {
    New-Item -ItemType Directory -Force -Path $tools | Out-Null
    npm.cmd install --prefix $tools --no-save --no-package-lock --no-audit --no-fund lighthouse@13.9.1
    if ($LASTEXITCODE) { throw "Lighthouse installation failed" }
  }
  foreach ($phase in "before", "after") {
    $port = $ports[$phase]
    $build = if ($phase -eq "after") { "$root/optimized" } else { "$root/before" }
    if (!(Test-Path "$build/BUILD_ID")) { throw "Missing snapshot $build" }
    $server = Start-Process node -ArgumentList "scripts/serve-audit-build.mjs", $build, $port -PassThru -WindowStyle Hidden
    $servers += $server
    for ($i = 0; $i -lt 60; $i++) {
      if ($server.HasExited) { throw "Cannot serve $phase on $port" }
      try {
        $html = (Invoke-WebRequest "http://127.0.0.1:$port/" -UseBasicParsing -TimeoutSec 3).Content
        if ($html.Contains((Get-Content "$build/BUILD_ID" -Raw).Trim())) { break }
      } catch {}
      Start-Sleep -Milliseconds 500
    }
    if ($i -eq 60) { throw "Could not verify $phase build ID" }
  }

  foreach ($route in $Routes) {
    $slug = if ($route -eq "/") { "home" } else { $route.Trim("/") -replace "[^a-zA-Z0-9-]", "-" }
    foreach ($device in "mobile", "desktop") {
      for ($run = 1; $run -le $Runs; $run++) {
        $order = if ($run % 2) { "before", "after" } else { "after", "before" }
        foreach ($phase in $order) {
          $url = "http://127.0.0.1:$($ports[$phase])$route"
          $file = "$output/$slug-$device-$phase-$run.json"
          $flags = @("--only-categories=performance", "--chrome-flags=--headless", "--output=json", "--output-path=$file", "--quiet")
          if ($device -eq "desktop") { $flags += "--preset=desktop" }
          Write-Host "$device $phase $route ($run/$Runs)"
          & "$tools/node_modules/.bin/lighthouse.cmd" $url @flags
          if ($LASTEXITCODE) { Write-Warning "Lighthouse failed for $url"; continue }
          $report = Get-Content $file -Raw -Encoding UTF8 | ConvertFrom-Json
          if ($report.runtimeError -or $null -eq $report.categories.performance.score -or $report.finalDisplayedUrl -ne $url) {
            Write-Warning "Excluded $file due to a failed navigation or redirect"
            continue
          }
          $a = $report.audits
          [pscustomobject]@{
            Route=$route; Device=$device; Build=$phase; Run=$run
            Score=[math]::Round(100 * $report.categories.performance.score)
            LCPms=$a.'largest-contentful-paint'.numericValue
            CLS=$a.'cumulative-layout-shift'.numericValue
            TBTms=$a.'total-blocking-time'.numericValue
            FCPms=$a.'first-contentful-paint'.numericValue
            SpeedIndexMs=$a.'speed-index'.numericValue
          } | Export-Csv "$output/runs.csv" -NoTypeInformation -Append
        }
      }
    }
  }
  if (!(Test-Path "$output/runs.csv")) { throw "No valid measurements" }
  Import-Csv "$output/runs.csv" | Group-Object Route,Device,Build | ForEach-Object {
    $rows = $_.Group
    $summary = [ordered]@{
      Route=$rows[0].Route; Device=$rows[0].Device; Build=$rows[0].Build
      ValidRuns=$rows.Count
      AllRuns95Plus=($rows.Count -eq $Runs -and !($rows | Where-Object { [double]$_.Score -lt 95 }))
    }
    foreach ($metric in "Score","LCPms","CLS","TBTms","FCPms","SpeedIndexMs") {
      $values = @($rows | ForEach-Object { [double]$_.$metric } | Sort-Object)
      $mid = ($values.Count - 1) / 2
      $summary[$metric] = ($values[[math]::Floor($mid)] + $values[[math]::Ceiling($mid)]) / 2
    }
    [pscustomobject]$summary
  } | Export-Csv "$output/medians.csv" -NoTypeInformation
  Write-Host "Reports and comparison saved in $output"
} finally {
  foreach ($server in $servers) { if (!$server.HasExited) { $server.Kill() } }
  Pop-Location
}
