/*
 * NIR · PILOTO da Gestão da Permanência — criação das listas do SharePoint
 * ------------------------------------------------------------------
 * Guia passo a passo: nir/docs/08-piloto-gestao-permanencia.md (etapa 2)
 *
 * O que faz:
 *   - cria (ou completa) as 6 listas do piloto: Setores, PerfisUsuarios, Internacoes, PrevisoesAlta, PermanenciaAcompanhamento, PermanenciaTopicos;
 *   - cadastra os 14 setores e coloca você como perfil "NIR";
 *   - cria em Internacoes o modo de exibição "Carga manual";
 *   - deixa a coluna Title com o nome "Title" (em sites em português ela
 *     aparece como "Título", e o app procura "Title");
 *   - cadastra 9 pacientes FICTÍCIOS (atendimentos TESTE-0001 a TESTE-0009),
 *     para testar sem dados reais.
 *
 * Como usar:
 *   1. Abra a página inicial do site do SharePoint do NIR no Edge ou Chrome.
 *   2. Pressione F12 e abra a aba "Console".
 *   3. Cole este arquivo inteiro e pressione Enter.
 *   4. Acompanhe as mensagens [NIR]. Ao final aparece "Concluído".
 *
 * Pode rodar quantas vezes quiser: só cria o que falta e nunca apaga nada.
 * Mais tarde, o script completo (nir/sharepoint/provisionar-listas.js) pode
 * rodar no mesmo site para criar as listas das outras guias.
 *
 * Usa apenas a SUA permissão no site (você precisa ser proprietário do site).
 * Não envia nada para fora do SharePoint do hospital.
 *
 * Arquivo gerado por nir/ferramentas/gerar-piloto-permanencia.mjs: não edite.
 */
