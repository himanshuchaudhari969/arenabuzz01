"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/lib/adminSession";

// The tournaments of one game, for tournament pickers. null while loading.
export default function useGameTournaments(game) {
  const { token, request } = useAdminApi();
  const [loaded, setLoaded] = useState(null); // { game, tournaments }

  useEffect(() => {
    if (!token || !game) return;
    let cancelled = false;
    request(`/tournaments?game=${game}`).then(
      ({ tournaments }) => !cancelled && setLoaded({ game, tournaments }),
      () => !cancelled && setLoaded({ game, tournaments: [] }),
    );
    return () => {
      cancelled = true;
    };
  }, [game, token, request]);

  return loaded?.game === game ? loaded.tournaments : null;
}
