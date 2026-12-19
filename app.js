import {content} from './content.js';
import {createPanelTransition} from './modules/panel-transition.js?v=smooth2';
import {createModelStage} from './modules/model-stage.js';
import {createContentCache} from './modules/content-cache.js';
import {createContentController} from './modules/content-controller.js';
const labels=['PROFILE','AI PRODUCT','CONTENT','VISUAL DESIGN','EXPERIENCE','CONTACT'];
const panel=document.querySelector('#app-panel'),reader=document.querySelector('#reader'),stage=document.querySelector('#scene');
let current=0,state='INTRO',opened=false,model=null,menuRect=null;
let pendingHistory=null,pendingResize=false;
let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const isBusy=()=>state==='EXPANDING'||state==='COLLAPSING';
function setState(value){state=value;document.body.dataset.state=value;}
const transition=createPanelTransition({panel,reduced:()=>reduced});
const modelStage=createModelStage({stage,reduced:()=>reduced});
const controller=createContentController({host:reader,nav:document.querySelector('#section-nav'),dialog:document.querySelector('#lightbox'),content,navigate:open,reduced:()=>reduced,notifyProgress:progress});
const cache=createContentCache({host:reader,build:controller.build,activate:controller.activate,deactivate:controller.deactivate});
function getMenuRect(){
  if(innerWidth<=700)return{left:-30,top:100,width:innerWidth+60,height:Math.max(100,innerHeight-285)};
  if(innerWidth<=1000)return{left:130,top:40,width:innerWidth-260,height:innerHeight-90};
  return{left:220,top:0,width:innerWidth-420,height:innerHeight};
}
function miniRect(){return innerWidth<=700?{left:-1,top:innerHeight-2,width:1,height:1}:innerWidth<=1000?{left:0,top:innerHeight-180,width:100,height:150}:{left:8,top:innerHeight-220,width:175,height:195};}
modelStage.layout(getMenuRect());
async function open(index,anchor,fromHistory=false){
  if(isBusy()||!Number.isInteger(index)||index<0||index>=labels.length)return;
  if(state==='INTRO')model?.finishIntro();
  const changing=opened;if(!changing)menuRect=getMenuRect();
  const origin=changing?panel.getBoundingClientRect():model?.screenRect()||{left:innerWidth/2,top:innerHeight/2,width:20,height:20};
  controller.deactivate();current=index;model?.select(index);model?.suspend();
  document.querySelectorAll('#accessible-menu [data-app]').forEach(b=>b.classList.toggle('selected',+b.dataset.app===index));
  setState('EXPANDING');opened=true;panel.hidden=false;reader.style.visibility='hidden';document.querySelector('#section-nav').style.visibility='hidden';
  document.querySelector('#app-name').textContent=`0${index+1} / ${labels[index]}`;
  document.body.classList.add('content-open');
  await Promise.all([transition.enter(origin),modelStage.moveTo(miniRect())]);
  setState('CONTENT');cache.show(index);reader.style.visibility='';document.querySelector('#section-nav').style.visibility='';
  model?.setMode('content');model?.resume();
  if(anchor)reader.querySelector('#'+anchor)?.scrollIntoView({behavior:'instant'});
  reader.focus({preventScroll:true});progress();
  if(pendingResize)applyResize();
  if(!fromHistory&&!pendingHistory)history.pushState({app:index},'',`#${labels[index].toLowerCase().replaceAll(' ','-')}`);
  reconcileHistory();
}
async function close(fromHistory=false){
  if(isBusy()||!opened)return;if(controller.closeOverlay())return;
  controller.deactivate();model?.suspend();setState('COLLAPSING');reader.style.visibility='hidden';document.querySelector('#section-nav').style.visibility='hidden';
  const destination=model?.screenRect()||{left:0,top:innerHeight-100,width:30,height:30};
  await Promise.all([transition.exit(destination),modelStage.moveTo(getMenuRect())]);
  cache.hide();panel.hidden=true;opened=false;document.body.classList.remove('content-open');setState('MENU');
  model?.setMode('menu');model?.resume();reader.style.visibility='';document.querySelector('#section-nav').style.visibility='';
  document.querySelector(`#accessible-menu [data-app="${current}"]`)?.focus({preventScroll:true});
  if(pendingResize)applyResize();
  if(!fromHistory&&!pendingHistory)history.replaceState({},'',location.pathname);
  reconcileHistory();
}
function progress(){const max=reader.scrollHeight-reader.clientHeight;const percentage=max>0?Math.round(reader.scrollTop/max*100):100;document.querySelector('.progress i').style.transform=`scaleX(${percentage/100})`;document.querySelector('#read-progress').textContent=percentage+'%';}
let scrollFrame=0;reader.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;progress()})},{passive:true});
document.querySelectorAll('[data-app]').forEach(b=>b.onclick=()=>open(+b.dataset.app));
document.querySelector('#back').onclick=()=>close();
document.querySelector('#restart').onclick=()=>reader.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
document.querySelector('#prev-app').onclick=()=>open((current+5)%6);
document.querySelector('#next-app').onclick=()=>open((current+1)%6);
document.querySelector('#reset').onclick=()=>model?.resetView();
document.querySelector('#skipIntro').onclick=()=>model?.finishIntro();
document.querySelector('#motion').onclick=e=>{reduced=!reduced;document.body.classList.toggle('reduced',reduced);e.target.setAttribute('aria-pressed',String(reduced));if(reduced)model?.finishIntro();};
addEventListener('keydown',event=>{
  if(event.target.matches('input,textarea,[contenteditable=true],video'))return;
  if(controller.keyboard(event))return;
  if(opened&&['Escape','Backspace'].includes(event.key)){event.preventDefault();close();return;}
  if(opened||isBusy()||state==='INTRO')return;
  if(event.key==='ArrowUp'||event.key==='ArrowDown'){event.preventDefault();model?.navigate(event.key==='ArrowUp'?-1:1);}
  if(event.key==='Enter'&&!event.target.closest('button,a')){event.preventDefault();model?.confirm();}
});
function reconcileHistory(){
  if(isBusy()||!pendingHistory)return;
  const destination=pendingHistory;pendingHistory=null;
  if(Number.isInteger(destination.app))void open(destination.app,null,true);else void close(true);
}
addEventListener('popstate',event=>{pendingHistory={app:event.state?.app};reconcileHistory();});
function applyResize(){
  if(isBusy())return;
  pendingResize=false;menuRect=getMenuRect();
  modelStage.layout(menuRect,opened?miniRect():menuRect);
  model?.resize();
  model?.resetView();model?.resume();
}
let resizeTimer;addEventListener('resize',()=>{
  pendingResize=true;
  clearTimeout(resizeTimer);resizeTimer=setTimeout(applyResize,120);
});
// Diagnostic compatibility only: rendering code never reads these globals.
window.portfolio={open,close,get state(){return state},get busy(){return isBusy()},get opened(){return opened}};
try{
  const {createConsole}=await import('./model.js?v=smooth2');
  model=createConsole({host:stage,onReady:()=>{window.introState={playing:false,phase:'READY'};document.querySelector('#skipIntro').hidden=true;if(!opened)setState('MENU');},onIntro:()=>{window.introState={playing:true,phase:'INTRO'};},onSelect:index=>document.querySelectorAll('#accessible-menu [data-app]').forEach(b=>b.classList.toggle('selected',+b.dataset.app===index)),onConfirm:index=>open(index),onBack:()=>close()});
  window.consoleModel=model;
}catch(error){console.error(error);document.querySelector('#fallback').hidden=false;document.querySelector('#skipIntro').hidden=true;setState('MENU');}
