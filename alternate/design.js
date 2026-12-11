document.querySelectorAll("[data-filter]").forEach((section) => {
  const buttons = [...section.querySelectorAll("[data-choice]")];
  const items = [...section.querySelectorAll("[data-item]")];
  const search = section.querySelector("input[type=search]");
  const year = section.querySelector("select");
  const empty = section.querySelector("[data-empty]");
  let choice = buttons.find((button) => button.getAttribute("aria-pressed") === "true").dataset.choice;

  function update() {
    const query = search?.value.trim().toLocaleLowerCase("ru") ?? "";
    for (const item of items) {
      const inCategory = choice === "all" || item.dataset.category === choice;
      const inYear = !year || year.value === "all" || year.value === item.dataset.year;
      item.hidden = !(inCategory && inYear && item.textContent.toLocaleLowerCase("ru").includes(query));
    }
    for (const group of section.querySelectorAll("[data-group]")) {
      group.hidden = !group.querySelector("[data-item]:not([hidden])");
    }
    empty.hidden = items.some((item) => !item.hidden);
  }
  for (const button of buttons) {
    button.addEventListener("click", () => {
      choice = button.dataset.choice;
      for (const other of buttons) other.setAttribute("aria-pressed", other === button);
      update();
    });
  }
  search?.addEventListener("input", update);
  year?.addEventListener("change", update);
  update();
});

const canvas = document.querySelector(".chart-canvas");
if (canvas) {
  const allPoints = JSON.parse(document.querySelector("#freight-series").textContent);
  const controls = [...document.querySelectorAll("[data-months]")];
  const slider = document.querySelector("#chart-position");
  const reading = document.querySelector("#chart-reading");
  const formatter = new Intl.NumberFormat("ru", {maximumFractionDigits: 2});
  const dateFormatter = new Intl.DateTimeFormat("ru", {timeZone: "UTC", day: "numeric", month: "short", year: "numeric"});
  const tickFormatter = new Intl.DateTimeFormat("ru", {timeZone: "UTC", month: "short", year: "2-digit"});
  const context = canvas.getContext("2d");
  let points = [];
  let area = {};

  function draw() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.scale(ratio, ratio);
    area = {left: 31, top: 13, width: width - 49, height: height - 38};
    const minDate = +new Date(points[0][0]);
    const maxDate = +new Date(points.at(-1)[0]);
    const values = points.map((point) => point[1]);
    const interval = Math.max(2, Math.ceil((Math.max(...values) - Math.min(...values)) / 8) * 2);
    const min = Math.floor(Math.min(...values) / interval) * interval;
    const max = Math.ceil(Math.max(...values) / interval) * interval;
    const x = (time) => area.left + (time - minDate) * area.width / (maxDate - minDate || 1);
    const y = (value) => area.top + (max - value) * area.height / (max - min || 1);
    context.font = "12px Cera, sans-serif";
    context.lineWidth = 1;
    context.textBaseline = "middle";
    context.fillStyle = "#4c5363";
    for (let value = min; value <= max; value += interval) {
      context.textAlign = "right";
      context.fillText(formatter.format(value), area.left - 7, y(value));
      context.beginPath();
      context.strokeStyle = "#e3e9f4";
      context.moveTo(area.left, y(value));
      context.lineTo(area.left + area.width, y(value));
      context.stroke();
    }
    const positions = points.map(([date, value]) => [x(+new Date(date)), y(value)]);
    const base = area.top + area.height;
    const gradient = context.createLinearGradient(0, area.top, 0, base);
    gradient.addColorStop(0, "#d1e5ff");
    gradient.addColorStop(1, "#f7faff");
    context.beginPath();
    positions.forEach(([px, py], index) => index ? context.lineTo(px, py) : context.moveTo(px, py));
    context.lineTo(positions.at(-1)[0], base);
    context.lineTo(positions[0][0], base);
    context.closePath();
    context.fillStyle = gradient;
    context.fill();
    context.beginPath();
    positions.forEach(([px, py], index) => index ? context.lineTo(px, py) : context.moveTo(px, py));
    context.strokeStyle = "#1a4afc";
    context.lineWidth = 2.4;
    context.stroke();
    const marker = positions[Number(slider.value)];
    context.beginPath();
    context.setLineDash([3, 3]);
    context.lineWidth = 1;
    context.moveTo(marker[0], area.top);
    context.lineTo(marker[0], base);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    context.arc(...marker, 4, 0, Math.PI * 2);
    context.fillStyle = "#1a4afc";
    context.fill();
    context.fillStyle = "#4c5363";
    const count = width < 400 ? 3 : 5;
    for (let index = 0; index < count; index += 1) {
      const tick = minDate + index * (maxDate - minDate) / (count - 1);
      context.textAlign = index === 0 ? "left" : index === count - 1 ? "right" : "center";
      context.fillText(tickFormatter.format(tick), x(tick), base + 14);
    }
  }

  function select(index) {
    slider.value = index;
    const [date, value] = points[index];
    reading.textContent = dateFormatter.format(new Date(date)) + " · " + formatter.format(value) + " $/т";
    slider.setAttribute("aria-valuetext", reading.textContent);
    draw();
  }

  function changePeriod(button) {
    for (const other of controls) other.setAttribute("aria-pressed", other === button);
    const date = new Date(allPoints.at(-1)[0]);
    date.setUTCMonth(date.getUTCMonth() - Number(button.dataset.months));
    points = button.dataset.months === "0" ? allPoints : allPoints.filter(([day]) => +new Date(day) >= +date);
    slider.max = points.length - 1;
    select(points.length - 1);
  }

  for (const button of controls) button.addEventListener("click", () => changePeriod(button));
  slider.addEventListener("input", () => select(Number(slider.value)));
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const offset = event.clientX - canvas.getBoundingClientRect().left - area.left;
    const start = +new Date(points[0][0]);
    const end = +new Date(points.at(-1)[0]);
    const target = start + (offset / area.width) * (end - start);
    const index = points.reduce((nearest, [date], current) => (
      Math.abs(+new Date(date) - target) < Math.abs(+new Date(points[nearest][0]) - target) ? current : nearest
    ), 0);
    if (String(index) !== slider.value) select(index);
  });
  window.addEventListener("resize", draw);
  document.fonts.ready.then(draw);
  changePeriod(controls.find((button) => button.getAttribute("aria-pressed") === "true"));
}
