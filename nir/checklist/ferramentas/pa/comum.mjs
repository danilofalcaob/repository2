// Blocos comuns às telas do app "NIR – Checklist de Rotina".
//
// Reaproveita os construtores de controles do Command Center
// (nir/ferramentas/pa/base.mjs) e acrescenta o que é próprio do checklist:
// menu lateral, cronômetros, cálculo do plantão e montagem dos itens.
import * as B from "../../../ferramentas/pa/base.mjs";
const { lbl, botao, retangulo, galeria, c, T, pos } = B;

export { B };

// ---------------------------------------------------------------------------
// Plantão: registro com as datas e chaves de um plantão
//   ChaveData "AAAA-MM-DD" · Turno DIURNO/NOTURNO · Chave "AAAA-MM-DD|TURNO"
//   (a mesma chave de PassagensPlantao.Title no Command Center)
// ---------------------------------------------------------------------------
export const PLANTAO = (chaveData, turno) => `
With(
    {pc: ${chaveData}, pt: ${turno}},
    With(
        {pb: Date(Value(Left(pc, 4)), Value(Mid(pc, 6, 2)), Value(Mid(pc, 9, 2)))},
        {
            ChaveData: pc,
            Turno: pt,
            Chave: pc & "|" & pt,
            Base: pb,
            Inicio: DateAdd(pb, If(pt = "DIURNO", gHoraInicioDia, gHoraInicioNoturno) * 60, TimeUnit.Minutes),
            Fim: DateAdd(pb, If(pt = "DIURNO", gHoraInicioDia, gHoraInicioNoturno) * 60 + 720, TimeUnit.Minutes),
            Competencia: Left(pc, 7),
            DiasNoMes: Day(DateAdd(Date(Year(pb), Month(pb) + 1, 1), -1, TimeUnit.Days))
        }
    )
)`;

// plantão em que o relógio está agora (o noturno pertence ao dia em que começa)
export const PLANTAO_ATUAL = PLANTAO(
  `Text(If(Hour(Now()) < gHoraInicioDia, DateAdd(Today(), -1, TimeUnit.Days), Today()), "yyyy-mm-dd")`,
  `If(Hour(Now()) >= gHoraInicioDia && Hour(Now()) < gHoraInicioNoturno, "DIURNO", "NOTURNO")`
);

// só a chave do plantão atual (para comparar sem montar o registro)
export const CHAVE_ATUAL = `(Text(If(Hour(Now()) < gHoraInicioDia, DateAdd(Today(), -1, TimeUnit.Days), Today()), "yyyy-mm-dd") & "|" & If(Hour(Now()) >= gHoraInicioDia && Hour(Now()) < gHoraInicioNoturno, "DIURNO", "NOTURNO"))`;

export const PLANTAO_ANTERIOR = (p) =>
  PLANTAO(
    `If(${p}.Turno = "NOTURNO", ${p}.ChaveData, Text(DateAdd(${p}.Base, -1, TimeUnit.Days), "yyyy-mm-dd"))`,
    `If(${p}.Turno = "NOTURNO", "DIURNO", "NOTURNO")`
  );

export const PLANTAO_SEGUINTE = (p) =>
  PLANTAO(
    `If(${p}.Turno = "DIURNO", ${p}.ChaveData, Text(DateAdd(${p}.Base, 1, TimeUnit.Days), "yyyy-mm-dd"))`,
    `If(${p}.Turno = "DIURNO", "NOTURNO", "DIURNO")`
  );

// "Diurno (07h–19h) · quinta-feira, 03/12/2026"
export const NOME_PLANTAO = (p) =>
  `LookUp(tblTurnosCK, Codigo = ${p}.Turno, Value) & " · " & Text(${p}.Base, "dddd, dd/mm/yyyy")`;

export const PENDENTES = `["ATRASADA", "AGORA", "PROGRAMADA"]`;

