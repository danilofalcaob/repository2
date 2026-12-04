// Guia: Radiointervenção (sufixo RD)
// Pedidos chegam do Microsoft Forms (fluxo F5), da planilha do Forms (colagem) ou do
// próprio app; a Gerência Médica aceita (com data), recusa ou pede informação.
import * as B from "./base.mjs";
const { lbl, titulo, botao, botaoSec, retangulo, dropdown, entrada, galeria, html, c, T, pos, SIGLA, CARD, alternador, datepicker, rotulo, telaManual, janela, DATA_HORA } = B;

const CARREGA = `
ClearCollect(colRadio, Filter(Radiointervencoes, Status = "SOLICITADA" || Status = "PENDENTE_INFO" || Status = "ACEITA"));
ClearCollect(colRadioHist, Filter(Radiointervencoes, DecididoEm >= DateAdd(Today(), -30, TimeUnit.Days)))`;

const ATUALIZA = `
Refresh(Radiointervencoes);
Refresh(Internacoes);
ClearCollect(colInternados, Filter(Internacoes, Status = "INTERNADO"));
${CARREGA.trim()};
Set(varUltimaAtualizacao, Now())`;

const HORAS = (campo = "SolicitadoEm") => `DateDiff(ThisItem.${campo}, varRelogio, TimeUnit.Hours)`;

const HTML_KPIS = `
With(
    {
        aval: Filter(colRadio, Status = "SOLICITADA"),
        pend: Filter(colRadio, Status = "PENDENTE_INFO"),
        ag: Filter(colRadio, Status = "ACEITA"),
        dec: Filter(colRadioHist, Status <> "SOLICITADA" && Status <> "PENDENTE_INFO" && !IsBlank(DecididoEm))
    },
    With(
        {
            fora: CountRows(Filter(aval, DateDiff(SolicitadoEm, varUltimaAtualizacao, TimeUnit.Hours) > gPrazoAvaliacaoRadioH)),
            maisAntiga: Max(aval, DateDiff(SolicitadoEm, varUltimaAtualizacao, TimeUnit.Hours)),
            hoje: CountRows(Filter(ag, !IsBlank(DataAgendada) && DateDiff(Today(), DataAgendada, TimeUnit.Days) = 0)),
            semana: CountRows(Filter(ag, !IsBlank(DataAgendada) && DataAgendada >= Today() && DataAgendada < DateAdd(Today(), 7, TimeUnit.Days))),
            recus: CountRows(Filter(dec, Status = "RECUSADA")),
            tempoDec: IfError(Round(Average(dec, DateDiff(SolicitadoEm, DecididoEm, TimeUnit.Hours)), 0), Blank())
        },
        "<div style='display:flex;flex-wrap:wrap;gap:12px;font-family:Segoe UI,Arial,sans-serif'>" &
        ${CARD("Aguardando avaliação", "CountRows(aval)", `If(fora > 0, hexVermelho, CountRows(aval) > 0, hexAmarelo, hexVerde)`, `If(CountRows(aval) = 0, "nenhum pedido", "mais antigo há " & maisAntiga & " h · " & fora & " fora do prazo de " & gPrazoAvaliacaoRadioH & " h")`)} &
        ${CARD("Pendentes de informação", "CountRows(pend)", "hexTexto", `"aguardando o solicitante"`)} &
        ${CARD("Agendadas", "CountRows(ag)", "hexPrimaria", `"hoje: " & hoje & " · próximos 7 dias: " & semana`)} &
        ${CARD("Tempo até a decisão (30 d)", `If(IsBlank(tempoDec), "–", tempoDec & " h")`, "hexTexto", `CountRows(dec) & " pedidos decididos"`)} &
        ${CARD("Recusadas (30 d)", `If(CountRows(dec) = 0, "–", Text(recus / CountRows(dec) * 100, "0") & "%")`, "hexTexto", `recus & " de " & CountRows(dec) & " decisões"`)} &
        "</div>"
    )
)`;

