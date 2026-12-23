// Botão "Adicionar ao calendário" sem abrir aba, com "Retirar" para desistir.
// Envia em segundo plano ao app do Google, sem cookies e sem login.
// Cada navegador guarda um código aleatório: só ele pode retirar o que adicionou.
(function () {
  var APP = "https://script.google.com/macros/s/AKfycbyuOgM_dlO8cPYlVYeuiGGsm0is4jmL8beP93kR2fvUwPRBQZBzlK7NuIeN2gBU6G8r/exec";
  var CHAVE_COD = "cal_cod", CHAVE_MEUS = "cal_meus";

  function guardado(k, padrao) {
    try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; }
  }
  function guardar(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* navegador sem armazenamento */ }
  }
  function codigo() {
    var c = guardado(CHAVE_COD, "");
    if (!/^[a-f0-9]{32}$/.test(c)) {
      var b = new Uint8Array(16);
      crypto.getRandomValues(b);
      c = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
      guardar(CHAVE_COD, c);
    }
    return c;
  }

  function texto(v, max) {
    return String(v || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().substring(0, max);
  }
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
  function chave(a) {
    var q = new URL(a.href).searchParams;
    return chavePncp(q.get("pncp")) || chavePncp(q.get("link")) || texto(q.get("nome"), 200) + "|" + texto(q.get("data"), 10);
  }
  function meus() { return guardado(CHAVE_MEUS, []); }
  function marcar(a, sim) {
    var m = meus().filter(function (k) { return k !== chave(a); });
    if (sim) m.push(chave(a));
    guardar(CHAVE_MEUS, m.slice(-300));
  }

  // Confere na lista pública (para versões do app que não respondem em JSON)
  async function naLista(a) {
    var q = new URL(a.href).searchParams;
    var pncp = chavePncp(q.get("pncp")) || chavePncp(q.get("link"));
    var r = await fetch(APP + "?acao=listar&t=" + Date.now(), { credentials: "omit", cache: "no-store" });
    var lista = await r.json();
    return lista.some(function (i) {
      return pncp ? i.pncp === pncp : i.nome === texto(q.get("nome"), 200) && i.data === texto(q.get("data"), 10);
    });
  }

  async function chamar(a, acao) {
    var url = a.href + "&resp=json&cod=" + codigo() + (acao ? "&acao=" + acao : "");
    try {
      var r = await fetch(url, { credentials: "omit", cache: "no-store" });
      return await r.json();
    } catch (e) {
      if (acao) throw e;
      // App antigo: envia sem ler a resposta e confere na lista
      await fetch(url, { mode: "no-cors", credentials: "omit", cache: "no-store" });
      for (var i = 0; i < 3; i++) {
        if (await naLista(a)) return { ok: true };
        await new Promise(function (res) { setTimeout(res, 1500); });
      }
      return { ok: false };
    }
  }

  function retirarBotao(a) {
    var b = a._retirar;
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "cal-retirar";
      b.textContent = "Retirar";
      b.style.cssText = "margin-left:8px;font:inherit;font-size:.85em;padding:2px 10px;border:1px solid #c0392b;" +
        "color:#c0392b;background:transparent;border-radius:6px;cursor:pointer";
      b.addEventListener("click", function () { retirar(a); });
      a.insertAdjacentElement("afterend", b);
      a._retirar = b;
    }
    b.disabled = false;
    b.textContent = "Retirar";
    return b;
  }

  function adicionado(a) {
    a.textContent = "✅ Adicionado";
    a.dataset.estado = "ok";
    a.setAttribute("aria-disabled", "true");
    a.style.pointerEvents = "none";
    retirarBotao(a);
  }
  function livre(a, msg) {
    a.textContent = msg || "Adicionar ao calendário";
    a.dataset.estado = msg ? "erro" : "";
    a.removeAttribute("aria-disabled");
    a.style.pointerEvents = "";
    if (a._retirar) { a._retirar.remove(); a._retirar = null; }
  }

  async function adicionar(ev) {
    var a = ev.currentTarget;
    ev.preventDefault();
    if (a.dataset.estado === "enviando" || a.dataset.estado === "ok") return;
    a.dataset.estado = "enviando";
    a.textContent = "Adicionando…";
    try {
      var r = await chamar(a);
      if (r && r.ok) { marcar(a, true); adicionado(a); }
      else livre(a, "Não deu certo, toque de novo");
    } catch (e) {
      livre(a, "Sem conexão, toque de novo");
    }
  }

  async function retirar(a) {
    var b = a._retirar;
    if (!b || b.disabled) return;
    b.disabled = true;
    b.textContent = "Retirando…";
    try {
      var r = await chamar(a, "retirar");
      if (r && r.ok) { marcar(a, false); livre(a); return; }
      if (r && r.msg === "Só quem adicionou pode retirar") {
        // Outra pessoa ou a lista fixa mantém a licitação; este navegador deixa de contar
        marcar(a, false); livre(a); return;
      }
      b.disabled = false;
      b.textContent = "Não deu, toque de novo";
    } catch (e) {
      b.disabled = false;
      b.textContent = "Sem conexão, toque de novo";
    }
  }

  function ligar() {
    var m = meus();
    document.querySelectorAll('a.cal[href^="' + APP + '"]').forEach(function (a) {
      if (a.dataset.ligado) return;
      a.dataset.ligado = "1";
      a.removeAttribute("target");
      a.setAttribute("role", "button");
      a.addEventListener("click", adicionar);
      if (m.indexOf(chave(a)) >= 0) adicionado(a);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligar);
  else ligar();
})();
