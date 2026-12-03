// Testes automáticos das regras do Checklist de Rotina do NIR
// (mesma lógica das fórmulas do Power Apps).
// Uso: node nir/checklist/ferramentas/testar-checklist.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = join(AQUI, "..");
const CK = createRequire(import.meta.url)(join(RAIZ, "prototipo", "checklist-logica.js"));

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

const dt = (s) => {
  // "2026-12-03 08:15" → Date local
  const [d, h] = s.split(" ");
  const [y, m, dia] = d.split("-").map(Number);
  const [hh, mm] = (h || "00:00").split(":").map(Number);
  return new Date(y, m - 1, dia, hh, mm);
};
const T = (over) => ({ Codigo: "X_TESTE", Title: "Tarefa", Turno: "DIURNO", Horario: "09:00", ToleranciaMin: 60, Categoria: "CENSO", Obrigatoria: true, Frequencia: "PLANTAO", DiasSemana: "", DiaMes: 0, VerificacaoAuto: "", Ordem: 10, Ativo: true, ...over });
const reg = (item, p, status, quando, extra = {}) => ({ ...CK.novoRegistro(item, p, status, quando, "Ana"), ...extra });

console.log("Plantões");
teste("diurno 07h–18h59 e noturno 19h–06h59 (o noturno pertence ao dia em que começa)", () => {
  assert.equal(CK.plantaoDe(dt("2026-12-03 07:00")).chave, "2026-12-03|DIURNO");
  assert.equal(CK.plantaoDe(dt("2026-12-03 18:59")).chave, "2026-12-03|DIURNO");
  assert.equal(CK.plantaoDe(dt("2026-12-03 19:00")).chave, "2026-12-03|NOTURNO");
  assert.equal(CK.plantaoDe(dt("2026-12-04 06:59")).chave, "2026-12-03|NOTURNO");
  assert.equal(CK.plantaoDe(dt("2026-12-04 00:10")).chave, "2026-12-03|NOTURNO");
});
teste("início, fim, anterior e seguinte (inclusive na virada do mês)", () => {
  const p = CK.plantaoPorChave("2026-12-01|DIURNO");
  assert.equal(p.inicio.getHours(), 7);
  assert.equal(p.fim.getHours(), 19);
  assert.equal(CK.plantaoAnterior(p).chave, "2026-11-30|NOTURNO");
  assert.equal(CK.plantaoSeguinte(p).chave, "2026-12-01|NOTURNO");
  const n = CK.plantaoPorChave("2026-11-30|NOTURNO");
  assert.equal(n.fim.getDate(), 1);
  assert.equal(n.fim.getHours(), 7);
  assert.equal(CK.plantaoSeguinte(n).chave, "2026-12-01|DIURNO");
  assert.equal(CK.plantaoAnterior(n).chave, "2026-11-30|DIURNO");
});

