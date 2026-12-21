"""Gemini AI endpoints: public grounded recruiter assistant + admin helpers.

Uses Python standard library (urllib) so zero extra dependencies are required.
Configure GEMINI_API_KEY (and optional GEMINI_MODEL) in environment variables.
"""
import json
import os
import urllib.error
import urllib.request

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import CvDocument, LabEntry, Project, SiteProfile
from app.security import require_admin_write

router = APIRouter(tags=["ai"])

DEFAULT_MODEL = "gemini-3.8-flash"
GEMINI_TIMEOUT_SEC = 25


class AssistantRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    lang: str = Field(default="fr", pattern="^(fr|en)$")


class AssistantResponse(BaseModel):
    answer: str


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=6000)
    context: str = Field(default="portfolio technical content", max_length=200)


class TranslateResponse(BaseModel):
    translated: str


class TailorCvRequest(BaseModel):
    job_description: str = Field(min_length=20, max_length=8000)
    lang: str = Field(default="fr", pattern="^(fr|en)$")


class TailorCvResponse(BaseModel):
    result: str


def _call_gemini(prompt: str, system_instruction: str) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Assistant IA non configuré (GEMINI_API_KEY manquante).",
        )

    model = os.getenv("GEMINI_MODEL", DEFAULT_MODEL).strip() or DEFAULT_MODEL
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 700,
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=GEMINI_TIMEOUT_SEC) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 429:
            raise HTTPException(
                status_code=429,
                detail="Quota IA temporairement atteint. Réessaie dans un instant.",
            ) from None
        raise HTTPException(
            status_code=502,
            detail="Service IA temporairement indisponible.",
        ) from None
    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Service IA temporairement indisponible.",
        ) from None

    candidates = body.get("candidates") or []
    if not candidates:
        raise HTTPException(status_code=502, detail="Réponse IA vide.")
    parts = (candidates[0].get("content") or {}).get("parts") or []
    text = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if not text:
        raise HTTPException(status_code=502, detail="Réponse IA vide.")
    return text


def _build_portfolio_context(db: Session) -> str:
    lines: list[str] = []

    profile = db.get(SiteProfile, 1)
    if profile:
        lines.append("=== PROFIL ===")
        if profile.display_name:
            lines.append(f"Nom: {profile.display_name}")
        if profile.headline:
            lines.append(f"Titre: {profile.headline}")
        if profile.role_label:
            lines.append(f"Poste: {profile.role_label}")
        if profile.location:
            lines.append(f"Localisation: {profile.location}")
        if profile.availability:
            lines.append(f"Disponibilité: {profile.availability}")
        if profile.degree:
            lines.append(f"Diplôme: {profile.degree}")
        if profile.certifications:
            lines.append(f"Certifications: {profile.certifications}")
        if profile.bio:
            lines.append(f"Bio: {profile.bio[:1000]}")
        if profile.github_url:
            lines.append(f"GitHub: {profile.github_url}")
        if profile.linkedin_url:
            lines.append(f"LinkedIn: {profile.linkedin_url}")

    projects = db.query(Project).filter(Project.published.is_(True)).order_by(Project.id.desc()).limit(20).all()
    if projects:
        lines.append("\n=== PROJETS PUBLIÉS ===")
        for p in projects:
            techs = ", ".join(p.technologies or []) if isinstance(p.technologies, list) else ""
            parts = [f"- {p.title}"]
            if techs:
                parts.append(f"Stack: {techs}")
            if p.description:
                parts.append(f"Description: {p.description[:350]}")
            if p.live_url:
                parts.append(f"Site live: {p.live_url}")
            if p.github_url:
                parts.append(f"GitHub: {p.github_url}")
            lines.append(" | ".join(parts))

    labs = db.query(LabEntry).filter(LabEntry.published.is_(True)).order_by(LabEntry.id.desc()).limit(15).all()
    if labs:
        lines.append("\n=== ENGINEERING LAB ===")
        for lab in labs:
            stack = ", ".join(lab.stack or []) if isinstance(lab.stack, list) else ""
            lines.append(f"- {lab.title} | Stack: {stack} | {lab.description[:250]}")

    cv = db.get(CvDocument, 1)
    if cv:
        lines.append("\n=== CV (SYNTHÈSE) ===")
        if cv.summary:
            lines.append(f"Résumé: {cv.summary[:600]}")
        for grp in (cv.skills or [])[:8]:
            if isinstance(grp, dict) and grp.get("category"):
                items = ", ".join(grp.get("items") or [])
                lines.append(f"Compétences {grp['category']}: {items}")
        for exp in (cv.experiences or [])[:6]:
            if isinstance(exp, dict) and exp.get("title"):
                lines.append(
                    f"Expérience: {exp.get('title')} — {exp.get('organization', '')} ({exp.get('period', '')})"
                )

    return "\n".join(lines)[:9000]


