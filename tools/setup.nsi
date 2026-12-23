Unicode True
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "Planora"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Planora\${VERSION}-${ARCH}"
RequestExecutionLevel user
SetCompressor zlib
Icon "../assets/icon.ico"
!define MUI_ICON "../assets/icon.ico"
!define MUI_UNICON "../assets/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Planora.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở Planora"
!define MUI_WELCOMEPAGE_TEXT "Planora ${VERSION} · ${ARCH}$\r$\n$\r$\nHãy lưu công việc và thoát Planora trước khi nâng cấp. Dữ liệu cá nhân và trang chủ được lưu riêng trên máy."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Vietnamese"
Function .onInit
 ${IfNot} ${AtLeastWin10}
   MessageBox MB_OK "Yêu cầu Windows 10 hoặc mới hơn."
   Abort
 ${EndIf}
 !if "${ARCH}" == "arm64"
 ${IfNot} ${IsNativeARM64}
   MessageBox MB_OK "Hãy tải bản x64 cho máy dùng chip Intel hoặc AMD."
   Abort
 ${EndIf}
 !else
 ${IfNot} ${IsNativeAMD64}
   MessageBox MB_OK "Bản này dành cho Intel hoặc AMD 64 bit. Nếu dùng Windows ARM, hãy tải bản ARM64."
   Abort
 ${EndIf}
 !endif
FunctionEnd
Section
 SetShellVarContext current
 SetOutPath "$INSTDIR"
 File /r "${SRC}\*.*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateShortcut "$SMPROGRAMS\Planora.lnk" "$INSTDIR\Planora.exe"
 CreateShortcut "$DESKTOP\Planora.lnk" "$INSTDIR\Planora.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora" "DisplayName" "Planora"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora" "DisplayIcon" "$INSTDIR\Planora.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora" "DisplayIcon"
 ${If} $0 == "$INSTDIR\Planora.exe"
 Delete "$SMPROGRAMS\Planora.lnk"
 Delete "$DESKTOP\Planora.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Planora"
 ${EndIf}
 RMDir /r "$LOCALAPPDATA\Programs\Planora\${VERSION}-${ARCH}"
SectionEnd
