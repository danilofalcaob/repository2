# Listas do piloto (criação manual)

Use só se o script `1-criar-listas-piloto.js` não puder rodar (F12 bloqueado).
O passo a passo está em [../docs/08-piloto-gestao-permanencia.md](../docs/08-piloto-gestao-permanencia.md).

Para cada lista:
1. No site, **Novo > Lista > Lista em branco**, com o nome exatamente igual ao título abaixo.
2. Renomeie a coluna **Título** para **Title**: clique no cabeçalho **Título** >
   **Configurações da coluna > Editar** > nome `Title` > **Salvar**.
3. Crie cada coluna com **+ Adicionar coluna**, com o nome exato (sem acento e sem
   espaço) e o tipo indicado.
4. Índices: **Configurações da lista > Colunas indexadas > Criar novo índice**, uma
   vez para cada coluna marcada com ✔ em "Índice".
5. Valores únicos: na configuração da coluna, **Impor valores exclusivos = Sim**
   (a coluna precisa estar indexada antes).

> Gerado por `ferramentas/gerar-piloto-permanencia.mjs` a partir de
> `sharepoint/provisionar-listas.js`. Não edite à mão.

## `Setores`

Cadastro dos setores de internação, leitos operacionais e SLA de vaga.

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") |  |  |
| Codigo | Uma linha de texto | ✔ | ✔ |
| Sigla | Uma linha de texto |  |  |
| Grupo | Uma linha de texto | ✔ |  |
| Andar | Número |  |  |
| Posto | Uma linha de texto |  |  |
| NomeTasy | Uma linha de texto |  |  |
| LeitosOperacionais | Número |  |  |
| SLAMinutos | Número |  |  |
| ExigeNaRotina | Sim/Não · padrão Sim |  |  |
| RecebeSolicitacao | Sim/Não · padrão Sim |  |  |
| Ordem | Número |  |  |
| Ativo | Sim/Não · padrão Sim |  |  |

## `Internacoes`

Estado atual de cada internação (Title = nº de atendimento do Tasy).

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") | ✔ | ✔ |
| Prontuario | Uma linha de texto | ✔ |  |
| Paciente | Uma linha de texto |  |  |
| Idade | Uma linha de texto |  |  |
| Sexo | Uma linha de texto |  |  |
| SetorCodigo | Uma linha de texto | ✔ |  |
| Leito | Uma linha de texto |  |  |
| DataInternacao | Data e hora (ative "Incluir hora") |  |  |
| Medico | Uma linha de texto |  |  |
| Especialidade | Uma linha de texto |  |  |
| Convenio | Uma linha de texto |  |  |
| Diagnostico | Várias linhas de texto (texto sem formatação) |  |  |
| Status | Uma linha de texto | ✔ |  |
| PrimeiraVezVistoEm | Data e hora (ative "Incluir hora") |  |  |
| UltimaVezVistoEm | Data e hora (ative "Incluir hora") |  |  |
| UltimaJanelaChave | Uma linha de texto |  |  |
| SaidaDetectadaEm | Data e hora (ative "Incluir hora") | ✔ |  |
| SaidaConfirmadaEm | Data e hora (ative "Incluir hora") |  |  |
| PrevisaoAlta | Data (sem hora) |  |  |
| PrevisaoAltaOrigem | Uma linha de texto |  |  |
| PrevisaoAltaEm | Data e hora (ative "Incluir hora") |  |  |
| PrevisaoAltaPor | Uma linha de texto |  |  |
| Observacao | Várias linhas de texto (texto sem formatação) |  |  |

## `PerfisUsuarios`

Perfil de acesso de cada usuário no aplicativo (e-mail sempre em minúsculas).

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") |  |  |
| Email | Uma linha de texto | ✔ | ✔ |
| Perfil | Uma linha de texto |  |  |
| Especialidade | Uma linha de texto |  |  |
| SetorCodigo | Uma linha de texto |  |  |
| Ativo | Sim/Não · padrão Sim |  |  |

## `PrevisoesAlta`

Histórico de cada previsão de alta registrada (Title = nº de atendimento).

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") | ✔ |  |
| Paciente | Uma linha de texto |  |  |
| SetorCodigo | Uma linha de texto |  |  |
| DataPrevista | Data (sem hora) |  |  |
| DataAnterior | Data (sem hora) |  |  |
| Motivo | Uma linha de texto |  |  |
| RegistradoEm | Data e hora (ative "Incluir hora") | ✔ |  |
| RegistradoPorEmail | Uma linha de texto |  |  |
| RegistradoPorNome | Uma linha de texto |  |  |

## `PermanenciaAcompanhamento`

Gestão da Permanência: pendências por especialidade e plano de cada paciente com 15 dias ou mais (Title = nº de atendimento).

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") | ✔ | ✔ |
| Paciente | Uma linha de texto |  |  |
| SetorCodigo | Uma linha de texto |  |  |
| PendMedico | Sim/Não · padrão Não |  |  |
| PendEnfermagem | Sim/Não · padrão Não |  |  |
| PendServicoSocial | Sim/Não · padrão Não |  |  |
| PendFisioterapia | Sim/Não · padrão Não |  |  |
| PendNutricao | Sim/Não · padrão Não |  |  |
| PendNIR | Sim/Não · padrão Não |  |  |
| UltimaRevisaoEm | Data e hora (ative "Incluir hora") |  |  |
| UltimaRevisaoPor | Uma linha de texto |  |  |

## `PermanenciaTopicos`

Kanban da Gestão da Permanência: um tópico por pendência (Planejado, Em andamento, Concluído).

| Coluna | Tipo | Índice | Valores únicos |
|---|---|:-:|:-:|
| Title | (já existe: renomeie "Título" para "Title") |  |  |
| NrAtendimento | Uma linha de texto | ✔ |  |
| Paciente | Uma linha de texto |  |  |
| Especialidade | Uma linha de texto | ✔ |  |
| Status | Uma linha de texto | ✔ |  |
| Envolvidos | Uma linha de texto |  |  |
| Prazo | Data (sem hora) |  |  |
| Descricao | Várias linhas de texto (texto sem formatação) |  |  |
| CriadoEm | Data e hora (ative "Incluir hora") |  |  |
| CriadoPorNome | Uma linha de texto |  |  |
| IniciadoEm | Data e hora (ative "Incluir hora") |  |  |
| ConcluidoEm | Data e hora (ative "Incluir hora") | ✔ |  |
| AtualizadoPorNome | Uma linha de texto |  |  |

## Depois de criar as listas

- **Setores:** cadastre os setores (Title = nome, Codigo, Sigla, Ordem, Ativo = Sim).
  Os códigos usados pelo app são: PS_GERAL, PS_ONCO, EMERGENCIA, UTI, UI4_P1, UI4_SM,
  UI6_P1 a UI6_P4 e UI7_P1 a UI7_P4.
- **PerfisUsuarios:** cadastre-se com Title = seu nome, Email = seu e-mail **em
  minúsculas**, Perfil = `NIR`, Ativo = Sim.
- **Internacoes:** cadastre alguns pacientes de teste (Status = `INTERNADO` e data de
  internação de mais de 15 dias atrás).
