/*
 * NIR · Checklist de Rotina — criação das listas do SharePoint
 * ------------------------------------------------------------------
 * O que faz:
 *   - cria (ou completa) as 3 listas do checklist: ChecklistTarefas,
 *     ChecklistRegistros e ChecklistPlantoes;
 *   - cria (ou completa) a lista PerfisUsuarios, a mesma do Command Center,
 *     com a coluna nova GestorChecklist;
 *   - cadastra as tarefas padrão da rotina do NIR (só as que ainda não existem:
 *     o que a coordenação já ajustou nunca é sobrescrito);
 *   - coloca você como perfil NIR e gestor do checklist.
 *
 * Como usar (detalhes em nir/checklist/docs/01-instalacao.md):
 *   1. Abra a página inicial do site do SharePoint do NIR no navegador
 *      (o mesmo site do Command Center, ex.: https://SEUTENANT.sharepoint.com/sites/NIR).
 *   2. Pressione F12 e abra a aba "Console".
 *   3. Cole este arquivo inteiro e pressione Enter.
 *   4. Acompanhe as mensagens [NIR Checklist]. Ao final aparece "Concluído".
 *
 * Pode rodar quantas vezes quiser: o que já existe é mantido e só o que
 * falta é criado. Nada é apagado. Não envia nada para fora do SharePoint.
 */
