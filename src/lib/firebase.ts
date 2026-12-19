import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";

/** Official Hayez Realtime Database. Used when the public env var is missing. */
export const HAYEZ_DATABASE_URL = "https://hayez-2027-default-rtdb.europe-west1.firebasedatabase.app/";

function readDatabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL?.trim();
  return value || HAYEZ_DATABASE_URL;
}

function projectIdFromUrl(databaseURL: string): string | undefined {
  try {
    const host = new URL(databaseURL).hostname;
    const subdomain = host.split(".")[0] ?? "";
    const projectId = subdomain.replace(/-default-rtdb$/, "");
    return projectId || undefined;
  } catch {
    return undefined;
  }
}

export function getFirebaseApp(): FirebaseApp | null {
  try {
    const databaseURL = readDatabaseUrl();
    const options: FirebaseOptions = { databaseURL };
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() || projectIdFromUrl(databaseURL);
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
    if (projectId) options.projectId = projectId;
    if (apiKey) options.apiKey = apiKey;
    if (authDomain) options.authDomain = authDomain;

    return getApps().length ? getApp() : initializeApp(options);
  } catch {
    try {
      return getApps().length ? getApp() : null;
    } catch {
      return null;
    }
  }
}

export function getHayezDatabase(): Database | null {
  try {
    const app = getFirebaseApp();
    if (!app) return null;
    return getDatabase(app);
  } catch {
    return null;
  }
}
