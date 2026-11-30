param([string]$Version = '1.6.1', [switch]$SkipZip)
$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^[a-zA-Z0-9][a-zA-Z0-9.-]{0,60}$') { throw 'Invalid release folder version' }
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$releaseRoot = Join-Path $repoRoot 'output\releases'
$destination = Join-Path $releaseRoot ('WordMaster-' + $Version)
if (Test-Path -LiteralPath $destination) { throw "Release directory already exists: $destination" }
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) { throw 'Windows .NET Framework C# compiler is unavailable' }
if (-not (Test-Path -LiteralPath (Join-Path $repoRoot 'runtime\LICENSE'))) { throw 'Bundled Node license missing: runtime/LICENSE' }
foreach ($component in @('aria2c.exe','ffmpeg.exe','ffprobe.exe','aria2-COPYING','aria2-LICENSE.OpenSSL','components.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $repoRoot ('runtime\cinema\'+$component)))) { throw 'Cinema runtime incomplete. Run scripts/setup-cinema-runtime.ps1 before building a full Windows release.' }
}
$trainingRoot = Join-Path $repoRoot 'static\practice'
foreach ($required in @('index.html','practice-manifest.json')) {
    if (-not (Test-Path -LiteralPath (Join-Path $trainingRoot $required) -PathType Leaf)) {
        throw 'Build English training before packaging: runtime/node.exe scripts/build-english-training.js <training-source>'
    }
}
$trainingManifest = Get-Content -LiteralPath (Join-Path $trainingRoot 'practice-manifest.json') -Raw | ConvertFrom-Json
if ($trainingManifest.format -ne 'moci-english-training' -or $trainingManifest.personalDataIncluded -ne $false) { throw 'Invalid training build manifest' }
New-Item -ItemType Directory -Path $releaseRoot -Force | Out-Null
$staging = Join-Path $releaseRoot ('.build-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $staging | Out-Null
foreach ($folder in @('app','shared','static','node_modules','runtime')) {
    Copy-Item -LiteralPath (Join-Path $repoRoot $folder) -Destination (Join-Path $staging $folder) -Recurse
}
foreach ($file in @('package.json','package-lock.json')) { Copy-Item -LiteralPath (Join-Path $repoRoot $file) -Destination $staging }
# Source PNGs remain in the repository. Ship their display WebP instead,
# only when no runtime HTML/CSS/JS still refers to the PNG filename.
$runtimeText = (@(Get-ChildItem -LiteralPath (Join-Path $staging 'static'),(Join-Path $staging 'shared') -File -Recurse |
    Where-Object { $_.Extension -in @('.html','.css','.js') } | ForEach-Object { [IO.File]::ReadAllText($_.FullName) }) -join "`n")
$omittedSourceArt = @()
$stagingPrefix = [IO.Path]::GetFullPath($staging).TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
foreach ($png in @(Get-ChildItem -LiteralPath (Join-Path $staging 'static\adventure\assets') -Filter '*.png' -File)) {
    if ((Test-Path -LiteralPath ([IO.Path]::ChangeExtension($png.FullName, '.webp'))) -and -not $runtimeText.Contains($png.Name)) {
        if (-not $png.FullName.StartsWith($stagingPrefix, [StringComparison]::OrdinalIgnoreCase)) { throw 'Source artwork exclusion escaped staging' }
        $omittedSourceArt += $png.FullName.Substring($stagingPrefix.Length).Replace('\','/')
        Remove-Item -LiteralPath $png.FullName
    }
}
$launcher = Join-Path $staging 'WordMaster.exe'
$iconFile = Join-Path $staging 'WordMaster.ico'
& (Join-Path $PSScriptRoot 'build-windows-icon.ps1') -Destination $iconFile
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll /reference:System.Web.Extensions.dll "/win32icon:$iconFile" "/out:$launcher" (Join-Path $repoRoot 'windows\WordMasterLauncher.cs')
if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed; staging retained for diagnostics' }
$unexpected = Get-ChildItem -LiteralPath $staging -File -Recurse | Where-Object { $_.Extension -in @('.db','.sqlite','.sqlite3') -or $_.Name -match '\.db-(wal|shm)$' }
if ($unexpected) { throw 'Personal database detected in release payload' }
$notes = @'
墨词 WordMaster · Windows 1.6.0

解压完整目录后双击 WordMaster.exe。需要 Windows x64 和 .NET Framework 4.x，无需另外安装 Node 或联网安装依赖。
首次启动会在本目录 data/ 创建空白个人数据库。发行包不含任何人的学习数据。
重复打开会复用同一目录、同一数据库的服务；端口冲突时在 3456–3476 中选择空闲端口。
应用通过系统默认浏览器打开；关掉浏览器后本地服务仍运行，重新打开不会重复启动。
迁移到新目录会改变本地端口/浏览器存储位置；学习数据在数据库中，浏览器未提交的题目与断点不保证迁移。

本版已整合英语训练、离线听力和试卷图片。顶部「英语训练」可进入练习，正文查词后可收进「训练生词」词袋。
升级前请分别保存「学习数据」里的数据库备份，以及「英语训练 → 数据管理」里的学习记录 JSON。背词备份包含词库、学习记录与收藏，训练备份包含作答、错题和草稿。
更换浏览器或访问端口后，在英语训练的数据管理中导入原训练 JSON。恢复会替换同名训练记录，请先导出当前记录。
部分专四历史资料标记为待核验，存疑题型暂停作答及自动判分。词库逐条语言审校和历史试卷来源复核仍在持续进行。

本版包含每日抵达行路与拾笺手账、完整地图、正式 Boss 多词施法与六词/八词残页领域、配乐及章节结局。修复词库变化后正式战斗的续战问题；插画保持原尺寸并减小文件体积，避免预载重复 PNG。
已合并网页版全词库例句补齐：高考、四级、六级、考研、专四专八共 27666 个教学词条均有双语例句来源；新补内容包括待审候选，已审例句优先。保留复习均衡分配、每组最多 10 词的词义→拼写流程与未完成巩固续接。未清空任何已有学习记录。
高考学习预览词库收录 3111 个教学单元，替换默认中考词库；旧中考完整保留为只读历史。高考独立开始学习，不复制熟练度与计划。1054 条有选定义项审稿，其余 2057 条使用待审草稿；逐条语言审校作为长期目标。六级例句覆盖完整不代表所有义项和音标均完成独立人工审校。
不要删除原目录 data/。升级现有安装时保留 data/，不要覆盖学习数据库；关闭原服务后再更新程序文件。
已有内置词库会在成功备份后增量应用来源绑定修订及待审例句，只填完整空白句对；非空内容、手动修改和历史词库保持原样。备份放在个人数据库所在目录的 backups/ 中。
内容更新失败时仍可使用原有词库，并在首页重试；不会为修复更新而删除学习记录。
本包包含独立电影院、影片选集、双语台词与本地导入。内置的是片目信息与配套字幕，不包含影视视频；下载速度取决于片源与网络，本地已有影片可直接导入。
开始菜单提供「关闭墨词服务」，用于结束后台服务。安装版在升级与卸载前会关闭自己的服务，卸载保留 data/ 内的学习数据及影片。
本包为 Windows x64 版本，启动器和安装程序尚未代码签名。构建清单见 release-manifest.json，验收结果随交付说明提供。
'@
[IO.File]::WriteAllText((Join-Path $staging 'RELEASE-NOTES.txt'), $notes.Replace('Windows 1.6.0',('Windows '+$Version)), [Text.UTF8Encoding]::new($false))
$installNotes = @'
墨词 WordMaster 1.6.0

包含背词与复习、英语训练、电影院、卡片收藏和旅行与咒语。安装后从桌面或开始菜单打开，通过系统默认浏览器使用，无需另外安装运行环境。

学习记录与下载影片保存在安装目录的 data 文件夹；覆盖安装和卸载均保留这个文件夹。不要手动删除它。卸载后重新安装到原目录可继续使用原记录。

从旧的免安装版迁移：先在「学习数据」导出数据库备份，并在「英语训练 → 数据管理」导出训练记录，再在新版本中恢复。电影院已有文件可以本地导入，不必重新下载。

英语训练作答与观影断点还会使用当前浏览器的本地存储；更换浏览器或访问端口时需导入已导出的记录。本版没有账号与跨设备同步。
'@
[IO.File]::WriteAllText((Join-Path $staging 'INSTALL-NOTES.txt'), $installNotes.Replace('WordMaster 1.6.0',('WordMaster '+$Version)), [Text.UTF8Encoding]::new($false))
$notices = @'
Third-party runtime components

Node.js: runtime/LICENSE, https://nodejs.org/
Express and dependencies: individual LICENSE files under node_modules/.
aria2 1.37.0: runtime/cinema/aria2-COPYING and aria2-LICENSE.OpenSSL.
  Source: https://github.com/aria2/aria2/tree/release-1.37.0
FFmpeg: runtime/cinema/ffmpeg-LICENSE and ffmpeg-README.txt.
  Build and corresponding source information: https://www.gyan.dev/ffmpeg/builds/
  FFmpeg source revision: https://github.com/FFmpeg/FFmpeg/commit/946fcce07b

The media programs are separate executables invoked by this application.
All bundled component license files are retained in the installation.
'@
[IO.File]::WriteAllText((Join-Path $staging 'THIRD-PARTY-NOTICES.txt'), $notices, [Text.UTF8Encoding]::new($false))
$files = @(Get-ChildItem -LiteralPath $staging -File -Recurse | Sort-Object FullName | ForEach-Object {
    [ordered]@{ path=$_.FullName.Substring($staging.Length+1).Replace('\','/'); bytes=$_.Length; sha256=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
})
$manifest = [ordered]@{ format=1; version=$Version; candidate=($Version -match 'preview|rc|beta|alpha'); platform='windows-x64'; personal_data_included=$false; omitted_source_art=$omittedSourceArt; files=$files }
[IO.File]::WriteAllText((Join-Path $staging 'release-manifest.json'), ($manifest | ConvertTo-Json -Depth 6), [Text.UTF8Encoding]::new($false))
$releasePrefix = [IO.Path]::GetFullPath($releaseRoot).TrimEnd([IO.Path]::DirectorySeparatorChar) + [IO.Path]::DirectorySeparatorChar
$stagingAbs = [IO.Path]::GetFullPath($staging)
$destinationAbs = [IO.Path]::GetFullPath($destination)
if (-not $stagingAbs.StartsWith($releasePrefix, [StringComparison]::OrdinalIgnoreCase) -or -not $destinationAbs.StartsWith($releasePrefix, [StringComparison]::OrdinalIgnoreCase)) { throw 'Release move escaped the intended output directory' }
if (Test-Path -LiteralPath $destinationAbs) { throw 'Release destination appeared during build; staging retained' }
Move-Item -LiteralPath $stagingAbs -Destination $destinationAbs
if (-not $SkipZip) { Compress-Archive -LiteralPath $destination -DestinationPath ($destination + '.zip') -CompressionLevel Optimal }
Write-Output ([pscustomobject]$manifest | Select-Object version,platform,candidate,@{Name='fileCount';Expression={$_.files.Count}} | ConvertTo-Json)
Write-Output $destination
