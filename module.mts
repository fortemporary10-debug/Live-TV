import { module } from "@prisma/composer";
import { rawPostgres } from "@prisma/composer-prisma-cloud";
import webService from "./src/service.mts";

export default module("sae-rit-tool-management", ({ provision }) => {
  const db = provision(rawPostgres({ name: "database" }));
  provision(webService, { deps: { db } });
});