# 03 · Fluxos do Power Automate

São três fluxos, todos com **conectores standard**: SharePoint, Microsoft Teams e
Office 365 Outlook. Nenhum exige licença premium.

| Fluxo | Quando roda | O que faz |
|---|---|---|
| **F1 · Lembrete da rotina** | 05:30, 06:30, 09:30, 10:30, 17:30, 18:30, 23:30 e 00:30 | Avisa no Teams quais setores ainda faltam na rotina atual |
| **F2 · Alerta de SLA** | A cada 15 minutos | Avisa no Teams quando uma solicitação atinge 80% do SLA e quando estoura (uma vez cada) |
| **F3 · Fechamento diário** | Todo dia às 00:10 | Grava os indicadores do dia anterior em `IndicadoresDiarios`, a base das metas automáticas |
| **F4 · Checklist de transporte** (opcional) | Todo dia às 16:30 | Avisa no Teams os transportes de amanhã com checklist incompleto |
| **F5 · Forms → Radiointervenção** | A cada resposta do Forms | Grava o pedido na lista `Radiointervencoes` e avisa a Gerência Médica no Teams |
| **F6 · Aviso ao solicitante** (opcional) | Quando a Gerência decide | Envia e-mail ao médico solicitante: aceito (com data), recusado (com motivo), informação pendente ou remarcado |

**Antes de começar:**
1. Crie no Teams do NIR um canal para os avisos, por exemplo **"Alertas NIR"**. Pode
   ser o canal Geral.
2. Em todos os gatilhos de **Recorrência**, ajuste **Fuso horário = (UTC-03:00) Brasília**.
3. Os nomes das ações aparecem em português no Power Automate. Quando uma expressão
   citar o nome de uma ação, por exemplo `outputs('Agora')`, **renomeie a ação
   exatamente com esse nome**. Para renomear: clique nos **…** da ação e escolha
   **Renomear**.
4. Para colar uma expressão: clique no campo, depois no ícone **fx** (Expressão),
   cole e clique em **Adicionar**.

> **Fuso de Brasília:** nas expressões aparece `'E. South America Standard Time'`,
> que é o nome técnico do fuso de Brasília. O Brasil não tem horário de verão desde
> 2019, então a diferença para o UTC é sempre de 3 horas.

---

## F1 · Lembrete da rotina

**Criar:** make.powerautomate.com > **+ Criar** > **Fluxo da nuvem agendado**. Nome:
`NIR F1 - Lembrete da rotina`.

1. **Recorrência**
   - Intervalo: `1` · Frequência: **Dia**
   - Fuso horário: **(UTC-03:00) Brasília**
   - Nestas horas: `0, 5, 6, 9, 10, 17, 18, 23` · Nestes minutos: `30`
2. **Compor**, renomeada para **`Agora`**:
   `convertFromUtc(utcNow(), 'E. South America Standard Time', 'yyyy-MM-ddTHH:mm:ss')`
3. **Compor**, renomeada para **`Hora`**:
   `int(formatDateTime(outputs('Agora'), 'HH'))`
4. **Compor**, renomeada para **`DataRef`** (o dia do NIR começa às 07h):
   `if(less(outputs('Hora'), 7), formatDateTime(addDays(outputs('Agora'), -1), 'yyyy-MM-dd'), formatDateTime(outputs('Agora'), 'yyyy-MM-dd'))`
5. **Compor**, renomeada para **`Janela`**:
   `if(and(greaterOrEquals(outputs('Hora'), 7), less(outputs('Hora'), 13)), 'MANHA', if(and(greaterOrEquals(outputs('Hora'), 13), less(outputs('Hora'), 20)), 'TARDE', if(or(greaterOrEquals(outputs('Hora'), 20), less(outputs('Hora'), 3)), 'NOITE', 'MADRUGADA')))`
6. **SharePoint · Obter itens**, renomeada para **`Setores`**
   - Endereço do site: o site do NIR · Nome da lista: `Setores`
   - Consulta de filtro: `ExigeNaRotina eq 1 and Ativo eq 1`
7. **SharePoint · Obter itens**, renomeada para **`Importacoes`**
   - Lista: `Importacoes`
   - Consulta de filtro (o texto entre chaves são as saídas das ações 4 e 5; insira
     pelo conteúdo dinâmico):
     `JanelaChave eq '{DataRef}|{Janela}' and TipoGuia eq 'CENSO'`
8. **Operação de Dados · Selecionar**, renomeada para **`Recebidos`**
   - De: `value` de **Importacoes**
   - Mapa: clique em **Alternar para modo de texto** e use a expressão
     `item()?['SetorCodigo']`