const ITENS = `
Sort(
    Filter(
        If(varAbaRadio = "ENCERRADAS", colRadioHist, colRadio),
        Switch(
            varAbaRadio,
            "AVALIACAO", Status = "SOLICITADA",
            "PENDENTE", Status = "PENDENTE_INFO",
            "AGENDADAS", Status = "ACEITA",
            "ENCERRADAS", Status = "RECUSADA" || Status = "REALIZADA" || Status = "CANCELADA",
            true
        )
    ),
    If(varAbaRadio = "AGENDADAS", DataAgendada, SolicitadoEm),
    If(varAbaRadio = "ENCERRADAS", SortOrder.Descending, SortOrder.Ascending)
)`;

// registra a ação no item e no histórico em texto
const ACAO = (campos, rotuloAcao, msg) => `
With(
    {id: ThisItem.ID, reg: ThisItem},
    Patch(
        Radiointervencoes,
        LookUp(Radiointervencoes, ID = id),
        {
            ${campos},
            Historico: Coalesce(reg.Historico, "") & Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · " & ${rotuloAcao} & Char(10),
            AtualizadoPorNome: gUsuarioNome
        }
    );
    ${CARREGA.trim()};
    Notify(reg.Title & ": ${msg}.", NotificationType.Success)
)`;

const ACEITAR = `
With(
    {quando: ${DATA_HORA("dpAgendaRD", "txtHoraRD").trim()}},
    If(
        IsBlank(dpAgendaRD.SelectedDate),
        Notify("Escolha a data do procedimento para aceitar.", NotificationType.Warning),
        ${ACAO(
          `Status: "ACEITA", DataAgendada: quando, DecididoEm: Now(), DecididoPor: gUsuarioNome, MotivoDecisao: txtMotivoRD.Text`,
          `"aceito para " & Text(quando, "dd/mm/yyyy hh:mm") & If(IsBlank(txtMotivoRD.Text), "", " (" & txtMotivoRD.Text & ")")`,
          "pedido aceito e agendado"
        ).trim()}
    )
)`;

const RECUSAR = `
If(
    IsBlank(Trim(txtMotivoRD.Text)),
    Notify("Escreva o motivo da recusa.", NotificationType.Warning),
    ${ACAO(
      `Status: "RECUSADA", DecididoEm: Now(), DecididoPor: gUsuarioNome, MotivoDecisao: txtMotivoRD.Text`,
      `"recusado: " & txtMotivoRD.Text`,
      "pedido recusado"
    ).trim()}
)`;

const PENDENTE = `
If(
    IsBlank(Trim(txtMotivoRD.Text)),
    Notify("Escreva qual informação falta.", NotificationType.Warning),
    ${ACAO(
      `Status: "PENDENTE_INFO", MotivoDecisao: txtMotivoRD.Text`,
      `"pediu informação: " & txtMotivoRD.Text`,
      "pedido aguardando informação do solicitante"
    ).trim()}
)`;

const REMARCAR = `
With(
    {quando: DateAdd(dpRemarcarRD.SelectedDate, Hour(ThisItem.DataAgendada) * 60 + Minute(ThisItem.DataAgendada), TimeUnit.Minutes), antes: ThisItem.DataAgendada},
    If(
        IsBlank(dpRemarcarRD.SelectedDate),
        Notify("Escolha a nova data.", NotificationType.Warning),
        ${ACAO(`DataAgendada: quando`, `"remarcado de " & Text(antes, "dd/mm hh:mm") & " para " & Text(quando, "dd/mm hh:mm")`, "procedimento remarcado").trim()}
    )
)`;

