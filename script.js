(function(){
var root=document.documentElement;
var sw=document.querySelector('.theme');
var dusk=document.querySelector('.dusk');
function setTheme(t){root.dataset.theme=t;
  if(dusk){dusk.classList.remove('run');void dusk.offsetWidth;dusk.classList.add('run')}
  if(sw)sw.setAttribute('aria-checked',String(t==='dark'));try{localStorage.setItem('theme',t)}catch(e){}}
if(sw){
  sw.setAttribute('aria-checked',String(root.dataset.theme==='dark'));
  sw.addEventListener('click',function(){setTheme(root.dataset.theme==='dark'?'light':'dark')});
}
var side=document.querySelector('.side'),about=document.getElementById('about'),end=document.getElementById('end');
if(side&&about){
  // sidebar copies the photo, text and links from the About section (edit them in one place)
  side.querySelector('.side-photo').innerHTML=about.querySelector('.photo').innerHTML;
  side.querySelector('.side-text').innerHTML=about.querySelector('.text').innerHTML;
  side.querySelector('.side-links').innerHTML=about.querySelector('.links').innerHTML;
}
var calm=matchMedia('(prefers-reduced-motion:reduce)');
function update(){
  if(side&&about&&end){
    side.classList.toggle('show',about.getBoundingClientRect().bottom<innerHeight*0.3&&end.getBoundingClientRect().top>innerHeight*0.8);
  }
}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
update();
})();

/* ---------- 霧氣散去 ---------- */
(function(){
var cv=document.querySelector('.mist');
if(!cv)return;
var ctx=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
var hero=document.querySelector('.hero');
var END=0.55;  // 捲過首屏高度的 55% 時霧完全散開
// 只讀取捲動位置，不攔截任何捲動；往回捲霧就重新聚攏
function progress(){return Math.min(Math.max(scrollY/(hero.offsetHeight*END),0),1)}
var seed=7;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
// 可無縫重複的分形雜訊，再做扭曲，讓邊界不規則
function fbm(){
  var out=new Float32Array(65536),amp=1,o,x,y;
  for(o=4;o<=64;o*=2,amp*=0.55){
    var g=[],i;for(i=0;i<o*o;i++)g.push(rnd());
    for(y=0;y<256;y++)for(x=0;x<256;x++){
      var fx=x*o/256,fy=y*o/256,x0=fx|0,y0=fy|0,x1=(x0+1)%o,y1=(y0+1)%o,
          sx=fx-x0,sy=fy-y0;sx=sx*sx*(3-2*sx);sy=sy*sy*(3-2*sy);
      var t=g[y0*o+x0]+(g[y0*o+x1]-g[y0*o+x0])*sx,
          u=g[y1*o+x0]+(g[y1*o+x1]-g[y1*o+x0])*sx;
      out[y*256+x]+=(t+(u-t)*sy)*amp;
    }
  }
  var lo=1e9,hi=-1e9;
  out.forEach(function(v){if(v<lo)lo=v;if(v>hi)hi=v});
  return out.map(function(v){return (v-lo)/(hi-lo)});
}
var base=fbm(),wx=fbm(),wy=fbm(),noise=new Float32Array(65536);
for(var y=0;y<256;y++)for(var x=0;x<256;x++){
  var i=y*256+x;
  noise[i]=base[(((y+(wy[i]-.5)*60)&255)<<8)|((x+(wx[i]-.5)*60)&255)];
}
function at(x,y){return noise[((y&255)<<8)|(x&255)]}
var w,h,img,clear;
function size(){
  var r=cv.getBoundingClientRect(),k=300/Math.max(r.width,r.height);
  w=cv.width=Math.max(2,Math.round(r.width*k));h=cv.height=Math.max(2,Math.round(r.height*k));
  img=ctx.createImageData(w,h);clear=new Float32Array(w*h);
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){
    // 每一點「何時散開」：中央先開、兩側後開，加雜訊讓邊緣不規則
    var d=Math.min(Math.abs(x/w-.5)*2,1),
        n=Math.min(Math.max((at(x*.9+130,y*1.3+70)-.5)*1.7+.5,0),1);
    clear[y*w+x]=d*.62+n*.38;
  }
}
function mistColor(){
  var s=getComputedStyle(document.documentElement);
  return s.getPropertyValue('--mr')+','+s.getPropertyValue('--mg')+','+s.getPropertyValue('--mb');
}
function draw(t,p){
  var c=mistColor().split(',');
  var px=img.data,x,y,i=0;
  for(y=0;y<h;y++)for(x=0;x<w;x++,i++){
    // 紋理往左右兩側推開；tanh 讓中央連續過渡，不會有接縫
    var sx=x-p*w*.3*Math.tanh((x/w-.5)*5),
        a=at(sx*.7+t*6,y*1.8),      // 遠層：橫向薄霧
        b=at(sx*1.5-t*11+90,y*2.4+t*2+40),           // 近層：反向飄動
        k=(p*1.75-clear[i]-(b-.5)*.35)/.55;
    k=k<0?0:k>1?1:k*k*(3-2*k);
    var alpha=(.83+(a-.5)*.4+(b-.5)*.3)*(1-k);
    px[i*4]=+c[0];px[i*4+1]=+c[1];px[i*4+2]=+c[2];
    px[i*4+3]=alpha>.96?245:alpha*255;
  }
  ctx.putImageData(img,0,0);
}
var t=0,p=progress(),last=0,drawn=-1,color='';
function frame(now){
  requestAnimationFrame(frame);
  p=progress();
  cv.style.visibility=p>=1?'hidden':'visible';
  if(p>=1){last=0;return}
  // 捲動時立刻重畫；靜止時約 30fps 做細微飄動
  var now_color=mistColor();
  if(p===drawn&&now_color===color&&(calm||now-last<32))return;
  color=now_color;
  if(last&&!calm)t+=Math.min((now-last)/1000,.1);
  last=now;drawn=p;draw(t,p);
}
size();draw(0,p);
addEventListener('resize',function(){size();draw(t,p)});
requestAnimationFrame(frame);
})();

