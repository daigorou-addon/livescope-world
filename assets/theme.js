try{ document.documentElement.dataset.theme = localStorage.getItem("ls_theme") || "dark"; }catch(e){ document.documentElement.dataset.theme = "dark"; }
document.addEventListener("DOMContentLoaded", () => { const b = document.getElementById("themeBtn"); if(!b) return;
  const paint = () => { b.textContent = document.documentElement.dataset.theme === "light" ? "\u2600" : "\u263E"; };
  paint();
  b.onclick = () => { const next = document.documentElement.dataset.theme === "light" ? "dark" : "light"; document.documentElement.dataset.theme = next; try{ localStorage.setItem("ls_theme", next); }catch(e){} paint(); };
});
