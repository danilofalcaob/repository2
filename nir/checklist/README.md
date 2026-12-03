# NIR · Checklist de Rotina — Hospital Rubens Furlan Júnior

Aplicativo para o **checklist das funções de rotina de cada plantão do NIR**. Ele
substitui o checklist em papel ou em planilha. Mostra o que fazer agora, registra
quem fez e a que horas, fecha o plantão com justificativa do que ficou para trás e
guarda histórico para medir a adesão.

É um app **separado e leve**, irmão do [NIR – Command Center](../README.md). Usa o
mesmo site do SharePoint, a mesma lista de perfis, os mesmos turnos e a mesma
identidade visual. Pode ser montado antes, depois ou junto com o Command Center.

| Peça | Ferramenta Microsoft | Papel |
|---|---|---|
| Dados e histórico | **Listas do SharePoint** (o mesmo site do NIR) | `ChecklistTarefas` (catálogo), `ChecklistRegistros` (o que foi feito), `ChecklistPlantoes` (um item por plantão) e `PerfisUsuarios` (já existe no Command Center) |
| Telas | **Power Apps** (*Canvas app*) | 3 telas: Checklist do Plantão, Histórico e Indicadores, Tarefas da rotina |
| Lembretes | **Power Automate** (conectores *standard*) | Aviso no Teams de tarefas atrasadas e de plantão não encerrado (opcional) |
| Login | Conta Microsoft institucional | Automático: quem abre o app já está identificado |

```
Equipe do NIR no plantão ──marca as tarefas──► Power Apps "NIR – Checklist de Rotina"
                                                 │
                                                 ▼
                         Listas do SharePoint (catálogo, registros, plantões)
                                                 ▲
       Versão integrada: lê a Rotina de Atualização, a Passagem e as Metas do Command Center
```

