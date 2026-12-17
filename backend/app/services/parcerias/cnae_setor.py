"""
Setor sugerido a partir do CNAE principal (Receita). É só sugestão: o parceiro troca.
Vale o prefixo mais longo da tabela (4, 3 ou 2 dígitos do código de 7).
"""
from typing import Optional, Union

PREFIXOS = {
    # 4 dígitos
    "5231": "Portos e Terminais", "5232": "Portos e Terminais", "1931": "Usinas de Açúcar / Etanol",
    # 3 dígitos
    "101": "Frigoríficos", "102": "Frigoríficos", "106": "Processadoras de Grãos",
    "107": "Usinas de Açúcar / Etanol",
    # 2 dígitos (divisão)
    "01": "Agroindústria / Agronegócio", "02": "Agroindústria / Agronegócio", "03": "Agroindústria / Agronegócio",
    "05": "Mineração", "06": "Óleo e Gás / Energia", "07": "Mineração", "08": "Mineração", "09": "Mineração",
    "10": "Alimentos e Bebidas", "11": "Alimentos e Bebidas",
    "12": "Indústrias de Transformação", "18": "Indústrias de Transformação", "23": "Indústrias de Transformação",
    "13": "Indústria (manufatura em geral)", "14": "Indústria (manufatura em geral)",
    "15": "Indústria (manufatura em geral)", "16": "Indústria (manufatura em geral)",
    "22": "Indústria (manufatura em geral)", "25": "Indústria (manufatura em geral)",
    "26": "Indústria (manufatura em geral)", "27": "Indústria (manufatura em geral)",
    "28": "Indústria (manufatura em geral)", "30": "Indústria (manufatura em geral)",
    "31": "Indústria (manufatura em geral)", "32": "Indústria (manufatura em geral)",
    "33": "Indústria (manufatura em geral)",
    "17": "Papel e Celulose", "19": "Óleo e Gás / Energia", "20": "Química / Petroquímica",
    "21": "Química / Petroquímica", "24": "Metalurgia / Siderurgia", "29": "Componentes Automotivos",
    "35": "Óleo e Gás / Energia",
    "36": "Saneamento / Utilidades Públicas", "37": "Saneamento / Utilidades Públicas",
    "38": "Saneamento / Utilidades Públicas", "39": "Saneamento / Utilidades Públicas",
    "41": "Construção Civil", "42": "Construção Civil", "43": "Construção Civil",
    "49": "Logística e Transporte", "50": "Logística e Transporte", "51": "Logística e Transporte",
    "52": "Logística e Transporte", "53": "Logística e Transporte",
    "78": "Serviços Industriais / Facilities", "80": "Serviços Industriais / Facilities",
    "81": "Serviços Industriais / Facilities",
}


def codigo_cnae(cnae: Union[str, int, None]) -> Optional[str]:
    """'1012-1/01' ou 1012101 → '1012101' (7 dígitos)."""
    digitos = "".join(c for c in str(cnae or "") if c.isdigit())
    return digitos.zfill(7) if digitos else None


def setor_do_cnae(cnae: Union[str, int, None]) -> Optional[str]:
    codigo = codigo_cnae(cnae)
    if not codigo:
        return None
    for tamanho in (4, 3, 2):
        setor = PREFIXOS.get(codigo[:tamanho])
        if setor:
            return setor
    return None
