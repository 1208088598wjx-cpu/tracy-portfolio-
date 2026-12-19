/** Reading UI only. Model and transitions are intentionally absent. */
export function createContentController({host,nav,dialog,content,navigate,reduced,notifyProgress}) {
  let images=[],imageIndex=0,trigger=null,observer=null;
  function showImage(i){imageIndex=(i+images.length)%images.length;const button=images[imageIndex];if(!dialog.open){trigger=document.activeElement;dialog.showModal()}dialog.querySelector('#lightbox-image').src=button.dataset.image;dialog.querySelector('#lightbox-image').alt=button.dataset.label;dialog.querySelector('#lightbox-name').textContent=button.dataset.label;dialog.querySelector('#original-link').href=button.dataset.image;}
  function closeImage(){dialog.close();trigger?.focus({preventScroll:true})}
  dialog.querySelector('#lightbox-close').onclick=closeImage;
  dialog.querySelector('#prev-image').onclick=()=>showImage(imageIndex-1);
  dialog.querySelector('#next-image').onclick=()=>showImage(imageIndex+1);
  dialog.oncancel=e=>{e.preventDefault();closeImage()};
  dialog.onclick=e=>{if(e.target===dialog)closeImage()};
  function pause(){host.querySelectorAll('video').forEach(v=>v.pause())}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  host.addEventListener('click',async e=>{
    const button=e.target.closest('button');if(!button||!host.contains(button))return;
    if(button.matches('.art'))return showImage(images.indexOf(button));
    if(button.hasAttribute('data-app'))return navigate(+button.dataset.app,button.dataset.anchor);
    if(button.hasAttribute('data-tab')){
      host.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b===button)));
      host.querySelectorAll('.interface-view').forEach((view,i)=>view.hidden=i!==+button.dataset.tab);return;
    }
    if(button.hasAttribute('data-video')){
      const video=host.querySelector('#film');video.pause();video.src=`assets/video${button.dataset.video}.mp4`;video.poster=`assets/video${button.dataset.video}.jpg`;video.load();host.querySelector('#film-title').textContent=button.dataset.title;host.querySelectorAll('[data-video]').forEach(b=>b.classList.toggle('active',b===button));return;
    }
    if(button.hasAttribute('data-copy')){
      try{await navigator.clipboard.writeText(button.dataset.copy);host.querySelector('#copy-status').textContent=button.dataset.copy.includes('@')?'邮箱已复制':'电话已复制'}catch{host.querySelector('#copy-status').textContent='复制失败，请手动复制'}
    }
  });
  function anchorClick(e){const a=e.target.closest('a[href^="#"]');if(!a)return;const target=host.querySelector(a.hash);if(target){e.preventDefault();target.scrollIntoView({behavior:reduced()?'instant':'smooth'})}}
  host.addEventListener('click',anchorClick);nav.addEventListener('click',anchorClick);
  return {
    build(key){const template=document.createElement('template');template.innerHTML=content[key];return [...template.content.childNodes];},
    activate(){
      images=[...host.querySelectorAll('.art')];
      nav.innerHTML=[...host.querySelectorAll('section')].map(s=>`<a href="#${s.id}">${s.querySelector('.section-title small')?.textContent||'PROFILE'}</a>`).join('');
      observer?.disconnect();observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('reveal');observer.unobserve(e.target)}}),{root:host,threshold:.08});
      host.querySelectorAll('.section-title,figure,.columns,.timeline article').forEach(el=>{if(!el.classList.contains('reveal'))observer.observe(el)});notifyProgress();
    },
    deactivate(){observer?.disconnect();pause();},
    keyboard(event){if(!dialog.open)return false;if(event.key==='ArrowLeft')showImage(imageIndex-1);if(event.key==='ArrowRight')showImage(imageIndex+1);return true;},
    closeOverlay(){if(!dialog.open)return false;closeImage();return true;},
  };
}