console.log("Horários e prazos");
teste("horário da madrugada do noturno cai no dia seguinte", () => {
  const p = CK.plantaoPorChave("2026-12-03|NOTURNO");
  const prev = CK.previsto(T({ Turno: "NOTURNO", Horario: "05:00" }), p);
  assert.equal(prev.getDate(), 4);
  assert.equal(prev.getHours(), 5);
  assert.equal(CK.previsto(T({ Turno: "NOTURNO", Horario: "23:00" }), p).getDate(), 3);
});
teste("prazo = horário + tolerância, sem passar do fim do plantão; sem horário = fim do plantão", () => {
  const p = CK.plantaoPorChave("2026-12-03|NOTURNO");
  assert.equal(CK.prazo(T({ Turno: "NOTURNO", Horario: "05:00", ToleranciaMin: 60 }), p).getHours(), 6);
  const ult = CK.prazo(T({ Turno: "NOTURNO", Horario: "06:30", ToleranciaMin: 60 }), p);
  assert.equal(+ult, +p.fim);
  assert.equal(+CK.prazo(T({ Turno: "AMBOS", Horario: "" }), p), +p.fim);
  const semTol = CK.prazo(T({ Horario: "09:00", ToleranciaMin: null }), CK.plantaoPorChave("2026-12-03|DIURNO"));
  assert.equal(semTol.getMinutes(), CK.PARAM.toleranciaPadraoMin);
});
teste("cadastro: horário dentro do turno, AMBOS sem horário, dias e código", () => {
  assert.deepEqual(CK.validarTarefa(T({})), []);
  assert.ok(CK.validarTarefa(T({ Horario: "20:00" })).includes("horário fora do plantão escolhido"));
  assert.ok(CK.validarTarefa(T({ Turno: "NOTURNO", Horario: "08:00" })).includes("horário fora do plantão escolhido"));
  assert.deepEqual(CK.validarTarefa(T({ Turno: "NOTURNO", Horario: "06:59" })), []);
  assert.ok(CK.validarTarefa(T({ Turno: "AMBOS", Horario: "10:00" })).includes("tarefa dos dois plantões fica sem horário"));
  assert.ok(CK.validarTarefa(T({ Horario: "9h" })).includes("horário no formato hh:mm"));
  assert.ok(CK.validarTarefa(T({ Frequencia: "SEMANAL", DiasSemana: "XYZ" })).includes("escolha pelo menos um dia da semana"));
  assert.ok(CK.validarTarefa(T({ Codigo: "abc" })).length > 0);
  const a = T({}), b = T({});
  assert.ok(CK.validarTarefa(b, [a, b]).includes("já existe uma tarefa com este código"));
});

console.log("Quais tarefas entram no plantão");
teste("turno, AMBOS, inativas e dias da semana (o dia do plantão é o dia em que ele começa)", () => {
  const qui = CK.plantaoPorChave("2026-12-03|DIURNO"); // quinta-feira
  const quiNoite = CK.plantaoPorChave("2026-12-03|NOTURNO");
  assert.equal(CK.vale(T({}), qui), true);
  assert.equal(CK.vale(T({}), quiNoite), false);
  assert.equal(CK.vale(T({ Turno: "AMBOS", Horario: "" }), quiNoite), true);
  assert.equal(CK.vale(T({ Ativo: false }), qui), false);
  assert.equal(CK.vale(T({ Frequencia: "SEMANAL", DiasSemana: "SEG;QUI" }), qui), true);
  assert.equal(CK.vale(T({ Frequencia: "SEMANAL", DiasSemana: "SEG; TER" }), qui), false);
  assert.equal(CK.vale(T({ Turno: "NOTURNO", Horario: "02:00", Frequencia: "SEMANAL", DiasSemana: "QUI" }), quiNoite), true, "madrugada de sexta ainda é o noturno de quinta");
});
teste("mensal: aparece do dia 1 até o dia limite e só é cobrada no dia limite", () => {
  const t = T({ Horario: "", Frequencia: "MENSAL", DiaMes: 5 });
  assert.equal(CK.vale(t, CK.plantaoPorChave("2026-12-01|DIURNO")), true);
  assert.equal(CK.vale(t, CK.plantaoPorChave("2026-12-05|DIURNO")), true);
  assert.equal(CK.vale(t, CK.plantaoPorChave("2026-12-06|DIURNO")), false);
  assert.equal(CK.ultimaChance(t, CK.plantaoPorChave("2026-12-03|DIURNO")), false);
  assert.equal(CK.ultimaChance(t, CK.plantaoPorChave("2026-12-05|DIURNO")), true);
  const t31 = T({ Horario: "", Frequencia: "MENSAL", DiaMes: 31 });
  assert.equal(CK.ultimaChance(t31, CK.plantaoPorChave("2026-11-30|DIURNO")), true, "novembro tem 30 dias");
  const amb = T({ Turno: "AMBOS", Horario: "", Frequencia: "MENSAL", DiaMes: 5 });
  assert.equal(CK.ultimaChance(amb, CK.plantaoPorChave("2026-12-05|DIURNO")), false);
  assert.equal(CK.ultimaChance(amb, CK.plantaoPorChave("2026-12-05|NOTURNO")), true);
  assert.equal(CK.chaveRegistro(t, CK.plantaoPorChave("2026-12-03|DIURNO")), "2026-12|X_TESTE");
  assert.equal(CK.chaveRegistro(T({}), CK.plantaoPorChave("2026-12-03|DIURNO")), "2026-12-03|DIURNO|X_TESTE");
});

