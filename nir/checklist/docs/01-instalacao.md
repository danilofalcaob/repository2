# 01 · Instalação — listas do SharePoint e montagem do app

**Tempo estimado:** 1 a 2 horas na primeira vez.

O app tem **3 telas prontas**: `scrChecklist`, `scrHistorico` e `scrTarefas`. Você
vai rodar um script que cria as listas, colar o código no Power Apps e ligar os
dados. Nada precisa ser desenhado à mão.

**Duas versões da tela do Checklist** (escolha uma, as outras duas telas são as
mesmas):

| Versão | Arquivo | Quando usar | Listas |
|---|---|---|---|
| **Simples** | `powerapps/telas/1-Checklist.pa.yaml` | O Command Center ainda não está em uso, ou você quer começar só com o checklist | `ChecklistTarefas`, `ChecklistRegistros`, `ChecklistPlantoes`, `PerfisUsuarios` |
| **Integrada** | `powerapps/telas/integrado/1-Checklist.pa.yaml` | O Command Center já roda e a equipe faz a Rotina de Atualização e a Passagem de Plantão por ele | as 4 acima e mais `Setores`, `Importacoes`, `PassagensPlantao` |

Dá para começar pela simples e trocar depois pela integrada: é só colar a outra
tela no lugar (passo 9) e conectar as 3 listas a mais.

---

## Passo 1 · Antes de começar

1. **Site do SharePoint do NIR.** O checklist usa o **mesmo site** do Command
   Center (ex.: `https://SEUTENANT.sharepoint.com/sites/NIR`).
   - Se o site ainda não existe, siga os passos 1 a 3 de
     [00 · Verificação do ambiente](../../docs/00-verificacao-ambiente.md).
2. **Fuso horário do site:** **(UTC-03:00) Brasília**, em **⚙ > Configurações do
   site > Configurações regionais**. Com o fuso errado, os prazos ficam 3 h
   adiantados ou atrasados. O script do passo 2 confere isso.
3. **Você precisa ser proprietário do site** para criar listas e grupos.

## Passo 2 · Criar as listas (script pronto)

1. Abra a **página inicial do site do NIR** no navegador (Edge ou Chrome).
2. Pressione **F12** e clique na aba **Console**.
   - Se o navegador pedir, digite `allow pasting` e pressione Enter.
3. Abra `sharepoint/provisionar-checklist.js`, copie **tudo**, cole no Console e
   pressione **Enter**.
4. Acompanhe as mensagens **[NIR Checklist]**. Ao final aparece **"Concluído"**.

O que o script faz:

| O quê | Detalhe |
|---|---|
| Cria `ChecklistTarefas` | O catálogo: nome, código, categoria, turno, horário, tolerância, frequência, dias, obrigatória, instruções, guia relacionada |
| Cria `ChecklistRegistros` | Um item por tarefa marcada em cada plantão (ou por mês, nas mensais) |
| Cria `ChecklistPlantoes` | Um item por plantão: responsável, encerramento, números de adesão e a cópia em texto |
| Completa `PerfisUsuarios` | Se a lista do Command Center já existe, só acrescenta a coluna **GestorChecklist**. Se não existe, cria |
| Cadastra as **35 tarefas padrão** | As do [catálogo padrão](03-tarefas-padrao.md). Tarefas que já existem não são alteradas |
| Cadastra você | Perfil **NIR** e **gestor do checklist** |

O script pode rodar quantas vezes for preciso. Ele só cria o que falta e nunca
apaga nada. As listas ficam com índices nas colunas de busca e com versionamento
ligado (histórico de alterações de cada item).

## Passo 3 · Criar o app

1. **make.powerapps.com > + Criar > Criar do zero** (cartão *Canvas app*).
2. Nome: **NIR – Checklist de Rotina**. Formato: **Tablet**. Clique em **Criar**.

## Passo 4 · Configurações do app

Na barra superior do Studio, clique em **⚙ Configurações**:

| Onde | O que ajustar |
|---|---|
| **Geral** | **Limite de linhas de dados** (*Data row limit*): **2000** |
| **Exibir** | Tamanho **16:9**; **Ajustar à tela** (*Scale to fit*): ligado; **Bloquear proporção**: ligado |
| **Atualizações** | Confirme que **Fórmulas nomeadas** (*Named formulas*) está ligado |

## Passo 5 · Conectar as listas

1. No menu da esquerda do Studio, clique em **Dados** (cilindro) e depois em
   **+ Adicionar dados**.
