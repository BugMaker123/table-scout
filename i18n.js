const rawLang=(typeof chrome!=='undefined'&&chrome.i18n?.getUILanguage?.())||navigator.language||'zh-CN';
export const IS_ZH=/^zh\b/i.test(rawLang);
export const LANG=IS_ZH?'zh':'en';

const DICT={
  // App & Header
  appName:{zh:'网页智能提表',en:'Table Scout'},
  sourceReady:{zh:'准备就绪 · 打开任意网页开始',en:'Ready · Open any webpage to start'},
  sourceCurrent:{zh:'当前网页',en:'Current Page'},
  sourceTitleAttr:{zh:'当前来源网页',en:'Current source page'},
  aiBadgeTitle:{zh:'配置 AI 模型',en:'Configure AI model'},
  aiNotConfigured:{zh:'未配置 AI',en:'AI Not Configured'},
  resetTitle:{zh:'一键重置（清空字段、锁定状态与当前结果）',en:'Reset all (clear fields, locks, and current results)'},
  resetLabel:{zh:'重置',en:'Reset'},
  settingsLabel:{zh:'连接设置',en:'Settings'},

  // Tabs
  navLabel:{zh:'功能模块',en:'Modules'},
  tabCollect:{zh:'智能采表',en:'Smart Scrape'},
  tabAiTable:{zh:'AI 制表',en:'AI Table'},
  tabResult:{zh:'初稿结果',en:'Drafts'},
  tabClean:{zh:'AI 清洗',en:'AI Clean'},
  stopBtn:{zh:'停止',en:'Stop'},

  // Advisor
  advisorAria:{zh:'AI 页面诊断',en:'AI Page Diagnosis'},
  advisorPrompt:{zh:'不确定当前页面怎么采？让 AI 先诊断',en:'Not sure how to scrape this page? Let AI diagnose first'},
  advisorBtn:{zh:'AI 诊断页面',en:'AI Diagnose'},
  advisorVerdictOk:{zh:'可提取',en:'Extractable'},
  advisorVerdictNo:{zh:'暂不建议提取',en:'Not Recommended'},
  advisorCloseAria:{zh:'收起诊断',en:'Collapse diagnosis'},

  // Step 1
  step1Title:{zh:'识别列表与字段',en:'Detect List & Fields'},
  modeAuto:{zh:'自动识别',en:'Auto Detect'},
  modeAutoTitle:{zh:'当前使用页面结构自动识别',en:'Using automatic page structure detection'},
  modePinnedSample:{zh:'已锁定样本 ×',en:'Pinned Sample ×'},
  modePinnedSampleTitle:{zh:'点击恢复自动识别',en:'Click to restore auto-detection'},
  step1Guide:{
    zh:'请先切到 <strong>第 1 页</strong>，自动识别页面或手动点选一条样本。',
    en:'Go to <strong>Page 1</strong> first, then auto-detect or pick a sample item.'
  },
  detectPageBtn:{zh:'识别当前页',en:'Detect Page'},
  pickSampleBtn:{zh:'点选样本',en:'Pick Sample'},
  fieldsLabel:{zh:'提取字段',en:'Target Fields'},
  manualEditBtn:{zh:'手动微调',en:'Edit Columns'},
  manualEditTitle:{zh:'手动查看样本结构、改列名或调整列映射',en:'Inspect sample parts, rename columns, or adjust mapping'},
  aiMatchBtn:{zh:'AI 识别字段',en:'AI Match Fields'},
  aiMatchTitle:{zh:'使用 AI 根据样本自动匹配并映射字段',en:'Use AI to match and map fields from samples'},
  fieldsPlaceholder:{
    zh:'可输入自定义字段需求（如：商家名、电话），留空则由 AI 自动识别',
    en:'Optional custom fields (e.g. Name, Phone), leave blank for AI auto-match'
  },
  fieldEditorTitle:{zh:'列映射微调（列名 ← 样本数据源）',en:'Column Mapping (Name ← Sample Source)'},
  addFieldColBtn:{zh:'+ 添加列',en:'+ Add Column'},
  matchedFieldsLabel:{zh:'已匹配字段：',en:'Matched fields:'},
  removeFieldTitle:{zh:'移除该字段',en:'Remove field'},
  fieldEditorEmpty:{
    zh:'请先点击上方「识别当前页」或「点选样本」获取样本后再编辑列映射。',
    en:'Click "Detect Page" or "Pick Sample" first to inspect and edit column mappings.'
  },

  // Step 2
  step2Title:{zh:'批量采集',en:'Batch Collection'},
  pagerAuto:{zh:'自动找下一页',en:'Auto Next Page'},
  pagerPinned:{zh:'已锁定分页 ×',en:'Pinned Pager ×'},
  pagerPinnedTitle:{zh:'点击清除已锁定的下一页按钮',en:'Click to clear pinned next button'},
  collectModeAria:{zh:'采集模式',en:'Collection mode'},
  modeNextBtn:{zh:'翻页采集',en:'Pagination'},
  modeScrollBtn:{zh:'滚动加载',en:'Infinite Scroll'},
  locateNextTitle:{zh:'① 定位下一页（可选辅助）',en:'① Locate Next Button (Optional)'},
  pagerHintDefault:{zh:'未找到下一页时可手动点选网页 > 按钮',en:'Pick the > or Next button on the page if auto-detection misses it'},
  pagerHintPinned:{zh:'已锁定分页按钮，点击下方「② 开始自动翻页」即可开采',en:'Next button pinned. Click "② Start Pagination" below to begin'},
  pickNextBtn:{zh:'点选下一页',en:'Pick Next'},
  repickNextBtn:{zh:'重新点选',en:'Re-pick'},
  maxPagesLabel:{zh:'最多扫描页/轮',en:'Max Pages / Rounds'},
  paceLabel:{zh:'采集节奏（防限流）',en:'Pace (Anti-rate-limit)'},
  paceFast:{zh:'极速 · 0.3~0.6s（内网）',en:'Fast · 0.3~0.6s (Intranet)'},
  paceNormal:{zh:'均衡 · 1.0~2.2s 随机',en:'Balanced · 1.0~2.2s random'},
  paceSlow:{zh:'稳健 · 2.5~4.5s 防限流',en:'Safe · 2.5~4.5s anti-block'},
  aiPagerTitle:{zh:'AI 辅助识别分页',en:'AI Pagination Fallback'},
  aiPagerHintDefault:{zh:'本地未找到下一页时由 AI 自动识别',en:'Use AI when local next-button detection fails'},
  aiPagerHintPinned:{zh:'已锁定分页按钮，将优先使用点选按钮',en:'Pinned button will be used first'},
  detailTitle:{zh:'同步采集查看/编辑详情',en:'Collect View/Edit Details'},
  detailHint:{zh:'自动点弹窗把详情拉成一列，后续可交 AI 清洗拆分',en:'Auto-open detail modals into a column for later AI splitting'},
  advPagerSummary:{zh:'高级分页参数（可选）',en:'Advanced Pagination (Optional)'},
  pageParamLabel:{zh:'URL 分页参数名',en:'URL Page Param'},
  pageParamPlaceholder:{zh:'例如 pageNo、p，通常留空即可',en:'e.g. pageNo, p (usually leave blank)'},
  batchResumeBtn:{zh:'继续采集',en:'Resume'},
  batchStartNext:{zh:'② 开始自动翻页',en:'② Start Pagination'},
  batchStartScroll:{zh:'开始滚动加载',en:'Start Scroll Collect'},
  batchRestart:{zh:'重新开始',en:'Restart'},
  batchRecollect:{zh:'重新采集',en:'Re-collect'},
  batchViewBtn:{zh:'查看与导出 →',en:'View & Export →'},
  batchViewCount:{zh:'查看与导出 ({n} 条) →',en:'View & Export ({n}) →'},
  collectSummary:{zh:'已采集 {n} 条数据',en:'{n} records collected'},
  collectDraftSummary:{zh:'当前已有 {n} 条初稿记录',en:'{n} draft records ready'},

  // Tab 2: AI Table
  aiTableTitle:{zh:'整合当前页面生成表格',en:'Generate Table from Current Page'},
  aiTableGuide:{
    zh:'适用于<strong>文章、详情页、编辑弹窗、产品对比</strong>等任意页面。AI 会通读当前界面内容与表单字段并直接生成结构化表格。',
    en:'Works on <strong>articles, detail pages, edit modals, or comparisons</strong>. AI reads the page content and form fields to build a structured table.'
  },
  aiTablePromptLabel:{zh:'你想整理什么表格？（可留空由 AI 自动归纳）',en:'What table do you want? (Leave blank for AI auto-summary)'},
  aiTablePromptPlaceholder:{
    zh:'例如：把页面里的所有产品名称、价格、主要参数整理成对比表；或提取当前编辑弹窗中的配置字段与接口地址。',
    en:'e.g. Summarize all product names, prices, and specs into a comparison table; or extract all form fields from this edit modal.'
  },
  aiTablePresetsAria:{zh:'常用整表模板',en:'Table templates'},
  chipPreset1Label:{zh:'自动归纳核心信息',en:'Auto-Summarize Key Info'},
  chipPreset1Prompt:{zh:'自动归纳当前页面的核心信息，整理成结构化对比/清单表格',en:'Automatically summarize key information from the current page into a structured table'},
  chipPreset2Label:{zh:'详情/表单字段表',en:'Detail / Form Fields'},
  chipPreset2Prompt:{zh:'提取当前弹窗或详情页中的所有表单字段名称与对应配置值',en:'Extract all form field labels and values from the current modal or detail page'},
  chipPreset3Label:{zh:'产品与价格清单',en:'Products & Prices'},
  chipPreset3Prompt:{zh:'提取页面中所有产品或服务的名称、价格、规格和核心特点',en:'Extract all product/service names, prices, specs, and key features'},
  chipPreset4Label:{zh:'联系人与机构',en:'Contacts & Orgs'},
  chipPreset4Prompt:{zh:'提取页面中出现的机构/公司名称、联系人、电话、邮箱和地址',en:'Extract organization/company names, contacts, phone numbers, emails, and addresses'},
  chipPreset5Label:{zh:'要点对照表',en:'Key Takeaways'},
  chipPreset5Prompt:{zh:'整理文章或公告中的时间节点、事项、责任方和关键要求',en:'Organize dates, events, owners, and key requirements from the article'},
  aiGenerateBtn:{zh:'AI 整合当前页并生成表格',en:'Generate Table with AI'},
  aiTableHint:{
    zh:'提示：生成后的表格会自动进入「初稿结果」页，可直接预览、导出或在「AI 清洗」中精加工。',
    en:'Tip: Generated tables appear in "Drafts" for preview, export, or further refinement in "AI Clean".'
  },

  // Tab 3: Drafts
  resultAria:{zh:'数据预览与导出',en:'Data preview and export'},
  emptyTitle:{zh:'暂无数据',en:'No Data Yet'},
  emptyDesc:{
    zh:'可通过「智能采表」提取网页表格/列表，或使用「AI 制表」自动整理当前页信息。',
    en:'Extract lists via "Smart Scrape" or summarize any page via "AI Table".'
  },
  emptyGoCollect:{zh:'去智能采表',en:'Go to Smart Scrape'},
  emptyGoAi:{zh:'去 AI 制表',en:'Go to AI Table'},
  previewTitle:{zh:'数据预览',en:'Data Preview'},
  clearBtn:{zh:'清空',en:'Clear'},
  clearTitle:{zh:'清空当前结果',en:'Clear current results'},
  previewHelp:{
    zh:'点击行号可编辑或删除单条记录，可直接导出初稿或进入「AI 清洗」做精细化整理。',
    en:'Click a row number to edit or delete a record. Export drafts directly or refine in "AI Clean".'
  },
  previewGridAria:{zh:'数据预览，可横向滚动',en:'Data preview, horizontally scrollable'},
  perPageLabel:{zh:'每页',en:'Per page'},
  prevPageAria:{zh:'上一页',en:'Previous page'},
  nextPageAria:{zh:'下一页',en:'Next page'},
  exportCsv:{zh:'导出 CSV',en:'Export CSV'},
  exportXlsx:{zh:'导出 Excel',en:'Export Excel'},
  nextCleanPrompt:{zh:'需要去重、格式统一或精细整理？',en:'Need deduplication, formatting, or cleanup?'},
  goAiClean:{zh:'下一步：AI 清洗 →',en:'Next: AI Clean →'},
  countItems:{zh:'{n} 条',en:'{n} rows'},

  // Tab 4: AI Clean
  aiCleanTitle:{zh:'数据清洗与精细化',en:'AI Data Cleaning & Refinement'},
  aiCleanGuide:{
    zh:'在导出初稿的基础上，交由 AI 对当前表格进行<strong>去重、格式规范化、字段拆分、翻译或剔除无效行</strong>。',
    en:'Let AI <strong>deduplicate, normalize formats, split columns, translate, or remove invalid rows</strong> from your draft table.'
  },
  cleanEmpty:{
    zh:'当前暂无待清洗数据，请先在「智能采表」或「AI 制表」获取初稿。',
    en:'No draft data to clean yet. Collect or generate a table first.'
  },
  cleanPromptLabel:{zh:'清洗与精加工要求',en:'Cleaning Instructions'},
  cleanUndoBtn:{zh:'清除清洗结果',en:'Clear Cleaned Result'},
  cleanPromptPlaceholder:{
    zh:'例如：去除重复行和空行；把价格统一成纯数字；把英文星级转为 1-5 数字；把列名和内容整理成规范中文。',
    en:'e.g. Remove duplicate/empty rows; normalize prices to numbers; split address into city & state; standardize column names.'
  },
  cleanPresetsAria:{zh:'常用清洗指令',en:'Cleaning presets'},
  chipClean1Label:{zh:'去重与去空行',en:'Deduplicate & Trim'},
  chipClean1Prompt:{zh:'去除重复记录和空白无意义行，并规范化列名',en:'Remove duplicate and empty rows, and standardize column names'},
  chipClean2Label:{zh:'价格纯数字',en:'Numeric Prices'},
  chipClean2Prompt:{zh:'统一提取价格中的纯数字并保留两位小数，货币单位标在列名中',en:'Extract numeric prices with 2 decimals and note currency in the column header'},
  chipClean3Label:{zh:'评分转数字',en:'Numeric Ratings'},
  chipClean3Prompt:{zh:'把评分（如 Three、4.5星）统一规范为 1~5 的纯数字',en:'Normalize ratings (e.g. Three, 4.5 stars) to numbers from 1 to 5'},
  chipClean4Label:{zh:'规范化中文',en:'Translate / Standardize'},
  chipClean4Prompt:{zh:'将表头与文本内容统一翻译或规范化为简洁中文',en:'Translate and standardize column headers and text into clear English'},
  chipClean5Label:{zh:'电话与省市拆分',en:'Split Phone & City'},
  chipClean5Prompt:{zh:'统一电话号码格式，并从地址列拆出省份和城市两列',en:'Standardize phone numbers and split addresses into City and State/Province columns'},
  aiCleanRunBtn:{zh:'AI 执行清洗',en:'Run AI Clean'},
  cleanResultTitle:{zh:'清洗后结果',en:'Cleaned Result'},
  cleanGridAria:{zh:'清洗后数据预览',en:'Cleaned data preview'},
  exportCleanCsv:{zh:'导出清洗 CSV',en:'Export Cleaned CSV'},
  exportCleanXlsx:{zh:'导出清洗 Excel',en:'Export Cleaned Excel'},

  // Modals
  closeAria:{zh:'关闭',en:'Close'},
  rowDeleteBtn:{zh:'删除此行',en:'Delete Row'},
  rowSaveBtn:{zh:'保存修改',en:'Save Changes'},
  settingsTitle:{zh:'连接设置',en:'Connection Settings'},
  closeSettingsAria:{zh:'关闭设置',en:'Close settings'},
  aiConfigLegend:{zh:'AI 模型配置',en:'AI Model Configuration'},
  providerLabel:{zh:'服务商',en:'Provider'},
  providerQwen:{zh:'通义千问（阿里云百炼）',en:'Qwen (Alibaba Cloud)'},
  providerZhipu:{zh:'智谱 GLM',en:'Zhipu GLM'},
  providerSiliconflow:{zh:'硅基流动（SiliconFlow）',en:'SiliconFlow'},
  providerOllama:{zh:'Ollama（本地模型）',en:'Ollama (Local)'},
  providerCustom:{zh:'自定义兼容接口（OpenAI 格式）',en:'Custom OpenAI-Compatible API'},
  presetLabel:{zh:'模型',en:'Model Preset'},
  endpointLabel:{zh:'接口地址',en:'API Endpoint'},
  modelIdLabel:{zh:'模型 ID',en:'Model ID'},
  modelIdPlaceholder:{zh:'例如 gpt-4o-mini 或 qwen2.5:7b',en:'e.g. gpt-4o-mini or qwen2.5:7b'},
  showBtn:{zh:'显示',en:'Show'},
  hideBtn:{zh:'隐藏',en:'Hide'},
  testAiBtn:{zh:'测试 AI 连接',en:'Test Connection'},
  saveSettingsBtn:{zh:'保存设置',en:'Save Settings'},

  // Common JS runtime messages
  customModelOpt:{zh:'手动输入其他模型 ID…',en:'Enter custom model ID…'},
  keyOptionalPlaceholder:{zh:'本地模型可留空',en:'Optional for local models'},
  settingsSaved:{zh:'设置已保存',en:'Settings saved'},
  working:{zh:'处理中…',en:'Working…'},
  errNoTab:{zh:'请先打开要处理的网页',en:'Please open a webpage first'},
  errUnsupportedPage:{zh:'此页面不支持提取。请切换到普通网页，再点击 Chrome 工具栏里的本扩展图标。',en:'This page cannot be scraped. Switch to a regular webpage and click the extension icon.'},
  errNoPagePerm:{zh:'请在 Chrome 工具栏右键点击扩展图标，选择「可读取和更改网站数据」→「在所有网站上」，再重试。Chrome 内置页面和应用商店无法读取。',en:'Right-click the extension icon -> "This can read and change site data" -> "On all sites", then retry. Chrome internal pages cannot be accessed.'},
  errHttpsOrigin:{zh:'连接地址须使用 HTTPS，或使用 localhost 调试',en:'Endpoint must use HTTPS (or HTTP on localhost)'},
  errNoOriginPerm:{zh:'Chrome 未授予 {host} 的访问权限。请将扩展的网站访问权限设为「在所有网站上」。',en:'Chrome has not granted access to {host}. Set site access to "On all sites".'},
  errConnExpired:{zh:'连接已失效，请重新授权或更新凭据',en:'Authentication expired. Please re-authorize or update your API key.'},
  errHttpStatus:{zh:'服务返回 {status}：{body}',en:'Server returned {status}: {body}'},
  errNeedEndpointModel:{zh:'请填写接口地址和模型 ID',en:'Please enter API Endpoint and Model ID'},
  errInvalidEndpoint:{zh:'接口地址格式无效',en:'Invalid API Endpoint URL'},
  errNeedKey:{zh:'请输入 API Key',en:'Please enter your API Key'},
  errCredentialField:{zh:'请在 API Key 栏填写凭据',en:'Please put credentials in the API Key field'},
  errEmptyModel:{zh:'模型没有返回可用内容',en:'Model returned empty content'},
  errBadJson:{zh:'模型已响应，但返回内容不是有效 JSON',en:'Model responded, but output was not valid JSON'},
  testingAi:{zh:'正在测试当前填写的配置…',en:'Testing current configuration…'},
  testAiPrompt:{zh:'返回 JSON 对象 {"ok":true}，用于连通性测试。',en:'Return JSON object {"ok":true} for connectivity check.'},
  testAiBadOk:{zh:'接口已响应，但模型未返回预期的 JSON',en:'Endpoint responded, but did not return expected JSON'},
  testAiSuccess:{zh:'AI 连接成功。点击保存设置后即可使用。',en:'Connection successful! Click Save Settings to apply.'},

  // Panel JS runtime messages
  statusRestoredAuto:{zh:'已恢复自动识别模式',en:'Restored auto-detection mode'},
  statusClearedPager:{zh:'已取消分页按钮锁定，将自动识别下一页',en:'Cleared pinned next button; will auto-detect pagination'},
  statusClearedResults:{zh:'已清空当前采集结果',en:'Cleared current results'},
  statusResetAll:{zh:'已一键重置，可针对当前网页重新开始',en:'Reset complete. Ready for the current page'},
  statusClearedClean:{zh:'已清除清洗结果，可基于初稿重新清洗',en:'Cleared cleaned result. Ready to re-clean from draft'},
  colField:{zh:'字段 {n}',en:'Field {n}'},
  colText:{zh:'文本',en:'Text'},
  colLink:{zh:'链接',en:'Link'},
  colDetail:{zh:'详情内容',en:'Details'},
  colCol:{zh:'列 {n}',en:'Col {n}'},
  colNewField:{zh:'新字段 {n}',en:'Field {n}'},
  colUnnamed:{zh:'未命名列',en:'Unnamed'},
  colNamePlaceholder:{zh:'列名',en:'Column name'},
  deleteColTitle:{zh:'删除此列',en:'Delete column'},
  srcPart:{zh:'第{n}段{h}: {p}',en:'Part {n}{h}: {p}'},
  srcEmpty:{zh:'(空)',en:'(empty)'},
  srcAutoPrice:{zh:'自动提取 · 价格',en:'Auto · Price'},
  srcAutoRating:{zh:'自动提取 · 评分',en:'Auto · Rating'},
  srcAutoPhone:{zh:'自动提取 · 电话',en:'Auto · Phone'},
  srcAutoEmail:{zh:'自动提取 · 邮箱',en:'Auto · Email'},
  srcAutoUrl:{zh:'自动提取 · 链接 (URL)',en:'Auto · Link (URL)'},
  srcTitle:{zh:'首段文本 (标题)',en:'First Part (Title)'},
  srcText:{zh:'整条卡片原文',en:'Full Card Text'},
  errDetectFirst:{zh:'请先识别当前页或点选样本',en:'Please click "Detect Page" or "Pick Sample" first'},
  ariaViewCleanRow:{zh:'查看第 {n} 条清洗记录',en:'Inspect cleaned row {n}'},
  ariaViewRow:{zh:'查看第 {n} 条记录',en:'Inspect row {n}'},
  editRowTitle:{zh:'编辑第 {n} 条记录',en:'Edit Row {n}'},
  statusRowSaved:{zh:'已保存第 {n} 条记录的修改',en:'Saved changes to row {n}'},
  statusRowDeleted:{zh:'已删除第 {n} 条记录',en:'Deleted row {n}'},
  errCantReadPage:{zh:'无法读取当前网页',en:'Unable to read the current webpage'},
  statusDetailProgress:{zh:'第 {r} 页 · 正在抓取第 {i}/{total} 条详情…',en:'Page {r} · Fetching detail {i}/{total}…'},
  reasonModalClose:{zh:'详情弹窗未能自动关闭，已暂停（可手动关闭后点「继续采集」）',en:'Detail modal failed to auto-close. Paused (close it manually and click Resume).'},
  statusScanProgress:{zh:'{prefix}，累计 {n} 条',en:'{prefix}, {n} collected'},
  scanPages:{zh:'已扫描 {r} 页',en:'Scanned {r} pages'},
  scanRounds:{zh:'已扫描 {r} 轮',en:'Scanned {r} rounds'},
  reasonAiLimit:{zh:'已达到本次 AI 识别上限',en:'Reached AI pagination detection limit'},
  statusAiPager:{zh:'AI 正在识别分页控件，已采集 {n} 条…',en:'AI detecting pagination, {n} collected…'},
  reasonAiPagerFail:{zh:'AI 分页识别失败：{msg}',en:'AI pagination failed: {msg}'},
  reasonVisited:{zh:'下一页已访问过',en:'Next page already visited'},
  errCrossOrigin:{zh:'页面跳转到其他站点，已停止采集',en:'Page navigated to another site; collection stopped'},
  errLoginGate:{zh:'检测到登录或安全验证跳转，已自动暂停并保留当前数据',en:'Login or security check detected; paused with current data saved'},
  errRateLimit:{zh:'检测到频率限制或人机验证，已自动暂停并保留当前数据',en:'Rate limit or CAPTCHA detected; paused with current data saved'},
  reasonAlreadyLast:{zh:'当前已是最后一页（如需全量请先切回第 1 页）',en:'Already on the last page (go to Page 1 for full scrape)'},
  reasonLastPage:{zh:'已到最后一页',en:'Reached the last page'},
  reasonNoPager:{zh:'没有识别到可用的分页控件',en:'No usable next-page control found'},
  reasonPagerTimeoutManual:{zh:'第 {r} 页翻页等待超时（接口较慢或无法继续翻页）',en:'Page {r} timed out waiting for next page'},
  reasonPagerTimeoutAuto:{zh:'等待下一页超时或列表没有变化',en:'Timed out waiting for next page or list did not change'},
  reasonBottom:{zh:'已到底，未发现新记录',en:'Reached bottom; no new records found'},
  statusDetectedAndMatched:{zh:'已识别 {n} 条记录，AI 已自动匹配 {m} 个字段',en:'Detected {n} records; AI matched {m} fields'},
  statusPaused:{zh:'已暂停，保留 {n} 条记录（可点「继续采集」）',en:'Paused with {n} records (click Resume to continue)'},
  statusDone:{zh:'已完成采集 · {n} 条{r}',en:'Done · {n} records{r}'},
  statusNoListFound:{zh:'未找到重复记录，请点选样本',en:'No repeated list found; try Pick Sample'},
  statusPickSample:{zh:'请在原网页点击一条样本记录（按 Esc 取消）',en:'Click a sample item on the page (Esc to cancel)'},
  statusCancelSample:{zh:'已取消点选样本',en:'Cancelled sample picking'},
  statusPickNext:{zh:'请在原网页点击「下一页」或 > 按钮（按 Esc 取消）',en:'Click the Next or > button on the page (Esc to cancel)'},
  statusPinnedNext:{zh:'已锁定「下一页」按钮，请确认页数后点击「② 开始自动翻页」',en:'Pinned Next button. Click "② Start Pagination" when ready'},
  statusCancelNext:{zh:'已取消点选下一页',en:'Cancelled next-button picking'},
  statusAiMatching:{zh:'AI 正在分析样本并匹配字段…',en:'AI analyzing samples and matching fields…'},
  errAiNoRules:{zh:'AI 未返回字段规则',en:'AI returned no field rules'},
  errAiNoValidRules:{zh:'AI 未返回可用字段规则',en:'AI returned no valid field rules'},
  statusAiMatched:{zh:'AI 已匹配 {n} 个字段',en:'AI matched {n} fields'},
  statusAiDiagnosing:{zh:'AI 正在诊断当前网页结构…',en:'AI diagnosing current page structure…'},
  errNoProfile:{zh:'未能读取当前网页信息',en:'Unable to read current page structure'},
  statusAiDiagnosed:{zh:'AI 页面诊断完成',en:'AI page diagnosis complete'},
  statusReadingPage:{zh:'正在读取当前网页内容…',en:'Reading current webpage content…'},
  errNoPageContent:{zh:'未能从当前网页读取到有效内容',en:'No readable content found on this page'},
  statusAiGenerating:{zh:'AI 正在整合页面信息并生成表格…',en:'AI synthesizing page info into a table…'},
  errAiNoTable:{zh:'AI 未能从当前页面整理出有效的表格数据',en:'AI could not extract a valid table from this page'},
  errAiEmptyTable:{zh:'AI 返回的表格为空',en:'AI returned an empty table'},
  statusAiGenerated:{zh:'AI 已整合生成 {n} 条记录{trunc}，可直接预览或导出',en:'AI generated {n} rows{trunc}, ready to preview or export'},
  statusTruncated:{zh:'（页面较长，已基于前 24,000 字整理）',en:' (long page; based on first 24,000 chars)'},
  errNoCleanData:{zh:'当前没有待清洗的数据',en:'No data available to clean'},
  errNoCleanRows:{zh:'当前表格没有数据行',en:'Current table has no data rows'},
  statusAiCleaningBatch:{zh:'AI 正在清洗数据（第 {i}/{total} 批）…',en:'AI cleaning data (batch {i}/{total})…'},
  statusAiCleaning:{zh:'AI 正在清洗数据…',en:'AI cleaning data…'},
  errAiCleanBad:{zh:'AI 未返回有效清洗结果',en:'AI returned invalid cleaning output'},
  errAiCleanEmpty:{zh:'清洗后结果为空，请调整清洗条件',en:'Cleaned result is empty; adjust your instructions'},
  statusAiCleanDone:{zh:'AI 清洗完成（共 {n} 条），可在下方预览或直接导出',en:'AI cleaning complete ({n} rows). Preview or export below'},
  errNoExportRows:{zh:'没有可导出的记录',en:'No records to export'},
  statusCsvReady:{zh:'CSV 文件已生成并开始下载',en:'CSV generated and downloading'},
  excelContSuffix:{zh:'_续{k}',en:'_part{k}'},
  sheetName:{zh:'网页提表',en:'TableScout'},
  statusExcelSplit:{zh:'Excel 已生成（超长列已自动分列续写）',en:'Excel generated (oversized cells split into extra columns)'},
  statusExcelReady:{zh:'Excel 文件已生成并开始下载',en:'Excel generated and downloading'},
  fileDraftCsv:{zh:'网页提表.csv',en:'table-scout.csv'},
  fileDraftXlsx:{zh:'网页提表.xlsx',en:'table-scout.xlsx'},
  fileCleanCsv:{zh:'网页提表_已清洗.csv',en:'table-scout-cleaned.csv'},
  fileCleanXlsx:{zh:'网页提表_已清洗.xlsx',en:'table-scout-cleaned.xlsx'},
};

export function t(key,vars={}){
  const entry=DICT[key];
  let str=entry?(entry[LANG]??entry.zh):key;
  for(const [k,v] of Object.entries(vars)) str=str.replaceAll(`{${k}}`,String(v));
  return str;
}

export function applyI18n(root=document){
  if(root===document && document.documentElement) document.documentElement.lang=IS_ZH?'zh-CN':'en';
  for(const el of root.querySelectorAll('[data-i18n]')) el.textContent=t(el.dataset.i18n);
  for(const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML=t(el.dataset.i18nHtml);
  for(const el of root.querySelectorAll('[data-i18n-placeholder]')) el.placeholder=t(el.dataset.i18nPlaceholder);
  for(const el of root.querySelectorAll('[data-i18n-title]')) el.title=t(el.dataset.i18nTitle);
  for(const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label',t(el.dataset.i18nAria));
  for(const el of root.querySelectorAll('[data-i18n-prompt]')) el.dataset.prompt=t(el.dataset.i18nPrompt);
  for(const el of root.querySelectorAll('[data-i18n-clean]')) el.dataset.clean=t(el.dataset.i18nClean);
}
