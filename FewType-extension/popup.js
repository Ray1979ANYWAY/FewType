// ---- 界面语言：根据浏览器系统语言自动选择 ----
// 基准文案（人工精修）：简体中文 / 繁体中文 / 英文。
// 扩充语言包：西班牙语 / 日语 / 韩语，以英文版为源文本翻译。
// 命中规则：zh / zh-CN / zh-SG / zh-MY → 简体；zh-TW / zh-HK / zh-MO → 繁体；
//           es → 西班牙语；ja → 日语；ko → 韩语；其余一律英文兜底。
let UI_LOCALE = "en";

const I18N = {
  "zh-CN": {
    title: "正文提取预览",
    refresh: "刷新提取结果",
    rateLabel: "语速",
    langLabel: "语言",
    voiceLabel: "音色",
    start: "🔊 开始朗读",
    pause: "⏸ 暂停",
    resume: "▶ 继续",
    stop: "⏹ 停止",
    seekBack: "⏪ -5秒",
    seekForward: "⏩ +5秒",
    exportLog: "📋 导出日志",
    clearLog: "🗑 清空日志",
    startAnnotation: "从选定文本开始朗读，或者从页首开始朗读",
    lightTitle: "灰色=未朗读，绿色=正常朗读，红色=正在重试连接",
    hotkeyHint: "先点击书页获得焦点，再按 . 暂停/继续",
    refreshHint: "如果没有抓取到文本，请按 F5 刷新页面",
    voicesLoading: "音色正在加载中…",
    metaEmpty: "尚未提取正文",
    noText:
      "没有提取到正文，可能原因：当前标签页不是 Play Books / Koodo / 微信读书 阅读页面、书页还没加载完，或这本书的渲染结构需要重新适配。",
    metaCount: (n) => `共 ${n} 段`,
    synthesizing: "正在合成语音…",
    startFailed: (msg) => `启动失败：${msg}`,
    errNoContentPage: "没有可朗读的内容，先在书页里翻到有正文的一页",
    errNoContent: "没有可朗读的内容",
    errKoodoNotReady: "还没有提取到章节内容，请稍等页面加载完成或刷新页面",
    errWereadNotReady: "还没有采集到章节内容，请翻一页触发重绘后再试",
    errPlayerConnect: (msg) => `无法连接朗读播放器：${msg}`,
    errNoTab: "找不到当前标签页",
    unknownError: "未知错误",
    stopped: "已停止",
    pausedStatus: "已暂停（关闭这个窗口不影响）",
    readingStatus: "正在朗读（关闭这个窗口不会中断播放）",
    errorStatus: "连接失败，正在自动重试…",
    logEmpty: "日志是空的，还没有可导出的内容",
    exported: (n) => `已导出 ${n} 条日志`,
    logCleared: "日志已清空",
    sponsor: "如果你觉得 FewType 对你有帮助，欢迎请我喝杯咖啡！",
    bridgeDown:
      "无法连接本地 FewType bridge，音色列表可能不是最新。请先开启 FewType bridge 程序。",
    noVoice: "请先在“音色”下拉框中选择一个音色",
    genderFemale: "女",
    genderMale: "男",
    // 音色分组 / 音色选项
    gZh: "中文", gEn: "英语", gEs: "西班牙语", gJa: "日语", gKo: "韩语",
    vZhXiaoxiao: "中文女声 Xiaoxiao（大陆）",
    vZhHsiaoChen: "中文女声 Hsiao Chen（台湾）",
    vZhYunyang: "中文男声 Yunyang（大陆）",
    vZhYunjian: "中文男声 Yunjian（大陆）",
    vZhHiuMaan: "粤语女声 HiuMaan（香港）",
    vZhWanLung: "粤语男声 WanLung（香港）",
    vEnAria: "英语女声 Aria（美国）",
    vEnMichelle: "英语女声 Michelle（美国）",
    vEnSonia: "英语女声 Sonia（英国）",
    vEnGuy: "英语男声 Guy（美国）",
    vEnAndrew: "英语男声 Andrew（美国）",
    vEnRyan: "英语男声 Ryan（英国）",
    vEsDalia: "西班牙语女声 Dalia（墨西哥）",
    vEsElvira: "西班牙语女声 Elvira（西班牙）",
    vEsJorge: "西班牙语男声 Jorge（墨西哥）",
    vEsAlvaro: "西班牙语男声 Álvaro（西班牙）",
    vJaNanami: "日语女声 Nanami",
    vJaKeita: "日语男声 Keita",
    vKoSunHi: "韩语女声 SunHi",
    vKoInJoon: "韩语男声 InJoon",
    phoneListen: "📱 手机听书",
    switchToPc: "🔊 切回电脑",
    remoteScanTip: "同 Wi-Fi 下用手机相机扫码，浏览器打开即可息屏走动听书。",
    copyLink: "复制",
    copiedLink: "已复制",
    remoteWaiting: "等待手机扫码连接…",
    remoteConnected: "手机已连接（可息屏走动）",
    remoteNoIp: "未检测到可用局域网 IP",
    remoteStarting: "正在开启手机听书…",
    remoteSwitchedPc: "已切回电脑外放",
    remoteFailed: (msg) => `手机听书失败：${msg}`,
  },
  "zh-TW": {
    title: "正文擷取預覽",
    refresh: "重新整理擷取結果",
    rateLabel: "語速",
    langLabel: "語言",
    voiceLabel: "音色",
    start: "🔊 開始朗讀",
    pause: "⏸ 暫停",
    resume: "▶ 繼續",
    stop: "⏹ 停止",
    seekBack: "⏪ -5秒",
    seekForward: "⏩ +5秒",
    exportLog: "📋 匯出日誌",
    clearLog: "🗑 清空日誌",
    startAnnotation: "從選定文字開始朗讀，或從頁首開始朗讀",
    lightTitle: "灰色=未朗讀，綠色=正常朗讀，紅色=正在重試連線",
    hotkeyHint: "先點擊書頁取得焦點，再按 . 暫停/繼續",
    metaEmpty: "尚未擷取正文",
    refreshHint: "如果沒有擷取到文字，請按 F5 重新整理頁面",
    voicesLoading: "音色正在載入中…",
    noText:
      "沒有擷取到正文，可能原因：目前分頁不是 Play Books / Koodo / 微信讀書 閱讀頁面、書頁還沒載入完成，或這本書的渲染結構需要重新適配。",
    metaCount: (n) => `共 ${n} 段`,
    synthesizing: "正在合成語音…",
    startFailed: (msg) => `啟動失敗：${msg}`,
    errNoContentPage: "沒有可朗讀的內容，請先在書頁中翻到有正文的一頁",
    errNoContent: "沒有可朗讀的內容",
    errKoodoNotReady: "尚未擷取到章節內容，請稍候頁面載入完成或重新整理頁面",
    errWereadNotReady: "尚未擷取到章節內容，請翻一頁觸發重繪後再試",
    errPlayerConnect: (msg) => `無法連線朗讀播放器：${msg}`,
    errNoTab: "找不到目前分頁",
    unknownError: "未知錯誤",
    stopped: "已停止",
    pausedStatus: "已暫停（關閉這個視窗不影響）",
    readingStatus: "正在朗讀（關閉這個視窗不會中斷播放）",
    errorStatus: "連線失敗，正在自動重試…",
    logEmpty: "日誌是空的，還沒有可匯出的內容",
    exported: (n) => `已匯出 ${n} 條日誌`,
    logCleared: "日誌已清空",
    sponsor: "如果你覺得 FewType 對你有幫助，歡迎請我喝杯咖啡！",
    bridgeDown:
      "無法連線本機 FewType bridge，音色清單可能不是最新。請先開啟 FewType bridge 程式。",
    noVoice: "請先在「音色」下拉框中選擇一個音色",
    genderFemale: "女",
    genderMale: "男",
    // 音色分組 / 音色選項
    gZh: "中文", gEn: "英語", gEs: "西班牙語", gJa: "日語", gKo: "韓語",
    vZhXiaoxiao: "中文女聲 Xiaoxiao（中國大陸）",
    vZhHsiaoChen: "中文女聲 Hsiao Chen（台灣）",
    vZhYunyang: "中文男聲 Yunyang（中國大陸）",
    vZhYunjian: "中文男聲 Yunjian（中國大陸）",
    vZhHiuMaan: "粵語女聲 HiuMaan（香港）",
    vZhWanLung: "粵語男聲 WanLung（香港）",
    vEnAria: "英語女聲 Aria（美國）",
    vEnMichelle: "英語女聲 Michelle（美國）",
    vEnSonia: "英語女聲 Sonia（英國）",
    vEnGuy: "英語男聲 Guy（美國）",
    vEnAndrew: "英語男聲 Andrew（美國）",
    vEnRyan: "英語男聲 Ryan（英國）",
    vEsDalia: "西班牙語女聲 Dalia（墨西哥）",
    vEsElvira: "西班牙語女聲 Elvira（西班牙）",
    vEsJorge: "西班牙語男聲 Jorge（墨西哥）",
    vEsAlvaro: "西班牙語男聲 Álvaro（西班牙）",
    vJaNanami: "日語女聲 Nanami",
    vJaKeita: "日語男聲 Keita",
    vKoSunHi: "韓語女聲 SunHi",
    vKoInJoon: "韓語男聲 InJoon",
    phoneListen: "📱 手機聽書",
    switchToPc: "🔊 切回電腦",
    remoteScanTip: "同 Wi-Fi 下用手機相機掃碼，瀏覽器開啟即可息屏走動聽書。",
    copyLink: "複製",
    copiedLink: "已複製",
    remoteWaiting: "等待手機掃碼連線…",
    remoteConnected: "手機已連線（可息屏走動）",
    remoteNoIp: "未偵測到可用區域網路 IP",
    remoteStarting: "正在開啟手機聽書…",
    remoteSwitchedPc: "已切回電腦外放",
    remoteFailed: (msg) => `手機聽書失敗：${msg}`,
  },
  en: {
    title: "Text Extraction Preview",
    refresh: "Refresh",
    rateLabel: "Speed",
    langLabel: "Language",
    voiceLabel: "Voice",
    start: "🔊 Start Reading",
    pause: "⏸ Pause",
    resume: "▶ Resume",
    stop: "⏹ Stop",
    seekBack: "⏪ -5s",
    seekForward: "⏩ +5s",
    exportLog: "📋 Export Log",
    clearLog: "🗑 Clear Log",
    startAnnotation: "Start reading from the selected text, or from the beginning of the page.",
    lightTitle: "Gray=idle, green=reading, red=retrying",
    hotkeyHint: "Click the page first, then press . to pause/resume",
    metaEmpty: "Not extracted yet",
    refreshHint: "If no text is extracted, press F5 to refresh the page",
    voicesLoading: "Loading voices…",
    noText:
      "No text extracted. Possible causes: the current tab is not a Play Books / Koodo / WeChat Reading page, the page is still loading, or this book's rendering structure needs adaptation.",
    metaCount: (n) => `${n} segments`,
    synthesizing: "Synthesizing audio...",
    startFailed: (msg) => `Failed to start: ${msg}`,
    errNoContentPage: "No readable content on this page. Please flip to a page with body text first.",
    errNoContent: "No readable content found.",
    errKoodoNotReady: "Chapter content not loaded yet. Please wait for page to finish loading or refresh.",
    errWereadNotReady: "Chapter content not captured yet. Please flip a page to trigger re-rendering.",
    errPlayerConnect: (msg) => `Cannot connect to audio player: ${msg}`,
    errNoTab: "Current tab not found",
    unknownError: "Unknown error",
    stopped: "Stopped",
    pausedStatus: "Paused (closing this window won't affect playback)",
    readingStatus: "Reading (closing this window won't stop playback)",
    errorStatus: "Connection failed, retrying...",
    logEmpty: "Log is empty, nothing to export",
    exported: (n) => `Exported ${n} log entries`,
    logCleared: "Log cleared",
    sponsor: "If you find FewType helpful, consider buying me a coffee!",
    bridgeDown:
      "Can't reach the local FewType bridge; the voice list may be stale. Please start the FewType bridge app first.",
    noVoice: "Please select a voice from the voice list first",
    genderFemale: "Female",
    genderMale: "Male",
    // Voice groups / voice options
    gZh: "Chinese", gEn: "English", gEs: "Spanish", gJa: "Japanese", gKo: "Korean",
    vZhXiaoxiao: "Chinese Female Xiaoxiao (Mainland China)",
    vZhHsiaoChen: "Chinese Female Hsiao Chen (Taiwan)",
    vZhYunyang: "Chinese Male Yunyang (Mainland China)",
    vZhYunjian: "Chinese Male Yunjian (Mainland China)",
    vZhHiuMaan: "Cantonese Female HiuMaan (Hong Kong)",
    vZhWanLung: "Cantonese Male WanLung (Hong Kong)",
    vEnAria: "English Female Aria (US)",
    vEnMichelle: "English Female Michelle (US)",
    vEnSonia: "English Female Sonia (UK)",
    vEnGuy: "English Male Guy (US)",
    vEnAndrew: "English Male Andrew (US)",
    vEnRyan: "English Male Ryan (UK)",
    vEsDalia: "Spanish Female Dalia (Mexico)",
    vEsElvira: "Spanish Female Elvira (Spain)",
    vEsJorge: "Spanish Male Jorge (Mexico)",
    vEsAlvaro: "Spanish Male Álvaro (Spain)",
    vJaNanami: "Japanese Female Nanami",
    vJaKeita: "Japanese Male Keita",
    vKoSunHi: "Korean Female SunHi",
    vKoInJoon: "Korean Male InJoon",
    phoneListen: "📱 Phone",
    switchToPc: "🔊 To PC",
    remoteScanTip: "On the same Wi-Fi, scan with your phone camera to listen with screen off.",
    copyLink: "Copy",
    copiedLink: "Copied",
    remoteWaiting: "Waiting for phone to connect…",
    remoteConnected: "Phone connected (screen-off ready)",
    remoteNoIp: "No LAN IP detected",
    remoteStarting: "Starting phone speaker…",
    remoteSwitchedPc: "Switched back to PC speaker",
    remoteFailed: (msg) => `Phone speaker error: ${msg}`,
  },
  es: {
    title: "Vista previa del texto extraído",
    refresh: "Actualizar",
    rateLabel: "Velocidad",
    langLabel: "Idioma",
    voiceLabel: "Voz",
    start: "🔊 Iniciar lectura",
    pause: "⏸ Pausar",
    resume: "▶ Reanudar",
    stop: "⏹ Detener",
    seekBack: "⏪ -5 s",
    seekForward: "⏩ +5 s",
    exportLog: "📋 Exportar registro",
    clearLog: "🗑 Borrar registro",
    startAnnotation: "Inicia la lectura desde el texto seleccionado o desde el inicio de la página.",
    lightTitle: "Gris=sin lectura, verde=leyendo, rojo=reintentando conexión",
    hotkeyHint: "Haz clic en la página y luego presiona . para pausar o reanudar",
    metaEmpty: "Aún no se ha extraído texto",
    refreshHint: "Si no se extrae texto, presiona F5 para actualizar la página",
    voicesLoading: "Cargando voces…",
    noText:
      "No se pudo extraer texto. Posibles causas: la pestaña actual no es una página de lectura de Play Books / Koodo / WeChat Reading, la página aún no terminó de cargar o la estructura de renderizado de este libro requiere adaptación.",
    metaCount: (n) => (n === 1 ? "1 segmento" : `${n} segmentos`),
    synthesizing: "Generando audio…",
    startFailed: (msg) => `No se pudo iniciar: ${msg}`,
    errNoContentPage: "No hay contenido para leer en esta página. Vaya primero a una página con texto principal.",
    errNoContent: "No se encontró contenido para leer.",
    errKoodoNotReady: "El contenido del capítulo aún no se ha cargado. Espere o actualice la página.",
    errWereadNotReady: "El contenido del capítulo aún no se ha capturado. Pase una página para volver a intentarlo.",
    errPlayerConnect: (msg) => `No se puede conectar al reproductor: ${msg}`,
    errNoTab: "No se encuentra la pestaña actual",
    unknownError: "Error desconocido",
    stopped: "Detenido",
    pausedStatus: "En pausa (cerrar esta ventana no lo afecta)",
    readingStatus: "Leyendo (cerrar esta ventana no detendrá la reproducción)",
    errorStatus: "Error de conexión, reintentando…",
    logEmpty: "El registro está vacío, no hay nada que exportar",
    exported: (n) => `Se exportaron ${n} entradas de registro`,
    logCleared: "Registro borrado",
    sponsor: "Si FewType te resulta útil, ¡invítame un café!",
    bridgeDown:
      "No se puede conectar con el puente local de FewType; la lista de voces puede estar desactualizada. Inicia primero la aplicación FewType bridge.",
    noVoice: "Selecciona primero una voz de la lista de voces",
    genderFemale: "Femenina",
    genderMale: "Masculino",
    // Voz: grupos / opciones
    gZh: "Chino", gEn: "Inglés", gEs: "Español", gJa: "Japonés", gKo: "Coreano",
    vZhXiaoxiao: "Voz femenina china Xiaoxiao (China continental)",
    vZhHsiaoChen: "Voz femenina china Hsiao Chen (Taiwán)",
    vZhYunyang: "Voz masculina china Yunyang (China continental)",
    vZhYunjian: "Voz masculina china Yunjian (China continental)",
    vZhHiuMaan: "Voz femenina cantonesa HiuMaan (Hong Kong)",
    vZhWanLung: "Voz masculina cantonesa WanLung (Hong Kong)",
    vEnAria: "Voz femenina en inglés Aria (EE. UU.)",
    vEnMichelle: "Voz femenina en inglés Michelle (EE. UU.)",
    vEnSonia: "Voz femenina en inglés Sonia (Reino Unido)",
    vEnGuy: "Voz masculina en inglés Guy (EE. UU.)",
    vEnAndrew: "Voz masculina en inglés Andrew (EE. UU.)",
    vEnRyan: "Voz masculina en inglés Ryan (Reino Unido)",
    vEsDalia: "Voz femenina en español Dalia (México)",
    vEsElvira: "Voz femenina en español Elvira (España)",
    vEsJorge: "Voz masculina en español Jorge (México)",
    vEsAlvaro: "Voz masculina en español Álvaro (España)",
    vJaNanami: "Voz femenina en japonés Nanami",
    vJaKeita: "Voz masculina en japonés Keita",
    vKoSunHi: "Voz femenina en coreano SunHi",
    vKoInJoon: "Voz masculina en coreano InJoon",
    phoneListen: "📱 Móvil",
    switchToPc: "🔊 Al PC",
    remoteScanTip: "En el mismo Wi-Fi, escanea con la cámara del móvil para escuchar con pantalla apagada.",
    copyLink: "Copiar",
    copiedLink: "Copiado",
    remoteWaiting: "Esperando conexión del móvil…",
    remoteConnected: "Móvil conectado",
    remoteNoIp: "No se detectó IP de red local",
    remoteStarting: "Iniciando altavoz móvil…",
    remoteSwitchedPc: "Audio devuelto al PC",
    remoteFailed: (msg) => `Error del altavoz móvil: ${msg}`,
  },
  ja: {
    title: "抽出テキストのプレビュー",
    refresh: "更新",
    rateLabel: "速度",
    langLabel: "言語",
    voiceLabel: "音声",
    start: "🔊 読み上げ開始",
    pause: "⏸ 一時停止",
    resume: "▶ 再開",
    stop: "⏹ 停止",
    seekBack: "⏪ -5秒",
    seekForward: "⏩ +5秒",
    exportLog: "📋 ログをエクスポート",
    clearLog: "🗑 ログをクリア",
    startAnnotation: "選択したテキストから、またはページの先頭から読み上げを開始します。",
    lightTitle: "グレー=停止中、緑=読み上げ中、赤=接続再試行中",
    hotkeyHint: "ページをクリックしてから . キーで一時停止/再開",
    metaEmpty: "まだ抽出されていません",
    refreshHint: "テキストが抽出されない場合は、F5 キーを押してページを更新してください",
    voicesLoading: "音声を読み込み中…",
    noText:
      "本文を抽出できませんでした。考えられる原因：現在のタブが Play Books / Koodo / WeChat Reading の読書ページではない、ページが読み込み中、またはこの本のレンダリング構造に適応が必要。",
    metaCount: (n) => `${n} セグメント`,
    synthesizing: "音声を生成中…",
    startFailed: (msg) => `開始に失敗しました：${msg}`,
    errNoContentPage: "読み上げ可能なコンテンツがありません。本文のあるページを開いてください。",
    errNoContent: "読み上げ可能なコンテンツがありません。",
    errKoodoNotReady: "章のコンテンツがまだ読み込まれていません。完了まで待つかページを再読み込みしてください。",
    errWereadNotReady: "章のコンテンツがまだ取得されていません。ページをめくって再試行してください。",
    errPlayerConnect: (msg) => `オーディオプレーヤーに接続できません：${msg}`,
    errNoTab: "現在のタブが見つかりません",
    unknownError: "不明なエラー",
    stopped: "停止しました",
    pausedStatus: "一時停止中（このウィンドウを閉じても影響しません）",
    readingStatus: "読み上げ中（このウィンドウを閉じても再生は続きます）",
    errorStatus: "接続に失敗しました。再試行中…",
    logEmpty: "ログは空です。エクスポートする内容がありません",
    exported: (n) => `${n} 件のログをエクスポートしました`,
    logCleared: "ログをクリアしました",
    sponsor: "FewType が役に立ったら、コーヒーをごちそうしてください！",
    bridgeDown:
      "ローカルの FewType ブリッジに接続できません。音声リストが最新でない可能性があります。FewType ブリッジを起動してください。",
    noVoice: "先に音声リストから音声を選択してください",
    genderFemale: "女性",
    genderMale: "男性",
    // 音声：グループ / オプション
    gZh: "中国語", gEn: "英語", gEs: "スペイン語", gJa: "日本語", gKo: "韓国語",
    vZhXiaoxiao: "中国語（女性）Xiaoxiao（中国本土）",
    vZhHsiaoChen: "中国語（女性）Hsiao Chen（台湾）",
    vZhYunyang: "中国語（男性）Yunyang（中国本土）",
    vZhYunjian: "中国語（男性）Yunjian（中国本土）",
    vZhHiuMaan: "広東語（女性）HiuMaan（香港）",
    vZhWanLung: "広東語（男性）WanLung（香港）",
    vEnAria: "英語（女性）Aria（米国）",
    vEnMichelle: "英語（女性）Michelle（米国）",
    vEnSonia: "英語（女性）Sonia（英国）",
    vEnGuy: "英語（男性）Guy（米国）",
    vEnAndrew: "英語（男性）Andrew（米国）",
    vEnRyan: "英語（男性）Ryan（英国）",
    vEsDalia: "スペイン語（女性）Dalia（メキシコ）",
    vEsElvira: "スペイン語（女性）Elvira（スペイン）",
    vEsJorge: "スペイン語（男性）Jorge（メキシコ）",
    vEsAlvaro: "スペイン語（男性）Álvaro（スペイン）",
    vJaNanami: "日本語（女性）Nanami",
    vJaKeita: "日本語（男性）Keita",
    vKoSunHi: "韓国語（女性）SunHi",
    vKoInJoon: "韓国語（男性）InJoon",
    phoneListen: "📱 スマホ",
    switchToPc: "🔊 PCへ",
    remoteScanTip: "同じWi-Fiでスマホのカメラから読み取ると、画面オフでも再生できます。",
    copyLink: "コピー",
    copiedLink: "コピー済",
    remoteWaiting: "スマホの接続待ち…",
    remoteConnected: "スマホ接続済み",
    remoteNoIp: "LAN IPが見つかりません",
    remoteStarting: "スマホ再生を準備中…",
    remoteSwitchedPc: "PC再生に戻しました",
    remoteFailed: (msg) => `スマホ再生エラー：${msg}`,
  },
  ko: {
    title: "텍스트 추출 미리보기",
    refresh: "새로고침",
    rateLabel: "속도",
    langLabel: "언어",
    voiceLabel: "음성",
    start: "🔊 읽기 시작",
    pause: "⏸ 일시정지",
    resume: "▶ 계속",
    stop: "⏹ 정지",
    seekBack: "⏪ -5초",
    seekForward: "⏩ +5초",
    exportLog: "📋 로그 내보내기",
    clearLog: "🗑 로그 지우기",
    startAnnotation: "선택한 텍스트에서 읽기를 시작하거나 페이지의 처음부터 읽습니다.",
    lightTitle: "회색=정지, 초록=읽는 중, 빨강=재연결 중",
    hotkeyHint: "페이지를 클릭한 뒤 . 키로 일시정지/계속",
    metaEmpty: "아직 추출되지 않음",
    refreshHint: "텍스트가 추출되지 않으면 F5 키를 눌러 페이지를 새로고침하세요",
    voicesLoading: "음성 로딩 중…",
    noText:
      "본문을 추출하지 못했습니다. 가능한 원인: 현재 탭이 Play Books / Koodo / 위챗 리딩 읽기 페이지가 아님, 페이지가 아직 로딩 중, 또는 이 책의 렌더링 구조에 대한 적응이 필요함.",
    metaCount: (n) => `${n}개 문단`,
    synthesizing: "음성 생성 중…",
    startFailed: (msg) => `시작 실패: ${msg}`,
    errNoContentPage: "낭독할 콘텐츠가 없습니다. 본문이 있는 페이지로 먼저 이동해 주세요.",
    errNoContent: "낭독할 콘텐츠가 없습니다.",
    errKoodoNotReady: "챕터 내용을 아직 불러오지 못했습니다. 페이지 로딩을 기다리거나 새로고침해 주세요.",
    errWereadNotReady: "챕터 내용을 아직 가져오지 못했습니다. 한 페이지 넘겨 다시 시도해 주세요.",
    errPlayerConnect: (msg) => `오디오 플레이어에 연결할 수 없습니다: ${msg}`,
    errNoTab: "현재 탭을 찾을 수 없습니다",
    unknownError: "알 수 없는 오류",
    stopped: "정지됨",
    pausedStatus: "일시정지됨 (이 창을 닫아도 영향 없음)",
    readingStatus: "읽는 중 (이 창을 닫아도 재생이 멈추지 않음)",
    errorStatus: "연결 실패, 다시 시도 중…",
    logEmpty: "로그가 비어 있어 내보낼 내용이 없습니다",
    exported: (n) => `로그 ${n}개를 내보냈습니다`,
    logCleared: "로그를 지웠습니다",
    sponsor: "FewType가 도움이 되셨다면 커피 한 잔 사주시면 감사하겠습니다!",
    bridgeDown:
      "로컬 FewType 브리지에 연결할 수 없어 음성 목록이 최신이 아닐 수 있습니다. FewType 브리지를 먼저 실행해 주세요.",
    noVoice: "먼저 음성 목록에서 음성을 선택해 주세요",
    genderFemale: "여성",
    genderMale: "남성",
    // 음성: 그룹 / 옵션
    gZh: "중국어", gEn: "영어", gEs: "스페인어", gJa: "일본어", gKo: "한국어",
    vZhXiaoxiao: "중국어 여성 Xiaoxiao (중국 본토)",
    vZhHsiaoChen: "중국어 여성 Hsiao Chen (대만)",
    vZhYunyang: "중국어 남성 Yunyang (중국 본토)",
    vZhYunjian: "중국어 남성 Yunjian (중국 본토)",
    vZhHiuMaan: "광둥어 여성 HiuMaan (홍콩)",
    vZhWanLung: "광둥어 남성 WanLung (홍콩)",
    vEnAria: "영어 여성 Aria (미국)",
    vEnMichelle: "영어 여성 Michelle (미국)",
    vEnSonia: "영어 여성 Sonia (영국)",
    vEnGuy: "영어 남성 Guy (미국)",
    vEnAndrew: "영어 남성 Andrew (미국)",
    vEnRyan: "영어 남성 Ryan (영국)",
    vEsDalia: "스페인어 여성 Dalia (멕시코)",
    vEsElvira: "스페인어 여성 Elvira (스페인)",
    vEsJorge: "스페인어 남성 Jorge (멕시코)",
    vEsAlvaro: "스페인어 남성 Álvaro (스페인)",
    vJaNanami: "일본어 여성 Nanami",
    vJaKeita: "일본어 남성 Keita",
    vKoSunHi: "한국어 여성 SunHi",
    vKoInJoon: "한국어 남성 InJoon",
    phoneListen: "📱 폰 듣기",
    switchToPc: "🔊 PC로",
    remoteScanTip: "같은 Wi-Fi에서 휴대폰 카메라로 스캔하면 화면이 꺼져도 계속 재생됩니다.",
    copyLink: "복사",
    copiedLink: "복사됨",
    remoteWaiting: "휴대폰 연결 대기 중…",
    remoteConnected: "휴대폰 연결됨",
    remoteNoIp: "LAN IP를 찾을 수 없습니다",
    remoteStarting: "휴대폰 스피커 시작 중…",
    remoteSwitchedPc: "PC 재생으로 전환됨",
    remoteFailed: (msg) => `휴대폰 스피커 오류: ${msg}`,
  },
};