2. Procure **SharePoint**, escolha a conexão com a sua conta, cole o endereço do
   site do NIR e clique em **Conectar**.
3. Marque as listas e clique em **Conectar**:
   - Versão simples: `ChecklistTarefas`, `ChecklistRegistros`, `ChecklistPlantoes`
     e `PerfisUsuarios`.
   - Versão integrada: as 4 acima e mais `Setores`, `Importacoes` e
     `PassagensPlantao`.

## Passo 6 · Descobrir a sintaxe do seu Power Apps (vírgula ou ponto e vírgula)

1. Clique em **Screen1** na árvore e olhe a fórmula da propriedade **Fill**.
   - `RGBA(255, 255, 255, 1)` (com **vírgulas**): use os arquivos de `powerapps/`
     e `powerapps/telas/`.
   - `RGBA(255; 255; 255; 1)` (com **ponto e vírgula**): use os arquivos de
     `powerapps/pt-BR/` e `powerapps/telas/pt-BR/` (ou `telas/integrado/pt-BR/`).

## Passo 7 · Fórmulas globais (App.Formulas)

1. Na árvore, clique em **App** e escolha a propriedade **Formulas**.
2. Abra `powerapps/App.Formulas.fx` (ou a versão pt-BR), copie **tudo** e cole na
   barra de fórmulas.
3. Ajuste os parâmetros no começo do arquivo:

| Parâmetro | O que é | Valor inicial |
|---|---|---|
| `gUrlSite` | Endereço do site do NIR | `https://SEUTENANT.sharepoint.com/sites/NIR` (troque) |
| `gUrlCommandCenter` | Link da Web do app Command Center. Com ele preenchido, o menu mostra o atalho "Abrir o Command Center" | vazio |
| `gHoraInicioDia` / `gHoraInicioNoturno` | Início dos plantões diurno e noturno | 7 e 19 |
| `gToleranciaPadraoCK` | Tolerância (min) de tarefa sem tolerância cadastrada | 30 |
| `gJanelaAgoraCK` | Quantos minutos antes do horário a tarefa vira "Fazer agora" | 60 |
| `gDiasHistoricoCK` | Período do Histórico e Indicadores (dias) | 30 |
| `gMetaAdesaoCK` / `gAlertaAdesaoCK` | Adesão verde a partir de / vermelha abaixo de | 0,9 e 0,7 |
| `gPerfilPadraoCK` | Perfil de quem não está em `PerfisUsuarios` | `VISUALIZACAO` (só consulta) |

## Passo 8 · Inicialização (App.OnStart)

1. Ainda em **App**, escolha a propriedade **OnStart**.
2. Cole o conteúdo de `powerapps/App.OnStart.fx` (ou da versão pt-BR).
3. Clique nos **…** ao lado de **App** na árvore e escolha **Executar OnStart**.

## Passo 9 · Colar as telas e definir a tela inicial

Cole uma tela por vez, nesta ordem:
1. `1-Checklist.pa.yaml`, **ou** `integrado/1-Checklist.pa.yaml` na versão
   integrada (nunca as duas: o nome da tela é o mesmo).
2. `2-Historico.pa.yaml`
3. `3-Tarefas.pa.yaml`

Para cada uma:
1. Abra o arquivo, selecione tudo (Ctrl+A) e copie (Ctrl+C).
2. Na árvore de telas, clique com o botão direito em uma tela existente e escolha
   **Colar > Colar código** (*Paste > Paste code*). Se o menu não tiver essa
   opção, clique uma vez na árvore e use **Ctrl+V**.
3. Confira se a tela aparece com o nome certo (`scrChecklist`, `scrHistorico`,
   `scrTarefas`).

Enquanto as 3 não estiverem coladas, o menu lateral mostra erro nas que faltam.

Depois das 3 telas:
1. Clique em **App**, propriedade **StartScreen**, e escreva `scrChecklist`.
2. Apague a **Screen1**: botão direito > **Excluir**.

> **Não apague o botão `btnRecalcCK`.** Na tela do Checklist há um botão invisível
> com esse nome. Ele concentra o recálculo das situações e da adesão, e os botões
> de marcar chamam esse botão. Sem ele, as marcações gravam, mas a tela só se
> atualiza no próximo ciclo de 60 s.

