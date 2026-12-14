# 08 · Piloto no Power Apps: só a guia Gestão da Permanência

Este guia monta, na sua conta institucional, um app com **uma única guia: Gestão da
Permanência**. Serve para testar o Power Apps do hospital e mostrar a guia à equipe
antes de montar o app completo.

**O piloto não é descartável.**
- Ele usa as **mesmas listas** do app completo, com as mesmas colunas.
- Depois, as outras guias entram **no mesmo site e no mesmo app** (etapa 16).
- Nada do que for registrado se perde.

| | |
|---|---|
| **Tempo** | cerca de 1h30 na primeira vez |
| **Você precisa de** | Edge ou Chrome, conta institucional Microsoft 365 com Power Apps, permissão para criar um site do SharePoint (ou uma equipe no Teams) |
| **Custo** | nenhum: só SharePoint e Power Apps com conectores *standard*, já incluídos no Microsoft 365 |
| **Dados** | o teste usa 9 pacientes **fictícios** ("TESTE Paciente A"…). Pacientes reais só depois da etapa 15 |

---

## Os arquivos do piloto

Ficam na pasta [`nir/piloto-permanencia/`](../piloto-permanencia/). O número no nome
é a etapa em que cada um é usado:

| Arquivo | Para quê | Etapa |
|---|---|---|
| `1-criar-listas-piloto.js` | Cria as 6 listas, os setores, o seu perfil e os pacientes de teste | 2 |
| `2-App.Formulas.fx` | Fórmulas globais (cores, perfil do usuário, especialidades) | 8 |
| `3-App.OnStart.fx` | Inicialização do app | 9 |
| `4-GestaoPermanencia.pa.yaml` | A tela pronta | 10 |
| `pt-BR/…` | Os arquivos 2, 3 e 4 com ponto e vírgula (Power Apps em português) | 7 a 10 |
| `LISTAS.md` | Colunas das listas, se precisar criar à mão | 2 |
| `modelo-carga-internacoes.csv` | Modelo de planilha para lançar pacientes reais | 15 |

**Como pegar o conteúdo de um arquivo:**
1. Abra o repositório no GitHub (`danilofalcaob/repository2`).
2. Troque a branch para `claude/fervent-volta-t10fkg`.
3. Entre em `nir/piloto-permanencia/` e clique no arquivo.
4. Clique no botão **Copy raw file** (ícone de duas folhas, acima do código, à
   direita).

Ou use o `.zip` com a pasta inteira, se você o recebeu na conversa.

> **Dica:** abra este guia em uma janela e o Power Apps em outra, lado a lado.

---

## Etapa 1 · Criar o site do SharePoint (10 min)

O site guarda as listas com os dados.

1. Abra `https://SEUTENANT.sharepoint.com` (o SharePoint do hospital) e clique em
   **+ Criar site > Site de equipe**.
   - Nome: **NIR – Command Center**.
   - Privacidade: **Privado**.
   - Se a opção não aparecer, crie uma **equipe no Teams** com esse nome. Depois abra a
     aba **Arquivos > Abrir no SharePoint**.
2. **Anote o endereço do site**, por exemplo
   `https://SEUTENANT.sharepoint.com/sites/NIR-CommandCenter`.
3. **Fuso horário** (os prazos e as datas dependem dele):
   1. Clique em **⚙ > Configurações do site** (ou **Informações do site > Exibir
      todas as configurações do site**).
   2. Abra **Configurações regionais**.
   3. Fuso: **(UTC-03:00) Brasília**. Localidade: **Português (Brasil)**. Hora:
      **24 horas**. Clique em **OK**.

Quem cria o site já é **proprietário**, que é o que o script da etapa 2 precisa.

## Etapa 2 · Criar as listas com o script (5 min)

1. Abra a **página inicial do site** no Edge ou no Chrome.
2. Pressione **F12** e clique na aba **Console**.
3. Copie **todo** o conteúdo de `1-criar-listas-piloto.js`, cole no Console e
   pressione **Enter**.
   - Se aparecer o aviso *"Don't paste code…"* / *"Não cole código…"*, digite
     `allow pasting` (ou `permitir colar`), pressione Enter e cole de novo.