// ---------------------------------------------------------------------------
// Itens do checklist do plantão escolhido (varPlantaoCK)
//   colTarefasCK: tarefas ativas · colRegCK: registros do plantão e mensais do mês
//   Mesmas regras de prototipo/checklist-logica.js (itensDoPlantao), conferidas
//   pelos testes automáticos.
// ---------------------------------------------------------------------------
export const MONTA_ITENS = `
ClearCollect(
    colItensCK,
    ForAll(
        Filter(
            colTarefasCK,
            (Turno = varPlantaoCK.Turno || Turno = "AMBOS") &&
            Switch(
                Frequencia,
                "SEMANAL", (";" & LookUp(tblDiasSemanaCK, Num = Weekday(varPlantaoCK.Base), Codigo) & ";") in (";" & Substitute(Coalesce(DiasSemana, ""), " ", "") & ";"),
                "MENSAL", Day(varPlantaoCK.Base) <= Min(If(Coalesce(DiaMes, 0) < 1, 31, DiaMes), varPlantaoCK.DiasNoMes),
                true
            )
        ) As t,
        With(
            {
                temHora: IsMatch(Trim(Coalesce(t.Horario, "")), "\\d{1,2}:\\d{2}"),
                lim: Min(If(Coalesce(t.DiaMes, 0) < 1, 31, t.DiaMes), varPlantaoCK.DiasNoMes),
                chave: If(t.Frequencia = "MENSAL", varPlantaoCK.Competencia, varPlantaoCK.Chave) & "|" & t.Codigo
            },
            With(
                {
                    hh: If(temHora, Value(First(Split(Trim(t.Horario), ":")).Value), 0),
                    mm: If(temHora, Value(Last(Split(Trim(t.Horario), ":")).Value), 0),
                    uc: t.Frequencia <> "MENSAL" || (Day(varPlantaoCK.Base) >= lim && (t.Turno <> "AMBOS" || varPlantaoCK.Turno = "NOTURNO")),
                    r: LookUp(colRegCK, Title = chave)
                },
                With(
                    {
                        prev: If(temHora, DateAdd(varPlantaoCK.Base, (hh + If(hh < gHoraInicioDia, 24, 0)) * 60 + mm, TimeUnit.Minutes)),
                        pend: IsBlank(r) || r.Status = "PENDENTE"
                    },
                    With(
                        {
                            lim2: If(temHora, DateAdd(prev, Coalesce(t.ToleranciaMin, gToleranciaPadraoCK), TimeUnit.Minutes), varPlantaoCK.Fim)
                        },
                        With(
                            {prz: If(lim2 < varPlantaoCK.Fim, lim2, varPlantaoCK.Fim)},
                            {
                                Codigo: t.Codigo,
                                Titulo: t.Title,
                                Categoria: t.Categoria,
                                Horario: If(temHora, Text(hh, "00") & ":" & Text(mm, "00"), ""),
                                Obrigatoria: t.Obrigatoria,
                                Instrucoes: t.Instrucoes,
                                Guia: t.GuiaRelacionada,
                                Auto: Coalesce(t.VerificacaoAuto, ""),
                                Frequencia: t.Frequencia,
                                DiaMes: lim,
                                Ordem: Coalesce(t.Ordem, 0),
                                Chave: chave,
                                Previsto: prev,
                                Prazo: prz,
                                UltimaChance: uc,
                                Status: If(pend, "PENDENTE", r.Status),
                                FeitaEm: r.FeitaEm,
                                PorNome: r.PorNome,
                                Automatico: Coalesce(r.Automatico, false),
                                Obs: r.Observacao,
                                NoPrazo: r.NoPrazo,
                                Conta: t.Frequencia <> "MENSAL" || If(pend, uc, r.ChavePlantao = varPlantaoCK.Chave),
                                Situacao: If(
                                    !pend, r.Status,
                                    Now() > prz && uc, "ATRASADA",
                                    !temHora || Now() >= DateAdd(prev, -gJanelaAgoraCK, TimeUnit.Minutes), "AGORA",
                                    "PROGRAMADA"
                                ),
                                Classif: Text(If(temHora, prev, varPlantaoCK.Fim), "yyyymmddhhmm") & Text(Coalesce(t.Ordem, 0), "000000")
                            }
                        )
                    )
                )
            )
        )
    )
)`;

