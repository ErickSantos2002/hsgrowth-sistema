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
