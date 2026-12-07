// =====================================================================
// NIR · PILOTO da Gestão da Permanência — App.OnStart
// ---------------------------------------------------------------------
// Onde colar: selecione "App" na árvore, escolha a propriedade "OnStart"
// e cole tudo. Guia: nir/docs/08-piloto-gestao-permanencia.md
// =====================================================================
Set(varRelogio; Now());;
Set(varUltimaAtualizacao; Now());;
Set(varModoTV; false);;
Set(varFiltroSetorPM; "TODOS");;

// cadastro de setores (pequeno: fica em memória)
ClearCollect(colSetores; Sort(Setores; Ordem))

// Os pacientes, o acompanhamento e os tópicos são carregados pela tela ao
// abrir, pelo botão "Atualizar" e a cada 60 s.
