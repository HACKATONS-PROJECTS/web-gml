"use client";
import { useParams } from "next/navigation";
import { SiteDetail } from "./SiteDetail";

export function SiteDetailRoute() {
  const { id } = useParams<{ id: string }>();
  return <SiteDetail key={id} id={id} />;
}
