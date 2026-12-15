"""
Listas fechadas de Parcerias (feedback da Klose, 09/12/2026).

Espelho no front: frontend/src/constants/listasParcerias.ts — mudar os dois juntos.
Multisseleção vira texto: UFs separadas por "," e setores por " | " (os nomes de
setor têm vírgula e barra).
"""
from typing import Dict, Optional, Tuple

UFS: Tuple[str, ...] = (
    "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
    "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
)

# A lista de Setor de Vendas (frontend/src/constants/blueprintOptions.ts, SECTORS).
SEGMENTOS: Dict[str, Tuple[str, ...]] = {
    "Indústria (manufatura em geral)": ("Metalmecânica", "Plásticos e borracha", "Têxtil e confecção",
                                        "Móveis e madeira", "Eletroeletrônicos", "Máquinas e equipamentos", "Outro"),
    "Indústrias de Transformação": ("Cerâmica e vidro", "Cimento e concreto", "Embalagens",
                                    "Higiene e limpeza", "Farmacêutica", "Outro"),
    "Alimentos e Bebidas": ("Laticínios", "Bebidas", "Panificação e massas", "Conservas", "Rações", "Outro"),
    "Frigoríficos": ("Bovinos", "Aves", "Suínos", "Pescados", "Outro"),
    "Agroindústria / Agronegócio": ("Produção de grãos", "Hortifrúti", "Pecuária", "Florestal",
                                    "Insumos agrícolas", "Outro"),
    "Processadoras de Grãos": ("Esmagamento de soja", "Moinho de trigo", "Arroz e feijão",
                               "Milho e derivados", "Armazéns e silos", "Outro"),
    "Usinas de Açúcar / Etanol": ("Açúcar", "Etanol", "Bioenergia / cogeração", "Outro"),
    "Componentes Automotivos": ("Autopeças", "Montadora", "Pneus", "Implementos rodoviários", "Outro"),
    "Logística e Transporte": ("Transporte de cargas", "Produtos perigosos / combustíveis",
                               "Transporte de passageiros / fretamento", "Armazenagem / CD",
                               "Operador logístico", "Outro"),
    "Construção Civil": ("Obras residenciais", "Infraestrutura / obras pesadas", "Incorporação",
                         "Pavimentação", "Outro"),
    "Mineração": ("Minério de ferro", "Agregados (brita e areia)", "Calcário", "Metais preciosos", "Carvão", "Outro"),
    "Óleo e Gás / Energia": ("Distribuição de combustíveis", "Postos de combustível", "Geração de energia",
                             "Transmissão e distribuição elétrica", "Petróleo e gás", "Outro"),
    "Química / Petroquímica": ("Fertilizantes", "Tintas e vernizes", "Defensivos agrícolas",
                               "Gases industriais", "Outro"),
    "Papel e Celulose": ("Celulose", "Papel", "Embalagens de papelão", "Outro"),
    "Metalurgia / Siderurgia": ("Siderurgia", "Fundição", "Laminação", "Galvanização", "Outro"),
    "Portos e Terminais": ("Porto público", "Terminal privado", "Granéis", "Contêineres", "Outro"),
    "Saneamento / Utilidades Públicas": ("Água e esgoto", "Coleta de resíduos", "Gás canalizado", "Outro"),
    "Serviços Industriais / Facilities": ("Limpeza e conservação", "Segurança patrimonial",
                                          "Manutenção industrial", "Terceirização de mão de obra", "Outro"),
    "Cooperativas / Associações Produtivas": ("Cooperativa agrícola", "Cooperativa de transporte",
                                              "Associação industrial", "Outro"),
    "Outros": ("Outro",),
}
SETORES: Tuple[str, ...] = tuple(SEGMENTOS)

TIPOS_DE_PARCEIRO: Tuple[str, ...] = (
    "Revenda de controle de acesso/catracas", "Integrador", "Consultoria de SST",
    "Distribuidor de EPI", "Representante comercial", "Outro",
)
ORIGEM_HUNTER = "Indicação de hunter"
ORIGENS: Tuple[str, ...] = (ORIGEM_HUNTER, "Prospecção H&S", "Evento", "Site", "LinkedIn", "Outro")

SEP_UFS = ","
SEP_SETORES = " | "


def _limpo(valor: Optional[str]) -> Optional[str]:
    return (valor or "").strip() or None


def opcao(valor: Optional[str], opcoes: Tuple[str, ...], rotulo: str) -> Optional[str]:
    """Uma opção da lista (ou vazio)."""
    valor = _limpo(valor)
    if valor is not None and valor not in opcoes:
        raise ValueError(f"{rotulo}: escolha uma opção da lista.")
    return valor


def conferir_segmento(setor: Optional[str], segmento: Optional[str]) -> None:
    """O segmento tem de ser um dos segmentos do setor escolhido."""
    segmento = _limpo(segmento)
    if segmento is None:
        return
    if segmento not in SEGMENTOS.get(setor or "", ()):
        raise ValueError("Segmento: escolha um segmento do setor da empresa.")


def segmento_vale(setor: Optional[str], segmento: Optional[str]) -> bool:
    try:
        conferir_segmento(setor, segmento)
        return True
    except ValueError:
        return False


def normalizar_ufs(valor: Optional[str]) -> Optional[str]:
    """'sc, PR' → 'PR,SC' (sem repetir, em ordem)."""
    itens = {u.strip().upper() for u in (valor or "").split(SEP_UFS) if u.strip()}
    if not itens:
        return None
    invalidas = sorted(itens - set(UFS))
    if invalidas:
        raise ValueError(f"UF inválida: {', '.join(invalidas)}.")
    return SEP_UFS.join(sorted(itens))


def normalizar_setores(valor: Optional[str]) -> Optional[str]:
    """'Mineração | Frigoríficos' → 'Frigoríficos | Mineração' (na ordem da lista)."""
    itens = {s.strip() for s in (valor or "").split(SEP_SETORES.strip()) if s.strip()}
    if not itens:
        return None
    invalidos = sorted(itens - set(SETORES))
    if invalidos:
        raise ValueError(f"Setor inválido: {', '.join(invalidos)}.")
    return SEP_SETORES.join(s for s in SETORES if s in itens)
