// Guia: Gestão da Permanência (sufixo PM)
import * as B from "./base.mjs";
const { lbl, titulo, botao, botaoSec, retangulo, dropdown, entrada, galeria, html, c, T, pos, SIGLA, CARD, alternador, caixa, datepicker, rotulo, linha, telaRolagem, ITENS_SETORES_TODOS } = B;

// [código, coluna da flag, nome, sufixo dos controles, nome curto (botões da lista)]
const ESP = [
  ["MEDICO", "PendMedico", "Médico", "Med", "Médico"],
  ["ENFERMAGEM", "PendEnfermagem", "Enfermagem", "Enf", "Enfermagem"],
  ["SERVICO_SOCIAL", "PendServicoSocial", "Serviço Social", "SS", "Serv. Social"],
  ["FISIOTERAPIA", "PendFisioterapia", "Fisioterapia", "Fisio", "Fisioterapia"],
  ["NUTRICAO", "PendNutricao", "Nutrição", "Nut", "Nutrição"],
  ["NIR", "PendNIR", "NIR", "NIR", "NIR"],
];

// envolvidos do novo tópico (múltipla escolha) — começa marcado com a especialidade da aba
const ENV_PADRAO = (cod) => `ClearCollect(colEnvPM, {Codigo: ${cod}})`;

// visão consolidada: paciente ≥ 15 dias + acompanhamento + contagem de tópicos
const RECALC = `
ClearCollect(
    colPermView,
    ForAll(
        colPerm As p,
        With(
            {a: LookUp(colAcomp, Title = p.Title)},
            {
                ID: p.ID,
                Title: p.Title,
                Paciente: p.Paciente,
                Leito: p.Leito,
                SetorCodigo: p.SetorCodigo,
                Medico: p.Medico,
                Dias: p.Dias,
                PrevisaoAlta: p.PrevisaoAlta,
                OrdemSetor: LookUp(colSetores, Codigo = p.SetorCodigo, Ordem),
                AcId: a.ID,
${ESP.map(([cod, campo, , ab]) => `                ${campo}: Coalesce(a.${campo}, false),
                n${ab}: CountRows(Filter(colTopicos, NrAtendimento = p.Title && Especialidade = "${cod}" && Status <> "CONCLUIDO")),`).join("\n")}
                UltimaRevisaoEm: a.UltimaRevisaoEm,
                UltimaRevisaoPor: a.UltimaRevisaoPor
            }
        )
    )
)`;

const ATUALIZA = `
Refresh(Internacoes);
Refresh(PermanenciaAcompanhamento);
Refresh(PermanenciaTopicos);
ClearCollect(colInternados, Filter(Internacoes, Status = "INTERNADO"));
ClearCollect(colAcomp, PermanenciaAcompanhamento);
ClearCollect(colTopicos, Filter(PermanenciaTopicos, Status = "PLANEJADO" || Status = "EM_ANDAMENTO"));
Collect(colTopicos, Filter(PermanenciaTopicos, Status = "CONCLUIDO" && ConcluidoEm >= DateAdd(Today(), -30, TimeUnit.Days)));
ClearCollect(
    colPerm,
    AddColumns(
        Filter(colInternados, !IsBlank(DataInternacao) && DateDiff(DataInternacao, Today(), TimeUnit.Days) >= gDiasPermanencia),
        Dias, DateDiff(DataInternacao, Today(), TimeUnit.Days)
    )
);
${RECALC};
Set(varUltimaAtualizacao, Now())`;

