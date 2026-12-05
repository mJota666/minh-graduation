const CONFIG = {
  graduateName: "Quang Minh",
  ceremonyAt: "2026-12-06T07:30:00+07:00",
  fallbackGuest: "bạn",
  nabLateGuests: ["em kudo", "em brian", "em wren", "em marco", "em khoa", "em hân", "minh anh"],
};

function calendarDays(year, month) {
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)];
}

console.assert(calendarDays(2026, 11).length === 32 && calendarDays(2026, 11)[6] === 6, "Calendar layout failed");

function vietnamToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  return Object.fromEntries(parts.filter(({ type }) => type !== "literal").map(({ type, value }) => [type, Number(value)]));
}

const [year, eventMonth, eventDay] = CONFIG.ceremonyAt.slice(0, 10).split("-").map(Number);
document.querySelector("#ceremony-date").textContent = `${eventDay} tháng ${eventMonth} năm ${year}`;

function renderEventCalendar() {
  const calendar = document.querySelector("#event-calendar");
  const month = eventMonth - 1;
  const today = vietnamToday();
  const content = [];
  if (today.year === year && today.month === month + 1) {
    const todayLabel = document.createElement("span");
    todayLabel.className = "calendar-today-note";
    todayLabel.textContent = `${today.day} · today`;
    content.push(todayLabel);
  }
  const grid = document.createElement("div");
  grid.className = "calendar-grid";
  ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].forEach((label) => {
    const weekday = document.createElement("span");
    weekday.className = "calendar-weekday";
    weekday.textContent = label;
    grid.append(weekday);
  });
  calendarDays(year, month).forEach((day) => {
    const cell = document.createElement("span");
    cell.className = "calendar-day";
    if (day) {
      cell.textContent = day;
      cell.classList.toggle("today", today.year === year && today.month === month + 1 && today.day === day);
      cell.classList.toggle("event-day", day === eventDay);
      if (day === eventDay) {
        cell.setAttribute("aria-label", `${day} tháng ${month + 1}, ngày lễ tốt nghiệp`);
      }
    } else {
      cell.setAttribute("aria-hidden", "true");
    }
    grid.append(cell);
  });
  calendar.replaceChildren(...content, grid);
}

renderEventCalendar();
setInterval(renderEventCalendar, 60000);

const params = new URLSearchParams(window.location.search);
const { inviteVersion, inviteGuest } = document.documentElement.dataset;
const version = inviteVersion || params.get("v")?.replace(/^v/, "");
const rawGuest = inviteGuest || params.get("guest") || params.get("name") || params.get("to");
const guest = rawGuest?.trim().slice(0, 80) || CONFIG.fallbackGuest;
const hasLateMeeting = version === "3" && CONFIG.nabLateGuests.includes(guest.normalize("NFC").toLowerCase());
const meetingHour = hasLateMeeting ? "11:30" : { "1": "12:00", "2": "11:00", "3": "11:00", __proto__: null }[version];
const graduateName = version === "3" ? "Minh.Nguyen15" : CONFIG.graduateName;
if (version === "3") {
  document.querySelectorAll("[data-graduate]").forEach((node) => { node.textContent = graduateName; });
  document.querySelector(".cover-name").classList.add("cover-name-alias");
  document.querySelector(".hero").setAttribute("aria-label", `Thiệp mời tốt nghiệp của ${graduateName}`);
  document.querySelector(".closing-photo img")?.setAttribute("alt", `${graduateName} tại HCMUS`);
}
if (meetingHour) {
  document.querySelectorAll("[data-default-meeting]").forEach((node) => { node.hidden = true; });
  const meeting = document.querySelector("#meeting-variant");
  meeting.textContent = meetingHour;
  meeting.hidden = false;
}

document.querySelectorAll("[data-guest]").forEach((node) => { node.textContent = guest; });
document.title = rawGuest ? `${guest}, ${graduateName} mời bạn đến lễ tốt nghiệp!` : `Thiệp mời tốt nghiệp của ${graduateName}`;

