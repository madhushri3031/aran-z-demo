import { href } from "../router";

export function NotFound({ path }: { path: string }) {
  return (
    <>
      <header class="page-head"><div><h1>Page not found</h1><p class="sub">Nothing lives at {path}.</p></div></header>
      <p class="notice"><a href={href("/")}>Go to the Command Center</a></p>
    </>
  );
}
