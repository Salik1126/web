/* 局部換頁：只替換 #page，音樂播放器與狐狸留在原地 */
(function(){
var page=document.getElementById('page');
// 直接雙擊開檔 (file://) 時瀏覽器不允許 fetch，維持一般換頁
if(!page||!window.fetch||!/^https?:$/.test(location.protocol))return;

// 網址改變後相對路徑的基準也會變，先把常駐元素的路徑固定成絕對網址
document.querySelectorAll('.fox').forEach(function(el){
  if(el.getAttribute('src')!==el.src)el.src=el.src;
});

function key(u){return u.pathname.replace(/\/index\.html$/,'/')+u.search}
var shown=key(location),request=0,loading=false,timer;

// 捲動位置記在每一筆瀏覽紀錄裡，上一頁／下一頁才回得到原處
history.scrollRestoration='manual';
function remember(){clearTimeout(timer);history.replaceState({y:scrollY},'')}
addEventListener('scroll',function(){
  clearTimeout(timer);
  if(!loading)timer=setTimeout(remember,150);
},{passive:true});

function scrollToPlace(url,y){
  var target=url.hash&&document.getElementById(url.hash.slice(1));
  if(typeof y==='number')scrollTo({top:y,behavior:'instant'});
  else if(target)target.scrollIntoView({behavior:'instant'});
  else scrollTo({top:0,behavior:'instant'});
}

function load(url,push,y){
  var id=++request;
  loading=true;clearTimeout(timer);
  fetch(url.href).then(function(r){
    if(!r.ok)throw new Error(r.status);
    return r.text();
  }).then(function(html){
    if(id!==request)return;  // 使用者又點了別頁，丟掉舊結果
    var doc=new DOMParser().parseFromString(html,'text/html');
    var next=doc.getElementById('page');
    if(!next)throw new Error('no #page');
    if(push)history.pushState({},'',url.href);  // 先換網址，新內容的相對路徑才正確
    page.replaceChildren.apply(page,[].map.call(next.childNodes,function(n){return document.importNode(n,true)}));
    document.title=doc.title;
    shown=key(url);
    document.dispatchEvent(new Event('page:load'));
    page.focus({preventScroll:true});
    scrollToPlace(url,y);
    loading=false;
  }).catch(function(){
    if(id!==request)return;
    location.replace(url.href);  // 出錯時退回一般換頁
    if(!push)location.reload();
  });
}

document.addEventListener('click',function(e){
  var a=e.target.closest('a[href]');
  if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  if(a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
  var url=new URL(a.href);
  if(url.origin!==location.origin||!/(\.html|\/)$/.test(url.pathname))return;
  remember();
  if(key(url)===shown&&url.hash){request++;loading=false;return}  // 同頁錨點交給瀏覽器
  e.preventDefault();
  load(url,true);
});

addEventListener('popstate',function(e){
  clearTimeout(timer);
  var url=new URL(location.href),y=e.state?e.state.y:undefined;
  if(key(url)===shown){request++;loading=false;scrollToPlace(url,y)}
  else load(url,false,y);
});

if(history.state&&typeof history.state.y==='number')scrollToPlace(new URL(location.href),history.state.y);
})();
