#ifndef ReleaseRoot
  #error ReleaseRoot is required
#endif
#ifndef ReleaseVersion
  #define ReleaseVersion "1.6.1"
#endif
#ifndef InstallerOutput
  #error InstallerOutput is required
#endif

[Setup]
AppId={{79740D88-6949-4709-94D1-92E80CA72748}
AppName=墨词 WordMaster
AppVersion={#ReleaseVersion}
AppVerName=墨词 WordMaster {#ReleaseVersion}
AppPublisher=墨词 WordMaster
DefaultDirName={localappdata}\Programs\WordMaster
DefaultGroupName=墨词 WordMaster
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.19044
OutputDir={#InstallerOutput}
OutputBaseFilename=WordMaster-{#ReleaseVersion}-Windows-x64-Setup
Compression=lzma2/normal
SolidCompression=yes
WizardStyle=modern
SetupIconFile={#ReleaseRoot}\WordMaster.ico
UninstallDisplayIcon={app}\WordMaster.exe
VersionInfoVersion={#ReleaseVersion}.0
VersionInfoDescription=墨词 WordMaster 安装程序
CloseApplications=yes
RestartApplications=no
UninstallDisplayName=墨词 WordMaster
InfoBeforeFile={#ReleaseRoot}\INSTALL-NOTES.txt

[Languages]
Name: "chinesesimplified"; MessagesFile: "compiler:Languages\ChineseSimplified.isl"

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "快捷方式："

[Files]
Source: "{#ReleaseRoot}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#ReleaseRoot}\app\desktop-control.js"; Flags: dontcopy

[Icons]
Name: "{group}\墨词 WordMaster"; Filename: "{app}\WordMaster.exe"; WorkingDir: "{app}"
Name: "{group}\关闭墨词服务"; Filename: "{app}\WordMaster.exe"; Parameters: "--stop"; WorkingDir: "{app}"
Name: "{autodesktop}\墨词 WordMaster"; Filename: "{app}\WordMaster.exe"; WorkingDir: "{app}"; Tasks: desktopicon

[Run]
Filename: "{app}\WordMaster.exe"; Description: "打开墨词"; Flags: nowait postinstall skipifsilent

[Code]
function StopInstalledService(): Boolean;
var
  ResultCode: Integer;
begin
  Result := True;
  if not FileExists(ExpandConstant('{app}\runtime\node.exe')) then Exit;
  ExtractTemporaryFile('desktop-control.js');
  Result := Exec(ExpandConstant('{app}\runtime\node.exe'),
    '"' + ExpandConstant('{tmp}\desktop-control.js') + '" --stop "' + ExpandConstant('{app}') + '"',
    ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, ResultCode);
  if Result then Result := ResultCode = 0;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if not StopInstalledService() then
    Result := '墨词尚未完成保存。请稍后再试，安装程序没有覆盖学习记录。'
  else Result := '';
end;

function InitializeUninstall(): Boolean;
var
  ResultCode: Integer;
begin
  Result := True;
  if not FileExists(ExpandConstant('{app}\WordMaster.exe')) then Exit;
  Result := Exec(ExpandConstant('{app}\WordMaster.exe'), '--headless --stop',
    ExpandConstant('{app}'), SW_HIDE, ewWaitUntilTerminated, ResultCode);
  if Result then Result := ResultCode = 0;
  if not Result then MsgBox('墨词仍在保存，请稍后再卸载。学习记录将保留在安装目录的 data 文件夹。', mbInformation, MB_OK);
end;
