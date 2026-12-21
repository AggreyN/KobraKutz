// Help page: list the services that can be booked right now.
window.addEventListener("load", async () => {
  const list = document.getElementById("serviceList");
  try {
    const { services } = await fetchJSON("/api/services");
    list.innerHTML = "";
    services.forEach((s) => {
      const li = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = s.name;
      const meta = document.createElement("span");
      meta.textContent = `About ${formatDuration(s.duration_minutes)} · ${formatMoney(s.price)}`;
      li.append(name, meta);
      list.appendChild(li);
    });
  } catch (error) {
    list.innerHTML = "";
    const li = document.createElement("li");
    li.className = "muted";
    li.textContent = `Couldn't load services: ${error.message}`;
    list.appendChild(li);
  }
});
