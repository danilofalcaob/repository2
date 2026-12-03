# 02 · POP — Checklist de Rotina do NIR

**Procedimento Operacional Padrão · Núcleo Interno de Regulação**

| | |
|---|---|
| **Objetivo** | Garantir que as funções de rotina de cada plantão do NIR sejam feitas no horário, com registro de quem fez, justificativa do que não foi feito e histórico para acompanhar a adesão |
| **Responsável** | Profissional do NIR em plantão. A coordenação revisa o catálogo e os indicadores |
| **Frequência** | Todo plantão: **diurno 07h–19h** e **noturno 19h–07h** |
| **Tempo estimado** | 1 a 2 minutos no início, alguns segundos por tarefa e 3 a 5 minutos no encerramento |
| **Ferramenta** | App **NIR – Checklist de Rotina** (no Teams ou pelo atalho do computador do NIR) |

---

## Situações de uma tarefa

| Situação na tela | Quando | O que fazer |
|---|---|---|
| **Programada** | Falta mais de 1 h para o horário | Nada ainda |
| **Fazer agora** | A partir de 1 h antes do horário, ou tarefa sem horário fixo | Fazer e marcar |
| **Atrasada** (vermelho) | Passou do prazo (horário + tolerância) | Fazer assim que possível e marcar. Fica registrado "fora do prazo" |
| **Feita** ✓ | Marcada | — |
| **Não se aplica** – | Marcada como não se aplica, com motivo | — |
| **Não realizada** ✕ | Ficou pendente no encerramento | Justificativa obrigatória nas tarefas obrigatórias |

A faixa colorida à esquerda de cada tarefa indica a **categoria** (início do plantão,
censo, leitos e vagas, altas, CROSS, transportes, cateterismos, permanência, gestão,
fim do plantão). O nome da categoria aparece na linha.

## Início do plantão

1. Abra o app. Ele mostra **o plantão atual** sozinho.
2. Clique em **Assumir o plantão**. Seu nome passa a aparecer como responsável.
   - Se você esquecer, o app assume o plantão no seu nome quando você marcar a
     primeira tarefa.
   - Na troca de plantão, ou se outra pessoa do NIR continuar o turno, ela clica em
     **Assumir no lugar**.
