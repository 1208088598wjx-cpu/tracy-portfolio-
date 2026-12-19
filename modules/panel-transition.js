/** Owns DOM animation only. Accepts rectangles, never a renderer or model. */
export function createPanelTransition({ panel, reduced = () => false }) {
  const timing = () => ({duration: reduced() ? 1 : 650, easing:'cubic-bezier(.22,.72,.2,1)',fill:'both'});
  function keyframe(from,to) {
    return `translate(${from.left-to.left}px, ${from.top-to.top}px) scale(${Math.max(1,from.width)/Math.max(1,to.width)}, ${Math.max(1,from.height)/Math.max(1,to.height)})`;
  }
  async function run(origin, entering) {
    const finalPanel=panel.getBoundingClientRect();
    const collapsed=keyframe(origin,finalPanel);
    const panelAnimation=panel.animate(entering ? [{transform:collapsed,opacity:.25},{transform:'none',opacity:1}] : [{transform:'none',opacity:1},{transform:collapsed,opacity:0}],timing());
    try {await panelAnimation.finished;}
    finally {
      panel.style.opacity=entering?'':'0';
      panelAnimation.cancel();
    }
  }
  return {
    enter(origin) { return run(origin,true); },
    exit(screen) { return run(screen,false); },
  };
}
