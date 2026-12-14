# Playbook (Vendas) — Pacote 2: Painel da etapa (checagem) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** No painel da etapa (Pacote 1), trocar o "Para avançar" por uma lista ✅/❌ com os requisitos que o CRM cobra para passar à próxima etapa, mostrar "X de Y dias úteis na etapa" e uma faixa vermelha quando o card passou do prazo.

**Architecture:** `CardService.checklist_de_avanco(card)` passa a ser a **fonte única** dos requisitos de cada passagem (`[{texto, ok}]`, sem levantar erro). `_validate_stage_advancement` mantém as mesmas regras de transição e monta os **mesmos** 422 a partir dos itens `ok=False`. Antes de refatorar, uma suíte de caracterização congela as mensagens de hoje. Os dias na etapa vêm da linha aberta de `card_list_history` (fallback `card.created_at`), contados por `dias_uteis_entre`. `GuiaEtapaService.guia_do_card` (Pacote 1) chama o `CardService` por import tardio e devolve `checklist`, `dias_na_etapa` e `prazo_vencido` no mesmo `GET /cards/{id}/guia-etapa`. No front, `PainelEtapaView` aceita esses campos como opcionais (a pré-visualização de Configurações continua sem eles).

**Tech Stack:** FastAPI, SQLAlchemy, Pydantic v2, pytest (SQLite em memória); React 19 + TypeScript + Tailwind, lucide-react, axios.

**Spec:** `docs/superpowers/specs/2026-12-14-playbook-vendas-design.md` (seção "Pacote 2 — Painel da etapa (checagem)").

**Pré-requisito:** Pacote 1 implementado (`docs/superpowers/plans/2026-12-14-playbook-pacote-1-painel-texto.md`, Tasks 1–6). Este plano altera arquivos criados lá: `backend/app/schemas/guia_etapa.py`, `backend/app/services/guia_etapa_service.py`, `backend/tests/unit/test_guia_etapa.py`, `frontend/src/services/guiaEtapaService.ts`, `frontend/src/components/cardDetails/PainelEtapa.tsx`. **Sem migration.**

**Convenções do projeto (ler antes):**
- Branch: `feat/playbook-vendas` (a mesma do Pacote 1). Um commit por task, mensagem conventional **sem acentos**, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (usar `git commit -F - <<'EOF'`). **Perguntar ao usuário antes de cada commit**, salvo liberação explícita.
- Testes rodam no container local (SQLite em memória, não toca banco):
  `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider`
  Nunca passar o mesmo arquivo duas vezes. Testes com a fixture `client` levam ~55 s cada.
- **Nunca** rodar `alembic upgrade` no container local (aponta para o banco de produção). Este pacote não tem migration.
- Front: `cd frontend && npm run type-check` (usa o tsconfig raiz).
- Board 6 e 7 usam regras por **posição** da lista (índice na ordem de `position`). Não reordenar listas.

---

## Decisões deste plano

1. **Texto do item = texto da trava.** Para os requisitos que hoje entram numa lista `missing` (board 6 cumulativo e Diagnóstico e Proposta → Negociação), o `texto` do item é **exatamente** a string que a trava usa hoje; a trava junta os `texto` dos itens `ok=False` com o mesmo separador (`, ` no board 6, `; ` no board 7). Assim a mensagem não muda.
2. **Passagens de um item só** (Reagendamento → Agendado e Reunião Agendada → Qualificação) têm um texto curto no checklist, e a trava continua levantando a **frase fixa de hoje** quando o item está `ok=False`.
3. **Pendências de pessoas** (`CardPersonService.pendencias_lead_novo` / `pendencias_agendado`, que devolvem `List[str]`): se a lista vier **vazia**, entra **um** item ok (`"contato vinculado ao negócio"` / `"contatos responsáveis com nome, e-mail, cargo e área"`); se vier com pendências, entra **um item `ok=False` por pendência**, com o texto da pendência (ex.: `"e-mail do contato (Maria Souza)"`).
4. **Empresa:** sem empresa vinculada, o checklist mostra só `"empresa vinculada ao negócio"` ❌ (como a trava de hoje, que não cobra nome/tipo/segmento/colaboradores/status sem empresa). Com empresa, entra `"empresa vinculada ao negócio"` ✅ e os itens de nome, tipo de relacionamento, segmento (a partir de Prospecção) e colaboradores/status (a partir de Conectado). Mostrar esses itens ❌ sem empresa mudaria a mensagem do 422 — fora do escopo.
5. **Aguardando Pedido** mostra o requisito do Ganho (`card.modality`). Esse item é **só de exibição**: a trava do Ganho continua em `move_card` (400, vale inclusive para admin), sem mudança.
6. **Etapas sem requisito** (Agendado, Qualificação, Negociação, terminais, boards fora de 6/7): checklist vazio; o painel mostra só o texto livre de "Para avançar".
7. **Dias úteis:** conta os dias de **segunda a sexta** depois da data de entrada até a data de hoje (inclusive). Entrou hoje = 0; entrou na sexta e hoje é segunda = 1. Datas em UTC naive, como `card_list_history.entered_at` (gravado com `utcnow`) e como os selos "Parado" (`business_days_ago`). `prazo_vencido = prazo_dias is not None and dias_na_etapa > prazo_dias`.
8. **Admin/gerente** continuam passando por cima das travas (`move_card` não chama `_validate_stage_advancement` para eles — sem mudança), mas recebem o mesmo checklist no painel.

---

## Mapa de arquivos

| Arquivo | Ação | Responsabilidade |
|---|---|---|
| `backend/tests/unit/test_checklist_avanco.py` | criar | caracterização das travas + testes do checklist |
| `backend/app/schemas/guia_etapa.py` | alterar | `ItemChecklist`; campos novos em `GuiaEtapaResponse` |
| `backend/app/services/card_service.py` | alterar | textos do checklist, `checklist_de_avanco` e helpers; `_validate_stage_advancement` passa a usar o checklist |
| `backend/app/utils/business_days.py` | alterar | `dias_uteis_entre` |
| `backend/tests/unit/test_business_days.py` | alterar | testes de `dias_uteis_entre` |
| `backend/app/repositories/card_repository.py` | alterar | `entrada_na_lista_atual` |
| `backend/app/services/guia_etapa_service.py` | alterar | `dias_na_etapa`; `guia_do_card` preenche checklist/dias/prazo |
| `backend/tests/unit/test_guia_etapa.py` | alterar | testes do painel com checagem + endpoint |
| `frontend/src/services/guiaEtapaService.ts` | alterar | tipos `ItemChecklist`, `ChecagemEtapa` |
| `frontend/src/components/cardDetails/PainelEtapa.tsx` | alterar | lista ✅/❌, contador de dias, faixa vermelha, recarregar |
| `frontend/src/pages/CardDetails.tsx` | alterar | passar `versao={card}` ao painel |
| `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx` | alterar | release |

---

### Task 1: Congelar as travas de hoje (testes de caracterização)

Nenhum código de produção muda nesta task. Os testes descrevem o comportamento **atual** de `CardService._validate_stage_advancement` (`backend/app/services/card_service.py:1200-1611`) e têm de passar **antes** da refatoração. Eles são a garantia de que as Tasks 2 e 3 não mexeram na regra.

**Files:**
- Create: `backend/tests/unit/test_checklist_avanco.py`

- [ ] **Step 1: Escrever os testes**

Criar `backend/tests/unit/test_checklist_avanco.py`:

