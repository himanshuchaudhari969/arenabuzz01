"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";

// The teams of one game, for team pickers. null while loading.
export default function useGameTeams(game) {
  const { token, request } = useAdminApi();
  const [loaded, setLoaded] = useState(null); // { game, teams }

  useEffect(() => {
    if (!token || !game) return;
    let cancelled = false;
    request(`/teams?game=${game}`).then(
      ({ teams }) => !cancelled && setLoaded({ game, teams }),
      () => !cancelled && setLoaded({ game, teams: [] }),
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  return loaded?.game === game ? loaded.teams : null;
}
