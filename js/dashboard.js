// Dashboard: calendar, charts, upcoming list, busy season, weather.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

window.addEventListener("load", init);

async function init() {
  const today = todayString();
  const year = today.slice(0, 4);
  const nextYear = String(Number(year) + 1);

  const [bookingsRes, hoursRes, holidaysRes, nextHolidaysRes, weatherRes] = await Promise.allSettled([
    fetchJSON(`/api/bookings?from=${addDays(today, -28)}`),
    fetchJSON("/api/availability"),
    fetchJSON(`/api/holidays?year=${year}`),
    fetchJSON(`/api/holidays?year=${nextYear}`),
    fetchJSON("/api/weather"),
  ]);

  const bookings = bookingsRes.status === "fulfilled" ? bookingsRes.value.bookings : [];
  const hours = hoursRes.status === "fulfilled" ? hoursRes.value.hours : [];
  const holidays = [holidaysRes, nextHolidaysRes].flatMap((r) => (r.status === "fulfilled" ? r.value.holidays : []));
  const longWeekends = [holidaysRes, nextHolidaysRes].flatMap((r) => (r.status === "fulfilled" ? r.value.longWeekends : []));

  if (bookingsRes.status === "rejected") {
    showMessage(document.getElementById("upcoming"), `Couldn't load bookings: ${bookingsRes.reason.message}`);
  } else {
    renderUpcoming(bookings, today);
  }
  renderStats(bookings, today);
  renderCalendar(bookings, holidays);
  renderWeekdayChart(bookings);
  renderHoursChart(bookings, hours, today);
  renderBusySeason(holidays, longWeekends, today);
  if (weatherRes.status === "fulfilled") renderWeather(weatherRes.value.days);
}

// Monday of the week containing `date`
function weekStart(date) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, weekday === 0 ? -6 : 1 - weekday);
}

function bookingHours(b) {
  return timeToHours(b.end_time) - timeToHours(b.start_time);
}

function renderStats(bookings, today) {
  const upcoming = bookings.filter((b) => b.booking_date >= today);
  const start = weekStart(today);
  const end = addDays(start, 6);
  const thisWeek = bookings.filter((b) => b.booking_date >= start && b.booking_date <= end);

  document.getElementById("statUpcoming").textContent = upcoming.length;
  document.getElementById("statHours").textContent =
    thisWeek.reduce((sum, b) => sum + bookingHours(b), 0).toFixed(1);
  document.getElementById("statUnpaid").textContent =
    upcoming.filter((b) => b.deposit_status === "unpaid").length;
}

function renderUpcoming(bookings, today) {
  const list = document.getElementById("upcoming");
  const upcoming = bookings.filter((b) => b.booking_date >= today).slice(0, 10);
  list.innerHTML = "";
  if (!upcoming.length) {
    list.innerHTML = '<li class="muted">No upcoming appointments yet.</li>';
    return;
  }
  upcoming.forEach((b) => {
    const li = document.createElement("li");
    const main = document.createElement("strong");
    main.textContent = `${formatDate(b.booking_date)}, ${formatTime(b.start_time)}–${formatTime(b.end_time)}`;
    const detail = document.createElement("span");
    detail.textContent = `${b.client_name} · ${b.services?.name ?? "Service"}`;
    const badge = document.createElement("span");
    badge.className = `badge badge-${b.deposit_status}`;
    badge.textContent = `Deposit ${b.deposit_status}`;
    li.append(main, detail, badge);
    list.appendChild(li);
  });
}

function renderCalendar(bookings, holidays) {
  const events = [
    ...bookings.map((b) => ({
      title: `${b.client_name} · ${b.services?.name ?? ""}`,
      start: `${b.booking_date}T${b.start_time}`,
      end: `${b.booking_date}T${b.end_time}`,
      color: "#6b3fa0",
    })),
    ...holidays.map((h) => ({
      title: h.name,
      start: h.date,
      allDay: true,
      color: "#c2620a",
    })),
  ];

  const calendar = new FullCalendar.Calendar(document.getElementById("calendar"), {
    initialView: window.innerWidth < 700 ? "listWeek" : "timeGridWeek",
    headerToolbar: { left: "prev,next today", center: "title", right: "timeGridWeek,dayGridMonth,listWeek" },
    slotMinTime: "07:00:00",
    slotMaxTime: "21:00:00",
    height: "auto",
    events,
  });
  calendar.render();
}

function renderWeekdayChart(bookings) {
  const counts = new Array(7).fill(0);
  bookings.forEach((b) => {
    counts[new Date(`${b.booking_date}T12:00:00Z`).getUTCDay()]++;
  });

  new Chart(document.getElementById("weekdayChart"), {
    type: "bar",
    data: {
      labels: WEEKDAYS,
      datasets: [{ label: "Bookings", data: counts, backgroundColor: "#6b3fa0" }],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
    },
  });
}

function renderHoursChart(bookings, hours, today) {
  const start = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const open = days.map((date) => {
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const h = hours.find((row) => row.day_of_week === weekday);
    return h ? timeToHours(h.end_time) - timeToHours(h.start_time) : 0;
  });
  const booked = days.map((date) =>
    bookings.filter((b) => b.booking_date === date).reduce((sum, b) => sum + bookingHours(b), 0)
  );

  new Chart(document.getElementById("hoursChart"), {
    type: "bar",
    data: {
      labels: days.map(formatDate),
      datasets: [
        { label: "Booked hours", data: booked, backgroundColor: "#6b3fa0" },
        { label: "Open hours", data: open.map((o, i) => Math.max(o - booked[i], 0)), backgroundColor: "#d9cfe8" },
      ],
    },
    options: {
      scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true, title: { display: true, text: "Hours" } } },
    },
  });
}

function renderBusySeason(holidays, longWeekends, today) {
  const list = document.getElementById("busy");
  const cutoff = addDays(today, 90);
  const items = [
    ...holidays
      .filter((h) => h.date >= today && h.date <= cutoff)
      .map((h) => ({ date: h.date, text: h.name })),
    ...longWeekends
      .filter((w) => w.startDate >= today && w.startDate <= cutoff)
      .map((w) => ({ date: w.startDate, text: `${w.dayCount}-day long weekend (through ${formatDate(w.endDate)})` })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  list.innerHTML = "";
  if (!items.length) {
    list.innerHTML = '<li class="muted">No holidays in the next 90 days.</li>';
    return;
  }
  items.forEach((item) => {
    const li = document.createElement("li");
    const date = document.createElement("strong");
    date.textContent = formatDate(item.date);
    const text = document.createElement("span");
    text.textContent = item.text;
    li.append(date, text);
    list.appendChild(li);
  });
}

function renderWeather(days) {
  const list = document.getElementById("weather");
  list.innerHTML = "";
  days.slice(0, 7).forEach((d) => {
    const li = document.createElement("li");
    li.innerHTML = "<strong></strong><span></span><span></span>";
    const [date, temp, rain] = li.children;
    date.textContent = formatDate(d.date);
    temp.textContent = `${d.highF}°F`;
    rain.textContent = `${d.rainChance}% rain`;
    list.appendChild(li);
  });
}
