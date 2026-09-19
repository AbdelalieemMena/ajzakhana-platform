import { trpc } from "@/lib/trpc";
import { DEFAULT_SUPPORT_CONTACT, type SupportContact } from "@shared/support";

// One read of the operator-configured contact route, shared by every surface
// that offers it. It resolves to the built-in number until the query answers,
// and stays there if it never does, so the contact route never renders empty.
export function useSupportContact(): SupportContact {
  const query = trpc.business.supportContact.useQuery(undefined, {
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  return query.data ?? DEFAULT_SUPPORT_CONTACT;
}
