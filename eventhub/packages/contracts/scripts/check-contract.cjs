// Звіряє межі параметрів у openapi.yaml із Zod-схемою. Розбіжність ламає збірку.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { parse } = require("yaml");
const { listEventsQuery } = require("../dist/schemas");

const spec = parse(readFileSync(join(__dirname, "../openapi.yaml"), "utf8"));
const params = spec.paths["/events"].get.parameters;
const schemaOf = (name) => params.find((p) => p.name === name).schema;
const accepts = (query) => listEventsQuery.safeParse(query).success;
const errors = [];

const expect = (ok, message) => ok || errors.push(message);

const limit = schemaOf("limit");
expect(accepts({ limit: limit.maximum }), `limit: Zod відхиляє maximum=${limit.maximum}`);
expect(!accepts({ limit: limit.maximum + 1 }), `limit: Zod приймає більше за maximum=${limit.maximum}`);
expect(accepts({ limit: limit.minimum }), `limit: Zod відхиляє minimum=${limit.minimum}`);
expect(!accepts({ limit: limit.minimum - 1 }), `limit: Zod приймає менше за minimum=${limit.minimum}`);
expect(listEventsQuery.parse({}).limit === limit.default, `limit: різні значення default`);

const q = schemaOf("q");
expect(accepts({ q: "a".repeat(q.maxLength) }), `q: Zod відхиляє maxLength=${q.maxLength}`);
expect(!accepts({ q: "a".repeat(q.maxLength + 1) }), `q: Zod приймає більше за maxLength=${q.maxLength}`);
expect(!accepts({ q: "a".repeat(q.minLength - 1) }), `q: Zod приймає менше за minLength=${q.minLength}`);

const specNames = params.map((p) => p.name).sort().join();
const zodNames = Object.keys(listEventsQuery.shape).sort().join();
expect(specNames === zodNames, `набір параметрів: openapi [${specNames}], Zod [${zodNames}]`);

if (errors.length) {
  console.error("Контракт і Zod-схеми розійшлися:\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log("Контракт і Zod-схеми узгоджені");
