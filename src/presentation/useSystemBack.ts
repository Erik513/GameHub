import { useEffect, useRef } from "react";
import { createRouteHash, homeRoute } from "../app/hashRoute";

/** The marker of the history entry that catches the Back key. */
interface GuardState {
  readonly gamehubGuard: true;
}

const guardState: GuardState = { gamehubGuard: true };

/** How many guards are switched on right now. */
let guards = 0;
/** The app is on its way back to the hub; a guard that ends now must not go back a second time. */
let leaving = false;
/** A Back of the app itself is on its way; the history still shows where it started. */
let ownBack = false;

function currentState(): object {
  const state: unknown = window.history.state;
  return typeof state === "object" && state !== null ? state : {};
}

function guardOnTop(): boolean {
  return "gamehubGuard" in currentState();
}

/** A game entry stands on the hub entry: going back from it leads to the hub. */
function onGameEntry(): boolean {
  return "gamehubGame" in currentState();
}

function pushGuard() {
  // The entry keeps what the one below says about itself, so a game stays a game under the guard.
  window.history.pushState({ ...currentState(), ...guardState }, "");
}

/** The next Back was started by the app itself: no guard may take it for a real Back. */
function ignoreNextBack(after?: () => void) {
  ownBack = true;
  window.addEventListener(
    "popstate",
    (event) => {
      event.stopImmediatePropagation();
      ownBack = false;
      after?.();
    },
    { capture: true, once: true },
  );
}

/** Opens a game as one step above the hub. */
export function pushGameEntry(route: string) {
  window.history.pushState({ gamehubGame: true }, "", createRouteHash(route));
}

/**
 * Leaves a game for the hub. The history goes back to the hub entry instead of getting a new one, so
 * Back in the hub never leads into a game again.
 */
export function returnToHub() {
  if (!onGameEntry()) {
    window.history.replaceState(null, "", createRouteHash(homeRoute));
    return;
  }
  const steps = guardOnTop() ? 2 : 1;
  leaving = true;
  ignoreNextBack(() => {
    leaving = false;
  });
  window.history.go(-steps);
}

/**
 * Puts the history in order after the app was loaded: a game that was opened by a link gets the hub
 * below it, and a guard left over from before a reload is removed.
 */
export function ensureHubBelow(route: string) {
  // Going back twice from the same entry would leave one answer waiting that never comes.
  if (ownBack) return;
  if (guards === 0 && guardOnTop()) {
    ignoreNextBack();
    window.history.back();
    return;
  }
  if (route === homeRoute || onGameEntry()) return;
  window.history.replaceState(null, "", createRouteHash(homeRoute));
  pushGameEntry(route);
}

/**
 * Catches the Back key of the system (the Android Back key, the browser's Back button) while a game
 * is going on, so a tap on it does not throw the game away. While `active`, an extra history entry
 * stands on top. Back only removes this entry, which is put back at once, and `onBack` is called
 * instead of leaving the page.
 *
 * When the guard is switched off the entry is removed again, so a single Back leaves the game. That
 * happens one moment later and only if the entry is still on top and no new guard has started: a
 * guard that is switched off and on again at once (React runs effects twice in development) keeps its
 * entry, and a page that has already moved on is left alone.
 */
export function useSystemBack(active: boolean, onBack: () => void) {
  const latest = useRef(onBack);

  useEffect(() => {
    latest.current = onBack;
  });

  useEffect(() => {
    if (!active) return;
    if (!guardOnTop()) pushGuard();
    guards += 1;
    leaving = false;
    function caught() {
      // A late event of an earlier navigation (for example the one that opened the game) finds the
      // guard entry still in place: that is no Back.
      if (guardOnTop()) return;
      // Back took the guard entry away: put it back, then do what Back means in the game.
      pushGuard();
      latest.current();
    }
    window.addEventListener("popstate", caught);
    return () => {
      window.removeEventListener("popstate", caught);
      guards -= 1;
      setTimeout(() => {
        if (leaving || guards !== 0 || !guardOnTop()) return;
        // The Back of our own removal arrives a moment later.
        ignoreNextBack();
        window.history.back();
      }, 0);
    };
  }, [active]);
}
