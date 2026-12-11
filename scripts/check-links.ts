import { getSiteUrl } from "../src/lib/site";

async function main() {
  const secret = process.env.CRON_SECRET;
  const response = await fetch(`${getSiteUrl()}/api/cron/link-check`, { headers: secret ? { authorization: `Bearer ${secret}` } : {} });
  const body = await response.text();
  console.log(response.status, body.slice(0, 5000));
  if (!response.ok) process.exitCode = 1;
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