function detectUiLanguage() {
  let raw = "";
  try {
    raw = chrome.i18n.getUILanguage() || navigator.language || "";
  } catch (e) {
    raw = navigator.language || "";
  }
  const lang = String(raw).replace("_", "-").toLowerCase();
  const primary = lang.split("-")[0];
  if (primary === "zh") {
    // 中文再细分简繁：无地区或新加坡/马来西亚等默认简体，台/港/澳为繁体
    if (lang === "zh" || lang.startsWith("zh-cn") || lang.startsWith("zh-sg") || lang.startsWith("zh-my")) {
      return "zh-CN";
    }
    if (lang.startsWith("zh-tw") || lang.startsWith("zh-hk") || lang.startsWith("zh-mo")) {
      return "zh-TW";
    }
    return "zh-CN";
  }
  if (primary === "es") return "es"; // 西班牙语（覆盖所有西语地区变体）
  if (primary === "ja") return "ja"; // 日语
  if (primary === "ko") return "ko"; // 韩语
  return "en"; // 其余一律英文兜底
}

function t(key) {
  return I18N[UI_LOCALE][key];
}

function localizeError(rawError) {
  if (!rawError) return t("unknownError");
  if (typeof rawError !== "string") return String(rawError);

  if (rawError.includes("没有可朗读的内容，先在书页里翻到有正文的一页") || rawError.includes("沒有可朗讀的內容，請先在書頁中翻到有正文的一頁")) {
    return t("errNoContentPage");
  }
  if (rawError.includes("没有可朗读的内容") || rawError.includes("沒有可朗讀的內容")) {
    return t("errNoContent");
  }
  if (rawError.includes("还没有提取到章节内容") || rawError.includes("尚未擷取到章節內容")) {
    return t("errKoodoNotReady");
  }
  if (rawError.includes("还没有采集到章节内容") || rawError.includes("尚未擷取到章節內容")) {
    return t("errWereadNotReady");
  }
  if (rawError.includes("找不到当前标签页") || rawError.includes("找不到目前分頁")) {
    return t("errNoTab");
  }
  const playerPrefixes = ["无法连接朗读播放器：", "無法連線朗讀播放器：", "Cannot connect to audio player: "];
  for (const prefix of playerPrefixes) {
    if (rawError.startsWith(prefix)) {
      const detail = rawError.slice(prefix.length);
      const fn = t("errPlayerConnect");
      return typeof fn === "function" ? fn(detail) : `${fn} ${detail}`;
    }
  }
  return rawError;
}