9. **Operação de Dados · Filtrar matriz**, renomeada para **`Faltam`**
   - De: `value` de **Setores**
   - **Editar no modo avançado** e cole: `@not(contains(body('Recebidos'), item()?['Codigo']))`
10. **Condição**: `length(body('Faltam'))` **é maior que** `0`
11. Em **Se sim**:
    - **Operação de Dados · Selecionar**, renomeada para **`Siglas`**: De
      `body('Faltam')`, mapa em modo texto `item()?['Sigla']`.
    - **Microsoft Teams · Postar mensagem em um chat ou canal**
      - Postar como: **Flow bot** · Postar em: **Canal** · Equipe: NIR · Canal: Alertas NIR
      - Mensagem (as partes com `@{...}` são expressões):
        `⏰ Rotina @{outputs('Janela')} de @{outputs('DataRef')}: faltam @{length(body('Faltam'))} setor(es): @{join(body('Siglas'), ', ')}`

**Teste:** clique em **Testar > Manualmente**. Se nenhum censo foi importado, a
mensagem lista os 14 setores.

---

## F2 · Alerta de SLA

**Criar:** fluxo da nuvem agendado `NIR F2 - Alerta de SLA`.

1. **Recorrência**: Intervalo `15` · Frequência **Minuto**.
2. **SharePoint · Obter itens**, renomeada para **`Abertas`**
   - Lista: `SolicitacoesVaga`
   - Consulta de filtro: `Status eq 'SOLICITADA' or Status eq 'EM_ANALISE'`
3. **Aplicar a cada**, renomeada para **`Cada`**, sobre o `value` de **Abertas**. Dentro
   dele:
   1. **Compor**, renomeada para **`Minutos`**:
      `div(sub(ticks(utcNow()), ticks(items('Cada')?['SolicitadoEm'])), 600000000)`
   2. **Compor**, renomeada para **`SLA`**:
      `if(empty(items('Cada')?['SLAMinutos']), 120, items('Cada')?['SLAMinutos'])`
   3. **Compor**, renomeada para **`Pct`**:
      `div(mul(outputs('Minutos'), 100), outputs('SLA'))`
   4. **Compor**, renomeada para **`Nivel`**:
      `coalesce(items('Cada')?['AlertaNivel'], 0)`
   5. **Condição** **`Estourou`**: `outputs('Pct')` maior ou igual a `100` **E**
      `outputs('Nivel')` menor que `2`
      - **Se sim:**
        - **Teams · Postar mensagem** no canal:
          `🔴 SLA estourado: @{items('Cada')?['Paciente']} (@{items('Cada')?['SetorOrigem']} → @{items('Cada')?['SetorDestino']}) aguarda há @{outputs('Minutos')} min (SLA @{outputs('SLA')} min).`
        - **SharePoint · Atualizar item**: lista `SolicitacoesVaga` · Id
          `items('Cada')?['ID']` · Title `items('Cada')?['Title']` · **AlertaNivel = 2**
      - **Se não:** outra **Condição** **`Oitenta`**: `outputs('Pct')` maior ou igual
        a `80` **E** `outputs('Nivel')` menor que `1`
        - **Se sim:** a mesma postagem com
          `🟡 80% do SLA: @{items('Cada')?['Paciente']} ... há @{outputs('Minutos')} min.`
          e **Atualizar item** com **AlertaNivel = 1**.

O fluxo só olha `SOLICITADA` e `EM_ANALISE`. Depois de **Leito cedido**, o cronômetro
para e não há mais alerta.

---

## F3 · Fechamento diário (indicadores)

**Criar:** fluxo da nuvem agendado `NIR F3 - Fechamento diario`.

1. **Recorrência**: Intervalo `1` · Frequência **Dia** · Fuso **Brasília** · Nestas
   horas `0` · Nestes minutos `10`.
2. **Compor** **`Ontem`**:
   `formatDateTime(addDays(convertFromUtc(utcNow(), 'E. South America Standard Time'), -1), 'yyyy-MM-dd')`
3. **Compor** **`Hoje`**:
   `formatDateTime(convertFromUtc(utcNow(), 'E. South America Standard Time'), 'yyyy-MM-dd')`
4. **Compor** **`Ini`** (00:00 de ontem em Brasília = 03:00 UTC): `concat(outputs('Ontem'), 'T03:00:00Z')`
5. **Compor** **`Fim`**: `concat(outputs('Hoje'), 'T03:00:00Z')`
6. **SharePoint · Obter itens** **`JaFeito`**: lista `IndicadoresDiarios` · filtro
   `ChaveData eq '{Ontem}'` · Contagem superior `1`.
   **Condição**: `length(body('JaFeito')?['value'])` maior que `0` → **Se sim:**
   **Encerrar** (status *Êxito*). Isso evita duplicar o dia se o fluxo rodar duas vezes.
