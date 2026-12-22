"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";
import { teamsForGame } from "@/lib/gameTeams";

// The teams of one game that can take players, for team pickers. Archived teams are left out.
// null while loading.
export default function useGameTeams(game) {
  const { token, request } = useAdminApi();
  const [loaded, setLoaded] = useState(null); // { game, teams }

  useEffect(() => {
    if (!token || !game) return;
    let cancelled = false;
    request(`/teams?game=${game}`).then(
      ({ teams }) => !cancelled && setLoaded({ game, teams: teams.filter((t) => !t.archived) }),
      () => !cancelled && setLoaded({ game, teams: [] }),
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  return teamsForGame(loaded, game);
}
