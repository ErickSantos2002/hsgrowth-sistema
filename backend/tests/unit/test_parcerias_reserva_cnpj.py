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


# ─── Task 4: o parceiro pede, a gestão libera e a oportunidade nasce ─────────

from app.models.cnpj_release_request import CnpjReleaseRequest  # noqa: E402
from app.models.partner_opportunity import PartnerOpportunity  # noqa: E402
from tests.unit.apoio_parcerias import CNPJ_B  # noqa: E402

LIB = "/api/v1/parcerias/liberacoes-cnpj"
NOVA = {"title": "Etilômetros", "deal_type": "Nova Venda", "sector": "Frigoríficos",
        "relationship_type": "Prospect", "context": "Frota", "cnpj": CNPJ_A, "company_name": "Empresa A",
        "company_city": "Chapecó", "company_state": "SC", "contact_name": "Ana Souza",
        "contact_email": "ana@empresa.com", "contact_phone": "(49) 98888-7777"}


def _parada(db, dono):
    op = oportunidade(db, dono, last_activity_at=datetime.utcnow() - timedelta(days=20))
    op.created_at = datetime.utcnow() - timedelta(days=20)
    db.commit()
    return op


def test_parceiro_barrado_pede_e_gestao_libera(client, db, manager_headers):
    antigo = parceiro(db, "Antigo")
    _parada(db, antigo)
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))

    barrado = client.post("/api/v1/parcerias/oportunidades", json=NOVA, headers=h)
    assert barrado.status_code == 422

    pedido = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "O cliente me procurou",
                                    "payload": NOVA}, headers=h)
    assert pedido.status_code == 201, pedido.text
    corpo = pedido.json()
    assert corpo["status"] == "pendente" and "Antigo" not in corpo["blocked_with"]
    assert corpo["empresa"] == "Empresa A" and corpo["parceiro"] == "Novo"
    assert db.query(PartnerOpportunity).count() == 1

    # A gestão vê com quem o CNPJ está.
    [visto] = client.get(LIB, headers=manager_headers).json()["itens"]
    assert "Antigo" in visto["blocked_with"] and "parado" in visto["blocked_with"]

    lib = client.post(f"{LIB}/{corpo['id']}/liberar", json={"nota": "Falei com o Antigo"}, headers=manager_headers)
    assert lib.status_code == 200, lib.text
    assert lib.json()["opportunity_id"] is not None
    db.expire_all()
    p = db.query(CnpjReleaseRequest).get(corpo["id"])
    nova = db.query(PartnerOpportunity).get(p.opportunity_id)
    assert nova.partner_id == novo.id and nova.cnpj_liberado_por_id is not None
    assert nova.cnpj_liberado_por_id != p.requested_by_id   # quem liberou foi a gestão
    assert nova.eligibility_status == "em_analise"
    assert db.query(PartnerOpportunity).count() == 2   # a antiga NÃO fecha sozinha


def test_historico_da_oportunidade_liberada_nao_mostra_com_quem_estava(client, db, manager_headers):
    """O parceiro lê o histórico da oportunidade: ali não pode aparecer o registro antigo."""
    from app.models.partner_activity import PartnerActivity

    _parada(db, parceiro(db, "Antigo"))
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    pedido = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "O cliente me procurou.",
                                    "payload": NOVA}, headers=h).json()
    estava = db.query(CnpjReleaseRequest).get(pedido["id"]).blocked_with

    lib = client.post(f"{LIB}/{pedido['id']}/liberar", json={"nota": "Ok."}, headers=manager_headers)
    assert lib.status_code == 200, lib.text
    db.expire_all()
    op = db.query(PartnerOpportunity).get(lib.json()["opportunity_id"])
    eventos = " | ".join(a.description for a in db.query(PartnerActivity).filter(
        PartnerActivity.opportunity_id == op.id))
    assert "liberado" in eventos.lower() and "O cliente me procurou" in eventos
    assert estava not in eventos and "estava" not in eventos
    # A gestão continua vendo o detalhe na justificativa (o parceiro não recebe esse campo).
    assert estava in op.cnpj_justificativa
    # Motivo e observação que já terminam com ponto não viram "..".
    assert ".." not in op.cnpj_justificativa and ".." not in eventos


def test_parceiro_ve_so_os_proprios_pedidos_e_filtro_por_origem(client, db, manager_headers):
    _parada(db, parceiro(db, "Antigo"))
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    r = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA}, headers=h)
    assert r.status_code == 201, r.text
    # Repetir o pedido devolve o mesmo.
    assert client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA},
                       headers=h).json()["id"] == r.json()["id"]

    assert client.get(LIB, headers=h).json()["total"] == 1
    assert client.get(f"{LIB}?origem=parceiros", headers=manager_headers).json()["total"] == 1
    assert client.get(f"{LIB}?origem=vendas", headers=manager_headers).json()["total"] == 0


def test_cnpj_livre_nao_vira_pedido(client, db):
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    r = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA}, headers=h)
    assert r.status_code == 422


def test_vendedor_nao_pede_oportunidade_de_parceiro(client, db):
    _parada(db, parceiro(db, "Antigo"))
    vend = usuario(db, "salesperson", "v@hs.com")
    r = client.post(LIB, json={"kind": "criar_oportunidade", "reason": "x", "payload": NOVA}, headers=headers(vend))
    assert r.status_code == 403


def test_parceiro_nao_pede_liberacao_de_card_de_vendas(client, db):
    novo = parceiro(db, "Novo", cnpj=CNPJ_B)
    h = headers(usuario(db, "partner", "dono@novo.com", novo))
    r = client.post(LIB, json={"kind": "criar_card", "client_id": cliente(db).id, "reason": "x",
                               "payload": {"title": "x"}}, headers=h)
    assert r.status_code == 403
