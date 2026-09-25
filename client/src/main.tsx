import { trpc } from "@/lib/trpc";
import { COOKIE_NAME, UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { startLogin } from "./const";
import "./index.css";

// Apply the stored theme before React paints the first loading frame. This keeps
// the light/dark wordmark paired with the correct loading surface immediately.
try {
  const storedTheme = localStorage.getItem("theme");
  if (storedTheme === "dark") document.documentElement.classList.add("dark");
  else document.documentElement.classList.remove("dark");
} catch {
  document.documentElement.classList.remove("dark");
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker
      // updateViaCache: "none" makes the browser revalidate sw.js itself
      // rather than serving it from the HTTP cache. Without it a worker can
      // outlive several deploys, which is exactly what happened: the previous
      // version also cached its own script, so a student who had it installed
      // saw no update and had no way to ask for one.
      .register("/sw.js", { updateViaCache: "none" })
      .then((registration) => {
        // Check on every load. The browser does this on its own at most once a
        // day, which is far too slow for a site that deploys on every push.
        void registration.update();

        // A worker that installs while a tab is open sits in "waiting" until
        // every tab closes. Telling it to take over and reloading once is what
        // turns "it still shows the old version" into a fixed page rather than
        // a support conversation.
        const promote = (worker: ServiceWorker | null) => {
          if (!worker) return;
          worker.addEventListener("statechange", () => {
            if (worker.state !== "installed" || !navigator.serviceWorker.controller) return;
            worker.postMessage("SKIP_WAITING");
          });
        };
        promote(registration.installing);
        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage("SKIP_WAITING");
        }
        registration.addEventListener("updatefound", () => promote(registration.installing));
      })
      .catch((error) => {
        console.warn("[Offline] Service Worker registration failed", error);
      });

    // Reload once, and only once, when a new worker actually takes control.
    // The guard matters: without it a worker that claims clients on every
    // activation puts the page in a reload loop.
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });
  });
}

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  // Several protected queries can fail together during initial render, and each
  // one lands here. Navigating once is enough.
  if (window.location.pathname === "/login") return;

  startLogin();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers() {
        // The session travels in an httpOnly cookie; nothing to add here.
        return {};
      },
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
