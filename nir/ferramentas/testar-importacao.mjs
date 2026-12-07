// Testes automáticos das regras do NIR (mesma lógica das fórmulas do Power Apps).
// Uso: node nir/ferramentas/testar-importacao.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = dirname(fileURLToPath(import.meta.url));
const NIR = createRequire(import.meta.url)(join(AQUI, "..", "prototipo", "logica.js"));
const ex = (n) => readFileSync(join(AQUI, "..", "exemplos", n), "utf8");

let ok = 0;
let falhas = 0;
function teste(nome, fn) {
  try {
    fn();
    ok++;
    console.log("  ✓", nome);
  } catch (e) {
    falhas++;
    console.log("  ✗", nome, "\n     ", e.message);
  }
}

const TODOS = ["PS_GERAL", "PS_ONCO", "EMERGENCIA", "UTI", "UI4_P1", "UI4_SM", "UI6_P1", "UI6_P2", "UI6_P3", "UI6_P4", "UI7_P1", "UI7_P2", "UI7_P3", "UI7_P4"];
const novoEstado = () => ({ internacoes: [], movimentacoes: [], censoResumo: {}, importacoes: [], solicitacoes: [] });

function importar(estado, arquivoOuTexto, setor, chaveData, janela, agora, setoresRotina = TODOS) {
  const texto = arquivoOuTexto.includes("\t") ? arquivoOuTexto : ex(arquivoOuTexto);
  const lido = NIR.lerCenso(texto);
  assert.ok(lido.ok, lido.erro);
  const { previa, ausentes } = NIR.classificar(lido.censo, setor, estado.internacoes, agora);
  const r = NIR.aplicarImportacao(estado, { setor, chaveData, janela, previa, ausentes, leitos: 10, agora, setoresRotina });
  return { lido, previa, ausentes, ...r };
}

