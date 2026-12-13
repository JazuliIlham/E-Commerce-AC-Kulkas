export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return Boolean(
    url &&
      anon &&
      !url.includes("placeholder") &&
      !url.includes("your-project") &&
      !anon.includes("placeholder")
  );
}

export function isSupabaseServiceRoleConfigured(): boolean {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return (
    isSupabaseConfigured() &&
    Boolean(serviceKey && !serviceKey.includes("placeholder"))
  );
}
