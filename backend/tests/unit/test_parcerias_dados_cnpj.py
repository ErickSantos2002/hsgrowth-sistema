"""Preencher a empresa pelo CNPJ (Klose, item 6)."""
from app.services import cnpj_lookup_service
from app.services.parcerias.cnae_setor import setor_do_cnae
from tests.unit.apoio_parcerias import headers, parceiro, usuario

URL = "/api/v1/parcerias/cnpj"


def test_cnae_vira_setor():
    assert setor_do_cnae(4930202) == "Logística e Transporte"
    assert setor_do_cnae("1012-1/01") == "Frigoríficos"
    assert setor_do_cnae("1071600") == "Usinas de Açúcar / Etanol"
    assert setor_do_cnae("0710301") == "Mineração"
    assert setor_do_cnae("5231101") == "Portos e Terminais"
    assert setor_do_cnae("6201501") is None
    assert setor_do_cnae(None) is None


def test_todo_setor_sugerido_existe_na_lista():
    from app.services.parcerias.cnae_setor import PREFIXOS
    from app.services.parcerias.listas import SETORES
    assert set(PREFIXOS.values()) <= set(SETORES)


def test_parceiro_busca_os_dados(client, db, monkeypatch):
    async def falso(cnpj, fontes=None):
        return {"razao_social": "TRANSPORTES SUL LTDA", "nome_fantasia": "Sul", "municipio": "CHAPECO",
                "uf": "SC", "cnae_fiscal": 4930202, "cnae_fiscal_descricao": "Transporte rodoviário",
                "fonte": "BrasilAPI"}
    monkeypatch.setattr(cnpj_lookup_service, "consultar_cnpj", falso)
    h = headers(usuario(db, "partner", "dono@dmap.com", parceiro(db)))

    r = client.get(f"{URL}/11.222.333.0001-81/dados", headers=h)

    assert r.status_code == 200, r.text
    assert r.json() == {"cnpj": "11222333000181", "razao_social": "TRANSPORTES SUL LTDA",
                        "nome_fantasia": "Sul", "cidade": "CHAPECO", "uf": "SC", "cnae": "4930202",
                        "cnae_descricao": "Transporte rodoviário", "setor_sugerido": "Logística e Transporte",
                        "fonte": "BrasilAPI"}


def test_cnpj_nao_encontrado_da_404(client, db, admin_headers, monkeypatch):
    async def falso(cnpj, fontes=None):
        raise cnpj_lookup_service.CnpjNaoEncontrado()
    monkeypatch.setattr(cnpj_lookup_service, "consultar_cnpj", falso)

    assert client.get(f"{URL}/11222333000181/dados", headers=admin_headers).status_code == 404
