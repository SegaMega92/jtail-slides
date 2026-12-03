// The cabinet plays the same actions a presenter can perform with its joystick and key.
class ShopArcade {
  constructor(cabinet) {
    this.cabinet = cabinet;
    this.screen = cabinet.querySelector('.arcade-game');
    this.stick = cabinet.querySelector('.arcade-stick');
    this.key = cabinet.querySelector('.arcade-key');
    this.alt = cabinet.querySelector('.arcade-alt');
    this.shadow = cabinet.querySelector('.arcade-stick-shadow');
    this.motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.motion.addEventListener('change', () => { if (this.active) this.start(); });
    this.items = [
      {title:'КРЕМ PDRN',price:'3 058 ₽',image:'@@sprite-pdrn@@'},
      {title:'МАСЛО РОЗЫ',price:'1 545 ₽',image:'@@sprite-rose-oil@@'},
      {title:'DEEP WATER',price:'2 196 ₽',image:'@@sprite-deep-water@@'}
    ];
    this.active = false;
    this.timer = null;
    document.addEventListener('visibilitychange', () => this.syncTimer());
    for (const [node, input] of [[this.stick,'move'],[this.alt,'move'],[this.key,'confirm']]) {
      node.addEventListener('click', () => this.manual(input));
      node.addEventListener('keydown', e => {
        if (!['Enter',' '].includes(e.key)) return;
        e.preventDefault(); e.stopPropagation(); this.manual(input);
      });
    }
    this.screen.addEventListener('click', e => {
      const target = e.target.closest('[data-choice]');
      if (target) this.manual('confirm',Number(target.dataset.choice));
    });
  }
  show(active) {
    if (this.active === active) return;
    this.active = active;
    if (active) this.start();
    else {
      this.clearTimer();
      this.cabinet.getAnimations({subtree:true}).forEach(a=>a.cancel());
    }
  }
  start() {
    this.clearTimer();
    this.quiet = this.motion.matches || document.documentElement.classList.contains('launch-static');
    this.round = 0; this.previewed = false; this.stage = this.quiet ? 'done' : 'intro';
    this.layout = 0; this.cursor = 0; this.selected = this.quiet ? [0,1,2] : [];
    this.screen.removeAttribute('display');
    this.render();
    if (!this.quiet) this.schedule();
  }
  resetRound() {
    this.round++; this.stage = 'layout'; this.cursor = this.layout;
    this.selected = []; this.previewed = false;
  }
  manual(input, choice) {
    if (!this.active) return;
    this.clearTimer();
    if (choice !== undefined) this.cursor = choice;
    this.act(input);
    if (this.stage==='shrink') this.wait(650,()=>{this.act('confirm'); if(!this.quiet)this.schedule();});
    else if (!this.quiet) this.wait(11000,()=>this.schedule());
  }
  clearTimer() {
    clearTimeout(this.timer);
    this.timer = null;
    this.pending = null;
  }
  wait(ms, action) {
    this.clearTimer();
    this.remaining = ms;
    this.pending = action;
    this.syncTimer();
  }
  syncTimer() {
    if (!this.pending) return;
    if (document.hidden) {
      if (this.timer !== null) {
        clearTimeout(this.timer);
        this.timer = null;
        this.remaining = Math.max(0, this.due - performance.now());
      }
    } else if (this.timer === null) {
      this.due = performance.now() + this.remaining;
      this.timer = setTimeout(() => {
        const action = this.pending;
        this.clearTimer();
        action();
      }, this.remaining);
    }
  }
  schedule() {
    const time = {intro:1600,layout:1100,items:680,domain:1750,done:3500,shrink:640};
    this.wait(time[this.stage],()=>{
      let input = 'confirm';
      if (this.stage === 'layout' && !this.previewed) input = 'move';
      if (this.stage === 'items' && (this.selected.includes(this.cursor) || (this.cursor === 3 && !this.selected.length))) input = 'move';
      this.act(input);
      this.schedule();
    });
  }
  kick(part, frames, duration) {
    if (this.quiet || !part) return;
    part.getAnimations().forEach(a=>a.cancel());
    part.animate(frames,{duration,easing:'cubic-bezier(.24,.68,.28,1)'});
  }
  press(key) {
    this.kick(key,[{transform:'none'},{transform:'translateY(6px) scale(1.025,.97)',offset:.23},{transform:'translateY(6px)',offset:.42},{transform:'translateY(-2px)',offset:.72},{transform:'none'}],285);
  }
  act(input) {
    const before = this.stage;
    if (input === 'move') {
      const count = {intro:2,layout:2,items:4}[this.stage];
      if (!count) return;
      this.cursor = (this.cursor+1)%count;
      if (this.stage==='layout') { this.layout=this.cursor; this.previewed=true; }
      const angle=this.cursor%2 ? 21 : -21;
      this.kick(this.stick,[{transform:'none'},{transform:'rotate('+(-angle*.14)+'deg)',offset:.12},{transform:'rotate('+angle+'deg)',offset:.39},{transform:'rotate('+(-angle*.20)+'deg)',offset:.72},{transform:'none'}],370);
      this.kick(this.shadow,[{transform:'none'},{transform:'rotate('+(-angle*.6)+'deg) scaleX(1.13)',offset:.39},{transform:'rotate('+(angle*.1)+'deg)',offset:.72},{transform:'none'}],370);
      this.press(this.alt);
    } else {
      this.press(this.key);
      if (this.stage==='intro') {
        this.stage='layout'; this.layout=this.cursor===1 ? 1 : 0; this.cursor=this.layout; this.previewed=false;
      } else if (this.stage==='layout') {
        this.layout=this.cursor; this.stage='items'; this.cursor=0;
      } else if (this.stage==='items') {
        if (this.cursor===3) {
          if (this.selected.length) { this.stage='domain'; this.cursor=0; }
        } else {
          const id=this.cursor;
          this.selected=this.selected.includes(id) ? this.selected.filter(x=>x!==id) : [...this.selected,id];
        }
      } else if (this.stage==='domain') this.stage='done';
      else if (this.stage==='done') this.stage='shrink';
      else this.resetRound();
    }
    this.render();
    if (this.stage==='shrink' && before!=='shrink') {
      this.kick(this.screen.querySelector('.arcade-window'),[{transform:'translate(0px,0px) scale(1)'},{transform:'translate(39px,24px) scale(.696)'}],650);
    }
    if (this.stage==='items' && before==='items' && input==='confirm' && this.selected.includes(this.cursor)) {
      this.kick(this.screen.querySelector('[data-item="'+this.cursor+'"]'),[{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],220);
    }
  }
  render() {
    const ink='#192424', base='#222d34', plum='#434055', lilac='#beb1fa', lime='#eaff24', paper='#f2f3dc';
    const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
    const label=(x,y,msg,size,c,anchor='start')=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" text-anchor="'+anchor+'">'+msg+'</text>';
    const tab=(x,y,w,msg,id)=>{
      const on=this.cursor===id;
      const large=this.stage==='intro',height=large?24:16;
      return '<g data-choice="'+id+'">'+rect(x+2,y+2,w,height,ink)+rect(x,y,w,height,on?lime:plum)+(on?'<path d="M'+(x+3)+' '+(y+(large?9:5))+'h2v1h2v1h2v2h-2v1h-2v1h-2z" fill="'+ink+'"/>':'')+label(x+w/2,y+(large?17:11),msg,large?10:7,on?ink:paper,'middle')+'</g>';
    };
    const step={layout:0,items:1,domain:2};
    const frame=(title,index)=>label(12,17,title,10,paper)+[0,1,2].map((v)=>rect(193+v*16,10,12,4,v<=index?lime:plum)).join('');
    const finished=['done','shrink'].includes(this.stage);
    let html=rect(0,0,256,164,base);
    if (this.stage==='intro') {
      html+=tab(54,54,148,'НАЧАТЬ',0)+tab(54,91,148,'НАСТРОЙКИ',1);
    } else {
      if (!finished) html+=frame(['ВИД ВИТРИНЫ','ТОВАРЫ','ДОМЕН'][step[this.stage]],step[this.stage]);
      const cards=[];
      const order=this.stage==='layout' ? [0,1,2] : this.selected;
      // Both layouts use the actual product art, reduced to 16 colours per image.
      for(let i=0;i<(finished ? order.length : 3);i++){
        const feature=this.layout===1;
        const x=feature?(i===0?8:127):8+i*72;
        const y=feature&&i===2?89:34;
        const w=feature?(i===0?111:91):65;
        const h=feature&&i>0?46:99;
        const id=order[i],item=this.items[id], filled=item&&this.stage!=='layout';
        const photoH=feature&&i>0?42:70;
        let card=rect(x,y,w,h,'#e2e4ce');
        if(filled){
          const picW=feature&&i>0?43:w;
          card+='<image href="'+item.image+'" x="'+x+'" y="'+y+'" width="'+picW+'" height="'+photoH+'" preserveAspectRatio="xMidYMid slice"/>';
          if(picW===w) card+=label(x+2,y+photoH+10,item.title,Math.min(6,w/11),ink)+label(x+2,y+photoH+22,item.price,6,ink);
          else card+=label(x+47,y+15,['КРЕМ','МАСЛО','КРЕМ'][id],6,ink)+label(x+47,y+32,item.price,5,ink);
        }else{
          card+=rect(x+5,y+h-16,Math.round(w*.68),3,'#aab3a4')+rect(x+5,y+h-9,Math.round(w*.38),3,'#bac3b5');
        }
        cards.push('<g data-item="'+id+'">'+card+'</g>');
      }
      const connected=finished;
      const window=rect(0,0,228,145,ink)+rect(2,2,224,141,paper)+rect(2,2,224,23,lilac)
        +rect(7,7,13,12,ink)+rect(11,10,5,6,lime)
        +label(27,18,connected?'ВАШ-БРЕНД.RU':'ВИТРИНА',8,ink)
        +rect(206,9,10,2,ink)+rect(206,14,10,2,ink)+cards.join('');
      const dims=finished?'translate(10 7) scale(1.035)':'translate(46 29) scale(.72)';
      html+='<g class="arcade-window"><g transform="'+dims+'">'+window+'</g></g>';
      if(this.stage==='layout') html+=tab(12,144,109,'СЕТКА',0)+tab(134,144,109,'ОБЛОЖКА',1);
      if(this.stage==='items') {
        const names=['КРЕМ','МАСЛО','DEEP','ДАЛЕЕ'];
        names.forEach((name,i)=>{
          const x=7+i*62;
          html+=tab(x,144,57,name,i);
          if(this.selected.includes(i)) html+=rect(x+3,145,3,3,this.cursor===i?ink:lime);
        });
      }
      if(this.stage==='domain') html+=tab(62,144,132,'ВАШ-БРЕНД.RU',0);
    }
    this.screen.innerHTML=html;
    this.screen.dataset.stage=this.stage;
    this.screen.dataset.layout=this.layout;
    // The next round begins at the same position as the shrunken window.
    if(this.stage==='shrink' && !this.quiet){
      const g=this.screen.querySelector('.arcade-window');
      g.style.transform='translate(39px,24px) scale(.696)';
    }
    const led=this.cabinet.querySelector('.arcade-led');
    if(led) led.setAttribute('fill',finished?lime:'#99ad85');
  }
}