**Se a colagem der erro:**
- Mensagem sobre vírgula ou separador: use a versão da pasta `pt-BR/`.
- Mensagem sobre versão de controle (`Label@2.5.1`, por exemplo): anote a mensagem
  e me envie. Ajusto o gerador para a versão do seu Studio.

## Passo 10 · Verificar erros

1. Abra o **Verificador de aplicativo** (ícone de estetoscópio, no canto superior
   direito).
2. **Erros (vermelho) devem ser zero.** Se sobrar algum, me envie o print da
   mensagem.
3. **Avisos de delegação (sublinhado azul) são esperados** em alguns pontos, como
   `CountRows` e `GroupBy` sobre coleções. As consultas às listas são sempre
   filtradas por plantão ou por período antes. O histórico de 30 dias é lido em 4
   partes (diurno e noturno, cada um em duas metades do período) para ficar bem
   abaixo do limite de linhas.

## Passo 11 · Permissões e LGPD

Use os grupos do site que o Command Center já usa
([05-perfis-lgpd.md](../../docs/05-perfis-lgpd.md#grupos-do-site-sharepoint)). Se
ainda não existem, crie pelo menos `NIR – Equipe` e `NIR – Visualização`.

| Lista | NIR – Equipe | NIR – Visualização | Demais grupos |
|---|---|---|---|
| `ChecklistRegistros` · `ChecklistPlantoes` | **Colaborar** | Ler | — |
| `ChecklistTarefas` | Ler ¹ | Ler | — |
| `PerfisUsuarios` | (como no Command Center) | Ler | Ler |

¹ Só os **gestores do checklist** editam o catálogo. Dê a eles **Colaborar** em
`ChecklistTarefas` (direto às pessoas ou por um grupo `NIR – Coordenação`). Se a
coordenação preferir simplificar, a equipe toda pode ter Colaborar: o app só mostra
os botões de editar para quem é gestor.

**Quem é quem no app:**

| Quem | Cadastro em `PerfisUsuarios` | O que faz no checklist |
|---|---|---|
| Equipe do NIR | Perfil **NIR** | Assume o plantão, marca as tarefas, encerra o plantão |
| Gestor do checklist (coordenação) | Perfil **NIR** e **GestorChecklist = Sim** | Tudo acima, e também edita o catálogo e reabre plantões encerrados |
| Diretoria, qualidade, demais | Perfil **VISUALIZACAO**, ou não cadastrado | Consulta o checklist e os indicadores |

**LGPD:**
- O checklist **não guarda dados de pacientes**. Oriente a equipe a não escrever
  nome, prontuário ou atendimento nas justificativas, observações e pendências.
  Ex.: "aguardando retorno do CROSS sobre a ficha da manhã", e não o nome do
  paciente.
- O nome de quem marcou cada tarefa fica registrado. É um dado de desempenho da
  equipe: os indicadores por pessoa devem ser usados para orientar, não para
  expor. Veja o POP ([02](02-pop-checklist.md#como-a-coordenação-usa-os-indicadores)).
- As listas têm versionamento: toda alteração feita direto no SharePoint fica no
  histórico do item.

## Passo 12 · Salvar, publicar e compartilhar

1. **Salvar** e depois **Publicar** (canto superior direito).
2. Em make.powerapps.com > **Aplicativos**, clique em **…** no app, depois em
   **Compartilhar**, e adicione os grupos. Permissão no app: **Usuário**.
3. **Compartilhar o app não dá acesso às listas.** As permissões das listas vêm do
   passo 11.
4. Cadastre a equipe em `PerfisUsuarios` (e-mail em minúsculas) e marque
   **GestorChecklist** para a coordenação.
5. Onde deixar o app:
   - **Teams:** no canal do NIR, **+ (Adicionar guia) > Power Apps**.
   - **Computador do NIR:** um atalho para o link da Web do app (em *Detalhes* do
     app > *Link da Web*).
   - **Command Center:** cole o link da Web do Command Center em
     `gUrlCommandCenter` (passo 7) e o do checklist na página do SharePoint do NIR.

---

## Roteiro de aceite (faça antes de usar no plantão)

Use o seu usuário (NIR e gestor) e, nos testes 10 e 11, um usuário de teste com
perfil `VISUALIZACAO`.

| # | Teste | Resultado esperado |
|---|---|---|
| 1 | Abrir o app | Tela **Checklist do Plantão** com o plantão atual (diurno das 07h às 19h, noturno das 19h às 07h), tarefas em ordem de horário e o botão **Assumir o plantão** |
| 2 | Clicar no círculo de uma tarefa "Fazer agora" | A linha mostra "Feita às hh:mm por (seu nome) · no prazo". A barra de adesão sobe. Você aparece como responsável. Em `ChecklistRegistros` há um item `AAAA-MM-DD\|TURNO\|CÓDIGO` |
| 3 | **Detalhes** de uma tarefa obrigatória > **Não se aplica** sem escrever nada | O app pede o motivo. Escrevendo o motivo, a tarefa fica "Não se aplica" e sai da conta da adesão |
| 4 | **Detalhes** da tarefa do teste 2 > **Desfazer** (ou clicar de novo no círculo ✓) | A tarefa volta para "Fazer agora" ou "Atrasada" |
| 5 | Na seção **Encerrar o plantão**, clicar em **Encerrar** sem justificar | Mensagem pedindo a justificativa das obrigatórias pendentes |
| 6 | Escrever as justificativas e uma pendência para o próximo plantão, e **Encerrar** | "Plantão encerrado. Adesão: x%". Em `ChecklistPlantoes`, o item do plantão fica `ENCERRADO`, com os números e a cópia em texto. **Ver a cópia** mostra o checklist congelado |
| 7 | **Reabrir o plantão** (gestor) | O plantão volta a aceitar marcações. Encerre de novo |
| 8 | **◀ Anterior** | Mostra o plantão anterior. Se ele não foi encerrado, aparece o aviso. **Plantão atual** volta |
| 9 | **Histórico e Indicadores** | O plantão do teste 6 aparece no gráfico e na lista. **Abrir** leva ao checklist dele; **Cópia** mostra o encerramento |
| 10 | **Tarefas da rotina** > **+ Nova tarefa**, turno Diurno, horário 20:00 | Mensagem "horário fora do plantão escolhido". Corrigindo para 10:00 e salvando, a tarefa aparece na lista e no checklist dos plantões diurnos |
| 11 | Com o usuário **VISUALIZACAO**, abrir o app e clicar em uma tarefa | Consegue ver tudo, mas o app avisa que só o perfil NIR marca. Não vê "+ Nova tarefa" nem "Reabrir" |
| 12 | Só na **versão integrada**: importar no Command Center o censo de todos os setores da rotina da janela atual | Em até 1 min (ou ao clicar em **Atualizar**), a tarefa da rotina correspondente fica "Verificada pelo app" |

Depois dos testes:
1. Apague os itens de teste de `ChecklistRegistros` e `ChecklistPlantoes`.
2. Em `ChecklistTarefas`, apague a tarefa do teste 10. As 35 tarefas padrão ficam.

---

## Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Tudo vermelho depois de colar as fórmulas | Sintaxe errada (vírgula × ponto e vírgula) | Use o arquivo da outra pasta (passo 6) |
| "Name isn't valid" citando uma lista | A lista não foi conectada ou tem outro nome | Passo 5. Na versão integrada, conecte também `Setores`, `Importacoes` e `PassagensPlantao` |
| "Name isn't valid" citando `GestorChecklist` | A coluna não existe em `PerfisUsuarios` | Rode o script do passo 2 de novo e reconecte a lista (Dados > … > Atualizar) |
| Nenhuma tarefa aparece | Catálogo vazio ou todas inativas | Rode o script do passo 2 (cadastra as tarefas padrão) ou veja **Tarefas da rotina** > Mostrar inativas |
| "Só o perfil NIR marca as tarefas" | E-mail não está em `PerfisUsuarios`, está com outro perfil ou inativo | Cadastre o e-mail em minúsculas, Perfil `NIR`, Ativo = Sim |
| Não aparece "+ Nova tarefa" | O usuário não é gestor | `PerfisUsuarios`: Perfil `NIR` e `GestorChecklist` = Sim. Feche e abra o app |
| Erro de permissão ao marcar | Falta Colaborar em `ChecklistRegistros` ou `ChecklistPlantoes` | Passo 11 |
| Prazos 3 h adiantados ou atrasados | Fuso do site errado | Passo 1 |
| Marcou e a tela demorou a mudar | O botão invisível `btnRecalcCK` foi apagado | Cole de novo a tela do Checklist (passo 9) |
| Tarefa da rotina não é verificada sozinha (integrada) | Falta censo de algum setor com "Exige na rotina", ou a importação foi registrada em outra janela | Confira a barra da rotina na Principal do Command Center. Se estiver completa e a tarefa não marcou, me envie um print |