7. **SharePoint · Obter itens** **`Solicitadas`**: lista `SolicitacoesVaga` · filtro
   `SolicitadoEm ge '{Ini}' and SolicitadoEm lt '{Fim}'`. Em **Configurações** da
   ação, ative **Paginação** com limite `5000`.
8. **SharePoint · Obter itens** **`Cedidas`**: mesmo, com filtro
   `LeitoCedidoEm ge '{Ini}' and LeitoCedidoEm lt '{Fim}'`.
9. **Filtrar matriz** **`NoSLA`**: de `body('Cedidas')?['value']`, modo avançado
   `@equals(item()?['DentroSLA'], 'SIM')`.
10. **Filtrar matriz** **`Canceladas`**: de `body('Solicitadas')?['value']`, modo
    avançado `@equals(item()?['Status'], 'CANCELADA')`.
11. **Inicializar variável** `Soma` (tipo *Float*, valor `0`). Crie também
    `SomaPacientes`, `SomaLeitos` e `SomaPerm` (tipo *Float*, valor `0`). Essas
    ações precisam ficar no nível de cima do fluxo, logo depois do gatilho.
12. **Aplicar a cada**, renomeado para **`CadaCedida`**, sobre `body('Cedidas')?['value']` →
    **Incrementar variável** `Soma` em `float(coalesce(items('CadaCedida')?['MinutosAteCessao'], 0))`.
13. **Compor** **`NCed`**: `length(body('Cedidas')?['value'])`
14. Crie 5 ações **SharePoint · Criar item** na lista `IndicadoresDiarios`. Em todas:
    - `ChaveData` = `{Ontem}`
    - `DataRef` = `{Ontem}`
    - `SetorCodigo` = `TODOS`
    - `Title` = `{Ontem}|INDICADOR|TODOS`

    | Indicador | Valor (expressão) |
    |---|---|
    | `VAGAS_SOLICITADAS` | `length(body('Solicitadas')?['value'])` |
    | `VAGAS_CEDIDAS` | `outputs('NCed')` |
    | `TEMPO_MEDIO_CESSAO_MIN` | `if(equals(outputs('NCed'), 0), 0, div(variables('Soma'), outputs('NCed')))` |
    | `PCT_CESSAO_NO_SLA` | `if(equals(outputs('NCed'), 0), 0, div(mul(length(body('NoSLA')), 100.0), outputs('NCed')))` |
    | `VAGAS_CANCELADAS` | `length(body('Canceladas'))` |
15. **SharePoint · Obter itens** **`CensoNoite`**: lista `CensoResumo` · filtro
    `ChaveData eq '{Ontem}' and Janela eq 'NOITE'`. Esse é o censo das 23h, o retrato
    diário de cada setor.
16. **Aplicar a cada**, renomeado para **`CadaSetor`**, sobre `body('CensoNoite')?['value']`,
    com 3 **Criar item** em `IndicadoresDiarios`. Em todos, `SetorCodigo` =
    `items('CadaSetor')?['SetorCodigo']`:

    | Indicador | Valor |
    |---|---|
    | `PACIENTES` | `items('CadaSetor')?['Pacientes']` |
    | `OCUPACAO_PCT` | `coalesce(items('CadaSetor')?['OcupacaoPct'], 0)` |
    | `PERMANENCIA_15D` | `items('CadaSetor')?['Perm15d']` |

    Title: `concat(outputs('Ontem'), '|PACIENTES|', items('CadaSetor')?['SetorCodigo'])`,
    e da mesma forma para os outros dois.

    Ainda dentro do `CadaSetor`, acrescente 3 ações **Incrementar variável**:
    - `SomaPacientes` em `float(coalesce(items('CadaSetor')?['Pacientes'], 0))`;
    - `SomaLeitos` em `float(coalesce(items('CadaSetor')?['Leitos'], 0))`;
    - `SomaPerm` em `float(coalesce(items('CadaSetor')?['Perm15d'], 0))`.
