"""Pedido de liberação de CNPJ do parceiro (Klose, Entrega C)

Revision ID: 6e7f8a9b0c1d
Revises: 5d6e7f8a9b0c
Create Date: 2026-12-15 10:00:00

Aditiva: duas colunas em cnpj_release_requests. Pode rodar antes do código.
"""
from alembic import op
import sqlalchemy as sa


revision = '6e7f8a9b0c1d'
down_revision = '5d6e7f8a9b0c'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('cnpj_release_requests',
                  sa.Column('partner_id', sa.Integer(), sa.ForeignKey('partners.id', ondelete='SET NULL'), nullable=True))
    op.add_column('cnpj_release_requests',
                  sa.Column('opportunity_id', sa.Integer(),
                            sa.ForeignKey('partner_opportunities.id', ondelete='SET NULL'), nullable=True))
    op.create_index('ix_cnpj_release_requests_partner_id', 'cnpj_release_requests', ['partner_id'])


def downgrade():
    op.drop_index('ix_cnpj_release_requests_partner_id', table_name='cnpj_release_requests')
    op.drop_column('cnpj_release_requests', 'opportunity_id')
    op.drop_column('cnpj_release_requests', 'partner_id')