// 音色选项数据：分组标签和每条音色都走 I18N，用 labelKey 引用对应文案。
const VOICE_GROUPS = [
  {
    labelKey: "gZh",
    options: [
      { value: "zh-CN-XiaoxiaoNeural", labelKey: "vZhXiaoxiao", gender: "Female" },
      { value: "zh-TW-HsiaoChenNeural", labelKey: "vZhHsiaoChen", gender: "Female" },
      { value: "zh-CN-YunyangNeural", labelKey: "vZhYunyang", gender: "Male" },
      { value: "zh-CN-YunjianNeural", labelKey: "vZhYunjian", gender: "Male" },
      { value: "zh-HK-HiuMaanNeural", labelKey: "vZhHiuMaan", gender: "Female" },
      { value: "zh-HK-WanLungNeural", labelKey: "vZhWanLung", gender: "Male" },
    ],
  },
  {
    labelKey: "gEn",
    options: [
      { value: "en-US-AriaNeural", labelKey: "vEnAria", gender: "Female" },
      { value: "en-US-MichelleNeural", labelKey: "vEnMichelle", gender: "Female" },
      { value: "en-GB-SoniaNeural", labelKey: "vEnSonia", gender: "Female" },
      { value: "en-US-GuyNeural", labelKey: "vEnGuy", gender: "Male" },
      { value: "en-US-AndrewNeural", labelKey: "vEnAndrew", gender: "Male" },
      { value: "en-GB-RyanNeural", labelKey: "vEnRyan", gender: "Male" },
    ],
  },
  {
    labelKey: "gEs",
    options: [
      { value: "es-MX-DaliaNeural", labelKey: "vEsDalia", gender: "Female" },
      { value: "es-ES-ElviraNeural", labelKey: "vEsElvira", gender: "Female" },
      { value: "es-MX-JorgeNeural", labelKey: "vEsJorge", gender: "Male" },
      { value: "es-ES-AlvaroNeural", labelKey: "vEsAlvaro", gender: "Male" },
    ],
  },
  {
    labelKey: "gJa",
    options: [
      { value: "ja-JP-NanamiNeural", labelKey: "vJaNanami", gender: "Female" },
      { value: "ja-JP-KeitaNeural", labelKey: "vJaKeita", gender: "Male" },
    ],
  },
  {
    labelKey: "gKo",
    options: [
      { value: "ko-KR-SunHiNeural", labelKey: "vKoSunHi", gender: "Female" },
      { value: "ko-KR-InJoonNeural", labelKey: "vKoInJoon", gender: "Male" },
    ],
  },
];

