const arcs = document.querySelectorAll(".gauge-arc");

const paint = () => {
  arcs.forEach((arc, index) => {
    const level = arc.dataset.level || "0.75";
    arc.style.setProperty("--level", "0");
    window.setTimeout(() => {
      arc.style.setProperty("--level", level);
    }, 90 * index + 40);
  });
};

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  arcs.forEach((arc) => {
    arc.style.setProperty("--level", arc.dataset.level || "0.75");
  });
} else if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        paint();
        observer.disconnect();
      });
    },
    { threshold: 0.4 }
  );
  const list = document.querySelector(".gauges");
  if (list) observer.observe(list);
} else {
  paint();
}
