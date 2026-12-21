# Landing page — Dr. Danilo Falcão

Página única (landing page) focada em **gerar agendamentos pelo WhatsApp** para o
consultório do Dr. Danilo Falcão (Vila da Serra, Nova Lima/MG).

É um site estático: HTML, CSS e JavaScript puros, sem dependências nem build. Fica
leve e carrega rápido no celular, e pode ser hospedado em qualquer lugar (Wix,
Vercel, Netlify, Cloudflare Pages, Hostinger…).

```
landing-page/
├── index.html                  # a landing page
├── politica-de-privacidade.html
└── assets/
    ├── css/styles.css
    ├── js/config.js            # ← ÚNICO arquivo que você precisa editar
    ├── js/main.js
    ├── fonts/                  # Bebas Neue e Roboto (licença OFL, hospedadas aqui)
    └── img/                    # favicon, imagem de compartilhamento e fotos
```

Para visualizar no computador: `npx serve landing-page` e abra o endereço que aparecer.

---

## Diagnóstico

O site **drdanilofalcao.com.br** não pôde ser aberto a partir do ambiente onde esta
página foi construída (bloqueio de rede). Por isso o diagnóstico partiu do site
**"Dr. Danilo Falcão" na conta Wix**, de onde vieram os dados reais usados na página:

| O que foi encontrado no Wix | Situação | O que fazer |
|---|---|---|
| Status do site | Rascunho (não publicado), plano gratuito | Publicar esta landing page como site principal |
| Telefone / WhatsApp / e-mail | **Não cadastrados** | Preencher em `config.js` (e nas Informações do negócio do Wix) |
| Serviços do Wix Bookings | 3 serviços, com preços em **USD** (150 / 120 / 100) | Corrigir para BRL ou ocultar o preço |
| Fotos / logotipo | Biblioteca de mídia vazia | Fazer fotos profissionais (ver checklist) |
| Blog | Nenhum post | Opcional: conteúdo educativo ajuda no SEO local |
| Descrição e endereço | Preenchidos | Usados na página |

## O estilo Bravo Magistral

A referência (bravomagistral.com.br) é o site de uma agência de gestão de marca.
O que foi trazido de lá:

