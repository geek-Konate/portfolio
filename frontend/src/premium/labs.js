// Fiches éditoriales : leur statut explicite évite de présenter des mesures non vérifiées.
export const labs = [
  {
    slug: 'orchestration-conteneurs', category: 'Infrastructure', number: '01',
    title: 'Cluster Kubernetes K3s multi-nœuds',
    description: 'Déploiement automatisé d’un cluster K3s sous VirtualBox/Vagrant avec isolation réseau et stockage persistant.',
    stack: ['Kubernetes K3s', 'Vagrant', 'Ansible', 'Linux'], status: 'Actif en laboratoire',
    diagram: ['Vagrant / Ubuntu 24.04', 'Ansible Provisioning', 'K3s Control + Workers', 'Services & Ingress'],
    goals: [
      'Automatiser la création des nœuds et la configuration réseau.',
      'Isoler les secrets applicatifs et les volumes persistants.',
      'Valider la tolérance aux pannes et la reprise des pods.',
    ],
  },
  {
    slug: 'signature-cryptographique', category: 'Sécurité', number: '02',
    title: 'Signature & intégrité documentaire',
    description: 'Chaîne de preuve cryptographique RSA-PSS et SHA-256 pour la vérification d’authenticité documentaire.',
    stack: ['FastAPI', 'RSA-PSS', 'SHA-256', 'PostgreSQL'], status: 'Documenté',
    diagram: ['Document PDF', 'Empreinte SHA-256', 'Signature RSA-PSS', 'Portail de vérification'],
    goals: [
      'Séparer empreinte cryptographique, clé privée et certificat public.',
      'Horodater et tracer chaque validation sans exposer de données sensibles.',
      'Fournir une interface de contrôle accessible en un clic.',
    ],
  },
  {
    slug: 'pipeline-securite', category: 'DevSecOps', number: '03',
    title: 'Contrôles sécurité dans la CI/CD',
    description: 'Pipeline GitHub Actions intégrant tests unitaires, build Docker et scan de vulnérabilités Trivy avant livraison.',
    stack: ['GitHub Actions', 'Trivy', 'Docker', 'CI/CD'], status: 'En cours',
    diagram: ['Git Push', 'Tests & Lint', 'Build + Scan Trivy', 'Déploiement K3s'],
    goals: [
      'Bloquer les images contenant des vulnérabilités critiques.',
      'Conserver des builds rapides via le cache de couches Docker.',
      'Tracer chaque version déployée jusqu’au commit source.',
    ],
  },
];
