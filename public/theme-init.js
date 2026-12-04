// Applies a stored theme before first paint, to avoid a flash. Storage may be blocked.
try { var t = localStorage.getItem("aranz-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}