const HTML_DASH = `
With(
    {
        n: CountRows(colPermView),
        f1: CountRows(Filter(colPermView, Dias < 30)),
        f2: CountRows(Filter(colPermView, Dias >= 30 && Dias < 60)),
        f3: CountRows(Filter(colPermView, Dias >= 60)),
        semPrev: CountRows(Filter(colPermView, IsBlank(PrevisaoAlta))),
        abertos: Filter(colTopicos, Status <> "CONCLUIDO" && NrAtendimento in colPermView.Title),
        atrasados: CountRows(Filter(colTopicos, Status <> "CONCLUIDO" && !IsBlank(Prazo) && Prazo < Today() && NrAtendimento in colPermView.Title))
    },
    "<div style='font-family:Segoe UI,Arial,sans-serif'>" &
    "<div style='display:flex;flex-wrap:wrap;gap:12px'>" &
    ${CARD("Pacientes com ≥ 15 dias", "n", "hexTexto", `"15–29 d: " & f1 & " · 30–59 d: " & f2 & " · ≥ 60 d: " & f3`)} &
    ${CARD("Sem previsão de alta", "semPrev", `If(semPrev > 0, hexVermelho, hexVerde)`, `"todos devem ter previsão"`)} &
    ${CARD("Tópicos em aberto", "CountRows(abertos)", "hexTexto", `CountRows(Filter(abertos, Status = "PLANEJADO")) & " planejados · " & CountRows(Filter(abertos, Status = "EM_ANDAMENTO")) & " em andamento"`)} &
    ${CARD("Tópicos com prazo vencido", "atrasados", `If(atrasados > 0, hexVermelho, hexVerde)`, `"planejados ou em andamento"`)} &
    ${CARD("Concluídos (30 dias)", `CountRows(Filter(colTopicos, Status = "CONCLUIDO"))`, "hexVerde", `"pendências resolvidas"`)} &
    "</div>" &
    "<table style='width:100%;border-collapse:collapse;margin-top:12px;font-size:12px;color:#1A2330'>" &
    "<tr style='text-align:left;color:#5A6573;border-bottom:1px solid #D8DEE6'><th>Especialidade</th><th>Pacientes com pendência</th><th>Planejado</th><th>Em andamento</th><th>Concluído (30 d)</th></tr>" &
${ESP.map(([cod, campo, nome]) => `    "<tr style='border-bottom:1px solid #EEF1F4'><td>${nome}</td><td>" & CountRows(Filter(colPermView, ${campo})) & "</td><td>" & CountRows(Filter(colTopicos, Especialidade = "${cod}" && Status = "PLANEJADO")) & "</td><td>" & CountRows(Filter(colTopicos, Especialidade = "${cod}" && Status = "EM_ANDAMENTO")) & "</td><td>" & CountRows(Filter(colTopicos, Especialidade = "${cod}" && Status = "CONCLUIDO")) & "</td></tr>" &`).join("\n")}
    "</table></div>"
)`;

const ITENS_PACIENTES = `
Sort(
    Filter(
        colPermView,
        (varFiltroSetorPM = "TODOS" || SetorCodigo = varFiltroSetorPM) &&
        (IsBlank(txtBuscaPM.Text) || txtBuscaPM.Text in Paciente || txtBuscaPM.Text in Leito || txtBuscaPM.Text in Title)
    ),
    Dias,
    SortOrder.Descending
)`;

// liga/desliga a pendência de uma especialidade (cria o acompanhamento se não existir)
const TOGGLE = (cod, campo) => `
With(
    {p: ThisItem, novo: !ThisItem.${campo}},
    If(
        IsBlank(p.AcId),
        Patch(
            PermanenciaAcompanhamento,
            Defaults(PermanenciaAcompanhamento),
            {
                Title: p.Title,
                Paciente: p.Paciente,
                SetorCodigo: p.SetorCodigo,
${ESP.map(([, c2]) => `                ${c2}: ${c2 === campo ? "novo" : "false"},`).join("\n")}
                UltimaRevisaoEm: Now(),
                UltimaRevisaoPor: gUsuarioNome
            }
        ),
        Patch(
            PermanenciaAcompanhamento,
            LookUp(PermanenciaAcompanhamento, ID = p.AcId),
            {${campo}: novo, SetorCodigo: p.SetorCodigo, UltimaRevisaoEm: Now(), UltimaRevisaoPor: gUsuarioNome}
        )
    );
    ClearCollect(colAcomp, PermanenciaAcompanhamento);
    ${RECALC.trim()};
    Set(varPacPM, p.Title);
    If(novo, Set(varEspPM, "${cod}"); ${ENV_PADRAO(`"${cod}"`)})
)`;

const SEL = "LookUp(colPermView, Title = varPacPM)";
const FLAG_SEL = `Switch(varEspPM, ${ESP.map(([cod, campo]) => `"${cod}", ${SEL}.${campo}`).join(", ")}, false)`;

