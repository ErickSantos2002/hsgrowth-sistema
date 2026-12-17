# Playbook no CRM (Vendas) — Design

**Data:** 14/12/2026
**Escopo:** boards de Vendas — Prospecção (board 6) e Aquisição (board 7).
Serviços e Parcerias ficam para depois, reaproveitando a mesma base.
**Fonte do conteúdo:** documento da Klose "Playbook no CRM: trilhas de orientação e Central
de Conhecimento [Health & Safety]" (Google Docs), anexos A e B.

## Problema

O vendedor ou SDR que abre um card vê **em que etapa** o negócio está, mas não **o que
fazer nela**, **o que falta para avançar** nem **há quanto tempo o card está parado ali**.
Essas regras estão em documentos fora do CRM (Blueprint, Scripts, Playbook SDR). Quem é
novo no CRM também não tem um caminho guiado para aprender a tela.

## O que fica fora do CRM

A **Central de Conhecimento** (os ~63 artigos do documento) **não** entra no CRM. Ela é
publicada pelo Gustavo (Qualidade) no **Docs.hs**, em PDFs por seção e vídeos. O CRM só
leva o usuário até lá (Pacote 3).

## Pacotes

| Pacote | O quê | Versão |
|---|---|---|
| **1** | **Painel da etapa — texto**: objetivo, o que fazer, para avançar (texto), prazo, se não avançar, extras com botão Copiar. Textos editáveis em Configurações | 1.12.0 |
| **2** | **Painel da etapa — checagem**: "Para avançar" com ✅/❌ lido do card e "dias na etapa × prazo", com alerta de prazo vencido | 1.12.1 |
| **3** | **Tour guiado** para usuário novo + marcador no cadastro do usuário + links para o Docs.hs | 1.12.2 |
| **4** | **Painel da etapa — cadência**: posição na cadência, sequência dos passos e "próximo passo" | 1.12.3 |

Cada pacote é uma branch/PR e uma release, testada no homo antes da produção.

## Decisões tomadas no brainstorming

| Tema | Decisão |
|---|---|
| Central de Conhecimento | Fora do CRM, no Docs.hs; o CRM só tem links |
| Boards | Primeiro Prospecção e Aquisição; Serviços depois; Parcerias por último |
| Qualificação | **Continua no CRM** (o documento da Klose diz que sai — não vale). O card entra nela quando a reunião foi concluída e o dashboard conta a entrada como reunião qualificada |
| Posição do painel | No card, topo da coluna da direita, acima das abas Atividade/Anotações/… |
| Recolhido / expandido | Recolhido: 2 linhas (etapa + prazo; primeira frase do "o que fazer"). Expandido: tudo |
| Lembrar aberto/fechado | Por usuário. Usuário com menos de 30 dias de cadastro vê aberto por padrão |
| Card ganho/perdido | Painel não aparece |
| Textos | Vêm prontos do documento; admin e gerente editam em Configurações, sem nova versão |
| Critério de ICP | Pendente com o CEO; texto sai sem número de porte até decidir |
| Ordem | Pacote 1 → 2 → 3 → 4 |

---

## Pacote 1 — Painel da etapa (texto)

### 1.1 Onde e como aparece

Componente novo `PainelEtapa` em `CardDetails.tsx`, primeiro filho da coluna da direita
(entre a linha `<div className="px-6 pb-6 pt-0 sm:min-h-full">` e o comentário
`{/* Sistema de Abas */}`), com margem superior própria.

Aparece só quando **todas** valem:
- `card.board_id` é 6 ou 7;
- o card não está ganho nem perdido (`!card.is_won && !card.is_lost`);
- existe guia para a etapa atual (texto padrão ou editado).

**Recolhido:**
```
📘 Conectado · Prazo: 5 dias                                        [Ver mais ▾]
   Faça um mini-diagnóstico curto e proponha a reunião com duas opções de horário.
```
A segunda linha é o campo `resumo` da guia (uma frase).

**Expandido**, nesta ordem, cada bloco só se tiver conteúdo:
1. **Objetivo**
2. **O que fazer agora**
3. **Para avançar** (texto do critério e dos campos)
4. **Prazo da etapa**
5. **Se não avançar** (motivos de perda que cabem nesta etapa)
6. **Extras**: blocos com título e texto (perguntas do mini-diagnóstico, roteiro da reunião,
   referência de preço, cadência por dia, modelos de WhatsApp). Bloco marcado como
   **copiável** ganha botão **Copiar** (copia o texto para a área de transferência e mostra
   toast "Copiado").

