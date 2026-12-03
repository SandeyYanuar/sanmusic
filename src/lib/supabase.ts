import { createClient } from '@supabase/supabase-js'

const url: string | undefined = import.meta.env.VITE_SUPABASE_URL
const publishableKey: string | undefined = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !publishableKey) {
  throw new Error(
    'VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY belum diisi. Salin .env.example menjadi .env lalu isi nilainya.',
  )
}

export const supabaseUrl = url
export const supabasePublishableKey = publishableKey
export const supabase = createClient(url, publishableKey)
