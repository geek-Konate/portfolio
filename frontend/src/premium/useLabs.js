import { useCallback, useEffect, useState } from 'react';
import { getLabs } from '../services/api.js';
import { labs as fallbackLabs } from './labs.js';

export function useLabs() {
  const [request, setRequest] = useState(0);
  const [state, setState] = useState({ labs: fallbackLabs, loading: true, error: false });
  const retry = useCallback(() => setRequest((value) => value + 1), []);
  useEffect(() => {
    let active = true;
    getLabs().then((result) => {
      if (!active) return;
      const items = Array.isArray(result) && result.length > 0 ? result : fallbackLabs;
      setState({ labs: items, loading: false, error: false });
    }).catch(() => {
      if (active) setState({ labs: fallbackLabs, loading: false, error: false });
    });
    return () => { active = false; };
  }, [request]);
  return { ...state, retry };
}
