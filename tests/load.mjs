// Limited to the loopback production build. No external traffic or writes.
import assert from "node:assert/strict";
const times = [];
await Promise.all(
  Array.from({ length: 10 }, async () => {
    for (let i = 0; i < 30; i++) {
      const start = performance.now();
      const audit = i % 3 === 0;
      const response = await fetch(
        "http://127.0.0.1:3100" +
          (audit ? "/api/audit" : i % 2 ? "/login" : "/dashboard"),
        { method: audit ? "POST" : "GET" },
      );
      assert.equal(response.status, audit ? 401 : 200);
      assert.ok((await response.text()).length);
      times.push(performance.now() - start);
    }
  }),
);
times.sort((a, b) => a - b);
console.log(
  times.length,
  "requests, p95",
  Math.round(times[Math.ceil(times.length * 0.95) - 1]),
  "ms",
);