3. Leia o **aviso** no alto da tela, se aparecer:
   - **"Pendências deixadas pelo plantão anterior"**: o que o colega escreveu no
     encerramento. É a base da tarefa "Revisar as pendências deixadas pelo plantão
     anterior".
   - **"O plantão anterior não foi encerrado"**: clique em **Abrir o plantão
     anterior**, confira com quem passou o plantão e encerre por ele (veja
     [Encerramento](#encerramento-do-plantão)). Depois clique em **Plantão atual**.

## Durante o plantão

1. **Para marcar:** clique no **círculo** à esquerda da tarefa. Ele fica verde com
   ✓ e a linha mostra "Feita às hh:mm por (seu nome)".
   - **Marcou errado?** Clique de novo no círculo para desfazer.
2. **Detalhes** (botão à direita de cada tarefa) mostra:
   - **Como fazer:** as instruções da coordenação e a guia do Command Center
     relacionada.
   - **Observação:** escreva algo útil para o histórico (ex.: "3 fichas
     respondidas, 1 aguardando parecer"). Use **Marcar como feita** ou **Salvar só a
     observação**.
   - **Não se aplica:** quando a tarefa não tem objeto naquele plantão (ex.: nenhum
     cateterismo agendado para amanhã). Nas obrigatórias, o motivo é obrigatório.
     Não se aplica **não conta contra** a adesão.
3. Use as **abas** da lista para focar: **Todas**, **A fazer** (atrasadas, fazer
   agora e programadas), **Atrasadas** e **Concluídas**. O número de cada aba é a
   quantidade de tarefas nela.
4. O app se atualiza sozinho a cada minuto. Se duas pessoas do NIR estiverem no
   mesmo plantão, as duas podem marcar: a tela mostra quem fez cada tarefa.
5. **Versão integrada ao Command Center:** as rotinas de atualização, a passagem de
   plantão e a importação das metas aparecem como **"Verificada pelo app"** quando
   o Command Center registra que foram feitas. Não é preciso marcar essas.

> **Não escreva dados de pacientes** nas observações, justificativas e pendências:
> nada de nome, prontuário ou atendimento. Ex.: "aguardando retorno do CROSS sobre
> a ficha da manhã (setor UTI)".

## Tarefas especiais

| Tipo | Como aparece | Regra |
|---|---|---|
| **Sem horário fixo** | No fim da lista, "Durante o plantão" | Vale até o fim do plantão (ex.: atualizar a disponibilidade de leitos no CROSS) |
| **Semanal** | Só nos dias da semana definidos | Ex.: round da Permanência às segundas e quintas |
| **Mensal** | Do dia 1 até o dia limite, "Fazer até o dia X" | Feita uma vez, fica feita para o mês todo. Se ninguém fizer até o dia limite, conta como não realizada no último plantão |

## Encerramento do plantão

Faça **nos últimos 15 minutos do plantão**, depois de registrar a passagem.

1. Role até a seção **Encerrar o plantão**.
2. Ela lista as tarefas **ainda pendentes**, que serão registradas como **Não
   realizada**:
   - **Obrigatória** (em vermelho): escreva por que não foi feita.
   - **Opcional:** a justificativa é opcional, mas ajuda a coordenação.
3. Escreva as **Pendências para o próximo plantão**: o que o próximo colega precisa
   saber ou fazer. Elas aparecem no aviso do plantão seguinte.
4. Use **Observações do plantão** para o que não é tarefa (ex.: "sistema do CROSS
   fora do ar das 02h às 03h").
5. Clique em **Encerrar o plantão**. O app mostra a **adesão** do plantão e guarda
   uma **cópia em texto** do checklist, que pode ser vista em **Ver a cópia do
   encerramento** e no Histórico.

Depois de encerrado, o plantão **não aceita mais marcações**. Se algo foi registrado
errado, peça ao **gestor do checklist** para reabrir.

**Esqueceu de encerrar?** O próximo plantão vê o aviso e encerra pelo anterior,
justificando as pendências com o que souber. Se a passagem foi verbal, escreva isso
na observação (ex.: "encerrado pelo plantão seguinte, conforme passagem verbal").

## Atribuições do gestor do checklist

O gestor é alguém da coordenação com **GestorChecklist = Sim** em `PerfisUsuarios`.

| Ação | Onde |
|---|---|
| **Reabrir** um plantão encerrado para corrigir | Checklist do Plantão > plantão encerrado > **Reabrir o plantão**. Depois de corrigir, encerre de novo |
| **Criar tarefa** | Tarefas da rotina > **+ Nova tarefa** |
| **Editar tarefa** (horário, tolerância, instruções, obrigatória) | Tarefas da rotina > **Editar** |
| **Desativar tarefa** que deixou de existir | Editar > clique em **Ativa** para virar **Inativa (fora do checklist)**. Não apague: o histórico continua com o nome dela |
| **Mudar a ordem** de tarefas no mesmo horário | Campo **Ordem** (menor aparece primeiro) |

Mudanças no catálogo valem para os plantões **a partir do momento em que são
salvas**. Os plantões já encerrados ficam como foram (a cópia do encerramento não
muda).

**Ao criar uma tarefa:**
- **Turno:** diurno ou noturno, com horário dentro do plantão. "Os dois plantões"
  serve só para tarefas sem horário fixo.
- **Tolerância:** quanto tempo depois do horário a tarefa passa a "Atrasada"
  (padrão 30 min). Para tarefas longas, como o round da Permanência, use 90 a 120.
- **Obrigatória:** se não for feita, exige justificativa no encerramento.
- **Verificação automática:** só na versão integrada, e só para as rotinas, a
  passagem e as metas.
- **Código:** pode ficar em branco (o app gera). Depois de salvo, não muda.

## Como a coordenação usa os indicadores

Tela **Histórico e Indicadores** (últimos 30 dias):

| Indicador | Leitura |
|---|---|
| **Adesão média** (diurno e noturno) | Feitas ÷ (previstas − não se aplica). Meta inicial: **90%** |
| **Plantões encerrados** | Quantos dos 60 plantões foram encerrados no checklist. Plantão não encerrado é falha de processo, não de pessoa |
| **Feitas no prazo** | Quanto das tarefas feitas foi dentro da tolerância |
| **Obrigatórias não realizadas** | Cada uma tem justificativa: leia as justificativas na cópia do plantão |
| **Tarefas mais esquecidas** | Onde mexer primeiro: horário ruim, tarefa que não cabe no plantão, falta de treinamento ou tarefa que deixou de fazer sentido |
| **Adesão por categoria** | Mostra se o problema é de um tipo de atividade (ex.: CROSS de madrugada) |

Boas práticas:
- Use os números para **ajustar o processo** (horários, tolerâncias, tarefas
  demais no mesmo horário), não para expor pessoas.
- Tarefa que vive como "não se aplica" provavelmente deve virar semanal, mudar de
  horário ou ser desativada.
- Leve o gráfico de adesão para a reunião mensal do NIR, junto com as metas do
  Command Center.
