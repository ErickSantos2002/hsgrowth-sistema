"""Marca no card de Serviço que a caixa já foi finalizada no GestorHS

Revision ID: 4c5d6e7f8a9b
Revises: 3b4c5d6e7f8a
Create Date: 2026-12-07 10:00:00

Coluna nova service_cards.gestorhs_finalizada_em (nullable). Aditiva: pode rodar antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '4c5d6e7f8a9b'
down_revision = '3b4c5d6e7f8a'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('service_cards', sa.Column('gestorhs_finalizada_em', sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column('service_cards', 'gestorhs_finalizada_em')
