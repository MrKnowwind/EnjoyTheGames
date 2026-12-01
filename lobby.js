const filters = document.querySelector("[data-filters]");
const gameList = document.querySelector("[data-game-list]");
const resultCount = document.querySelector("[data-result-count]");
const cardTemplate = document.querySelector("#game-card");
const placeholder = "./assets/game-placeholder.webp";

if (games.length) {
  renderRecommendations();
  addFilter("全部", games);
  for (const category of new Set(games.map((game) => game.category))) {
    addFilter(category, games.filter((game) => game.category === category));
  }
  filters.firstElementChild.setAttribute("aria-pressed", "true");
  renderGames(games);
} else {
  document.querySelector("[data-empty-library]").hidden = false;
}

function playUrl(id) {
  return `./play.html?game=${encodeURIComponent(id)}`;
}

function renderRecommendations() {
  if (typeof recentGameReleases === "undefined") return;
  const cutoff = Date.now() / 1000 - 30 * 24 * 60 * 60;
  const recent = games.filter((game) => recentGameReleases[game.id] >= cutoff)
    .sort((a, b) => recentGameReleases[b.id] - recentGameReleases[a.id])
    .slice(0, 5);
  if (!recent.length) return;

  const carousel = document.querySelector("[data-recommendations]");
  const controls = carousel.querySelector("[data-recommendation-controls]");
  const slides = carousel.querySelector("[data-recommendation-slides]");
  const dots = controls.querySelector(".hero-dots");
  const pause = controls.querySelector(".hero-pause");
  const template = document.querySelector("#recommendation-card");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let active = 0;
  let timer;

  recent.forEach((game, index) => {
    const slide = template.content.firstElementChild.cloneNode(true);
    const image = slide.querySelector("img");
    image.src = game.cover || placeholder;
    if (index === 0) image.fetchPriority = "high";
    slide.querySelector("h2").textContent = game.title;
    slide.querySelector("p").textContent = game.description;
    slide.querySelector("a").href = playUrl(game.id);
    slide.inert = index !== 0;
    if (index === 0) slide.dataset.motion = "current";
    else slide.setAttribute("aria-hidden", "true");
    slides.append(slide);

    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `推荐 ${index + 1}/${recent.length} · ${game.title}`);
    if (index === 0) dot.setAttribute("aria-current", "true");
    dot.addEventListener("click", () => select(index));
    dots.append(dot);
  });

  carousel.hidden = false;
  if (recent.length === 1) return;
  controls.hidden = false;

  function select(index) {
    if (index === active) return;
    const previous = active;
    active = index;
    for (const [position, slide] of Array.from(slides.children).entries()) {
      slide.inert = position !== active;
      if (position === active) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
      if (position === active) slide.dataset.motion = "enter";
      else if (position === previous) slide.dataset.motion = "exit";
      else delete slide.dataset.motion;
    }
    dots.children[previous].removeAttribute("aria-current");
    dots.children[active].setAttribute("aria-current", "true");
    schedule();
  }

  function schedule() {
    clearTimeout(timer);
    if (!document.hidden && !carousel.matches(":hover, :focus-within") &&
        !reduceMotion.matches && pause.getAttribute("aria-pressed") !== "true") {
      timer = setTimeout(() => select((active + 1) % recent.length), 6000);
    }
  }

  pause.addEventListener("click", () => {
    const paused = pause.getAttribute("aria-pressed") !== "true";
    pause.setAttribute("aria-pressed", String(paused));
    pause.textContent = paused ? "▶" : "Ⅱ";
    schedule();
  });
  carousel.addEventListener("pointerenter", schedule);
  carousel.addEventListener("pointerleave", schedule);
  carousel.addEventListener("focusin", schedule);
  carousel.addEventListener("focusout", () => setTimeout(schedule, 0));
  document.addEventListener("visibilitychange", schedule);
  reduceMotion.addEventListener("change", () => {
    pause.hidden = reduceMotion.matches;
    schedule();
  });
  pause.hidden = reduceMotion.matches;
  schedule();
}

function addFilter(label, matches) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => {
    filters.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    renderGames(matches);
  });
  filters.append(button);
}

function renderGames(matches) {
  const cards = matches.map((game) => {
    const card = cardTemplate.content.cloneNode(true);
    card.querySelector("a").href = playUrl(game.id);
    card.querySelector("img").src = game.cover || placeholder;
    card.querySelector("h3").textContent = game.title;
    card.querySelector(".card-category").textContent = game.category;
    card.querySelector(".card-description").textContent = game.description;
    return card;
  });
  gameList.replaceChildren(...cards);
  resultCount.textContent = `共 ${matches.length} 款游戏`;
}
