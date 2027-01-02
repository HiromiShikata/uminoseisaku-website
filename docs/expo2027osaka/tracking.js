export const TRACKING_ENDPOINT = "https://go.uminoseisaku.com/site-visits";
export const OPEN_VISIBLE_MS = 1000;

export function companyCodeFromSearch(search) {
  const code = new URLSearchParams(search).get("c");
  return code && /^[a-z0-9]{5}$/.test(code) ? code : null;
}

export function buildTrackingBody(code, event) {
  return JSON.stringify({ page: "expo2027osaka", code, event });
}

export function startExpoTracking(environment) {
  const code = companyCodeFromSearch(environment.search);
  const logFailure = (event, error) => {
    console.error("expo2027osaka tracking failed", event, error);
  };
  const send = (event) => {
    const body = buildTrackingBody(code, event);
    try {
      if (
        typeof environment.navigator.sendBeacon === "function" &&
        environment.navigator.sendBeacon(TRACKING_ENDPOINT, body)
      ) {
        return;
      }
      const request = environment.fetch(TRACKING_ENDPOINT, {
        method: "POST",
        body,
        keepalive: true,
      });
      if (request && typeof request.catch === "function")
        request.catch((error) => logFailure(event, error));
    } catch (error) {
      logFailure(event, error);
    }
  };

  let visibleStartedAt = null;
  let visibleTime = 0;
  let openSent = false;
  let openTimer = null;

  const finishOpen = () => {
    if (!openSent) {
      openSent = true;
      send("open");
    }
  };

  const scheduleOpen = () => {
    if (openSent || openTimer !== null) return;
    const remaining = OPEN_VISIBLE_MS - visibleTime;
    openTimer = environment.window.setTimeout(() => {
      openTimer = null;
      if (environment.document.visibilityState === "visible") {
        visibleTime += Date.now() - visibleStartedAt;
        visibleStartedAt = Date.now();
        if (visibleTime >= OPEN_VISIBLE_MS) finishOpen();
        else scheduleOpen();
      }
    }, remaining);
  };

  const visibilityChange = () => {
    if (openSent) return;
    if (environment.document.visibilityState === "visible") {
      visibleStartedAt = Date.now();
      scheduleOpen();
    } else if (visibleStartedAt !== null) {
      visibleTime += Date.now() - visibleStartedAt;
      visibleStartedAt = null;
      if (openTimer !== null) {
        environment.window.clearTimeout(openTimer);
        openTimer = null;
      }
    }
  };

  environment.document.addEventListener("visibilitychange", visibilityChange);
  if (environment.document.visibilityState === "visible") {
    visibleStartedAt = Date.now();
    scheduleOpen();
  }

  let actionSent = false;
  const action = () => {
    if (actionSent) return;
    actionSent = true;
    environment.window.removeEventListener("scroll", action);
    environment.window.removeEventListener("pointerdown", action);
    environment.window.removeEventListener("keydown", action);
    send("action");
  };
  for (const eventName of ["scroll", "pointerdown", "keydown"]) {
    environment.window.addEventListener(eventName, action, { passive: true });
  }

  const registerElements =
    environment.document.querySelectorAll("[data-register]");
  for (const element of registerElements) {
    element.addEventListener("click", (event) => {
      if (event.button === 0) send("register");
    });
    element.addEventListener("auxclick", (event) => {
      if (event.button === 1) send("register");
    });
  }
}
