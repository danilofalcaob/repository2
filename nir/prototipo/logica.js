/*
 * NIR · Command Center — regras de negócio do protótipo.
 *
 * É a mesma lógica das fórmulas do Power Apps (telas/2-RotinaAtualizacao e
 * 3-GestaoVagas), escrita em JavaScript para o protótipo visual e para os
 * testes automáticos (nir/ferramentas/testar-importacao.mjs).
 * Funciona no navegador (window.NIR) e no Node (module.exports).
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.NIR = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Mesmos parâmetros de App.Formulas
  const PARAM = {
    horaInicioDia: 7,
    toleranciaRotinaMin: 60,
    slaAlerta: 0.7,
    slaPadraoMin: 120,
    diasPermanencia: 15,
  };

  const JANELAS = [
    { codigo: "MANHA", rotulo: "Manhã", horaPrevista: 9, ini: 0, fim: 6, ordem: 1 },
    { codigo: "TARDE", rotulo: "Tarde", horaPrevista: 17, ini: 6, fim: 13, ordem: 2 },
    { codigo: "NOITE", rotulo: "Noite", horaPrevista: 23, ini: 13, fim: 20, ordem: 3 },
    { codigo: "MADRUGADA", rotulo: "Madrugada", horaPrevista: 5, ini: 20, fim: 24, ordem: 4 },
  ];

  // Mesmos sinônimos de tblMapaColunas (o teste confere que as duas listas são iguais)
  const MAPA_COLUNAS = {
    NrAtendimento: ["atendimento", "nr atendimento", "nr. atendimento", "nº atendimento", "n° atendimento", "número do atendimento", "numero do atendimento", "atend.", "nr_atendimento"],
    Paciente: ["paciente", "nome do paciente", "nome paciente", "nome"],
    Prontuario: ["prontuário", "prontuario", "pront.", "nr. prontuário", "cód. pessoa"],
    Leito: ["leito", "unidade", "unidade/leito", "quarto/leito"],
    DataInternacao: ["data internação", "data internacao", "data de internação", "dt. internação", "dt internação", "data entrada", "dt. entrada", "dt entrada", "entrada", "data de entrada"],
    Medico: ["médico", "medico", "médico responsável", "medico responsavel", "médico assistente"],
    Especialidade: ["especialidade", "clínica", "clinica"],
    Convenio: ["convênio", "convenio"],
    Diagnostico: ["diagnóstico", "diagnostico", "cid", "hipótese diagnóstica"],
    Idade: ["idade"],
    Sexo: ["sexo"],
    SetorTasy: ["setor", "setor atendimento", "setor de atendimento"],
    PrevisaoAlta: ["previsão de alta", "previsao de alta", "previsão alta", "dt. prev. alta", "data prevista alta"],
  };
  const OBRIGATORIOS = ["NrAtendimento", "Paciente", "Leito", "DataInternacao"];

  // ---------------------------------------------------------------- datas
  function parseDataBR(txt) {
    const m = String(txt || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!m) return null;
    const ano = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const d = new Date(ano, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    return isNaN(d) ? null : d;
  }
  const doisDig = (n) => String(n).padStart(2, "0");
  const chaveDia = (d) => `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`;
  const diasEntre = (a, b) => Math.floor((b - a) / 86400000);

  /** Dia do NIR (07:00 → 06:59) e rotina atual para um instante. */
  function janelaDe(agora) {
    const h = agora.getHours();
    const offset = (h - PARAM.horaInicioDia + 24) % 24;
    const dataRef = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (h < PARAM.horaInicioDia) dataRef.setDate(dataRef.getDate() - 1);
    const j = JANELAS.find((x) => offset >= x.ini && offset < x.fim);
    return { offset, dataRef, chaveData: chaveDia(dataRef), janela: j.codigo, janelaChave: chaveDia(dataRef) + "|" + j.codigo };
  }

  // ------------------------------------------------------- leitura do censo
  /** Lê o texto colado do Excel (separado por tabulação). */
  function lerCenso(texto) {
    const linhas = String(texto || "").replace(/\r/g, "").split("\n");
    const sinAt = MAPA_COLUNAS.NrAtendimento;
    const idxCab = linhas.findIndex((l) => l.toLowerCase().split("\t").some((c) => sinAt.includes(c.trim())));
    if (idxCab < 0) return { ok: false, erro: "Não encontrei a linha de cabeçalho com a coluna de atendimento." };

    const cab = linhas[idxCab].split("\t").map((c) => c.trim().toLowerCase());
    const mapa = {};
    for (const [campo, sins] of Object.entries(MAPA_COLUNAS)) {
      const i = cab.findIndex((nome) => sins.includes(nome));
      mapa[campo] = i >= 0 ? i : null;
    }
    const cel = (cols, campo) => (mapa[campo] == null ? "" : String(cols[mapa[campo]] ?? "").trim());

    const brutas = linhas.slice(idxCab + 1).filter((l) => l.trim());
    const lidas = brutas.map((l) => {
      const c = l.split("\t");
      return {
        NrAtendimento: cel(c, "NrAtendimento").replace(/[.\s]/g, ""),
        Paciente: cel(c, "Paciente"),
        Prontuario: cel(c, "Prontuario"),
        Leito: cel(c, "Leito"),
        DataInternacao: parseDataBR(cel(c, "DataInternacao")),
        Medico: cel(c, "Medico"),
        Especialidade: cel(c, "Especialidade"),
        Convenio: cel(c, "Convenio"),
        Diagnostico: cel(c, "Diagnostico"),
        Idade: cel(c, "Idade"),
        Sexo: cel(c, "Sexo"),
        SetorTasy: cel(c, "SetorTasy"),
        PrevisaoAlta: parseDataBR(cel(c, "PrevisaoAlta")),
      };
    });
    const validas = lidas.filter((r) => /^[0-9]+$/.test(r.NrAtendimento));
    const unicas = [];
    const vistos = new Set();
    for (const r of validas) if (!vistos.has(r.NrAtendimento)) { vistos.add(r.NrAtendimento); unicas.push(r); }

    const faltando = OBRIGATORIOS.filter((c) => mapa[c] == null);
    return { ok: true, linhaCab: idxCab + 1, mapa, censo: unicas, ignoradas: lidas.length - validas.length, colunasFaltando: faltando };
  }

  // ------------------------------------------------- comparação com a base
  /**
   * internacoes: array de {NrAtendimento, SetorCodigo, Leito, Status, DataInternacao, ...}
   * Retorna a prévia (com classe de cada paciente) e os ausentes do setor.
   */
  function classificar(censo, setor, internacoes, agora) {
    const porAt = new Map(internacoes.map((i) => [i.NrAtendimento, i]));
    const previa = censo.map((r) => {
      const ant = porAt.get(r.NrAtendimento);
      let classe;
      if (!ant) classe = "NOVO";
      else if (ant.SetorCodigo !== setor) classe = "TRANSFERENCIA";
      else if (ant.Status !== "INTERNADO") classe = "RETORNO";
      else if (r.Leito && ant.Leito !== r.Leito) classe = "TROCA_LEITO";
      else classe = "SEM_MUDANCA";
      const dataEf = r.DataInternacao || (ant && ant.DataInternacao) || null;
      return {
        ...r,
        Classe: classe,
        SetorAnterior: ant ? ant.SetorCodigo : "",
        LeitoAnterior: ant ? ant.Leito : "",
        DataIntEfetiva: dataEf,
        Dias: dataEf ? diasEntre(dataEf, agora) : null,
      };
    });
    const noCenso = new Set(censo.map((r) => r.NrAtendimento));
    const ausentes = internacoes.filter(
      (i) => i.SetorCodigo === setor && i.Status === "INTERNADO" && !noCenso.has(i.NrAtendimento)
    );
    return { previa, ausentes };
  }

  // ------------------------------------------------------ gravação (estado)
  /**
   * estado = { internacoes: [], movimentacoes: [], censoResumo: {}, importacoes: [], solicitacoes: [] }
   * setoresRotina = códigos dos setores que entram na rotina
   */
  function aplicarImportacao(estado, { setor, chaveData, janela, previa, ausentes, leitos, agora, setoresRotina, por }) {
    const janelaChave = chaveData + "|" + janela;
    const porAt = new Map(estado.internacoes.map((i) => [i.NrAtendimento, i]));

    for (const p of previa) {
      const atual = porAt.get(p.NrAtendimento);
      if (!atual) {
        const nova = {
          NrAtendimento: p.NrAtendimento, Paciente: p.Paciente, Prontuario: p.Prontuario, Leito: p.Leito,
          SetorCodigo: setor, DataInternacao: p.DataInternacao, Medico: p.Medico, Especialidade: p.Especialidade,
          Convenio: p.Convenio, Status: "INTERNADO", PrimeiraVezVistoEm: agora, UltimaVezVistoEm: agora,
          UltimaJanelaChave: janelaChave, PrevisaoAlta: p.PrevisaoAlta || null, SaidaDetectadaEm: null,
        };
        estado.internacoes.push(nova);
        porAt.set(nova.NrAtendimento, nova);
      } else {
        Object.assign(atual, {
          Paciente: p.Paciente || atual.Paciente,
          Leito: p.Leito || atual.Leito,
          DataInternacao: p.DataInternacao || atual.DataInternacao,
          Medico: p.Medico || atual.Medico,
          SetorCodigo: setor,
          Status: "INTERNADO",
          UltimaVezVistoEm: agora,
          UltimaJanelaChave: janelaChave,
          SaidaDetectadaEm: null,
          PrevisaoAlta: p.PrevisaoAlta || atual.PrevisaoAlta,
        });
      }
      if (p.Classe !== "SEM_MUDANCA") {
        estado.movimentacoes.push({
          NrAtendimento: p.NrAtendimento, Paciente: p.Paciente,
          SetorDe: p.Classe === "NOVO" ? "" : p.SetorAnterior, LeitoDe: p.Classe === "NOVO" ? "" : p.LeitoAnterior,
          SetorPara: setor, LeitoPara: p.Leito, Tipo: p.Classe === "NOVO" ? "ADMISSAO" : p.Classe,
          DetectadoEm: agora, JanelaChave: janelaChave,
        });
      }
    }

    for (const a of ausentes) {
      const reg = porAt.get(a.NrAtendimento);
      reg.Status = "SAIDA_VERIFICAR";
      reg.SaidaDetectadaEm = agora;
      estado.movimentacoes.push({
        NrAtendimento: a.NrAtendimento, Paciente: a.Paciente, SetorDe: a.SetorCodigo, LeitoDe: a.Leito,
        SetorPara: "", LeitoPara: "", Tipo: "SAIDA_VERIFICAR", DetectadoEm: agora, JanelaChave: janelaChave,
      });
    }

    // leito cedido + paciente chegou ao destino → transferência concluída
    for (const p of previa.filter((x) => x.Classe === "TRANSFERENCIA")) {
      const s = (estado.solicitacoes || []).find(
        (x) => x.NrAtendimento === p.NrAtendimento && x.Status === "LEITO_CEDIDO" && x.SetorDestino === setor
      );
      if (s) { s.Status = "CONCLUIDA"; s.ConcluidoEm = agora; }
    }

    const n = previa.length;
    const comDias = previa.filter((p) => p.Dias != null);
    estado.censoResumo[janelaChave + "|" + setor] = {
      ChaveData: chaveData, Janela: janela, SetorCodigo: setor, Pacientes: n, Leitos: leitos || 0,
      OcupacaoPct: leitos > 0 ? Math.round((n / leitos) * 1000) / 10 : null,
      Perm15d: comDias.filter((p) => p.Dias >= PARAM.diasPermanencia).length,
      PermMediaDias: comDias.length ? Math.round((comDias.reduce((s, p) => s + p.Dias, 0) / comDias.length) * 10) / 10 : 0,
      ImportadoEm: agora,
    };

    estado.importacoes = estado.importacoes.filter((i) => !(i.JanelaChave === janelaChave && i.SetorCodigo === setor && i.TipoGuia === "CENSO"));
    estado.importacoes.push({
      ChaveData: chaveData, Janela: janela, JanelaChave: janelaChave, TipoGuia: "CENSO", SetorCodigo: setor,
      Linhas: n, Novos: previa.filter((p) => p.Classe === "NOVO").length,
      Transferidos: previa.filter((p) => p.Classe === "TRANSFERENCIA").length,
      TrocasLeito: previa.filter((p) => p.Classe === "TROCA_LEITO").length,
      Retornos: previa.filter((p) => p.Classe === "RETORNO").length,
      Saidas: ausentes.length, Status: "PROCESSADO", ImportadoEm: agora, EnviadoPorNome: por || "",
    });

    // rotina completa → quem ficou como saída a verificar vira alta presumida
    let altasPresumidas = 0;
    const recebidos = new Set(estado.importacoes.filter((i) => i.JanelaChave === janelaChave && i.TipoGuia === "CENSO").map((i) => i.SetorCodigo));
    const completa = setoresRotina.every((s) => recebidos.has(s));
    if (completa) {
      for (const i of estado.internacoes.filter((x) => x.Status === "SAIDA_VERIFICAR")) {
        i.Status = "ALTA_PRESUMIDA";
        altasPresumidas++;
        estado.movimentacoes.push({
          NrAtendimento: i.NrAtendimento, Paciente: i.Paciente, SetorDe: i.SetorCodigo, LeitoDe: i.Leito,
          SetorPara: "", LeitoPara: "", Tipo: "ALTA_PRESUMIDA", DetectadoEm: agora, JanelaChave: janelaChave,
        });
      }
    }
    return { rotinaCompleta: completa, altasPresumidas, proximoSetor: setoresRotina.find((s) => !recebidos.has(s)) || null };
  }

  // ----------------------------------------------------------- rotina do dia
  function statusRotina(importacoes, setoresRotina, agora) {
    const { offset, chaveData } = janelaDe(agora);
    const minAgora = offset * 60 + agora.getMinutes();
    return JANELAS.map((j) => {
      const rec = new Set(
        importacoes.filter((i) => i.ChaveData === chaveData && i.Janela === j.codigo && i.TipoGuia === "CENSO").map((i) => i.SetorCodigo)
      );
      const recebidos = setoresRotina.filter((s) => rec.has(s)).length;
      const esperados = setoresRotina.length;
      const minPrev = ((j.horaPrevista - PARAM.horaInicioDia + 24) % 24) * 60;
      let situacao;
      if (esperados > 0 && recebidos >= esperados) situacao = "Concluída";
      else if (minAgora < j.ini * 60) situacao = "Aguardando";
      else if (minAgora >= j.fim * 60) situacao = "Incompleta";
      else if (minAgora - minPrev > PARAM.toleranciaRotinaMin) situacao = "Atrasada";
      else if (minAgora >= minPrev) situacao = "Em andamento";
      else situacao = "Aberta";
      return { ...j, recebidos, esperados, pct: esperados ? recebidos / esperados : 0, situacao, faltam: setoresRotina.filter((s) => !rec.has(s)) };
    });
  }

  // --------------------------------------------------------------------- SLA
  function slaPct(sol, agora) {
    const fim = sol.LeitoCedidoEm || agora;
    return (fim - sol.SolicitadoEm) / 60000 / (sol.SLAMinutos || PARAM.slaPadraoMin);
  }
  function nivelSla(pct) {
    return pct >= 1 ? "vermelho" : pct >= PARAM.slaAlerta ? "amarelo" : "verde";
  }
  function crono(seg) {
    seg = Math.max(0, Math.floor(seg));
    return `${doisDig(Math.floor(seg / 3600))}:${doisDig(Math.floor((seg % 3600) / 60))}:${doisDig(seg % 60)}`;
  }
  function minutosTexto(m) {
    if (m == null || isNaN(m)) return "–";
    m = Math.round(m);
    return m >= 60 ? `${Math.floor(m / 60)}h ${doisDig(m % 60)}min` : `${m} min`;
  }

  // --------------------------------------------- metas e agenda de cateterismos
  // Mesmos sinônimos de tblMapaMetas e tblMapaCate (App.Formulas)
  const MAPA_METAS = {
    Indicador: ["indicador", "código", "codigo"],
    Competencia: ["competência", "competencia", "mês", "mes", "mês/ano"],
    Meta: ["meta"],
    Realizado: ["realizado", "resultado", "valor"],
  };
  const MAPA_CATE = {
    Data: ["data", "data do exame", "data exame", "dt. exame"],
    Hora: ["hora", "horário", "horario"],
    Paciente: ["paciente", "nome", "nome do paciente"],
    Tipo: ["tipo", "classificação", "classificacao", "tipo de paciente"],
    Atendimento: ["atendimento", "nr atendimento", "nº atendimento"],
    Prontuario: ["prontuário", "prontuario"],
    Idade: ["idade"],
    Procedimento: ["procedimento", "exame"],
    Medico: ["médico", "medico", "médico solicitante", "solicitante"],
    Convenio: ["convênio", "convenio"],
    Procedencia: ["procedência", "procedencia", "origem", "serviço de origem"],
    Observacao: ["observação", "observacao", "obs", "obs."],
  };

  function tabelaColada(texto, mapa, campoChave) {
    const linhas = String(texto || "").replace(/\r/g, "").split("\n");
    const idx = linhas.findIndex((l) => l.toLowerCase().split("\t").some((c) => mapa[campoChave].includes(c.trim())));
    if (idx < 0) return null;
    const cab = linhas[idx].split("\t").map((c) => c.trim().toLowerCase());
    const pos = {};
    for (const [campo, sins] of Object.entries(mapa)) { const i = cab.findIndex((n) => sins.includes(n)); pos[campo] = i >= 0 ? i : null; }
    const ler = (cols, campo) => (pos[campo] == null ? "" : String(cols[pos[campo]] ?? "").trim());
    return linhas.slice(idx + 1).filter((l) => l.trim()).map((l) => { const c = l.split("\t"); const r = {}; for (const k of Object.keys(mapa)) r[k] = ler(c, k); return r; });
  }

  /** "2026-10", "10/2026", "01/10/2026" → "2026-10" */
  function competencia(txt) {
    const t = String(txt || "").trim();
    let m;
    if ((m = t.match(/^(\d{4})-(\d{1,2})$/))) return `${m[1]}-${doisDig(+m[2])}`;
    if ((m = t.match(/^(\d{1,2})\/(\d{4})$/))) return `${m[2]}-${doisDig(+m[1])}`;
    if ((m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return `${m[3]}-${doisDig(+m[2])}`;
    return "";
  }
  const numeroBR = (t) => { const s = String(t || "").trim().replace(/\./g, "").replace(",", "."); return s === "" || isNaN(+s) ? null : +s; };

  /** Lê o modelo de metas colado. cadastro = [{Codigo, Title, MetaPadrao}] */
  function lerMetas(texto, cadastro) {
    const linhas = tabelaColada(texto, MAPA_METAS, "Competencia");
    if (!linhas) return { ok: false, erro: "Não encontrei o cabeçalho do modelo de metas (Indicador, Competência, Meta, Realizado)." };
    const itens = linhas.map((r) => {
      const ind = r.Indicador.toLowerCase();
      const cad = cadastro.find((m) => m.Codigo.toLowerCase() === ind || m.Title.toLowerCase() === ind);
      const comp = competencia(r.Competencia);
      const real = numeroBR(r.Realizado);
      const meta = numeroBR(r.Meta);
      return {
        Indicador: r.Indicador, Codigo: cad ? cad.Codigo : null, Nome: cad ? cad.Title : null, Competencia: comp,
        Meta: meta != null ? meta : cad ? cad.MetaPadrao : null, Realizado: real,
        Problema: !cad ? "indicador não cadastrado" : !comp ? "competência inválida" : real == null ? "realizado vazio" : "",
      };
    });
    return { ok: true, itens };
  }

  /** Tipo do cateterismo a partir do texto da planilha */
  function tipoCate(tipoTxt, atendimento) {
    const t = String(tipoTxt || "").toLowerCase();
    if (t.includes("intern") && t.includes("urg")) return "INTERNADO_URGENCIA";
    if (t.includes("intern")) return "INTERNADO_ELETIVO";
    if (t.includes("urg")) return "EXTERNO_URGENCIA_RELATIVA";
    if (t.includes("extern") || t.includes("eletiv")) return "EXTERNO_ELETIVO";
    return atendimento ? "INTERNADO_ELETIVO" : "EXTERNO_ELETIVO";
  }

  /** Lê a agenda de cateterismos colada. existentes = [{Title, DataHoraExame}] */
  function lerAgendaCate(texto, existentes = []) {
    const linhas = tabelaColada(texto, MAPA_CATE, "Paciente");
    if (!linhas) return { ok: false, erro: "Não encontrei o cabeçalho da planilha (coluna Paciente)." };
    const itens = linhas.map((r) => {
      const quando = parseDataBR(r.Data + (r.Hora ? " " + r.Hora : "")) || parseDataBR(r.Data);
      const at = r.Atendimento.replace(/\./g, "");
      const dup = quando && existentes.some((e) => chaveDia(e.DataHoraExame) === chaveDia(quando) && e.Title.toLowerCase() === r.Paciente.toLowerCase());
      return {
        Paciente: r.Paciente, DataHora: quando, Tipo: tipoCate(r.Tipo, at), TipoLido: r.Tipo, Atendimento: at,
        Procedimento: r.Procedimento, Medico: r.Medico, Procedencia: r.Procedencia, Observacao: r.Observacao,
        Problema: !r.Paciente ? "sem paciente" : !quando ? "data inválida" : dup ? "já está na agenda" : "",
      };
    });
    return { ok: true, itens };
  }

  /** Valor de uma meta num mês: automática (média/soma dos indicadores diários) ou de planilha */
  function valorMeta(meta, comp, indicadoresDiarios, valores) {
    if (meta.Fonte === "AUTOMATICA") {
      const f = indicadoresDiarios.filter((i) => i.Indicador === meta.IndicadorDiario && i.ChaveData.slice(0, 7) === comp);
      if (!f.length) return null;
      const soma = f.reduce((a, i) => a + i.Valor, 0);
      return meta.Agregacao === "SOMA" ? soma : Math.round((soma / f.length) * 10) / 10;
    }
    const v = valores.find((x) => x.Codigo === meta.Codigo && x.Competencia === comp);
    return v ? v.Realizado : null;
  }
  // ------------------------------------------- radiointervenção (planilha do Forms)
  // Mesmos sinônimos de tblMapaRadio (App.Formulas)
  const MAPA_RADIO = {
    FormsId: ["id"],
    SolicitadoEm: ["hora de conclusão", "hora de conclusao", "completion time", "data da solicitação", "data da solicitacao"],
    Email: ["email", "e-mail"],
    Medico: ["nome", "name", "médico solicitante", "medico solicitante", "nome do médico", "solicitante"],
    CRM: ["crm", "crm do solicitante"],
    Paciente: ["paciente", "nome do paciente", "nome completo do paciente"],
    Atendimento: ["atendimento", "nº atendimento", "nr atendimento", "número do atendimento", "numero do atendimento"],
    Prontuario: ["prontuário", "prontuario"],
    Idade: ["idade"],
    Localizacao: ["setor", "setor/leito", "leito", "localização", "localizacao"],
    Procedimento: ["procedimento", "procedimento solicitado", "tipo de procedimento"],
    Indicacao: ["indicação", "indicacao", "indicação clínica", "indicacao clinica", "justificativa"],
    Prioridade: ["prioridade", "urgência", "urgencia", "caráter"],
    InfoClinicas: ["informações clínicas", "informacoes clinicas", "observações", "observacoes"],
  };
  /** Lê a planilha de respostas do Forms. existentes = [{FormsId, Title, SolicitadoEm}] */
  function lerPlanilhaRadio(texto, existentes = []) {
    const linhas = tabelaColada(texto, MAPA_RADIO, "Paciente");
    if (!linhas) return { ok: false, erro: "Não encontrei o cabeçalho da planilha (coluna do paciente)." };
    const minuto = (d) => (d ? chaveDia(d) + " " + doisDig(d.getHours()) + ":" + doisDig(d.getMinutes()) : "");
    const itens = linhas.map((r) => {
      const quando = parseDataBR(r.SolicitadoEm);
      const prio = r.Prioridade.toLowerCase();
      const dup = r.FormsId
        ? existentes.some((e) => e.FormsId && e.FormsId === r.FormsId)
        : quando && existentes.some((e) => e.Title.toLowerCase() === r.Paciente.toLowerCase() && minuto(e.SolicitadoEm) === minuto(quando));
      return {
        FormsId: r.FormsId, Paciente: r.Paciente, SolicitadoEm: quando, Medico: r.Medico, Email: r.Email.toLowerCase(), CRM: r.CRM,
        Atendimento: r.Atendimento.replace(/\./g, ""), Idade: r.Idade, Localizacao: r.Localizacao, Procedimento: r.Procedimento,
        Indicacao: r.Indicacao, InfoClinicas: r.InfoClinicas, Prioridade: prio.includes("urg") || prio.includes("emerg") ? "URGENTE" : "ELETIVA",
        Problema: !r.Paciente ? "sem paciente" : !quando ? "data da solicitação inválida" : dup ? (r.FormsId ? "já importado (mesmo ID do Forms)" : "já importado") : "",
      };
    });
    return { ok: true, itens };
  }

  const atingiu = (v, alvo, sentido) => (v == null || alvo == null ? null : sentido === "MAIOR" ? v >= alvo : v <= alvo);

  // ------------------------------------------------------------------ Rede Hebe
  // O CID vira um número para comparar faixas: letra (A=1…Z=26) × 1000 + 2 dígitos × 10 + 4º dígito.
  // Ex.: C50.9 = 3509 · C50 (categoria inteira) = 3500 a 3509.
  // Categorias da CID-10 sem subdivisão: o código de 3 caracteres já é o código completo.
  const HEBE_CID_SEM_SUB = ["C01", "C07", "C12", "C19", "C20", "C23", "C33", "C37", "C52", "C55", "C56", "C58", "C61", "C64", "C65", "C66", "C73", "C97", "D45"];
  function hebeCid(txt) {
    const c = String(txt || "").toUpperCase().replace(/[.\s]/g, "");
    if (!/^[A-Z][0-9]{2}[0-9]?$/.test(c)) return { ok: false, cid: String(txt || "").trim() };
    const base = (c.charCodeAt(0) - 64) * 1000 + Number(c.slice(1, 3)) * 10;
    const quatro = c.length === 4;
    return {
      ok: true,
      cid: quatro ? c.slice(0, 3) + "." + c[3] : c,
      ini: base + (quatro ? Number(c[3]) : 0),
      fim: base + (quatro ? Number(c[3]) : 9),
      completo: quatro || HEBE_CID_SEM_SUB.includes(c),
    };
  }
  /** "C50" · "C43.1" · "C00-C14" · "D38.1-D38.6" → [ini, fim] */
  function hebeFaixa(spec) {
    const [a, b] = String(spec).split("-").map((s) => s.trim());
    const x = hebeCid(a);
    const y = hebeCid(b || a);
    if (!x.ok || !y.ok) throw new Error("CID inválido no protocolo: " + spec);
    return [x.ini, y.fim];
  }
  function juntarFaixas(faixas) {
    const ord = faixas.slice().sort((p, q) => p[0] - q[0]);
    const out = [];
    for (const f of ord) {
      const u = out[out.length - 1];
      if (u && f[0] <= u[1] + 1) u[1] = Math.max(u[1], f[1]);
      else out.push([f[0], f[1]]);
    }
    return out;
  }
  const GRUPOS_HEBE = { clinica: "Clínica", cirurgica: "Cirúrgica", terapia: "Terapia" };
  /** Converte o JSON do protocolo nas tabelas usadas pelo app (App.Formulas) e pelo protótipo. */
  function hebeTabelas(prot) {
    const def = prot.cid_oncologicos_definicao;
    const onco = juntarFaixas([String(def.grupo_C).split(" ")[0], ...def.grupo_D].map(hebeFaixa));
    const regras = Object.fromEntries(prot.regras_especiais.itens.map((r) => [r.especialidade_id, r]));
    const criterios = [];
    const especialidades = prot.especialidades_reguladas.map((e, i) => {
      const r = regras[e.id];
      const crits = [];
      if (r) {
        r.criterios.forEach((c) => crits.push({ Condicao: c.condicao, Criterio: c.criterio, Resultado: "ELEGIVEL", Orientacao: "" }));
        (r.encaminhar_servico_secundario || []).forEach((t) => {
          const [quem, ...resto] = t.split(":");
          crits.push({ Condicao: "Não atende (serviço secundário)", Criterio: quem.trim(), Resultado: "SECUNDARIO", Orientacao: resto.join(":").trim().replace(/^./, (l) => l.toUpperCase()) + "." });
        });
      } else if (e.regra_especial_id) {
        // regra especial existe no protocolo, mas não consta do resumo (oncologia pediátrica, p. 13)
        crits.push({ Condicao: "Regra especial (protocolo original)", Criterio: "Critério da regra especial conferido no protocolo original (p. 13)", Resultado: "ELEGIVEL", Orientacao: "" });
      }
      crits.forEach((c, k) => criterios.push({ Codigo: `${e.id}-${k + 1}`, Esp: e.id, Ordem: k + 1, Value: `${c.Condicao}: ${c.Criterio}`, ...c }));
      const faixas = e.cids === "TODOS_ONCOLOGICOS" ? onco : juntarFaixas(e.cids.map(hebeFaixa));
      return {
        Codigo: e.id,
        Value: e.nome,
        Grupo: GRUPOS_HEBE[e.grupo] || e.grupo,
        TemRegra: crits.length > 0,
        Pagina: r ? r.pagina : 0,
        ExameBase: (r && r.exame_base) || "",
        Requisito: (r && (r.requisitos_obrigatorios || []).join("; ")) || "",
        Cids: e.cids === "TODOS_ONCOLOGICOS" ? "Todos os CID oncológicos" : e.cids.join(", "),
        Nota: !r && e.regra_especial_id ? "Regras especiais da pediatria (p. 13) não constam do resumo: confira no protocolo original." : "",
        Ordem: i + 1,
        faixas,
      };
    });
    const cid = [];
    especialidades.forEach((e) => e.faixas.forEach(([ini, fim]) => cid.push({ Esp: e.Codigo, Ini: ini, Fim: fim })));
    especialidades.forEach((e) => delete e.faixas);
    return { onco: onco.map(([ini, fim]) => ({ Ini: ini, Fim: fim })), especialidades, cid, criterios, cidSemSub: HEBE_CID_SEM_SUB };
  }

  const HEBE_RESULTADOS = {
    ELEGIVEL: "Apto para inserir no CROSS",
    PENDENTE: "Pendências antes de inserir",
    SECUNDARIO: "Encaminhar ao serviço secundário",
    INVESTIGAR: "Completar a investigação (biópsia)",
    NAO_ONCOLOGICO: "Não se aplica (CID não oncológico)",
  };
  /**
   * Avalia a elegibilidade do caso pelo protocolo (mesma regra da tela Rede Hebe do Power Apps).
   * e = { cid, sitioPrimario, especialidade, confirmacao: "AP" | "IMAGEM_LAB" | "SEM" | "", criterio, requisito, ficha, documento }
   */
  function hebeAvaliar(e, tab) {
    const c = hebeCid(e.cid);
    const esp = tab.especialidades.find((x) => x.Codigo === e.especialidade) || null;
    const crit = e.confirmacao === "IMAGEM_LAB" && esp ? tab.criterios.find((x) => x.Codigo === e.criterio && x.Esp === esp.Codigo) || null : null;
    const sobrepoe = (f) => c.ok && f.Ini <= c.fim && f.Fim >= c.ini;
    const compativeis = [...new Set(tab.cid.filter(sobrepoe).map((f) => f.Esp))];
    const onco = tab.onco.some(sobrepoe);
    const pend = [];
    if (!c.ok || !c.completo) pend.push("Informe o CID com 4 dígitos (ex.: C50.9)");
    if (!e.sitioPrimario) pend.push("Confirme que o CID é do sítio primário (as regras não valem para metástases)");
    if (!esp) pend.push("Escolha a especialidade");
    else if (c.ok && !compativeis.includes(esp.Codigo)) pend.push("O CID não consta da agenda desta especialidade no CROSS");
    if (!e.confirmacao) pend.push("Informe como o diagnóstico foi confirmado");
    if (e.confirmacao === "IMAGEM_LAB" && esp && esp.TemRegra && !crit) pend.push("Escolha o critério da regra especial");
    if (e.confirmacao === "IMAGEM_LAB" && esp && esp.Requisito && !e.requisito) pend.push("Obrigatório: " + esp.Requisito);
    if (!e.ficha) pend.push("Preencher a ficha de solicitação no Portal CROSS (Ambulatorial > Regulação)");
    if (!e.documento) pend.push(e.confirmacao === "IMAGEM_LAB" ? "Anexar os exames de imagem/laboratoriais do critério" : "Anexar o laudo anatomopatológico");
    const resultado = !c.ok
      ? "PENDENTE"
      : !onco
        ? "NAO_ONCOLOGICO"
        : crit && crit.Resultado === "SECUNDARIO"
          ? "SECUNDARIO"
          : e.confirmacao === "SEM"
            ? "INVESTIGAR"
            : e.confirmacao === "IMAGEM_LAB" && esp && !esp.TemRegra
              ? "INVESTIGAR"
              : pend.length === 0
                ? "ELEGIVEL"
                : "PENDENTE";
    const orientacao = {
      ELEGIVEL: `Inserir no Portal CROSS (Ambulatorial > Regulação) com a ficha, o CID ${c.cid} e ${e.confirmacao === "AP" ? "o laudo anatomopatológico" : "os exames do critério da regra especial"}.`,
      PENDENTE: "Ainda não inserir: resolva as pendências abaixo.",
      SECUNDARIO: crit && crit.Orientacao,
      INVESTIGAR:
        e.confirmacao === "SEM"
          ? "Sem confirmação diagnóstica: não inserir. Completar a investigação (biópsia) e reavaliar."
          : "Esta especialidade não tem regra especial: sem anatomopatológico, não inserir. Completar a investigação (biópsia).",
      NAO_ONCOLOGICO: "CID fora dos grupos oncológicos (C00–C97, D00–D09, D37–D48): o caso não é da Rede Hebe.",
    }[resultado];
    return { resultado, rotulo: HEBE_RESULTADOS[resultado], orientacao, pendencias: pend, compativeis, onco, cid: c.ok ? c.cid : c.cid };
  }

  return { PARAM, JANELAS, MAPA_COLUNAS, MAPA_METAS, MAPA_CATE, OBRIGATORIOS, parseDataBR, chaveDia, diasEntre, janelaDe, lerCenso, classificar, aplicarImportacao, statusRotina, slaPct, nivelSla, crono, minutosTexto, competencia, lerMetas, tipoCate, lerAgendaCate, valorMeta, atingiu, MAPA_RADIO, lerPlanilhaRadio, HEBE_CID_SEM_SUB, HEBE_RESULTADOS, hebeCid, hebeFaixa, hebeTabelas, hebeAvaliar };
});
