// Tela: Histórico e Indicadores (sufixo HC)
//
// Período: os 2 × gDiasHistoricoCK plantões anteriores ao atual (o plantão em
// andamento fica de fora). Mesmas contas de indicadores() no protótipo.
import { B, PLANTAO, PLANTAO_ATUAL, telaCK, sep } from "./comum.mjs";
const { lbl, titulo, botaoSec, retangulo, entrada, galeria, html, imagem, linha, janela, CARD } = B;

// registros em 4 consultas (dois turnos × duas metades do período): cada uma
// fica abaixo do limite de linhas do Power Apps (500), sem mudar configuração
const CONSULTA_REG = (de, ate, turno) =>
  `Filter(ChecklistRegistros, InicioPlantao >= ${de} && InicioPlantao < ${ate} && Turno = "${turno}" && (Status = "FEITA" || Status = "NAO_REALIZADA"))`;

const ATUALIZA = `
Set(varPlantaoAtualHC, ${PLANTAO_ATUAL.trim()});
Set(varFimHC, varPlantaoAtualHC.Inicio);
Set(varMeioHC, DateAdd(varPlantaoAtualHC.Inicio, -12 * gDiasHistoricoCK, TimeUnit.Hours));
Set(varIniHC, DateAdd(varPlantaoAtualHC.Inicio, -24 * gDiasHistoricoCK, TimeUnit.Hours));
Refresh(ChecklistPlantoes);
Refresh(ChecklistRegistros);
ClearCollect(colPlantoesHC, Filter(ChecklistPlantoes, InicioPlantao >= varIniHC && InicioPlantao < varFimHC));
ClearCollect(colRegHC, ${CONSULTA_REG("varIniHC", "varMeioHC", "DIURNO")});
Collect(colRegHC, ${CONSULTA_REG("varMeioHC", "varFimHC", "DIURNO")});
Collect(colRegHC, ${CONSULTA_REG("varIniHC", "varMeioHC", "NOTURNO")});
Collect(colRegHC, ${CONSULTA_REG("varMeioHC", "varFimHC", "NOTURNO")});
// um item por plantão esperado (K = 1 é o anterior ao atual)
ClearCollect(
    colEsperadosHC,
    ForAll(
        Sequence(2 * gDiasHistoricoCK) As k,
        With(
            {n: If(varPlantaoAtualHC.Turno = "NOTURNO", 1, 0) - k.Value},
            With(
                {
                    dc: Text(DateAdd(varPlantaoAtualHC.Base, Int(n / 2), TimeUnit.Days), "yyyy-mm-dd"),
                    tn: If(Mod(n, 2) = 0, "DIURNO", "NOTURNO")
                },
                With(
                    {r: LookUp(colPlantoesHC, Title = dc & "|" & tn)},
                    {
                        K: k.Value,
                        Dia: Int(n / 2),
                        Chave: dc & "|" & tn,
                        ChaveData: dc,
                        Turno: tn,
                        RegId: r.ID,
                        Situacao: If(IsBlank(r), "SEM_REGISTRO", r.Status = "ENCERRADO", "ENCERRADO", "NAO_ENCERRADO"),
                        Pct: If(r.Status = "ENCERRADO", r.PctAdesao),
                        Responsavel: r.ResponsavelNome,
                        EncerradoPor: r.EncerradoPorNome,
                        NaoRealizadas: r.NaoRealizadas
                    }
                )
            )
        )
    )
);
ClearCollect(
    colCatHC,
    Filter(
        ForAll(
            tblCategoriasCK As cat,
            With(
                {rs: Filter(colRegHC, Categoria = cat.Codigo)},
                {Codigo: cat.Codigo, Rotulo: cat.Value, Total: CountRows(rs), Feitas: CountIf(rs, Status = "FEITA")}
            )
        ),
        Total > 0
    )
);
Set(varUltimaAtualizacao, Now())`;

