// Verifies TRIPO_API_KEY and prints the account balance. Never prints the key.
// Run: node --env-file=.env.local scripts/tripo/check-balance.mjs
const key = process.env.TRIPO_API_KEY?.trim();

if (!key) {
  console.error("TRIPO_API_KEY is missing or empty in .env.local");
  process.exit(1);
}

const res = await fetch("https://openapi.tripo3d.ai/v3/account/balance", {
  headers: { Authorization: `Bearer ${key}` },
});

const body = (await res.text()).split(key).join("[redacted]");

if (!res.ok) {
  console.error(`Tripo responded with HTTP ${res.status}`);
  console.error(body.slice(0, 500));
  process.exit(1);
}

console.log("Key accepted. Balance response:");
console.log(body);