// ---- 音色清单：实时从本地 bridge 拉取 Edge TTS 最新音色，失败时回退缓存 / 内置兜底 ----
// 端口自动探测：bridge-url.js（ES module）提供 voxResolveBridgeUrl()（主线 5010 / 旧版 5005）。
// 本文件是普通 <script>，无法静态 import，这里用动态 import() 确保拿到函数再调用。
const VOICES_CACHE_KEY = "fewtypeVoicesCache";

let _bridgeModulePromise = null;
function ensureBridgeModule() {
  if (!_bridgeModulePromise) {
    _bridgeModulePromise = import("./bridge-url.js");
  }
  return _bridgeModulePromise;
}

// 浏览器系统语言（小写连字符形式），用于语言下拉的默认选中
let BROWSER_LANG = "";
try {
  BROWSER_LANG = String(chrome.i18n.getUILanguage() || navigator.language || "")
    .replace("_", "-")
    .toLowerCase();
} catch (e) {
  BROWSER_LANG = String(navigator.language || "").replace("_", "-").toLowerCase();
}

let currentVoices = [];
let langGroups = []; // [{ key, label, pinned, voices: [] }]
let voicesOnline = false; // 音色清单是否来自实时 bridge（false = 缓存/兜底）

// 六个 UI 语言永远排在语言下拉最前面；浏览器语言命中的那一项置顶
const PINNED_LANGS = [
  { key: "zh-Hans", match: (bl) => bl === "zh" || bl.startsWith("zh-cn") || bl.startsWith("zh-sg") || bl.startsWith("zh-my") },
  { key: "zh-Hant", match: (bl) => bl.startsWith("zh-tw") || bl.startsWith("zh-hk") || bl.startsWith("zh-mo") },
  { key: "en", match: (bl) => bl.startsWith("en") },
  { key: "es", match: (bl) => bl.startsWith("es") },
  { key: "ja", match: (bl) => bl.startsWith("ja") },
  { key: "ko", match: (bl) => bl.startsWith("ko") },
];

// 音色区域优先级：同语言组内按国家/地区码优先排列（其余保持原顺序，稳定排序）。
// 例：英语组内 en-US 排最前、en-GB（英音）次之；西语组内 es-ES（西班牙）排最前、es-MX 次之。
const VOICE_REGION_PRIORITY = {
  en: ["US", "GB"],
  es: ["ES", "MX"],
};

// 提取音色 locale 的国家/地区码（"en-US" → "US"，"es-ES" → "ES"）
function voiceRegion(v) {
  const parts = String(v.locale || "").split("-");
  return parts.length >= 2 ? parts[1].toUpperCase() : "";
}