4. Acompanhe as mensagens azuis **[NIR]**. Em 1 a 3 minutos deve aparecer:
   ```
   [NIR] Setores: 14 cadastrado(s), 0 já existiam.
   [NIR] Você foi cadastrado(a) como perfil NIR: seu.email@...
   [NIR] Modo de exibição "Carga manual" criado em Internacoes.
   [NIR] Pacientes de teste: 9 cadastrado(s), 0 já existiam (...)
   [NIR] Concluído. ...
   ```
5. Se aparecer um aviso amarelo sobre **fuso horário**, volte à etapa 1, item 3.

**O que o script fez:**
- Criou 6 listas: `Setores`, `PerfisUsuarios`, `Internacoes`, `PrevisoesAlta`,
  `PermanenciaAcompanhamento` e `PermanenciaTopicos`.
- Cadastrou os 14 setores.
- Cadastrou **você** como perfil `NIR`.
- Renomeou a coluna **Título** de cada lista para **Title**, que é o nome que o app
  procura.
- Cadastrou 9 pacientes fictícios (atendimentos `TESTE-0001` a `TESTE-0009`).

Ele pode rodar de novo quantas vezes for preciso: só cria o que falta e nunca apaga
nada.

**Se o F12 estiver bloqueado** pela política do hospital, crie as listas à mão,
seguindo [`LISTAS.md`](../piloto-permanencia/LISTAS.md).

## Etapa 3 · Conferir as listas (5 min)

1. No site, clique em **Conteúdo do site**. As 6 listas devem aparecer.
2. Abra **Internacoes**. Devem estar lá os 9 pacientes `TESTE Paciente A` a `I`.
   - 7 estão internados há **15 dias ou mais** e vão aparecer no app.
   - Os pacientes H (8 dias) e I (3 dias) ainda não aparecem.
3. Abra **PerfisUsuarios**. Deve haver uma linha com o seu e-mail, Perfil `NIR` e
   Ativo = Sim.

## Etapa 4 · Criar o app em branco (5 min)

1. Abra **make.powerapps.com**. No alto, à direita, confira se o **ambiente** é o do
   hospital (normalmente o padrão, com o nome da instituição).
2. No menu da esquerda, clique em **+ Criar**.
3. Clique no cartão **Criar do zero** (*Start from blank*), o que tem a etiqueta
   **Canvas app** / **Aplicativo de tela**.
   - Não use os cartões de **Model-driven** ou **Dataverse**: eles exigem licença
     *premium*.
4. Nome do app: **NIR – Command Center**. Formato: **Tablet**. Clique em **Criar**.
   - Use esse nome, mesmo sendo um piloto: é este app que vai receber as outras
     guias depois.
5. Abre o editor (**Power Apps Studio**) com uma tela em branco, a **Screen1**. Se
   aparecer uma janela de boas-vindas, feche-a.

## Etapa 5 · Configurações do app (3 min)

Na barra de cima do Studio, clique em **⚙ Configurações**:

| Seção | O que ajustar |
|---|---|
| **Geral** | **Limite de linhas de dados** (*Data row limit*): **2000** |
| **Exibir** | Tamanho **16:9**. **Ajustar à tela** (*Scale to fit*): ligado. **Bloquear proporção**: ligado |
| **Atualizações** | Confirme que **Fórmulas nomeadas** (*Named formulas*) está ligado. Nas versões atuais já vem ligado |

Feche a janela de configurações.

## Etapa 6 · Conectar as 6 listas (5 min)

1. Na barra da esquerda do Studio, clique no ícone **Dados** (um cilindro) e depois
   em **+ Adicionar dados**.
2. Digite **SharePoint** na busca e clique em **SharePoint**.
   - Se pedir conexão, escolha **Conectar diretamente (serviços de nuvem)** e clique
     em **Conectar**.
3. Escolha o site do NIR na lista, ou cole o endereço anotado na etapa 1 e clique em
   **Conectar**.
4. Marque as 6 listas e clique em **Conectar**:
   - `Internacoes`
   - `PerfisUsuarios`
   - `PermanenciaAcompanhamento`
   - `PermanenciaTopicos`
   - `PrevisoesAlta`
   - `Setores`
5. As 6 aparecem no painel **Dados**. Os nomes têm de estar **exatamente assim**: as
   fórmulas usam esses nomes.

## Etapa 7 · Descobrir a sintaxe do seu Power Apps (2 min)

