// The generated Quarto outline and the HTML editions use different markup.
(() => {
  const toc = document.querySelector("main .legacy-toc, main .spec-layout > nav");
  if (!toc) return;
  const sections = [...toc.querySelectorAll('a[href^="#"]')].map(link => ({
    link, target: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(item => item.target);
  if (!sections.length) return;

  const small = matchMedia("(max-width: 960px)");
  const heading = toc.firstElementChild;
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = heading.textContent;
  function setLayout() {
    if (small.matches) {
      heading.remove();
      details.replaceChildren(summary, ...toc.childNodes);
      toc.append(details);
      details.open = false;
    } else if (details.isConnected) {
      summary.remove();
      toc.replaceChildren(heading, ...details.childNodes);
    }
  }
  setLayout();
  small.addEventListener("change", setLayout);

  let current;
  function highlight() {
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const active = bottom ? sections.at(-1) :
      sections.filter(item => item.target.getBoundingClientRect().top <= 70).at(-1) || sections[0];
    if (active === current) return;
    current?.link.removeAttribute("aria-current");
    current = active;
    current.link.setAttribute("aria-current", "location");
    if (!small.matches && toc.scrollHeight > toc.clientHeight) {
      const area = toc.getBoundingClientRect();
      const entry = current.link.getBoundingClientRect();
      if (entry.top < area.top || entry.bottom > area.bottom) toc.scrollTop += entry.top - area.top - 10;
    }
  }
  addEventListener("scroll", highlight, {passive: true});
  addEventListener("resize", highlight);
  addEventListener("load", highlight);
  highlight();
})();
