// Yıldızlar yaklaşık değerlerdir. Oyundaki puanla farklıysa maçta "Listede yok" ile elle girilebilir.
const CLUBS =
  'Manchester City:5|Liverpool:5|Arsenal:5|Chelsea:4.5|Manchester United:4.5|Tottenham:4.5|Newcastle:4.5|Aston Villa:4.5|West Ham:4|Brighton:4|Crystal Palace:4|Everton:3.5|Fulham:3.5|Bournemouth:3.5|Brentford:3.5|Nottingham Forest:3.5|Wolves:3.5|Leeds United:3|Burnley:3|' +
  'Real Madrid:5|Barcelona:5|Atlético Madrid:4.5|Athletic Club:4|Real Sociedad:4|Villarreal:4|Real Betis:4|Sevilla:4|Valencia:3.5|Girona:3.5|Celta Vigo:3|' +
  'Inter:4.5|Milan:4.5|Juventus:4.5|Napoli:4.5|Atalanta:4.5|Roma:4.5|Lazio:4|Fiorentina:4|Bologna:4|Torino:3.5|' +
  'Bayern München:5|Leverkusen:4.5|Dortmund:4.5|RB Leipzig:4.5|Eintracht Frankfurt:4|Stuttgart:4|Wolfsburg:3.5|Gladbach:3.5|Werder Bremen:3.5|Union Berlin:3|' +
  'Paris Saint-Germain:5|Marseille:4|Monaco:4|Lille:4|Lyon:4|Nice:3.5|Rennes:3.5|' +
  'Galatasaray:4|Fenerbahçe:4|Beşiktaş:3.5|Trabzonspor:3.5|Başakşehir:3|' +
  'Benfica:4|Porto:4|Sporting CP:4|Ajax:4|PSV:4|Feyenoord:4|Celtic:3.5|Rangers:3.5|Club Brugge:3.5|Shakhtar:3.5|Anderlecht:3.5|Olympiacos:3.5|Salzburg:3.5|' +
  'Al Hilal:3.5|Al Nassr:3.5|Inter Miami:3.5';

const NATIONS =
  'Brezilya:5|Arjantin:5|Fransa:5|İngiltere:5|İspanya:5|Portekiz:5|Almanya:4.5|Hollanda:4.5|İtalya:4.5|Belçika:4.5|Hırvatistan:4|Uruguay:4|Kolombiya:4|Danimarka:4|Türkiye:4|Fas:4|İsviçre:3.5|Polonya:3.5|Japonya:3.5|Meksika:3.5|ABD:3.5|Senegal:3.5|İskoçya:3.5|Norveç:3.5|Avusturya:3.5|Güney Kore:3.5|Nijerya:3.5|İsveç:3.5';

const LEAGUE_MAP = {
  'Premier League': 'Manchester City|Liverpool|Arsenal|Chelsea|Manchester United|Tottenham|Newcastle|Aston Villa|West Ham|Brighton|Crystal Palace|Everton|Fulham|Bournemouth|Brentford|Nottingham Forest|Wolves|Leeds United|Burnley',
  'La Liga': 'Real Madrid|Barcelona|Atlético Madrid|Athletic Club|Real Sociedad|Villarreal|Real Betis|Sevilla|Valencia|Girona|Celta Vigo',
  'Serie A': 'Inter|Milan|Juventus|Napoli|Atalanta|Roma|Lazio|Fiorentina|Bologna|Torino',
  'Bundesliga': 'Bayern München|Leverkusen|Dortmund|RB Leipzig|Eintracht Frankfurt|Stuttgart|Wolfsburg|Gladbach|Werder Bremen|Union Berlin',
  'Ligue 1': 'Paris Saint-Germain|Marseille|Monaco|Lille|Lyon|Nice|Rennes',
  'Süper Lig': 'Galatasaray|Fenerbahçe|Beşiktaş|Trabzonspor|Başakşehir',
  'Diğer Avrupa': 'Benfica|Porto|Sporting CP|Ajax|PSV|Feyenoord|Celtic|Rangers|Club Brugge|Shakhtar|Anderlecht|Olympiacos|Salzburg',
  'Suudi Pro Lig ve MLS': 'Al Hilal|Al Nassr|Inter Miami',
};

export const NATIONAL = 'Milli Takımlar';
export const LEAGUE_NAMES = [...Object.keys(LEAGUE_MAP), NATIONAL];

const parse = (str, league) =>
  str.split('|').map((x) => {
    const i = x.lastIndexOf(':');
    return { n: x.slice(0, i), s: parseFloat(x.slice(i + 1)), l: league };
  });

const clubs = parse(CLUBS, NATIONAL);
Object.entries(LEAGUE_MAP).forEach(([league, names]) => {
  names.split('|').forEach((n) => {
    const t = clubs.find((c) => c.n === n);
    if (t) t.l = league;
  });
});

export const ALL_TEAMS = clubs.concat(parse(NATIONS, NATIONAL));
export const findTeam = (n) => ALL_TEAMS.find((t) => t.n === n);