> **Sem dados de pacientes.** O checklist só guarda tarefas, horários, nomes da
> equipe e justificativas. Mesmo assim, as justificativas e observações não devem
> citar nome ou prontuário de paciente. Veja
> [Permissões e LGPD](docs/01-instalacao.md#passo-11--permissões-e-lgpd).

---

## Por onde começar

| Passo | Documento | Quem | Tempo estimado |
|---|---|---|---|
| 1 | [Instalação: listas e montagem do app](docs/01-instalacao.md) | Você (script e código prontos) | 1–2 h |
| 2 | [POP: uso no plantão](docs/02-pop-checklist.md) | Equipe do NIR | treinamento de 20 min |
| 3 | [Tarefas padrão da rotina](docs/03-tarefas-padrao.md) | Coordenação do NIR | revisão de 30 min |
| 4 | [Lembretes no Teams (Power Automate)](docs/04-lembretes-power-automate.md) | Você (opcional) | 30–40 min |
| — | [Pendências do checklist](../docs/07-pendencias.md#m-checklist-de-rotina) | Você + coordenação | — |

Antes de montar no Power Apps, abra o **protótipo visual**:
**https://claude.ai/artifact/Tjj7L9n73QWA6S5zhEwUk4** (código em
[`prototipo/`](prototipo/)).
- Usa dados fictícios: 30 dias de histórico e uma equipe inventada.
- Dá para marcar tarefas, usar "Não se aplica", encerrar o plantão com
  justificativa, reabrir como gestor e editar o catálogo.
- O **relógio do protótipo** (−1 h / +1 h) mostra a virada de plantão e as tarefas
  passando de "Programada" para "Fazer agora" e "Atrasada".
- Troque o perfil simulado (NIR, Gestora, Visualização) e ligue a **versão
  integrada** para ver a verificação automática.

---

## As 3 telas

| Tela | O que faz | Quem usa |
|---|---|---|
| **Checklist do Plantão** | As tarefas do plantão em ordem de horário, com a situação de cada uma (Atrasada, Fazer agora, Programada, Feita, Não se aplica). Barra de adesão, "Assumir o plantão", aviso do plantão anterior e encerramento com justificativa e pendências para o próximo | NIR (marca); Visualização (consulta) |
| **Histórico e Indicadores** | Últimos 30 dias: adesão média (diurno e noturno), plantões encerrados, feitas no prazo, obrigatórias não realizadas, gráfico por plantão, tarefas mais esquecidas, adesão por categoria e lista dos plantões com a cópia do encerramento | NIR, coordenação, Visualização |
| **Tarefas da rotina** | O catálogo: horário, tolerância, frequência (todo plantão, dias da semana ou mensal), categoria, obrigatória, instruções e guia do Command Center relacionada | Gestor do checklist edita; os demais consultam |

## Como o checklist funciona

| Regra | Como fica |
|---|---|
| **Plantões** | Diurno **07h–19h** e noturno **19h–07h**. O noturno pertence ao dia em que começa (o mesmo "dia do NIR" do Command Center) |
| **Prazo** | Horário da tarefa + tolerância (padrão 30 min), sem passar do fim do plantão. Tarefa sem horário vale até o fim do plantão |
| **Situação** | *Programada* → *Fazer agora* (60 min antes do horário) → *Atrasada* (passou do prazo). Marcada: *Feita* (no prazo ou fora do prazo) ou *Não se aplica* |
| **Responsável** | Quem marca a primeira tarefa assume o plantão. Outra pessoa pode "Assumir no lugar" na troca |
| **Encerramento** | O que ficou pendente vira *Não realizada*. As **obrigatórias** exigem justificativa. Fica guardada uma cópia em texto do checklist |
| **Adesão** | Feitas ÷ (previstas − não se aplica). Verde a partir de 90%, amarelo de 70% a 89%, vermelho abaixo de 70% |
| **Tarefas mensais** | Aparecem do dia 1 até o dia limite. Feitas uma vez, ficam feitas para o mês todo. Se não forem feitas, contam como não realizadas só no último plantão |
| **Reabrir** | Só o **gestor do checklist** reabre um plantão encerrado, para corrigir. Depois é preciso encerrar de novo |

## Versão integrada ao Command Center

Se o Command Center já estiver em uso, monte a tela **integrada** do checklist
(`powerapps/telas/integrado/`). Ela marca sozinha, com o rótulo **"Verificada pelo
app"**, as tarefas que o Command Center já comprova:

| Tarefa | Verificação | De onde vem |
|---|---|---|
| Rotinas de atualização (manhã, tarde, noite e madrugada) | Censo de **todos** os setores com "Exige na rotina" importado na janela | Listas `Importacoes` e `Setores` |
| Receber a passagem | A passagem do plantão anterior está com "Recebi" | Lista `PassagensPlantao` |
| Registrar a passagem | A passagem deste plantão foi registrada | Lista `PassagensPlantao` |
| Importar as metas do mês | A planilha de metas do mês foi importada | Lista `Importacoes` (tipo METAS) |

As demais tarefas continuam manuais. A versão simples (sem integração) funciona
sozinha, só com as listas do checklist e `PerfisUsuarios`.

---

## Conteúdo desta pasta

```
nir/checklist/
  README.md                              este arquivo
  docs/                                  instalação, POP, catálogo padrão e lembretes (01 a 04)
  sharepoint/provisionar-checklist.js    cria as 3 listas, a coluna GestorChecklist em PerfisUsuarios, as 35 tarefas padrão e o seu perfil
  powerapps/App.Formulas.fx              fórmulas globais e parâmetros (sintaxe com vírgula — Power Apps em inglês)
  powerapps/App.OnStart.fx               inicialização do app
  powerapps/pt-BR/                       os mesmos arquivos na sintaxe com ponto e vírgula (Power Apps em português)
  powerapps/telas/*.pa.yaml              as 3 telas prontas para colar (e a cópia pt-BR)
  powerapps/telas/integrado/             a tela do Checklist na versão integrada ao Command Center (e a cópia pt-BR)
  prototipo/                             protótipo navegável (dados fictícios) e o módulo de regras (checklist-logica.js)
  ferramentas/                           gerador das telas (pa/: uma tela por arquivo) e testes
```

## Para quem mantém o código

As telas `.pa.yaml`, os arquivos `powerapps/pt-BR/*.fx` e o bloco de tarefas do
script do SharePoint são **gerados**. Edite os módulos em `ferramentas/pa/` (blocos
comuns em `pa/comum.mjs`, que reaproveita `nir/ferramentas/pa/base.mjs` do Command
Center), o `App.Formulas.fx`/`App.OnStart.fx` em inglês e o catálogo
`TAREFAS_PADRAO` em `prototipo/checklist-logica.js`. Depois rode:

```bash
node nir/checklist/ferramentas/gerar-checklist.mjs
```

```bash
node nir/checklist/ferramentas/testar-checklist.mjs
```

O teste confere as regras (plantões, prazos, situações, adesão, encerramento,
tarefas mensais e verificação automática), se os parâmetros do app são os mesmos do
protótipo, se o catálogo do script é o mesmo do protótipo e se as telas geradas têm
nomes de controle únicos e fórmulas sem restos de montagem.
