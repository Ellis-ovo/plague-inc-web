# 一键发布到 GitHub Pages（需要先 gh auth login）
$ErrorActionPreference = "Stop"
$repo = if ($args[0]) { $args[0] } else { "plague-inc-web" }

$status = gh auth status 2>&1 | Out-String
if ($status -match "not logged into any GitHub hosts") {
  Write-Host "还没登录 GitHub。请先运行： gh auth login" -ForegroundColor Yellow
  Write-Host "（选 GitHub.com → HTTPS → Login with a web browser，按提示在浏览器里输入一次性代码）"
  exit 1
}

$owner = (gh api user --jq .login).Trim()
Write-Host "账号：$owner  仓库：$repo"

$exists = gh repo view "$owner/$repo" --json name 2>$null
if (-not $exists) {
  gh repo create $repo --public --source . --remote origin --push --description "瘟疫公司 · 卫星地球版：3D 地球 + 164 国 + 事件/成就/存档"
} else {
  git remote remove origin 2>$null
  git remote add origin "https://github.com/$owner/$repo.git"
  git push -u origin main
}

try { gh api -X POST "repos/$owner/$repo/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null } catch { }
Start-Sleep -Seconds 3
$url = "https://$owner.github.io/$repo/"
Write-Host "Pages 地址：$url" -ForegroundColor Green
Write-Host "首次部署约 1 分钟生效（Actions/Pages 构建中）。"
