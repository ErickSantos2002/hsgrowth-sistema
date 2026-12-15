"""
Schemas das pessoas do card de Vendas (Pessoa 1, 2, 3…).
"""
from typing import Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.person import PersonResponse


class CardPersonAdd(BaseModel):
    person_id: int = Field(..., description="ID da pessoa a vincular ao negócio")


class CardPersonUpdate(BaseModel):
    is_responsible: Optional[bool] = Field(None, description="Liga/desliga o check de Responsável")
    mover: Optional[Literal["subir", "descer"]] = Field(None, description="Troca de posição com o vizinho")


class CardPersonResponse(BaseModel):
    id: int
    person_id: int
    position: int = Field(..., description="Ordem na tela: 1 = Pessoa 1")
    is_responsible: bool
    is_destinatario: bool = Field(
        ..., description="Recebe e-mails/convites: responsáveis, ou a Pessoa 1 se ninguém estiver marcado"
    )
    person: PersonResponse
