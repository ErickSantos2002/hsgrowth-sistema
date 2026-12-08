# Vários contatos por card (Vendas) — Design

**Data:** 07/12/2026
**Escopo:** boards de Vendas (Prospecção — board 6 — e Aquisição — board 7).
Serviço e Cobrança continuam com uma pessoa só (fica para depois).

## Problema

O card de Vendas aceita uma única pessoa de contato (`cards.person_id`). Quando quem
conversa com o vendedor muda, o vendedor troca a pessoa vinculada ou — pior — só
sobrescreve o telefone/e-mail da pessoa antiga. Resultado: o cadastro diz "João", mas
quem atende é a Maria; o histórico de quem foi contato se perde; e-mails e convites de
reunião vão para a pessoa errada.

## Objetivo

- Um card pode ter **várias pessoas** (Pessoa 1, Pessoa 2, Pessoa 3…), cada uma com o
  cadastro completo que já existe (até 4 e-mails, 6 telefones, redes sociais).
- Cada pessoa tem um check **Responsável**: quem de fato conduz o processo pela empresa.
  Pode haver mais de um.
- Para ir para **Agendado** é obrigatório ter ao menos 1 responsável com dados completos.
- E-mails, convites e lembretes de reunião vão para os responsáveis.
- O discador (API4COM) passa a ser: escolher a pessoa → escolher o número.

## Decisões tomadas no brainstorming

| Tema | Decisão |
|---|---|
| Boards | Só Vendas por enquanto |
| Trava do Agendado | ≥ 1 responsável; **todos** os responsáveis com nome, e-mail, cargo e área |
| Sem responsável marcado | E-mails/convites vão para a **Pessoa 1** |
| Cards existentes | A pessoa atual vira Pessoa 1, **já marcada como responsável** |
| Do Agendado em diante | Não pode ficar sem responsável (não desmarca/desvincula o último) |
| Tela | Lista compacta; clica na pessoa para expandir os detalhes |
| Armazenamento | Tabela nova + `cards.person_id` mantido e sincronizado ("pessoa principal") |

## 1. Dados

### Tabela nova `card_persons`

| coluna | tipo | observação |
|---|---|---|
| `id` | int PK | |
| `card_id` | int FK `cards.id` | `ondelete=CASCADE`, index |
| `person_id` | int FK `persons.id` | `ondelete=CASCADE`, index |
| `position` | int | ordem na lista: 1, 2, 3… (sem buracos) |
| `is_responsible` | bool | default `false` |
| `created_at` | datetime | |
| `created_by_id` | int FK `users.id` | `ondelete=SET NULL`, nullable |

Restrição única `(card_id, person_id)`: a mesma pessoa não entra duas vezes no card.

Model `app/models/card_person.py` (`CardPerson`), com `relationship` para `Person`.
`Card` não ganha relationship: as consultas ficam no repository e a exclusão de card é
coberta pelo `ondelete=CASCADE` do banco.

### `cards.person_id` = pessoa principal (derivado)

Continua existindo e continua sendo lido por todo o sistema, mas **só é gravado pela
função de sincronismo**:

> **pessoa principal = primeiro responsável na ordem da lista; sem responsável, a
> Pessoa 1; sem ninguém na lista, `NULL`.**

É chamada ao fim de toda operação que muda a lista (vincular, desvincular, reordenar,
marcar, desmarcar) e nos caminhos de criação. Com isso, os ~26 pontos do backend que leem
`card.person_id` (proposta "Aos cuidados de", webhooks, automações, exportação,
`CardResponse.person_*`, relatórios) passam a seguir a regra "primeiro responsável" sem
alteração.

### Migration (aditiva)

`AAAA_MM_DD_HHMM-<rev>_card_persons.py`:
1. Cria `card_persons`.
2. Para todo card com `person_id` não nulo, insere `(card_id, person_id, position=1,
   is_responsible=true)`. Feito em SQL (`INSERT … SELECT`), funciona para cards de
   qualquer board de Vendas (inclusive excluídos — não faz mal).

Não remove nem altera coluna existente → pode ser aplicada antes do deploy do código.
`downgrade` só faz `drop_table`.

## 2. Backend — serviço e API

### Repository `card_person_repository.py`

Consultas: listar por card (ordenado), buscar vínculo, inserir, remover, renumerar
posições, contar responsáveis, listar responsáveis.

### Service `card_person_service.py` (`CardPersonService`)

Única porta de entrada para mexer na lista. Operações:

| método | efeito |
|---|---|
| `listar(card_id)` | pessoas do card, em ordem, com `is_responsible` |
| `vincular(card_id, person_id, user)` | entra no fim da lista, sem check. 409 se já está no card |
| `desvincular(card_id, person_id, user)` | remove e renumera. Bloqueio do último responsável (ver §3) |
| `marcar_responsavel(card_id, person_id, valor, user)` | liga/desliga o check. Bloqueio ao desligar o último |
| `mover(card_id, person_id, direcao, user)` | troca de posição com o vizinho (`"subir"`/`"descer"`) |
| `copiar(origem_id, destino_id, user)` | copia a lista inteira (com checks) — usado em reabrir/clonar |
| `sincronizar_principal(card)` | recalcula `cards.person_id` |
| `destinatarios(card)` | responsáveis em ordem; sem responsável, `[Pessoa 1]`; sem ninguém, `[]` |

