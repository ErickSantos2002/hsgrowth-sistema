# Vários contatos por card (Vendas) — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Card de Vendas com Pessoa 1, 2, 3…, check de Responsável, trava no Agendado, e-mail/convite para os responsáveis e discador pessoa → número.

**Architecture:** Tabela nova `card_persons` (card, pessoa, posição, responsável). `cards.person_id` continua como "pessoa principal", gravado só pelo `CardPersonService` (primeiro responsável; sem responsável, Pessoa 1). Assim os ~26 leitores de `person_id` seguem funcionando. Os pontos que devem falar com **todos** os responsáveis (convite, lembrete, e-mail, discador, travas) passam a usar o service.

**Tech Stack:** FastAPI + SQLAlchemy + Alembic (Postgres em produção, SQLite nos testes); React 19 + TS + Tailwind.

**Spec:** `docs/superpowers/specs/2026-12-07-varios-contatos-por-card-design.md`

**Branch:** `feat/vendas-varios-contatos` (já criada, com o commit da spec).

---

## Como rodar as coisas (ler antes)

- Testes do backend rodam **dentro do container** (o venv local não tem pytest). Se o Docker não estiver de pé:
  `Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"` e esperar o container `hsgrowth-api-local` subir.
- Comando de teste (o container monta `backend/` em `/app`, então arquivo novo já aparece lá):
  `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest <arquivos> -q -p no:cacheprovider`
- Os testes usam **SQLite em memória** (`tests/conftest.py`), nunca o banco do container.
- ⚠️ O container aponta para o **banco de PRODUÇÃO**. **Nunca** rodar `alembic upgrade` nele. A migration só é aplicada em homo/produção pelo usuário, no deploy.
- Frontend: `cd frontend && npm run type-check && npm run build` (o `npm run lint` tem problema de config pré-existente — ignorar).
- Commits: conventional, sem acento, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, via `git commit -F - <<'EOF'`. **Perguntar "posso commitar?" antes de cada commit**, a menos que o usuário já tenha liberado.
- Nunca usar `python -` (stdin) em comandos.

## Mapa de arquivos

**Backend — novos**
- `backend/app/models/card_person.py` — model `CardPerson`.
- `backend/alembic/versions/2026_12_08_1000-5d6e7f8a9b0c_card_persons.py` — migration aditiva + cópia dos dados.
- `backend/app/repositories/card_person_repository.py` — consultas da tabela.
- `backend/app/services/card_person_service.py` — regras (lista, principal, responsáveis, travas, destinatários).
- `backend/app/schemas/card_person.py` — schemas dos endpoints.
- `backend/tests/unit/test_card_pessoas.py` — testes do service.
- `backend/tests/unit/test_card_pessoas_integracao.py` — compatibilidade, reabrir/clonar, exclusão, filtro, endpoints.
- `backend/tests/unit/test_card_pessoas_travas.py` — travas de etapa.
- `backend/tests/unit/test_card_pessoas_destinatarios.py` — convite/lembrete.

**Backend — alterados**
- `backend/app/models/__init__.py` — registrar `CardPerson`.
- `backend/app/api/v1/endpoints/cards.py` — 4 endpoints novos; docs do link/unlink antigo.
- `backend/app/services/card_service.py` — link/unlink antigo, reabrir, clonar, travas.
- `backend/app/services/person_service.py` — exclusão de pessoa.
- `backend/app/repositories/card_repository.py` — filtro `person_id` (2 lugares).
- `backend/app/api/deps.py` — token de agente.
- `backend/app/services/reunioes/convidados.py` — sugestão de convidados.
- `backend/app/services/notificacoes/lembrete_reuniao.py` — fallback.
- `backend/app/api/v1/endpoints/card_tasks.py` — 2 fallbacks.
- `backend/tests/unit/test_sugestoes_de_reuniao.py` — rótulo novo.

**Frontend — novos**
- `frontend/src/components/cardDetails/PessoaDetalhes.tsx` — e-mails/telefones/redes de uma pessoa.
- `frontend/src/components/cardDetails/SeletorLigacao.tsx` — modal "Para quem ligar?".
- `frontend/src/utils/ligacao.ts` — números da pessoa, grupos de ligação.

**Frontend — alterados**
- `frontend/src/services/personService.ts` — API nova + `emailPrincipal`.
- `frontend/src/components/cardDetails/ContactSection.tsx` — lista compacta (reescrita).
- `frontend/src/pages/CardDetails.tsx` — discador + `onLigarPara`.
- `frontend/src/components/cardDetails/FocusSection.tsx` — discador.
- `frontend/src/hooks/useActivityActions.ts` + `frontend/src/components/activities/FocusModeCard.tsx` — discador do Modo Foco.
- `frontend/src/components/cardDetails/EmailSection.tsx` — "Para" com destinatários.

**Release:** `CHANGELOG.md`, `frontend/src/components/common/ChangelogModal.tsx`, `frontend/src/layouts/MainLayout.tsx`.

---

## Etapa 1: Tabela `card_persons` (model + migration + repository)

**Files:**
- Create: `backend/app/models/card_person.py`
- Modify: `backend/app/models/__init__.py`
- Create: `backend/alembic/versions/2026_12_08_1000-5d6e7f8a9b0c_card_persons.py`
- Create: `backend/app/repositories/card_person_repository.py`
- Test: `backend/tests/unit/test_card_pessoas.py`

- [ ] **Step 1: Teste que falha**

Criar `backend/tests/unit/test_card_pessoas.py`:

```python
"""
Vários contatos por card (Vendas): Pessoa 1, 2, 3… e o check de Responsável.

`cards.person_id` vira a "pessoa principal" (primeiro responsável; sem
responsável, a Pessoa 1) e só o CardPersonService grava nele.
"""
import pytest
from fastapi import HTTPException

from app.models.board import Board
from app.models.card import Card
from app.models.card_person import CardPerson
from app.models.list import List
from app.models.person import Person
from app.repositories.card_person_repository import CardPersonRepository

NOMES_PROSPECCAO = ["Lead Novo", "Prospecção", "Conectado", "Reagendamento", "Agendado", "Negócio Perdido"]
NOMES_AQUISICAO = [
    "Reunião Agendada", "Qualificação", "Diagnóstico e Proposta", "Negociação",
    "Aguardando Pedido", "Negócio Perdido", "Negócio Ganho",
]
COMPLETA = dict(email="x@acme.com", position="Gerente", area="RH")


@pytest.fixture
def listas(db):
    """Boards 6 (Prospecção) e 7 (Aquisição) com as etapas reais, na ordem."""
    def criar(board_id, nomes):
        db.add(Board(id=board_id, name=f"Board {board_id}"))
        db.flush()
        criadas = []
        for i, nome in enumerate(nomes):
            lista = List(
                board_id=board_id, name=nome, position=i,
                is_lost_stage="Perdido" in nome, is_done_stage="Ganho" in nome,
            )
            db.add(lista)
            criadas.append(lista)
        db.commit()
        return criadas

    return {"prospeccao": criar(6, NOMES_PROSPECCAO), "aquisicao": criar(7, NOMES_AQUISICAO)}


def _pessoa(db, nome, **campos):
    p = Person(name=nome, **campos)
    db.add(p)
    db.commit()
    return p


def _card(db, lista, person_id=None):
    c = Card(title="Negócio X", list_id=lista.id, position=0, person_id=person_id)
    db.add(c)
    db.commit()
    return c


class TestRepository:

    def test_adiciona_lista_em_ordem_e_renumera(self, db, listas):
        card = _card(db, listas["prospeccao"][0])
        a, b, c = _pessoa(db, "Ana"), _pessoa(db, "Bia"), _pessoa(db, "Caio")
        repo = CardPersonRepository(db)
        repo.adicionar(card.id, a.id, position=1)
        vb = repo.adicionar(card.id, b.id, position=2)
        repo.adicionar(card.id, c.id, position=3)
        db.commit()

        repo.remover(vb)
        repo.renumerar(card.id)
        db.commit()

        vinculos = repo.listar(card.id)
        assert [(v.person.name, v.position) for v in vinculos] == [("Ana", 1), ("Caio", 2)]
        assert repo.buscar(card.id, c.id).position == 2
        assert repo.cards_da_pessoa(a.id) == [card.id]
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.models.card_person'`.

- [ ] **Step 3: Model**

Criar `backend/app/models/card_person.py`:

```python
"""
Pessoas de contato de um card de Vendas (Pessoa 1, 2, 3…).

`position` é a ordem na tela (1, 2, 3, sem buracos). `is_responsible` marca quem
conduz o processo pela empresa: é para essas pessoas que vão e-mails e convites.
`cards.person_id` continua existindo como "pessoa principal", derivado desta
tabela pelo CardPersonService.
"""
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, UniqueConstraint, false, func
from sqlalchemy.orm import relationship

from app.db.base import Base


class CardPerson(Base):
    __tablename__ = "card_persons"
    __table_args__ = (
        UniqueConstraint("card_id", "person_id", name="uq_card_persons_card_person"),
    )

    id = Column(Integer, primary_key=True, index=True)
    card_id = Column(Integer, ForeignKey("cards.id", ondelete="CASCADE"), nullable=False, index=True)
    person_id = Column(Integer, ForeignKey("persons.id", ondelete="CASCADE"), nullable=False, index=True)
    position = Column(Integer, nullable=False, default=1)
    is_responsible = Column(Boolean, nullable=False, default=False, server_default=false())
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    person = relationship("Person")

    def __repr__(self):
        return f"<CardPerson(card_id={self.card_id}, person_id={self.person_id}, position={self.position})>"
```

Em `backend/app/models/__init__.py`, logo após a linha `from app.models.card_check import CardCheck  # noqa`, adicionar:

```python
from app.models.card_person import CardPerson  # noqa
```

- [ ] **Step 4: Repository**

Criar `backend/app/repositories/card_person_repository.py`:

```python
"""
Consultas da tabela card_persons. Não faz commit — quem decide é o service.
"""
from typing import List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.card_person import CardPerson


class CardPersonRepository:

    def __init__(self, db: Session):
        self.db = db

    def listar(self, card_id: int) -> List[CardPerson]:
        return (
            self.db.query(CardPerson)
            .options(joinedload(CardPerson.person))
            .filter(CardPerson.card_id == card_id)
            .order_by(CardPerson.position.asc(), CardPerson.id.asc())
            .all()
        )

    def buscar(self, card_id: int, person_id: int) -> Optional[CardPerson]:
        return (
            self.db.query(CardPerson)
            .filter(CardPerson.card_id == card_id, CardPerson.person_id == person_id)
            .first()
        )

    def cards_da_pessoa(self, person_id: int) -> List[int]:
        linhas = self.db.query(CardPerson.card_id).filter(CardPerson.person_id == person_id).all()
        return [card_id for (card_id,) in linhas]

    def adicionar(
        self,
        card_id: int,
        person_id: int,
        position: int,
        is_responsible: bool = False,
        created_by_id: Optional[int] = None,
    ) -> CardPerson:
        vinculo = CardPerson(
            card_id=card_id,
            person_id=person_id,
            position=position,
            is_responsible=is_responsible,
            created_by_id=created_by_id,
        )
        self.db.add(vinculo)
        self.db.flush()
        return vinculo

    def remover(self, vinculo: CardPerson) -> None:
        self.db.delete(vinculo)
        self.db.flush()

    def renumerar(self, card_id: int) -> None:
        """Deixa as posições 1, 2, 3… sem buracos, mantendo a ordem atual."""
        for i, vinculo in enumerate(self.listar(card_id), start=1):
            vinculo.position = i
        self.db.flush()
```

- [ ] **Step 5: Migration**

Criar `backend/alembic/versions/2026_12_08_1000-5d6e7f8a9b0c_card_persons.py`:

```python
"""Vários contatos por card de Vendas (tabela card_persons)

Revision ID: 5d6e7f8a9b0c
Revises: 4c5d6e7f8a9b
Create Date: 2026-12-08 10:00:00

Aditiva: cria card_persons e copia a pessoa atual de cada card como Pessoa 1,
já marcada como responsável (nada muda no dia da atualização). Pode rodar
antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '5d6e7f8a9b0c'
down_revision = '4c5d6e7f8a9b'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'card_persons',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('card_id', sa.Integer(), sa.ForeignKey('cards.id', ondelete='CASCADE'), nullable=False),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('persons.id', ondelete='CASCADE'), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('is_responsible', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.UniqueConstraint('card_id', 'person_id', name='uq_card_persons_card_person'),
    )
    op.create_index('ix_card_persons_id', 'card_persons', ['id'])
    op.create_index('ix_card_persons_card_id', 'card_persons', ['card_id'])
    op.create_index('ix_card_persons_person_id', 'card_persons', ['person_id'])

    op.execute(
        """
        INSERT INTO card_persons (card_id, person_id, position, is_responsible)
        SELECT id, person_id, 1, true
        FROM cards
        WHERE person_id IS NOT NULL
        """
    )


def downgrade():
    op.drop_index('ix_card_persons_person_id', table_name='card_persons')
    op.drop_index('ix_card_persons_card_id', table_name='card_persons')
    op.drop_index('ix_card_persons_id', table_name='card_persons')
    op.drop_table('card_persons')
```