// registros do plantão (e das tarefas mensais do mês) — releitura após cada marcação
export const CARREGA_REG = `
ClearCollect(
    colRegCK,
    Filter(ChecklistRegistros, ChavePlantao = varPlantaoCK.Chave || (Competencia = varPlantaoCK.Competencia && Frequencia = "MENSAL"))
)`;

// O plantão pode ser marcado? (perfil NIR, plantão já começou e não foi encerrado)
export const PODE_MARCAR = `(gEhNIR && varPlantaoCK.Inicio <= Now() && (IsBlank(varRegPlantaoCK) || varRegPlantaoCK.Status <> "ENCERRADO"))`;

// grava (ou atualiza) o registro do plantão em ChecklistPlantoes
export const PATCH_PLANTAO = (campos) => `
Set(
    varRegPlantaoCK,
    With(
        {ex: LookUp(ChecklistPlantoes, Title = varPlantaoCK.Chave)},
        Patch(
            ChecklistPlantoes,
            If(IsBlank(ex), Defaults(ChecklistPlantoes), ex),
            {
                Title: varPlantaoCK.Chave,
                ChaveData: varPlantaoCK.ChaveData,
                Turno: varPlantaoCK.Turno,
                InicioPlantao: varPlantaoCK.Inicio,
                ${campos.trim()}
            }
        )
    )
)`;

export const ASSUMIR = PATCH_PLANTAO(`
                Status: "ABERTO",
                ResponsavelEmail: gUsuarioEmail,
                ResponsavelNome: gUsuarioNome,
                AssumidoEm: Now()`);

// quem marca a primeira tarefa de um plantão sem responsável passa a ser o responsável
export const ASSUMIR_SE_VAZIO = `If(IsBlank(varRegPlantaoCK), ${ASSUMIR.trim()})`;

/**
 * Grava a situação de uma tarefa no plantão (cria ou atualiza o registro).
 *   i: registro do item (ThisItem, varItemCK, ou o nome do ForAll)
 *   status: "FEITA" | "NAO_SE_APLICA" | "NAO_REALIZADA" | "PENDENTE" (desfazer)
 */
export const PATCH_REG = (i, status, obs, automatico = "false") => `
With(
    {ex: LookUp(ChecklistRegistros, Title = ${i}.Chave), st: ${status}},
    With(
        {mesmo: !IsBlank(ex) && ex.Status = st},
        Patch(
            ChecklistRegistros,
            If(IsBlank(ex), Defaults(ChecklistRegistros), ex),
            {
                Title: ${i}.Chave,
                ChavePlantao: varPlantaoCK.Chave,
                ChaveData: varPlantaoCK.ChaveData,
                Turno: varPlantaoCK.Turno,
                Competencia: varPlantaoCK.Competencia,
                InicioPlantao: varPlantaoCK.Inicio,
                TarefaCodigo: ${i}.Codigo,
                TarefaTitulo: ${i}.Titulo,
                Categoria: ${i}.Categoria,
                Frequencia: ${i}.Frequencia,
                HorarioPrevisto: ${i}.Horario,
                Obrigatoria: ${i}.Obrigatoria,
                Status: st,
                FeitaEm: If(st <> "FEITA", Blank(), mesmo, ex.FeitaEm, Now()),
                NoPrazo: If(st <> "FEITA", "", mesmo, ex.NoPrazo, If(Now() <= ${i}.Prazo, "SIM", "NAO")),
                PorEmail: If(mesmo, ex.PorEmail, ${automatico === "true" ? '""' : "gUsuarioEmail"}),
                PorNome: If(mesmo, ex.PorNome, ${automatico === "true" ? '"Verificado pelo app"' : "gUsuarioNome"}),
                Automatico: If(mesmo, ex.Automatico, ${automatico}),
                Observacao: ${obs},
                RegistradoEm: Now()
            }
        )
    )
)`;

