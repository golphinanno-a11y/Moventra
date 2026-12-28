// Script to fetch genuine poster and backdrop paths from TMDB movie IDs
const movieIds = {
  'titanic': 597,
  'the-wolf-of-wall-street': 106646,
  'the-dark-knight-rises': 49026,
  'dunkirk': 374720,
  'dune-part-two': 693134,
  'dune-part-one': 438631,
  'the-revenant': 281957,
  'challengers': 937287,
  'vikram': 84958,
  'jawan': 872585,
  'kalki-2898-ad': 792307,
  'aavesham': 1226578,
  'swades': 1494,
  'nayakan': 14882,
  'indian': 27888,
  'baahubali-the-beginning': 256040,
  'baahubali-2-the-conclusion': 350312,
  'salaar-part-1-ceasefire': 767825,
  'padmaavat': 455656,
};

async function getPaths(id) {
  try {
    const res = await fetch(`https://www.themoviedb.org/movie/${id}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Look for image.tmdb.org paths
    const posterMatch = html.match(/https:\/\/image\.tmdb\.org\/t\/p\/[a-zA-Z0-9_\/]+\/([a-zA-Z0-9_\-]+\.jpg)/i);
    // Look for content="https://image.tmdb.org/t/p/...
    const ogImage = html.match(/property="og:image" content="(https:\/\/image\.tmdb\.org\/t\/p\/[^\"]+)"/i);
    
    // Look for backdrop or poster in script tags or json-ld
    const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/i);
    let jsonLdImage = null;
    if (jsonLdMatch) {
      try {
        const parsed = JSON.parse(jsonLdMatch[1]);
        jsonLdImage = parsed.image;
      } catch {}
    }

    return { ogImage: ogImage ? ogImage[1] : null, jsonLdImage };
  } catch (err) {
    return { error: err.message };
  }
}

async function run() {
  const results = {};
  for (const [key, tmdbId] of Object.entries(movieIds)) {
    const data = await getPaths(tmdbId);
    console.log(key, data);
    results[key] = data;
  }
}

run();
