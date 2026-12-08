$ErrorActionPreference = "Stop"
$clientId = "Iv1.b507a08c87ecfe98"   # GitHub CLI 官方 OAuth App（公开）
$scope = "repo"

Write-Output "== 正在向 GitHub 申请设备码 =="
$body = @{ client_id = $clientId; scope = $scope }
$dc = Invoke-RestMethod -Method Post -Uri "https://github.com/login/device/code" -Body $body `
  -Headers @{ Accept = "application/json" } -TimeoutSec 30

Write-Output "CODE=$($dc.user_code)"
Write-Output "URL=$($dc.verification_uri)"
Write-Output "== 请打开上面的 URL，输入 CODE，点 Authorize（5 分钟内）=="
try { Start-Process $dc.verification_uri } catch { }

$interval = [int]$dc.interval
if ($interval -lt 5) { $interval = 5 }
$deadline = (Get-Date).AddSeconds(300)
$token = $null
while ((Get-Date) -lt $deadline -and -not $token) {
  Start-Sleep -Seconds $interval
  $poll = @{ client_id = $clientId; device_code = $dc.device_code; grant_type = "urn:ietf:params:oauth:grant-type:device_code" }
  try {
    $r = Invoke-RestMethod -Method Post -Uri "https://github.com/login/oauth/access_token" -Body $poll `
      -Headers @{ Accept = "application/json" } -TimeoutSec 30
  } catch {
    Write-Output "poll-error: $($_.Exception.Message)"
    continue
  }
  if ($r.access_token) { $token = $r.access_token; break }
  switch ($r.error) {
    "authorization_pending" { }
    "slow_down" { $interval += 5 }
    "expired_token" { Write-Output "EXPIRED"; break }
    "access_denied" { Write-Output "DENIED"; break }
    default { Write-Output "err=$($r.error)" }
  }
}

if (-not $token) { Write-Output "FAILED: no token (timeout / denied)"; exit 1 }
Write-Output "TOKEN_OK len=$($token.Length)"

$token | gh auth login --with-token 2>&1 | Out-String | Write-Output
$owner = (gh api user --jq .login 2>&1 | Out-String).Trim()
Write-Output "OWNER=$owner"
$scopes = (gh api -i user 2>$null | Select-String "x-oauth-scopes" | Out-String).Trim()
Write-Output "SCOPES=$scopes"

Set-Location "C:\Users\Administrator\Documents\deepseek-harness\default-workspace\plague-site"
gh repo create plague-inc-web --public --source . --remote origin --push 2>&1 | Out-String | Write-Output
$pages = gh api -X POST "repos/$owner/plague-inc-web/pages" -f "source[branch]=main" -f "source[path]=/" 2>&1 | Out-String
Write-Output "PAGES=$pages"
Write-Output "SITE=https://$owner.github.io/plague-inc-web/"
