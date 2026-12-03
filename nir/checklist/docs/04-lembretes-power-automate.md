# 04 · Lembretes no Teams (Power Automate) — opcional

O app funciona sem fluxos: a tela já mostra o que está atrasado. Os dois fluxos
abaixo avisam no Teams quem **não está com o app aberto**. Usam só **conectores
standard** (SharePoint e Microsoft Teams) e não exigem licença premium.

| Fluxo | Quando roda | O que faz |
|---|---|---|
| **FC1 · Tarefas atrasadas** | A cada hora, aos 5 minutos | Avisa as tarefas que passaram do prazo na última hora e ainda não foram marcadas |
| **FC2 · Plantão não encerrado** | 07:40 e 19:40 | Avisa se o checklist do plantão que acabou não foi encerrado |

**Antes de começar** (as mesmas regras dos fluxos do Command Center,
[03-fluxos-power-automate.md](../../docs/03-fluxos-power-automate.md)):
1. Use o canal de avisos do NIR no Teams, por exemplo **"Alertas NIR"**.
2. Em todos os gatilhos de **Recorrência**, ajuste **Fuso horário = (UTC-03:00)
   Brasília**.
3. Quando uma expressão citar o nome de uma ação, por exemplo `outputs('Agora')`,
   **renomeie a ação exatamente com esse nome** (… da ação > **Renomear**).
4. Para colar uma expressão: clique no campo, depois em **fx** (Expressão), cole e
   clique em **Adicionar**.

---

## FC1 · Tarefas atrasadas

**Criar:** make.powerautomate.com > **+ Criar** > **Fluxo da nuvem agendado**. Nome:
`NIR FC1 - Checklist: tarefas atrasadas`.

1. **Recorrência**
   - Intervalo: `1` · Frequência: **Hora** · Nestes minutos: `5`
   - Fuso horário: **(UTC-03:00) Brasília**
2. **Compor**, renomeada para **`Agora`**:
   `convertFromUtc(utcNow(), 'E. South America Standard Time', 'yyyy-MM-ddTHH:mm:ss')`
3. **Compor**, renomeada para **`Hora`**:
   `int(formatDateTime(outputs('Agora'), 'HH'))`
4. **Compor**, renomeada para **`Turno`**:
   `if(and(greaterOrEquals(outputs('Hora'), 7), less(outputs('Hora'), 19)), 'DIURNO', 'NOTURNO')`
5. **Compor**, renomeada para **`DataBase`** (o noturno pertence ao dia em que
   começa):
   `if(less(outputs('Hora'), 7), formatDateTime(addDays(outputs('Agora'), -1), 'yyyy-MM-dd'), formatDateTime(outputs('Agora'), 'yyyy-MM-dd'))`
6. **Compor**, renomeada para **`Chave`**:
   `concat(outputs('DataBase'), '|', outputs('Turno'))`
7. **Compor**, renomeada para **`DiaSemana`**:
   `split('DOM,SEG,TER,QUA,QUI,SEX,SAB', ',')[dayOfWeek(outputs('DataBase'))]`
8. **SharePoint · Obter itens**, renomeada para **`Plantao`**
   - Lista: `ChecklistPlantoes`
   - Consulta de filtro: `Title eq '{Chave}' and Status eq 'ENCERRADO'` (insira
     **Chave** pelo conteúdo dinâmico)
9. **SharePoint · Obter itens**, renomeada para **`Tarefas`**
   - Lista: `ChecklistTarefas`
   - Consulta de filtro: `Ativo eq 1 and Turno eq '{Turno}'`
10. **SharePoint · Obter itens**, renomeada para **`Registros`**
    - Lista: `ChecklistRegistros`
    - Consulta de filtro: `ChavePlantao eq '{Chave}' and Status ne 'PENDENTE'`
11. **Operação de Dados · Selecionar**, renomeada para **`Concluidas`**
    - De: `value` de **Registros** · Mapa em modo texto: `item()?['TarefaCodigo']`
12. **Operação de Dados · Filtrar matriz**, renomeada para **`ComHorario`** (tarefas
    com horário, que valem hoje e ainda não foram marcadas)
    - De: `value` de **Tarefas**
    - **Editar no modo avançado** e cole:
      ```
      @and(equals(length(string(item()?['Horario'])), 5), not(equals(item()?['Frequencia'], 'MENSAL')), or(not(equals(item()?['Frequencia'], 'SEMANAL')), contains(concat(';', item()?['DiasSemana'], ';'), concat(';', outputs('DiaSemana'), ';'))), not(contains(body('Concluidas'), item()?['Codigo'])))
      ```
