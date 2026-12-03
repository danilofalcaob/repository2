// Tela: Checklist do Plantão (sufixo CK)
//
// telaChecklist({ integrado: false }) → versão independente (só as listas do checklist)
// telaChecklist({ integrado: true })  → também lê Setores, Importacoes e PassagensPlantao
//                                       do Command Center e marca sozinha as tarefas com
//                                       verificação automática
import {
  B, PLANTAO_ATUAL, CHAVE_ATUAL, PLANTAO_ANTERIOR, PLANTAO_SEGUINTE, NOME_PLANTAO, PENDENTES, MONTA_ITENS, CARREGA_REG,
  PODE_MARCAR, PATCH_PLANTAO, ASSUMIR, ASSUMIR_SE_VAZIO, PATCH_REG, TEXTO_SITUACAO, COR_SITUACAO, COR_CATEGORIA,
  telaCK, sep,
} from "./comum.mjs";
const { lbl, titulo, botao, botaoSec, retangulo, entrada, galeria, html, alternador, linha, janela, rotulo, CARD } = B;

const RECALCULA = `${CARREGA_REG.trim()};\n${MONTA_ITENS.trim()}`;

// ---------------------------------------------------------------------------
// Verificação automática (só na versão integrada)
// ---------------------------------------------------------------------------
const EVIDENCIAS = `
ClearCollect(colSetoresRotinaCK, Filter(Setores, Ativo = true && ExigeNaRotina = true));
ClearCollect(colImpCK, Filter(Importacoes, ChaveData = varPlantaoCK.ChaveData && TipoGuia = "CENSO"));
ClearCollect(
    colMetasImpCK,
    Filter(
        Importacoes,
        TipoGuia = "METAS" &&
        ImportadoEm >= Date(Year(varPlantaoCK.Base), Month(varPlantaoCK.Base), 1) &&
        ImportadoEm < Date(Year(varPlantaoCK.Base), Month(varPlantaoCK.Base) + 1, 1)
    )
);
Set(varPassAntCK, LookUp(PassagensPlantao, Title = varPlantaoAntCK.Chave && Status = "CONCLUIDA"));
Set(varPassAtualCK, LookUp(PassagensPlantao, Title = varPlantaoCK.Chave));
ClearCollect(
    colEvidCK,
    ForAll(
        Table(
            {Codigo: "ROTINA_MANHA", Janela: "MANHA"},
            {Codigo: "ROTINA_TARDE", Janela: "TARDE"},
            {Codigo: "ROTINA_NOITE", Janela: "NOITE"},
            {Codigo: "ROTINA_MADRUGADA", Janela: "MADRUGADA"}
        ) As j,
        With(
            {imp: Filter(colImpCK, Janela = j.Janela), esp: CountRows(colSetoresRotinaCK)},
            {
                Codigo: j.Codigo,
                Ok: esp > 0 && CountRows(Filter(colSetoresRotinaCK, !(Codigo in imp.SetorCodigo))) = 0,
                Detalhe: esp & " de " & esp & " setores · última às " & Text(First(Sort(imp, ImportadoEm, SortOrder.Descending)).ImportadoEm, "hh:mm")
            }
        )
    )
);
Collect(
    colEvidCK,
    {
        Codigo: "PASSAGEM_RECEBIDA",
        Ok: !IsBlank(varPassAntCK),
        Detalhe: "recebida por " & varPassAntCK.RecebidoPorNome & " às " & Text(varPassAntCK.RecebidaEm, "hh:mm")
    },
    {
        Codigo: "PASSAGEM_REGISTRADA",
        Ok: !IsBlank(varPassAtualCK),
        Detalhe: "registrada por " & varPassAtualCK.PassadoPorNome & " às " & Text(varPassAtualCK.IniciadaEm, "hh:mm")
    },
    {
        Codigo: "METAS_MES",
        Ok: CountRows(colMetasImpCK) > 0,
        Detalhe: "importadas em " & Text(First(colMetasImpCK).ImportadoEm, "dd/mm") & " por " & First(colMetasImpCK).EnviadoPorNome
    }
);
If(
    ${PODE_MARCAR},
    With(
        {auto: Filter(colItensCK As i, i.Situacao in ${PENDENTES} && i.Auto <> "" && LookUp(colEvidCK, Codigo = i.Auto, Ok))},
        If(
            CountRows(auto) > 0,
            ForAll(auto As a, ${PATCH_REG("a", '"FEITA"', "LookUp(colEvidCK, Codigo = a.Auto, Detalhe)", "true").trim()});
            ${RECALCULA}
        )
    )
)`;

