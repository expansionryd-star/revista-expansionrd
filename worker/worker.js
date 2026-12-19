// Worker «revista-expansionrd» (expansionrd.com).
//  - /informes/…  → la revista publicada (GitHub Pages de expansionryd-star/revista-expansionrd).
//  - / y /index.html → la página original del sitio (repo rentervacation-sketch/EXPANSIONRD) con arreglos al vuelo:
//    sin botones repetidos, enlace a la revista en el menú y en la portada, y aviso de la edición más reciente.
const MAGAZINE = "https://expansionryd-star.github.io/revista-expansionrd";

const CSS = `<style id="rx-fix">
.nav a.nav-link{display:inline-flex;align-items:center;min-height:35px;padding:0 15px;border:1px solid transparent;border-radius:999px;background:transparent;color:#a9bab2;font:600 9px var(--mono);letter-spacing:.08em;text-transform:uppercase;text-decoration:none;transition:.2s}
.nav a.nav-link:hover,.nav a.nav-link:focus-visible{border-color:rgba(89,223,176,.3);background:rgba(51,164,125,.21);color:#91f3cf}
.edition-pill{display:inline-flex;align-items:center;gap:10px;max-width:min(100%,560px);margin:14px auto 0;padding:8px 14px;border:1px solid rgba(74,213,165,.28);border-radius:999px;background:rgba(11,30,25,.6);color:#c9efe0;font:500 12px/1.35 var(--body,inherit);text-decoration:none;pointer-events:auto;backdrop-filter:blur(10px)}
.edition-pill b{color:#8be8c4;font:600 9px var(--mono);letter-spacing:.1em;text-transform:uppercase;white-space:nowrap}
.edition-pill span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.edition-pill:hover{border-color:rgba(104,220,179,.55);color:#fff}
.edition-pill[hidden]{display:none}
@media(max-width:1480px){.hero-bottom span:last-child{display:none}}
@media(max-width:900px){.nav a.nav-link{min-height:32px;padding:0 11px;font-size:8px}}
@media(max-width:580px){.nav a.nav-link{min-height:31px;padding:0 clamp(7px,2.4vw,12px);font-size:7px;letter-spacing:.04em}.hero-bottom{display:none}.presets{left:8px;right:8px;max-width:none;justify-content:flex-start}.edition-pill{max-width:305px;font-size:11px}}
</style>`;

const PILL = `<a class="edition-pill" id="edition-pill" href="/informes/" hidden><b>Revista</b><span></span></a>`;
const SCRIPT = `<script>(function(){var a=document.getElementById("edition-pill");if(!a)return;fetch("/informes/ediciones.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(d){var e=d&&d.ediciones&&d.ediciones[0];if(!e)return;a.href=e.url;a.querySelector("span").textContent="Edición N.º "+e.numero+" · "+e.titulo;a.hidden=false}).catch(function(){})})();</script>`;

class Remove { element(e) { e.remove(); } }
class Text { constructor(t) { this.t = t; } element(e) { e.setInnerContent(this.t); } }
class Before { constructor(h) { this.h = h; } element(e) { e.before(this.h, { html: true }); } }
class After { constructor(h) { this.h = h; } element(e) { e.after(this.h, { html: true }); } }
class Replace { constructor(h) { this.h = h; } element(e) { e.replace(this.h, { html: true }); } }
class Append { constructor(h) { this.h = h; } element(e) { e.append(this.h, { html: true }); } }

async function home(request) {
  const res = await fetch(request);
  if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html")) return res;
  const out = new HTMLRewriter()
    .on("head", new Append(CSS))
    // Repetidos: «Iniciar sesión» y «Crear cuenta» ya están en la portada.
    .on(".header-actions > a.header-login", new Remove())
    .on(".header-actions > a.header-signup", new Remove())
    // Menú: Revista antes de Contacto.
    .on('.nav > button[data-view="contact"]', new Before('<a class="nav-link" href="/informes/">Revista</a>'))
    // Portada: «Ver pricing» repetía el menú; en su lugar, la revista.
    .on('.actions > button[data-open="pricing"]', new Replace('<a class="button button-quiet" href="/informes/">Revista de mercado <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>'))
    .on(".hero-content > .private-note", new After(PILL))
    // «＋» de ancho completo salía como un cuadro vacío.
    .on('.camera-tools > button[data-camera="in"]', new Text("+"))
    .on("body", new Append(SCRIPT))
    .transform(res);
  const h = new Headers(out.headers);
  h.delete("content-length");
  h.set("x-rx", "1");
  return new Response(out.body, { status: out.status, headers: h });
}

async function magazine(url) {
  let path = url.pathname;
  if (path === "/informes") return Response.redirect(`${url.origin}/informes/`, 301);
  const res = await fetch(`${MAGAZINE}${path}`, { cf: { cacheTtl: 120 } });
  const h = new Headers(res.headers);
  if (res.status === 301 || res.status === 302) {
    const loc = h.get("location") || "";
    h.set("location", loc.replace(MAGAZINE, url.origin).replace("https://expansionryd-star.github.io/revista-expansionrd", url.origin));
  }
  h.set("x-rx", "revista");
  h.delete("x-github-request-id");
  return new Response(res.body, { status: res.status, headers: h });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/informes" || url.pathname.startsWith("/informes/")) return magazine(url);
    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      // En workers.dev (pruebas) se lee la página original del dominio.
      if (!url.hostname.endsWith("expansionrd.com")) return home(new Request("https://expansionrd.com/", request));
      return home(request);
    }
    return fetch(request);
  },
};
