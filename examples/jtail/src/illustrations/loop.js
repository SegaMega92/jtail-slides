/* One timeline drives selection, travel and arrival. Records remain in Ozon
   after import. Both illustrations use the same order, without player UI. */
class CatalogImport {
 constructor(){
  this.reel=document.querySelector('#catalog-reel');
  this.receipt=document.querySelector('#receipt-feed');
  const panels=document.querySelector('#paper-panels'),clips=document.querySelector('#strip-clips');
  panels.replaceChildren();clips.replaceChildren();
  const makeSvg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
  const paperArt=makeSvg('g');
  paperArt.id='current-receipt-art';
  this.paperOrder=makeSvg('use');
  paperArt.append(this.paperOrder);
  clips.append(paperArt);
  this.paperStrips=Array.from({length:72},(_,i)=>{
   const clip=makeSvg('clipPath'),bounds=makeSvg('path'),body=makeSvg('path');
   clip.id='receipt-clip-'+i;
   clip.append(bounds);clips.append(clip);
   const strip=makeSvg('g'),layer=makeSvg('g'),ink=makeSvg('use');
   layer.setAttribute('clip-path','url(#'+clip.id+')');
   ink.setAttribute('href','#current-receipt-art');
   body.setAttribute('stroke-width','.35');
   layer.append(ink);strip.append(body,layer);panels.append(strip);
   return {strip,body,bounds,ink};
  });
  this.paperLength=-1;
  this.rollOffset=-1;
  this.orders=[...this.receipt.querySelectorAll('.receipt-order')];
  this.currentOrder=null;
  this.tillTotal=document.querySelector('#till-total');
  this.pendulums=[...document.querySelectorAll('.pendulum')].map((el,i)=>({
   x:Number(el.dataset.x),y:Number(el.dataset.y),string:el.querySelector('.string'),bob:el.querySelector('.bob'),shadow:document.querySelector('.bead-shadow[data-ball="'+i+'"]')
  }));
  this.importScene=document.querySelector('.import-scene');
  this.importPointer=this.importScene.querySelector('.import-pointer');
  this.importTicks=[...this.importScene.querySelectorAll('.import-tick')];
  this.importPictures=[...this.importScene.querySelectorAll('.import-picture')];
  this.importAction=this.importScene.querySelector('.import-importButton');
  this.importSteps=[
   {at:0, action:'catalog', target:'all'},
   {at:1, action:'all', target:'all'},
   {at:1.55, action:'all', target:'MV-02'},
   {at:2.15, action:'four', target:'MV-02'},
   {at:2.65, action:'four', target:'MV-04'},
   {at:3.25, action:'three', target:'MV-04'},
   {at:3.8, action:'three', target:'import'},
   {at:4.45, action:'loading'},
   {at:5.15, action:'shop'},
   {at:10.45, action:'reset'}
  ];
  this.staticMotion=new URLSearchParams(location.search).get('motion')==='static';
  this.importAction.addEventListener('click',()=>{
   if(this.index!==1||this.importAction.disabled)return;
   this.elapsed=4.45;
   this.draw(4.45);
  });
  this.netCount=document.querySelector('#net-count');
  this.netIndicator=document.querySelector('#net-indicator');
  this.digitWheels=[];
  this.displayedOrders=-1;
  const shops=document.querySelectorAll('.net-store');
  const signals=document.querySelectorAll('.net-signal');
  // Two shops share a departure; the last pair leaves in quick succession.
  this.dispatchTimes=[0,1.35,1.35,2.96,4.25,4.57];
  this.routes=[...document.querySelectorAll('.order-route')].map((route,i)=>{
   const length=route.getTotalLength(),signal=signals[i];
   return {route,shop:shops[i],signal,light:signal.querySelector('.net-light'),
    trail:signal.querySelector('.net-trail'),batch:Number(route.dataset.orders),length,
    travel:Math.min(.89,.35+length/720)};
  });
  this.networkPeriod=6.8;
  this.ordersPerCycle=this.routes.reduce((sum,leg)=>sum+leg.batch,0);
  this.motion=matchMedia('(prefers-reduced-motion: reduce)');
  this.index=-1;this.elapsed=0;this.frame=0;
  this.motion.addEventListener('change',()=>this.start());
  document.addEventListener('visibilitychange',()=>this.start());
  addEventListener('pageshow',e=>{if(e.persisted)this.start()});
  addEventListener('beforeprint',()=>{
   this.printing=true;
   cancelAnimationFrame(this.frame);
   this.drawCover(2.8);
   this.drawNetwork(this.networkPeriod-.1);
   this.drawImport(9,true);
  });
  addEventListener('afterprint',()=>{this.printing=false;this.start()});
 }
 show(index){if(index===this.index)return;this.index=index;this.elapsed=0;this.start()}
 start(){
  cancelAnimationFrame(this.frame);
  if(this.index<0||this.index>2||document.hidden||this.printing)return;
  if(this.index===1&&(this.motion.matches||this.staticMotion)){
   this.drawImport(9,true);return;
  }
  if(this.motion.matches||this.staticMotion){
   if(this.index===2){
    const cycle=Math.floor(this.elapsed/this.networkPeriod);
    this.elapsed=(cycle+1)*this.networkPeriod-.1;
    this.drawNetwork(this.elapsed);
   }else this.draw(this.index===0?2.8:9);
   return;
  }
  const period=[26,11,this.networkPeriod][this.index];
  let last;
  const tick=now=>{
   if(last!==undefined)this.elapsed+=Math.max(0,Math.min(now-last,100))/1000;
   last=now;
   this.draw(this.index===2?this.elapsed:this.elapsed%period);
   this.frame=requestAnimationFrame(tick);
  };
  this.draw(this.index===2?this.elapsed:this.elapsed%period);
  this.frame=requestAnimationFrame(tick);
 }
 drawCover(t){
  const step=Math.floor(t/5.2)%this.orders.length,phase=t%5.2;
  function ease(start,end){
   const k=Math.max(0,Math.min(1,(phase-start)/(end-start)));
   return k*k*k*(10+k*(-15+6*k));
  }
  const order=this.orders[step],next=this.orders[(step+1)%this.orders.length];
  const base=[230.56,425.76];
  if(order!==this.currentOrder){
   this.currentOrder=order;
   this.tillTotal.textContent=order.dataset.total;
   this.paperOrder.setAttribute('href','#'+order.id);
   this.preparePaper(base,Number(order.dataset.items));
  }
  const row=Number(order.dataset.row),scroll=ease(4.2,5.12);
  const offset=-155*(row+(row!==Number(next.dataset.row)?scroll:0));
  if(offset!==this.rollOffset){
   this.reel.setAttribute('transform','translate(0 '+offset+')');
   this.rollOffset=offset;
  }
  const run=ease(.32,1.95),tear=ease(3.42,3.61),take=ease(3.64,4.77);
  this.receipt.setAttribute('transform','translate('+(-9*tear-22*take)+' '+(5*tear+12*take)+') rotate('+(-1.5*tear)+' '+base.join(' ')+')');
  this.receipt.style.opacity=run>0?1-take:0;
  this.feedPaper(run);
  // The incoming ball makes contact on the beat. A short travelling
  // deflection crosses the middle three before the opposite ball departs.
  const beat=Math.floor(t),age=t-beat;
  const direction=beat%2===0?1:-1;
  const transfer=.064,travel=Math.max(0,(age-transfer)/(1-transfer));
  const swing=.55*Math.sin(Math.PI*travel);
  this.pendulums.forEach((ball,i)=>{
   const {x,y,string,bob,shadow}=ball;
   const order=direction===1?i:4-i;
   let angle=order===4?direction*swing:0;
   if(order>0&&order<4){
    const pulse=(age-order*.016)/.105;
    if(pulse>0&&pulse<1)angle=direction*.020*Math.sin(Math.PI*pulse)**2;
   }
   if(ball.angle===angle)return;
   ball.angle=angle;
   const dx=87*Math.sin(angle),lift=87*(1-Math.cos(angle));
   const cx=x+dx,cy=y+87-lift+.437*dx;
   // Project vertically onto the centreline between front and rear feet.
   shadow.setAttribute('cx',cx);
   shadow.setAttribute('cy',256.3+.437*(cx-108.5));
   string.setAttribute('d','M'+(x-14)+' '+(y+6)+' L'+cx+' '+cy+' L'+(x+27)+' '+(y-16));
   bob.setAttribute('transform','translate('+cx+' '+cy+')');
  });
 }
 preparePaper(base,items){
  const side=[.81*103,.46*103];
  // Two overhanging bends give the paper a visible underside at each crest.
  const curves=[
   [[0,0],[-10,6],[-17,4],[-23,-12]],
   [[-23,-12],[-34,-44],[-51,-42],[-48,-12]],
   [[-48,-12],[-45,11],[-51,15],[-61,-6]],
   [[-61,-6],[-76,-43],[-92,-39],[-91,-8]],
   [[-91,-8],[-90,21],[-113,35],[-157,57]]
  ];
  function point(u){
   const v=Math.max(0,Math.min(1,u))*5,j=Math.min(4,Math.floor(v)),k=v-j,h=1-k;
   const point=base.map((v,i)=>v+curves[j][0][i]*h**3+3*curves[j][1][i]*k*h*h+
    3*curves[j][2][i]*k*k*h+curves[j][3][i]*k**3);
   // Longer baskets leave more paper beyond the last bend. The folds relax
   // as the detached receipt is pulled away from the blade.
   const tail=Math.max(0,(u-.77)/.23)**2*(items-1);
   point[0]-=tail*11;
   point[1]+=tail*5;
   return point;
  }
  const edge=(a,b)=>'M'+a+'l'+side+'L'+(b[0]+side[0])+','+(b[1]+side[1])+'L'+b+'Z';
  // Each strip is a fixed projection of the same moving paper artwork.
  this.paperStrips.forEach((strip,index,strips)=>{
   const u=index/strips.length,a=point(u),b=point((index+1)/strips.length);
   const dx=b[0]-a[0],dy=b[1]-a[1],front=side[0]*dy-side[1]*dx>0;
   const fill=front?'#fafaf4':'#252a23';
   const tx=dx*strips.length/280,ty=dy*strips.length/280;
   strip.body.setAttribute('fill',fill);
   strip.body.setAttribute('stroke',fill);
   strip.ink.style.display=front?'':'none';
   if(front)strip.ink.setAttribute('transform','matrix('+[.81,.46,tx,ty,a[0]-tx*280*u,a[1]-ty*280*u].join(' ')+')');
   strip.edgeAt=fraction=>edge(a,[a[0]+dx*fraction,a[1]+dy*fraction]);
   strip.fraction=-1;
  });
  this.paperLength=-1;
 }
 feedPaper(run){
  if(run===this.paperLength)return;
  this.paperLength=run;
  this.paperOrder.setAttribute('transform','translate(0 '+(-280*(1-run))+')');
  const exposed=run*this.paperStrips.length;
  this.paperStrips.forEach((strip,i)=>{
   const fraction=Math.max(0,Math.min(1,exposed-i));
   if(fraction===strip.fraction)return;
   if(fraction===0||strip.fraction<=0)strip.strip.style.display=fraction?'':'none';
   if(fraction>0){
    const shape=strip.edgeAt(fraction);
    strip.body.setAttribute('d',shape);
    strip.bounds.setAttribute('d',shape);
   }
   strip.fraction=fraction;
  });
 }
 drawOrderCount(value){
  if(value===this.displayedOrders)return;
  this.displayedOrders=value;
  const integer=Math.floor(value);
  const digits=Math.max(2,String(Math.ceil(value)).length);
  const size=Math.min(43,135/digits);
  if(this.digitWheels.length!==digits){
   this.netCount.replaceChildren();
   this.netCount.setAttribute('font-size',size);
   const make=tag=>document.createElementNS(this.netCount.namespaceURI,tag);
   this.digitWheels=Array.from({length:digits},()=>{
    const wheel=make('g'),current=make('text'),next=make('text');
    current.setAttribute('y',0);next.setAttribute('y',42);
    wheel.append(current,next);this.netCount.append(wheel);
    return {wheel,current,next};
   });
  }
  this.netCount.dataset.value=integer;
  this.digitWheels.forEach(({wheel,current,next},index)=>{
   const place=10**index,digit=Math.floor(integer/place)%10;
   // Higher wheels advance only on carry, including 99 to 100.
   const roll=integer%place===place-1?value-integer:0;
   const x=91-(index+.5)*size*.605,y=40+size*.35-roll*42;
   wheel.setAttribute('transform','translate('+x+' '+y+')');
   const from=index>=2&&integer<place?'':String(digit);
   if(current.textContent!==from)current.textContent=from;
   const to=String((digit+1)%10);
   if(next.textContent!==to)next.textContent=to;
  });
 }
 drawNetwork(t){
  const smooth=x=>x*x*(3-2*x);
  const unit=x=>Math.max(0,Math.min(1,x));
  const cycles=Math.floor(t/this.networkPeriod);
  const time=t%this.networkPeriod;
  let received=cycles*this.ordersPerCycle,indicator=0;
  this.routes.forEach(({route,shop,signal,light,trail,batch,length,travel},index)=>{
   const start=this.dispatchTimes[(index+cycles)%this.routes.length];
   const departure=start+.27,arrival=departure+travel;
   const age=time-start,after=time-arrival;
   const sending=age>=0&&after<0;
   route.classList.toggle('sending',sending);
   shop.classList.toggle('sending',sending);
   if(after>=0){
    const progress=unit(after/.52);
    received+=batch*progress*(2-progress);
   }
   if(age<0||after>=.30){
    signal.setAttribute('opacity','0');
    return;
   }
   const u=unit((time-departure)/(arrival-departure));
   const distance=length*(.18*u+.82*smooth(u));
   const point=route.getPointAtLength(distance);
   const scale=smooth(unit(age/.18))*(1-smooth(unit(after/.12)));
   light.setAttribute('transform','translate('+point.x+' '+point.y+') scale('+scale+')');
   // Sample the track itself so the short white wake follows even the elbows.
   const wake=Math.min(distance,19*Math.sin(Math.PI*u));
   const points=[];
   for(let i=0;i<=4;i++){
    const p=route.getPointAtLength(distance-wake*(1-i/4));
    points.push(p.x.toFixed(2)+' '+p.y.toFixed(2));
   }
   trail.setAttribute('d','M'+points.join(' L'));
   trail.setAttribute('opacity',wake>1?'.65':'0');
   signal.setAttribute('opacity',scale>0?'1':'0');
   if(after>=0)indicator=Math.max(indicator,1-smooth(unit((after-.07)/.23)));
  });
  this.netIndicator.setAttribute('opacity',indicator);
  this.drawOrderCount(received);
 }
 draw(t){
  if(this.index===0){this.drawCover(t);return}
  if(this.index===2){this.drawNetwork(t);return}
  this.drawImport(t,false);
 }
 drawImport(t,still){
  if(still)this.importScene.getAnimations({subtree:true}).forEach(animation=>animation.cancel());
  const step=this.importSteps.findLast(step=>step.at<=t);
  if(this.lastImportStep===step)return;
  this.lastImportStep=step;
  const {action,target}=step;
  const selected=action!=='catalog'&&action!=='reset';
  const partial=action==='four'||action==='three';
  const shop=action==='shop';
  this.importScene.dataset.phase=partial?'partial':action;
  this.importScene.dataset.shop=String(shop);
  this.importTicks.forEach(tick=>{
   const id=tick.dataset.target;
   const excluded=(id==='MV-02'&&action!=='all')||(id==='MV-04'&&!['all','four'].includes(action));
   const filled=selected&&!excluded;
   tick.dataset.filled=String(filled);
   const row=tick.closest('.import-row');
   if(row)row.dataset.muted=String(selected&&!filled);
  });
  this.importAction.disabled=action!=='three';
  this.importAction.textContent=shop?'Импортировано':action==='loading'?'Импортируем…':'Импортировать';
  this.importPictures.forEach((pic,index)=>{
   pic.dataset.onShelf=String(shop);
   const product=pic.closest('.import-product'),caption=product.querySelector('figcaption');
   for(const node of [pic,caption])node.getAnimations().forEach(animation=>animation.cancel());
   if(!shop||still)return;
   const source=this.importScene.querySelector('[data-target="'+product.dataset.product+'"]').closest('.import-row').querySelector('img');
   const from=source.getBoundingClientRect(),to=pic.getBoundingClientRect();
   const scale=to.width/pic.offsetWidth,delay=index*130;
   const origin='translate('+((from.x-to.x)/scale)+'px,'+((from.y-to.y)/scale)+'px) scale('+(from.width/to.width)+','+(from.height/to.height)+')';
   pic.animate([{transform:origin,opacity:0},{transform:origin,opacity:1,offset:.07},{transform:'none',opacity:1}],{duration:710,delay,fill:'backwards',easing:'cubic-bezier(.29,.03,.19,1)'});
   caption.animate([{opacity:0},{opacity:1}],{duration:210,delay:delay+555,fill:'backwards'});
  });
  this.importPointer.style.opacity=target?'1':'0';
  if(target){
   const el=this.importScene.querySelector('[data-target="'+target+'"]');
   const rect=el.getBoundingClientRect(),scene=this.importScene.getBoundingClientRect();
   const scale=scene.width/this.importScene.offsetWidth;
   const x=(rect.left+rect.width*.5-scene.left)/scale;
   const y=(rect.top+rect.height*.55-scene.top)/scale;
   this.importPointer.style.transform='translate('+x+'px,'+y+'px)';
  }
 }
}
