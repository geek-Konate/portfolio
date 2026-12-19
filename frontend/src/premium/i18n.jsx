import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'portfolio_lang';

const LanguageContext = createContext(null);

function detectInitialLang() {
  if (typeof window === 'undefined') return 'fr';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  const browserLang = (window.navigator?.language || '').toLowerCase();
  return browserLang.startsWith('en') ? 'en' : 'fr';
}

export const translations = {
  fr: {
    skipToContent: 'Aller au contenu',
    brandAria: "Portfolio, retour à l'accueil",
    mainNavAria: 'Navigation principale',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    langSwitchAria: 'Changer de langue',
    nav: {
      home: 'Accueil',
      projects: 'Projets',
      lab: 'Engineering Lab',
      articles: 'Articles',
      cv: 'CV',
      about: 'À propos',
      contact: 'Contact',
      cta: 'Travaillons ensemble',
    },
    footer: {
      tagline: 'Développement Full-Stack, Infrastructure Kubernetes & Sécurité.',
    },
    home: {
      seoTitle: 'Accueil',
      seoDesc: 'Portfolio DevOps : développement, déploiement et fiabilité des applications. Projets documentés et expérimentations Engineering Lab.',
      status: 'Disponible · Full-Stack & DevOps',
      heroTitlePrefix: 'Du code à',
      heroTitleAccent: 'la production.',
      heroDesc: "Je conçois des applications web robustes, j’automatise leur déploiement sur conteneurs et je veille à leur sécurité. Une même exigence, de l’architecture logicielle jusqu’aux opérations.",
      exploreProjects: 'Explorer mes projets',
      labBtn: 'Engineering Lab',
      heroAlt: 'Mamadou Konaté — Développement et Opérations',
      projectsEyebrow: '01 / Réalisations clés',
      projectsTitle: 'Projets sélectionnés.',
      projectsAside: 'Applications métier, plateformes SaaS et systèmes sécurisés pensés pour la production.',
      viewAll: 'Tout voir',
      expertiseEyebrow: '02 / Savoir-faire',
      expertiseTitle: 'Construire, déployer, sécuriser.',
      expertise: [
        {
          number: '01 / DEV',
          type: 'software',
          name: 'Développement Full-Stack',
          text: 'Interfaces réactives, APIs REST structurées, modélisation relationnelle et architectures multi-tenant maintenables.',
          tags: ['React', 'FastAPI', 'PostgreSQL'],
        },
        {
          number: '02 / OPS',
          type: 'infra',
          name: 'Infrastructure & Conteneurs',
          text: 'Conteneurisation multi-services, orchestration Kubernetes/K3s, provisionnement Vagrant/Ansible et automatisation CI/CD.',
          tags: ['Docker', 'K3s', 'Ansible'],
        },
        {
          number: '03 / SEC',
          type: 'security',
          name: 'Sécurité & DevSecOps',
          text: 'RBAC dynamique, signature cryptographique RSA-PSS, contrôle d’intégrité SHA-256 et scan d’images dans les pipelines.',
          tags: ['RSA-PSS', 'RBAC', 'Trivy'],
        },
      ],
      labsEyebrow: '03 / Engineering Lab',
      labsTitle: 'Expérimentations & preuves techniques.',
      exploreLab: 'Explorer le Lab',
      ctaEyebrowSuffix: '/ Collaboration',
      ctaTitle: 'Un projet à concevoir ou à déployer proprement ?',
      ctaDesc: 'Discutons de votre architecture, de vos besoins applicatifs ou de votre chaîne de livraison.',
      ctaBtn: 'Me contacter',
    },
    projects: {
      seoTitle: 'Projets',
      seoDesc: 'Études de cas : développement full-stack, sécurité et infrastructure. Problématiques, décisions techniques et réalisations documentées.',
      eyebrow: 'Catalogue / Études de cas',
      title: 'Projets & réalisations.',
      desc: 'Sélection de plateformes métier, solutions cryptographiques et outils d’infrastructure conçus et déployés.',
      searchAria: 'Filtrer par nom ou stack',
      searchPlaceholder: 'Filtrer par nom, stack (FastAPI, K3s…)',
      filterAria: 'Filtrer les projets',
      count: (n) => `${n} projet${n > 1 ? 's' : ''} affiché${n > 1 ? 's' : ''}`,
      empty: 'Aucun projet ne correspond à cette recherche.',
      loadingAria: 'Chargement des projets',
      loadError: 'Impossible de charger les projets depuis FastAPI.',
      retry: 'Réessayer',
      featured: 'À LA UNE',
      untitled: 'Projet sans titre',
      defaultDesc: 'Découvrir les objectifs, le fonctionnement et les choix techniques de ce projet.',
      previewAlt: (title) => `Aperçu du projet ${title}`,
      viewCaseStudy: 'Voir l’étude de cas',
      modalEyebrow: (cat) => `Étude de cas · ${cat}`,
      close: 'Fermer',
      challenge: 'Problématique',
      approach: 'Approche technique',
      viewGithub: 'Voir sur GitHub',
      backAll: '← Tous les projets',
      loadingOne: 'Chargement du projet…',
      notFound: 'Projet introuvable ou API indisponible.',
      backCatalog: 'Retour au catalogue',
      sourceCode: 'Code source ↗',
      liveDemo: 'Voir la démo ↗',
    },
    lab: {
      seoTitle: 'Engineering Lab',
      seoDesc: 'Laboratoire de développement, infrastructure, DevSecOps et sécurité : expérimentations et architectures documentées.',
      eyebrow: 'Engineering / Expérimentations',
      title: 'Engineering Lab.',
      desc: 'Un espace dédié à l’architecture, à l’orchestration Kubernetes et à la sécurité applicative. Cliquez sur un dossier pour inspecter son flux technique.',
      loading: 'Chargement du Engineering Lab…',
      error: 'Impossible de charger les fiches Lab.',
      empty: 'Aucune expérience publiée pour le moment.',
      tablistAria: 'Dossiers Engineering Lab',
      dossier: 'Dossier',
      archFlow: 'Flux d’architecture',
      techGoals: 'Objectifs techniques',
      back: '← Engineering Lab',
      loadingOne: 'Chargement de la fiche…',
      notFound: 'Fiche introuvable ou non publiée.',
      backLabs: 'Retour aux Labs ↗',
      statusDocumented: 'Documenté',
      statusInProgress: 'En cours',
      statusActive: 'Actif en laboratoire',
    },
    articles: {
      seoTitle: 'Articles techniques',
      seoDesc: 'Articles sur le développement logiciel, l’architecture, l’infrastructure et la sécurité applicative.',
      eyebrow: 'Notes / Engineering',
      title: 'Articles techniques.',
      desc: "Retours d'expérience, analyses d'architecture et documentation : uniquement les articles effectivement publiés.",
      loading: 'Chargement des articles…',
      error: 'Impossible de charger les articles. Vérifie la connexion FastAPI.',
      emptyTitle: "Pas encore d'article publié.",
      emptyDesc: "Les premières publications apparaîtront ici après validation dans l'administration.",
      readMore: "Lire l'article ↗",
      backAll: '← Tous les articles',
      loadingOne: "Chargement de l'article…",
      notFound: 'Article introuvable ou non publié.',
      publishedOn: (date) => `Publié le ${date}`,
      locale: 'fr-FR',
    },
    about: {
      seoTitle: 'À propos',
      seoDesc: 'Parcours, développement logiciel, DevOps et infrastructure.',
      eyebrow: 'À propos / Parcours',
      headline: 'Développeur Full-Stack & Ingénieur DevOps',
      defaultBio: 'Étudiant en Licence 3 Génie Logiciel et développeur indépendant, je relie la conception d’applications web (Python/FastAPI, React, PostgreSQL) à leur déploiement automatisé et sécurisé sur infrastructure conteneurisée (Docker, Kubernetes/K3s, Ansible, GitHub Actions).',
      extraBio: 'J’opère au quotidien un laboratoire multi-nœuds K3s sous VirtualBox/Vagrant afin de tester des pipelines DevSecOps réalistes, la haute disponibilité et le durcissement des services.',
      focusEyebrow: 'Focus Technique',
      focusTitle: 'Architecture Backend · DevSecOps · SaaS',
      focusSub: 'Basé au Mali · Ouvert aux opportunités & collaborations',
      pillar1Eyebrow: 'Méthode',
      pillar1Title: 'Concevoir avec rigueur.',
      pillar1Text: 'Comprendre le besoin métier, isoler les responsabilités (RBAC dynamique, schémas stricts), documenter les choix et tester avant de livrer.',
      pillar2Eyebrow: 'Exploitation',
      pillar2Title: 'Penser production dès le jour 1.',
      pillar2Text: 'Automatiser les builds, scanner les vulnérabilités, isoler les secrets et préparer la reprise sur incident sur Kubernetes et Docker.',
      facts: {
        location: 'Localisation',
        nationality: 'Nationalité',
        role: 'Poste',
        phone: 'Téléphone',
        email: 'E-mail',
        degree: 'Diplôme',
        certifications: 'Certifications',
        availability: 'Disponibilité',
      },
    },
    contact: {
      seoTitle: 'Contact',
      seoDesc: "Contactez-moi pour un projet de développement, de déploiement ou d'infrastructure.",
      eyebrow: 'Contact / Collaboration',
      title: 'Parlons de votre projet.',
      desc: 'Une opportunité DevOps, un projet SaaS ou une architecture à fiabiliser ? Décrivez votre besoin ci-dessous.',
      asideTitle: 'Du besoin à la mise en production.',
      asideText: 'Précisez votre objectif, votre pile technique actuelle et vos contraintes de délai pour un premier échange efficace.',
      asideList: [
        '→ Développement Web & API',
        '→ Conteneurisation & Kubernetes',
        '→ Audit & Sécurité CI/CD',
      ],
      firstName: 'Prénom',
      firstNamePlaceholder: 'Votre prénom',
      lastName: 'Nom',
      lastNamePlaceholder: 'Votre nom',
      email: 'Adresse e-mail',
      emailPlaceholder: 'vous@exemple.com',
      phone: 'Téléphone (facultatif)',
      topic: 'Sujet',
      topicPlaceholder: 'Sélectionner un sujet',
      topics: [
        { value: 'Collaboration', label: 'Collaboration' },
        { value: "Développement d'application", label: "Développement d'application" },
        { value: 'Infrastructure ou sécurité', label: 'Infrastructure ou sécurité' },
        { value: 'Opportunité professionnelle', label: 'Opportunité professionnelle' },
      ],
      message: 'Message',
      messagePlaceholder: 'Décrivez votre projet en quelques phrases…',
      sending: 'Envoi en cours…',
      send: 'Envoyer le message',
      success: 'Votre message a bien été envoyé.',
      error503: "Le service de contact n'est pas encore configuré sur ce serveur.",
      errorGeneric: "L'envoi du message a échoué. Veuillez réessayer.",
    },
    privacy: {
      seoTitle: 'Confidentialité',
      seoDesc: 'Informations relatives au traitement des données du formulaire de contact.',
      eyebrow: 'CONFIDENTIALITÉ / CONTACT',
      title: 'Confidentialité.',
      desc: 'Informations sur le formulaire de contact de ce site.',
    },
    notFound: {
      seoTitle: 'Page introuvable',
      seoDesc: 'Cette page n’existe pas sur le portfolio.',
      eyebrow: 'ERROR / 404',
      title: "Cette page n'existe pas.",
      desc: "La ressource demandée n'a pas été trouvée.",
      backHome: "Retour à l'accueil ↗",
    },
  },
  en: {
    skipToContent: 'Skip to content',
    brandAria: 'Portfolio, back to home',
    mainNavAria: 'Main navigation',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    langSwitchAria: 'Switch language',
    nav: {
      home: 'Home',
      projects: 'Projects',
      lab: 'Engineering Lab',
      articles: 'Articles',
      cv: 'Resume',
      about: 'About',
      contact: 'Contact',
      cta: "Let's work together",
    },
    footer: {
      tagline: 'Full-Stack Engineering, Kubernetes Infrastructure & Security.',
    },
    home: {
      seoTitle: 'Home',
      seoDesc: 'DevOps portfolio: software engineering, automated deployments, and reliable infrastructure. Documented case studies and Engineering Lab experiments.',
      status: 'Available · Full-Stack & DevOps',
      heroTitlePrefix: 'From code to',
      heroTitleAccent: 'production.',
      heroDesc: 'I build resilient web applications, automate container deployments, and harden security across the stack. One standard of rigor, from software architecture to operations.',
      exploreProjects: 'Explore my projects',
      labBtn: 'Engineering Lab',
      heroAlt: 'Mamadou Konaté — Development and Operations',
      projectsEyebrow: '01 / Key work',
      projectsTitle: 'Selected projects.',
      projectsAside: 'Business applications, SaaS platforms, and secure systems engineered for production.',
      viewAll: 'View all',
      expertiseEyebrow: '02 / Capabilities',
      expertiseTitle: 'Build, deploy, secure.',
      expertise: [
        {
          number: '01 / DEV',
          type: 'software',
          name: 'Full-Stack Development',
          text: 'Responsive interfaces, structured REST APIs, relational data modeling, and maintainable multi-tenant architectures.',
          tags: ['React', 'FastAPI', 'PostgreSQL'],
        },
        {
          number: '02 / OPS',
          type: 'infra',
          name: 'Infrastructure & Containers',
          text: 'Multi-service containerization, Kubernetes/K3s orchestration, Vagrant/Ansible provisioning, and CI/CD automation.',
          tags: ['Docker', 'K3s', 'Ansible'],
        },
        {
          number: '03 / SEC',
          type: 'security',
          name: 'Security & DevSecOps',
          text: 'Dynamic RBAC, RSA-PSS cryptographic signing, SHA-256 integrity checks, and container image scanning in CI/CD.',
          tags: ['RSA-PSS', 'RBAC', 'Trivy'],
        },
      ],
      labsEyebrow: '03 / Engineering Lab',
      labsTitle: 'Experiments & technical proof.',
      exploreLab: 'Explore the Lab',
      ctaEyebrowSuffix: '/ Collaboration',
      ctaTitle: 'Have a project to build or deploy cleanly?',
      ctaDesc: "Let's discuss your architecture, application needs, or delivery pipeline.",
      ctaBtn: 'Get in touch',
    },
    projects: {
      seoTitle: 'Projects',
      seoDesc: 'Case studies: full-stack development, security, and infrastructure. Challenges, technical decisions, and documented builds.',
      eyebrow: 'Catalog / Case Studies',
      title: 'Projects & builds.',
      desc: 'A selection of business platforms, cryptographic tools, and infrastructure systems designed and deployed.',
      searchAria: 'Filter by name or stack',
      searchPlaceholder: 'Filter by name, stack (FastAPI, K3s…)',
      filterAria: 'Filter projects',
      count: (n) => `${n} project${n > 1 ? 's' : ''} shown`,
      empty: 'No projects match this search.',
      loadingAria: 'Loading projects',
      loadError: 'Unable to load projects from FastAPI.',
      retry: 'Retry',
      featured: 'FEATURED',
      untitled: 'Untitled project',
      defaultDesc: 'Explore the goals, architecture, and technical decisions behind this project.',
      previewAlt: (title) => `Preview of ${title}`,
      viewCaseStudy: 'View case study',
      modalEyebrow: (cat) => `Case study · ${cat}`,
      close: 'Close',
      challenge: 'Challenge',
      approach: 'Technical approach',
      viewGithub: 'View on GitHub',
      backAll: '← All projects',
      loadingOne: 'Loading project…',
      notFound: 'Project not found or API unavailable.',
      backCatalog: 'Back to catalog',
      sourceCode: 'Source code ↗',
      liveDemo: 'Live demo ↗',
    },
    lab: {
      seoTitle: 'Engineering Lab',
      seoDesc: 'Development, infrastructure, DevSecOps, and security lab: documented experiments and architectures.',
      eyebrow: 'Engineering / Experiments',
      title: 'Engineering Lab.',
      desc: 'A dedicated space for architecture, Kubernetes orchestration, and application security. Select a dossier to inspect its technical flow.',
      loading: 'Loading Engineering Lab…',
      error: 'Unable to load Lab entries.',
      empty: 'No experiments published yet.',
      tablistAria: 'Engineering Lab dossiers',
      dossier: 'Dossier',
      archFlow: 'Architecture flow',
      techGoals: 'Technical goals',
      back: '← Engineering Lab',
      loadingOne: 'Loading entry…',
      notFound: 'Entry not found or unpublished.',
      backLabs: 'Back to Labs ↗',
      statusDocumented: 'Documented',
      statusInProgress: 'In progress',
      statusActive: 'Active in lab',
    },
    articles: {
      seoTitle: 'Technical Articles',
      seoDesc: 'Articles on software engineering, architecture, infrastructure, and application security.',
      eyebrow: 'Notes / Engineering',
      title: 'Technical articles.',
      desc: 'Lessons learned, architecture breakdowns, and technical documentation.',
      loading: 'Loading articles…',
      error: 'Unable to load articles. Check the FastAPI connection.',
      emptyTitle: 'No articles published yet.',
      emptyDesc: 'The first posts will appear here once published from the admin panel.',
      readMore: 'Read article ↗',
      backAll: '← All articles',
      loadingOne: 'Loading article…',
      notFound: 'Article not found or unpublished.',
      publishedOn: (date) => `Published on ${date}`,
      locale: 'en-US',
    },
    about: {
      seoTitle: 'About',
      seoDesc: 'Background in software engineering, DevOps, and infrastructure.',
      eyebrow: 'About / Background',
      headline: 'Full-Stack Developer & DevOps Engineer',
      defaultBio: "Computer Science (B.Sc. Software Engineering) student and independent developer bridging web application engineering (Python/FastAPI, React, PostgreSQL) with automated, secure deployment on containerized infrastructure (Docker, Kubernetes/K3s, Ansible, GitHub Actions).",
      extraBio: 'I operate a multi-node K3s lab on VirtualBox/Vagrant to practice realistic DevSecOps pipelines, high availability, and service hardening.',
      focusEyebrow: 'Technical Focus',
      focusTitle: 'Backend Architecture · DevSecOps · SaaS',
      focusSub: 'Based in Mali · Open to opportunities & collaborations',
      pillar1Eyebrow: 'Method',
      pillar1Title: 'Design with rigor.',
      pillar1Text: 'Understand business requirements, isolate responsibilities (dynamic RBAC, strict schemas), document decisions, and test before shipping.',
      pillar2Eyebrow: 'Operations',
      pillar2Title: 'Production-minded from day 1.',
      pillar2Text: 'Automate builds, scan for vulnerabilities, isolate secrets, and plan recovery across Kubernetes and Docker.',
      facts: {
        location: 'Location',
        nationality: 'Nationality',
        role: 'Role',
        phone: 'Phone',
        email: 'Email',
        degree: 'Degree',
        certifications: 'Certifications',
        availability: 'Availability',
      },
    },
    contact: {
      seoTitle: 'Contact',
      seoDesc: 'Get in touch for a software development, deployment, or infrastructure project.',
      eyebrow: 'Contact / Collaboration',
      title: "Let's talk about your project.",
      desc: 'A DevOps opportunity, a SaaS build, or infrastructure to harden? Share your needs below.',
      asideTitle: 'From idea to production.',
      asideText: 'Outline your goal, current tech stack, and timeline for a focused first conversation.',
      asideList: [
        '→ Web & API Development',
        '→ Containerization & Kubernetes',
        '→ CI/CD Audit & Security',
      ],
      firstName: 'First name',
      firstNamePlaceholder: 'Your first name',
      lastName: 'Last name',
      lastNamePlaceholder: 'Your last name',
      email: 'Email address',
      emailPlaceholder: 'you@example.com',
      phone: 'Phone (optional)',
      topic: 'Subject',
      topicPlaceholder: 'Select a subject',
      topics: [
        { value: 'Collaboration', label: 'Collaboration' },
        { value: "Développement d'application", label: 'Application development' },
        { value: 'Infrastructure ou sécurité', label: 'Infrastructure or security' },
        { value: 'Opportunité professionnelle', label: 'Career opportunity' },
      ],
      message: 'Message',
      messagePlaceholder: 'Describe your project in a few sentences…',
      sending: 'Sending…',
      send: 'Send message',
      success: 'Your message has been sent.',
      error503: 'The contact service is not yet configured on this server.',
      errorGeneric: 'Failed to send message. Please try again.',
    },
    privacy: {
      seoTitle: 'Privacy',
      seoDesc: 'Information regarding contact form data handling.',
      eyebrow: 'PRIVACY / CONTACT',
      title: 'Privacy.',
      desc: 'Information about the contact form on this site.',
    },
    notFound: {
      seoTitle: 'Page not found',
      seoDesc: 'This page does not exist on the portfolio.',
      eyebrow: 'ERROR / 404',
      title: 'This page does not exist.',
      desc: 'The requested resource could not be found.',
      backHome: 'Back to home ↗',
    },
  },
};

export function translateCategory(category, lang) {
  if (lang !== 'en') return category;
  const map = {
    Tous: 'All',
    Sécurité: 'Security',
    Développement: 'Development',
    Logiciel: 'Software',
    Infrastructure: 'Infrastructure',
  };
  return map[category] || category;
}

export function translateLabStatus(status, t) {
  if (status === 'documented') return t.lab.statusDocumented;
  if (status === 'in_progress') return t.lab.statusInProgress;
  return t.lab.statusActive;
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang);

  const setLang = (next) => {
    const normalized = next === 'en' ? 'en' : 'fr';
    setLangState(normalized);
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      setLang,
      toggleLang: () => setLang(lang === 'fr' ? 'en' : 'fr'),
      t: translations[lang] || translations.fr,
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'fr',
      setLang: () => {},
      toggleLang: () => {},
      t: translations.fr,
    };
  }
  return ctx;
}
