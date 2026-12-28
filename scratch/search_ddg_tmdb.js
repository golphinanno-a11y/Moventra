// Find genuine TMDB URLs via DuckDuckGo
const queries = [
  { id: 'titanic_backdrop', q: 'site:image.tmdb.org/t/p/ Titanic backdrop 1997' },
  { id: 'dunkirk_backdrop', q: 'site:image.tmdb.org/t/p/ Dunkirk backdrop 2017' },
  { id: 'revenant_backdrop', q: 'site:image.tmdb.org/t/p/ The Revenant backdrop 2015' },
  { id: 'jawan_poster', q: 'site:image.tmdb.org/t/p/ Jawan poster 2023' },
  { id: 'jawan_backdrop', q: 'site:image.tmdb.org/t/p/ Jawan backdrop 2023' },
  { id: 'kalki_backdrop', q: 'site:image.tmdb.org/t/p/ Kalki 2898 AD backdrop' },
  { id: 'aavesham_poster', q: 'site:image.tmdb.org/t/p/ Aavesham poster 2024' },
  { id: 'aavesham_backdrop', q: 'site:image.tmdb.org/t/p/ Aavesham backdrop 2024' },
  { id: 'swades_poster', q: 'site:image.tmdb.org/t/p/ Swades poster Shah Rukh Khan' },
  { id: 'nayakan_poster', q: 'site:image.tmdb.org/t/p/ Nayakan poster Kamal Haasan' },
  { id: 'indian_poster', q: 'site:image.tmdb.org/t/p/ Indian 1996 poster Kamal Haasan' },
  { id: 'baahubali_poster', q: 'site:image.tmdb.org/t/p/ Baahubali 2 poster' },
  { id: 'baahubali_backdrop', q: 'site:image.tmdb.org/t/p/ Baahubali 2 backdrop' },
  { id: 'peaky_backdrop', q: 'site:image.tmdb.org/t/p/ Peaky Blinders backdrop' },
];

async function verify(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function searchDDG(query) {
  try {
    const res = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = html.match(/https%3A%2F%2Fimage\.tmdb\.org%2Ft%2Fp%2F[^\&]+/g) || [];
    return matches.map(m => decodeURIComponent(m));
  } catch (e) {
    return [];
  }
}

async function run() {
  for (const item of queries) {
    const rawUrls = await searchDDG(item.q);
    const valid = [];
    for (const u of rawUrls) {
      // test standard sizes
      const fixed780 = u.replace(/\/t\/p\/[^\/]+\//, '/t/p/w780/');
      const fixed1280 = u.replace(/\/t\/p\/[^\/]+\//, '/t/p/w1280/');
      if (await verify(fixed1280)) {
        valid.push(fixed1280);
      } else if (await verify(fixed780)) {
        valid.push(fixed780);
      }
    }
    console.log(`=== ${item.id} ===`);
    console.log(valid.slice(0, 2));
  }
}

run();
