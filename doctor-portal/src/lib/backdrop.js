// Ambient, interactive page background: drifting gradient blobs, one that eases toward the
// pointer, and a dot grid that brightens around the cursor. Pure CSS vars + one rAF loop.
export const initBackdrop = () => {
  if (document.querySelector(".backdrop")) return;
  const el = document.createElement("div");
  el.className = "backdrop";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<i class="bd-blob b1"></i><i class="bd-blob b2"></i><i class="bd-blob b3"></i><i class="bd-follow"></i><i class="bd-grid"></i><i class="bd-grain"></i>';
  document.body.prepend(el);

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let tx = window.innerWidth * 0.6, ty = window.innerHeight * 0.3, x = tx, y = ty, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    el.style.setProperty("--px", `${x.toFixed(1)}px`);
    el.style.setProperty("--py", `${y.toFixed(1)}px`);
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(tick) : 0;
  };
  window.addEventListener(
    "pointermove",
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      raf ||= requestAnimationFrame(tick);
    },
    { passive: true }
  );
  tick();
};
