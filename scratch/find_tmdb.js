// Script to find genuine TMDB paths for movies
const movies = [
  { id: 'titanic', q: 'titanic 1997 tmdb' },
  { id: 'the-wolf-of-wall-street', q: 'the wolf of wall street 2013 tmdb' },
  { id: 'the-revenant', q: 'the revenant 2015 tmdb backdrop' },
  { id: 'the-dark-knight-rises', q: 'the dark knight rises 2012 tmdb backdrop' },
  { id: 'dunkirk', q: 'dunkirk 2017 tmdb backdrop' },
  { id: 'dune-part-two', q: 'dune part two 2024 tmdb backdrop' },
  { id: 'dune-part-one', q: 'dune 2021 tmdb backdrop' },
  { id: 'challengers', q: 'challengers 2024 tmdb' },
  { id: 'vikram', q: 'vikram 2022 movie tmdb' },
  { id: 'jawan', q: 'jawan 2023 movie tmdb' },
  { id: 'kalki-2898-ad', q: 'kalki 2898 ad tmdb' },
  { id: 'aavesham', q: 'aavesham 2024 tmdb' },
  { id: 'peaky-blinders', q: 'peaky blinders tmdb backdrop' },
  { id: 'swades', q: 'swades 2004 tmdb' },
  { id: 'nayakan', q: 'nayakan 1987 tmdb' },
  { id: 'indian', q: 'indian 1996 kamal haasan tmdb' },
  { id: 'baahubali-the-beginning', q: 'baahubali the beginning tmdb' },
  { id: 'baahubali-2-the-conclusion', q: 'baahubali 2 the conclusion tmdb' },
  { id: 'salaar-part-1-ceasefire', q: 'salaar ceasefire tmdb' },
  { id: 'padmaavat', q: 'padmaavat 2018 tmdb' },
];

async function verify(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.status === 200;
  } catch {
    return false;
  }
}

async function testKnown() {
  // Let's test a list of well-known TMDB hashes for these famous movies
  const candidates = {
    titanic: {
      posters: [
        'https://image.tmdb.org/t/p/w780/9xjZS2rlVxm8SFx8kFi3SWZ5Ykd.jpg',
        'https://image.tmdb.org/t/p/w780/kHXEpyfl6zqn8a6YuozPtL4XAo8.jpg',
        'https://image.tmdb.org/t/p/w780/9xjZS2rlVxm8SFx8kFi3SWZ5Ykd.jpg',
        'https://image.tmdb.org/t/p/w780/9xjZS2rlVxm8SFx8kFi3SWZ5Ykd.jpg',
      ],
      backdrops: [
        'https://image.tmdb.org/t/p/w1280/6VmF2397ISBDoBz3FN8KyqNxq7k.jpg',
        'https://image.tmdb.org/t/p/w1280/yDIv5bqam5nn5kq89GHPbtRbqea.jpg',
        'https://image.tmdb.org/t/p/w1280/zb6fM1CX41D9rF9hdgclu0peUmy.jpg',
      ]
    }
  };
}
