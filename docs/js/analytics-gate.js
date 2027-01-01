export const PRODUCTION_HOSTNAME = "uminoseisaku.com";

export function shouldTrackVisitor(win) {
  return (
    win.location?.hostname === PRODUCTION_HOSTNAME &&
    win.navigator?.webdriver !== true
  );
}
