// >>> VERSÃO pt-BR (ponto e vírgula entre argumentos, ;; entre comandos).
// >>> Gerada automaticamente a partir de ../App.OnStart.fx — não edite aqui.
// =====================================================================
// NIR · Checklist de Rotina — App.OnStart
// ---------------------------------------------------------------------
// Onde colar: selecione "App" na árvore de telas, escolha a propriedade
// "OnStart" e cole tudo. (Power Apps em português: use ../pt-BR/App.OnStart.fx)
// =====================================================================
Set(varRelogio; Now());;
Set(varUltimaAtualizacao; Now());;
Set(varSeguirAtualCK; true);;      // a tela acompanha o plantão atual (vira sozinha às 07h e às 19h)
Set(varFiltroCK; "TODAS");;
Set(varItemCK; Blank());;
Set(varAbaTF; "DIURNO");;
Set(varMostrarInativasTF; false);;
Set(varFormTF; false);;
Set(varEditTF; Blank());;
Set(varPlantaoVerHC; Blank());;
Set(varVerSnapCK; false);;
ClearCollect(colJustCK; {Chave: ""; Texto: ""});;   // justificativas digitadas no encerramento
Clear(colJustCK);;

// O plantão atual (varPlantaoCK) e as coleções de cada tela são carregados
// ao abrir a tela, pelo botão "Atualizar" e a cada 60 s.
