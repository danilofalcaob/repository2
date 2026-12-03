/*
 * NIR · Checklist de Rotina — regras de negócio.
 *
 * É a mesma lógica das fórmulas do Power Apps (telas/1-Checklist e 2-Historico),
 * escrita em JavaScript para o protótipo visual e para os testes automáticos
 * (nir/checklist/ferramentas/testar-checklist.mjs).
 * Funciona no navegador (window.CK) e no Node (module.exports).
 *
 * Conceitos:
 *   - Plantão: Diurno 07h–19h ou Noturno 19h–07h. A chave é "AAAA-MM-DD|TURNO",
 *     a mesma da lista PassagensPlantao do Command Center. O noturno pertence ao
 *     dia em que começa (o "dia do NIR" vai das 07:00 às 06:59).
 *   - Tarefa: item do catálogo (lista ChecklistTarefas), com turno, horário,
 *     tolerância, frequência e se é obrigatória.
 *   - Registro: o que foi feito com a tarefa em um plantão (lista ChecklistRegistros).
 *     Tarefa sem registro (ou com Status PENDENTE) está pendente.
 */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CK = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Mesmos parâmetros de App.Formulas (o teste confere)
  const PARAM = {
    horaInicioDia: 7, // início do plantão diurno e do "dia do NIR"
    horaInicioNoturno: 19, // início do plantão noturno
    toleranciaPadraoMin: 30, // quando a tarefa não tem tolerância cadastrada
    janelaAgoraMin: 60, // a partir de quanto tempo antes do horário a tarefa fica "Agora"
    metaAdesao: 0.9, // adesão a partir da qual o plantão fica verde nos indicadores
    alertaAdesao: 0.7, // abaixo disto fica vermelho (entre os dois, amarelo)
  };

  const TURNOS = [
    { codigo: "DIURNO", rotulo: "Diurno (07h–19h)" },
    { codigo: "NOTURNO", rotulo: "Noturno (19h–07h)" },
  ];

  // Categorias das tarefas (mesma tabela de tblCategoriasCK)
  const CATEGORIAS = [
    { codigo: "INICIO", rotulo: "Início do plantão", hex: "#0B4F8A" },
    { codigo: "CENSO", rotulo: "Censo e rotina de atualização", hex: "#6B3FA0" },
    { codigo: "LEITOS", rotulo: "Leitos e vagas", hex: "#0F7C80" },
    { codigo: "ALTAS", rotulo: "Altas", hex: "#1E8E3E" },
    { codigo: "REGULACAO", rotulo: "Regulação externa (CROSS)", hex: "#A23E48" },
    { codigo: "TRANSPORTE", rotulo: "Transportes", hex: "#B7791F" },
    { codigo: "CATETERISMO", rotulo: "Cateterismos", hex: "#9C4221" },
    { codigo: "PERMANENCIA", rotulo: "Permanência", hex: "#2B6CB0" },
    { codigo: "GESTAO", rotulo: "Gestão e metas", hex: "#5A6573" },
    { codigo: "FIM", rotulo: "Fim do plantão", hex: "#083A66" },
  ];

  const FREQUENCIAS = [
    { codigo: "PLANTAO", rotulo: "Todo plantão" },
    { codigo: "SEMANAL", rotulo: "Dias da semana" },
    { codigo: "MENSAL", rotulo: "Mensal (do dia 1 até o dia limite)" },
  ];

  // Weekday() do Power Apps: 1 = domingo … 7 = sábado
  const DIAS_SEMANA = [
    { num: 1, codigo: "DOM", rotulo: "Dom" },
    { num: 2, codigo: "SEG", rotulo: "Seg" },
    { num: 3, codigo: "TER", rotulo: "Ter" },
    { num: 4, codigo: "QUA", rotulo: "Qua" },
    { num: 5, codigo: "QUI", rotulo: "Qui" },
    { num: 6, codigo: "SEX", rotulo: "Sex" },
    { num: 7, codigo: "SAB", rotulo: "Sáb" },
  ];

  // Verificação automática (só na versão integrada ao Command Center)
  const VERIFICACOES = [
    { codigo: "", rotulo: "Nenhuma (marcação manual)" },
    { codigo: "ROTINA_MANHA", rotulo: "Rotina da manhã completa (Rotina de Atualização)" },
    { codigo: "ROTINA_TARDE", rotulo: "Rotina da tarde completa (Rotina de Atualização)" },
    { codigo: "ROTINA_NOITE", rotulo: "Rotina da noite completa (Rotina de Atualização)" },
    { codigo: "ROTINA_MADRUGADA", rotulo: "Rotina da madrugada completa (Rotina de Atualização)" },
    { codigo: "PASSAGEM_RECEBIDA", rotulo: "Passagem do plantão anterior recebida (Passagem de Plantão)" },
    { codigo: "PASSAGEM_REGISTRADA", rotulo: "Passagem deste plantão registrada (Passagem de Plantão)" },
    { codigo: "METAS_MES", rotulo: "Metas do mês importadas (Rotina de Atualização, seção b)" },
  ];

  const STATUS = {
    PENDENTE: "Pendente",
    FEITA: "Feita",
    NAO_SE_APLICA: "Não se aplica",
    NAO_REALIZADA: "Não realizada",
  };
  // Situação na tela (o que a pessoa vê em cada item)
  const SITUACOES = {
    ATRASADA: "Atrasada",
    AGORA: "Fazer agora",
    PROGRAMADA: "Programada",
    FEITA: "Feita",
    NAO_SE_APLICA: "Não se aplica",
    NAO_REALIZADA: "Não realizada",
  };

  // -------------------------------------------------------------------------
  // Catálogo padrão (o script do SharePoint cadastra estas mesmas tarefas; o
  // teste confere). É um PADRÃO ASSUMIDO a partir dos POPs do Command Center:
  // a coordenação do NIR revisa e ajusta na guia "Tarefas da rotina".
  // Campos: Codigo, Turno, Horario, ToleranciaMin, Categoria, Obrigatoria,
  //         Frequencia, DiasSemana, DiaMes, VerificacaoAuto, GuiaRelacionada,
  //         Title, Instrucoes
  // -------------------------------------------------------------------------
  // >>> TAREFAS_PADRAO (início) — mantenha igual ao script sharepoint/provisionar-checklist.js
  const TAREFAS_PADRAO = [
    ["D_PASSAGEM_RECEBER", "DIURNO", "07:00", 30, "INICIO", true, "PLANTAO", "", 0, "PASSAGEM_RECEBIDA", "Passagem de Plantão", "Receber a passagem do plantão noturno",
      "Ler a passagem registrada pelo plantão anterior, tirar as dúvidas na hora e clicar em Recebi o plantão (guia Passagem de Plantão)."],
    ["D_SISTEMAS", "DIURNO", "07:15", 30, "INICIO", true, "PLANTAO", "", 0, "", "", "Conferir sistemas e canais do NIR",
      "Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams funcionando. Se algum estiver fora do ar, anotar aqui e acionar a TI pelo canal de sempre."],
    ["D_PENDENCIAS", "DIURNO", "07:30", 30, "INICIO", true, "PLANTAO", "", 0, "", "", "Revisar as pendências deixadas pelo plantão anterior",
      "Pendências do checklist anterior (aparecem no topo desta tela), solicitações de vaga em aberto e transferências em andamento. Assumir cada uma ou repassar ao responsável."],
    ["D_MAPA_LEITOS", "DIURNO", "08:00", 60, "LEITOS", true, "PLANTAO", "", 0, "", "Principal", "Conferir o mapa de leitos com os setores",
      "Leitos livres, bloqueados e em higienização em cada setor, com a hotelaria e as enfermeiras dos setores. Cobrar a liberação dos leitos de quem já teve alta."],
    ["D_CROSS_1", "DIURNO", "08:30", 60, "REGULACAO", true, "PLANTAO", "", 0, "", "Previsão de Recepção", "CROSS: verificar e responder as fichas pendentes (manhã)",
      "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção."],
    ["D_ROTINA_MANHA", "DIURNO", "09:00", 60, "CENSO", true, "PLANTAO", "", 0, "ROTINA_MANHA", "Rotina de Atualização", "Rotina de atualização da manhã (09h)",
      "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar. São 14 setores, cerca de 1 minuto por setor."],
    ["D_ALTAS_HOJE", "DIURNO", "09:30", 60, "ALTAS", true, "PLANTAO", "", 0, "", "Previsões de Alta", "Confirmar as altas previstas para hoje",
      "Guia Previsões de Alta, aba Hoje: confirmar com cada setor, cobrar a alta até as 12h e avisar a hotelaria para higienizar o leito logo após a saída."],
    ["D_SAIDAS", "DIURNO", "10:00", 60, "CENSO", true, "PLANTAO", "", 0, "", "Rotina de Atualização", "Confirmar as saídas a verificar e as altas presumidas",
      "Painel \"Saídas a verificar e altas presumidas\" da Rotina de Atualização: confirmar o desfecho de cada paciente (Alta confirmada, Óbito, Transf. externa ou Segue internado)."],
    ["D_RECEPCAO", "DIURNO", "10:30", 60, "REGULACAO", true, "PLANTAO", "", 0, "", "Previsão de Recepção", "Conferir as recepções CROSS previstas para hoje",
      "Guia Previsão de Recepção, abas Hoje e Atrasados: confirmar o horário de chegada com o serviço de origem e o leito previsto."],
    ["D_VAGAS_1", "DIURNO", "11:00", 60, "LEITOS", true, "PLANTAO", "", 0, "", "Gestão de Vagas", "Ronda de vagas: solicitações abertas e SLA (manhã)",
      "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito."],
    ["D_ROUND_PERMANENCIA", "DIURNO", "11:30", 120, "PERMANENCIA", true, "SEMANAL", "SEG;QUI", 0, "", "Gestão da Permanência", "Round da Gestão da Permanência (15 dias ou mais)",
      "Revisar cada paciente com 15 dias ou mais: pendências por especialidade, tópicos do Kanban com prazo e previsão de alta. Nenhum paciente pode ficar sem previsão."],
    ["D_CATE_AMANHA", "DIURNO", "13:00", 60, "CATETERISMO", true, "PLANTAO", "", 0, "", "Cateterismos", "Agenda de cateterismos de amanhã",
      "Guia Cateterismos, próximo dia: confirmar a agenda com a hemodinâmica e prever os leitos pós-exame (UCO/UTI ou enfermaria). Solicitar vaga quando precisar."],
    ["D_PREV_VENCIDAS", "DIURNO", "14:00", 60, "ALTAS", false, "PLANTAO", "", 0, "", "Previsões de Alta", "Cobrar previsões de alta vencidas e pacientes sem previsão",
      "Guia Previsões de Alta, abas Vencidas e Sem previsão: pedir ao médico assistente ou ao setor a nova data."],
    ["D_CROSS_2", "DIURNO", "14:30", 60, "REGULACAO", true, "PLANTAO", "", 0, "", "Previsão de Recepção", "CROSS: verificar e responder as fichas pendentes (tarde)",
      "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção."],
    ["D_AMBULANCIAS", "DIURNO", "15:00", 90, "TRANSPORTE", true, "PLANTAO", "", 0, "", "Ambulâncias", "Ambulâncias de amanhã: confirmar e completar o checklist",
      "Guia Ambulâncias, aba 24 a 48 h: confirmar empresa e horário e completar os 9 itens do checklist de cada transporte. O fluxo F4 avisa às 16:30 o que ficou incompleto."],
    ["D_VAGAS_2", "DIURNO", "16:00", 60, "LEITOS", true, "PLANTAO", "", 0, "", "Gestão de Vagas", "Ronda de vagas: solicitações abertas e SLA (tarde)",
      "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito."],
    ["D_ALTAS_AMANHA", "DIURNO", "16:30", 60, "ALTAS", false, "PLANTAO", "", 0, "", "Previsões de Alta", "Altas previstas para amanhã: avisar setores e Serviço Social",
      "Aba Amanhã: confirmar a alta D-1 com os setores e pedir o que falta (transporte, cuidador, receitas, relatório)."],
    ["D_ROTINA_TARDE", "DIURNO", "17:00", 60, "CENSO", true, "PLANTAO", "", 0, "ROTINA_TARDE", "Rotina de Atualização", "Rotina de atualização da tarde (17h)",
      "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar."],
    ["D_CATE_DIA", "DIURNO", "18:00", 30, "CATETERISMO", true, "PLANTAO", "", 0, "", "Cateterismos", "Fechar a agenda de cateterismos do dia",
      "Registrar cada exame de hoje como realizado (com o destino após o exame), remarcado, suspenso ou cancelado."],
    ["D_PASSAGEM_REGISTRAR", "DIURNO", "18:30", 30, "FIM", true, "PLANTAO", "", 0, "PASSAGEM_REGISTRADA", "Passagem de Plantão", "Registrar a passagem de plantão",
      "Guia Passagem de Plantão: Atualizar, revisar as 4 seções, escrever as observações e clicar em Registrar passagem. Depois, encerrar este checklist."],
    ["D_METAS_MES", "DIURNO", "", 0, "GESTAO", true, "MENSAL", "", 5, "METAS_MES", "Rotina de Atualização", "Importar a planilha de metas do mês",
      "Até o dia 5: Rotina de Atualização, seção b. Anexar a planilha, colar no modelo (Indicador, Competência, Meta, Realizado), pré-visualizar e gravar."],
    ["A_CROSS_LEITOS", "AMBOS", "", 0, "REGULACAO", false, "PLANTAO", "", 0, "", "", "Atualizar a disponibilidade de leitos no CROSS",
      "Ao menos uma vez por plantão e sempre que houver mudança relevante, conforme a regra da regulação estadual."],
    ["N_PASSAGEM_RECEBER", "NOTURNO", "19:00", 30, "INICIO", true, "PLANTAO", "", 0, "PASSAGEM_RECEBIDA", "Passagem de Plantão", "Receber a passagem do plantão diurno",
      "Ler a passagem registrada pelo plantão anterior, tirar as dúvidas na hora e clicar em Recebi o plantão (guia Passagem de Plantão)."],
    ["N_SISTEMAS", "NOTURNO", "19:15", 30, "INICIO", true, "PLANTAO", "", 0, "", "", "Conferir sistemas e canais do NIR",
      "Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams funcionando. Se algum estiver fora do ar, anotar aqui e acionar a TI pelo canal de sempre."],
    ["N_PENDENCIAS", "NOTURNO", "19:30", 30, "INICIO", true, "PLANTAO", "", 0, "", "", "Revisar as pendências deixadas pelo plantão anterior",
      "Pendências do checklist anterior (aparecem no topo desta tela), solicitações de vaga em aberto e transferências em andamento. Assumir cada uma ou repassar ao responsável."],
    ["N_CROSS_1", "NOTURNO", "20:30", 60, "REGULACAO", true, "PLANTAO", "", 0, "", "Previsão de Recepção", "CROSS: verificar e responder as fichas pendentes (noite)",
      "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção."],
    ["N_VAGAS_1", "NOTURNO", "22:00", 60, "LEITOS", true, "PLANTAO", "", 0, "", "Gestão de Vagas", "Ronda de vagas: solicitações abertas e SLA (noite)",
      "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito."],
    ["N_ROTINA_NOITE", "NOTURNO", "23:00", 60, "CENSO", true, "PLANTAO", "", 0, "ROTINA_NOITE", "Rotina de Atualização", "Rotina de atualização da noite (23h)",
      "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar."],
    ["N_SAIDAS", "NOTURNO", "23:45", 60, "CENSO", true, "PLANTAO", "", 0, "", "Rotina de Atualização", "Confirmar as saídas a verificar e as altas presumidas",
      "Painel \"Saídas a verificar e altas presumidas\" da Rotina de Atualização: confirmar o desfecho de cada paciente (Alta confirmada, Óbito, Transf. externa ou Segue internado)."],
    ["N_CROSS_2", "NOTURNO", "01:00", 60, "REGULACAO", true, "PLANTAO", "", 0, "", "Previsão de Recepção", "CROSS: verificar e responder as fichas pendentes (madrugada)",
      "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção."],
    ["N_VAGAS_2", "NOTURNO", "03:00", 60, "LEITOS", true, "PLANTAO", "", 0, "", "Gestão de Vagas", "Ronda de vagas da madrugada",
      "Gestão de Vagas: nenhuma solicitação sem análise e leitos liberados à noite já oferecidos ao PS e à Emergência."],
    ["N_ROTINA_MADRUGADA", "NOTURNO", "05:00", 60, "CENSO", true, "PLANTAO", "", 0, "ROTINA_MADRUGADA", "Rotina de Atualização", "Rotina de atualização da madrugada (05h)",
      "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar."],
    ["N_ALTAS_HOJE", "NOTURNO", "06:00", 30, "ALTAS", false, "PLANTAO", "", 0, "", "Previsões de Alta", "Preparar a lista de altas previstas para hoje",
      "Previsões de Alta, aba Hoje: deixar a lista conferida para o plantão diurno cobrar as altas até as 12h. Anotar na passagem os leitos que devem liberar cedo."],
    ["N_TRANSPORTES_HOJE", "NOTURNO", "06:15", 30, "TRANSPORTE", true, "PLANTAO", "", 0, "", "Ambulâncias", "Transportes de hoje: conferir checklist e horários",
      "Guia Ambulâncias, Próximas 24 h: transportes da manhã com o checklist completo e a ambulância confirmada."],
    ["N_PASSAGEM_REGISTRAR", "NOTURNO", "06:30", 30, "FIM", true, "PLANTAO", "", 0, "PASSAGEM_REGISTRADA", "Passagem de Plantão", "Registrar a passagem de plantão",
      "Guia Passagem de Plantão: Atualizar, revisar as 4 seções, escrever as observações e clicar em Registrar passagem. Depois, encerrar este checklist."],
  ].map(([Codigo, Turno, Horario, ToleranciaMin, Categoria, Obrigatoria, Frequencia, DiasSemana, DiaMes, VerificacaoAuto, GuiaRelacionada, Title, Instrucoes], i) => ({
    Codigo, Turno, Horario, ToleranciaMin, Categoria, Obrigatoria, Frequencia, DiasSemana, DiaMes, VerificacaoAuto, GuiaRelacionada, Title, Instrucoes, Ordem: (i + 1) * 10, Ativo: true,
  }));
  // <<< TAREFAS_PADRAO (fim)

  // ---------------------------------------------------------------- datas
  const dd = (n) => String(n).padStart(2, "0");
  const chaveDia = (d) => `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`;
  const deChave = (c) => {
    const [y, m, d] = c.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const addMin = (d, m) => new Date(d.getTime() + m * 60000);
  const diasNoMes = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

  /** Plantão a partir da chave "AAAA-MM-DD|TURNO". */
  function plantaoPorChave(chave) {
    const [chaveData, turno] = chave.split("|");
    const base = deChave(chaveData);
    const ini = turno === "DIURNO" ? PARAM.horaInicioDia : PARAM.horaInicioNoturno;
    const inicio = addMin(base, ini * 60);
    return { chaveData, turno, chave, base, inicio, fim: addMin(inicio, 12 * 60), competencia: chaveData.slice(0, 7) };
  }

  /** Plantão em que um instante cai. */
  function plantaoDe(agora) {
    const h = agora.getHours();
    const base = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    if (h >= PARAM.horaInicioDia && h < PARAM.horaInicioNoturno) return plantaoPorChave(chaveDia(base) + "|DIURNO");
    const dia = h < PARAM.horaInicioDia ? new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1) : base;
    return plantaoPorChave(chaveDia(dia) + "|NOTURNO");
  }

  function plantaoAnterior(p) {
    if (p.turno === "NOTURNO") return plantaoPorChave(p.chaveData + "|DIURNO");
    const b = p.base;
    return plantaoPorChave(chaveDia(new Date(b.getFullYear(), b.getMonth(), b.getDate() - 1)) + "|NOTURNO");
  }

  function plantaoSeguinte(p) {
    if (p.turno === "DIURNO") return plantaoPorChave(p.chaveData + "|NOTURNO");
    const b = p.base;
    return plantaoPorChave(chaveDia(new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1)) + "|DIURNO");
  }

  // --------------------------------------------------------------- tarefas
  /** "hh:mm" → {h, m} ou null (sem horário ou inválido). */
  function lerHorario(txt) {
    const m = String(txt || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = +m[1], mi = +m[2];
    if (h > 23 || mi > 59) return null;
    return { h, m: mi };
  }

  /** O horário cabe no turno? (Diurno 07:00–18:59; Noturno 19:00–06:59; AMBOS não tem horário.) */
  function horarioNoTurno(turno, horario) {
    const x = lerHorario(horario);
    if (!x) return !String(horario || "").trim();
    if (turno === "AMBOS") return false;
    const dentroDia = x.h >= PARAM.horaInicioDia && x.h < PARAM.horaInicioNoturno;
    return turno === "DIURNO" ? dentroDia : !dentroDia;
  }

  /** Problemas de cadastro de uma tarefa (os mesmos que o formulário do app recusa). */
  function validarTarefa(t, existentes = []) {
    const p = [];
    if (!String(t.Title || "").trim()) p.push("informe o nome da tarefa");
    if (!/^[A-Z0-9_]{3,40}$/.test(t.Codigo || "")) p.push("código com 3 a 40 letras maiúsculas, números ou _");
    if (existentes.some((e) => e !== t && e.Codigo === t.Codigo && (t.ID == null || e.ID !== t.ID))) p.push("já existe uma tarefa com este código");
    if (!["DIURNO", "NOTURNO", "AMBOS"].includes(t.Turno)) p.push("turno inválido");
    if (String(t.Horario || "").trim() && !lerHorario(t.Horario)) p.push("horário no formato hh:mm");
    else if (!horarioNoTurno(t.Turno, t.Horario)) p.push(t.Turno === "AMBOS" ? "tarefa dos dois plantões fica sem horário" : "horário fora do plantão escolhido");
    if (!CATEGORIAS.some((c) => c.codigo === t.Categoria)) p.push("categoria inválida");
    if (!FREQUENCIAS.some((f) => f.codigo === t.Frequencia)) p.push("frequência inválida");
    if (t.Frequencia === "SEMANAL" && !diasDaTarefa(t).length) p.push("escolha pelo menos um dia da semana");
    if (t.Frequencia === "MENSAL" && !(t.DiaMes >= 1 && t.DiaMes <= 31)) p.push("dia limite do mês entre 1 e 31");
    if (t.ToleranciaMin != null && (t.ToleranciaMin < 0 || t.ToleranciaMin > 720)) p.push("tolerância entre 0 e 720 minutos");
    return p;
  }

  const diasDaTarefa = (t) => String(t.DiasSemana || "").split(";").map((s) => s.trim()).filter((s) => DIAS_SEMANA.some((d) => d.codigo === s));

  /** Último dia em que a tarefa mensal aparece no mês do plantão. */
  const diaLimite = (t, p) => Math.min(t.DiaMes || 31, diasNoMes(p.base));

  /** A tarefa entra no checklist deste plantão? */
  function vale(t, p) {
    if (t.Ativo === false) return false;
    if (t.Turno !== p.turno && t.Turno !== "AMBOS") return false;
    if (t.Frequencia === "SEMANAL") return diasDaTarefa(t).includes(DIAS_SEMANA[p.base.getDay()].codigo);
    if (t.Frequencia === "MENSAL") return p.base.getDate() <= diaLimite(t, p);
    return true;
  }

  /** É o último plantão em que a tarefa pode ser feita? (Mensal: só no dia limite.) */
  function ultimaChance(t, p) {
    if (t.Frequencia !== "MENSAL") return true;
    return p.base.getDate() >= diaLimite(t, p) && (t.Turno !== "AMBOS" || p.turno === "NOTURNO");
  }

  /** Chave do registro: por plantão, ou por mês nas tarefas mensais. */
  const chaveRegistro = (t, p) => (t.Frequencia === "MENSAL" ? p.competencia : p.chave) + "|" + t.Codigo;

  /** Horário previsto (Date) ou null quando a tarefa vale para o plantão todo. */
  function previsto(t, p) {
    const x = lerHorario(t.Horario);
    if (!x) return null;
    return addMin(p.base, (x.h + (x.h < PARAM.horaInicioDia ? 24 : 0)) * 60 + x.m);
  }

  /** Prazo: horário + tolerância, sem passar do fim do plantão. Sem horário: fim do plantão. */
  function prazo(t, p) {
    const prev = previsto(t, p);
    if (!prev) return p.fim;
    const tol = t.ToleranciaMin == null || t.ToleranciaMin === "" ? PARAM.toleranciaPadraoMin : +t.ToleranciaMin;
    const lim = addMin(prev, tol);
    return lim < p.fim ? lim : p.fim;
  }

  /** Situação do item agora. */
  function situacao(item, agora) {
    const st = item.registro ? item.registro.Status : "PENDENTE";
    if (st && st !== "PENDENTE") return st;
    if (agora > item.prazo && item.ultimaChance) return "ATRASADA";
    if (!item.previsto || agora >= addMin(item.previsto, -PARAM.janelaAgoraMin)) return "AGORA";
    return "PROGRAMADA";
  }

  /**
   * Itens do checklist de um plantão, já com registro e situação, na ordem de
   * horário (as tarefas sem horário entram no fim, valendo até o fim do plantão).
   */
  function itensDoPlantao(catalogo, registros, p, agora) {
    const porChave = new Map(registros.map((r) => [r.Title, r]));
    return catalogo
      .filter((t) => vale(t, p))
      .map((t) => {
        const chave = chaveRegistro(t, p);
        const registro = porChave.get(chave) || null;
        const pend = !registro || registro.Status === "PENDENTE";
        const uc = ultimaChance(t, p);
        const item = {
          tarefa: t,
          chave,
          previsto: previsto(t, p),
          prazo: prazo(t, p),
          ultimaChance: uc,
          registro,
          // mensal: conta no plantão em que foi feita ou, se ficou pendente, no último plantão possível
          conta: t.Frequencia !== "MENSAL" || (pend ? uc : registro.ChavePlantao === p.chave),
        };
        item.situacao = situacao(item, agora);
        return item;
      })
      .sort((a, b) => (a.previsto || p.fim) - (b.previsto || p.fim) || a.tarefa.Ordem - b.tarefa.Ordem);
  }

  const pendente = (i) => ["ATRASADA", "AGORA", "PROGRAMADA"].includes(i.situacao);

  /** Números do plantão (só os itens que contam). Adesão = feitas ÷ (previstas − não se aplica). */
  function resumo(itens) {
    const c = itens.filter((i) => i.conta);
    const n = (f) => c.filter(f).length;
    const feitas = n((i) => i.situacao === "FEITA");
    const naoSeAplica = n((i) => i.situacao === "NAO_SE_APLICA");
    const base = c.length - naoSeAplica;
    return {
      previstas: c.length,
      feitas,
      feitasNoPrazo: n((i) => i.situacao === "FEITA" && i.registro.NoPrazo === "SIM"),
      naoSeAplica,
      naoRealizadas: n((i) => i.situacao === "NAO_REALIZADA"),
      atrasadas: n((i) => i.situacao === "ATRASADA"),
      agora: n((i) => i.situacao === "AGORA"),
      programadas: n((i) => i.situacao === "PROGRAMADA"),
      pendentes: n(pendente),
      obrigatoriasPendentes: n((i) => pendente(i) && i.tarefa.Obrigatoria),
      adesao: base > 0 ? feitas / base : 0,
    };
  }

  // ----------------------------------------------------------- ações (registro)
  /** Registro gravado ao marcar uma tarefa (o mesmo Patch do app). */
  function novoRegistro(item, p, status, agora, por, obs = "", automatico = false) {
    const t = item.tarefa;
    return {
      Title: item.chave,
      ChavePlantao: p.chave,
      ChaveData: p.chaveData,
      Turno: p.turno,
      Competencia: p.competencia,
      InicioPlantao: p.inicio,
      TarefaCodigo: t.Codigo,
      TarefaTitulo: t.Title,
      Categoria: t.Categoria,
      Frequencia: t.Frequencia,
      HorarioPrevisto: t.Horario || "",
      Obrigatoria: !!t.Obrigatoria,
      Status: status,
      FeitaEm: status === "FEITA" ? agora : null,
      NoPrazo: status === "FEITA" ? (agora <= item.prazo ? "SIM" : "NAO") : "",
      PorNome: por,
      Automatico: automatico,
      Observacao: obs,
      RegistradoEm: agora,
    };
  }

  /**
   * Encerramento do plantão. Os itens pendentes que contam e estão na última
   * chance viram "Não realizada"; as obrigatórias exigem justificativa.
   * Retorna { ok, faltamJustificar, registros, resumo }.
   */
  function encerrar(itens, p, justificativas, agora, por) {
    const finais = itens.filter((i) => i.conta && i.ultimaChance && pendente(i));
    const faltam = finais.filter((i) => i.tarefa.Obrigatoria && !String(justificativas[i.tarefa.Codigo] || "").trim());
    if (faltam.length) return { ok: false, faltamJustificar: faltam.map((i) => i.tarefa.Codigo) };
    const registros = finais.map((i) => novoRegistro(i, p, "NAO_REALIZADA", agora, por, String(justificativas[i.tarefa.Codigo] || "").trim()));
    const depois = itens.map((i) => {
      const r = registros.find((x) => x.Title === i.chave);
      return r ? { ...i, registro: r, situacao: "NAO_REALIZADA" } : i;
    });
    return { ok: true, faltamJustificar: [], registros, resumo: resumo(depois), itens: depois };
  }

  // ------------------------------------------------- verificação automática
  /**
   * Evidências vindas do Command Center (versão integrada). Entradas:
   *   importacoes: itens da lista Importacoes (ChaveData, Janela, TipoGuia, SetorCodigo, ImportadoEm, EnviadoPorNome)
   *   setoresRotina: códigos dos setores que entram na rotina
   *   passagens: itens da lista PassagensPlantao (Title = chave do plantão, Status, PassadoPorNome, RecebidoPorNome…)
   * Retorna { CODIGO: "detalhe" } só para as verificações cumpridas.
   */
  function evidencias({ importacoes = [], setoresRotina = [], passagens = [] }, p) {
    const ev = {};
    const fmtH = (d) => `${dd(d.getHours())}:${dd(d.getMinutes())}`;
    for (const j of ["MANHA", "TARDE", "NOITE", "MADRUGADA"]) {
      const imp = importacoes.filter((x) => x.TipoGuia === "CENSO" && x.ChaveData === p.chaveData && x.Janela === j);
      const rec = new Set(imp.map((x) => x.SetorCodigo));
      if (setoresRotina.length && setoresRotina.every((s) => rec.has(s))) {
        const ult = imp.reduce((a, b) => (a && a.ImportadoEm > b.ImportadoEm ? a : b), null);
        ev["ROTINA_" + j] = `${setoresRotina.length} de ${setoresRotina.length} setores · última às ${fmtH(ult.ImportadoEm)}`;
      }
    }
    const ant = passagens.find((x) => x.Title === plantaoAnterior(p).chave && x.Status === "CONCLUIDA");
    if (ant) ev.PASSAGEM_RECEBIDA = `recebida por ${ant.RecebidoPorNome} às ${fmtH(ant.RecebidaEm)}`;
    const atual = passagens.find((x) => x.Title === p.chave);
    if (atual) ev.PASSAGEM_REGISTRADA = `registrada por ${atual.PassadoPorNome} às ${fmtH(atual.IniciadaEm)}`;
    const metas = importacoes.filter((x) => x.TipoGuia === "METAS" && x.ImportadoEm && chaveDia(x.ImportadoEm).slice(0, 7) === p.competencia);
    if (metas.length) ev.METAS_MES = `importadas em ${dd(metas[0].ImportadoEm.getDate())}/${dd(metas[0].ImportadoEm.getMonth() + 1)} por ${metas[0].EnviadoPorNome}`;
    return ev;
  }

  /** Registros "Feita" automáticos para as tarefas pendentes cuja evidência existe. */
  function marcarAutomaticas(itens, p, ev, agora) {
    return itens
      .filter((i) => pendente(i) && i.tarefa.VerificacaoAuto && ev[i.tarefa.VerificacaoAuto])
      .map((i) => novoRegistro(i, p, "FEITA", agora, "Verificado pelo app", ev[i.tarefa.VerificacaoAuto], true));
  }

  // ----------------------------------------------------------- texto e histórico
  const hhmm = (d) => `${dd(d.getHours())}:${dd(d.getMinutes())}`;

  /** Texto da situação em cada linha do checklist (o mesmo da tela do app). */
  function textoSituacao(i) {
    const r = i.registro, t = i.tarefa;
    switch (i.situacao) {
      case "FEITA":
        return (r.Automatico ? "Verificada pelo app às " : "Feita às ") + hhmm(r.FeitaEm) + (r.Automatico ? "" : " por " + r.PorNome) +
          (r.NoPrazo === "NAO" ? " · fora do prazo" : " · no prazo") + (i.conta ? "" : ` · em ${dd(r.FeitaEm.getDate())}/${dd(r.FeitaEm.getMonth() + 1)}`);
      case "NAO_SE_APLICA":
        return "Não se aplica" + (r.Observacao ? " · " + r.Observacao : "");
      case "NAO_REALIZADA":
        return "Não realizada" + (r.Observacao ? " · " + r.Observacao : "");
      case "ATRASADA":
        return "Atrasada · prazo era " + hhmm(i.prazo);
      case "AGORA":
        return !i.previsto ? (t.Frequencia === "MENSAL" ? "Fazer até o dia " + t.DiaMes : "Durante o plantão") : "Fazer agora · até " + hhmm(i.prazo);
      default:
        return "Programada · prazo " + hhmm(i.prazo);
    }
  }

  /** Cópia em texto do checklist encerrado (fica em ChecklistPlantoes.Snapshot). */
  function snapshot(p, itens, { responsavel, encerradoPor, pendenciasProximo, observacao, agora }) {
    const r = resumo(itens);
    const turno = TURNOS.find((t) => t.codigo === p.turno).rotulo;
    const [y, m, d] = p.chaveData.split("-");
    const linha = (i) => {
      const reg = i.registro;
      const quando = reg && reg.FeitaEm ? ` · ${dd(reg.FeitaEm.getHours())}:${dd(reg.FeitaEm.getMinutes())} ${reg.PorNome}${reg.NoPrazo === "NAO" ? " (fora do prazo)" : ""}` : "";
      const obs = reg && reg.Observacao ? ` · ${reg.Observacao}` : "";
      return `[${({ FEITA: "x", NAO_SE_APLICA: "–", NAO_REALIZADA: " " })[i.situacao] || " "}] ${i.tarefa.Horario || "--:--"} ${i.tarefa.Title} · ${SITUACOES[i.situacao]}${quando}${obs}`;
    };
    return [
      `CHECKLIST DO PLANTÃO DO NIR · ${turno} · ${d}/${m}/${y}`,
      `Responsável: ${responsavel || "–"} · encerrado por ${encerradoPor} em ${dd(agora.getDate())}/${dd(agora.getMonth() + 1)} ${dd(agora.getHours())}:${dd(agora.getMinutes())}`,
      `Adesão: ${Math.round(r.adesao * 100)}% · ${r.feitas} feitas (${r.feitasNoPrazo} no prazo) · ${r.naoSeAplica} não se aplica · ${r.naoRealizadas} não realizadas`,
      "",
      ...itens.filter((i) => i.conta).map(linha),
      "",
      `PENDÊNCIAS PARA O PRÓXIMO PLANTÃO: ${pendenciasProximo || "nenhuma"}`,
      `OBSERVAÇÕES: ${observacao || "–"}`,
    ].join("\n");
  }

  /**
   * Indicadores dos últimos `dias` dias: os 2 × dias plantões anteriores ao atual.
   *   plantoes: itens de ChecklistPlantoes; registros: itens de ChecklistRegistros
   */
  function indicadores(plantoes, registros, agora, dias = 30) {
    const atual = plantaoDe(agora);
    const lista = []; // do mais recente para o mais antigo
    let p = atual;
    for (let k = 1; k <= 2 * dias; k++) {
      p = plantaoAnterior(p);
      const reg = plantoes.find((x) => x.Title === p.chave) || null;
      lista.push({ plantao: p, registro: reg, situacao: !reg ? "SEM_REGISTRO" : reg.Status === "ENCERRADO" ? "ENCERRADO" : "NAO_ENCERRADO" });
    }
    const enc = lista.filter((x) => x.situacao === "ENCERRADO");
    const media = (arr) => (arr.length ? arr.reduce((a, x) => a + x.registro.PctAdesao, 0) / arr.length : null);
    const inicioPeriodo = lista.length ? lista[lista.length - 1].plantao.inicio : atual.inicio;
    const regs = registros.filter((r) => r.InicioPlantao >= inicioPeriodo && r.InicioPlantao < atual.inicio);
    const feitas = regs.filter((r) => r.Status === "FEITA");
    const grupos = new Map();
    for (const r of regs.filter((x) => x.Status === "FEITA" || x.Status === "NAO_REALIZADA")) {
      const g = grupos.get(r.TarefaCodigo) || { codigo: r.TarefaCodigo, titulo: r.TarefaTitulo, categoria: r.Categoria, total: 0, naoRealizadas: 0, foraDoPrazo: 0 };
      g.total++;
      if (r.Status === "NAO_REALIZADA") g.naoRealizadas++;
      if (r.Status === "FEITA" && r.NoPrazo === "NAO") g.foraDoPrazo++;
      grupos.set(r.TarefaCodigo, g);
    }
    const ranking = [...grupos.values()]
      .map((g) => ({ ...g, pctProblema: (g.naoRealizadas + g.foraDoPrazo) / g.total }))
      .filter((g) => g.naoRealizadas + g.foraDoPrazo > 0)
      .sort((a, b) => b.pctProblema - a.pctProblema || b.naoRealizadas - a.naoRealizadas || a.codigo.localeCompare(b.codigo));
    const porCategoria = CATEGORIAS.map((c) => {
      const rs = regs.filter((r) => r.Categoria === c.codigo && (r.Status === "FEITA" || r.Status === "NAO_REALIZADA"));
      return { ...c, total: rs.length, adesao: rs.length ? rs.filter((r) => r.Status === "FEITA").length / rs.length : null };
    }).filter((c) => c.total);
    // um ponto por plantão, do mais antigo para o mais recente (null = não encerrado)
    const serie = lista
      .slice()
      .reverse()
      .map((x) => ({ chave: x.plantao.chave, turno: x.plantao.turno, chaveData: x.plantao.chaveData, pct: x.situacao === "ENCERRADO" ? x.registro.PctAdesao : null }));
    return {
      plantoes: lista,
      esperados: lista.length,
      encerrados: enc.length,
      naoEncerrados: lista.filter((x) => x.situacao === "NAO_ENCERRADO").length,
      semRegistro: lista.filter((x) => x.situacao === "SEM_REGISTRO").length,
      adesaoMedia: media(enc),
      adesaoDiurno: media(enc.filter((x) => x.plantao.turno === "DIURNO")),
      adesaoNoturno: media(enc.filter((x) => x.plantao.turno === "NOTURNO")),
      noPrazoPct: feitas.length ? feitas.filter((r) => r.NoPrazo === "SIM").length / feitas.length : null,
      obrigatoriasNaoRealizadas: regs.filter((r) => r.Status === "NAO_REALIZADA" && r.Obrigatoria).length,
      ranking,
      porCategoria,
      serie,
    };
  }

  return {
    PARAM, TURNOS, CATEGORIAS, FREQUENCIAS, DIAS_SEMANA, VERIFICACOES, STATUS, SITUACOES, TAREFAS_PADRAO,
    chaveDia, deChave, plantaoPorChave, plantaoDe, plantaoAnterior, plantaoSeguinte,
    lerHorario, horarioNoTurno, validarTarefa, diasDaTarefa, vale, ultimaChance, chaveRegistro, previsto, prazo,
    situacao, itensDoPlantao, pendente, resumo, novoRegistro, encerrar, evidencias, marcarAutomaticas, textoSituacao, snapshot, indicadores,
  };
});
