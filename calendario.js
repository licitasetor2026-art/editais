// Botão "Adicionar ao calendário" sem abrir aba.
// Troca cada <a class="cal"> por um envio em segundo plano ao app do Google
// e confirma lendo a lista do calendário. Sem login: o envio vai sem cookies.
(function () {
  var APP = "https://script.google.com/macros/s/AKfycbyuOgM_dlO8cPYlVYeuiGGsm0is4jmL8beP93kR2fvUwPRBQZBzlK7NuIeN2gBU6G8r/exec";

  function chavePncp(v) {
    v = String(v || "");
    var m = v.match(/(\d{14})-1-(\d{1,6})\/(\d{4})/);
    if (m) return m[1] + "-1-" + ("000000" + m[2]).slice(-6) + "/" + m[3];
    m = v.match(/orgaos\/(\d{14})\/compras\/(\d{4})\/(\d{1,6})/);
    if (m) return m[1] + "-1-" + ("000000" + m[3]).slice(-6) + "/" + m[2];
    m = v.match(/editais\/(\d{14})\/(\d{4})\/(\d{1,6})/);
    if (m) return m[1] + "-1-" + ("000000" + m[3]).slice(-6) + "/" + m[2];
    return "";
  }

  function texto(v, max) {
    return String(v || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().substring(0, max);
  }

  function estado(a, texto, ok) {
    a.textContent = texto;
    a.dataset.estado = ok === true ? "ok" : ok === false ? "erro" : "enviando";
    if (ok === true) { a.setAttribute("aria-disabled", "true"); a.style.pointerEvents = "none"; }
  }

  async function confirmar(params) {
    var pncp = chavePncp(params.get("pncp")) || chavePncp(params.get("link"));
    var r = await fetch(APP + "?acao=listar&t=" + Date.now(), { credentials: "omit", cache: "no-store" });
    var lista = await r.json();
    return lista.some(function (i) {
      return pncp ? i.pncp === pncp
        : i.nome === texto(params.get("nome"), 200) && i.data === texto(params.get("data"), 10);
    });
  }

  async function adicionar(ev) {
    var a = ev.currentTarget;
    ev.preventDefault();
    if (a.dataset.estado === "enviando" || a.dataset.estado === "ok") return;
    var url = new URL(a.href);
    estado(a, "Adicionando…");
    try {
      await fetch(url.href, { mode: "no-cors", credentials: "omit", cache: "no-store" });
      var ok = false;
      for (var i = 0; i < 3 && !ok; i++) {
        ok = await confirmar(url.searchParams);
        if (!ok) await new Promise(function (res) { setTimeout(res, 1500); });
      }
      estado(a, ok ? "✅ Adicionado" : "Não deu certo, toque de novo", ok);
    } catch (e) {
      estado(a, "Sem conexão, toque de novo", false);
    }
  }

  function ligar() {
    document.querySelectorAll('a.cal[href^="' + APP + '"]').forEach(function (a) {
      if (a.dataset.ligado) return;
      a.dataset.ligado = "1";
      a.removeAttribute("target");
      a.setAttribute("role", "button");
      a.addEventListener("click", adicionar);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligar);
  else ligar();
})();
