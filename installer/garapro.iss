; Bộ cài GaraPro. Tạo bằng lệnh npm run bo-cai trên Windows có Inno Setup 6.
; Phần mềm nằm ở Program Files, dữ liệu nằm ở thư mục riêng. Cập nhật và gỡ cài đặt không đụng tới dữ liệu.
#ifndef PhienBan
  #define PhienBan "0.0.0"
#endif
#define Ten "GaraPro"
#define Cong "8088"
; Cổng HTTPS để điện thoại dùng camera ngay trong trang. Phải khớp với cổng để sẵn trong apps/server/src/cauHinh.ts.
#define CongHttps "8443"

[Setup]
AppId=GaraPro
AppName={#Ten}
AppVersion={#PhienBan}
AppVerName={#Ten} {#PhienBan}
AppPublisher=Gara Cường Đạt
VersionInfoVersion={#PhienBan}
DefaultDirName={autopf}\{#Ten}
DisableDirPage=yes
DisableProgramGroupPage=yes
DefaultGroupName={#Ten}
PrivilegesRequired=admin
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=ra
OutputBaseFilename=GaraPro-Setup
SetupIconFile=garapro.ico
UninstallDisplayIcon={app}\garapro.ico
UninstallDisplayName={#Ten}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
; Bộ cài tự tắt máy chủ trước khi chép file, không cần Windows hỏi đóng chương trình nào.
CloseApplications=no
RestartApplications=no
SetupLogging=yes

[Languages]
Name: "vi"; MessagesFile: "compiler:Default.isl"

[LangOptions]
LanguageName=Tiếng Việt
LanguageID=$042A

[Messages]
SetupAppTitle=Cài đặt
SetupWindowTitle=Cài đặt %1
UninstallAppTitle=Gỡ cài đặt
UninstallAppFullTitle=Gỡ cài đặt %1
ConfirmTitle=Xác nhận
ErrorTitle=Lỗi
InformationTitle=Thông báo
ButtonBack=< &Quay lại
ButtonNext=&Tiếp >
ButtonInstall=&Cài đặt
ButtonOK=Đồng ý
ButtonCancel=Hủy
ButtonYes=&Có
ButtonNo=&Không
ButtonFinish=&Xong
ButtonBrowse=&Chọn...
ButtonWizardBrowse=C&họn...
ButtonNewFolder=&Tạo thư mục mới
ExitSetupTitle=Dừng cài đặt
ExitSetupMessage=Chưa cài xong. Dừng bây giờ thì phần mềm chưa dùng được.%n%nMở lại bộ cài lúc khác để cài tiếp.%n%nDừng cài đặt?
WelcomeLabel1=Cài đặt [name]
WelcomeLabel2=Bộ cài sẽ cài [name/ver] lên máy này. Đây là máy chính, nơi giữ dữ liệu của gara.
ClickNext=Bấm Tiếp để làm tiếp, hoặc Hủy để dừng.
WizardReady=Sẵn sàng cài đặt
ReadyLabel1=Đã đủ thông tin để cài [name].
ReadyLabel2a=Bấm Cài đặt để bắt đầu, hoặc Quay lại để xem lại.
ReadyLabel2b=Bấm Cài đặt để bắt đầu.
WizardPreparing=Đang chuẩn bị
PreparingDesc=Đang chuẩn bị cài [name].
CannotContinue=Chưa cài tiếp được. Bấm Hủy để đóng.
WizardInstalling=Đang cài đặt
InstallingLabel=Đang cài [name], chờ một chút.
FinishedHeadingLabel=Đã cài xong [name]
FinishedLabelNoIcons=Phần mềm tự chạy mỗi khi bật máy.
FinishedLabel=Phần mềm tự chạy mỗi khi bật máy. Bấm biểu tượng GaraPro trên màn hình để mở.
ClickFinish=Bấm Xong để đóng.
StatusExtractFiles=Đang chép file...
StatusCreateIcons=Đang tạo biểu tượng...
StatusRunProgram=Đang hoàn tất...
StatusUninstalling=Đang gỡ %1...
StatusRollback=Đang trả lại như trước...
RunEntryExec=Mở %1
BrowseDialogTitle=Chọn thư mục
BrowseDialogLabel=Chọn một thư mục rồi bấm Đồng ý.
InvalidPath=Nhập đủ đường dẫn có tên ổ đĩa, ví dụ:%n%nD:\GaraPro
InvalidDrive=Không thấy ổ đĩa này. Chọn ổ khác.
AdminPrivilegesRequired=Đăng nhập bằng tài khoản quản trị của Windows để cài phần mềm.
WindowsVersionNotSupported=Phần mềm cần Windows 10 trở lên.
OnlyOnTheseArchitectures=Phần mềm cần Windows 64 bit.
SetupAborted=Chưa cài xong.%n%nSửa lỗi rồi mở lại bộ cài.
ConfirmUninstall=Gỡ %1 khỏi máy này? Dữ liệu và bản sao lưu vẫn giữ nguyên.
UninstallStatusLabel=Đang gỡ %1, chờ một chút.
WizardUninstalling=Đang gỡ
UninstalledAll=Đã gỡ %1. Dữ liệu và bản sao lưu vẫn còn nguyên, cài lại là dùng tiếp.

[InstallDelete]
; Bỏ mã của bản cũ trước khi chép bản mới, để không lẫn hai bản. Dữ liệu không nằm ở đây.
Type: filesandordirs; Name: "{app}\apps"
Type: filesandordirs; Name: "{app}\packages"
Type: filesandordirs; Name: "{app}\node_modules"

[Files]
Source: "ra\goi\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autodesktop}\{#Ten}"; Filename: "http://localhost:{#Cong}"; IconFilename: "{app}\garapro.ico"
Name: "{group}\{#Ten}"; Filename: "http://localhost:{#Cong}"; IconFilename: "{app}\garapro.ico"

[Run]
Filename: "http://localhost:{#Cong}"; Description: "Mở GaraPro"; Flags: shellexec postinstall skipifsilent nowait

[UninstallDelete]
Type: files; Name: "{app}\tu-chay.xml"

[Code]
var
  TrangDuLieu: TInputDirWizardPage;
  DaTat, DaXong: Boolean;

function GetDriveType(O: String): Cardinal;
external 'GetDriveTypeW@kernel32.dll stdcall';

function TepCauHinh: String;
begin
  Result := ExpandConstant('{commonappdata}\{#Ten}\cau-hinh.json');
end;

function Chay(Lenh, Tham: String): Integer;
begin
  Log(Lenh + ' ' + Tham);
  if not Exec(ExpandConstant('{sys}\') + Lenh, Tham, '', SW_HIDE, ewWaitUntilTerminated, Result) then
    Result := -1;
  Log('Ma tra ve: ' + IntToStr(Result));
end;

{ Ổ D cố định thì để dữ liệu ở đó, khác ổ với Windows. Không có thì để ở ổ Windows. }
function NoiMacDinh: String;
begin
  Result := ExpandConstant('{param:THUMUC|}');
  if Result <> '' then Exit;
  if GetDriveType('D:\') = 3 then
    Result := 'D:\{#Ten}'
  else
    Result := ExpandConstant('{sd}\{#Ten}');
end;

function InitializeSetup: Boolean;
var
  Cu: String;
  SoCu, SoMoi: Int64;
begin
  Result := True;
  if RegQueryStringValue(HKLM, 'Software\Microsoft\Windows\CurrentVersion\Uninstall\GaraPro_is1', 'DisplayVersion', Cu) then
    if StrToVersion(Cu, SoCu) and StrToVersion('{#PhienBan}', SoMoi) and (ComparePackedVersion(SoCu, SoMoi) > 0) then
    begin
      SuppressibleMsgBox('Máy này đang có bản ' + Cu + ', mới hơn bản {#PhienBan} trong bộ cài. Bản cũ có thể không đọc được dữ liệu của bản mới, nên không cài.', mbError, MB_OK, IDOK);
      Result := False;
    end;
end;

procedure InitializeWizard;
begin
  TrangDuLieu := CreateInputDirPage(wpWelcome, 'Nơi giữ dữ liệu', 'Dữ liệu của gara nằm ở thư mục nào?',
    'Nên chọn ổ khác ổ Windows, để cài lại Windows vẫn còn dữ liệu. Không chọn USB.', False, '{#Ten}');
  TrangDuLieu.Add('');
  TrangDuLieu.Values[0] := NoiMacDinh;
end;

{ Đã cài một lần thì giữ nơi cũ, không hỏi lại. }
function ShouldSkipPage(Trang: Integer): Boolean;
begin
  Result := (Trang = TrangDuLieu.ID) and FileExists(TepCauHinh);
end;

function NextButtonClick(Trang: Integer): Boolean;
var
  O: String;
begin
  Result := True;
  if Trang <> TrangDuLieu.ID then Exit;
  O := AddBackslash(ExtractFileDrive(TrangDuLieu.Values[0]));
  if GetDriveType(O) <> 3 then
  begin
    SuppressibleMsgBox('Chọn thư mục trên ổ cứng của máy này, ví dụ D:\{#Ten}. USB dùng để sao lưu, chọn sau trong phần mềm.', mbError, MB_OK, IDOK);
    Result := False;
  end;
end;

{ Đang chạy thì không ghi đè được node.exe, nên mở thử để ghi là biết đã tắt hẳn chưa. }
function DaTatHan: Boolean;
var
  F: TFileStream;
  I: Integer;
begin
  Result := not FileExists(ExpandConstant('{app}\node.exe'));
  for I := 1 to 40 do
  begin
    if Result then Exit;
    try
      { $12: mở để đọc và ghi, không cho ai mở cùng. }
      F := TFileStream.Create(ExpandConstant('{app}\node.exe'), $12);
      F.Free;
      Result := True;
    except
      Sleep(500);
    end;
  end;
end;

function PrepareToInstall(var CanKhoiDongLai: Boolean): String;
begin
  Result := '';
  if not FileExists(ExpandConstant('{app}\node.exe')) then Exit;
  { Tắt lịch trước, không thì một phút sau Windows lại bật lên giữa lúc đang chép file. }
  Chay('schtasks.exe', '/Change /TN {#Ten} /DISABLE');
  Chay('schtasks.exe', '/End /TN {#Ten}');
  DaTat := True;
  if not DaTatHan then
    Result := 'Chưa tắt được GaraPro đang chạy. Khởi động lại máy rồi mở lại bộ cài.';
end;

function GiaTriJson(S: String): String;
begin
  Result := S;
  StringChangeEx(Result, '\', '\\', True);
end;

procedure TaoThuMucVaCauHinh;
var
  Goc, ThuMucCh: String;
  Dong: TArrayOfString;
begin
  ThuMucCh := ExtractFileDir(TepCauHinh);
  ForceDirectories(ThuMucCh);
  { S-1-5-32-544 là quản trị, S-1-5-18 là hệ thống, S-1-5-19 là tài khoản chạy phần mềm, S-1-5-32-545 là người dùng thường. }
  Chay('icacls.exe', '"' + ThuMucCh + '" /inheritance:r /grant:r *S-1-5-32-544:(OI)(CI)F *S-1-5-18:(OI)(CI)F *S-1-5-19:(OI)(CI)M *S-1-5-32-545:(OI)(CI)RX');
  if FileExists(TepCauHinh) then Exit;
  Goc := RemoveBackslashUnlessRoot(TrangDuLieu.Values[0]);
  ForceDirectories(AddBackslash(Goc) + 'DuLieu');
  ForceDirectories(AddBackslash(Goc) + 'SaoLuu');
  { Khóa mở dữ liệu nằm trong thư mục này, nên người dùng Windows khác không được đọc. }
  Chay('icacls.exe', '"' + AddBackslash(Goc) + 'DuLieu" /inheritance:r /grant:r *S-1-5-32-544:(OI)(CI)F *S-1-5-18:(OI)(CI)F *S-1-5-19:(OI)(CI)M');
  Chay('icacls.exe', '"' + AddBackslash(Goc) + 'SaoLuu" /grant *S-1-5-19:(OI)(CI)M');
  SetArrayLength(Dong, 6);
  Dong[0] := '{';
  Dong[1] := '  "duLieu": "' + GiaTriJson(AddBackslash(Goc) + 'DuLieu') + '",';
  Dong[2] := '  "saoLuu": "' + GiaTriJson(AddBackslash(Goc) + 'SaoLuu') + '",';
  Dong[3] := '  "cong": {#Cong},';
  Dong[4] := '  "diaChi": "0.0.0.0"';
  Dong[5] := '}';
  SaveStringsToUTF8FileWithoutBOM(TepCauHinh, Dong, False);
end;

{ Chạy lúc bật máy, và mỗi phút kiểm tra một lần: đang chạy thì thôi, lỡ tắt thì bật lại. }
procedure TaoTuChay;
var
  Tep, Nd: String;
begin
  Tep := ExpandConstant('{app}\tu-chay.xml');
  Nd :=
    '<?xml version="1.0"?>' + #13#10 +
    '<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">' + #13#10 +
    '  <RegistrationInfo><Description>May chu GaraPro. Xoa muc nay thi phan mem khong tu chay nua.</Description></RegistrationInfo>' + #13#10 +
    '  <Triggers>' + #13#10 +
    '    <BootTrigger><Enabled>true</Enabled></BootTrigger>' + #13#10 +
    '    <TimeTrigger><Repetition><Interval>PT1M</Interval><StopAtDurationEnd>false</StopAtDurationEnd></Repetition><StartBoundary>2026-01-01T00:00:00</StartBoundary><Enabled>true</Enabled></TimeTrigger>' + #13#10 +
    '  </Triggers>' + #13#10 +
    '  <Principals><Principal id="Author"><UserId>S-1-5-19</UserId><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>' + #13#10 +
    '  <Settings>' + #13#10 +
    '    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>' + #13#10 +
    '    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>' + #13#10 +
    '    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>' + #13#10 +
    '    <AllowHardTerminate>true</AllowHardTerminate>' + #13#10 +
    '    <StartWhenAvailable>true</StartWhenAvailable>' + #13#10 +
    '    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>' + #13#10 +
    '    <IdleSettings><StopOnIdleEnd>false</StopOnIdleEnd><RestartOnIdle>false</RestartOnIdle></IdleSettings>' + #13#10 +
    '    <AllowStartOnDemand>true</AllowStartOnDemand>' + #13#10 +
    '    <Enabled>true</Enabled>' + #13#10 +
    '    <Hidden>false</Hidden>' + #13#10 +
    '    <RunOnlyIfIdle>false</RunOnlyIfIdle>' + #13#10 +
    '    <WakeToRun>false</WakeToRun>' + #13#10 +
    '    <ExecutionTimeLimit>PT0S</ExecutionTimeLimit>' + #13#10 +
    '    <Priority>4</Priority>' + #13#10 +
    '  </Settings>' + #13#10 +
    '  <Actions Context="Author"><Exec>' + #13#10 +
    '    <Command>"' + ExpandConstant('{app}\node.exe') + '"</Command>' + #13#10 +
    '    <Arguments>"' + ExpandConstant('{app}\garapro.mjs') + '"</Arguments>' + #13#10 +
    '    <WorkingDirectory>' + ExpandConstant('{app}') + '</WorkingDirectory>' + #13#10 +
    '  </Exec></Actions>' + #13#10 +
    '</Task>';
  SaveStringToFile(Tep, Nd, False);
  if Chay('schtasks.exe', '/Create /F /TN {#Ten} /XML "' + Tep + '"') <> 0 then
    SuppressibleMsgBox('Chưa đặt được lịch tự chạy cho GaraPro. Khởi động lại máy rồi mở lại bộ cài.', mbError, MB_OK, IDOK);
  Chay('schtasks.exe', '/Run /TN {#Ten}');
end;

{ Chỉ cho máy và điện thoại trong cùng mạng của gara vào, và chỉ khi Windows đang để mạng là Riêng tư. }
procedure MoTuongLua;
begin
  Chay('netsh.exe', 'advfirewall firewall delete rule name="{#Ten}"');
  Chay('netsh.exe', 'advfirewall firewall add rule name="{#Ten}" dir=in action=allow protocol=TCP localport={#Cong},{#CongHttps} remoteip=localsubnet profile=private,domain');
end;

function DaLenMang(SoGiay: Integer): Boolean;
var
  H: Variant;
  I: Integer;
begin
  Result := False;
  for I := 1 to SoGiay do
  begin
    try
      H := CreateOleObject('WinHttp.WinHttpRequest.5.1');
      H.Open('GET', 'http://127.0.0.1:{#Cong}/api/he-thong', False);
      H.Send('');
      Result := H.Status = 200;
    except
      Result := False;
    end;
    if Result then Exit;
    Sleep(1000);
  end;
end;

procedure CurStepChanged(Buoc: TSetupStep);
begin
  if Buoc <> ssPostInstall then Exit;
  TaoThuMucVaCauHinh;
  MoTuongLua;
  TaoTuChay;
  DaXong := True;
  if not DaLenMang(60) then
    SuppressibleMsgBox('Đã chép xong nhưng GaraPro chưa chạy được. Khởi động lại máy rồi mở lại. Vẫn không được thì gửi hai file sau cho người cài:' + #13#10 + #13#10 +
      ExpandConstant('{commonappdata}\{#Ten}\loi-khoi-dong.txt') + #13#10 + 'nhat-ky-may-chu.txt trong thư mục dữ liệu', mbError, MB_OK, IDOK);
end;

{ Dừng giữa chừng lúc cập nhật thì bật lại bản đang có. }
procedure DeinitializeSetup;
begin
  if DaTat and not DaXong then
  begin
    Chay('schtasks.exe', '/Change /TN {#Ten} /ENABLE');
    Chay('schtasks.exe', '/Run /TN {#Ten}');
  end;
end;

procedure CurUninstallStepChanged(Buoc: TUninstallStep);
begin
  if Buoc <> usUninstall then Exit;
  Chay('schtasks.exe', '/Change /TN {#Ten} /DISABLE');
  Chay('schtasks.exe', '/End /TN {#Ten}');
  Chay('schtasks.exe', '/Delete /F /TN {#Ten}');
  Chay('netsh.exe', 'advfirewall firewall delete rule name="{#Ten}"');
  DaTatHan;
end;