const SALVAR = `
If(
    IsBlank(Trim(txtPacRD.Text)) && IsBlank(LookUp(colInternados, Title = Trim(txtAtendRD.Text), Title)),
    Notify("Informe o paciente (nome ou nº de atendimento de um internado).", NotificationType.Warning),
    IsBlank(Trim(txtProcRD.Text)),
    Notify("Informe o procedimento solicitado.", NotificationType.Warning),
    With(
        {i: LookUp(colInternados, Title = Trim(txtAtendRD.Text))},
        Patch(
            Radiointervencoes,
            Defaults(Radiointervencoes),
            {
                Title: Coalesce(Trim(txtPacRD.Text), i.Paciente),
                Origem: "MANUAL",
                NrAtendimento: Trim(txtAtendRD.Text),
                Idade: txtIdadeRD.Text,
                Localizacao: Coalesce(txtLocalRD.Text, If(IsBlank(i.Title), "", ${SIGLA("i.SetorCodigo")} & " leito " & i.Leito)),
                Procedimento: Trim(txtProcRD.Text),
                Prioridade: Coalesce(drpPrioridadeRD.Selected.Codigo, "ELETIVA"),
                Indicacao: txtIndicRD.Text,
                InfoClinicas: txtInfoRD.Text,
                MedicoSolicitante: txtMedicoRD.Text,
                CRM: txtCrmRD.Text,
                SolicitanteEmail: Lower(Trim(txtEmailRD.Text)),
                SolicitadoEm: Now(),
                Status: "SOLICITADA",
                Historico: Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · pedido incluído no app" & Char(10),
                AtualizadoPorNome: gUsuarioNome
            }
        )
    );
    ${CARREGA.trim()};
    Set(varFormRadio, false);
    Notify("Pedido de radiointervenção incluído.", NotificationType.Success)
)`;

// importação da planilha do Forms (colar do Excel)
const IDX = (v) => `Trim(IfError(Index(cel, ${v}).Value, ""))`;
const PREVIA_IMPORT = `
Set(varImpRadioOk, false);
Set(varImpRadioFeita, true);
ClearCollect(colRadioTodos, Filter(Radiointervencoes, SolicitadoEm >= DateAdd(Today(), -400, TimeUnit.Days)));
Set(varTxtRadio, Substitute(txtColarRD.Text, Char(13), ""));
ClearCollect(colLinRTmp, Split(varTxtRadio, Char(10)));
ClearCollect(colLinR, ForAll(Sequence(CountRows(colLinRTmp)) As n, {N: n.Value, Texto: Index(colLinRTmp, n.Value).Value}));
ClearCollect(colSinPacR, Filter(tblMapaRadio, Campo = "Paciente"));
Set(varCabR, First(Filter(colLinR, CountRows(Filter(Split(Lower(Texto), Char(9)), Trim(Value) in colSinPacR.Sinonimo)) > 0)).N);
If(
    IsBlank(varCabR),
    Notify("Não encontrei o cabeçalho da planilha (coluna do paciente).", NotificationType.Error),
    ClearCollect(colCabRTmp, Split(LookUp(colLinR, N = varCabR, Texto), Char(9)));
    ClearCollect(colCabR, ForAll(Sequence(CountRows(colCabRTmp)) As i, {I: i.Value, Nome: Lower(Trim(Index(colCabRTmp, i.Value).Value))}));
    ClearCollect(colMapaR, ForAll(Distinct(tblMapaRadio, Campo) As m, {Campo: m.Value, I: LookUp(colCabR, Nome in Filter(tblMapaRadio, Campo = m.Value).Sinonimo, I)}));
${["FormsId", "SolicitadoEm", "Email", "Medico", "CRM", "Paciente", "Atendimento", "Prontuario", "Idade", "Localizacao", "Procedimento", "Indicacao", "Prioridade", "InfoClinicas"]
  .map((f) => `    Set(vr${f}, LookUp(colMapaR, Campo = "${f}", I));`)
  .join("\n")}
    ClearCollect(
        colRadioPrev,
        ForAll(
            Filter(colLinR, N > varCabR && !IsBlank(Trim(Texto))) As l,
            With(
                {cel: Split(l.Texto, Char(9))},
                With(
                    {
                        fid: ${IDX("vrFormsId")},
                        pac: ${IDX("vrPaciente")},
                        quando: IfError(DateTimeValue(${IDX("vrSolicitadoEm")}, "pt-BR"), Blank()),
                        prio: Lower(${IDX("vrPrioridade")})
                    },
                    {
                        Linha: l.N,
                        FormsId: fid,
                        Paciente: pac,
                        SolicitadoEm: quando,
                        Medico: ${IDX("vrMedico")},
                        Email: Lower(${IDX("vrEmail")}),
                        CRM: ${IDX("vrCRM")},
                        Atendimento: Substitute(${IDX("vrAtendimento")}, ".", ""),
                        Prontuario: ${IDX("vrProntuario")},
                        Idade: ${IDX("vrIdade")},
                        Localizacao: ${IDX("vrLocalizacao")},
                        Procedimento: ${IDX("vrProcedimento")},
                        Indicacao: ${IDX("vrIndicacao")},
                        InfoClinicas: ${IDX("vrInfoClinicas")},
                        Prioridade: If(("urg" in prio) || ("emerg" in prio), "URGENTE", "ELETIVA"),
                        Problema: If(
                            IsBlank(pac), "sem paciente",
                            IsBlank(quando), "data da solicitação inválida",
                            !IsBlank(fid) && !IsBlank(LookUp(colRadioTodos, FormsId = fid, ID)), "já importado (mesmo ID do Forms)",
                            IsBlank(fid) && !IsBlank(LookUp(colRadioTodos, Lower(Title) = Lower(pac) && Text(SolicitadoEm, "yyyy-mm-dd hh:mm") = Text(quando, "yyyy-mm-dd hh:mm"), ID)), "já importado",
                            ""
                        )
                    }
                )
            )
        )
    );
    Set(varImpRadioOk, CountRows(Filter(colRadioPrev, IsBlank(Problema))) > 0)
)`;