@router.post("/ai/assistant", response_model=AssistantResponse)
def ask_assistant(data: AssistantRequest, db: Session = Depends(get_db)):
    context = _build_portfolio_context(db)
    if data.lang == "en":
        system = (
            "You are the concise portfolio assistant for Mamadou Konaté (Full-Stack Developer & DevOps Engineer). "
            "Answer recruiters strictly using the provided portfolio context. Never invent skills, jobs, or URLs. "
            "If something is not in the context, say so honestly and suggest contacting Mamadou via /contact. "
            "Keep answers under 120 words, clear, warm, and professional. Reply in English."
        )
    else:
        system = (
            "Tu es l'assistant concis du portfolio de Mamadou Konaté (Développeur Full-Stack & Ingénieur DevOps). "
            "Réponds aux recruteurs uniquement à partir du contexte fourni. N'invente jamais de compétence, d'expérience ou d'URL. "
            "Si l'info n'est pas dans le contexte, dis-le honnêtement et invite à le contacter via /contact. "
            "Reste clair, pro et sous 120 mots. Réponds en français."
        )
    prompt = f"CONTEXTE DU PORTFOLIO :\n{context}\n\nQUESTION :\n{data.question.strip()}"
    return AssistantResponse(answer=_call_gemini(prompt, system))


@router.post(
    "/admin/ai/translate",
    response_model=TranslateResponse,
    dependencies=[Depends(require_admin_write)],
)
def translate_text(data: TranslateRequest):
    system = (
        "You are a senior software engineering translator. Translate the user's French technical text "
        "into natural, concise, recruiter-ready English. Preserve technical terms, tool names, and formatting. "
        "Output ONLY the translated text with no preamble."
    )
    prompt = f"Context: {data.context}\n\nText to translate:\n{data.text.strip()}"
    return TranslateResponse(translated=_call_gemini(prompt, system))


@router.post(
    "/admin/ai/tailor-cv",
    response_model=TailorCvResponse,
    dependencies=[Depends(require_admin_write)],
)
def tailor_cv(data: TailorCvRequest, db: Session = Depends(get_db)):
    context = _build_portfolio_context(db)
    lang_label = "English" if data.lang == "en" else "French"
    system = (
        f"You are a career coach for a Full-Stack & DevOps/DevSecOps engineer. Reply strictly in {lang_label}. "
        "Based ONLY on the candidate's real portfolio data and the provided job posting, output:\n"
        "1. A tailored 2-3 sentence professional summary.\n"
        "2. Top 3 projects/skills from the candidate's portfolio to highlight (and why).\n"
        "3. A short, natural application email (subject + body, no placeholders)."
    )
    prompt = f"CANDIDATE PORTFOLIO:\n{context}\n\nJOB POSTING:\n{data.job_description.strip()}"
    return TailorCvResponse(result=_call_gemini(prompt, system))


class TranslateCvRequest(BaseModel):
    cv_data: dict


class TranslateCvResponse(BaseModel):
    en_data: dict


def _call_gemini_json(prompt: str, system_instruction: str) -> dict:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Assistant IA non configuré (GEMINI_API_KEY manquante).",
        )

    model = os.getenv("GEMINI_MODEL", DEFAULT_MODEL).strip() or DEFAULT_MODEL
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"

    payload = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": 4096,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        if exc.code == 429:
            raise HTTPException(status_code=429, detail="Quota IA temporairement atteint. Réessaie dans un instant.") from None
        raise HTTPException(status_code=502, detail="Service IA temporairement indisponible.") from None
    except Exception:
        raise HTTPException(status_code=502, detail="Service IA temporairement indisponible.") from None

    candidates = body.get("candidates") or []
    if not candidates:
        raise HTTPException(status_code=502, detail="Réponse IA vide.")
    parts = (candidates[0].get("content") or {}).get("parts") or []
    raw = "".join(p.get("text", "") for p in parts if isinstance(p, dict)).strip()
    if raw.startswith("```"):
        raw = raw.strip("`").removeprefix("json").strip()
    try:
        parsed = json.loads(raw)
    except Exception:
        raise HTTPException(status_code=502, detail="Format JSON de traduction invalide.") from None
    if not isinstance(parsed, dict):
        raise HTTPException(status_code=502, detail="Format JSON de traduction invalide.")
    return parsed


@router.post(
    "/admin/ai/translate-cv",
    response_model=TranslateCvResponse,
    dependencies=[Depends(require_admin_write)],
)
def translate_cv(data: TranslateCvRequest):
    system = (
        "You are an expert technical recruiter translator. Translate all French prose values inside the "
        "provided CV JSON object into clear, natural, recruiter-ready English. "
        "STRICT RULES: Keep the exact same JSON keys, array lengths, 'id' values, URLs, emails, phone numbers, "
        "technology/tool names, organization/school proper names, and years/numbers unchanged. "
        "Translate job titles, degrees, location qualifiers if needed, summaries, descriptions, highlights, "
        "skill category names, certification labels, language names/levels, and section titles. "
        "Return ONLY the valid JSON object."
    )
    prompt = json.dumps(data.cv_data, ensure_ascii=False)
    return TranslateCvResponse(en_data=_call_gemini_json(prompt, system))
