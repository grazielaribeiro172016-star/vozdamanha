/* Voz da Manhã — escolha da edição da capa.
   Regra: vale a data do jornal (slug jornal-AAAA-MM-DD), não a hora em que
   alguém apertou publicar. Manchete e data sempre da mesma edição. */
(function (global) {
  "use strict";

  function dataDoJornal(edicao) {
    var m = String((edicao && edicao.slug) || "").match(/^jornal-(\d{4})-(\d{2})-(\d{2})(?:$|-)/);
    if (!m) return null;
    var ano = +m[1], mes = +m[2], dia = +m[3];
    var d = new Date(Date.UTC(ano, mes - 1, dia, 12));
    if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
    return m[1] + "-" + m[2] + "-" + m[3];
  }

  function escolherMaisRecente(lista) {
    var validas = (Array.isArray(lista) ? lista : []).filter(function (e) {
      return e && String(e.titulo || "").trim() && String(e.resumo || "").trim() && dataDoJornal(e);
    });
    validas.sort(function (a, b) {
      var da = dataDoJornal(a), db = dataDoJornal(b);
      if (da !== db) return db < da ? -1 : 1;
      return String(b.published_at || "").localeCompare(String(a.published_at || ""));
    });
    return validas[0] || null;
  }

  function hojeSaoPaulo(agora) {
    var partes = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(agora || new Date());
    var v = {};
    partes.forEach(function (p) { v[p.type] = p.value; });
    return v.year + "-" + v.month + "-" + v.day;
  }

  function rotuloData(iso) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "Confira a data no jornal";
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    var t = new Intl.DateTimeFormat("pt-BR", {
      weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
    }).format(d);
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  var api = {
    dataDoJornal: dataDoJornal,
    escolherMaisRecente: escolherMaisRecente,
    hojeSaoPaulo: hojeSaoPaulo,
    rotuloData: rotuloData
  };
  global.VozCapa = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
