"""Reverter Ganho em Serviços (igual ao de Vendas): o card volta para a etapa
ativa de onde veio e o histórico registra card_won_reverted."""
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.models.service_board import ServiceBoard
from app.models.service_card import ServiceCard
from app.models.service_card_activity import ServiceCardActivity
from app.models.service_list import ServiceList
from app.services.service_board_service import ServiceBoardService

ADMIN = SimpleNamespace(id=None, name="Admin Teste")


@pytest.fixture
def funil(db):
    board = ServiceBoard(name="Serviço")
    db.add(board)
    db.commit()
    nomes = ["Entrada", "Proposta", "Aguardando Pedido", "Negócio Ganho", "Negócio Perdido"]
    listas = {}
    for pos, nome in enumerate(nomes):
        lst = ServiceList(
            board_id=board.id, name=nome, position=pos,
            is_done_stage=(nome == "Negócio Ganho"),
            is_lost_stage=(nome == "Negócio Perdido"),
        )
        db.add(lst)
        listas[nome] = lst
    db.commit()
    return board, listas


def _card(db, lista, titulo="Card"):
    card = ServiceCard(list_id=lista.id, title=titulo, position=0)
    db.add(card)
    db.commit()
    db.refresh(card)
    return card


def _movimento(db, card, tipo, de, para, minutos_atras):
    db.add(ServiceCardActivity(
        service_card_id=card.id, category="alteracao", activity_type=tipo,
        activity_metadata={"from_list_id": de.id, "to_list_id": para.id},
        created_at=datetime.utcnow() - timedelta(minutes=minutos_atras),
    ))
    db.commit()


def test_volta_para_a_etapa_de_onde_veio_o_ganho(db, funil):
    board, l = funil
    card = _card(db, l["Negócio Ganho"])
    _movimento(db, card, "stage_change", l["Entrada"], l["Proposta"], 30)
    _movimento(db, card, "card_won", l["Proposta"], l["Negócio Ganho"], 10)

    movido = ServiceBoardService(db).reopen_won_card(board.id, card.id, ADMIN)

    assert movido.list_id == l["Proposta"].id
    ultimo = (
        db.query(ServiceCardActivity)
        .filter(ServiceCardActivity.service_card_id == card.id)
        .order_by(ServiceCardActivity.id.desc())
        .first()
    )
    assert ultimo.activity_type == "card_won_reverted"
    assert ultimo.activity_metadata["from_list_id"] == l["Negócio Ganho"].id
    assert ultimo.activity_metadata["to_list_id"] == l["Proposta"].id


def test_sem_historico_vai_para_a_etapa_ativa_mais_adiantada(db, funil):
    board, l = funil
    card = _card(db, l["Negócio Ganho"])

    movido = ServiceBoardService(db).reopen_won_card(board.id, card.id, ADMIN)

    assert movido.list_id == l["Aguardando Pedido"].id


def test_recusa_card_que_nao_esta_em_ganho(db, funil):
    board, l = funil
    card = _card(db, l["Negócio Perdido"])

    with pytest.raises(HTTPException) as exc:
        ServiceBoardService(db).reopen_won_card(board.id, card.id, ADMIN)

    assert exc.value.status_code == 422


def test_dashboard_por_colaborador_nao_conta_ganho_revertido(db, funil):
    """Com filtro por colaborador o dashboard conta pelo evento card_won; depois
    de revertido, o card sai da contagem (e da entrada no Ganho do funil)."""
    from app.services.service_dashboard_service import ServiceDashboardService

    board, l = funil
    card = _card(db, l["Negócio Ganho"])
    db.add(ServiceCardActivity(
        service_card_id=card.id, user_id=7, category="alteracao", activity_type="card_won",
        activity_metadata={"from_list_id": l["Proposta"].id, "to_list_id": l["Negócio Ganho"].id},
    ))
    db.commit()
    agora = datetime.utcnow()

    def painel():
        return ServiceDashboardService(db).get_dashboard(
            agora - timedelta(days=1), agora + timedelta(days=1), boards={board.id}, user_id=7)

    def entrou_no_ganho(r):
        return next(s.count for s in r.cards_by_stage_flow if s.stage_name == "Negócio Ganho")

    antes = painel()
    assert antes.won_count == 1
    assert entrou_no_ganho(antes) == 1

    ServiceBoardService(db).reopen_won_card(board.id, card.id, ADMIN)

    depois = painel()
    assert depois.won_count == 0
    assert entrou_no_ganho(depois) == 0


def test_recusa_card_de_outro_board(db, funil):
    _, l = funil
    outro = ServiceBoard(name="Cobrança")
    db.add(outro)
    db.commit()
    card = _card(db, l["Negócio Ganho"])

    with pytest.raises(HTTPException) as exc:
        ServiceBoardService(db).reopen_won_card(outro.id, card.id, ADMIN)

    assert exc.value.status_code == 404
