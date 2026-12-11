const menus = [...document.querySelectorAll(".mast-menu")];
for (const menu of menus) {
  menu.addEventListener("toggle", () => {
    if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
  });
}
document.addEventListener("click", (event) => {
  if (!event.target.closest(".mast-menu")) for (const menu of menus) menu.open = false;
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const active = menus.find((menu) => menu.open);
  if (active) {
    active.open = false;
    active.querySelector("summary").focus();
  }
});

const strip = document.querySelector(".market-strip-track");
if (strip) {
  const previous = document.querySelector("[data-strip=previous]");
  const next = document.querySelector("[data-strip=next]");
  const update = () => {
    previous.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
  };
  for (const [button, direction] of [[previous, -1], [next, 1]]) {
    button.addEventListener("click", () => strip.scrollBy({left: strip.clientWidth * direction, behavior: "smooth"}));
  }
  strip.addEventListener("scroll", update, {passive: true});
  new ResizeObserver(update).observe(strip);
  update();
}

const presentation = document.querySelector(".home-video");
presentation?.addEventListener("toggle", () => {
  if (presentation.open && !presentation.querySelector("iframe")) {
    presentation.querySelector("template").after(presentation.querySelector("template").content.cloneNode(true));
  }
});

const rootPath = document.querySelector(".mast .logo").href;
const search = document.querySelector(".cci-search");
const searchInput = search.querySelector("input");
const searchList = search.querySelector("ul");
const searchStatus = search.querySelector("[role=status]");
const normalize = (value) => value.toLocaleLowerCase("ru").replaceAll("ё", "е");

document.querySelector(".footer-search").addEventListener("click", () => {
  search.showModal();
  searchInput.focus();
});
search.querySelector("button").addEventListener("click", () => search.close());
searchInput.addEventListener("input", () => {
  const words = normalize(searchInput.value).trim().split(/\s+/).filter(Boolean);
  searchList.replaceChildren();
  if (!words.length) {
    searchStatus.textContent = "";
    return;
  }
  const matches = (window.cciSearch ?? []).map(({title, href, text}) => {
    const t = normalize(title);
    const haystack = normalize(title + " " + text);
    return {title, href, score: words.every((word) => haystack.includes(word))
      ? 1 + words.filter((word) => t.includes(word)).length : 0};
  }).filter((item) => item.score).sort((a, b) => b.score - a.score).slice(0, 15);
  searchStatus.textContent = matches.length ? "" : "По вашему запросу ничего не найдено.";
  for (const item of matches) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = new URL(item.href, rootPath).href;
    link.textContent = item.title;
    row.append(link);
    searchList.append(row);
  }
});