### 1.2 Variação por canal (Inbound × Outbound)

Cada bloco extra pode ter `canal`: vazio (vale para todos), `"Inbound"` ou `"Outbound"`.
O painel filtra pelo `card.acquisition_channel`:

| Canal do card | Blocos mostrados |
|---|---|
| `Inbound` | sem canal + Inbound |
| `Outbound` | sem canal + Outbound |
| qualquer outro (Base, Indicação, Eventos, Parcerias) ou vazio | todos |

Os textos fixos (objetivo, o que fazer…) não variam por canal; a diferença de canal fica nos
extras (ex.: Lead Novo tem os extras "Inbound" — primeiro contato em até 5 minutos — e
"Outbound" — mapear 3 a 5 pessoas antes de começar).

### 1.3 Lembrar aberto/fechado

`localStorage`, chave `painelEtapa:aberto:{userId}` (`"1"`/`"0"`). Sem valor salvo: aberto
se `user.created_at` tem menos de 30 dias, senão fechado. Não precisa de backend.

### 1.4 Dados

Os **textos padrão** ficam no código (`backend/app/services/playbook/conteudo_padrao.py`),
transcritos dos anexos A e B do documento com os ajustes da seção 1.7. O banco guarda só
o que admin/gerente **editou**. Assim:
- a migration é só de estrutura (tabela vazia) — sem INSERT de texto, sem depender de ids;
- "Restaurar texto original" é apagar a linha editada;
- etapa renomeada perde o texto padrão (cai para "sem guia") até alguém editar.

**Chave do texto padrão:** `(board_id, nome normalizado da lista)` — minúsculo, sem acento,
sem espaços extras. Ex.: `(7, "diagnostico e proposta")`.

**Tabela nova `guias_etapa`** (só edições):

| coluna | tipo | observação |
|---|---|---|
| `id` | int PK | |
| `list_id` | int FK `lists.id` | `ondelete=CASCADE`, **unique** |
| `resumo` | String(300) | linha do painel recolhido |
| `objetivo` | Text | |
| `o_que_fazer` | Text | |
| `para_avancar` | Text | |
| `prazo_dias` | int, nullable | usado no Pacote 2; vazio = sem prazo |
| `prazo_texto` | String(300) | o que aparece escrito |
| `se_nao_avancar` | Text | |
| `extras` | JSON | lista de `{titulo, texto, copiavel: bool, canal: null\|"Inbound"\|"Outbound"}` |
| `updated_at` | datetime | |
| `updated_by_id` | int FK `users.id` | `ondelete=SET NULL`, nullable |

Migration aditiva (`down_revision = "6e7f8a9b0c1d"`, a da Entrega C da Klose): pode ir para
produção antes do código. **Depende da Entrega C (v1.11.46, migration `6e7f8a9b0c1d`) já estar
aplicada no ambiente** — por isso a subida da Klose (1.11.44–1.11.47) vai para produção antes do
Playbook.

### 1.5 Backend

Camadas: model `GuiaEtapa` → `GuiaEtapaRepository` → `GuiaEtapaService` → endpoints.

`GuiaEtapaService`:
- `guia_da_lista(lista) -> GuiaEtapaDados | None`: edição do banco se existir, senão o
  texto padrão pela chave `(board_id, nome normalizado)`, senão `None`.
- `guia_do_card(card) -> GuiaEtapaDados | None`: a da lista atual, com os extras filtrados
  pelo canal (1.2).
- `listar_do_board(board_id)`: uma entrada por lista não terminal do board, com
  `personalizado: bool` e `tem_padrao: bool`.
- `salvar(list_id, dados, usuario)`: cria ou atualiza a edição.
- `restaurar(list_id)`: apaga a edição.

Endpoints:

| Método | Rota | Quem | Retorno |
|---|---|---|---|
| GET | `/api/v1/cards/{card_id}/guia-etapa` | qualquer usuário que vê o card | guia ou `null` |
| GET | `/api/v1/guias-etapa?board_id=6` | admin, gerente | lista das etapas do board |
| PUT | `/api/v1/guias-etapa/{list_id}` | admin, gerente | guia salva |
| DELETE | `/api/v1/guias-etapa/{list_id}` | admin, gerente | volta ao padrão |

O GET do card fica em `endpoints/cards.py` (antes de `/search/global`, como os de pessoas);
os demais num arquivo novo `endpoints/guias_etapa.py`, registrado em
`app/api/v1/__init__.py`. PUT/DELETE só aceitam listas dos boards 6 e 7 (422 nos demais).