// texto da situação de cada linha (o mesmo de textoSituacao no protótipo)
export const TEXTO_SITUACAO = (i) => `
Switch(
    ${i}.Situacao,
    "FEITA", If(${i}.Automatico, "Verificada pelo app às ", "Feita às ") & Text(${i}.FeitaEm, "hh:mm") & If(${i}.Automatico, "", " por " & ${i}.PorNome) & If(${i}.NoPrazo = "NAO", " · fora do prazo", " · no prazo") & If(${i}.Conta, "", " · em " & Text(${i}.FeitaEm, "dd/mm")),
    "NAO_SE_APLICA", "Não se aplica" & If(IsBlank(${i}.Obs), "", " · " & ${i}.Obs),
    "NAO_REALIZADA", "Não realizada" & If(IsBlank(${i}.Obs), "", " · " & ${i}.Obs),
    "ATRASADA", "Atrasada · prazo era " & Text(${i}.Prazo, "hh:mm"),
    "AGORA", If(IsBlank(${i}.Previsto), If(${i}.Frequencia = "MENSAL", "Fazer até o dia " & ${i}.DiaMes, "Durante o plantão"), "Fazer agora · até " & Text(${i}.Prazo, "hh:mm")),
    "Programada · prazo " & Text(${i}.Prazo, "hh:mm")
)`;

export const COR_SITUACAO = (i) => `ColorValue(LookUp(tblSituacoesCK, Codigo = ${i}.Situacao, Hex))`;
export const COR_CATEGORIA = (i) => `ColorValue(Coalesce(LookUp(tblCategoriasCK, Codigo = ${i}.Categoria, Hex), "#8A94A1"))`;

// ---------------------------------------------------------------------------
// Menu lateral e cronômetros (próprios deste app)
// ---------------------------------------------------------------------------
export function lateral(sfx, codigoAtual) {
  return [
    retangulo(`recLateral${sfx}`, 0, 0, 200, "Parent.Height", { Fill: "corPrimariaEscura", BorderThickness: 0 }),
    lbl(`lblMarca${sfx}`, '"NIR · Checklist"', 16, 14, 176, 30, { Color: "Color.White", Size: 14, FontWeight: "FontWeight.Semibold" }),
    lbl(`lblHospital${sfx}`, "gNomeHospital", 16, 42, 176, 22, { Color: "RGBA(255, 255, 255, 0.75)", Size: 9 }),
    galeria(
      `galMenu${sfx}`,
      "tblMenuCK",
      8,
      80,
      184,
      150,
      46,
      [
        botao(
          `btnMenuItem${sfx}`,
          "ThisItem.Rotulo",
          `
          Switch(
              ThisItem.Codigo,
              "CHECKLIST", Set(varSeguirAtualCK, true); Navigate(scrChecklist, ScreenTransition.None),
              "HISTORICO", Navigate(scrHistorico, ScreenTransition.None),
              "TAREFAS", Navigate(scrTarefas, ScreenTransition.None)
          )`,
          0,
          2,
          "Parent.TemplateWidth",
          40,
          {
            Align: "Align.Left",
            PaddingLeft: 12,
            Size: 10,
            Fill: `If(ThisItem.Codigo = "${codigoAtual}", corPrimaria, Color.Transparent)`,
            HoverFill: "RGBA(255, 255, 255, 0.12)",
            Color: "Color.White",
            HoverColor: "Color.White",
          }
        ),
      ],
      { ShowScrollbar: false }
    ),
    botao(`btnCommandCenter${sfx}`, '"Abrir o Command Center ↗"', "Launch(gUrlCommandCenter)", 16, 240, 168, 34, {
      Visible: `gUrlCommandCenter <> ""`,
      Size: 9,
      Fill: "Color.Transparent",
      HoverFill: "RGBA(255, 255, 255, 0.12)",
      BorderColor: "RGBA(255, 255, 255, 0.5)",
      BorderThickness: 1,
      Color: "Color.White",
      HoverColor: "Color.White",
    }),
    lbl(
      `lblUsuario${sfx}`,
      `gUsuarioNome & Char(10) & "Perfil: " & gPerfil & If(gGestorCK, " · gestor do checklist", "")`,
      16,
      "Parent.Height - 72",
      176,
      56,
      { Color: "RGBA(255, 255, 255, 0.85)", Size: 9, VerticalAlign: "VerticalAlign.Bottom" }
    ),
  ];
}