```python
"""
Checklist de avanço (Playbook no CRM, Pacote 2) e as travas de etapa de Vendas.

TestTravaCongelada fixa as mensagens de HOJE de CardService._validate_stage_advancement.
Foi escrita antes da refatoração e não pode mudar: se um teste dela quebrar, a regra mudou.
TestChecklist cobre CardService.checklist_de_avanco (a mesma fonte de requisitos).
"""
from datetime import datetime

import pytest
from fastapi import HTTPException

from app.models.attachment import Attachment
from app.models.card_note import CardNote
from app.models.card_product import CardProduct
from app.models.card_task import CardTask, TaskType
from app.models.client import Client
from app.models.person import Person
from app.models.product import Product
from app.services.card_person_service import CardPersonService
from app.services.card_service import CardService
from tests.unit.test_card_pessoas import COMPLETA, _card, _pessoa, listas  # noqa: F401  (fixture e helpers)

EVIDENCIA = (
    "evidência de contato efetivo (ligação VOIP, tarefa de ligação, WhatsApp ou e-mail "
    "marcada como feita, ou nota com ao menos 20 caracteres)"
)
LEAD_NOVO = [
    "contato vinculado ao negócio",
    "canal de aquisição",
    "canal de aquisição - detalhamento",
    "tipo de negócio",
]
EMPRESA = [
    "empresa vinculada ao negócio",
    "nome da empresa",
    "tipo de relacionamento da empresa",
    "segmento da empresa",
]
AGENDADO_SEM_NADA = [
    "ao menos 1 contato marcado como responsável",
    "ao menos 1 produto vinculado ao negócio",
    "nota com ao menos 20 caracteres descrevendo o problema identificado",
    "vendedor responsável vinculado ao negócio",
    "implementação (negócio)",
    "se tem pessoas para manusear (negócio)",
]
DIAGNOSTICO = [
    "anexar a Proposta Comercial em PDF (seção 'Resumo' do card)",
    "criar uma tarefa de follow-up pendente no card",
    "preencher a Data esperada de fechamento (seção 'Resumo' do card)",
]


def _erro(db, card, origem, destino) -> HTTPException:
    with pytest.raises(HTTPException) as erro:
        CardService(db)._validate_stage_advancement(card, origem, destino)
    return erro.value


def _passa(db, card, origem, destino):
    CardService(db)._validate_stage_advancement(card, origem, destino)  # não pode levantar


def _tarefa(db, card, tipo, concluida=False):
    db.add(CardTask(card_id=card.id, title="Tarefa", task_type=tipo, is_completed=concluida))
    db.commit()


def _produto(db, card, nome):
    produto = Product(name=nome, unit_price=1)
    db.add(produto)
    db.flush()
    db.add(CardProduct(card_id=card.id, product_id=produto.id, unit_price=1))
    db.commit()


def _proposta(db, card):
    db.add(Attachment(
        card_id=card.id, filename="p.pdf", original_filename="Proposta.pdf", file_size=10,
        mime_type="application/pdf", storage_path="cards/1/p.pdf", attachment_type="proposal",
    ))
    db.commit()


def _completo(db, lista, user, nota=True):
    """Card que cumpre TODAS as travas de Prospecção, até Conectado → Agendado."""
    card = _card(db, lista)
    pessoas = CardPersonService(db)
    ana = _pessoa(db, "Ana", **COMPLETA)
    pessoas.vincular(card, ana.id, user)
    pessoas.marcar_responsavel(card, ana.id, True, user)
    empresa = Client(
        name="Acme", relationship_type="Prospect", sector="Indústria",
        employee_count="100 a 500", commercial_activity="Ativo",
    )
    db.add(empresa)
    db.flush()
    card.client_id = empresa.id
    card.acquisition_channel = "Inbound"
    card.acquisition_channel_detail = "Site"
    card.deal_type = "Nova Venda"
    card.assigned_to_id = user.id
    card.has_implementation = 0
    card.has_personnel = 1
    if nota:
        db.add(CardNote(card_id=card.id, user_id=user.id, content="Cliente não faz controle de álcool hoje."))
    db.commit()
    _produto(db, card, "Bocal")
    return card


class TestTravaCongelada:

    def test_lead_novo_sem_nada(self, db, listas):
        p = listas["prospeccao"]
        erro = _erro(db, _card(db, p[0]), p[0], p[1])
        assert erro.status_code == 422
        assert erro.detail == f"Para avançar para 'Prospecção', preencha: {', '.join(LEAD_NOVO)}."

    def test_prospeccao_sem_nada(self, db, listas):
        p = listas["prospeccao"]
        esperado = ", ".join(LEAD_NOVO + ["empresa vinculada ao negócio", EVIDENCIA])
        assert _erro(db, _card(db, p[1]), p[1], p[2]).detail == f"Para avançar para 'Conectado', preencha: {esperado}."

    def test_prospeccao_empresa_incompleta(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _completo(db, p[1], test_salesperson_user)
        empresa = db.get(Client, card.client_id)
        empresa.name = " "
        empresa.relationship_type = None
        empresa.sector = ""
        db.commit()
        assert _erro(db, card, p[1], p[2]).detail == (
            "Para avançar para 'Conectado', preencha: nome da empresa, "
            "tipo de relacionamento da empresa, segmento da empresa."
        )

    def test_prospeccao_evidencia_de_contato(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _completo(db, p[1], test_salesperson_user, nota=False)
        db.add(CardNote(card_id=card.id, user_id=test_salesperson_user.id, content="curta"))
        _tarefa(db, card, TaskType.CALL, concluida=False)  # ligação não feita não conta
        assert _erro(db, card, p[1], p[2]).detail == f"Para avançar para 'Conectado', preencha: {EVIDENCIA}."
        _tarefa(db, card, TaskType.WHATSAPP, concluida=True)
        _passa(db, card, p[1], p[2])

    def test_conectado_sem_nada(self, db, listas):
        p = listas["prospeccao"]
        esperado = ", ".join(LEAD_NOVO + ["empresa vinculada ao negócio", EVIDENCIA] + AGENDADO_SEM_NADA)
        assert _erro(db, _card(db, p[2]), p[2], p[4]).detail == f"Para avançar para 'Agendado', preencha: {esperado}."

    def test_conectado_completo_passa(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        _passa(db, _completo(db, p[2], test_salesperson_user), p[2], p[4])

    def test_conectado_phoebus_exige_reuniao(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _completo(db, p[2], test_salesperson_user)
        _produto(db, card, " Phoebus ")
        assert _erro(db, card, p[2], p[4]).detail == (
            "Para avançar para 'Agendado', preencha: tarefa de reunião no card "
            "(obrigatório pois há o aparelho Phoebus vinculado)."
        )
        _tarefa(db, card, TaskType.MEETING, concluida=True)  # qualquer reunião serve
        _passa(db, card, p[2], p[4])

    def test_conectado_empresa_sem_colaboradores_e_status(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _completo(db, p[2], test_salesperson_user)
        empresa = db.get(Client, card.client_id)
        empresa.employee_count = None
        empresa.commercial_activity = "  "
        db.commit()
        assert _erro(db, card, p[2], p[4]).detail == (
            "Para avançar para 'Agendado', preencha: número de colaboradores da empresa, "
            "status do cliente da empresa."
        )

    def test_reagendamento(self, db, listas):
        p = listas["prospeccao"]
        card = _card(db, p[3])
        msg = (
            "Para avançar para 'Agendado', crie uma nova tarefa de reunião no card "
            "para reagendar o encontro."
        )
        erro = _erro(db, card, p[3], p[4])
        assert erro.status_code == 422 and erro.detail == msg
        _tarefa(db, card, TaskType.MEETING, concluida=True)  # a reunião do No Show, já concluída
        assert _erro(db, card, p[3], p[4]).detail == msg
        _tarefa(db, card, TaskType.MEETING)
        _passa(db, card, p[3], p[4])

    def test_reuniao_agendada(self, db, listas):
        a = listas["aquisicao"]
        card = _card(db, a[0])
        _passa(db, card, a[0], a[1])  # sem reunião pendente, passa
        _tarefa(db, card, TaskType.MEETING)
        erro = _erro(db, card, a[0], a[1])
        assert erro.status_code == 422
        assert erro.detail == (
            "Para avançar para 'Qualificação', a reunião agendada precisa ser concluída "
            "primeiro. Se o lead não compareceu, use o botão 'No Show'."
        )

    def test_diagnostico_sem_nada_e_parcial(self, db, listas):
        a = listas["aquisicao"]
        card = _card(db, a[2])
        assert _erro(db, card, a[2], a[3]).detail == (
            f"Para avançar para 'Negociação', é necessário: {'; '.join(DIAGNOSTICO)}."
        )
        card.due_date = datetime(2027, 1, 15)
        db.commit()
        assert _erro(db, card, a[2], a[3]).detail == (
            f"Para avançar para 'Negociação', é necessário: {'; '.join(DIAGNOSTICO[:2])}."
        )

    def test_diagnostico_completo_passa(self, db, listas):
        a = listas["aquisicao"]
        card = _card(db, a[2])
        card.due_date = datetime(2027, 1, 15)
        db.commit()
        _proposta(db, card)
        _tarefa(db, card, TaskType.FOLLOW_UP)
        _passa(db, card, a[2], a[3])

    def test_voltar_e_etapas_sem_trava_passam(self, db, listas):
        p, a = listas["prospeccao"], listas["aquisicao"]
        _passa(db, _card(db, p[1]), p[1], p[0])
        _passa(db, _card(db, p[2]), p[2], p[1])
        _passa(db, _card(db, p[4]), p[4], p[2])
        _passa(db, _card(db, a[1]), a[1], a[2])  # Qualificação → Diagnóstico: sem requisito
        _passa(db, _card(db, a[3]), a[3], a[4])  # Negociação → Aguardando Pedido: sem requisito
        _passa(db, _card(db, a[2]), a[2], a[1])
        _passa(db, _card(db, a[4]), a[4], a[3])

    def test_transicoes_continuam_iguais(self, db, listas):
        p, a = listas["prospeccao"], listas["aquisicao"]
        erro = _erro(db, _card(db, p[0]), p[0], p[2])
        assert erro.status_code == 403
        assert erro.detail == "Transição não permitida. De 'Lead Novo', os destinos permitidos são: 'Prospecção'."
        # Board 7 passa primeiro pela regra genérica ("só uma etapa por vez")
        erro = _erro(db, _card(db, a[0]), a[0], a[2])
        assert erro.status_code == 403
        assert erro.detail == "Não é permitido pular etapas. Avance o negócio para a próxima etapa: 'Qualificação'."
```

