// Native scrolling owns the document. Only a mouse drag on the overlay writes scrollTop.
export const scrollbar = `<div id="rail" aria-hidden="true" hidden><div></div></div>
<script>
(()=>{
  const rail=document.getElementById('rail'), thumb=rail.firstElementChild;
  const root=document.documentElement;
  let range, travel, grab, idle, frame;
  function paint(){
    frame=0;
    if(rail.hidden)return;
    const y=Math.max(0,Math.min(1,scrollY/range));
    thumb.style.transform='translateY('+y*travel+'px)';
  }
  function measure(){
    const view=root.clientHeight, full=root.scrollHeight;
    range=full-view;
    rail.hidden=range<=0;
    if(rail.hidden)return;
    const track=view-12, size=Math.min(112,Math.max(32,track*view/full));
    travel=track-size;
    thumb.style.height=size+'px';
    paint();
  }
  function show(){
    rail.classList.add('show');
    clearTimeout(idle);
    idle=setTimeout(()=>rail.classList.remove('show'),900);
  }
  window.addEventListener('scroll',()=>{
    if(!rail.hidden && !frame)frame=requestAnimationFrame(paint);
    show();
  },{passive:true});
  thumb.onpointerdown=e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    e.preventDefault();
    grab=e.clientY-thumb.getBoundingClientRect().top;
    thumb.setPointerCapture(e.pointerId);
    rail.classList.add('drag');
  };
  thumb.onpointermove=e=>{
    if(thumb.hasPointerCapture(e.pointerId) && grab!=null && travel>0)
      window.scrollTo({top:(e.clientY-grab-6)*range/travel,behavior:'instant'});
  };
  thumb.onlostpointercapture=()=>{
    grab=null;
    rail.classList.remove('drag');
    show();
  };
  window.addEventListener('resize',measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
})();
</script>`