const ATUALIZA = (integrado) => `
// segue o relógio: na virada do plantão (07h e 19h) passa para o novo e fecha o que estava aberto
If(
    IsBlank(varPlantaoCK) || (varSeguirAtualCK && varPlantaoCK.Chave <> ${CHAVE_ATUAL}),
    Set(varPlantaoCK, ${PLANTAO_ATUAL.trim()});
    Set(varItemCK, Blank());
    Clear(colJustCK)
);
Set(varPlantaoAntCK, ${PLANTAO_ANTERIOR("varPlantaoCK").trim()});
Set(varPlantaoSegCK, ${PLANTAO_SEGUINTE("varPlantaoCK").trim()});
Refresh(ChecklistRegistros);
Refresh(ChecklistPlantoes);
ClearCollect(colTarefasCK, Filter(ChecklistTarefas, Ativo = true));
Set(varRegPlantaoCK, LookUp(ChecklistPlantoes, Title = varPlantaoCK.Chave));
Set(varRegAntCK, LookUp(ChecklistPlantoes, Title = varPlantaoAntCK.Chave));
${RECALCULA};${integrado ? "\n" + EVIDENCIAS.trim() + ";" : ""}
Set(varUltimaAtualizacao, Now())`;

// ---------------------------------------------------------------------------
// Expressões da tela
// ---------------------------------------------------------------------------
const ENCERRADO = `(!IsBlank(varRegPlantaoCK) && varRegPlantaoCK.Status = "ENCERRADO")`;

const ITENS = `
Sort(
    Filter(
        colItensCK,
        Switch(
            varFiltroCK,
            "AFAZER", Situacao in ${PENDENTES},
            "ATRASADAS", Situacao = "ATRASADA",
            "CONCLUIDAS", !(Situacao in ${PENDENTES}),
            true
        )
    ),
    Classif
)`;

// tarefas que viram "Não realizada" ao encerrar
const FINAIS = `Sort(Filter(colItensCK, Conta && UltimaChance && Situacao in ${PENDENTES}), Classif)`;
const NF = "CountRows(galFinaisCK.AllItems)";

const NUMEROS = (corpo) => `
With(
    {c: Filter(colItensCK, Conta)},
    With(
        {
            nPrev: CountRows(c),
            nFeitas: CountIf(c, Situacao = "FEITA"),
            nPrazo: CountIf(c, Situacao = "FEITA" && NoPrazo = "SIM"),
            nNsa: CountIf(c, Situacao = "NAO_SE_APLICA"),
            nNr: CountIf(c, Situacao = "NAO_REALIZADA"),
            nAtr: CountIf(c, Situacao = "ATRASADA"),
            nAgora: CountIf(c, Situacao = "AGORA"),
            nProg: CountIf(c, Situacao = "PROGRAMADA")
        },
        With(
            {pct: If(nPrev - nNsa > 0, nFeitas / (nPrev - nNsa), 0)},
            ${corpo.trim()}
        )
    )
)`;

const RESUMO_HTML = NUMEROS(`
"<div style='font-family:Segoe UI,Arial,sans-serif'>" &
    "<div style='display:flex;align-items:center;gap:14px;margin:2px 0 10px'>" &
        "<div style='flex:1;height:14px;border-radius:7px;background:#E9EDF2;overflow:hidden'>" &
            "<div style='height:14px;width:" & Text(pct * 100, "0") & "%;background:" & If(nAtr > 0 || nNr > 0, hexAmarelo, hexVerde) & "'></div>" &
        "</div>" &
        "<div style='font-size:14px;font-weight:600;color:#1A2330;white-space:nowrap'>" & nFeitas & " de " & (nPrev - nNsa) & " feitas · " & Text(pct * 100, "0") & "%</div>" &
    "</div>" &
    "<div style='display:flex;gap:10px;flex-wrap:wrap'>" &
        ${CARD("Atrasadas", "nAtr", "If(nAtr > 0, hexVermelho, hexTextoSuave)", '"prazo passou e não foi feita"')} &
        ${CARD("Fazer agora", "nAgora", "If(nAgora > 0, hexAmarelo, hexTextoSuave)", '"no horário ou sem horário fixo"')} &
        ${CARD("Programadas", "nProg", "hexPrimaria", '"ainda não chegou a hora"')} &
        ${CARD("Feitas", "nFeitas", "hexVerde", 'nPrazo & " no prazo"')} &
        ${CARD("Não se aplica", "nNsa", "hexCinza", '"fora da conta da adesão"')} &
        ${CARD("Não realizadas", "nNr", "If(nNr > 0, hexVermelho, hexTextoSuave)", '"registradas no encerramento"')} &
    "</div>" &
"</div>"`);

