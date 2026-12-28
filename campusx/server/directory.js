// Publishable key with SELECT access to the approved college directory only.
// Replace these two public settings when targeting another Supabase project.
const url = 'https://pgomrfmwujksqmlumncr.supabase.co';
const publishable = 'sb_publishable_GR75D9d2kjEjpEYTfw0fBA_WjFXGMWH';

export async function directory() {
  const result = await fetch(url + '/rest/v1/campusx_directory?select=id,name,city,status&order=name', {
    headers: { apikey: publishable },
    signal: AbortSignal.timeout(8000),
  });
  if (!result.ok) throw new Error('Directory not available');
  return result.json();
}
