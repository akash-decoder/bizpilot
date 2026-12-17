import ts from "typescript";
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { isBuiltin } from "node:module";
import { readFileSync } from "node:fs";

test("source imports resolve, use declared dependencies and have no cycles", () => {
  const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile).config;
  const { options } = ts.parseJsonConfigFileContent(
    config,
    ts.sys,
    process.cwd(),
  );
  const { dependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  const visited = new Set();
  const active = new Set();
  const visit = (file) => {
    assert.ok(
      !active.has(file),
      "Circular import: " + [...active, file].join(" -> "),
    );
    if (visited.has(file)) return;
    active.add(file);
    const imports = ts.preProcessFile(ts.sys.readFile(file)).importedFiles;
    for (const { fileName: name } of imports) {
      if (isBuiltin(name)) continue;
      if (!name.startsWith(".") && !name.startsWith("@/")) {
        const pkg = name
          .split("/")
          .slice(0, name.startsWith("@") ? 2 : 1)
          .join("/");
        assert.ok(
          Object.hasOwn(dependencies, pkg),
          "Undeclared dependency: " + pkg,
        );
        continue;
      }
      if (name.endsWith(".css")) {
        assert.ok(ts.sys.fileExists(path.resolve(path.dirname(file), name)));
        continue;
      }
      const target = ts.resolveModuleName(
        name,
        file,
        options,
        ts.sys,
      ).resolvedModule;
      assert.ok(target, "Missing " + name + " in " + file);
      visit(target.resolvedFileName);
    }
    active.delete(file);
    visited.add(file);
  };
  for (const file of ts.sys.readDirectory(path.resolve("src"), [".ts", ".tsx"]))
    visit(file);
});