console.log("Situação de cada item");
teste("programada → fazer agora (1 h antes) → atrasada (depois do prazo)", () => {
  const p = CK.plantaoPorChave("2026-12-03|DIURNO");
  const cat = [T({ Codigo: "A_0900", Horario: "09:00", ToleranciaMin: 60 })];
  const s = (h) => CK.itensDoPlantao(cat, [], p, dt("2026-12-03 " + h))[0].situacao;
  assert.equal(s("07:30"), "PROGRAMADA");
  assert.equal(s("08:00"), "AGORA");
  assert.equal(s("10:00"), "AGORA");
  assert.equal(s("10:01"), "ATRASADA");
});
teste("registro manda: feita, não se aplica e desfeita (volta a pendente)", () => {
  const p = CK.plantaoPorChave("2026-12-03|DIURNO");
  const cat = [T({ Codigo: "A_0900" })];
  const [item] = CK.itensDoPlantao(cat, [], p, dt("2026-12-03 09:10"));
  const feita = reg(item, p, "FEITA", dt("2026-12-03 09:10"));
  assert.equal(feita.NoPrazo, "SIM");
  assert.equal(CK.itensDoPlantao(cat, [feita], p, dt("2026-12-03 12:00"))[0].situacao, "FEITA");
  const tarde = reg(item, p, "FEITA", dt("2026-12-03 11:00"));
  assert.equal(tarde.NoPrazo, "NAO");
  const na = reg(item, p, "NAO_SE_APLICA", dt("2026-12-03 09:10"));
  assert.equal(CK.itensDoPlantao(cat, [na], p, dt("2026-12-03 12:00"))[0].situacao, "NAO_SE_APLICA");
  const desfeita = { ...feita, Status: "PENDENTE" };
  assert.equal(CK.itensDoPlantao(cat, [desfeita], p, dt("2026-12-03 12:00"))[0].situacao, "ATRASADA");
});
teste("ordem por horário; tarefas sem horário no fim", () => {
  const p = CK.plantaoPorChave("2026-12-03|NOTURNO");
  const cat = [
    T({ Codigo: "N_0500", Turno: "NOTURNO", Horario: "05:00", Ordem: 1 }),
    T({ Codigo: "A_LIVRE", Turno: "AMBOS", Horario: "", Ordem: 2 }),
    T({ Codigo: "N_2300", Turno: "NOTURNO", Horario: "23:00", Ordem: 3 }),
  ];
  assert.deepEqual(CK.itensDoPlantao(cat, [], p, dt("2026-12-03 20:00")).map((i) => i.tarefa.Codigo), ["N_2300", "N_0500", "A_LIVRE"]);
});
teste("mensal feita em outro plantão aparece feita, mas não conta neste", () => {
  const t = T({ Codigo: "M_METAS", Horario: "", Frequencia: "MENSAL", DiaMes: 5 });
  const p2 = CK.plantaoPorChave("2026-12-02|DIURNO");
  const p3 = CK.plantaoPorChave("2026-12-03|DIURNO");
  const [i2] = CK.itensDoPlantao([t], [], p2, dt("2026-12-02 10:00"));
  assert.equal(i2.conta, false, "pendente e ainda não é o dia limite");
  assert.equal(i2.situacao, "AGORA");
  const r = reg(i2, p2, "FEITA", dt("2026-12-02 10:00"));
  assert.equal(CK.itensDoPlantao([t], [r], p2, dt("2026-12-02 11:00"))[0].conta, true);
  const [i3] = CK.itensDoPlantao([t], [r], p3, dt("2026-12-03 10:00"));
  assert.equal(i3.situacao, "FEITA");
  assert.equal(i3.conta, false);
  assert.match(CK.textoSituacao(i3), /em 02\/12$/);
});

