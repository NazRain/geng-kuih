// Set only to the creator's verified, public HTTPS tipping page. Empty disables tipping.
const TIP_PAGE = 'https://ko-fi.com/nazrain';
const GAME_URL = 'https://nazrain.github.io/geng-kuih/';

// Only static prompts and the release label leave the game. GitHub hosts the editor.
export function feedbackURL(kind, version) {
  const url = new URL('https://github.com/NazRain/geng-kuih/issues/new');
  const bug = kind === 'bug';
  if (!bug && kind !== 'idea') throw new TypeError('Unknown feedback type');
  const questions = bug
    ? ['World and level (if relevant)', 'Device and browser', 'Steps to reproduce', 'What I expected', 'What happened']
    : ['My suggestion', 'How it would help players'];
  url.searchParams.set('title', bug ? '[Bug] ' : '[Idea] ');
  url.searchParams.set('body', ['Geng Kuih v' + version, ...questions.map(q => '### ' + q + '\n')].join('\n\n'));
  return url.href;
}

export function tipPage(value = TIP_PAGE) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

// Share the public game only, even when testing a private build or a saved puzzle.
export async function shareGame(api) {
  if (typeof api?.share === 'function') {
    try {
      await api.share({ title: 'Geng Kuih', text: 'Susun Kuih, Jangan Kacau!', url: GAME_URL });
      return '';
    } catch (error) {
      if (error?.name === 'AbortError') return '';
    }
  }
  try {
    await api.clipboard.writeText(GAME_URL);
    return 'Game link copied!';
  } catch {
    return 'Copy this game link\n' + GAME_URL;
  }
}
