$ErrorActionPreference = "Continue"
Set-Location "C:\Users\Administrator\Documents\deepseek-harness\default-workspace\plague-site"

$cred = ("protocol=https`nhost=github.com`n`n" | git credential fill 2>$null) -split "`n"
$tok = ($cred | Where-Object { $_ -like "password=*" }) -replace "password=", ""
if (-not $tok) { Write-Output "NO TOKEN"; exit 1 }
$env:GH_TOKEN = $tok

$who = gh api user --jq .login 2>&1
Write-Output ("login: " + $who)

$exists = gh api repos/Ellis-ovo/plague-inc-web --jq .full_name 2>$null
if ($exists) {
  Write-Output ("repo exists: " + $exists)
} else {
  $r = gh api -X POST user/repos -f name=plague-inc-web -f private=false -f auto_init=false -f description="Plague Inc 3D globe web game" --jq .full_name 2>&1
  Write-Output ("create: " + $r)
}

git remote remove origin 2>$null | Out-Null
git remote add origin https://github.com/Ellis-ovo/plague-inc-web.git
git push -u origin main > build\push.log 2>&1
Write-Output ("push exit: " + $LASTEXITCODE)
Get-Content build\push.log -Tail 6 | ForEach-Object { Write-Output ("  " + $_) }

$p = gh api -X POST repos/Ellis-ovo/plague-inc-web/pages -f "source[branch]=main" -f "source[path]=/" --jq .html_url 2>&1
Write-Output ("pages: " + $p)