// "Salvar plano": grava a previsão de alta (com histórico) e a data da revisão do plano
const SALVAR_PLANO = `
With(
    {p: ${SEL}},
    If(
        IsBlank(p.AcId),
        Patch(
            PermanenciaAcompanhamento,
            Defaults(PermanenciaAcompanhamento),
            {
                Title: p.Title, Paciente: p.Paciente, SetorCodigo: p.SetorCodigo,
${ESP.map(([, campo]) => `                ${campo}: false,`).join("\n")}
                UltimaRevisaoEm: Now(), UltimaRevisaoPor: gUsuarioNome
            }
        ),
        Patch(
            PermanenciaAcompanhamento,
            LookUp(PermanenciaAcompanhamento, ID = p.AcId),
            {SetorCodigo: p.SetorCodigo, UltimaRevisaoEm: Now(), UltimaRevisaoPor: gUsuarioNome}
        )
    );
    If(
        !IsBlank(dpPrevPM.SelectedDate) && dpPrevPM.SelectedDate <> p.PrevisaoAlta,
        Patch(Internacoes, LookUp(Internacoes, ID = p.ID), {PrevisaoAlta: dpPrevPM.SelectedDate, PrevisaoAltaOrigem: "EQUIPE", PrevisaoAltaEm: Now(), PrevisaoAltaPor: gUsuarioNome});
        Patch(
            PrevisoesAlta,
            Defaults(PrevisoesAlta),
            {
                Title: p.Title, Paciente: p.Paciente, SetorCodigo: p.SetorCodigo, DataPrevista: dpPrevPM.SelectedDate, DataAnterior: p.PrevisaoAlta,
                Motivo: "Gestão da Permanência", RegistradoEm: Now(), RegistradoPorEmail: gUsuarioEmail, RegistradoPorNome: gUsuarioNome
            }
        );
        Patch(colPerm, LookUp(colPerm, ID = p.ID), {PrevisaoAlta: dpPrevPM.SelectedDate})
    );
    ClearCollect(colAcomp, PermanenciaAcompanhamento);
    ${RECALC.trim()};
    Notify(If(IsBlank(dpPrevPM.SelectedDate), "Plano salvo. Atenção: o paciente continua sem previsão de alta.", "Plano do paciente salvo."), If(IsBlank(dpPrevPM.SelectedDate), NotificationType.Warning, NotificationType.Success))
)`;

const NOVO_TOPICO = `
If(
    IsBlank(Trim(txtTopicoPM.Text)),
    Notify("Descreva a pendência (tópico).", NotificationType.Warning),
    CountRows(colEnvPM) = 0,
    Notify("Marque ao menos um envolvido.", NotificationType.Warning),
    Patch(
        PermanenciaTopicos,
        Defaults(PermanenciaTopicos),
        {
            Title: Trim(txtTopicoPM.Text),
            NrAtendimento: varPacPM,
            Paciente: ${SEL}.Paciente,
            Especialidade: varEspPM,
            Status: "PLANEJADO",
            Envolvidos: Concat(colEnvPM, Codigo, ";"),
            Prazo: dpPrazoPM.SelectedDate,
            CriadoEm: Now(),
            CriadoPorNome: gUsuarioNome,
            AtualizadoPorNome: gUsuarioNome
        }
    );
    ClearCollect(colTopicos, Filter(PermanenciaTopicos, Status = "PLANEJADO" || Status = "EM_ANDAMENTO"));
    Collect(colTopicos, Filter(PermanenciaTopicos, Status = "CONCLUIDO" && ConcluidoEm >= DateAdd(Today(), -30, TimeUnit.Days)));
    ${RECALC.trim()};
    Reset(txtTopicoPM);
    ${ENV_PADRAO("varEspPM")};
    Reset(dpPrazoPM);
    Notify("Tópico incluído em Planejado.", NotificationType.Success)
)`;

