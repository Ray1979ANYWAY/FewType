; FewType NSIS 安装/卸载钩子（perMachine UAC 提权模式，支持装在 Program Files）
; 安装前：
;   1. 结束可能残留的后端 sidecar，避免覆盖安装/更新时 fewtype-backend.exe 被占用
;   2. 若由旧版 currentUser 首次切到 perMachine 且通过程序内静默更新（$UpdateMode = 1）运行：
;      HKLM 尚未记录路径，此时读取旧版 HKCU 记忆的原目录并按原目录原地升级
; 安装后：
;   - 同时刷新当前用户（桌面 / 开始菜单 / 开机自启）与全用户快捷方式目标，
;     并清理旧版 currentUser 遗留的 HKCU 卸载项，避免“已安装的应用”出现重复条目
; 卸载前：结束后端 sidecar 与主程序，否则 fewtype-backend.exe 被占用 → 卸载删不掉文件、安装目录残留
; 卸载后：切回当前用户 AppData 删除 %APPDATA%\com.rayanyway.fewtype（含 API Key 与风格 Prompt）
;         并顺带清理改名前的旧目录 %APPDATA%\com.rayanyway.voxecho，确保不留含密钥的残留
; 目录与 tauri.conf.json 的 identifier 一致
!macro NSIS_HOOK_PREINSTALL
  nsExec::ExecToLog 'taskkill /IM fewtype-backend.exe /F'
  Sleep 300

  ${If} $UpdateMode = 1
    ReadRegStr $0 HKLM "${MANUPRODUCTKEY}" ""
    ${If} $0 == ""
      ReadRegStr $1 HKCU "${MANUPRODUCTKEY}" ""
      ${If} $1 != ""
      ${AndIf} ${FileExists} "$1\${MAINBINARYNAME}.exe"
        StrCpy $INSTDIR "$1"
        CreateDirectory "$INSTDIR"
        SetOutPath "$INSTDIR"
      ${EndIf}
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; 刷新当前用户的桌面 / 开始菜单 / 开机自启快捷方式（兼容从 AppData\Local 迁回 D:\Program Files）
  SetShellVarContext current
  ${If} ${FileExists} "$DESKTOP\${PRODUCTNAME}.lnk"
    CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"
  ${EndIf}
  ${If} ${FileExists} "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  ${EndIf}
  ${If} ${FileExists} "$SMSTARTUP\${PRODUCTNAME}.lnk"
    CreateShortcut "$SMSTARTUP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe" "--silent" "$INSTDIR\${MAINBINARYNAME}.exe" 0
    !insertmacro SetLnkAppUserModelId "$SMSTARTUP\${PRODUCTNAME}.lnk"
  ${EndIf}

  ; 切回 perMachine 默认的 all users 上下文
  SetShellVarContext all
  ${If} ${FileExists} "$DESKTOP\${PRODUCTNAME}.lnk"
    CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"
  ${EndIf}
  ${If} ${FileExists} "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  ${EndIf}

  ; 清理旧 currentUser 安装残留的 HKCU 卸载记录，避免设置里出现两个 FewType
  DeleteRegKey HKCU "${UNINSTKEY}"
  DeleteRegKey HKCU "${MANUPRODUCTKEY}"
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::ExecToLog 'taskkill /IM fewtype-backend.exe /F'
  nsExec::ExecToLog 'taskkill /IM fewtype.exe /F'
  Sleep 500
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  SetShellVarContext current
  RMDir /r "$APPDATA\com.rayanyway.fewtype"
  RMDir /r "$APPDATA\com.rayanyway.voxecho"
  SetShellVarContext all
!macroend