console.log("Resumo e encerramento");
teste("adesão = feitas ÷ (previstas − não se aplica)", () => {
  const p = CK.plantaoPorChave("2026-12-03|DIURNO");
  const cat = ["A", "B", "C", "D", "E"].map((c, k) => T({ Codigo: "T_" + c, Horario: `0${7 + k}:00`.slice(-5), ToleranciaMin: 30 }));
  let itens = CK.itensDoPlantao(cat, [], p, dt("2026-12-03 10:45"));
  const regs = [reg(itens[0], p, "FEITA", dt("2026-12-03 07:10")), reg(itens[1], p, "FEITA", dt("2026-12-03 09:00")), reg(itens[2], p, "NAO_SE_APLICA", dt("2026-12-03 09:00"))];
  itens = CK.itensDoPlantao(cat, regs, p, dt("2026-12-03 10:45"));
  const r = CK.resumo(itens);
  assert.equal(r.previstas, 5);
  assert.equal(r.feitas, 2);
  assert.equal(r.feitasNoPrazo, 1);
  assert.equal(r.naoSeAplica, 1);
  assert.equal(r.atrasadas, 1, "10:00 + 30 min venceu às 10:30");
  assert.equal(r.agora, 1, "11:00 já está na janela de 1 h");
  assert.equal(r.adesao, 0.5);
});
teste("encerrar: obrigatória pendente exige justificativa; opcional não", () => {
  const p = CK.plantaoPorChave("2026-12-03|DIURNO");
  const cat = [T({ Codigo: "T_OBRIG", Obrigatoria: true }), T({ Codigo: "T_OPC", Obrigatoria: false, Horario: "10:00" }), T({ Codigo: "T_OK", Horario: "08:00" })];
  let itens = CK.itensDoPlantao(cat, [], p, dt("2026-12-03 18:40"));
  itens = CK.itensDoPlantao(cat, [reg(itens[0], p, "FEITA", dt("2026-12-03 08:05"))], p, dt("2026-12-03 18:40"));
  const r1 = CK.encerrar(itens, p, {}, dt("2026-12-03 18:45"), "Ana");
  assert.equal(r1.ok, false);
  assert.deepEqual(r1.faltamJustificar, ["T_OBRIG"]);
  const r2 = CK.encerrar(itens, p, { T_OBRIG: "Tasy fora do ar das 08h às 11h" }, dt("2026-12-03 18:45"), "Ana");
  assert.equal(r2.ok, true);
  assert.equal(r2.registros.length, 2);
  assert.ok(r2.registros.every((x) => x.Status === "NAO_REALIZADA"));
  assert.equal(r2.resumo.naoRealizadas, 2);
  assert.equal(Math.round(r2.resumo.adesao * 100), 33);
  const snap = CK.snapshot(p, r2.itens, { responsavel: "Ana", encerradoPor: "Ana", pendenciasProximo: "", observacao: "", agora: dt("2026-12-03 18:45") });
  assert.match(snap, /Adesão: 33%/);
  assert.match(snap, /Não realizada · Tasy fora do ar/);
  assert.match(snap, /PENDÊNCIAS PARA O PRÓXIMO PLANTÃO: nenhuma/);
});
teste("encerrar não cobra a mensal antes do dia limite", () => {
  const p = CK.plantaoPorChave("2026-12-02|DIURNO");
  const itens = CK.itensDoPlantao([T({ Codigo: "M_METAS", Horario: "", Frequencia: "MENSAL", DiaMes: 5 })], [], p, dt("2026-12-02 18:40"));
  const r = CK.encerrar(itens, p, {}, dt("2026-12-02 18:45"), "Ana");
  assert.equal(r.ok, true);
  assert.equal(r.registros.length, 0);
});

