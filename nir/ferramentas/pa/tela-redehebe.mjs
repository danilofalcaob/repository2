// Guia: Rede Hebe (sufixo RH)
// Inserção de pacientes oncológicos na regulação estadual (Portal CROSS) para a oncologia
// ambulatorial. O formulário avalia o caso pelo protocolo (CID, especialidade, confirmação
// diagnóstica, regras especiais, documentação) e o NIR acompanha: em preparo → inserido no
// CROSS → (devolvido → reinserido) → consulta agendada → atendido.
//
// As tabelas do protocolo (tblHebe*) são geradas de nir/dados/rede-hebe-protocolo.json por
// ferramentas/gerar-rede-hebe.mjs; a mesma regra de avaliação está em prototipo/logica.js
// (hebeAvaliar), testada em ferramentas/testar-importacao.mjs.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as B from "./base.mjs";
const { lbl, titulo, botao, botaoSec, retangulo, dropdown, entrada, galeria, html, c, T, pos, SIGLA, CARD, alternador, caixa, datepicker, rotulo, telaManual, janela } = B;

const PROT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "..", "dados", "rede-hebe-protocolo.json"), "utf8"));
const htmlTxt = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, '""').replace(/'/g, "&#39;");

const ATIVOS = ["EM_PREPARO", "INSERIDO", "DEVOLVIDO", "AGENDADO"];
const CARREGA = `
ClearCollect(colHebe, Filter(RedeHebe, ${ATIVOS.map((s) => `Status = "${s}"`).join(" || ")}));
ClearCollect(colHebeHist, Filter(RedeHebe, AtualizadoEm >= DateAdd(Today(), -90, TimeUnit.Days)))`;

const ATUALIZA = `
Refresh(RedeHebe);
Refresh(Internacoes);
ClearCollect(colInternados, Filter(Internacoes, Status = "INTERNADO"));
${CARREGA.trim()};
Set(varUltimaAtualizacao, Now())`;

// ---------------------------------------------------------------------------
// Avaliação pelo protocolo (mesma regra de NIR.hebeAvaliar em prototipo/logica.js)
// Devolve {Cid, Res, PendT, Pend, Compat, CritOrient}.
// ---------------------------------------------------------------------------
const PENDENCIAS = [
  ["Informe o CID com 4 dígitos (ex.: C50.9)", "!completo"],
  ["Confirme que o CID é do sítio primário (as regras não valem para metástases)", "!varHebeSitio"],
  ["Escolha a especialidade", "IsBlank(esp.Codigo)"],
  ["O CID não consta da agenda desta especialidade no CROSS", "!IsBlank(esp.Codigo) && okC && !(esp.Codigo in compat.Esp)"],
  ["Informe como o diagnóstico foi confirmado", "IsBlank(conf)"],
  ["Escolha o critério da regra especial", `conf = "IMAGEM_LAB" && esp.TemRegra && IsBlank(crit.Codigo)`],
  [`"Obrigatório: " & esp.Requisito`, `conf = "IMAGEM_LAB" && !IsBlank(esp.Requisito) && !varHebeReq`, true],
  ["Preencher a ficha de solicitação no Portal CROSS (Ambulatorial > Regulação)", "!varHebeFicha"],
  [`If(conf = "IMAGEM_LAB", "Anexar os exames de imagem/laboratoriais do critério", "Anexar o laudo anatomopatológico")`, "!varHebeDoc", true],
];

const AVALIA = `
With(
    {
        cidN: Upper(Substitute(Substitute(Trim(txtCidRH.Text), ".", ""), " ", "")),
        esp: drpEspRH.Selected,
        conf: varHebeConf
    },
    With(
        {okC: IsMatch(cidN, "[A-Z][0-9]{2}[0-9]?"), quatro: Len(cidN) = 4},
        With(
            {
                ini: If(okC, Find(Left(cidN, 1), "ABCDEFGHIJKLMNOPQRSTUVWXYZ") * 1000 + Value(Mid(cidN, 2, 2)) * 10 + If(quatro, Value(Right(cidN, 1)), 0), -100),
                crit: If(conf = "IMAGEM_LAB" && !IsBlank(esp.Codigo), LookUp(tblHebeCriterios, Codigo = drpCritRH.Selected.Codigo && Esp = esp.Codigo))
            },
            With(
                {
                    fim: If(okC && !quatro, ini + 9, ini),
                    completo: okC && (quatro || cidN in tblHebeCidSemSub.Value)
                },
                With(
                    {
                        compat: Filter(tblHebeCid, okC && Ini <= fim && Fim >= ini),
                        onco: okC && CountRows(Filter(tblHebeOnco, Ini <= fim && Fim >= ini)) > 0
                    },
                    With(
                        {
                            pend: Filter(
                                Table(
${PENDENCIAS.map(([t, cond, expr]) => `                                    {T: ${expr ? t : `"${t}"`}, On: ${cond}}`).join(",\n")}
                                ),
                                On
                            )
                        },
                        {
                            Cid: If(okC, If(quatro, Left(cidN, 3) & "." & Right(cidN, 1), cidN), Trim(txtCidRH.Text)),
                            Res: If(
                                !okC, "PENDENTE",
                                !onco, "NAO_ONCOLOGICO",
                                crit.Resultado = "SECUNDARIO", "SECUNDARIO",
                                conf = "SEM", "INVESTIGAR",
                                conf = "IMAGEM_LAB" && !IsBlank(esp.Codigo) && !esp.TemRegra, "INVESTIGAR",
                                CountRows(pend) = 0, "ELEGIVEL",
                                "PENDENTE"
                            ),
                            PendT: pend,
                            Pend: Concat(pend, T, "; "),
                            Compat: Concat(Filter(tblHebeEspecialidades, Codigo in compat.Esp), Value, " · "),
                            CritOrient: crit.Orientacao
                        }
                    )
                )
            )
        )
    )
)`;

const ORIENTA = (a) => `Switch(
    ${a}.Res,
    "ELEGIVEL", "Inserir no Portal CROSS (Ambulatorial > Regulação) com a ficha, o CID " & ${a}.Cid & " e " & If(varHebeConf = "AP", "o laudo anatomopatológico", "os exames do critério da regra especial") & ".",
    "PENDENTE", "Ainda não inserir: resolva as pendências abaixo.",
    "SECUNDARIO", ${a}.CritOrient,
    "INVESTIGAR", If(varHebeConf = "SEM", "Sem confirmação diagnóstica: não inserir. Completar a investigação (biópsia) e reavaliar.", "Esta especialidade não tem regra especial: sem anatomopatológico, não inserir. Completar a investigação (biópsia)."),
    "CID fora dos grupos oncológicos (C00–C97, D00–D09, D37–D48): o caso não é da Rede Hebe."
)`;

const HTML_RESULTADO = `
With(
    {a: ${AVALIA.trim()}},
    With(
        {r: LookUp(tblHebeResultados, Codigo = a.Res)},
        "<div style='font-family:Segoe UI,Arial,sans-serif;font-size:12px;color:#1A2330'>" &
        "<div style='padding:8px 10px;border-radius:8px;background:" & r.Fundo & ";border-left:5px solid " & r.Hex & "'>" &
        "<div style='font-size:14px;font-weight:600;color:" & r.Hex & "'>" & r.Value & "</div>" &
        "<div style='margin-top:2px'>" & ${ORIENTA("a")} & "</div></div>" &
        If(
            a.Res = "PENDENTE" && CountRows(a.PendT) > 0,
            "<ul style='margin:6px 0 0 18px;padding:0'>" & Concat(a.PendT, "<li>" & T & "</li>") & "</ul>",
            ""
        ) &
        "<div style='margin-top:6px;color:#5A6573'>CID " & Substitute(a.Cid, "<", "&lt;") & " · especialidades que aceitam este CID no CROSS: " & If(IsBlank(a.Compat), "nenhuma", a.Compat) & "</div>" &
        "</div>"
    )
)`;

// ---------------------------------------------------------------------------
// Ações sobre o caso (com histórico em texto)
// ---------------------------------------------------------------------------
const ACAO = (campos, rotuloAcao, msg) => `
With(
    {id: ThisItem.ID, reg: ThisItem},
    Patch(
        RedeHebe,
        LookUp(RedeHebe, ID = id),
        {
            ${campos},
            Historico: Coalesce(reg.Historico, "") & Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · " & ${rotuloAcao} & Char(10),
            AtualizadoEm: Now(),
            AtualizadoPorNome: gUsuarioNome
        }
    );
    ${CARREGA.trim()};
    Notify(reg.Title & ": ${msg}.", NotificationType.Success)
)`;

const INSERIR = `
If(
    IsBlank(Trim(txtNumRH.Text)),
    Notify("Informe o nº da solicitação no CROSS.", NotificationType.Warning),
    ${ACAO(
      `Status: "INSERIDO", NrSolicitacaoCross: Trim(txtNumRH.Text), InseridoEm: Coalesce(reg.InseridoEm, Now()), UltimaInsercaoEm: Now(), InseridoPorNome: gUsuarioNome`,
      `If(reg.Status = "DEVOLVIDO", "reinserido", "inserido") & " no CROSS (nº " & Trim(txtNumRH.Text) & ")"`,
      "inserido no CROSS"
    ).trim()}
)`;

const AGENDAR = `
If(
    IsBlank(dpConsultaRH.SelectedDate),
    Notify("Escolha a data da consulta.", NotificationType.Warning),
    IsBlank(Trim(txtUnidadeRH.Text)),
    Notify("Informe a unidade de destino (onde será a consulta).", NotificationType.Warning),
    ${ACAO(
      `Status: "AGENDADO", DataConsulta: dpConsultaRH.SelectedDate, UnidadeDestino: Trim(txtUnidadeRH.Text), AgendadoEm: Now()`,
      `"consulta agendada para " & Text(dpConsultaRH.SelectedDate, "dd/mm/yyyy") & " em " & Trim(txtUnidadeRH.Text)`,
      "consulta agendada"
    ).trim()}
)`;

const DEVOLVER = `
If(
    IsBlank(Trim(txtMotivoRH.Text)),
    Notify("Escreva o motivo da devolução (o que a regulação pediu).", NotificationType.Warning),
    ${ACAO(
      `Status: "DEVOLVIDO", DevolvidoEm: Now(), MotivoDevolucao: Trim(txtMotivoRH.Text), NDevolucoes: Coalesce(reg.NDevolucoes, 0) + 1, Elegibilidade: "PENDENTE", Pendencias: "Devolvido pela regulação: " & Trim(txtMotivoRH.Text)`,
      `"devolvido pela regulação: " & Trim(txtMotivoRH.Text)`,
      "devolvido pela regulação. Reavalie e complemente antes de reinserir"
    ).trim()}
)`;

const REMARCAR = `
If(
    IsBlank(dpRemarcarRH.SelectedDate),
    Notify("Escolha a nova data.", NotificationType.Warning),
    ${ACAO(
      `DataConsulta: dpRemarcarRH.SelectedDate`,
      `"consulta remarcada de " & Text(reg.DataConsulta, "dd/mm/yyyy") & " para " & Text(dpRemarcarRH.SelectedDate, "dd/mm/yyyy")`,
      "consulta remarcada"
    ).trim()}
)`;

const CANCELAR = `
If(
    IsBlank(Trim(txtMotivoRH.Text)),
    Notify("Escreva o motivo do cancelamento (ex.: óbito, desistência, seguimento em outro serviço).", NotificationType.Warning),
    ${ACAO(`Status: "CANCELADO", EncerradoEm: Now(), MotivoEncerramento: Trim(txtMotivoRH.Text)`, `"cancelado: " & Trim(txtMotivoRH.Text)`, "caso cancelado").trim()}
)`;

const NAO_INSERIR = ACAO(
  `Status: "NAO_INSERIDO", EncerradoEm: Now(), MotivoEncerramento: Coalesce(Trim(txtMotivoRH.Text), LookUp(tblHebeResultados, Codigo = reg.Elegibilidade, Value))`,
  `"não inserido: " & Coalesce(Trim(txtMotivoRH.Text), LookUp(tblHebeResultados, Codigo = reg.Elegibilidade, Value))`,
  "encerrado sem inserção na Rede Hebe"
);

const ATENDIDO = ACAO(`Status: "ATENDIDO", AtendidoEm: Now(), EncerradoEm: Now()`, `"atendido na consulta"`, "atendimento registrado");

// abrir o formulário (novo caso ou reavaliação de um caso existente)
const CONTROLES_FORM = ["txtAtendRH", "txtPacRH", "txtProntRH", "drpOrigemRH", "txtMedicoRH", "txtCidRH", "txtDiagRH", "drpEspRH", "drpCritRH", "txtObsRH"];
const ABRIR_FORM = (reg) => `
Set(varHebeEdit, ${reg});
Set(varHebeSitio, ${reg === "Blank()" ? "false" : `Coalesce(${reg}.SitioPrimario, false)`});
Set(varHebeConf, ${reg === "Blank()" ? '""' : `Coalesce(${reg}.Confirmacao, "")`});
Set(varHebeReq, ${reg === "Blank()" ? "false" : `Coalesce(${reg}.RequisitoOk, false)`});
Set(varHebeFicha, ${reg === "Blank()" ? "false" : `Coalesce(${reg}.FichaCross, false)`});
Set(varHebeDoc, ${reg === "Blank()" ? "false" : `Coalesce(${reg}.DocConfirmacao, false)`});
${CONTROLES_FORM.map((n) => `Reset(${n});`).join("\n")}
Set(varFormHebe, true)`;

const SALVAR = `
With(
    {a: ${AVALIA.trim()}, i: LookUp(colInternados, Title = Trim(txtAtendRH.Text))},
    If(
        IsBlank(Trim(txtPacRH.Text)) && IsBlank(i.Title),
        Notify("Informe o paciente (nome ou nº de atendimento de um internado).", NotificationType.Warning),
        IsBlank(Trim(txtCidRH.Text)),
        Notify("Informe o CID.", NotificationType.Warning),
        With(
            {
                dados: {
                    Title: Coalesce(Trim(txtPacRH.Text), i.Paciente),
                    NrAtendimento: Trim(txtAtendRH.Text),
                    Prontuario: Coalesce(Trim(txtProntRH.Text), i.Prontuario),
                    SetorCodigo: i.SetorCodigo,
                    Leito: i.Leito,
                    Origem: Coalesce(drpOrigemRH.Selected.Codigo, "OUTRO"),
                    MedicoSolicitante: Trim(txtMedicoRH.Text),
                    CID: a.Cid,
                    Diagnostico: Trim(txtDiagRH.Text),
                    SitioPrimario: varHebeSitio,
                    Especialidade: drpEspRH.Selected.Codigo,
                    Confirmacao: varHebeConf,
                    Criterio: If(varHebeConf = "IMAGEM_LAB", drpCritRH.Selected.Codigo, ""),
                    CriterioTexto: If(varHebeConf = "IMAGEM_LAB", drpCritRH.Selected.Value, ""),
                    RequisitoOk: varHebeReq,
                    FichaCross: varHebeFicha,
                    DocConfirmacao: varHebeDoc,
                    Elegibilidade: a.Res,
                    Pendencias: a.Pend,
                    Observacao: txtObsRH.Text,
                    AtualizadoEm: Now(),
                    AtualizadoPorNome: gUsuarioNome
                },
                rot: LookUp(tblHebeResultados, Codigo = a.Res, Value)
            },
            If(
                IsBlank(varHebeEdit),
                Patch(
                    RedeHebe,
                    Defaults(RedeHebe),
                    dados,
                    {
                        Status: "EM_PREPARO",
                        NDevolucoes: 0,
                        CriadoEm: Now(),
                        CriadoPorNome: gUsuarioNome,
                        Historico: Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · caso cadastrado · avaliação: " & rot & Char(10)
                    }
                ),
                Patch(
                    RedeHebe,
                    LookUp(RedeHebe, ID = varHebeEdit.ID),
                    dados,
                    {Historico: Coalesce(varHebeEdit.Historico, "") & Text(Now(), "dd/mm/yyyy hh:mm") & " · " & gUsuarioNome & " · reavaliado · avaliação: " & rot & Char(10)}
                )
            );
            ${CARREGA.trim()};
            Set(varFormHebe, false);
            Set(varAbaHebe, If(IsBlank(varHebeEdit), "PREPARO", varAbaHebe));
            Notify("Caso salvo · " & rot, If(a.Res = "ELEGIVEL", NotificationType.Success, NotificationType.Information))
        )
    )
)`;

// ---------------------------------------------------------------------------
// Painel, abas e lista
// ---------------------------------------------------------------------------
const HTML_KPIS = `
With(
    {
        prep: Filter(colHebe, Status = "EM_PREPARO"),
        dev: Filter(colHebe, Status = "DEVOLVIDO"),
        ins: Filter(colHebe, Status = "INSERIDO"),
        ag: Filter(colHebe, Status = "AGENDADO"),
        agds: Filter(colHebeHist, !IsBlank(InseridoEm) && !IsBlank(AgendadoEm))
    },
    With(
        {
            aptos: CountRows(Filter(prep, Elegibilidade = "ELEGIVEL")),
            atras: CountRows(Filter(ins, DateDiff(InseridoEm, Now(), TimeUnit.Days) > gHebeAlertaDias)),
            maisAntigo: Max(ins, DateDiff(InseridoEm, Now(), TimeUnit.Days)),
            semana: CountRows(Filter(ag, DataConsulta >= Today() && DataConsulta < DateAdd(Today(), 7, TimeUnit.Days))),
            espera: IfError(Round(Average(agds, DateDiff(InseridoEm, AgendadoEm, TimeUnit.Days)), 0), Blank()),
            atend: CountRows(Filter(colHebeHist, Status = "ATENDIDO"))
        },
        "<div style='display:flex;flex-wrap:wrap;gap:12px;font-family:Segoe UI,Arial,sans-serif'>" &
        ${CARD("Em preparo", "CountRows(prep)", "hexTexto", `aptos & " apto(s) para inserir · " & (CountRows(prep) - aptos) & " com pendência ou fora do protocolo"`)} &
        ${CARD("Devolvidos pela regulação", "CountRows(dev)", `If(CountRows(dev) > 0, hexVermelho, hexVerde)`, `"complementar e reinserir"`)} &
        ${CARD("Aguardando vaga no CROSS", "CountRows(ins)", `If(atras > 0, hexVermelho, hexPrimaria)`, `If(CountRows(ins) = 0, "nenhum caso", "mais antigo há " & maisAntigo & " dias · " & atras & " há mais de " & gHebeAlertaDias & " dias")`)} &
        ${CARD("Consultas agendadas", "CountRows(ag)", "hexPrimaria", `"próximos 7 dias: " & semana`)} &
        ${CARD("Inserção → agendamento (90 d)", `If(IsBlank(espera), "–", espera & " dias")`, "hexTexto", `CountRows(agds) & " caso(s) agendado(s) · " & atend & " atendido(s)"`)} &
        "</div>"
    )
)`;

const ABAS = [
  ["PREPARO", "Em preparo"],
  ["DEVOLVIDOS", "Devolvidos"],
  ["INSERIDOS", "Aguardando vaga"],
  ["AGENDADOS", "Agendados"],
  ["ENCERRADOS", "Encerrados (90 d)"],
  ["TODOS", "Todos em aberto"],
];

const ITENS = `
Sort(
    Filter(
        If(varAbaHebe = "ENCERRADOS", colHebeHist, colHebe),
        Switch(
            varAbaHebe,
            "PREPARO", Status = "EM_PREPARO",
            "DEVOLVIDOS", Status = "DEVOLVIDO",
            "INSERIDOS", Status = "INSERIDO",
            "AGENDADOS", Status = "AGENDADO",
            "ENCERRADOS", Status = "ATENDIDO" || Status = "NAO_INSERIDO" || Status = "CANCELADO",
            true
        )
    ),
    Switch(varAbaHebe, "AGENDADOS", DataConsulta, "INSERIDOS", InseridoEm, "ENCERRADOS", EncerradoEm, CriadoEm),
    If(varAbaHebe = "ENCERRADOS", SortOrder.Descending, SortOrder.Ascending)
)`;

const DIAS = (campo) => `DateDiff(ThisItem.${campo}, Now(), TimeUnit.Days)`;
const ATRASADO = `(ThisItem.Status = "INSERIDO" && ${DIAS("InseridoEm")} > gHebeAlertaDias)`;
const PREPARO = `(ThisItem.Status = "EM_PREPARO" || ThisItem.Status = "DEVOLVIDO")`;
const ATIVO = `(${ATIVOS.map((s) => `ThisItem.Status = "${s}"`).join(" || ")})`;
const VERMELHO = { Color: "corVermelho", BorderColor: "corVermelho", HoverColor: "corVermelho" };

export function telaRedeHebe() {
  const topo = 172;
  const card = [
    retangulo("recCardRH", 0, 3, "Parent.TemplateWidth", "Parent.TemplateHeight - 6"),
    c("recFaixaRH", T.rect, {
      ...pos(0, 3, 6, "Parent.TemplateHeight - 6"),
      Fill: `If(${ATRASADO}, corVermelho, ColorValue(Coalesce(LookUp(tblStatusHebe, Codigo = ThisItem.Status, Hex), hexCinza)))`,
    }),
    lbl(
      "lblPacRH",
      `ThisItem.Title & If(IsBlank(ThisItem.NrAtendimento), "", "  ·  atend. " & ThisItem.NrAtendimento) & If(IsBlank(ThisItem.Prontuario), "", "  ·  pront. " & ThisItem.Prontuario)`,
      16,
      6,
      "Parent.TemplateWidth - 330",
      24,
      { FontWeight: "FontWeight.Semibold" }
    ),
    lbl(
      "lblCidRH",
      `ThisItem.CID & If(IsBlank(ThisItem.Diagnostico), "", " · " & ThisItem.Diagnostico) & "  ·  " & Coalesce(LookUp(tblHebeEspecialidades, Codigo = ThisItem.Especialidade, Value), "especialidade não escolhida")`,
      16,
      30,
      "Parent.TemplateWidth - 330",
      22,
      { Size: 10, FontWeight: "FontWeight.Semibold", Color: "corPrimaria" }
    ),
    lbl(
      "lblOrigemRH",
      `With(
          {i: LookUp(colInternados, Title = ThisItem.NrAtendimento)},
          If(!IsBlank(i.Title), "Internado em " & ${SIGLA("i.SetorCodigo")} & " leito " & i.Leito, LookUp(tblHebeOrigens, Codigo = ThisItem.Origem, Value))
      ) & If(IsBlank(ThisItem.MedicoSolicitante), "", "  ·  médico " & ThisItem.MedicoSolicitante) & "  ·  cadastrado em " & Text(ThisItem.CriadoEm, "dd/mm") & " por " & ThisItem.CriadoPorNome`,
      16,
      52,
      "Parent.TemplateWidth - 330",
      20,
      { Size: 9, Color: "corTextoSuave" }
    ),
    lbl(
      "lblElegRH",
      `"Protocolo: " & LookUp(tblHebeResultados, Codigo = ThisItem.Elegibilidade, Value) & If(ThisItem.Elegibilidade = "PENDENTE" && !IsBlank(ThisItem.Pendencias), " · falta: " & ThisItem.Pendencias, "") & If(IsBlank(ThisItem.CriterioTexto), "", " · regra especial: " & ThisItem.CriterioTexto)`,
      16,
      72,
      "Parent.TemplateWidth - 330",
      38,
      { Size: 9, Color: `ColorValue(Coalesce(LookUp(tblHebeResultados, Codigo = ThisItem.Elegibilidade, Hex), hexTextoSuave))` }
    ),
    lbl(
      "lblStatusRH",
      `LookUp(tblStatusHebe, Codigo = ThisItem.Status, Value) & Char(10) &
      Switch(
          ThisItem.Status,
          "EM_PREPARO", "há " & ${DIAS("CriadoEm")} & " dia(s)",
          "INSERIDO", "nº " & ThisItem.NrSolicitacaoCross & " · há " & ${DIAS("InseridoEm")} & " dia(s)",
          "DEVOLVIDO", "em " & Text(ThisItem.DevolvidoEm, "dd/mm") & " · nº " & ThisItem.NrSolicitacaoCross,
          "AGENDADO", Text(ThisItem.DataConsulta, "ddd dd/mm/yyyy") & " · " & ThisItem.UnidadeDestino,
          Text(ThisItem.EncerradoEm, "dd/mm/yyyy")
      )`,
      "Parent.TemplateWidth - 300",
      6,
      288,
      44,
      {
        Align: "Align.Right",
        Size: 10,
        FontWeight: "FontWeight.Semibold",
        Color: `If(${ATRASADO} || ThisItem.Status = "DEVOLVIDO", corVermelho, ThisItem.Status = "AGENDADO", corPrimaria, corTexto)`,
      }
    ),
    lbl(
      "lblDetRH",
      `If(
          ThisItem.Status = "DEVOLVIDO", "Motivo: " & ThisItem.MotivoDevolucao,
          !IsBlank(ThisItem.MotivoEncerramento) && !${ATIVO}, "Motivo: " & ThisItem.MotivoEncerramento,
          ${ATRASADO}, "Acima de " & gHebeAlertaDias & " dias sem agendamento: cobrar a regulação",
          Coalesce(ThisItem.NDevolucoes, 0) > 0, ThisItem.NDevolucoes & " devolução(ões) anterior(es)",
          ""
      )`,
      "Parent.TemplateWidth - 300",
      52,
      288,
      56,
      { Size: 9, Align: "Align.Right", Color: `If(${ATRASADO}, corVermelho, corTextoSuave)` }
    ),
    // em preparo / devolvido: inserir no CROSS ou reavaliar
    entrada("txtNumRH", 16, 116, 170, 34, { HintText: '"Nº da solicitação no CROSS"', Size: 9, Visible: `gPodeEditarHebe && ${PREPARO}` }),
    botao("btnInserirRH", `If(ThisItem.Status = "DEVOLVIDO", "Reinserido no CROSS", "Inserido no CROSS")`, INSERIR, 192, 116, 150, 34, {
      Size: 9,
      Visible: `gPodeEditarHebe && ${PREPARO}`,
      DisplayMode: `If(ThisItem.Elegibilidade = "ELEGIVEL", DisplayMode.Edit, DisplayMode.Disabled)`,
      Tooltip: `If(ThisItem.Elegibilidade = "ELEGIVEL", "Registre o nº da solicitação gerada no Portal CROSS", "Só depois que a avaliação pelo protocolo estiver apta (use Reavaliar)")`,
    }),
    botaoSec("btnReavaliarRH", '"Reavaliar"', ABRIR_FORM("ThisItem"), 348, 116, 110, 34, { Size: 9, Visible: `gPodeEditarHebe && ${PREPARO}` }),
    // inserido: consulta agendada
    datepicker("dpConsultaRH", "Today()", 16, 116, 140, { Visible: `gPodeEditarHebe && ThisItem.Status = "INSERIDO"` }),
    entrada("txtUnidadeRH", 162, 116, 180, 34, { HintText: '"Unidade de destino"', Size: 9, Visible: `gPodeEditarHebe && ThisItem.Status = "INSERIDO"` }),
    botao("btnAgendadoRH", '"Agendado"', AGENDAR, 348, 116, 110, 34, { Size: 9, Visible: `gPodeEditarHebe && ThisItem.Status = "INSERIDO"` }),
    // agendado: atendido ou remarcar
    botao("btnAtendidoRH", '"Atendido"', ATENDIDO, 16, 116, 100, 34, {
      Size: 9,
      Fill: "corVerde",
      HoverFill: "corVerde",
      Visible: `gPodeEditarHebe && ThisItem.Status = "AGENDADO"`,
    }),
    datepicker("dpRemarcarRH", "ThisItem.DataConsulta", 124, 116, 140, { Visible: `gPodeEditarHebe && ThisItem.Status = "AGENDADO"` }),
    botaoSec("btnRemarcarRH", '"Remarcar"', REMARCAR, 270, 116, 96, 34, { Size: 9, Visible: `gPodeEditarHebe && ThisItem.Status = "AGENDADO"` }),
    // à direita: motivo + devolução / não inserir / cancelar + ver
    entrada("txtMotivoRH", "Parent.TemplateWidth - 512", 116, 200, 34, { HintText: '"Motivo / observação"', Size: 9, Visible: `gPodeEditarHebe && ${ATIVO}` }),
    botaoSec("btnDevolvidoRH", '"Devolvido"', DEVOLVER, "Parent.TemplateWidth - 306", 116, 104, 34, {
      Size: 9,
      Visible: `gPodeEditarHebe && ThisItem.Status = "INSERIDO"`,
    }),
    botaoSec("btnNaoInserirRH", '"Não inserir"', NAO_INSERIR, "Parent.TemplateWidth - 306", 116, 104, 34, {
      Size: 9,
      Visible: `gPodeEditarHebe && ${PREPARO}`,
      Tooltip: '"Encerra o caso sem inserção (serviço secundário, completar investigação, CID não oncológico…)"',
    }),
    botaoSec("btnCancelarRH", '"Cancelar"', CANCELAR, "Parent.TemplateWidth - 196", 116, 92, 34, { Size: 9, ...VERMELHO, Visible: `gPodeEditarHebe && ${ATIVO}` }),
    botaoSec("btnVerRH", '"Ver caso"', "Set(varHebeVer, ThisItem)", "Parent.TemplateWidth - 98", 116, 86, 34, { Size: 9 }),
  ];

  const visConfImg = `varHebeConf = "IMAGEM_LAB"`;
  const formulario = janela("conFormRH", "varFormHebe", 980, 650, [
    titulo("lblFormTitRH", `If(IsBlank(varHebeEdit), "Novo caso para a Rede Hebe", "Reavaliar caso · " & varHebeEdit.Title)`, 16, 10, 700, 26),
    lbl("lblFormSubRH", '"Avaliação pelo protocolo de encaminhamento em oncologia (SES / Portal CROSS). O resultado atualiza enquanto você preenche."', 16, 34, 948, 18, {
      Size: 9,
      Color: "corTextoSuave",
    }),
    // coluna 1: paciente e diagnóstico
    rotulo("lblFAtRH", '"Nº de atendimento (se internado)"', 16, 58, 220),
    entrada("txtAtendRH", 16, 76, 200, 36, { Default: `Coalesce(varHebeEdit.NrAtendimento, "")` }),
    lbl(
      "lblFAtInfoRH",
      `With({i: LookUp(colInternados, Title = Trim(txtAtendRH.Text))}, If(IsBlank(i.Title), "", "Internado: " & i.Paciente & " · " & ${SIGLA("i.SetorCodigo")} & " " & i.Leito))`,
      224,
      76,
      252,
      36,
      { Size: 9, Color: "corPrimaria" }
    ),
    rotulo("lblFPacRH", '"Paciente (vazio = nome do internado)"', 16, 118, 300),
    entrada("txtPacRH", 16, 136, 300, 36, { Default: `Coalesce(varHebeEdit.Title, "")` }),
    rotulo("lblFProntRH", '"Prontuário"', 324, 118, 152),
    entrada("txtProntRH", 324, 136, 152, 36, { Default: `Coalesce(varHebeEdit.Prontuario, "")` }),
    rotulo("lblFOrigemRH", '"Origem do paciente"', 16, 178, 200),
    dropdown("drpOrigemRH", "tblHebeOrigens", 16, 196, 200, { Default: `Coalesce(LookUp(tblHebeOrigens, Codigo = varHebeEdit.Origem, Value), "Internado")` }),
    rotulo("lblFMedRH", '"Médico solicitante"', 224, 178, 252),
    entrada("txtMedicoRH", 224, 196, 252, 36, { Default: `Coalesce(varHebeEdit.MedicoSolicitante, "")` }),
    rotulo("lblFCidRH", '"CID-10 com 4 dígitos"', 16, 238, 140),
    entrada("txtCidRH", 16, 256, 140, 36, { Default: `Coalesce(varHebeEdit.CID, "")`, HintText: '"Ex.: C50.9"' }),
    rotulo("lblFDiagRH", '"Diagnóstico / sítio primário"', 164, 238, 312),
    entrada("txtDiagRH", 164, 256, 312, 36, { Default: `Coalesce(varHebeEdit.Diagnostico, "")`, HintText: '"Ex.: neoplasia de mama esquerda"' }),
    caixa("chkSitioRH", '"O CID é do sítio primário do tumor (não é metástase)"', "varHebeSitio", "Set(varHebeSitio, !varHebeSitio)", 16, 300, 460, 34),
    rotulo("lblFEspRH", '"Especialidade (agenda do CROSS)"', 16, 342, 300),
    dropdown("drpEspRH", "Sort(tblHebeEspecialidades, Ordem)", 16, 360, 460, {
      AllowEmptySelection: true,
      Default: `LookUp(tblHebeEspecialidades, Codigo = varHebeEdit.Especialidade, Value)`,
    }),
    lbl(
      "lblFEspCidsRH",
      `If(IsBlank(drpEspRH.Selected.Codigo), "", "CID aceitos: " & drpEspRH.Selected.Cids & If(IsBlank(drpEspRH.Selected.Nota), "", Char(10) & drpEspRH.Selected.Nota))`,
      16,
      400,
      460,
      58,
      { Size: 9, Color: "corTextoSuave", VerticalAlign: "VerticalAlign.Top" }
    ),
    rotulo("lblFObsRH", '"Observação"', 16, 462, 300),
    entrada("txtObsRH", 16, 480, 460, 90, { Mode: "TextMode.MultiLine", Default: `Coalesce(varHebeEdit.Observacao, "")` }),
    // coluna 2: confirmação diagnóstica, regra especial, documentos e resultado
    rotulo("lblFConfRH", '"Como o diagnóstico foi confirmado?"', 500, 58, 400),
    ...[
      ["AP", "Anatomopatológico", 0, 140],
      ["IMAGEM_LAB", "Imagem / laboratório", 146, 172],
      ["SEM", "Sem confirmação", 324, 140],
    ].map(([cod, rot, dx, w]) =>
      alternador(`btnConf${cod}RH`, `"${rot}"`, `varHebeConf = "${cod}"`, `Set(varHebeConf, "${cod}")`, 500 + dx, 76, w, 36, { Size: 9 })
    ),
    lbl(
      "lblFRegraRH",
      `If(
          IsBlank(drpEspRH.Selected.Codigo), "Escolha a especialidade para ver a regra especial.",
          !drpEspRH.Selected.TemRegra, "Esta especialidade não tem regra especial: o protocolo exige anatomopatológico.",
          "Regra especial" & If(drpEspRH.Selected.Pagina > 0, " (p. " & drpEspRH.Selected.Pagina & " do protocolo)", "") & If(IsBlank(drpEspRH.Selected.ExameBase), "", " · exame base: " & drpEspRH.Selected.ExameBase) & ". Escolha o critério atendido:"
      )`,
      500,
      118,
      464,
      34,
      { Size: 9, Color: "corTextoSuave", Visible: visConfImg }
    ),
    dropdown("drpCritRH", "Filter(tblHebeCriterios, Esp = drpEspRH.Selected.Codigo)", 500, 154, 464, {
      AllowEmptySelection: true,
      Default: `LookUp(tblHebeCriterios, Codigo = varHebeEdit.Criterio, Value)`,
      Visible: `${visConfImg} && drpEspRH.Selected.TemRegra`,
    }),
    lbl("lblFCritTxtRH", "drpCritRH.Selected.Criterio", 500, 192, 464, 34, {
      Size: 9,
      Visible: `${visConfImg} && drpEspRH.Selected.TemRegra && !IsBlank(drpCritRH.Selected.Codigo)`,
    }),
    caixa("chkReqRH", `"Obrigatório: " & drpEspRH.Selected.Requisito`, "varHebeReq", "Set(varHebeReq, !varHebeReq)", 500, 230, 464, 34, {
      Size: 9,
      Visible: `${visConfImg} && !IsBlank(drpEspRH.Selected.Requisito)`,
    }),
    rotulo("lblFDocsRH", '"Documentação para o CROSS"', 500, 270, 400),
    caixa("chkFichaRH", '"Ficha de solicitação preenchida no Portal CROSS (Ambulatorial > Regulação)"', "varHebeFicha", "Set(varHebeFicha, !varHebeFicha)", 500, 288, 464, 34, { Size: 9 }),
    caixa(
      "chkDocRH",
      `If(varHebeConf = "IMAGEM_LAB", "Exames de imagem/laboratoriais que comprovam o critério anexados", "Laudo anatomopatológico (biópsia ou cirurgia) anexado")`,
      "varHebeDoc",
      "Set(varHebeDoc, !varHebeDoc)",
      500,
      326,
      464,
      34,
      { Size: 9 }
    ),
    html("htmlResRH", HTML_RESULTADO, 500, 368, 464, 214),
    botao("btnSalvarRH", `If(IsBlank(varHebeEdit), "Salvar caso", "Salvar reavaliação")`, SALVAR, 16, 594, 180, 40, { Visible: "gPodeEditarHebe" }),
    botaoSec("btnFecharFormRH", '"Fechar"', "Set(varFormHebe, false)", 204, 594, 120, 40),
    lbl("lblFDicaRH", '"Fluxo ambulatorial e eletivo, feito só pelo Portal CROSS. Documentação incompleta é devolvida pela regulação."', 340, 594, 624, 40, {
      Size: 9,
      Color: "corTextoSuave",
    }),
  ]);

  const ver = janela("conVerRH", "!IsBlank(varHebeVer)", 820, 600, [
    titulo("lblVerTitRH", `"Caso · " & varHebeVer.Title`, 16, 10, 680, 26),
    botaoSec("btnVerFecharRH", '"Fechar"', "Set(varHebeVer, Blank())", 716, 10, 88, 32, { Size: 10 }),
    entrada("txtVerRH", 16, 50, 788, 534, {
      Mode: "TextMode.MultiLine",
      DisplayMode: "DisplayMode.View",
      Size: 10,
      Default: `"Paciente: " & varHebeVer.Title & Char(10) &
        "Atendimento: " & varHebeVer.NrAtendimento & " · Prontuário: " & varHebeVer.Prontuario & " · Origem: " & LookUp(tblHebeOrigens, Codigo = varHebeVer.Origem, Value) & Char(10) &
        "Médico solicitante: " & varHebeVer.MedicoSolicitante & Char(10) & Char(10) &
        "CID: " & varHebeVer.CID & " · " & varHebeVer.Diagnostico & If(varHebeVer.SitioPrimario, " (sítio primário)", " (sítio primário NÃO confirmado)") & Char(10) &
        "Especialidade: " & LookUp(tblHebeEspecialidades, Codigo = varHebeVer.Especialidade, Value) & Char(10) &
        "Confirmação diagnóstica: " & LookUp(tblHebeConfirmacao, Codigo = varHebeVer.Confirmacao, Value) & If(IsBlank(varHebeVer.CriterioTexto), "", " · " & varHebeVer.CriterioTexto) & Char(10) &
        "Ficha CROSS: " & If(varHebeVer.FichaCross, "sim", "não") & " · Documento de confirmação: " & If(varHebeVer.DocConfirmacao, "sim", "não") & Char(10) &
        "Avaliação pelo protocolo: " & LookUp(tblHebeResultados, Codigo = varHebeVer.Elegibilidade, Value) & If(IsBlank(varHebeVer.Pendencias), "", " · " & varHebeVer.Pendencias) & Char(10) & Char(10) &
        "SITUAÇÃO: " & LookUp(tblStatusHebe, Codigo = varHebeVer.Status, Value) & Char(10) &
        If(IsBlank(varHebeVer.NrSolicitacaoCross), "", "Nº da solicitação no CROSS: " & varHebeVer.NrSolicitacaoCross & " · inserido em " & Text(varHebeVer.InseridoEm, "dd/mm/yyyy") & Char(10)) &
        If(IsBlank(varHebeVer.DataConsulta), "", "Consulta: " & Text(varHebeVer.DataConsulta, "dd/mm/yyyy") & " · " & varHebeVer.UnidadeDestino & Char(10)) &
        If(IsBlank(varHebeVer.Observacao), "", Char(10) & "OBSERVAÇÃO" & Char(10) & varHebeVer.Observacao & Char(10)) & Char(10) &
        "HISTÓRICO" & Char(10) & varHebeVer.Historico`,
    }),
  ]);

  // consulta rápida do protocolo (por especialidade)
  const docs = PROT.documentacao_necessaria.itens_obrigatorios;
  const fixo =
    "<b>Documentação necessária</b><ol style='margin:4px 0 8px 18px;padding:0'>" +
    docs
      .map(
        (d) =>
          `<li>${htmlTxt(d.descricao)}${d.local ? ` (${htmlTxt(d.local)})` : ""}${d.opcoes ? "<ul style='margin:2px 0 0 16px;padding:0'>" + d.opcoes.map((o) => `<li>${htmlTxt(o.descricao)}</li>`).join("") + "</ul>" : ""}</li>`
      )
      .join("") +
    "</ol><b>Observações gerais</b><ul style='margin:4px 0 0 18px;padding:0'>" +
    PROT.observacoes_gerais.map((o) => `<li>${htmlTxt(o)}</li>`).join("") +
    "</ul>";
  const protocolo = janela("conProtRH", "varProtHebe", 940, 620, [
    titulo("lblProtTitRH", '"Protocolo da Rede Hebe · consulta rápida"', 16, 10, 700, 26),
    botaoSec("btnProtFecharRH", '"Fechar"', "Set(varProtHebe, false)", 836, 10, 88, 32, { Size: 10 }),
    html("htmlProtGeralRH", `"<div style='font-family:Segoe UI,Arial,sans-serif;font-size:12px;color:#1A2330'>${fixo}</div>"`, 16, 48, 420, 556),
    rotulo("lblProtEspRH", '"Especialidade"', 452, 48, 300),
    dropdown("drpProtEspRH", "Sort(tblHebeEspecialidades, Ordem)", 452, 66, 472),
    html(
      "htmlProtEspRH",
      `With(
          {e: drpProtEspRH.Selected},
          "<div style='font-family:Segoe UI,Arial,sans-serif;font-size:12px;color:#1A2330'>" &
          "<div style='color:#5A6573'>Grupo: " & e.Grupo & "</div>" &
          "<div style='margin-top:6px'><b>CID aceitos na agenda</b><br>" & e.Cids & "</div>" &
          If(
              e.TemRegra,
              "<div style='margin-top:8px'><b>Regra especial" & If(e.Pagina > 0, " (p. " & e.Pagina & ")", "") & "</b>: imagem/laboratório no lugar do anatomopatológico" &
              If(IsBlank(e.ExameBase), "", "<br>Exame base: " & e.ExameBase) &
              "<ul style='margin:4px 0 0 18px;padding:0'>" & Concat(Filter(tblHebeCriterios, Esp = e.Codigo && Resultado = "ELEGIVEL"), "<li><b>" & Condicao & "</b>: " & Criterio & "</li>") & "</ul>" &
              If(IsBlank(e.Requisito), "", "<div style='color:#C62828'>Obrigatório: " & e.Requisito & "</div>") &
              Concat(Filter(tblHebeCriterios, Esp = e.Codigo && Resultado = "SECUNDARIO"), "<div style='color:#C62828;margin-top:4px'>⚠ " & Criterio & ": " & Orientacao & "</div>") &
              "</div>",
              "<div style='margin-top:8px'><b>Sem regra especial</b>: exige anatomopatológico (biópsia ou cirurgia).</div>"
          ) &
          If(IsBlank(e.Nota), "", "<div style='margin-top:8px;color:#B7791F'>" & e.Nota & "</div>") &
          "</div>"
      )`,
      452,
      110,
      472,
      494
    ),
  ]);

  return telaManual(
    "scrRedeHebe",
    "RH",
    "REDEHEBE",
    '"Rede Hebe · oncologia ambulatorial (CROSS)"',
    ATUALIZA,
    [
      html("htmlKpisRH", HTML_KPIS, 20, 66, "Parent.Width - 40", 96),
      ...ABAS.map(([cod, rot], i) =>
        alternador(`btnAba${cod}RH`, `"${rot}"`, `varAbaHebe = "${cod}"`, `Set(varAbaHebe, "${cod}")`, 20 + i * 128, topo, 122, 36, { Size: 9 })
      ),
      botao("btnNovoRH", '"+ Novo caso"', ABRIR_FORM("Blank()"), "Parent.Width - 330", topo, 150, 36, { Visible: "gPodeEditarHebe" }),
      botaoSec("btnProtocoloRH", '"Consultar protocolo"', "Set(varProtHebe, true)", "Parent.Width - 172", topo, 152, 36),
      galeria("galHebeRH", ITENS, 20, topo + 46, "Parent.Width - 40", `Parent.Height - ${topo + 66}`, 160, card),
      lbl("lblVazioRH", '"Nenhum caso nesta aba."', 20, topo + 60, 400, 30, {
        Color: "corTextoSuave",
        Visible: "CountRows(galHebeRH.AllItems) = 0",
      }),
      formulario,
      ver,
      protocolo,
    ],
    `If(IsBlank(varAbaHebe), Set(varAbaHebe, "PREPARO")); Set(varFormHebe, false); Set(varProtHebe, false); Set(varHebeVer, Blank()); Set(varHebeEdit, Blank())`
  );
}

// textos que precisam ser idênticos aos de prototipo/logica.js (conferidos pelos testes)
export const TEXTOS_AVALIACAO = PENDENCIAS.filter(([, , expr]) => !expr).map(([t]) => t);
