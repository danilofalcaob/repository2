// Gera o pacote do PILOTO: um app só com a guia Gestão da Permanência.
//
// Saída em nir/piloto-permanencia/ (os números são os passos do guia docs/08):
//   1-criar-listas-piloto.js       script das listas (só as 6 do piloto + pacientes fictícios)
//   2-App.Formulas.fx              só as fórmulas globais que a tela usa
//   3-App.OnStart.fx               inicialização mínima
//   4-GestaoPermanencia.pa.yaml    a tela, com o menu lateral só da Permanência
//   pt-BR/                         os mesmos 2, 3 e 4 com ponto e vírgula
//   LISTAS.md                      colunas das 6 listas (para criar à mão, se o F12 estiver bloqueado)
//   modelo-carga-internacoes.csv   modelo para a carga manual de pacientes reais
//
// Tudo sai das mesmas fontes do app completo (pa/tela-permanencia.mjs,
// powerapps/App.Formulas.fx e sharepoint/provisionar-listas.js). Não edite os
// arquivos gerados: rode  node nir/ferramentas/gerar-piloto-permanencia.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { definirSintaxePtBr, definirTelasMenu } from "./pa/base.mjs";
import { telaPermanencia } from "./pa/tela-permanencia.mjs";
import { converterPtBr } from "./converter-ptbr.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const NIR = join(AQUI, "..");
const SAIDA = join(NIR, "piloto-permanencia");

// listas que o piloto usa (conferido pelo teste: são exatamente as citadas nas fórmulas)
export const LISTAS_PILOTO = ["Setores", "PerfisUsuarios", "Internacoes", "PrevisoesAlta", "PermanenciaAcompanhamento", "PermanenciaTopicos"];

// ---------------------------------------------------------------------------
// Leitura de fórmulas Power Fx: separa as fórmulas nomeadas e acha as referências
// ---------------------------------------------------------------------------

// remove textos "..." e comentários (para procurar nomes sem pegar palavras de dentro de textos)
export function semTextos(src) {
  let out = "";
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "/" && src[i + 1] === "/") {
      const j = src.indexOf("\n", i);
      i = j < 0 ? src.length : j;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      const j = src.indexOf("*/", i + 2);
      i = j < 0 ? src.length : j + 2;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
        if (src[j] === '"') break;
        j++;
      }
      out += '""';
      i = j + 1;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

// divide o App.Formulas em blocos: comentários que antecedem + "nome = ...;" + comentário da mesma linha
export function separarFormulas(src) {
  const blocos = [];
  let ini = 0;
  let prof = 0;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "/" && src[i + 1] === "/") { const j = src.indexOf("\n", i); i = j < 0 ? src.length : j; continue; }
    if (ch === "/" && src[i + 1] === "*") { const j = src.indexOf("*/", i + 2); i = j < 0 ? src.length : j + 2; continue; }
    if (ch === '"') {
      let j = i + 1;
      while (j < src.length) {
        if (src[j] === '"' && src[j + 1] === '"') { j += 2; continue; }
        if (src[j] === '"') break;
        j++;
      }
      i = j + 1;
      continue;
    }
    if ("([{".includes(ch)) prof++;
    else if (")]}".includes(ch)) prof--;
    else if (ch === ";" && prof === 0) {
      // o comentário que segue na mesma linha pertence a esta fórmula
      let fim = i + 1;
      const resto = src.slice(fim, src.indexOf("\n", fim) < 0 ? src.length : src.indexOf("\n", fim));
      if (/^\s*(\/\/.*)?$/.test(resto)) fim += resto.length;
      const texto = src.slice(ini, fim);
      const m = semTextos(texto).match(/^\s*([A-Za-z_]\w*)\s*=/);
      if (!m) throw new Error("Não reconheci a fórmula nomeada em: " + texto.slice(0, 120));
      blocos.push({ nome: m[1], texto });
      ini = fim;
    }
    i++;
  }
  return { blocos, resto: src.slice(ini) };
}

export const nomesUsados = (src) => new Set(semTextos(src).match(/[A-Za-z_]\w*/g) || []);

