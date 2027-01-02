const root = document.documentElement;

// Theme toggle: flips between light and dark and remembers the choice.
const currentTheme = () =>
  root.dataset.theme ||
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

document.querySelector(".theme").addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = next;
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (document.startViewTransition && !reduced) document.startViewTransition(apply);
  else apply();
  try {
    localStorage.setItem("theme", next);
  } catch {}
});

// Mark the sidebar link for the section currently being read.
const links = [...document.querySelectorAll(".side nav a")];
if ("IntersectionObserver" in window) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          if (link.getAttribute("href") === `#${entry.target.id}`)
            link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    },
    { rootMargin: "-30% 0px -65% 0px" }
  );
  document.querySelectorAll("main section[id]").forEach((s) => spy.observe(s));
}
