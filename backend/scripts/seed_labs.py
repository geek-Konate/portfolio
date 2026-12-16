"""Optional PR04 draft import from the public conceptual cards of PR03.

Creates drafts only; never publishes them and does not touch existing records.
Run only if you want to recover the three earlier editorial outlines:
    poetry run python -m scripts.seed_labs
"""
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / '.env', override=False)

from app.database import SessionLocal  # noqa: E402
from app.models import LabEntry  # noqa: E402

EXAMPLES = [
    dict(slug='orchestration-conteneurs', category='Infrastructure', title='Orchestration des applications conteneurisées',
         description='Explorer le packaging des services, les réseaux et les mécanismes de déploiement avec Docker et Kubernetes.',
         stack=['Docker', 'Docker Swarm', 'Kubernetes', 'Linux'], diagram=['Source / image', 'Services', 'Orchestrateur', 'Exploitation'],
         goals=['Définir les services et leurs dépendances', 'Isoler configuration et données persistantes', 'Documenter la reprise']),
    dict(slug='signature-cryptographique', category='Security', title='Signature et intégrité documentaire',
         description='Étudier la signature numérique et la vérification d’intégrité des documents administratifs.',
         stack=['FastAPI', 'RSA-PSS', 'SHA-256', 'PostgreSQL'], diagram=['Document', 'Empreinte SHA-256', 'Signature RSA-PSS', 'Vérification'],
         goals=['Distinguer intégrité et authenticité', 'Gérer les clés et les statuts', 'Concevoir la vérification']),
    dict(slug='pipeline-securite', category='DevSecOps', title='Contrôles de sécurité dans la chaîne CI/CD',
         description='Concevoir une chaîne de livraison avec tests automatisés, analyse de dépendances et scan d’images.',
         stack=['GitHub Actions', 'Trivy', 'Docker', 'CI/CD'], diagram=['Commit', 'Build & tests', 'Security gates', 'Release'],
         goals=['Définir les contrôles avant livraison', 'Traiter les alertes de scan', 'Conserver un historique de validation']),
]

if __name__ == '__main__':
    with SessionLocal() as db:
        created = 0
        for example in EXAMPLES:
            if db.query(LabEntry).filter_by(slug=example['slug']).first():
                continue
            db.add(LabEntry(**example, published=False, status='draft', featured=False, details='Documentation à compléter.'))
            created += 1
        db.commit()
    print(f'{created} brouillon(s) importé(s). Aucune fiche publiée automatiquement.')
