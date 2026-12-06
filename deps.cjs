// Values injected at boot by the Composer service entry (src/server.mts):
// the Prisma 8 client comes from service.load(), the platform variables from
// service.input(). Nothing here reads process.env or .env.
module.exports = {
  prisma: null,     // Prisma 8 client (db.client) from the service's database dependency
  jwtSecret: '',    // JWT_SECRET platform variable; signs admin session tokens
  brevoApiKey: '',  // BREVO_API_KEY platform variable; sends notification email via Brevo
  or: null,         // query combinators from @prisma/orm-postgres/orm-client, injected at boot
  and: null,
};
