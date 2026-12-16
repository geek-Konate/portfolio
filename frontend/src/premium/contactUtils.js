/** FormData => schéma Pydantic ContactForm (backend/app/schemas.py). */
export function buildContactPayload(data) {
  return {
    first_name: String(data.get('first_name') || '').trim(),
    last_name: String(data.get('last_name') || '').trim(),
    email: String(data.get('email') || '').trim(),
    phone: String(data.get('phone') || '').trim() || null,
    topic: String(data.get('topic') || '').trim(),
    message: String(data.get('message') || '').trim(),
    agree_terms: data.get('agree_terms') === 'on',
  };
}