const PCT = (expr) => `If(IsBlank(${expr}), "–", Text(${expr} * 100, "0") & "%")`;
const COR_ADESAO = (expr) => `If(IsBlank(${expr}), hexTextoSuave, ${expr} >= gMetaAdesaoCK, hexVerde, ${expr} >= gAlertaAdesaoCK, hexAmarelo, hexVermelho)`;

const KPIS = `
With(
    {
        enc: Filter(colEsperadosHC, Situacao = "ENCERRADO"),
        nFeitas: CountIf(colRegHC, Status = "FEITA"),
        nPrazo: CountIf(colRegHC, Status = "FEITA" && NoPrazo = "SIM")
    },
    With(
        {
            media: If(CountRows(enc) > 0, Average(enc, Pct)),
            mDia: If(CountIf(enc, Turno = "DIURNO") > 0, Average(Filter(enc, Turno = "DIURNO"), Pct)),
            mNoite: If(CountIf(enc, Turno = "NOTURNO") > 0, Average(Filter(enc, Turno = "NOTURNO"), Pct)),
            noPrazo: If(nFeitas > 0, nPrazo / nFeitas)
        },
        "<div style='display:flex;gap:10px;flex-wrap:wrap;font-family:Segoe UI,Arial,sans-serif'>" &
            ${CARD("Adesão média", PCT("media"), COR_ADESAO("media"), `"Diurno " & ${PCT("mDia")} & " · Noturno " & ${PCT("mNoite")} & " · meta " & Text(gMetaAdesaoCK * 100, "0") & "%"`)} &
            ${CARD("Plantões encerrados", `CountRows(enc) & " de " & CountRows(colEsperadosHC)`, "hexPrimaria", `CountIf(colEsperadosHC, Situacao = "NAO_ENCERRADO") & " não encerrados · " & CountIf(colEsperadosHC, Situacao = "SEM_REGISTRO") & " sem checklist"`)} &
            ${CARD("Feitas no prazo", PCT("noPrazo"), "hexPrimaria", `nPrazo & " de " & nFeitas & " tarefas feitas"`)} &
            ${CARD("Obrigatórias não realizadas", `CountIf(colRegHC, Status = "NAO_REALIZADA" && Obrigatoria)`, `If(CountIf(colRegHC, Status = "NAO_REALIZADA" && Obrigatoria) > 0, hexVermelho, hexVerde)`, '"com justificativa no encerramento"')} &
        "</div>"
    )
)`;