console.log("Verificação automática (versão integrada ao Command Center)");
teste("rotina completa, passagem recebida/registrada e metas do mês viram 'Feita' automática", () => {
  const p = CK.plantaoPorChave("2026-12-03|DIURNO");
  const setores = ["PS_GERAL", "UTI"];
  const importacoes = [
    { TipoGuia: "CENSO", ChaveData: "2026-12-03", Janela: "MANHA", SetorCodigo: "PS_GERAL", ImportadoEm: dt("2026-12-03 09:10") },
    { TipoGuia: "CENSO", ChaveData: "2026-12-03", Janela: "MANHA", SetorCodigo: "UTI", ImportadoEm: dt("2026-12-03 09:25") },
    { TipoGuia: "CENSO", ChaveData: "2026-12-03", Janela: "TARDE", SetorCodigo: "UTI", ImportadoEm: dt("2026-12-03 17:05") },
    { TipoGuia: "METAS", ImportadoEm: dt("2026-12-02 10:00"), EnviadoPorNome: "Bia" },
  ];
  const passagens = [{ Title: "2026-12-02|NOTURNO", Status: "CONCLUIDA", RecebidoPorNome: "Ana", RecebidaEm: dt("2026-12-03 07:12") }];
  const ev = CK.evidencias({ importacoes, setoresRotina: setores, passagens }, p);
  assert.equal(ev.ROTINA_MANHA, "2 de 2 setores · última às 09:25");
  assert.equal(ev.ROTINA_TARDE, undefined, "tarde incompleta");
  assert.equal(ev.PASSAGEM_RECEBIDA, "recebida por Ana às 07:12");
  assert.equal(ev.PASSAGEM_REGISTRADA, undefined);
  assert.match(ev.METAS_MES, /importadas em 02\/12 por Bia/);
  const cat = [T({ Codigo: "R_MANHA", VerificacaoAuto: "ROTINA_MANHA" }), T({ Codigo: "R_TARDE", Horario: "17:00", VerificacaoAuto: "ROTINA_TARDE" }), T({ Codigo: "MANUAL", Horario: "08:00" })];
  const itens = CK.itensDoPlantao(cat, [], p, dt("2026-12-03 10:00"));
  const auto = CK.marcarAutomaticas(itens, p, ev, dt("2026-12-03 10:00"));
  assert.deepEqual(auto.map((r) => r.TarefaCodigo), ["R_MANHA"]);
  assert.equal(auto[0].Automatico, true);
  assert.equal(auto[0].PorNome, "Verificado pelo app");
});

console.log("Histórico e indicadores");
teste("adesão média, plantões sem registro e ranking das tarefas mais esquecidas", () => {
  const agora = dt("2026-12-03 10:00");
  const pl = (chave, pct, status = "ENCERRADO") => ({ Title: chave, Status: status, PctAdesao: pct });
  const plantoes = [pl("2026-12-02|NOTURNO", 0.9), pl("2026-12-02|DIURNO", 0.7), pl("2026-12-01|NOTURNO", 0, "ABERTO")];
  const r = (chave, cod, status, noPrazo = "SIM", obrig = true) => ({ ChavePlantao: chave, InicioPlantao: CK.plantaoPorChave(chave).inicio, TarefaCodigo: cod, TarefaTitulo: cod, Categoria: "CENSO", Status: status, NoPrazo: noPrazo, Obrigatoria: obrig });
  const registros = [
    r("2026-12-02|DIURNO", "A", "FEITA"), r("2026-12-02|DIURNO", "B", "NAO_REALIZADA"), r("2026-12-02|DIURNO", "C", "FEITA", "NAO"),
    r("2026-12-02|NOTURNO", "A", "FEITA"), r("2026-12-02|NOTURNO", "B", "FEITA"),
    r("2026-12-03|DIURNO", "A", "NAO_REALIZADA"), // plantão atual: fora do período
  ];
  const ind = CK.indicadores(plantoes, registros, agora, 30);
  assert.equal(ind.esperados, 60);
  assert.equal(ind.plantoes[0].plantao.chave, "2026-12-02|NOTURNO");
  assert.equal(ind.encerrados, 2);
  assert.equal(ind.naoEncerrados, 1);
  assert.equal(ind.semRegistro, 57);
  assert.equal(Math.round(ind.adesaoMedia * 100), 80);
  assert.equal(ind.obrigatoriasNaoRealizadas, 1);
  assert.equal(Math.round(ind.noPrazoPct * 100), 75);
  assert.deepEqual(ind.ranking.map((g) => g.codigo), ["C", "B"]);
  assert.equal(ind.serie.length, 60);
  assert.equal(ind.serie[59].pct, 0.9);
});

