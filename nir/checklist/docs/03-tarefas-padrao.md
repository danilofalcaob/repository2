# 03 · Tarefas padrão da rotina do NIR

O script de instalação cadastra as tarefas abaixo em `ChecklistTarefas`. O resumo
com a quantidade de cada plantão está no começo do [catálogo](#catálogo).

**Origem:** foram montadas a partir dos POPs e das guias do Command Center (rotina
de atualização às 09h, 17h, 23h e 05h; passagem de plantão; Gestão de Vagas;
Previsões de Alta; Permanência; Ambulâncias; Cateterismos; Previsão de Recepção e
Metas). **São um ponto de partida:** a coordenação revisa a lista abaixo e ajusta
pela tela **Tarefas da rotina**, sem mexer no código.

> **Como revisar:** marque na lista de pontos ❓ o que muda e ajuste direto no app
> (gestor do checklist), ou me envie a lista com as mudanças. O script nunca
> sobrescreve uma tarefa que já existe, então ajustes feitos no app ficam.

---

## Pontos a confirmar ❓

| # | Ponto | Padrão assumido |
|---|---|---|
| T1 | ❓ Quantas vezes por plantão o NIR verifica o **CROSS** | 2 por plantão: 08:30 e 14:30 (diurno), 20:30 e 01:00 (noturno) |
| T2 | ❓ Quantas **rondas de vagas** (Gestão de Vagas) por plantão | 2 por plantão: 11:00 e 16:00 (diurno), 22:00 e 03:00 (noturno) |
| T3 | ❓ Dias e horário do **round da Permanência** | Segunda e quinta às 11:30, com 2 h de tolerância |
| T4 | ❓ Horário da conferência das **ambulâncias do dia seguinte** | 15:00, com 90 min de tolerância (antes do aviso do fluxo F4, às 16:30) |
| T5 | ❓ **Atualizar leitos no CROSS**: tem horário fixo pela regra da regulação estadual? | Sem horário, uma vez por plantão, opcional |
| T6 | ❓ Dia limite para importar a **planilha de metas** | Até o dia 5 de cada mês, no plantão diurno |
| T7 | ❓ Quais **sistemas e canais** conferir no início do plantão | Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams |
| T8 | ❓ Tarefas **opcionais** | Cobrar previsões vencidas (14:00), altas de amanhã (16:30), lista de altas para o diurno (06:00) e leitos no CROSS. As demais são obrigatórias |
| T9 | ❓ Falta alguma função do NIR? | Ex.: contato com a regulação municipal, controle de OPME, censo de isolamento, visita a setores críticos, relatório para a diretoria |

---

## Catálogo

**Tolerância** é o tempo depois do horário até a tarefa ficar "Atrasada". A coluna
**Auto** indica a verificação automática da versão integrada ao Command Center.

<!-- >>> CATALOGO (gerado) -->

**35 tarefas**: 21 do plantão diurno, 13 do noturno e 1 sem horário fixo, que vale para os dois. **31 são obrigatórias.**

### Plantão diurno (07h–19h) · 21 tarefa(s)

| Horário | Tarefa | Categoria | Tolerância | Frequência | Obrigatória | Auto | Guia do Command Center | Código |
|---|---|---|---|---|---|---|---|---|
| 07:00 | Receber a passagem do plantão noturno | Início do plantão | 30 min | todo plantão | Sim | Passagem do plantão anterior recebida | Passagem de Plantão | `D_PASSAGEM_RECEBER` |
| 07:15 | Conferir sistemas e canais do NIR | Início do plantão | 30 min | todo plantão | Sim | — | — | `D_SISTEMAS` |
| 07:30 | Revisar as pendências deixadas pelo plantão anterior | Início do plantão | 30 min | todo plantão | Sim | — | — | `D_PENDENCIAS` |
| 08:00 | Conferir o mapa de leitos com os setores | Leitos e vagas | 60 min | todo plantão | Sim | — | Principal | `D_MAPA_LEITOS` |
| 08:30 | CROSS: verificar e responder as fichas pendentes (manhã) | Regulação externa (CROSS) | 60 min | todo plantão | Sim | — | Previsão de Recepção | `D_CROSS_1` |
| 09:00 | Rotina de atualização da manhã (09h) | Censo e rotina de atualização | 60 min | todo plantão | Sim | Rotina da manhã completa | Rotina de Atualização | `D_ROTINA_MANHA` |
| 09:30 | Confirmar as altas previstas para hoje | Altas | 60 min | todo plantão | Sim | — | Previsões de Alta | `D_ALTAS_HOJE` |
| 10:00 | Confirmar as saídas a verificar e as altas presumidas | Censo e rotina de atualização | 60 min | todo plantão | Sim | — | Rotina de Atualização | `D_SAIDAS` |
| 10:30 | Conferir as recepções CROSS previstas para hoje | Regulação externa (CROSS) | 60 min | todo plantão | Sim | — | Previsão de Recepção | `D_RECEPCAO` |
| 11:00 | Ronda de vagas: solicitações abertas e SLA (manhã) | Leitos e vagas | 60 min | todo plantão | Sim | — | Gestão de Vagas | `D_VAGAS_1` |
| 11:30 | Round da Gestão da Permanência (15 dias ou mais) | Permanência | 120 min | Seg e Qui | Sim | — | Gestão da Permanência | `D_ROUND_PERMANENCIA` |
| 13:00 | Agenda de cateterismos de amanhã | Cateterismos | 60 min | todo plantão | Sim | — | Cateterismos | `D_CATE_AMANHA` |
| 14:00 | Cobrar previsões de alta vencidas e pacientes sem previsão | Altas | 60 min | todo plantão | Não | — | Previsões de Alta | `D_PREV_VENCIDAS` |
| 14:30 | CROSS: verificar e responder as fichas pendentes (tarde) | Regulação externa (CROSS) | 60 min | todo plantão | Sim | — | Previsão de Recepção | `D_CROSS_2` |
| 15:00 | Ambulâncias de amanhã: confirmar e completar o checklist | Transportes | 90 min | todo plantão | Sim | — | Ambulâncias | `D_AMBULANCIAS` |
| 16:00 | Ronda de vagas: solicitações abertas e SLA (tarde) | Leitos e vagas | 60 min | todo plantão | Sim | — | Gestão de Vagas | `D_VAGAS_2` |
| 16:30 | Altas previstas para amanhã: avisar setores e Serviço Social | Altas | 60 min | todo plantão | Não | — | Previsões de Alta | `D_ALTAS_AMANHA` |
| 17:00 | Rotina de atualização da tarde (17h) | Censo e rotina de atualização | 60 min | todo plantão | Sim | Rotina da tarde completa | Rotina de Atualização | `D_ROTINA_TARDE` |
| 18:00 | Fechar a agenda de cateterismos do dia | Cateterismos | 30 min | todo plantão | Sim | — | Cateterismos | `D_CATE_DIA` |
| 18:30 | Registrar a passagem de plantão | Fim do plantão | 30 min | todo plantão | Sim | Passagem deste plantão registrada | Passagem de Plantão | `D_PASSAGEM_REGISTRAR` |
| durante o plantão | Importar a planilha de metas do mês | Gestão e metas | — | mensal, até o dia 5 | Sim | Metas do mês importadas | Rotina de Atualização | `D_METAS_MES` |

### Plantão noturno (19h–07h) · 13 tarefa(s)

| Horário | Tarefa | Categoria | Tolerância | Frequência | Obrigatória | Auto | Guia do Command Center | Código |
|---|---|---|---|---|---|---|---|---|
| 19:00 | Receber a passagem do plantão diurno | Início do plantão | 30 min | todo plantão | Sim | Passagem do plantão anterior recebida | Passagem de Plantão | `N_PASSAGEM_RECEBER` |
| 19:15 | Conferir sistemas e canais do NIR | Início do plantão | 30 min | todo plantão | Sim | — | — | `N_SISTEMAS` |
| 19:30 | Revisar as pendências deixadas pelo plantão anterior | Início do plantão | 30 min | todo plantão | Sim | — | — | `N_PENDENCIAS` |
| 20:30 | CROSS: verificar e responder as fichas pendentes (noite) | Regulação externa (CROSS) | 60 min | todo plantão | Sim | — | Previsão de Recepção | `N_CROSS_1` |
| 22:00 | Ronda de vagas: solicitações abertas e SLA (noite) | Leitos e vagas | 60 min | todo plantão | Sim | — | Gestão de Vagas | `N_VAGAS_1` |
| 23:00 | Rotina de atualização da noite (23h) | Censo e rotina de atualização | 60 min | todo plantão | Sim | Rotina da noite completa | Rotina de Atualização | `N_ROTINA_NOITE` |
| 23:45 | Confirmar as saídas a verificar e as altas presumidas | Censo e rotina de atualização | 60 min | todo plantão | Sim | — | Rotina de Atualização | `N_SAIDAS` |
| 01:00 | CROSS: verificar e responder as fichas pendentes (madrugada) | Regulação externa (CROSS) | 60 min | todo plantão | Sim | — | Previsão de Recepção | `N_CROSS_2` |
| 03:00 | Ronda de vagas da madrugada | Leitos e vagas | 60 min | todo plantão | Sim | — | Gestão de Vagas | `N_VAGAS_2` |
| 05:00 | Rotina de atualização da madrugada (05h) | Censo e rotina de atualização | 60 min | todo plantão | Sim | Rotina da madrugada completa | Rotina de Atualização | `N_ROTINA_MADRUGADA` |
| 06:00 | Preparar a lista de altas previstas para hoje | Altas | 30 min | todo plantão | Não | — | Previsões de Alta | `N_ALTAS_HOJE` |
| 06:15 | Transportes de hoje: conferir checklist e horários | Transportes | 30 min | todo plantão | Sim | — | Ambulâncias | `N_TRANSPORTES_HOJE` |
| 06:30 | Registrar a passagem de plantão | Fim do plantão | 30 min | todo plantão | Sim | Passagem deste plantão registrada | Passagem de Plantão | `N_PASSAGEM_REGISTRAR` |

### Os dois plantões (sem horário fixo) · 1 tarefa(s)

| Horário | Tarefa | Categoria | Tolerância | Frequência | Obrigatória | Auto | Guia do Command Center | Código |
|---|---|---|---|---|---|---|---|---|
| durante o plantão | Atualizar a disponibilidade de leitos no CROSS | Regulação externa (CROSS) | — | todo plantão | Não | — | — | `A_CROSS_LEITOS` |

<!-- <<< CATALOGO (gerado) -->

---

## Instruções de cada tarefa

As instruções aparecem em **Detalhes > Como fazer**, no app. As tarefas repetidas
(CROSS, vagas, rotinas, passagem) têm o mesmo texto nos dois plantões.

<!-- >>> INSTRUCOES (gerado) -->

| Tarefa | Como fazer |
|---|---|
| **Receber a passagem do plantão noturno**<br>**Receber a passagem do plantão diurno**<br>`D_PASSAGEM_RECEBER`, `N_PASSAGEM_RECEBER` | Ler a passagem registrada pelo plantão anterior, tirar as dúvidas na hora e clicar em Recebi o plantão (guia Passagem de Plantão). |
| **Conferir sistemas e canais do NIR**<br>`D_SISTEMAS`, `N_SISTEMAS` | Tasy, CROSS, e-mail do NIR, telefone/ramal e Teams funcionando. Se algum estiver fora do ar, anotar aqui e acionar a TI pelo canal de sempre. |
| **Revisar as pendências deixadas pelo plantão anterior**<br>`D_PENDENCIAS`, `N_PENDENCIAS` | Pendências do checklist anterior (aparecem no topo desta tela), solicitações de vaga em aberto e transferências em andamento. Assumir cada uma ou repassar ao responsável. |
| **Conferir o mapa de leitos com os setores**<br>`D_MAPA_LEITOS` | Leitos livres, bloqueados e em higienização em cada setor, com a hotelaria e as enfermeiras dos setores. Cobrar a liberação dos leitos de quem já teve alta. |
| **CROSS: verificar e responder as fichas pendentes**<br>`D_CROSS_1`, `D_CROSS_2`, `N_CROSS_1`, `N_CROSS_2` | Responder as solicitações em aberto no CROSS (aceite, recusa justificada ou pedido de informação). Registrar os casos aceitos na Previsão de Recepção. |
| **Rotina de atualização da manhã (09h)**<br>`D_ROTINA_MANHA` | Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar. São 14 setores, cerca de 1 minuto por setor. |
| **Confirmar as altas previstas para hoje**<br>`D_ALTAS_HOJE` | Guia Previsões de Alta, aba Hoje: confirmar com cada setor, cobrar a alta até as 12h e avisar a hotelaria para higienizar o leito logo após a saída. |
| **Confirmar as saídas a verificar e as altas presumidas**<br>`D_SAIDAS`, `N_SAIDAS` | Painel "Saídas a verificar e altas presumidas" da Rotina de Atualização: confirmar o desfecho de cada paciente (Alta confirmada, Óbito, Transf. externa ou Segue internado). |
| **Conferir as recepções CROSS previstas para hoje**<br>`D_RECEPCAO` | Guia Previsão de Recepção, abas Hoje e Atrasados: confirmar o horário de chegada com o serviço de origem e o leito previsto. |
| **Ronda de vagas: solicitações abertas e SLA**<br>`D_VAGAS_1`, `D_VAGAS_2`, `N_VAGAS_1` | Gestão de Vagas: nenhuma solicitação sem análise; cronômetros amarelos e vermelhos com plano definido; pacientes do PS e da Emergência aguardando leito. |
| **Round da Gestão da Permanência (15 dias ou mais)**<br>`D_ROUND_PERMANENCIA` | Revisar cada paciente com 15 dias ou mais: pendências por especialidade, tópicos do Kanban com prazo e previsão de alta. Nenhum paciente pode ficar sem previsão. |
| **Agenda de cateterismos de amanhã**<br>`D_CATE_AMANHA` | Guia Cateterismos, próximo dia: confirmar a agenda com a hemodinâmica e prever os leitos pós-exame (UCO/UTI ou enfermaria). Solicitar vaga quando precisar. |
| **Cobrar previsões de alta vencidas e pacientes sem previsão**<br>`D_PREV_VENCIDAS` | Guia Previsões de Alta, abas Vencidas e Sem previsão: pedir ao médico assistente ou ao setor a nova data. |
| **Ambulâncias de amanhã: confirmar e completar o checklist**<br>`D_AMBULANCIAS` | Guia Ambulâncias, aba 24 a 48 h: confirmar empresa e horário e completar os 9 itens do checklist de cada transporte. O fluxo F4 avisa às 16:30 o que ficou incompleto. |
| **Altas previstas para amanhã: avisar setores e Serviço Social**<br>`D_ALTAS_AMANHA` | Aba Amanhã: confirmar a alta D-1 com os setores e pedir o que falta (transporte, cuidador, receitas, relatório). |
| **Rotina de atualização da tarde**<br>**Rotina de atualização da noite**<br>**Rotina de atualização da madrugada**<br>`D_ROTINA_TARDE`, `N_ROTINA_NOITE`, `N_ROTINA_MADRUGADA` | Ctrl+E de cada setor no Tasy, colar na Rotina de Atualização, conferir a prévia e confirmar. |
| **Fechar a agenda de cateterismos do dia**<br>`D_CATE_DIA` | Registrar cada exame de hoje como realizado (com o destino após o exame), remarcado, suspenso ou cancelado. |
| **Registrar a passagem de plantão**<br>`D_PASSAGEM_REGISTRAR`, `N_PASSAGEM_REGISTRAR` | Guia Passagem de Plantão: Atualizar, revisar as 4 seções, escrever as observações e clicar em Registrar passagem. Depois, encerrar este checklist. |
| **Importar a planilha de metas do mês**<br>`D_METAS_MES` | Até o dia 5: Rotina de Atualização, seção b. Anexar a planilha, colar no modelo (Indicador, Competência, Meta, Realizado), pré-visualizar e gravar. |
| **Ronda de vagas da madrugada**<br>`N_VAGAS_2` | Gestão de Vagas: nenhuma solicitação sem análise e leitos liberados à noite já oferecidos ao PS e à Emergência. |
| **Preparar a lista de altas previstas para hoje**<br>`N_ALTAS_HOJE` | Previsões de Alta, aba Hoje: deixar a lista conferida para o plantão diurno cobrar as altas até as 12h. Anotar na passagem os leitos que devem liberar cedo. |
| **Transportes de hoje: conferir checklist e horários**<br>`N_TRANSPORTES_HOJE` | Guia Ambulâncias, Próximas 24 h: transportes da manhã com o checklist completo e a ambulância confirmada. |
| **Atualizar a disponibilidade de leitos no CROSS**<br>`A_CROSS_LEITOS` | Ao menos uma vez por plantão e sempre que houver mudança relevante, conforme a regra da regulação estadual. |
<!-- <<< INSTRUCOES (gerado) -->
