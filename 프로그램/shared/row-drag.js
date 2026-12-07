/* 행 번호에서 시작한 드래그는 표시 중인 행 순서대로 전체 열을 선택한다. */
(function(root){'use strict';
 function create(options){let drag=null,frame=0;
  function stop(){if(!drag)return;document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',stop);document.removeEventListener('pointercancel',stop);root.removeEventListener?.('blur',stop);if(frame)root.cancelAnimationFrame?.(frame);frame=0;drag=null;}
  function update(){if(!drag)return;const host=options.host(),body=host?.querySelector('[data-sheet-body]');if(!host?.isConnected||!body){stop();return;}const bounds=body.getBoundingClientRect(),y=Math.max(bounds.top+95,Math.min(bounds.bottom-5,drag.y)),x=Math.max(bounds.left+3,Math.min(bounds.right-3,drag.x));const hit=document.elementFromPoint?.(x,y)||drag.target,tr=hit?.closest('tbody tr[data-size-key]');if(!tr||!host.contains(tr))return;const index=options.rows().findIndex(r=>r.key===tr.dataset.sizeKey);if(index>=0&&index!==drag.end){drag.end=index;options.select(drag.anchor,index);}}
  function tick(){frame=0;if(!drag)return;const body=options.host()?.querySelector('[data-sheet-body]');if(!body)return stop();const b=body.getBoundingClientRect(),direction=drag.y<b.top+95?-1:drag.y>b.bottom-30?1:0;if(direction)body.scrollTop+=direction*18;update();if(drag&&root.requestAnimationFrame)frame=root.requestAnimationFrame(tick);}
  function move(e){if(!drag||e.pointerId!=null&&drag.pointerId!=null&&e.pointerId!==drag.pointerId)return;if(e.buttons===0)return stop();drag.x=e.clientX;drag.y=e.clientY;drag.target=e.target;if(e.cancelable)e.preventDefault();update();}
  function begin(e,index,anchor=index){if(e.button!=null&&e.button!==0)return;stop();drag={pointerId:e.pointerId,anchor,end:index,x:e.clientX,y:e.clientY,target:e.target};options.select(anchor,index);document.addEventListener('pointermove',move);document.addEventListener('pointerup',stop);document.addEventListener('pointercancel',stop);root.addEventListener?.('blur',stop);if(root.requestAnimationFrame)frame=root.requestAnimationFrame(tick);}
  return{begin,stop,active:()=>!!drag};
 }
 const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.RowDragSelection=api;
})(typeof window==='object'?window:globalThis);