Cada operação que muda algo registra atividade no card (ver §3). Não há publicação no
tempo real: o `realtime` só tem evento de "card movido"; quem estiver com o card aberto vê
a mudança ao recarregar (como já acontece hoje com o contato).

**Card antigo / criado pelos caminhos antigos:** se `cards.person_id` estiver preenchido e
essa pessoa não estiver na lista, `listar` a adiciona no fim (sem check) na primeira
leitura. Isso cobre `create_card`, importação, integração e qualquer outro caminho que só
grave `person_id`, sem precisar mexer em cada um.

### Endpoints (`app/api/v1/endpoints/cards.py`)

Todos com `require_not_viewer()` + as checagens de acesso ao card já usadas em
`link_person_to_card`:

- `GET    /cards/{card_id}/persons`
- `POST   /cards/{card_id}/persons` — body `{person_id}`
- `DELETE /cards/{card_id}/persons/{person_id}`
- `PATCH  /cards/{card_id}/persons/{person_id}` — body `{is_responsible?: bool, mover?: "subir"|"descer"}`

Resposta: a lista atualizada (`CardPersonResponse`: `person_id`, `position`,
`is_responsible` e o objeto `person` completo).

### Compatibilidade com o que já grava `person_id`

| caminho | comportamento novo |
|---|---|
| `POST /cards/{id}/person` (link antigo) | `vincular` (se não estiver) — **não** remove os outros |
| `DELETE /cards/{id}/person` (unlink antigo) | desvincula a **pessoa principal** |
| `create_card` com `person_id` (CardModal, API) | vira Pessoa 1, sem check (pela adoção em `listar`) |
| `card_import_service` (planilha) | idem |
| `integration_card_service` (inbound) | idem |
| `reopen_card` / `clone_card` | `copiar` a lista do card original (com checks) |

`CardUpdate` não tem `person_id` — nada a fazer.

**Exclusão de pessoa** (`person_service.delete_person`, hard delete): antes de excluir,
guarda os cards em que ela está; depois, renumera as posições e roda
`sincronizar_principal` em cada um. (Sem isso o `SET NULL` de `cards.person_id`
deixaria o card sem principal mesmo tendo outras pessoas.) A exclusão **não** respeita o
bloqueio do último responsável — é uma ação do cadastro de Pessoas, não do card.

### Leituras que precisam olhar a lista inteira

- **Filtro `person_id` na listagem de cards** (`card_service` / `card_repository`):
  passa a achar o card se a pessoa estiver **em qualquer posição** (`EXISTS` em
  `card_persons`), não só como principal.
- **Token de agente** (`deps.exigir_card_aberto_do_dono_se_agente`): a pessoa conta como
  "ligada ao card" se estiver em `card_persons`, não só em `Card.person_id`.

Busca global e relatórios customizados continuam pela pessoa principal (fora do escopo).

## 3. Regras

### Trava Lead Novo → Prospecção (`card_service._validate_stage_advancement`)

"contato vinculado ao negócio" passa a significar **≥ 1 pessoa em `card_persons`**.

### Trava Conectado → Agendado (mesmo método, bloco `source_index >= 2`)

Substitui a checagem da pessoa única por:
- sem responsável → falta `"ao menos 1 contato marcado como responsável"`;
- para **cada** responsável, faltando nome / e-mail (qualquer dos 4) / cargo / área →
  `"e-mail do contato (Maria Souza)"`, `"cargo do contato (Maria Souza)"` etc.

O restante da trava (produto, nota, vendedor, implementação…) não muda.

### Não ficar sem responsável

Ao **desmarcar** ou **desvincular** a pessoa que é o **último** responsável, se o card
estiver em:
- board 6, listas **Reagendamento** ou **Agendado** (por posição: índices 3 e 4, mesma
  convenção do `_validate_stage_advancement` — ver memória "regras board por posição"), ou
- qualquer lista do board 7 **que não seja** de perda (`is_lost_stage`/"perdido") —

→ 422 `"Marque outro responsável antes de remover este."`

Em Negócio Perdido e nas etapas antes de Agendado, não há bloqueio. Admin **não** tem
bypass (a regra protege o envio de convites, não é uma trava de funil).

### Histórico

Atividade no card (mesmo mecanismo das demais atividades de Vendas) para:
- `"Pessoa Maria Souza vinculada"`
- `"Pessoa João Silva desvinculada"`
- `"Maria Souza marcada como responsável"` / `"… desmarcada como responsável"`

Reordenar **não** gera atividade (ruído).

## 4. E-mails, convites e lembretes

Tudo passa a usar `CardPersonService.destinatarios(card)`.

**Convite de reunião — sugestão** (`app/services/reunioes/convidados.py`,
`sugerir_convidados`), na ordem:
1. Vendedor — marcado.
2. Para cada destinatário: e-mail principal¹ — **marcado**; os outros e-mails —
   desmarcados. Rótulo: `"Maria Souza (principal)"`, `"Maria Souza (comercial)"`…
