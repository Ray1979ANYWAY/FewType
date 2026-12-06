; FewType NSIS 安装/卸载钩子
; 安装前：
;   1. 结束可能残留的后端 sidecar，避免更新或覆盖安装时 fewtype-backend.exe 被占用
;   2. 在 currentUser 模式下检测记忆中的 $INSTDIR 是否可写（例如此前曾装在 D:\Program Files\FewType）；
;      若当前无写入权限，自动回退到用户可写的 %LocalAppData%\FewType，防止自动更新报"无法打开要写入的文件"
; 安装后：
;   - 刷新已存在的桌面/开始菜单快捷方式目标，确保切换安装目录后快捷方式仍指向新位置
; 卸载前：结束后端 sidecar 与主程序，否则 fewtype-backend.exe 被占用 → 卸载删不掉文件、安装目录残留
; 卸载后：删除 %APPDATA%\com.rayanyway.fewtype（含 API Key 与风格 Prompt）
;         并顺带清理改名前的旧目录 %APPDATA%\com.rayanyway.voxecho，确保不留含密钥的残留
; 目录与 tauri.conf.json 的 identifier 一致
!macro NSIS_HOOK_PREINSTALL
  nsExec::ExecToLog 'taskkill /IM fewtype-backend.exe /F'
  Sleep 300

  CreateDirectory "$INSTDIR"
  ClearErrors
  FileOpen $0 "$INSTDIR\.fewtype_write_test.tmp" w
  ${If} ${Errors}
  ${OrIf} $0 == ""
    DetailPrint "Install directory $INSTDIR is not writable; switching to $LOCALAPPDATA\${PRODUCTNAME}"
    StrCpy $INSTDIR "$LOCALAPPDATA\${PRODUCTNAME}"
    CreateDirectory "$INSTDIR"
    SetOutPath "$INSTDIR"
  ${Else}
    FileClose $0
    Delete "$INSTDIR\.fewtype_write_test.tmp"
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ${If} ${FileExists} "$DESKTOP\${PRODUCTNAME}.lnk"
    CreateShortcut "$DESKTOP\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$DESKTOP\${PRODUCTNAME}.lnk"
  ${EndIf}
  ${If} ${FileExists} "$SMPROGRAMS\${PRODUCTNAME}.lnk"
    CreateShortcut "$SMPROGRAMS\${PRODUCTNAME}.lnk" "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro SetLnkAppUserModelId "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  nsExec::ExecToLog 'taskkill /IM fewtype-backend.exe /F'
  nsExec::ExecToLog 'taskkill /IM fewtype.exe /F'
  Sleep 500
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  RMDir /r "$APPDATA\com.rayanyway.fewtype"
  RMDir /r "$APPDATA\com.rayanyway.voxecho"
!macroend