O Power Apps em português costuma usar **ponto e vírgula** entre os argumentos das
fórmulas: `If(a; b; c)`. Em inglês ele usa **vírgula**: `If(a, b, c)`. Os arquivos
do piloto vêm nas duas versões. Para saber qual usar, faça este teste: ele funciona
em qualquer versão do Power Apps.

**Onde fica a barra de fórmulas:** no alto do Studio, logo abaixo da faixa de menus,
há uma barra comprida com o símbolo **fx**. À esquerda dela fica uma caixa com o nome
de uma **propriedade** (por exemplo `OnStart`, `Fill` ou `OnVisible`). Clicando
nessa caixa, você escolhe qual propriedade quer ver ou editar.

**O teste:**
1. Na **Exibição de árvore**, clique em **App**, o primeiro item da lista.
   - A Exibição de árvore é o painel da esquerda com a lista de telas. Se ele estiver
     fechado, clique no ícone de **camadas** (três folhas empilhadas) na barra da
     esquerda.
2. Na caixa de propriedade, à esquerda do **fx**, escolha **OnStart**. Num app novo
   ela está vazia.
3. Clique dentro da barra de fórmulas, digite `Set(varTeste, 1)` e clique em
   qualquer lugar fora da barra.
   - **Nada fica sublinhado em vermelho:** o seu Power Apps usa **vírgula**. Use os
     arquivos da pasta `piloto-permanencia/`.
   - **Aparece sublinhado vermelho** (ou um ⚠ ao lado da App): apague o texto,
     digite `Set(varTeste; 1)` e clique fora. Agora, sem vermelho, o seu Power Apps
     usa **ponto e vírgula**. Use os arquivos da pasta `piloto-permanencia/pt-BR/`
     nas etapas 8 e 9.
4. **Apague** o que você digitou. A OnStart é preenchida na etapa 9.

> Por que não aparece `RGBA(255, 255, 255, 1)` na Screen1? As versões mais novas do
> Power Apps criam a tela com outra cor padrão (por exemplo `Color.White`), sem
> vírgulas para conferir. Por isso o teste acima digita uma fórmula.

**Se ainda ficar em dúvida:** na etapa 8, cole primeiro a versão com vírgula. Se a
barra de fórmulas ficar cheia de sublinhados vermelhos, apague tudo (Ctrl+A e
Delete) e cole a versão da pasta `pt-BR/`.

## Etapa 8 · Fórmulas globais: App.Formulas (3 min)

1. Na Exibição de árvore, clique em **App**, o primeiro item, acima das telas.
2. No seletor de propriedade, escolha **Formulas**.
3. Copie **todo** o `2-App.Formulas.fx` (ou `pt-BR/2-App.Formulas.fx`) e cole na
   barra de fórmulas, substituindo o que houver.
4. Clique fora da barra. Não pode ficar nenhum sublinhado **vermelho**.

## Etapa 9 · Inicialização: App.OnStart (2 min)

1. Com **App** ainda selecionado, escolha a propriedade **OnStart**.
2. Copie todo o `3-App.OnStart.fx` (ou `pt-BR/3-App.OnStart.fx`) e cole na barra de
   fórmulas.
3. Na árvore, clique nos **…** ao lado de **App** e escolha **Executar OnStart**
   (*Run OnStart*).

## Etapa 10 · Colar a tela (5 min)

1. Abra `4-GestaoPermanencia.pa.yaml`. Copie **tudo**: Ctrl+A e depois Ctrl+C.
   - Comece **sempre** por este arquivo, da pasta principal, mesmo que o seu Power
     Apps use ponto e vírgula. O código de tela costuma ser lido com vírgula em
     qualquer idioma.
2. Na Exibição de árvore, clique com o botão direito em **Screen1** e escolha **Colar
   código** (*Paste code*).
   - Se o menu não tiver essa opção, clique uma vez em **Screen1** e pressione
     **Ctrl+V**.
3. Deve surgir uma tela nova, **scrPermanencia**, com o menu azul à esquerda e o
   painel da Permanência.
4. Apague a **Screen1**: botão direito > **Excluir**. A scrPermanencia passa a ser a
   tela inicial.