// fecha as dependências: parte dos nomes usados pela tela e acrescenta o que cada fórmula usa
export function fecharDependencias(blocos, inicial) {
  const porNome = new Map(blocos.map((b) => [b.nome, b]));
  const ficam = new Set();
  const fila = [...inicial].filter((n) => porNome.has(n));
  while (fila.length) {
    const n = fila.pop();
    if (ficam.has(n)) continue;
    ficam.add(n);
    for (const u of nomesUsados(porNome.get(n).texto.replace(/^\s*[A-Za-z_]\w*\s*=/, ""))) {
      if (porNome.has(u) && !ficam.has(u)) fila.push(u);
    }
  }
  return ficam;
}

// ---------------------------------------------------------------------------
// Peças do piloto
// ---------------------------------------------------------------------------

// fórmulas que mudam no piloto
const SUBSTITUI = {
  // o menu só tem a Permanência (é a única tela do app piloto)
  tblMenu: `tblMenu = Table(
    {Codigo: "PERMANENCIA", Rotulo: "Gestão da Permanência", Disponivel: true, Perfis: "NIR;PERMANENCIA;VISUALIZACAO;GERENCIA_MEDICA"}
);`,
  // quem não está em PerfisUsuarios só consulta (no app completo o padrão é SOLICITANTE)
  gPerfilPadrao: `gPerfilPadrao = "VISUALIZACAO"; // piloto: quem não está na lista PerfisUsuarios só consulta`,
};

const ONSTART = `// =====================================================================
// NIR · PILOTO da Gestão da Permanência — App.OnStart
// ---------------------------------------------------------------------
// Onde colar: selecione "App" na árvore, escolha a propriedade "OnStart"
// e cole tudo. Guia: nir/docs/08-piloto-gestao-permanencia.md
// =====================================================================
Set(varRelogio, Now());
Set(varUltimaAtualizacao, Now());
Set(varModoTV, false);
Set(varFiltroSetorPM, "TODOS");

// cadastro de setores (pequeno: fica em memória)
ClearCollect(colSetores, Sort(Setores, Ordem))

// Os pacientes, o acompanhamento e os tópicos são carregados pela tela ao
// abrir, pelo botão "Atualizar" e a cada 60 s.
`;

function cabecalhoFormulas(ptbr) {
  return `// =====================================================================
// NIR · PILOTO da Gestão da Permanência — App.Formulas (fórmulas nomeadas)
// ---------------------------------------------------------------------
// Onde colar: no Power Apps Studio, selecione "App" na árvore de telas,
// escolha a propriedade "Formulas" e cole tudo.
// Guia passo a passo: nir/docs/08-piloto-gestao-permanencia.md
//
// É um recorte do App.Formulas completo, só com o que a guia Gestão da
// Permanência usa. Quando o app crescer, troque este arquivo pelo completo
// (nir/powerapps/${ptbr ? "pt-BR/" : ""}App.Formulas.fx).
//
// SINTAXE: ${ptbr
    ? "esta é a versão com ponto e vírgula entre argumentos (Power Apps em\n// português). Se o seu Power Apps usa vírgula, use o arquivo da pasta de cima."
    : "vírgula entre argumentos (Power Apps em inglês). Se no seu Power Apps\n// as fórmulas aparecem com ponto e vírgula entre argumentos, por exemplo\n// If(a; b; c), use o arquivo pt-BR/2-App.Formulas.fx."}
// =====================================================================
`;
}

function formulasPiloto(telaYaml) {
  // sem as faixas "// =====" (cabeçalho do arquivo completo e divisões de fases)
  const src = readFileSync(join(NIR, "powerapps", "App.Formulas.fx"), "utf8").replace(/^\/\/ =+\n(?:\/\/.*\n)*?\/\/ =+\n/gm, "");
  const { blocos } = separarFormulas(src);
  for (const [nome, novo] of Object.entries(SUBSTITUI)) {
    const b = blocos.find((x) => x.nome === nome);
    if (!b) throw new Error("Fórmula a substituir não existe mais: " + nome);
    // mantém as linhas em branco e de comentário que vêm antes da fórmula
    const linhas = b.texto.split("\n");
    let k = 0;
    while (k < linhas.length && /^\s*(\/\/.*)?$/.test(linhas[k])) k++;
    b.texto = linhas.slice(0, k).concat(novo).join("\n");
  }
  const ficam = fecharDependencias(blocos, new Set([...nomesUsados(telaYaml), ...nomesUsados(ONSTART)]));
  const corpo = blocos
    .filter((b) => ficam.has(b.nome))
    .map((b) => b.texto)
    .join("")
    .replace(/^\s*\n/, "")
    .replace(/\n{3,}/g, "\n\n");
  return { texto: cabecalhoFormulas(false) + "\n" + corpo.trimEnd() + "\n", nomes: ficam };
}

