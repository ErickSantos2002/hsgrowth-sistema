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
