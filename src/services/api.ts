import axios from "axios";
import type { Truck } from "../types/types";

const BASE_URL = "http://localhost:8080";
const api = axios.create({ baseURL: BASE_URL });

export type TruckStatus = "In Transit" | "Delayed" | "Idle";

export const getTrucks = async (status?: TruckStatus): Promise<Truck[]> => {
  // If a status is provided, attach it as a query parameter string
  const url = status ? `/trucks?status=${status}` : "/trucks";
  const response = await api.get<Truck[]>(url);
  return response.data;
};

export const updateTruckStatus = async (
  id: string,
  newStatus: TruckStatus,
): Promise<Truck> => {
  const response = await api.patch<Truck>(`/trucks/${id}`, {
    status: newStatus,
  });
  return response.data;
};
