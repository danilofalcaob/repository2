# Piloto: Gestão da Permanência no Power Apps

App com uma única guia, a **Gestão da Permanência**, para testar o Power Apps do
hospital antes de montar o app completo. Ele usa as mesmas listas do app completo:
nada se perde quando as outras guias entrarem.

**Passo a passo completo:** [../docs/08-piloto-gestao-permanencia.md](../docs/08-piloto-gestao-permanencia.md)

| Arquivo | Etapa do guia | Onde usar |
|---|---|---|
| `1-criar-listas-piloto.js` | 2 | Console do navegador (F12), na página inicial do site do SharePoint |
| `2-App.Formulas.fx` | 8 | Power Apps Studio > App > propriedade **Formulas** |
| `3-App.OnStart.fx` | 9 | Power Apps Studio > App > propriedade **OnStart** |
| `4-GestaoPermanencia.pa.yaml` | 10 | Power Apps Studio > Exibição de árvore > botão direito > **Colar código** |
| `pt-BR/` | 7 a 10 | Os mesmos arquivos com ponto e vírgula, se o seu Power Apps usar essa sintaxe |
| `LISTAS.md` | 2 | Criação manual das listas, se o F12 estiver bloqueado |
| `modelo-carga-internacoes.csv` | 15 | Modelo para lançar pacientes reais enquanto a Rotina de Atualização não estiver montada |

Os arquivos são gerados por `nir/ferramentas/gerar-piloto-permanencia.mjs`: não edite à mão.
