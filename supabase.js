import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

export const SUPABASE_URL = "https://edawadguvoycgkffpjvw.supabase.co";

export const SUPABASE_ANON_KEY = "sb_publishable_6hMT-950uOFowAGKqy1nnw_kudYtPBd";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
