Unicode true
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APPNAME "Florytm"
!ifndef VERSION
  !define VERSION "1.0.2"
!endif
!ifndef VERNUM
  !define VERNUM "1.0.2.0"
!endif
!define PUBLISHER "Florytm"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Florytm"

Name "${APPNAME}"
OutFile "dist\Florytm-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Florytm"
InstallDirRegKey HKCU "Software\Florytm" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "Florytm ${VERSION}"

VIProductVersion "${VERNUM}"
VIAddVersionKey /LANG=1045 "ProductName" "Florytm"
VIAddVersionKey /LANG=1045 "FileDescription" "Instalator Florytm"
VIAddVersionKey /LANG=1045 "CompanyName" "Florytm"
VIAddVersionKey /LANG=1045 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1045 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1045 "LegalCopyright" "Florytm"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Florytm.exe"
!define MUI_FINISHPAGE_RUN_TEXT "$(RunText)"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
; Языки установщика: польский (по умолчанию), украинский, английский, русский — окно выбора при запуске.
!define MUI_LANGDLL_ALLLANGUAGES
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Russian"
LangString RunText ${LANG_POLISH} "Uruchom Florytm"
LangString RunText ${LANG_UKRAINIAN} "Запустити Florytm"
LangString RunText ${LANG_ENGLISH} "Run Florytm"
LangString RunText ${LANG_RUSSIAN} "Запустить Florytm"

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd

Section "Florytm" SecMain
  ; Закрыть запущенную копию перед обновлением
  nsExec::Exec 'taskkill /IM Florytm.exe /F'
  Sleep 1000 ; файлы закрытой программы освобождаются не сразу
  SetOutPath "$INSTDIR"
  File /r "dist\win-unpacked\*.*"
  File "build\icon.ico"

  CreateShortcut "$DESKTOP\Florytm.lnk" "$INSTDIR\Florytm.exe" "" "$INSTDIR\icon.ico" 0
  CreateShortcut "$SMPROGRAMS\Florytm.lnk" "$INSTDIR\Florytm.exe" "" "$INSTDIR\icon.ico" 0

  WriteRegStr HKCU "Software\Florytm" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayName" "Florytm"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTKEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "URLInfoAbout" "https://florytm.pl"
  WriteRegStr HKCU "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall Florytm.exe"'
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoRepair" 1
  WriteUninstaller "$INSTDIR\Uninstall Florytm.exe"
  ; Тихое обновление из программы: «Обновить сейчас» и ночью — запустить Florytm снова (--force-run).
  ; Программу просто закрыли — обновить и не открывать.
  ${If} ${Silent}
    ${GetParameters} $R0
    ClearErrors
    ${GetOptions} $R0 "--force-run" $R1
    ${IfNot} ${Errors}
      Exec '"$INSTDIR\Florytm.exe"'
    ${EndIf}
  ${EndIf}
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM Florytm.exe /F'
  Delete "$DESKTOP\Florytm.lnk"
  Delete "$SMPROGRAMS\Florytm.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTKEY}"
  DeleteRegKey HKCU "Software\Florytm"
SectionEnd
