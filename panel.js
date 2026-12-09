import {$,button,setStatus,current,run,settings,ai,hasAiConfig,download,sheets} from './common.js';
import {pick,extract,pageDigest,readRowDetailText,inspectPageProfile} from './extract.js';

// 顶级 Tab 切换
function switchTab(name){
  for(const tab of document.querySelectorAll('.app-tab[data-tab]')){
    const active=tab.dataset.tab===name;
    tab.classList.toggle('active',active);
    tab.setAttribute('aria-selected',String(active));
  }
  for(const pane of document.querySelectorAll('.tab-pane[data-tab-pane]')){
    pane.hidden=pane.dataset.tabPane!==name;
  }
}

for(const tab of document.querySelectorAll('.app-tab[data-tab]')){
  tab.onclick=()=>switchTab(tab.dataset.tab);
}
$('go-result').onclick=()=>switchTab('result');
$('batch-view-result').onclick=()=>switchTab('result');
$('go-ai-clean').onclick=()=>switchTab('ai-clean');
$('empty-go-collect').onclick=()=>switchTab('collect');
$('empty-go-ai').onclick=()=>switchTab('ai-table');

for(const chip of document.querySelectorAll('.chip-preset')){
  chip.onclick=()=>{
    $('ai-table-prompt').value=chip.dataset.prompt||'';
    $('ai-table-prompt').focus();
  };
}

for(const chip of document.querySelectorAll('.chip-clean')){
  chip.onclick=()=>{
    $('ai-clean-prompt').value=chip.dataset.clean||'';
    $('ai-clean-prompt').focus();
  };
}

let records=[],headings=[],rules=[],sample=false,sourceId,sourceOrigin='';
let pinnedPager=null,pinnedPagerTabId=null;
let cleanedTable=null;
let collectMode='next';
let previewPage=0;

function paceRange(){
  const mode=$('pace')?.value||'normal';
  if(mode==='fast') return [300,600];
  if(mode==='slow') return [2500,4500];
  return [1000,2200];
}

function abortableDelay(ms, signal){
  return new Promise(resolve=>{
    if(signal?.aborted){resolve();return;}
    const done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',done);resolve();};
    const timer=setTimeout(done,ms);
    signal?.addEventListener('abort',done,{once:true});
  });
}

function humanDelay(signal){
  const [min,max]=paceRange();
  const ms=Math.floor(min+Math.random()*(max-min));
  return abortableDelay(ms,signal);
}

