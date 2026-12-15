"""
Entrega B (Klose): quem está em "ativado" só por ter aceitado os termos passa a "ativo".
Quem tem evidência de uso (activation_evidence) continua "ativado".

Uso (no console da API, pasta /app):
     python scripts/parcerias/ativo_x_ativado.py --dry   (só mostra)
     python scripts/parcerias/ativo_x_ativado.py         (grava)

Rodar no HOMO. A produção não tinha parceiros em 09/12/2026; se tiver, rodar com --dry
antes e conferir a lista.
"""
import sys

sys.path.insert(0, "/app")

from app.db.session import SessionLocal  # noqa: E402
from app.models.partner import Partner  # noqa: E402

dry = "--dry" in sys.argv
db = SessionLocal()
try:
    alvos = db.query(Partner).filter(
        Partner.stage == "ativado", Partner.activation_evidence.is_(None),
        Partner.is_deleted.is_(False),
    ).all()
    for p in alvos:
        print(f"{p.id} {p.name}: ativado -> ativo")
        p.stage = "ativo"
    if dry:
        db.rollback()
        print(f"[dry] {len(alvos)} parceiro(s) mudariam. Nada foi gravado.")
    else:
        db.commit()
        print(f"{len(alvos)} parceiro(s) atualizados.")
finally:
    db.close()