/* ---------- 背景音樂 ---------- */
(function(){
var audio=document.getElementById('bgm'),btn=document.querySelector('.music');
if(!audio||!btn)return;
// 用 sessionStorage：同一個分頁換頁會記得，下次重新造訪仍從靜音開始
function get(k){try{return sessionStorage.getItem(k)}catch(e){return null}}
function set(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}
var ready=false;  // 跳到上次位置之前不存檔，以免進度被 0 蓋掉
audio.addEventListener('loadedmetadata',function(){
  var t=+get('music-time')||0;
  if(t<audio.duration)audio.currentTime=t;
  ready=true;
},{once:true});
function save(){if(ready)set('music-time',audio.currentTime)}
function show(){
  var on=!audio.paused,label=on?'關閉音樂':'播放音樂';
  btn.setAttribute('aria-pressed',String(on));btn.setAttribute('aria-label',label);btn.title=label;
}
function play(){var r=audio.play();if(r)r.catch(show)}
audio.addEventListener('play',show);
audio.addEventListener('pause',show);
audio.addEventListener('timeupdate',save);
addEventListener('pagehide',save);
btn.addEventListener('click',function(){
  if(audio.paused){set('music-on','1');play()}
  else{set('music-on','0');save();audio.pause()}
});
// 換頁後若瀏覽器擋下自動播放，在下一次點擊或按鍵時接著播
function resume(e){
  if(get('music-on')==='1'&&audio.paused&&!btn.contains(e.target))play();
}
document.addEventListener('click',resume);
document.addEventListener('keydown',resume);
if(get('music-on')==='1')play();
// 按「上一頁」回來時，對齊最新的播放進度
addEventListener('pageshow',function(e){
  if(!e.persisted)return;
  if(ready)audio.currentTime=+get('music-time')||0;
  if(get('music-on')==='1')play();else audio.pause();
});
})();
