import React from "react";

export function Notice({
  type,
  children,
}: {
  type: "info" | "warn" | "lock";
  children: React.ReactNode;
}) {
  return <div className={`notice ${type}`}>{children}</div>;
}