// colunas: um plantão por coluna, um painel por turno, mesma escala 0–100 %
const GRAFICO = `
With(
    {d0: Min(colEsperadosHC, Dia), nd: Max(colEsperadosHC, Dia) - Min(colEsperadosHC, Dia) + 1},
    "data:image/svg+xml;utf8," & EncodeUrl(
        "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " & (100 + nd * 33) & " 290' font-family='Segoe UI, Arial, sans-serif'>" &
        Concat(
            Table({T: "DIURNO", Y0: 16, Nome: "Diurno"}, {T: "NOTURNO", Y0: 150, Nome: "Noturno"}) As pn,
            "<text x='0' y='" & (pn.Y0 + 14) & "' font-size='13' font-weight='600' fill='" & hexTexto & "'>" & pn.Nome & "</text>" &
            Concat(
                Table({V: 0}, {V: 50}, {V: 100}) As g,
                "<line x1='90' x2='" & (90 + nd * 33) & "' y1='" & (pn.Y0 + 100 - g.V) & "' y2='" & (pn.Y0 + 100 - g.V) & "' stroke='" & hexTrilho & "' stroke-width='1'/>" &
                "<text x='84' y='" & (pn.Y0 + 104 - g.V) & "' font-size='11' text-anchor='end' fill='" & hexTextoSuave & "'>" & g.V & "%</text>"
            ) &
            "<line x1='90' x2='" & (90 + nd * 33) & "' y1='" & (pn.Y0 + 100 - Round(gMetaAdesaoCK * 100, 0)) & "' y2='" & (pn.Y0 + 100 - Round(gMetaAdesaoCK * 100, 0)) & "' stroke='" & hexTextoSuave & "' stroke-width='1'/>" &
            "<text x='" & (94 + nd * 33) & "' y='" & (pn.Y0 + 104 - Round(gMetaAdesaoCK * 100, 0)) & "' font-size='11' fill='" & hexTextoSuave & "'>meta</text>" &
            Concat(
                Filter(colEsperadosHC, Turno = pn.T) As e,
                With(
                    {x: 90 + (e.Dia - d0) * 33 + 5, h: Round(100 * Coalesce(e.Pct, 0), 0)},
                    If(
                        e.Situacao <> "ENCERRADO",
                        "<rect x='" & x & "' y='" & (pn.Y0 + 98) & "' width='22' height='2' fill='" & hexCinza & "'/>",
                        h <= 4,
                        "<rect x='" & x & "' y='" & (pn.Y0 + 100 - h) & "' width='22' height='" & h & "' fill='" & hexPrimaria & "'/>",
                        "<rect x='" & x & "' y='" & (pn.Y0 + 100 - h) & "' width='22' height='" & h & "' rx='4' fill='" & hexPrimaria & "'/>" &
                        "<rect x='" & x & "' y='" & (pn.Y0 + 104 - h) & "' width='22' height='" & (h - 4) & "' fill='" & hexPrimaria & "'/>"
                    )
                )
            )
        ) &
        Concat(
            Filter(colEsperadosHC, Turno = "DIURNO" && Mod(Dia - d0, 5) = 0) As e,
            "<text x='" & (90 + (e.Dia - d0) * 33 + 16) & "' y='282' font-size='11' text-anchor='middle' fill='" & hexTextoSuave & "'>" & Mid(e.ChaveData, 9, 2) & "/" & Mid(e.ChaveData, 6, 2) & "</text>"
        ) &
        "</svg>"
    )
)`;

const RANKING = `
With(
    {
        rk: FirstN(
            Sort(
                Filter(
                    AddColumns(
                        GroupBy(colRegHC, TarefaCodigo, Regs),
                        Titulo, First(Regs).TarefaTitulo,
                        Categoria, First(Regs).Categoria,
                        Total, CountRows(Regs),
                        NaoRealizadas, CountIf(Regs, Status = "NAO_REALIZADA"),
                        ForaPrazo, CountIf(Regs, Status = "FEITA" && NoPrazo = "NAO")
                    ),
                    NaoRealizadas + ForaPrazo > 0
                ),
                (NaoRealizadas + ForaPrazo) / Total,
                SortOrder.Descending
            ),
            10
        )
    },
    "<div style='font-family:Segoe UI,Arial,sans-serif;font-size:13px;color:#1A2330'>" &
    If(
        CountRows(rk) = 0,
        "<div style='color:#5A6573;padding:8px 0'>Nenhuma tarefa esquecida ou feita fora do prazo no período.</div>",
        "<table style='width:100%;border-collapse:collapse'>" &
        "<tr style='color:#5A6573;font-size:12px;text-align:left'><th style='padding:4px 6px'>Tarefa</th><th style='padding:4px 6px;text-align:right'>Não feita</th><th style='padding:4px 6px;text-align:right'>Fora do prazo</th><th style='padding:4px 6px;width:34%'>Com problema</th></tr>" &
        Concat(
            rk As r,
            With(
                {p: (r.NaoRealizadas + r.ForaPrazo) / r.Total},
                "<tr style='border-top:1px solid #E9EDF2'>" &
                "<td style='padding:6px'>" & r.Titulo & "<div style='font-size:11px;color:#5A6573'>" & LookUp(tblCategoriasCK, Codigo = r.Categoria, Value) & "</div></td>" &
                "<td style='padding:6px;text-align:right'>" & r.NaoRealizadas & "</td>" &
                "<td style='padding:6px;text-align:right'>" & r.ForaPrazo & "</td>" &
                "<td style='padding:6px'><div style='display:flex;align-items:center;gap:8px'>" &
                    "<div style='flex:1;height:10px;background:#E9EDF2;border-radius:5px'><div style='height:10px;border-radius:5px;background:#0B4F8A;width:" & Text(p * 100, "0") & "%'></div></div>" &
                    "<span style='width:72px;text-align:right'>" & Text(p * 100, "0") & "% de " & r.Total & "</span>" &
                "</div></td></tr>"
            )
        ) &
        "</table>"
    ) &
    "</div>"
)`;

