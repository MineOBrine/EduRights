import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const ModulesContext = createContext(null);

// API shape -> the field names the pages already use.
// The original API fields (_id, topicKey, slug, icon...) are kept too.
const adapt = (t) => ({
  ...t,
  id: t.topicKey,
  emoji: t.icon,
  intro: t.description,
  stories: (t.stories || [])
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((s) => ({ ...s, id: s.slug, emoji: s.icon, art: s.imageUrl })),
});

export function ModulesProvider({ children }) {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/modules");
      const list = Array.isArray(data) ? data : data.topics ?? data.modules ?? [];
      setModules(list.map(adapt).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch {
      setError("Can't load the scenarios. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <ModulesContext.Provider value={{ modules, loading, error, reload: load }}>
      {children}
    </ModulesContext.Provider>
  );
}

export const useModules = () => useContext(ModulesContext);