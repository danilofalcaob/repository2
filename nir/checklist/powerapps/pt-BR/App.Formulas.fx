// >>> VERSÃO pt-BR (ponto e vírgula entre argumentos, ;; entre comandos).
// >>> Gerada automaticamente a partir de ../App.Formulas.fx — não edite aqui.
// =====================================================================
// NIR · Checklist de Rotina — App.Formulas (fórmulas nomeadas globais)
// ---------------------------------------------------------------------
// Onde colar: no Power Apps Studio, selecione "App" na árvore de telas,
// escolha a propriedade "Formulas" no menu de propriedades e cole tudo.
//
// SINTAXE: este arquivo usa vírgula entre argumentos e ponto e vírgula
// no fim de cada fórmula (Power Apps em inglês). Se no seu Power Apps as
// fórmulas aparecem com ponto e vírgula entre argumentos — por exemplo
// If(a; b; c) — use o arquivo ../pt-BR/App.Formulas.fx.
//
// É o mesmo padrão do app "NIR – Command Center": mesmo site do SharePoint,
// mesma lista de perfis (PerfisUsuarios), mesmos turnos e mesmas cores.
// =====================================================================

// ---------------- Parâmetros da operação (ajuste aqui) ----------------
gNomeHospital = "Hospital Rubens Furlan Júnior";;
gUrlSite = "https://SEUTENANT.sharepoint.com/sites/NIR";;   // endereço do site do NIR
gUrlCommandCenter = "";;      // link da Web do app "NIR – Command Center" (opcional: mostra o atalho no menu)
gHoraInicioDia = 7;;          // início do plantão diurno (o "dia do NIR" vai das 07:00 às 06:59)  [pendência K1 do Command Center]
gHoraInicioNoturno = 19;;     // início do plantão noturno
gToleranciaPadraoCK = 30;;    // tolerância (min) das tarefas que não têm tolerância cadastrada
gJanelaAgoraCK = 60;;         // quantos minutos antes do horário a tarefa passa para "Fazer agora"
gDiasHistoricoCK = 30;;       // período do Histórico e Indicadores (dias)
gMetaAdesaoCK = 0,9;;         // adesão do plantão a partir da qual fica verde  [pendência CK4]
gAlertaAdesaoCK = 0,7;;       // abaixo disto fica vermelho; entre os dois, amarelo
gPerfilPadraoCK = "VISUALIZACAO";; // quem não está em PerfisUsuarios só consulta  [pendência CK3]

// ---------------- Identidade visual (a mesma do Command Center) ----------------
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
    gPerfilPadraoCK
);;
gEhNIR = gPerfil = "NIR";;                                          // marca as tarefas do plantão
gGestorCK = gEhNIR && !IsBlank(gPerfilRegistro) && gPerfilRegistro.GestorChecklist;; // edita o catálogo e reabre plantões

// ---------------- Menu ----------------
tblMenuCK = Table(
    {Codigo: "CHECKLIST"; Rotulo: "Checklist do Plantão"};
    {Codigo: "HISTORICO"; Rotulo: "Histórico e Indicadores"};
    {Codigo: "TAREFAS"; Rotulo: "Tarefas da rotina"}
);;

// ---------------- Plantões ----------------
tblTurnosCK = Table(
    {Codigo: "DIURNO"; Value: "Diurno (07h–19h)"};
    {Codigo: "NOTURNO"; Value: "Noturno (19h–07h)"}
);;
// no cadastro de tarefas, "Os dois plantões" serve para tarefas sem horário fixo
tblTurnosTarefaCK = Table(
    {Codigo: "DIURNO"; Value: "Diurno (07h–19h)"};
    {Codigo: "NOTURNO"; Value: "Noturno (19h–07h)"};
    {Codigo: "AMBOS"; Value: "Os dois plantões (sem horário)"}
);;

// ---------------- Catálogo de tarefas ----------------
tblCategoriasCK = Table(
    {Codigo: "INICIO"; Value: "Início do plantão"; Hex: "#0B4F8A"};
    {Codigo: "CENSO"; Value: "Censo e rotina de atualização"; Hex: "#6B3FA0"};
    {Codigo: "LEITOS"; Value: "Leitos e vagas"; Hex: "#0F7C80"};
    {Codigo: "ALTAS"; Value: "Altas"; Hex: "#1E8E3E"};
    {Codigo: "REGULACAO"; Value: "Regulação externa (CROSS)"; Hex: "#A23E48"};
    {Codigo: "TRANSPORTE"; Value: "Transportes"; Hex: "#B7791F"};
    {Codigo: "CATETERISMO"; Value: "Cateterismos"; Hex: "#9C4221"};
    {Codigo: "PERMANENCIA"; Value: "Permanência"; Hex: "#2B6CB0"};
    {Codigo: "GESTAO"; Value: "Gestão e metas"; Hex: "#5A6573"};
    {Codigo: "FIM"; Value: "Fim do plantão"; Hex: "#083A66"}
);;
tblFrequenciasCK = Table(
    {Codigo: "PLANTAO"; Value: "Todo plantão"};
    {Codigo: "SEMANAL"; Value: "Dias da semana"};
    {Codigo: "MENSAL"; Value: "Mensal (do dia 1 até o dia limite)"}
);;
// Weekday(): 1 = domingo … 7 = sábado
tblDiasSemanaCK = Table(
    {Num: 1; Codigo: "DOM"; Value: "Dom"};
    {Num: 2; Codigo: "SEG"; Value: "Seg"};
    {Num: 3; Codigo: "TER"; Value: "Ter"};
    {Num: 4; Codigo: "QUA"; Value: "Qua"};
    {Num: 5; Codigo: "QUI"; Value: "Qui"};
    {Num: 6; Codigo: "SEX"; Value: "Sex"};
    {Num: 7; Codigo: "SAB"; Value: "Sáb"}
);;
// verificação automática: só funciona na versão integrada ao Command Center (telas/integrado)
tblVerificacoesCK = Table(
    {Codigo: ""; Value: "Nenhuma (marcação manual)"};
    {Codigo: "ROTINA_MANHA"; Value: "Rotina da manhã completa (Rotina de Atualização)"};
    {Codigo: "ROTINA_TARDE"; Value: "Rotina da tarde completa (Rotina de Atualização)"};
    {Codigo: "ROTINA_NOITE"; Value: "Rotina da noite completa (Rotina de Atualização)"};
    {Codigo: "ROTINA_MADRUGADA"; Value: "Rotina da madrugada completa (Rotina de Atualização)"};
    {Codigo: "PASSAGEM_RECEBIDA"; Value: "Passagem do plantão anterior recebida (Passagem de Plantão)"};
    {Codigo: "PASSAGEM_REGISTRADA"; Value: "Passagem deste plantão registrada (Passagem de Plantão)"};
    {Codigo: "METAS_MES"; Value: "Metas do mês importadas (Rotina de Atualização, seção b)"}
);;

// ---------------- Situação de cada tarefa no plantão ----------------
tblSituacoesCK = Table(
    {Codigo: "ATRASADA"; Value: "Atrasada"; Hex: "#C62828"};
    {Codigo: "AGORA"; Value: "Fazer agora"; Hex: "#B7791F"};
    {Codigo: "PROGRAMADA"; Value: "Programada"; Hex: "#5A6573"};
    {Codigo: "FEITA"; Value: "Feita"; Hex: "#1E8E3E"};
    {Codigo: "NAO_SE_APLICA"; Value: "Não se aplica"; Hex: "#8A94A1"};
    {Codigo: "NAO_REALIZADA"; Value: "Não realizada"; Hex: "#C62828"}
);;
