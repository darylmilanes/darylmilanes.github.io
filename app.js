document.querySelectorAll('.appicon img').forEach(img=>{const fallback=()=>img.remove();img.addEventListener('error',fallback,{once:true});if(img.complete&&!img.naturalWidth)fallback()});

const drawer=document.getElementById('drawer'),menu=document.getElementById('menu');let lastNav=Array.from(drawer.querySelectorAll('nav a')).find(a=>a.hash===location.hash)||drawer.querySelector('nav a');function markNav(){drawer.querySelectorAll('nav a').forEach(a=>{if(a===lastNav)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}markNav();menu.onclick=()=>{drawer.showModal();menu.setAttribute('aria-expanded','true');(lastNav||drawer.querySelector('a')).focus({preventScroll:true});(lastNav||drawer.querySelector('a')).scrollIntoView({block:'nearest'})};menu.setAttribute('aria-expanded','false');drawer.addEventListener('click',e=>{if(!e.target.closest('a')){e.preventDefault();drawer.close()}});let destination=null;drawer.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{lastNav=a;markNav();destination=document.getElementById(a.hash.slice(1));drawer.close()}));window.addEventListener("hashchange",()=>{lastNav=Array.from(drawer.querySelectorAll("nav a")).find(a=>a.hash===location.hash)||lastNav;markNav()});drawer.addEventListener('close',()=>{menu.setAttribute('aria-expanded','false');if(destination&&destination.id!=='top'){destination.setAttribute('tabindex','-1');destination.focus({preventScroll:true});destination=null}else{destination=null;menu.focus({preventScroll:true})}});const theme=document.getElementById('theme');let manualTheme=false;let dark=matchMedia('(prefers-color-scheme: dark)').matches;try{const saved=localStorage.getItem('portfolio-theme');if(saved==='dark'||saved==='light'){manualTheme=true;dark=saved==='dark'}}catch{}function apply(){document.body.classList.toggle('dark',dark);theme.setAttribute('aria-pressed',String(dark));theme.setAttribute('aria-label',dark?'Switch to light mode':'Switch to dark mode');document.querySelector('meta[name=theme-color]').content=dark?'#17292D':'#EEE9DF'}apply();
// Each frame uses the same path commands so the browser can interpolate the ink edge.
function inkFrames(x,y,w,h,phase){
  const reach=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+8;
  const round=n=>n.toFixed(1);
  const tau=2*Math.PI;
  function frame(t){
    const radius=reach*t;
    const ripple=Math.min(radius*.19,reach*.085)*(1-t**5);
    const points=Array.from({length:96},(_,i)=>{
      const a=i*tau/96;
      const r=radius+ripple*(.62*Math.sin(7*a+phase+3*t)+.4*Math.cos(13*a-5*t)+.24*Math.sin(21*a+6*t));
      return [x+r*Math.cos(a),y+r*Math.sin(a)];
    });
    const mid=(p,q)=>round((p[0]+q[0])/2)+' '+round((p[1]+q[1])/2);
    let path='M'+mid(points[95],points[0]);
    points.forEach((p,i)=>{path+=' Q'+p.map(round).join(' ')+' '+mid(p,points[(i+1)%96])});
    path+=' Z';
    // Satellite drops appear ahead of the pool and merge into it.
    for(let i=0;i<24;i++){
      const a=phase+i*2.4;
      const d=reach*(.14+.72*((i*7)%24)/24);
      const u=Math.min(1,Math.max(0,(radius-d+reach*.19)/(reach*.19)));
      const r=round(u*Math.min(17,reach*(.005+.004*(i%4))));
      const cx=x+d*Math.cos(a),cy=y+d*Math.sin(a);
      const arc=' A'+r+' '+r+' 0 1 1 ';
      path+=' M'+round(cx-Number(r))+' '+round(cy)+arc+round(cx+Number(r))+' '+round(cy)+arc+round(cx-Number(r))+' '+round(cy)+' Z';
    }
    return (100*t)+'%{clip-path:path("'+path+'")}';
  }
  return Array.from({length:17},(_,i)=>frame(i/16)).join('\n');
}
let spill;
theme.onclick=()=>{
  manualTheme=true;
  dark=!dark;
  try{localStorage.setItem('portfolio-theme',dark?'dark':'light')}catch{}
  if(spill){
    spill.skipTransition();
    apply();
    return;
  }
  if(!document.startViewTransition ||
     matchMedia('(prefers-reduced-motion: reduce)').matches){
    apply();
    return;
  }
  if(!CSS.supports('clip-path','path("M0 0 L1 1 Z")')){
    document.startViewTransition(apply);
    return;
  }
  const box=theme.getBoundingClientRect();
  const style=document.createElement('style');
  try{
    style.textContent='@keyframes portfolioInk{'+inkFrames(box.left+box.width/2,box.top+box.height/2,innerWidth,innerHeight,dark?0:1.7)+'}'+
      '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}'+
      '::view-transition-new(root){animation:portfolioInk 850ms cubic-bezier(.25,.08,.34,1) both}';
    document.head.append(style);
    spill=document.startViewTransition(apply);
    spill.ready.catch(()=>{});
    const cleanup=()=>{style.remove();spill=null};
    spill.finished.then(cleanup,cleanup);
  }catch{style.remove();spill=null;apply()}
};
let category='All';const search=document.getElementById('search');function filter(){let count=0;document.querySelectorAll('.undergroup').forEach(g=>{let n=0;g.querySelectorAll('.pending').forEach(p=>{p.hidden=!(category==='All'||category===g.dataset.group)||!p.textContent.toLowerCase().includes(search.value.trim().toLowerCase());if(!p.hidden)n++});g.hidden=!n;count+=n});document.getElementById('empty').hidden=!!count}document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{category=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter()});search.oninput=filter;document.getElementById('year').textContent=new Date().getFullYear();

// Follow the system theme until the visitor explicitly chooses a theme.
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',e=>{if(manualTheme)return;dark=e.matches;apply()});

(() => {
  const panel=document.querySelector('#recognition .panel');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!panel || reduced.matches || !window.IntersectionObserver || !panel.animate) return;

  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting)) return;
    observer.disconnect();
    if(reduced.matches) return;
    const reveal=(element,delay)=>element.animate(
      [{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {duration:350,delay,easing:'ease-out',fill:'backwards'}
    );
    panel.querySelectorAll('.competency').forEach((group,index)=>{
      reveal(group,index*220);
      group.querySelectorAll('li').forEach((item,i)=>reveal(item,index*220+90+i*65));
    });
  },{threshold:0.08});
  observer.observe(panel);
})();

(() => {
  const output=document.getElementById('typed-strength');
  if(!output) return;
  const words=document.querySelector('.strength-list').textContent.split(', ');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0, length=0, deleting=false, timer;
  function type(){
    const word=words[index];
    length+=deleting?-1:1;
    output.textContent=word.slice(0,length);
    let delay=deleting?52:95;
    if(length===word.length){
      deleting=true;
      delay=1550;
    }else if(length===0){
      deleting=false;
      index=(index+1)%words.length;
      delay=280;
    }
    timer=setTimeout(type,delay);
  }
  function sync(){
    clearTimeout(timer);
    if(reduced.matches){
      output.textContent=words.slice(0,2).join(' · ');
      index=length=0;
      deleting=false;
    }else if(!document.hidden){
      type();
    }
  }
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
})();