const SNAPSHOT = `
"CHECKLIST DO PLANTÃO DO NIR · " & LookUp(tblTurnosCK, Codigo = varPlantaoCK.Turno, Value) & " · " & Text(varPlantaoCK.Base, "dd/mm/yyyy") & Char(10) &
"Responsável: " & Coalesce(varRegPlantaoCK.ResponsavelNome, "–") & " · encerrado por " & gUsuarioNome & " em " & Text(Now(), "dd/mm hh:mm") & Char(10) &
"Adesão: " & Text(pct * 100, "0") & "% · " & nFeitas & " feitas (" & nPrazo & " no prazo) · " & nNsa & " não se aplica · " & nNr & " não realizadas" & Char(10) & Char(10) &
Concat(
    Sort(Filter(colItensCK, Conta), Classif) As i,
    "[" & Switch(i.Situacao, "FEITA", "x", "NAO_SE_APLICA", "–", " ") & "] " & If(i.Horario = "", "--:--", i.Horario) & " " & i.Titulo & " · " &
    LookUp(tblSituacoesCK, Codigo = i.Situacao, Value) &
    If(IsBlank(i.FeitaEm), "", " · " & Text(i.FeitaEm, "hh:mm") & " " & i.PorNome & If(i.NoPrazo = "NAO", " (fora do prazo)", "")) &
    If(IsBlank(i.Obs), "", " · " & i.Obs),
    Char(10)
) & Char(10) & Char(10) &
"PENDÊNCIAS PARA O PRÓXIMO PLANTÃO: " & If(IsBlank(Trim(txtPendProxCK.Text)), "nenhuma", Trim(txtPendProxCK.Text)) & Char(10) &
"OBSERVAÇÕES: " & If(IsBlank(Trim(txtObsPlantaoCK.Text)), "–", Trim(txtObsPlantaoCK.Text))`;

const ENCERRAR = `
If(
    CountRows(Filter(galFinaisCK.AllItems, Obrigatoria && IsBlank(Trim(txtJustCK.Text)))) > 0,
    Notify("Escreva a justificativa das tarefas obrigatórias que não foram feitas.", NotificationType.Error),
    ${ASSUMIR_SE_VAZIO.trim()};
    ForAll(galFinaisCK.AllItems As g, ${PATCH_REG("g", '"NAO_REALIZADA"', "Trim(g.txtJustCK.Text)").trim()});
    ${RECALCULA};
    ${NUMEROS(
      PATCH_PLANTAO(`
                Status: "ENCERRADO",
                EncerradoEm: Now(),
                EncerradoPorEmail: gUsuarioEmail,
                EncerradoPorNome: gUsuarioNome,
                Previstas: nPrev,
                Feitas: nFeitas,
                FeitasNoPrazo: nPrazo,
                NaoSeAplica: nNsa,
                NaoRealizadas: nNr,
                PctAdesao: pct,
                PendenciasProximo: Trim(txtPendProxCK.Text),
                Observacao: Trim(txtObsPlantaoCK.Text),
                Snapshot: ${SNAPSHOT.trim()}`)
    ).trim()};
    Clear(colJustCK);
    Notify("Plantão encerrado. Adesão: " & Text(varRegPlantaoCK.PctAdesao * 100, "0") & "%.", NotificationType.Success)
)`;

const REABRIR = `
${PATCH_PLANTAO(`Status: "ABERTO"`).trim()};
Notify("Plantão reaberto. Ao terminar as correções, encerre de novo.", NotificationType.Information)`;

const AVISO_PODE = `
Notify(
    If(
        !gEhNIR, "Só o perfil NIR marca as tarefas. Seu perfil: " & gPerfil & ".",
        varPlantaoCK.Inicio > Now(), "Este plantão ainda não começou.",
        "Este plantão já foi encerrado. O gestor do checklist pode reabrir."
    ),
    NotificationType.Warning
)`;

// depois de gravar, o recálculo fica num botão oculto (um só lugar para manter)
const RECALC = "Select(btnRecalcCK)";
const MARCAR = (i, status, obs) => `${ASSUMIR_SE_VAZIO.trim()};\n${PATCH_REG(i, status, obs).trim()};\n${RECALC}`;

