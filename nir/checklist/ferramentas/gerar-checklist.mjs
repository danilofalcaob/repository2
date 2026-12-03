// Gera os arquivos do app "NIR – Checklist de Rotina" a partir de uma única fonte:
//
//   1. powerapps/telas/*.pa.yaml              telas (sintaxe en-US, a do código das telas)
//      powerapps/telas/pt-BR/*.pa.yaml        as mesmas telas em sintaxe pt-BR (; e ;;)
//      powerapps/telas/integrado/…            Checklist integrado ao Command Center
//   2. powerapps/pt-BR/*.fx                   App.Formulas e App.OnStart em sintaxe pt-BR
//   3. sharepoint/provisionar-checklist.js    bloco TAREFAS = catálogo padrão de
//                                             prototipo/checklist-logica.js (TAREFAS_PADRAO)
//   4. docs/03-tarefas-padrao.md              tabelas do catálogo e das instruções (mesma fonte)
//
// Uso:  node nir/checklist/ferramentas/gerar-checklist.mjs
// Depois: node nir/checklist/ferramentas/testar-checklist.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { converterPtBr } from "../../ferramentas/converter-ptbr.mjs";
import { B } from "./pa/comum.mjs";
import { telaChecklist } from "./pa/tela-checklist.mjs";
import { telaHistorico } from "./pa/tela-historico.mjs";
import { telaTarefas } from "./pa/tela-tarefas.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const REPO = join(RAIZ, "..", "..");
const rel = (p) => relative(REPO, p);

function gravar(caminho, conteudo) {
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, conteudo, "utf8");
  console.log("gerado:", rel(caminho), `(${conteudo.split("\n").length} linhas)`);
}

// ---------------------------------------------------------------- 1. telas
const TELAS = [
  ["1-Checklist.pa.yaml", () => telaChecklist()],
  ["2-Historico.pa.yaml", telaHistorico],
  ["3-Tarefas.pa.yaml", telaTarefas],
];
const SAIDA = join(RAIZ, "powerapps", "telas");
for (const [ptbr, pasta] of [[false, SAIDA], [true, join(SAIDA, "pt-BR")]]) {
  B.definirSintaxePtBr(ptbr);
  for (const [nome, fn] of TELAS) gravar(join(pasta, nome), fn());
  gravar(join(pasta.replace(SAIDA, join(SAIDA, "integrado")), "1-Checklist.pa.yaml"), telaChecklist({ integrado: true }));
}
B.definirSintaxePtBr(false);

// ---------------------------------------------------------------- 2. fórmulas pt-BR
const FX = join(RAIZ, "powerapps");
for (const nome of readdirSync(FX).filter((f) => f.endsWith(".fx"))) {
  const src = readFileSync(join(FX, nome), "utf8");
  const cab =
    "// >>> VERSÃO pt-BR (ponto e vírgula entre argumentos, ;; entre comandos).\n" +
    "// >>> Gerada automaticamente a partir de ../" + nome + " — não edite aqui.\n";
  gravar(join(FX, "pt-BR", nome), cab + converterPtBr(src));
}

// ---------------------------------------------------------------- 3. catálogo no script do SharePoint
const CK = createRequire(import.meta.url)(join(RAIZ, "prototipo", "checklist-logica.js"));
const SCRIPT = join(RAIZ, "sharepoint", "provisionar-checklist.js");
const js = readFileSync(SCRIPT, "utf8");
const INI = "// >>> TAREFAS (gerado)";
const FIM = "// <<< TAREFAS (gerado)";
const lista = CK.TAREFAS_PADRAO.map(({ Ativo, ...t }) => t);
const bloco =
  "\n  // Catálogo padrão (o mesmo de prototipo/checklist-logica.js). Não edite aqui:\n" +
  "  // altere TAREFAS_PADRAO e rode ferramentas/gerar-checklist.mjs.\n" +
  "  const TAREFAS = " +
  JSON.stringify(lista, null, 2).replace(/\n/g, "\n  ") +
  ";\n  ";
gravar(SCRIPT, trocarBloco(js, INI, FIM, bloco, SCRIPT));

/** Troca o que está entre os marcadores ini e fim (os marcadores ficam). */
function trocarBloco(texto, ini, fim, conteudo, arquivo) {
  const a = texto.indexOf(ini);
  const b = texto.indexOf(fim);
  if (a < 0 || b < a) throw new Error(`marcadores "${ini}" / "${fim}" não encontrados em ${rel(arquivo)}`);
  return texto.slice(0, a + ini.length) + conteudo + texto.slice(b);
}

