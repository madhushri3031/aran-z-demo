import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-code-pro";
import "../src/styles/tokens.css";
const t = new URLSearchParams(location.search).get("theme");
if (t) document.documentElement.dataset.theme = t;