export function timers(sfx) {
  return [
    c(`tmrRelogio${sfx}`, T.timer, { Duration: 1000, Repeat: true, AutoStart: true, Visible: false, OnTimerEnd: "Set(varRelogio, Now())", ...pos(0, 0, 10, 10) }),
    c(`tmrAtualiza${sfx}`, T.timer, { Duration: 60000, Repeat: true, AutoStart: true, Visible: false, OnTimerEnd: `Select(btnAtualizar${sfx})`, ...pos(0, 0, 10, 10) }),
  ];
}

// contêiner com rolagem vertical à direita do menu
export function rolagem(nome, filhos) {
  return c(
    nome,
    T.container,
    {
      X: 200,
      Y: 0,
      Width: "Parent.Width - Self.X",
      Height: "Parent.Height",
      Fill: "corFundo",
      LayoutDirection: "LayoutDirection.Vertical",
      LayoutAlignItems: "LayoutAlignItems.Stretch",
      LayoutGap: 14,
      LayoutOverflowY: "LayoutOverflow.Scroll",
      PaddingTop: 16,
      PaddingBottom: 24,
      PaddingLeft: 20,
      PaddingRight: 20,
    },
    filhos,
    "AutoLayout"
  );
}

// ---------------------------------------------------------------------------
// Reindentação: os blocos de fórmula são montados por partes, cada uma com seu
// próprio recuo. Antes de gravar, cada fórmula de várias linhas é reindentada
// pela profundidade de ( [ { — fica legível no Power Apps Studio.
// ---------------------------------------------------------------------------
export function reindentar(f) {
  if (typeof f !== "string" || !f.includes("\n")) return f;
  let prof = 0;
  const saida = [];
  for (const bruta of f.split("\n")) {
    const l = bruta.trim();
    if (!l) continue;
    const fecha = /^[)\]}]/.test(l) ? 1 : 0;
    saida.push(" ".repeat(4 * Math.max(0, prof - fecha)) + l);
    let i = 0;
    while (i < l.length) {
      const ch = l[i];
      if (ch === '"') {
        i++;
        while (i < l.length && !(l[i] === '"' && l[i + 1] !== '"')) i += l[i] === '"' ? 2 : 1;
      } else if (ch === "'") {
        i = l.indexOf("'", i + 1);
        if (i < 0) break;
      } else if (ch === "/" && l[i + 1] === "/") break;
      else if ("([{".includes(ch)) prof++;
      else if (")]}".includes(ch)) prof--;
      i++;
    }
  }
  return saida.join("\n");
}

function reindentarArvore(ctrl) {
  const props = {};
  for (const [k, v] of Object.entries(ctrl.props)) props[k] = reindentar(v);
  return { ...ctrl, props, filhos: ctrl.filhos ? ctrl.filhos.map(reindentarArvore) : ctrl.filhos };
}

/** Tela com menu, conteúdo rolável (cabeçalho + linhas), cronômetros e janelas por cima. */
export function telaCK(nome, sfx, codigoMenu, tituloTexto, atualiza, linhas, { onVisible = "", extrasCab = [], janelas = [] } = {}) {
  const conteudo = rolagem(`conRol${sfx}`, [B.cabecalho(sfx, tituloTexto, extrasCab, atualiza), ...linhas]);
  const t = B.tela(
    nome,
    { Fill: "corFundo", OnVisible: reindentar((onVisible ? onVisible.trim() + ";\n" : "") + `Select(btnAtualizar${sfx})`) },
    [...lateral(sfx, codigoMenu), conteudo, ...timers(sfx)].map(reindentarArvore)
  );
  // as janelas entram como últimos filhos da tela (ficam por cima)
  return janelas.map(reindentarArvore).reduce((acc, j) => acc.replace(/\n$/, "") + "\n" + B.ser(j, 6), t);
}

// linha separadora no fim de cada item de galeria
export const sep = (nome) => c(nome, T.rect, { ...pos(0, "Parent.TemplateHeight - 1", "Parent.TemplateWidth", 1), Fill: "corBorda" });
