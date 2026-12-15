"""Klose itens 1, 2 e Regra 1: registro parado bloqueia e vira pedido de liberação."""
from datetime import datetime, timedelta

from app.services.parcerias.regras_cnpj import Regras
from app.services.parcerias.semaforo import motivo_do_registro, situacao

from tests.unit.apoio_parcerias import CNPJ_A, card_de_vendas, oportunidade, parceiro, vendas

AGORA = datetime(2026, 12, 9, 12, 0)


def test_aberto_desprotegido_e_parado():
    assert motivo_do_registro(AGORA, aberto=True, protegido_=False) == ("parado", None)
    assert motivo_do_registro(AGORA, aberto=True, protegido_=True) == ("em_negociacao", None)


def test_protecao_zero_continua_desligando():
    assert motivo_do_registro(AGORA, aberto=True, protegido_=False, regras=Regras(protecao=0)) is None


def test_oportunidade_parada_deixa_o_cnpj_vermelho(db):
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    s = situacao(db, CNPJ_A)
    assert (s.resultado, s.motivo, s.libera_em) == ("vermelho", "parado", None)
    [r] = s.registros
    assert r.ultimo_movimento is not None and r.ultimo_movimento.date() == op.last_activity_at.date()


def test_negociacao_viva_vence_o_parado(db):
    v = vendas(db)
    card_de_vendas(db, v.lead_novo, criado_ha=30)   # parado
    oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow())  # viva
    assert situacao(db, CNPJ_A).motivo == "em_negociacao"


# ─── Task 2: Vendas — card parado bloqueia e a mensagem diz desde quando ─────

from tests.unit.apoio_parcerias import cliente, headers, usuario  # noqa: E402

CARDS = "/api/v1/cards"


def test_card_parado_de_outro_vendedor_bloqueia(client, db):
    v = vendas(db)
    dono = usuario(db, "salesperson", "dono@hs.com")
    card_de_vendas(db, v.lead_novo, assigned_to_id=dono.id, criado_ha=30)
    outro = usuario(db, "salesperson", "outro@hs.com")

    r = client.post(CARDS, headers=headers(outro),
                    json={"title": "Empresa A", "list_id": v.lead_novo.id, "client_id": cliente(db).id})

    assert r.status_code == 409
    msg = r.json()["detail"]["message"]
    assert "parado" in msg and "sem movimentação desde" in msg


def test_oportunidade_parada_de_parceiro_bloqueia_vendas(client, db):
    v = vendas(db)
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    vend = usuario(db, "salesperson", "v@hs.com")
    r = client.post(CARDS, headers=headers(vend),
                    json={"title": "Empresa A", "list_id": v.lead_novo.id, "client_id": cliente(db).id})
    assert r.status_code == 409
    assert "parado" in r.json()["detail"]["message"]


def test_faixa_amarela_do_card_continua_so_com_parceiro_trabalhando(db):
    from app.services.parcerias import vendas as pv
    op = oportunidade(db, parceiro(db), last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    assert pv.avisos(db, cliente(db).id) == []
