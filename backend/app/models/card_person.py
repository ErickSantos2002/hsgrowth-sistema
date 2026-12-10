"""
Pessoas de contato de um card de Vendas (Pessoa 1, 2, 3…).

`position` é a ordem na tela (1, 2, 3, sem buracos). `is_responsible` marca quem
conduz o processo pela empresa: é para essas pessoas que vão e-mails e convites.
`cards.person_id` continua existindo como "pessoa principal", derivado desta
tabela pelo CardPersonService.
"""
from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, UniqueConstraint, false, func
from sqlalchemy.orm import relationship

from app.db.base import Base


class CardPerson(Base):
    __tablename__ = "card_persons"
    __table_args__ = (
        UniqueConstraint("card_id", "person_id", name="uq_card_persons_card_person"),
    )

    id = Column(Integer, primary_key=True, index=True)
    card_id = Column(Integer, ForeignKey("cards.id", ondelete="CASCADE"), nullable=False, index=True)
    person_id = Column(Integer, ForeignKey("persons.id", ondelete="CASCADE"), nullable=False, index=True)
    position = Column(Integer, nullable=False, default=1)
    is_responsible = Column(Boolean, nullable=False, default=False, server_default=false())
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow, server_default=func.now())
    created_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    person = relationship("Person")

    def __repr__(self):
        return f"<CardPerson(card_id={self.card_id}, person_id={self.person_id}, position={self.position})>"
