/**
 * Runs before hydration. Enables "pre-animation" hidden states only when the
 * user accepts motion. Fail-open after 2.5 s, per island: every animated
 * element that is not inside an island marked `data-motion-island="ready"`
 * is marked done (visible). If no island started at all, the motion flag is
 * removed entirely. Content is never left invisible by a partial failure.
 */
const script = `(function(){try{var d=document.documentElement;if(!window.matchMedia||!matchMedia('(prefers-reduced-motion: no-preference)').matches)return;d.dataset.motion='1';setTimeout(function(){var l=document.querySelectorAll('[data-anim]:not([data-anim-done]),[data-anim-mask]:not([data-anim-done])');for(var i=0;i<l.length;i++){if(!l[i].closest('[data-motion-island="ready"]'))l[i].setAttribute('data-anim-done','')}if(!d.dataset.motionReady)delete d.dataset.motion},2500)}catch(e){}})();`;

export function MotionScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