13. **Operação de Dados · Filtrar matriz**, renomeada para **`Atrasadas`** (o prazo
    venceu na última hora)
    - De: `body('ComHorario')`
    - **Editar no modo avançado** e cole (é uma linha só):
      ```
      @and(greater(ticks(addMinutes(concat(if(less(int(substring(item()?['Horario'], 0, 2)), 7), formatDateTime(addDays(outputs('DataBase'), 1), 'yyyy-MM-dd'), outputs('DataBase')), 'T', item()?['Horario'], ':00'), if(empty(string(item()?['ToleranciaMin'])), 30, int(formatNumber(item()?['ToleranciaMin'], '0'))))), ticks(addMinutes(outputs('Agora'), -60))), lessOrEquals(ticks(addMinutes(concat(if(less(int(substring(item()?['Horario'], 0, 2)), 7), formatDateTime(addDays(outputs('DataBase'), 1), 'yyyy-MM-dd'), outputs('DataBase')), 'T', item()?['Horario'], ':00'), if(empty(string(item()?['ToleranciaMin'])), 30, int(formatNumber(item()?['ToleranciaMin'], '0'))))), ticks(outputs('Agora'))))
      ```
14. **Condição**: `length(body('Atrasadas'))` **é maior que** `0` **E**
    `length(outputs('Plantao')?['body/value'])` **é igual a** `0`
15. Em **Se sim**:
    - **Operação de Dados · Selecionar**, renomeada para **`Linhas`**: De
      `body('Atrasadas')`, mapa em modo texto:
      `concat(item()?['Horario'], ' · ', item()?['Title'], if(equals(item()?['Obrigatoria'], true), ' (obrigatória)', ''))`
    - **Microsoft Teams · Postar mensagem em um chat ou canal**
      - Postar como: **Flow bot** · Postar em: **Canal** · Equipe: NIR · Canal: Alertas NIR
      - Mensagem:
        `⏰ Checklist do plantão @{outputs('Chave')}: @{length(body('Atrasadas'))} tarefa(s) passaram do prazo na última hora e ainda não foram marcadas: @{join(body('Linhas'), ' | ')}`

**Por que só "na última hora":** cada tarefa é avisada uma vez, na hora em que
atrasa. O fluxo não repete o aviso a cada hora.

**Limites conhecidos:**
- Tarefas sem horário e mensais não são avisadas (valem até o fim do plantão ou do
  dia limite; o encerramento cobra).
- O fluxo não aplica o limite de "prazo até o fim do plantão" do app. No catálogo
  padrão, nenhuma tolerância passa do fim do plantão, então o resultado é o mesmo.

**Teste:** cadastre uma tarefa de teste com horário de 30 min atrás e tolerância 0
e clique em **Testar > Manualmente**. A mensagem deve citar a tarefa. Marque a
tarefa no app, teste de novo: não deve haver aviso. Apague a tarefa de teste.

---

## FC2 · Plantão não encerrado

**Criar:** **+ Criar** > **Fluxo da nuvem agendado**. Nome:
`NIR FC2 - Checklist: plantão não encerrado`.

1. **Recorrência**
   - Intervalo: `1` · Frequência: **Dia**
   - Fuso horário: **(UTC-03:00) Brasília**
   - Nestas horas: `7, 19` · Nestes minutos: `40`
2. **Compor**, renomeada para **`Agora`**:
   `convertFromUtc(utcNow(), 'E. South America Standard Time', 'yyyy-MM-ddTHH:mm:ss')`
3. **Compor**, renomeada para **`ChaveAnterior`** (às 07:40 é o noturno de ontem;
   às 19:40, o diurno de hoje):
   `if(less(int(formatDateTime(outputs('Agora'), 'HH')), 12), concat(formatDateTime(addDays(outputs('Agora'), -1), 'yyyy-MM-dd'), '|NOTURNO'), concat(formatDateTime(outputs('Agora'), 'yyyy-MM-dd'), '|DIURNO'))`
4. **SharePoint · Obter itens**, renomeada para **`Plantao`**
   - Lista: `ChecklistPlantoes`
   - Consulta de filtro: `Title eq '{ChaveAnterior}'`
5. **Condição** (modo avançado):
   `@or(equals(length(outputs('Plantao')?['body/value']), 0), not(equals(first(outputs('Plantao')?['body/value'])?['Status'], 'ENCERRADO')))`
6. Em **Se sim**, **Microsoft Teams · Postar mensagem em um chat ou canal** (mesmo
   canal), mensagem:
   `📋 O checklist do plantão @{outputs('ChaveAnterior')} não foi encerrado@{if(equals(length(outputs('Plantao')?['body/value']), 0), ' (nenhuma tarefa marcada)', concat(' (responsável: ', first(outputs('Plantao')?['body/value'])?['ResponsavelNome'], ')'))}. No app, use ◀ Anterior, justifique as pendências e encerre.`

**Por que 40 minutos depois:** o encerramento é feito nos últimos 15 minutos do
plantão. Às 07:40 e às 19:40 quem saiu já deveria ter encerrado, e quem entrou
ainda consegue encerrar pelo anterior com a passagem fresca.

**Teste:** clique em **Testar > Manualmente** antes de encerrar algum plantão de
teste. A mensagem deve aparecer. Encerre o plantão no app e teste de novo: não deve
haver aviso.

---

## Dono dos fluxos

Os fluxos rodam com a conta de quem os criou. Se essa pessoa sair do hospital, os
fluxos param. Em cada fluxo, vá em **Detalhes > Proprietários > Editar** e adicione
pelo menos mais um membro da equipe do NIR como coproprietário, como nos fluxos do
Command Center.
