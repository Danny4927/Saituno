export const APP_WINDOW_QUERY = '(display-mode: standalone), (display-mode: minimal-ui)';

export interface DisplayEnvironment {
  readonly isNativePlatform: boolean;
  readonly matchesAppWindow: boolean;
  /** Non-standard iOS Safari flag for home-screen web apps. */
  readonly iosStandalone: boolean;
}

/** True when Saituno runs as an installed app instead of in a browser tab. */
export function isInstalledApp(environment: DisplayEnvironment): boolean {
  return environment.isNativePlatform || environment.matchesAppWindow || environment.iosStandalone;
}
