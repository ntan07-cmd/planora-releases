Unicode True
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
Name "${PRODUCT}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${PRODUCT}\${VERSION}-${ARCH}"
RequestExecutionLevel user
SetCompressor zlib
Icon "../assets/icon.ico"
!define MUI_ICON "../assets/icon.ico"
!define MUI_UNICON "../assets/icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${PRODUCT}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Mở ${PRODUCT}"
!define MUI_WELCOMEPAGE_TEXT "${PRODUCT} ${VERSION} · ${ARCH}$\r$\n$\r$\nHãy lưu công việc và thoát ${PRODUCT} trước khi nâng cấp. Dữ liệu cá nhân và trang chủ được lưu riêng trên máy."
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
 CreateShortcut "$SMPROGRAMS\${PRODUCT}.lnk" "$INSTDIR\${PRODUCT}.exe"
 CreateShortcut "$DESKTOP\${PRODUCT}.lnk" "$INSTDIR\${PRODUCT}.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}" "DisplayName" "${PRODUCT}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}" "DisplayVersion" "${VERSION}"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}" "DisplayIcon" "$INSTDIR\${PRODUCT}.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegStr HKCU "Software\Classes\${FILETYPE}" "" "Giao diện Planora"
 WriteRegStr HKCU "Software\Classes\${FILETYPE}\DefaultIcon" "" "$INSTDIR\${PRODUCT}.exe,0"
 WriteRegStr HKCU "Software\Classes\${FILETYPE}\shell\open\command" "" '"$INSTDIR\${PRODUCT}.exe" "%1"'
 WriteRegStr HKCU "Software\Classes\.planora" "" "${FILETYPE}"
 WriteRegStr HKCU "Software\Classes\.planora\OpenWithProgids" "${FILETYPE}" ""
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
Section "Uninstall"
 SetShellVarContext current
 ReadRegStr $0 HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}" "DisplayIcon"
 ${If} $0 == "$INSTDIR\${PRODUCT}.exe"
 Delete "$SMPROGRAMS\${PRODUCT}.lnk"
 Delete "$DESKTOP\${PRODUCT}.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}"
 DeleteRegKey HKCU "Software\Classes\${FILETYPE}"
 DeleteRegValue HKCU "Software\Classes\.planora\OpenWithProgids" "${FILETYPE}"
 ReadRegStr $1 HKCU "Software\Classes\.planora" ""
 ${If} $1 == "${FILETYPE}"
 DeleteRegValue HKCU "Software\Classes\.planora" ""
 ${EndIf}
 System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
 ${EndIf}
 RMDir /r "$LOCALAPPDATA\Programs\${PRODUCT}\${VERSION}-${ARCH}"
SectionEnd