// ---------------------------------------------------------------- 4. catálogo na documentação
const DOC = join(RAIZ, "docs", "03-tarefas-padrao.md");
const rotulo = (tbl, cod) => (tbl.find((x) => x.codigo === cod) || { rotulo: cod }).rotulo;
const cel = (v) => String(v).replace(/\|/g, "\\|");
// mesma ordem do app: horário contado a partir do início do plantão; sem horário no fim
const minutos = (t) => {
  const h = CK.lerHorario(t.Horario);
  return h ? (h.h + (h.h < CK.PARAM.horaInicioDia ? 24 : 0)) * 60 + h.m : 99999;
};
const ordenar = (ts) => [...ts].sort((x, y) => minutos(x) - minutos(y) || x.Ordem - y.Ordem);
const frequencia = (t) =>
  t.Frequencia === "SEMANAL"
    ? CK.diasDaTarefa(t).map((d) => rotulo(CK.DIAS_SEMANA, d)).join(" e ")
    : t.Frequencia === "MENSAL"
      ? `mensal, até o dia ${t.DiaMes}`
      : "todo plantão";
const auto = (t) => (t.VerificacaoAuto ? rotulo(CK.VERIFICACOES, t.VerificacaoAuto).replace(/ \(.*\)$/, "") : "");
const GRUPOS = [
  ["DIURNO", "Plantão diurno (07h–19h)"],
  ["NOTURNO", "Plantão noturno (19h–07h)"],
  ["AMBOS", "Os dois plantões (sem horário fixo)"],
];
const ativas = CK.TAREFAS_PADRAO.filter((t) => t.Ativo !== false);
const nTurno = (tn) => ativas.filter((t) => t.Turno === tn).length;
let catalogo =
  `\n\n**${ativas.length} tarefas**: ${nTurno("DIURNO")} do plantão diurno, ${nTurno("NOTURNO")} do noturno e ` +
  `${nTurno("AMBOS")} sem horário fixo, que vale para os dois. **${ativas.filter((t) => t.Obrigatoria).length} são obrigatórias.**\n`;
for (const [turno, titulo] of GRUPOS) {
  const ts = ordenar(ativas.filter((t) => t.Turno === turno));
  if (!ts.length) continue;
  catalogo += `\n### ${titulo} · ${ts.length} tarefa(s)\n\n`;
  catalogo += "| Horário | Tarefa | Categoria | Tolerância | Frequência | Obrigatória | Auto | Guia do Command Center | Código |\n";
  catalogo += "|---|---|---|---|---|---|---|---|---|\n";
  for (const t of ts) {
    catalogo +=
      "| " +
      [
        t.Horario || "durante o plantão",
        t.Title,
        rotulo(CK.CATEGORIAS, t.Categoria),
        t.Horario ? `${t.ToleranciaMin ?? CK.PARAM.toleranciaPadraoMin} min` : "—",
        frequencia(t),
        t.Obrigatoria ? "Sim" : "Não",
        auto(t) || "—",
        t.GuiaRelacionada || "—",
        "`" + t.Codigo + "`",
      ]
        .map(cel)
        .join(" | ") +
      " |\n";
  }
}
// instruções: as tarefas com o mesmo texto entram numa linha só
const porTexto = new Map();
for (const [turno] of GRUPOS)
  for (const t of ordenar(ativas.filter((x) => x.Turno === turno))) {
    if (!porTexto.has(t.Instrucoes)) porTexto.set(t.Instrucoes, []);
    porTexto.get(t.Instrucoes).push(t);
  }
let instrucoes = "\n\n| Tarefa | Como fazer |\n|---|---|\n";
for (const [texto, ts] of porTexto) {
  // nomes sem o "(manhã)", "(tarde)"… do fim, sem repetir
  const nomes = [...new Set(ts.map((t) => (ts.length > 1 ? t.Title.replace(/ \([^)]*\)$/, "") : t.Title)))];
  const codigos = ts.map((t) => "`" + t.Codigo + "`").join(", ");
  instrucoes += `| ${nomes.map((n) => "**" + cel(n) + "**").join("<br>")}<br>${codigos} | ${cel(texto)} |\n`;
}
let doc = readFileSync(DOC, "utf8");
doc = trocarBloco(doc, "<!-- >>> CATALOGO (gerado) -->", "<!-- <<< CATALOGO (gerado) -->", catalogo + "\n", DOC);
doc = trocarBloco(doc, "<!-- >>> INSTRUCOES (gerado) -->", "<!-- <<< INSTRUCOES (gerado) -->", instrucoes, DOC);
gravar(DOC, doc);