const CATEGORIAS = `
"<div style='font-family:Segoe UI,Arial,sans-serif;font-size:13px;color:#1A2330'>" &
If(
    CountRows(colCatHC) = 0,
    "<div style='color:#5A6573;padding:8px 0'>Sem tarefas registradas no período.</div>",
    Concat(
        Sort(colCatHC, Feitas / Total, SortOrder.Ascending) As ct,
        With(
            {p: ct.Feitas / ct.Total},
            "<div style='display:flex;align-items:center;gap:10px;margin:7px 0'>" &
                "<div style='width:210px'>" & ct.Rotulo & "</div>" &
                "<div style='flex:1;height:12px;background:#E9EDF2;border-radius:6px'><div style='height:12px;border-radius:6px;background:#0B4F8A;width:" & Text(p * 100, "0") & "%'></div></div>" &
                "<div style='width:110px;text-align:right'>" & Text(p * 100, "0") & "% <span style='color:#5A6573;font-size:11px'>(" & ct.Feitas & "/" & ct.Total & ")</span></div>" &
            "</div>"
        )
    )
) &
"</div>"`;

export function telaHistorico() {
  const linhas = [
    linha("conKpiHC", 104, [html("htmKpiHC", KPIS, 0, 0, "Parent.Width", 104)]),
    linha("conGrafHC", 380, [
      retangulo("recGrafHC", 0, 0, "Parent.Width", 380),
      titulo("lblGrafHC", '"Adesão de cada plantão"', 16, 10, 600, 28),
      lbl(
        "lblGrafSubHC",
        `"Feitas ÷ (previstas − não se aplica), no encerramento. Traço cinza na base: plantão não encerrado. Linha: meta de " & Text(gMetaAdesaoCK * 100, "0") & "%. Os números de cada plantão estão na lista abaixo."`,
        16,
        38,
        "Parent.Width - 32",
        20,
        { Size: 9, Color: "corTextoSuave" }
      ),
      imagem("imgGrafHC", GRAFICO, 16, 64, "Parent.Width - 32", 300, { ImagePosition: "ImagePosition.Fit" }),
    ]),
    linha("conAnaliseHC", 470, [
      retangulo("recRankHC", 0, 0, "Parent.Width * 0.58 - 7", 470),
      titulo("lblRankHC", '"Tarefas mais esquecidas"', 16, 10, 500, 28),
      lbl("lblRankSubHC", '"Não feitas ou feitas fora do prazo ÷ vezes em que a tarefa foi registrada (10 piores)"', 16, 38, "Parent.Width * 0.58 - 40", 20, {
        Size: 9,
        Color: "corTextoSuave",
      }),
      html("htmRankHC", RANKING, 16, 62, "Parent.Width * 0.58 - 39", 400),
      retangulo("recCatHC", "Parent.Width * 0.58 + 7", 0, "Parent.Width * 0.42 - 7", 470),
      titulo("lblCatHC", '"Adesão por categoria"', "Parent.Width * 0.58 + 23", 10, 400, 28),
      lbl("lblCatSubHC", '"Feitas ÷ (feitas + não realizadas), da pior para a melhor"', "Parent.Width * 0.58 + 23", 38, "Parent.Width * 0.42 - 39", 20, {
        Size: 9,
        Color: "corTextoSuave",
      }),
      html("htmCatHC", CATEGORIAS, "Parent.Width * 0.58 + 23", 62, "Parent.Width * 0.42 - 39", 400),
    ]),
    linha("conListaHC", "60 + CountRows(colEsperadosHC) * 44 + 8", [
      retangulo("recListaHC", 0, 0, "Parent.Width", "Parent.Height"),
      titulo("lblListaHC", '"Plantões do período"', 16, 10, 500, 28),
      lbl("lblListaSubHC", '"Do mais recente para o mais antigo. “Abrir” mostra o checklist daquele plantão; “Cópia” mostra o texto guardado no encerramento."', 16, 36, "Parent.Width - 32", 20, {
        Size: 9,
        Color: "corTextoSuave",
      }),
      galeria(
        "galPlantoesHC",
        "Sort(colEsperadosHC, K)",
        16,
        60,
        "Parent.Width - 32",
        "CountRows(colEsperadosHC) * 44",
        44,
        [
          lbl("lblPlDataHC", `Text(DateValue(ThisItem.ChaveData), "ddd dd/mm") & " · " & If(ThisItem.Turno = "DIURNO", "Diurno", "Noturno")`, 0, 8, 190, 28, {
            Size: 10,
            FontWeight: "FontWeight.Semibold",
          }),
          lbl(
            "lblPlSitHC",
            `Switch(ThisItem.Situacao, "ENCERRADO", "Encerrado", "NAO_ENCERRADO", "Não encerrado", "Sem checklist")`,
            196,
            8,
            130,
            28,
            { Size: 10, Color: `Switch(ThisItem.Situacao, "ENCERRADO", corVerde, "NAO_ENCERRADO", corAmarelo, corTextoSuave)` }
          ),
          lbl("lblPlPctHC", PCT("ThisItem.Pct"), 330, 8, 70, 28, { Size: 11, FontWeight: "FontWeight.Semibold", Align: "Align.Right" }),
          lbl(
            "lblPlRespHC",
            `If(IsBlank(ThisItem.Responsavel), "", "Responsável: " & ThisItem.Responsavel) & If(IsBlank(ThisItem.EncerradoPor), "", " · encerrado por " & ThisItem.EncerradoPor) & If(Coalesce(ThisItem.NaoRealizadas, 0) > 0, " · " & ThisItem.NaoRealizadas & " não realizada(s)", "")`,
            420,
            8,
            "Parent.TemplateWidth - 650",
            28,
            { Size: 9, Color: "corTextoSuave" }
          ),
          botaoSec(
            "btnPlAbrirHC",
            '"Abrir"',
            `Set(varSeguirAtualCK, false);\nSet(varPlantaoCK, ${PLANTAO("ThisItem.ChaveData", "ThisItem.Turno").trim()});\nNavigate(scrChecklist, ScreenTransition.None)`,
            "Parent.TemplateWidth - 220",
            6,
            100,
            32,
            { Size: 9 }
          ),
          botaoSec("btnPlCopiaHC", '"Cópia"', "Set(varPlantaoVerHC, LookUp(colPlantoesHC, ID = ThisItem.RegId))", "Parent.TemplateWidth - 110", 6, 100, 32, {
            Size: 9,
            Visible: `ThisItem.Situacao = "ENCERRADO"`,
          }),
          sep("recSepHC"),
        ],
        { ShowScrollbar: false }
      ),
    ]),
  ];

  const copia = janela("conVerHC", "!IsBlank(varPlantaoVerHC)", 840, 600, [
    titulo("lblVerTitHC", `"Cópia do encerramento · " & varPlantaoVerHC.Title`, 16, 10, 700, 26),
    botaoSec("btnVerFecharHC", '"Fechar"', "Set(varPlantaoVerHC, Blank())", 736, 10, 88, 32, { Size: 10 }),
    entrada("txtVerHC", 16, 50, 808, 534, { Mode: "TextMode.MultiLine", Default: "varPlantaoVerHC.Snapshot", DisplayMode: "DisplayMode.View", Size: 10 }),
  ]);

  return telaCK(
    "scrHistorico",
    "HC",
    "HISTORICO",
    `"Histórico e Indicadores · últimos " & gDiasHistoricoCK & " dias"`,
    ATUALIZA,
    linhas,
    { onVisible: "Set(varPlantaoVerHC, Blank())", janelas: [copia] }
  );
}