**Se a colagem der erro:**
- Mensagem sobre **vírgula, separador ou sintaxe**: repita com
  `pt-BR/4-GestaoPermanencia.pa.yaml`.
- Mensagem sobre **versão de controle** (por exemplo `Label@2.5.1` ou
  `GroupContainer@1.3.0`): tire um print e me envie. Ajusto o gerador para a versão
  do seu Studio.

## Etapa 11 · Verificar erros (5 min)

1. Clique no ícone do **Verificador de aplicativo** (estetoscópio), no canto
   superior direito.
2. **Erros (vermelho): devem ser zero.** Se sobrar algum, tire um print da mensagem,
   com o nome do controle, e me envie.
3. **Avisos de delegação** (sublinhado azul ou amarelo, em `CountRows`, `Filter` com
   `in`…) são **esperados**. O piloto trabalha com até 2.000 linhas por consulta, bem
   acima do número de pacientes com 15 dias ou mais.
4. Salve: **Ctrl+S**. Na primeira vez, confirme o nome **NIR – Command Center**.

## Etapa 12 · Testar (20 min)

Pressione **F5** (ou o botão **▶** no alto à direita) para rodar o app dentro do
Studio. Para sair, pressione **Esc**.

Siga a tabela na ordem. As datas dependem do dia em que o script rodou; os números
abaixo valem para os primeiros dias.

| # | O que fazer | O que deve acontecer |
|---|---|---|
| 1 | Só abrir | O painel mostra **Pacientes com ≥ 15 dias: 7** (15–29 d: 4 · 30–59 d: 2 · ≥ 60 d: 1) e **Sem previsão de alta: 5**. A lista tem 7 pacientes, do mais antigo (TESTE Paciente G, 65 dias) ao mais novo |
| 2 | No filtro de setor, escolher **UI 6º andar – Posto 1** | Só o TESTE Paciente A. Volte para **Todos os setores** |
| 3 | Clicar na linha do **TESTE Paciente A** | Abaixo aparece **Plano de TESTE Paciente A · 16 dias de internação**, com a mensagem de que a especialidade não está marcada |
| 4 | Na linha do paciente A, clicar em **Serv. Social** | O botão fica azul, com "✓ Serv. Social". No plano abre a aba **Serviço Social**, com "Novo tópico", "Prazo" e "Envolvidos" (Serviço Social já marcado) |
| 5 | Escrever o tópico **Aguarda vaga em ILPI**, marcar também **NIR** em Envolvidos, escolher um prazo e clicar em **Incluir** | O cartão aparece em **Planejado**, com "Envolvidos: Serviço Social, NIR · prazo dd/mm". Na lista, o botão passa a "✓ Serv. Social (1)". No painel, **Tópicos em aberto: 1** |
| 6 | Escrever outro tópico, **desmarcar** todos os envolvidos e clicar em **Incluir** | Aviso "Marque ao menos um envolvido." e nada é gravado |
| 7 | No cartão, clicar em **Iniciar ▶** e depois em **Concluir ▶** | O cartão passa para **Em andamento** e depois para **Concluído**. O **◀** volta uma coluna |
| 8 | Em **Previsão de alta**, escolher uma data e clicar em **Salvar plano** | Aviso "Plano do paciente salvo.". Na lista aparece "Alta prevista dd/mm". No painel, **Sem previsão de alta: 4**. Ao lado do botão aparece "Revisado em … por <seu nome>" |
| 9 | Clicar em **Atualizar** (no alto) | Tudo continua igual: os dados foram gravados nas listas |
| 10 | No SharePoint, abrir as listas | `PermanenciaAcompanhamento`: 1 item `TESTE-0001` com PendServicoSocial = Sim. `PermanenciaTopicos`: o tópico, com Envolvidos `SERVICO_SOCIAL;NIR`. `PrevisoesAlta`: 1 item. `Internacoes`, TESTE-0001: PrevisaoAlta preenchida e PrevisaoAltaOrigem = `EQUIPE` |

**Teste de perfil (opcional):**
1. Publique o app (etapa 13).
2. Na lista `PerfisUsuarios`, troque o seu Perfil para `VISUALIZACAO`.
3. Abra o app publicado. Os botões ficam só para consulta e não aparecem "Incluir"
   nem "Salvar plano".
4. Volte o seu Perfil para `NIR`.

## Etapa 13 · Salvar e publicar (2 min)

