import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// Nunca utilizar implicitamente o banco do projeto original.
export const supabaseConfigured = Boolean(url && publishableKey);

export const supabase = createClient<Database>(url || "https://unconfigured.invalid", publishableKey || "unconfigured", {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  }
});
