import { createClient } from "@supabase/supabase-js";

// Publishable key is intended for browser use. Database access is protected by RLS.
const supabaseUrl = "https://soqvokxasdezgqskzvft.supabase.co";
const supabasePublishableKey = "sb_publishable__0xXFiKGrXv92jVCa-ZnyA_6R5egtlR";

export const supabase = createClient(supabaseUrl, supabasePublishableKey);