const riskUrlRe=/(?:^|[/?#&])(login|signin|passport|captcha|verify|waf|challenge|sec-check)\b/i;
const riskTextRe=/访问过于频繁|请求过于频繁|操作太快|请完成验证|安全验证|滑动验证|拖动滑块|人机验证|429 too many requests/i;

const email=/(?:[\w.+-]+)@(?:[\w-]+\.)+[a-z]{2,}/i;
const phone=/(?:\+\d[\d ().-]{6,}\d|\b1[3-9]\d{9}\b|\b0\d{2,3}[- ]?\d{7,8}\b|\b(?:\(\d{3}\)|\d{3})[- .]\d{3}[- .]\d{4}\b)/;
const contact=(row,re)=>[...row.links,row.text,row.detail||''].join(' ').match(re)?.[0]||'';

function syncSampleBadge(){
  const badge=$('sample-badge');
  badge.dataset.mode=sample?'sample':'auto';
  badge.textContent=sample?'已锁定样本 ×':'自动识别';
  badge.title=sample?'点击恢复自动识别':'当前使用页面结构自动识别';
}
syncSampleBadge();

$('sample-badge').onclick=()=>{
  if(!sample) return;
  sample=false;
  syncSampleBadge();
  setStatus('已恢复自动识别模式');
};

function syncPagerBadge(){
  const pinned=Boolean(pinnedPager);
  const setup=$('pager-setup');
  const badge=$('pager-badge');
  setup.classList.toggle('is-pinned',pinned);
  $('pager-hint').textContent=pinned?'已锁定分页按钮，点击下方「② 开始自动翻页」即可开采':'建议先点选网页上的 > 或「下一页」按钮，翻页更稳';
  $('pick-next-label').textContent=pinned?'重新点选':'点选下一页';
  const aiHint=$('ai-pagination-row')?.querySelector('small');
  if(aiHint) aiHint.textContent=pinned?'已锁定分页按钮，将优先使用点选按钮':'未点选或翻页无效时由 AI 兜底';
  badge.hidden=collectMode==='scroll'||!pinned;
  if(pinned){
    badge.dataset.mode='sample';
    badge.textContent='已锁定分页 ×';
    badge.title='点击清除已锁定的下一页按钮';
  }
}

$('pager-badge').onclick=()=>{
  if(!pinnedPager) return;
  pinnedPager=null;
  pinnedPagerTabId=null;
  syncPagerBadge();
  setStatus('已取消分页按钮锁定，将自动识别下一页');
};

function renderRules(){
  const box=$('active-rules');
  box.replaceChildren();
  if(!rules.length){
    box.hidden=true;
    return;
  }
  const label=document.createElement('span');
  label.textContent='已匹配字段：';
  box.append(label);
  rules.forEach((rule,idx)=>{
    const tag=document.createElement('span');
    tag.className='rule-tag';
    const text=document.createElement('span');
    text.textContent=rule.name;
    const del=document.createElement('button');
    del.type='button';
    del.className='rule-tag-del';
    del.textContent='×';
    del.title='移除该字段';
    del.onclick=()=>{
      rules.splice(idx,1);
      renderRules();
      render();
    };
    tag.append(text,del);
    box.append(tag);
  });
  box.hidden=false;
}

// 采集模式切换
const modeLabels={
  next:'② 开始自动翻页',
  scroll:'开始滚动加载'
};

let batchState='idle';
function syncBatchState(state){
  batchState=state;
  const resumeBtn=$('batch-resume');
  const startBtn=$('batch-start');
  const viewBtn=$('batch-view-result');
  const actions=$('batch-actions');
  if(!resumeBtn||!startBtn||!viewBtn||!actions) return;

  resumeBtn.hidden=state!=='paused';
  viewBtn.hidden=state!=='done';
  actions.classList.toggle('single-action',state==='idle');

  if(state==='idle'){
    startBtn.className='btn-primary btn-block';
    $('batch-start-label').textContent=modeLabels[collectMode];
  }else if(state==='paused'){
    startBtn.className='btn-secondary';
    $('batch-start-label').textContent='重新开始';
  }else{
    startBtn.className='btn-secondary';
    $('batch-start-label').textContent='重新采集';
    $('batch-view-label').textContent=`查看与导出 (${records.length} 条) →`;
  }
  const jumpBar=$('collect-result-banner');
  if(jumpBar) jumpBar.hidden=state==='done' || !records.length;
}

function setCollectMode(mode){
  collectMode=mode;
  for(const btn of document.querySelectorAll('.seg-btn[data-collect-mode]')){
    const active=btn.dataset.collectMode===mode;
    btn.classList.toggle('active',active);
    btn.setAttribute('aria-pressed',String(active));
  }
  $('batch-start-label').textContent=modeLabels[mode];
  const isScroll=mode==='scroll';
  $('ai-pagination').disabled=isScroll;
  $('ai-pagination-row').classList.toggle('is-disabled',isScroll);
  $('pager-setup').hidden=isScroll;
  $('page-param-fold').hidden=isScroll;
  syncBatchState('idle');
  syncPagerBadge();
}

for(const btn of document.querySelectorAll('.seg-btn[data-collect-mode]')){
  btn.onclick=()=>setCollectMode(btn.dataset.collectMode);
}
setCollectMode('next');

// 清空结果
$('clear-data').onclick=()=>{
  records=[];
  headings=[];
  rules=[];
  cleanedTable=null;
  previewPage=0;
  syncBatchState('idle');
  renderRules();
  render();
  setStatus('已清空当前采集结果');
};

// 顶部一键重置
$('reset-all').onclick=async()=>{
  records=[];
  headings=[];
  rules=[];
  cleanedTable=null;
  sample=false;
  pinnedPager=null;
  pinnedPagerTabId=null;
  sourceId=undefined;
  sourceOrigin='';
  previewPage=0;
  syncBatchState('idle');
  $('fields').value='';
  $('ai-table-prompt').value='';
  $('ai-clean-prompt').value='';
  $('page-param').value='';
  $('advisor-result').hidden=true;
  syncSampleBadge();
  syncPagerBadge();
  renderRules();
  render();
  try{
    const tab=await current();
    $('source').textContent=tab.title||tab.url||'准备就绪 · 打开任意网页开始';
  }catch{
    $('source').textContent='准备就绪 · 打开任意网页开始';
  }
  switchTab('collect');
  setStatus('已一键重置，可针对当前网页重新开始');
};

$('ai-clean-undo').onclick=()=>{
  if(!cleanedTable) return;
  cleanedTable=null;
  renderCleanResult();
  setStatus('已清除清洗结果，可基于初稿重新清洗');
};

function localRules(){
  return $('fields').value.split(/[、,，;；\n]+/).map(x=>x.trim()).filter(Boolean).slice(0,24).map(name=>{
    const matching=headings.findIndex(heading=>heading.toLowerCase()===name.toLowerCase());
    const match=Object.entries({email:/邮箱|邮件|email/i,phone:/电话|手机|phone/i,url:/网址|链接|url/i,rating:/评分|rating/i,price:/价格|price/i,title:/商家名|名称|标题|name|title/i}).find(([,re])=>re.test(name));
    return {name,kind:matching>=0?'part':match?.[0]||'unknown',index:matching};
  });
}

function value(row,rule){
  if(row.overrides && Object.prototype.hasOwnProperty.call(row.overrides,rule.name)) return row.overrides[rule.name];
  const {kind,index}=rule;
  if(kind==='part') return row.parts[index]||'';
  if(kind==='email') return contact(row,email);
  if(kind==='phone') return contact(row,phone);
  if(kind==='url') return row.links.find(link=>link.startsWith('http'))||'';
  if(kind==='rating') return row.text.match(/(?:评分|rating)[:： ]*(\d(?:\.\d+)?)|(\d(?:\.\d+)?)\s*(?:分|星|★)/i)?.slice(1).find(Boolean)||'';
  if(kind==='price') return row.text.match(/(?:[¥￥$€£]\s*[\d,.]+|[\d,.]+\s*元)/)?.[0]||'';
  if(kind==='title') return row.parts[0]||'';
  if(kind==='detail') return row.detailText||'';
  if(kind==='text') return row.text;
  return '';
}

function effectiveRules(){
  let base;
  if(rules.length) base=rules;
  else{
    const selected=localRules();
    if(selected.length) base=selected;
    else{
      const hasParts=records.some(row=>row.parts.length);
      base=hasParts
        ?Array.from({length:records.reduce((width,row)=>Math.max(width,row.parts.length),headings.length)},(_,index)=>({name:headings[index]||'字段 '+(index+1),kind:'part',index}))
        :[{name:'文本',kind:'text'},{name:'链接',kind:'url'}];
    }
  }
  if(records.some(r=>r.detailText) && !base.some(r=>r.kind==='detail')){
    return [...base,{name:'详情内容',kind:'detail'}];
  }
  return base;
}

function data(){
  const effective=effectiveRules();
  const result=[effective.map(rule=>rule.name)];
  for(const row of records){
    result.push(effective.map(rule=>value(row,rule)));
  }
  return result;
}

function renderFieldEditor(){
  const editor=$('field-editor');
  const list=$('field-editor-list');
  if(editor.hidden) return;
  list.replaceChildren();
  if(!records.length){
    const tip=document.createElement('p');
    tip.className='hint';
    tip.textContent='请先点击上方「识别当前页」或「点选样本」获取样本后再编辑列映射。';
    list.append(tip);
    return;
  }
  if(!rules.length) rules=effectiveRules().map(r=>({...r}));
  const sampleRow=records[0]||{parts:[],text:'',links:[]};
  const maxParts=Math.max(sampleRow.parts.length,headings.length,...rules.filter(r=>r.kind==='part').map(r=>r.index+1));
  const sources=[];
  for(let i=0;i<maxParts;i++){
    const preview=(sampleRow.parts[i]||'').slice(0,20);
    const h=headings[i]?headings[i]+' · ':'';
    sources.push({val:'part:'+i,label:`第${i+1}段${h?'('+h.slice(0,-3)+')':''}: ${preview||'(空)'}`});
  }
  sources.push(
    {val:'price',label:'自动提取 · 价格'},
    {val:'rating',label:'自动提取 · 评分'},
    {val:'phone',label:'自动提取 · 电话'},
    {val:'email',label:'自动提取 · 邮箱'},
    {val:'url',label:'自动提取 · 链接 (URL)'},
    {val:'title',label:'首段文本 (标题)'},
    {val:'text',label:'整条卡片原文'}
  );
  rules.forEach((rule,idx)=>{
    const rowEl=document.createElement('div');
    rowEl.className='field-editor-row';
    const nameInput=document.createElement('input');
    nameInput.value=rule.name;
    nameInput.placeholder='列名';
    nameInput.oninput=()=>{
      rule.name=nameInput.value.trim()||'列 '+(idx+1);
      renderRules();
      render();
    };
    const srcSelect=document.createElement('select');
    for(const s of sources){
      const opt=document.createElement('option');
      opt.value=s.val;
      opt.textContent=s.label;
      srcSelect.append(opt);
    }
    const curVal=rule.kind==='part'?'part:'+rule.index:rule.kind;
    if([...srcSelect.options].some(o=>o.value===curVal)) srcSelect.value=curVal;
    srcSelect.onchange=()=>{
      const v=srcSelect.value;
      if(v.startsWith('part:')){rule.kind='part';rule.index=Number(v.slice(5));}
      else{rule.kind=v;delete rule.index;}
      renderRules();
      render();
    };
    const delBtn=document.createElement('button');
    delBtn.type='button';
    delBtn.className='field-editor-del';
    delBtn.textContent='×';
    delBtn.title='删除此列';
    delBtn.onclick=()=>{
      rules.splice(idx,1);
      renderFieldEditor();
      renderRules();
      render();
    };
    rowEl.append(nameInput,srcSelect,delBtn);
    list.append(rowEl);
  });
}

$('toggle-field-editor').onclick=()=>{
  const editor=$('field-editor');
  const nextHidden=!editor.hidden;
  editor.hidden=nextHidden;
  $('toggle-field-editor').setAttribute('aria-expanded',String(!nextHidden));
  if(!nextHidden) renderFieldEditor();
};

$('add-field-col').onclick=()=>{
  if(!records.length){setStatus('请先识别当前页或点选样本',{error:true});return;}
  if(!rules.length) rules=effectiveRules().map(r=>({...r}));
  rules.push({name:'新字段 '+(rules.length+1),kind:'part',index:0});
  renderFieldEditor();
  renderRules();
  render();
};

$('preview-size').onchange=()=>{previewPage=0;render();};
$('preview-prev').onclick=()=>{previewPage--;render();};
$('preview-next').onclick=()=>{previewPage++;render();};
$('row-detail').addEventListener('close',()=>{
  const rowButton=$('row-detail').returnTo;
  if(rowButton?.isConnected) rowButton.focus();
  else if(!$('preview-grid').hidden) $('preview-grid').focus();
});

function renderCleanResult(){
  const box=$('clean-result-box');
  const undo=$('ai-clean-undo');
  if(!cleanedTable || cleanedTable.length<2){
    box.hidden=true;
    undo.hidden=true;
    return;
  }
  const [columns,...rows]=cleanedTable;
  box.hidden=false;
  undo.hidden=false;
  $('clean-result-count').textContent=rows.length+' 条';
  const table=$('clean-preview-table');
  table.replaceChildren();
  table.classList.toggle('few-cols',columns.length<=2);
  const head=table.createTHead().insertRow();
  for(const title of ['#',...columns]){
    const th=document.createElement('th');
    th.scope='col';th.textContent=title;head.append(th);
  }
  const body=table.createTBody();
  for(let index=0;index<Math.min(rows.length,50);index++){
    const row=body.insertRow();
    const open=document.createElement('button');
    open.className='row-open';
    open.type='button';
    open.textContent=index+1;
    open.setAttribute('aria-label','查看第 '+(index+1)+' 条清洗记录');
    open.onclick=()=>showRow(columns,rows[index],index,open,'clean');
    row.insertCell().append(open);
    for(const cell of rows[index]){
      const td=row.insertCell();
      const text=document.createElement('span');
      text.className='cell-text';
      text.textContent=cell||'—';
      td.append(text);
    }
  }
}

function render(){
  const hasRecords=records.length>0;
  $('empty-state').hidden=hasRecords;
  $('preview').hidden=!hasRecords;
  $('tab-result-count').hidden=!hasRecords;
  $('tab-result-count').textContent=String(records.length);
  $('collect-result-banner').hidden=!hasRecords || batchState==='done';
  $('collect-result-summary').textContent='当前已有 '+records.length+' 条初稿记录';
  $('clean-empty-hint').hidden=hasRecords;
  $('clean-workspace').hidden=!hasRecords;
  $('clean-data-badge').hidden=!hasRecords;
  $('clean-data-badge').textContent=records.length+' 条';
  renderCleanResult();
  if(!$('field-editor').hidden) renderFieldEditor();
  if(!hasRecords) return;

  const [columns,...rows]=data();
  const size=Number($('preview-size').value);
  previewPage=Math.max(0,Math.min(previewPage,Math.ceil(rows.length/size)-1));
  const start=previewPage*size;
  const end=Math.min(start+size,rows.length);
  $('preview-count').textContent=rows.length+' 条';
  $('preview-grid').hidden=!rows.length;
  $('preview-pages').hidden=!rows.length;
  $('preview-range').textContent=(start+1)+'–'+end+' / '+rows.length;
  $('preview-prev').disabled=previewPage===0;
  $('preview-next').disabled=end>=rows.length;

  const table=$('preview-table');
  table.replaceChildren();
  table.classList.toggle('few-cols',columns.length<=2);
  if(!rows.length)return;
  const head=table.createTHead().insertRow();
  for(const title of ['#',...columns]){
    const th=document.createElement('th');
    th.scope='col';th.textContent=title;head.append(th);
  }
  const body=table.createTBody();
  for(let index=start;index<end;index++){
    const row=body.insertRow();
    const open=document.createElement('button');
    open.className='row-open';
    open.type='button';
    open.textContent=index+1;
    open.setAttribute('aria-label','查看第 '+(index+1)+' 条记录');
    open.onclick=()=>showRow(columns,rows[index],index,open,'raw');
    row.insertCell().append(open);
    for(const [column,cell] of rows[index].entries()){
      const td=row.insertCell();
      const text=document.createElement('span');
      text.className='cell-text';
      text.textContent=cell||'—';
      td.classList.toggle('long-cell',/消息|内容|摘要|正文|message|content|description/i.test(columns[column]));
      td.append(text);
    }
  }
  $('preview-grid').scrollTop=0;
}

let editingContext=null;

function showRow(columns,row,index,trigger,mode='raw'){
  const dialog=$('row-detail');
  $('row-title').textContent='编辑第 '+(index+1)+' 条记录';
  const fields=$('row-fields');
  fields.replaceChildren();
  editingContext={mode,index,columns,inputs:[]};
  for(const [i,column] of columns.entries()){
    const wrap=document.createElement('div');
    wrap.className='row-edit-item';
    const label=document.createElement('label');
    label.textContent=column;
    const input=document.createElement('textarea');
    input.rows=1;
    input.value=row[i]||'';
    wrap.append(label,input);
    fields.append(wrap);
    editingContext.inputs.push(input);
  }
  $('row-edit-actions').hidden=false;
  dialog.returnTo=trigger;
  dialog.showModal();
}

$('row-save').onclick=()=>{
  if(!editingContext) return;
  const nextVals=editingContext.inputs.map(el=>el.value);
  if(editingContext.mode==='clean' && cleanedTable){
    cleanedTable[editingContext.index+1]=nextVals;
    renderCleanResult();
  }else if(records[editingContext.index]){
    const effective=effectiveRules();
    const rec=records[editingContext.index];
    if(!rec.overrides) rec.overrides={};
    effective.forEach((rule,i)=>{
      const val=nextVals[i]??'';
      rec.overrides[rule.name]=val;
      if(rule.kind==='part') rec.parts[rule.index]=val;
    });
    render();
  }
  $('row-detail').close();
  setStatus('已保存第 '+(editingContext.index+1)+' 条记录的修改');
};

$('row-delete').onclick=()=>{
  if(!editingContext) return;
  const idx=editingContext.index;
  if(editingContext.mode==='clean' && cleanedTable){
    cleanedTable.splice(idx+1,1);
    renderCleanResult();
  }else{
    records.splice(idx,1);
    render();
  }
  $('row-detail').close();
  setStatus('已删除第 '+(idx+1)+' 条记录');
};

$('fields').onkeydown=e=>{
  if(e.key==='Enter' && !e.shiftKey){
    e.preventDefault();
    if(records.length) $('ai').click();
  }
};

async function collect(mode, tab, manualPager=null, resume=false){
  tab ||= await current();
  const prevSource=sourceId;
  const prevOrigin=sourceOrigin;
  sourceId=tab.id;
  $('source').textContent=tab.title||tab.url||'当前网页';
  const max=mode?Math.max(1,Math.min(50,Math.floor(Number($('limit').value)||1))):1;
  const stop=$('stop');
  const abort=new AbortController();
  stop.hidden=!mode;
  stop.disabled=false;
  stop.onclick=()=>{abort.abort();stop.disabled=true;};
  const seen=new Map();
  let rounds=0;
  let idle=0;
  let reason='';
  let endedNaturally=false;
  const visited=new Set();
  const pagerChoices=new Map();
  const delay=ms=>new Promise(resolve=>{
    if(abort.signal.aborted){resolve();return;}
    const done=()=>{clearTimeout(timer);abort.signal.removeEventListener('abort',done);resolve();};
    const timer=setTimeout(done,ms);
    abort.signal.addEventListener('abort',done,{once:true});
  });
  async function snapshot(){
    const result=await run(tab,extract,sample,'');
    if(!result)throw Error('无法读取当前网页');
    return result;
  }
  const rowKey=row=>JSON.stringify({text:row.text,parts:row.parts,links:row.links});
  function merge(result){
    const counts=new Map();
    const before=records.length;
    for(const row of result.rows){
      const key=rowKey(row);
      const count=(counts.get(key)||0)+1;
      counts.set(key,count);
      if(count>(seen.get(key)||0)){seen.set(key,count);records.push(row);}
    }
    return records.length-before;
  }
  try{
    const prevHeadings=JSON.stringify(headings);
    let result=await snapshot();
    sourceOrigin=new URL(result.url).origin;
    const canResume=resume && records.length && tab.id===prevSource && sourceOrigin===prevOrigin;
    if(canResume){
      for(const r of records){
        const k=rowKey(r);
        seen.set(k,(seen.get(k)||0)+1);
      }
      cleanedTable=null;
    }else{
      records=[];headings=result.headings;previewPage=0;cleanedTable=null;
      if(!mode || tab.id!==prevSource || sourceOrigin!==prevOrigin || JSON.stringify(headings)!==prevHeadings){
        rules=[];
        renderRules();
      }
    }
    for(let step=0;step<max;step++){
      if(abort.signal.aborted)break;
      rounds++;
      if(mode==='next'){
        if(await run(tab,extract,sample,'table-top')){
          merge(result);
          await delay(200);
          if(abort.signal.aborted)break;
          result=await snapshot();
        }
      }
      const pageStartIndex=records.length;
      const added=merge(result);
      if(mode==='next'){
        for(let scrollStep=0;scrollStep<40 && !abort.signal.aborted;scrollStep++){
          if(!(await run(tab,extract,sample,'table-scroll')))break;
          await delay(200);
          if(abort.signal.aborted)break;
          result=await snapshot();
          merge(result);
        }
        if(abort.signal.aborted)break;
        if(await run(tab,extract,sample,'table-top')){
          await delay(200);
          if(abort.signal.aborted)break;
          result=await snapshot();
          merge(result);
        }
      }
      visited.add(result.url);
      render();
      if(mode && $('collect-detail-col').checked){
        const curKeys=new Set(result.rows.map(rowKey));
        const pendingRows=records.filter(r=>!r.detailText && curKeys.has(rowKey(r)));
        for(let i=0;i<pendingRows.length;i++){
          if(abort.signal.aborted) break;
          if(i>0) await humanDelay(abort.signal);
          if(abort.signal.aborted) break;
          setStatus(`第 ${rounds} 页 · 正在抓取第 ${i+1}/${pendingRows.length} 条详情…`,{working:true});
          const detailRes=await run(tab,readRowDetailText,sample,pendingRows[i].text);
          if(detailRes?.ok && detailRes.detailText){
            pendingRows[i].detailText=detailRes.detailText;
            render();
          }
          if(detailRes?.closeFailed){
            reason='详情弹窗未能自动关闭，已暂停（可手动关闭后点「继续采集」）';
            break;
          }
        }
        if(reason) break;
      }
      if(abort.signal.aborted)break;
      setStatus((mode==='next'?'已扫描 '+rounds+' 页':'已扫描 '+rounds+' 轮')+'，累计 '+records.length+' 条',{working:Boolean(mode)});
      if(step+1===max || !mode)break;
      await humanDelay(abort.signal);
      if(abort.signal.aborted)break;
      const previous=result;
      const before=JSON.stringify(previous.rows);
      async function tryAiPager(){
        const candidates=await run(tab,extract,sample,'inspect-pager');
        if(!candidates?.length) return null;
        const signature=JSON.stringify(candidates);
        let choice=pagerChoices.get(signature);
        if(!pagerChoices.has(signature)){
          if(pagerChoices.size>=3){reason='已达到本次 AI 识别上限';return null;}
          setStatus('AI 正在识别分页控件，已采集 '+records.length+' 条…',{working:true});
          try{
            choice=await ai('从候选控件中选择最像下一页或加载更多的一项。只返回 {id, strategy}，strategy 必须原样使用候选项给出的 click、link 或 more。证据不足时返回 {id:null}。不要选择上一页、页码、翻到末页或其他操作。',{candidates},settings,abort.signal);
          }catch(error){reason='AI 分页识别失败：'+error.message;return null;}
          pagerChoices.set(signature,choice);
        }
        if(abort.signal.aborted) return null;
        const selected=candidates.find(candidate=>candidate.id===choice?.id&&candidate.strategy===choice.strategy);
        return selected?await run(tab,extract,sample,'ai-next',selected):null;
      }
      async function runActionAndWait(act){
        if(act?.url){
          if(visited.has(act.url)){reason='下一页已访问过';return false;}
          await chrome.tabs.update(tab.id,{url:act.url});
        }
        for(let attempt=0;attempt<(mode==='next'?36:8);attempt++){
          await delay(mode==='next'?400:300);
          if(abort.signal.aborted) return false;
          const active=await chrome.tabs.get(tab.id);
          if(active.url && new URL(active.url).origin!==new URL(previous.url).origin){
            throw Error('页面跳转到其他站点，已停止采集');
          }
          if(active.url && riskUrlRe.test(active.url) && !riskUrlRe.test(previous.url)){
            throw Error('检测到登录或安全验证跳转，已自动暂停并保留当前数据');
          }
          if(active.status==='loading')continue;
          try{result=await snapshot();}
          catch(error){
            if(!/frame|removed|bfcache|navigation/i.test(error.message))throw error;
            continue;
          }
          if(!result.rows.length && riskTextRe.test(active.title||'')){
            throw Error('检测到频率限制或人机验证，已自动暂停并保留当前数据');
          }
          if(result.rows.length && JSON.stringify(result.rows)!==before) return true;
        }
        return false;
      }
      let usedAiPager=false;
      let action=await run(tab,extract,sample,mode,$('page-param').value.trim(),manualPager);
      if(!action && mode==='next' && $('ai-pagination').checked){
        usedAiPager=true;
        action=await tryAiPager();
      }
      if(mode==='next' && (!action || action.end)){
        if(!reason) reason=action?.end?(rounds===1?'当前已是最后一页（如需全量请先切回第 1 页）':'已到最后一页'):'没有识别到可用的分页控件';
        break;
      }
      let changed=await runActionAndWait(action);
      if(abort.signal.aborted)break;
      if(mode==='next' && !changed && !reason && !usedAiPager && !manualPager && $('ai-pagination').checked){
        const aiAction=await tryAiPager();
        if(aiAction && !aiAction.end) changed=await runActionAndWait(aiAction);
      }
      if(abort.signal.aborted)break;
      if(mode==='next' && !changed){
        if(!reason) reason=manualPager?'第 '+rounds+' 页翻页等待超时（接口较慢或无法继续翻页）':'等待下一页超时或列表没有变化';
        break;
      }
      if(mode==='scroll'){
        idle=added||changed||action?0:idle+1;
        if(idle>=2){reason='已到底，未发现新记录';break;}
      }
    }
    endedNaturally=!abort.signal.aborted && (!reason || /最后一页|已到底/.test(reason));
    if(!mode && records.length){
      if(hasAiConfig() && !rules.length){
        try{
          await applyAiFieldMapping();
          setStatus(`已识别 ${records.length} 条记录，AI 已自动匹配 ${rules.length} 个字段`);
          return;
        }catch{}
      }
      if(!rules.length){
        rules=effectiveRules().map(r=>({...r}));
        renderRules();
      }
    }
    const finalMsg=abort.signal.aborted?'已暂停，保留 '+records.length+' 条记录（可点「继续采集」）':records.length?'已完成采集 · '+records.length+' 条'+(reason?' · '+reason:''):'未找到重复记录，请点选样本';
    setStatus(finalMsg,{working:false,error:!records.length&&!abort.signal.aborted});
  } finally {
    stop.hidden=true;
    stop.onclick=null;
    if(mode && records.length){
      syncBatchState(endedNaturally?'done':'paused');
    }else{
      syncBatchState('idle');
    }
    render();
  }
}

button('auto',async()=>{
  sample=false;
  syncSampleBadge();
  await collect();
});

button('pick',async()=>{
  const tab=await current();
  setStatus('请在原网页点击一条样本记录（按 Esc 取消）',{working:true});
  sample=await run(tab,pick);
  syncSampleBadge();
  if(sample) await collect(undefined,tab);
  else setStatus('已取消点选样本');
});

button('batch-start',async()=>{
  const tab=await current();
  const pager=collectMode==='next'&&pinnedPager&&pinnedPagerTabId===tab.id?pinnedPager:null;
  await collect(collectMode,tab,pager,false);
});

button('batch-resume',async()=>{
  const tab=await current();
  const pager=collectMode==='next'&&pinnedPager&&pinnedPagerTabId===tab.id?pinnedPager:null;
  await collect(collectMode,tab,pager,true);
});

button('pick-next',async()=>{
  const tab=await current();
  setStatus('请在原网页点击「下一页」或 > 按钮（按 Esc 取消）',{working:true});
  const pager=await run(tab,pick,'pager');
  if(pager){
    pinnedPager=pager;
    pinnedPagerTabId=tab.id;
    syncPagerBadge();
    setStatus('已锁定「下一页」按钮，请确认页数后点击「② 开始自动翻页」');
  } else {
    setStatus('已取消点选下一页');
  }
});

async function applyAiFieldMapping(){
  if(!records.length)throw Error('请先识别当前页或点选样本');
  setStatus('AI 正在分析样本并匹配字段…',{working:true});
  const fieldsText=$('fields').value.trim();
  const prompt=[
    '你是网页数据字段映射助手。请根据表头(columns)与样本(samples)返回 JSON 对象：{rules:[{name,kind,index}]}。',
    '规则要求：',
    '1. kind 只能是 part、email、phone、url、rating、price、title、text。',
    '2. 当字段对应表格/列表中的某一列时，优先使用 kind:"part"，index 必须严格对应 samples.parts 中的 index（从 0 开始的整数）。',
    '3. 如果用户指定了 fields，则按 fields 中的需求逐一匹配最合适的列或正则类型（email/phone/url/rating/price）。',
    '4. 如果用户未指定 fields（为空），请自动挑选所有有价值的业务字段：跳过空白列、纯勾选框列以及“操作/查看/编辑/删除”等按钮列；name 使用对应的表头名（若表头为空则根据样本内容推断准确可读的中文列名）。',
    '5. 最多返回 24 个字段，不要输出任何 JavaScript 或多余解释。'
  ].join('\n');
  const payload={
    fields:fieldsText,
    columns:headings.map((heading,index)=>({index,heading})),
    samples:records.slice(0,3).map(row=>({
      parts:row.parts.map((val,index)=>({index,value:val.slice(0,150)})),
      text:row.text.slice(0,500),
      links:row.links.slice(0,3)
    }))
  };
  const result=await ai(prompt,payload);
  if(!Array.isArray(result.rules))throw Error('AI 未返回字段规则');
  const valid=result.rules.slice(0,24).filter(rule=>rule&&typeof rule.name==='string'&&['part','email','phone','url','rating','price','title','text'].includes(rule.kind)&&(rule.kind!=='part'||Number.isInteger(rule.index)&&rule.index>=0&&rule.index<32));
  if(!valid.length)throw Error('AI 未返回可用字段规则');
  rules=valid;
  renderRules();
  render();
  setStatus('AI 已匹配 '+valid.length+' 个字段');
}

$('advisor-close').onclick=()=>{$('advisor-result').hidden=true;};

button('diagnose-page',async()=>{
  const tab=await current();
  $('source').textContent=tab.title||tab.url||'当前网页';
  setStatus('AI 正在诊断当前网页结构…',{working:true});
  const profile=await run(tab,inspectPageProfile);
  if(!profile) throw Error('未能读取当前网页信息');
  const prompt=[
    '你是网页数据采集顾问。请根据当前页面结构特征(profile)判断是否可提取，并给出简洁专业的操作建议与步骤。',
    '只输出 JSON 对象，格式严格为：',
    '{"extractable":true,"verdict":"简短结论如：可提取 · 推荐翻页采集","recommendedTab":"collect或ai-table","collectMode":"next或scroll","enableDetail":false,"summary":"1-2句通俗易懂的页面诊断说明","steps":["步骤1","步骤2","步骤3"]}',
    '约束与原则：',
    '1. summary 和 steps 中必须全部使用插件界面上的中文按钮名（如「智能采表」「AI 制表」「识别当前页」「点选样本」「翻页采集」「滚动加载」「点选下一页」「AI 识别字段」「同步采集查看/编辑详情」），绝对不要输出 scroll、next、collect、ai-table 等英文代码词，也不要机械播报 DOM 表格个数。',
    '2. 若有明显表格(tableCount>0 且 maxTableRows>=2)或重复卡片列表(maxCardCount>=3)，recommendedTab 为 "collect"；有分页控件(hasPager=true)则 collectMode 为 "next"（翻页采集），无分页控件则推荐 "scroll"（滚动加载）。',
    '3. 若是单篇文章、编辑/查看弹窗(hasModal)、详情页或混排页面（无明显多行表格和列表），recommendedTab 推荐 "ai-table"（AI 制表）。',
    '4. 若存在查看/详情/评论按钮(hasDetailButtons=true)，可在步骤中提醒按需开启「同步采集查看/编辑详情」。',
    '5. 若属于空白页、纯登录页或无内容页，extractable 设为 false 并说明原因。'
  ].join('\n');
  const advice=await ai(prompt,profile);
  $('advisor-verdict').textContent=advice.verdict||(advice.extractable===false?'暂不建议提取':'可提取');
  $('advisor-summary').textContent=advice.summary||'';
  const list=$('advisor-steps');
  list.replaceChildren();
  for(const s of (Array.isArray(advice.steps)?advice.steps.slice(0,5):[])){
    const li=document.createElement('li');
    li.textContent=String(s);
    list.append(li);
  }
  $('advisor-result').hidden=false;
  setStatus('AI 页面诊断完成');
});

button('ai',applyAiFieldMapping);

button('ai-generate-table',async()=>{
  const tab=await current();
  sourceId=tab.id;
  sourceOrigin=new URL(tab.url).origin;
  $('source').textContent=tab.title||tab.url||'当前网页';
  setStatus('正在读取当前网页内容…',{working:true});
  const digest=await run(tab,pageDigest);
  if(!digest || (!digest.text && !digest.links?.length)) throw Error('未能从当前网页读取到有效内容');
  const requirement=$('ai-table-prompt').value.trim();
  const prompt=[
    '你是专业网页信息整理与制表助手。请通读用户提供的网页摘要(title, url, description, text, links)，按需求整合成完整的二维结构化表格。',
    '只输出 JSON 对象，格式严格为：{"columns":["列名1","列名2",...],"rows":[["值1","值2",...],...]}。',
    '核心要求：',
    '1. 【必须完整提取】如果页面中包含多条同类条目（例如多个 [条目] 块、多行表格、多个商品/文章/联系人），必须把页面中出现的所有条目全部提取出来，绝对不要只提取第 1 条或前几条作为示例！',
    '2. columns 应简洁清晰（优先中文列名，2~10 列），只保留页面中真实有数据的列；如果用户要求中的某个维度页面上完全没有，不要硬凑全空列。',
    '3. rows 中每一行的长度必须与 columns 长度完全一致，缺失项填 ""。',
    '4. 严格依据网页真实内容提取与整合，优先保留完整标题（不要自行截断），禁止编造网页中不存在的数据。',
    '5. 最多输出 150 行。'
  ].join('\n');
  setStatus('AI 正在整合页面信息并生成表格…',{working:true});
  const result=await ai(prompt,{
    requirement:requirement||'自动归纳当前页面的核心信息并整理为最合适的结构化表格',
    page:digest
  });
  if(!Array.isArray(result.columns)||!result.columns.length||!Array.isArray(result.rows)||!result.rows.length){
    throw Error('AI 未能从当前页面整理出有效的表格数据');
  }
  const cols=result.columns.slice(0,16).map(c=>String(c||'').trim()||'未命名列');
  const cleanRows=result.rows.slice(0,200).filter(Array.isArray).map(row=>{
    const parts=cols.map((_,i)=>row[i]==null?'':String(row[i]).trim());
    return {text:parts.join(' '),parts,links:[]};
  }).filter(r=>r.parts.some(Boolean));
  if(!cleanRows.length) throw Error('AI 返回的表格为空');
  headings=cols;
  records=cleanRows;
  rules=cols.map((name,index)=>({name,kind:'part',index}));
  cleanedTable=null;
  previewPage=0;
  renderRules();
  render();
  switchTab('result');
  setStatus('AI 已整合生成 '+records.length+' 条记录'+(digest.truncated?'（页面较长，已基于前 24,000 字整理）':'')+'，可直接预览或导出');
});

button('ai-clean-run',async()=>{
  if(!records.length) throw Error('当前没有待清洗的数据');
  const [columns,...rows]=cleanedTable||data();
  if(!rows.length) throw Error('当前表格没有数据行');
  const requirement=$('ai-clean-prompt').value.trim();
  const prompt=[
    '你是专业数据清洗与精加工助手。请根据用户要求清洗并返回结构化表格。',
    '只输出 JSON 对象，格式严格为：{"columns":["列名1",...],"rows":[["值1",...],...]}。',
    '核心要求：',
    '1. rows 中每行长度必须与 columns 完全一致，缺失值填 ""。',
    '2. 忠实保留原数据的真实事实，不要编造不存在的记录；如果执行去重或剔除无效行，可减少行数。',
    '3. 如果用户要求拆分裂变（如从地址拆出省、市）或格式统一（如价格纯数字、评分转数字、电话标准化），请严格按要求处理每一行。'
  ].join('\n');
  const batchSize=60;
  const totalBatches=Math.ceil(rows.length/batchSize);
  let nextCols=columns;
  const cleanedRows=[];
  for(let i=0;i<totalBatches;i++){
    const chunk=rows.slice(i*batchSize,(i+1)*batchSize);
    setStatus(totalBatches>1?`AI 正在清洗数据（第 ${i+1}/${totalBatches} 批）…`:'AI 正在清洗数据…',{working:true});
    const payload={
      requirement:requirement||'去除重复行与空行，统一字段格式并规范化列名',
      inputColumns:columns,
      rows:chunk
    };
    if(i>0) payload.targetColumns=nextCols;
    const res=await ai(prompt,payload);
    if(!Array.isArray(res.columns)||!Array.isArray(res.rows)) throw Error('AI 未返回有效清洗结果');
    if(i===0 && res.columns.length) nextCols=res.columns.slice(0,24).map(c=>String(c||'').trim()||'未命名列');
    for(const r of res.rows){
      if(!Array.isArray(r)) continue;
      const parts=nextCols.map((_,idx)=>r[idx]==null?'':String(r[idx]).trim());
      if(parts.some(Boolean)) cleanedRows.push(parts);
    }
  }
  if(!cleanedRows.length) throw Error('清洗后结果为空，请调整清洗条件');
  cleanedTable=[nextCols,...cleanedRows];
  renderCleanResult();
  setStatus('AI 清洗完成（共 '+cleanedRows.length+' 条），可在下方预览或直接导出');
});

function exportCsvRows(rows, filename){
  if(rows.length<2) throw Error('没有可导出的记录');
  const csv=rows.map(row=>row.map(cell=>'"'+(/^[\s]*[=+\-@]|^[\t\r\n]/.test(cell)?"'"+cell:cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
  download(filename,'\ufeff'+csv,'text/csv;charset=utf-8');
  setStatus('CSV 文件已生成并开始下载');
}

function splitOversizedColumns(rows, limit=32000){
  const [header,...body]=rows;
  const colChunks=header.map((_,c)=>body.reduce((m,r)=>Math.max(m,Math.ceil(String(r[c]||'').length/limit)),1));
  if(colChunks.every(n=>n<=1)) return rows;
  const nextHeader=[];
  header.forEach((h,c)=>{
    nextHeader.push(h);
    for(let k=1;k<colChunks[c];k++) nextHeader.push(`${h}_续${k}`);
  });
  const nextBody=body.map(r=>{
    const out=[];
    header.forEach((_,c)=>{
      const s=String(r[c]||'');
      for(let k=0;k<colChunks[c];k++) out.push(s.slice(k*limit,(k+1)*limit));
    });
    return out;
  });
  return [nextHeader,...nextBody];
}

function exportXlsxRows(rows, filename){
  if(rows.length<2) throw Error('没有可导出的记录');
  const safeRows=splitOversizedColumns(rows);
  const book=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(safeRows),'网页提表');
  XLSX.writeFile(book,filename);
  setStatus(safeRows[0].length>rows[0].length?'Excel 已生成（超长列已自动分列续写）':'Excel 文件已生成并开始下载');
}

async function exportSheetsRows(allRows){
  if(allRows.length<2) throw Error('没有可导出的记录');
  const [columns,...rows]=allRows;
  const target=await sheets();const existing=await target.columns();
  if(existing.length&&JSON.stringify(existing)!==JSON.stringify(columns))throw Error('表头与目标工作表第 1 行不一致');
  await target.append(existing.length?rows:[columns,...rows]);
  setStatus('已写入 '+rows.length+' 条记录到 Google Sheets');
}

button('csv',()=>exportCsvRows(data(),'网页提表.csv'));
button('xlsx',()=>exportXlsxRows(data(),'网页提表.xlsx'));
button('sheets',()=>exportSheetsRows(data()));

button('clean-csv',()=>exportCsvRows(cleanedTable||[],'网页提表_已清洗.csv'));
button('clean-xlsx',()=>exportXlsxRows(cleanedTable||[],'网页提表_已清洗.xlsx'));
button('clean-sheets',()=>exportSheetsRows(cleanedTable||[]));
