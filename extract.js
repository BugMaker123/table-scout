export function pick(kind){
  const isZh=/^zh\b/i.test(navigator.language||'');
  return new Promise(resolve=>{
    const overlay=document.createElement('div');
    overlay.id='scout-pick-overlay';
    Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483646',pointerEvents:'none',overflow:'hidden'});
    const banner=document.createElement('div');
    banner.textContent=kind==='pager'
      ?(isZh?'移动鼠标高亮分页按钮，点击锁定下一页（按 Esc 取消）':'Hover to highlight pagination, click to pin Next button (Esc to cancel)')
      :(isZh?'移动鼠标框选同类数据，点击任意一条样本确认（按 Esc 取消）':'Hover to highlight similar items, click one sample to confirm (Esc to cancel)');
    Object.assign(banner.style,{position:'fixed',top:'10px',left:'50%',transform:'translateX(-50%)',zIndex:'2147483647',background:'#065f46',color:'white',padding:'9px 16px',borderRadius:'999px',fontSize:'13px',fontWeight:'600',pointerEvents:'none',boxShadow:'0 6px 20px rgba(0,0,0,0.22)',whiteSpace:'nowrap'});
    const tip=document.createElement('div');
    Object.assign(tip.style,{position:'fixed',zIndex:'2147483647',background:'#0f172a',color:'#fff',padding:'4px 9px',borderRadius:'6px',fontSize:'12px',fontWeight:'600',pointerEvents:'none',display:'none',boxShadow:'0 2px 8px rgba(0,0,0,0.25)'});
    document.documentElement.append(overlay,banner,tip);

    const visible=n=>n&&n.getClientRects().length>0&&getComputedStyle(n).visibility!=='hidden';
    const label=n=>n.innerText?.trim().replace(/\s+/g,' ')||'';
    const sig=n=>n.tagName+'.'+Array.from(n.classList).slice(0,2).join('.');

    function findMatch(target){
      if(!target||target===document.documentElement||target===document.body) return null;
      if(kind==='pager'){
        const btn=target.closest('a,button,[role=button]');
        return btn?{current:btn,peers:[btn]}:null;
      }
      for(let node=target;node&&node.parentElement&&node!==document.body;node=node.parentElement){
        const peers=Array.from(node.parentElement.children).filter(p=>sig(p)===sig(node)&&visible(p)&&label(p));
        if(peers.length>1) return {current:node,peers};
      }
      return {current:target,peers:[]};
    }

    let rafId=0,lastTarget=null;
    function drawBoxes(target){
      const match=findMatch(target);
      overlay.replaceChildren();
      if(!match){tip.style.display='none';return;}
      const {current,peers}=match;
      const list=peers.length>1?peers.slice(0,40):[current];
      for(const el of list){
        const r=el.getBoundingClientRect();
        if(r.width<4||r.height<4) continue;
        const box=document.createElement('div');
        const isCur=el===current;
        Object.assign(box.style,{
          position:'fixed',
          left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',
          border:isCur?'2px solid #059669':'1.5px dashed rgba(5,150,105,0.65)',
          background:isCur?'rgba(5,150,105,0.10)':'rgba(5,150,105,0.03)',
          borderRadius:'6px',
          boxSizing:'border-box',
          pointerEvents:'none'
        });
        overlay.append(box);
      }
      const cr=current.getBoundingClientRect();
      tip.textContent=kind==='pager'
        ?(isZh?'点击锁定此分页按钮':'Click to pin this pagination button')
        :(peers.length>1?(isZh?`将匹配 ${peers.length} 条同类记录 · 点击确认`:`Matches ${peers.length} similar items · Click to confirm`):(isZh?'未检测到同类列表，请移到卡片或行内':'No repeated list detected; hover inside a card or row'));
      tip.style.background=peers.length>1||kind==='pager'?'#065f46':'#475569';
      tip.style.display='block';
      tip.style.left=Math.max(8,Math.min(innerWidth-220,cr.left))+'px';
      tip.style.top=Math.max(50,cr.top-30)+'px';
    }

    function move(e){
      lastTarget=e.target;
      if(rafId) return;
      rafId=requestAnimationFrame(()=>{rafId=0;drawBoxes(lastTarget);});
    }

    const timer=setTimeout(()=>finish(false),25000);
    function finish(result){
      clearTimeout(timer);
      if(rafId) cancelAnimationFrame(rafId);
      overlay.remove();banner.remove();tip.remove();
      window.removeEventListener('mousemove',move,true);
      window.removeEventListener('click',click,true);
      window.removeEventListener('keydown',key,true);
      resolve(result);
    }
    function click(e){
      e.preventDefault();
      e.stopImmediatePropagation();
      if(kind==='pager'){
        const target=e.target.closest('a,button,[role=button]');
        if(!target)return;
        const path=[];
        for(let node=target;node && node!==document.body;node=node.parentElement){
          path.unshift(node.localName+':nth-child('+(Array.from(node.parentElement.children).indexOf(node)+1)+')');
        }
        finish({path:'body>'+path.join('>'),page:location.pathname,classes:Array.from(target.classList)});
        return;
      }
      const match=findMatch(e.target);
      globalThis.scoutSample=match?.peers.length>1?match.current:e.target;
      finish(true);
    }
    function key(e){if(e.key==='Escape') finish(false);}
    window.addEventListener('mousemove',move,true);
    window.addEventListener('click',click,true);
    window.addEventListener('keydown',key,true);
  });
}
export function extract(useSample,action,pageParam,manualPager){
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  const label=node=>norm(node.innerText||'');
  const fullLabel=node=>{
    const text=label(node);
    if(/(?:\.\.\.|…)$/.test(text)){
      const prefix=text.replace(/(?:\.\.\.|…)$/,'').trim();
      const titled=node.hasAttribute?.('title')?node:node.querySelector?.('[title]');
      const title=titled?.getAttribute('title')?.trim().replace(/\s+/g,' ')||'';
      if(title.length>text.length && (!prefix || title.toLowerCase().startsWith(prefix.slice(0,Math.min(12,prefix.length)).toLowerCase()))) return title;
    }
    return text;
  };
  const visible=node=>node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  const signature=node=>node.tagName+'.'+Array.from(node.classList).slice(0,2).join('.');
  const groups=[];
  function add(nodes,score=0){
    nodes=Array.from(nodes).filter(node=>visible(node)&&label(node));
    if(nodes.length>1 || (nodes.length && score>=100)) groups.push({nodes,score:score+Math.min(nodes.length,50)});
  }
  if(useSample && globalThis.scoutSample?.isConnected){
    for(let node=globalThis.scoutSample;node?.parentElement;node=node.parentElement){
      const peers=Array.from(node.parentElement.children).filter(peer=>signature(peer)===signature(node));
      if(peers.length>1){add(peers,10000);break;}
    }
  }
  const modalSel='[role="dialog"],[aria-modal="true"],.el-dialog,.el-drawer,.ant-modal,.ant-drawer,.v-dialog,.modal.show,.drawer.open';
  const sampleInModal=useSample && globalThis.scoutSample?.isConnected && Boolean(globalThis.scoutSample.closest(modalSel));
  for(const table of document.querySelectorAll('table')){
    if(!sampleInModal && table.closest(modalSel)) continue;
    add(Array.from(table.rows).filter(row=>row.querySelector('td') && !row.closest('thead')),100);
  }
  if(!groups.some(group=>group.score>=10000)){
    const noise='nav,footer,header,aside,[role=navigation],[role=banner],[role=contentinfo],[role=menu],[role=menubar]';
    for(const parent of Array.from(document.querySelectorAll('main *, [role=main] *, body *')).slice(0,12000)){
      if(parent.children.length<2 || parent.closest(noise)) continue;
      const byType=new Map();
      for(const child of parent.children){
        if(child.closest(noise)) continue;
        if(child.children.length<1 && !['LI','ARTICLE'].includes(child.tagName)) continue;
        const key=signature(child);
        if(!byType.has(key)) byType.set(key,[]);
        byType.get(key).push(child);
      }
      for(const nodes of byType.values()){
        const textLen=label(nodes[0]).length;
        if(textLen<8 || textLen>15000) continue;
        const multiField=nodes[0].querySelectorAll('h1,h2,h3,h4,p,dt,dd,[itemprop],span,a').length>=2;
        if(nodes.length<3 && !multiField) continue;
        const bonus=(parent.closest('main,[role=main]')?30:0)+(multiField?20:0);
        add(nodes,bonus);
      }
    }
  }
  const nodes=groups.sort((a,b)=>b.score-a.score)[0]?.nodes || [];
  if(action==='table-scroll' || action==='table-top'){
    const table=nodes[0]?.closest('table');
    if(!table)return false;
    for(let parent=table.parentElement;parent && parent!==document.body;parent=parent.parentElement){
      if(parent.scrollHeight<=parent.clientHeight+2 || !/auto|scroll/.test(getComputedStyle(parent).overflowY))continue;
      const before=parent.scrollTop;
      const top=action==='table-top'?0:before+Math.max(1,Math.floor(parent.clientHeight*0.75));
      parent.scrollTo({top,behavior:'instant'});
      return parent.scrollTop!==before;
    }
    return false;
  }
  if(action==='scroll'){
    for(let node=nodes[0]?.parentElement;node && node!==document.body;node=node.parentElement){
      if(node.scrollHeight>node.clientHeight+8 && /auto|scroll/.test(getComputedStyle(node).overflowY)){
        const before=node.scrollTop;
        node.scrollTop+=Math.max(1,node.clientHeight*0.8);
        return node.scrollTop!==before;
      }
    }
    const before=scrollY;
    scrollBy(0,Math.max(1,innerHeight*0.8));
    return scrollY!==before;
  }
  if(['next','inspect-pager','ai-next'].includes(action)){
    const pager='.vxe-pager,.layui-laypage,.pagination,.el-pagination,.ant-pagination,.ivu-page,.arco-pagination,.datagrid-pager,.ui-jqgrid-pager,[aria-label*="分页"],[aria-label*="pagination" i]';
    const nextControl='.vxe-pager--next-btn,.layui-laypage-next,.btn-next,.ant-pagination-next,.ivu-page-next,.arco-pagination-item-next,.pagination-next,.p-paginator-next,[data-page="next"],[data-action="next"]';
    const nextIcon='.layui-icon-right,.pagination-next,.el-icon-arrow-right,.anticon-right,.fa-angle-right,.fa-chevron-right,.glyphicon-chevron-right,.ui-icon-seek-next,[data-icon="right"],[data-icon="chevron-right"]';
    const disabled='[disabled],[aria-disabled=true],.disabled,.is-disabled,.is--disabled,.layui-disabled,.l-btn-disabled,.ui-state-disabled,.ant-pagination-disabled,.ivu-page-disabled,.arco-pagination-item-disabled,[inert]';
    const clickable='a,button,[role=button]';
    const candidates=new Map();
    function add(node,rank){
      const target=node.matches(clickable)?node:node.querySelector(clickable)||node.closest(clickable)||node;
      if(target.tagName!=='LINK'&&!visible(target))return;
      const weight=(target.closest(pager)?100:0)+rank;
      if(weight>(candidates.get(target)||0)) candidates.set(target,weight);
    }
    for(const node of document.querySelectorAll(nextControl))add(node,30);
    for(const container of document.querySelectorAll(pager)){
      for(const node of container.querySelectorAll('.next,[id^="next_"],'+nextIcon))add(node,20);
    }
    for(const node of document.querySelectorAll(clickable+',link[rel~=next]')){
      const names=['aria-label','title','data-original-title'].map(name=>node.getAttribute(name));
      names.push(label(node));
      if((node.getAttribute('rel')||'').split(/\s+/).includes('next'))add(node,40);
      else if(names.some(name=>/^(下一[页頁]|下页|next(?: page)?)$/i.test(name?.trim()||'')))add(node,35);
      else if(node.closest(pager)&&names.some(name=>/^[›»→>❯⟩]$/.test(name?.trim()||'')))add(node,15);
    }
    function distance(target){
      const ancestors=new Map();
      for(let node=nodes[0],depth=0;node;node=node.parentElement)ancestors.set(node,depth++);
      for(let node=target,depth=0;node;node=node.parentElement,depth++){
        if(ancestors.has(node))return depth+ancestors.get(node);
      }
      return Infinity;
    }
    if(action==='inspect-pager' || action==='ai-next'){
      const pool=new Set(document.querySelectorAll(
        pager.split(',').map(selector=>selector+' :is(a,button,[role=button])').join(',')+
        ',[class*="pager" i] :is(a,button,[role=button]),[class*="paging" i] :is(a,button,[role=button]),[class*="pagination" i] :is(a,button,[role=button]),'+
        'button[class*="load-more" i],a[class*="load-more" i],[role=button][class*="load-more" i]'
      ));
      const traits=node=>Array.from(node.classList).filter(name=>
        /^(?:[a-z]+-)*(?:page|pagination|pager|paging|next|prev|previous|forward|right|left|chevron|arrow|more|load)(?:-[a-z]+)*$/i.test(name)
      ).slice(0,6);
      const pagerWord=/^(?:下一[页頁]|下页|上一[页頁]|上页|尾页|末页|首页|加载更多|查看更多|显示更多|next(?: page)?|prev(?:ious)?(?: page)?|load more|show more|first|last|[›»→>❯⟩‹«←<❮⟨…]|[1-9]\d{0,4})$/i;
      const classify=node=>{
        const names=['aria-label','title'].map(name=>node.getAttribute(name)?.trim()||'');
        names.push(label(node));
        const keyword=names.find(name=>pagerWord.test(name))||'';
        const marks=[...traits(node),...Array.from(node.querySelectorAll('i,span,svg')).slice(0,4).flatMap(traits)];
        const types=marks.join(' ');
        const container=node.closest(pager+', [class*="pager" i],[class*="paging" i],[class*="pagination" i]');
        const more=/更多|more/i.test(keyword)||/load-more|show-more/i.test(types);
        if(!visible(node)||node.closest(disabled)||node.matches('button[type=submit],button[type=reset]')||
          (node.tagName==='BUTTON'&&node.form&&node.type==='submit')||
          /上一|上页|首页|尾页|末页|previous|prev|first|last|[‹«←<❮⟨…]|^[1-9]\d*$/i.test(keyword)||
          /(?:^|[- ])(?:prev|previous|left|first|last)(?:[- ]|$)/i.test(types))return null;
        if(!more&&!container)return null;
        if(!more&&!keyword&&!marks.length&&!node.querySelector('i,svg'))return null;
        if(!more&&names.some(name=>/删除|保存|编辑|提交|导出|delete|save|edit|submit|export|download/i.test(name)))return null;
        const href=node.tagName==='A'?node.getAttribute('href'):'';
        if(node.hasAttribute('download')||node.target&&node.target!=='_self')return null;
        const url=href&&!/^(?:javascript:|#)/i.test(href)?new URL(href,location.href):null;
        if(url&&url.origin!==location.origin)return null;
        const link=Boolean(url&&url.href!==location.href);
        const strategy=more?'more':link?'link':'click';
        return {node,url,meta:{keyword,marks,container:container?traits(container):[],strategy}};
      };
      const options=Array.from(pool,classify).filter(Boolean).sort((a,b)=>distance(a.node)-distance(b.node)).slice(0,16);
      if(action==='inspect-pager'){
        globalThis.scoutPagerOptions=options;
        return options.map(({meta},id)=>({id,...meta}));
      }
      const chosen=globalThis.scoutPagerOptions?.[pageParam?.id];
      if(!chosen?.node.isConnected)return null;
      const live=classify(chosen.node);
      if(!live||live.meta.strategy!==pageParam.strategy||JSON.stringify(live.meta)!==JSON.stringify(chosen.meta))return null;
      if(live.meta.strategy==='link')return {url:live.url.href};
      live.node.click();
      return {clicked:true,strategy:live.meta.strategy};
    }

    const ranked=[...candidates].sort(([a,weightA],[b,weightB])=>
      Number(Boolean(b.closest(pager)))-Number(Boolean(a.closest(pager))) ||
      distance(a)-distance(b) || weightB-weightA);
    const pinned=manualPager?.page===location.pathname?document.querySelector(manualPager.path):null;
    const matchesPinned=pinned?.matches(clickable)&&manualPager.classes.every(name=>
      /disabled/.test(name)||pinned.classList.contains(name));
    const next=matchesPinned?pinned:ranked[0]?.[0];
    if(next?.closest(disabled))return {end:true};
    if(next?.href){
      const url=new URL(next.href,location.href);
      if(/^https?:$/.test(url.protocol)){
        if(url.origin!==location.origin)return null;
        if(next.tagName==='LINK'||url.pathname!==location.pathname||url.search!==location.search)return {url:url.href};
      }
    }
    if(next && next.tagName!=='LINK'){next.click();return {clicked:true};}
    if(candidates.size)return null;
    const url=new URL(location.href);
    const keys=pageParam?[pageParam]:['page','p','pageNo','pageNum'];
    for(const key of keys) if(/^\d+$/.test(url.searchParams.get(key)||'')){
      url.searchParams.set(key,String(Number(url.searchParams.get(key))+1));
      return {url:url.href};
    }
    return null;
  }

  const table=nodes[0]?.closest('table');
  const headerCells=source=>Array.from(source?.tHead?.rows[source.tHead.rows.length-1]?.cells ||
    source?.querySelector('tr:has(th):not(:has(td))')?.cells || []).filter(cell=>visible(cell)&&!cell.classList.contains('gutter'));
  let headers=headerCells(table);
  if(table && !headers.length){
    const width=Array.from(nodes[0].cells).filter(visible).length;
    for(let parent=table.parentElement,depth=0;parent && depth<5;parent=parent.parentElement,depth++){
      const siblingHeaders=Array.from(parent.querySelectorAll('table')).filter(item=>item!==table)
        .map(headerCells).filter(cells=>cells.length && (cells.length===width || Math.abs(cells.length-width)<=1));
      if(siblingHeaders.length){headers=siblingHeaders.sort((a,b)=>Math.abs(a.length-width)-Math.abs(b.length-width))[0];break;}
    }
  }
  const headings=headers.map(label);
  return {url:location.href,headings,rows:nodes.slice(0,500).map(node=>{
    let parts=[];
    if(node.cells){
      parts=Array.from(node.cells).filter(visible).map(fullLabel);
    }else{
      const seenPart=new Set();
      const pushPart=val=>{
        const s=val?val.slice(0,500000):'';
        if(s && !seenPart.has(s)){seenPart.add(s);parts.push(s);}
      };
      const author=node.querySelector('[class*="AuthorInfo-name" i],[class*="author" i],[rel="author"]');
      if(author && visible(author)) pushPart(fullLabel(author));
      const richBlocks=Array.from(node.querySelectorAll('[class*="RichText" i]')).filter(visible);
      if(richBlocks.length){
        for(const rb of richBlocks) pushPart(fullLabel(rb).replace(/\s*(?:展开阅读全文|收起)\s*$/,''));
      }else{
        for(const el of node.querySelectorAll('h1,h2,h3,h4,p,dt,dd,[itemprop]')){
          if(visible(el)) pushPart(fullLabel(el));
        }
      }
      for(const btn of node.querySelectorAll('button,[role=button]')){
        if(!visible(btn)) continue;
        const txt=norm(btn.innerText||'');
        const aria=norm(btn.getAttribute('aria-label')||'');
        let val=(aria && aria.length>txt.length && /\d/.test(aria))?aria:txt;
        if(/^\d+$/.test(val)){
          const isZhPage=/^zh\b/i.test(navigator.language||'');
          const kind=btn.querySelector('svg[class*="star" i],svg[class*="collect" i]')?(isZhPage?'收藏':'Favorite'):btn.querySelector('svg[class*="heart" i],svg[class*="like" i]')?(isZhPage?'喜欢':'Like'):'';
          if(kind) val=`${kind} ${val}`;
        }
        if(val && val.length<=40 && /(?:\d|赞同|反对|评论|收藏|喜欢|点赞|agree|vote|comment|like)/i.test(val) && !/^(?:分享|举报|感谢)$/.test(val)){
          pushPart(val);
        }
      }
      if(parts.length<3){
        for(const el of node.querySelectorAll('a,span,div,strong,em,b,li')){
          if(!visible(el) || el.children.length>1) continue;
          const txt=fullLabel(el);
          if(txt.length>=2 && !parts.some(p=>p.includes(txt))) pushPart(txt);
          if(parts.length>=24) break;
        }
      }
      const mediaUrls=[];
      const seenMedia=new Set();
      for(const img of node.querySelectorAll('img')){
        if(!visible(img)) continue;
        const raw=img.getAttribute('data-original')||img.getAttribute('data-actualsrc')||img.getAttribute('data-src')||img.currentSrc||img.getAttribute('src')||'';
        if(!raw || /^(?:data:|blob:|javascript:)/i.test(raw.trim())) continue;
        try{
          const abs=new URL(raw.trim(),location.href).href;
          if(/^https?:\/\//i.test(abs) && !seenMedia.has(abs)){seenMedia.add(abs);mediaUrls.push(abs);}
        }catch{}
      }
      if(mediaUrls.length) pushPart(mediaUrls.slice(0,5).join(' ; '));
    }
    const hrefLinks=Array.from(node.querySelectorAll('a[href]')).map(a=>a.href).filter(h=>/^(https?:|mailto:|tel:)/i.test(h));
    const imgLinks=Array.from(node.querySelectorAll('img')).map(img=>{
      const raw=img.getAttribute('data-original')||img.getAttribute('data-actualsrc')||img.getAttribute('data-src')||img.currentSrc||img.getAttribute('src')||'';
      if(!raw||/^(?:data:|blob:)/i.test(raw.trim())) return '';
      try{return new URL(raw.trim(),location.href).href;}catch{return '';}
    }).filter(u=>/^https?:\/\//i.test(u));
    return {text:label(node).slice(0,500000),parts:parts.slice(0,32),links:[...new Set([...hrefLinks,...imgLinks])].slice(0,20)};
  })};
}
export async function details(records){
  const results=[];
  for(const record of records.slice(0,12)){
    const link=record.links.find(link=>/^https?:/.test(link)&&new URL(link).origin===location.origin&&link!==location.href);
    if(!link){results.push('');continue;}
    try {
      const response=await fetch(link,{signal:AbortSignal.timeout(5000),redirect:'error'});
      if(!response.ok){results.push('');continue;}
      const page=new DOMParser().parseFromString(await response.text(),'text/html');
      results.push(Array.from(page.querySelectorAll('a[href^="mailto:"],a[href^="tel:"]'),a=>a.getAttribute('href')).join(' ')+' '+(page.body?.textContent||'').slice(0,30000));
    } catch {results.push('');}
  }
  return results;
}
export function pageDigest(){
  const visible=node=>node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  const label=node=>node.innerText?.trim().replace(/\s+/g,' ') || '';
  const fullLabel=node=>{
    const text=label(node);
    if(/(?:\.\.\.|…)$/.test(text)){
      const prefix=text.replace(/(?:\.\.\.|…)$/,'').trim();
      const titled=node.hasAttribute?.('title')?node:node.querySelector?.('[title]');
      const title=titled?.getAttribute('title')?.trim().replace(/\s+/g,' ')||'';
      if(title.length>text.length && (!prefix || title.toLowerCase().startsWith(prefix.slice(0,Math.min(12,prefix.length)).toLowerCase()))) return title;
    }
    return text;
  };
  const modalSel='[role="dialog"],[aria-modal="true"],.el-dialog,.el-drawer,.ant-modal,.ant-drawer,.v-dialog,.modal.show,.drawer.open';
  const modals=Array.from(document.querySelectorAll(modalSel)).filter(visible);
  for(const el of document.querySelectorAll('div,section,dialog')){
    if(!visible(el) || modals.includes(el) || el.closest('nav,aside')) continue;
    const st=getComputedStyle(el);
    const zi=Number(st.zIndex);
    if(st.position==='fixed' && (Number.isFinite(zi)?zi>=10:true)){
      const r=el.getBoundingClientRect();
      if(r.width>=260 && r.height>=180 && (el.querySelector('input,textarea,select,form,h1,h2,h3')||label(el).length>=10)) modals.push(el);
    }
  }
  const articles=document.querySelectorAll('article');
  const root=modals[modals.length-1] || document.querySelector('main,[role=main]') || (articles.length===1?articles[0]:document.body);
  const noise='nav,aside,footer,header,[role=navigation],[role=banner],[role=contentinfo],[role=menu]';
  const lines=[];
  const seen=new Set();
  const pushLine=str=>{
    if(str && str.length>=2 && !seen.has(str)){
      seen.add(str);
      lines.push(str);
    }
  };
  for(const el of root.querySelectorAll('input,textarea,select')){
    if(!visible(el) || el.type==='hidden') continue;
    let k='';
    if(el.id){
      const f=root.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if(f) k=label(f);
    }
    if(!k){
      const w=el.closest('.el-form-item,.ant-form-item,label,div,li');
      if(w) k=label(w.querySelector('label')||w).replace(el.value||'','').trim().slice(0,50);
    }
    const isZh=/^zh\b/i.test(navigator.language||'');
    const v=el.tagName==='SELECT'?(el.selectedOptions?.[0]?.textContent?.trim()||el.value||''):(el.type==='checkbox'||el.type==='radio')?(el.checked?(isZh?'已勾选':'Checked'):(isZh?'未勾选':'Unchecked')):(el.value||'');
    if(k || v) pushLine(`[${isZh?'表单':'Form'}] ${k||(isZh?'字段':'Field')}: ${v}`);
  }
  const walk=node=>{
    if(!node || lines.join('\n').length>24000) return;
    if(node.nodeType!==1) return;
    if(/^(SCRIPT|STYLE|NOSCRIPT|SVG|TEXTAREA|SELECT)$/i.test(node.tagName)) return;
    if(!visible(node)) return;
    if(node!==root && node.matches(noise)) return;
    if(node.tagName==='TR'){
      const cells=Array.from(node.cells).filter(visible).map(fullLabel).filter(Boolean);
      if(cells.length) pushLine(cells.join(' | '));
      return;
    }
    if(node.tagName==='ARTICLE' || (node.tagName==='LI' && node.querySelector('h1,h2,h3,h4,p,img,[class*="price" i]'))){
      const parts=Array.from(node.querySelectorAll('h1,h2,h3,h4,p,dt,dd,span,[itemprop]'))
        .filter(visible).map(fullLabel).filter(Boolean);
      const isZh=/^zh\b/i.test(navigator.language||'');
      const rating=node.querySelector('[class*="rating" i]')?.className?.match(/\b(One|Two|Three|Four|Five|[1-5])\b/i)?.[1];
      if(rating) parts.push((isZh?'评分:':'Rating:')+rating);
      const uniq=[...new Set(parts)];
      if(uniq.length) pushLine((isZh?'[条目] ':'[Item] ')+uniq.join(' | '));
      return;
    }
    if(/^(H[1-6]|P|LI|DT|DD|FIGCAPTION|CAPTION)$/i.test(node.tagName)){
      pushLine(fullLabel(node));
      return;
    }
    for(const child of node.children) walk(child);
  };
  walk(root);
  let text=lines.join('\n');
  if(text.length<300){
    text=(root?.innerText||'').replace(/\n{3,}/g,'\n\n').trim();
  }
  const links=Array.from((root||document.body).querySelectorAll('a[href]'))
    .filter(a=>visible(a) && !a.closest(noise) && /^(https?:|mailto:|tel:)/.test(a.href))
    .map(a=>({text:(a.getAttribute('title')||a.innerText||'').trim().replace(/\s+/g,' ').slice(0,80),href:a.href}))
    .filter(item=>item.text)
    .slice(0,30);
  for(const img of (root||document.body).querySelectorAll('img')){
    if(!visible(img)||img.closest(noise)||links.length>=40) continue;
    const raw=img.getAttribute('data-original')||img.getAttribute('data-actualsrc')||img.getAttribute('data-src')||img.currentSrc||img.getAttribute('src')||'';
    if(!raw||/^(?:data:|blob:)/i.test(raw.trim())) continue;
    try{
      const abs=new URL(raw.trim(),location.href).href;
      const isZh=/^zh\b/i.test(navigator.language||'');
      if(/^https?:\/\//i.test(abs)) links.push({text:(img.alt||(isZh?'图片':'Image')).trim().replace(/\s+/g,' ')||(isZh?'图片':'Image'),href:abs});
    }catch{}
  }
  const truncated=text.length>24000;
  return {
    title:document.title||'',
    url:location.href,
    description:document.querySelector('meta[name="description"]')?.content?.trim()||'',
    text:text.slice(0,24000),
    truncated,
    links
  };
}

export async function readRowDetailText(useSample, matchText){
  const visible=node=>node && node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  const label=node=>norm(node.innerText||'');
  const signature=node=>node.tagName+'.'+Array.from(node.classList).slice(0,2).join('.');
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));

  const groups=[];
  function add(nodes,score=0){
    nodes=Array.from(nodes).filter(node=>visible(node)&&label(node));
    if(nodes.length>1 || (nodes.length && score>=100)) groups.push({nodes,score:score+Math.min(nodes.length,50)});
  }
  const modalSel='[role="dialog"],[aria-modal="true"],.el-dialog,.el-drawer,.ant-modal,.ant-drawer,.v-dialog,.modal.show,.drawer.open';
  const sampleInModal=useSample && globalThis.scoutSample?.isConnected && Boolean(globalThis.scoutSample.closest(modalSel));
  if(useSample && globalThis.scoutSample?.isConnected){
    for(let node=globalThis.scoutSample;node?.parentElement;node=node.parentElement){
      const peers=Array.from(node.parentElement.children).filter(peer=>signature(peer)===signature(node));
      if(peers.length>1){add(peers,10000);break;}
    }
  }
  for(const table of document.querySelectorAll('table')){
    if(!sampleInModal && table.closest(modalSel)) continue;
    add(Array.from(table.rows).filter(row=>row.querySelector('td') && !row.closest('thead')),100);
  }
  if(!groups.some(group=>group.score>=10000)){
    const noise='nav,footer,header,aside,[role=navigation],[role=banner],[role=contentinfo],[role=menu],[role=menubar]';
    for(const parent of Array.from(document.querySelectorAll('main *, [role=main] *, body *')).slice(0,12000)){
      if(parent.children.length<2 || parent.closest(noise)) continue;
      const byType=new Map();
      for(const child of parent.children){
        if(child.closest(noise)) continue;
        if(child.children.length<1 && !['LI','ARTICLE'].includes(child.tagName)) continue;
        const key=signature(child);
        if(!byType.has(key)) byType.set(key,[]);
        byType.get(key).push(child);
      }
      for(const nodes of byType.values()){
        const textLen=label(nodes[0]).length;
        if(textLen<8 || textLen>15000) continue;
        const multiField=nodes[0].querySelectorAll('h1,h2,h3,h4,p,dt,dd,[itemprop],span,a').length>=2;
        if(nodes.length<3 && !multiField) continue;
        add(nodes,(parent.closest('main,[role=main]')?30:0)+(multiField?20:0));
      }
    }
  }
  const nodes=groups.sort((a,b)=>b.score-a.score)[0]?.nodes || [];
  const targetNorm=norm(matchText);
  const rowNode=nodes.find(n=>{
    const t=label(n);
    return t===targetNorm || (targetNorm.length>=12 && (t.includes(targetNorm.slice(0,40)) || targetNorm.includes(t.slice(0,40))));
  });
  if(!rowNode) return {skipped:true};

  const btns=Array.from(rowNode.querySelectorAll('a,button,[role=button]')).filter(visible);
  const btn=btns.find(b=>/^(?:查看|详情|查看详情|编辑|修改|评论|展开评论|查看评论|view|detail|details|edit)$|^\d+\s*条评论$|^评论\s*\d+$/i.test(norm(b.innerText||b.getAttribute('title')||'')));
  if(!btn) return {skipped:true};

  const findModals=()=>{
    const set=new Set(Array.from(document.querySelectorAll(modalSel)).filter(visible));
    for(const el of document.querySelectorAll('div,section,dialog')){
      if(!visible(el) || set.has(el) || el.closest('nav,aside')) continue;
      const st=getComputedStyle(el);
      const zi=Number(st.zIndex);
      if(st.position==='fixed' && (Number.isFinite(zi)?zi>=10:true)){
        const r=el.getBoundingClientRect();
        if(r.width>=260 && r.height>=180 && (el.querySelector('input,textarea,select,form,h1,h2,h3')||label(el).length>=10)) set.add(el);
      }
    }
    return Array.from(set);
  };
  const before=new Set(findModals());
  btn.click();

  let modal=null;
  for(let i=0;i<22;i++){
    await sleep(120);
    const cur=findModals();
    modal=cur.find(m=>!before.has(m)) || cur[cur.length-1];
    if(modal && (modal.innerText?.trim() || modal.querySelector('input,textarea,select'))) break;
  }
  if(!modal) return {skipped:true};
  await sleep(300);

  const parts=[];
  const seen=new Set();
  const pushPart=s=>{if(s && !seen.has(s)){seen.add(s);parts.push(s);}};
  for(const el of modal.querySelectorAll('input,textarea,select')){
    if(!visible(el) || el.type==='hidden' || el.closest('table')) continue;
    let k='';
    if(el.id){
      const f=modal.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if(f) k=label(f);
    }
    if(!k){
      const w=el.closest('.el-form-item,.ant-form-item,label,div,li');
      if(w) k=label(w.querySelector('label')||w).replace(el.value||'','').trim().slice(0,40);
    }
    const isZh=/^zh\b/i.test(navigator.language||'');
    const v=el.tagName==='SELECT'?(el.selectedOptions?.[0]?.textContent?.trim()||el.value||''):(el.type==='checkbox'||el.type==='radio')?(el.checked?(isZh?'是':'Yes'):(isZh?'否':'No')):(el.value||'');
    if(k||v) pushPart(`${k||(isZh?'字段':'Field')}: ${norm(v)}`);
  }
  if(!parts.length){
    const raw=(modal.innerText||'').split(/\n+/).map(s=>s.trim()).filter(s=>s && !/^(?:回复|点赞|踩|举报|展开|收起|确定|取消|关闭|默认|最新|按热度)$/.test(s));
    for(const line of raw) pushPart(line);
  }
  for(const el of modal.querySelectorAll('img,a[href]')){
    if(!visible(el)) continue;
    const raw=el.tagName==='IMG'
      ?(el.getAttribute('data-original')||el.getAttribute('data-actualsrc')||el.getAttribute('data-src')||el.currentSrc||el.getAttribute('src')||'')
      :(el.getAttribute('href')||'');
    if(!raw || /^(?:data:|blob:|javascript:|#)/i.test(raw.trim())) continue;
    try{
      const abs=new URL(raw.trim(),location.href).href;
      const isZh=/^zh\b/i.test(navigator.language||'');
      if(/^https?:\/\//i.test(abs) && (el.tagName==='IMG'||/\.(?:pdf|docx?|xlsx?|csv|zip|rar|png|jpe?g|webp|gif)(?:[?#]|$)/i.test(abs))){
        pushPart(`[${el.tagName==='IMG'?(isZh?'图片':'Image'):(isZh?'文件':'File')}] ${abs}`);
      }
    }catch{}
  }
  const detailText=parts.join('\n').slice(0,500000);

  const mr=modal.getBoundingClientRect();
  const closeBtn=modal.querySelector('[aria-label="Close" i],.el-dialog__headerbtn,.el-drawer__close-btn,.ant-modal-close,.ant-drawer-close,.close')
    || Array.from(modal.querySelectorAll('button,a,[role=button]')).find(b=>visible(b)&&/^(?:取消|关闭|返回|close|cancel|×|✕)$/i.test(norm(b.innerText||'')))
    || Array.from(modal.querySelectorAll('button,[role=button],a')).find(b=>{
      if(!visible(b)) return false;
      const r=b.getBoundingClientRect();
      return r.top<=mr.top+90 && r.right>=mr.right-110 && r.width<=80 && !norm(b.innerText||'');
    });
  if(closeBtn) closeBtn.click();
  else{
    for(const t of [modal,document,window]) t.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',keyCode:27,bubbles:true}));
  }

  const isOpen=el=>{
    if(!el?.isConnected || !visible(el)) return false;
    const st=getComputedStyle(el);
    return st.opacity!=='0' && st.pointerEvents!=='none';
  };
  let closed=false;
  for(let i=0;i<14;i++){
    await sleep(120);
    if(!isOpen(modal)){closed=true;break;}
  }
  if(closed) await sleep(220);
  return {ok:true,detailText,closeFailed:!closed};
}

export function inspectPageProfile(){
  const visible=node=>node && node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  const modalSel='[role="dialog"],[aria-modal="true"],.el-dialog,.el-drawer,.ant-modal,.ant-drawer,.v-dialog,.modal.show,.drawer.open';
  const modals=Array.from(document.querySelectorAll(modalSel)).filter(visible);
  const tables=Array.from(document.querySelectorAll('table')).filter(t=>visible(t) && !t.closest(modalSel) && t.querySelector('td'));
  const maxTableRows=tables.reduce((m,t)=>Math.max(m,Array.from(t.rows).filter(r=>r.querySelector('td')).length),0);
  const pagerRe=/^(?:下一[页頁]|下页|next|[›»→>❯⟩])$/i;
  const hasPager=Boolean(
    document.querySelector('.el-pagination,.ant-pagination,.vxe-pager,.layui-laypage,.pagination,[class*="pagination" i],[class*="pager" i],[aria-label*="分页"],[aria-label*="pagination" i]')
    || Array.from(document.querySelectorAll('a,button,[role=button]')).some(b=>visible(b)&&pagerRe.test(norm(b.innerText||b.getAttribute('aria-label')||'')))
    || /共\s*\d+\s*条|条\/页|跳至\s*\d*\s*页/.test(norm(document.body?.innerText||'').slice(-1500))
  );
  const hasDetailButtons=Array.from(document.querySelectorAll('a,button,[role=button]')).some(b=>visible(b)&&/^(?:查看|详情|编辑|查看详情|view|detail|edit)$|^\d+\s*条评论$/i.test(norm(b.innerText||'')));
  const cardGroups=[];
  const sig=n=>n.tagName+'.'+Array.from(n.classList).slice(0,2).join('.');
  for(const p of Array.from(document.querySelectorAll('main *, [role=main] *, body *')).slice(0,4000)){
    if(!visible(p) || p.children.length<3 || p.closest('nav,aside,header,footer')) continue;
    const map=new Map();
    for(const c of p.children){
      if(!visible(c)) continue;
      const k=sig(c);
      map.set(k,(map.get(k)||0)+1);
    }
    for(const count of map.values()) if(count>=3) cardGroups.push(count);
  }
  const maxCardCount=cardGroups.length?Math.max(...cardGroups):0;
  const inputsCount=document.querySelectorAll('input:not([type=hidden]),textarea,select').length;
  const bodySample=norm((document.querySelector('main,[role=main]')||document.body)?.innerText||'').slice(0,800);
  return {
    title:document.title||'',
    url:location.href,
    hasModal:modals.length>0,
    tableCount:tables.length,
    maxTableRows,
    maxCardCount,
    hasPager,
    hasDetailButtons,
    inputsCount,
    bodySample
  };
}
