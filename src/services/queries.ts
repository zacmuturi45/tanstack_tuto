import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { getTrucks, type TruckStatus } from "./api";
import type { Truck } from "../types/types";

export const useTrucks = (status: TruckStatus) => {
  return useQuery<Truck[]>({
    queryKey: ["trucks", status],
    queryFn: () => getTrucks(status),
    placeholderData: keepPreviousData,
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

export const useUpdateTruckStatus = () => {
  return useMutation({});
};
