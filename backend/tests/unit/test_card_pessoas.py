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
