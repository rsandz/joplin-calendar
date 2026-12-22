import MsgType from "@constants/messageTypes";
import { useQuery } from "@tanstack/react-query";

const DEFAULT_DATE_FORMAT = "MMM D, YYYY";

/**
 * Provides the user's Joplin date format (e.g. "DD/MM/YYYY") for displaying
 * dates. Falls back to DEFAULT_DATE_FORMAT while loading or if unavailable.
 *
 * Joplin does not notify plugins when its global settings change, so a new
 * format is picked up the next time the query refetches (e.g. on focus).
 */
function useDateFormat(): string {
  const { data } = useQuery<unknown>({
    queryKey: ["dateFormat"],
    queryFn: async () =>
      (await webviewApi.postMessage({ type: MsgType.GetDateFormat })) ?? null,
  });

  return typeof data === "string" && data.length > 0
    ? data
    : DEFAULT_DATE_FORMAT;
}

export default useDateFormat;