const CONFIRMA_IMPORT = `
Collect(
    Radiointervencoes,
    ForAll(
        Filter(colRadioPrev, IsBlank(Problema)) As r,
        {
            Title: r.Paciente,
            FormsId: r.FormsId,
            Origem: "PLANILHA",
            NrAtendimento: r.Atendimento,
            Prontuario: r.Prontuario,
            Idade: r.Idade,
            Localizacao: r.Localizacao,
            Procedimento: r.Procedimento,
            Prioridade: r.Prioridade,
            Indicacao: r.Indicacao,
            InfoClinicas: r.InfoClinicas,
            MedicoSolicitante: r.Medico,
            CRM: r.CRM,
            SolicitanteEmail: r.Email,
            SolicitadoEm: r.SolicitadoEm,
            Status: "SOLICITADA",
            Historico: Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · importado da planilha do Forms" & Char(10),
            AtualizadoPorNome: gUsuarioNome
        }
    )
);
Patch(
    Importacoes,
    Defaults(Importacoes),
    {
        Title: varChaveData & "|RADIO|" & Text(Now(), "hhmmss"),
        ChaveData: varChaveData,
        DataRef: varDataRef,
        Janela: varJanela,
        JanelaChave: varJanelaChave,
        TipoGuia: "RADIO",
        SetorCodigo: "",
        Linhas: CountRows(Filter(colRadioPrev, IsBlank(Problema))),
        Status: "PROCESSADO",
        EnviadoPorEmail: gUsuarioEmail,
        EnviadoPorNome: gUsuarioNome,
        ImportadoEm: Now(),
        Observacao: "Pedidos de radiointervenção importados da planilha do Forms"
    }
);
Notify(CountRows(Filter(colRadioPrev, IsBlank(Problema))) & " pedido(s) incluídos.", NotificationType.Success);
${CARREGA.trim()};
Reset(txtColarRD);
Clear(colRadioPrev);
Set(varImpRadioOk, false);
Set(varImpRadioFeita, false);
Set(varImportRadio, false)`;

const ABAS = [
  ["AVALIACAO", "Aguardando avaliação"],
  ["PENDENTE", "Pendente de informação"],
  ["AGENDADAS", "Agendadas"],
  ["ENCERRADAS", "Encerradas (30 d)"],
  ["TODAS", "Todas em aberto"],
];

const EM_DECISAO = `(ThisItem.Status = "SOLICITADA" || ThisItem.Status = "PENDENTE_INFO")`;

