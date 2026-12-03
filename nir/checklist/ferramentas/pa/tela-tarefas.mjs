// Tela: Tarefas da rotina (sufixo TF)
//
// Catálogo das tarefas do checklist. Todos consultam; só o gestor do checklist
// (PerfisUsuarios.GestorChecklist) cria e edita. Tarefa não se apaga: desativa-se,
// para o histórico continuar legível.
import { B, telaCK, sep, COR_CATEGORIA } from "./comum.mjs";
const { lbl, titulo, botao, botaoSec, retangulo, entrada, dropdown, galeria, alternador, linha, janela, rotulo } = B;

const ATUALIZA = `
Refresh(ChecklistTarefas);
ClearCollect(colTodasTF, ChecklistTarefas);
Set(varUltimaAtualizacao, Now())`;

const ITENS = `
Sort(
    AddColumns(
        Filter(colTodasTF, (varMostrarInativasTF || Ativo) && (varAbaTF = "TODAS" || Turno = varAbaTF || Turno = "AMBOS")),
        Classif,
        With(
            {temHora: IsMatch(Trim(Coalesce(Horario, "")), "\\d{1,2}:\\d{2}")},
            Switch(Turno, "DIURNO", "1", "NOTURNO", "2", "3") &
            If(
                temHora,
                Text(Mod(Value(First(Split(Trim(Horario), ":")).Value) - gHoraInicioDia + 24, 24) * 60 + Value(Last(Split(Trim(Horario), ":")).Value), "0000"),
                "9999"
            ) &
            Text(Coalesce(Ordem, 0), "000000")
        )
    ),
    Classif
)`;

const FREQ_TEXTO = (t) => `
Switch(
    ${t}.Frequencia,
    "SEMANAL", "às " & Concat(Filter(tblDiasSemanaCK, (";" & Codigo & ";") in (";" & Coalesce(${t}.DiasSemana, "") & ";")), Value, ", "),
    "MENSAL", "mensal, do dia 1 até o dia " & ${t}.DiaMes,
    "todo plantão"
)`;

const CAMPOS = ["txtNomeTF", "txtCodigoTF", "ddCategoriaTF", "ddTurnoTF", "txtHorarioTF", "txtTolTF", "ddFreqTF", "txtDiaMesTF", "ddVerifTF", "txtGuiaTF", "txtOrdemTF", "txtInstrTF"];

const ABRIR_FORM = `
Set(varObrigTF, Coalesce(varEditTF.Obrigatoria, true));
Set(varAtivaTF, Coalesce(varEditTF.Ativo, true));
Set(varDiasTF, If(IsBlank(varEditTF.DiasSemana), ";", ";" & varEditTF.DiasSemana & ";"));
Set(varFormTF, true);
${CAMPOS.map((n) => `Reset(${n})`).join(";\n")}`;

const ERROS = `
With(
    {
        h: Trim(txtHorarioTF.Text),
        tn: ddTurnoTF.Selected.Codigo,
        fq: ddFreqTF.Selected.Codigo,
        cod: Upper(Trim(txtCodigoTF.Text)),
        tol: Trim(txtTolTF.Text),
        dm: IfError(Value(txtDiaMesTF.Text), 0)
    },
    With(
        {
            okH: IsMatch(h, "([01]?\\d|2[0-3]):[0-5]\\d"),
            hh: IfError(Value(First(Split(h, ":")).Value), -1)
        },
        Concat(
            Filter(
                Table(
                    {Ok: !IsBlank(Trim(txtNomeTF.Text)), Msg: "informe o nome da tarefa"},
                    {Ok: IsBlank(cod) || IsMatch(cod, "[A-Z0-9_]{3,40}"), Msg: "código com 3 a 40 letras maiúsculas, números ou _"},
                    {Ok: IsBlank(cod) || IsBlank(LookUp(colTodasTF, Codigo = cod && ID <> Coalesce(varEditTF.ID, -1))), Msg: "já existe uma tarefa com este código"},
                    {Ok: IsBlank(h) || okH, Msg: "horário no formato hh:mm"},
                    {Ok: IsBlank(h) || !okH || tn <> "AMBOS", Msg: "tarefa dos dois plantões fica sem horário"},
                    {Ok: IsBlank(h) || !okH || tn = "AMBOS" || ((hh >= gHoraInicioDia && hh < gHoraInicioNoturno) = (tn = "DIURNO")), Msg: "horário fora do plantão escolhido"},
                    {Ok: fq <> "SEMANAL" || Len(varDiasTF) > 1, Msg: "escolha pelo menos um dia da semana"},
                    {Ok: fq <> "MENSAL" || (dm >= 1 && dm <= 31), Msg: "dia limite do mês entre 1 e 31"},
                    {Ok: IsBlank(tol) || (IsMatch(tol, "\\d{1,3}") && Value(tol) <= 720), Msg: "tolerância entre 0 e 720 minutos"}
                ),
                !Ok
            ),
            "• " & Msg,
            Char(10)
        )
    )
)`;

