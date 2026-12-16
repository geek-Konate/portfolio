import { useCallback, useEffect, useState } from 'react';
import { getProjects } from '../services/api.js';
import { sortProjects } from './projectUtils.js';

export function useProjects() {
  const [request, setRequest] = useState(0);
  const [state, setState] = useState({ projects: [], loading: true, error: false });
  const retry = useCallback(() => {
    setState((previous) => ({ ...previous, loading: true, error: false }));
    setRequest((value) => value + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    getProjects()
      .then((payload) => {
        if (alive) setState({ projects: sortProjects(Array.isArray(payload) ? payload : []), loading: false, error: false });
      })
      .catch(() => {
        if (alive) setState({ projects: [], loading: false, error: true });
      });
    return () => { alive = false; };
  }, [request]);

  return { ...state, retry };
}
