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
    brandAria: "Mamadou Konaté, retour à l'accueil",
    mainNavAria: 'Navigation principale',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    langSwitchAria: 'Changer de langue',
    nav: {
      home: 'Accueil',
      projects: 'Projets',
      lab: 'Lab',
      articles: 'Articles',
      cv: 'CV',
      about: 'À propos',
      contact: 'Contact',
      cta: 'Me contacter',
    },
    footer: {
      tagline: 'Mamadou Konaté · Développeur web & DevOps, Bamako.',
    },
    home: {
      seoTitle: 'Accueil',
      seoDesc: "Mamadou Konaté : développement d'applications web (Python/FastAPI, React), Docker, Kubernetes/K3s et déploiement continu.",
      status: 'Bamako, Mali · Ouvert aux stages PFE & missions',
      heroTitlePrefix: 'Je code des applis web et je les fais tourner',
      heroTitleAccent: 'en production.',
      heroDesc: "Je travaille surtout avec Python/FastAPI, React et PostgreSQL — puis j'automatise le déploiement avec Docker, K3s et GitHub Actions. J'aime les systèmes simples, lisibles et faciles à maintenir.",
      exploreProjects: 'Voir mes projets',
      labBtn: 'Mon Lab K3s',
      heroAlt: 'Mamadou Konaté — Développeur Full-Stack et DevOps',
      projectsEyebrow: 'Projets récents',
      projectsTitle: 'Ce que j’ai construit.',
      projectsAside: 'Des applications vraiment utilisées (ERP, formulaires SaaS, signature de documents) et leurs choix techniques.',
      viewAll: 'Tout voir',
      expertiseEyebrow: 'Compétences',
      expertiseTitle: 'Ce que je fais concrètement.',
      expertise: [
        {
          number: '01',
          type: 'software',
          name: 'Applications Web & APIs',
          text: 'Frontends React ou Angular, backends FastAPI / Spring Boot, modélisation PostgreSQL et gestion multi-tenant.',
          tags: ['React', 'FastAPI', 'PostgreSQL'],
        },
        {
          number: '02',
          type: 'infra',
          name: 'Déploiement & Conteneurs',
          text: 'Docker Compose en prod, clusters Kubernetes/K3s provisionnés avec Vagrant et Ansible, pipelines CI/CD GitHub Actions.',
          tags: ['Docker', 'K3s', 'Ansible'],
        },
        {
          number: '03',
          type: 'security',
          name: 'Sécurité applicative',
          text: 'Contrôle d’accès RBAC, signature cryptographique RSA-PSS, vérification SHA-256 et scan d’images Trivy avant déploiement.',
          tags: ['RSA-PSS', 'RBAC', 'Trivy'],
        },
      ],
      labsEyebrow: 'Engineering Lab',
      labsTitle: 'Tests & setups en laboratoire.',
      exploreLab: 'Voir tous les dossiers',
      ctaEyebrowSuffix: '· Contact',
      ctaTitle: 'Un stage PFE, une mission ou un projet à lancer ?',
      ctaDesc: "Écris-moi directement — je réponds vite et sans blabla.",
      ctaBtn: 'Envoyer un message',
    },
    projects: {
      seoTitle: 'Projets',
      seoDesc: 'Applications web, plateformes SaaS, outils de sécurité et infrastructure conçus et déployés par Mamadou Konaté.',
      eyebrow: 'Projets',
      title: 'Mes réalisations.',
      desc: "Les projets sur lesquels j'ai travaillé de bout en bout : backend, interface, base de données et mise en ligne.",
      searchAria: 'Filtrer par nom ou stack',
      searchPlaceholder: 'Rechercher (FastAPI, Docker, K3s…)',
      filterAria: 'Filtrer les projets',
      count: (n) => `${n} projet${n > 1 ? 's' : ''}`,
      empty: 'Aucun projet trouvé pour cette recherche.',
      loadingAria: 'Chargement des projets',
      loadError: 'Impossible de charger les projets pour le moment.',
      retry: 'Réessayer',
      featured: 'Sélection',
      untitled: 'Projet sans titre',
      defaultDesc: 'Détails techniques et choix d’architecture de ce projet.',
      previewAlt: (title) => `Capture de ${title}`,
      viewCaseStudy: 'Voir les détails',
      modalEyebrow: (cat) => `Projet · ${cat}`,
      close: 'Fermer',
      challenge: 'Le besoin',
      approach: 'Comment c’est construit',
      viewGithub: 'Code sur GitHub',
      backAll: '← Retour aux projets',
      loadingOne: 'Chargement…',
      notFound: 'Projet introuvable.',
      backCatalog: 'Retour aux projets',
      sourceCode: 'Code source ↗',
      liveDemo: 'Voir le site ↗',
    },
    lab: {
      seoTitle: 'Lab',
      seoDesc: 'Expérimentations Docker, Kubernetes/K3s, Ansible et sécurité applicative.',
      eyebrow: 'Lab',
      title: 'Ce que je teste dans mon lab.',
      desc: 'Mes montages VirtualBox/Vagrant, clusters K3s multi-nœuds et tests de sécurité documentés étape par étape.',
      loading: 'Chargement du lab…',
      error: 'Impossible de charger les fiches.',
      empty: 'Aucune fiche publiée pour le moment.',
      tablistAria: 'Dossiers du lab',
      dossier: 'Dossier',
      archFlow: 'Étapes du montage',
      techGoals: 'Ce que je voulais valider',
      back: '← Retour au lab',
      loadingOne: 'Chargement…',
      notFound: 'Fiche introuvable.',
      backLabs: 'Retour au lab ↗',
      statusDocumented: 'Documenté',
      statusInProgress: 'En cours',
      statusActive: 'Actif',
    },
    articles: {
      seoTitle: 'Articles',
      seoDesc: 'Notes techniques sur le développement, Docker, Kubernetes et la sécurité.',
      eyebrow: 'Notes',
      title: 'Articles techniques.',
      desc: 'Ce que j’apprends en déployant mes projets et en cassant des trucs dans mon lab.',
      loading: 'Chargement des articles…',
      error: 'Impossible de charger les articles.',
      emptyTitle: 'Pas encore d’article publié.',
      emptyDesc: 'Les premiers billets arriveront bientôt.',
      readMore: 'Lire ↗',
      backAll: '← Tous les articles',
      loadingOne: 'Chargement…',
      notFound: 'Article introuvable.',
      publishedOn: (date) => `Publié le ${date}`,
      locale: 'fr-FR',
    },
    about: {
      seoTitle: 'À propos',
      seoDesc: 'Parcours, outils et coordonnées de Mamadou Konaté.',
      eyebrow: 'À propos',
      headline: 'Développeur Full-Stack & DevOps',
      defaultBio: 'Étudiant en Licence 3 Génie Logiciel à Bamako. Je développe des applications web avec Python/FastAPI, React et PostgreSQL, et je gère leur déploiement moi-même sur VPS, Docker et Kubernetes (K3s).',
      extraBio: "À côté des cours, je maintiens un lab K3s multi-nœuds sous VirtualBox/Vagrant pour m'entraîner en conditions réelles sur Ansible, les pipelines CI/CD et le durcissement sécurité.",
      focusEyebrow: 'En ce moment',
      focusTitle: 'Backend · Docker / K3s · Cybersécurité',
      focusSub: 'Bamako, Mali · Disponible pour un stage PFE',
      pillar1Eyebrow: 'Façon de bosser',
      pillar1Title: 'Simple, clair, testable.',
      pillar1Text: 'Je préfère un code lisible et une base de données bien structurée plutôt qu’une usine à gaz impossible à reprendre six mois plus tard.',
      pillar2Eyebrow: 'En prod',
      pillar2Title: 'Automatisé dès que possible.',
      pillar2Text: 'Builds Docker propres, variables séparées, déploiement par git push, HTTPS et vérifications de base avant de mettre en ligne.',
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
      seoDesc: 'Contacter Mamadou Konaté pour un stage, une mission ou un projet web.',
      eyebrow: 'Contact',
      title: 'Écris-moi.',
      desc: "Un stage PFE, une appli à développer ou un déploiement à mettre au propre ? Laisse-moi un message ici.",
      asideTitle: 'Réponse rapide et directe.',
      asideText: "Indique juste le contexte, la stack si elle existe déjà et tes délais — pas besoin d'un cahier des charges de 10 pages.",
      asideList: [
        '→ Applis web & APIs (React, FastAPI, Spring Boot)',
        '→ Déploiement Docker / VPS / K3s',
        '→ Stages PFE & collaborations',
      ],
      firstName: 'Prénom',
      firstNamePlaceholder: 'Ton prénom',
      lastName: 'Nom',
      lastNamePlaceholder: 'Ton nom',
      email: 'E-mail',
      emailPlaceholder: 'toi@exemple.com',
      phone: 'Téléphone (facultatif)',
      topic: 'Sujet',
      topicPlaceholder: 'Choisir un sujet',
      topics: [
        { value: 'Collaboration', label: 'Collaboration' },
        { value: "Développement d'application", label: "Développement d'application" },
        { value: 'Infrastructure ou sécurité', label: 'Infrastructure ou sécurité' },
        { value: 'Opportunité professionnelle', label: 'Opportunité professionnelle' },
      ],
      message: 'Message',
      messagePlaceholder: 'De quoi veux-tu qu’on parle ?',
      sending: 'Envoi…',
      send: 'Envoyer',
      success: 'Message envoyé, merci.',
      error503: "Le formulaire n'est pas encore configuré sur ce serveur.",
      errorGeneric: "L'envoi a échoué. Réessaie dans un instant.",
    },
    privacy: {
      seoTitle: 'Confidentialité',
      seoDesc: 'Informations sur le formulaire de contact.',
      eyebrow: 'Confidentialité',
      title: 'Confidentialité.',
      desc: 'Les messages envoyés via le formulaire servent uniquement à te répondre.',
    },
    notFound: {
      seoTitle: 'Page introuvable',
      seoDesc: 'Page inexistante.',
      eyebrow: '404',
      title: "Cette page n'existe pas.",
      desc: "Le lien est cassé ou la page a été déplacée.",
      backHome: "Retour à l'accueil ↗",
    },
  },
  en: {
    skipToContent: 'Skip to content',
    brandAria: 'Mamadou Konaté, back to home',
    mainNavAria: 'Main navigation',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    langSwitchAria: 'Switch language',
    nav: {
      home: 'Home',
      projects: 'Projects',
      lab: 'Lab',
      articles: 'Articles',
      cv: 'Resume',
      about: 'About',
      contact: 'Contact',
      cta: 'Get in touch',
    },
    footer: {
      tagline: 'Mamadou Konaté · Web & DevOps developer, Bamako.',
    },
    home: {
      seoTitle: 'Home',
      seoDesc: 'Mamadou Konaté: web development (Python/FastAPI, React), Docker, Kubernetes/K3s, and automated deployments.',
      status: 'Bamako, Mali · Open to internships & freelance',
      heroTitlePrefix: 'I build web apps and keep them running',
      heroTitleAccent: 'in production.',
      heroDesc: "I mostly work with Python/FastAPI, React, and PostgreSQL — then ship everything with Docker, K3s, and GitHub Actions. I prefer simple, readable systems over hype.",
      exploreProjects: 'See my work',
      labBtn: 'My K3s Lab',
      heroAlt: 'Mamadou Konaté — Full-Stack and DevOps Developer',
      projectsEyebrow: 'Recent work',
      projectsTitle: 'Things I built.',
      projectsAside: 'Real software (ERP, multi-tenant forms, document signing) with the technical trade-offs behind each one.',
      viewAll: 'View all',
      expertiseEyebrow: 'Skills',
      expertiseTitle: 'What I actually do.',
      expertise: [
        {
          number: '01',
          type: 'software',
          name: 'Web Apps & APIs',
          text: 'React and Angular frontends, FastAPI / Spring Boot backends, PostgreSQL modeling, and multi-tenant architecture.',
          tags: ['React', 'FastAPI', 'PostgreSQL'],
        },
        {
          number: '02',
          type: 'infra',
          name: 'Deployment & Containers',
          text: 'Docker Compose in production, Kubernetes/K3s clusters provisioned with Vagrant and Ansible, GitHub Actions CI/CD.',
          tags: ['Docker', 'K3s', 'Ansible'],
        },
        {
          number: '03',
          type: 'security',
          name: 'Application Security',
          text: 'RBAC permissions, RSA-PSS document signing, SHA-256 verification, and Trivy container scans before shipping.',
          tags: ['RSA-PSS', 'RBAC', 'Trivy'],
        },
      ],
      labsEyebrow: 'Engineering Lab',
      labsTitle: 'Lab setups & experiments.',
      exploreLab: 'See all dossiers',
      ctaEyebrowSuffix: '· Contact',
      ctaTitle: 'Looking for an intern or a hand on a web project?',
      ctaDesc: 'Drop me a short message — I reply quickly and keep it straightforward.',
      ctaBtn: 'Send a message',
    },
    projects: {
      seoTitle: 'Projects',
      seoDesc: 'Web apps, SaaS platforms, security tools, and infrastructure built by Mamadou Konaté.',
      eyebrow: 'Projects',
      title: 'Selected builds.',
      desc: 'Projects I built end to end: backend API, interface, database schema, and live deployment.',
      searchAria: 'Filter by name or stack',
      searchPlaceholder: 'Search (FastAPI, Docker, K3s…)',
      filterAria: 'Filter projects',
      count: (n) => `${n} project${n > 1 ? 's' : ''}`,
      empty: 'No projects match that search.',
      loadingAria: 'Loading projects',
      loadError: 'Unable to load projects right now.',
      retry: 'Retry',
      featured: 'Featured',
      untitled: 'Untitled project',
      defaultDesc: 'Technical notes and architecture details for this project.',
      previewAlt: (title) => `Screenshot of ${title}`,
      viewCaseStudy: 'Read details',
      modalEyebrow: (cat) => `Project · ${cat}`,
      close: 'Close',
      challenge: 'Problem',
      approach: 'How it works',
      viewGithub: 'Code on GitHub',
      backAll: '← Back to projects',
      loadingOne: 'Loading…',
      notFound: 'Project not found.',
      backCatalog: 'Back to projects',
      sourceCode: 'Source code ↗',
      liveDemo: 'Live site ↗',
    },
    lab: {
      seoTitle: 'Lab',
      seoDesc: 'Docker, Kubernetes/K3s, Ansible, and security experiments.',
      eyebrow: 'Lab',
      title: 'What I test in my lab.',
      desc: 'Multi-node K3s setups on VirtualBox/Vagrant, automation scripts, and security checks documented step by step.',
      loading: 'Loading lab…',
      error: 'Unable to load lab entries.',
      empty: 'Nothing published yet.',
      tablistAria: 'Lab dossiers',
      dossier: 'Dossier',
      archFlow: 'Setup steps',
      techGoals: 'What I wanted to verify',
      back: '← Back to lab',
      loadingOne: 'Loading…',
      notFound: 'Entry not found.',
      backLabs: 'Back to lab ↗',
      statusDocumented: 'Documented',
      statusInProgress: 'In progress',
      statusActive: 'Active',
    },
    articles: {
      seoTitle: 'Articles',
      seoDesc: 'Technical notes on web development, Docker, Kubernetes, and security.',
      eyebrow: 'Notes',
      title: 'Technical articles.',
      desc: 'Things I learned while deploying my projects and breaking setups in my lab.',
      loading: 'Loading articles…',
      error: 'Unable to load articles.',
      emptyTitle: 'No articles yet.',
      emptyDesc: 'First posts coming soon.',
      readMore: 'Read ↗',
      backAll: '← All articles',
      loadingOne: 'Loading…',
      notFound: 'Article not found.',
      publishedOn: (date) => `Published on ${date}`,
      locale: 'en-US',
    },
    about: {
      seoTitle: 'About',
      seoDesc: 'Background, tools, and contact details for Mamadou Konaté.',
      eyebrow: 'About',
      headline: 'Full-Stack & DevOps Developer',
      defaultBio: "Software engineering undergrad based in Bamako. I build web apps with Python/FastAPI, React, and PostgreSQL, and handle deployment myself on VPS, Docker, and Kubernetes (K3s).",
      extraBio: 'Outside coursework, I run a multi-node K3s lab on VirtualBox/Vagrant to practice Ansible, CI/CD pipelines, and basic security hardening.',
      focusEyebrow: 'Right now',
      focusTitle: 'Backend · Docker / K3s · Security',
      focusSub: 'Bamako, Mali · Open to internships',
      pillar1Eyebrow: 'How I work',
      pillar1Title: 'Simple, clear, maintainable.',
      pillar1Text: 'I prefer readable code and clean database schemas over over-engineered setups nobody wants to touch six months later.',
      pillar2Eyebrow: 'In production',
      pillar2Title: 'Automated where it matters.',
      pillar2Text: 'Clean Docker builds, isolated secrets, git-push deploys, HTTPS, and sensible checks before shipping.',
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
      seoDesc: 'Contact Mamadou Konaté for an internship, freelance work, or a web project.',
      eyebrow: 'Contact',
      title: 'Say hi.',
      desc: 'Have an internship opening, an app to build, or a deployment to clean up? Send a quick message below.',
      asideTitle: 'Quick, direct replies.',
      asideText: 'Share the context, existing stack if any, and your timeline — no need for a 10-page spec.',
      asideList: [
        '→ Web apps & APIs (React, FastAPI, Spring Boot)',
        '→ Docker / VPS / K3s deployment',
        '→ Internships & collaborations',
      ],
      firstName: 'First name',
      firstNamePlaceholder: 'Your first name',
      lastName: 'Last name',
      lastNamePlaceholder: 'Your last name',
      email: 'Email',
      emailPlaceholder: 'you@example.com',
      phone: 'Phone (optional)',
      topic: 'Subject',
      topicPlaceholder: 'Pick a subject',
      topics: [
        { value: 'Collaboration', label: 'Collaboration' },
        { value: "Développement d'application", label: 'Application development' },
        { value: 'Infrastructure ou sécurité', label: 'Infrastructure or security' },
        { value: 'Opportunité professionnelle', label: 'Career opportunity' },
      ],
      message: 'Message',
      messagePlaceholder: 'What would you like to talk about?',
      sending: 'Sending…',
      send: 'Send',
      success: 'Message sent, thanks.',
      error503: 'The contact form is not configured on this server yet.',
      errorGeneric: 'Could not send message. Please try again.',
    },
    privacy: {
      seoTitle: 'Privacy',
      seoDesc: 'Contact form data note.',
      eyebrow: 'Privacy',
      title: 'Privacy.',
      desc: 'Messages sent through the contact form are only used to reply to you.',
    },
    notFound: {
      seoTitle: 'Page not found',
      seoDesc: 'Missing page.',
      eyebrow: '404',
      title: 'This page does not exist.',
      desc: 'The link is broken or the page moved.',
      backHome: 'Back home ↗',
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
