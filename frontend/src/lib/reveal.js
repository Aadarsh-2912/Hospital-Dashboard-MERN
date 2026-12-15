// Fades elements up as they scroll into view. CSS lives in revamp.css (.rv / .rv-in).
// Elements are tagged automatically so pages need no markup changes.
const TARGETS = "main section .container > *, .site-footer .container > *";

export const initReveal = () => {
  if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("rv-in");
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  const tag = (root) => {
    root.querySelectorAll?.(TARGETS).forEach((el) => {
      if (el.classList.contains("rv") || el.classList.contains("reveal") || el.querySelector(".reveal") || el.closest(".portal, .auth, .hero")) return;
      const index = [...el.parentElement.children].indexOf(el);
      el.style.setProperty("--rv-d", `${Math.min(index, 5) * 70}ms`);
      el.classList.add("rv");
      io.observe(el);
    });
  };

  tag(document);
  new MutationObserver((mutations) => {
    for (const m of mutations) m.addedNodes.forEach((n) => n.nodeType === 1 && tag(n.matches?.("main, section") ? n.parentElement || n : n));
  }).observe(document.getElementById("root"), { childList: true, subtree: true });
};

/** A 2px reading-progress line along the top edge. */
export const initScrollProgress = () => {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);
  let raf = 0;
  const update = () => {
    raf = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
  };
  window.addEventListener("scroll", () => (raf ||= requestAnimationFrame(update)), { passive: true });
  update();
};
