/* Voz da Manhã — escolha da edição da capa.
   Regra: vale a data do jornal (slug jornal-AAAA-MM-DD), não a hora em que
   alguém apertou publicar. Manchete e data sempre da mesma edição. */
(function (global) {
  "use strict";

  function dataDoSlug(edicao, prefixo) {
    var m = String((edicao && edicao.slug) || "").match(new RegExp("^" + prefixo + "-(\\d{4})-(\\d{2})-(\\d{2})(?:$|-)"));
    if (!m) return null;
    var ano = +m[1], mes = +m[2], dia = +m[3];
    var d = new Date(Date.UTC(ano, mes - 1, dia, 12));
    if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
    return m[1] + "-" + m[2] + "-" + m[3];
  }

  function dataDoJornal(edicao) { return dataDoSlug(edicao, "jornal"); }
  function dataDaMidia(edicao) { return dataDoSlug(edicao, "midia"); }
  function dataDoCuidado(edicao) { return dataDoSlug(edicao, "cuidado"); }
  function dataDaHistoria(edicao) { return dataDoSlug(edicao, "historia"); }
  /* Edicao do e-mail nasce com slug AAAA-MM-DD-titulo (sem prefixo). */
  function dataDaEdicao(edicao) {
    var m = String((edicao && edicao.slug) || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:$|-)/);
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return m[1] + "-" + m[2] + "-" + m[3];
  }

  /* Data do item, seja qual for o tipo: jornal, midia, cuidado ou historia. */
  function dataDoItem(edicao) {
    return dataDoJornal(edicao) || dataDaMidia(edicao) ||
      dataDoCuidado(edicao) || dataDaHistoria(edicao) || dataDaEdicao(edicao);
  }

  /* Ordena pela data do item (slug), nunca pela hora de publicar:
     republicar item antigo nao rouba o lugar do mais recente.
     Data impossivel ou item sem titulo nao entra. */
  function ordenarPorData(lista, dataFn) {
    var validas = (Array.isArray(lista) ? lista : []).filter(function (e) {
      return e && String(e.titulo || "").trim() && dataFn(e);
    });
    validas.sort(function (a, b) {
      var da = dataFn(a), db = dataFn(b);
      if (da !== db) return db < da ? -1 : 1;
      return String(b.published_at || "").localeCompare(String(a.published_at || ""));
    });
    return validas;
  }

  /* Arquivo mistura tipos: ordena todos pela data do item;
     item sem data no slug vai para o fim, pela hora de publicar. */
  function ordenarArquivo(lista) {
    var itens = (Array.isArray(lista) ? lista : []).filter(function (e) {
      return e && e.slug && String(e.titulo || "").trim();
    });
    itens.sort(function (a, b) {
      var da = dataDoItem(a) || "", db = dataDoItem(b) || "";
      if (da !== db) return db < da ? -1 : 1;
      return String(b.published_at || "").localeCompare(String(a.published_at || ""));
    });
    return itens;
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

  function escolherPorDataDoSlug(lista, dataFn) {
    return ordenarPorData(lista, dataFn)[0] || null;
  }

  /* Jornais recentes depois do mais recente (cartoes da capa). */
  function jornaisRecentes(lista, quantidade) {
    return ordenarPorData(lista, dataDoJornal).slice(1, 1 + (quantidade || 2));
  }

  function escolherMidiaMaisRecente(lista) {
    return escolherPorDataDoSlug(lista, dataDaMidia);
  }

  function escolherCuidadoMaisRecente(lista) {
    return escolherPorDataDoSlug(lista, dataDoCuidado);
  }

  /* Noticias recentes da capa: o mais recente de cada campo (jornal,
     Ta na midia, Fique atento), em ordem de data. Na mesma data, jornal
     primeiro, depois Ta na midia, depois Fique atento. Sem inventar
     jornal de dia nao publicado: entra so o que existe. */
  function recentesCapa(jornais, midias, cuidados) {
    var campos = [
      { tipo: "jornal", rotulo: "Jornal", item: escolherMaisRecente(jornais), data: null },
      { tipo: "midia", rotulo: "Tá na mídia?", item: escolherMidiaMaisRecente(midias), data: null },
      { tipo: "cuidado", rotulo: "Fique atento", item: escolherCuidadoMaisRecente(cuidados), data: null }
    ];
    campos.forEach(function (c, i) {
      c.prioridade = i;
      c.data = c.item ? dataDoItem(c.item) : null;
    });
    return campos.filter(function (c) { return c.item && c.data; })
      .sort(function (a, b) {
        if (a.data !== b.data) return b.data < a.data ? -1 : 1;
        return a.prioridade - b.prioridade;
      });
  }

  /* Arquivo: Ta na midia e Fique atento em ordem de data, incluindo
     item estatico que nao esta no banco (Ferrari 15/12). Jornal e
     historia ficam nos arquivos proprios; edicao do e-mail (slug
     AAAA-MM-DD-...) nao entra, porque duplica o jornal do dia com
     titulo variante. */
  function arquivoItens(lista, estaticos) {
    var vistos = {}, itens = [];
    (Array.isArray(lista) ? lista : []).concat(Array.isArray(estaticos) ? estaticos : [])
      .forEach(function (e) {
        if (!e || !e.slug || !String(e.titulo || "").trim()) return;
        if (/^(jornal|historia)-/.test(e.slug) || dataDaEdicao(e)) return;
        if (!dataDoItem(e) || vistos[e.slug]) return;
        vistos[e.slug] = true; itens.push(e);
      });
    return ordenarArquivo(itens);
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

  function rotuloCurto(iso) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "na data do jornal";
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12));
    var semana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" }).format(d);
    var mes = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(d);
    return semana + ", " + (+m[3]) + " de " + mes;
  }

  function isoSomandoDias(iso, dias) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + dias, 12));
    return d.toISOString().slice(0, 10);
  }

  function comMaiuscula(texto, original) {
    return /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(original)
      ? texto.charAt(0).toUpperCase() + texto.slice(1)
      : texto;
  }

  /* Na capa, "hoje" so vale se a edicao for mesmo de hoje em Sao Paulo.
     Jornal publicado nao muda; so a vitrine troca o relativo pela data. */
  function textoDaCapa(texto, isoEdicao, hojeIso) {
    var t = String(texto || "");
    if (!isoEdicao || isoEdicao === hojeIso) return t;
    var rotulo = rotuloCurto(isoEdicao);
    var artigo = /^(sábado|domingo)/.test(rotulo) ? "no " : "na ";
    var semana = "(?:segunda|terça|quarta|quinta|sexta|sábado|domingo)(?:-feira)?";
    t = t.replace(new RegExp("\\bhoje\\s*,\\s*" + semana + "\\b", "gi"), function (m) {
      return comMaiuscula(rotulo, m);
    });
    t = t.replace(new RegExp("\\b" + semana + "\\s*,\\s*hoje\\b", "gi"), function (m) {
      return comMaiuscula(rotulo, m);
    });
    t = t.replace(new RegExp("\\bnest[ea]\\s+(" + semana + ")\\b", "gi"), function (m) {
      return comMaiuscula(artigo + rotulo, m);
    });
    t = t.replace(/\bhoje(?=\s*(?:[.!?:;,]|$))/gi, function (m) {
      return comMaiuscula(artigo + rotulo, m);
    });
    t = t.replace(/\bhoje\b/gi, function (m) { return comMaiuscula(rotulo, m); });
    t = t.replace(/\bamanhã\b/gi, function (m) {
      return comMaiuscula(rotuloCurto(isoSomandoDias(isoEdicao, 1)), m);
    });
    t = t.replace(/\bontem\b/gi, function (m) {
      return comMaiuscula(rotuloCurto(isoSomandoDias(isoEdicao, -1)), m);
    });
    return t;
  }

  var api = {
    dataDoJornal: dataDoJornal,
    dataDaMidia: dataDaMidia,
    dataDoCuidado: dataDoCuidado,
    dataDaHistoria: dataDaHistoria,
    dataDaEdicao: dataDaEdicao,
    dataDoItem: dataDoItem,
    ordenarPorData: ordenarPorData,
    ordenarArquivo: ordenarArquivo,
    jornaisRecentes: jornaisRecentes,
    escolherMaisRecente: escolherMaisRecente,
    escolherMidiaMaisRecente: escolherMidiaMaisRecente,
    escolherCuidadoMaisRecente: escolherCuidadoMaisRecente,
    recentesCapa: recentesCapa,
    arquivoItens: arquivoItens,
    hojeSaoPaulo: hojeSaoPaulo,
    rotuloData: rotuloData,
    rotuloCurto: rotuloCurto,
    textoDaCapa: textoDaCapa
  };
  global.VozCapa = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
