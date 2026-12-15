"""Klose, Regra 2: Ativo (termos) x Ativado (uso do canal) e Perdido."""
from datetime import datetime

from app.models.partner import Partner
from app.services.parcerias import situacao
from tests.unit.apoio_parcerias import headers, oportunidade, parceiro, usuario

URL = "/api/v1/parcerias"


def test_etapas_da_aquisicao(client, admin_headers):
    r = client.get(f"{URL}/etapas", headers=admin_headers).json()
    assert [e["codigo"] for e in r["aquisicao"]] == [
        "potencial", "convidado", "ativo", "ativado", "bloqueado", "perdido"]


def test_situacao_calculada(db):
    p = parceiro(db, stage="potencial", terms_accepted_at=None)
    assert situacao.calculada(db, p) == "potencial"
    usuario(db, "partner", "dono@dmap.com", p)
    assert situacao.calculada(db, p) == "convidado"
    p.terms_accepted_at = datetime.utcnow()
    assert situacao.calculada(db, p) == "ativo"
    p.activation_evidence = "proposta_enviada"
    assert situacao.calculada(db, p) == "ativado"


def _ativo(db):
    return parceiro(db, stage="ativo")


def test_elegibilidade_validada_ativa(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p)
    r = client.put(f"{URL}/oportunidades/{op.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    db.expire_all()
    p = db.query(Partner).get(p.id)
    assert (p.stage, p.activation_evidence, p.activation_opportunity_id) == ("ativado", "oportunidade_validada", op.id)
    assert p.activated_at is not None


def test_chegar_em_proposta_ativa(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p, stage="oportunidade")
    r = client.put(f"{URL}/oportunidades/{op.id}/mover",
                   json={"stage": "proposta", "expected_close_date": "2027-01-31"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    db.expire_all()
    p = db.query(Partner).get(p.id)
    assert (p.stage, p.activation_evidence) == ("ativado", "proposta_enviada")


def test_rejeitar_nao_ativa_e_ativado_nao_muda_de_evidencia(client, db, admin_headers):
    p = _ativo(db)
    op = oportunidade(db, p)
    client.put(f"{URL}/oportunidades/{op.id}/elegibilidade",
               json={"status": "rejeitada", "note": "Cliente da H&S"}, headers=admin_headers)
    db.expire_all()
    assert db.query(Partner).get(p.id).stage == "ativo"

    outra = oportunidade(db, p, cnpj="11444777000161")
    client.put(f"{URL}/oportunidades/{outra.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    terceira = oportunidade(db, p, cnpj="33444555000181")
    client.put(f"{URL}/oportunidades/{terceira.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    db.expire_all()
    p = db.query(Partner).get(p.id)
    assert (p.stage, p.activation_opportunity_id) == ("ativado", outra.id)


def test_bloqueado_guarda_a_evidencia_e_volta_ativado(client, db, admin_headers):
    p = parceiro(db, stage="bloqueado")
    op = oportunidade(db, p)
    r = client.put(f"{URL}/oportunidades/{op.id}/elegibilidade", json={"status": "validada"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    db.expire_all()
    assert db.query(Partner).get(p.id).stage == "bloqueado"
    volta = client.post(f"{URL}/parceiros/{p.id}/desbloquear", headers=admin_headers)
    assert volta.json()["stage"] == "ativado"
