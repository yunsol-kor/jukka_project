if(process.env.VERCEL==='1'&&process.env.JUKKA_BUILD_FROM_ROOT!=='1'){
  console.error('Jukka deployment must build from the repository root. In Vercel, clear Root Directory (remove frontend) and use npm run build; output: frontend/dist.');
  process.exit(1);
}