(async function provisionarNIR() {
  "use strict";

  // ---------------------------------------------------------------------
  // Configuração
  // SOMENTE: null = todas as listas; ou os nomes das listas a criar.
  // PACIENTES_TESTE: true = cadastra pacientes FICTÍCIOS em Internacoes
  //   (atendimento "TESTE-…"), para testar o app sem dados reais.
  // ---------------------------------------------------------------------
  const SOMENTE = ["Setores","PerfisUsuarios","Internacoes","PrevisoesAlta","PermanenciaAcompanhamento","PermanenciaTopicos"];
  const PACIENTES_TESTE = true;

  // ---------------------------------------------------------------------
  // Definição das listas (mesma especificação de docs/01-modelo-de-dados.md)
  // Tipos: Text | Note | Number | DateTime | Date | Boolean
  // Opções: idx (indexar), unico (valores únicos), padrao (Boolean: "1"/"0")
  // ---------------------------------------------------------------------
  const LISTAS = [
    {
      titulo: "Setores",
      descricao: "NIR · Cadastro dos setores de internação, leitos operacionais e SLA de vaga.",
      campos: [
        ["Codigo", "Text", { idx: true, unico: true }],
        ["Sigla", "Text"],
        ["Grupo", "Text", { idx: true }],
        ["Andar", "Number"],
        ["Posto", "Text"],
        ["NomeTasy", "Text"],
        ["LeitosOperacionais", "Number"],
        ["SLAMinutos", "Number"],
        ["ExigeNaRotina", "Boolean", { padrao: "1" }],
        ["RecebeSolicitacao", "Boolean", { padrao: "1" }],
        ["Ordem", "Number"],
        ["Ativo", "Boolean", { padrao: "1" }],
      ],
    },
    {
      titulo: "Importacoes",
      descricao: "NIR · Log da Rotina de Atualização (cada arquivo/censo importado, com o anexo original).",
      campos: [
        ["ChaveData", "Text", { idx: true }],
        ["DataRef", "Date"],
        ["Janela", "Text"],
        ["JanelaChave", "Text", { idx: true }],
        ["TipoGuia", "Text", { idx: true }],
        ["SetorCodigo", "Text", { idx: true }],
        ["Linhas", "Number"],
        ["Novos", "Number"],
        ["Transferidos", "Number"],
        ["TrocasLeito", "Number"],
        ["Retornos", "Number"],
        ["Saidas", "Number"],
        ["Ignoradas", "Number"],
        ["Status", "Text"],
        ["EnviadoPorEmail", "Text"],
        ["EnviadoPorNome", "Text"],
        ["ImportadoEm", "DateTime", { idx: true }],
        ["Observacao", "Note"],
      ],
    },
    {
      titulo: "Internacoes",
      descricao: "NIR · Estado atual de cada internação (Title = nº de atendimento do Tasy).",
      tituloIdx: true,
      tituloUnico: true,
      campos: [
        ["Prontuario", "Text", { idx: true }],
        ["Paciente", "Text"],
        ["Idade", "Text"],
        ["Sexo", "Text"],
        ["SetorCodigo", "Text", { idx: true }],
        ["Leito", "Text"],
        ["DataInternacao", "DateTime"],
        ["Medico", "Text"],
        ["Especialidade", "Text"],
        ["Convenio", "Text"],
        ["Diagnostico", "Note"],
        ["Status", "Text", { idx: true }],
        ["PrimeiraVezVistoEm", "DateTime"],
        ["UltimaVezVistoEm", "DateTime"],
        ["UltimaJanelaChave", "Text"],
        ["SaidaDetectadaEm", "DateTime", { idx: true }],
        ["SaidaConfirmadaEm", "DateTime"],
        ["PrevisaoAlta", "Date"],
        ["PrevisaoAltaOrigem", "Text"],
        ["PrevisaoAltaEm", "DateTime"],
        ["PrevisaoAltaPor", "Text"],
        ["Observacao", "Note"],
      ],
    },
    {
      titulo: "Movimentacoes",
      descricao: "NIR · Histórico de mudanças detectadas na rotina (admissões, transferências, saídas).",
      tituloIdx: true,
      campos: [
        ["Paciente", "Text"],
        ["SetorDe", "Text"],
        ["LeitoDe", "Text"],
        ["SetorPara", "Text"],
        ["LeitoPara", "Text"],
        ["Tipo", "Text", { idx: true }],
        ["DetectadoEm", "DateTime", { idx: true }],
        ["JanelaChave", "Text"],
        ["PorEmail", "Text"],
      ],
    },
    {
      titulo: "CensoResumo",
      descricao: "NIR · Resumo por setor e janela (base das tendências de ocupação e permanência).",
      tituloIdx: true,
      campos: [
        ["ChaveData", "Text", { idx: true }],
        ["DataRef", "Date", { idx: true }],
        ["Janela", "Text"],
        ["SetorCodigo", "Text", { idx: true }],
        ["Pacientes", "Number"],
        ["Leitos", "Number"],
        ["OcupacaoPct", "Number"],
        ["Perm15d", "Number"],
        ["PermMediaDias", "Number"],
        ["ImportadoEm", "DateTime"],
      ],
    },
    {
      titulo: "SolicitacoesVaga",
      descricao: "NIR · Solicitações de vaga/leito com tempos, condição de transporte e SLA.",
      tituloIdx: true,
      versionamento: true,
      campos: [
        ["Paciente", "Text"],
        ["SetorOrigem", "Text", { idx: true }],
        ["LeitoOrigem", "Text"],
        ["SetorDestino", "Text", { idx: true }],
        ["CondicaoTransporte", "Text"],
        ["Status", "Text", { idx: true }],
        ["SolicitadoEm", "DateTime", { idx: true }],
        ["SolicitadoPorEmail", "Text", { idx: true }],
        ["SolicitadoPorNome", "Text"],
        ["EmAnaliseEm", "DateTime"],
        ["LeitoCedidoEm", "DateTime", { idx: true }],
        ["LeitoCedido", "Text"],
        ["ConcluidoEm", "DateTime"],
        ["CanceladoEm", "DateTime"],
        ["MotivoCancelamento", "Text"],
        ["SLAMinutos", "Number"],
        ["MinutosAteCessao", "Number"],
        ["DentroSLA", "Text"],
        ["AlertaNivel", "Number"],
        ["Observacao", "Note"],
        ["AtualizadoPorEmail", "Text"],
      ],
    },
    {
      titulo: "EventosVaga",
      descricao: "NIR · Log de cada ação nas solicitações de vaga (só inclusão, nunca alteração).",
      campos: [
        ["SolicitacaoId", "Number", { idx: true }],
        ["NrAtendimento", "Text"],
        ["ValorDe", "Text"],
        ["ValorPara", "Text"],
        ["Em", "DateTime", { idx: true }],
        ["PorEmail", "Text"],
        ["PorNome", "Text"],
        ["Observacao", "Note"],
      ],
    },
    {
      titulo: "IndicadoresDiarios",
      descricao: "NIR · Indicadores consolidados por dia (gravados pelo fluxo de fechamento diário).",
      tituloIdx: true,
      campos: [
        ["ChaveData", "Text", { idx: true }],
        ["DataRef", "Date", { idx: true }],
        ["Indicador", "Text", { idx: true }],
        ["SetorCodigo", "Text"],
        ["Valor", "Number"],
      ],
    },
    {
      titulo: "PerfisUsuarios",
      descricao: "NIR · Perfil de acesso de cada usuário no aplicativo (e-mail sempre em minúsculas).",
      campos: [
        ["Email", "Text", { idx: true, unico: true }],
        ["Perfil", "Text"],
        ["Especialidade", "Text"],
        ["SetorCodigo", "Text"],
        ["Ativo", "Boolean", { padrao: "1" }],
      ],
    },

    // ------------------------- guias das fases seguintes -------------------------
    {
      titulo: "PrevisoesAlta",
      descricao: "NIR · Histórico de cada previsão de alta registrada (Title = nº de atendimento).",
      tituloIdx: true,
      campos: [
        ["Paciente", "Text"],
        ["SetorCodigo", "Text"],
        ["DataPrevista", "Date"],
        ["DataAnterior", "Date"],
        ["Motivo", "Text"],
        ["RegistradoEm", "DateTime", { idx: true }],
        ["RegistradoPorEmail", "Text"],
        ["RegistradoPorNome", "Text"],
      ],
    },
    {
      titulo: "PermanenciaAcompanhamento",
      descricao: "NIR · Gestão da Permanência: pendências por especialidade e plano de cada paciente com 15 dias ou mais (Title = nº de atendimento).",
      tituloIdx: true,
      tituloUnico: true,
      campos: [
        ["Paciente", "Text"],
        ["SetorCodigo", "Text"],
        ["PendMedico", "Boolean"],
        ["PendEnfermagem", "Boolean"],
        ["PendServicoSocial", "Boolean"],
        ["PendFisioterapia", "Boolean"],
        ["PendNutricao", "Boolean"],
        ["PendNIR", "Boolean"],
        ["UltimaRevisaoEm", "DateTime"],
        ["UltimaRevisaoPor", "Text"],
      ],
    },
    {
      titulo: "PermanenciaTopicos",
      descricao: "NIR · Kanban da Gestão da Permanência: um tópico por pendência (Planejado, Em andamento, Concluído).",
      campos: [
        ["NrAtendimento", "Text", { idx: true }],
        ["Paciente", "Text"],
        ["Especialidade", "Text", { idx: true }],
        ["Status", "Text", { idx: true }],
        ["Envolvidos", "Text"], // códigos separados por ";" (ex.: MEDICO;NUTRICAO)
        ["Prazo", "Date"],
        ["Descricao", "Note"],
        ["CriadoEm", "DateTime"],
        ["CriadoPorNome", "Text"],
        ["IniciadoEm", "DateTime"],
        ["ConcluidoEm", "DateTime", { idx: true }],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "Transportes",
      descricao: "NIR · Ambulâncias: transportes agendados, tempos de cada etapa, checklist e radar de quem pode retornar.",
      versionamento: true,
      campos: [
        ["NrAtendimento", "Text", { idx: true }],
        ["SetorOrigem", "Text"],
        ["Leito", "Text"],
        ["TipoTransporte", "Text"],
        ["Motivo", "Text"],
        ["Destino", "Text"],
        ["Empresa", "Text"],
        ["AgendadoPara", "DateTime", { idx: true }],
        ["Status", "Text", { idx: true }],
        ["PodeRetornar", "Boolean"],
        ["SolicitadoEm", "DateTime"],
        ["ConfirmadoEm", "DateTime"],
        ["ChegadaAmbulanciaEm", "DateTime"],
        ["SaidaPacienteEm", "DateTime", { idx: true }],
        ["RetornoPrevisto", "DateTime"],
        ["RetornouEm", "DateTime"],
        ["ChkAutorizacao", "Boolean"],
        ["ChkRelatorio", "Boolean"],
        ["ChkExames", "Boolean"],
        ["ChkContatoDestino", "Boolean"],
        ["ChkAgendaConfirmada", "Boolean"],
        ["ChkAcompanhante", "Boolean"],
        ["ChkEquipamentos", "Boolean"],
        ["ChkDocumentos", "Boolean"],
        ["ChkFamilia", "Boolean"],
        ["Observacao", "Note"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "Cateterismos",
      descricao: "NIR · Agenda de cateterismos cardíacos (Title = paciente).",
      versionamento: true,
      campos: [
        ["NrAtendimento", "Text", { idx: true }],
        ["Prontuario", "Text"],
        ["Idade", "Text"],
        ["DataHoraExame", "DateTime", { idx: true }],
        ["ChaveData", "Text", { idx: true }],
        ["Tipo", "Text", { idx: true }],
        ["Procedimento", "Text"],
        ["MedicoSolicitante", "Text"],
        ["Convenio", "Text"],
        ["ServicoOrigem", "Text"],
        ["Status", "Text", { idx: true }],
        ["DestinoPosExame", "Text"],
        ["Origem", "Text"],
        ["RecepcaoId", "Number", { idx: true }],
        ["Observacao", "Note"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "Recepcoes",
      descricao: "NIR · Previsão de Recepção: casos aceitos via CROSS que devem chegar nos próximos dias (Title = paciente).",
      versionamento: true,
      campos: [
        ["Idade", "Text"],
        ["Sexo", "Text"],
        ["CNS", "Text"],
        ["NrFichaCROSS", "Text", { idx: true }],
        ["Secao", "Text", { idx: true }],
        ["ServicoOrigem", "Text"],
        ["MunicipioOrigem", "Text"],
        ["Especialidade", "Text"],
        ["Motivo", "Note"],
        ["PrevistoPara", "DateTime", { idx: true }],
        ["SetorPrevisto", "Text"],
        ["PrecisaCateterismo", "Boolean"],
        ["DataCateterismo", "DateTime"],
        ["TipoCateterismo", "Text"],
        ["CateterismoId", "Number"],
        ["Status", "Text", { idx: true }],
        ["ChegadaEm", "DateTime"],
        ["DesfechoEm", "DateTime", { idx: true }],
        ["NrAtendimento", "Text"],
        ["Observacao", "Note"],
        ["RegistradoPorNome", "Text"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "PassagensPlantao",
      descricao: "NIR · Registro de cada passagem de plantão do NIR, com cópia congelada do que foi passado.",
      tituloIdx: true,
      campos: [
        ["ChaveData", "Text", { idx: true }],
        ["Turno", "Text"],
        ["Status", "Text"],
        ["PassadoPorEmail", "Text"],
        ["PassadoPorNome", "Text"],
        ["RecebidoPorEmail", "Text"],
        ["RecebidoPorNome", "Text"],
        ["IniciadaEm", "DateTime", { idx: true }],
        ["RecebidaEm", "DateTime"],
        ["ObsPS", "Note"],
        ["ObsRecepcao", "Note"],
        ["ObsCateterismo", "Note"],
        ["ObsRadio", "Note"],
        ["ObsTransporte", "Note"],
        ["ObsGerais", "Note"],
        ["Snapshot", "Note"],
      ],
    },
    {
      titulo: "Radiointervencoes",
      descricao: "NIR · Pedidos de radiointervenção (vindos do Forms, da planilha ou do app), validados pela Gerência Médica.",
      versionamento: true,
      campos: [
        ["FormsId", "Text", { idx: true }],
        ["Origem", "Text"],
        ["NrAtendimento", "Text", { idx: true }],
        ["Prontuario", "Text"],
        ["Idade", "Text"],
        ["Localizacao", "Text"],
        ["Procedimento", "Text"],
        ["Prioridade", "Text", { idx: true }],
        ["Indicacao", "Note"],
        ["InfoClinicas", "Note"],
        ["MedicoSolicitante", "Text"],
        ["CRM", "Text"],
        ["SolicitanteEmail", "Text"],
        ["SolicitadoEm", "DateTime", { idx: true }],
        ["Status", "Text", { idx: true }],
        ["DataAgendada", "DateTime", { idx: true }],
        ["DecididoEm", "DateTime", { idx: true }],
        ["DecididoPor", "Text"],
        ["MotivoDecisao", "Note"],
        ["RealizadoEm", "DateTime"],
        ["Historico", "Note"],
        ["NotificadoStatus", "Text"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "RedeHebe",
      descricao: "NIR · Rede Hebe: pacientes oncológicos para inserção na regulação estadual (Portal CROSS), com a avaliação pelo protocolo e o acompanhamento até a consulta.",
      versionamento: true,
      campos: [
        ["NrAtendimento", "Text", { idx: true }],
        ["Prontuario", "Text"],
        ["SetorCodigo", "Text"],
        ["Leito", "Text"],
        ["Origem", "Text"],
        ["MedicoSolicitante", "Text"],
        ["CID", "Text"],
        ["Diagnostico", "Text"],
        ["SitioPrimario", "Boolean"],
        ["Especialidade", "Text", { idx: true }],
        ["Confirmacao", "Text"],
        ["Criterio", "Text"],
        ["CriterioTexto", "Note"],
        ["RequisitoOk", "Boolean"],
        ["FichaCross", "Boolean"],
        ["DocConfirmacao", "Boolean"],
        ["Elegibilidade", "Text"],
        ["Pendencias", "Note"],
        ["Status", "Text", { idx: true }],
        ["NrSolicitacaoCross", "Text"],
        ["InseridoEm", "DateTime"],
        ["UltimaInsercaoEm", "DateTime"],
        ["InseridoPorNome", "Text"],
        ["DevolvidoEm", "DateTime"],
        ["MotivoDevolucao", "Note"],
        ["NDevolucoes", "Number"],
        ["DataConsulta", "DateTime"],
        ["UnidadeDestino", "Text"],
        ["AgendadoEm", "DateTime"],
        ["AtendidoEm", "DateTime"],
        ["EncerradoEm", "DateTime"],
        ["MotivoEncerramento", "Note"],
        ["Observacao", "Note"],
        ["Historico", "Note"],
        ["CriadoEm", "DateTime"],
        ["CriadoPorNome", "Text"],
        ["AtualizadoEm", "DateTime", { idx: true }],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "MetasIndicadores",
      descricao: "NIR · Cadastro das metas institucionais acompanhadas na guia Metas.",
      campos: [
        ["Codigo", "Text", { idx: true, unico: true }],
        ["Unidade", "Text"],
        ["Sentido", "Text"],
        ["MetaPadrao", "Number"],
        ["Fonte", "Text"],
        ["IndicadorDiario", "Text"],
        ["Agregacao", "Text"],
        ["Descricao", "Note"],
        ["Ordem", "Number"],
        ["Ativo", "Boolean", { padrao: "1" }],
      ],
    },
    {
      titulo: "MetasValores",
      descricao: "NIR · Valores mensais das metas que vêm de planilha (Title = código|AAAA-MM).",
      tituloIdx: true,
      campos: [
        ["Codigo", "Text", { idx: true }],
        ["Competencia", "Text", { idx: true }],
        ["Meta", "Number"],
        ["Realizado", "Number"],
        ["Fonte", "Text"],
        ["AtualizadoEm", "DateTime"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
  ];

  // SLA provisório (minutos) até a pactuação por setor — ajuste na lista Setores.
  const SLA_PROVISORIO = 120;
  const SETORES = [
    ["PS_GERAL", "PS Geral", "PS-G", "PS", null, ""],
    ["PS_ONCO", "PS Oncologia", "PS-O", "PS", null, ""],
    ["EMERGENCIA", "Emergência", "EMERG", "PS", null, ""],
    ["UTI", "UTI", "UTI", "UTI", null, ""],
    ["UI4_P1", "UI 4º andar – Posto 1", "UI4-P1", "UI", 4, "Posto 1"],
    ["UI4_SM", "UI 4º andar – Saúde Mental", "UI4-SM", "UI", 4, "Saúde Mental"],
    ["UI6_P1", "UI 6º andar – Posto 1", "UI6-P1", "UI", 6, "Posto 1"],
    ["UI6_P2", "UI 6º andar – Posto 2", "UI6-P2", "UI", 6, "Posto 2"],
    ["UI6_P3", "UI 6º andar – Posto 3", "UI6-P3", "UI", 6, "Posto 3"],
    ["UI6_P4", "UI 6º andar – Posto 4", "UI6-P4", "UI", 6, "Posto 4"],
    ["UI7_P1", "UI 7º andar – Posto 1", "UI7-P1", "UI", 7, "Posto 1"],
    ["UI7_P2", "UI 7º andar – Posto 2", "UI7-P2", "UI", 7, "Posto 2"],
    ["UI7_P3", "UI 7º andar – Posto 3", "UI7-P3", "UI", 7, "Posto 3"],
    ["UI7_P4", "UI 7º andar – Posto 4", "UI7-P4", "UI", 7, "Posto 4"],
  ];

  // ---------------------------------------------------------------------
  // Infraestrutura
  // ---------------------------------------------------------------------
  const SITE = (function () {
    if (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl) {
      return window._spPageContextInfo.webAbsoluteUrl;
    }
    const m = location.pathname.match(/^\/(sites|teams)\/[^/]+/i);
    return location.origin + (m ? m[0] : "");
  })();

  const log = (...a) => console.log("%c[NIR]", "color:#0B4F8A;font-weight:bold", ...a);
  const aviso = (...a) => console.warn("[NIR]", ...a);
  const esc = (s) => String(s).replace(/'/g, "''");

  let digest = "";
  async function renovarDigest() {
    const r = await fetch(SITE + "/_api/contextinfo", {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json;odata=nometadata" },
    });
    if (!r.ok) {
      throw new Error(
        "Não consegui falar com o SharePoint em " + SITE + " (HTTP " + r.status + "). " +
          "Abra a página inicial do site do NIR e rode o script de novo."
      );
    }
    digest = (await r.json()).FormDigestValue;
  }

  async function sp(metodo, caminho, corpo, extras) {
    const headers = Object.assign(
      {
        Accept: "application/json;odata=nometadata",
        "Content-Type": "application/json;odata=verbose",
        "X-RequestDigest": digest,
      },
      extras || {}
    );
    const r = await fetch(SITE + caminho, {
      method: metodo,
      credentials: "include",
      headers,
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (r.status === 404) return null;
    if (!r.ok) {
      const t = await r.text();
      throw new Error(metodo + " " + caminho + " → HTTP " + r.status + ": " + t.slice(0, 500));
    }
    const txt = await r.text();
    return txt ? JSON.parse(txt) : {};
  }

  const merge = (caminho, corpo) =>
    sp("POST", caminho, corpo, { "X-HTTP-Method": "MERGE", "IF-MATCH": "*" });
  const lista = (t) => "/_api/web/lists/getbytitle('" + esc(t) + "')";

  function xmlCampo(nome, tipo, o) {
    const base = 'Name="' + nome + '" StaticName="' + nome + '" DisplayName="' + nome + '"';
    switch (tipo) {
      case "Text":
        return '<Field Type="Text" ' + base + ' MaxLength="255" />';
      case "Note":
        return '<Field Type="Note" ' + base + ' NumLines="6" RichText="FALSE" />';
      case "Number":
        return '<Field Type="Number" ' + base + " />";
      case "DateTime":
        return '<Field Type="DateTime" ' + base + ' Format="DateTime" />';
      case "Date":
        return '<Field Type="DateTime" ' + base + ' Format="DateOnly" />';
      case "Boolean":
        return '<Field Type="Boolean" ' + base + "><Default>" + ((o && o.padrao) || "0") + "</Default></Field>";
      default:
        throw new Error("Tipo de coluna desconhecido: " + tipo);
    }
  }

  async function garantirIndice(titulo, campo, unico) {
    const caminho = lista(titulo) + "/fields/getbyinternalnameortitle('" + campo + "')";
    const atual = await sp("GET", caminho + "?$select=Indexed,EnforceUniqueValues");
    if (atual && !atual.Indexed) {
      await merge(caminho, { __metadata: { type: "SP.Field" }, Indexed: true });
    }
    if (unico && atual && !atual.EnforceUniqueValues) {
      await merge(caminho, { __metadata: { type: "SP.Field" }, EnforceUniqueValues: true });
    }
  }

  async function garantirLista(def) {
    let l = await sp("GET", lista(def.titulo) + "?$select=Id,Title,EnableVersioning");
    if (!l) {
      await sp("POST", "/_api/web/lists", {
        __metadata: { type: "SP.List" },
        AllowContentTypes: true,
        BaseTemplate: 100,
        ContentTypesEnabled: false,
        Description: def.descricao,
        Title: def.titulo,
      });
      log("Lista criada:", def.titulo);
      l = await sp("GET", lista(def.titulo) + "?$select=Id,Title,EnableVersioning");
    } else {
      log("Lista já existe:", def.titulo, "(completando o que faltar)");
    }

    if (def.versionamento && !l.EnableVersioning) {
      await merge(lista(def.titulo), { __metadata: { type: "SP.List" }, EnableVersioning: true });
      log("  versionamento ativado");
    }

    const existentes = await sp("GET", lista(def.titulo) + "/fields?$select=InternalName&$top=500");
    const nomes = new Set(((existentes && existentes.value) || []).map((f) => f.InternalName));

    for (const [nome, tipo, opcoes] of def.campos) {
      const o = opcoes || {};
      if (!nomes.has(nome)) {
        await sp("POST", lista(def.titulo) + "/fields/createfieldasxml", {
          parameters: {
            __metadata: { type: "SP.XmlSchemaFieldCreationInformation" },
            SchemaXml: xmlCampo(nome, tipo, o),
            Options: 24, // AddFieldInternalNameHint (8) + AddFieldToDefaultView (16)
          },
        });
        log("  coluna criada:", nome, "(" + tipo + ")");
      }
      if (o.idx || o.unico) await garantirIndice(def.titulo, nome, !!o.unico);
    }

    if (def.tituloIdx || def.tituloUnico) await garantirIndice(def.titulo, "Title", !!def.tituloUnico);
    await nomearTitle(def.titulo);
  }

  // Em sites em português a coluna Title aparece como "Título". O app usa o nome
  // "Title"; por isso o nome de exibição volta a ser "Title" (o nome interno é o mesmo).
  async function nomearTitle(titulo) {
    const caminho = lista(titulo) + "/fields/getbyinternalnameortitle('Title')";
    try {
      const f = await sp("GET", caminho + "?$select=Title");
      if (f && f.Title !== "Title") {
        await merge(caminho, { __metadata: { type: "SP.Field" }, Title: "Title" });
        log("  coluna \"" + f.Title + "\" renomeada para \"Title\"");
      }
    } catch (e) {
      aviso("Não consegui renomear a coluna Título de " + titulo + " para Title. Renomeie à mão (Configurações da lista > coluna Título).", e.message);
    }
  }

  // Modo de exibição "Carga manual" em Internacoes: as colunas na ordem do modelo
  // de planilha, para colar pacientes em "Editar na exibição de grade".
  const CARGA_MANUAL = ["LinkTitle", "Paciente", "Prontuario", "SetorCodigo", "Leito", "DataInternacao", "Medico", "Status"];
  async function garantirVisaoCarga() {
    const nome = "Carga manual";
    try {
      const v = await sp("GET", lista("Internacoes") + "/views/getbytitle('" + nome + "')?$select=Id");
      if (v) {
        log("Modo de exibição \"" + nome + "\" já existe em Internacoes.");
        return;
      }
      await sp("POST", lista("Internacoes") + "/views", {
        __metadata: { type: "SP.View" },
        Title: nome,
        PersonalView: false,
        RowLimit: 100,
        ViewQuery: "<OrderBy><FieldRef Name='SetorCodigo' /><FieldRef Name='Leito' /></OrderBy>",
      });
      const campos = lista("Internacoes") + "/views/getbytitle('" + nome + "')/viewfields";
      await sp("POST", campos + "/removeallviewfields");
      for (const f of CARGA_MANUAL) await sp("POST", campos + "/addviewfield('" + f + "')");
      log("Modo de exibição \"" + nome + "\" criado em Internacoes.");
    } catch (e) {
      aviso("Não consegui criar o modo de exibição \"" + nome + "\" (só serve para a carga manual):", e.message);
    }
  }

  // Pacientes FICTÍCIOS para testar a Gestão da Permanência (sem dados reais).
  // [atendimento, paciente, setor, leito, dias internado, médico, previsão de alta em N dias (null = sem)]
  const PACIENTES = [
    ["TESTE-0001", "TESTE Paciente A", "UI6_P1", "601-A", 16, "Dra. Exemplo Um", null],
    ["TESTE-0002", "TESTE Paciente B", "UI6_P2", "612-B", 19, "Dr. Exemplo Dois", 2],
    ["TESTE-0003", "TESTE Paciente C", "UI7_P1", "703-A", 23, "Dra. Exemplo Um", null],
    ["TESTE-0004", "TESTE Paciente D", "UI7_P3", "721-B", 28, "Dr. Exemplo Três", null],
    ["TESTE-0005", "TESTE Paciente E", "UTI", "UTI-05", 34, "Dra. Exemplo Quatro", null],
    ["TESTE-0006", "TESTE Paciente F", "UI4_P1", "405-A", 47, "Dr. Exemplo Dois", 5],
    ["TESTE-0007", "TESTE Paciente G", "UI7_P4", "740-A", 65, "Dra. Exemplo Quatro", null],
    ["TESTE-0008", "TESTE Paciente H", "UI6_P1", "604-B", 8, "Dr. Exemplo Três", null],
    ["TESTE-0009", "TESTE Paciente I", "PS_GERAL", "PS-12", 3, "Dra. Exemplo Um", null],
  ];
  async function cadastrarPacientesTeste() {
    const ja = await sp("GET", lista("Internacoes") + "/items?$select=Title&$filter=startswith(Title,'TESTE-')&$top=100");
    const existentes = new Set(((ja && ja.value) || []).map((i) => i.Title));
    const tipo = await tipoItem("Internacoes");
    const dia = 86400000;
    let criados = 0;
    for (const [at, nome, setor, leito, dias, medico, prev] of PACIENTES) {
      if (existentes.has(at)) continue;
      const entrada = new Date(Date.now() - dias * dia);
      entrada.setHours(10, 0, 0, 0);
      const item = {
        __metadata: { type: tipo },
        Title: at,
        Paciente: nome,
        Prontuario: "T" + at.slice(-4),
        SetorCodigo: setor,
        Leito: leito,
        DataInternacao: entrada.toISOString(),
        Medico: medico,
        Diagnostico: "Paciente fictício para teste do app",
        Status: "INTERNADO",
      };
      if (prev !== null) {
        const d = new Date(Date.now() + prev * dia);
        item.PrevisaoAlta = d.toISOString().slice(0, 10) + "T12:00:00Z";
        item.PrevisaoAltaOrigem = "EQUIPE";
      }
      await sp("POST", lista("Internacoes") + "/items", item);
      criados += 1;
    }
    log("Pacientes de teste: " + criados + " cadastrado(s), " + (PACIENTES.length - criados) + " já existiam (atendimentos TESTE-0001 a TESTE-0009).");
  }

  async function tipoItem(titulo) {
    const l = await sp("GET", lista(titulo) + "?$select=ListItemEntityTypeFullName");
    return l.ListItemEntityTypeFullName;
  }

  async function cadastrarSetores() {
    const existentes = await sp("GET", lista("Setores") + "/items?$select=Codigo&$top=500");
    const codigos = new Set(((existentes && existentes.value) || []).map((i) => i.Codigo));
    const tipo = await tipoItem("Setores");
    let ordem = 0;
    let criados = 0;
    for (const [codigo, nome, sigla, grupo, andar, posto] of SETORES) {
      ordem += 1;
      if (codigos.has(codigo)) continue;
      await sp("POST", lista("Setores") + "/items", {
        __metadata: { type: tipo },
        Title: nome,
        Codigo: codigo,
        Sigla: sigla,
        Grupo: grupo,
        Andar: andar,
        Posto: posto,
        NomeTasy: "",
        LeitosOperacionais: 0,
        SLAMinutos: SLA_PROVISORIO,
        ExigeNaRotina: true,
        RecebeSolicitacao: true,
        Ordem: ordem,
        Ativo: true,
      });
      criados += 1;
    }
    log("Setores: " + criados + " cadastrado(s), " + (SETORES.length - criados) + " já existiam.");
  }

  // Metas iniciais (EXEMPLOS: ajuste nomes, metas e fontes na lista MetasIndicadores).
  // Fonte AUTOMATICA = calculada pelo app a partir de IndicadoresDiarios (fluxo F3).
  // Fonte PLANILHA = valores importados na Rotina de Atualização, seção b.
  const METAS = [
    ["TEMPO_CESSAO", "Tempo médio até a cessão do leito", "min", "MENOR", 120, "AUTOMATICA", "TEMPO_MEDIO_CESSAO_MIN", "MEDIA"],
    ["CESSAO_NO_SLA", "Cessões de leito dentro do SLA", "%", "MAIOR", 80, "AUTOMATICA", "PCT_CESSAO_NO_SLA", "MEDIA"],
    ["OCUPACAO", "Taxa de ocupação (censo das 23h)", "%", "MAIOR", 85, "AUTOMATICA", "OCUPACAO_PCT", "MEDIA"],
    ["PERMANENCIA_15D", "Pacientes com 15 dias ou mais (média diária)", "pac.", "MENOR", 20, "AUTOMATICA", "PERMANENCIA_15D", "MEDIA"],
    ["VAGAS_CANCELADAS", "Solicitações de vaga canceladas no mês", "n", "MENOR", 30, "AUTOMATICA", "VAGAS_CANCELADAS", "SOMA"],
    ["MEDIA_PERMANENCIA", "Média de permanência hospitalar", "dias", "MENOR", 6, "PLANILHA", "", ""],
    ["GIRO_LEITO", "Giro de leito", "pac./leito", "MAIOR", 4, "PLANILHA", "", ""],
    ["ALTAS_ATE_12H", "Altas até as 12h", "%", "MAIOR", 40, "PLANILHA", "", ""],
  ];

  async function cadastrarMetas() {
    const existentes = await sp("GET", lista("MetasIndicadores") + "/items?$select=Codigo&$top=500");
    const codigos = new Set(((existentes && existentes.value) || []).map((i) => i.Codigo));
    const tipo = await tipoItem("MetasIndicadores");
    let criados = 0;
    let ordem = 0;
    for (const [codigo, nome, unidade, sentido, meta, fonte, indicador, agregacao] of METAS) {
      ordem += 1;
      if (codigos.has(codigo)) continue;
      await sp("POST", lista("MetasIndicadores") + "/items", {
        __metadata: { type: tipo },
        Title: nome, Codigo: codigo, Unidade: unidade, Sentido: sentido, MetaPadrao: meta,
        Fonte: fonte, IndicadorDiario: indicador, Agregacao: agregacao,
        Descricao: "Exemplo inicial: ajuste a meta e a descrição.", Ordem: ordem, Ativo: true,
      });
      criados += 1;
    }
    log("Metas: " + criados + " cadastrada(s), " + (METAS.length - criados) + " já existiam.");
  }

  async function cadastrarMeuPerfil() {
    const eu = await sp("GET", "/_api/web/currentuser?$select=Email,Title");
    const email = String((eu && eu.Email) || "").toLowerCase();
    if (!email) {
      aviso("Não consegui ler o seu e-mail. Cadastre-se manualmente na lista PerfisUsuarios (Perfil = NIR).");
      return;
    }
    const ja = await sp(
      "GET",
      lista("PerfisUsuarios") + "/items?$select=Id&$filter=Email eq '" + esc(email) + "'"
    );
    if (ja && ja.value && ja.value.length) {
      log("Perfil de " + email + " já existe.");
      return;
    }
    await sp("POST", lista("PerfisUsuarios") + "/items", {
      __metadata: { type: await tipoItem("PerfisUsuarios") },
      Title: eu.Title || email,
      Email: email,
      Perfil: "NIR",
      Especialidade: "",
      SetorCodigo: "",
      Ativo: true,
    });
    log("Você foi cadastrado(a) como perfil NIR:", email);
  }

  async function conferirFusoHorario() {
    try {
      const tz = await sp("GET", "/_api/web/RegionalSettings/TimeZone?$select=Description");
      const d = (tz && tz.Description) || "";
      if (!/bras[ií]lia/i.test(d)) {
        aviso(
          "O fuso horário do site está como \"" + d + "\". Ajuste para (UTC-03:00) Brasília em " +
            "Configurações do site > Configurações regionais (veja docs/00-verificacao-ambiente.md)."
        );
      } else {
        log("Fuso horário do site OK:", d);
      }
    } catch (e) {
      aviso("Não consegui conferir o fuso horário do site:", e.message);
    }
  }

  // ---------------------------------------------------------------------
  // Execução
  // ---------------------------------------------------------------------
  try {
    log("Site:", SITE);
    await renovarDigest();
    const usar = (t) => !SOMENTE || SOMENTE.includes(t);
    const alvo = LISTAS.filter((d) => usar(d.titulo));
    log("Listas a criar ou completar: " + alvo.length + " (" + alvo.map((d) => d.titulo).join(", ") + ")");
    for (const def of alvo) {
      await garantirLista(def);
      await renovarDigest(); // o token expira; renovar entre listas evita erro 403
    }
    if (usar("Setores")) await cadastrarSetores();
    if (usar("MetasIndicadores")) await cadastrarMetas();
    if (usar("PerfisUsuarios")) await cadastrarMeuPerfil();
    if (usar("Internacoes")) await garantirVisaoCarga();
    if (PACIENTES_TESTE && usar("Internacoes")) await cadastrarPacientesTeste();
    await conferirFusoHorario();
    log("Concluído. Próximo passo: preencher LeitosOperacionais, NomeTasy e SLAMinutos na lista Setores.");
    log("Endereço do site para o Power Apps:", SITE);
  } catch (e) {
    console.error("[NIR] Erro:", e);
    console.error(
      "[NIR] Nada foi apagado. Corrija o problema indicado acima e rode o script de novo — " +
        "ele continua de onde parou."
    );
  }
})();