- **Faixa preta no topo** com chamada única ("Agende sua consulta pelo WhatsApp —
  clique aqui"), fixa durante a rolagem, no lugar de um menu.
- **Painéis de tela cheia empilhados**, com fundo fotográfico escuro, títulos
  enormes em caixa-alta (Bebas Neue) e texto em Roboto, separados por linhas finas.
- **Cartaz na parede** ("Não é dieta da moda. É medicina.") e **painéis
  luminosos inclinados** no lugar dos letreiros de LED da referência. Na Bravo
  eles mostram números; aqui mostram frases, porque números de pacientes ou
  resultados não podem ser inventados (e a publicidade médica restringe esse uso).
- **Botão "+" redondo** na borda de cada painel, que abre uma seção branca com
  título preto e texto curto, como na referência.
- **Painel de contato com formulário** e botão verde de WhatsApp.

O que foi **mantido do padrão de alta conversão**, mesmo diferindo da referência:
cada painel tem o seu próprio botão de WhatsApp visível (a conversão não depende
de clicar no "+"), o formulário de agendamento já vem aberto, e o botão flutuante
de WhatsApp aparece em todas as telas.

## Estrutura da página (funil)

| Painel | Chave em `fotos` | Conteúdo do "+" |
|---|---|---|
| Dr. Danilo Falcão (abertura) | `inicio` | A proposta e as dores do paciente |
| Emagrecimento | `emagrecimento` | Consulta nutrológica, com CTA e mensagem de WhatsApp própria |
| Performance esportiva | `performance` | Acompanhamento esportivo |
| Vida saudável | `vidaSaudavel` | Consulta vida saudável |
| Como funciona | `comoFunciona` | Os 4 passos, do contato ao acompanhamento |
| Quem vai cuidar de você | `medico` | Apresentação, formação, CRM/RQE, diferenciais e depoimentos |
| Agende sua consulta | `agendar` | Formulário (aberto por padrão) + WhatsApp direto |
| Dúvidas frequentes | `duvidas` | Perguntas sobre plano de saúde, exames, prazo… |
| Onde estamos | `localizacao` | Endereço, Google Maps, Waze e mapa (carregado só ao abrir) |

Os serviços são as 3 consultas cadastradas no Wix Bookings. Cada uma tem uma
mensagem de WhatsApp diferente, então você já sabe o que o paciente quer.
Sem JavaScript, os botões "+" somem e todo o conteúdo fica visível.

## Checklist antes de publicar

- [ ] **`assets/js/config.js`**: `whatsapp` (DDI+DDD+número, ex. `5531999999999`)
      e `crm`. Enquanto estiverem vazios, aparece uma faixa amarela de aviso no
      topo e os botões levam ao formulário.
- [ ] `rqe`: só se houver especialidade registrada. Sem RQE, não anuncie
      especialidade (ex.: "nutrólogo"); o título padrão é "Médico".
- [ ] `credenciais`: formação e experiência para o painel "Quem vai cuidar de você".
- [ ] **Fotos** (`fotos` em `config.js`): o estilo depende delas. Sem foto, cada
      painel usa um fundo de cor com textura. Use fotos horizontais com pelo menos
      1920 px de largura, salvas em `assets/img/` (JPG ou WebP, até ~300 KB cada).
      A página escurece a foto sozinha para o texto branco ficar legível.
      Prioridade: `inicio` (o Dr. Danilo no consultório) e `medico` (retrato).
      Uma foto profissional e real é o item que mais aumenta a confiança.
- [ ] Revisar os textos (`index.html`) e ajustar o que não refletir o atendimento
      (ex.: se houver teleconsulta, citar na FAQ).
- [ ] Opcional: `instagram`, `email`, `googleReviewsUrl`, `depoimentos`.
- [ ] Opcional: `ga4Id` e `metaPixelId` para medir conversões de anúncios.
- [ ] Opcional: `leadWebhookUrl` para salvar cada lead (veja abaixo).
- [ ] Corrigir no Wix os preços dos serviços em USD.

## Fontes

Bebas Neue e Roboto ficam em `assets/fonts/` (licença SIL Open Font License,
textos em `OFL-*.txt`). Hospedá-las no próprio site evita chamar o Google Fonts:
carrega mais rápido e não envia o IP do visitante a terceiros (LGPD).

## Publicidade médica e LGPD

- Nome, CRM (e RQE, quando houver especialidade) aparecem no rodapé e no painel
  "Quem vai cuidar de você", como pede a Resolução CFM nº 2.336/2023.
- Os textos não prometem resultados e trazem o aviso "os resultados variam de
  pessoa para pessoa".
- Depoimentos: use apenas depoimentos reais, com autorização por escrito do
  paciente, e confirme as regras vigentes do CFM/CRM-MG antes de publicar.
- O formulário pede consentimento explícito e há uma política de privacidade
  (`politica-de-privacidade.html`). Revise-a com quem cuida da LGPD do consultório.

## Medição de conversões

Com `ga4Id` e/ou `metaPixelId` preenchidos, a página envia:

| Evento | Quando | Meta Pixel |
|---|---|---|
| `whatsapp_click` | clique em qualquer botão de WhatsApp (parâmetro `cta_location` diz qual) | `Contact` |
| `form_start` | começou a preencher o formulário | — |
| `generate_lead` | enviou o formulário | `Lead` |
| `outbound_click` | clique em Google Maps / Waze | — |
| `panel_open` | abriu o "+" de um painel (parâmetro `panel` diz qual) | — |

Todos também vão para `window.dataLayer`, então funcionam com o Google Tag Manager.
Parâmetros de campanha (`utm_*`, `gclid`, `fbclid`) são guardados durante a visita
e enviados junto com o lead.

## Salvando os leads (opcional)

Se `leadWebhookUrl` estiver preenchido, cada envio do formulário faz um `POST`
(`application/x-www-form-urlencoded`) para essa URL com os campos `nome`,
`telefone`, `objetivo`, `mensagem`, `pagina`, `data` e, quando houver, os
parâmetros de campanha. Funciona com Make, Zapier, n8n, RD Station ou um Google
Apps Script ligado a uma planilha. Assim nenhum lead se perde, mesmo que a pessoa
não envie a mensagem no WhatsApp.

## Como publicar

Qualquer hospedagem de site estático serve: basta enviar o conteúdo desta pasta.

- **Wix**: dá para enviar estes arquivos como um site no Wix; peça ao Claude para
  fazer o upload na sua conta.
- **Vercel / Netlify / Cloudflare Pages** (gratuitos): crie um projeto apontando
  para a pasta `landing-page` deste repositório, sem comando de build.

Depois, aponte o domínio `drdanilofalcao.com.br` para a hospedagem escolhida
(configuração de DNS no Registro.br ou onde o domínio estiver registrado).