// 按 VOICE_REGION_PRIORITY 对组内音色排序；未配置优先级的语言组原样返回。
function sortVoicesForGroup(langKey, voices) {
  const priority = VOICE_REGION_PRIORITY[langKey];
  if (!priority || !voices || voices.length < 2) return voices;
  return [...voices].sort((a, b) => {
    const ia = priority.indexOf(voiceRegion(a));
    const ib = priority.indexOf(voiceRegion(b));
    if (ia === -1 && ib === -1) return 0; // 都不在优先级里，保持原相对顺序
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

// 性别：返回 'male' | 'female' | ''（后端 gender 为微软原始 Female/Male）
function genderOf(v) {
  const g = String(v.gender || "").toLowerCase();
  return g === "female" ? "female" : g === "male" ? "male" : "";
}
// 音色名（不含性别符号）：Name (locale)
function voiceNameText(v) {
  const s = v.shortName || "";
  const m = s.match(/^([a-z]{2,3}(?:-[A-Za-z]{2})?)-(.*)$/);
  if (!m) return s;
  const locale = m[1];
  const name = m[2].replace(
    /(MultilingualNeural|NeuralMultilingual|Neural|Online|Turbo|HD|Gaming|Pro)$/i,
    ""
  );
  return name ? `${name} (${locale})` : s;
}
// 隐藏原生 select 的 option 文本（可见层为自定义下拉另行渲染，这里仅兜底）。
// 符号用纯文本 ♂/♀，颜色由自定义层 CSS 上色，不走 emoji。
function voiceDisplayName(v) {
  const g = genderOf(v);
  const icon = g === "female" ? "♀" : g === "male" ? "♂" : "";
  const base = voiceNameText(v);
  return icon ? `${icon} ${base}` : base;
}

// 语言分组键：中文按简/繁细分（简体=zh-CN/SG 等，繁体=zh-TW/HK/MO），其余按主语言
function langKeyOfVoice(v) {
  const parts = (v.locale || "").split("-");
  const primary = (parts[0] || "").toLowerCase();
  if (primary === "zh") {
    const region = (parts[1] || "").toUpperCase();
    if (region === "TW" || region === "HK" || region === "MO") return "zh-Hant";
    return "zh-Hans";
  }
  return primary;
}

function langLabel(key) {
  try {
    return new Intl.DisplayNames([UI_LOCALE || "en"], { type: "language" }).of(key) || key;
  } catch (e) {
    return key;
  }
}

function buildLangGroups() {
  const map = new Map();
  for (const v of currentVoices) {
    const key = langKeyOfVoice(v);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(v);
  }
  const groups = [];
  const pinned = PINNED_LANGS.filter((g) => map.has(g.key));
  const matched = pinned.find((g) => g.match(BROWSER_LANG));
  let pinnedOrdered;
  if (matched) {
    // 浏览器语言命中的置顶
    pinnedOrdered = [matched, ...pinned.filter((g) => g !== matched)];
  } else {
    // 未命中时英文放最前（兜底语言）
    const en = pinned.find((g) => g.key === "en");
    pinnedOrdered = en ? [en, ...pinned.filter((g) => g !== en)] : pinned;
  }
  for (const g of pinnedOrdered) {
    groups.push({ key: g.key, label: langLabel(g.key), pinned: true, voices: map.get(g.key) });
  }
  const collator = new Intl.Collator(UI_LOCALE || "en");
  const others = [...map.keys()].filter((k) => !pinned.some((p) => p.key === k));
  others.sort((a, b) => collator.compare(langLabel(a), langLabel(b)));
  for (const k of others) {
    groups.push({ key: k, label: langLabel(k), pinned: false, voices: map.get(k) });
  }
  langGroups = groups;
}

function fillLangSelect() {
  const sel = document.getElementById("lang");
  sel.innerHTML = "";
  for (const g of langGroups) {
    const opt = document.createElement("option");
    opt.value = g.key;
    // 每次按当前 UI_LOCALE 现算标签，保证切换界面语言后语言名随之本地化
    opt.textContent = langLabel(g.key);
    sel.appendChild(opt);
  }
}

function fillVoiceSelect() {
  const langSel = document.getElementById("lang");
  const sel = document.getElementById("voice");
  const key = langSel.value;
  const group = langGroups.find((g) => g.key === key);
  sel.innerHTML = "";
  if (!group) return;
  // 音色选项按区域优先级排序（en 组 US→BR、es 组 ES→MX），其余保持原顺序
  const sortedVoices = sortVoicesForGroup(key, group.voices);
  for (const v of sortedVoices) {
    const opt = document.createElement("option");
    opt.value = v.shortName;
    // 性别与展示名存 dataset，供自定义下拉层渲染并分别上色
    opt.dataset.gender = genderOf(v);
    opt.dataset.label = voiceNameText(v);
    opt.textContent = voiceDisplayName(v);
    sel.appendChild(opt);
  }
  syncVoiceCustomUI(true);
}

// ---- 音色自定义下拉（原生 select 隐藏作值容器，可见层自行渲染以便给性别符号上蓝/粉色）----
function genderIconHtml(g) {
  if (g === "female") return '<span class="g-icon g-female">♀</span>';
  if (g === "male") return '<span class="g-icon g-male">♂</span>';
  return '<span class="g-icon"></span>';
}
function buildVoiceMenu() {
  const sel = document.getElementById("voice");
  const menu = document.getElementById("voiceMenu");
  if (!sel || !menu) return;
  menu.innerHTML = "";
  for (const opt of sel.options) {
    const item = document.createElement("div");
    item.className = "voice-option";
    item.setAttribute("role", "option");
    item.setAttribute("aria-selected", String(opt.value === sel.value));
    item.dataset.value = opt.value;
    item.innerHTML =
      genderIconHtml(opt.dataset.gender) +
      `<span class="g-name">${opt.dataset.label || opt.textContent}</span>`;
    item.addEventListener("click", () => {
      sel.value = opt.value;
      sel.dispatchEvent(new Event("change"));
      syncVoiceCustomUI(true); // 重建菜单刷新选中高亮并刷新闭合按钮
      closeVoiceMenu();
    });
    menu.appendChild(item);
  }
}
function refreshVoiceTrigger() {
  const sel = document.getElementById("voice");
  const label = document.getElementById("voiceTriggerLabel");
  if (!sel || !label) return;
  const opt = [...sel.options].find((o) => o.value === sel.value);
  if (!opt) {
    label.innerHTML = "";
    return;
  }
  label.innerHTML =
    genderIconHtml(opt.dataset.gender) +
    `<span class="g-name">${opt.dataset.label || opt.textContent}</span>`;
}
// rebuild=true 重建菜单（语言切换/重填后）；否则只刷新闭合按钮显示
function syncVoiceCustomUI(rebuild) {
  if (rebuild) buildVoiceMenu();
  refreshVoiceTrigger();
}
function openVoiceMenu() {
  const menu = document.getElementById("voiceMenu");
  const trigger = document.getElementById("voiceTrigger");
  if (!menu || !trigger) return;
  menu.hidden = false;
  trigger.setAttribute("aria-expanded", "true");
}
function closeVoiceMenu() {
  const menu = document.getElementById("voiceMenu");
  const trigger = document.getElementById("voiceTrigger");
  if (!menu || !trigger) return;
  menu.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
}

// 默认语言：浏览器语言命中则选中它；未命中用英语兜底
function applyDefaultLang() {
  const sel = document.getElementById("lang");
  const primary = BROWSER_LANG.split("-")[0];
  let matched = null;
  for (const g of langGroups) {
    if (g.pinned) {
      const spec = PINNED_LANGS.find((p) => p.key === g.key);
      if (spec && spec.match(BROWSER_LANG)) {
        matched = g.key;
        break;
      }
    } else if (g.key === primary) {
      matched = g.key;
      break;
    }
  }
  if (!matched) {
    const en = langGroups.find((g) => g.key === "en");
    matched = en ? en.key : langGroups[0] ? langGroups[0].key : null;
  }
  if (matched) sel.value = matched;
}

function updateBridgeNotice(ok) {
  const el = document.getElementById("bridgeNotice");
  if (!el) return;
  if (ok) {
    el.hidden = true;
  } else {
    el.hidden = false;
    el.textContent = t("bridgeDown");
  }
}

// 主题跟随主程序：先立即应用本地缓存主题避免打开瞬间闪绿/离线回退，
// 再读本地 bridge 的 /api/config 的 theme（moss/frost/midnight/ember），
// 设置 <html data-theme> 并回写缓存。
// 主程序为唯一切换入口（设置 → 通用偏好），扩展只跟随不改写。
const THEME_CACHE_KEY = "fewtypeTheme";
const VALID_THEMES = ["moss", "frost", "midnight", "ember"];
let _themeBridgeBase = "";

function applyThemeValue(t) {
  if (typeof t === "string" && VALID_THEMES.includes(t)) {
    document.documentElement.dataset.theme = t;
    return true;
  }
  return false;
}

function restoreCachedTheme() {
  try {
    chrome.storage.local.get(THEME_CACHE_KEY, (st) => {
      if (st && st[THEME_CACHE_KEY]) applyThemeValue(st[THEME_CACHE_KEY]);
    });
  } catch (e) {}
}

function applyBridgeTheme() {
  const fetchConfig = (base) =>
    fetch(base + "/api/config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg && applyThemeValue(cfg.theme)) {
          try { chrome.storage.local.set({ [THEME_CACHE_KEY]: cfg.theme }); } catch (e) {}
        }
      });

  if (_themeBridgeBase) {
    fetchConfig(_themeBridgeBase).catch(() => {
      _themeBridgeBase = "";
      applyBridgeTheme();
    });
    return;
  }

  ensureBridgeModule()
    .then(({ voxResolveBridgeUrl }) => voxResolveBridgeUrl())
    .then((base) => {
      if (!base) throw new Error("bridge unavailable");
      _themeBridgeBase = base;
      return fetchConfig(base);
    })
    .catch(() => {
      // bridge 未启动/离线时保留缓存或默认 Moss
    });
}

// 内置兜底：bridge 离线且没有缓存时，退回原来的 20 个音色
function fallbackVoices() {
  const out = [];
  for (const g of VOICE_GROUPS) {
    for (const opt of g.options) {
      const parts = opt.value.split("-");
      const locale = parts.length >= 2 ? parts.slice(0, 2).join("-") : parts[0];
      out.push({ shortName: opt.value, locale, friendlyName: opt.value, gender: opt.gender || "", status: "" });
    }
  }
  return out;
}

async function loadVoices() {
  let ok = false;
  const loadingEl = document.getElementById("voiceLoading");
  if (loadingEl) loadingEl.hidden = false;
  try {
    const { voxResolveBridgeUrl } = await ensureBridgeModule();
    const base = await voxResolveBridgeUrl();
    if (!base) throw new Error("bridge unavailable");
    const res = await fetch(base + "/voices", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (!Array.isArray(data.voices) || data.voices.length === 0) throw new Error("empty voices");
    currentVoices = data.voices;
    chrome.storage.local.set({ [VOICES_CACHE_KEY]: { ts: Date.now(), voices: currentVoices } });
    ok = true;  } catch (e) {
    const cached = await chrome.storage.local.get(VOICES_CACHE_KEY);
    if (
      cached[VOICES_CACHE_KEY] &&
      Array.isArray(cached[VOICES_CACHE_KEY].voices) &&
      cached[VOICES_CACHE_KEY].voices.length > 0
    ) {
      currentVoices = cached[VOICES_CACHE_KEY].voices;
    } else {
      currentVoices = fallbackVoices();
    }
  }
  buildLangGroups();
  fillLangSelect();
  applyDefaultLang();
  fillVoiceSelect();
  voicesOnline = ok;
  updateBridgeNotice(ok);
  if (loadingEl) loadingEl.hidden = true;
  return ok;
}

// 把界面整体切成当前语言：语言标记、标题、静态文案、状态灯提示、新增的朗读起点注释、音色选项。
function applyUiLanguage() {
  const s = I18N[UI_LOCALE];
  document.documentElement.lang = UI_LOCALE;
  document.title = s.title;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (s[key]) el.textContent = s[key];
  });
  const light = document.getElementById("statusLight");
  if (light) light.title = s.lightTitle;
  // 暂停/继续按钮文案由 syncButtons 动态管理，这里先铺好当前语言的默认值，
  // 避免轮询响应到达前短暂闪现英文默认文案
  const pauseResumeBtn = document.getElementById("pauseResume");
  if (pauseResumeBtn) pauseResumeBtn.textContent = s.pause;
  // 音色列表已加载的话，按新语言重渲染语言/音色下拉并保留当前选中
  if (langGroups.length) {
    const langSel = document.getElementById("lang");
    const prevLang = langSel.value;
    const voiceSel = document.getElementById("voice");
    const prevVoice = voiceSel.value;
    fillLangSelect();
    if (prevLang && [...langSel.options].some((o) => o.value === prevLang)) {
      langSel.value = prevLang;
    } else {
      applyDefaultLang();
    }
    fillVoiceSelect();
    if (prevVoice && [...voiceSel.options].some((o) => o.value === prevVoice)) {
      voiceSel.value = prevVoice;
      syncVoiceCustomUI(false);
    }
    updateBridgeNotice(voicesOnline); // 重渲染后按真实在线状态重显提示
  }
}

