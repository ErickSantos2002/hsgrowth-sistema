"""Schemas dos pedidos de liberação de CNPJ em Vendas (1.11.32) e do parceiro (Entrega C)."""
from datetime import datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class LiberacaoCnpjCreate(BaseModel):
    kind: Literal["criar_card", "vincular_empresa", "reabrir_card", "clonar_card", "criar_oportunidade"]
    # Reabrir e clonar: o backend usa a empresa do card de origem.
    # criar_oportunidade (parceiro): sem empresa do CRM; o CNPJ vem no payload.
    client_id: Optional[int] = None
    reason: str = Field(..., max_length=500)
    # criar_card: os dados do card que o vendedor tentou criar (CardCreate).
    # reabrir_card: {title, acquisition_channel_detail} (CardReopenRequest).
    # criar_oportunidade: os dados da oportunidade (OportunidadeCreate).
    payload: Optional[dict] = None
    # vincular_empresa: o card do vendedor. reabrir_card/clonar_card: o card de origem.
    card_id: Optional[int] = None


class LiberacaoCnpjDecisao(BaseModel):
    # Liberar: observação opcional. Recusar: motivo obrigatório (conferido no service).
    nota: Optional[str] = Field(None, max_length=500)


class LiberacaoCnpjResponse(BaseModel):
    id: int
    kind: str
    status: str
    client_id: Optional[int]
    empresa: str
    cnpj: str
    card_id: Optional[int]
    titulo_do_card: Optional[str]
    reason: str
    blocked_with: str
    requested_by_id: int
    solicitante: Optional[str]
    decided_by_id: Optional[int]
    decisor: Optional[str]
    decided_at: Optional[datetime]
    decision_note: Optional[str]
    created_at: datetime
    # criar_oportunidade: o parceiro e, depois de liberado, a oportunidade criada.
    partner_id: Optional[int] = None
    opportunity_id: Optional[int] = None
    parceiro: Optional[str] = None


class LiberacaoCnpjContagem(BaseModel):
    total: int


class LiberacaoCnpjPagina(BaseModel):
    """Uma página da lista (1.11.33): o total para a paginação e os itens da página."""
    total: int
    itens: List[LiberacaoCnpjResponse]