console.log("Catálogo padrão");
teste("todas as tarefas padrão passam na validação do cadastro e os códigos são únicos", () => {
  const cods = CK.TAREFAS_PADRAO.map((t) => t.Codigo);
  assert.equal(new Set(cods).size, cods.length);
  for (const t of CK.TAREFAS_PADRAO) assert.deepEqual(CK.validarTarefa(t, CK.TAREFAS_PADRAO), [], t.Codigo);
  for (const t of CK.TAREFAS_PADRAO) assert.ok(CK.VERIFICACOES.some((v) => v.codigo === t.VerificacaoAuto), t.Codigo);
});
teste("quinta, dia 3: 22 tarefas no diurno e 14 no noturno", () => {
  const d = CK.itensDoPlantao(CK.TAREFAS_PADRAO, [], CK.plantaoPorChave("2026-12-03|DIURNO"), dt("2026-12-03 07:00"));
  const n = CK.itensDoPlantao(CK.TAREFAS_PADRAO, [], CK.plantaoPorChave("2026-12-03|NOTURNO"), dt("2026-12-03 19:00"));
  assert.equal(d.length, 22, "19 diárias + round de quinta + metas (dia ≤ 5) + CROSS leitos");
  assert.equal(n.length, 14);
  assert.equal(CK.itensDoPlantao(CK.TAREFAS_PADRAO, [], CK.plantaoPorChave("2026-12-08|DIURNO"), dt("2026-12-08 07:00")).length, 20, "terça, dia 8: sem round e sem metas");
});

console.log("Consistência entre os arquivos");
teste("o script do SharePoint cadastra exatamente o catálogo padrão", () => {
  const js = readFileSync(join(RAIZ, "sharepoint", "provisionar-checklist.js"), "utf8");
  const ini = js.indexOf("// >>> TAREFAS (gerado)");
  const fim = js.indexOf("// <<< TAREFAS (gerado)");
  assert.ok(ini > 0 && fim > ini, "marcadores do bloco de tarefas não encontrados");
  const bloco = js.slice(js.indexOf("[", ini), js.lastIndexOf("]", fim) + 1);
  const lista = JSON.parse(bloco);
  assert.deepEqual(lista, CK.TAREFAS_PADRAO.map(({ Ativo, ...t }) => t));
});