1. **Ctrl+S** para salvar.
2. Clique no ícone **Publicar** (seta para cima, no alto à direita) e depois em
   **Publicar esta versão**.
3. Para abrir o app fora do editor: make.powerapps.com > **Aplicativos** > clique no
   nome do app. Guarde o link: em **…** > **Detalhes**, copie o **Link da Web**.

## Etapa 14 · Liberar para a equipe da Permanência (15 min)

Cada pessoa precisa de **três coisas**:
1. acesso às listas (SharePoint);
2. cadastro no app (`PerfisUsuarios`);
3. o app compartilhado (Power Apps).

**1. Acesso às listas (SharePoint).** Escolha uma das opções:
- **Rápida, para um piloto com poucas pessoas de confiança:**
  1. No site, clique em **⚙ > Permissões do site > Compartilhar somente o site**.
  2. Adicione as pessoas como **Membros**.
  - Membros podem editar todas as listas, inclusive `PerfisUsuarios`.
- **Recomendada, para uso real:**
  1. Crie o grupo **NIR – Permanência**.
  2. Dê **Colaborar** em `Internacoes`, `PrevisoesAlta`, `PermanenciaAcompanhamento`
     e `PermanenciaTopicos`.
  3. Dê **Ler** em `Setores` e `PerfisUsuarios`.
  - Passo a passo em [05-perfis-lgpd.md](05-perfis-lgpd.md).

**2. Cadastro no app.** Na lista `PerfisUsuarios`, clique em **+ Adicionar novo
item** para cada pessoa:

| Coluna | O que preencher |
|---|---|
| Title | Nome da pessoa |
| Email | E-mail institucional **todo em minúsculas** |
| Perfil | `PERMANENCIA` (edita), `NIR` (edita) ou `VISUALIZACAO` (só consulta) |
| Especialidade | Opcional: a aba que abre primeiro para essa pessoa. Use `MEDICO`, `ENFERMAGEM`, `SERVICO_SOCIAL`, `FISIOTERAPIA`, `NUTRICAO` ou `NIR` |
| Ativo | Sim |

Quem não estiver na lista abre o app **só para consulta**.

**3. Compartilhar o app.**
1. Em make.powerapps.com > **Aplicativos**, clique em **…** no app e depois em
   **Compartilhar**.
2. Adicione as pessoas (ou um grupo do Microsoft 365).
3. Deixe **Coproprietário desmarcado**: elas só usam o app, não o editam.
4. Envie o **Link da Web** da etapa 13.
   - Também dá para fixar no Teams: **…** no app > **Adicionar ao Teams**.

## Etapa 15 · Começar com pacientes reais

**1. Apague os dados de teste.** Em cada uma das 4 listas abaixo:
1. Clique no cabeçalho da coluna **Title** (ou NrAtendimento) > **Filtrar por**.
2. Marque os valores que começam com `TESTE-`.
3. Selecione todos os itens e clique em **Excluir**.

As listas:
- `Internacoes`
- `PermanenciaAcompanhamento`
- `PrevisoesAlta`
- `PermanenciaTopicos` (aqui, filtre pela coluna **NrAtendimento**)

**2. Lance os pacientes.** A forma definitiva é a guia **Rotina de Atualização**:
- O NIR cola o Ctrl+E do Tasy de cada setor.
- O app atualiza a lista `Internacoes` sozinho: entradas, transferências e saídas.
- É o próximo passo natural depois do piloto (etapa 16).

**Enquanto a Rotina não estiver montada**, dá para lançar os pacientes à mão:
1. Abra `modelo-carga-internacoes.csv` no Excel.
   - As colunas estão na mesma ordem do modo de exibição **Carga manual**.
2. Preencha uma linha por paciente internado e apague as duas linhas de exemplo:
   - **Title:** nº de atendimento do Tasy. Não pode repetir.
   - **SetorCodigo:** o código do setor (`UTI`, `UI6_P1`, `UI7_P3`…). Os códigos
     estão na lista `Setores`, coluna Codigo.
   - **DataInternacao:** no formato `dd/mm/aaaa hh:mm`.
   - **Status:** `INTERNADO`.
3. Na lista `Internacoes`, abra o modo de exibição **Carga manual**: menu de
   exibições, no alto à direita.
