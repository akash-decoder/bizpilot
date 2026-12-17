"use client";
import StoreForm from "@/features/workspace/StoreForm";
import { useStore } from "@/features/workspace/context";
import { Button } from "@/components/UI";
import { useState } from "react";
export default function Settings() {
  const { user, w, all, email, theme, dark, select, create, signout } =
      useStore(),
    [saved, setSaved] = useState(false);
  return (
    <div className="grid md:grid-cols-2 gap-5 items-start">
      <section onChange={() => setSaved(false)} className="panel skeuo-card">
        <h2>{w.name}</h2>
        <small>
          {email} · {w.owner_id === user ? "Owner" : "Member"}
        </small>
        {w.owner_id === user && (
          <StoreForm
            w={w}
            finish={async (id) => {
              await select(id);
              setSaved(true);
            }}
          />
        )}
        {saved && <p role="status">Settings saved</p>}
      </section>
      <section className="panel skeuo-card">
        <h2>Appearance</h2>
        <div className="flex gap-2">
          <Button
            primary={!dark}
            icon="light_mode"
            onClick={() => theme(false)}
          >
            Light
          </Button>
          <Button primary={dark} icon="dark_mode" onClick={() => theme(true)}>
            Dark
          </Button>
        </div>
        <h2>Switch store</h2>
        <select
          aria-label="Switch store"
          value={w.id}
          onChange={(e) => select(e.target.value)}
        >
          {all.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <Button onClick={create} icon="add">
          Create workspace
        </Button>
        <Button onClick={signout} icon="logout">
          Sign out
        </Button>
      </section>
    </div>
  );
}
