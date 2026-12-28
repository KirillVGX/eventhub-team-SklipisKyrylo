// Проходить увесь каталог по 2 події та перевіряє, що немає дублів і пропусків.
const base = process.env.API_URL ?? "http://127.0.0.1:3000";
const get = async (query) => (await fetch(`${base}/events?${query}`)).json();

const seen = [];
let cursor = null;
let page = 0;
do {
  const data = await get(`limit=2${cursor ? `&cursor=${cursor}` : ""}`);
  console.log(`сторінка ${++page}: ${data.items.map((e) => `${e.startsAt.slice(0, 10)} ${e.title}`).join(" | ")}`);
  seen.push(...data.items.map((e) => e.id));
  cursor = data.nextCursor;
} while (cursor);

const total = (await get("limit=50")).items.length;
const unique = new Set(seen).size;
console.log(`отримано ${seen.length}, унікальних ${unique}, усього в каталозі ${total}`);
process.exitCode = seen.length === total && unique === total ? 0 : 1;