4. Clique em **Editar na exibição de grade**.
5. No Excel, selecione as linhas preenchidas, sem o cabeçalho, e copie (Ctrl+C).
6. Na grade, clique na **primeira célula da linha vazia** do fim da lista e cole
   (Ctrl+V).
7. Clique em **Sair da exibição de grade**.
   - Se colar várias linhas de uma vez não funcionar no seu navegador, cole uma linha
     por vez.
8. Quando um paciente tiver alta, troque o **Status** dele para `ALTA_CONFIRMADA`.
   Ele sai do app.

## Etapa 16 · Depois do piloto: crescer para o app completo

Tudo acontece **no mesmo site e no mesmo app**. Nada do que foi registrado se perde.

1. **Listas:**
   - Rode o script completo [`sharepoint/provisionar-listas.js`](../sharepoint/provisionar-listas.js)
     no mesmo site (como na etapa 2).
   - Ele cria as 14 listas que faltam e não mexe nas 6 do piloto.
2. **Conectar:** no Studio, conecte as listas novas (como na etapa 6).
3. **Fórmulas:** troque o App.Formulas e o App.OnStart pelos completos, em
   `powerapps/` ou `powerapps/pt-BR/`.
4. **Telas:**
   - Apague a tela do piloto (scrPermanencia).
   - Cole as 12 telas do app completo, na ordem do
     [02-guia-montagem-app.md](02-guia-montagem-app.md), passo 7.
   - A tela completa da Permanência é a mesma, mas com o menu de todas as guias.
5. Siga o [02-guia-montagem-app.md](02-guia-montagem-app.md) a partir do passo 8.

---

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Quase tudo fica vermelho depois de colar as fórmulas | Sintaxe errada (vírgula × ponto e vírgula) | Apague tudo e cole o arquivo da outra pasta (etapa 7) |
| "Name isn't valid" / "O nome não é válido" citando uma lista | A lista não foi conectada ou tem outro nome | Etapa 6. O nome tem de ser exatamente o da tabela |
| "Name isn't valid" citando `Title` | A coluna ainda se chama "Título" no SharePoint | Rode o script de novo (etapa 2) ou renomeie a coluna para `Title`. Depois, no painel **Dados**, clique em **…** na lista > **Atualizar** |
| A lista de pacientes vem vazia | Nenhum paciente com 15 dias ou mais, ou Status diferente de `INTERNADO` | Confira `DataInternacao` e `Status` em `Internacoes` e clique em **Atualizar** |
| Algum campo aparece vazio (dias, leito, setor) com dado na lista | Seleção explícita de colunas do Power Apps | **Configurações > Atualizações**: desligue **Seleção explícita de colunas** (*Explicit column selection*), salve e reabra o app |
| Os botões não respondem e não aparece "Incluir" | O seu perfil é só de consulta | Confira o seu e-mail (minúsculas), o Perfil e Ativo = Sim em `PerfisUsuarios`. Feche e abra o app |
| Erro de permissão ao salvar | A pessoa não tem acesso de edição à lista | Etapa 14, item 1 |
| Datas um dia antes ou depois | Fuso do site errado | Etapa 1, item 3 |
| Não aparece **Colar código** | Versão do Studio | Clique na Screen1 e use Ctrl+V. Se não funcionar, me envie um print do menu de botão direito |
| O app fica lento ao abrir | Primeiro carregamento, ou rede do hospital | Normal nos primeiros segundos. Se passar de 10 s, me avise |

Ao me pedir ajuda, mande um **print da mensagem de erro**, com o nome do controle ou
da propriedade, **sem dados de pacientes** na imagem.

---

## Para quem mantém o código

Os arquivos de `piloto-permanencia/` são **gerados** a partir das mesmas fontes do app
completo:
- a tela: `ferramentas/pa/tela-permanencia.mjs`;
- as fórmulas: `powerapps/App.Formulas.fx`;
- as listas: `sharepoint/provisionar-listas.js`.

Para gerar de novo:

```bash
node nir/ferramentas/gerar-piloto-permanencia.mjs
```

O teste `node nir/ferramentas/testar-importacao.mjs` confere que:
- o piloto está em dia com as fontes;
- usa exatamente as 6 listas do script;
- não cita outras telas;
- só grava em colunas que existem nas listas.
