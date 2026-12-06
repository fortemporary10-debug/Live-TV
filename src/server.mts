const service = await import("./service.mts").then(m => m.default);

const port = service.port();
const { db } = service.load();

process.env.DATABASE_URL = db.url;
process.env.PORT = String(port);

await import("../server.js");