const SALVAR = `
If(
    !IsBlank(lblErrosTF.Text),
    Notify("Corrija os campos marcados antes de salvar.", NotificationType.Error),
    With(
        {
            h: Trim(txtHorarioTF.Text),
            fq: ddFreqTF.Selected.Codigo,
            tn: ddTurnoTF.Selected.Codigo
        },
        Patch(
            ChecklistTarefas,
            If(IsBlank(varEditTF.ID), Defaults(ChecklistTarefas), LookUp(ChecklistTarefas, ID = varEditTF.ID)),
            {
                Title: Trim(txtNomeTF.Text),
                Codigo: If(IsBlank(Trim(txtCodigoTF.Text)), Left(tn, 1) & "_" & Text(Now(), "yyyymmddhhmmss"), Upper(Trim(txtCodigoTF.Text))),
                Categoria: ddCategoriaTF.Selected.Codigo,
                Turno: tn,
                Horario: If(IsBlank(h), "", Text(Value(First(Split(h, ":")).Value), "00") & ":" & Last(Split(h, ":")).Value),
                ToleranciaMin: If(IsBlank(Trim(txtTolTF.Text)), Blank(), Value(Trim(txtTolTF.Text))),
                Frequencia: fq,
                DiasSemana: If(fq = "SEMANAL", Concat(Filter(tblDiasSemanaCK, (";" & Codigo & ";") in varDiasTF), Codigo, ";"), ""),
                DiaMes: If(fq = "MENSAL", Value(txtDiaMesTF.Text), Blank()),
                Obrigatoria: varObrigTF,
                VerificacaoAuto: ddVerifTF.Selected.Codigo,
                GuiaRelacionada: Trim(txtGuiaTF.Text),
                Instrucoes: txtInstrTF.Text,
                Ordem: IfError(Value(txtOrdemTF.Text), 999),
                Ativo: varAtivaTF,
                AtualizadoEm: Now(),
                AtualizadoPorNome: gUsuarioNome
            }
        )
    );
    Set(varFormTF, false);
    ClearCollect(colTodasTF, ChecklistTarefas);
    Notify("Tarefa salva. Ela entra no checklist na próxima atualização (até 1 minuto).", NotificationType.Success)
)`;

const DM = "If(gGestorCK, DisplayMode.Edit, DisplayMode.View)";
const DIAS = [["DOM", "Dom"], ["SEG", "Seg"], ["TER", "Ter"], ["QUA", "Qua"], ["QUI", "Qui"], ["SEX", "Sex"], ["SAB", "Sáb"]];