console.log("Sinônimos de colunas");
teste("logica.js e App.Formulas.fx têm exatamente os mesmos sinônimos", () => {
  const fx = readFileSync(join(AQUI, "..", "powerapps", "App.Formulas.fx"), "utf8");
  const bloco = fx.slice(fx.indexOf("tblMapaColunas = Table("), fx.indexOf(");", fx.indexOf("tblMapaColunas = Table(")));
  const pares = [...bloco.matchAll(/\{Campo: "(\w+)", Sinonimo: "([^"]+)"\}/g)].map((m) => m[1] + "=" + m[2]).sort();
  const js = Object.entries(NIR.MAPA_COLUNAS).flatMap(([c, s]) => s.map((x) => c + "=" + x)).sort();
  assert.deepEqual(js, pares);
});

console.log("Leitura do Ctrl+E");
teste("acha o cabeçalho depois das linhas de título e ignora a linha de total", () => {
  const r = NIR.lerCenso(ex("manha-PS_GERAL.tsv"));
  assert.equal(r.linhaCab, 3);
  assert.equal(r.censo.length, 6);
  assert.equal(r.ignoradas, 1);
  assert.deepEqual(r.colunasFaltando, []);
  assert.equal(r.censo[0].NrAtendimento, "900101");
  assert.equal(r.censo[0].Leito, "PS-01");
  assert.equal(r.censo[0].DataInternacao.getDate(), 22);
  assert.equal(r.censo[0].DataInternacao.getHours(), 8);
  assert.equal(r.censo[0].Especialidade, "CLÍNICA MÉDICA");
});
teste("texto sem coluna de atendimento é recusado", () => {
  assert.equal(NIR.lerCenso("Nome\tLeito\nFulano\t1").ok, false);
});
teste("atendimento com pontos é normalizado (900.101 → 900101)", () => {
  const r = NIR.lerCenso("Atendimento\tPaciente\tLeito\tData Internação\n900.101\tX\t1\t01/11/2026");
  assert.equal(r.censo[0].NrAtendimento, "900101");
});

console.log("Cenário manhã → tarde");
const estado = novoEstado();
const d = (s) => new Date(s);
teste("manhã: 3 setores importados, todos os pacientes como novos", () => {
  const a = importar(estado, "manha-PS_GERAL.tsv", "PS_GERAL", "2026-11-23", "MANHA", d("2026-11-23T09:05:00"));
  const b = importar(estado, "manha-UTI.tsv", "UTI", "2026-11-23", "MANHA", d("2026-11-23T09:10:00"));
  const c = importar(estado, "manha-UI6_P1.tsv", "UI6_P1", "2026-11-23", "MANHA", d("2026-11-23T09:15:00"));
  assert.equal(a.previa.filter((p) => p.Classe === "NOVO").length, 6);
  assert.equal(b.previa.length, 5);
  assert.equal(c.previa.length, 6);
  assert.equal(estado.internacoes.length, 17);
  assert.equal(a.rotinaCompleta, false);
});
teste("UTI: 2 pacientes com 15 dias ou mais no resumo do censo (internados em 01/11 e 05/11)", () => {
  assert.equal(estado.censoResumo["2026-11-23|MANHA|UTI"].Perm15d, 2);
});
teste("tarde UI6-P1: 1 transferência, 1 troca de leito, 1 saída", () => {
  const r = importar(estado, "tarde-UI6_P1.tsv", "UI6_P1", "2026-11-23", "TARDE", d("2026-11-23T17:10:00"));
  const classe = (at) => r.previa.find((p) => p.NrAtendimento === at).Classe;
  assert.equal(classe("900102"), "TRANSFERENCIA");
  assert.equal(classe("900302"), "TROCA_LEITO");
  assert.equal(classe("900301"), "SEM_MUDANCA");
  assert.deepEqual(r.ausentes.map((a) => a.NrAtendimento), ["900303"]);
  const p102 = estado.internacoes.find((i) => i.NrAtendimento === "900102");
  assert.equal(p102.SetorCodigo, "UI6_P1");
  assert.equal(p102.Leito, "603");
  assert.equal(estado.internacoes.find((i) => i.NrAtendimento === "900303").Status, "SAIDA_VERIFICAR");
  const mov = estado.movimentacoes.filter((m) => m.JanelaChave === "2026-11-23|TARDE").map((m) => m.Tipo).sort();
  assert.deepEqual(mov, ["SAIDA_VERIFICAR", "TRANSFERENCIA", "TROCA_LEITO"]);
});

console.log("Fechamento da rotina (alta presumida)");
teste("quando todos os setores da rotina chegam, quem sumiu vira alta presumida", () => {
  const e = novoEstado();
  const rot = ["PS_GERAL", "UTI", "UI6_P1"];
  importar(e, "manha-PS_GERAL.tsv", "PS_GERAL", "2026-11-23", "MANHA", d("2026-11-23T09:00:00"), rot);
  importar(e, "manha-UTI.tsv", "UTI", "2026-11-23", "MANHA", d("2026-11-23T09:01:00"), rot);
  importar(e, "manha-UI6_P1.tsv", "UI6_P1", "2026-11-23", "MANHA", d("2026-11-23T09:02:00"), rot);
  // tarde: UI6 primeiro (900102 chega do PS, 900303 some), depois PS sem o 900102, depois UTI
  const t1 = importar(e, "tarde-UI6_P1.tsv", "UI6_P1", "2026-11-23", "TARDE", d("2026-11-23T17:00:00"), rot);
  assert.equal(t1.rotinaCompleta, false);
  assert.equal(t1.proximoSetor, "PS_GERAL");
  const psTarde = ex("manha-PS_GERAL.tsv").split("\r\n").filter((l) => !l.includes("900102")).join("\r\n");
  const t2 = importar(e, psTarde, "PS_GERAL", "2026-11-23", "TARDE", d("2026-11-23T17:05:00"), rot);
  assert.equal(t2.ausentes.length, 0, "900102 já está na UI6, não pode virar ausente do PS");
  const t3 = importar(e, "manha-UTI.tsv", "UTI", "2026-11-23", "TARDE", d("2026-11-23T17:10:00"), rot);
  assert.equal(t3.rotinaCompleta, true);
  assert.equal(t3.altasPresumidas, 1);
  assert.equal(e.internacoes.find((i) => i.NrAtendimento === "900303").Status, "ALTA_PRESUMIDA");
  assert.equal(e.internacoes.find((i) => i.NrAtendimento === "900102").Status, "INTERNADO");
});
teste("paciente com alta presumida que reaparece no mesmo setor volta como retorno", () => {
  const e = novoEstado();
  const rot = ["UI6_P1"];
  importar(e, "manha-UI6_P1.tsv", "UI6_P1", "2026-11-23", "MANHA", d("2026-11-23T09:00:00"), rot);
  importar(e, "tarde-UI6_P1.tsv", "UI6_P1", "2026-11-23", "TARDE", d("2026-11-23T17:00:00"), rot); // 900303 → alta presumida
  assert.equal(e.internacoes.find((i) => i.NrAtendimento === "900303").Status, "ALTA_PRESUMIDA");
  const r = importar(e, "manha-UI6_P1.tsv", "UI6_P1", "2026-11-23", "NOITE", d("2026-11-23T23:00:00"), rot);
  assert.equal(r.previa.find((p) => p.NrAtendimento === "900303").Classe, "RETORNO");
});
teste("leito cedido + paciente aparece no destino → solicitação concluída", () => {
  const e = novoEstado();
  importar(e, "manha-PS_GERAL.tsv", "PS_GERAL", "2026-11-23", "MANHA", d("2026-11-23T09:00:00"));
  importar(e, "manha-UI6_P1.tsv", "UI6_P1", "2026-11-23", "MANHA", d("2026-11-23T09:01:00"));
  e.solicitacoes.push({ NrAtendimento: "900102", SetorDestino: "UI6_P1", Status: "LEITO_CEDIDO" });
  importar(e, "tarde-UI6_P1.tsv", "UI6_P1", "2026-11-23", "TARDE", d("2026-11-23T17:00:00"));
  assert.equal(e.solicitacoes[0].Status, "CONCLUIDA");
});

console.log("Dia do NIR e rotinas");
teste("janelas: 07h–13h manhã, 13h–20h tarde, 20h–03h noite, 03h–07h madrugada", () => {
  const j = (s) => NIR.janelaDe(d(s));
  assert.equal(j("2026-11-23T07:00:00").janelaChave, "2026-11-23|MANHA");
  assert.equal(j("2026-11-23T12:59:00").janela, "MANHA");
  assert.equal(j("2026-11-23T13:00:00").janela, "TARDE");
  assert.equal(j("2026-11-23T20:00:00").janela, "NOITE");
  assert.equal(j("2026-11-24T02:30:00").janelaChave, "2026-11-23|NOITE");
  assert.equal(j("2026-11-24T05:00:00").janelaChave, "2026-11-23|MADRUGADA");
  assert.equal(j("2026-11-24T06:59:00").janelaChave, "2026-11-23|MADRUGADA");
});
teste("situação das rotinas às 10h30 com a manhã incompleta", () => {
  const imps = [{ ChaveData: "2026-11-23", Janela: "MANHA", TipoGuia: "CENSO", SetorCodigo: "UTI" }];
  const s = NIR.statusRotina(imps, ["UTI", "PS_GERAL"], d("2026-11-23T10:30:00"));
  const m = s.find((x) => x.codigo === "MANHA");
  assert.equal(m.recebidos, 1);
  assert.equal(m.situacao, "Atrasada"); // 09h + 60 min de tolerância
  assert.deepEqual(m.faltam, ["PS_GERAL"]);
  assert.equal(s.find((x) => x.codigo === "TARDE").situacao, "Aguardando");
});

console.log("SLA");
teste("cores do cronômetro: verde < 70%, amarelo 70–99%, vermelho ≥ 100%", () => {
  const sol = { SolicitadoEm: d("2026-11-23T09:00:00"), SLAMinutos: 100 };
  assert.equal(NIR.nivelSla(NIR.slaPct(sol, d("2026-11-23T10:00:00"))), "verde");
  assert.equal(NIR.nivelSla(NIR.slaPct(sol, d("2026-11-23T10:15:00"))), "amarelo");
  assert.equal(NIR.nivelSla(NIR.slaPct(sol, d("2026-11-23T10:40:00"))), "vermelho");
  assert.equal(NIR.crono(3725), "01:02:05");
  assert.equal(NIR.minutosTexto(135), "2h 15min");
});


console.log("Metas e agenda de cateterismos");
const blocoFx = (nome) => {
  const fx = readFileSync(join(AQUI, "..", "powerapps", "App.Formulas.fx"), "utf8");
  const i = fx.indexOf(nome + " = Table(");
  return [...fx.slice(i, fx.indexOf(");", i)).matchAll(/\{Campo: "(\w+)", Sinonimo: "([^"]+)"\}/g)].map((m) => m[1] + "=" + m[2]).sort();
};
const paresJs = (mapa) => Object.entries(mapa).flatMap(([c, s]) => s.map((x) => c + "=" + x)).sort();
teste("sinônimos de metas e de cateterismos iguais aos do app", () => {
  assert.deepEqual(paresJs(NIR.MAPA_METAS), blocoFx("tblMapaMetas"));
  assert.deepEqual(paresJs(NIR.MAPA_CATE), blocoFx("tblMapaCate"));
});
teste("competência aceita AAAA-MM, MM/AAAA e dd/mm/aaaa", () => {
  assert.equal(NIR.competencia("2026-9"), "2026-09");
  assert.equal(NIR.competencia("10/2026"), "2026-10");
  assert.equal(NIR.competencia("01/11/2026"), "2026-11");
  assert.equal(NIR.competencia("out/26"), "");
});
teste("modelo de metas: casa indicador por código ou nome e aponta problemas", () => {
  const cad = [{ Codigo: "GIRO_LEITO", Title: "Giro de leito", MetaPadrao: 4 }, { Codigo: "ALTAS_ATE_12H", Title: "Altas até as 12h", MetaPadrao: 40 }];
  const r = NIR.lerMetas("Modelo de metas\nIndicador\tCompetência\tMeta\tRealizado\nGIRO_LEITO\t10/2026\t4,5\t4,2\nAltas até as 12h\t2026-10\t\t38\nXYZ\t2026-10\t1\t1\nGIRO_LEITO\t13/13\t1\t", cad);
  assert.equal(r.itens.length, 4);
  assert.deepEqual([r.itens[0].Codigo, r.itens[0].Competencia, r.itens[0].Meta, r.itens[0].Realizado], ["GIRO_LEITO", "2026-10", 4.5, 4.2]);
  assert.equal(r.itens[1].Meta, 40, "sem meta na linha usa a meta padrão");
  assert.equal(r.itens[2].Problema, "indicador não cadastrado");
  assert.equal(r.itens[3].Problema, "competência inválida");
});
teste("agenda de cateterismos: tipo deduzido e duplicados ignorados", () => {
  const texto = "Agenda Hemodinâmica\nData\tHora\tPaciente\tTipo\tAtendimento\n25/11/2026\t08:00\tFULANO A\tExterno eletivo\t\n25/11/2026\t09:30\tFULANO B\tInternado - urgência\t900201\n26/11/2026\t\tFULANO C\t\t900305\n26/11/2026\t10:00\tFULANO D\tUrgência relativa\t\nxx\t10:00\tFULANO E\t\t";
  const r = NIR.lerAgendaCate(texto, [{ Title: "Fulano A", DataHoraExame: new Date(2026, 10, 25, 7, 0) }]);
  const t = r.itens.map((i) => i.Tipo);
  assert.deepEqual(t, ["EXTERNO_ELETIVO", "INTERNADO_URGENCIA", "INTERNADO_ELETIVO", "EXTERNO_URGENCIA_RELATIVA", "EXTERNO_ELETIVO"]);
  assert.equal(r.itens[0].Problema, "já está na agenda");
  assert.equal(r.itens[1].DataHora.getHours(), 9);
  assert.equal(r.itens[4].Problema, "data inválida");
});
teste("meta automática: média ou soma dos indicadores diários do mês; atingida conforme o sentido", () => {
  const ind = [
    { Indicador: "TEMPO_MEDIO_CESSAO_MIN", ChaveData: "2026-10-01", Valor: 100 },
    { Indicador: "TEMPO_MEDIO_CESSAO_MIN", ChaveData: "2026-10-02", Valor: 131 },
    { Indicador: "VAGAS_CANCELADAS", ChaveData: "2026-10-01", Valor: 2 },
    { Indicador: "VAGAS_CANCELADAS", ChaveData: "2026-10-05", Valor: 3 },
  ];
  const tempo = { Fonte: "AUTOMATICA", IndicadorDiario: "TEMPO_MEDIO_CESSAO_MIN", Agregacao: "MEDIA" };
  const canc = { Fonte: "AUTOMATICA", IndicadorDiario: "VAGAS_CANCELADAS", Agregacao: "SOMA" };
  assert.equal(NIR.valorMeta(tempo, "2026-10", ind, []), 115.5);
  assert.equal(NIR.valorMeta(canc, "2026-10", ind, []), 5);
  assert.equal(NIR.valorMeta(tempo, "2026-09", ind, []), null);
  assert.equal(NIR.atingiu(115.5, 120, "MENOR"), true);
  assert.equal(NIR.atingiu(70, 80, "MAIOR"), false);
});

console.log("Radiointervenção (planilha do Forms)");
teste("sinônimos da planilha do Forms iguais aos do app", () => {
  assert.deepEqual(paresJs(NIR.MAPA_RADIO), blocoFx("tblMapaRadio"));
});
teste("planilha do Forms: colunas automáticas, prioridade e respostas já importadas", () => {
  const texto = [
    "ID\tHora de início\tHora de conclusão\tEmail\tNome\tNome do paciente\tNúmero do atendimento\tProcedimento solicitado\tPrioridade\tIndicação clínica",
    "17\t02/12/2026 09:58\t02/12/2026 10:02\tDR.A@HOSPITAL.ORG\tDr. A. Ramos\tPACIENTE R1\t900301\tDrenagem percutânea\tUrgente\tColeção abdominal",
    "18\t3/12/26 08:10\t3/12/26 08:15\tdra.b@hospital.org\tDra. B. Lima\tPACIENTE R2\t\tBiópsia guiada\tEletivo\tNódulo pulmonar",
    "19\t03/12/2026 11:00\t\tx@h.org\tDr. C\tPACIENTE R3\t\tNefrostomia\t\t",
  ].join("\r\n");
  const r = NIR.lerPlanilhaRadio(texto, [{ FormsId: "17", Title: "PACIENTE R1", SolicitadoEm: new Date(2026, 11, 2, 10, 2) }]);
  assert.equal(r.itens.length, 3);
  assert.equal(r.itens[0].Problema, "já importado (mesmo ID do Forms)");
  assert.equal(r.itens[0].Prioridade, "URGENTE");
  assert.equal(r.itens[0].Medico, "Dr. A. Ramos");
  assert.equal(r.itens[0].Email, "dr.a@hospital.org");
  assert.equal(r.itens[1].Problema, "");
  assert.equal(r.itens[1].SolicitadoEm.getFullYear(), 2026, "ano com 2 dígitos vira 20xx");
  assert.equal(r.itens[1].Prioridade, "ELETIVA");
  assert.equal(r.itens[2].Problema, "data da solicitação inválida");
});

console.log("Rede Hebe (protocolo de oncologia / CROSS)");
const PROT_HEBE = JSON.parse(readFileSync(join(AQUI, "..", "dados", "rede-hebe-protocolo.json"), "utf8"));
const TAB_HEBE = NIR.hebeTabelas(PROT_HEBE);
const critHebe = (esp, trecho) => TAB_HEBE.criterios.find((c) => c.Esp === esp && c.Criterio.includes(trecho)).Codigo;
const casoHebe = (extra) => NIR.hebeAvaliar({ cid: "C50.9", sitioPrimario: true, especialidade: "cir_mastologia", confirmacao: "AP", criterio: "", requisito: false, ficha: true, documento: true, ...extra }, TAB_HEBE);
teste("CID vira número e as faixas do protocolo são lidas", () => {
  assert.deepEqual(NIR.hebeCid(" c50.9 "), { ok: true, cid: "C50.9", ini: 3509, fim: 3509, completo: true });
  assert.deepEqual(NIR.hebeCid("C50"), { ok: true, cid: "C50", ini: 3500, fim: 3509, completo: false });
  assert.equal(NIR.hebeCid("C61").completo, true, "C61 não tem subdivisão na CID-10");
  assert.equal(NIR.hebeCid("C5O").ok, false);
  assert.deepEqual(NIR.hebeFaixa("C00-C14"), [3000, 3149]);
  assert.deepEqual(NIR.hebeFaixa("D38.1-D38.6"), [4381, 4386]);
  assert.equal(TAB_HEBE.especialidades.length, 15);
  assert.deepEqual(TAB_HEBE.onco.map((f) => [f.Ini, f.Fim]), [[3000, 3979], [4000, 4099], [4370, 4489]]);
});
teste("especialidades sugeridas a partir do CID", () => {
  assert.deepEqual(casoHebe({ cid: "C73" }).compativeis.sort(), ["cir_cabeca_pescoco", "onco_clinica", "onco_iodoterapia", "onco_pediatria", "onco_radioterapia"]);
  assert.ok(casoHebe({ cid: "C43.1" }).compativeis.includes("cir_oftalmologia"));
  assert.ok(casoHebe({ cid: "D38.4" }).compativeis.includes("cir_torax"));
  assert.ok(!casoHebe({ cid: "D38.0" }).compativeis.includes("cir_torax"));
});
teste("anatomopatológico + ficha + laudo = apto; faltas viram pendências", () => {
  assert.equal(casoHebe({}).resultado, "ELEGIVEL");
  const r = casoHebe({ cid: "C50", sitioPrimario: false, ficha: false, documento: false });
  assert.equal(r.resultado, "PENDENTE");
  assert.deepEqual(r.pendencias, [
    "Informe o CID com 4 dígitos (ex.: C50.9)",
    "Confirme que o CID é do sítio primário (as regras não valem para metástases)",
    "Preencher a ficha de solicitação no Portal CROSS (Ambulatorial > Regulação)",
    "Anexar o laudo anatomopatológico",
  ]);
  assert.deepEqual(casoHebe({ especialidade: "cir_urologia" }).pendencias, ["O CID não consta da agenda desta especialidade no CROSS"]);
  assert.equal(casoHebe({ cid: "I10" }).resultado, "NAO_ONCOLOGICO");
  assert.equal(casoHebe({ cid: "xx" }).resultado, "PENDENTE");
});
teste("regras especiais: mama, próstata (serviço secundário) e tórax (PBAAR)", () => {
  const img = (extra) => casoHebe({ confirmacao: "IMAGEM_LAB", ...extra });
  assert.equal(img({ criterio: critHebe("cir_mastologia", "BI-RADS 4") }).resultado, "ELEGIVEL");
  assert.equal(img({ criterio: "" }).pendencias[0], "Escolha o critério da regra especial");
  const palp = img({ criterio: critHebe("cir_mastologia", "palpáveis") });
  assert.equal(palp.resultado, "SECUNDARIO");
  assert.match(palp.orientacao, /serviço secundário/);
  const prostata = { cid: "C61", especialidade: "cir_urologia" };
  assert.equal(img({ ...prostata, criterio: critHebe("cir_urologia", "entre 10 e 100") }).resultado, "SECUNDARIO");
  assert.equal(img({ ...prostata, criterio: critHebe("cir_urologia", "maior que 100") }).resultado, "ELEGIVEL");
  const torax = { cid: "C34.1", especialidade: "cir_torax", criterio: critHebe("cir_torax", "Nódulo pulmonar") };
  assert.deepEqual(img(torax).pendencias, ["Obrigatório: Exclusão de tuberculose pulmonar (PBAAR negativo)"]);
  assert.equal(img({ ...torax, requisito: true }).resultado, "ELEGIVEL");
});
teste("sem anatomopatológico e sem regra especial = completar investigação", () => {
  assert.equal(casoHebe({ confirmacao: "SEM" }).resultado, "INVESTIGAR");
  assert.equal(casoHebe({ cid: "C44.3", especialidade: "cir_dermato_plastica", confirmacao: "IMAGEM_LAB" }).resultado, "INVESTIGAR");
  assert.equal(casoHebe({ cid: "C61", especialidade: "onco_pediatria", confirmacao: "IMAGEM_LAB", criterio: "onco_pediatria-1" }).resultado, "ELEGIVEL");
});
teste("tabelas da Rede Hebe no App.Formulas estão em dia com o protocolo e com logica.js", () => {
  const fx = readFileSync(join(AQUI, "..", "powerapps", "App.Formulas.fx"), "utf8");
  for (const c of TAB_HEBE.criterios) assert.ok(fx.includes(`{Codigo: "${c.Codigo}", Esp: "${c.Esp}"`), "falta o critério " + c.Codigo);
  for (const f of TAB_HEBE.cid) assert.ok(fx.includes(`{Esp: "${f.Esp}", Ini: ${f.Ini}, Fim: ${f.Fim}}`), `falta a faixa ${f.Esp} ${f.Ini}`);
  assert.equal((fx.match(/\{Esp: "/g) || []).length, TAB_HEBE.cid.length, "faixas a mais no App.Formulas: rode gerar-rede-hebe.mjs");
  for (const [cod, rot] of Object.entries(NIR.HEBE_RESULTADOS)) assert.ok(fx.includes(`{Codigo: "${cod}", Value: "${rot}"`), "rótulo diferente: " + cod);
});
teste("textos da avaliação iguais no app (12-RedeHebe) e em logica.js", () => {
  const yaml = readFileSync(join(AQUI, "..", "powerapps", "telas", "12-RedeHebe.pa.yaml"), "utf8");
  const textos = new Set();
  const cenarios = [{ cid: "C50", sitioPrimario: false, ficha: false, documento: false, especialidade: "", confirmacao: "" }, { especialidade: "cir_urologia" }, { confirmacao: "IMAGEM_LAB", documento: false }, { confirmacao: "SEM" }, { cid: "C44.3", especialidade: "cir_dermato_plastica", confirmacao: "IMAGEM_LAB" }, { cid: "I10" }, { cid: "C50" }];
  for (const cen of cenarios) {
    const r = casoHebe(cen);
    r.pendencias.forEach((p) => textos.add(p));
    if (r.resultado !== "ELEGIVEL") textos.add(r.orientacao);
  }
  assert.ok(textos.size >= 12);
  for (const t of textos) assert.ok(yaml.includes(t), "texto ausente na tela: " + t);
});

// ---------------------------------------------------------------------------
console.log("\nPiloto da Gestão da Permanência (nir/piloto-permanencia)");
const PIL = await import("./gerar-piloto-permanencia.mjs");
const pilotoArq = Object.fromEntries(PIL.montarPiloto());
const pilotoFx = [pilotoArq["2-App.Formulas.fx"], pilotoArq["3-App.OnStart.fx"], pilotoArq["4-GestaoPermanencia.pa.yaml"]];
const pilotoCodigo = PIL.semTextos(pilotoFx.join("\n"));
const TODAS_LISTAS = PIL.lerListas();

teste("os arquivos do piloto estão em dia (rode gerar-piloto-permanencia.mjs)", () => {
  for (const [nome, conteudo] of Object.entries(pilotoArq)) {
    assert.equal(readFileSync(join(PIL.PASTA_PILOTO, nome), "utf8"), conteudo, "desatualizado: " + nome);
  }
});
teste("o piloto usa exatamente as 6 listas que o script do piloto cria", () => {
  const usadas = TODAS_LISTAS.map((d) => d.titulo).filter((t) => new RegExp("\\b" + t + "\\b").test(pilotoCodigo));
  assert.deepEqual([...usadas].sort(), [...PIL.LISTAS_PILOTO].sort());
  assert.ok(pilotoArq["1-criar-listas-piloto.js"].includes(`const SOMENTE = ${JSON.stringify(PIL.LISTAS_PILOTO)};`));
  assert.ok(pilotoArq["1-criar-listas-piloto.js"].includes("const PACIENTES_TESTE = true;"));
});
teste("a tela do piloto não cita outras telas e só tem a Permanência no menu", () => {
  const telas = new Set(pilotoCodigo.match(/\bscr[A-Z]\w*/g));
  assert.deepEqual([...telas], ["scrPermanencia"]);
  const menu = PIL.separarFormulas(pilotoArq["2-App.Formulas.fx"]).blocos.find((b) => b.nome === "tblMenu").texto;
  assert.deepEqual(menu.match(/Codigo: "\w+"/g), ['Codigo: "PERMANENCIA"']);
});
teste("toda fórmula global, variável e coleção usada no piloto é definida no piloto", () => {
  const definidas = new Set(PIL.separarFormulas(pilotoArq["2-App.Formulas.fx"]).blocos.map((b) => b.nome));
  const globais = new Set(pilotoCodigo.match(/\b(?:g[A-Z]\w*|tbl[A-Z]\w*|cor[A-Z]\w*|hex[A-Z]\w*)\b/g));
  assert.deepEqual([...globais].filter((g) => !definidas.has(g)), []);
  const vars = new Set(pilotoCodigo.match(/\bvar[A-Z]\w*/g));
  assert.deepEqual([...vars].filter((v) => !new RegExp("Set\\(\\s*" + v + "\\s*,").test(pilotoCodigo)), []);
  const cols = new Set(pilotoCodigo.match(/\bcol[A-Z]\w*/g));
  assert.deepEqual([...cols].filter((c) => !new RegExp("Collect\\(\\s*" + c + "\\s*,").test(pilotoCodigo)), []);
});
teste("o piloto só grava em colunas que existem nas listas", () => {
  const colunas = Object.fromEntries(TODAS_LISTAS.map((d) => [d.titulo, new Set(["Title", ...d.campos.map((c) => c[0])])]));
  // argumentos de nível zero de uma chamada que começa em src[i] = "("
  const argumentos = (src, i) => {
    const args = [];
    let prof = 0, ini = i + 1;
    for (let j = i; j < src.length; j++) {
      const ch = src[j];
      if ("([{".includes(ch)) prof++;
      else if (")]}".includes(ch)) {
        prof--;
        if (prof === 0) { args.push(src.slice(ini, j)); return args; }
      } else if (ch === "," && prof === 1) { args.push(src.slice(ini, j)); ini = j + 1; }
    }
    throw new Error("parênteses sem fechar");
  };
  let gravacoes = 0;
  for (const m of pilotoCodigo.matchAll(/Patch\(\s*(\w+)\s*,/g)) {
    if (!colunas[m[1]]) continue; // coleções em memória
    const reg = argumentos(pilotoCodigo, m.index + 5).at(-1).trim();
    assert.ok(reg.startsWith("{"), "Patch em " + m[1] + " sem registro literal");
    const campos = [...argumentos(reg.replace(/^\{/, "(").replace(/\}$/, ")"), 0).map((a) => a.trim().match(/^(\w+)\s*:/)?.[1])];
    for (const c of campos) assert.ok(colunas[m[1]].has(c), `coluna ${c} não existe em ${m[1]}`);
    gravacoes++;
  }
  assert.ok(gravacoes >= 6, "esperava ao menos 6 gravações em listas, achei " + gravacoes);
});

console.log(`\n${ok} teste(s) OK, ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