17. Depois do `CadaSetor`, crie mais 2 **Criar item** com `SetorCodigo` = `TODOS`.
    São os totais do hospital, usados pelas metas automáticas:

    | Indicador | Valor |
    |---|---|
    | `OCUPACAO_PCT` | `if(equals(variables('SomaLeitos'), 0), 0, div(mul(variables('SomaPacientes'), 100), variables('SomaLeitos')))` |
    | `PERMANENCIA_15D` | `variables('SomaPerm')` |

    > A ocupação total considera todos os setores com leitos cadastrados. Para medir só
    > UTI e UI, deixe `LeitosOperacionais` = 0 nos setores do PS.

**Teste:** rode manualmente e confira as linhas novas em `IndicadoresDiarios`. Se
precisar refazer, apague as linhas do dia antes de rodar de novo.

### Indicadores gravados (base das metas automáticas)

| Indicador | Setor | Significado |
|---|---|---|
| `VAGAS_SOLICITADAS` | TODOS | Solicitações abertas no dia |
| `VAGAS_CEDIDAS` | TODOS | Leitos cedidos no dia |
| `TEMPO_MEDIO_CESSAO_MIN` | TODOS | Média de minutos entre a solicitação e a cessão (cessões do dia) |
| `PCT_CESSAO_NO_SLA` | TODOS | % das cessões do dia dentro do SLA |
| `VAGAS_CANCELADAS` | TODOS | Solicitações do dia que foram canceladas |
| `PACIENTES` | cada setor | Pacientes no censo das 23h |
| `OCUPACAO_PCT` | cada setor | Ocupação no censo das 23h |
| `PERMANENCIA_15D` | cada setor | Pacientes com ≥ 15 dias no censo das 23h |
| `OCUPACAO_PCT` | TODOS | Ocupação do hospital no censo das 23h (meta "Taxa de ocupação") |
| `PERMANENCIA_15D` | TODOS | Pacientes com ≥ 15 dias no hospital (meta "Pacientes com 15 dias ou mais") |

As metas automáticas da guia Metas usam as linhas com `SetorCodigo = TODOS`. A
coluna `IndicadorDiario` da lista `MetasIndicadores` diz qual indicador cada meta usa,
e a coluna `Agregacao` diz se o mês é a **média** ou a **soma** dos dias.

---

## F4 · Checklist de transporte (opcional)

**Criar:** fluxo da nuvem agendado `NIR F4 - Checklist de transporte`.

1. **Recorrência**: diária, **Brasília**, às `16`h `30`min.
2. **Compor** **`Amanha`**:
   `formatDateTime(addDays(convertFromUtc(utcNow(), 'E. South America Standard Time'), 1), 'yyyy-MM-dd')`
   **Compor** **`Depois`**:
   `formatDateTime(addDays(convertFromUtc(utcNow(), 'E. South America Standard Time'), 2), 'yyyy-MM-dd')`
3. **SharePoint · Obter itens** **`Transportes`**: lista `Transportes` · filtro
   `AgendadoPara ge '{Amanha}T03:00:00Z' and AgendadoPara lt '{Depois}T03:00:00Z' and Status eq 'AGENDADO'`.
   O intervalo cobre o dia de amanhã inteiro no horário de Brasília (00:00 às 23:59,
   que em UTC é das 03:00 de amanhã às 03:00 do dia seguinte).
4. **Filtrar matriz** **`Incompletos`**: de `body('Transportes')?['value']`, modo
   avançado:
   `@not(and(item()?['ChkAutorizacao'], item()?['ChkRelatorio'], item()?['ChkExames'], item()?['ChkContatoDestino'], item()?['ChkAgendaConfirmada'], item()?['ChkAcompanhante'], item()?['ChkEquipamentos'], item()?['ChkDocumentos'], item()?['ChkFamilia']))`
5. **Condição**: `length(body('Incompletos'))` maior que `0`.
   - **Se sim:**
     - **Selecionar** **`Linhas`**: de `body('Incompletos')`, mapa em modo texto
       `concat(item()?['Title'], ' → ', item()?['Destino'])`.
     - **Teams · Postar mensagem**:
       `🚑 Transportes de amanhã com checklist incompleto (@{length(body('Incompletos'))}): @{join(body('Linhas'), '; ')}`

---

## F5 · Forms → Radiointervenção

**Antes:**
- O formulário precisa ser **seu** ou ter você como **coautor**: no Forms, use
  **Compartilhar > Compartilhar para colaborar**. Sem isso, o Power Automate não
  enxerga o formulário.
- No Forms, em **Configurações**, deixe **"Somente pessoas da minha organização
  podem responder"** e **"Registrar nome"** ligados. Assim o e-mail do médico vem
  junto, e o F6 consegue responder a ele.

