const { execSync } = require('child_process');

const movies = [
  { id: 'titanic', url: 'https://www.themoviedb.org/movie/597-titanic' },
  { id: 'the-wolf-of-wall-street', url: 'https://www.themoviedb.org/movie/106646-the-wolf-of-wall-street' },
  { id: 'dunkirk', url: 'https://www.themoviedb.org/movie/374720-dunkirk' },
  { id: 'the-revenant', url: 'https://www.themoviedb.org/movie/281957-the-revenant' },
  { id: 'the-dark-knight-rises', url: 'https://www.themoviedb.org/movie/49026-the-dark-knight-rises' },
  { id: 'dune-part-two', url: 'https://www.themoviedb.org/movie/693134-dune-part-two' },
  { id: 'challengers', url: 'https://www.themoviedb.org/movie/937287-challengers' },
  { id: 'vikram', url: 'https://www.themoviedb.org/movie/812225-vikram' },
  { id: 'jawan', url: 'https://www.themoviedb.org/movie/872585-jawan' },
  { id: 'kalki-2898-ad', url: 'https://www.themoviedb.org/movie/792307-kalki-2898-ad' },
  { id: 'aavesham', url: 'https://www.themoviedb.org/movie/1226578-aavesham' },
  { id: 'swades', url: 'https://www.themoviedb.org/movie/1494-swades' },
  { id: 'nayakan', url: 'https://www.themoviedb.org/movie/14882-nayakan' },
  { id: 'indian', url: 'https://www.themoviedb.org/movie/27888-indian' },
  { id: 'baahubali-2-the-conclusion', url: 'https://www.themoviedb.org/movie/350312-baahubali-2-the-conclusion' },
  { id: 'baahubali-the-beginning', url: 'https://www.themoviedb.org/movie/256040-baahubali-the-beginning' },
  { id: 'peaky-blinders', url: 'https://www.themoviedb.org/tv/60574-peaky-blinders' },
  { id: 'padmaavat', url: 'https://www.themoviedb.org/movie/455656-padmaavat' },
];

async function check() {
  const result = {};
  for (const item of movies) {
    try {
      const cmd = `curl.exe -s -L -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36" "${item.url}"`;
      const html = execSync(cmd, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
      
      const posters = [...new Set(html.match(/\/t\/p\/[a-zA-Z0-9_\/]+\/[a-zA-Z0-9_\-]{20,}\.jpg/gi) || [])];
      console.log(`=== ${item.id} ===`);
      console.log('Matches:', posters.slice(0, 4));
      result[item.id] = posters.slice(0, 4);
    } catch (e) {
      console.log(`Failed ${item.id}:`, e.message);
    }
  }
}

check();
