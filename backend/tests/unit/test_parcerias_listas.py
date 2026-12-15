"""Listas fechadas de Parcerias (Klose, item 3 e 4)."""
import pytest

from app.services.parcerias import listas


def test_ufs_sao_27():
    assert len(listas.UFS) == 27 and "SC" in listas.UFS


def test_todo_setor_tem_segmentos_e_termina_em_outro():
    for setor in listas.SETORES:
        assert listas.SEGMENTOS[setor][-1] == "Outro"


def test_segmento_precisa_ser_do_setor():
    listas.conferir_segmento("Frigoríficos", "Aves")
    listas.conferir_segmento("Frigoríficos", None)
    with pytest.raises(ValueError, match="Segmento"):
        listas.conferir_segmento("Frigoríficos", "Transporte de cargas")


def test_ufs_multiplas_normalizam():
    assert listas.normalizar_ufs(" sc,PR, rs ,sc") == "PR,RS,SC"
    assert listas.normalizar_ufs("") is None
    with pytest.raises(ValueError, match="UF"):
        listas.normalizar_ufs("SC,XX")


def test_setores_multiplos_normalizam():
    assert listas.normalizar_setores("Mineração | Frigoríficos") == "Frigoríficos | Mineração"
    with pytest.raises(ValueError, match="Setor"):
        listas.normalizar_setores("Transporte")


def test_opcao_unica():
    assert listas.opcao("Integrador", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro") == "Integrador"
    assert listas.opcao("  ", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro") is None
    with pytest.raises(ValueError, match="Tipo de parceiro"):
        listas.opcao("teste", listas.TIPOS_DE_PARCEIRO, "Tipo de parceiro")


# ─── Oportunidade: UF da lista e Segmento do setor ──────────────────────────

from tests.unit.apoio_parcerias import headers, oportunidade, parceiro, usuario  # noqa: E402

URL = "/api/v1/parcerias/oportunidades"
NOVA = {
    "title": "Etilômetros", "deal_type": "Nova Venda", "sector": "Frigoríficos",
    "relationship_type": "Prospect", "context": "Frota", "cnpj": "11222333000181",
    "company_name": "Empresa A", "company_city": "Chapecó", "company_state": "SC",
    "contact_name": "Ana Souza", "contact_email": "ana@empresa.com", "contact_phone": "(49) 98888-7777",
}


def test_uf_fora_da_lista_e_recusada(client, db, admin_headers):
    p = parceiro(db)
    r = client.post(URL, json={**NOVA, "partner_id": p.id, "company_state": "XX"}, headers=admin_headers)
    assert r.status_code == 422


def test_segmento_do_setor_e_aceito_e_de_outro_setor_nao(client, db, admin_headers):
    p = parceiro(db)
    ok = client.post(URL, json={**NOVA, "partner_id": p.id, "company_segment": "Aves"}, headers=admin_headers)
    assert ok.status_code == 201, ok.text
    assert ok.json()["company_segment"] == "Aves"
    ruim = client.post(URL, json={**NOVA, "partner_id": p.id, "cnpj": "11444777000161",
                                  "company_segment": "Transporte de cargas"}, headers=admin_headers)
    assert ruim.status_code == 422


def test_trocar_o_setor_limpa_segmento_que_nao_serve(client, db, admin_headers):
    op = oportunidade(db, parceiro(db), sector="Frigoríficos", company_segment="Aves")
    r = client.put(f"{URL}/{op.id}", json={"sector": "Mineração"}, headers=admin_headers)
    assert r.status_code == 200, r.text
    assert r.json()["company_segment"] is None


def test_segmento_antigo_em_texto_continua_ate_mexer(client, db, admin_headers):
    op = oportunidade(db, parceiro(db), company_segment="texto antigo")
    r = client.put(f"{URL}/{op.id}", json={"title": "Novo título"}, headers=admin_headers)
    assert r.status_code == 200
    assert r.json()["company_segment"] == "texto antigo"
    assert client.put(f"{URL}/{op.id}", json={"company_segment": "outro texto"},
                      headers=admin_headers).status_code == 422


# ─── Parceiro: Tipo, Origem, Região e Setores em que atua ───────────────────

from app.services.parcerias.listas import ORIGEM_HUNTER  # noqa: E402

URL_P = "/api/v1/parcerias/parceiros"


def test_campos_do_parceiro_so_aceitam_a_lista(client, db, admin_headers):
    p = parceiro(db)
    ok = client.put(f"{URL_P}/{p.id}", json={
        "partner_type": "Integrador", "origin": "Evento",
        "region": "sc,pr", "segment": "Mineração | Frigoríficos",
    }, headers=admin_headers)
    assert ok.status_code == 200, ok.text
    assert ok.json()["region"] == "PR,SC"
    assert ok.json()["segment"] == "Frigoríficos | Mineração"
    for campo, valor in (("partner_type", "teste"), ("origin", "sgfsaffsf"),
                         ("region", "dbgdsgdsg"), ("segment", "sgfsafsagf")):
        assert client.put(f"{URL_P}/{p.id}", json={campo: valor}, headers=admin_headers).status_code == 422, campo


def test_empresa_indicada_por_hunter_ganha_a_origem(client, db, admin_headers):
    from tests.unit.apoio_parcerias import hunter
    h, _ = hunter(db)
    r = client.post(URL_P, json={"name": "Dmap", "cnpj": "11222333000181", "indicated_by_partner_id": h.id},
                    headers=admin_headers)
    assert r.status_code == 201, r.text
    assert r.json()["origin"] == ORIGEM_HUNTER


def test_empresa_sem_cnpj_nao_e_cadastrada(client, admin_headers):
    r = client.post(URL_P, json={"name": "Dmap"}, headers=admin_headers)
    assert r.status_code == 422
    assert "CNPJ" in r.json()["detail"]
