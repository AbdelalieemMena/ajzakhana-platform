import { useEffect, useState } from "react";
import { cairoDateKey } from "@shared/roomCohort";

// Today's YYYY-MM-DD in the given timezone, kept current.
//
// Pages used to compute this once in a useMemo keyed on the timezone, so an
// installed PWA left open past midnight kept writing tasks, worship and focus
// sessions to yesterday. This re-checks every minute and whenever the tab
// becomes visible again, and only re-renders when the day actually changes.
export function useCurrentDateKey(timezone: string) {
  const [dateKey, setDateKey] = useState(() => cairoDateKey(new Date(), timezone));

  useEffect(() => {
    const sync = () => setDateKey(cairoDateKey(new Date(), timezone));
    sync();
    const timer = window.setInterval(sync, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [timezone]);

  return dateKey;
}