teste("a documentação do catálogo (docs/03) está em dia com o catálogo padrão", () => {
  const md = readFileSync(join(RAIZ, "docs", "03-tarefas-padrao.md"), "utf8");
  const ini = md.indexOf("<!-- >>> CATALOGO (gerado) -->");
  const fim = md.indexOf("<!-- <<< CATALOGO (gerado) -->");
  assert.ok(ini > 0 && fim > ini, "marcadores do catálogo não encontrados (rode ferramentas/gerar-checklist.mjs)");
  const linhas = md.slice(ini, fim).split("\n").filter((l) => /^\| .*`[A-Z0-9_]+` \|$/.test(l));
  const codigos = linhas.map((l) => l.match(/`([A-Z0-9_]+)` \|$/)[1]);
  const ativas = CK.TAREFAS_PADRAO.filter((t) => t.Ativo !== false);
  assert.deepEqual([...codigos].sort(), ativas.map((t) => t.Codigo).sort(), "rode ferramentas/gerar-checklist.mjs");
  for (const t of ativas) {
    const l = linhas[codigos.indexOf(t.Codigo)];
    assert.ok(l.includes("| " + t.Title.replace(/\|/g, "\\|") + " |"), t.Codigo + ": nome desatualizado");
    assert.ok(l.startsWith("| " + (t.Horario || "durante o plantão") + " |"), t.Codigo + ": horário desatualizado");
  }
  assert.ok(md.includes(`**${ativas.length} tarefas**`), "quantidade de tarefas desatualizada");
});
teste("App.Formulas tem os mesmos parâmetros, categorias, dias e verificações", () => {
  const fx = readFileSync(join(RAIZ, "powerapps", "App.Formulas.fx"), "utf8");
  const num = (nome) => +fx.match(new RegExp("^" + nome + "\\s*=\\s*(\\d+);", "m"))[1];
  assert.equal(num("gHoraInicioDia"), CK.PARAM.horaInicioDia);
  assert.equal(num("gHoraInicioNoturno"), CK.PARAM.horaInicioNoturno);
  assert.equal(num("gToleranciaPadraoCK"), CK.PARAM.toleranciaPadraoMin);
  assert.equal(num("gJanelaAgoraCK"), CK.PARAM.janelaAgoraMin);
  const dec = (nome) => +fx.match(new RegExp("^" + nome + "\\s*=\\s*([\\d.]+);", "m"))[1];
  assert.equal(dec("gMetaAdesaoCK"), CK.PARAM.metaAdesao);
  assert.equal(dec("gAlertaAdesaoCK"), CK.PARAM.alertaAdesao);
  const bloco = (nome) => fx.slice(fx.indexOf(nome + " = Table("), fx.indexOf(");", fx.indexOf(nome + " = Table(")));
  const cats = [...bloco("tblCategoriasCK").matchAll(/\{Codigo: "(\w+)", Value: "([^"]+)", Hex: "(#[0-9A-F]{6})"/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(cats, CK.CATEGORIAS.map((c) => [c.codigo, c.rotulo, c.hex]));
  const dias = [...bloco("tblDiasSemanaCK").matchAll(/\{Num: (\d), Codigo: "(\w+)"/g)].map((m) => [+m[1], m[2]]);
  assert.deepEqual(dias, CK.DIAS_SEMANA.map((d) => [d.num, d.codigo]));
  const ver = [...bloco("tblVerificacoesCK").matchAll(/\{Codigo: "(\w*)"/g)].map((m) => m[1]);
  assert.deepEqual(ver, CK.VERIFICACOES.map((v) => v.codigo));
});
teste("as telas geradas existem nas versões en-US, pt-BR e integrada", () => {
  for (const sub of ["", "pt-BR", "integrado", join("integrado", "pt-BR")])
    for (const f of sub.startsWith("integrado") ? ["1-Checklist.pa.yaml"] : ["1-Checklist.pa.yaml", "2-Historico.pa.yaml", "3-Tarefas.pa.yaml"])
      assert.ok(existsSync(join(RAIZ, "powerapps", "telas", sub, f)), join(sub, f));
});

teste("telas geradas: nomes de controle únicos no app e fórmulas sem restos de montagem", () => {
  const telas = (sub) => readFileSync(join(RAIZ, "powerapps", "telas", sub), "utf8");
  for (const ling of ["", "pt-BR"]) {
    for (const checklist of [join(ling, "1-Checklist.pa.yaml"), join("integrado", ling, "1-Checklist.pa.yaml")]) {
      const yaml = [checklist, join(ling, "2-Historico.pa.yaml"), join(ling, "3-Tarefas.pa.yaml")].map(telas).join("\n");
      const nomes = [...yaml.matchAll(/^\s+- (\w+):\n\s+Control:/gm)].map((m) => m[1]);
      const dup = nomes.filter((n, i) => nomes.indexOf(n) !== i);
      assert.deepEqual(dup, [], "nomes repetidos em " + checklist);
      assert.ok(nomes.length > 150, "controles demais faltando: " + nomes.length);
      for (const ruim of ["${", "undefined", "[object", "NaN"]) assert.ok(!yaml.includes(ruim), `"${ruim}" em ${checklist}`);
      // parênteses equilibrados (fora de textos) em cada tela
      const semTextos = yaml.replace(/"(?:[^"]|"")*"/g, '""');
      for (const [a, f] of [["(", ")"], ["{", "}"], ["[", "]"]]) {
        const n = (ch) => semTextos.split(ch).length - 1;
        assert.equal(n(a), n(f), `${a}${f} desequilibrados em ${checklist}`);
      }
    }
  }
});

console.log(`\n${ok} teste(s) OK, ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
