// Gera os arquivos do app "NIR – Checklist de Rotina" a partir de uma única fonte:
//
//   1. powerapps/telas/*.pa.yaml              telas (sintaxe en-US, a do código das telas)
//      powerapps/telas/pt-BR/*.pa.yaml        as mesmas telas em sintaxe pt-BR (; e ;;)
//      powerapps/telas/integrado/…            Checklist integrado ao Command Center
//   2. powerapps/pt-BR/*.fx                   App.Formulas e App.OnStart em sintaxe pt-BR
//   3. sharepoint/provisionar-checklist.js    bloco TAREFAS = catálogo padrão de
//                                             prototipo/checklist-logica.js (TAREFAS_PADRAO)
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
const a = js.indexOf(INI);
const b = js.indexOf(FIM);
if (a < 0 || b < a) throw new Error("marcadores do bloco TAREFAS não encontrados em " + rel(SCRIPT));
const lista = CK.TAREFAS_PADRAO.map(({ Ativo, ...t }) => t);
const bloco =
  INI +
  "\n  // Catálogo padrão (o mesmo de prototipo/checklist-logica.js). Não edite aqui:\n" +
  "  // altere TAREFAS_PADRAO e rode ferramentas/gerar-checklist.mjs.\n" +
  "  const TAREFAS = " +
  JSON.stringify(lista, null, 2).replace(/\n/g, "\n  ") +
  ";\n  ";
gravar(SCRIPT, js.slice(0, a) + bloco + js.slice(b));
