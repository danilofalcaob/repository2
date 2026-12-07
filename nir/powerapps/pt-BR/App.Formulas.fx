// >>> VERSÃO pt-BR (ponto e vírgula entre argumentos, ;; entre comandos).
// >>> Gerada automaticamente a partir de ../App.Formulas.fx — não edite aqui.
// =====================================================================
// NIR · Command Center — App.Formulas (fórmulas nomeadas globais)
// ---------------------------------------------------------------------
// Onde colar: no Power Apps Studio, selecione "App" na árvore de telas,
// escolha a propriedade "Formulas" no menu de propriedades e cole tudo.
//
// SINTAXE: este arquivo usa vírgula entre argumentos e ponto e vírgula
// no fim de cada fórmula (Power Apps em inglês). Se no seu Power Apps as
// fórmulas aparecem com ponto e vírgula entre argumentos — por exemplo
// If(a; b; c) — use o arquivo ../pt-BR/App.Formulas.fx.
// =====================================================================

// ---------------- Parâmetros da operação (ajuste aqui) ----------------
gNomeHospital = "Hospital Rubens Furlan Júnior";;
gUrlSite = "https://SEUTENANT.sharepoint.com/sites/NIR";;   // endereço do site do NIR
gHoraInicioDia = 7;;          // o "dia do NIR" vai das 07:00 às 06:59
gToleranciaRotinaMin = 60;;   // depois do horário previsto + tolerância, a rotina fica "atrasada"
gSlaAlerta = 0,7;;            // a partir de 70% do SLA o cronômetro fica amarelo
gSlaPadraoMin = 120;;         // usado quando o setor de destino não tem SLA cadastrado
gDiasPermanencia = 15;;       // corte da Gestão da Permanência
gPerfilPadrao = "SOLICITANTE";; // perfil de quem não está na lista PerfisUsuarios
gJanelaReferencia = "MANHA";; // janela usada nas tendências diárias de ocupação
gHorizontePassagemH = 24;;    // Passagem de Plantão: mostra o que acontece nas próximas N horas  [pendência K5]
gDiasRecepcao = 7;;           // Previsão de Recepção: quantos dias à frente aparecem  [pendência I6]
gPrazoAvaliacaoRadioH = 48;;  // Radiointervenção: prazo para a Gerência Médica decidir (horas)  [pendência M4]
gNirValidaRadio = false;;     // true = a equipe do NIR também pode aceitar/recusar pedidos  [pendência M5]
gHebeAlertaDias = 30;;        // Rede Hebe: inserido no CROSS há mais de N dias sem agendamento fica em alerta  [pendência N1]

// ---------------- Identidade visual ----------------
corPrimaria = ColorValue("#0B4F8A");;
corPrimariaEscura = ColorValue("#083A66");;
corPrimariaClara = ColorValue("#E7F0FA");;
corFundo = ColorValue("#F2F4F7");;
corCard = ColorValue("#FFFFFF");;
corBorda = ColorValue("#D8DEE6");;
corTexto = ColorValue("#1A2330");;
corTextoSuave = ColorValue("#5A6573");;
corVerde = ColorValue("#1E8E3E");;
corAmarelo = ColorValue("#B7791F");;
corVermelho = ColorValue("#C62828");;
corCinza = ColorValue("#8A94A1");;
// as mesmas cores em texto, para os gráficos SVG e os cartões HTML
hexPrimaria = "#0B4F8A";;
hexVerde = "#1E8E3E";;
hexAmarelo = "#B7791F";;
hexVermelho = "#C62828";;
hexCinza = "#8A94A1";;
hexTexto = "#1A2330";;
hexTextoSuave = "#5A6573";;
hexBorda = "#D8DEE6";;
hexTrilho = "#E9EDF2";;

// ---------------- Usuário e perfil ----------------
gUsuarioEmail = Lower(User().Email);;
gUsuarioNome = User().FullName;;
gPerfilRegistro = LookUp(PerfisUsuarios; Email = gUsuarioEmail);;
gPerfil = If(
    !IsBlank(gPerfilRegistro) && gPerfilRegistro.Ativo;
    gPerfilRegistro.Perfil;
    gPerfilPadrao
);;
gSetorDoUsuario = If(IsBlank(gPerfilRegistro); ""; gPerfilRegistro.SetorCodigo);;
gEhNIR = gPerfil = "NIR";;
gPodeSolicitar = gPerfil = "NIR" || gPerfil = "SOLICITANTE";;
gPodePermanencia = gPerfil = "NIR" || gPerfil = "PERMANENCIA";;
gPodeValidarRadio = gPerfil = "GERENCIA_MEDICA" || (gNirValidaRadio && gPerfil = "NIR");;
gPodeEditarRadio = gPerfil = "GERENCIA_MEDICA" || gPerfil = "NIR";;
gPodeEditarHebe = gPerfil = "NIR";;
gEspecialidadeUsuario = If(IsBlank(gPerfilRegistro); ""; gPerfilRegistro.Especialidade);;