### 1.6 Tela de edição (Configurações › Playbook)

Aba nova **"Playbook"** em `Settings.tsx`, visível para admin e gerente.
- Seletor de board (Prospecção / Aquisição) e lista das etapas, cada uma com selo
  "Texto do documento" ou "Editado".
- Ao clicar numa etapa: formulário com os campos de 1.4 (textareas; prazo em dias numérico)
  e editor de extras (adicionar, remover, subir/descer; título, texto, copiável, canal).
- Botões **Salvar** e **Restaurar texto do documento** (com confirmação).
- Pré-visualização: o próprio `PainelEtapa` renderizado com os dados do formulário.

### 1.7 Ajustes no texto do documento

O texto padrão segue os anexos A e B, com estes ajustes:
- **Qualificação** não tem texto no documento. Texto novo (**aprovado pelo usuário em
  14/12/2026**, inclusive o prazo de 5 dias):
  - *Resumo:* "Registre o que saiu da reunião e confirme ICP, decisor e dor."
  - *Objetivo:* "Confirmar, com o que saiu da reunião, que o negócio vale seguir: empresa
    dentro do ICP, decisor ou influenciador identificado e dor ligada a uma solução da
    Health & Safety."
  - *O que fazer agora:* "Registre em Anotações o resumo da reunião: se o cliente já testa
    ou não, a dor principal, o impacto, o número de equipamentos e unidades, o evento
    crítico e quem decide. Confirme o papel de cada participante: quem decide, quem
    influencia e quem valida tecnicamente. Se ficou validação de TI, integração ou
    segurança da informação em aberto, combine a reunião técnica. Crie a atividade do
    próximo passo."
  - *Para avançar:* "Empresa dentro do ICP, decisor ou influenciador confirmado e dor ligada
    a uma solução da Health & Safety."
  - *Prazo:* 5 dias.
  - *Se não avançar:* "Fora do ICP. Solução não percebida como crítica. Sem budget aprovado.
    Prioridade mudou."
- **Reunião Agendada › Para avançar:** troca "Diagnóstico e Proposta" por **Qualificação**:
  "Só mova o card para Qualificação depois que a reunião aconteceu: o dashboard conta cada
  entrada em Qualificação como reunião qualificada. A reunião precisa estar concluída no
  card."
- **Diagnóstico e Proposta › O que fazer agora:** sai "Comece validando o ICP e o papel de
  cada participante" (passou para Qualificação); o resto fica.
- **ICP (Lead Novo, Diagnóstico e Proposta):** "dentro do ICP mínimo" sem número de porte;
  a referência de porte fica como pendente com o CEO.
- **"Para avançar" de cada etapa** passa a citar também o que o CRM **já trava** hoje
  (lista em 2.2), para o texto do Pacote 1 não contradizer a checagem do Pacote 2.

### 1.8 Testes

- Service: guia padrão por nome normalizado; edição sobrepõe o padrão; restaurar volta ao
  padrão; filtro de extras por canal (Inbound, Outbound, outro, vazio); lista sem padrão
  devolve `None`; board fora de 6/7 devolve `None`.
- Endpoints: GET do card (vendedor), PUT/DELETE só admin/gerente (403 para vendedor),
  PUT em lista de outro board → 422.
- Frontend: `npm run type-check` e teste manual no homo.

---

## Pacote 2 — Painel da etapa (checagem)

### 2.1 O que muda no painel

- **Para avançar** vira lista com ✅ / ❌, uma linha por requisito da passagem para a
  **próxima etapa**. O texto livre de 1.4 continua embaixo, como explicação.
- **Prazo:** "3 de 5 dias úteis na etapa". Passou do prazo: faixa vermelha no topo do
  painel, sempre visível (mesmo recolhido): "Este card está há X dias úteis em [etapa]. O
  limite é Y. Avance, agende o próximo passo ou encerre com o motivo correto."
- Etapa sem próxima pelo pipeline (Aguardando Pedido): mostra o requisito do botão Ganho
  ("É venda ou locação?" preenchido).

### 2.2 Uma fonte só para trava e checklist

Hoje `CardService._validate_stage_advancement` calcula os requisitos e levanta erro no
primeiro bloco que falha. Ele será dividido em:

- `checklist_de_avanco(card, source_index) -> list[ItemChecklist]` — `{texto, ok}` para
  cada requisito da passagem para a próxima etapa, **sem levantar erro**;
