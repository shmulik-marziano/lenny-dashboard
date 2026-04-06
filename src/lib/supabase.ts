import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export type Question = {
  id: number
  branch: string
  question_number: number
  question_text: string
  answer: string
  status: 'empty' | 'filled' | 'verified'
  priority: 'critical' | 'high' | 'medium' | 'low'
  created_at: string
  updated_at: string
}