// ---------------- Menu (o que cada perfil vê) ----------------
// Disponivel = false → aparece como "em breve" (útil para guias futuras do Command Center)
tblMenu = Table(
    {Codigo: "PRINCIPAL"; Rotulo: "Principal"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "ROTINA"; Rotulo: "Rotina de Atualização"; Disponivel: true; Perfis: "NIR"};
    {Codigo: "VAGAS"; Rotulo: "Gestão de Vagas"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;SOLICITANTE;GERENCIA_MEDICA"};
    {Codigo: "METAS"; Rotulo: "Metas"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "PREVISOES"; Rotulo: "Previsões de Alta"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;PERMANENCIA;GERENCIA_MEDICA"};
    {Codigo: "PERMANENCIA"; Rotulo: "Gestão da Permanência"; Disponivel: true; Perfis: "NIR;PERMANENCIA;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "AMBULANCIAS"; Rotulo: "Ambulâncias"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "CATETERISMOS"; Rotulo: "Cateterismos"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "PASSAGEM"; Rotulo: "Passagem de Plantão"; Disponivel: true; Perfis: "NIR"};
    {Codigo: "RECEPCAO"; Rotulo: "Previsão de Recepção"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"};
    {Codigo: "RADIO"; Rotulo: "Radiointervenção"; Disponivel: true; Perfis: "NIR;GERENCIA_MEDICA;VISUALIZACAO"};
    {Codigo: "REDEHEBE"; Rotulo: "Rede Hebe (oncologia)"; Disponivel: true; Perfis: "NIR;VISUALIZACAO;GERENCIA_MEDICA"}
);;
tblMenuUsuario = Filter(tblMenu; (";" & gPerfil & ";") in (";" & Perfis & ";"));;

// ---------------- Rotinas de atualização (4 janelas) ----------------
// IniOffset/FimOffset = horas contadas a partir do início do dia do NIR (07:00).
// Manhã 07–13h · Tarde 13–20h · Noite 20–03h · Madrugada 03–07h
tblJanelas = Table(
    {Codigo: "MANHA"; Rotulo: "Manhã"; HoraPrevista: 9; IniOffset: 0; FimOffset: 6; Ordem: 1};
    {Codigo: "TARDE"; Rotulo: "Tarde"; HoraPrevista: 17; IniOffset: 6; FimOffset: 13; Ordem: 2};
    {Codigo: "NOITE"; Rotulo: "Noite"; HoraPrevista: 23; IniOffset: 13; FimOffset: 20; Ordem: 3};
    {Codigo: "MADRUGADA"; Rotulo: "Madrugada"; HoraPrevista: 5; IniOffset: 20; FimOffset: 24; Ordem: 4}
);;

// ---------------- Tipos de arquivo da Rotina de Atualização ----------------
// Processa = true → o conteúdo colado é lido e gravado; false → o arquivo é só arquivado (anexo)
tblTiposGuia = Table(
    {Codigo: "CENSO"; Value: "Censo do setor (Ctrl+E do Tasy)"; Processa: true; ExigeSetor: true};
    {Codigo: "PREVISAO_ALTA"; Value: "Previsões de Alta (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "PERMANENCIA"; Value: "Gestão da Permanência (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "AMBULANCIAS"; Value: "Ambulâncias (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "CATETERISMOS"; Value: "Cateterismos: agenda (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "RECEPCAO"; Value: "Previsão de Recepção: CROSS (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "RADIO"; Value: "Radiointervenção: planilha do Forms (arquivar)"; Processa: false; ExigeSetor: false};
    {Codigo: "OUTRO"; Value: "Outro documento (arquivar)"; Processa: false; ExigeSetor: false}
);;

// ---------------- Gestão de Vagas ----------------
tblCondicoes = Table(
    {Codigo: "APTO"; Value: "Apto ao transporte"; Hex: "#1E8E3E"};
    {Codigo: "EM_DEFINICAO"; Value: "Em definição"; Hex: "#B7791F"};
    {Codigo: "INAPTO"; Value: "Inapto ao transporte"; Hex: "#C62828"}
);;
tblStatusVaga = Table(
    {Codigo: "SOLICITADA"; Value: "Solicitada"};
    {Codigo: "EM_ANALISE"; Value: "Em análise"};
    {Codigo: "LEITO_CEDIDO"; Value: "Leito cedido"};
    {Codigo: "CONCLUIDA"; Value: "Transferência concluída"};
    {Codigo: "CANCELADA"; Value: "Cancelada"}
);;
tblMotivosCancelamento = Table(
    {Value: "Alta do paciente"};
    {Value: "Óbito"};
    {Value: "Mudança de conduta"};
    {Value: "Transferência externa"};
    {Value: "Solicitação duplicada"};
    {Value: "Outro"}
);;
tblStatusInternacao = Table(
    {Codigo: "INTERNADO"; Value: "Internado"};
    {Codigo: "SAIDA_VERIFICAR"; Value: "Saída a verificar"};
    {Codigo: "ALTA_PRESUMIDA"; Value: "Alta presumida"};
    {Codigo: "ALTA_CONFIRMADA"; Value: "Alta confirmada"};
    {Codigo: "OBITO"; Value: "Óbito"};
    {Codigo: "TRANSFERIDO_EXTERNO"; Value: "Transferência externa"}
);;

// ---------------- Cabeçalhos do Ctrl+E do Tasy ----------------
// Sinônimos aceitos para cada campo, em minúsculas e sem espaços nas pontas.
// Se o Tasy usar outro nome de coluna, basta acrescentar uma linha aqui.
tblMapaColunas = Table(
    {Campo: "NrAtendimento"; Sinonimo: "atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "nr atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "nr. atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "nº atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "n° atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "número do atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "numero do atendimento"};
    {Campo: "NrAtendimento"; Sinonimo: "atend."};
    {Campo: "NrAtendimento"; Sinonimo: "nr_atendimento"};
    {Campo: "Paciente"; Sinonimo: "paciente"};
    {Campo: "Paciente"; Sinonimo: "nome do paciente"};
    {Campo: "Paciente"; Sinonimo: "nome paciente"};
    {Campo: "Paciente"; Sinonimo: "nome"};
    {Campo: "Prontuario"; Sinonimo: "prontuário"};
    {Campo: "Prontuario"; Sinonimo: "prontuario"};
    {Campo: "Prontuario"; Sinonimo: "pront."};
    {Campo: "Prontuario"; Sinonimo: "nr. prontuário"};
    {Campo: "Prontuario"; Sinonimo: "cód. pessoa"};
    {Campo: "Leito"; Sinonimo: "leito"};
    {Campo: "Leito"; Sinonimo: "unidade"};
    {Campo: "Leito"; Sinonimo: "unidade/leito"};
    {Campo: "Leito"; Sinonimo: "quarto/leito"};
    {Campo: "DataInternacao"; Sinonimo: "data internação"};
    {Campo: "DataInternacao"; Sinonimo: "data internacao"};
    {Campo: "DataInternacao"; Sinonimo: "data de internação"};
    {Campo: "DataInternacao"; Sinonimo: "dt. internação"};
    {Campo: "DataInternacao"; Sinonimo: "dt internação"};
    {Campo: "DataInternacao"; Sinonimo: "data entrada"};
    {Campo: "DataInternacao"; Sinonimo: "dt. entrada"};
    {Campo: "DataInternacao"; Sinonimo: "dt entrada"};
    {Campo: "DataInternacao"; Sinonimo: "entrada"};
    {Campo: "DataInternacao"; Sinonimo: "data de entrada"};
    {Campo: "Medico"; Sinonimo: "médico"};
    {Campo: "Medico"; Sinonimo: "medico"};
    {Campo: "Medico"; Sinonimo: "médico responsável"};
    {Campo: "Medico"; Sinonimo: "medico responsavel"};
    {Campo: "Medico"; Sinonimo: "médico assistente"};
    {Campo: "Especialidade"; Sinonimo: "especialidade"};
    {Campo: "Especialidade"; Sinonimo: "clínica"};
    {Campo: "Especialidade"; Sinonimo: "clinica"};
    {Campo: "Convenio"; Sinonimo: "convênio"};
    {Campo: "Convenio"; Sinonimo: "convenio"};
    {Campo: "Diagnostico"; Sinonimo: "diagnóstico"};
    {Campo: "Diagnostico"; Sinonimo: "diagnostico"};
    {Campo: "Diagnostico"; Sinonimo: "cid"};
    {Campo: "Diagnostico"; Sinonimo: "hipótese diagnóstica"};
    {Campo: "Idade"; Sinonimo: "idade"};
    {Campo: "Sexo"; Sinonimo: "sexo"};
    {Campo: "SetorTasy"; Sinonimo: "setor"};
    {Campo: "SetorTasy"; Sinonimo: "setor atendimento"};
    {Campo: "SetorTasy"; Sinonimo: "setor de atendimento"};
    {Campo: "PrevisaoAlta"; Sinonimo: "previsão de alta"};
    {Campo: "PrevisaoAlta"; Sinonimo: "previsao de alta"};
    {Campo: "PrevisaoAlta"; Sinonimo: "previsão alta"};
    {Campo: "PrevisaoAlta"; Sinonimo: "dt. prev. alta"};
    {Campo: "PrevisaoAlta"; Sinonimo: "data prevista alta"}
);;
tblCamposImportacao = Table(
    {Campo: "NrAtendimento"; Value: "Atendimento"; Obrigatorio: true};
    {Campo: "Paciente"; Value: "Paciente"; Obrigatorio: true};
    {Campo: "Leito"; Value: "Leito"; Obrigatorio: true};
    {Campo: "DataInternacao"; Value: "Data de internação"; Obrigatorio: true};
    {Campo: "Prontuario"; Value: "Prontuário"; Obrigatorio: false};
    {Campo: "Medico"; Value: "Médico"; Obrigatorio: false};
    {Campo: "Especialidade"; Value: "Especialidade"; Obrigatorio: false};
    {Campo: "Convenio"; Value: "Convênio"; Obrigatorio: false};
    {Campo: "Diagnostico"; Value: "Diagnóstico"; Obrigatorio: false};
    {Campo: "Idade"; Value: "Idade"; Obrigatorio: false};
    {Campo: "Sexo"; Value: "Sexo"; Obrigatorio: false};
    {Campo: "SetorTasy"; Value: "Setor"; Obrigatorio: false};
    {Campo: "PrevisaoAlta"; Value: "Previsão de alta"; Obrigatorio: false}
);;
tblClassesPrevia = Table(
    {Codigo: "NOVO"; Value: "Novo no censo"; Hex: "#0B4F8A"};
    {Codigo: "TRANSFERENCIA"; Value: "Transferido para cá"; Hex: "#6B3FA0"};
    {Codigo: "TROCA_LEITO"; Value: "Trocou de leito"; Hex: "#B7791F"};
    {Codigo: "RETORNO"; Value: "Retorno (estava como saída)"; Hex: "#1E8E3E"};
    {Codigo: "SEM_MUDANCA"; Value: "Sem mudança"; Hex: "#8A94A1"}
);;

// =====================================================================
// Guias das fases seguintes
// Os valores marcados com [pendência ...] foram assumidos e podem mudar
// sem mexer nas telas: basta editar a tabela correspondente aqui.
// =====================================================================

// ---------------- Gestão da Permanência ----------------
tblEspecialidades = Table(
    {Codigo: "MEDICO"; Value: "Médico"; Ordem: 1};
    {Codigo: "ENFERMAGEM"; Value: "Enfermagem"; Ordem: 2};
    {Codigo: "SERVICO_SOCIAL"; Value: "Serviço Social"; Ordem: 3};
    {Codigo: "FISIOTERAPIA"; Value: "Fisioterapia"; Ordem: 4};
    {Codigo: "NUTRICAO"; Value: "Nutrição"; Ordem: 5};
    {Codigo: "NIR"; Value: "NIR"; Ordem: 6}
);;
tblStatusTopico = Table(
    {Codigo: "PLANEJADO"; Value: "Planejado"; Ordem: 1; Hex: "#5A6573"};
    {Codigo: "EM_ANDAMENTO"; Value: "Em andamento"; Ordem: 2; Hex: "#B7791F"};
    {Codigo: "CONCLUIDO"; Value: "Concluído"; Ordem: 3; Hex: "#1E8E3E"}
);;

// ---------------- Ambulâncias ----------------
tblTiposTransporte = Table(  // [pendência F2]
    {Codigo: "USA"; Value: "Ambulância USA (avançada)"};
    {Codigo: "USB"; Value: "Ambulância USB (básica)"};
    {Codigo: "REMOCAO"; Value: "Remoção simples"};
    {Codigo: "OUTRO"; Value: "Outro"}
);;
tblMotivosTransporte = Table(
    {Codigo: "EXAME_EXTERNO"; Value: "Exame externo"; Retorna: true};
    {Codigo: "PROCEDIMENTO"; Value: "Procedimento/cirurgia externa"; Retorna: true};
    {Codigo: "CONSULTA"; Value: "Consulta/avaliação externa"; Retorna: true};
    {Codigo: "TRANSFERENCIA"; Value: "Transferência definitiva"; Retorna: false};
    {Codigo: "ALTA"; Value: "Alta com transporte"; Retorna: false};
    {Codigo: "OUTRO"; Value: "Outro"; Retorna: false}
);;
tblStatusTransporte = Table(  // ordem = sequência do transporte  [pendência F3]
    {Codigo: "AGENDADO"; Value: "Agendado"; Ordem: 1; Ativo: true};
    {Codigo: "SOLICITADA"; Value: "Ambulância solicitada"; Ordem: 2; Ativo: true};
    {Codigo: "CONFIRMADA"; Value: "Ambulância confirmada"; Ordem: 3; Ativo: true};
    {Codigo: "NO_LOCAL"; Value: "Ambulância no hospital"; Ordem: 4; Ativo: true};
    {Codigo: "SAIU"; Value: "Paciente saiu"; Ordem: 5; Ativo: true};
    {Codigo: "RETORNOU"; Value: "Retornou ao hospital"; Ordem: 6; Ativo: false};
    {Codigo: "CONCLUIDO"; Value: "Concluído (não retorna)"; Ordem: 7; Ativo: false};
    {Codigo: "CANCELADO"; Value: "Cancelado"; Ordem: 8; Ativo: false}
);;
tblChecklist = Table(  // [pendência F4]
    {Campo: "ChkAutorizacao"; Value: "Autorização/guia"};
    {Campo: "ChkRelatorio"; Value: "Relatório médico"};
    {Campo: "ChkExames"; Value: "Exames e imagens"};
    {Campo: "ChkContatoDestino"; Value: "Contato com o destino"};
    {Campo: "ChkAgendaConfirmada"; Value: "Agenda/vaga confirmada"};
    {Campo: "ChkAcompanhante"; Value: "Acompanhante"};
    {Campo: "ChkEquipamentos"; Value: "Equipamentos/O2"};
    {Campo: "ChkDocumentos"; Value: "Documentos do paciente"};
    {Campo: "ChkFamilia"; Value: "Família avisada"}
);;

// ---------------- Cateterismos ----------------
tblTiposCate = Table(
    {Codigo: "EXTERNO_ELETIVO"; Value: "Externo Eletivo"; Hex: "#0B4F8A"; Internado: false};
    {Codigo: "EXTERNO_URGENCIA_RELATIVA"; Value: "Externo Urgência Relativa"; Hex: "#B7791F"; Internado: false};
    {Codigo: "INTERNADO_ELETIVO"; Value: "Internado Eletivo"; Hex: "#0F7C80"; Internado: true};
    {Codigo: "INTERNADO_URGENCIA"; Value: "Internado Urgência"; Hex: "#A23E48"; Internado: true}
);;
tblStatusCate = Table(  // [pendência J4]
    {Codigo: "AGENDADO"; Value: "Agendado"};
    {Codigo: "REALIZADO"; Value: "Realizado"};
    {Codigo: "REMARCADO"; Value: "Remarcado"};
    {Codigo: "SUSPENSO"; Value: "Suspenso"};
    {Codigo: "CANCELADO"; Value: "Cancelado"}
);;
tblDestinosPosCate = Table(  // [pendência J8]
    {Value: "Alta"}; {Value: "Retorna ao setor de origem"}; {Value: "UCO/UTI"};
    {Value: "Enfermaria"}; {Value: "Cirurgia cardíaca"}; {Value: "Transferência"}
);;
// cabeçalhos aceitos na planilha da agenda de cateterismos  [pendência J1]
tblMapaCate = Table(
    {Campo: "Data"; Sinonimo: "data"}; {Campo: "Data"; Sinonimo: "data do exame"}; {Campo: "Data"; Sinonimo: "data exame"}; {Campo: "Data"; Sinonimo: "dt. exame"};
    {Campo: "Hora"; Sinonimo: "hora"}; {Campo: "Hora"; Sinonimo: "horário"}; {Campo: "Hora"; Sinonimo: "horario"};
    {Campo: "Paciente"; Sinonimo: "paciente"}; {Campo: "Paciente"; Sinonimo: "nome"}; {Campo: "Paciente"; Sinonimo: "nome do paciente"};
    {Campo: "Tipo"; Sinonimo: "tipo"}; {Campo: "Tipo"; Sinonimo: "classificação"}; {Campo: "Tipo"; Sinonimo: "classificacao"}; {Campo: "Tipo"; Sinonimo: "tipo de paciente"};
    {Campo: "Atendimento"; Sinonimo: "atendimento"}; {Campo: "Atendimento"; Sinonimo: "nr atendimento"}; {Campo: "Atendimento"; Sinonimo: "nº atendimento"};
    {Campo: "Prontuario"; Sinonimo: "prontuário"}; {Campo: "Prontuario"; Sinonimo: "prontuario"};
    {Campo: "Idade"; Sinonimo: "idade"};
    {Campo: "Procedimento"; Sinonimo: "procedimento"}; {Campo: "Procedimento"; Sinonimo: "exame"};
    {Campo: "Medico"; Sinonimo: "médico"}; {Campo: "Medico"; Sinonimo: "medico"}; {Campo: "Medico"; Sinonimo: "médico solicitante"}; {Campo: "Medico"; Sinonimo: "solicitante"};
    {Campo: "Convenio"; Sinonimo: "convênio"}; {Campo: "Convenio"; Sinonimo: "convenio"};
    {Campo: "Procedencia"; Sinonimo: "procedência"}; {Campo: "Procedencia"; Sinonimo: "procedencia"}; {Campo: "Procedencia"; Sinonimo: "origem"}; {Campo: "Procedencia"; Sinonimo: "serviço de origem"};
    {Campo: "Observacao"; Sinonimo: "observação"}; {Campo: "Observacao"; Sinonimo: "observacao"}; {Campo: "Observacao"; Sinonimo: "obs"}; {Campo: "Observacao"; Sinonimo: "obs."}
);;

// ---------------- Previsão de Recepção ----------------
tblSecoesRecepcao = Table(  // [pendência I1]
    {Codigo: "AMBULATORIAL"; Value: "Ambulatoriais"};
    {Codigo: "ELETIVA"; Value: "Eletivas"}
);;
tblStatusRecepcao = Table(
    {Codigo: "PREVISTO"; Value: "Previsto"; Ativo: true};
    {Codigo: "CHEGOU"; Value: "Chegou"; Ativo: true};
    {Codigo: "INTERNADO"; Value: "Internado"; Ativo: false};
    {Codigo: "RETORNOU_ORIGEM"; Value: "Avaliado e retornou à origem"; Ativo: false};
    {Codigo: "NAO_COMPARECEU"; Value: "Não compareceu"; Ativo: false};
    {Codigo: "CANCELADO"; Value: "Cancelado"; Ativo: false}
);;

// ---------------- Passagem de Plantão ----------------
tblTurnos = Table(  // [pendência K1]
    {Codigo: "DIURNO"; Value: "Diurno (07h–19h)"; Inicio: 7};
    {Codigo: "NOTURNO"; Value: "Noturno (19h–07h)"; Inicio: 19}
);;

// ---------------- Metas ----------------
// cabeçalhos aceitos no modelo de planilha de metas (Rotina de Atualização, seção b)
tblMapaMetas = Table(
    {Campo: "Indicador"; Sinonimo: "indicador"}; {Campo: "Indicador"; Sinonimo: "código"}; {Campo: "Indicador"; Sinonimo: "codigo"};
    {Campo: "Competencia"; Sinonimo: "competência"}; {Campo: "Competencia"; Sinonimo: "competencia"}; {Campo: "Competencia"; Sinonimo: "mês"}; {Campo: "Competencia"; Sinonimo: "mes"}; {Campo: "Competencia"; Sinonimo: "mês/ano"};
    {Campo: "Meta"; Sinonimo: "meta"};
    {Campo: "Realizado"; Sinonimo: "realizado"}; {Campo: "Realizado"; Sinonimo: "resultado"}; {Campo: "Realizado"; Sinonimo: "valor"}
);;

// ---------------- Radiointervenção ----------------
tblStatusRadio = Table(
    {Codigo: "SOLICITADA"; Value: "Aguardando avaliação"; Ativo: true};
    {Codigo: "PENDENTE_INFO"; Value: "Pendente de informação do solicitante"; Ativo: true};
    {Codigo: "ACEITA"; Value: "Aceita e agendada"; Ativo: true};
    {Codigo: "RECUSADA"; Value: "Recusada"; Ativo: false};
    {Codigo: "REALIZADA"; Value: "Realizada"; Ativo: false};
    {Codigo: "CANCELADA"; Value: "Cancelada"; Ativo: false}
);;
tblPrioridadesRadio = Table(  // [pendência M3]
    {Codigo: "URGENTE"; Value: "Urgente"; Hex: "#C62828"};
    {Codigo: "ELETIVA"; Value: "Eletiva"; Hex: "#0B4F8A"}
);;
tblProcedimentosRadio = Table(  // exemplos para o formulário do app  [pendência M2]
    {Value: "Biópsia percutânea guiada"}; {Value: "Drenagem percutânea"}; {Value: "Nefrostomia"};
    {Value: "Gastrostomia percutânea"}; {Value: "Embolização"}; {Value: "Acesso venoso central / PICC"};
    {Value: "Paracentese/toracocentese guiada"}; {Value: "Outro"}
);;
// cabeçalhos aceitos na planilha do Forms (colunas automáticas do Forms + perguntas)  [pendência M1]
tblMapaRadio = Table(
    {Campo: "FormsId"; Sinonimo: "id"};
    {Campo: "SolicitadoEm"; Sinonimo: "hora de conclusão"}; {Campo: "SolicitadoEm"; Sinonimo: "hora de conclusao"}; {Campo: "SolicitadoEm"; Sinonimo: "completion time"};
    {Campo: "SolicitadoEm"; Sinonimo: "data da solicitação"}; {Campo: "SolicitadoEm"; Sinonimo: "data da solicitacao"};
    {Campo: "Email"; Sinonimo: "email"}; {Campo: "Email"; Sinonimo: "e-mail"};
    {Campo: "Medico"; Sinonimo: "nome"}; {Campo: "Medico"; Sinonimo: "name"}; {Campo: "Medico"; Sinonimo: "médico solicitante"}; {Campo: "Medico"; Sinonimo: "medico solicitante"}; {Campo: "Medico"; Sinonimo: "nome do médico"}; {Campo: "Medico"; Sinonimo: "solicitante"};
    {Campo: "CRM"; Sinonimo: "crm"}; {Campo: "CRM"; Sinonimo: "crm do solicitante"};
    {Campo: "Paciente"; Sinonimo: "paciente"}; {Campo: "Paciente"; Sinonimo: "nome do paciente"}; {Campo: "Paciente"; Sinonimo: "nome completo do paciente"};
    {Campo: "Atendimento"; Sinonimo: "atendimento"}; {Campo: "Atendimento"; Sinonimo: "nº atendimento"}; {Campo: "Atendimento"; Sinonimo: "nr atendimento"}; {Campo: "Atendimento"; Sinonimo: "número do atendimento"}; {Campo: "Atendimento"; Sinonimo: "numero do atendimento"};
    {Campo: "Prontuario"; Sinonimo: "prontuário"}; {Campo: "Prontuario"; Sinonimo: "prontuario"};
    {Campo: "Idade"; Sinonimo: "idade"};
    {Campo: "Localizacao"; Sinonimo: "setor"}; {Campo: "Localizacao"; Sinonimo: "setor/leito"}; {Campo: "Localizacao"; Sinonimo: "leito"}; {Campo: "Localizacao"; Sinonimo: "localização"}; {Campo: "Localizacao"; Sinonimo: "localizacao"};
    {Campo: "Procedimento"; Sinonimo: "procedimento"}; {Campo: "Procedimento"; Sinonimo: "procedimento solicitado"}; {Campo: "Procedimento"; Sinonimo: "tipo de procedimento"};
    {Campo: "Indicacao"; Sinonimo: "indicação"}; {Campo: "Indicacao"; Sinonimo: "indicacao"}; {Campo: "Indicacao"; Sinonimo: "indicação clínica"}; {Campo: "Indicacao"; Sinonimo: "indicacao clinica"}; {Campo: "Indicacao"; Sinonimo: "justificativa"};
    {Campo: "Prioridade"; Sinonimo: "prioridade"}; {Campo: "Prioridade"; Sinonimo: "urgência"}; {Campo: "Prioridade"; Sinonimo: "urgencia"}; {Campo: "Prioridade"; Sinonimo: "caráter"};
    {Campo: "InfoClinicas"; Sinonimo: "informações clínicas"}; {Campo: "InfoClinicas"; Sinonimo: "informacoes clinicas"}; {Campo: "InfoClinicas"; Sinonimo: "observações"}; {Campo: "InfoClinicas"; Sinonimo: "observacoes"}
);;

// ---------------- Rede Hebe (oncologia ambulatorial via CROSS) ----------------
// As tabelas do protocolo (especialidades, CID, regras especiais) estão no bloco gerado logo abaixo.
tblStatusHebe = Table(
    {Codigo: "EM_PREPARO"; Value: "Em preparo (avaliação e documentos)"; Ativo: true; Hex: "#B7791F"};
    {Codigo: "INSERIDO"; Value: "Inserido no CROSS · aguardando vaga"; Ativo: true; Hex: "#0B4F8A"};
    {Codigo: "DEVOLVIDO"; Value: "Devolvido pela regulação"; Ativo: true; Hex: "#C62828"};
    {Codigo: "AGENDADO"; Value: "Consulta agendada"; Ativo: true; Hex: "#0F7C80"};
    {Codigo: "ATENDIDO"; Value: "Atendido na consulta"; Ativo: false; Hex: "#1E8E3E"};
    {Codigo: "NAO_INSERIDO"; Value: "Não inserido (fora do protocolo)"; Ativo: false; Hex: "#8A94A1"};
    {Codigo: "CANCELADO"; Value: "Cancelado"; Ativo: false; Hex: "#8A94A1"}
);;
tblHebeResultados = Table(  // resultado da avaliação pelo protocolo (mesmos rótulos de prototipo/logica.js)
    {Codigo: "ELEGIVEL"; Value: "Apto para inserir no CROSS"; Hex: "#1E8E3E"; Fundo: "#E8F5EC"};
    {Codigo: "PENDENTE"; Value: "Pendências antes de inserir"; Hex: "#B7791F"; Fundo: "#FBF3E4"};
    {Codigo: "SECUNDARIO"; Value: "Encaminhar ao serviço secundário"; Hex: "#C62828"; Fundo: "#FBEAEA"};
    {Codigo: "INVESTIGAR"; Value: "Completar a investigação (biópsia)"; Hex: "#C62828"; Fundo: "#FBEAEA"};
    {Codigo: "NAO_ONCOLOGICO"; Value: "Não se aplica (CID não oncológico)"; Hex: "#5A6573"; Fundo: "#F2F4F7"}
);;
tblHebeConfirmacao = Table(
    {Codigo: "AP"; Value: "Anatomopatológico"};
    {Codigo: "IMAGEM_LAB"; Value: "Imagem / laboratório"};
    {Codigo: "SEM"; Value: "Sem confirmação"}
);;
tblHebeOrigens = Table(  // de onde vem o paciente  [pendência N2]
    {Codigo: "INTERNADO"; Value: "Internado"};
    {Codigo: "PRONTO_SOCORRO"; Value: "Pronto-socorro"};
    {Codigo: "AMBULATORIO"; Value: "Ambulatório do hospital"};
    {Codigo: "OUTRO"; Value: "Outro"}
);;

// >>> REDE HEBE (gerado por ferramentas/gerar-rede-hebe.mjs: não edite à mão)
// Fonte: Protocolo de Encaminhamento - Regulação de Oncologia SES - Portal CROSS (2017). Dúvidas do protocolo: regulacao.hebecamargo@cross.org.br
// CID como número: letra (A=1…Z=26) × 1000 + 2 dígitos × 10 + 4º dígito. Ex.: C50.9 = 3509; C50 = 3500 a 3509.
tblHebeEspecialidades = Table(
    {Codigo: "onco_clinica"; Value: "Oncologia Clínica"; Grupo: "Clínica"; TemRegra: false; Pagina: 0; ExameBase: ""; Requisito: ""; Cids: "Todos os CID oncológicos"; Nota: ""; Ordem: 1};
    {Codigo: "onco_pediatria"; Value: "Oncologia - Pediatria"; Grupo: "Clínica"; TemRegra: true; Pagina: 0; ExameBase: ""; Requisito: ""; Cids: "Todos os CID oncológicos"; Nota: "Regras especiais da pediatria (p. 13) não constam do resumo: confira no protocolo original."; Ordem: 2};
    {Codigo: "onco_hematologia"; Value: "Oncologia - Hematologia"; Grupo: "Clínica"; TemRegra: true; Pagina: 14; ExameBase: ""; Requisito: ""; Cids: "C81, C82, C83, C84, C85, C88, C90, C91, C92, C93, C94, C95, C96, D45, D46, D47"; Nota: ""; Ordem: 3};
    {Codigo: "cir_dermato_plastica"; Value: "Oncologia Cirúrgica - Dermatologia/Plástica"; Grupo: "Cirúrgica"; TemRegra: false; Pagina: 0; ExameBase: ""; Requisito: ""; Cids: "C43.1, C43.2, C43.3, C43.4, C43.5, C43.6, C43.7, C43.8, C43.9, C44.1, C44.2, C44.3, C44.4, C44.5, C44.6, C44.7, C44.8, C44.9, C46, C49, C79.2, D03.1, D03.2, D03.3, D03.4, D03.5, D03.6, D03.7, D03.8, D03.9, D04.1, D04.2, D04.3, D04.4, D04.5, D04.6, D04.7, D04.8, D04.9, D48.1, D48.5"; Nota: ""; Ordem: 4};
    {Codigo: "cir_oftalmologia"; Value: "Oncologia Cirúrgica - Oftalmologia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 15; ExameBase: ""; Requisito: ""; Cids: "C69, C43.1, C44.1, D03.1, D04.1, D09.2"; Nota: ""; Ordem: 5};
    {Codigo: "cir_ginecologia"; Value: "Oncologia Cirúrgica - Ginecologia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 16; ExameBase: ""; Requisito: ""; Cids: "C51, C52, C53, C54, C55, C56, C57, C58, C79.6, D06, D07.0, D07.1, D07.2, D07.3, D39"; Nota: ""; Ordem: 6};
    {Codigo: "cir_mastologia"; Value: "Oncologia Cirúrgica - Mastologia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 17; ExameBase: ""; Requisito: ""; Cids: "C50, D05, D48.6"; Nota: ""; Ordem: 7};
    {Codigo: "cir_cabeca_pescoco"; Value: "Oncologia Cirúrgica - Cabeça e Pescoço"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 18; ExameBase: ""; Requisito: ""; Cids: "C00-C14, C30, C31, C32, C41.1, C43.0, C43.1, C43.2, C43.3, C43.4, C44.0, C44.1, C44.2, C44.3, C44.4, C49.0, C73, C75.0, C76.0, C77.0, D00.0, D02.0, D03.0, D03.2, D03.3, D03.4, D04.0, D04.2, D04.3, D04.4, D09.3, D37.0, D38.0, D44.0, D44.2"; Nota: ""; Ordem: 8};
    {Codigo: "cir_torax"; Value: "Oncologia Cirúrgica - Tórax"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 19; ExameBase: "Laudo de tomografia computadorizada de tórax"; Requisito: "Exclusão de tuberculose pulmonar (PBAAR negativo)"; Cids: "C33, C34, C37, C38, C39, C41.3, C45.0, C45.2, C76.1, C77.1, C78.0, C78.1, C78.2, C78.3, D02.1, D02.2, D02.3, D02.9, D38.1-D38.6"; Nota: ""; Ordem: 9};
    {Codigo: "cir_aparelho_digestivo"; Value: "Oncologia Cirúrgica - Aparelho Digestivo"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 20; ExameBase: ""; Requisito: ""; Cids: "C15, C16, C17, C18, C19, C20, C21, C22, C23, C24, C25, C26, C45.1, C48, C49.4, C76.2, C77.2, C78.4, C78.5, C78.6, C78.7, C78.8, D00.1, D00.2, D01, D37.1-D37.9, D48.3, D48.4"; Nota: ""; Ordem: 10};
    {Codigo: "cir_neurocirurgia"; Value: "Oncologia Cirúrgica - Neurocirurgia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 21; ExameBase: ""; Requisito: ""; Cids: "C47, C70, C71, C72, C75.1, C75.2, C75.3, C79.3, C79.4, D42, D43, D44.3, D44.4, D44.5, D48.2"; Nota: ""; Ordem: 11};
    {Codigo: "cir_urologia"; Value: "Oncologia Cirúrgica - Urologia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 22; ExameBase: ""; Requisito: ""; Cids: "C60, C61, C62, C63, C64, C65, C66, C67, C68, C74, C79.0, C79.1, C79.7, D07.4, D07.5, D07.6, D09.0, D09.1, D40, D41, D44.1"; Nota: ""; Ordem: 12};
    {Codigo: "cir_ortopedia"; Value: "Oncologia Cirúrgica - Ortopedia"; Grupo: "Cirúrgica"; TemRegra: true; Pagina: 23; ExameBase: ""; Requisito: ""; Cids: "C40, C41.0, C41.2, C41.3, C41.4, C41.8, C41.9, C79.5, D48.0"; Nota: ""; Ordem: 13};
    {Codigo: "onco_radioterapia"; Value: "Oncologia - Radioterapia"; Grupo: "Terapia"; TemRegra: false; Pagina: 0; ExameBase: ""; Requisito: ""; Cids: "Todos os CID oncológicos"; Nota: ""; Ordem: 14};
    {Codigo: "onco_iodoterapia"; Value: "Oncologia - Iodoterapia"; Grupo: "Terapia"; TemRegra: false; Pagina: 0; ExameBase: ""; Requisito: ""; Cids: "C73, D44.0"; Nota: ""; Ordem: 15}
);;
tblHebeOnco = Table(  // CID oncológicos: grupo C inteiro + D00–D09 + D37–D48
    {Ini: 3000; Fim: 3979}; {Ini: 4000; Fim: 4099}; {Ini: 4370; Fim: 4489}
);;
tblHebeCid = Table(  // faixas de CID aceitas pela agenda de cada especialidade no CROSS
    {Esp: "onco_clinica"; Ini: 3000; Fim: 3979}; {Esp: "onco_clinica"; Ini: 4000; Fim: 4099}; {Esp: "onco_clinica"; Ini: 4370; Fim: 4489}; {Esp: "onco_pediatria"; Ini: 3000; Fim: 3979};
    {Esp: "onco_pediatria"; Ini: 4000; Fim: 4099}; {Esp: "onco_pediatria"; Ini: 4370; Fim: 4489}; {Esp: "onco_hematologia"; Ini: 3810; Fim: 3859}; {Esp: "onco_hematologia"; Ini: 3880; Fim: 3889};
    {Esp: "onco_hematologia"; Ini: 3900; Fim: 3969}; {Esp: "onco_hematologia"; Ini: 4450; Fim: 4479}; {Esp: "cir_dermato_plastica"; Ini: 3431; Fim: 3439}; {Esp: "cir_dermato_plastica"; Ini: 3441; Fim: 3449};
    {Esp: "cir_dermato_plastica"; Ini: 3460; Fim: 3469}; {Esp: "cir_dermato_plastica"; Ini: 3490; Fim: 3499}; {Esp: "cir_dermato_plastica"; Ini: 3792; Fim: 3792}; {Esp: "cir_dermato_plastica"; Ini: 4031; Fim: 4039};
    {Esp: "cir_dermato_plastica"; Ini: 4041; Fim: 4049}; {Esp: "cir_dermato_plastica"; Ini: 4481; Fim: 4481}; {Esp: "cir_dermato_plastica"; Ini: 4485; Fim: 4485}; {Esp: "cir_oftalmologia"; Ini: 3431; Fim: 3431};
    {Esp: "cir_oftalmologia"; Ini: 3441; Fim: 3441}; {Esp: "cir_oftalmologia"; Ini: 3690; Fim: 3699}; {Esp: "cir_oftalmologia"; Ini: 4031; Fim: 4031}; {Esp: "cir_oftalmologia"; Ini: 4041; Fim: 4041};
    {Esp: "cir_oftalmologia"; Ini: 4092; Fim: 4092}; {Esp: "cir_ginecologia"; Ini: 3510; Fim: 3589}; {Esp: "cir_ginecologia"; Ini: 3796; Fim: 3796}; {Esp: "cir_ginecologia"; Ini: 4060; Fim: 4073};
    {Esp: "cir_ginecologia"; Ini: 4390; Fim: 4399}; {Esp: "cir_mastologia"; Ini: 3500; Fim: 3509}; {Esp: "cir_mastologia"; Ini: 4050; Fim: 4059}; {Esp: "cir_mastologia"; Ini: 4486; Fim: 4486};
    {Esp: "cir_cabeca_pescoco"; Ini: 3000; Fim: 3149}; {Esp: "cir_cabeca_pescoco"; Ini: 3300; Fim: 3329}; {Esp: "cir_cabeca_pescoco"; Ini: 3411; Fim: 3411}; {Esp: "cir_cabeca_pescoco"; Ini: 3430; Fim: 3434};
    {Esp: "cir_cabeca_pescoco"; Ini: 3440; Fim: 3444}; {Esp: "cir_cabeca_pescoco"; Ini: 3490; Fim: 3490}; {Esp: "cir_cabeca_pescoco"; Ini: 3730; Fim: 3739}; {Esp: "cir_cabeca_pescoco"; Ini: 3750; Fim: 3750};
    {Esp: "cir_cabeca_pescoco"; Ini: 3760; Fim: 3760}; {Esp: "cir_cabeca_pescoco"; Ini: 3770; Fim: 3770}; {Esp: "cir_cabeca_pescoco"; Ini: 4000; Fim: 4000}; {Esp: "cir_cabeca_pescoco"; Ini: 4020; Fim: 4020};
    {Esp: "cir_cabeca_pescoco"; Ini: 4030; Fim: 4030}; {Esp: "cir_cabeca_pescoco"; Ini: 4032; Fim: 4034}; {Esp: "cir_cabeca_pescoco"; Ini: 4040; Fim: 4040}; {Esp: "cir_cabeca_pescoco"; Ini: 4042; Fim: 4044};
    {Esp: "cir_cabeca_pescoco"; Ini: 4093; Fim: 4093}; {Esp: "cir_cabeca_pescoco"; Ini: 4370; Fim: 4370}; {Esp: "cir_cabeca_pescoco"; Ini: 4380; Fim: 4380}; {Esp: "cir_cabeca_pescoco"; Ini: 4440; Fim: 4440};
    {Esp: "cir_cabeca_pescoco"; Ini: 4442; Fim: 4442}; {Esp: "cir_torax"; Ini: 3330; Fim: 3349}; {Esp: "cir_torax"; Ini: 3370; Fim: 3399}; {Esp: "cir_torax"; Ini: 3413; Fim: 3413};
    {Esp: "cir_torax"; Ini: 3450; Fim: 3450}; {Esp: "cir_torax"; Ini: 3452; Fim: 3452}; {Esp: "cir_torax"; Ini: 3761; Fim: 3761}; {Esp: "cir_torax"; Ini: 3771; Fim: 3771};
    {Esp: "cir_torax"; Ini: 3780; Fim: 3783}; {Esp: "cir_torax"; Ini: 4021; Fim: 4023}; {Esp: "cir_torax"; Ini: 4029; Fim: 4029}; {Esp: "cir_torax"; Ini: 4381; Fim: 4386};
    {Esp: "cir_aparelho_digestivo"; Ini: 3150; Fim: 3269}; {Esp: "cir_aparelho_digestivo"; Ini: 3451; Fim: 3451}; {Esp: "cir_aparelho_digestivo"; Ini: 3480; Fim: 3489}; {Esp: "cir_aparelho_digestivo"; Ini: 3494; Fim: 3494};
    {Esp: "cir_aparelho_digestivo"; Ini: 3762; Fim: 3762}; {Esp: "cir_aparelho_digestivo"; Ini: 3772; Fim: 3772}; {Esp: "cir_aparelho_digestivo"; Ini: 3784; Fim: 3788}; {Esp: "cir_aparelho_digestivo"; Ini: 4001; Fim: 4002};
    {Esp: "cir_aparelho_digestivo"; Ini: 4010; Fim: 4019}; {Esp: "cir_aparelho_digestivo"; Ini: 4371; Fim: 4379}; {Esp: "cir_aparelho_digestivo"; Ini: 4483; Fim: 4484}; {Esp: "cir_neurocirurgia"; Ini: 3470; Fim: 3479};
    {Esp: "cir_neurocirurgia"; Ini: 3700; Fim: 3729}; {Esp: "cir_neurocirurgia"; Ini: 3751; Fim: 3753}; {Esp: "cir_neurocirurgia"; Ini: 3793; Fim: 3794}; {Esp: "cir_neurocirurgia"; Ini: 4420; Fim: 4439};
    {Esp: "cir_neurocirurgia"; Ini: 4443; Fim: 4445}; {Esp: "cir_neurocirurgia"; Ini: 4482; Fim: 4482}; {Esp: "cir_urologia"; Ini: 3600; Fim: 3689}; {Esp: "cir_urologia"; Ini: 3740; Fim: 3749};
    {Esp: "cir_urologia"; Ini: 3790; Fim: 3791}; {Esp: "cir_urologia"; Ini: 3797; Fim: 3797}; {Esp: "cir_urologia"; Ini: 4074; Fim: 4076}; {Esp: "cir_urologia"; Ini: 4090; Fim: 4091};
    {Esp: "cir_urologia"; Ini: 4400; Fim: 4419}; {Esp: "cir_urologia"; Ini: 4441; Fim: 4441}; {Esp: "cir_ortopedia"; Ini: 3400; Fim: 3410}; {Esp: "cir_ortopedia"; Ini: 3412; Fim: 3414};
    {Esp: "cir_ortopedia"; Ini: 3418; Fim: 3419}; {Esp: "cir_ortopedia"; Ini: 3795; Fim: 3795}; {Esp: "cir_ortopedia"; Ini: 4480; Fim: 4480}; {Esp: "onco_radioterapia"; Ini: 3000; Fim: 3979};
    {Esp: "onco_radioterapia"; Ini: 4000; Fim: 4099}; {Esp: "onco_radioterapia"; Ini: 4370; Fim: 4489}; {Esp: "onco_iodoterapia"; Ini: 3730; Fim: 3739}; {Esp: "onco_iodoterapia"; Ini: 4440; Fim: 4440}
);;
tblHebeCriterios = Table(  // regras especiais: imagem/laboratório no lugar do anatomopatológico
    {Codigo: "onco_pediatria-1"; Esp: "onco_pediatria"; Ordem: 1; Value: "Regra especial (protocolo original): Critério da regra especial conferido no protocolo original (p. 13)"; Condicao: "Regra especial (protocolo original)"; Criterio: "Critério da regra especial conferido no protocolo original (p. 13)"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "onco_hematologia-1"; Esp: "onco_hematologia"; Ordem: 1; Value: "Linfoma não Hodgkin: Imunofenotipagem de aspirado de medula óssea ou sangue periférico compatível com linfoma"; Condicao: "Linfoma não Hodgkin"; Criterio: "Imunofenotipagem de aspirado de medula óssea ou sangue periférico compatível com linfoma"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "onco_hematologia-2"; Esp: "onco_hematologia"; Ordem: 2; Value: "Mieloma múltiplo: Anemia no hemograma + pico monoclonal na eletroforese de proteínas; OU mielograma com aumento de plasmócitos; OU lesões líticas sugestivas de mieloma múltiplo por método de imagem"; Condicao: "Mieloma múltiplo"; Criterio: "Anemia no hemograma + pico monoclonal na eletroforese de proteínas; OU mielograma com aumento de plasmócitos; OU lesões líticas sugestivas de mieloma múltiplo por método de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "onco_hematologia-3"; Esp: "onco_hematologia"; Ordem: 3; Value: "Leucemias agudas: Imunofenotipagem e/ou morfológico de aspirado de medula óssea ou sangue periférico com mais de 20% de blastos"; Condicao: "Leucemias agudas"; Criterio: "Imunofenotipagem e/ou morfológico de aspirado de medula óssea ou sangue periférico com mais de 20% de blastos"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "onco_hematologia-4"; Esp: "onco_hematologia"; Ordem: 4; Value: "Leucemia linfoide crônica (LLC): Imunofenotipagem de aspirado de medula óssea ou sangue periférico compatível com LLC"; Condicao: "Leucemia linfoide crônica (LLC)"; Criterio: "Imunofenotipagem de aspirado de medula óssea ou sangue periférico compatível com LLC"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "onco_hematologia-5"; Esp: "onco_hematologia"; Ordem: 5; Value: "Leucemia mieloide crônica (LMC): Leucocitose acima de 50.000/mm³ no hemograma (descartar infecções); OU citogenética com gene BCR-ABL; OU cariótipo com cromossomo Filadélfia em sangue periférico ou aspirado de medula óssea"; Condicao: "Leucemia mieloide crônica (LMC)"; Criterio: "Leucocitose acima de 50.000/mm³ no hemograma (descartar infecções); OU citogenética com gene BCR-ABL; OU cariótipo com cromossomo Filadélfia em sangue periférico ou aspirado de medula óssea"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_oftalmologia-1"; Esp: "cir_oftalmologia"; Ordem: 1; Value: "Melanoma de coroide: Mapeamento de retina E USG compatíveis com neoplasia maligna"; Condicao: "Melanoma de coroide"; Criterio: "Mapeamento de retina E USG compatíveis com neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_ginecologia-1"; Esp: "cir_ginecologia"; Ordem: 1; Value: "Colo uterino: Biópsia com NIC II ou NIC III; colpocitologia oncótica sugestiva de invasão ou microinvasão"; Condicao: "Colo uterino"; Criterio: "Biópsia com NIC II ou NIC III; colpocitologia oncótica sugestiva de invasão ou microinvasão"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_ginecologia-2"; Esp: "cir_ginecologia"; Ordem: 2; Value: "Ovário: Massa ovariana sólida ou mista sugestiva de neoplasia maligna por métodos de imagem"; Condicao: "Ovário"; Criterio: "Massa ovariana sólida ou mista sugestiva de neoplasia maligna por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-1"; Esp: "cir_mastologia"; Ordem: 1; Value: "Mama: Mamografia BI-RADS 5"; Condicao: "Mama"; Criterio: "Mamografia BI-RADS 5"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-2"; Esp: "cir_mastologia"; Ordem: 2; Value: "Mama: Mamografia BI-RADS 4"; Condicao: "Mama"; Criterio: "Mamografia BI-RADS 4"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-3"; Esp: "cir_mastologia"; Ordem: 3; Value: "Mama: RNM BI-RADS 5"; Condicao: "Mama"; Criterio: "RNM BI-RADS 5"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-4"; Esp: "cir_mastologia"; Ordem: 4; Value: "Mama: USG BI-RADS 5"; Condicao: "Mama"; Criterio: "USG BI-RADS 5"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-5"; Esp: "cir_mastologia"; Ordem: 5; Value: "Mama: PAAF com citologia sugestiva de neoplasia maligna"; Condicao: "Mama"; Criterio: "PAAF com citologia sugestiva de neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_mastologia-6"; Esp: "cir_mastologia"; Ordem: 6; Value: "Não atende (serviço secundário): Nódulos palpáveis (sem os critérios acima)"; Condicao: "Não atende (serviço secundário)"; Criterio: "Nódulos palpáveis (sem os critérios acima)"; Resultado: "SECUNDARIO"; Orientacao: "Encaminhar para serviço secundário, não para a Rede Hebe."};
    {Codigo: "cir_cabeca_pescoco-1"; Esp: "cir_cabeca_pescoco"; Ordem: 1; Value: "Tireoide: PAAF com diagnóstico papilífero, folicular ou medular"; Condicao: "Tireoide"; Criterio: "PAAF com diagnóstico papilífero, folicular ou medular"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_torax-1"; Esp: "cir_torax"; Ordem: 1; Value: "Pulmão: Nódulo pulmonar solitário não calcificado maior que 1 cm sugestivo de neoplasia maligna"; Condicao: "Pulmão"; Criterio: "Nódulo pulmonar solitário não calcificado maior que 1 cm sugestivo de neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_torax-2"; Esp: "cir_torax"; Ordem: 2; Value: "Pulmão: Massa pulmonar solitária sugestiva de neoplasia maligna"; Condicao: "Pulmão"; Criterio: "Massa pulmonar solitária sugestiva de neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_torax-3"; Esp: "cir_torax"; Ordem: 3; Value: "Mediastino: Massa única em mediastino sugestiva de neoplasia maligna"; Condicao: "Mediastino"; Criterio: "Massa única em mediastino sugestiva de neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_torax-4"; Esp: "cir_torax"; Ordem: 4; Value: "Parede torácica: Massa única em parede torácica (costelas, esterno e partes moles), exceto lesões da mama, sugestiva de neoplasia maligna"; Condicao: "Parede torácica"; Criterio: "Massa única em parede torácica (costelas, esterno e partes moles), exceto lesões da mama, sugestiva de neoplasia maligna"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_aparelho_digestivo-1"; Esp: "cir_aparelho_digestivo"; Ordem: 1; Value: "Tumor de pâncreas: Massa pancreática sólida ou heterogênea sugestiva de neoplasia maligna por métodos de imagem"; Condicao: "Tumor de pâncreas"; Criterio: "Massa pancreática sólida ou heterogênea sugestiva de neoplasia maligna por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_aparelho_digestivo-2"; Esp: "cir_aparelho_digestivo"; Ordem: 2; Value: "Tumor hepático: Massa hepática sólida ou heterogênea sugestiva de neoplasia maligna por métodos de imagem"; Condicao: "Tumor hepático"; Criterio: "Massa hepática sólida ou heterogênea sugestiva de neoplasia maligna por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_neurocirurgia-1"; Esp: "cir_neurocirurgia"; Ordem: 1; Value: "Tumor primário de SNC: Massa sugestiva de neoplasia maligna por RNM de crânio"; Condicao: "Tumor primário de SNC"; Criterio: "Massa sugestiva de neoplasia maligna por RNM de crânio"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_urologia-1"; Esp: "cir_urologia"; Ordem: 1; Value: "Próstata: PSA maior que 100 ng/mL"; Condicao: "Próstata"; Criterio: "PSA maior que 100 ng/mL"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_urologia-2"; Esp: "cir_urologia"; Ordem: 2; Value: "Testículo: Massa testicular sólida confirmada por métodos de imagem; OU nódulo testicular associado a alfafetoproteína acima de 15 ng/mL ou beta-HCG acima de 2,6 mUI/mL"; Condicao: "Testículo"; Criterio: "Massa testicular sólida confirmada por métodos de imagem; OU nódulo testicular associado a alfafetoproteína acima de 15 ng/mL ou beta-HCG acima de 2,6 mUI/mL"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_urologia-3"; Esp: "cir_urologia"; Ordem: 3; Value: "Rim: Massa renal sólida ou heterogênea por métodos de imagem"; Condicao: "Rim"; Criterio: "Massa renal sólida ou heterogênea por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_urologia-4"; Esp: "cir_urologia"; Ordem: 4; Value: "Bexiga: Lesão sugestiva de neoplasia maligna por métodos de imagem"; Condicao: "Bexiga"; Criterio: "Lesão sugestiva de neoplasia maligna por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_urologia-5"; Esp: "cir_urologia"; Ordem: 5; Value: "Não atende (serviço secundário): Próstata com PSA entre 10 e 100 ng/mL"; Condicao: "Não atende (serviço secundário)"; Criterio: "Próstata com PSA entre 10 e 100 ng/mL"; Resultado: "SECUNDARIO"; Orientacao: "Encaminhar para serviço secundário para biópsia, não para a Rede Hebe."};
    {Codigo: "cir_ortopedia-1"; Esp: "cir_ortopedia"; Ordem: 1; Value: "Tumor ósseo ou de partes moles: Massa sugestiva de neoplasia maligna por métodos de imagem"; Condicao: "Tumor ósseo ou de partes moles"; Criterio: "Massa sugestiva de neoplasia maligna por métodos de imagem"; Resultado: "ELEGIVEL"; Orientacao: ""};
    {Codigo: "cir_ortopedia-2"; Esp: "cir_ortopedia"; Ordem: 2; Value: "Coluna: RNM compatível com tumor de coluna vertebral invadindo o canal raquimedular ou tumor primário intraespinal"; Condicao: "Coluna"; Criterio: "RNM compatível com tumor de coluna vertebral invadindo o canal raquimedular ou tumor primário intraespinal"; Resultado: "ELEGIVEL"; Orientacao: ""}
);;
tblHebeCidSemSub = Table(  // categorias da CID-10 sem subdivisão (o código de 3 caracteres já é completo)  [pendência N3]
    {Value: "C01"}; {Value: "C07"}; {Value: "C12"}; {Value: "C19"}; {Value: "C20"}; {Value: "C23"}; {Value: "C33"}; {Value: "C37"}; {Value: "C52"}; {Value: "C55"};
    {Value: "C56"}; {Value: "C58"}; {Value: "C61"}; {Value: "C64"}; {Value: "C65"}; {Value: "C66"}; {Value: "C73"}; {Value: "C97"}; {Value: "D45"}
);;
// <<< REDE HEBE
