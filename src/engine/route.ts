/**
 * Each screen has an address such as #/chart, so the Back button and refresh work.
 * Shared birth details use #d=... instead, and page sections use plain #names.
 */
export type DashTab = 'today' | 'atlas' | 'traditions' | 'research' | 'tools';
export type AuthMode = 'signin' | 'signup';

export type Route =
  | { view: 'landing' | 'studio' }
  | { view: 'auth'; mode: AuthMode }
  | { view: 'dashboard'; tab: DashTab };

const SCREENS: Array<{ path: string; title: string; route: Route }> = [
  { path: 'today', title: 'Today', route: { view: 'dashboard', tab: 'today' } },
  { path: 'globe', title: 'Your globe', route: { view: 'dashboard', tab: 'atlas' } },
  { path: 'signs', title: 'Your six signs', route: { view: 'dashboard', tab: 'traditions' } },
  { path: 'chart', title: 'Your birth chart', route: { view: 'dashboard', tab: 'research' } },
  { path: 'you', title: 'Your details', route: { view: 'dashboard', tab: 'tools' } },
  { path: 'sign-in', title: 'Sign in', route: { view: 'auth', mode: 'signin' } },
  { path: 'sign-up', title: 'Create an account', route: { view: 'auth', mode: 'signup' } },
  { path: 'studio', title: 'Studio', route: { view: 'studio' } },
];

const same = (a: Route, b: Route) => JSON.stringify(a) === JSON.stringify(b);

/** The address part for a screen. Empty for the opening page. */
export function routeHash(route: Route): string {
  const screen = SCREENS.find((s) => same(s.route, route));
  return screen ? `#/${screen.path}` : '';
}

/** Null when the address does not name a screen. */
export function parseRoute(hash: string): Route | null {
  return SCREENS.find((s) => `#/${s.path}` === hash)?.route ?? null;
}

/** Null for the opening page, which keeps the page's own title. */
export function routeTitle(route: Route): string | null {
  return SCREENS.find((s) => same(s.route, route))?.title ?? null;
}
