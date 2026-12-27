// Runs in the sandbox. Only public presentation properties and direct labels cross the frame.
export function elementEditor(send) {
  const saved = new Map();
  const parts = new Map();
  const ids = new WeakMap();
  const lengths = ['width','height','padding','borderRadius','fontSize'];
  const appearance = ['background','color','opacity','border','boxShadow'];
  const fields = [...lengths,...appearance];
  const snapshot = el => {
    const rect = el.getBoundingClientRect();
    const css = getComputedStyle(el);
    const styles = Object.fromEntries([...fields,'fontWeight','letterSpacing','lineHeight','textAlign','fontFamily'].map(k=>[k,css[k]]));
    styles.background=css.backgroundColor;
    return {styles,width:Math.round(rect.width),height:Math.round(rect.height),
      text: el.childElementCount===0 && el.matches('h1,h2,h3,h4,h5,p,button,a,span,label,strong,em,small,b,div') && el.textContent.trim() && el.textContent.length<=500 ? el.textContent:undefined};
  };
  const report = detail => send({kind:'element',detail});
  let active=false, selected='', box, grip, drag, previous='', patches={};
  function index() {
    if(!document.body || parts.size) return;
    const list=document.body.querySelectorAll('main,article,section,aside,header,footer,nav,div,form,h1,h2,h3,h4,h5,p,button,a,span,label,strong,em,small,b,img,canvas,textarea,input,select,ul,li');
    for (const el of list) {
      const key='el-'+parts.size;
      ids.set(el,key); parts.set(key,el);
    }
  }
  function apply(key,patch) {
    const el=parts.get(key);
    if(!el || !el.isConnected) return;
    if(!saved.has(key)) saved.set(key,{base:snapshot(el), originals:new Map()});
    const {base,originals}=saved.get(key);
    const desired={};
    for(const k of fields) if (typeof patch[k]==='string'||typeof patch[k]==='number') {
      const value=patch[k];
      if(String(value).length>1000) continue;
      desired[k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())]=lengths.includes(k)&&Number.isFinite(+value) ? Math.max(0,+value)+'px' : String(value);
    }
    if(patch.x!==undefined||patch.y!==undefined) desired.translate=(+patch.x||0)+'px '+(+patch.y||0)+'px';
    if(patch.width || patch.height) {
      desired['box-sizing']='border-box';
      if(getComputedStyle(el).display==='inline' || originals.has('display')) desired.display='inline-block';
      desired['flex-shrink']='0';
    }
    for(const [k,v] of originals) if(!(k in desired)) {
      el.style.setProperty(k,v[0],v[1]); originals.delete(k);
    }
    for(const [k,v] of Object.entries(desired)) {
      if(!originals.has(k)) originals.set(k,[el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);
      el.style.setProperty(k,v,'important');
    }
    if(base.text!==undefined && typeof patch.text==='string') el.textContent=patch.text;
    else if(base.text!==undefined && typeof patches[key]?.text==='string') el.textContent=base.text;
  }
  function position() {
    const el=parts.get(selected);
    if(!box) return;
    if(!active || !el?.isConnected) {box.style.display='none';return;}
    const {left,top,width,height}=el.getBoundingClientRect();
    Object.assign(box.style,{display:'block',left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
  }
  function select(key) {
    selected=key;
    const el=parts.get(key);
    if(el) report({action:'choose',key,tag:el.tagName,copy:el.dataset.formCopy,...(saved.get(key)?.base || snapshot(el))});
    position();
  }
  function inspector() {
    if(box || !document.body) return;
    box=document.createElement('div');
    box.style.cssText='position:fixed;z-index:2147483647;outline:2px solid #4775ff;pointer-events:none;display:none;background:#497bff0b;box-sizing:border-box';
    grip=document.createElement('div');
    grip.style.cssText='position:absolute;bottom:-5px;right:-5px;width:12px;height:12px;pointer-events:auto;background:white;border:2px solid #4775ff;cursor:nwse-resize;touch-action:none';
    box.append(grip); document.body.append(box);
  }
  function stop(event) {
    event.preventDefault(); event.stopImmediatePropagation();
  }
  function start(e) {
    if (!active || e.button!==0) return;
    stop(e);
    const resizing=e.target===grip;
    let el=resizing ? parts.get(selected) : e.target;
    while (el && !ids.has(el)) el=el.parentElement;
    if(!el)return;
    if(e.altKey && ids.has(el.parentElement)) el=el.parentElement;
    const key=ids.get(el);
    if(key!==selected) select(key);
    const r=el.getBoundingClientRect();
    drag={key,x:e.clientX,y:e.clientY,w:r.width,h:r.height,resizing,initial:patches[key] || {}};
    document.documentElement.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if(!active || !drag) return;
    stop(e);
    const {x,y,w,h,key,resizing,initial}=drag;
    const dx=Math.round(e.clientX-x),dy=Math.round(e.clientY-y);
    if(!drag.delta && Math.abs(dx)+Math.abs(dy)<3) return;
    drag.delta=resizing?{width:Math.max(8,w+dx),height:Math.max(8,h+dy)}:{x:(+initial.x||0)+dx,y:(+initial.y||0)+dy};
    apply(key,{...initial,...drag.delta});position();
  }
  function finish(e) {
    if(!drag)return;
    stop(e);
    if(drag.delta && e.type==='pointerup') report({action:'drag',key:drag.key,...drag.delta});
    else apply(drag.key,drag.initial);
    drag=null;position();
  }
  addEventListener('pointerdown',start,true);
  addEventListener('pointermove',move,true);
  addEventListener('pointerup',finish,true);
  addEventListener('pointercancel',finish,true);
  for(const ev of ['click','dblclick','mousedown','mouseup','submit'])addEventListener(ev,e=>{if(active)stop(e)},true);
  addEventListener('keydown',e=>{if(active && e.key==='Escape'){stop(e);report({action:'leave'});}},true);
  addEventListener('scroll',position,true);
  addEventListener('resize',position);
  return {
    update(enabled,raw) {
      if(!document.body || document.readyState==='loading') return;
      if(!active && !enabled && !previous && (!raw || raw==='{}')) return;
      index();
      if(enabled) inspector();
      active=enabled;
      if(!enabled){selected='';drag=null;}
      if(previous!==raw) {
        let next;
        try { next=JSON.parse(raw||'{}'); } catch { next={}; }
        if(!next || typeof next!=='object')next={};
        for(const key of new Set([...Object.keys(patches),...Object.keys(next)])) apply(key,next[key] || {});
        patches=next;previous=raw;
      }
      position();
    },
    hide(){if(box)box.style.display='none';},
    position,
  };
}