const MOVER = (novo) => `
With(
    {id: ThisItem.ID, iniciado: ThisItem.IniciadoEm},
    Patch(
        PermanenciaTopicos,
        LookUp(PermanenciaTopicos, ID = id),
        {Status: "${novo}", IniciadoEm: ${novo === "PLANEJADO" ? "iniciado" : "Coalesce(iniciado, Now())"}, ConcluidoEm: ${novo === "CONCLUIDO" ? "Now()" : "Blank()"}, AtualizadoPorNome: gUsuarioNome}
    );
    Patch(
        colTopicos,
        LookUp(colTopicos, ID = id),
        {Status: "${novo}", IniciadoEm: ${novo === "PLANEJADO" ? "iniciado" : "Coalesce(iniciado, Now())"}, ConcluidoEm: ${novo === "CONCLUIDO" ? "Now()" : "Blank()"}, AtualizadoPorNome: gUsuarioNome}
    );
    ${RECALC.trim()}
)`;

function colunaKanban(cod, rotulo, i, anterior, proximo) {
  const x = `Parent.Width * ${i} / 3 + 4`;
  const w = "Parent.Width / 3 - 8";
  return [
    lbl(`lblKan${cod}PM`, `"${rotulo} (" & CountRows(gal${cod}PM.AllItems) & ")"`, x, 0, w, 24, {
      FontWeight: "FontWeight.Semibold",
      Size: 10,
      Color: `ColorValue(LookUp(tblStatusTopico, Codigo = "${cod}", Hex))`,
    }),
    galeria(
      `gal${cod}PM`,
      `Sort(Filter(colTopicos, NrAtendimento = varPacPM && Especialidade = varEspPM && Status = "${cod}"), CriadoEm)`,
      x,
      26,
      w,
      "Parent.Height - 26",
      112,
      [
        retangulo(`recCard${cod}PM`, 0, 3, "Parent.TemplateWidth", "Parent.TemplateHeight - 6", { Fill: "corFundo" }),
        lbl(`lblTop${cod}PM`, "ThisItem.Title", 8, 6, "Parent.TemplateWidth - 16", 40, { Size: 10, FontWeight: "FontWeight.Semibold" }),
        lbl(
          `lblTopInfo${cod}PM`,
          `With(
    {e: Concat(Filter(tblEspecialidades, Codigo in Split(Coalesce(ThisItem.Envolvidos, ""), ";").Value), Value, ", ")},
    "Envolvidos: " & If(IsBlank(e), "—", e) & If(IsBlank(ThisItem.Prazo), "", " · prazo " & Text(ThisItem.Prazo, "dd/mm"))
)`,
          8,
          42,
          "Parent.TemplateWidth - 16",
          34,
          {
            Size: 9,
            Color: `If(!IsBlank(ThisItem.Prazo) && ThisItem.Prazo < Today() && ThisItem.Status <> "CONCLUIDO", corVermelho, corTextoSuave)`,
          }
        ),
        ...(anterior
          ? [botaoSec(`btnVolta${cod}PM`, '"◀"', MOVER(anterior), 8, 78, 40, 26, { Size: 9, Visible: "gPodePermanencia" })]
          : []),
        ...(proximo
          ? [
              botao(`btnAvanca${cod}PM`, proximo === "CONCLUIDO" ? '"Concluir ▶"' : '"Iniciar ▶"', MOVER(proximo), "Parent.TemplateWidth - 108", 78, 100, 26, {
                Size: 9,
                Visible: "gPodePermanencia",
              }),
            ]
          : []),
      ]
    ),
  ];
}