- `_validate_stage_advancement` continua com as mesmas regras de transição (quais etapas
  podem ir para quais) e, para os requisitos, chama `checklist_de_avanco` e levanta o
  mesmo 422 com os itens `ok=False`, **com as mesmas mensagens de hoje**.

Requisitos atuais (fonte: `card_service.py`), que viram itens:

| Passagem | Itens |
|---|---|
| Lead Novo → Prospecção | contato vinculado; canal de aquisição; canal de aquisição - detalhamento; tipo de negócio |
| Prospecção → Conectado | os anteriores + empresa vinculada (nome, tipo de relacionamento, segmento) + evidência de contato efetivo (ligação concluída, tarefa de ligação/WhatsApp/e-mail concluída ou nota ≥ 20 caracteres) |
| Conectado → Agendado | os anteriores + responsável com nome, e-mail, cargo e área; ≥ 1 produto; reunião no card se houver Phoebus; nota ≥ 20 caracteres; vendedor responsável; Tem Implementação?; Tem Pessoas para Manusear?; nº de colaboradores; status do cliente |
| Reagendamento → Agendado | tarefa de reunião pendente (nova data) |
| Reunião Agendada → Qualificação | nenhuma reunião pendente no card |
| Qualificação → Diagnóstico e Proposta | (nenhum) |
| Diagnóstico e Proposta → Negociação | Proposta Comercial em PDF; follow-up pendente; Data esperada de fechamento |
| Negociação → Aguardando Pedido | (nenhum) |
| Aguardando Pedido → Ganho | É venda ou locação? |

Admin e gerente continuam passando por cima das travas (regra atual), mas **veem** o
checklist igual.

Os testes atuais das travas (`test_card_pessoas_travas.py` e os de `card_service`) têm de
continuar passando sem mudança — é a garantia de que a refatoração não mexeu na regra.

### 2.3 Dias na etapa

`entered_at` da linha aberta (`exited_at IS NULL`) de `card_list_history` para o card e a
lista atual; sem linha, `card.created_at`. Contagem em **dias úteis** (seg–sex, sem
feriados), igual aos selos "Parado". Função nova `dias_uteis_entre(inicio, fim)` em
`app/utils/business_days.py`.

### 2.4 API

O `GET /cards/{card_id}/guia-etapa` ganha:
- `checklist: [{texto, ok}]`
- `dias_na_etapa: int`
- `prazo_vencido: bool` (só se `prazo_dias` existir e `dias_na_etapa > prazo_dias`)

### 2.5 Testes

- `checklist_de_avanco` para cada passagem da tabela 2.2, com e sem os dados.
- Trava continua igual: suites de travas existentes sem alteração.
- `dias_uteis_entre`: fim de semana no meio, mesmo dia, entrada sem histórico.

---

## Pacote 3 — Tour guiado e links para o Docs.hs

### 3.1 Ideia geral

O tour é uma **lista de telas**. Cada tela tem um **roteiro curto** (3 a 6 balões) que
escurece a tela, destaca uma parte com borda tracejada e explica. O usuário vê o
progresso ("3 de 8 telas") e o que falta. O tour termina quando **todas as telas da lista
dele** estão concluídas.

### 3.2 Marcador no usuário

Colunas novas em `users` (migration aditiva):

| coluna | tipo | observação |
|---|---|---|
| `tour_pendente` | bool, default false | admin/gerente marca no cadastro |
| `tour_progresso` | JSON, default `{}` | `{"dashboard": "2026-12-20T10:00:00", "board": "..."}` — data em que cada tela foi concluída |
| `tour_concluido_em` | datetime, nullable | preenchido quando todas as telas da lista terminam |

- **Cadastro (`UserModal`)**: checkbox "Precisa fazer o tour do CRM", marcado por padrão ao
  **criar** usuário com role `salesperson` ou `sdr`. Admin/gerente pode marcar de novo
  depois (zera `tour_progresso` e `tour_concluido_em`).
- **Lista de usuários**: selo "Tour: 3 de 8" (pendente) ou "Tour: concluído em dd/mm".
- Os campos entram nos 3 lugares que montam a resposta do usuário:
  `users.py::_user_response`, `users.py::_resposta_do_proprio_usuario` e o `user_data` do
  login em `auth.py`.
- Endpoint `POST /api/v1/users/me/tour/{tela}` marca a tela como concluída (tela fora da
  lista → 422). Quando todas as telas da lista do usuário estão concluídas, grava
  `tour_concluido_em` e `tour_pendente = false`.

