import { createClient } from '@supabase/supabase-js'

// Clé publique : elle peut figurer dans le code, l'accès aux données est protégé
// par les règles de sécurité (RLS) de la base et la liste des comptes autorisés.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://drgtnqtojsxfgklnwjdl.supabase.co'
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRyZ3RucXRvanN4ZmdrbG53amRsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY2MjM4ODEsImV4cCI6MjExMjE5OTg4MX0.butFZllhh-USaPBPPBzxJ_u117F5SAYeIhZskk2U91E'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
