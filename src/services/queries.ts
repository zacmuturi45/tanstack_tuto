import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { getTrucks, updateTruckStatus, type TruckStatus } from "./api";
import type { Truck } from "../types/types";

export const useTrucks = (status: TruckStatus) => {
  return useQuery<Truck[]>({
    queryKey: ["trucks", status],
    queryFn: () => getTrucks(status),
    placeholderData: keepPreviousData,

    /* 
    What placeholderData does -- The moment a new filter button is clicked, status changes. Because the queryKey immediately shifts to a brand new bucket (e.g. from ["trucks", "Delayed"]) to ["trucks", "Idle"]. TanStack Query realizes it doesn't have the data for that new  key cached yet. 

    It instantly drops into an isPending state. Your UI hits this line
    if (isPending) return <span>Loading fleet dashboard...</span>;

    The entire list of trucks vanishes, a breif "Loading fleet dashboard..." flash occurs, and then the new trucks pop onto the screen. This layout shift looks unpolished.

    placeholderData -- We want to tell Tanstack Query: "Hey while you are fetching the new filtered data in the background, keep showing the old data on the screen so the layout doesn't break."

    We do this using 'placeholderData', a built-in property in TanStack Query and we pass it a helper function called keepPreviousData imported directly from TanStack.
    */
  });
};

/*
QUERY KEYs
** A query key is simply an array that uniquely identifies a cached piece of data. Think of it like a key in a JavaScript object - it's how Tanstack knows "this query result belongs to this specific request."

usequery({ queryKey: ["trucks"], queryFn: fetchTrucks})

TanStack stores the result of fetchTrucks under the key ["trucks"]. Next time something else asks for ["trucks"], it returns the cached result instead of re-fetching.

Why an Array and not a string?
Because real data is rarely flat. You often need to qualify which trucks, whose trucks, etc. The array lets you nest that context naturally:

["trucks"]                          // all trucks
["trucks", "TRK-01"]               // a specific truck
["trucks", "TRK-01", "history"]    // that truck's history
["trucks", { status: "Idle" }]     // trucks filtered by status

Why this matters practically
1. Refetching - when you call invalidateQueries, you target by key:

// Bust Everything under "trucks"
queryClient.invalidateQueries({ queryKey: ["trucks"] })

// Bust only TRK-01
queryClient.invalidateQueries({ queryKey: ["trucks", "TRK-01"]})

2. Reactivity -- If a query key contains a variable, the query automatically re-runs when that variable changes:

const { data } = useQuery({
queryKey: ["trucks", truckId], // changes when truckId changes
queryFn: () => fetchTruck(truckId)

})

This is the equivalent of a useEffect dependency array - the query key IS your dependency array.

Summary --> A query key is a unique identifier for a cached server request - it tells TanStack what to store, what to reuse, and what to refetch.
*/

