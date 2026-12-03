/**
 * Runs before hydration. Enables "pre-animation" hidden states only when the
 * user accepts motion, and removes them if motion fails to start within
 * 2.5 s, so content is never left invisible.
 */
const script = `(function(){try{var d=document.documentElement;if(!window.matchMedia||!matchMedia('(prefers-reduced-motion: no-preference)').matches)return;d.dataset.motion='1';setTimeout(function(){if(!d.dataset.motionReady)delete d.dataset.motion},2500)}catch(e){}})();`;

export function MotionScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
