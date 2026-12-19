/** Presents a fixed-size drawing surface. Knows only DOM geometry, never a renderer. */
export function createModelStage({stage, reduced = () => false}) {
  let frame;

  function transformFor(slot) {
    const scale = Math.min(slot.width / frame.width, slot.height / frame.height);
    const x = slot.left + (slot.width - frame.width * scale) / 2 - frame.left;
    const y = slot.top + (slot.height - frame.height * scale) / 2 - frame.top;
    return `translate(${x}px, ${y}px) scale(${scale})`;
  }

  return {
    layout(menu, slot = menu) {
      frame = {...menu};
      Object.assign(stage.style, {
        inset: 'auto', left: `${frame.left}px`, top: `${frame.top}px`,
        width: `${frame.width}px`, height: `${frame.height}px`,
        transform: transformFor(slot),
      });
    },

    async moveTo(slot) {
      const destination = transformFor(slot);
      if (stage.style.transform === destination) return;
      const animation = stage.animate([
        {transform: stage.style.transform}, {transform: destination},
      ], {
        duration: reduced() ? 1 : 650,
        easing: 'cubic-bezier(.22,.72,.2,1)', fill: 'both',
      });
      try { await animation.finished; }
      finally {
        // Commit the same transform before removing the animation: no final-frame resize.
        stage.style.transform = destination;
        animation.cancel();
      }
    },
  };
}
