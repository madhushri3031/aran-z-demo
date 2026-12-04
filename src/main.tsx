import { render } from "preact";
import "@fontsource-variable/source-sans-3";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-code-pro";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/app.css";
import { readTheme, applyTheme } from "./shell/theme";
import { App } from "./App";

applyTheme(readTheme());
render(<App />, document.getElementById("app")!);
