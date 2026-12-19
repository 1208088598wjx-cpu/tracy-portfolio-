/** Per-app nodes and scroll positions survive detaching; no animation/model knowledge. */
export function createContentCache({host,build,activate,deactivate}) {
  const entries=new Map();let active=null;
  function leave(){
    if(!active)return;
    active.scroll=host.scrollTop;
    deactivate(active);
    active.nodes=[...host.childNodes];
    host.replaceChildren();active=null;
  }
  return {
    show(key){
      leave();
      if(!entries.has(key))entries.set(key,{key,nodes:build(key),scroll:0});
      active=entries.get(key);host.replaceChildren(...active.nodes);
      activate(active);host.scrollTop=active.scroll;return active;
    },
    hide:leave,
    current(){return active;},
  };
}