### 3.3 Lista de telas por função

| Chave | Tela | Vendedor | SDR |
|---|---|---|---|
| `dashboard` | Dashboard | ✅ | ✅ |
| `board` | Board de Vendas (kanban) | ✅ | ✅ |
| `card` | Dentro do card | ✅ | ✅ |
| `atividades` | Atividades | ✅ | ✅ |
| `reunioes` | Reuniões | ✅ | ✅ |
| `ligacoes` | Ligações | ✅ | ✅ |
| `clientes_pessoas` | Clientes e Pessoas | ✅ | ✅ |
| `consulta_cnpj` | Consulta de CNPJ | ✅ | ✅ |
| `gamificacao` | Gamificação | — | ✅ |
| `transferencias` | Transferências | ✅ | — |

Role `sdr` usa a coluna SDR; qualquer outra role marcada usa a coluna Vendedor. A lista
fica no backend (`app/services/tour/telas.py`) e o front recebe a lista do usuário na
resposta de `/users/me` (`tour_telas: [...]`), para as duas pontas não divergirem.

### 3.4 Como "obriga" (decidido em 14/12/2026: insistir sem bloquear)

Segue a regra 2.10 do documento: orientação não trava a tela.
- Enquanto `tour_pendente`, **faixa fixa** no topo do `MainLayout`, em todas as páginas:
  "🎓 Tour do CRM: 3 de 8 telas concluídas ▓▓▓░░░░░ [Ver o que falta]". Só some quando o
  tour termina.
- **[Ver o que falta]** abre a lista das telas com ✅/⬜; as pendentes têm **[Ir]**, que
  navega até a tela e começa o roteiro dela.
- O roteiro de uma tela pendente **começa sozinho** na primeira vez que ela abre na sessão.
- O último balão de cada roteiro indica a próxima tela pendente: "Pronto! Próxima tela:
  Atividades → [Ir]".
- **Pular** fecha o roteiro; a tela continua ⬜ e o roteiro recomeça no próximo acesso.
- Ao concluir a última tela: mensagem "Parabéns, você concluiu o tour do CRM!" e a faixa
  some.
- Qualquer usuário (marcado ou não) pode **refazer** o roteiro da tela atual pelo botão
  "?" do topo; refazer não altera o progresso salvo.

### 3.5 Roteiros

Textos curtos, só no código nesta versão. Os elementos ganham `data-tour="..."` para o
tour achá-los sem depender de classes CSS. Passo cujo elemento não existe na tela (ex.:
card sem cadência, board vazio) é pulado.

- **dashboard:** filtros de período → indicadores principais → gráficos/funil →
  "acompanhe aqui suas metas".