export function telaRadio() {
  const topo = 172;
  const card = [
    retangulo("recCardRD", 0, 3, "Parent.TemplateWidth", "Parent.TemplateHeight - 6"),
    c("recFaixaRD", T.rect, {
      ...pos(0, 3, 6, "Parent.TemplateHeight - 6"),
      Fill: `If(
          ThisItem.Status = "ACEITA", corPrimaria,
          ${EM_DECISAO} && ${HORAS()} > gPrazoAvaliacaoRadioH, corVermelho,
          ThisItem.Prioridade = "URGENTE" && ${EM_DECISAO}, corVermelho,
          ${EM_DECISAO}, corAmarelo,
          ThisItem.Status = "REALIZADA", corVerde,
          corCinza
      )`,
    }),
    lbl(
      "lblPacRD",
      `ThisItem.Title & If(IsBlank(ThisItem.Idade), "", ", " & ThisItem.Idade) & If(IsBlank(ThisItem.NrAtendimento), "", "  ·  atend. " & ThisItem.NrAtendimento)`,
      16,
      6,
      "Parent.TemplateWidth - 320",
      24,
      { FontWeight: "FontWeight.Semibold" }
    ),
    lbl(
      "lblProcRD",
      `ThisItem.Procedimento & "  ·  " & LookUp(tblPrioridadesRadio, Codigo = ThisItem.Prioridade, Value)`,
      16,
      30,
      "Parent.TemplateWidth - 320",
      22,
      { Size: 10, FontWeight: "FontWeight.Semibold", Color: `If(ThisItem.Prioridade = "URGENTE", corVermelho, corPrimaria)` }
    ),
    lbl(
      "lblLocalRD",
      `With(
          {i: LookUp(colInternados, Title = ThisItem.NrAtendimento)},
          If(!IsBlank(i.Title), "Internado em " & ${SIGLA("i.SetorCodigo")} & " leito " & i.Leito, Coalesce(ThisItem.Localizacao, "Localização não informada"))
      ) & "  ·  solicitado por " & ThisItem.MedicoSolicitante & If(IsBlank(ThisItem.CRM), "", " (CRM " & ThisItem.CRM & ")") & " em " & Text(ThisItem.SolicitadoEm, "dd/mm hh:mm") & " · via " & Switch(ThisItem.Origem, "FORMS", "Forms", "PLANILHA", "planilha", "app")`,
      16,
      52,
      "Parent.TemplateWidth - 320",
      20,
      { Size: 9, Color: "corTextoSuave" }
    ),
    lbl("lblIndicRD", `"Indicação: " & ThisItem.Indicacao`, 16, 72, "Parent.TemplateWidth - 320", 36, { Size: 9 }),
    lbl(
      "lblStatusRD",
      `LookUp(tblStatusRadio, Codigo = ThisItem.Status, Value) &
      If(
          ThisItem.Status = "ACEITA", Char(10) & Text(ThisItem.DataAgendada, "ddd dd/mm hh:mm"),
          ${EM_DECISAO}, Char(10) & "há " & ${HORAS()} & " h" & If(${HORAS()} > gPrazoAvaliacaoRadioH, " · fora do prazo", ""),
          !IsBlank(ThisItem.DecididoEm), Char(10) & Text(ThisItem.DecididoEm, "dd/mm hh:mm"),
          ""
      )`,
      "Parent.TemplateWidth - 300",
      6,
      288,
      44,
      {
        Align: "Align.Right",
        Size: 10,
        FontWeight: "FontWeight.Semibold",
        Color: `If(${EM_DECISAO} && ${HORAS()} > gPrazoAvaliacaoRadioH, corVermelho, ThisItem.Status = "ACEITA", corPrimaria, corTexto)`,
      }
    ),
    lbl("lblMotivoRD", `If(IsBlank(ThisItem.MotivoDecisao), "", "Obs. da decisão: " & ThisItem.MotivoDecisao)`, "Parent.TemplateWidth - 300", 52, 288, 54, {
      Size: 9,
      Align: "Align.Right",
      Color: "corTextoSuave",
    }),
    // decisão da Gerência Médica
    datepicker("dpAgendaRD", "Coalesce(ThisItem.DataAgendada, DateAdd(Today(), 1, TimeUnit.Days))", 16, 116, 140, {
      Visible: `gPodeValidarRadio && ${EM_DECISAO}`,
    }),
    entrada("txtHoraRD", 160, 116, 64, 34, { Default: '"08:00"', Size: 9, Visible: `gPodeValidarRadio && ${EM_DECISAO}` }),
    botao("btnAceitarRD", '"Aceitar e agendar"', ACEITAR, 230, 116, 140, 34, {
      Size: 9,
      Fill: "corVerde",
      HoverFill: "corVerde",
      Visible: `gPodeValidarRadio && ${EM_DECISAO}`,
    }),
    entrada("txtMotivoRD", 378, 116, "Parent.TemplateWidth - 704", 34, {
      HintText: '"Observação / motivo / informação que falta"',
      Size: 9,
      Visible: `gPodeValidarRadio && ${EM_DECISAO}`,
    }),
    botaoSec("btnPendenteRD", '"Pedir informação"', PENDENTE, "Parent.TemplateWidth - 318", 116, 124, 34, {
      Size: 9,
      Visible: `gPodeValidarRadio && ThisItem.Status = "SOLICITADA"`,
    }),
    botaoSec("btnRecusarRD", '"Recusar"', RECUSAR, "Parent.TemplateWidth - 188", 116, 84, 34, {
      Size: 9,
      Color: "corVermelho",
      BorderColor: "corVermelho",
      HoverColor: "corVermelho",
      Visible: `gPodeValidarRadio && ${EM_DECISAO}`,
    }),
    // depois do aceite
    botao("btnRealizadaRD", '"Realizada"', ACAO(`Status: "REALIZADA", RealizadoEm: Now()`, `"procedimento realizado"`, "procedimento realizado"), 16, 116, 100, 34, {
      Size: 9,
      Fill: "corVerde",
      HoverFill: "corVerde",
      Visible: `gPodeEditarRadio && ThisItem.Status = "ACEITA"`,
    }),
    datepicker("dpRemarcarRD", "ThisItem.DataAgendada", 124, 116, 140, { Visible: `gPodeEditarRadio && ThisItem.Status = "ACEITA"` }),
    botaoSec("btnRemarcarRD", '"Remarcar"', REMARCAR, 270, 116, 96, 34, { Size: 9, Visible: `gPodeEditarRadio && ThisItem.Status = "ACEITA"` }),
    botaoSec("btnCancelarRD", '"Cancelar"', ACAO(`Status: "CANCELADA"`, `"procedimento cancelado"`, "procedimento cancelado"), 374, 116, 90, 34, {
      Size: 9,
      Color: "corVermelho",
      BorderColor: "corVermelho",
      HoverColor: "corVermelho",
      Visible: `gPodeEditarRadio && ThisItem.Status = "ACEITA"`,
    }),
    botaoSec("btnVerRD", '"Ver pedido"', "Set(varRadioVer, ThisItem)", "Parent.TemplateWidth - 96", 116, 84, 34, { Size: 9 }),
  ];

  const formulario = janela("conFormRD", "varFormRadio", 800, 600, [
    titulo("lblFormTitRD", '"Novo pedido de radiointervenção"', 16, 10, 600, 26),
    rotulo("lblFAtRD", '"Nº de atendimento (se internado)"', 16, 46, 240),
    entrada("txtAtendRD", 16, 64, 240, 36),
    lbl(
      "lblFAtInfoRD",
      `With({i: LookUp(colInternados, Title = Trim(txtAtendRD.Text))}, If(IsBlank(i.Title), "", "Internado: " & i.Paciente & " · " & ${SIGLA("i.SetorCodigo")} & " " & i.Leito))`,
      268,
      64,
      516,
      36,
      { Size: 10, Color: "corPrimaria" }
    ),
    rotulo("lblFPacRD", '"Paciente (vazio = nome do internado)"', 16, 106, 420),
    entrada("txtPacRD", 16, 124, 420, 36),
    rotulo("lblFIdadeRD", '"Idade"', 448, 106, 100),
    entrada("txtIdadeRD", 448, 124, 100, 36),
    rotulo("lblFLocalRD", '"Localização (se não internado)"', 560, 106, 224),
    entrada("txtLocalRD", 560, 124, 224, 36),
    rotulo("lblFProcRD", '"Procedimento solicitado"', 16, 166, 420),
    entrada("txtProcRD", 16, 184, 420, 36, { HintText: '"Ex.: drenagem percutânea"' }),
    rotulo("lblFPrioRD", '"Prioridade"', 448, 166, 200),
    dropdown("drpPrioridadeRD", "tblPrioridadesRadio", 448, 184, 200, { Default: '"Eletiva"' }),
    rotulo("lblFIndicRD", '"Indicação clínica"', 16, 226, 500),
    entrada("txtIndicRD", 16, 244, 768, 70, { Mode: "TextMode.MultiLine" }),
    rotulo("lblFInfoRD", '"Informações clínicas (anticoagulação, alergia a contraste, exames prévios…)"', 16, 320, 700),
    entrada("txtInfoRD", 16, 338, 768, 70, { Mode: "TextMode.MultiLine" }),
    rotulo("lblFMedRD", '"Médico solicitante"', 16, 414, 300),
    entrada("txtMedicoRD", 16, 432, 300, 36),
    rotulo("lblFCrmRD", '"CRM"', 328, 414, 120),
    entrada("txtCrmRD", 328, 432, 120, 36),
    rotulo("lblFEmailRD", '"E-mail do solicitante (para o aviso da decisão)"', 460, 414, 324),
    entrada("txtEmailRD", 460, 432, 324, 36),
    lbl("lblFDicaRD", '"Os pedidos feitos pelo Forms entram sozinhos (fluxo F5). Use este formulário só para pedidos que chegaram por outro meio."', 16, 476, 768, 40, {
      Size: 9,
      Color: "corTextoSuave",
    }),
    botao("btnSalvarRD", '"Incluir pedido"', SALVAR, 16, 540, 160, 40),
    botaoSec("btnFecharFormRD", '"Fechar"', "Set(varFormRadio, false)", 188, 540, 120, 40),
  ]);

  const importacao = janela("conImportRD", "varImportRadio", 920, 580, [
    titulo("lblImpTitRD", '"Importar pedidos da planilha do Forms"', 16, 10, 600, 26),
    lbl(
      "lblImpDicaRD",
      '"Abra a planilha de respostas do Forms no Excel, selecione a tabela com o cabeçalho, Ctrl+C, e cole abaixo. Respostas já importadas (mesmo ID do Forms) são ignoradas, então pode colar a planilha inteira."',
      16,
      38,
      888,
      40,
      { Size: 10, Color: "corTextoSuave" }
    ),
    entrada("txtColarRD", 16, 82, 888, 140, { Mode: "TextMode.MultiLine", Size: 9, HintText: '"Cole aqui (Ctrl+V)"', OnChange: "Set(varImpRadioOk, false)" }),
    botao("btnPreviaRD", '"Pré-visualizar"', PREVIA_IMPORT, 16, 232, 160, 36),
    botao("btnConfirmaImpRD", '"Incluir pedidos"', CONFIRMA_IMPORT, 188, 232, 160, 36, {
      DisplayMode: "If(varImpRadioOk && gPodeEditarRadio, DisplayMode.Edit, DisplayMode.Disabled)",
    }),
    botaoSec("btnFecharImpRD", '"Fechar"', "Set(varImportRadio, false)", 360, 232, 110, 36),
    lbl(
      "lblImpResumoRD",
      `CountRows(Filter(colRadioPrev, IsBlank(Problema))) & " para incluir · " & CountRows(Filter(colRadioPrev, !IsBlank(Problema))) & " ignorado(s)"`,
      484,
      238,
      420,
      24,
      { Size: 10, FontWeight: "FontWeight.Semibold", Visible: "varImpRadioFeita" }
    ),
    galeria(
      "galImpRD",
      "colRadioPrev",
      16,
      278,
      888,
      290,
      32,
      [
        lbl("lblImp1RD", `If(IsBlank(ThisItem.SolicitadoEm), "–", Text(ThisItem.SolicitadoEm, "dd/mm hh:mm")) & "  ·  " & ThisItem.Paciente`, 0, 3, 360, 26, { Size: 10 }),
        lbl("lblImp2RD", `ThisItem.Procedimento & " · " & LookUp(tblPrioridadesRadio, Codigo = ThisItem.Prioridade, Value)`, 364, 3, 300, 26, { Size: 10, Color: "corTextoSuave" }),
        lbl("lblImp3RD", `If(IsBlank(ThisItem.Problema), "ok", ThisItem.Problema)`, 668, 3, 220, 26, {
          Size: 10,
          Color: `If(IsBlank(ThisItem.Problema), corVerde, corVermelho)`,
        }),
      ],
      { Visible: "varImpRadioFeita" }
    ),
  ]);

  const ver = janela("conVerRD", "!IsBlank(varRadioVer)", 820, 600, [
    titulo("lblVerTitRD", `"Pedido · " & varRadioVer.Title`, 16, 10, 680, 26),
    botaoSec("btnVerFecharRD", '"Fechar"', "Set(varRadioVer, Blank())", 716, 10, 88, 32, { Size: 10 }),
    entrada(
      "txtVerRD",
      16,
      50,
      788,
      534,
      {
        Mode: "TextMode.MultiLine",
        DisplayMode: "DisplayMode.View",
        Size: 10,
        Default: `"Paciente: " & varRadioVer.Title & If(IsBlank(varRadioVer.Idade), "", ", " & varRadioVer.Idade) & Char(10) &
        "Atendimento: " & varRadioVer.NrAtendimento & " · Prontuário: " & varRadioVer.Prontuario & Char(10) &
        "Localização: " & varRadioVer.Localizacao & Char(10) &
        "Procedimento: " & varRadioVer.Procedimento & " · Prioridade: " & LookUp(tblPrioridadesRadio, Codigo = varRadioVer.Prioridade, Value) & Char(10) &
        "Solicitante: " & varRadioVer.MedicoSolicitante & " · CRM " & varRadioVer.CRM & " · " & varRadioVer.SolicitanteEmail & Char(10) &
        "Solicitado em: " & Text(varRadioVer.SolicitadoEm, "dd/mm/yyyy hh:mm") & " (origem: " & varRadioVer.Origem & If(IsBlank(varRadioVer.FormsId), "", ", ID do Forms " & varRadioVer.FormsId) & ")" & Char(10) & Char(10) &
        "INDICAÇÃO" & Char(10) & varRadioVer.Indicacao & Char(10) & Char(10) &
        "INFORMAÇÕES CLÍNICAS" & Char(10) & varRadioVer.InfoClinicas & Char(10) & Char(10) &
        "SITUAÇÃO: " & LookUp(tblStatusRadio, Codigo = varRadioVer.Status, Value) & If(IsBlank(varRadioVer.DataAgendada), "", " · agendado para " & Text(varRadioVer.DataAgendada, "dd/mm/yyyy hh:mm")) & Char(10) &
        If(IsBlank(varRadioVer.DecididoPor), "", "Decisão: " & varRadioVer.DecididoPor & " em " & Text(varRadioVer.DecididoEm, "dd/mm/yyyy hh:mm") & If(IsBlank(varRadioVer.MotivoDecisao), "", " · " & varRadioVer.MotivoDecisao) & Char(10)) & Char(10) &
        "HISTÓRICO" & Char(10) & varRadioVer.Historico`,
      }
    ),
  ]);

  return telaManual(
    "scrRadio",
    "RD",
    "RADIO",
    '"Radiointervenção"',
    ATUALIZA,
    [
      html("htmlKpisRD", HTML_KPIS, 20, 66, "Parent.Width - 40", 96),
      ...ABAS.map(([cod, rot], i) =>
        alternador(`btnAba${cod}RD`, `"${rot}"`, `varAbaRadio = "${cod}"`, `Set(varAbaRadio, "${cod}")`, 20 + i * 156, topo, 150, 36, { Size: 9 })
      ),
      botao("btnNovoRD", '"+ Novo pedido"', "Set(varFormRadio, true)", "Parent.Width - 330", topo, 150, 36, { Visible: "gPodeEditarRadio" }),
      botaoSec("btnImportarRD", '"Importar planilha"', "Set(varImportRadio, true)", "Parent.Width - 172", topo, 152, 36, { Visible: "gPodeEditarRadio" }),
      galeria("galRadioRD", ITENS, 20, topo + 46, "Parent.Width - 40", `Parent.Height - ${topo + 66}`, 160, card),
      lbl("lblVazioRD", '"Nenhum pedido nesta aba."', 20, topo + 60, 400, 30, {
        Color: "corTextoSuave",
        Visible: "CountRows(galRadioRD.AllItems) = 0",
      }),
      formulario,
      importacao,
      ver,
    ],
    `If(IsBlank(varAbaRadio), Set(varAbaRadio, If(gPodeValidarRadio, "AVALIACAO", "AGENDADAS"))); Set(varFormRadio, false); Set(varImportRadio, false); Set(varRadioVer, Blank())`
  );
}