> Não rodar `alembic upgrade` no container (banco de produção). Conferir só a sintaxe:
> `docker exec -w /app hsgrowth-api-local python -m py_compile alembic/versions/2026_12_08_1000-5d6e7f8a9b0c_card_persons.py` → sem saída.

- [ ] **Step 6: Rodar e ver passar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py -q -p no:cacheprovider`
Expected: `1 passed`.

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add backend/app/models/card_person.py backend/app/models/__init__.py \
  backend/alembic/versions/2026_12_08_1000-5d6e7f8a9b0c_card_persons.py \
  backend/app/repositories/card_person_repository.py backend/tests/unit/test_card_pessoas.py
git commit -F - <<'EOF'
feat(contatos): tabela card_persons para varios contatos por card

Migration aditiva copia a pessoa atual de cada card como Pessoa 1 responsavel.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 2: `CardPersonService` (lista, principal, responsáveis, bloqueio)

**Files:**
- Create: `backend/app/services/card_person_service.py`
- Test: `backend/tests/unit/test_card_pessoas.py` (acrescentar)

- [ ] **Step 1: Testes que falham**

Acrescentar ao fim de `backend/tests/unit/test_card_pessoas.py`:

```python
from app.models.activity import Activity
from app.services.card_person_service import CardPersonService, MSG_ULTIMO_RESPONSAVEL


def _nomes(vinculos):
    return [(v.person.name, v.position, v.is_responsible) for v in vinculos]