**Criar:** **+ Criar > Fluxo da nuvem automatizado**, nome
`NIR F5 - Forms Radiointervencao`, gatilho **Microsoft Forms · Quando uma nova
resposta é enviada** (escolha o formulário).

1. **Microsoft Forms · Obter detalhes da resposta**: mesmo formulário; ID da resposta =
   `List of response notifications Response Id` (conteúdo dinâmico).
2. **SharePoint · Obter itens** **`JaExiste`**: lista `Radiointervencoes` · filtro
   `FormsId eq '{ID da resposta}'` · Contagem superior `1`.
3. **Condição**: `length(body('JaExiste')?['value'])` **é igual a** `0` (evita
   duplicar se o fluxo rodar duas vezes).
4. **Se sim → SharePoint · Criar item** em `Radiointervencoes`. Nas colunas, use o
   conteúdo dinâmico das perguntas do seu formulário:

   | Coluna | Valor |
   |---|---|
   | Title | pergunta "Nome do paciente" |
   | FormsId | ID da resposta |
   | Origem | `FORMS` |
   | NrAtendimento · Idade · Localizacao | perguntas correspondentes (se existirem) |
   | Procedimento · Indicacao · InfoClinicas | perguntas correspondentes |
   | Prioridade | `if(contains(toLower(<pergunta Prioridade>), 'urg'), 'URGENTE', 'ELETIVA')` |
   | MedicoSolicitante · CRM | perguntas correspondentes (ou "E-mail do respondente") |
   | SolicitanteEmail | `toLower(<E-mail do respondente>)` |
   | SolicitadoEm | **Hora do envio** (Submission time) |
   | Status | `SOLICITADA` |
   | Historico | `concat(formatDateTime(convertFromUtc(utcNow(), 'E. South America Standard Time'), 'dd/MM/yyyy HH:mm'), ' · pedido recebido pelo Forms', decodeUriComponent('%0A'))` |
5. Ainda em **Se sim → Teams · Postar mensagem em um chat ou canal**:
   - Postar como **Flow bot**, em **Chat com o Flow bot**.
   - Destinatário: o e-mail da Gerente Médica.
   - Mensagem: `🩻 Novo pedido de radiointervenção: <paciente> · <procedimento> · <prioridade>. Avalie no app NIR › Radiointervenção.`

**Teste:** responda o formulário. Em até 1 minuto o pedido aparece na aba
"Aguardando avaliação".

> **Pedidos que já estão na planilha** (antes do F5 existir): use **Importar planilha
> do Forms** na própria guia. A coluna **ID** do Forms impede duplicar, então dá para
> colar a planilha inteira quantas vezes quiser.

---

## F6 · Aviso ao solicitante (opcional)

**Criar:** fluxo automatizado `NIR F6 - Aviso Radiointervencao`, gatilho
**SharePoint · Quando um item é criado ou modificado**, lista `Radiointervencoes`.

1. **Compor** **`Chave`**:
   `concat(triggerOutputs()?['body/Status'], '|', triggerOutputs()?['body/DataAgendada'])`
2. **Condição** (modo avançado):
   `@and(contains(createArray('ACEITA','RECUSADA','PENDENTE_INFO'), triggerOutputs()?['body/Status']), not(equals(outputs('Chave'), triggerOutputs()?['body/NotificadoStatus'])), not(empty(triggerOutputs()?['body/SolicitanteEmail'])))`
3. **Se sim:**
   - **Office 365 Outlook · Enviar um email (V2)** para `SolicitanteEmail`:
     - Assunto: `Radiointervenção · <Title> · <Status>`
     - Corpo, conforme o status:
       - **ACEITA**: "agendado para <DataAgendada>".
       - **RECUSADA**: "motivo: <MotivoDecisao>".
       - **PENDENTE_INFO**: "falta: <MotivoDecisao>".
     - Use uma **Condição** ou um **Switch** sobre o Status para montar o texto.
   - **SharePoint · Atualizar item**:
     - Id = `ID` do gatilho.
     - Title = `Title` do gatilho.
     - **NotificadoStatus** = `outputs('Chave')`.

   Essa atualização dispara o fluxo de novo, mas a condição dá "não" e ele para, sem
   enviar e-mail repetido. Uma **remarcação** muda a data e gera um novo aviso.

---

## Dono dos fluxos

Os fluxos rodam com a conta de quem os criou. Se essa pessoa sair do hospital, os
fluxos param. Para evitar isso:
- Em cada fluxo, vá em **Detalhes > Proprietários > Editar** e adicione pelo menos
  mais um membro da equipe do NIR como coproprietário.
- O ideal, no futuro, é a TI fornecer uma conta de serviço.