// 根据正文文本检测主要语言（决定"音色"下拉的默认值）。
// 背景：音色记忆（restoreLastSelection）会把上次的英语音色带回中文页面，
// 而英语音色读不了非拉丁语系文字（微软返回 NoAudioReceived，表现为"没声音"）。
function detectTextLang(text) {
  if (!text) return null;
  const sample = text.slice(0, 3000);
  let han = 0, kana = 0, hangul = 0, latin = 0;
  let simp = 0, trad = 0;
  for (const ch of sample) {
    if (/[\u4e00-\u9fff]/.test(ch)) {
      han++;
      // 简/繁特征字统计：决定中文音色该用简体（Xiaoxiao 等）还是繁体（HsiaoChen 等），
      // 避免用错字形导致多音字念错（如"了/行/乐"在简繁转换时容易选错读音）。
      if (/[们国这华语说见时门开进对现发来样边过问还为实买卖风飞头关义从]/u.test(ch)) simp++;
      else if (/[們國這華語說見時門開進對現發來樣邊過問還為實買賣風飛頭關義從]/u.test(ch)) trad++;
    } else if (/[\u3040-\u30ff]/.test(ch)) kana++;
    else if (/[\uac00-\ud7af]/.test(ch)) hangul++;
    else if (/[a-zA-Z\u00c0-\u024f]/.test(ch)) latin++;
  }
  const total = han + kana + hangul + latin;
  if (total === 0) return null;
  if (han / total > 0.5) return trad > simp ? "zh-Hant" : "zh-Hans";
  if (kana / total > 0.3) return "ja";
  if (hangul / total > 0.3) return "ko";
  if (latin / total > 0.5) {
    // ñ/¿/¡ 是西语独有字符（强信号）；重音元音出现很多次也判西语
    const esStrong = (sample.match(/[ñÑ¿¡]/g) || []).length;
    if (esStrong > 0) return "es";
    const esWeak = (sample.match(/[áéíóúÁÉÍÓÚ]/g) || []).length;
    return esWeak > 5 ? "es" : "en";
  }
  return null;
}

// ---- 书籍维度音色记忆（Per-Book Voice Preference）----
// 解决痛点：
// 用户朗读繁体中文书籍时可能希望使用简体中文音色（如 Xiaoxiao），但在翻页、停止重开或重开弹窗时，
// 旧逻辑每次都会因正文是繁体字而无差别强行重置为繁体音色。同理包括想用西班牙语音色朗读英语等自由场景。
// 引入 Per-Book 记忆体系后：
// 1. 打开新书：正文语言自动检测匹配（英文配英文、繁体配繁体、简体配简体）；
// 2. 调过音色的书：持久化记录该书的专属音色（如繁体书选了简中 Xiaoxiao），无论翻页、切书、停止再开始均永久生效；
// 3. 存储防膨胀：最多保留最近活跃的 100 本书，自动执行 LRU 淘汰清理，零垃圾残留。
const BOOK_VOICE_MAP_KEY = "bookVoicePreferences";
const MAX_BOOK_PREFERENCES = 100;

let currentActiveBookKey = null;
let currentBookHasCustomVoice = false;
let userTouchedSelection = false;

// 提取当前书籍的唯一标识（bookKey）
function getBookKey(tab, result) {
  if (!tab && !result) return null;
  const tabUrl = (tab && tab.url) || "";
  const tabTitle = (tab && tab.title) || "";
  const resultUrl = (result && result.url) || "";

  // 1. Google Play 图书：优先提取 URL 中的 id= 参数（Play Books 平台全局唯一）
  if (tabUrl.includes("play.google.com/books/reader") || resultUrl.includes("googleusercontent.com/books/reader")) {
    try {
      const u = new URL(tabUrl || resultUrl);
      const bookId = u.searchParams.get("id") || u.searchParams.get("w-btf") || u.searchParams.get("docid");
      if (bookId) return `playbooks:${bookId}`;
    } catch (e) {}
    const cleanTitle = tabTitle.replace(/\s*-\s*Google\s*(?:Play\s*)?(?:图书|圖書|Books).*$/i, "").trim();
    if (cleanTitle) return `playbooks:${cleanTitle}`;
    return "playbooks:default";
  }

  // 2. 微信读书 WeChat Reading：提取 /web/reader/{bookId}
  if (tabUrl.includes("weread.qq.com")) {
    const match = tabUrl.match(/\/web\/reader\/([a-zA-Z0-9_\-]+)/);
    if (match && match[1]) return `weread:${match[1]}`;
    const cleanTitle = tabTitle.replace(/\s*-\s*微信读书.*$/i, "").trim();
    if (cleanTitle) return `weread:${cleanTitle}`;
    return "weread:default";
  }

  // 3. Koodo Reader：提取标签页书名（格式为 《书名》 - Koodo Reader）
  if (tabUrl.includes("koodoreader.com") || tabUrl.includes("koodo") || tabTitle.includes("Koodo Reader")) {
    const cleanTitle = tabTitle.replace(/\s*-\s*Koodo\s*Reader.*$/i, "").trim();
    if (cleanTitle) return `koodo:${cleanTitle}`;
    return "koodo:default";
  }

  // 4. 通用兜底
  if (tabUrl) {
    try {
      const u = new URL(tabUrl);
      return `generic:${u.hostname}${u.pathname}`;
    } catch (e) {}
  }
  return tabTitle ? `generic:${tabTitle}` : null;
}

// 读取某本书的自定义音色偏好
async function getBookVoicePreference(bookKey) {
  if (!bookKey) return null;
  const store = await chrome.storage.local.get(BOOK_VOICE_MAP_KEY);
  const map = store[BOOK_VOICE_MAP_KEY] || {};
  return map[bookKey] || null;
}

// 保存某本书的自定义音色偏好（带 LRU 100 本上限淘汰）
async function saveBookVoicePreference(bookKey, lang, voice) {
  if (!lang || !voice) return;
  if (!bookKey) {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      bookKey = getBookKey(tabs && tabs[0] ? tabs[0] : null, null);
      if (bookKey) currentActiveBookKey = bookKey;
    } catch (e) {}
  }
  if (!bookKey) {
    await chrome.storage.local.set({ [LAST_LANG_KEY]: lang, [LAST_VOICE_KEY]: voice });
    return;
  }

  const store = await chrome.storage.local.get(BOOK_VOICE_MAP_KEY);
  const map = store[BOOK_VOICE_MAP_KEY] || {};

  map[bookKey] = {
    lang,
    voice,
    updatedAt: Date.now(),
  };

  // LRU 防膨胀：若记录超过 100 本，按 updatedAt 升序排列，淘汰最旧的记录
  const keys = Object.keys(map);
  if (keys.length > MAX_BOOK_PREFERENCES) {
    keys.sort((a, b) => (map[a].updatedAt || 0) - (map[b].updatedAt || 0));
    const toRemove = keys.slice(0, keys.length - MAX_BOOK_PREFERENCES);
    toRemove.forEach((k) => delete map[k]);
  }

  await chrome.storage.local.set({
    [BOOK_VOICE_MAP_KEY]: map,
    [LAST_LANG_KEY]: lang,
    [LAST_VOICE_KEY]: voice,
  });
}