- [ ] **Step 2: Rodar no código atual e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_checklist_avanco.py -q -p no:cacheprovider`
Expected: `14 passed`

Se algum falhar, **o teste está errado, não o código**: ajustar a string esperada para a que o código de hoje produz (a ideia é congelar o comportamento atual) e anotar a diferença no PR.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add backend/tests/unit/test_checklist_avanco.py
git commit -F - <<'EOF'
test(playbook): congela as mensagens das travas de etapa de Vendas

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: `ItemChecklist` + `CardService.checklist_de_avanco`

Nesta task o checklist nasce **ao lado** da trava (lógica temporariamente duplicada); a Task 3 faz a trava usá-lo.

**Files:**
- Modify: `backend/app/schemas/guia_etapa.py` (logo depois da classe `GuiaEtapaExtra`)
- Modify: `backend/app/services/card_service.py` (import depois da linha 20 `from app.schemas.field import ...`; constantes entre `get_automation_service` (linhas 27–29) e `class CardService:` (linha 32); métodos novos logo antes de `    def _validate_stage_advancement(` (linha 1200))
- Test: `backend/tests/unit/test_checklist_avanco.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_checklist_avanco.py`:

```python
def _itens(db, card):
    return [(i.texto, i.ok) for i in CardService(db).checklist_de_avanco(card)]


def _todos(textos, ok):
    return [(t, ok) for t in textos]


RESPONSAVEIS_OK = "contatos responsáveis com nome, e-mail, cargo e área"
REAGENDAMENTO = "nova tarefa de reunião pendente no card (reagendamento)"
REUNIAO_CONCLUIDA = "reunião concluída (nenhuma tarefa de reunião pendente no card)"
GANHO = '"É venda ou locação?" preenchido no Resumo (exigido para marcar Ganho)'
PHOEBUS = "tarefa de reunião no card (obrigatório pois há o aparelho Phoebus vinculado)"


class TestChecklist:

    def test_lead_novo(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        assert _itens(db, _card(db, p[0])) == _todos(LEAD_NOVO, False)
        assert _itens(db, _completo(db, p[0], test_salesperson_user)) == _todos(LEAD_NOVO, True)

    def test_prospeccao_sem_nada(self, db, listas):
        card = _card(db, listas["prospeccao"][1])
        assert _itens(db, card) == _todos(LEAD_NOVO + ["empresa vinculada ao negócio", EVIDENCIA], False)

    def test_prospeccao_completo(self, db, listas, test_salesperson_user):
        card = _completo(db, listas["prospeccao"][1], test_salesperson_user)
        assert _itens(db, card) == _todos(LEAD_NOVO + EMPRESA + [EVIDENCIA], True)

    def test_conectado_sem_nada(self, db, listas):
        card = _card(db, listas["prospeccao"][2])
        assert _itens(db, card) == _todos(
            LEAD_NOVO + ["empresa vinculada ao negócio", EVIDENCIA] + AGENDADO_SEM_NADA, False
        )

    def test_conectado_completo(self, db, listas, test_salesperson_user):
        card = _completo(db, listas["prospeccao"][2], test_salesperson_user)
        assert _itens(db, card) == _todos(
            LEAD_NOVO + EMPRESA + [
                EVIDENCIA,
                RESPONSAVEIS_OK,
                "ao menos 1 produto vinculado ao negócio",
                "nota com ao menos 20 caracteres descrevendo o problema identificado",
                "vendedor responsável vinculado ao negócio",
                "implementação (negócio)",
                "se tem pessoas para manusear (negócio)",
                "número de colaboradores da empresa",
                "status do cliente da empresa",
            ],
            True,
        )

    def test_responsavel_incompleto_vira_um_item_por_pendencia(self, db, listas, test_salesperson_user):
        card = _completo(db, listas["prospeccao"][2], test_salesperson_user)
        ana = db.query(Person).filter(Person.name == "Ana").one()
        ana.position = ""
        ana.area = None
        db.commit()
        itens = _itens(db, card)
        assert ("cargo do contato (Ana)", False) in itens
        assert ("área/departamento do contato (Ana)", False) in itens
        assert all(texto != RESPONSAVEIS_OK for texto, _ in itens)

    def test_phoebus(self, db, listas, test_salesperson_user):
        card = _completo(db, listas["prospeccao"][2], test_salesperson_user)
        _produto(db, card, "Phoebus Link")  # acessório: não exige reunião
        assert all("Phoebus" not in texto for texto, _ in _itens(db, card))
        _produto(db, card, "Phoebus")
        itens = _itens(db, card)
        i = itens.index((PHOEBUS, False))
        assert itens[i - 1] == ("ao menos 1 produto vinculado ao negócio", True)
        _tarefa(db, card, TaskType.MEETING)
        assert (PHOEBUS, True) in _itens(db, card)

    def test_reagendamento(self, db, listas):
        card = _card(db, listas["prospeccao"][3])
        assert _itens(db, card) == [(REAGENDAMENTO, False)]
        _tarefa(db, card, TaskType.MEETING)
        assert _itens(db, card) == [(REAGENDAMENTO, True)]

    def test_reuniao_agendada(self, db, listas):
        card = _card(db, listas["aquisicao"][0])
        assert _itens(db, card) == [(REUNIAO_CONCLUIDA, True)]
        _tarefa(db, card, TaskType.MEETING)
        assert _itens(db, card) == [(REUNIAO_CONCLUIDA, False)]

    def test_diagnostico(self, db, listas):
        card = _card(db, listas["aquisicao"][2])
        assert _itens(db, card) == _todos(DIAGNOSTICO, False)
        card.due_date = datetime(2027, 1, 15)
        db.commit()
        _proposta(db, card)
        _tarefa(db, card, TaskType.FOLLOW_UP)
        assert _itens(db, card) == _todos(DIAGNOSTICO, True)

    def test_aguardando_pedido_mostra_o_requisito_do_ganho(self, db, listas):
        card = _card(db, listas["aquisicao"][4])
        assert _itens(db, card) == [(GANHO, False)]
        card.modality = "locacao"
        db.commit()
        assert _itens(db, card) == [(GANHO, True)]

    def test_etapas_sem_requisito(self, db, listas, test_lists):
        p, a = listas["prospeccao"], listas["aquisicao"]
        for lista in (p[4], p[5], a[1], a[3], a[5], a[6]):
            assert _itens(db, _card(db, lista)) == [], lista.name
        assert _itens(db, _card(db, test_lists[0])) == []  # board fora do playbook
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_checklist_avanco.py -q -p no:cacheprovider`
Expected: FAIL — os 12 de `TestChecklist` com `AttributeError: 'CardService' object has no attribute 'checklist_de_avanco'`; os 14 de `TestTravaCongelada` continuam passando.

- [ ] **Step 3: Schema `ItemChecklist`**

Em `backend/app/schemas/guia_etapa.py`, logo depois da classe `GuiaEtapaExtra` (antes de `class GuiaEtapaDados`):

```python
class ItemChecklist(BaseModel):
    """Um requisito da passagem para a próxima etapa — o mesmo que a trava do CRM cobra."""
    texto: str
    ok: bool
```

- [ ] **Step 4: Import e textos fixos em `card_service.py`**

Em `backend/app/services/card_service.py`, logo depois da linha 20 (`from app.schemas.field import CardFieldValueCreate, CardFieldValueResponse`):

```python
from app.schemas.guia_etapa import ItemChecklist
```

Logo depois da função `get_automation_service` (linhas 27–29) e antes de `class CardService:`:

```python
# ── Checklist de avanço (Playbook no CRM, Pacote 2) ──────────────────────────
# Textos dos itens que NÃO são pendência da trava (a trava usa frases próprias
# ou não cobra). Os demais itens usam exatamente o texto da mensagem da trava.
MIN_CARACTERES_NOTA = 20
TEXTO_CONTATO_VINCULADO = "contato vinculado ao negócio"
TEXTO_RESPONSAVEIS_COMPLETOS = "contatos responsáveis com nome, e-mail, cargo e área"
TEXTO_EVIDENCIA_CONTATO = (
    "evidência de contato efetivo (ligação VOIP, tarefa de ligação, "
    "WhatsApp ou e-mail marcada como feita, ou nota com ao menos "
    f"{MIN_CARACTERES_NOTA} caracteres)"
)
TEXTO_REAGENDAMENTO = "nova tarefa de reunião pendente no card (reagendamento)"
TEXTO_REUNIAO_CONCLUIDA = "reunião concluída (nenhuma tarefa de reunião pendente no card)"
TEXTO_MODALIDADE_GANHO = '"É venda ou locação?" preenchido no Resumo (exigido para marcar Ganho)'
```

- [ ] **Step 5: Métodos do checklist**

Em `backend/app/services/card_service.py`, logo antes de `    def _validate_stage_advancement(` (linha 1200):

```python
    # ── Checklist de avanço (Playbook no CRM, Pacote 2) ────────────────────
    # Fonte única dos requisitos de cada passagem para a PRÓXIMA etapa. A trava
    # (_validate_stage_advancement) junta os textos dos itens ok=False na mesma
    # mensagem de antes; o painel da etapa mostra todos com ✅/❌.

    def _listas_do_board(self, board_id: int):
        """Listas do board na ordem do pipeline (regras dos boards 6/7 são por posição)."""
        from app.models.list import List as ListModel

        return (
            self.db.query(ListModel)
            .filter(ListModel.board_id == board_id)
            .order_by(ListModel.position.asc())
            .all()
        )

    def _tem_reuniao_pendente(self, card: Card) -> bool:
        from app.models.card_task import CardTask, TaskType

        return (
            self.db.query(CardTask)
            .filter(
                CardTask.card_id == card.id,
                CardTask.task_type == TaskType.MEETING,
                CardTask.is_completed == False,  # noqa: E712
            )
            .first()
        ) is not None

    def checklist_de_avanco(
        self,
        card: Card,
        source_list=None,
        source_index: Optional[int] = None,
    ) -> List[ItemChecklist]:
        """
        Requisitos da passagem da etapa do card para a PRÓXIMA etapa, cada um com
        {texto, ok}. Nunca levanta erro.

        Sem `source_list`/`source_index`, usa a etapa atual do card. A trava passa
        os dois (já calculados) para não repetir consultas.

        Passagens com requisito (índice = posição da lista no board):
        - Board 6: 0, 1, 2 → cumulativo (Lead Novo, Prospecção, Conectado);
          3 → Reagendamento → Agendado.
        - Board 7: 0 → Reunião Agendada → Qualificação; 2 → Diagnóstico e Proposta
          → Negociação; 4 → Aguardando Pedido → Ganho (só exibição: a trava do
          Ganho fica em move_card).
        Demais etapas e boards: lista vazia.
        """
        if source_list is None:
            source_list = self.list_repository.find_by_id(card.list_id)
            if source_list is None:
                return []
        if source_index is None:
            board_lists = self._listas_do_board(source_list.board_id)
            source_index = next(
                (i for i, l in enumerate(board_lists) if l.id == source_list.id), None
            )
            if source_index is None:
                return []

        if source_list.board_id == 6:
            if source_index in (0, 1, 2):
                return self._checklist_prospeccao(card, source_index)
            if source_index == 3:
                return [ItemChecklist(texto=TEXTO_REAGENDAMENTO, ok=self._tem_reuniao_pendente(card))]
            return []  # Agendado: o card segue para Aquisição fora do pipeline

        if source_list.board_id == 7:
            if source_index == 0:
                return [ItemChecklist(texto=TEXTO_REUNIAO_CONCLUIDA, ok=not self._tem_reuniao_pendente(card))]
            if source_index == 2:
                return self._checklist_diagnostico_proposta(card)
            if source_index == 4:
                return [ItemChecklist(texto=TEXTO_MODALIDADE_GANHO, ok=bool(card.modality))]
            return []

        return []

    def _checklist_prospeccao(self, card: Card, source_index: int) -> List[ItemChecklist]:
        """
        Board 6, CUMULATIVO: etapa 0 cobra o bloco 0; etapa 1, blocos 0+1;
        etapa 2, blocos 0+1+2. A ordem dos itens é a ordem da mensagem da trava
        (não mudar).
        """
        from app.models.client import Client
        from app.models.api4com import CallLog
        from app.models.card_task import CardTask, TaskType
        from app.models.card_note import CardNote
        from app.models.card_product import CardProduct
        from app.models.product import Product
        from app.services.card_person_service import CardPersonService

        itens: List[ItemChecklist] = []
        pessoas_do_card = CardPersonService(self.db)

        def item(texto: str, ok) -> None:
            itens.append(ItemChecklist(texto=texto, ok=bool(ok)))

        def pendencias(faltas: List[str], texto_quando_ok: str) -> None:
            # Uma linha ❌ por pendência; sem pendência, uma linha ✅ só.
            if faltas:
                for falta in faltas:
                    item(falta, False)
            else:
                item(texto_quando_ok, True)

        # ── Etapa 0: Lead Novo → Prospecção ───────────────────────────────
        pendencias(pessoas_do_card.pendencias_lead_novo(card), TEXTO_CONTATO_VINCULADO)
        item("canal de aquisição", (card.acquisition_channel or "").strip())
        item("canal de aquisição - detalhamento", (card.acquisition_channel_detail or "").strip())
        item("tipo de negócio", (card.deal_type or "").strip())
        if source_index < 1:
            return itens

        # ── Etapa 1: Prospecção → Conectado ───────────────────────────────
        # Empresa (vínculo + nome/tipo de relacionamento/segmento) e evidência
        # de contato efetivo (ligação, tarefa de ligação/WhatsApp/e-mail feita ou nota).
        client = None
        if not card.client_id:
            item("empresa vinculada ao negócio", False)
        else:
            item("empresa vinculada ao negócio", True)
            client = self.db.query(Client).filter(Client.id == card.client_id).first()
            if client:
                item("nome da empresa", (client.name or "").strip())
                item("tipo de relacionamento da empresa", (client.relationship_type or "").strip())
                item("segmento da empresa", (client.sector or "").strip())

        has_completed_call = (
            self.db.query(CallLog)
            .filter(CallLog.card_id == card.id, CallLog.status == "completed")
            .first()
        ) is not None
        has_completed_activity = (
            self.db.query(CardTask)
            .filter(
                CardTask.card_id == card.id,
                CardTask.task_type.in_([TaskType.CALL, TaskType.WHATSAPP, TaskType.EMAIL]),
                CardTask.is_completed == True,  # noqa: E712
            )
            .first()
        ) is not None
        notes = self.db.query(CardNote).filter(CardNote.card_id == card.id).all()
        has_valid_note = any(len((n.content or "").strip()) >= MIN_CARACTERES_NOTA for n in notes)
        item(TEXTO_EVIDENCIA_CONTATO, has_completed_call or has_completed_activity or has_valid_note)
        if source_index < 2:
            return itens

        # ── Etapa 2: Conectado → Agendado ─────────────────────────────────
        # Responsáveis completos (o convite vai para todos), produto, reunião se
        # houver o aparelho Phoebus, nota, vendedor, implementação, pessoas para
        # manusear, colaboradores e status do cliente.
        pendencias(pessoas_do_card.pendencias_agendado(card), TEXTO_RESPONSAVEIS_COMPLETOS)

        card_products = (
            self.db.query(CardProduct)
            .join(Product, CardProduct.product_id == Product.id)
            .filter(CardProduct.card_id == card.id)
            .all()
        )
        item("ao menos 1 produto vinculado ao negócio", card_products)

        # Só o APARELHO Phoebus (nome exato, ignorando caixa/espaços) exige reunião;
        # acessórios (bocal, impressora, "phoebus link"...) não contam.
        has_phoebus = any(
            (cp.product.name or "").strip().lower() == "phoebus" for cp in card_products
        )
        if has_phoebus:
            has_meeting_task = (
                self.db.query(CardTask)
                .filter(CardTask.card_id == card.id, CardTask.task_type == TaskType.MEETING)
                .first()
            ) is not None
            item(
                "tarefa de reunião no card (obrigatório pois há o aparelho Phoebus vinculado)",
                has_meeting_task,
            )

        item(
            f"nota com ao menos {MIN_CARACTERES_NOTA} caracteres descrevendo o problema identificado",
            has_valid_note,
        )
        item("vendedor responsável vinculado ao negócio", card.assigned_to_id)
        # Inteiros: null = não respondido; 0 ou 1 = respondido
        item("implementação (negócio)", card.has_implementation is not None)
        item("se tem pessoas para manusear (negócio)", card.has_personnel is not None)
        if client:
            item("número de colaboradores da empresa", (client.employee_count or "").strip())
            item("status do cliente da empresa", (client.commercial_activity or "").strip())
        return itens

    def _checklist_diagnostico_proposta(self, card: Card) -> List[ItemChecklist]:
        """Board 7, Diagnóstico e Proposta → Negociação."""
        from app.models.attachment import Attachment
        from app.models.card_task import CardTask, TaskType

        has_proposal = (
            self.db.query(Attachment)
            .filter(
                Attachment.card_id == card.id,
                Attachment.attachment_type == 'proposal',
                Attachment.deleted_at.is_(None),
            )
            .first()
        ) is not None
        has_pending_followup = (
            self.db.query(CardTask)
            .filter(
                CardTask.card_id == card.id,
                CardTask.task_type == TaskType.FOLLOW_UP,
                CardTask.is_completed == False,  # noqa: E712
            )
            .first()
        ) is not None
        return [
            ItemChecklist(texto="anexar a Proposta Comercial em PDF (seção 'Resumo' do card)", ok=has_proposal),
            ItemChecklist(texto="criar uma tarefa de follow-up pendente no card", ok=has_pending_followup),
            ItemChecklist(
                texto="preencher a Data esperada de fechamento (seção 'Resumo' do card)",
                ok=bool(card.due_date),
            ),
        ]

    def _requisitos_faltando(self, card: Card, source_list, source_index: int) -> List[str]:
        """Textos dos itens do checklist com ok=False (o que a trava cobra)."""
        return [
            i.texto
            for i in self.checklist_de_avanco(card, source_list, source_index)
            if not i.ok
        ]

```

(Observação: hoje a trava consulta a empresa duas vezes, `client` e `client_e2`; aqui é a mesma linha, consultada uma vez. Mesmo resultado.)

- [ ] **Step 6: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `26 passed`

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/schemas/guia_etapa.py backend/app/services/card_service.py backend/tests/unit/test_checklist_avanco.py
git commit -F - <<'EOF'
feat(playbook): checklist de avanco por etapa no CardService

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: A trava passa a usar o checklist (refatoração)

**Files:**
- Modify: `backend/app/services/card_service.py` (método `_validate_stage_advancement` inteiro — hoje linhas 1200–1611; depois da Task 2 ele está mais abaixo: localizar de `    def _validate_stage_advancement(` até a linha antes de `    def move_card(`)
- Test: `backend/tests/unit/test_checklist_avanco.py` (acrescentar)

- [ ] **Step 1: Teste de coerência trava × checklist**

Acrescentar no fim de `backend/tests/unit/test_checklist_avanco.py`:

```python
class TestTravaUsaOChecklist:

    def test_mensagem_e_a_juncao_dos_itens_que_faltam(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _completo(db, p[2], test_salesperson_user)
        card.deal_type = None
        card.has_personnel = None
        db.commit()
        faltando = [texto for texto, ok in _itens(db, card) if not ok]
        assert faltando == ["tipo de negócio", "se tem pessoas para manusear (negócio)"]
        assert _erro(db, card, p[2], p[4]).detail == (
            f"Para avançar para 'Agendado', preencha: {', '.join(faltando)}."
        )
```

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_checklist_avanco.py -q -p no:cacheprovider`
Expected: `27 passed` (já passa: os textos foram copiados da trava; o teste protege a refatoração).

- [ ] **Step 2: Substituir o método**

Trocar o método `_validate_stage_advancement` inteiro por (as regras de **transição** estão copiadas sem mudança; só os blocos de **requisitos** passam a vir do checklist):

```python
    def _validate_stage_advancement(
        self,
        card: Card,
        source_list,
        target_list,
    ) -> None:
        """
        Valida as regras de movimentação de card entre etapas do pipeline.

        Para o board 6 (Prospecção), usa um mapa explícito de transições permitidas,
        pois o fluxo não é estritamente sequencial — "Reagendamento" é uma etapa de
        retorno (populada pelo botão No Show) e não faz parte do avanço normal:

            Lead Novo → Prospecção → Conectado → Agendado (→ board Aquisição)
                                                 ↑
                                          Reagendamento  (retorno via No Show)

        Para outros boards, aplica a regra genérica de "só próxima etapa".

        Os REQUISITOS de cada passagem vêm de checklist_de_avanco — a mesma lista
        que o painel da etapa mostra. Aqui só se decide quando cobrar e qual
        mensagem usar (as mesmas de antes do Playbook).

        Raises:
            HTTPException 403: Se tentar fazer uma transição não permitida
            HTTPException 422: Se os critérios de avanço não estiverem preenchidos
        """
        # Busca todas as listas do board de origem ordenadas por posição
        board_lists = self._listas_do_board(source_list.board_id)

        # Determina os índices de origem e destino no pipeline
        source_index = next(
            (i for i, l in enumerate(board_lists) if l.id == source_list.id), None
        )
        target_index = next(
            (i for i, l in enumerate(board_lists) if l.id == target_list.id), None
        )

        if source_index is None or target_index is None:
            return  # Não conseguiu mapear, deixa passar

        # ── Validação de transição ──────────────────────────────────────────────
        #
        # Board 6: mapa explícito de transições (source_index → [target_indices])
        # Qualquer combinação fora do mapa é bloqueada.
        #
        # Board outros: regra genérica — só pode avançar para a próxima posição.
        # ───────────────────────────────────────────────────────────────────────
        if source_list.board_id == 6:
            # Mapa de transições permitidas por índice de origem no board 6.
            # "Reagendamento" (índice 3) não recebe cards pelo pipeline normal —
            # é populado exclusivamente pelo botão No Show no board de Aquisição.
            # Retorno de uma etapa também é permitido (exceto pular Reagendamento ao voltar).
            allowed_transitions = {
                0: [1],       # Lead Novo      → Prospecção (só avança)
                1: [0, 2],    # Prospecção     → Lead Novo (volta) ou Conectado (avança)
                2: [1, 4],    # Conectado      → Prospecção (volta) ou Agendado (avança)
                3: [4],       # Reagendamento  → Agendado (SDR reagendando após No Show)
                4: [2],       # Agendado       → Conectado (volta, pula Reagendamento pois não é etapa normal)
            }
            allowed = allowed_transitions.get(source_index, [])

            if target_index not in allowed:
                # Indica qual é o destino correto para a etapa de origem
                correct_targets = ", ".join(
                    f"'{board_lists[i].name}'" for i in allowed if i < len(board_lists)
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        f"Transição não permitida. "
                        f"De '{source_list.name}', os destinos permitidos são: {correct_targets}."
                    ),
                )
        else:
            # Regra genérica para outros boards: só uma etapa por vez (avançar ou voltar)
            if abs(target_index - source_index) != 1:
                if target_index < source_index:
                    # Tentou voltar mais de uma etapa
                    prev_list = board_lists[source_index - 1]
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail=(
                            f"Não é permitido pular etapas ao voltar. "
                            f"Retorne o negócio para a etapa anterior: '{prev_list.name}'."
                        ),
                    )
                # Tentou avançar mais de uma etapa
                next_list = board_lists[source_index + 1]
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        f"Não é permitido pular etapas. "
                        f"Avance o negócio para a próxima etapa: '{next_list.name}'."
                    ),
                )

        # ── Requisitos por etapa de origem (CUMULATIVOS no Board 6) ────────────
        # etapa 0 → bloco 0; etapa 1 → blocos 0+1; etapa 2 → blocos 0+1+2.
        # Os itens e a ordem estão em _checklist_prospeccao.
        if source_list.board_id == 6 and source_index in (0, 1, 2) and target_index > source_index:
            faltando = self._requisitos_faltando(card, source_list, source_index)
            if faltando:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Para avançar para '{target_list.name}', preencha: "
                        f"{', '.join(faltando)}."
                    ),
                )

        # Reagendamento → Agendado:
        # o No Show marca a reunião anterior como concluída, então o card chega aqui
        # sem nenhuma task de reunião pendente. O SDR precisa criar uma nova.
        elif source_list.board_id == 6 and source_index == 3:
            if self._requisitos_faltando(card, source_list, source_index):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Para avançar para '{target_list.name}', crie uma nova tarefa "
                        "de reunião no card para reagendar o encontro."
                    ),
                )

        # ── Board 7 — Aquisição ────────────────────────────────────────────────
        # Fluxo sequencial: Reunião Agendada → Qualificação → Diagnóstico e Proposta
        #                   → Negociação → Aguardando Pedido → (Negócio Ganho/Perdido via botões)
        #
        # Transições permitidas (por índice na lista ordenada do board):
        #   0 → 1  Reunião Agendada       → Qualificação
        #   1 → 2  Qualificação           → Diagnóstico e Proposta
        #   2 → 3  Diagnóstico e Proposta → Negociação
        #   3 → 4  Negociação             → Aguardando Pedido
        # Aguardando Pedido, Negócio Ganho e Negócio Perdido são encerrados via botões.
        elif source_list.board_id == 7:
            # Avançar exige os campos da etapa (validados abaixo); VOLTAR 1 etapa é
            # livre (o vendedor pode corrigir um movimento). Ganho/Perdido pelos botões.
            allowed_transitions_b7 = {
                0: [1],       # Reunião Agendada       → Qualificação
                1: [0, 2],    # Qualificação           → volta (Reunião) ou avança (Diagnóstico)
                2: [1, 3],    # Diagnóstico e Proposta → volta (Qualificação) ou avança (Negociação)
                3: [2, 4],    # Negociação             → volta (Diagnóstico) ou avança (Aguardando Pedido)
                4: [3],       # Aguardando Pedido      → volta (Negociação)
            }

            # Etapas fora do mapa (terminais) não avançam pelo pipeline —
            # o encerramento do negócio é feito pelos botões dedicados Ganho/Perdido
            if source_index not in allowed_transitions_b7:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        f"A etapa '{source_list.name}' não possui próxima etapa no pipeline. "
                        "Para encerrar o negócio, use os botões 'Ganho' ou 'Perdido'."
                    ),
                )

            allowed_b7 = allowed_transitions_b7[source_index]

            if target_index not in allowed_b7:
                if target_index < source_index:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Não é permitido voltar etapas pelo pipeline.",
                    )
                correct_targets = ", ".join(
                    f"'{board_lists[i].name}'"
                    for i in allowed_b7
                    if i < len(board_lists)
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        f"Transição não permitida. "
                        f"De '{source_list.name}', o destino correto é: {correct_targets}."
                    ),
                )

            # Reunião Agendada → Qualificação: nenhuma reunião pendente — prova que a
            # reunião aconteceu (só no AVANÇO — voltar 1 etapa não exige nada)
            if source_index == 0 and target_index > source_index:
                if self._requisitos_faltando(card, source_list, source_index):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"Para avançar para '{target_list.name}', a reunião agendada "
                            "precisa ser concluída primeiro. Se o lead não compareceu, "
                            "use o botão 'No Show'."
                        ),
                    )

            # Diagnóstico e Proposta → Negociação: proposta em PDF, follow-up pendente
            # e data esperada de fechamento (só no AVANÇO)
            elif source_index == 2 and target_index > source_index:
                faltando = self._requisitos_faltando(card, source_list, source_index)
                if faltando:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"Para avançar para '{target_list.name}', é necessário: "
                            f"{'; '.join(faltando)}."
                        ),
                    )

```

Conferir depois da troca: os imports locais antigos do método (`Client`, `Person`, `CallLog`, `CardTask`, `CardNote`, `Attachment`, `CardProduct`, `Product`, `ListModel`) saíram junto — eles agora vivem nos helpers da Task 2. `grep -n "MIN_NOTE_LENGTH\|client_e2" backend/app/services/card_service.py` não deve achar nada.

- [ ] **Step 3: Rodar as travas (nova e antiga) e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_checklist_avanco.py tests/unit/test_card_pessoas_travas.py tests/unit/test_card_pessoas.py -q -p no:cacheprovider`
Expected: todos passam (27 + 5 + os de `test_card_pessoas.py`), **sem editar nenhum teste existente**.

- [ ] **Step 4: Rodar as suítes que movem card pela API**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_cards.py tests/unit/test_token_agente_vendas.py -q -p no:cacheprovider`
Expected: todos passam (usam a fixture `client`: demora vários minutos). Ambos chamam `PUT /cards/{id}/move` de Vendas.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/services/card_service.py backend/tests/unit/test_checklist_avanco.py
git commit -F - <<'EOF'
refactor(cards): trava de etapa usa o checklist de avanco (mesmas mensagens)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: `dias_uteis_entre`

**Files:**
- Modify: `backend/app/utils/business_days.py` (fim do arquivo, depois de `business_days_ago`)
- Test: `backend/tests/unit/test_business_days.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Em `backend/tests/unit/test_business_days.py`, trocar a linha 5:

```python
from app.utils.business_days import business_days_ago
```

por:

```python
from app.utils.business_days import business_days_ago, dias_uteis_entre
```

E acrescentar no fim do arquivo:

```python
# ── dias_uteis_entre (Playbook: dias na etapa) ───────────────────────────────

def test_mesmo_dia_e_zero():
    assert dias_uteis_entre(datetime(2026, 8, 3, 8, 0), datetime(2026, 8, 3, 18, 0)) == 0


def test_sexta_para_segunda_e_um_dia_util():
    assert dias_uteis_entre(datetime(2026, 7, 31, 17, 0), SEGUNDA) == 1


def test_fim_de_semana_no_meio_nao_conta():
    # Quarta 29/07 → segunda 03/08: qui, sex, (sáb, dom), seg = 3
    assert dias_uteis_entre(datetime(2026, 7, 29, 10, 0), SEGUNDA) == 3
    # Segunda 27/07 → segunda 03/08 = 5
    assert dias_uteis_entre(datetime(2026, 7, 27, 10, 0), SEGUNDA) == 5


def test_entrada_no_fim_de_semana():
    assert dias_uteis_entre(datetime(2026, 8, 1, 10, 0), datetime(2026, 8, 2, 10, 0)) == 0  # sáb → dom
    assert dias_uteis_entre(datetime(2026, 8, 1, 10, 0), SEGUNDA) == 1  # sáb → seg


def test_fim_antes_do_inicio_e_zero():
    assert dias_uteis_entre(SEGUNDA, datetime(2026, 7, 29, 10, 0)) == 0


def test_bate_com_business_days_ago():
    # Mesma régua dos selos "Parado": n dias úteis atrás de uma segunda = n
    for n in range(0, 15):
        assert dias_uteis_entre(business_days_ago(n, SEGUNDA), SEGUNDA) == n
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_business_days.py -q -p no:cacheprovider`
Expected: FAIL — `ImportError: cannot import name 'dias_uteis_entre'`

- [ ] **Step 3: Implementar**

Em `backend/app/utils/business_days.py`, trocar o import da linha 9 `from datetime import datetime, timedelta, timezone` por:

```python
from datetime import date, datetime, timedelta, timezone
```

E no fim do arquivo:

```python


def dias_uteis_entre(inicio: date | datetime, fim: date | datetime | None = None) -> int:
    """Quantos dias úteis (segunda a sexta, sem feriados) se passaram de `inicio` até `fim`.

    Conta os dias de calendário DEPOIS de `inicio` até `fim` (inclusive) que caem
    de segunda a sexta. Só a data importa (a hora é ignorada). O dia da entrada não
    conta: entrou hoje = 0; entrou na sexta e hoje é segunda = 1. `fim` antes de
    `inicio` = 0.

    É o inverso de business_days_ago: dias_uteis_entre(business_days_ago(n, ref), ref) == n
    quando `ref` é dia útil. Usado no painel da etapa ("3 de 5 dias úteis na etapa").

    Args:
        inicio: quando o card entrou na etapa (UTC naive, como card_list_history), ou uma date.
        fim: até quando contar (datetime ou date). Se None, usa "agora" em UTC (naive).
        Aceita date porque o painel da cadência (Pacote 4) passa datas sem hora.
    """
    if fim is None:
        fim = datetime.now(timezone.utc).replace(tzinfo=None)
    dia = inicio.date() if isinstance(inicio, datetime) else inicio
    ultimo = fim.date() if isinstance(fim, datetime) else fim
    total = 0
    while dia < ultimo:
        dia += timedelta(days=1)
        if dia.weekday() < 5:  # 0=segunda ... 4=sexta
            total += 1
    return total
```

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: `12 passed`

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/utils/business_days.py backend/tests/unit/test_business_days.py
git commit -F - <<'EOF'
feat(playbook): dias_uteis_entre para contar dias na etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 5: Checklist, dias e prazo no `GET /cards/{id}/guia-etapa`

**Files:**
- Modify: `backend/app/schemas/guia_etapa.py` (classe `GuiaEtapaResponse`)
- Modify: `backend/app/repositories/card_repository.py` (método novo no fim da classe, depois de `assign_to_user`, linha 417)
- Modify: `backend/app/services/guia_etapa_service.py` (imports; método `dias_na_etapa`; `guia_do_card`)
- Test: `backend/tests/unit/test_guia_etapa.py` (acrescentar)

- [ ] **Step 1: Escrever os testes que falham**

Acrescentar no fim de `backend/tests/unit/test_guia_etapa.py`:

```python
from datetime import datetime

from app.models.card_list_history import CardListHistory

QUARTA = datetime(2026, 7, 29, 9, 0)
SEXTA = datetime(2026, 7, 31, 9, 0)
SEGUNDA = datetime(2026, 8, 3, 10, 0)
GANHO = '"É venda ou locação?" preenchido no Resumo (exigido para marcar Ganho)'


def _entrada(db, card, lista, quando, saiu=None):
    db.add(CardListHistory(
        card_id=card.id, list_id=lista.id, board_id=lista.board_id,
        entered_at=quando, exited_at=saiu,
    ))
    db.commit()


class TestChecagemNoPainel:

    def test_dias_pela_linha_aberta_da_lista_atual(self, db, listas):
        a = listas["aquisicao"]
        card = _card(db, a[1])  # Qualificação, prazo 5
        _entrada(db, card, a[0], datetime(2026, 7, 1, 9, 0), saiu=QUARTA)
        _entrada(db, card, a[1], QUARTA)
        guia = GuiaEtapaService(db).guia_do_card(card, agora=SEGUNDA)
        assert guia.dias_na_etapa == 3
        assert guia.prazo_vencido is False

    def test_passou_do_prazo(self, db, listas):
        lista = listas["prospeccao"][0]  # Lead Novo, prazo 1
        card = _card(db, lista)
        _entrada(db, card, lista, QUARTA)
        guia = GuiaEtapaService(db).guia_do_card(card, agora=SEGUNDA)
        assert guia.dias_na_etapa == 3
        assert guia.prazo_vencido is True

    def test_no_limite_ainda_nao_venceu(self, db, listas):
        lista = listas["prospeccao"][0]  # Lead Novo, prazo 1
        card = _card(db, lista)
        _entrada(db, card, lista, SEXTA)
        guia = GuiaEtapaService(db).guia_do_card(card, agora=SEGUNDA)
        assert guia.dias_na_etapa == 1
        assert guia.prazo_vencido is False

    def test_sem_linha_da_lista_atual_usa_created_at(self, db, listas):
        p = listas["prospeccao"]
        card = _card(db, p[0])
        card.created_at = QUARTA
        db.commit()
        _entrada(db, card, p[1], SEXTA)  # linha aberta de OUTRA lista não conta
        guia = GuiaEtapaService(db).guia_do_card(card, agora=SEGUNDA)
        assert guia.dias_na_etapa == 3

    def test_sem_prazo_nunca_vence(self, db, listas, test_admin_user):
        lista = listas["prospeccao"][1]
        svc = GuiaEtapaService(db)
        svc.salvar(lista.id, _dados(prazo_dias=None), test_admin_user)
        card = _card(db, lista)
        _entrada(db, card, lista, datetime(2026, 1, 5, 9, 0))
        guia = svc.guia_do_card(card, agora=SEGUNDA)
        assert guia.dias_na_etapa > 100
        assert guia.prazo_vencido is False

    def test_checklist_vem_do_card_service(self, db, listas):
        card = _card(db, listas["aquisicao"][4])  # Aguardando Pedido
        guia = GuiaEtapaService(db).guia_do_card(card)
        assert [(i.texto, i.ok) for i in guia.checklist] == [(GANHO, False)]
        card.modality = "venda"
        db.commit()
        assert GuiaEtapaService(db).guia_do_card(card).checklist[0].ok is True

    def test_configuracoes_nao_traz_checagem(self, db, listas):
        item = GuiaEtapaService(db).listar_do_board(7)[0]
        assert item.guia.checklist == []
        assert item.guia.dias_na_etapa is None
        assert item.guia.prazo_vencido is False


class TestEndpointChecagem:

    def test_guia_do_card_traz_checklist_dias_e_prazo(self, client: TestClient, admin_headers, db, listas):
        card = _card(db, listas["prospeccao"][0])  # Lead Novo sem nada preenchido
        r = client.get(f"/api/v1/cards/{card.id}/guia-etapa", headers=admin_headers)
        assert r.status_code == 200
        corpo = r.json()
        # Admin passa por cima da trava, mas vê o checklist igual
        assert corpo["checklist"] == [
            {"texto": "contato vinculado ao negócio", "ok": False},
            {"texto": "canal de aquisição", "ok": False},
            {"texto": "canal de aquisição - detalhamento", "ok": False},
            {"texto": "tipo de negócio", "ok": False},
        ]
        assert corpo["dias_na_etapa"] == 0  # criado agora, sem histórico → created_at
        assert corpo["prazo_vencido"] is False
```

(`_card`, `_dados`, `GuiaEtapaService` e `TestClient` já estão importados no arquivo pelo Pacote 1.)

- [ ] **Step 2: Rodar e ver falhar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider -k "TestChecagemNoPainel or TestEndpointChecagem"`
Expected: FAIL — `TypeError: GuiaEtapaService.guia_do_card() got an unexpected keyword argument 'agora'` e `AttributeError` em `checklist`.

- [ ] **Step 3: Campos novos na resposta**

Em `backend/app/schemas/guia_etapa.py`, dentro de `class GuiaEtapaResponse(GuiaEtapaDados):`, logo depois de `    updated_at: Optional[datetime] = None`:

```python
    # Checagem (Pacote 2): preenchida só no GET do card; em Configurações vem vazia.
    checklist: List[ItemChecklist] = Field(
        default_factory=list, description="Requisitos da passagem para a próxima etapa"
    )
    dias_na_etapa: Optional[int] = Field(None, description="Dias úteis desde a entrada na etapa")
    prazo_vencido: bool = Field(False, description="True se dias_na_etapa > prazo_dias")
```

- [ ] **Step 4: Consulta da entrada na lista atual**

No fim da classe `CardRepository` em `backend/app/repositories/card_repository.py` (depois do método `assign_to_user`):

```python

    def entrada_na_lista_atual(self, card: Card) -> Optional[datetime]:
        """
        Quando o card entrou na lista em que está: `entered_at` da linha aberta
        (exited_at IS NULL) do card_list_history para a lista atual.

        None se não houver essa linha (card antigo ou importado sem histórico);
        quem chama decide o fallback.
        """
        from app.models.card_list_history import CardListHistory

        linha = (
            self.db.query(CardListHistory.entered_at)
            .filter(
                CardListHistory.card_id == card.id,
                CardListHistory.list_id == card.list_id,
                CardListHistory.exited_at.is_(None),
            )
            .order_by(CardListHistory.entered_at.desc())
            .first()
        )
        return linha[0] if linha else None
```

(`Optional` e `datetime` já estão importados no topo do arquivo.)

- [ ] **Step 5: Service**

Em `backend/app/services/guia_etapa_service.py`:

1. Trocar a linha `from typing import Iterable, List, Optional` por:

```python
from datetime import datetime
from typing import Iterable, List, Optional
```

2. Logo depois de `from app.repositories.guia_etapa_repository import GuiaEtapaRepository`:

```python
from app.repositories.card_repository import CardRepository
```

3. Logo depois de `from app.services.playbook.conteudo_padrao import GUIAS_PADRAO, normalizar_nome_etapa`:

```python
from app.utils.business_days import dias_uteis_entre
```

4. Trocar o método `guia_do_card` inteiro por:

```python
    def dias_na_etapa(self, card: Card, agora: Optional[datetime] = None) -> int:
        """Dias úteis desde a entrada na lista atual (card_list_history); sem linha, desde a criação."""
        entrada = CardRepository(self.db).entrada_na_lista_atual(card) or card.created_at
        if entrada is None:
            return 0
        return dias_uteis_entre(entrada, agora)

    def guia_do_card(self, card: Card, agora: Optional[datetime] = None) -> Optional[GuiaEtapaResponse]:
        if card.is_won != 0:
            return None
        lista = self.db.get(Lista, card.list_id)
        if lista is None:
            return None
        guia = self.guia_da_lista(lista)
        if guia is None:
            return None
        guia.extras = filtrar_extras(guia.extras, card.acquisition_channel)

        # Checagem (Pacote 2). Import tardio: CardService é pesado e compõe muitos
        # services/repositories — evita ciclo de import.
        from app.services.card_service import CardService

        guia.checklist = CardService(self.db).checklist_de_avanco(card)
        guia.dias_na_etapa = self.dias_na_etapa(card, agora)
        guia.prazo_vencido = guia.prazo_dias is not None and guia.dias_na_etapa > guia.prazo_dias
        return guia
```

O endpoint `GET /cards/{card_id}/guia-etapa` (Pacote 1, em `endpoints/cards.py`) não muda: continua chamando `GuiaEtapaService(db).guia_do_card(card)`.

- [ ] **Step 6: Rodar e ver passar**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_guia_etapa.py -q -p no:cacheprovider`
Expected: `27 passed` (19 do Pacote 1 + 8 novos; se o Pacote 1 fechou com outro número, somar 8).

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/schemas/guia_etapa.py backend/app/repositories/card_repository.py backend/app/services/guia_etapa_service.py backend/tests/unit/test_guia_etapa.py
git commit -F - <<'EOF'
feat(playbook): painel da etapa devolve checklist, dias uteis e prazo vencido

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 6: Painel com ✅/❌, dias na etapa e faixa de prazo (frontend)

**Files:**
- Modify: `frontend/src/services/guiaEtapaService.ts`
- Modify: `frontend/src/components/cardDetails/PainelEtapa.tsx` (substituir o conteúdo)
- Modify: `frontend/src/pages/CardDetails.tsx` (props do `<PainelEtapa`)

- [ ] **Step 1: Tipos**

Em `frontend/src/services/guiaEtapaService.ts`, logo depois da interface `GuiaEtapaDados` (antes de `export interface GuiaEtapa`):

```ts
/** Um requisito da passagem para a próxima etapa (o mesmo que a trava do CRM cobra). */
export interface ItemChecklist {
  texto: string;
  ok: boolean;
}

/**
 * Checagem do Pacote 2: só vem preenchida no GET do card.
 * Opcional para a pré-visualização de Configurações › Playbook, que não tem card.
 */
export interface ChecagemEtapa {
  checklist?: ItemChecklist[];
  dias_na_etapa?: number | null;
  prazo_vencido?: boolean;
}
```

E trocar `export interface GuiaEtapa extends GuiaEtapaDados {` por:

```ts
export interface GuiaEtapa extends GuiaEtapaDados, ChecagemEtapa {
```

- [ ] **Step 2: Componente**

Substituir todo o conteúdo de `frontend/src/components/cardDetails/PainelEtapa.tsx` por:

```tsx
import { useEffect, useState } from "react";
import { AlertTriangle, BookOpen, CheckCircle2, ChevronDown, ChevronUp, Copy, XCircle } from "lucide-react";
import guiaEtapaService, {
  ChecagemEtapa,
  GuiaEtapa,
  GuiaEtapaDados,
  ItemChecklist,
} from "../../services/guiaEtapaService";
import { showError, showSuccess } from "../../utils/toast";

/** Bloco de texto do painel: título pequeno + texto com quebras de linha. */
function Bloco({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</p>
      <p className="mt-1 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">{texto}</p>
    </div>
  );
}

async function copiar(texto: string) {
  try {
    await navigator.clipboard.writeText(texto);
    showSuccess("Copiado");
  } catch {
    showError("Não foi possível copiar");
  }
}

function diasUteis(n: number): string {
  return `${n} ${n === 1 ? "dia útil" : "dias úteis"}`;
}

type GuiaDoPainel = GuiaEtapaDados & ChecagemEtapa;

/** No card: "3 de 5 dias úteis na etapa". Na pré-visualização (sem contagem): "Prazo: 5 dias". */
function textoDoPrazo(guia: GuiaDoPainel): string | null {
  const dias = guia.dias_na_etapa ?? null;
  const prazo = guia.prazo_dias;
  if (dias !== null) {
    return prazo != null ? `${dias} de ${prazo} dias úteis na etapa` : `${diasUteis(dias)} na etapa`;
  }
  if (prazo != null) return `Prazo: ${prazo} ${prazo === 1 ? "dia" : "dias"}`;
  return null;
}

/** Faixa vermelha do prazo vencido: fica visível mesmo com o painel recolhido. */
function FaixaPrazoVencido({ etapa, dias, prazo }: { etapa: string; dias: number; prazo: number }) {
  return (
    <div role="alert" className="flex items-start gap-2 bg-red-600 px-4 py-2 text-sm font-medium text-white">
      <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
      <span>
        Este card está há {diasUteis(dias)} em {etapa}. O limite é {prazo}. Avance, agende o próximo passo ou
        encerre com o motivo correto.
      </span>
    </div>
  );
}

/** Lista ✅/❌ dos requisitos da passagem para a próxima etapa. */
function ListaChecklist({ itens }: { itens: ItemChecklist[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {itens.map((item, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          {item.ok ? (
            <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0 text-emerald-500" aria-label="Feito" />
          ) : (
            <XCircle size={16} className="mt-0.5 flex-shrink-0 text-red-500" aria-label="Falta" />
          )}
          <span className={item.ok ? "text-slate-500 dark:text-slate-400" : "text-slate-800 dark:text-slate-100"}>
            {item.texto}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface PainelEtapaViewProps {
  etapa: string;
  guia: GuiaDoPainel;
  aberto: boolean;
  onAlternar: () => void;
}

/** Só apresentação: usado no card e na pré-visualização de Configurações › Playbook. */
export function PainelEtapaView({ etapa, guia, aberto, onAlternar }: PainelEtapaViewProps) {
  const prazoTexto = textoDoPrazo(guia);
  const checklist = guia.checklist ?? [];
  const dias = guia.dias_na_etapa ?? null;
  const prazo = guia.prazo_dias;
  const vencido = Boolean(guia.prazo_vencido) && dias !== null && prazo !== null;

  return (
    <div
      className={`overflow-hidden rounded-lg border bg-blue-50/60 dark:bg-blue-950/30 ${
        vencido ? "border-red-300 dark:border-red-900/60" : "border-blue-200 dark:border-blue-900/60"
      }`}
    >
      {vencido && dias !== null && prazo !== null && <FaixaPrazoVencido etapa={etapa} dias={dias} prazo={prazo} />}

      <button onClick={onAlternar} className="flex w-full items-start gap-3 px-4 py-3 text-left">
        <BookOpen size={18} className="mt-0.5 flex-shrink-0 text-blue-500" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {etapa}
            {prazoTexto && (
              <span
                className={`font-normal ${vencido ? "text-red-600 dark:text-red-400" : "text-slate-500 dark:text-slate-400"}`}
              >
                {" "}
                · {prazoTexto}
              </span>
            )}
          </p>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{guia.resumo}</p>
        </div>
        <span className="flex flex-shrink-0 items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
          {aberto ? <>Ver menos <ChevronUp size={14} /></> : <>Ver mais <ChevronDown size={14} /></>}
        </span>
      </button>

      {aberto && (
        <div className="space-y-4 border-t border-blue-200 px-4 py-4 dark:border-blue-900/60">
          <Bloco titulo="Objetivo" texto={guia.objetivo} />
          <Bloco titulo="O que fazer agora" texto={guia.o_que_fazer} />
          {checklist.length > 0 ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Para avançar</p>
              <ListaChecklist itens={checklist} />
              {guia.para_avancar && (
                <p className="mt-2 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                  {guia.para_avancar}
                </p>
              )}
            </div>
          ) : (
            <Bloco titulo="Para avançar" texto={guia.para_avancar} />
          )}
          <Bloco titulo="Prazo da etapa" texto={guia.prazo_texto} />
          <Bloco titulo="Se não avançar" texto={guia.se_nao_avancar} />
          {guia.extras.map((extra, i) => (
            <div key={i} className="rounded-md border border-gray-200 bg-white/70 p-3 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{extra.titulo}</p>
                {extra.copiavel && (
                  <button
                    onClick={() => copiar(extra.texto)}
                    className="flex items-center gap-1 rounded border border-gray-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-gray-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Copy size={12} /> Copiar
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-700 dark:text-slate-200">{extra.texto}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const TRINTA_DIAS_MS = 30 * 24 * 60 * 60 * 1000;

function abertoInicial(userId?: number, userCreatedAt?: string): boolean {
  const salvo = userId ? localStorage.getItem(`painelEtapa:aberto:${userId}`) : null;
  if (salvo !== null) return salvo === "1";
  if (!userCreatedAt) return false;
  return Date.now() - new Date(userCreatedAt).getTime() < TRINTA_DIAS_MS;
}

interface PainelEtapaProps {
  cardId: number;
  listId: number;
  /** Muda quando o card é recarregado na tela: refaz a busca para o checklist acompanhar. */
  versao?: unknown;
  userId?: number;
  userCreatedAt?: string;
}

/** Busca o painel da etapa atual e lembra, por usuário, se ele fica aberto. */
export default function PainelEtapa({ cardId, listId, versao, userId, userCreatedAt }: PainelEtapaProps) {
  const [guia, setGuia] = useState<GuiaEtapa | null>(null);
  const [aberto, setAberto] = useState(() => abertoInicial(userId, userCreatedAt));
  const [recarga, setRecarga] = useState(0);

  useEffect(() => {
    let ativo = true;
    guiaEtapaService
      .doCard(cardId)
      .then((g) => ativo && setGuia(g))
      .catch(() => ativo && setGuia(null)); // painel é ajuda: falha não atrapalha o card
    return () => {
      ativo = false;
    };
  }, [cardId, listId, versao, recarga]);

  if (!guia) return null;

  const alternar = () => {
    const novo = !aberto;
    setAberto(novo);
    if (novo) setRecarga((n) => n + 1); // ao abrir, busca o checklist atualizado
    if (userId) localStorage.setItem(`painelEtapa:aberto:${userId}`, novo ? "1" : "0");
  };

  return (
    <div className="mb-4 mt-4" data-tour="painel-etapa">
      <PainelEtapaView etapa={guia.etapa} guia={guia} aberto={aberto} onAlternar={alternar} />
    </div>
  );
}
```

`PlaybookConfig.tsx` (Pacote 1) não muda: a pré-visualização passa `guia={form}` (`GuiaEtapaDados`), que é compatível porque os campos de `ChecagemEtapa` são opcionais — sem `dias_na_etapa`, o cabeçalho mostra "Prazo: N dias" como antes, e sem `checklist` o "Para avançar" mostra só o texto.

- [ ] **Step 3: Recarregar junto com o card**

Em `frontend/src/pages/CardDetails.tsx`, no `<PainelEtapa` montado pelo Pacote 1, trocar:

```tsx
                listId={card.list_id}
                userId={currentUser?.id}
```

por:

```tsx
                listId={card.list_id}
                versao={card}
                userId={currentUser?.id}
```

(`card` é o estado da página; muda de referência a cada `loadCardData`/`setCard`, por exemplo depois de salvar um campo, vincular pessoa ou anexar proposta. Ações que não recarregam o card atualizam o checklist quando o usuário reabre o painel.)

- [ ] **Step 4: Type-check e lint**

Run: `cd frontend && npm run type-check`
Expected: sem erros.
Run: `cd frontend && npx eslint src/components/cardDetails/PainelEtapa.tsx src/services/guiaEtapaService.ts`
Expected: sem erros novos.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add frontend/src/services/guiaEtapaService.ts frontend/src/components/cardDetails/PainelEtapa.tsx frontend/src/pages/CardDetails.tsx
git commit -F - <<'EOF'
feat(playbook): checklist, dias uteis e aviso de prazo no painel da etapa

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 7: Release

**Files:** `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx`

- [ ] **Step 1: Versão**

Usar a próxima versão livre após o Pacote 1 (conferir o topo de `CHANGELOG.md`; se o Pacote 1 saiu como 1.11.43, esta é **1.11.44**). Atualizar os 3 lugares:

`CHANGELOG.md`, acima da última versão:
```markdown
## [1.11.44] — dd/mm/aaaa

### Adicionado
- **Painel da etapa — checagem:** o "Para avançar" virou uma lista com ✅/❌ dos requisitos que
  o CRM cobra para passar à próxima etapa (os mesmos da trava), com o texto do playbook embaixo.
  Em Aguardando Pedido mostra o requisito do Ganho ("É venda ou locação?").
- **Dias na etapa:** o painel mostra "X de Y dias úteis na etapa" e, passado o prazo, uma faixa
  vermelha sempre visível pedindo para avançar, agendar o próximo passo ou encerrar.

### Alterado
- A trava de avanço de etapa (Prospecção e Aquisição) passou a usar a mesma lista do painel.
  Regras e mensagens não mudaram.
```
`ChangelogModal.tsx`, no topo do array `CHANGELOG`:
```tsx
  {
    version: "1.11.44",
    date: "dd/mm/aaaa",
    entries: [
      { type: "feature", text: "Painel da etapa: lista com ✅/❌ do que falta para avançar, igual ao que o CRM cobra." },
      { type: "feature", text: "Painel da etapa: dias úteis na etapa e aviso vermelho quando passa do prazo." },
      { type: "improvement", text: "Trava de avanço de etapa e painel usam a mesma regra (mensagens iguais às de antes)." },
    ],
  },
```
`MainLayout.tsx`: `HSGrowth CRM v1.11.43` → `HSGrowth CRM v1.11.44`.

- [ ] **Step 2: Verificação final**

Run: `export MSYS_NO_PATHCONV=1; docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_checklist_avanco.py tests/unit/test_business_days.py tests/unit/test_guia_etapa.py tests/unit/test_card_pessoas.py tests/unit/test_card_pessoas_integracao.py tests/unit/test_card_pessoas_travas.py -q -p no:cacheprovider`
Expected: todos passam.
Run: `cd frontend && npm run type-check` → sem erros.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add CHANGELOG.md frontend/src/components/common/ChangelogModal.tsx frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
chore(release): v1.11.44

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Deploy (feito pelo usuário)

**Sem migration neste pacote.** Os campos novos da resposta são opcionais no front, então a ordem API/front não quebra nada; seguir o padrão: API primeiro, depois front.

1. Push da branch + PR para a `main`; merge pelo usuário.
2. **Homo:** deploy da API → deploy do front (CACHEBUST).
3. Teste no homo (Claude pelo Chrome, só leitura + preencher campos num card de teste):
   - card em Lead Novo sem nada: 4 itens ❌; preencher canal/detalhamento/tipo e vincular contato → viram ✅ (ao salvar ou reabrir o painel);
   - como **vendedor**, tentar avançar um card incompleto: a mensagem do erro é a mesma de antes e lista exatamente os itens ❌ do painel;
   - como **admin**: o checklist aparece igual, e o admin continua movendo sem trava;
   - card em Aguardando Pedido: item "É venda ou locação?";
   - card parado além do prazo (ex.: Lead Novo há mais de 1 dia útil): faixa vermelha visível com o painel recolhido;
   - Configurações › Playbook: a pré-visualização continua funcionando (mostra "Prazo: N dias", sem checklist).
4. **Produção:** mesma ordem (API → front).

---

## Auto-revisão contra a spec (seção "Pacote 2")

| Spec | Onde |
|---|---|
| 2.1 Lista ✅/❌ em "Para avançar", texto livre embaixo | Task 6 (`ListaChecklist` + parágrafo de `para_avancar`) |
| 2.1 "3 de 5 dias úteis na etapa" | Task 6 (`textoDoPrazo`) |
| 2.1 Faixa vermelha sempre visível com a frase da spec | Task 6 (`FaixaPrazoVencido`, fora do bloco `aberto`) |
| 2.1 Aguardando Pedido mostra o requisito do Ganho | Task 2 (`TEXTO_MODALIDADE_GANHO`, índice 4 do board 7) |
| 2.2 `checklist_de_avanco` sem levantar erro | Task 2 |
| 2.2 Trava com as mesmas regras e mensagens | Task 1 (caracterização) + Task 3 (refatoração com transições copiadas) |
| 2.2 Tabela de requisitos por passagem | Task 2 (board 6 cumulativo 0/1/2, Reagendamento, board 7 índices 0/2/4; vazios nos demais) |
| 2.2 Admin/gerente passam a trava mas veem o checklist | `move_card` intocado; Task 5 (teste do endpoint com admin) |
| 2.2 Testes antigos das travas sem mudança | Task 3 Steps 3–4 |
| 2.3 Entrada = linha aberta do `card_list_history`; fallback `created_at`; dias úteis | Tasks 4 e 5 |
| 2.4 `checklist`, `dias_na_etapa`, `prazo_vencido` no GET do card | Task 5 |
| 2.5 Testes: cada passagem com e sem dados; `dias_uteis_entre` (fim de semana, mesmo dia, sem histórico) | Tasks 2, 4 e 5 |

Pontos de atenção registrados: itens de empresa só aparecem com empresa vinculada (decisão 4, para não mudar a mensagem); a trava do Ganho continua em `move_card` (decisão 5); a contagem usa datas UTC, como os selos "Parado" (decisão 7) — um card que entra entre 21h e 0h (Brasília) começa a contar pelo dia seguinte.
