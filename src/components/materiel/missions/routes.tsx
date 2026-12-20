"use client";
import { useParams } from "next/navigation";
import { MissionDetail } from "./MissionDetail";

export function MissionDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return <MissionDetail key={id} id={id} />;
}