class TestLista:

    def test_vincular_entra_no_fim_sem_check(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        vinculos = svc.vincular(card, b.id, test_salesperson_user)
        assert _nomes(vinculos) == [("Ana", 1, False), ("Bia", 2, False)]

    def test_vincular_repetido_da_409(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a = _pessoa(db, "Ana")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        with pytest.raises(HTTPException) as erro:
            svc.vincular(card, a.id, test_salesperson_user)
        assert erro.value.status_code == 409

    def test_vincular_pessoa_inexistente_da_404(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        with pytest.raises(HTTPException) as erro:
            CardPersonService(db).vincular(card, 999999, test_salesperson_user)
        assert erro.value.status_code == 404

    def test_card_antigo_adota_o_person_id(self, db, listas):
        """Card criado pelos caminhos antigos só tem cards.person_id."""
        a = _pessoa(db, "Ana")
        card = _card(db, listas["prospeccao"][0], person_id=a.id)
        vinculos = CardPersonService(db).listar(card)
        assert _nomes(vinculos) == [("Ana", 1, False)]
        assert db.query(CardPerson).filter_by(card_id=card.id).count() == 1


class TestPrincipal:

    def test_sem_responsavel_a_principal_e_a_pessoa_1(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.vincular(card, b.id, test_salesperson_user)
        assert card.person_id == a.id

    def test_principal_e_o_primeiro_responsavel(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.vincular(card, b.id, test_salesperson_user)
        svc.marcar_responsavel(card, b.id, True, test_salesperson_user)
        assert card.person_id == b.id

    def test_desvincular_renumera_e_atualiza_a_principal(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.vincular(card, b.id, test_salesperson_user)
        vinculos = svc.desvincular(card, a.id, test_salesperson_user)
        assert _nomes(vinculos) == [("Bia", 1, False)]
        assert card.person_id == b.id

    def test_desvincular_o_ultimo_esvazia_a_principal(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a = _pessoa(db, "Ana")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.desvincular(card, a.id, test_salesperson_user)
        assert card.person_id is None

    def test_mover_troca_a_posicao_e_a_principal_segue_a_ordem(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.vincular(card, b.id, test_salesperson_user)
        vinculos = svc.mover(card, b.id, "subir", test_salesperson_user)
        assert _nomes(vinculos) == [("Bia", 1, False), ("Ana", 2, False)]
        assert card.person_id == b.id

    def test_mover_na_ponta_nao_faz_nada(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a = _pessoa(db, "Ana")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        assert _nomes(svc.mover(card, a.id, "subir", test_salesperson_user)) == [("Ana", 1, False)]


class TestDestinatarios:

    def test_sem_responsavel_vai_para_a_pessoa_1(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.vincular(card, b.id, test_salesperson_user)
        assert [p.name for p in svc.destinatarios(card)] == ["Ana"]

    def test_com_responsaveis_vai_para_todos_eles_na_ordem(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a, b, c = _pessoa(db, "Ana"), _pessoa(db, "Bia"), _pessoa(db, "Caio")
        svc = CardPersonService(db)
        for p in (a, b, c):
            svc.vincular(card, p.id, test_salesperson_user)
        svc.marcar_responsavel(card, c.id, True, test_salesperson_user)
        svc.marcar_responsavel(card, b.id, True, test_salesperson_user)
        assert [p.name for p in svc.destinatarios(card)] == ["Bia", "Caio"]

    def test_card_sem_ninguem_nao_tem_destinatario(self, db, listas):
        card = _card(db, listas["prospeccao"][0])
        assert CardPersonService(db).destinatarios(card) == []

    def test_emails_dos_destinatarios_sem_repetir(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a = _pessoa(db, "Ana", email="ana@acme.com", email_commercial="ana@acme.com", email_personal="ana@gmail.com")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        assert svc.emails_destinatarios(card) == ["ana@acme.com", "ana@gmail.com"]


class TestUltimoResponsavel:

    def _card_com_responsavel(self, db, lista, user):
        card = _card(db, lista)
        a = _pessoa(db, "Ana")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, user)
        svc.marcar_responsavel(card, a.id, True, user)
        return card, a, svc

    def test_bloqueia_desmarcar_o_ultimo_em_agendado(self, db, listas, test_salesperson_user):
        card, a, svc = self._card_com_responsavel(db, listas["prospeccao"][4], test_salesperson_user)
        with pytest.raises(HTTPException) as erro:
            svc.marcar_responsavel(card, a.id, False, test_salesperson_user)
        assert erro.value.status_code == 422
        assert erro.value.detail == MSG_ULTIMO_RESPONSAVEL

    def test_bloqueia_desvincular_o_ultimo_em_reagendamento(self, db, listas, test_salesperson_user):
        card, a, svc = self._card_com_responsavel(db, listas["prospeccao"][3], test_salesperson_user)
        with pytest.raises(HTTPException):
            svc.desvincular(card, a.id, test_salesperson_user)

    def test_bloqueia_na_aquisicao(self, db, listas, test_salesperson_user):
        card, a, svc = self._card_com_responsavel(db, listas["aquisicao"][2], test_salesperson_user)
        with pytest.raises(HTTPException):
            svc.desvincular(card, a.id, test_salesperson_user)

    def test_libera_com_outro_responsavel(self, db, listas, test_salesperson_user):
        card, a, svc = self._card_com_responsavel(db, listas["prospeccao"][4], test_salesperson_user)
        b = _pessoa(db, "Bia")
        svc.vincular(card, b.id, test_salesperson_user)
        svc.marcar_responsavel(card, b.id, True, test_salesperson_user)
        svc.marcar_responsavel(card, a.id, False, test_salesperson_user)
        assert card.person_id == b.id

    @pytest.mark.parametrize("grupo,indice", [
        ("prospeccao", 2),   # Conectado (antes de Agendado)
        ("prospeccao", 5),   # Negócio Perdido
        ("aquisicao", 5),    # Negócio Perdido (Aquisição)
    ])
    def test_libera_antes_do_agendado_e_no_perdido(self, db, listas, test_salesperson_user, grupo, indice):
        card, a, svc = self._card_com_responsavel(db, listas[grupo][indice], test_salesperson_user)
        svc.marcar_responsavel(card, a.id, False, test_salesperson_user)
        assert svc.listar(card)[0].is_responsible is False


class TestHistorico:

    def test_registra_vincular_marcar_e_desvincular(self, db, listas, test_salesperson_user):
        card = _card(db, listas["prospeccao"][0])
        a = _pessoa(db, "Ana")
        svc = CardPersonService(db)
        svc.vincular(card, a.id, test_salesperson_user)
        svc.marcar_responsavel(card, a.id, True, test_salesperson_user)
        svc.marcar_responsavel(card, a.id, False, test_salesperson_user)
        svc.desvincular(card, a.id, test_salesperson_user)

        tipos = [
            atv.activity_type
            for atv in db.query(Activity).filter(Activity.card_id == card.id).order_by(Activity.id).all()
        ]
        assert tipos == [
            "person_linked", "person_responsible_set", "person_responsible_unset", "person_unlinked",
        ]
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py -q -p no:cacheprovider`
Expected: FAIL — `ModuleNotFoundError: No module named 'app.services.card_person_service'`.

- [ ] **Step 3: Service**

Criar `backend/app/services/card_person_service.py`:

```python
"""
Pessoas de contato do card de Vendas (Pessoa 1, 2, 3…) e o check de Responsável.

`cards.person_id` continua existindo como "pessoa principal", mas só esta classe
grava nele: o primeiro responsável na ordem da lista; sem responsável, a
Pessoa 1; sem ninguém, NULL. Assim o resto do sistema (proposta, webhooks,
exportação) segue lendo uma pessoa só e já pega a certa.

E-mails e convites vão para os "destinatários": os responsáveis marcados, ou a
Pessoa 1 quando ninguém está marcado.
"""
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.card import Card
from app.models.card_person import CardPerson
from app.models.person import Person
from app.models.user import User
from app.repositories.activity_repository import ActivityRepository
from app.repositories.card_person_repository import CardPersonRepository

BOARD_PROSPECCAO = 6
BOARD_AQUISICAO = 7
# Board 6 por POSIÇÃO, mesma convenção de card_service._validate_stage_advancement:
# 0 Lead Novo, 1 Prospecção, 2 Conectado, 3 Reagendamento, 4 Agendado, 5 Perdido.
INDICES_PROSPECCAO_EXIGEM_RESPONSAVEL = {3, 4}

MSG_ULTIMO_RESPONSAVEL = "Marque outro responsável antes de remover este."


def email_principal(pessoa: Person) -> Optional[str]:
    """Primeiro e-mail preenchido entre principal, comercial, pessoal e alternativo."""
    for email in (pessoa.email, pessoa.email_commercial, pessoa.email_personal, pessoa.email_alternative):
        if email and email.strip():
            return email.strip()
    return None


class CardPersonService:

    def __init__(self, db: Session):
        self.db = db
        self.repo = CardPersonRepository(db)
        self.activities = ActivityRepository(db)

    # ── Leitura ──────────────────────────────────────────────────────────────

    def listar(self, card: Card) -> List[CardPerson]:
        """Pessoas do card em ordem. Card criado pelos caminhos antigos
        (create_card, importação, integração) só tem cards.person_id: essa
        pessoa entra no fim da lista, sem check, na primeira leitura."""
        vinculos = self.repo.listar(card.id)
        if card.person_id and all(v.person_id != card.person_id for v in vinculos):
            self.repo.adicionar(card.id, card.person_id, position=len(vinculos) + 1)
            self.db.commit()
            vinculos = self.repo.listar(card.id)
        return vinculos

    def destinatarios(self, card: Card) -> List[Person]:
        vinculos = self.listar(card)
        responsaveis = [v.person for v in vinculos if v.is_responsible]
        if responsaveis:
            return responsaveis
        return [vinculos[0].person] if vinculos else []

    def emails_destinatarios(self, card: Card) -> List[str]:
        """Principal, comercial e pessoal de cada destinatário, sem repetir —
        o mesmo critério que antes valia para a pessoa única."""
        emails: List[str] = []
        for pessoa in self.destinatarios(card):
            for email in (pessoa.email, pessoa.email_commercial, pessoa.email_personal):
                email = (email or "").strip()
                if email and email not in emails:
                    emails.append(email)
        return emails

    def exige_responsavel(self, card: Card) -> bool:
        """Do Agendado em diante (Reagendamento/Agendado e todo o board
        Aquisição, menos Perdido) o card não pode ficar sem responsável."""
        from app.models.list import List as ListModel

        lista = self.db.query(ListModel).filter(ListModel.id == card.list_id).first()
        if lista is None:
            return False
        if lista.board_id == BOARD_AQUISICAO:
            return not (lista.is_lost_stage or "perdido" in (lista.name or "").lower())
        if lista.board_id == BOARD_PROSPECCAO:
            ids = [
                lista_id for (lista_id,) in
                self.db.query(ListModel.id)
                .filter(ListModel.board_id == BOARD_PROSPECCAO)
                .order_by(ListModel.position.asc())
                .all()
            ]
            return lista.id in ids and ids.index(lista.id) in INDICES_PROSPECCAO_EXIGEM_RESPONSAVEL
        return False

    # ── Escrita ──────────────────────────────────────────────────────────────

    def vincular(self, card: Card, person_id: int, user: User) -> List[CardPerson]:
        pessoa = self.db.query(Person).filter(Person.id == person_id).first()
        if pessoa is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não encontrada")
        vinculos = self.listar(card)
        if any(v.person_id == person_id for v in vinculos):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Esta pessoa já está no negócio.")

        self.repo.adicionar(card.id, person_id, position=len(vinculos) + 1, created_by_id=user.id)
        self.sincronizar_principal(card)
        self.db.commit()
        self._registrar(card, user, "person_linked", f"Pessoa '{pessoa.name}' vinculada ao card", person_id)
        return self.repo.listar(card.id)

    def desvincular(self, card: Card, person_id: int, user: User) -> List[CardPerson]:
        vinculo = self._vinculo(card, person_id)
        if vinculo.is_responsible:
            self._barrar_ultimo_responsavel(card)
        nome = vinculo.person.name

        self.repo.remover(vinculo)
        self.repo.renumerar(card.id)
        self.sincronizar_principal(card)
        self.db.commit()
        self._registrar(card, user, "person_unlinked", f"Pessoa '{nome}' desvinculada do card", person_id)
        return self.repo.listar(card.id)

    def marcar_responsavel(self, card: Card, person_id: int, valor: bool, user: User) -> List[CardPerson]:
        vinculo = self._vinculo(card, person_id)
        if vinculo.is_responsible == valor:
            return self.repo.listar(card.id)
        if not valor:
            self._barrar_ultimo_responsavel(card)

        vinculo.is_responsible = valor
        self.sincronizar_principal(card)
        self.db.commit()
        if valor:
            tipo, texto = "person_responsible_set", "marcada como responsável"
        else:
            tipo, texto = "person_responsible_unset", "desmarcada como responsável"
        self._registrar(card, user, tipo, f"Pessoa '{vinculo.person.name}' {texto}", person_id)
        return self.repo.listar(card.id)

    def mover(self, card: Card, person_id: int, direcao: str, user: User) -> List[CardPerson]:
        if direcao not in ("subir", "descer"):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Direção inválida: use 'subir' ou 'descer'.",
            )
        vinculos = self.listar(card)
        indice = next((i for i, v in enumerate(vinculos) if v.person_id == person_id), None)
        if indice is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não está neste negócio.")
        vizinho = indice - 1 if direcao == "subir" else indice + 1
        if vizinho < 0 or vizinho >= len(vinculos):
            return vinculos

        a, b = vinculos[indice], vinculos[vizinho]
        a.position, b.position = b.position, a.position
        self.sincronizar_principal(card)
        self.db.commit()
        return self.repo.listar(card.id)

    def copiar(self, origem: Card, destino: Card) -> None:
        """Deixa a lista do destino igual à da origem (ordem e checks).
        Usado ao reabrir e ao clonar card."""
        for vinculo in self.repo.listar(destino.id):
            self.repo.remover(vinculo)
        for vinculo in self.listar(origem):
            self.repo.adicionar(
                destino.id, vinculo.person_id, position=vinculo.position,
                is_responsible=vinculo.is_responsible, created_by_id=vinculo.created_by_id,
            )
        self.repo.renumerar(destino.id)
        self.sincronizar_principal(destino)
        self.db.commit()

    def remover_pessoa_de_todos(self, person_id: int) -> None:
        """Antes de excluir a pessoa do cadastro: tira dos cards e recalcula a
        principal de cada um. Não respeita o bloqueio do último responsável —
        é uma ação do cadastro de Pessoas, não do card."""
        for card_id in self.repo.cards_da_pessoa(person_id):
            vinculo = self.repo.buscar(card_id, person_id)
            self.repo.remover(vinculo)
            self.repo.renumerar(card_id)
            card = self.db.query(Card).filter(Card.id == card_id).first()
            if card is not None:
                self.sincronizar_principal(card)
        self.db.commit()

    def sincronizar_principal(self, card: Card) -> None:
        """cards.person_id = primeiro responsável; sem responsável, Pessoa 1."""
        self.db.flush()
        vinculos = self.repo.listar(card.id)
        principal = next((v for v in vinculos if v.is_responsible), None)
        if principal is None and vinculos:
            principal = vinculos[0]
        card.person_id = principal.person_id if principal else None
        self.db.flush()

    # ── Internos ─────────────────────────────────────────────────────────────

    def _vinculo(self, card: Card, person_id: int) -> CardPerson:
        self.listar(card)
        vinculo = self.repo.buscar(card.id, person_id)
        if vinculo is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Pessoa não está neste negócio.")
        return vinculo

    def _barrar_ultimo_responsavel(self, card: Card) -> None:
        responsaveis = [v for v in self.repo.listar(card.id) if v.is_responsible]
        if len(responsaveis) <= 1 and self.exige_responsavel(card):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=MSG_ULTIMO_RESPONSAVEL)

    def _registrar(self, card: Card, user: User, tipo: str, descricao: str, person_id: int) -> None:
        self.activities.create(
            card_id=card.id,
            user_id=user.id,
            activity_type=tipo,
            description=descricao,
            activity_metadata={"person_id": person_id},
        )
```

- [ ] **Step 4: Rodar e ver passar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py -q -p no:cacheprovider`
Expected: todos passam (1 + 22 testes, contando os 3 casos parametrizados).

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add backend/app/services/card_person_service.py backend/tests/unit/test_card_pessoas.py
git commit -F - <<'EOF'
feat(contatos): servico de pessoas do card com responsavel e pessoa principal

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 3: API + compatibilidade (link antigo, reabrir/clonar, exclusão, filtro, agente)

**Files:**
- Create: `backend/app/schemas/card_person.py`
- Modify: `backend/app/api/v1/endpoints/cards.py`
- Modify: `backend/app/services/card_service.py` (`link_person_to_card`, `unlink_person_from_card`, reabrir, clonar)
- Modify: `backend/app/services/person_service.py` (`delete_person`)
- Modify: `backend/app/repositories/card_repository.py` (2 filtros `person_id`)
- Modify: `backend/app/api/deps.py` (`exigir_card_aberto_do_dono_se_agente`)
- Test: `backend/tests/unit/test_card_pessoas_integracao.py`

- [ ] **Step 1: Testes que falham**

Criar `backend/tests/unit/test_card_pessoas_integracao.py`:

```python
"""
Compatibilidade dos caminhos antigos com a lista de pessoas do card, e os
endpoints novos /cards/{id}/persons.
"""
import pytest
from fastapi.testclient import TestClient

from app.models.card import Card
from app.models.card_person import CardPerson
from app.models.person import Person
from app.repositories.card_repository import CardRepository
from app.services.card_person_service import CardPersonService
from app.services.card_service import CardService
from app.services.person_service import PersonService


def _pessoa(db, nome, **campos):
    p = Person(name=nome, **campos)
    db.add(p)
    db.commit()
    return p


def _nomes(db, card_id):
    vinculos = db.query(CardPerson).filter_by(card_id=card_id).order_by(CardPerson.position).all()
    return [(db.get(Person, v.person_id).name, v.position, v.is_responsible) for v in vinculos]


class TestLinkAntigo:

    def test_link_antigo_adiciona_sem_substituir(self, db, test_card, test_admin_user):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardService(db)
        svc.link_person_to_card(test_card.id, a.id, test_admin_user)
        card = svc.link_person_to_card(test_card.id, b.id, test_admin_user)
        assert _nomes(db, test_card.id) == [("Ana", 1, False), ("Bia", 2, False)]
        assert card.person_id == a.id

    def test_link_antigo_da_mesma_pessoa_nao_duplica(self, db, test_card, test_admin_user):
        a = _pessoa(db, "Ana")
        svc = CardService(db)
        svc.link_person_to_card(test_card.id, a.id, test_admin_user)
        svc.link_person_to_card(test_card.id, a.id, test_admin_user)
        assert _nomes(db, test_card.id) == [("Ana", 1, False)]

    def test_unlink_antigo_tira_a_principal(self, db, test_card, test_admin_user):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardService(db)
        svc.link_person_to_card(test_card.id, a.id, test_admin_user)
        svc.link_person_to_card(test_card.id, b.id, test_admin_user)
        card = svc.unlink_person_from_card(test_card.id, test_admin_user)
        assert _nomes(db, test_card.id) == [("Bia", 1, False)]
        assert card.person_id == b.id


class TestCopiar:

    def test_copia_ordem_e_checks(self, db, test_card, test_lists, test_admin_user):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(test_card, a.id, test_admin_user)
        svc.vincular(test_card, b.id, test_admin_user)
        svc.marcar_responsavel(test_card, b.id, True, test_admin_user)

        novo = Card(title="Clone", list_id=test_lists[0].id, position=1, person_id=b.id)
        db.add(novo)
        db.commit()
        svc.copiar(test_card, novo)

        assert _nomes(db, novo.id) == [("Ana", 1, False), ("Bia", 2, True)]
        assert novo.person_id == b.id


class TestExclusaoDePessoa:

    def test_excluir_a_principal_passa_para_a_proxima(self, db, test_card, test_admin_user):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(test_card, a.id, test_admin_user)
        svc.vincular(test_card, b.id, test_admin_user)

        PersonService(db).delete_person(a.id)

        db.refresh(test_card)
        assert _nomes(db, test_card.id) == [("Bia", 1, False)]
        assert test_card.person_id == b.id


class TestFiltroPorPessoa:

    def test_acha_o_card_pela_pessoa_2(self, db, test_card, test_board, test_admin_user):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        svc = CardPersonService(db)
        svc.vincular(test_card, a.id, test_admin_user)
        svc.vincular(test_card, b.id, test_admin_user)

        cards = CardRepository(db).list_by_board(board_id=test_board.id, person_id=b.id)
        assert [c.id for c in cards] == [test_card.id]


class TestEndpoints:

    def test_vincular_marcar_e_listar(self, client: TestClient, admin_headers, db, test_card):
        a, b = _pessoa(db, "Ana"), _pessoa(db, "Bia")
        base = f"/api/v1/cards/{test_card.id}/persons"

        assert client.post(base, json={"person_id": a.id}, headers=admin_headers).status_code == 200
        assert client.post(base, json={"person_id": b.id}, headers=admin_headers).status_code == 200
        r = client.patch(f"{base}/{b.id}", json={"is_responsible": True}, headers=admin_headers)
        assert r.status_code == 200

        r = client.get(base, headers=admin_headers)
        corpo = r.json()
        assert [(p["person"]["name"], p["position"], p["is_responsible"], p["is_destinatario"]) for p in corpo] == [
            ("Ana", 1, False, False),
            ("Bia", 2, True, True),
        ]

        r = client.post(base, json={"person_id": a.id}, headers=admin_headers)
        assert r.status_code == 409

        r = client.delete(f"{base}/{a.id}", headers=admin_headers)
        assert [p["person"]["name"] for p in r.json()] == ["Bia"]
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas_integracao.py -q -p no:cacheprovider`
Expected: FAIL — link antigo substitui (`[("Bia", ...)]`), filtro não acha, endpoints 404/405. (A classe `TestEndpoints` leva ~1 min por causa do `client`.)

- [ ] **Step 3: Schemas**

Criar `backend/app/schemas/card_person.py`:

```python
"""
Schemas das pessoas do card de Vendas (Pessoa 1, 2, 3…).
"""
from typing import Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.person import PersonResponse


class CardPersonAdd(BaseModel):
    person_id: int = Field(..., description="ID da pessoa a vincular ao negócio")


class CardPersonUpdate(BaseModel):
    is_responsible: Optional[bool] = Field(None, description="Liga/desliga o check de Responsável")
    mover: Optional[Literal["subir", "descer"]] = Field(None, description="Troca de posição com o vizinho")


class CardPersonResponse(BaseModel):
    id: int
    person_id: int
    position: int = Field(..., description="Ordem na tela: 1 = Pessoa 1")
    is_responsible: bool
    is_destinatario: bool = Field(
        ..., description="Recebe e-mails/convites: responsáveis, ou a Pessoa 1 se ninguém estiver marcado"
    )
    person: PersonResponse
```

- [ ] **Step 4: Endpoints**

Em `backend/app/api/v1/endpoints/cards.py`:

1. Nos imports do topo, acrescentar:

```python
from app.schemas.card_person import CardPersonAdd, CardPersonResponse, CardPersonUpdate
from app.schemas.person import PersonResponse
from app.services.card_person_service import CardPersonService
```

(Se `PersonResponse` já estiver importado no arquivo, não repetir.)

2. Na doc do `@router.post("/{card_id}/person", ...)`, trocar a linha
`    - Substitui a pessoa anterior se já houver uma vinculada` por
`    - Adiciona ao fim da lista de pessoas do negócio (não substitui as outras)`.
Na doc do `@router.delete("/{card_id}/person", ...)`, trocar
`    - Remove a vinculação da pessoa do card (person_id = NULL)` por
`    - Desvincula a pessoa principal do negócio; a próxima da lista assume`.

3. Logo **antes** de `@router.get("/search/global", ...)`, acrescentar:

```python
def _resposta_pessoas(db: Session, card) -> List[CardPersonResponse]:
    service = CardPersonService(db)
    vinculos = service.listar(card)
    destinatarios = {p.id for p in service.destinatarios(card)}
    return [
        CardPersonResponse(
            id=v.id,
            person_id=v.person_id,
            position=v.position,
            is_responsible=v.is_responsible,
            is_destinatario=v.person_id in destinatarios,
            person=PersonResponse.model_validate(v.person),
        )
        for v in vinculos
    ]


@router.get(
    "/{card_id}/persons",
    response_model=List[CardPersonResponse],
    summary="Pessoas do negócio",
    description="Pessoa 1, 2, 3… do card, em ordem, com o check de Responsável.",
)
async def listar_pessoas_do_card(
    card_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
) -> Any:
    card = CardService(db).get_card_by_id(card_id, current_user)
    return _resposta_pessoas(db, card)


@router.post(
    "/{card_id}/persons",
    response_model=List[CardPersonResponse],
    summary="Vincular mais uma pessoa ao negócio",
    description="Entra no fim da lista, sem o check de Responsável. 409 se já estiver no negócio.",
)
async def vincular_pessoa_ao_card(
    card_id: int,
    dados: CardPersonAdd,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    exigir_card_do_dono_se_agente(db, current_user, card_id)
    card = CardService(db).get_card_by_id(card_id, current_user)
    CardPersonService(db).vincular(card, dados.person_id, current_user)
    return _resposta_pessoas(db, card)


@router.patch(
    "/{card_id}/persons/{person_id}",
    response_model=List[CardPersonResponse],
    summary="Marcar responsável ou mudar a ordem",
    description=(
        "`is_responsible` liga/desliga o check; `mover` = subir/descer. Do Agendado em diante "
        "não deixa desmarcar o último responsável (422)."
    ),
)
async def atualizar_pessoa_do_card(
    card_id: int,
    person_id: int,
    dados: CardPersonUpdate,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    exigir_card_do_dono_se_agente(db, current_user, card_id)
    card = CardService(db).get_card_by_id(card_id, current_user)
    service = CardPersonService(db)
    if dados.is_responsible is not None:
        service.marcar_responsavel(card, person_id, dados.is_responsible, current_user)
    if dados.mover is not None:
        service.mover(card, person_id, dados.mover, current_user)
    return _resposta_pessoas(db, card)


@router.delete(
    "/{card_id}/persons/{person_id}",
    response_model=List[CardPersonResponse],
    summary="Desvincular uma pessoa do negócio",
    description="A pessoa continua no cadastro. Do Agendado em diante não deixa tirar o último responsável (422).",
)
async def desvincular_pessoa_do_card(
    card_id: int,
    person_id: int,
    current_user: User = Depends(require_not_viewer()),
    db: Session = Depends(get_db),
) -> Any:
    exigir_card_do_dono_se_agente(db, current_user, card_id)
    card = CardService(db).get_card_by_id(card_id, current_user)
    CardPersonService(db).desvincular(card, person_id, current_user)
    return _resposta_pessoas(db, card)
```

> Conferir que `List`, `Any`, `Session`, `User`, `CardService`, `get_current_active_user`, `require_not_viewer` e `exigir_card_do_dono_se_agente` já estão importados no topo de `cards.py` (estão em 08/12/2026). Se algum faltar, adicionar.

- [ ] **Step 5: Link/unlink antigos no `CardService`**

Em `backend/app/services/card_service.py`, substituir o **corpo inteiro** de `link_person_to_card` e `unlink_person_from_card` (mantendo assinatura e docstring, ajustando a docstring) por:

```python
    def link_person_to_card(self, card_id: int, person_id: int, current_user: User) -> Card:
        """
        Vincula uma pessoa ao card — no fim da lista de pessoas, sem substituir
        as outras. Se ela já estiver no card, não faz nada.
        (Caminho antigo: o novo é CardPersonService.vincular.)
        """
        from app.services.card_person_service import CardPersonService

        card = self.get_card_by_id(card_id, current_user)
        service = CardPersonService(self.db)
        if not any(v.person_id == person_id for v in service.listar(card)):
            service.vincular(card, person_id, current_user)
        self.db.refresh(card)
        return card

    def unlink_person_from_card(self, card_id: int, current_user: User) -> Card:
        """
        Desvincula a pessoa principal do card; a próxima da lista assume.
        (Caminho antigo: o novo é CardPersonService.desvincular.)
        """
        from app.services.card_person_service import CardPersonService

        card = self.get_card_by_id(card_id, current_user)
        service = CardPersonService(self.db)
        service.listar(card)
        if card.person_id:
            service.desvincular(card, card.person_id, current_user)
        self.db.refresh(card)
        return card
```

- [ ] **Step 6: Reabrir e clonar copiam a lista**

Ainda em `card_service.py`:

a) No reabrir, logo **depois** do bloco que termina com
`            print(f"[REOPEN] Aviso: erro ao vincular client_id/person_id/contact_info: {e}")`, acrescentar:

```python

        # Pessoas do negócio: copia a lista inteira (ordem e responsáveis)
        try:
            from app.services.card_person_service import CardPersonService
            CardPersonService(self.db).copiar(original_card, new_card)
        except Exception as e:
            self.db.rollback()
            print(f"[REOPEN] Aviso: erro ao copiar pessoas do negócio: {e}")
```

b) No clonar, trocar:

```python
        self.db.add(new_card)
        self.db.commit()
        self.db.refresh(new_card)
        parcerias_vendas.registrar(self.db, new_card.id, current_user, aviso_parcerias)

        # Registra entrada inicial na lista de histórico
        try:
            self.db.add(CardListHistory(
```

por:

```python
        self.db.add(new_card)
        self.db.commit()
        self.db.refresh(new_card)
        parcerias_vendas.registrar(self.db, new_card.id, current_user, aviso_parcerias)

        # Pessoas do negócio: copia a lista inteira (ordem e responsáveis)
        try:
            from app.services.card_person_service import CardPersonService
            CardPersonService(self.db).copiar(original_card, new_card)
        except Exception as e:
            self.db.rollback()
            print(f"[CLONE] Aviso: erro ao copiar pessoas do negócio: {e}")

        # Registra entrada inicial na lista de histórico
        try:
            self.db.add(CardListHistory(
```

- [ ] **Step 7: Exclusão de pessoa**

Em `backend/app/services/person_service.py`, em `delete_person`, trocar:

```python
        # Deleta (hard delete)
        self.repository.delete(person)
```

por:

```python
        # Tira a pessoa dos cards antes, recalculando a pessoa principal de cada
        # um (senão o SET NULL deixaria o card sem principal com outras na lista)
        from app.services.card_person_service import CardPersonService
        CardPersonService(self.db).remover_pessoa_de_todos(person_id)

        # Deleta (hard delete)
        self.repository.delete(person)
```

> O `PersonService` guarda a sessão em `self.db` (conferido em 08/12/2026).

- [ ] **Step 8: Filtro `person_id` na listagem**

Em `backend/app/repositories/card_repository.py`, há **dois** trechos iguais (em `list_by_board` e em `count_by_board`):

```python
        if person_id is not None:
            query = query.filter(Card.person_id == person_id)
```

Trocar os dois por:

```python
        if person_id is not None:
            # A pessoa pode estar em qualquer posição do card, não só como principal
            from sqlalchemy import exists, or_
            from app.models.card_person import CardPerson
            query = query.filter(or_(
                Card.person_id == person_id,
                exists().where(CardPerson.card_id == Card.id, CardPerson.person_id == person_id),
            ))
```

- [ ] **Step 9: Token de agente**

Em `backend/app/api/deps.py`, em `exigir_card_aberto_do_dono_se_agente`, trocar:

```python
    elif person_id is not None:
        query = query.filter(Card.person_id == person_id)
```

por:

```python
    elif person_id is not None:
        from sqlalchemy import exists
        from app.models.card_person import CardPerson
        query = query.filter(or_(
            Card.person_id == person_id,
            exists().where(CardPerson.card_id == Card.id, CardPerson.person_id == person_id),
        ))
```

e ajustar a docstring: `"""Token de agente: cliente/contato só se ligado (Card.client_id / pessoas do card)`.

- [ ] **Step 10: Rodar e ver passar (+ regressão)**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py tests/unit/test_card_pessoas_integracao.py tests/unit/test_token_agente_vendas.py tests/unit/test_parcerias_cliente_pessoa.py -q -p no:cacheprovider`
Expected: todos passam.

- [ ] **Step 11: Commit** (perguntar antes)

```bash
git add backend/app/schemas/card_person.py backend/app/api/v1/endpoints/cards.py \
  backend/app/services/card_service.py backend/app/services/person_service.py \
  backend/app/repositories/card_repository.py backend/app/api/deps.py \
  backend/tests/unit/test_card_pessoas_integracao.py
git commit -F - <<'EOF'
feat(contatos): endpoints de pessoas do card e compatibilidade com o vinculo antigo

Link antigo adiciona sem substituir; reabrir/clonar copiam a lista; excluir
pessoa recalcula a principal; filtro por pessoa e token de agente olham a lista.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 4: Travas de etapa (Lead Novo e Agendado)

**Files:**
- Modify: `backend/app/services/card_person_service.py` (2 métodos)
- Modify: `backend/app/services/card_service.py` (`_validate_stage_advancement`)
- Test: `backend/tests/unit/test_card_pessoas_travas.py`

- [ ] **Step 1: Testes que falham**

Criar `backend/tests/unit/test_card_pessoas_travas.py`:

```python
"""
Travas do board Prospecção com várias pessoas:
- Lead Novo → Prospecção: ao menos 1 pessoa no card.
- Conectado → Agendado: ao menos 1 responsável, e cada responsável com nome,
  e-mail, cargo e área.
"""
import pytest
from fastapi import HTTPException

from app.services.card_person_service import CardPersonService
from app.services.card_service import CardService
from tests.unit.test_card_pessoas import COMPLETA, _card, _pessoa, listas  # noqa: F401


def _detalhe(db, card, origem, destino):
    with pytest.raises(HTTPException) as erro:
        CardService(db)._validate_stage_advancement(card, origem, destino)
    return erro.value.detail


class TestLeadNovo:

    def test_sem_pessoa_barra(self, db, listas):
        p = listas["prospeccao"]
        card = _card(db, p[0])
        assert "contato vinculado ao negócio" in _detalhe(db, card, p[0], p[1])

    def test_com_pessoa_nao_cobra_contato(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _card(db, p[0])
        CardPersonService(db).vincular(card, _pessoa(db, "Ana").id, test_salesperson_user)
        assert "contato vinculado ao negócio" not in _detalhe(db, card, p[0], p[1])


class TestAgendado:

    def test_sem_responsavel_barra(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _card(db, p[2])
        CardPersonService(db).vincular(card, _pessoa(db, "Ana", **COMPLETA).id, test_salesperson_user)
        assert "ao menos 1 contato marcado como responsável" in _detalhe(db, card, p[2], p[4])

    def test_responsavel_incompleto_aparece_pelo_nome(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _card(db, p[2])
        svc = CardPersonService(db)
        maria = _pessoa(db, "Maria Souza", position="Compras")
        svc.vincular(card, maria.id, test_salesperson_user)
        svc.marcar_responsavel(card, maria.id, True, test_salesperson_user)

        detalhe = _detalhe(db, card, p[2], p[4])
        assert "e-mail do contato (Maria Souza)" in detalhe
        assert "área/departamento do contato (Maria Souza)" in detalhe
        assert "cargo do contato (Maria Souza)" not in detalhe

    def test_nao_responsavel_incompleto_nao_e_cobrado(self, db, listas, test_salesperson_user):
        p = listas["prospeccao"]
        card = _card(db, p[2])
        svc = CardPersonService(db)
        ana = _pessoa(db, "Ana", **COMPLETA)
        svc.vincular(card, ana.id, test_salesperson_user)
        svc.marcar_responsavel(card, ana.id, True, test_salesperson_user)
        svc.vincular(card, _pessoa(db, "Bia").id, test_salesperson_user)

        detalhe = _detalhe(db, card, p[2], p[4])  # ainda barra por produto, nota etc.
        assert "do contato (" not in detalhe
        assert "contato marcado como responsável" not in detalhe
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas_travas.py -q -p no:cacheprovider`
Expected: FAIL nos testes de Agendado (as mensagens novas ainda não existem). Os de Lead Novo podem já passar, porque o sincronismo preenche `card.person_id` — tudo bem, eles protegem contra regressão.

- [ ] **Step 3: Métodos de pendência no service**

Em `backend/app/services/card_person_service.py`, logo depois de `exige_responsavel`, acrescentar:

```python
    def pendencias_lead_novo(self, card: Card) -> List[str]:
        """Lead Novo → Prospecção: ao menos 1 pessoa no card."""
        return [] if self.listar(card) else ["contato vinculado ao negócio"]

    def pendencias_agendado(self, card: Card) -> List[str]:
        """Conectado → Agendado: ao menos 1 responsável, e cada um com nome,
        e-mail, cargo e área (o convite vai para todos os marcados)."""
        responsaveis = [v.person for v in self.listar(card) if v.is_responsible]
        if not responsaveis:
            return ["ao menos 1 contato marcado como responsável"]
        faltas: List[str] = []
        for pessoa in responsaveis:
            nome = (pessoa.name or "").strip() or f"pessoa #{pessoa.id}"
            if not (pessoa.name or "").strip():
                faltas.append(f"nome do contato ({nome})")
            if not email_principal(pessoa):
                faltas.append(f"e-mail do contato ({nome})")
            if not (pessoa.position or "").strip():
                faltas.append(f"cargo do contato ({nome})")
            if not (pessoa.area or "").strip():
                faltas.append(f"área/departamento do contato ({nome})")
        return faltas
```

- [ ] **Step 4: Usar no `_validate_stage_advancement`**

Em `backend/app/services/card_service.py`:

a) Trocar:

```python
            if not card.person_id:
                missing.append("contato vinculado ao negócio")
```

por:

```python
            from app.services.card_person_service import CardPersonService
            pessoas_do_card = CardPersonService(self.db)
            missing.extend(pessoas_do_card.pendencias_lead_novo(card))
```

b) Trocar o bloco inteiro:

```python
                # Dados detalhados do contato (exigidos aqui, não em Lead Novo)
                if card.person_id:
                    person = self.db.query(Person).filter(Person.id == card.person_id).first()
                    if person:
                        if not (person.name or "").strip():
                            missing.append("nome do contato")
                        has_email = any([
                            (person.email or "").strip(),
                            (person.email_commercial or "").strip(),
                            (person.email_personal or "").strip(),
                            (person.email_alternative or "").strip(),
                        ])
                        if not has_email:
                            missing.append("e-mail do contato")
                        if not (person.position or "").strip():
                            missing.append("cargo do contato")
                        if not (person.area or "").strip():
                            missing.append("área/departamento do contato")
```

por:

```python
                # Responsáveis (exigidos aqui, não em Lead Novo): ao menos 1, e
                # cada um com nome, e-mail, cargo e área — o convite vai para todos
                missing.extend(pessoas_do_card.pendencias_agendado(card))
```

> `pessoas_do_card` é criado no item (a), que roda sempre que este bloco roda (mesmo `if` externo). Se o import de `Person` no topo do método ficar sem uso, pode deixar — não quebra.

- [ ] **Step 5: Rodar e ver passar (+ regressão)**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas_travas.py tests/unit/test_card_pessoas.py tests/unit/test_parcerias_cliente_pessoa.py -q -p no:cacheprovider`
Expected: todos passam.

- [ ] **Step 6: Commit** (perguntar antes)

```bash
git add backend/app/services/card_person_service.py backend/app/services/card_service.py \
  backend/tests/unit/test_card_pessoas_travas.py
git commit -F - <<'EOF'
feat(contatos): trava do Agendado exige responsavel com dados completos

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 5: Convite, lembrete e Teams usam os destinatários

**Files:**
- Modify: `backend/app/services/reunioes/convidados.py`
- Modify: `backend/app/services/notificacoes/lembrete_reuniao.py`
- Modify: `backend/app/api/v1/endpoints/card_tasks.py` (2 fallbacks)
- Modify: `backend/tests/unit/test_sugestoes_de_reuniao.py` (rótulos)
- Test: `backend/tests/unit/test_card_pessoas_destinatarios.py`

- [ ] **Step 1: Testes que falham**

Criar `backend/tests/unit/test_card_pessoas_destinatarios.py`:

```python
"""
Convite de reunião e lembretes falam com os responsáveis do card (ou a
Pessoa 1, se ninguém estiver marcado).
"""
from datetime import datetime

from app.models.card_task import CardTask
from app.models.person import Person
from app.services.card_person_service import CardPersonService
from app.services.notificacoes.lembrete_reuniao import convidados_do_convite
from app.services.reunioes.convidados import sugerir_convidados


def _pessoa(db, nome, **campos):
    p = Person(name=nome, **campos)
    db.add(p)
    db.commit()
    return p


def _por_email(convidados):
    return {c["email"]: (c["rotulo"], c["marcado"]) for c in convidados}


class TestSugestao:

    def test_responsaveis_marcados_e_os_outros_a_mao(self, db, test_card, test_salesperson_user):
        ana = _pessoa(db, "Ana", email="ana@acme.com", email_commercial="ana.com@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        caio = _pessoa(db, "Caio", email_commercial="caio@acme.com")
        svc = CardPersonService(db)
        for p in (ana, bia, caio):
            svc.vincular(test_card, p.id, test_salesperson_user)
        svc.marcar_responsavel(test_card, ana.id, True, test_salesperson_user)
        svc.marcar_responsavel(test_card, caio.id, True, test_salesperson_user)

        r = _por_email(sugerir_convidados(db, test_card))

        assert r[test_salesperson_user.email] == ("Vendedor", True)
        assert r["ana@acme.com"] == ("Ana (principal)", True)
        assert r["ana.com@acme.com"] == ("Ana (comercial)", False)
        assert r["caio@acme.com"] == ("Caio (comercial)", True)
        assert r["bia@acme.com"] == ("Bia (principal)", False)

    def test_sem_responsavel_marca_a_pessoa_1(self, db, test_card, test_salesperson_user):
        ana = _pessoa(db, "Ana", email="ana@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        svc = CardPersonService(db)
        svc.vincular(test_card, ana.id, test_salesperson_user)
        svc.vincular(test_card, bia.id, test_salesperson_user)

        r = _por_email(sugerir_convidados(db, test_card))
        assert r["ana@acme.com"] == ("Ana (principal)", True)
        assert r["bia@acme.com"] == ("Bia (principal)", False)


class TestLembreteSemLista:

    def test_reuniao_antiga_usa_os_responsaveis(
        self, db, test_card, test_salesperson_user, test_admin_user, monkeypatch
    ):
        from app.core.config import settings
        monkeypatch.setattr(settings, "DAILY_DEV_MODE", False)  # trava de homologação cortaria os externos

        ana = _pessoa(db, "Ana", email="ana@acme.com")
        bia = _pessoa(db, "Bia", email="bia@acme.com")
        svc = CardPersonService(db)
        svc.vincular(test_card, ana.id, test_salesperson_user)
        svc.vincular(test_card, bia.id, test_salesperson_user)
        svc.marcar_responsavel(test_card, bia.id, True, test_salesperson_user)

        task = CardTask(
            card_id=test_card.id, title="Reunião", task_type="meeting",
            assigned_to_id=test_salesperson_user.id, due_date=datetime(2026, 12, 10, 14, 0),
            invited_emails=None,
        )
        db.add(task)
        db.commit()

        emails = convidados_do_convite(db, task, test_admin_user)
        assert "bia@acme.com" in emails
        assert "ana@acme.com" not in emails
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas_destinatarios.py -q -p no:cacheprovider`
Expected: FAIL nos testes de sugestão (rótulos ainda "Contato (principal)" e a Bia não aparece). O do lembrete pode já passar, porque a Bia é a principal — ele protege contra regressão.

- [ ] **Step 3: `sugerir_convidados`**

Em `backend/app/services/reunioes/convidados.py`:

a) Atualizar o parágrafo da docstring do módulo:

```
Vêm marcados o vendedor e o e-mail principal de cada responsável do card (ou da
Pessoa 1, se ninguém estiver marcado). Os outros e-mails dessas pessoas e os das
demais pessoas do card ficam à mão, desmarcados.
```

b) Trocar o bloco:

```python
    if card.person_id:
        pessoa = db.query(Person).filter(Person.id == card.person_id).first()
        if pessoa:
            candidatos.extend([
                (pessoa.email, "Contato (principal)", True),
                (pessoa.email_commercial, "Contato (comercial)", False),
                (pessoa.email_personal, "Contato (pessoal)", False),
            ])
```

por:

```python
    from app.services.card_person_service import CardPersonService, email_principal

    pessoas_do_card = CardPersonService(db)
    vinculos = pessoas_do_card.listar(card)
    destinatarios = {p.id for p in pessoas_do_card.destinatarios(card)}

    for vinculo in vinculos:
        pessoa = vinculo.person
        if pessoa.id not in destinatarios:
            continue
        principal = email_principal(pessoa)
        for email, tipo in (
            (pessoa.email, "principal"),
            (pessoa.email_commercial, "comercial"),
            (pessoa.email_personal, "pessoal"),
        ):
            candidatos.append((email, f"{pessoa.name} ({tipo})", bool(email) and email.strip() == principal))

    for vinculo in vinculos:
        pessoa = vinculo.person
        if pessoa.id in destinatarios:
            continue
        principal = email_principal(pessoa)
        if principal:
            rotulo = next(
                (f"{pessoa.name} ({tipo})" for email, tipo in (
                    (pessoa.email, "principal"),
                    (pessoa.email_commercial, "comercial"),
                    (pessoa.email_personal, "pessoal"),
                    (pessoa.email_alternative, "alternativo"),
                ) if email and email.strip() == principal),
                f"{pessoa.name}",
            )
            candidatos.append((principal, rotulo, False))
```

e remover a linha `from app.models.person import Person` do começo da função (ficou sem uso).

- [ ] **Step 4: Fallback do lembrete**

Em `backend/app/services/notificacoes/lembrete_reuniao.py`, em `convidados_do_convite`, trocar:

```python
        if card and card.person:
            emails += [card.person.email, card.person.email_commercial, card.person.email_personal]
```

por:

```python
        if card:
            from app.services.card_person_service import CardPersonService
            emails += CardPersonService(db).emails_destinatarios(card)
```

e na docstring trocar `card e e-mails do contato.` por `card e e-mails dos responsáveis (ou da Pessoa 1).`

- [ ] **Step 5: Fallbacks em `card_tasks.py`**

Em `backend/app/api/v1/endpoints/card_tasks.py`:

a) (criação do evento no Teams, ~linha 1080) trocar:

```python
            if card and card.person_id:
                person = db.query(Person).filter(Person.id == card.person_id).first()
                if person:
                    for email in [person.email, person.email_commercial, person.email_personal]:
                        if email and email.strip() and email not in attendee_emails:
                            attendee_emails.append(email.strip())
```

por:

```python
            if card:
                from app.services.card_person_service import CardPersonService
                for email in CardPersonService(db).emails_destinatarios(card):
                    if email not in attendee_emails:
                        attendee_emails.append(email)
```

b) (reenvio do convite, ~linha 1560) trocar:

```python
        if card and card.person:
            for email in (
                card.person.email, card.person.email_commercial, card.person.email_personal
            ):
                if email and email.strip() and email.strip() not in attendee_emails:
                    attendee_emails.append(email.strip())
```

por:

```python
        if card:
            from app.services.card_person_service import CardPersonService
            for email in CardPersonService(db).emails_destinatarios(card):
                if email not in attendee_emails:
                    attendee_emails.append(email)
```

Nos dois lugares, atualizar o comentário "vendedor do negócio + os e-mails do contato" para "vendedor do negócio + os e-mails dos responsáveis (ou da Pessoa 1)". Se o `from app.models.person import Person` do bloco (a) ficar sem uso, removê-lo.

- [ ] **Step 6: Rótulo novo no teste existente**

Em `backend/tests/unit/test_sugestoes_de_reuniao.py`, `test_cada_endereco_tem_rotulo`: trocar as duas linhas

```python
        assert rotulos["maria@acme.com"] == "Contato (principal)"
        assert rotulos["comercial@acme.com"] == "Contato (comercial)"
```

por (o nome vem da pessoa do fixture `card_completo`):

```python
        from app.models.person import Person
        nome = db.query(Person).filter(Person.id == card_completo.person_id).first().name
        assert rotulos["maria@acme.com"] == f"{nome} (principal)"
        assert rotulos["comercial@acme.com"] == f"{nome} (comercial)"
```

e acrescentar `db` aos parâmetros do teste: `self, client: TestClient, salesperson_headers, card_completo, db`.

- [ ] **Step 7: Rodar e ver passar (+ regressão de reuniões)**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas_destinatarios.py tests/unit/test_sugestoes_de_reuniao.py tests/unit/test_convidados_do_convite.py tests/unit/test_lembrete_reuniao.py tests/unit/test_convite_e_reagendamento.py -q -p no:cacheprovider`
Expected: todos passam (os que usam `client` demoram).

- [ ] **Step 8: Commit** (perguntar antes)

```bash
git add backend/app/services/reunioes/convidados.py backend/app/services/notificacoes/lembrete_reuniao.py \
  backend/app/api/v1/endpoints/card_tasks.py backend/tests/unit/test_sugestoes_de_reuniao.py \
  backend/tests/unit/test_card_pessoas_destinatarios.py
git commit -F - <<'EOF'
feat(contatos): convite e lembretes de reuniao vao para os responsaveis

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 6: Tela "Informação de contato" em lista

**Files:**
- Modify: `frontend/src/services/personService.ts`
- Create: `frontend/src/components/cardDetails/PessoaDetalhes.tsx`
- Modify (reescrita): `frontend/src/components/cardDetails/ContactSection.tsx`

- [ ] **Step 1: API no `personService`**

Em `frontend/src/services/personService.ts`, logo depois de `unlinkFromCard`, acrescentar:

```ts
/**
 * Pessoa do negócio (Pessoa 1, 2, 3…) com o check de Responsável.
 * `is_destinatario`: recebe e-mails/convites (responsáveis, ou a Pessoa 1 se ninguém estiver marcado).
 */
export interface CardPessoa {
  id: number;
  person_id: number;
  position: number;
  is_responsible: boolean;
  is_destinatario: boolean;
  person: Person;
}

const listCardPersons = async (cardId: number): Promise<CardPessoa[]> => {
  const response = await api.get(`/api/v1/cards/${cardId}/persons`);
  return response.data;
};

const addCardPerson = async (cardId: number, personId: number): Promise<CardPessoa[]> => {
  const response = await api.post(`/api/v1/cards/${cardId}/persons`, { person_id: personId });
  return response.data;
};

const updateCardPerson = async (
  cardId: number,
  personId: number,
  data: { is_responsible?: boolean; mover?: "subir" | "descer" }
): Promise<CardPessoa[]> => {
  const response = await api.patch(`/api/v1/cards/${cardId}/persons/${personId}`, data);
  return response.data;
};

const removeCardPerson = async (cardId: number, personId: number): Promise<CardPessoa[]> => {
  const response = await api.delete(`/api/v1/cards/${cardId}/persons/${personId}`);
  return response.data;
};

/** Primeiro e-mail preenchido entre principal, comercial, pessoal e alternativo. */
export const emailPrincipal = (p: Person): string | null =>
  [p.email, p.email_commercial, p.email_personal, p.email_alternative]
    .map((e) => (e || "").trim())
    .find((e) => e.length > 0) || null;
```

e no objeto `personService` acrescentar `listCardPersons, addCardPerson, updateCardPerson, removeCardPerson,`.

> A interface `Person` já tem `email_alternative` (conferido em 08/12/2026).

- [ ] **Step 2: `PessoaDetalhes.tsx`**

Criar `frontend/src/components/cardDetails/PessoaDetalhes.tsx` — o mesmo visual de e-mails/telefones/redes que hoje está dentro do `ContactSection`:

```tsx
import React from "react";
import { Mail, Phone, Linkedin } from "lucide-react";
import { Person } from "../../services/personService";

/** Formata telefone brasileiro: (00) 00000-0000 ou (00) 0000-0000. */
export const formatPhone = (phone: string | undefined | null) => {
  if (!phone) return "Não informado";
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 11) return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (cleaned.length === 10) return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return phone;
};

const vazio = "text-sm italic text-slate-400 dark:text-slate-500";
const caixa =
  "space-y-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/30 px-3 py-2";
const titulo = "flex items-center gap-1 text-sm font-medium text-slate-600 dark:text-slate-300";
const rotulo = "text-xs text-slate-400 dark:text-slate-400";

const Linha: React.FC<{ label: string; valor?: string | null; azul?: boolean }> = ({ label, valor, azul }) => (
  <div>
    <p className={rotulo}>{label}</p>
    <p className={valor ? (azul ? "text-sm text-blue-400" : "text-sm text-slate-900 dark:text-white") : vazio}>
      {valor || "Não informado"}
    </p>
  </div>
);

/**
 * E-mails, telefones e redes sociais de uma pessoa do negócio (somente leitura).
 */
const PessoaDetalhes: React.FC<{ person: Person }> = ({ person }) => (
  <div className="space-y-4">
    <div className="space-y-1">
      <div className={titulo}>
        <Mail size={14} className="text-slate-400" />
        <span>E-mails</span>
      </div>
      <div className={caixa}>
        <Linha label="Principal" valor={person.email} azul />
        <Linha label="Comercial" valor={person.email_commercial} azul />
        <Linha label="Pessoal" valor={person.email_personal} azul />
      </div>
    </div>

    <div className="space-y-1">
      <div className={titulo}>
        <Phone size={14} className="text-slate-400" />
        <span>Telefones</span>
      </div>
      <div className={caixa}>
        <Linha label="Principal" valor={person.phone ? formatPhone(person.phone) : null} />
        <Linha label="WhatsApp" valor={person.phone_whatsapp ? formatPhone(person.phone_whatsapp) : null} />
        <Linha label="Comercial" valor={person.phone_commercial ? formatPhone(person.phone_commercial) : null} />
        <Linha label="Alternativo" valor={person.phone_alternative ? formatPhone(person.phone_alternative) : null} />
        <Linha label="Extra 1" valor={person.phone_extra1 ? formatPhone(person.phone_extra1) : null} />
        <Linha label="Extra 2" valor={person.phone_extra2 ? formatPhone(person.phone_extra2) : null} />
      </div>
    </div>

    <div className="space-y-1">
      <div className="text-sm font-medium text-slate-600 dark:text-slate-300">Redes Sociais</div>
      <div className={caixa}>
        <div>
          <p className={rotulo}>LinkedIn</p>
          {person.linkedin ? (
            <a href={person.linkedin} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-blue-400 hover:underline">
              <Linkedin size={14} />
              Ver perfil
            </a>
          ) : (
            <p className={vazio}>Não informado</p>
          )}
        </div>
        <Linha label="Instagram" valor={person.instagram} />
        <div>
          <p className={rotulo}>Facebook</p>
          {person.facebook ? (
            <a href={person.facebook} target="_blank" rel="noopener noreferrer"
              className="text-sm text-blue-400 hover:underline">
              Ver perfil
            </a>
          ) : (
            <p className={vazio}>Não informado</p>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default PessoaDetalhes;
```

- [ ] **Step 3: Reescrever `ContactSection.tsx`**

Substituir o conteúdo inteiro de `frontend/src/components/cardDetails/ContactSection.tsx` por:

```tsx
import React, { useState, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import {
  User, ExternalLink, Search, X, Plus, Phone, ChevronDown, ChevronRight,
  MoreVertical, ArrowUp, ArrowDown, Pencil, Trash2,
} from "lucide-react";
import ExpandableSection from "./ExpandableSection";
import PessoaDetalhes from "./PessoaDetalhes";
import { Card } from "../../types";
import personService, { Person, CardPessoa } from "../../services/personService";
import PersonModal from "../persons/PersonModal";
import { showError } from "../../utils/toast";
import { useConfirm } from "../../contexts/ConfirmContext";

interface ContactSectionProps {
  card: Card;
  onUpdate: () => void;
  readOnly?: boolean;
  /** Abre o discador só com os números desta pessoa (some quando não informado). */
  onLigarPara?: (personId: number) => void;
}

/**
 * Seção "Informação de Contato" — as pessoas do negócio (Pessoa 1, 2, 3…).
 * Cada linha tem o check de Responsável: é para os responsáveis que vão
 * e-mails e convites, e o Agendado exige ao menos um.
 */
const ContactSection: React.FC<ContactSectionProps> = ({ card, onUpdate, readOnly = false, onLigarPara }) => {
  const { confirm } = useConfirm();
  const [pessoas, setPessoas] = useState<CardPessoa[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandida, setExpandida] = useState<number | null>(null);
  const [menuAberto, setMenuAberto] = useState<number | null>(null);
  const [editando, setEditando] = useState<Person | null>(null);

  // Busca de pessoas (modal "Vincular")
  const [showModal, setShowModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [allPersons, setAllPersons] = useState<Person[]>([]);
  const [isLoadingPersons, setIsLoadingPersons] = useState(false);

  const carregar = useCallback(async () => {
    try {
      setLoading(true);
      const lista = await personService.listCardPersons(card.id);
      setPessoas(lista);
      // Abre o primeiro responsável (ou a Pessoa 1) só na primeira carga
      setExpandida((atual) =>
        atual ?? (lista.find((p) => p.is_responsible) ?? lista[0])?.person_id ?? null
      );
    } catch (error) {
      console.error("Erro ao carregar pessoas do negócio:", error);
    } finally {
      setLoading(false);
    }
  }, [card.id]);

  useEffect(() => {
    carregar();
  }, [card, carregar]);

  // Busca no backend enquanto digita (debounce de 500ms)
  useEffect(() => {
    if (!searchTerm.trim() || !showModal) {
      setAllPersons([]);
      return;
    }
    const timeoutId = setTimeout(async () => {
      try {
        setIsLoadingPersons(true);
        const response = await personService.list({ page_size: 100, is_active: true, search: searchTerm.trim() });
        setAllPersons(response.persons);
      } catch (error) {
        console.error("Erro ao buscar pessoas:", error);
      } finally {
        setIsLoadingPersons(false);
      }
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm, showModal]);

  /** Roda uma alteração na lista, mostra o erro do backend se houver e avisa o pai. */
  const aplicar = async (acao: () => Promise<CardPessoa[]>) => {
    try {
      setPessoas(await acao());
      onUpdate();
    } catch (error: any) {
      showError(error.response?.data?.detail || "Erro ao atualizar as pessoas do negócio");
    }
  };

  const handleLinkPerson = async (personId: number) => {
    setShowModal(false);
    setSearchTerm("");
    await aplicar(() => personService.addCardPerson(card.id, personId));
  };

  const handlePersonCreated = async (createdPerson?: Person) => {
    setShowCreateModal(false);
    if (!createdPerson) {
      showError("Pessoa criada, mas não foi possível vinculá-la automaticamente. Vincule manualmente.");
      return;
    }
    await aplicar(() => personService.addCardPerson(card.id, createdPerson.id));
  };

  const handleDesvincular = async (p: CardPessoa) => {
    setMenuAberto(null);
    const confirmed = await confirm({
      title: "Desvincular pessoa",
      message: `Deseja desvincular ${p.person.name} deste negócio? A pessoa continua no cadastro.`,
      confirmText: "Desvincular",
      isDanger: false,
    });
    if (!confirmed) return;
    await aplicar(() => personService.removeCardPerson(card.id, p.person_id));
  };

  const handlePersonEdited = async () => {
    setEditando(null);
    await carregar();
    onUpdate();
  };

  const botoesAdicionar = !readOnly && (
    <div className="grid grid-cols-2 gap-2">
      <button
        onClick={() => { setShowModal(true); setSearchTerm(""); setAllPersons([]); }}
        className="flex items-center justify-center gap-2 rounded-lg border border-blue-500/50 bg-blue-500/20 px-4 py-2 text-sm font-medium text-slate-900 dark:text-blue-400 transition-colors hover:bg-blue-500/30"
      >
        <ExternalLink size={16} />
        Vincular
      </button>
      <button
        onClick={() => setShowCreateModal(true)}
        className="flex items-center justify-center gap-2 rounded-lg border border-green-500/50 bg-green-500/20 px-4 py-2 text-sm font-medium text-slate-900 dark:text-green-400 transition-colors hover:bg-green-500/30"
      >
        <Plus size={16} />
        Cadastrar
      </button>
    </div>
  );

  const itemMenu =
    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-40";

  return (
    <>
      <ExpandableSection
        title={pessoas.length > 0 ? `Informação de Contato (${pessoas.length})` : "Informação de Contato"}
        defaultExpanded={false}
        icon={<User size={18} />}
        readOnly={readOnly}
      >
        <div className="space-y-3">
          {botoesAdicionar}

          {loading && pessoas.length === 0 ? (
            <p className="py-2 text-center text-sm text-slate-400">Carregando...</p>
          ) : pessoas.length === 0 ? (
            <p className="py-2 text-center text-sm text-slate-400">Nenhuma pessoa vinculada a este negócio</p>
          ) : (
            pessoas.map((p, indice) => {
              const aberta = expandida === p.person_id;
              return (
                <div
                  key={p.person_id}
                  className="rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-50/30 dark:bg-slate-900/30"
                >
                  <div className="flex items-center gap-2 px-3 py-2">
                    <button
                      onClick={() => setExpandida(aberta ? null : p.person_id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {aberta ? <ChevronDown size={16} className="flex-shrink-0 text-slate-400" />
                        : <ChevronRight size={16} className="flex-shrink-0 text-slate-400" />}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          <span className="text-slate-400">Pessoa {p.position} · </span>
                          {p.person.name}
                        </p>
                        {p.person.position && (
                          <p className="truncate text-xs text-slate-400">{p.person.position}</p>
                        )}
                      </div>
                    </button>

                    <label
                      className="flex flex-shrink-0 cursor-pointer items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
                      title="Responsável pelo processo na empresa: recebe e-mails e convites"
                    >
                      <input
                        type="checkbox"
                        checked={p.is_responsible}
                        disabled={readOnly}
                        onChange={() =>
                          aplicar(() => personService.updateCardPerson(card.id, p.person_id, { is_responsible: !p.is_responsible }))
                        }
                        className="h-4 w-4 accent-blue-500"
                      />
                      Responsável
                    </label>

                    {onLigarPara && (
                      <button
                        onClick={() => onLigarPara(p.person_id)}
                        title={`Ligar para ${p.person.name}`}
                        className="flex-shrink-0 rounded p-1 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        <Phone size={16} />
                      </button>
                    )}

                    <div className="relative flex-shrink-0">
                      <button
                        onClick={() => setMenuAberto(menuAberto === p.person_id ? null : p.person_id)}
                        className="rounded p-1 text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700"
                        title="Mais ações"
                      >
                        <MoreVertical size={16} />
                      </button>
                      {menuAberto === p.person_id && (
                        <div className="absolute right-0 top-full z-20 mt-1 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800">
                          {!readOnly && (
                            <>
                              <button className={itemMenu} disabled={indice === 0}
                                onClick={() => { setMenuAberto(null); aplicar(() => personService.updateCardPerson(card.id, p.person_id, { mover: "subir" })); }}>
                                <ArrowUp size={14} /> Subir
                              </button>
                              <button className={itemMenu} disabled={indice === pessoas.length - 1}
                                onClick={() => { setMenuAberto(null); aplicar(() => personService.updateCardPerson(card.id, p.person_id, { mover: "descer" })); }}>
                                <ArrowDown size={14} /> Descer
                              </button>
                            </>
                          )}
                          <button className={itemMenu} onClick={() => { setMenuAberto(null); setEditando(p.person); }}>
                            <Pencil size={14} /> Editar pessoa
                          </button>
                          {!readOnly && (
                            <button className={`${itemMenu} text-red-500 dark:text-red-400`} onClick={() => handleDesvincular(p)}>
                              <Trash2 size={14} /> Desvincular
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {aberta && (
                    <div className="border-t border-gray-200 dark:border-slate-700 px-3 py-3">
                      <PessoaDetalhes person={p.person} />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </ExpandableSection>

      {/* Modal de busca para vincular (renderizado no body via Portal) */}
      {showModal && ReactDOM.createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => { setShowModal(false); setSearchTerm(""); }}
        >
          <div
            className="flex max-h-[600px] w-full max-w-lg flex-col rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-slate-700 p-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">Vincular Pessoa</h3>
              <button
                onClick={() => { setShowModal(false); setSearchTerm(""); }}
                className="text-slate-400 transition-colors hover:text-slate-900 dark:hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="border-b border-gray-200 dark:border-slate-700 p-4">
              <div className="relative">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nome, email, telefone ou cargo..."
                  className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 py-3 pl-10 pr-10 text-slate-900 dark:text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  autoFocus
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {isLoadingPersons ? (
                <div className="p-8 text-center text-sm text-slate-400">Buscando pessoas...</div>
              ) : !searchTerm.trim() ? (
                <div className="p-8 text-center text-sm text-slate-400">Digite o nome, email, telefone ou cargo para buscar</div>
              ) : allPersons.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">Nenhuma pessoa encontrada com esse critério</div>
              ) : (
                <div className="space-y-2">
                  {allPersons.map((p) => {
                    const jaEsta = pessoas.some((cp) => cp.person_id === p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleLinkPerson(p.id)}
                        disabled={jaEsta}
                        className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white/50 dark:bg-slate-900/50 p-3 text-left transition-colors hover:bg-gray-200/50 dark:hover:bg-slate-700/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <p className="font-medium text-slate-900 dark:text-white">
                          {p.name}
                          {jaEsta && <span className="ml-2 text-xs font-normal text-slate-400">(já está no negócio)</span>}
                        </p>
                        {p.position && <p className="mt-1 text-xs text-slate-400">{p.position}</p>}
                        {(p.email_commercial || p.email) && (
                          <p className="mt-1 text-xs text-blue-400">{p.email_commercial || p.email}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}

      {showCreateModal && (
        <PersonModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          onSave={handlePersonCreated}
          person={null}
        />
      )}

      {editando && (
        <PersonModal
          isOpen={true}
          onClose={() => setEditando(null)}
          onSave={handlePersonEdited}
          person={editando}
        />
      )}
    </>
  );
};

export default ContactSection;
```

- [ ] **Step 4: Type-check e build**

Run: `cd frontend && npm run type-check && npm run build`
Expected: sem erros de tipo; build termina.

- [ ] **Step 5: Commit** (perguntar antes)

```bash
git add frontend/src/services/personService.ts frontend/src/components/cardDetails/PessoaDetalhes.tsx \
  frontend/src/components/cardDetails/ContactSection.tsx
git commit -F - <<'EOF'
feat(contatos): Informacao de contato em lista com Pessoa 1, 2, 3 e check de Responsavel

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 7: Discador "Para quem ligar?" nos 4 pontos

**Files:**
- Create: `frontend/src/utils/ligacao.ts`
- Create: `frontend/src/components/cardDetails/SeletorLigacao.tsx`
- Modify: `frontend/src/pages/CardDetails.tsx`
- Modify: `frontend/src/components/cardDetails/FocusSection.tsx`
- Modify: `frontend/src/hooks/useActivityActions.ts`
- Modify: `frontend/src/components/activities/FocusModeCard.tsx`

- [ ] **Step 1: `utils/ligacao.ts`**

```ts
import personService, { Person } from "../services/personService";

export interface NumeroLigacao {
  label: string;
  number: string;
}

/** Uma pessoa do negócio com os números dela, para o discador. */
export interface GrupoLigacao {
  pessoa: Person;
  responsavel: boolean;
  numeros: NumeroLigacao[];
}

/** Os 6 telefones da pessoa que estão preenchidos, com rótulo. */
export function numerosDaPessoa(p: Person): NumeroLigacao[] {
  return [
    p.phone && { label: "Principal", number: p.phone },
    p.phone_whatsapp && { label: "WhatsApp", number: p.phone_whatsapp },
    p.phone_commercial && { label: "Comercial", number: p.phone_commercial },
    p.phone_alternative && { label: "Alternativo", number: p.phone_alternative },
    p.phone_extra1 && { label: "Extra 1", number: p.phone_extra1 },
    p.phone_extra2 && { label: "Extra 2", number: p.phone_extra2 },
  ].filter(Boolean) as NumeroLigacao[];
}

/**
 * Pessoas do negócio que têm telefone, responsáveis primeiro (na ordem da lista).
 * Com `apenasPersonId`, só aquela pessoa (📞 da linha em "Informação de contato").
 */
export async function gruposDeLigacao(cardId: number, apenasPersonId?: number): Promise<GrupoLigacao[]> {
  const pessoas = await personService.listCardPersons(cardId);
  return pessoas
    .filter((p) => apenasPersonId === undefined || p.person_id === apenasPersonId)
    .sort((a, b) => Number(b.is_responsible) - Number(a.is_responsible) || a.position - b.position)
    .map((p) => ({ pessoa: p.person, responsavel: p.is_responsible, numeros: numerosDaPessoa(p.person) }))
    .filter((g) => g.numeros.length > 0);
}

/** Se o conjunto inteiro tem um número só, devolve ele (liga direto, sem modal). */
export function numeroUnico(grupos: GrupoLigacao[]): { pessoa: Person; numero: NumeroLigacao } | null {
  const total = grupos.reduce((soma, g) => soma + g.numeros.length, 0);
  return total === 1 ? { pessoa: grupos[0].pessoa, numero: grupos[0].numeros[0] } : null;
}
```

- [ ] **Step 2: `SeletorLigacao.tsx`**

```tsx
import React from "react";
import ReactDOM from "react-dom";
import { Phone } from "lucide-react";
import { Person } from "../../services/personService";
import { GrupoLigacao } from "../../utils/ligacao";

interface SeletorLigacaoProps {
  grupos: GrupoLigacao[];
  ocupado?: boolean;
  onEscolher: (pessoa: Person, numero: string) => void;
  onFechar: () => void;
}

/**
 * Modal "Para quem ligar?": pessoas do negócio em blocos (responsáveis
 * primeiro), cada uma com seus números. Clicou no número, liga.
 */
const SeletorLigacao: React.FC<SeletorLigacaoProps> = ({ grupos, ocupado = false, onEscolher, onFechar }) =>
  ReactDOM.createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onFechar}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-sm flex-col rounded-lg border border-gray-200 dark:border-slate-700 bg-gray-100 dark:bg-slate-800 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-gray-200 dark:border-slate-700 p-4">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <Phone size={20} className="text-blue-400" />
            Para quem ligar?
          </h3>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          {grupos.map((g) => (
            <div key={g.pessoa.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{g.pessoa.name}</p>
                {g.pessoa.position && <span className="text-xs text-slate-400">· {g.pessoa.position}</span>}
                {g.responsavel && (
                  <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-400">
                    Responsável
                  </span>
                )}
              </div>
              {g.numeros.map(({ label, number }) => (
                <button
                  key={label}
                  onClick={() => onEscolher(g.pessoa, number)}
                  disabled={ocupado}
                  className="flex w-full items-center gap-3 rounded-lg border border-blue-400/30 bg-blue-500/10 px-4 py-3 text-left transition-colors hover:border-blue-400/60 hover:bg-blue-500/20 disabled:opacity-50"
                >
                  <Phone size={16} className="flex-shrink-0 text-blue-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-400">{label}</p>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{number}</p>
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="border-t border-gray-200 dark:border-slate-700 p-4">
          <button
            onClick={onFechar}
            disabled={ocupado}
            className="w-full rounded bg-gray-200 dark:bg-slate-700 px-4 py-2 text-sm font-medium text-slate-900 dark:text-white transition-colors hover:bg-gray-300 dark:hover:bg-slate-600 disabled:opacity-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );

export default SeletorLigacao;
```

- [ ] **Step 3: `CardDetails.tsx`**

a) Imports: acrescentar

```tsx
import SeletorLigacao from "../components/cardDetails/SeletorLigacao";
import { GrupoLigacao, gruposDeLigacao, numeroUnico } from "../utils/ligacao";
```

b) Trocar o estado

```tsx
  const [quickCallData, setQuickCallData] = useState<{
    person: Person;
    numbers: { label: string; number: string }[];
  } | null>(null);
```

por

```tsx
  const [gruposLigacao, setGruposLigacao] = useState<GrupoLigacao[] | null>(null);
```

(e atualizar o comentário acima: "Preenchido quando o negócio tem 2+ números disponíveis").

c) Em `handleQuickCall`, mudar a assinatura para `const handleQuickCall = async (apenasPersonId?: number) => {` e trocar desde `// Carrega os dados da pessoa para obter nome e telefones` até o `setQuickCallData({ person, numbers: availableNumbers });` por:

```tsx
      // Pessoas do negócio com telefone (responsáveis primeiro)
      const grupos = await gruposDeLigacao(card.id, apenasPersonId);

      if (grupos.length === 0) {
        showError(
          apenasPersonId
            ? "Esta pessoa não possui nenhum número de telefone cadastrado"
            : "Nenhuma pessoa do negócio possui número de telefone cadastrado"
        );
        return;
      }

      // Com 1 número no total: liga direto, sem modal
      const unico = numeroUnico(grupos);
      if (unico) {
        await executeQuickCall(unico.pessoa, unico.numero.number);
        return;
      }

      // Com 2+ números: abre o "Para quem ligar?"
      setIsQuickCalling(false);
      setGruposLigacao(grupos);
```

Atualizar o comentário JSDoc acima de `handleQuickCall` para: "1 número no negócio: liga direto. 2+: abre o 'Para quem ligar?'. Com `apenasPersonId`, só os números daquela pessoa."

d) No botão Ligar: `onClick={handleQuickCall}` → `onClick={() => handleQuickCall()}` (senão o evento de clique vira `apenasPersonId`).

e) No `ContactSection`: trocar

```tsx
            <ContactSection card={card} onUpdate={loadCardData} readOnly={isReadOnly} />
```

por

```tsx
            <ContactSection
              card={card}
              onUpdate={loadCardData}
              readOnly={isReadOnly}
              onLigarPara={!isReadOnly && !card.is_won && !card.is_lost ? (id) => handleQuickCall(id) : undefined}
            />
```

f) Trocar o modal inteiro `{quickCallData && ( ... )}` (o bloco "Modal de seleção de número para ligação rápida") por:

```tsx
      {/* "Para quem ligar?" — quando o negócio tem 2+ números */}
      {gruposLigacao && (
        <SeletorLigacao
          grupos={gruposLigacao}
          ocupado={isQuickCalling}
          onEscolher={(pessoa, numero) => {
            setGruposLigacao(null);
            executeQuickCall(pessoa, numero);
          }}
          onFechar={() => setGruposLigacao(null)}
        />
      )}
```

g) Se o import `Person` ficar sem uso em `CardDetails.tsx`, ele ainda é usado em `executeQuickCall(person: Person, ...)` — manter.

- [ ] **Step 4: `FocusSection.tsx`**

a) Imports: trocar `import personService, { Person } from "../../services/personService";` por

```tsx
import SeletorLigacao from "./SeletorLigacao";
import { GrupoLigacao, gruposDeLigacao, numeroUnico } from "../../utils/ligacao";
```

b) Trocar `const [person, setPerson] = useState<Person | null>(null);` por

```tsx
  // Pessoas do negócio com telefone (para o botão Ligar e o "Para quem ligar?")
  const [gruposLigacao, setGruposLigacao] = useState<GrupoLigacao[]>([]);
```

c) Trocar o `useEffect` "Carrega dados da pessoa quando o card é carregado" inteiro por:

```tsx
  // Carrega quem do negócio tem telefone (marca o botão Ligar quando ninguém tem)
  useEffect(() => {
    if (!card.person_id) {
      setGruposLigacao([]);
      return;
    }
    gruposDeLigacao(card.id)
      .then(setGruposLigacao)
      .catch((error) => console.error("Erro ao carregar pessoas do negócio:", error));
  }, [card.id, card.person_id]);

  const semTelefone = gruposLigacao.length === 0;
```

(Conferir as dependências originais do efeito e mantê-las se incluírem algo além de `card`.)

d) Em `handleMakeCall`, trocar desde `// Busca pessoa fresca da API para garantir dados atualizados` até `setPhoneSelectTaskId(activityId);` por:

```tsx
    // Busca de novo para garantir números atualizados
    let grupos: GrupoLigacao[];
    try {
      grupos = await gruposDeLigacao(card.id);
    } catch {
      showError("Erro ao carregar as pessoas do negócio");
      return;
    }
    setGruposLigacao(grupos);

    if (grupos.length === 0) {
      showWarning("Nenhuma pessoa do negócio possui número de telefone cadastrado");
      return;
    }

    // Com 1 número no total, mantém a confirmação direta
    const unico = numeroUnico(grupos);
    if (unico) {
      const confirmed = await confirm({
        title: "Iniciar chamada",
        message: `Ligar para ${unico.pessoa.name} no número ${unico.numero.number} (${unico.numero.label})?`,
        confirmText: "Ligar",
        isDanger: false,
      });
      if (!confirmed) return;
      await executeCall(activityId, unico.numero.number);
      return;
    }

    // Com 2+ números, abre o "Para quem ligar?"
    setPhoneSelectTaskId(activityId);
```

e) No botão Ligar da atividade, trocar as **três** ocorrências da condição longa
`(!person?.phone && !person?.phone_whatsapp && !person?.phone_commercial && !person?.phone_alternative && !person?.phone_extra1 && !person?.phone_extra2)`
(e a variante sem parênteses no `title` e no tracinho) por `semTelefone`, e o texto `"Pessoa sem nenhum número cadastrado"` por `"Ninguém do negócio tem número cadastrado"`.

