// Find working poster images from Wikipedia for each movie
const titles = [
  { slug: 'titanic', wiki: 'Titanic_(1997_film)' },
  { slug: 'the-wolf-of-wall-street', wiki: 'The_Wolf_of_Wall_Street_(2013_film)' },
  { slug: 'challengers', wiki: 'Challengers_(film)' },
  { slug: 'vikram', wiki: 'Vikram_(2022_film)' },
  { slug: 'kalki-2898-ad', wiki: 'Kalki_2898_AD' },
  { slug: 'jawan', wiki: 'Jawan_(film)' },
  { slug: 'aavesham', wiki: 'Aavesham' },
  { slug: 'swades', wiki: 'Swades' },
  { slug: 'nayakan', wiki: 'Nayakan' },
  { slug: 'indian', wiki: 'Indian_(1996_film)' },
  { slug: 'moondram-pirai', wiki: 'Moondram_Pirai' },
  { slug: 'dilwale-dulhania-le-jayenge', wiki: 'Dilwale_Dulhania_Le_Jayenge' },
  { slug: 'baahubali-the-beginning', wiki: 'Baahubali:_The_Beginning' },
  { slug: 'baahubali-2-the-conclusion', wiki: 'Baahubali_2:_The_Conclusion' },
  { slug: 'salaar-part-1-ceasefire', wiki: 'Salaar:_Part_1_%E2%80%93_Ceasefire' },
  { slug: 'mirchi', wiki: 'Mirchi_(film)' },
  { slug: 'kumbalangi-nights', wiki: 'Kumbalangi_Nights' },
  { slug: 'thondimuthalum-driksakshiyum', wiki: 'Thondimuthalum_Driksakshiyum' },
  { slug: 'padmaavat', wiki: 'Padmaavat' },
  { slug: 'goliyon-ki-raasleela-ram-leela', wiki: 'Goliyon_Ki_Raasleela_Ram-Leela' },
  { slug: 'the-dark-knight-rises', wiki: 'The_Dark_Knight_Rises' },
  { slug: 'dunkirk', wiki: 'Dunkirk_(2017_film)' },
  { slug: 'dune-part-two', wiki: 'Dune:_Part_Two' },
  { slug: 'dune-part-one', wiki: 'Dune_(2021_film)' },
  { slug: 'the-revenant', wiki: 'The_Revenant_(2015_film)' },
  { slug: 'peaky-blinders', wiki: 'Peaky_Blinders_(TV_series)' }
];

async function run() {
  const map = {};
  for (const item of titles) {
    try {
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${item.wiki}`, {
        headers: {
          'User-Agent': 'CineVerseBot/1.0 (movie artwork lookup)'
        }
      });
      if (res.ok) {
        const data = await res.json();
        const poster = data.originalimage?.source || data.thumbnail?.source;
        console.log(`${item.slug}:`, poster);
        map[item.slug] = poster;
      } else {
        console.log(`${item.slug}: FAILED (${res.status})`);
      }
    } catch (e) {
      console.log(`${item.slug}: ERROR (${e.message})`);
    }
  }
}

run();
