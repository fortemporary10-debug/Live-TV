import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import webService, { data } from "./src/service.mts";

export default appRoot("sae-rit-tool-management", ({ provision }) => {
  const jwtSecret = provision(variable.secret({ name: "JWT_SECRET" })); // Signs admin session tokens (JWT cookies).
  const brevoApiKey = provision(variable.secret({ name: "BREVO_API_KEY" })); // Sends notification email through the Brevo API.
  const db = provision(postgres({ name: "database", contract: data, config: "prisma.config.ts" }));
  provision(webService, { deps: { db }, input: { jwtSecret, brevoApiKey } });
});
