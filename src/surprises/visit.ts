import {choose, scenes} from './chance.mjs';

// Only browsing surfaces. No articles, editors, live games or other immersive views.
const places = ['/', '/games/', '/journal/', '/about/', '/favorites/', '/log/', '/archives/', '/tags/', '/categories/', '/stats/'];
const key = 'bubu:surprise:v1';
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const preview = new URLSearchParams(location.search).get('event');

function busy(){
  return document.hidden || reduced.matches || root.dataset.motion === 'off' ||
    (root.dataset.scene === 'flight' && location.pathname === '/') ||
    (!preview && (root.hasAttribute('data-preview') || root.hasAttribute('data-shower'))) ||
    !!document.fullscreenElement || !!document.querySelector(
      'dialog[open], #warp:not([hidden]), .immersive, #choices:not([hidden]), #nav.expanded, input:focus, textarea:focus, [contenteditable]:focus'
    );
}

function last(){
  try { return JSON.parse(localStorage.getItem(key) || 'null') } catch { return null }
}

function schedule(){
  if (reduced.matches || root.dataset.motion === 'off') return;
  if (!preview && (navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData) return;
  const previous = last();
  const name = preview === null ? choose(previous, Date.now()) : scenes.find(id => id === preview);
  if (!name) return;

  const controller = new AbortController();
  const {signal} = controller;
  let stop: (() => void) | undefined;
  let idleAfter = 0;
  let loading = false;
  const start = async () => {
    // Let the visitor scroll to a card first. Do not animate over an interaction.
    const remaining = idleAfter - Date.now();
    if (remaining > 0) {
      timer = window.setTimeout(start,remaining);
      return;
    }
    loading = true;
    if (busy()) return cancel();
    try {
      const {play} = await import('./scenes');
      if (signal.aborted || busy() || (!preview && last()?.at !== previous?.at)) return cancel();
      const scene = play(name);
      stop = scene.remove;
      timer = window.setTimeout(cancel, scene.duration);
      if (!preview) {
        try { localStorage.setItem(key, JSON.stringify({name, at:Date.now()})) } catch {}
      }
    } catch { cancel() } // Optional art should never block navigation, even when offline.
  };
  let timer = window.setTimeout(start, preview ? 450 : 6500 + Math.random() * 6500);
  function interact(){
    if (loading || preview) cancel();
    else idleAfter = Date.now() + 3000;
  }

  function cancel(){
    clearTimeout(timer);
    controller.abort();
    observer.disconnect();
    stop?.();
  }
  const observer = new MutationObserver(() => { if (busy()) cancel() });
  observer.observe(root,{attributes:true,attributeFilter:['data-motion','data-scene','data-preview','data-shower']});
  for (const type of ['keydown','pointerdown','resize','scroll','wheel']){
    window.addEventListener(type,interact,{signal,passive:true});
  }
  window.addEventListener('pagehide',cancel,{signal});
  document.addEventListener('fullscreenchange',cancel,{signal});
  document.addEventListener('visibilitychange',cancel,{signal});
  reduced.addEventListener('change',cancel,{signal});
}

if (places.includes(location.pathname) && window.self === window.top) schedule();
