$ErrorActionPreference = 'Stop'
Write-Host 'Video Lens - one-time native host registration'
Write-Host 'Open chrome://extensions/ (Developer mode), copy the existing Video Lens extension ID.'
$id = (Read-Host 'Paste the 32-character extension ID').Trim()
if ($id -cnotmatch '^[a-p]{32}$') { throw 'Invalid Chrome extension ID.' }
$origin = "chrome-extension://$id/"
$homeDir = Join-Path $env:LOCALAPPDATA 'VideoLens'
$nativeDir = Join-Path $homeDir 'native-host'
New-Item -ItemType Directory -Force -Path $nativeDir | Out-Null
$exe = Join-Path $nativeDir 'VideoLensNativeHost.exe'
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (-not (Test-Path $csc)) { throw '.NET Framework C# compiler missing. Windows .NET Framework 4.x is required.' }
& $csc /nologo /target:exe /optimize+ "/out:$exe" (Join-Path $PSScriptRoot 'NativeHost.cs')
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $exe)) { throw 'Native host compilation failed.' }
Copy-Item (Join-Path $PSScriptRoot 'server.py') (Join-Path $nativeDir 'server.py') -Force
[IO.File]::WriteAllText((Join-Path $nativeDir 'allowed-origin.txt'), $origin, (New-Object Text.UTF8Encoding($false)))
$manifestPath = Join-Path $nativeDir 'host.json'
$manifest = @{name='com.videolens.asr';description='Video Lens local ASR';path=$exe;type='stdio';allowed_origins=@($origin)} | ConvertTo-Json -Depth 4
[IO.File]::WriteAllText($manifestPath, $manifest, (New-Object Text.UTF8Encoding($false)))
$key = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.videolens.asr'
New-Item -Path $key -Force | Out-Null
Set-Item -Path $key -Value $manifestPath
Write-Host 'Registration successful. Reopen the Video Lens side panel and start transcription.' -ForegroundColor Green
Write-Host "Local logs: $nativeDir\asr.log"
