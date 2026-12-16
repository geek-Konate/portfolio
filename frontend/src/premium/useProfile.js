import { useEffect, useState } from 'react';
import { getProfile } from '../services/api.js';

export function useProfile() {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    let alive = true;
    getProfile().then((data) => { if (alive) setProfile(data); })
      .catch(() => { /* Portfolio sections remain usable if profile API is unavailable. */ });
    return () => { alive = false; };
  }, []);
  return profile;
}
