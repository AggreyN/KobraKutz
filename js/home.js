// Home page: pick a service, pick a day, pick a time, confirm.

const state = {
  services: [],
  serviceId: null,
  date: null,
  time: null,
  hours: [],        // working hours by weekday
  holidays: {},     // year -> [{ date, name }]
  weather: [],      // [{ date, rainChance, highF }]
};

const servicesEl = document.getElementById("services");
const dateInput = document.getElementById("date");
const weekEl = document.getElementById("week");
const slotsEl = document.getElementById("slots");
const confirmSection = document.getElementById("step-confirm");
const summaryEl = document.getElementById("summary");
const form = document.getElementById("bookingForm");
const messageEl = document.getElementById("bookingMessage");

window.addEventListener("load", init);

async function init() {
  state.date = todayString();
  dateInput.min = state.date;
  dateInput.value = state.date;
  dateInput.addEventListener("change", () => {
    if (!dateInput.value) return;
    state.date = dateInput.value;
    state.time = null;
    renderWeek();
    loadSlots();
  });
  form.addEventListener("submit", submitBooking);

  // Load everything the page needs at the same time
  const [services, hours, weather] = await Promise.allSettled([
    fetchJSON("/api/services"),
    fetchJSON("/api/availability"),
    fetchJSON("/api/weather"),
  ]);

  if (services.status === "fulfilled") {
    state.services = services.value.services;
    renderServices();
  } else {
    showMessage(servicesEl, `Couldn't load services: ${services.reason.message}`);
  }
  if (hours.status === "fulfilled") state.hours = hours.value.hours;
  if (weather.status === "fulfilled") state.weather = weather.value.days;

  await loadHolidays(state.date);
  renderWeek();
}

async function loadHolidays(date) {
  const year = date.slice(0, 4);
  if (state.holidays[year]) return;
  try {
    const data = await fetchJSON(`/api/holidays?year=${year}`);
    state.holidays[year] = data.holidays;
  } catch {
    state.holidays[year] = [];
  }
}

function holidayOn(date) {
  return (state.holidays[date.slice(0, 4)] || []).find((h) => h.date === date);
}

function renderServices() {
  servicesEl.innerHTML = "";
  state.services.forEach((service) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "service-card";
    card.setAttribute("aria-pressed", service.id === state.serviceId);
    card.innerHTML = `
      <span class="service-name"></span>
      <span class="service-meta"></span>
      <span class="service-meta"></span>`;
    const [name, length, price] = card.querySelectorAll("span");
    name.textContent = service.name;
    length.textContent = `About ${formatDuration(service.duration_minutes)}`;
    price.textContent = `${formatMoney(service.price)} · ${formatMoney(service.deposit)} deposit`;

    card.addEventListener("click", () => {
      state.serviceId = service.id;
      state.time = null;
      renderServices();
      loadSlots();
    });
    servicesEl.appendChild(card);
  });
}

// A 7-day strip starting at the chosen date, showing holidays, closed days, and rain chance
async function renderWeek() {
  await loadHolidays(addDays(state.date, 6));
  weekEl.innerHTML = "";

  for (let i = 0; i < 7; i++) {
    const date = addDays(state.date, i);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const holiday = holidayOn(date);
    const works = state.hours.some((h) => h.day_of_week === weekday);
    const weather = state.weather.find((w) => w.date === date);

    const day = document.createElement("button");
    day.type = "button";
    day.className = "day";
    if (date === state.date) day.classList.add("selected");
    if (holiday) day.classList.add("holiday");
    else if (state.hours.length && !works) day.classList.add("closed");

    const label = document.createElement("strong");
    label.textContent = formatDate(date);
    const note = document.createElement("span");
    note.textContent = holiday ? holiday.name : weather ? `${weather.rainChance}% rain · ${weather.highF}°F` : "";
    day.append(label, note);

    day.addEventListener("click", () => {
      state.date = date;
      dateInput.value = date;
      state.time = null;
      renderWeek();
      loadSlots();
    });
    weekEl.appendChild(day);
  }
}

async function loadSlots() {
  confirmSection.hidden = true;
  if (!state.serviceId) {
    showMessage(slotsEl, "Choose a service first.");
    return;
  }

  showMessage(slotsEl, "Finding open times...");
  try {
    const data = await fetchJSON(`/api/availability?service=${state.serviceId}&date=${state.date}`);
    slotsEl.innerHTML = "";

    if (data.holiday) return showMessage(slotsEl, `Closed for ${data.holiday.name}. Try another day.`);
    if (data.closed) return showMessage(slotsEl, "The stylist doesn't work this day. Try another day.");
    if (!data.slots.length) return showMessage(slotsEl, "No openings long enough for this service. Try another day.");

    data.slots.forEach((time) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "slot";
      button.textContent = formatTime(time);
      button.setAttribute("aria-pressed", time === state.time);
      button.addEventListener("click", () => {
        state.time = time;
        slotsEl.querySelectorAll(".slot").forEach((b) => b.setAttribute("aria-pressed", b === button));
        showConfirm();
      });
      slotsEl.appendChild(button);
    });
  } catch (error) {
    showMessage(slotsEl, `Couldn't load times: ${error.message}`);
  }
}

function showConfirm() {
  const service = state.services.find((s) => s.id === state.serviceId);
  summaryEl.textContent =
    `${service.name} on ${formatDate(state.date)} at ${formatTime(state.time)} ` +
    `(about ${formatDuration(service.duration_minutes)}). Deposit: ${formatMoney(service.deposit)}.`;
  messageEl.textContent = "";
  confirmSection.hidden = false;
  confirmSection.scrollIntoView({ behavior: "smooth" });
}

async function submitBooking(event) {
  event.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  messageEl.textContent = "Booking...";

  try {
    await fetchJSON("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_name: document.getElementById("clientName").value,
        client_phone: document.getElementById("clientPhone").value,
        service_id: state.serviceId,
        date: state.date,
        start_time: state.time,
      }),
    });
    messageEl.textContent = `You're booked for ${formatDate(state.date)} at ${formatTime(state.time)}. See you then!`;
    form.reset();
    state.time = null;
    loadSlots().then(() => { confirmSection.hidden = false; });
  } catch (error) {
    messageEl.textContent = error.message;
    loadSlots();
  } finally {
    button.disabled = false;
  }
}
