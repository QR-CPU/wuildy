param([string]$Version='1.6.1', [string]$Compiler, [switch]$UseExistingRelease)
$ErrorActionPreference='Stop'
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Installer version must be major.minor.patch' }
$repoRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$release=Join-Path $repoRoot ('output\releases\WordMaster-'+$Version)
$output=Join-Path $repoRoot 'output\releases\installers'
if (-not $UseExistingRelease) { & (Join-Path $PSScriptRoot 'build-windows.ps1') -Version $Version -SkipZip }
$manifest=Get-Content -LiteralPath (Join-Path $release 'release-manifest.json') -Raw | ConvertFrom-Json
if ($manifest.version -ne $Version -or $manifest.personal_data_included -ne $false) { throw 'Invalid installation payload' }
foreach ($file in $manifest.files) {
 $target=[IO.Path]::GetFullPath((Join-Path $release $file.path))
 if (-not $target.StartsWith($release+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Manifest path escaped release' }
 if ((Get-Item -LiteralPath $target).Length -ne $file.bytes -or (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant() -ne $file.sha256) { throw ('Payload changed: '+$file.path) }
}
if (-not $Compiler) { $Compiler=Join-Path $repoRoot 'output\installer-tools\InnoSetup7\ISCC.exe' }
if (-not (Test-Path -LiteralPath $Compiler)) { throw 'Pass -Compiler with the installed Inno Setup ISCC.exe path' }
New-Item -ItemType Directory -Path $output -Force | Out-Null
& $Compiler ('/DReleaseRoot='+$release) ('/DReleaseVersion='+$Version) ('/DInstallerOutput='+$output) (Join-Path $repoRoot 'windows\WordMaster.iss')
if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed' }
$installer=Join-Path $output ('WordMaster-'+$Version+'-Windows-x64-Setup.exe')
$hash=(Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText(($installer+'.sha256'),($hash+'  '+[IO.Path]::GetFileName($installer)+"`n"),[Text.UTF8Encoding]::new($false))
Write-Output ([ordered]@{installer=$installer;bytes=(Get-Item -LiteralPath $installer).Length;sha256=$hash}|ConvertTo-Json)
