// Gera as tabelas da Rede Hebe a partir do protocolo (nir/dados/rede-hebe-protocolo.json).
//
// Saídas:
//   - bloco "REDE HEBE (gerado)" dentro de powerapps/App.Formulas.fx
//     (tblHebeEspecialidades, tblHebeCid, tblHebeOnco, tblHebeCriterios, tblHebeCidSemSub)
//   - prototipo/rede-hebe-dados.js (as mesmas tabelas para o protótipo)
//
// As regras de conversão (CID → número, faixas, critérios) ficam em prototipo/logica.js,
// as mesmas testadas em ferramentas/testar-importacao.mjs.
//
// Uso: node nir/ferramentas/gerar-rede-hebe.mjs   (depois rode converter-ptbr.mjs e gerar-telas.mjs)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = dirname(fileURLToPath(import.meta.url));
const NIR = createRequire(import.meta.url)(join(AQUI, "..", "prototipo", "logica.js"));
const prot = JSON.parse(readFileSync(join(AQUI, "..", "dados", "rede-hebe-protocolo.json"), "utf8"));
const tab = NIR.hebeTabelas(prot);

const val = (v) => (typeof v === "string" ? `"${v.replace(/"/g, '""')}"` : typeof v === "boolean" ? String(v) : String(v));
const reg = (o) => "{" + Object.entries(o).map(([k, v]) => `${k}: ${val(v)}`).join(", ") + "}";
const tabela = (nome, linhas, porLinha = 1, comentario = "") => {
  const grupos = [];
  for (let i = 0; i < linhas.length; i += porLinha) grupos.push("    " + linhas.slice(i, i + porLinha).map(reg).join(", "));
  return `${nome} = Table(${comentario ? "  // " + comentario : ""}\n${grupos.join(",\n")}\n);`;
};

const INICIO = "// >>> REDE HEBE (gerado por ferramentas/gerar-rede-hebe.mjs: não edite à mão)";
const FIM = "// <<< REDE HEBE";
const bloco = [
  INICIO,
  `// Fonte: ${prot.fonte.documento} (${prot.fonte.ano}). Dúvidas do protocolo: ${prot.fonte.contato_duvidas}`,
  "// CID como número: letra (A=1…Z=26) × 1000 + 2 dígitos × 10 + 4º dígito. Ex.: C50.9 = 3509; C50 = 3500 a 3509.",
  tabela("tblHebeEspecialidades", tab.especialidades),
  tabela("tblHebeOnco", tab.onco, 3, "CID oncológicos: grupo C inteiro + D00–D09 + D37–D48"),
  tabela("tblHebeCid", tab.cid, 4, "faixas de CID aceitas pela agenda de cada especialidade no CROSS"),
  tabela("tblHebeCriterios", tab.criterios, 1, "regras especiais: imagem/laboratório no lugar do anatomopatológico"),
  tabela("tblHebeCidSemSub", tab.cidSemSub.map((v) => ({ Value: v })), 10, "categorias da CID-10 sem subdivisão (o código de 3 caracteres já é completo)  [pendência N3]"),
  FIM,
].join("\n");

const arqFx = join(AQUI, "..", "powerapps", "App.Formulas.fx");
let fx = readFileSync(arqFx, "utf8");
const i = fx.indexOf(INICIO);
if (i >= 0) {
  const j = fx.indexOf(FIM, i);
  fx = fx.slice(0, i) + bloco + fx.slice(j + FIM.length);
} else {
  fx = fx.replace(/\s*$/, "\n\n") + bloco + "\n";
}
writeFileSync(arqFx, fx, "utf8");

const arqJs = join(AQUI, "..", "prototipo", "rede-hebe-dados.js");
writeFileSync(
  arqJs,
  `// Gerado por nir/ferramentas/gerar-rede-hebe.mjs a partir de nir/dados/rede-hebe-protocolo.json: não edite à mão.\nwindow.REDE_HEBE = ${JSON.stringify(tab)};\n`,
  "utf8"
);
console.log(`Rede Hebe: ${tab.especialidades.length} especialidades · ${tab.cid.length} faixas de CID · ${tab.criterios.length} critérios`);
console.log("gerado: nir/powerapps/App.Formulas.fx (bloco REDE HEBE) e nir/prototipo/rede-hebe-dados.js");