const IR_PARA = (plantao) => `
Set(varPlantaoCK, ${plantao.trim()});
Set(varSeguirAtualCK, varPlantaoCK.Chave = ${CHAVE_ATUAL});
Set(varItemCK, Blank());
Clear(colJustCK);
Select(btnAtualizarCK)`;

// ---------------------------------------------------------------------------
export function telaChecklist({ integrado = false } = {}) {
  const linhas = [
    // ---------------- faixa do plantão
    linha("conPlantaoCK", 96, [
      retangulo("recPlantaoCK", 0, 0, "Parent.Width", 96, { Fill: "corPrimariaClara", BorderColor: "corPrimaria" }),
      lbl("lblPlantaoCK", `"Plantão " & ${NOME_PLANTAO("varPlantaoCK")} & If(varSeguirAtualCK, "  ·  plantão atual", "")`, 16, 8, "Parent.Width - 560", 30, {
        Size: 15,
        FontWeight: "FontWeight.Semibold",
      }),
      lbl(
        "lblRespCK",
        `If(
            IsBlank(varRegPlantaoCK), "Ninguém assumiu este plantão no checklist ainda.",
            "Responsável: " & varRegPlantaoCK.ResponsavelNome & " · assumiu às " & Text(varRegPlantaoCK.AssumidoEm, "hh:mm")
        ) & If(${ENCERRADO}, "  ·  encerrado por " & varRegPlantaoCK.EncerradoPorNome & " em " & Text(varRegPlantaoCK.EncerradoEm, "dd/mm hh:mm"), "")`,
        16,
        40,
        "Parent.Width - 560",
        22,
        { Size: 10, Color: "corTextoSuave" }
      ),
      lbl(
        "lblDicaCK",
        `If(!gEhNIR, "Você está no modo consulta (perfil " & gPerfil & ").", ${ENCERRADO}, "Plantão encerrado: só consulta.", "Clique no círculo para marcar a tarefa como feita. Em Detalhes: instruções, observação e “não se aplica”.")`,
        16,
        64,
        "Parent.Width - 560",
        22,
        { Size: 9, Color: "corTextoSuave" }
      ),
      botaoSec("btnAntCK", '"◀ Anterior"', IR_PARA(PLANTAO_ANTERIOR("varPlantaoCK")), "Parent.Width - 536", 12, 120, 34, { Size: 10 }),
      botaoSec("btnAtualCK", '"Plantão atual"', IR_PARA(PLANTAO_ATUAL), "Parent.Width - 408", 12, 130, 34, {
        Size: 10,
        DisplayMode: "If(varSeguirAtualCK, DisplayMode.Disabled, DisplayMode.Edit)",
      }),
      botaoSec("btnSegCK", '"Próximo ▶"', IR_PARA(PLANTAO_SEGUINTE("varPlantaoCK")), "Parent.Width - 270", 12, 120, 34, {
        Size: 10,
        DisplayMode: "If(varPlantaoSegCK.Inicio > Now(), DisplayMode.Disabled, DisplayMode.Edit)",
      }),
      botao(
        "btnAssumirCK",
        `If(IsBlank(varRegPlantaoCK), "Assumir o plantão", "Assumir no lugar")`,
        `${ASSUMIR.trim()};\nNotify("Você é o responsável pelo checklist deste plantão.", NotificationType.Success)`,
        "Parent.Width - 536",
        54,
        250,
        34,
        {
          Size: 10,
          Visible: `${PODE_MARCAR} && (IsBlank(varRegPlantaoCK) || varRegPlantaoCK.ResponsavelEmail <> gUsuarioEmail)`,
        }
      ),
      botaoSec("btnVerSnapCK", '"Ver a cópia do encerramento"', "Set(varVerSnapCK, true)", "Parent.Width - 270", 54, 250, 34, {
        Size: 10,
        Visible: ENCERRADO,
      }),
    ]),

    // ---------------- aviso do plantão anterior
    linha(
      "conAvisoCK",
      58,
      [
        retangulo("recAvisoCK", 0, 0, "Parent.Width", 58, {
          Fill: `If(IsBlank(varRegAntCK) || varRegAntCK.Status <> "ENCERRADO", RGBA(198, 40, 40, 0.07), RGBA(183, 121, 31, 0.09))`,
          BorderColor: `If(IsBlank(varRegAntCK) || varRegAntCK.Status <> "ENCERRADO", corVermelho, corAmarelo)`,
        }),
        lbl(
          "lblAvisoCK",
          `If(
              IsBlank(varRegAntCK) || varRegAntCK.Status <> "ENCERRADO",
              "O plantão anterior (" & ${NOME_PLANTAO("varPlantaoAntCK")} & ") não foi encerrado no checklist.",
              "Pendências deixadas pelo plantão anterior (" & varRegAntCK.EncerradoPorNome & "): " & varRegAntCK.PendenciasProximo
          )`,
          16,
          4,
          "Parent.Width - 300",
          50,
          { Size: 10 }
        ),
        botaoSec("btnAvisoCK", '"Abrir o plantão anterior"', IR_PARA(PLANTAO_ANTERIOR("varPlantaoCK")), "Parent.Width - 266", 12, 250, 34, {
          Size: 10,
          Visible: `gEhNIR && (IsBlank(varRegAntCK) || varRegAntCK.Status <> "ENCERRADO")`,
        }),
      ],
      { Visible: `IsBlank(varRegAntCK) || varRegAntCK.Status <> "ENCERRADO" || !IsBlank(Trim(varRegAntCK.PendenciasProximo))` }
    ),

    // ---------------- resumo
    linha("conResumoCK", 126, [html("htmResumoCK", RESUMO_HTML, 0, 0, "Parent.Width", 126)]),

    // ---------------- lista de tarefas
    linha("conListaCK", `56 + Max(1, CountRows(${ITENS.trim()})) * 64 + 12`, [
      retangulo("recListaCK", 0, 0, "Parent.Width", "Parent.Height"),
      titulo("lblListaCK", '"Tarefas do plantão"', 16, 12, 260, 28),
      alternador("btnFTodasCK", `"Todas (" & CountRows(colItensCK) & ")"`, `varFiltroCK = "TODAS"`, `Set(varFiltroCK, "TODAS")`, "Parent.Width - 616", 12, 140, 32),
      alternador("btnFAFazerCK", `"A fazer (" & CountIf(colItensCK, Situacao in ${PENDENTES}) & ")"`, `varFiltroCK = "AFAZER"`, `Set(varFiltroCK, "AFAZER")`, "Parent.Width - 468", 12, 140, 32),
      alternador("btnFAtrasCK", `"Atrasadas (" & CountIf(colItensCK, Situacao = "ATRASADA") & ")"`, `varFiltroCK = "ATRASADAS"`, `Set(varFiltroCK, "ATRASADAS")`, "Parent.Width - 320", 12, 140, 32),
      alternador("btnFConclCK", `"Concluídas (" & CountIf(colItensCK, !(Situacao in ${PENDENTES})) & ")"`, `varFiltroCK = "CONCLUIDAS"`, `Set(varFiltroCK, "CONCLUIDAS")`, "Parent.Width - 172", 12, 156, 32),
      lbl("lblVazioCK", `If(CountRows(colItensCK) = 0, "Nenhuma tarefa cadastrada para este plantão. Veja a tela Tarefas da rotina.", "Nenhuma tarefa neste filtro.")`, 16, 60, 600, 40, {
        Size: 10,
        Color: "corTextoSuave",
        Visible: "CountRows(galItensCK.AllItems) = 0",
      }),
      galeria(
        "galItensCK",
        ITENS,
        8,
        52,
        "Parent.Width - 16",
        `CountRows(${ITENS.trim()}) * 64`,
        64,
        [
          retangulo("recCatCK", 0, 10, 5, 44, { Fill: COR_CATEGORIA("ThisItem"), BorderThickness: 0 }),
          botao(
            "btnCheckCK",
            `Switch(ThisItem.Situacao, "FEITA", "✓", "NAO_SE_APLICA", "–", "NAO_REALIZADA", "✕", "")`,
            `
            If(
                !${PODE_MARCAR}, ${AVISO_PODE.trim()},
                ThisItem.Situacao = "FEITA" || ThisItem.Situacao = "NAO_SE_APLICA",
                ${PATCH_REG("ThisItem", '"PENDENTE"', '""').trim()};
                ${RECALC},
                ${MARCAR("ThisItem", '"FEITA"', "ThisItem.Obs")}
            )`,
            16,
            12,
            40,
            40,
            {
              Size: 16,
              Fill: `Switch(ThisItem.Situacao, "FEITA", corVerde, "NAO_SE_APLICA", corCinza, "NAO_REALIZADA", corVermelho, Color.White)`,
              HoverFill: `Switch(ThisItem.Situacao, "FEITA", corVerde, "NAO_SE_APLICA", corCinza, "NAO_REALIZADA", corVermelho, corPrimariaClara)`,
              PressedFill: "corPrimariaClara",
              Color: "Color.White",
              HoverColor: "Color.White",
              BorderColor: COR_SITUACAO("ThisItem"),
              BorderThickness: 2,
              RadiusTopLeft: 20,
              RadiusTopRight: 20,
              RadiusBottomLeft: 20,
              RadiusBottomRight: 20,
              Tooltip: `If(ThisItem.Situacao = "FEITA" || ThisItem.Situacao = "NAO_SE_APLICA", "Desfazer", "Marcar como feita")`,
            }
          ),
          lbl("lblHoraCK", `If(ThisItem.Horario = "", "—", ThisItem.Horario)`, 68, 10, 64, 26, { Size: 13, FontWeight: "FontWeight.Semibold" }),
          lbl("lblPrazoCK", `If(ThisItem.Horario = "", "", "até " & Text(ThisItem.Prazo, "hh:mm"))`, 68, 34, 64, 20, { Size: 8, Color: "corTextoSuave" }),
          lbl("lblTituloItemCK", `ThisItem.Titulo & If(ThisItem.Obrigatoria, "", "  (opcional)")`, 136, 8, "Parent.TemplateWidth - 560", 26, {
            Size: 11,
            FontWeight: "FontWeight.Semibold",
          }),
          lbl(
            "lblSubCK",
            `LookUp(tblCategoriasCK, Codigo = ThisItem.Categoria, Value) & Switch(ThisItem.Frequencia, "SEMANAL", " · semanal", "MENSAL", " · mensal, até o dia " & ThisItem.DiaMes, "")${
              integrado ? ` & If(ThisItem.Auto <> "", " · verificação automática", "")` : ""
            }`,
            136,
            34,
            "Parent.TemplateWidth - 560",
            20,
            { Size: 9, Color: "corTextoSuave" }
          ),
          lbl("lblSitCK", TEXTO_SITUACAO("ThisItem"), "Parent.TemplateWidth - 416", 6, 296, 52, {
            Size: 10,
            Align: "Align.Right",
            Color: COR_SITUACAO("ThisItem"),
            FontWeight: `If(ThisItem.Situacao = "ATRASADA" || ThisItem.Situacao = "AGORA", FontWeight.Semibold, FontWeight.Normal)`,
          }),
          botaoSec("btnDetCK", '"Detalhes"', "Set(varItemCK, ThisItem);\nReset(txtObsItemCK)", "Parent.TemplateWidth - 108", 14, 100, 36, { Size: 10 }),
          sep("recSepCK"),
        ],
        { ShowScrollbar: false }
      ),
    ]),

    // ---------------- encerramento (perfil NIR, plantão aberto)
    linha(
      "conEncerrarCK",
      `${NF} * 52 + 252`,
      [
        retangulo("recEncerrarCK", 0, 0, "Parent.Width", "Parent.Height"),
        titulo("lblEncerrarCK", '"Encerrar o plantão"', 16, 10, 400, 28),
        lbl(
          "lblEncerrarDicaCK",
          `If(
              ${NF} = 0,
              "Nenhuma tarefa pendente. Escreva o que fica para o próximo plantão e encerre.",
              ${NF} & " tarefa(s) ainda pendente(s) serão registradas como “Não realizada”. As obrigatórias precisam de justificativa."
          )`,
          16,
          38,
          "Parent.Width - 32",
          22,
          { Size: 10, Color: "corTextoSuave" }
        ),
        galeria(
          "galFinaisCK",
          FINAIS,
          16,
          64,
          "Parent.Width - 32",
          `CountRows(${FINAIS}) * 52`,
          52,
          [
            lbl(
              "lblFinalCK",
              `If(ThisItem.Horario = "", "", ThisItem.Horario & " · ") & ThisItem.Titulo & If(ThisItem.Obrigatoria, "  (obrigatória)", "  (opcional)")`,
              0,
              10,
              "Parent.TemplateWidth * 0.45",
              30,
              { Size: 10, Color: `If(ThisItem.Obrigatoria, corVermelho, corTexto)` }
            ),
            // o texto fica guardado em colJustCK: a atualização a cada 60 s recria a lista sem apagar o que foi digitado
            entrada("txtJustCK", "Parent.TemplateWidth * 0.45 + 8", 8, "Parent.TemplateWidth * 0.55 - 8", 36, {
              Default: "LookUp(colJustCK, Chave = ThisItem.Chave, Texto)",
              DelayOutput: true,
              OnChange: `
              If(
                  IsBlank(LookUp(colJustCK, Chave = ThisItem.Chave)),
                  Collect(colJustCK, {Chave: ThisItem.Chave, Texto: Self.Text}),
                  Patch(colJustCK, LookUp(colJustCK, Chave = ThisItem.Chave), {Texto: Self.Text})
              )`,
              HintText: `If(ThisItem.Obrigatoria, "Por que não foi feita? (obrigatório)", "Por que não foi feita? (opcional)")`,
            }),
          ],
          { ShowScrollbar: false }
        ),
        rotulo("lblPendProxCK", '"Pendências para o próximo plantão"', 16, `72 + ${NF} * 52`, 400),
        entrada("txtPendProxCK", 16, `92 + ${NF} * 52`, "Parent.Width / 2 - 24", 80, {
          Mode: "TextMode.MultiLine",
          Default: "varRegPlantaoCK.PendenciasProximo",
        }),
        rotulo("lblObsPlantaoCK", '"Observações do plantão"', "Parent.Width / 2 + 8", `72 + ${NF} * 52`, 400),
        entrada("txtObsPlantaoCK", "Parent.Width / 2 + 8", `92 + ${NF} * 52`, "Parent.Width / 2 - 24", 80, {
          Mode: "TextMode.MultiLine",
          Default: "varRegPlantaoCK.Observacao",
        }),
        botao("btnEncerrarCK", '"Encerrar o plantão"', ENCERRAR, 16, `188 + ${NF} * 52`, 220, 44, {
          DisplayMode: `If(${PODE_MARCAR}, DisplayMode.Edit, DisplayMode.Disabled)`,
        }),
        lbl(
          "lblEncerrarRodapeCK",
          '"Ao encerrar, uma cópia em texto do checklist fica guardada e as pendências aparecem para o próximo plantão. Só o gestor do checklist reabre."',
          252,
          `188 + ${NF} * 52`,
          "Parent.Width - 268",
          44,
          { Size: 9, Color: "corTextoSuave" }
        ),
      ],
      { Visible: `gEhNIR && !${ENCERRADO}` }
    ),

    // ---------------- plantão encerrado
    linha(
      "conEncerradoCK",
      70,
      [
        retangulo("recEncerradoCK", 0, 0, "Parent.Width", 70),
        lbl(
          "lblEncerradoCK",
          `"Plantão encerrado por " & varRegPlantaoCK.EncerradoPorNome & " em " & Text(varRegPlantaoCK.EncerradoEm, "dd/mm hh:mm") & " · adesão " & Text(varRegPlantaoCK.PctAdesao * 100, "0") & "%" & Char(10) & "Pendências para o próximo plantão: " & Coalesce(varRegPlantaoCK.PendenciasProximo, "nenhuma")`,
          16,
          6,
          "Parent.Width - 300",
          58,
          { Size: 10 }
        ),
        botaoSec("btnReabrirCK", '"Reabrir o plantão"', REABRIR, "Parent.Width - 216", 18, 200, 34, { Size: 10, Visible: "gGestorCK" }),
      ],
      { Visible: ENCERRADO }
    ),
  ];

  // ---------------- janela: detalhes da tarefa
  const detalhes = janela("conItemCK", "!IsBlank(varItemCK)", 780, 560, [
    titulo("lblItemTitCK", "varItemCK.Titulo", 20, 14, 640, 30, { Size: 15 }),
    botaoSec("btnItemFecharCK", '"Fechar"', "Set(varItemCK, Blank())", 672, 14, 88, 32, { Size: 10 }),
    lbl(
      "lblItemSubCK",
      `LookUp(tblCategoriasCK, Codigo = varItemCK.Categoria, Value) & " · " &
      If(varItemCK.Horario = "", "sem horário fixo", "às " & varItemCK.Horario & ", prazo até " & Text(varItemCK.Prazo, "hh:mm")) & " · " &
      Switch(varItemCK.Frequencia, "SEMANAL", "semanal", "MENSAL", "mensal, até o dia " & varItemCK.DiaMes, "todo plantão") & " · " &
      If(varItemCK.Obrigatoria, "obrigatória", "opcional")`,
      20,
      46,
      740,
      22,
      { Size: 10, Color: "corTextoSuave" }
    ),
    lbl("lblItemSitCK", TEXTO_SITUACAO("varItemCK"), 20, 70, 740, 24, { Size: 11, FontWeight: "FontWeight.Semibold", Color: COR_SITUACAO("varItemCK") }),
    rotulo("lblItemComoCK", '"Como fazer"', 20, 102, 300),
    lbl(
      "lblItemInstrCK",
      `Coalesce(varItemCK.Instrucoes, "Sem instruções cadastradas.") &
      If(IsBlank(varItemCK.Guia), "", Char(10) & Char(10) & "Onde: " & varItemCK.Guia)${
        integrado
          ? ` &
      If(varItemCK.Auto = "", "", Char(10) & Char(10) & "Verificação automática: " & LookUp(tblVerificacoesCK, Codigo = varItemCK.Auto, Value) & ". O app marca sozinho quando o Command Center mostra a tarefa cumprida.")`
          : ""
      }`,
      20,
      122,
      740,
      210,
      { Size: 10, VerticalAlign: "VerticalAlign.Top", Fill: "corFundo", PaddingLeft: 10, PaddingRight: 10, PaddingTop: 8, PaddingBottom: 8 }
    ),
    rotulo("lblItemObsCK", '"Observação (obrigatória para marcar “não se aplica” em tarefa obrigatória)"', 20, 344, 740),
    entrada("txtObsItemCK", 20, 364, 740, 90, { Mode: "TextMode.MultiLine", Default: "varItemCK.Obs" }),
    botao("btnItemFeitaCK", '"Marcar como feita"', `${MARCAR("varItemCK", '"FEITA"', "Trim(txtObsItemCK.Text)")};\nSet(varItemCK, Blank())`, 20, 474, 200, 44, {
      Fill: "corVerde",
      HoverFill: "corVerde",
      DisplayMode: `If(${PODE_MARCAR} && varItemCK.Situacao <> "FEITA", DisplayMode.Edit, DisplayMode.Disabled)`,
    }),
    botaoSec(
      "btnItemNsaCK",
      '"Não se aplica"',
      `
      If(
          varItemCK.Obrigatoria && IsBlank(Trim(txtObsItemCK.Text)),
          Notify("Tarefa obrigatória: escreva na observação por que não se aplica neste plantão.", NotificationType.Error),
          ${MARCAR("varItemCK", '"NAO_SE_APLICA"', "Trim(txtObsItemCK.Text)")};
          Set(varItemCK, Blank())
      )`,
      232,
      474,
      170,
      44,
      { DisplayMode: `If(${PODE_MARCAR} && varItemCK.Situacao <> "NAO_SE_APLICA", DisplayMode.Edit, DisplayMode.Disabled)` }
    ),
    botaoSec("btnItemObsCK", '"Salvar só a observação"', `${MARCAR("varItemCK", "varItemCK.Status", "Trim(txtObsItemCK.Text)")};\nSet(varItemCK, Blank())`, 414, 474, 190, 44, {
      DisplayMode: `If(${PODE_MARCAR}, DisplayMode.Edit, DisplayMode.Disabled)`,
    }),
    botaoSec("btnItemDesfazerCK", '"Desfazer"', `${PATCH_REG("varItemCK", '"PENDENTE"', '""').trim()};\n${RECALC};\nSet(varItemCK, Blank())`, 616, 474, 144, 44, {
      Visible: `varItemCK.Status <> "PENDENTE"`,
      DisplayMode: `If(${PODE_MARCAR}, DisplayMode.Edit, DisplayMode.Disabled)`,
      Color: "corVermelho",
      BorderColor: "corVermelho",
      HoverColor: "corVermelho",
    }),
  ]);

  // ---------------- janela: cópia do encerramento
  const copia = janela("conSnapCK", "varVerSnapCK && !IsBlank(varRegPlantaoCK)", 840, 600, [
    titulo("lblSnapTitCK", `"Cópia do encerramento · " & ${NOME_PLANTAO("varPlantaoCK")}`, 16, 10, 700, 26),
    botaoSec("btnSnapFecharCK", '"Fechar"', "Set(varVerSnapCK, false)", 736, 10, 88, 32, { Size: 10 }),
    entrada("txtSnapCK", 16, 50, 808, 534, { Mode: "TextMode.MultiLine", Default: "varRegPlantaoCK.Snapshot", DisplayMode: "DisplayMode.View", Size: 10 }),
  ]);

  return telaCK("scrChecklist", "CK", "CHECKLIST", `"Checklist do Plantão"${integrado ? ' & "  ·  integrado ao Command Center"' : ""}`, ATUALIZA(integrado), linhas, {
    onVisible: "Set(varItemCK, Blank());\nSet(varVerSnapCK, false)",
    janelas: [B.botao("btnRecalcCK", '"Recalcular"', RECALCULA, 0, 0, 10, 10, { Visible: false }), detalhes, copia],
  });
}