f) Trocar o modal inteiro `{phoneSelectTaskId && person && ReactDOM.createPortal( ... )}` por:

```tsx
      {/* "Para quem ligar?" */}
      {phoneSelectTaskId && (
        <SeletorLigacao
          grupos={gruposLigacao}
          ocupado={callingTaskId === phoneSelectTaskId}
          onEscolher={(_pessoa, numero) => {
            const taskId = phoneSelectTaskId;
            setPhoneSelectTaskId(null);
            executeCall(taskId, numero);
          }}
          onFechar={() => setPhoneSelectTaskId(null)}
        />
      )}
```

g) Se `ReactDOM` ficar sem uso no arquivo, remover o import (o `type-check` acusa se `noUnusedLocals` estiver ligado).

- [ ] **Step 5: Modo Foco (`useActivityActions.ts` + `FocusModeCard.tsx`)**

Em `frontend/src/hooks/useActivityActions.ts`:

a) Trocar o import `import personService, { Person } from "../services/personService";` por
`import { GrupoLigacao, gruposDeLigacao, numeroUnico } from "../utils/ligacao";`

b) Trocar a interface:

```ts
export interface PhoneSelectState {
  taskId: number;
  cardId: number;
  person: Person;
}
```

por

```ts
export interface PhoneSelectState {
  taskId: number;
  cardId: number;
  /** Pessoas do negócio com telefone, para o "Para quem ligar?" */
  grupos: GrupoLigacao[];
}
```