function scriptListas() {
  let s = readFileSync(join(NIR, "sharepoint", "provisionar-listas.js"), "utf8");
  const troca = [
    ["  const SOMENTE = null;", `  const SOMENTE = ${JSON.stringify(LISTAS_PILOTO)};`],
    ["  const PACIENTES_TESTE = false;", "  const PACIENTES_TESTE = true;"],
  ];
  for (const [a, b] of troca) {
    if (!s.includes(a)) throw new Error("Marcador não encontrado em provisionar-listas.js: " + a);
    s = s.replace(a, b);
  }
  // cabeçalho próprio do piloto no lugar do comentário inicial do script completo
  const fim = s.indexOf("*/");
  if (!s.startsWith("/*") || fim < 0) throw new Error("provisionar-listas.js deveria começar com um comentário /* ... */");
  return `/*
 * NIR · PILOTO da Gestão da Permanência — criação das listas do SharePoint
 * ------------------------------------------------------------------
 * Guia passo a passo: nir/docs/08-piloto-gestao-permanencia.md (etapa 2)
 *
 * O que faz:
 *   - cria (ou completa) as 6 listas do piloto: ${LISTAS_PILOTO.join(", ")};
 *   - cadastra os 14 setores e coloca você como perfil "NIR";
 *   - cria em Internacoes o modo de exibição "Carga manual";
 *   - deixa a coluna Title com o nome "Title" (em sites em português ela
 *     aparece como "Título", e o app procura "Title");
 *   - cadastra 9 pacientes FICTÍCIOS (atendimentos TESTE-0001 a TESTE-0009),
 *     para testar sem dados reais.
 *
 * Como usar:
 *   1. Abra a página inicial do site do SharePoint do NIR no Edge ou Chrome.
 *   2. Pressione F12 e abra a aba "Console".
 *   3. Cole este arquivo inteiro e pressione Enter.
 *   4. Acompanhe as mensagens [NIR]. Ao final aparece "Concluído".
 *
 * Pode rodar quantas vezes quiser: só cria o que falta e nunca apaga nada.
 * Mais tarde, o script completo (nir/sharepoint/provisionar-listas.js) pode
 * rodar no mesmo site para criar as listas das outras guias.
 *
 * Usa apenas a SUA permissão no site (você precisa ser proprietário do site).
 * Não envia nada para fora do SharePoint do hospital.
 *
 * Arquivo gerado por nir/ferramentas/gerar-piloto-permanencia.mjs: não edite.
 */` + s.slice(fim + 2);
}

// definição das listas, lida do script de provisionamento (fonte única)
export function lerListas() {
  const s = readFileSync(join(NIR, "sharepoint", "provisionar-listas.js"), "utf8");
  const m = s.match(/const LISTAS = (\[[\s\S]*?\n  \]);/);
  if (!m) throw new Error("Não achei a definição LISTAS em provisionar-listas.js");
  return vm.runInNewContext("(" + m[1] + ")");
}

const TIPOS = {
  Text: "Uma linha de texto",
  Note: "Várias linhas de texto (texto sem formatação)",
  Number: "Número",
  DateTime: "Data e hora (ative \"Incluir hora\")",
  Date: "Data (sem hora)",
  Boolean: "Sim/Não",
};