// 应用指定的语言与音色至下拉框 UI
function applyVoiceSelection(lang, voice) {
  const langSel = document.getElementById("lang");
  const voiceSel = document.getElementById("voice");
  if (lang && [...langSel.options].some((o) => o.value === lang)) {
    langSel.value = lang;
    fillVoiceSelect();
  }
  if (voice && [...voiceSel.options].some((o) => o.value === voice)) {
    voiceSel.value = voice;
    syncVoiceCustomUI(false);
  }
}

// 页面正文语言 → 自动匹配语言/音色下拉（仅在新书、且用户从未手动改过该书音色时提供默认推荐）。
function autoMatchVoiceToPageLang(text) {
  if (currentBookHasCustomVoice || userTouchedSelection) return;
  const langKey = detectTextLang(text);
  if (!langKey) return;
  const group = langGroups.find((g) => g.key === langKey);
  if (!group) return;
  const langSel = document.getElementById("lang");
  const voiceSel = document.getElementById("voice");
  const voiceChanged = langSel.value !== langKey;
  if (voiceChanged) {
    langSel.value = langKey;
    fillVoiceSelect();
    chrome.storage.local.set({ [LAST_LANG_KEY]: langKey });
  }
  const groupVoices = new Set(group.voices.map((v) => v.shortName));
  if (!groupVoices.has(voiceSel.value)) {
    const sorted = sortVoicesForGroup(langKey, group.voices);
    voiceSel.value = sorted[0] ? sorted[0].shortName : group.voices[0].shortName;
    chrome.storage.local.set({ [LAST_VOICE_KEY]: voiceSel.value });
    syncVoiceCustomUI(false);
  }
}

// 核心决策同步函数：判断当前书籍是否有专属记忆，决定是恢复专属音色还是走新书自动推荐
async function syncBookVoicePreference(result) {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0] ? tabs[0] : null;
    const bookKey = getBookKey(tab, result);
    currentActiveBookKey = bookKey;

    if (bookKey) {
      const pref = await getBookVoicePreference(bookKey);
      if (pref && pref.lang && pref.voice) {
        // 本书已有用户自定义音色偏好，直接应用专属配置，绝不触发繁体/默认自动重置
        currentBookHasCustomVoice = true;
        applyVoiceSelection(pref.lang, pref.voice);
        return;
      }
    }

    // 新书（从未手动配置过音色）：执行正文语言自动检测匹配（英文配英文、繁体配繁体、简体配简体）
    currentBookHasCustomVoice = false;
    if (result && Array.isArray(result.data)) {
      autoMatchVoiceToPageLang(result.data.map((d) => d.text || "").join("\n"));
    }
  } catch (e) {
    if (result && Array.isArray(result.data)) {
      autoMatchVoiceToPageLang(result.data.map((d) => d.text || "").join("\n"));
    }
  }
}

function render(result) {
  const meta = document.getElementById("meta");
  const list = document.getElementById("list");
  list.innerHTML = "";

  if (!result || !result.data || result.data.length === 0) {
    meta.hidden = false;
    meta.textContent = t("noText");
    return;
  }

  meta.hidden = true;
  meta.textContent = "";

  // 书籍维度音色同步：已自定义音色则恢复记忆，新书则自动检测正文语言推荐默认音色
  syncBookVoicePreference(result);

  result.data.forEach((item) => {
    const div = document.createElement("div");
    div.className = `item ${item.type}`;
    div.textContent = item.text;
    list.appendChild(div);
  });
}

function fetchLatest() {
  chrome.runtime.sendMessage({ type: "GET_LATEST_FOR_ACTIVE_TAB" }, render);
}

function setStatus(text, kind, tag = "") {
  const el = document.getElementById("status");
  el.textContent = text;
  el.className = "status" + (kind ? " " + kind : "");
  el.dataset.tag = tag;
}

function syncButtons(state) {
  const startBtn = document.getElementById("start");
  const pauseResumeBtn = document.getElementById("pauseResume");
  const stopBtn = document.getElementById("stop");
  const light = document.getElementById("statusLight");
  const statusEl = document.getElementById("status");

  const isReading = !!(state && state.isReading);
  const isPaused = !!(state && state.isPaused);
  const connectionStatus = (state && state.connectionStatus) || "idle";

  startBtn.disabled = isReading;
  pauseResumeBtn.disabled = !isReading;
  stopBtn.disabled = !isReading;
  pauseResumeBtn.textContent = isPaused ? t("resume") : t("pause");

  light.classList.remove("green", "red");
  if (isReading) {
    light.classList.add(connectionStatus === "error" ? "red" : "green");
    if (connectionStatus === "error") {
      setStatus(t("errorStatus"), "error", "readingError");
    } else if (
      statusEl &&
      (statusEl.dataset.tag === "readingError" || statusEl.dataset.tag === "synthesizing")
    ) {
      setStatus("");
    }
  } else if (statusEl && statusEl.dataset.tag === "readingError") {
    setStatus("");
  }
}

let pollHandle = null;

function refreshReadingState() {
  chrome.runtime.sendMessage({ type: "GET_READING_STATE" }, syncButtons);
}

function startPolling() {
  if (pollHandle) return;
  pollHandle = setInterval(() => {
    refreshReadingState();
    refreshRemoteStatus();
    applyBridgeTheme();
  }, 2000);
}

// ---- 局域网手机听书 UI 控制 ----
const LAST_REMOTE_IP_KEY = "fewtypeLastRemoteIp";
let currentRemoteState = { outputMode: "local", enabled: false, ips: [], port: 5011, token: "", phoneConnected: false };
let lastRenderedQrUrl = "";
let manualRemoteInPopup = false;

function buildRemoteUrlForIp(ip) {
  if (!ip || !currentRemoteState.port || !currentRemoteState.token) return "";
  return `http://${ip}:${currentRemoteState.port}/remote?token=${currentRemoteState.token}`;
}

function renderRemoteQrAndUrl() {
  const ipSel = document.getElementById("remoteIpSelect");
  const urlEl = document.getElementById("remoteUrlText");
  const canvas = document.getElementById("remoteQrCanvas");
  if (!ipSel || !urlEl || !canvas) return;
  const ip = ipSel.value;
  const url = buildRemoteUrlForIp(ip);
  if (!url) {
    urlEl.textContent = t("remoteNoIp");
    return;
  }
  urlEl.textContent = url;
  if (url !== lastRenderedQrUrl && window.FewTypeQR) {
    lastRenderedQrUrl = url;
    window.FewTypeQR.renderQrToCanvas(canvas, url, { size: 128, quiet: 3 });
  }
}

function syncRemoteUI(res) {
  if (!res) return;
  currentRemoteState = Object.assign({}, currentRemoteState, res);
  const toggleBtn = document.getElementById("remoteToggle");
  const panel = document.getElementById("remotePanel");
  const connDot = document.getElementById("remoteConnDot");
  const connText = document.getElementById("remoteConnText");
  const ipSel = document.getElementById("remoteIpSelect");
  if (!toggleBtn || !panel) return;

  const isRemote = res.outputMode === "remote" && res.enabled;
  toggleBtn.classList.toggle("active", isRemote);
  toggleBtn.textContent = isRemote ? t("switchToPc") : t("phoneListen");
  panel.hidden = !isRemote;

  if (!isRemote) {
    lastRenderedQrUrl = "";
    return;
  }

  if (connDot && connText) {
    connDot.classList.remove("green", "red");
    if (res.phoneConnected) {
      connDot.classList.add("green");
      connText.textContent = t("remoteConnected");
    } else {
      connText.textContent = t("remoteWaiting");
    }
  }

  const ips = Array.isArray(res.ips) ? res.ips : [];
  if (ipSel) {
    const prev = ipSel.value;
    const sameList =
      ipSel.options.length === ips.length &&
      ips.every((ip, idx) => ipSel.options[idx].value === ip);
    if (!sameList) {
      ipSel.innerHTML = "";
      ips.forEach((ip) => {
        const opt = document.createElement("option");
        opt.value = ip;
        opt.textContent = ip;
        ipSel.appendChild(opt);
      });
      if (prev && ips.includes(prev)) {
        ipSel.value = prev;
      } else {
        chrome.storage.local.get(LAST_REMOTE_IP_KEY, (st) => {
          const saved = st && st[LAST_REMOTE_IP_KEY];
          if (saved && ips.includes(saved)) {
            ipSel.value = saved;
            renderRemoteQrAndUrl();
          }
        });
      }
    }
  }
  renderRemoteQrAndUrl();
}

function initRemoteStatusOnOpen() {
  chrome.runtime.sendMessage({ type: "GET_REMOTE_STATUS", autoResetIfDisconnected: true }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    if (manualRemoteInPopup) return;
    syncRemoteUI(res);
  });
}

function refreshRemoteStatus() {
  chrome.runtime.sendMessage({ type: "GET_REMOTE_STATUS" }, (res) => {
    if (chrome.runtime.lastError || !res) return;
    syncRemoteUI(res);
  });
}

