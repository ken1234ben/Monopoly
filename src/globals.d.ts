// Globals the original app expects from its host environment.
declare const __firebase_config: string | undefined;
declare const __app_id: string | undefined;
declare const __initial_auth_token: string | undefined;

interface Window {
  webkitAudioContext: typeof AudioContext;
}
