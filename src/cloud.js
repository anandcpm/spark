import { createClient } from "@supabase/supabase-js";
import { project, publishableKey } from "./settings.js";

export const db =
  project && publishableKey.startsWith("sb_publishable_")
    ? createClient(project, publishableKey, {
        auth: {
          storageKey: "spark.auth",
          storage: window.sessionStorage,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export async function loadWorkspace() {
  const { data, error } = await db.rpc("spark_read");
  if (error) throw error;
  return data;
}

export async function saveWorkspace(expected, items) {
  const { data, error } = await db.rpc("spark_save", { expected, items });
  if (error?.code === "PT409")
    throw Error(
      "Another session changed your workspace. Copy unsaved edits, then reload before retrying.",
    );
  if (error || !data)
    throw Error(
      "Save could not be confirmed. Check your connection and retry or reload.",
    );
  return data;
}