function enableRemoteModeFromPopup() {
  manualRemoteInPopup = true;
  const toggleBtn = document.getElementById("remoteToggle");
  if (toggleBtn) toggleBtn.disabled = true;
  setStatus(t("remoteStarting"));
  chrome.runtime.sendMessage({ type: "ENABLE_REMOTE_MODE" }, (res) => {
    if (toggleBtn) toggleBtn.disabled = false;
    if (chrome.runtime.lastError || !res || !res.ok) {
      manualRemoteInPopup = false;
      const msg = (res && res.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || t("unknownError");
      setStatus(t("remoteFailed")(msg), "error");
      return;
    }
    syncRemoteUI(res);
    refreshReadingState();
  });
}

function switchToLocalModeFromPopup() {
  manualRemoteInPopup = false;
  const toggleBtn = document.getElementById("remoteToggle");
  if (toggleBtn) toggleBtn.disabled = true;
  chrome.runtime.sendMessage({ type: "SWITCH_TO_LOCAL_MODE", disable: true }, (res) => {
    if (toggleBtn) toggleBtn.disabled = false;
    if (chrome.runtime.lastError || !res || !res.ok) {
      const msg = (res && res.error) || t("unknownError");
      setStatus(t("remoteFailed")(msg), "error");
      return;
    }
    syncRemoteUI({ outputMode: "local", enabled: false });
    setStatus(t("remoteSwitchedPc"), "ok");
    refreshReadingState();
  });
}

function startReading() {
  const voice = document.getElementById("voice").value;
  const rate = parseFloat(document.getElementById("rate").value);
  if (!voice) {
    // 音色下拉为空（音色列表加载失败/未选择）：直接提示，不发请求。
    // 否则后端会收到空 voice 参数，微软 TTS 返回 NoAudioReceived，表现为"没声音"。
    setStatus(t("noVoice"), "error");
    return;
  }
  setStatus(t("synthesizing"), "", "synthesizing");
  chrome.runtime.sendMessage({ type: "START_READING", voice, rate }, (result) => {
    if (!result || !result.ok) {
      const errorMsg = localizeError(result && result.error);
      setStatus(t("startFailed")(errorMsg), "error");
      return;
    }
    refreshReadingState();
  });
}

function togglePauseResume() {
  chrome.runtime.sendMessage({ type: "GET_READING_STATE" }, (state) => {
    const messageType = state && state.isPaused ? "RESUME_READING" : "PAUSE_READING";
    chrome.runtime.sendMessage({ type: messageType }, () => refreshReadingState());
  });
}

function stopReading() {
  chrome.runtime.sendMessage({ type: "STOP_READING" }, () => {
    syncButtons(null);
    setStatus(t("stopped"));
  });
}

const LAST_VOICE_KEY = "lastVoice";
const LAST_RATE_KEY = "lastRate";
const LAST_LANG_KEY = "lastLang";

function restoreLastSelection() {
  chrome.storage.local.get([LAST_LANG_KEY, LAST_VOICE_KEY], (result) => {
    const langSel = document.getElementById("lang");
    const voiceSel = document.getElementById("voice");
    if (result[LAST_LANG_KEY] && [...langSel.options].some((o) => o.value === result[LAST_LANG_KEY])) {
      langSel.value = result[LAST_LANG_KEY];
      fillVoiceSelect();
    }
    if (result[LAST_VOICE_KEY] && [...voiceSel.options].some((o) => o.value === result[LAST_VOICE_KEY])) {
      voiceSel.value = result[LAST_VOICE_KEY];
      syncVoiceCustomUI(false);
    }
  });
}

function restoreLastRate() {
  chrome.storage.local.get(LAST_RATE_KEY, (result) => {
    const lastRate = result[LAST_RATE_KEY];
    if (lastRate) {
      const select = document.getElementById("rate");
      if ([...select.options].some((opt) => opt.value === String(lastRate))) {
        select.value = String(lastRate);
      }
    }
  });
}

document.getElementById("lang").addEventListener("change", (e) => {
  userTouchedSelection = true;
  currentBookHasCustomVoice = true;
  const newLang = e.target.value;
  // 语言切换后重建音色下拉
  fillVoiceSelect();
  const voiceSel = document.getElementById("voice");
  // 持久化保存到当前书籍专属偏好（带 LRU 100 本上限淘汰与全局回退）
  saveBookVoicePreference(currentActiveBookKey, newLang, voiceSel.value);
});

document.getElementById("voice").addEventListener("change", (e) => {
  userTouchedSelection = true;
  currentBookHasCustomVoice = true;
  const langSel = document.getElementById("lang");
  // 持久化保存到当前书籍专属偏好（带 LRU 100 本上限淘汰与全局回退）
  saveBookVoicePreference(currentActiveBookKey, langSel.value, e.target.value);
});

// 自定义音色下拉开合：点触发钮切换，点外部/Esc 关闭
document.getElementById("voiceTrigger").addEventListener("click", () => {
  const menu = document.getElementById("voiceMenu");
  if (menu.hidden) openVoiceMenu(); else closeVoiceMenu();
});
document.addEventListener("click", (e) => {
  if (!e.target.closest || !e.target.closest("#voiceDd")) closeVoiceMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeVoiceMenu();
});

document.getElementById("rate").addEventListener("change", (e) => {
  const rate = parseFloat(e.target.value);
  chrome.storage.local.set({ [LAST_RATE_KEY]: rate });
  // 朗读中调整语速立刻生效；没在朗读时只是存个偏好，下次开始朗读时使用
  chrome.runtime.sendMessage({ type: "SET_RATE", rate });
});

document.getElementById("refresh").addEventListener("click", fetchLatest);
document.getElementById("start").addEventListener("click", startReading);
document.getElementById("pauseResume").addEventListener("click", togglePauseResume);
document.getElementById("stop").addEventListener("click", stopReading);
document.getElementById("remoteToggle").addEventListener("click", () => {
  if (currentRemoteState.outputMode === "remote" && currentRemoteState.enabled) {
    switchToLocalModeFromPopup();
  } else {
    enableRemoteModeFromPopup();
  }
});
document.getElementById("remoteIpSelect").addEventListener("change", (e) => {
  chrome.storage.local.set({ [LAST_REMOTE_IP_KEY]: e.target.value });
  renderRemoteQrAndUrl();
});

// 导出诊断日志：把 background.js 汇总的完整时间线（content/background/offscreen 三方事件）
// 打包成一个文本文件下载下来，复现问题后把这个文件发出去，不用再分别打开三个不同的 devtools
// console 去对时间线。
document.getElementById("exportLog").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "EXPORT_DIAG_LOG" }, (result) => {
    if (!result || !result.text) {
      setStatus(t("logEmpty"), "error");
      return;
    }
    const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    a.href = url;
    a.download = `tts-diag-log-${ts}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus(t("exported")(result.count), "ok");
  });
});

document.getElementById("clearLog").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "CLEAR_DIAG_LOG" }, () => {
    setStatus(t("logCleared"), "ok");
  });
});

// 启动：先按浏览器系统语言铺好界面，再拉取音色清单并恢复书籍偏好或全局上次偏好；
// 正文的自动语言匹配必须在恢复偏好之后执行。
UI_LOCALE = detectUiLanguage();
applyUiLanguage();
restoreCachedTheme();
applyBridgeTheme();
loadVoices().then(async () => {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    currentActiveBookKey = getBookKey(tabs && tabs[0] ? tabs[0] : null, null);
    if (currentActiveBookKey) {
      const pref = await getBookVoicePreference(currentActiveBookKey);
      if (pref && pref.lang && pref.voice) {
        currentBookHasCustomVoice = true;
        applyVoiceSelection(pref.lang, pref.voice);
      } else {
        restoreLastSelection();
      }
    } else {
      restoreLastSelection();
    }
  } catch (e) {
    restoreLastSelection();
  }
  fetchLatest();
});
const SEEN_HINT_PAGES_KEY = "fewtypeSeenHintPages";

async function maybeShowFirstOpenHint() {
  const box = document.getElementById("refreshHintBox");
  if (!box) return;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0] ? tabs[0] : null;
    const rawUrl = (tab && tab.url ? tab.url : "").split("#")[0];
    const pageKey = tab && tab.id ? `${tab.id}|${rawUrl}` : rawUrl || "global";

    const store = await chrome.storage.session.get(SEEN_HINT_PAGES_KEY);
    const seen = Array.isArray(store[SEEN_HINT_PAGES_KEY]) ? store[SEEN_HINT_PAGES_KEY] : [];
    if (seen.includes(pageKey)) {
      box.hidden = true;
      return;
    }

    const nextSeen = seen.concat(pageKey).slice(-50);
    await chrome.storage.session.set({ [SEEN_HINT_PAGES_KEY]: nextSeen });

    box.classList.remove("fading-out");
    box.hidden = false;
    setTimeout(() => {
      box.classList.add("fading-out");
      setTimeout(() => {
        box.hidden = true;
      }, 1550);
    }, 8000);
  } catch (e) {
    box.hidden = true;
  }
}

restoreLastRate();
refreshReadingState();
initRemoteStatusOnOpen();
maybeShowFirstOpenHint();
startPolling();

// 心跳：popup 打开时直接向本地桥接服务发送一次心跳，标记扩展在线。
// 为什么放在 popup.js 而不是 background.js：
//   MV3 的 service worker 会被 Chrome 挂起，挂起后异步 fetch 可能发不出去；
//   popup 打开时是持续运行的页面，直接发心跳更可靠。
//   background.js 的 chrome.alarms 作为保底（每分钟一次），popup 心跳作为即时触发。
// 端口自动探测（bridge-url.js 是 type=module 延迟执行，这里放到下一个宏任务再取）。
setTimeout(() => {
  ensureBridgeModule()
    .then(({ voxResolveBridgeUrl }) => voxResolveBridgeUrl())
    .then((base) => {
      if (!base) return;
      return fetch(base + "/extension_heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timestamp: Date.now(), source: "popup" }),
      });
    })
    .catch(() => {
      // 本地服务未启动时静默失败
    });
}, 0);
