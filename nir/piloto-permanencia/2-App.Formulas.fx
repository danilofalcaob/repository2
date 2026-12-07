// =====================================================================
// NIR · PILOTO da Gestão da Permanência — App.Formulas (fórmulas nomeadas)
// ---------------------------------------------------------------------
// Onde colar: no Power Apps Studio, selecione "App" na árvore de telas,
// escolha a propriedade "Formulas" e cole tudo.
// Guia passo a passo: nir/docs/08-piloto-gestao-permanencia.md
//
// É um recorte do App.Formulas completo, só com o que a guia Gestão da
// Permanência usa. Quando o app crescer, troque este arquivo pelo completo
// (nir/powerapps/App.Formulas.fx).
//
// SINTAXE: vírgula entre argumentos (Power Apps em inglês). Se no seu Power Apps
// as fórmulas aparecem com ponto e vírgula entre argumentos, por exemplo
// If(a; b; c), use o arquivo pt-BR/2-App.Formulas.fx.
// =====================================================================

// ---------------- Parâmetros da operação (ajuste aqui) ----------------
gNomeHospital = "Hospital Rubens Furlan Júnior";
gHoraInicioDia = 7;          // o "dia do NIR" vai das 07:00 às 06:59
gDiasPermanencia = 15;       // corte da Gestão da Permanência
gPerfilPadrao = "VISUALIZACAO"; // piloto: quem não está na lista PerfisUsuarios só consulta

// ---------------- Identidade visual ----------------
corPrimaria = ColorValue("#0B4F8A");
corPrimariaEscura = ColorValue("#083A66");
corPrimariaClara = ColorValue("#E7F0FA");
corFundo = ColorValue("#F2F4F7");
corCard = ColorValue("#FFFFFF");
corBorda = ColorValue("#D8DEE6");
corTexto = ColorValue("#1A2330");
corTextoSuave = ColorValue("#5A6573");
corAmarelo = ColorValue("#B7791F");
corVermelho = ColorValue("#C62828");
hexVerde = "#1E8E3E";
hexVermelho = "#C62828";
hexTexto = "#1A2330";

// ---------------- Usuário e perfil ----------------
gUsuarioEmail = Lower(User().Email);
gUsuarioNome = User().FullName;
gPerfilRegistro = LookUp(PerfisUsuarios, Email = gUsuarioEmail);
gPerfil = If(
    !IsBlank(gPerfilRegistro) && gPerfilRegistro.Ativo,
    gPerfilRegistro.Perfil,
    gPerfilPadrao
);
gPodePermanencia = gPerfil = "NIR" || gPerfil = "PERMANENCIA";
gEspecialidadeUsuario = If(IsBlank(gPerfilRegistro), "", gPerfilRegistro.Especialidade);

// ---------------- Menu (o que cada perfil vê) ----------------
// Disponivel = false → aparece como "em breve" (útil para guias futuras do Command Center)
tblMenu = Table(
    {Codigo: "PERMANENCIA", Rotulo: "Gestão da Permanência", Disponivel: true, Perfis: "NIR;PERMANENCIA;VISUALIZACAO;GERENCIA_MEDICA"}
);
tblMenuUsuario = Filter(tblMenu, (";" & gPerfil & ";") in (";" & Perfis & ";"));

// ---------------- Rotinas de atualização (4 janelas) ----------------
// IniOffset/FimOffset = horas contadas a partir do início do dia do NIR (07:00).
// Manhã 07–13h · Tarde 13–20h · Noite 20–03h · Madrugada 03–07h
tblJanelas = Table(
    {Codigo: "MANHA", Rotulo: "Manhã", HoraPrevista: 9, IniOffset: 0, FimOffset: 6, Ordem: 1},
    {Codigo: "TARDE", Rotulo: "Tarde", HoraPrevista: 17, IniOffset: 6, FimOffset: 13, Ordem: 2},
    {Codigo: "NOITE", Rotulo: "Noite", HoraPrevista: 23, IniOffset: 13, FimOffset: 20, Ordem: 3},
    {Codigo: "MADRUGADA", Rotulo: "Madrugada", HoraPrevista: 5, IniOffset: 20, FimOffset: 24, Ordem: 4}
);

// ---------------- Gestão da Permanência ----------------
tblEspecialidades = Table(
    {Codigo: "MEDICO", Value: "Médico", Ordem: 1},
    {Codigo: "ENFERMAGEM", Value: "Enfermagem", Ordem: 2},
    {Codigo: "SERVICO_SOCIAL", Value: "Serviço Social", Ordem: 3},
    {Codigo: "FISIOTERAPIA", Value: "Fisioterapia", Ordem: 4},
    {Codigo: "NUTRICAO", Value: "Nutrição", Ordem: 5},
    {Codigo: "NIR", Value: "NIR", Ordem: 6}
);
tblStatusTopico = Table(
    {Codigo: "PLANEJADO", Value: "Planejado", Ordem: 1, Hex: "#5A6573"},
    {Codigo: "EM_ANDAMENTO", Value: "Em andamento", Ordem: 2, Hex: "#B7791F"},
    {Codigo: "CONCLUIDO", Value: "Concluído", Ordem: 3, Hex: "#1E8E3E"}
);
