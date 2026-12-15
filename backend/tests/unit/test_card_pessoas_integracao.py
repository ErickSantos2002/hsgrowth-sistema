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
