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
