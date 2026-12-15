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