(async function provisionarChecklistNIR() {
  "use strict";

  // Tipos: Text | Note | Number | DateTime | Date | Boolean
  // Opções: idx (indexar), unico (valores únicos), padrao (Boolean: "1"/"0")
  const LISTAS = [
    {
      titulo: "ChecklistTarefas",
      descricao: "NIR · Checklist de Rotina: catálogo das tarefas de cada plantão (horário, tolerância, frequência, obrigatória).",
      versionamento: true,
      campos: [
        ["Codigo", "Text", { idx: true, unico: true }],
        ["Categoria", "Text", { idx: true }],
        ["Turno", "Text", { idx: true }],
        ["Horario", "Text"],
        ["ToleranciaMin", "Number"],
        ["Frequencia", "Text"],
        ["DiasSemana", "Text"],
        ["DiaMes", "Number"],
        ["Obrigatoria", "Boolean", { padrao: "1" }],
        ["VerificacaoAuto", "Text"],
        ["GuiaRelacionada", "Text"],
        ["Instrucoes", "Note"],
        ["Ordem", "Number"],
        ["Ativo", "Boolean", { padrao: "1" }],
        ["AtualizadoEm", "DateTime"],
        ["AtualizadoPorNome", "Text"],
      ],
    },
    {
      titulo: "ChecklistRegistros",
      descricao: "NIR · Checklist de Rotina: o que foi feito com cada tarefa em cada plantão (Title = plantão|tarefa, ou mês|tarefa nas mensais).",
      tituloIdx: true,
      tituloUnico: true,
      versionamento: true,
      campos: [
        ["ChavePlantao", "Text", { idx: true }],
        ["ChaveData", "Text", { idx: true }],
        ["Turno", "Text"],
        ["Competencia", "Text", { idx: true }],
        ["InicioPlantao", "DateTime", { idx: true }],
        ["TarefaCodigo", "Text", { idx: true }],
        ["TarefaTitulo", "Text"],
        ["Categoria", "Text"],
        ["Frequencia", "Text", { idx: true }],
        ["HorarioPrevisto", "Text"],
        ["Obrigatoria", "Boolean"],
        ["Status", "Text", { idx: true }],
        ["FeitaEm", "DateTime"],
        ["NoPrazo", "Text"],
        ["PorEmail", "Text"],
        ["PorNome", "Text"],
        ["Automatico", "Boolean"],
        ["Observacao", "Note"],
        ["RegistradoEm", "DateTime"],
      ],
    },
    {
      titulo: "ChecklistPlantoes",
      descricao: "NIR · Checklist de Rotina: um item por plantão (responsável, encerramento, adesão e cópia congelada do checklist).",
      tituloIdx: true,
      tituloUnico: true,
      versionamento: true,
      campos: [
        ["ChaveData", "Text", { idx: true }],
        ["Turno", "Text"],
        ["InicioPlantao", "DateTime", { idx: true }],
        ["Status", "Text", { idx: true }],
        ["ResponsavelEmail", "Text"],
        ["ResponsavelNome", "Text"],
        ["AssumidoEm", "DateTime"],
        ["EncerradoEm", "DateTime"],
        ["EncerradoPorEmail", "Text"],
        ["EncerradoPorNome", "Text"],
        ["Previstas", "Number"],
        ["Feitas", "Number"],
        ["FeitasNoPrazo", "Number"],
        ["NaoSeAplica", "Number"],
        ["NaoRealizadas", "Number"],
        ["PctAdesao", "Number"],
        ["PendenciasProximo", "Note"],
        ["Observacao", "Note"],
        ["Snapshot", "Note"],
      ],
    },
    {
      // mesma definição do Command Center (nir/sharepoint/provisionar-listas.js) + GestorChecklist
      titulo: "PerfisUsuarios",
      descricao: "NIR · Perfil de acesso de cada usuário no aplicativo (e-mail sempre em minúsculas).",
      campos: [
        ["Email", "Text", { idx: true, unico: true }],
        ["Perfil", "Text"],
        ["Especialidade", "Text"],
        ["SetorCodigo", "Text"],
        ["Ativo", "Boolean", { padrao: "1" }],
        ["GestorChecklist", "Boolean", { padrao: "0" }],
      ],
    },
  ];

  // Tarefas padrão da rotina do NIR. PADRÃO ASSUMIDO a partir dos POPs do
  // Command Center: a coordenação revisa e ajusta pela guia "Tarefas da rotina".
  // >>> TAREFAS (gerado)
  // Catálogo padrão (o mesmo de prototipo/checklist-logica.js). Não edite aqui:
  // altere TAREFAS_PADRAO e rode ferramentas/gerar-checklist.mjs.
  const TAREFAS = [
    {
      "Codigo": "D_PASSAGEM_RECEBER",
      "Turno": "DIURNO",
      "Horario": "07:00",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "PASSAGEM_RECEBIDA",
      "GuiaRelacionada": "Passagem de Plantão",
      "Title": "Receber a passagem do plantão noturno",
      "Instrucoes": "Ler a passagem registrada pelo plantão anterior, tirar as dúvidas na hora e clicar em Recebi o plantão (guia Passagem de Plantão).",
      "Ordem": 10
    },
    {
      "Codigo": "D_SISTEMAS",
      "Turno": "DIURNO",
      "Horario": "07:15",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "",
      "Title": "Conferir sistemas e canais do NIR",
      "Instrucoes": "Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams funcionando. Se algum estiver fora do ar, anotar aqui e acionar a TI pelo canal de sempre.",
      "Ordem": 20
    },
    {
      "Codigo": "D_PENDENCIAS",
      "Turno": "DIURNO",
      "Horario": "07:30",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "",
      "Title": "Revisar as pendências deixadas pelo plantão anterior",
      "Instrucoes": "Pendências do checklist anterior (aparecem no topo desta tela), solicitações de vaga em aberto e transferências em andamento. Assumir cada uma ou repassar ao responsável.",
      "Ordem": 30
    },
    {
      "Codigo": "D_MAPA_LEITOS",
      "Turno": "DIURNO",
      "Horario": "08:00",
      "ToleranciaMin": 60,
      "Categoria": "LEITOS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Principal",
      "Title": "Conferir o mapa de leitos com os setores",
      "Instrucoes": "Leitos livres, bloqueados e em higienização em cada setor, com a hotelaria e as enfermeiras dos setores. Cobrar a liberação dos leitos de quem já teve alta.",
      "Ordem": 40
    },
    {
      "Codigo": "D_CROSS_1",
      "Turno": "DIURNO",
      "Horario": "08:30",
      "ToleranciaMin": 60,
      "Categoria": "REGULACAO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsão de Recepção",
      "Title": "CROSS: verificar e responder as fichas pendentes (manhã)",
      "Instrucoes": "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção.",
      "Ordem": 50
    },
    {
      "Codigo": "D_ROTINA_MANHA",
      "Turno": "DIURNO",
      "Horario": "09:00",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "ROTINA_MANHA",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Rotina de atualização da manhã (09h)",
      "Instrucoes": "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar. São 14 setores, cerca de 1 minuto por setor.",
      "Ordem": 60
    },
    {
      "Codigo": "D_ALTAS_HOJE",
      "Turno": "DIURNO",
      "Horario": "09:30",
      "ToleranciaMin": 60,
      "Categoria": "ALTAS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsões de Alta",
      "Title": "Confirmar as altas previstas para hoje",
      "Instrucoes": "Guia Previsões de Alta, aba Hoje: confirmar com cada setor, cobrar a alta até as 12h e avisar a hotelaria para higienizar o leito logo após a saída.",
      "Ordem": 70
    },
    {
      "Codigo": "D_SAIDAS",
      "Turno": "DIURNO",
      "Horario": "10:00",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Confirmar as saídas a verificar e as altas presumidas",
      "Instrucoes": "Painel \"Saídas a verificar e altas presumidas\" da Rotina de Atualização: confirmar o desfecho de cada paciente (Alta confirmada, Óbito, Transf. externa ou Segue internado).",
      "Ordem": 80
    },
    {
      "Codigo": "D_RECEPCAO",
      "Turno": "DIURNO",
      "Horario": "10:30",
      "ToleranciaMin": 60,
      "Categoria": "REGULACAO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsão de Recepção",
      "Title": "Conferir as recepções CROSS previstas para hoje",
      "Instrucoes": "Guia Previsão de Recepção, abas Hoje e Atrasados: confirmar o horário de chegada com o serviço de origem e o leito previsto.",
      "Ordem": 90
    },
    {
      "Codigo": "D_VAGAS_1",
      "Turno": "DIURNO",
      "Horario": "11:00",
      "ToleranciaMin": 60,
      "Categoria": "LEITOS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Gestão de Vagas",
      "Title": "Ronda de vagas: solicitações abertas e SLA (manhã)",
      "Instrucoes": "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito.",
      "Ordem": 100
    },
    {
      "Codigo": "D_ROUND_PERMANENCIA",
      "Turno": "DIURNO",
      "Horario": "11:30",
      "ToleranciaMin": 120,
      "Categoria": "PERMANENCIA",
      "Obrigatoria": true,
      "Frequencia": "SEMANAL",
      "DiasSemana": "SEG;QUI",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Gestão da Permanência",
      "Title": "Round da Gestão da Permanência (15 dias ou mais)",
      "Instrucoes": "Revisar cada paciente com 15 dias ou mais: pendências por especialidade, tópicos do Kanban com prazo e previsão de alta. Nenhum paciente pode ficar sem previsão.",
      "Ordem": 110
    },
    {
      "Codigo": "D_CATE_AMANHA",
      "Turno": "DIURNO",
      "Horario": "13:00",
      "ToleranciaMin": 60,
      "Categoria": "CATETERISMO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Cateterismos",
      "Title": "Agenda de cateterismos de amanhã",
      "Instrucoes": "Guia Cateterismos, próximo dia: confirmar a agenda com a hemodinâmica e prever os leitos pós-exame (UCO/UTI ou enfermaria). Solicitar vaga quando precisar.",
      "Ordem": 120
    },
    {
      "Codigo": "D_PREV_VENCIDAS",
      "Turno": "DIURNO",
      "Horario": "14:00",
      "ToleranciaMin": 60,
      "Categoria": "ALTAS",
      "Obrigatoria": false,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsões de Alta",
      "Title": "Cobrar previsões de alta vencidas e pacientes sem previsão",
      "Instrucoes": "Guia Previsões de Alta, abas Vencidas e Sem previsão: pedir ao médico assistente ou ao setor a nova data.",
      "Ordem": 130
    },
    {
      "Codigo": "D_CROSS_2",
      "Turno": "DIURNO",
      "Horario": "14:30",
      "ToleranciaMin": 60,
      "Categoria": "REGULACAO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsão de Recepção",
      "Title": "CROSS: verificar e responder as fichas pendentes (tarde)",
      "Instrucoes": "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção.",
      "Ordem": 140
    },
    {
      "Codigo": "D_AMBULANCIAS",
      "Turno": "DIURNO",
      "Horario": "15:00",
      "ToleranciaMin": 90,
      "Categoria": "TRANSPORTE",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Ambulâncias",
      "Title": "Ambulâncias de amanhã: confirmar e completar o checklist",
      "Instrucoes": "Guia Ambulâncias, aba 24 a 48 h: confirmar empresa e horário e completar os 9 itens do checklist de cada transporte. O fluxo F4 avisa às 16:30 o que ficou incompleto.",
      "Ordem": 150
    },
    {
      "Codigo": "D_VAGAS_2",
      "Turno": "DIURNO",
      "Horario": "16:00",
      "ToleranciaMin": 60,
      "Categoria": "LEITOS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Gestão de Vagas",
      "Title": "Ronda de vagas: solicitações abertas e SLA (tarde)",
      "Instrucoes": "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito.",
      "Ordem": 160
    },
    {
      "Codigo": "D_ALTAS_AMANHA",
      "Turno": "DIURNO",
      "Horario": "16:30",
      "ToleranciaMin": 60,
      "Categoria": "ALTAS",
      "Obrigatoria": false,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsões de Alta",
      "Title": "Altas previstas para amanhã: avisar setores e Serviço Social",
      "Instrucoes": "Aba Amanhã: confirmar a alta D-1 com os setores e pedir o que falta (transporte, cuidador, receitas, relatório).",
      "Ordem": 170
    },
    {
      "Codigo": "D_ROTINA_TARDE",
      "Turno": "DIURNO",
      "Horario": "17:00",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "ROTINA_TARDE",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Rotina de atualização da tarde (17h)",
      "Instrucoes": "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar.",
      "Ordem": 180
    },
    {
      "Codigo": "D_CATE_DIA",
      "Turno": "DIURNO",
      "Horario": "18:00",
      "ToleranciaMin": 30,
      "Categoria": "CATETERISMO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Cateterismos",
      "Title": "Fechar a agenda de cateterismos do dia",
      "Instrucoes": "Registrar cada exame de hoje como realizado (com o destino após o exame), remarcado, suspenso ou cancelado.",
      "Ordem": 190
    },
    {
      "Codigo": "D_PASSAGEM_REGISTRAR",
      "Turno": "DIURNO",
      "Horario": "18:30",
      "ToleranciaMin": 30,
      "Categoria": "FIM",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "PASSAGEM_REGISTRADA",
      "GuiaRelacionada": "Passagem de Plantão",
      "Title": "Registrar a passagem de plantão",
      "Instrucoes": "Guia Passagem de Plantão: Atualizar, revisar as 4 seções, escrever as observações e clicar em Registrar passagem. Depois, encerrar este checklist.",
      "Ordem": 200
    },
    {
      "Codigo": "D_METAS_MES",
      "Turno": "DIURNO",
      "Horario": "",
      "ToleranciaMin": 0,
      "Categoria": "GESTAO",
      "Obrigatoria": true,
      "Frequencia": "MENSAL",
      "DiasSemana": "",
      "DiaMes": 5,
      "VerificacaoAuto": "METAS_MES",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Importar a planilha de metas do mês",
      "Instrucoes": "Até o dia 5: Rotina de Atualização, seção b. Anexar a planilha, colar no modelo (Indicador, Competência, Meta, Realizado), pré-visualizar e gravar.",
      "Ordem": 210
    },
    {
      "Codigo": "A_CROSS_LEITOS",
      "Turno": "AMBOS",
      "Horario": "",
      "ToleranciaMin": 0,
      "Categoria": "REGULACAO",
      "Obrigatoria": false,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "",
      "Title": "Atualizar a disponibilidade de leitos no CROSS",
      "Instrucoes": "Ao menos uma vez por plantão e sempre que houver mudança relevante, conforme a regra da regulação estadual.",
      "Ordem": 220
    },
    {
      "Codigo": "N_PASSAGEM_RECEBER",
      "Turno": "NOTURNO",
      "Horario": "19:00",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "PASSAGEM_RECEBIDA",
      "GuiaRelacionada": "Passagem de Plantão",
      "Title": "Receber a passagem do plantão diurno",
      "Instrucoes": "Ler a passagem registrada pelo plantão anterior, tirar as dúvidas na hora e clicar em Recebi o plantão (guia Passagem de Plantão).",
      "Ordem": 230
    },
    {
      "Codigo": "N_SISTEMAS",
      "Turno": "NOTURNO",
      "Horario": "19:15",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "",
      "Title": "Conferir sistemas e canais do NIR",
      "Instrucoes": "Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams funcionando. Se algum estiver fora do ar, anotar aqui e acionar a TI pelo canal de sempre.",
      "Ordem": 240
    },
    {
      "Codigo": "N_PENDENCIAS",
      "Turno": "NOTURNO",
      "Horario": "19:30",
      "ToleranciaMin": 30,
      "Categoria": "INICIO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "",
      "Title": "Revisar as pendências deixadas pelo plantão anterior",
      "Instrucoes": "Pendências do checklist anterior (aparecem no topo desta tela), solicitações de vaga em aberto e transferências em andamento. Assumir cada uma ou repassar ao responsável.",
      "Ordem": 250
    },
    {
      "Codigo": "N_CROSS_1",
      "Turno": "NOTURNO",
      "Horario": "20:30",
      "ToleranciaMin": 60,
      "Categoria": "REGULACAO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsão de Recepção",
      "Title": "CROSS: verificar e responder as fichas pendentes (noite)",
      "Instrucoes": "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção.",
      "Ordem": 260
    },
    {
      "Codigo": "N_VAGAS_1",
      "Turno": "NOTURNO",
      "Horario": "22:00",
      "ToleranciaMin": 60,
      "Categoria": "LEITOS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Gestão de Vagas",
      "Title": "Ronda de vagas: solicitações abertas e SLA (noite)",
      "Instrucoes": "Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito.",
      "Ordem": 270
    },
    {
      "Codigo": "N_ROTINA_NOITE",
      "Turno": "NOTURNO",
      "Horario": "23:00",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "ROTINA_NOITE",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Rotina de atualização da noite (23h)",
      "Instrucoes": "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar.",
      "Ordem": 280
    },
    {
      "Codigo": "N_SAIDAS",
      "Turno": "NOTURNO",
      "Horario": "23:45",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Confirmar as saídas a verificar e as altas presumidas",
      "Instrucoes": "Painel \"Saídas a verificar e altas presumidas\" da Rotina de Atualização: confirmar o desfecho de cada paciente (Alta confirmada, Óbito, Transf. externa ou Segue internado).",
      "Ordem": 290
    },
    {
      "Codigo": "N_CROSS_2",
      "Turno": "NOTURNO",
      "Horario": "01:00",
      "ToleranciaMin": 60,
      "Categoria": "REGULACAO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsão de Recepção",
      "Title": "CROSS: verificar e responder as fichas pendentes (madrugada)",
      "Instrucoes": "Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção.",
      "Ordem": 300
    },
    {
      "Codigo": "N_VAGAS_2",
      "Turno": "NOTURNO",
      "Horario": "03:00",
      "ToleranciaMin": 60,
      "Categoria": "LEITOS",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Gestão de Vagas",
      "Title": "Ronda de vagas da madrugada",
      "Instrucoes": "Gestão de Vagas: nenhuma solicitação sem análise e leitos liberados à noite já oferecidos ao PS e à Emergência.",
      "Ordem": 310
    },
    {
      "Codigo": "N_ROTINA_MADRUGADA",
      "Turno": "NOTURNO",
      "Horario": "05:00",
      "ToleranciaMin": 60,
      "Categoria": "CENSO",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "ROTINA_MADRUGADA",
      "GuiaRelacionada": "Rotina de Atualização",
      "Title": "Rotina de atualização da madrugada (05h)",
      "Instrucoes": "Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar.",
      "Ordem": 320
    },
    {
      "Codigo": "N_ALTAS_HOJE",
      "Turno": "NOTURNO",
      "Horario": "06:00",
      "ToleranciaMin": 30,
      "Categoria": "ALTAS",
      "Obrigatoria": false,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Previsões de Alta",
      "Title": "Preparar a lista de altas previstas para hoje",
      "Instrucoes": "Previsões de Alta, aba Hoje: deixar a lista conferida para o plantão diurno cobrar as altas até as 12h. Anotar na passagem os leitos que devem liberar cedo.",
      "Ordem": 330
    },
    {
      "Codigo": "N_TRANSPORTES_HOJE",
      "Turno": "NOTURNO",
      "Horario": "06:15",
      "ToleranciaMin": 30,
      "Categoria": "TRANSPORTE",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "",
      "GuiaRelacionada": "Ambulâncias",
      "Title": "Transportes de hoje: conferir checklist e horários",
      "Instrucoes": "Guia Ambulâncias, Próximas 24 h: transportes da manhã com o checklist completo e a ambulância confirmada.",
      "Ordem": 340
    },
    {
      "Codigo": "N_PASSAGEM_REGISTRAR",
      "Turno": "NOTURNO",
      "Horario": "06:30",
      "ToleranciaMin": 30,
      "Categoria": "FIM",
      "Obrigatoria": true,
      "Frequencia": "PLANTAO",
      "DiasSemana": "",
      "DiaMes": 0,
      "VerificacaoAuto": "PASSAGEM_REGISTRADA",
      "GuiaRelacionada": "Passagem de Plantão",
      "Title": "Registrar a passagem de plantão",
      "Instrucoes": "Guia Passagem de Plantão: Atualizar, revisar as 4 seções, escrever as observações e clicar em Registrar passagem. Depois, encerrar este checklist.",
      "Ordem": 350
    }
  ];
  // <<< TAREFAS (gerado)

  // ---------------------------------------------------------------------
  // Infraestrutura (a mesma do script do Command Center)
  // ---------------------------------------------------------------------
  const SITE = (function () {
    if (window._spPageContextInfo && window._spPageContextInfo.webAbsoluteUrl) {
      return window._spPageContextInfo.webAbsoluteUrl;
    }
    const m = location.pathname.match(/^\/(sites|teams)\/[^/]+/i);
    return location.origin + (m ? m[0] : "");
  })();

  const log = (...a) => console.log("%c[NIR Checklist]", "color:#0B4F8A;font-weight:bold", ...a);
  const aviso = (...a) => console.warn("[NIR Checklist]", ...a);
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

  const merge = (caminho, corpo) => sp("POST", caminho, corpo, { "X-HTTP-Method": "MERGE", "IF-MATCH": "*" });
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
    if (atual && !atual.Indexed) await merge(caminho, { __metadata: { type: "SP.Field" }, Indexed: true });
    if (unico && atual && !atual.EnforceUniqueValues) await merge(caminho, { __metadata: { type: "SP.Field" }, EnforceUniqueValues: true });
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
  }

  async function tipoItem(titulo) {
    const l = await sp("GET", lista(titulo) + "?$select=ListItemEntityTypeFullName");
    return l.ListItemEntityTypeFullName;
  }

  async function cadastrarTarefas() {
    const existentes = await sp("GET", lista("ChecklistTarefas") + "/items?$select=Codigo&$top=2000");
    const codigos = new Set(((existentes && existentes.value) || []).map((i) => i.Codigo));
    const tipo = await tipoItem("ChecklistTarefas");
    let criadas = 0;
    for (const t of TAREFAS) {
      if (codigos.has(t.Codigo)) continue;
      await sp("POST", lista("ChecklistTarefas") + "/items", Object.assign({ __metadata: { type: tipo } }, t, { Ativo: true, AtualizadoEm: new Date().toISOString(), AtualizadoPorNome: "Cadastro inicial (script)" }));
      criadas += 1;
    }
    log("Tarefas: " + criadas + " cadastrada(s), " + (TAREFAS.length - criadas) + " já existiam (mantidas como estão).");
  }

  async function cadastrarMeuPerfil() {
    const eu = await sp("GET", "/_api/web/currentuser?$select=Email,Title");
    const email = String((eu && eu.Email) || "").toLowerCase();
    if (!email) {
      aviso("Não consegui ler o seu e-mail. Cadastre-se na lista PerfisUsuarios (Perfil = NIR, GestorChecklist = Sim).");
      return;
    }
    const ja = await sp("GET", lista("PerfisUsuarios") + "/items?$select=Id,GestorChecklist&$filter=Email eq '" + esc(email) + "'");
    const tipo = await tipoItem("PerfisUsuarios");
    if (ja && ja.value && ja.value.length) {
      const item = ja.value[0];
      if (!item.GestorChecklist) {
        await merge(lista("PerfisUsuarios") + "/items(" + item.Id + ")", { __metadata: { type: tipo }, GestorChecklist: true });
        log("Seu perfil já existia; agora você também é gestor do checklist:", email);
      } else {
        log("Seu perfil já existe e já é gestor do checklist:", email);
      }
      return;
    }
    await sp("POST", lista("PerfisUsuarios") + "/items", {
      __metadata: { type: tipo },
      Title: eu.Title || email,
      Email: email,
      Perfil: "NIR",
      Especialidade: "",
      SetorCodigo: "",
      Ativo: true,
      GestorChecklist: true,
    });
    log("Você foi cadastrado(a) como perfil NIR e gestor do checklist:", email);
  }

  async function conferirFusoHorario() {
    try {
      const tz = await sp("GET", "/_api/web/RegionalSettings/TimeZone?$select=Description");
      const d = (tz && tz.Description) || "";
      if (!/bras[ií]lia/i.test(d)) {
        aviso(
          "O fuso horário do site está como \"" + d + "\". Ajuste para (UTC-03:00) Brasília em " +
            "Configurações do site > Configurações regionais."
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
    for (const def of LISTAS) {
      await garantirLista(def);
      await renovarDigest(); // o token expira; renovar entre listas evita erro 403
    }
    await cadastrarTarefas();
    await cadastrarMeuPerfil();
    await conferirFusoHorario();
    log("Concluído. Próximo passo: montar o app (docs/01-instalacao.md, passo 3).");
    log("Endereço do site para o Power Apps:", SITE);
  } catch (e) {
    console.error("[NIR Checklist] Erro:", e);
    console.error("[NIR Checklist] Nada foi apagado. Corrija o problema indicado acima e rode o script de novo — ele continua de onde parou.");
  }
})();
