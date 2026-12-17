"use client";
import { createContext, useContext } from "react";
import type { Data, Workspace } from "@/types";
type Session = {
  user: string;
  email: string;
  w: Workspace;
  all: Workspace[];
  data: Data;
  money: (c: number) => string;
  refresh: () => Promise<void>;
  select: (id: string) => Promise<void>;
  signout: () => Promise<void>;
  theme: (dark: boolean) => void;
  dark: boolean;
  create: () => void;
};
export const WorkspaceContext = createContext<Session | null>(null);
export function useStore() {
  const session = useContext(WorkspaceContext);
  if (!session) throw new Error("Workspace context is unavailable.");
  return session;
}
