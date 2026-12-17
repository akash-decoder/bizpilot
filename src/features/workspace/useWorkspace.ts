"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/components/UI";
import { empty, read, stores } from "@/lib/store";
import type { Data, Workspace } from "@/types";
export function useWorkspace(uid: string | undefined, onReset: () => void) {
  const [loadedFor, setLoadedFor] = useState<string>();
  const [all, A] = useState<Workspace[]>();
  const [w, W] = useState<Workspace>();
  const [data, S] = useState<Data>(empty);
  const [err, E] = useState("");
  const generation = useRef(0);
  const select = useCallback(
    async (id?: string) => {
      if (!uid) return;
      const n = ++generation.current;
      E("");
      try {
        const list = await stores(),
          chosen =
            list.find((x) => x.id === (id || localStorage.getItem(uid))) ||
            list[0];
        const d = chosen ? await read(chosen.id) : empty;
        if (generation.current !== n) return;
        if (chosen) localStorage.setItem(uid, chosen.id);
        setLoadedFor(uid);
        A(list);
        W(chosen);
        S(d);
        onReset();
      } catch (e) {
        if (generation.current === n) E(errorText(e));
      }
    },
    [uid, onReset],
  );
  useEffect(() => {
    A(undefined);
    W(undefined);
    S(empty);
    onReset();
    E("");
    if (uid) void select();
    return () => {
      generation.current++;
    };
  }, [uid, select, onReset]);
  const belongsToCurrentUser = !!uid && loadedFor === uid;
  return {
    all: belongsToCurrentUser ? all : undefined,
    w: belongsToCurrentUser ? w : undefined,
    data: belongsToCurrentUser ? data : empty,
    err,
    select,
    setError: E,
  };
}
