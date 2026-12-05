import {createClient} from '@supabase/supabase-js';
import {authConfig} from './authConfig';
const config=authConfig(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY);
export const supabaseConfigurationError=config.error;
export const supabase=config.url&&config.key?createClient(config.url,config.key,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}}):null;
