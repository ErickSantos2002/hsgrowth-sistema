"""
Entrega C (Klose): quantos cards de Vendas ABERTOS estão "parados" hoje (passariam a
bloquear o CNPJ para outro vendedor). Só leitura.

Uso (no console da API, pasta /app):
     python scripts/parcerias/medir_cards_parados.py
"""
import sys
from collections import Counter
from datetime import datetime

sys.path.insert(0, "/app")

from sqlalchemy import func  # noqa: E402

from app.db.session import SessionLocal  # noqa: E402
from app.models.card import Card  # noqa: E402
from app.models.client import Client  # noqa: E402
from app.services.parcerias import regras_cnpj, semaforo  # noqa: E402

db = SessionLocal()
try:
    regras = regras_cnpj.regras(db)
    agora = datetime.utcnow()
    doc = semaforo._cnpj_sql(Client.document)
    raizes = {d[:8] for (d,) in db.query(doc).join(Card, Card.client_id == Client.id).filter(
        Card.is_deleted.is_(False), Card.is_won == 0, Client.is_deleted.is_(False), func.length(doc) == 14).distinct()}
    motivos, cnpjs_parados, cards_parados, donos = Counter(), set(), set(), Counter()
    for raiz in raizes:
        for r in semaforo._cards(db, raiz, agora, regras):
            motivos[r.motivo] += 1
            if r.motivo == "parado" and r.id not in cards_parados:
                cards_parados.add(r.id)
                cnpjs_parados.add(r.cnpj)
                donos[r.responsavel or "(sem responsável)"] += 1
    print(f"Proteção: {regras.protecao} dias; trava entre vendedores: {regras.travar_vendedores}")
    print("Registros por motivo (cards com CNPJ nas raízes com card aberto):", dict(motivos))
    print(f"Cards abertos e parados: {len(cards_parados)}")
    print(f"CNPJs que passariam a bloquear por card parado: {len(cnpjs_parados)}")
    print("Cards parados por responsável:")
    for nome, n in donos.most_common():
        print(f"  {nome}: {n}")
finally:
    db.close()