export function telaTarefas() {
  const linhas = [
    linha("conFiltrosTF", 96, [
      retangulo("recFiltrosTF", 0, 0, "Parent.Width", 96),
      alternador("btnAbaDiaTF", '"Diurno"', `varAbaTF = "DIURNO"`, `Set(varAbaTF, "DIURNO")`, 16, 12, 120, 32),
      alternador("btnAbaNoiteTF", '"Noturno"', `varAbaTF = "NOTURNO"`, `Set(varAbaTF, "NOTURNO")`, 144, 12, 120, 32),
      alternador("btnAbaTodasTF", '"Todas"', `varAbaTF = "TODAS"`, `Set(varAbaTF, "TODAS")`, 272, 12, 120, 32),
      alternador(
        "btnInativasTF",
        `If(varMostrarInativasTF, "Mostrando inativas", "Mostrar inativas")`,
        "varMostrarInativasTF",
        "Set(varMostrarInativasTF, !varMostrarInativasTF)",
        416,
        12,
        170,
        32
      ),
      botao("btnNovaTF", '"+ Nova tarefa"', `Set(varEditTF, Defaults(ChecklistTarefas));\n${ABRIR_FORM.trim()}`, "Parent.Width - 176", 12, 160, 32, { Visible: "gGestorCK" }),
      botaoSec("btnListaSPTF", '"Abrir a lista no SharePoint"', `Launch(gUrlSite & "/Lists/ChecklistTarefas/AllItems.aspx")`, "Parent.Width - 404", 12, 220, 32, {
        Size: 10,
        Visible: "gGestorCK",
      }),
      lbl(
        "lblFiltrosDicaTF",
        `CountRows(galTarefasTF.AllItems) & " tarefa(s). As tarefas “dos dois plantões” aparecem nas duas abas. " & If(gGestorCK, "Alterações valem a partir da próxima atualização do checklist; o que já foi registrado não muda.", "Só o gestor do checklist altera o catálogo.")`,
        16,
        54,
        "Parent.Width - 32",
        34,
        { Size: 9, Color: "corTextoSuave" }
      ),
    ]),
    linha("conListaTF", `Max(1, CountRows(${ITENS.trim()})) * 60 + 16`, [
      retangulo("recListaTF", 0, 0, "Parent.Width", "Parent.Height"),
      galeria(
        "galTarefasTF",
        ITENS,
        8,
        8,
        "Parent.Width - 16",
        `CountRows(${ITENS.trim()}) * 60`,
        60,
        [
          retangulo("recCatTF", 0, 10, 5, 40, { Fill: COR_CATEGORIA("ThisItem"), BorderThickness: 0 }),
          lbl("lblHoraTF", `If(IsBlank(ThisItem.Horario), "—", ThisItem.Horario)`, 16, 8, 70, 26, { Size: 13, FontWeight: "FontWeight.Semibold" }),
          lbl(
            "lblTurnoTF",
            `Switch(ThisItem.Turno, "DIURNO", "diurno", "NOTURNO", "noturno", "os dois")`,
            16,
            32,
            70,
            20,
            { Size: 8, Color: "corTextoSuave" }
          ),
          lbl(
            "lblNomeTarefaTF",
            `ThisItem.Title & If(ThisItem.Obrigatoria, "", "  (opcional)") & If(ThisItem.Ativo, "", "  ·  INATIVA")`,
            96,
            6,
            "Parent.TemplateWidth - 220",
            26,
            { Size: 11, FontWeight: "FontWeight.Semibold", Color: "If(ThisItem.Ativo, corTexto, corCinza)" }
          ),
          lbl(
            "lblSubTF",
            `LookUp(tblCategoriasCK, Codigo = ThisItem.Categoria, Value) & " · " & ${FREQ_TEXTO("ThisItem").trim()} &
            If(IsBlank(ThisItem.Horario), "", " · tolerância " & Coalesce(ThisItem.ToleranciaMin, gToleranciaPadraoCK) & " min") &
            If(IsBlank(ThisItem.VerificacaoAuto), "", " · verificação automática") &
            " · código " & ThisItem.Codigo`,
            96,
            32,
            "Parent.TemplateWidth - 220",
            20,
            { Size: 9, Color: "corTextoSuave" }
          ),
          botaoSec(
            "btnEditarTF",
            `If(gGestorCK, "Editar", "Ver")`,
            `Set(varEditTF, LookUp(ChecklistTarefas, ID = ThisItem.ID));\n${ABRIR_FORM.trim()}`,
            "Parent.TemplateWidth - 110",
            12,
            100,
            36,
            { Size: 10 }
          ),
          sep("recSepTF"),
        ],
        { ShowScrollbar: false }
      ),
    ]),
  ];

  const yDias = 206;
  const form = janela("conFormTF", "varFormTF", 940, 660, [
    titulo("lblFormTitTF", `If(IsBlank(varEditTF.ID), "Nova tarefa", If(gGestorCK, "Editar tarefa", "Tarefa"))`, 20, 12, 600, 30, { Size: 15 }),
    botaoSec("btnFormFecharTF", `If(gGestorCK, "Cancelar", "Fechar")`, "Set(varFormTF, false)", 812, 12, 108, 32, { Size: 10 }),

    rotulo("lblNomeTF", '"Nome da tarefa"', 20, 54, 560),
    entrada("txtNomeTF", 20, 74, 560, 36, { Default: "varEditTF.Title", DisplayMode: DM }),
    rotulo("lblCodigoTF", '"Código (não muda depois de criado)"', 600, 54, 320),
    entrada("txtCodigoTF", 600, 74, 320, 36, {
      Default: "varEditTF.Codigo",
      HintText: '"em branco: gerado sozinho"',
      DisplayMode: "If(gGestorCK && IsBlank(varEditTF.ID), DisplayMode.Edit, DisplayMode.View)",
    }),

    rotulo("lblCategoriaTF", '"Categoria"', 20, 120, 290),
    dropdown("ddCategoriaTF", "tblCategoriasCK", 20, 140, 290, {
      Default: `Coalesce(LookUp(tblCategoriasCK, Codigo = varEditTF.Categoria, Value), "Censo e rotina de atualização")`,
      DisplayMode: DM,
    }),
    rotulo("lblTurnoFormTF", '"Plantão"', 324, 120, 290),
    dropdown("ddTurnoTF", "tblTurnosTarefaCK", 324, 140, 290, {
      Default: `LookUp(tblTurnosTarefaCK, Codigo = Coalesce(varEditTF.Turno, If(varAbaTF = "NOTURNO", "NOTURNO", "DIURNO")), Value)`,
      DisplayMode: DM,
    }),
    rotulo("lblHorarioTF", '"Horário (hh:mm)"', 628, 120, 140),
    entrada("txtHorarioTF", 628, 140, 140, 36, { Default: "varEditTF.Horario", HintText: '"sem horário"', DisplayMode: DM }),
    rotulo("lblTolTF", '"Tolerância (min)"', 782, 120, 138),
    entrada("txtTolTF", 782, 140, 138, 36, {
      Default: "varEditTF.ToleranciaMin",
      HintText: `"padrão " & gToleranciaPadraoCK`,
      Format: "TextFormat.Number",
      DisplayMode: DM,
    }),

    rotulo("lblFreqTF", '"Frequência"', 20, yDias - 20, 290),
    dropdown("ddFreqTF", "tblFrequenciasCK", 20, yDias, 290, {
      Default: `Coalesce(LookUp(tblFrequenciasCK, Codigo = varEditTF.Frequencia, Value), "Todo plantão")`,
      DisplayMode: DM,
    }),
    lbl("lblDiasTF", '"Dias da semana (pelo dia em que o plantão começa)"', 324, yDias - 20, 440, 18, {
      Size: 9,
      Color: "corTextoSuave",
      Visible: `ddFreqTF.Selected.Codigo = "SEMANAL"`,
    }),
    ...DIAS.map(([cod, rot], k) =>
      alternador(
        `btnDia${cod}TF`,
        `"${rot}"`,
        `";${cod};" in varDiasTF`,
        `Set(varDiasTF, If(";${cod};" in varDiasTF, Substitute(varDiasTF, ";${cod};", ";"), varDiasTF & "${cod};"))`,
        324 + k * 62,
        yDias,
        56,
        36,
        { Visible: `ddFreqTF.Selected.Codigo = "SEMANAL"`, DisplayMode: DM }
      )
    ),
    lbl("lblDiaMesTF", '"Fazer até o dia do mês"', 324, yDias - 20, 200, 18, {
      Size: 9,
      Color: "corTextoSuave",
      Visible: `ddFreqTF.Selected.Codigo = "MENSAL"`,
    }),
    entrada("txtDiaMesTF", 324, yDias, 120, 36, {
      Default: "varEditTF.DiaMes",
      Format: "TextFormat.Number",
      Visible: `ddFreqTF.Selected.Codigo = "MENSAL"`,
      DisplayMode: DM,
    }),
    rotulo("lblOrdemTF", '"Ordem"', 800, yDias - 20, 120),
    entrada("txtOrdemTF", 800, yDias, 120, 36, { Default: "varEditTF.Ordem", Format: "TextFormat.Number", DisplayMode: DM }),

    rotulo("lblVerifTF", '"Verificação automática (só na versão integrada ao Command Center)"', 20, 252, 440),
    dropdown("ddVerifTF", "tblVerificacoesCK", 20, 272, 440, {
      Default: `LookUp(tblVerificacoesCK, Codigo = Coalesce(varEditTF.VerificacaoAuto, ""), Value)`,
      DisplayMode: DM,
    }),
    rotulo("lblGuiaTF", '"Onde fazer (guia ou sistema)"', 480, 252, 440),
    entrada("txtGuiaTF", 480, 272, 440, 36, { Default: "varEditTF.GuiaRelacionada", DisplayMode: DM }),

    rotulo("lblInstrTF", '"Como fazer (instruções que aparecem em Detalhes)"', 20, 318, 900),
    entrada("txtInstrTF", 20, 338, 900, 110, { Mode: "TextMode.MultiLine", Default: "varEditTF.Instrucoes", DisplayMode: DM }),

    alternador("btnObrigTF", `If(varObrigTF, "Obrigatória", "Opcional")`, "varObrigTF", "Set(varObrigTF, !varObrigTF)", 20, 462, 160, 34, { DisplayMode: DM }),
    alternador("btnAtivaTF", `If(varAtivaTF, "Ativa", "Inativa (fora do checklist)")`, "varAtivaTF", "Set(varAtivaTF, !varAtivaTF)", 192, 462, 240, 34, { DisplayMode: DM }),
    lbl(
      "lblObrigDicaTF",
      '"Obrigatória: se não for feita, o encerramento pede justificativa, e “não se aplica” pede o motivo."',
      446,
      458,
      474,
      42,
      { Size: 9, Color: "corTextoSuave" }
    ),

    lbl("lblErrosTF", ERROS, 20, 508, 900, 70, { Size: 10, Color: "corVermelho", VerticalAlign: "VerticalAlign.Top", Visible: "gGestorCK" }),
    botao("btnSalvarTF", '"Salvar"', SALVAR, 20, 596, 180, 44, { Visible: "gGestorCK" }),
    lbl(
      "lblSalvarDicaTF",
      `If(IsBlank(varEditTF.ID), "", "Última alteração: " & varEditTF.AtualizadoPorNome & " em " & Text(varEditTF.AtualizadoEm, "dd/mm/yyyy hh:mm") & ". ") & "Tarefas não são apagadas: desative para tirar do checklist."`,
      216,
      596,
      704,
      44,
      { Size: 9, Color: "corTextoSuave" }
    ),
  ]);

  return telaCK("scrTarefas", "TF", "TAREFAS", '"Tarefas da rotina"', ATUALIZA, linhas, {
    onVisible: "Set(varFormTF, false)",
    janelas: [form],
  });
}