3. Pessoas do card que não são destinatárias: e-mail principal¹ — desmarcado.
4. E-mail da empresa — desmarcado.

Sem repetir endereço (como hoje).

¹ *e-mail principal* = primeiro preenchido entre `email`, `email_commercial`,
`email_personal`, `email_alternative`.

**Lembretes / reenvio / criação do evento no Teams**
(`notificacoes/lembrete_reuniao.py`, `card_tasks.py` ~1062 e ~1553): já usam
`task.invited_emails` quando existe — **não muda**. O fallback (sem lista salva) troca
"e-mails da pessoa única" por "e-mails dos destinatários" (os 3 primeiros campos de
e-mail de cada um, como hoje para a pessoa única).

**Enviar e-mail pelo card** (`EmailSection.tsx`): o "Para" vem com o **e-mail principal
de cada destinatário**. A tela recebe a lista de destinatários do backend em vez de
buscar a pessoa pelo `personId`. `{{nome_contato}}` = nome da pessoa principal.

## 5. Frontend

### `ContactSection.tsx` (CardDetails) — lista compacta

```
Informação de contato                     [+ Vincular] [+ Cadastrar]
▼ Pessoa 1 · João Silva · Gerente de RH     ☑ Responsável  📞  ⋮
    (e-mails, telefones e redes — visual de hoje)
▶ Pessoa 2 · Maria Souza · Compras          ☑ Responsável  📞  ⋮
▶ Pessoa 3 · Carlos Lima · Diretor          ☐ Responsável  📞  ⋮
```

- Linha: "Pessoa N", nome, cargo, check Responsável, 📞 (números só dessa pessoa),
  ⋮ (Subir, Descer, Editar pessoa, Desvincular).
- Abre expandido o primeiro responsável (ou a Pessoa 1).
- Vincular / Cadastrar adicionam ao fim da lista (não substituem).
- Erros do backend (último responsável, pessoa repetida) aparecem com `showError`.
- O bloco de detalhes de uma pessoa (hoje inline em `ContactSection`) vira componente
  próprio (`PessoaDetalhes.tsx`) para a seção não crescer demais.
- `personService` ganha `listCardPersons`, `addCardPerson`, `removeCardPerson`,
  `updateCardPerson`.

### Discador compartilhado

Componente novo `SeletorLigacao.tsx` (modal "Para quem ligar?") + helper
`numerosDaPessoa(person)` que devolve os 6 telefones com rótulo
(Principal, WhatsApp, Comercial, Alternativo, Extra 1, Extra 2).

- Pessoas em blocos, responsáveis primeiro; clicou no número, liga.
- Se o conjunto tiver **1 número**, liga direto (sem modal), como hoje.
- Aberto pelo 📞 de uma linha → só os números daquela pessoa.

Substitui a montagem de números duplicada em:
- `pages/CardDetails.tsx` (`handleQuickCall` + modal de número);
- `components/cardDetails/FocusSection.tsx` (2 pontos);
- `hooks/useActivityActions.ts` / `components/activities/FocusModeCard.tsx` (Modo Foco —
  hoje só enxerga 3 dos 6 números).

O título da atividade automática continua `"Ligação <primeiro nome>"`, com o nome da
pessoa escolhida.

### Fora do escopo

- Serviço/Cobrança (`ServiceCardDetails`, `ServiceActivityTab`, `ServiceCardModal`).
- Card no kanban: segue mostrando só a pessoa principal.
- `CardModal` (criar card): continua com uma pessoa (vira Pessoa 1, sem check).
- `ProposalModal`: já escolhe a pessoa; o padrão continua sendo a pessoa principal.
- GestorHS e webhooks: seguem com a pessoa principal.

## 6. Testes

Backend (`backend/tests/unit/`, SQLite em memória, rodando no container):
- sincronismo da principal: marcar/desmarcar/reordenar/desvincular/lista vazia;
- `vincular` repetido → 409;
- trava Lead Novo (sem pessoa / com pessoa) e trava Agendado (sem responsável;
  responsável incompleto — mensagem com o nome; dois responsáveis completos passa);
- bloqueio do último responsável em Agendado e no board 7; liberado em Perdido e antes
  de Agendado;
- `destinatarios` e `sugerir_convidados` (com e sem responsável);
- link/unlink antigos e `create_card`/`reopen`/`clone` mantendo a lista;
- filtro `person_id` achando o card pela Pessoa 2;
- excluir a pessoa principal do cadastro → a próxima vira principal.

A cópia de dados da migration é SQL simples; conferir com um SELECT de contagem no banco
(somente leitura) depois de aplicar em homo.

Frontend: sem testes automatizados; `npm run type-check` + `npm run build` e teste manual
no homo (lista, check, trava do Agendado, discador nos 4 pontos, e-mail, convite).

## 7. Deploy

1. Migration aditiva — pode ir antes do código.
2. API + front juntos (o front novo depende dos endpoints novos).
3. Versão nos 3 lugares (CHANGELOG, ChangelogModal, rodapé) no commit de release.