const card = document.querySelector("#invitation-card");
function toggleCard() {
  const isOpen = card.classList.toggle("open");
  card.setAttribute("aria-expanded", String(isOpen));
}
card.addEventListener("click", toggleCard);
card.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleCard(); }
});

function updateCountdown() {
  const remaining = Math.max(0, new Date(CONFIG.ceremonyAt).getTime() - Date.now());
  const values = {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor((remaining / 3600000) % 24),
    minutes: Math.floor((remaining / 60000) % 60),
    seconds: Math.floor((remaining / 1000) % 60),
  };
  Object.entries(values).forEach(([id, value]) => {
    document.querySelector(`#${id}`).textContent = String(value).padStart(2, "0");
  });
}
updateCountdown();
setInterval(updateCountdown, 1000);

let campusMap;
let campusMapPromise;
function showCampusMap(route) {
  const container = document.querySelector("#campus-map");
  if (!campusMapPromise) {
    campusMapPromise = import("./campus-map.js?v=20261203.6")
      .then(({ createCampusMap }) => {
        campusMap = createCampusMap(container);
        return campusMap;
      })
      .catch(() => {
        container.querySelector(".map-loading").textContent = "Không tải được bản đồ 3D.";
        return null;
      });
  }
  campusMapPromise.then((map) => {
    if (!map) return;
    map.setRoute(route);
  });
}

function selectRoute(route) {
  const rideMode = route === "ride";
  document.querySelectorAll(".route-tab").forEach((tab) => {
    const selected = tab.dataset.route === route;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  document.querySelector("#ride-destination").hidden = !rideMode;
  document.querySelector("#hcmus-directions").hidden = route !== "hcmus";
  document.querySelector("#nowzone-directions").hidden = route !== "nowzone";
  document.querySelector("#campus-map").setAttribute("aria-describedby", rideMode ? "map-description" : `${route}-directions map-description`);
  const mapLink = document.querySelector(".map-link");
  mapLink.href = route === "nowzone" ? "https://www.google.com/maps/search/?api=1&query=Nowzone+Fashion+Mall+Nguyen+Van+Cu" : document.querySelector(".inside-venue").href;
  document.querySelector(".map-shell").hidden = rideMode;
  document.querySelector("#journey").classList.toggle("ride-mode", rideMode);
  if (!rideMode) requestAnimationFrame(() => showCampusMap(route));
}
document.querySelectorAll(".route-tab").forEach((tab) => tab.addEventListener("click", () => selectRoute(tab.dataset.route)));
document.querySelector("#copy-destination").addEventListener("click", async (event) => {
  const destination = "HCMUS VNUHCM - University of Science";
  event.currentTarget.textContent = "Đã sao chép";
  try {
    await navigator.clipboard.writeText(destination);
  } catch {
    const input = document.createElement("textarea");
    input.value = destination;
    document.body.append(input);
    input.select();
    document.execCommand("copy");
    input.remove();
  }
});
selectRoute("ride");

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => { if (entry.isIntersecting) entry.target.classList.add("visible"); });
}, { threshold: .12 });
document.querySelectorAll(".reveal").forEach((node) => revealObserver.observe(node));

const studio = document.querySelector("#link-studio");
if (params.get("admin") === "1") studio.hidden = false;
const output = document.querySelector("#generated-links");
function generateLinks() {
  const names = document.querySelector("#guest-list").value.split(/\r?\n/).map((name) => name.trim()).filter(Boolean).slice(0, 100);
  output.replaceChildren(...names.map((name) => {
    const url = new URL(document.baseURI);
    url.search = "";
    url.hash = "";
    url.searchParams.set("guest", name);
    if (meetingHour) url.searchParams.set("v", version);
    const row = document.createElement("a"); row.href = url; row.textContent = `${name}: ${url}`; return row;
  }));
}
document.querySelector("#generate-links").addEventListener("click", generateLinks);
document.querySelector("#copy-links").addEventListener("click", async (event) => {
  if (!output.children.length) generateLinks();
  await navigator.clipboard.writeText([...output.children].map((link) => link.href).join("\n"));
  event.currentTarget.textContent = "Đã sao chép";
});
