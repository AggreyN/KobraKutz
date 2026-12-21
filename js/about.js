// About page: show the next upcoming public holiday.
window.addEventListener("load", async () => {
  const el = document.getElementById("nextHoliday");
  const today = todayString();
  const year = Number(today.slice(0, 4));

  try {
    const [thisYear, nextYear] = await Promise.all([
      fetchJSON(`/api/holidays?year=${year}`),
      fetchJSON(`/api/holidays?year=${year + 1}`),
    ]);
    const next = [...thisYear.holidays, ...nextYear.holidays].find((h) => h.date >= today);
    el.textContent = next
      ? `Next holiday: ${next.name} on ${formatDate(next.date)}. Expect a rush of bookings the week before.`
      : "No upcoming holidays found.";
  } catch {
    el.textContent = "Holiday data is unavailable right now.";
  }
});
