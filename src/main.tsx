import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

/* QueryClient is the heart of Tanstack Query. It acts as a global cache and state manager for all your network requests.
** retry: 5 --> If any API request fails, Tanstack  Query will automatically  try to fetch it up to 5 more times before it finally throws an error an sets  isError to true. 

** retryDelay: 1000: It will wait exactly 1 second (1000ms) between each retry attempt.
*/

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 5, retryDelay: 1000 } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </StrictMode>,
);
