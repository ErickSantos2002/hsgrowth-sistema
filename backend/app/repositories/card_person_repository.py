"""
Consultas da tabela card_persons. Não faz commit — quem decide é o service.
"""
from typing import List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.card_person import CardPerson


class CardPersonRepository:

    def __init__(self, db: Session):
        self.db = db

    def listar(self, card_id: int) -> List[CardPerson]:
        return (
            self.db.query(CardPerson)
            .options(joinedload(CardPerson.person))
            .filter(CardPerson.card_id == card_id)
            .order_by(CardPerson.position.asc(), CardPerson.id.asc())
            .all()
        )

    def buscar(self, card_id: int, person_id: int) -> Optional[CardPerson]:
        return (
            self.db.query(CardPerson)
            .filter(CardPerson.card_id == card_id, CardPerson.person_id == person_id)
            .first()
        )

    def cards_da_pessoa(self, person_id: int) -> List[int]:
        linhas = self.db.query(CardPerson.card_id).filter(CardPerson.person_id == person_id).all()
        return [card_id for (card_id,) in linhas]

    def adicionar(
        self,
        card_id: int,
        person_id: int,
        position: int,
        is_responsible: bool = False,
        created_by_id: Optional[int] = None,
    ) -> CardPerson:
        vinculo = CardPerson(
            card_id=card_id,
            person_id=person_id,
            position=position,
            is_responsible=is_responsible,
            created_by_id=created_by_id,
        )
        self.db.add(vinculo)
        self.db.flush()
        return vinculo

    def remover(self, vinculo: CardPerson) -> None:
        self.db.delete(vinculo)
        self.db.flush()

    def renumerar(self, card_id: int) -> None:
        """Deixa as posições 1, 2, 3… sem buracos, mantendo a ordem atual."""
        for i, vinculo in enumerate(self.listar(card_id), start=1):
            vinculo.position = i
        self.db.flush()
