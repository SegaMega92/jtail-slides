class SlidePresentation{
 constructor(){
  // Export the authored document so animation frames and editor controls never leak into a saved copy.
  this.sourceMarkup=document.documentElement.outerHTML;
  this.slides=[...document.querySelectorAll('.slide')];this.stage=document.querySelector('main');this.current=0;this.editing=false;
@@initScenes@@  document.documentElement.classList.toggle('launch-static',new URLSearchParams(location.search).get('motion')==='static');
@@initArcade@@  this.fields=[...document.querySelectorAll('[data-edit]')];this.edits=this.fields.map(()=>null);this.key='@@storageName@@:'+location.pathname;this.restore();this.resize();this.show(this.fromHash(),false);
  addEventListener('resize',()=>this.resize());addEventListener('hashchange',()=>this.show(this.fromHash(),false));
  prev.onclick=()=>this.step(-1);next.onclick=()=>this.step(1);document.addEventListener('keydown',e=>this.keydown(e));
  let wheelSum=0,lastWheel=0,lockedUntil=0;document.addEventListener('wheel',e=>{if(this.editing||e.ctrlKey)return;e.preventDefault();const now=performance.now();if(now-lastWheel>160)wheelSum=0;lastWheel=now;if(now<lockedUntil)return;wheelSum+=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(Math.abs(wheelSum)>50){this.step(Math.sign(wheelSum));wheelSum=0;lockedUntil=now+650}},{passive:false});
  let start;document.addEventListener('touchstart',e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
  document.addEventListener('touchend',e=>{if(!start||this.editing)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25)this.step(dx<0?1:-1);start=null},{passive:true});
  edit.onclick=()=>this.toggleEdit();save.onclick=()=>this.download();this.fields.forEach((el,index)=>el.addEventListener('input',()=>this.persist(index)));
 }
 resize(){const f=Math.min(innerWidth/1920,innerHeight/1080);this.stage.style.transform='translate('+((innerWidth-1920*f)/2)+'px,'+((innerHeight-1080*f)/2)+'px) scale('+f+')'}
 fromHash(){const n=Number(location.hash.slice(1));return Number.isInteger(n)&&n>0?n-1:0}
 step(d){this.show(this.current+d)}
 show(n,history=true){this.current=Math.min(this.slides.length-1,Math.max(0,n));this.slides.forEach((s,i)=>{const on=i===this.current;s.classList.toggle('active',on);s.inert=!on;s.setAttribute('aria-hidden',String(!on))});@@showScenes@@prev.disabled=this.current===0;next.disabled=this.current===this.slides.length-1;counter.value=(this.current+1)+' / '+this.slides.length;if(history&&location.hash!=='#'+(this.current+1))location.hash=String(this.current+1)}
 keydown(e){const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&(e.code==='KeyS'||k==='s')&&this.editing){e.preventDefault();this.download();return}if(e.altKey||e.ctrlKey||e.metaKey)return;if(this.editing){if(k==='escape'){this.toggleEdit()}return}if(e.code==='KeyE'||k==='e'){e.preventDefault();this.toggleEdit();return}if(e.target.closest('a,button,video')&&[' ','enter'].includes(k))return;
 const actions={arrowright:1,arrowdown:1,pagedown:1,' ':1,arrowleft:-1,arrowup:-1,pageup:-1};if(k in actions){e.preventDefault();this.step(actions[k])}else if(k==='home'||k==='end'){e.preventDefault();this.show(k==='home'?0:this.slides.length-1)}}
 /* === Правки хранятся в браузере и экспортируются в новую копию === */
 toggleEdit(){this.editing=!this.editing;document.body.classList.toggle('editing',this.editing);edit.setAttribute('aria-pressed',String(this.editing));this.fields.forEach(x=>{if(this.editing)x.setAttribute('contenteditable','plaintext-only');else x.removeAttribute('contenteditable')});if(this.editing)this.slides[this.current].querySelector('[data-edit]')?.focus();else document.activeElement.blur()}
 persist(index){
  this.edits[index]=this.fields[index].innerText;
  try{localStorage.setItem(this.key,JSON.stringify({version:2,fields:this.edits}))}catch{}
 }
 writeField(field,value){
  field.replaceChildren();
  for(const [i,line] of value.split('\n').entries()){
   if(i)field.append(document.createElement('br'));
   field.append(document.createTextNode(line));
  }
 }
 restore(){
  try {
   const saved=JSON.parse(localStorage.getItem(this.key));
   const legacy=Array.isArray(saved);
   const data=legacy?saved:saved?.version===2?saved.fields:null;
   if(!Array.isArray(data))return;
@@legacyFields@@   data.forEach((value,i)=>{
    const field=this.fields[i];
    if(typeof value!=='string'||!field)return;
    // Legacy drafts stored every field and flattened breaks on hidden slides.
    if(legacy&&value===field.textContent)return;
    this.edits[i]=value;
    this.writeField(field,value);
   });
  }catch{}
 }
 download(){
  const copy=new DOMParser().parseFromString(this.sourceMarkup,'text/html');
  copy.querySelectorAll('[data-edit]').forEach((field,i)=>{
   if(this.edits[i]!==null)this.writeField(field,this.edits[i]);
  });
  const file=new Blob(['<!doctype html>\n',copy.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
  const href=URL.createObjectURL(file),link=document.createElement('a');
  link.href=href;link.download='@@downloadName@@';link.click();
  setTimeout(()=>URL.revokeObjectURL(href),3000);
 }
}
