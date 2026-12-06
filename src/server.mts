import service from "./service.mts";
import { or, and } from "@prisma/orm-postgres/orm-client";
import deps from "../deps.cjs";

// Boot: everything arrives through the service declaration. The database
// client comes from the service's database dependency, the platform
// variables from the service input.
const port = service.port();
const { db } = service.load();
const input = service.input();

deps.prisma = db.client;
deps.jwtSecret = input.jwtSecret.expose();
deps.brevoApiKey = input.brevoApiKey.expose();
deps.or = or;
deps.and = and;
process.env.PORT = String(port);
// server.js refuses to start without this; the client itself comes from db.client.
process.env.DATABASE_URL = db.url;

await import("../server.cjs");
