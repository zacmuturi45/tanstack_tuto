import { useState } from "react";
import { useTrucks, useUpdateTruckStatus } from "../services/queries";
import type { TruckStatus } from "../services/api";

export default function TruckPage() {
  const [status, setStatus] = useState<TruckStatus>("Delayed");
  const { mutate } = useUpdateTruckStatus(status);

  const { data, isError, isPending } = useTrucks(status);
  const colors = { "In Transit": "green", Idle: "red", Delayed: "orange" };

  if (isPending) return <span>Loading fleet dashboard...</span>;
  if (isError) return <span>Error loading fleet data.</span>;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        padding: "20px",
      }}
    >
      {" "}
      {data?.map((truck) => (
        <div
          key={truck.id}
          style={{ display: "flex", alignItems: "center", gap: "10px" }}
        >
          <strong>Driver name:</strong>{" "}
          {truck.status === "Delayed" && (
            <button
              onClick={() => mutate({ id: truck.id, newStatus: "In Transit" })}
            >
              Dispatch Truck
            </button>
          )}{" "}
          {truck.driver}
          <strong>Truck Status:</strong>{" "}
          <span
            style={{
              backgroundColor: colors[truck.status],
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              display: "inline-block",
            }}
          ></span>
          <strong>Truck Brand:</strong> {truck.vehicle}
        </div>
      ))}
      <div>
        <h4>Filter</h4>
        {(Object.keys(colors) as TruckStatus[]).map((obj: TruckStatus) => (
          <button onClick={() => setStatus(obj)}>{obj}</button>
        ))}
      </div>
    </div>
  );
}
