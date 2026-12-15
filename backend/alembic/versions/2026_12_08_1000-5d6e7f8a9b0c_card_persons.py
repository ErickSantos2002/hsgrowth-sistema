"""Vários contatos por card de Vendas (tabela card_persons)

Revision ID: 5d6e7f8a9b0c
Revises: 4c5d6e7f8a9b
Create Date: 2026-12-08 10:00:00

Aditiva: cria card_persons e copia a pessoa atual de cada card como Pessoa 1,
já marcada como responsável (nada muda no dia da atualização). Pode rodar
antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '5d6e7f8a9b0c'
down_revision = '4c5d6e7f8a9b'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'card_persons',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('card_id', sa.Integer(), sa.ForeignKey('cards.id', ondelete='CASCADE'), nullable=False),
        sa.Column('person_id', sa.Integer(), sa.ForeignKey('persons.id', ondelete='CASCADE'), nullable=False),
        sa.Column('position', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('is_responsible', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('created_by_id', sa.Integer(), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.UniqueConstraint('card_id', 'person_id', name='uq_card_persons_card_person'),
    )
    op.create_index('ix_card_persons_id', 'card_persons', ['id'])
    op.create_index('ix_card_persons_card_id', 'card_persons', ['card_id'])
    op.create_index('ix_card_persons_person_id', 'card_persons', ['person_id'])

    op.execute(
        """
        INSERT INTO card_persons (card_id, person_id, position, is_responsible)
        SELECT id, person_id, 1, true
        FROM cards
        WHERE person_id IS NOT NULL
        """
    )


def downgrade():
    op.drop_index('ix_card_persons_person_id', table_name='card_persons')
    op.drop_index('ix_card_persons_card_id', table_name='card_persons')
    op.drop_index('ix_card_persons_id', table_name='card_persons')
    op.drop_table('card_persons')