function listasMd() {
  const defs = lerListas().filter((d) => LISTAS_PILOTO.includes(d.titulo));
  let md = `# Listas do piloto (criação manual)

Use só se o script \`1-criar-listas-piloto.js\` não puder rodar (F12 bloqueado).
O passo a passo está em [../docs/08-piloto-gestao-permanencia.md](../docs/08-piloto-gestao-permanencia.md).

Para cada lista:
1. No site, **Novo > Lista > Lista em branco**, com o nome exatamente igual ao título abaixo.
2. Renomeie a coluna **Título** para **Title**: clique no cabeçalho **Título** >
   **Configurações da coluna > Editar** > nome \`Title\` > **Salvar**.
3. Crie cada coluna com **+ Adicionar coluna**, com o nome exato (sem acento e sem
   espaço) e o tipo indicado.
4. Índices: **Configurações da lista > Colunas indexadas > Criar novo índice**, uma
   vez para cada coluna marcada com ✔ em "Índice".
5. Valores únicos: na configuração da coluna, **Impor valores exclusivos = Sim**
   (a coluna precisa estar indexada antes).

> Gerado por \`ferramentas/gerar-piloto-permanencia.mjs\` a partir de
> \`sharepoint/provisionar-listas.js\`. Não edite à mão.
`;
  for (const d of defs) {
    md += `\n## \`${d.titulo}\`\n\n${d.descricao.replace(/^NIR · /, "")}\n\n| Coluna | Tipo | Índice | Valores únicos |\n|---|---|:-:|:-:|\n`;
    md += `| Title | (já existe: renomeie "Título" para "Title") | ${d.tituloIdx || d.tituloUnico ? "✔" : ""} | ${d.tituloUnico ? "✔" : ""} |\n`;
    for (const [nome, tipo, o = {}] of d.campos) {
      const padrao = tipo === "Boolean" ? ` · padrão ${o.padrao === "1" ? "Sim" : "Não"}` : "";
      md += `| ${nome} | ${TIPOS[tipo]}${padrao} | ${o.idx || o.unico ? "✔" : ""} | ${o.unico ? "✔" : ""} |\n`;
    }
  }
  md += `
## Depois de criar as listas

- **Setores:** cadastre os setores (Title = nome, Codigo, Sigla, Ordem, Ativo = Sim).
  Os códigos usados pelo app são: PS_GERAL, PS_ONCO, EMERGENCIA, UTI, UI4_P1, UI4_SM,
  UI6_P1 a UI6_P4 e UI7_P1 a UI7_P4.
- **PerfisUsuarios:** cadastre-se com Title = seu nome, Email = seu e-mail **em
  minúsculas**, Perfil = \`NIR\`, Ativo = Sim.
- **Internacoes:** cadastre alguns pacientes de teste (Status = \`INTERNADO\` e data de
  internação de mais de 15 dias atrás).
`;
  return md;
}

const CSV = [
  "Title;Paciente;Prontuario;SetorCodigo;Leito;DataInternacao;Medico;Status",
  "EXEMPLO-1;Paciente Exemplo Um (apague esta linha);000001;UI6_P1;601-A;05/11/2026 10:00;Dra. Exemplo;INTERNADO",
  "EXEMPLO-2;Paciente Exemplo Dois (apague esta linha);000002;UTI;UTI-03;20/10/2026 08:30;Dr. Exemplo;INTERNADO",
].join("\r\n") + "\r\n";

// ---------------------------------------------------------------------------
// monta o conteúdo de cada arquivo do piloto: [[nome, conteúdo], ...]
export function montarPiloto() {
  definirTelasMenu(["PERMANENCIA"]);
  definirSintaxePtBr(false);
  const tela = telaPermanencia();
  definirSintaxePtBr(true);
  const telaPt = telaPermanencia();
  definirSintaxePtBr(false);
  definirTelasMenu(null);

  const { texto: formulas } = formulasPiloto(tela);
  const corpoPt = converterPtBr(formulas.slice(cabecalhoFormulas(false).length));
  return [
    ["1-criar-listas-piloto.js", scriptListas()],
    ["2-App.Formulas.fx", formulas],
    ["3-App.OnStart.fx", ONSTART],
    ["4-GestaoPermanencia.pa.yaml", tela],
    ["pt-BR/2-App.Formulas.fx", cabecalhoFormulas(true) + corpoPt],
    ["pt-BR/3-App.OnStart.fx", converterPtBr(ONSTART)],
    ["pt-BR/4-GestaoPermanencia.pa.yaml", telaPt],
    ["LISTAS.md", listasMd()],
    ["modelo-carga-internacoes.csv", "\uFEFF" + CSV],
  ];
}

export const PASTA_PILOTO = SAIDA;

export function gerarPiloto() {
  mkdirSync(join(SAIDA, "pt-BR"), { recursive: true });
  for (const [nome, conteudo] of montarPiloto()) {
    writeFileSync(join(SAIDA, nome), conteudo, "utf8");
    console.log("gerado: nir/piloto-permanencia/" + nome);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) gerarPiloto();