(e o comentário acima: "Inclui as pessoas do negócio com seus números").

c) Em `handleMakeCall`, trocar desde `let person: Person;` até `setPhoneSelectState({ taskId: task.id, cardId: cardInfo.id, person });` por:

```ts
    let grupos: GrupoLigacao[];
    try {
      grupos = await gruposDeLigacao(cardInfo.id);
    } catch (error) {
      showError("Erro ao carregar as pessoas do negócio");
      return;
    }

    if (grupos.length === 0) {
      showWarning("Nenhuma pessoa do negócio possui número de telefone cadastrado");
      return;
    }

    // Com 1 número no total: confirmação direta
    const unico = numeroUnico(grupos);
    if (unico) {
      const confirmed = await confirm({
        title: "Iniciar chamada",
        message: `Ligar para ${unico.pessoa.name} no número ${unico.numero.number} (${unico.numero.label})?`,
        confirmText: "Ligar",
        isDanger: false,
      });
      if (!confirmed) return;
      await executeCall(task.id, unico.numero.number, cardInfo.id);
      return;
    }

    // Com 2+ números: abre o "Para quem ligar?" (agora com os 6 números de cada pessoa)
    setPhoneSelectState({ taskId: task.id, cardId: cardInfo.id, grupos });
```

Em `frontend/src/components/activities/FocusModeCard.tsx`:

d) Import: `import SeletorLigacao from "../cardDetails/SeletorLigacao";`

e) Trocar o bloco inteiro `{actions.phoneSelectState && ( <BaseModal ...> ... </BaseModal> )}` por:

```tsx
      {/* "Para quem ligar?" */}
      {actions.phoneSelectState && (
        <SeletorLigacao
          grupos={actions.phoneSelectState.grupos}
          ocupado={actions.loadingStates[actions.phoneSelectState.taskId] === "call"}
          onEscolher={(_pessoa, numero) => {
            const { taskId, cardId } = actions.phoneSelectState!;
            actions.setPhoneSelectState(null);
            actions.executeCall(taskId, numero, cardId);
          }}
          onFechar={() => actions.setPhoneSelectState(null)}
        />
      )}
```

f) Se `BaseModal` ou `Phone` ficarem sem uso no arquivo, remover dos imports.

g) Procurar outros usos: `grep -rn "phoneSelectState" frontend/src` — se aparecer algum arquivo além dos dois acima, trocar `.person` por `.grupos` + `SeletorLigacao` da mesma forma.

- [ ] **Step 6: Type-check e build**

Run: `cd frontend && npm run type-check && npm run build`
Expected: sem erros.

- [ ] **Step 7: Commit** (perguntar antes)

