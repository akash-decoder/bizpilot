"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/components/UI";
import { empty, read, stores } from "@/lib/store";
import type { Data, Workspace } from "@/types";

type Snapshot = { owner: string; all: Workspace[]; w?: Workspace; data: Data };

export function useWorkspace(uid: string | undefined, onReset: () => void) {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [err, setError] = useState("");
  const generation = useRef(0);
  const select = useCallback(
    async (id?: string) => {
      if (!uid) return;
      const request = ++generation.current;
      setError("");
      try {
        const all = await stores();
        if (request !== generation.current) return;
        const requested = id || localStorage.getItem(uid);
        const w = all.find((item) => item.id === requested) ?? all[0];
        const data = w ? await read(w.id) : empty;
        if (request !== generation.current) return;
        if (w) localStorage.setItem(uid, w.id);
        setSnapshot({ owner: uid, all, w, data });
        onReset();
      } catch (error) {
        if (request === generation.current) setError(errorText(error));
      }
    },
    [uid, onReset],
  );
  useEffect(() => {
    setSnapshot(undefined);
    setError("");
    onReset();
    if (uid) void select();
    return () => {
      generation.current++;
    };
  }, [uid, select, onReset]);
  const active = snapshot?.owner === uid ? snapshot : undefined;
  return {
    all: active?.all,
    w: active?.w,
    data: active?.data ?? empty,
    err,
    select,
    setError,
  };
}