- **board:** seletor/título do board ("Prospecção: do lead novo à reunião agendada.
  Aquisição: da reunião ao ganho") → colunas ("cada coluna é uma etapa; o card avança pela
  trilha dentro dele, não arrastando") → um card ("os selos Parado 3d+, Atrasada e Sem
  atividade avisam que ele esfriou") → filtros e busca (Ctrl+K) → "abra um card".
- **card:** trilha de etapas ("você está aqui") → painel da etapa ("o que fazer agora e o
  que falta para avançar") → Informação de Contato ("marque o Responsável: ele recebe
  e-mails e convites") → abas Atividade/Anotações ("registre toda tentativa e o resumo das
  conversas") → Cadência ("inicie a cadência do canal") → botões Ganho/Perdido.
- **atividades:** filtros (hoje, atrasadas) → lista → concluir uma atividade.
- **reunioes:** lista de reuniões → entrar na sala de vídeo → avaliação da reunião.
- **ligacoes:** lista de ligações → gravação/transcrição → avaliação da ligação.
- **clientes_pessoas:** busca de clientes → ficha do cliente → Pessoas ("o mesmo contato
  pode estar em vários negócios").
- **consulta_cnpj:** campo de CNPJ → resultado → pedido de liberação quando o CNPJ está
  travado.
- **gamificacao:** pontuação → ranking → badges.
- **transferencias:** pedir transferência de um card → acompanhar a aprovação.

O conteúdo exato de cada balão é escrito no plano do Pacote 3, depois de olhar cada tela.

### 3.6 Biblioteca

**driver.js** (MIT, sem dependências, leve): escurece a tela, destaca o elemento e mostra o
balão com Voltar/Próximo. O destaque ganha borda tracejada via CSS próprio. Alternativa,
se a biblioteca não servir: componente próprio com overlay + `getBoundingClientRect`.
A API exata da biblioteca é conferida na documentação atual antes do plano.

### 3.7 Links para o Docs.hs

- Item **"Central de Conhecimento"** no menu lateral, abre o Docs.hs em nova aba.
- Botão **"?"** na barra do topo, com menu: "Refazer o tour desta tela" e "Abrir a Central
  de Conhecimento".
- URL em variável de ambiente do front: `VITE_DOCS_URL` — link direto para a página do
  playbook no Docs.hs: **`https://docshs.healthsafetytech.com/playbook`** (recebido em 16/12/2026; o Docs.hs pede login e depois cai
  na página). Sem a variável, o item e o link não aparecem.

### 3.8 Testes

- Endpoint de concluir tela: marca a data; tela fora da lista → 422; todas as telas da lista concluídas → `tour_pendente=false` e `tour_concluido_em`. Lista por role (SDR × demais).
- Cadastro: criar SDR/vendedor marca `tour_pendente` por padrão; campo volta nas respostas
  de `/users/me`, lista de usuários e login.
- Frontend: type-check + teste manual no homo com um usuário de teste marcado.

---

## Pacote 4 — Painel da etapa (cadência)

### 4.1 O que muda no painel

Quando o card tem cadência **ativa** (`card_cadences.status = "active"`):
- Linha nova, recolhido: **"Cadência Outbound · passo 6 de 16 · dia útil 5 de 13"**.
- Expandido: **sequência completa** dos passos do template — dia, canal (tipo de
  atividade), título — cada um marcado **feito** (ordem < atual), **atual** ou **a fazer**.
  A descrição do passo ganha botão Copiar (os passos não têm modelo de mensagem ligado; a
  descrição é o texto do passo).
- **Próximo passo** (primeira linha do painel), nesta ordem:
  1. cadência ativa → passo atual (dia, canal, título) e data da tarefa pendente;
  2. sem cadência → a atividade aberta mais próxima do vencimento;
  3. sem nada → o `resumo` da guia da etapa, com atalho "Iniciar cadência".

### 4.2 Dia útil

`dia útil X` = dias úteis entre `card_cadences.started_at` e hoje, +1. `de N` = maior
`day_offset` dos passos do template.

**Ponto a decidir antes do plano do Pacote 4:** o `day_offset` é documentado como "dias
úteis desde o início", mas `cadence_service._create_task_for_step` soma o `day_offset` a
partir de **agora** (quando o passo anterior foi concluído). Se os templates foram
cadastrados com dias absolutos (1, 3, 5, 7…), as tarefas estão escorregando. O plano do
Pacote 4 começa medindo isso nos templates e nas tarefas reais, e só depois define a
conta do "dia útil".

### 4.3 API e testes

O `GET /cards/{card_id}/guia-etapa` ganha `cadencia: {nome, passo_atual, total_passos,
dia_util, total_dias, passos: [{ordem, dia, canal, titulo, descricao, situacao}]}` e
`proximo_passo: {origem: "cadencia"|"atividade"|"guia", texto, data}`.
Testes do cálculo de situação dos passos, do dia útil e da ordem do próximo passo.

---

## Fora deste design (futuro)

- Painel para os boards de Serviços (explicação do fluxo guardada) e de Parcerias.
- Dicas "?" nos campos (Tem Pessoas para Manusear?, Tem Implementação?, Canal -
  Detalhamento, Data esperada de fechamento, Produto) e nas janelas Perdido/Ganho/Clonar,
  com o "quando usar" de cada motivo de perda.
- Alertas no sino: prazo da etapa vencido, cadência concluída sem resposta, card movido
  por automação.
- Aviso ao tentar arrastar o card no kanban.
- Registro de uso do painel (aberturas, cliques em Copiar).
- Pendências de processo do documento (ICP, Serviços) — dependem do CEO e do time de
  Serviço.

## Pontos em aberto

1. ~~Texto de Qualificação~~ — aprovado em 14/12/2026 (1.7).
2. ~~Modo de obrigar o tour~~ — decidido em 14/12/2026: insistir sem bloquear, com lista de telas e progresso (3.1–3.4).
3. ~~Endereço do Docs.hs~~ — recebido em 16/12/2026: `https://docshs.healthsafetytech.com/playbook` (3.7). Vai no build arg
   `VITE_DOCS_URL` do front no Easypanel (homo e produção).
4. **Pacote 4:** medir o `day_offset` das cadências antes de fechar a conta do "dia útil"
   (4.2).
