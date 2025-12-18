const input = document.getElementById("chosenInput");
const info = document.getElementById("info");
const error = document.getElementById("error");
const confirmBtn = document.getElementById("confirmBtn");

// =====================
// Potvrzení volby
// =====================
confirmBtn.addEventListener("click", async () => {
  error.classList.add("hidden");
  info.textContent = "";

  const name = input.value.trim();
  if (!name) return;

  const res = await fetch("/api/choose", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name })
  });

  const data = await res.json();

  if (!res.ok) {
    error.textContent = data.error || "Chyba při ukládání.";
    error.classList.remove("hidden");
    return;
  }

  info.textContent = "Uloženo!";
  input.value = "";
});
