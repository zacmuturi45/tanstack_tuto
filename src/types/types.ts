export interface Truck {
  id: string;
  driver: string;
  status: "In Transit" | "Idle" | "Delayed";
  vehicle: string;
}