export function telaPermanencia() {
  const visTopico = `${FLAG_SEL} && gPodePermanencia`;
  const linhas = [
    linha("conDashPM", 284, [
      titulo("lblSecDashPM", '"Painel da permanência (pacientes com 15 dias ou mais)"', 0, 0, 700, 24),
      html("htmlDashPM", HTML_DASH, 0, 28, "Parent.Width", 254),
    ]),
    linha("conListaPM", 380, [
      retangulo("recListaPM", 0, 0, "Parent.Width", 380),
      titulo("lblSecListaPM", `"Pacientes (" & CountRows(galPacPM.AllItems) & ") · marque a especialidade que tem pendência para abrir o Kanban"`, 16, 8, 900, 24),
      dropdown("drpSetorPM", ITENS_SETORES_TODOS, 16, 38, 240, {
        Default: `If(varFiltroSetorPM = "TODOS" || IsBlank(varFiltroSetorPM), "Todos os setores", LookUp(colSetores, Codigo = varFiltroSetorPM, Title))`,
        OnChange: "Set(varFiltroSetorPM, Self.Selected.Codigo)",
      }),
      entrada("txtBuscaPM", 268, 38, 300, 36, { HintText: '"Buscar paciente, leito ou atendimento"' }),
      galeria(
        "galPacPM",
        ITENS_PACIENTES,
        16,
        82,
        "Parent.Width - 32",
        290,
        58,
        [
          c("recSelPM", T.rect, { ...pos(0, 0, 4, "Parent.TemplateHeight"), Fill: "corPrimaria", Visible: "ThisItem.Title = varPacPM" }),
          lbl("lblLeitoPM", "ThisItem.Leito", 10, 6, 64, 24, { FontWeight: "FontWeight.Semibold" }),
          lbl("lblPacPM", "ThisItem.Paciente", 78, 4, 200, 24, { FontWeight: "FontWeight.Semibold", Size: 10 }),
          lbl("lblInfoPM", `${SIGLA("ThisItem.SetorCodigo")} & " · " & ThisItem.Dias & " dias · " & ThisItem.Medico`, 78, 28, 200, 20, {
            Size: 9,
            Color: `If(ThisItem.Dias >= 60, corVermelho, ThisItem.Dias >= 30, corAmarelo, corTextoSuave)`,
          }),
          lbl(
            "lblPrevPM",
            `If(IsBlank(ThisItem.PrevisaoAlta), "Sem previsão de alta", "Alta prevista " & Text(ThisItem.PrevisaoAlta, "dd/mm"))`,
            284,
            16,
            132,
            24,
            { Size: 9, Color: `If(IsBlank(ThisItem.PrevisaoAlta), corVermelho, ThisItem.PrevisaoAlta < Today(), corAmarelo, corTexto)` }
          ),
          ...ESP.map(([cod, campo, nome, ab, curto], i) =>
            alternador(
              `btnFlag${ab}PM`,
              `If(ThisItem.${campo}, "✓ ", "") & "${curto}" & If(ThisItem.n${ab} > 0, " (" & ThisItem.n${ab} & ")", "")`,
              `ThisItem.${campo}`,
              TOGGLE(cod, campo),
              `Parent.TemplateWidth - ${ESP.length - i} * 112`,
              12,
              108,
              34,
              { Size: 9, DisplayMode: "If(gPodePermanencia, DisplayMode.Edit, DisplayMode.View)" }
            )
          ),
          c("recSepPM", T.rect, { ...pos(8, 57, "Parent.TemplateWidth - 16", 1), Fill: "corBorda" }),
        ],
        { OnSelect: `Set(varPacPM, ThisItem.Title); If(IsBlank(varEspPM), Set(varEspPM, "MEDICO"); ${ENV_PADRAO('"MEDICO"')})` }
      ),
    ]),
    linha(
      "conDetPM",
      620,
      [
        retangulo("recDetPM", 0, 0, "Parent.Width", 620),
        titulo("lblDetTitPM", `"Plano de " & ${SEL}.Paciente & " · " & ${SEL}.Dias & " dias de internação"`, 16, 8, 900, 26),

        // 1) abas das especialidades
        ...ESP.map(([cod, campo, nome], i) =>
          alternador(
            `btnEsp${cod}PM`,
            `"${nome}" & If(${SEL}.${campo}, " ✓", "")`,
            `varEspPM = "${cod}"`,
            `Set(varEspPM, "${cod}"); ${ENV_PADRAO(`"${cod}"`)}`,
            `16 + ${i} * 150`,
            42,
            144,
            34,
            { Size: 9 }
          )
        ),
        lbl(
          "lblSemFlagPM",
          `"Esta especialidade não está marcada com pendência para o paciente. Marque a especialidade na lista acima para abrir o Kanban."`,
          16,
          90,
          "Parent.Width - 32",
          40,
          { Size: 10, Color: "corTextoSuave", Visible: `!(${FLAG_SEL})` }
        ),

        // 2) novo tópico: descrição, prazo e envolvidos (múltipla escolha)
        lbl("lblTopicoPM", '"Novo tópico"', 16, 84, 300, 18, { Size: 9, Color: "corTextoSuave", Visible: visTopico }),
        entrada("txtTopicoPM", 16, 102, "Parent.Width - 370", 36, {
          HintText: '"Ex.: aguarda vaga em ILPI"',
          Visible: visTopico,
        }),
        lbl("lblPrazoPM", '"Prazo"', "Parent.Width - 342", 84, 160, 18, { Size: 9, Color: "corTextoSuave", Visible: visTopico }),
        datepicker("dpPrazoPM", "Blank()", "Parent.Width - 342", 102, 180, { Visible: visTopico }),
        botao("btnNovoTopicoPM", '"Incluir"', NOVO_TOPICO, "Parent.Width - 146", 102, 130, 36, { Visible: visTopico }),
        lbl("lblEnvPM", '"Envolvidos (marque um ou mais)"', 16, 146, 400, 18, { Size: 9, Color: "corTextoSuave", Visible: visTopico }),
        ...ESP.map(([cod, , nome, ab], i) =>
          caixa(
            `chkEnv${ab}PM`,
            `"${nome}"`,
            `"${cod}" in colEnvPM.Codigo`,
            `If("${cod}" in colEnvPM.Codigo, Remove(colEnvPM, LookUp(colEnvPM, Codigo = "${cod}")), Collect(colEnvPM, {Codigo: "${cod}"}))`,
            `16 + ${i} * 150`,
            164,
            144,
            32,
            { Size: 9, Visible: visTopico }
          )
        ),

        // 3) Kanban da especialidade selecionada
        c(
          "conKanbanPM",
          T.container,
          { ...pos(16, 208, "Parent.Width - 32", 300), Visible: FLAG_SEL, Fill: "Color.Transparent" },
          [
            ...colunaKanban("PLANEJADO", "Planejado", 0, null, "EM_ANDAMENTO"),
            ...colunaKanban("EM_ANDAMENTO", "Em andamento", 1, "PLANEJADO", "CONCLUIDO"),
            ...colunaKanban("CONCLUIDO", "Concluído", 2, "EM_ANDAMENTO", null),
          ],
          "ManualLayout"
        ),

        // 4) ao final: previsão de alta e, depois, o botão "Salvar plano"
        c("recSepDetPM", T.rect, { ...pos(16, 522, "Parent.Width - 32", 1), Fill: "corBorda" }),
        rotulo("lblPrevDetPM", '"Previsão de alta"', 16, 534, 200),
        datepicker("dpPrevPM", `${SEL}.PrevisaoAlta`, 16, 552, 200),
        botao("btnSalvarPlanoPM", '"Salvar plano"', SALVAR_PLANO, 232, 552, 160, 36, { Visible: "gPodePermanencia" }),
        lbl(
          "lblRevisaoPM",
          `If(IsBlank(${SEL}.UltimaRevisaoEm), "Ainda não revisado", "Revisado em " & Text(${SEL}.UltimaRevisaoEm, "dd/mm hh:mm") & " por " & ${SEL}.UltimaRevisaoPor)`,
          408,
          552,
          "Parent.Width - 424",
          36,
          { Size: 9, Color: "corTextoSuave" }
        ),
      ],
      { Visible: "!IsBlank(varPacPM) && !IsBlank(LookUp(colPermView, Title = varPacPM, Title))" }
    ),
    linha("conDicaPM", 40, [
      lbl("lblDicaPM", '"Clique em um paciente da lista para ver o plano e o Kanban das pendências."', 0, 0, 800, 36, {
        Color: "corTextoSuave",
        Visible: "IsBlank(varPacPM) || IsBlank(LookUp(colPermView, Title = varPacPM, Title))",
      }),
    ]),
  ];
  return telaRolagem(
    "scrPermanencia",
    "PM",
    "PERMANENCIA",
    '"Gestão da Permanência"',
    ATUALIZA,
    linhas,
    `If(IsBlank(varFiltroSetorPM), Set(varFiltroSetorPM, "TODOS")); If(IsBlank(varEspPM), Set(varEspPM, If(IsBlank(gEspecialidadeUsuario), "MEDICO", gEspecialidadeUsuario))); ${ENV_PADRAO("varEspPM")}`
  );
}