export const useUpdateTruckStatus = (currentFilterStatus: TruckStatus) => {
  const queryClient = useQueryClient(); // Accesses the global command center from main.tsx

  /*
  Think of const queryClient = useQueryClient(); as pulling down a master remote control for your entire application's warehouse.
  **In our main.tsx file, we had const queryclient = new QueryClient({...});

  **We initialized a single, massive storage valut (new QueryClient()) and wrapped our entire app isnide it using the <QueryClientProvider>. This vault holds onto every single network response, cache bucket, and configuration option in your application.

  WHAT useQueryClient() ACTUALLY DOES UNDER THE HOOD:
  Because that vault is high up at the root level of our application, our individual custom hooks down in queries.ts can't naturally talk to it.

  When we call const queryClient = useQueryClient(); inside a custom hook, it uses React's Context API to reach all the way up the component tree, grab a direct reference to that global vault, and hand it to us.

  This enables us to use
  1. queryClient.invalidateQueries(...) to delete specificied cached data and instantly re-fetch them from the server. 
  2. queryClient.getQueryData(...) --> We can peek directly inside the cache to see exactly what data is currently sitting on the user's screen right now before a network request even fires. 
  3. queryClient.setQueryData(...) --> Manual overriding. This lets us manually rewrite the data inside the vault ourselves. Instead of waiting for Axios to get data from the server, we can forcefully inject our own custom data directly into a specific cache key. 
  */

  return useMutation({
    // Variables passed to mutate() must be wrapped in a single argument/object. useMutation requires arguments to come in a single object, so { id, newStatus } are destructured from that one argument. updateTruckStatus is our axios call hitting our API.
    mutationFn: ({ id, newStatus }: { id: string; newStatus: TruckStatus }) =>
      updateTruckStatus(id, newStatus),

    //1. Fires BEFORE the server request even starts!
    // This fires asyncrhonously before mutationFn. It's where all the optimistic magic happens.
    onMutate: async ({ id, newStatus }) => {
      // Cancel any outgoing re-fetches so they don't overwrite our optimistic update. Imagine a background refetch is already running and is about to resolve. Without this, it would overwrite our optimistic update with stale data. Cancelling it ensures our UI change isn't immediately stomped on.
      await queryClient.cancelQueries({
        queryKey: ["trucks", currentFilterStatus],
      });

      // Snapshot the current cache data so we can rollback if things break
      const previousTrucks = queryClient.getQueryData<Truck[]>([
        "trucks",
        currentFilterStatus,
      ]);

      // Optimistically update the cache immediately!
      if (previousTrucks) {
        queryClient.setQueryData<Truck[]>(
          ["trucks", currentFilterStatus],
          // Filter out the truck instantly since its status is changing
          previousTrucks.filter((truck) => truck.id !== id),
        );
      }

      // Return the snapshot context object containing the old data. Whatever is returned by onMutate becomes the context object.
      return { previousTrucks };
    },

    // 2. If the server fails (e.g., network drops), rollback to the old data
    onError: (err, variables, context) => {
      // Remember, whatever you return from onMutate becomes the context object available in onError and onSettled. This is how rollback data travels forward.
      if (context?.previousTrucks) {
        queryClient.setQueryData(
          ["trucks", currentFilterStatus],
          context.previousTrucks,
        );
      }
      console.error("Optimistic update failed, rolling back!", err);
    },

    // 3. Always re-fetch in the background after success or failure to ensure perfect synchronization. This fires whether the mutation succeeded or failed. It invalidates the entire ["trucks"] cache family, triggering a fresh refetch from the server. This is the final sync check - it ensures your UI eventually reflects true server state, regardless of what the optimistic update did.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["trucks"] });
    },
  });
};

/*
User changes truck status
        │
        ▼
   onMutate fires
   ├── Cancel in-flight queries
   ├── Snapshot old cache → { previousTrucks }
   └── Write optimistic change to cache → UI updates instantly
        │
        ▼
   mutationFn fires (server request)
        │
   ┌────┴────┐
   │         │
 Success   Failure
   │         │
   │      onError
   │      └── Restore previousTrucks → UI rolls back
   │
   └──── onSettled (always)
         └── invalidateQueries → background refetch → final sync
*/

/*
The Core Problem (The "Stale Cache" Glitch)
Most common bug developers run into with mutations.

Imagine you click a button to change Truck 'TRK-02' from "Idle" to 'In Transit'.
1. The mutation fires successfully
2. Your local db.json file updates perfectly in the background.
3. The problem: Your screen still shows a red dot next to Truck TRK-02!

Why? Because TanStack Query's filing cabinet is still holding onto the old list inside the ["trucks", "Idle"] and ["trucks", "In Transit"] cache folders. It has no idea that the database just changed behind its back

The Solution: Query Invalidation

We need to tell TanStack Query: 'The moment this mutation succeeds, completely burn down our ['trucks'] cache folders so the app is forced to fetch fresh data from the server.

We do this using useQueryClient and its .invalidateQueries() method inside the onSuccess lifecycle hook:
*/