```bash
git add frontend/src/utils/ligacao.ts frontend/src/components/cardDetails/SeletorLigacao.tsx \
  frontend/src/pages/CardDetails.tsx frontend/src/components/cardDetails/FocusSection.tsx \
  frontend/src/hooks/useActivityActions.ts frontend/src/components/activities/FocusModeCard.tsx
git commit -F - <<'EOF'
feat(contatos): discador Para quem ligar escolhe a pessoa e depois o numero

Um componente so para o botao Ligar, a Secao de Foco e o Modo Foco (que agora
enxerga os 6 numeros).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 8: "Enviar e-mail" com os destinatários

**Files:**
- Modify: `frontend/src/components/cardDetails/EmailSection.tsx`

- [ ] **Step 1: Pré-preencher o "Para"**

Em `handleOpenModal`, trocar o bloco:

```tsx
    // Busca os e-mails da pessoa em background após abrir o modal
    if (personId) {
      setLoadingTo(true);
      import("../../services/personService").then(({ default: personService }) =>
        personService.getById(personId)
      ).then((p) => {
        const emailList = [p.email, p.email_commercial, p.email_personal].filter(Boolean) as string[];
        setTo(emailList.length > 0 ? emailList : [""]);
      }).catch(() => {
```

por:

```tsx
    // Busca em background o e-mail principal de cada destinatário do negócio
    // (responsáveis marcados; sem responsável, a Pessoa 1)
    if (personId) {
      setLoadingTo(true);
      import("../../services/personService").then(async ({ default: personService, emailPrincipal }) => {
        const pessoas = await personService.listCardPersons(cardId);
        return pessoas
          .filter((p) => p.is_destinatario)
          .map((p) => emailPrincipal(p.person))
          .filter((e): e is string => !!e);
      }).then((emailList) => {
        setTo(emailList.length > 0 ? emailList : [""]);
      }).catch(() => {
```

(O resto — `setTo([""])` no catch e `setLoadingTo(false)` no finally — fica igual. `personId` continua sendo a pessoa principal e segue usado para `{{nome_contato}}`.)

- [ ] **Step 2: Type-check e build**

Run: `cd frontend && npm run type-check && npm run build`
Expected: sem erros.

- [ ] **Step 3: Commit** (perguntar antes)

```bash
git add frontend/src/components/cardDetails/EmailSection.tsx
git commit -F - <<'EOF'
feat(contatos): enviar e-mail pelo card ja vem para os responsaveis

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Etapa 9: Verificação geral + release v1.11.39

- [ ] **Step 1: Suíte do backend das áreas mexidas**

Run: `docker exec -e PYTHONPATH=/app -w /app hsgrowth-api-local python -m pytest tests/unit/test_card_pessoas.py tests/unit/test_card_pessoas_integracao.py tests/unit/test_card_pessoas_travas.py tests/unit/test_card_pessoas_destinatarios.py tests/unit/test_sugestoes_de_reuniao.py tests/unit/test_convidados_do_convite.py tests/unit/test_lembrete_reuniao.py tests/unit/test_convite_e_reagendamento.py tests/unit/test_cards.py tests/unit/test_token_agente_vendas.py tests/unit/test_parcerias_cliente_pessoa.py tests/unit/test_global_search.py tests/unit/test_integration_card_service.py -q -p no:cacheprovider`
Expected: todos passam. Se algum teste antigo falhar por esperar "substitui a pessoa" ou rótulo "Contato (…)", ajustar o teste à regra nova (e citar no relatório ao usuário).

- [ ] **Step 2: Versão nos 3 lugares (v1.11.39, 08/12/2026 ou a data do dia)**

a) `CHANGELOG.md` — nova seção **entre** `## [Não lançado]` e a `## [1.11.38]`:

```markdown
## [1.11.39] - 08/12/2026

### Adicionado
- **Vários contatos por negócio (Vendas):** "Informação de contato" virou uma lista (Pessoa 1, 2, 3…), cada pessoa com o check **Responsável**. Vincular/Cadastrar adicionam ao fim da lista em vez de substituir. Cards existentes: a pessoa atual virou a Pessoa 1, já responsável.
- **Trava do Agendado:** para ir de Conectado para Agendado é preciso ao menos 1 responsável, e cada responsável com nome, e-mail, cargo e área. Do Agendado em diante o negócio não fica sem responsável.
- **Discador "Para quem ligar?":** escolhe a pessoa e depois o número, no botão Ligar, na Seção de Foco e no Modo Foco (que agora enxerga os 6 números).

### Alterado
- Convite de reunião, lembretes e "Enviar e-mail" vão para os responsáveis marcados (ou para a Pessoa 1, se ninguém estiver marcado).
- Histórico do card registra pessoa vinculada/desvinculada e marcada/desmarcada como responsável.

### Migration
- `5d6e7f8a9b0c` (aditiva): tabela `card_persons` + cópia da pessoa atual de cada card. Pode rodar antes do deploy.
```

b) `frontend/src/components/common/ChangelogModal.tsx` — novo item no topo da lista de versões, no mesmo formato da entrada 1.11.38 (abrir o arquivo e copiar a estrutura), com `version: "1.11.39"`, data `08/12/2026`, tipo `"feature"` e os textos:
- "Informação de contato em lista: Pessoa 1, 2, 3… com o check Responsável."
- "Para ir para Agendado: ao menos 1 responsável com nome, e-mail, cargo e área."
- "Discador 'Para quem ligar?': escolhe a pessoa e depois o número."
- "Convite, lembretes e e-mail vão para os responsáveis."

c) `frontend/src/layouts/MainLayout.tsx` — rodapé `HSGrowth CRM v1.11.38` → `HSGrowth CRM v1.11.39`.

- [ ] **Step 3: Type-check e build finais**

Run: `cd frontend && npm run type-check && npm run build`
Expected: sem erros.

- [ ] **Step 4: Commit de release** (perguntar antes)

```bash
git add CHANGELOG.md frontend/src/components/common/ChangelogModal.tsx frontend/src/layouts/MainLayout.tsx
git commit -F - <<'EOF'
chore(release): v1.11.39

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

- [ ] **Step 5: Passar para o usuário**

Push, PR e merge são do usuário (GitHub Desktop: Publish/Push → Create Pull Request → Merge). Depois:
1. Homo: aplicar a migration (aditiva) e fazer deploy de **API + front** (lembrar do `CACHEBUST` em `frontend/dockerfile`).
2. Conferir no homo (somente leitura): `SELECT count(*) FROM card_persons;` ≈ `SELECT count(*) FROM cards WHERE person_id IS NOT NULL;`.
3. Teste manual no homo (perguntar qual card de teste pode ser usado): lista de pessoas, check, subir/descer, desvincular, trava do Agendado (sem responsável / responsável incompleto), bloqueio do último responsável, discador nos 4 pontos, "Enviar e-mail" e sugestão de convidados.
4. Produção: migration + deploy API + front.
```
