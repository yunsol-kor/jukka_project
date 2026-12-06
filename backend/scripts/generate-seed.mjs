// Keep the existing demo content and the SQL seed aligned. Run: npm run seed:generate
import fs from 'node:fs';
import ts from 'typescript';
const importSource = async path => {
  const source = fs.readFileSync(new URL(path, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
};
const research = await importSource('../../frontend/src/researchData.ts');
const { stocks } = await importSource('../../frontend/src/data.ts');
const quote = value => `'${String(value).replaceAll("'", "''")}'`;
const json = value => `${quote(JSON.stringify(value))}::jsonb`;
const statements = ['-- Generated from frontend examples. Fictional educational data, not investment research.', 'begin;'];
for (const stock of stocks) statements.push(`insert into public.stock_catalog (code, name) values (${quote(stock.code)}, ${quote(stock.name)}) on conflict (code) do update set name = excluded.name;`);
const document = (table, id, code, payload) => statements.push(`insert into public.${table} (id, stock_code, payload) values (${quote(id)}, ${quote(code)}, ${json(payload)}) on conflict (id) do update set stock_code = excluded.stock_code, payload = excluded.payload;`);
for (const row of research.cases) document('research_cases', row.id, row.code, row);
for (const { factors, ...row } of research.businesses) {
  document('business_profiles', row.code, row.code, row);
  factors.forEach((factor, i) => document('exposure_factors', `${row.code}-${i}`, row.code, factor));
}
for (const [code, reports] of Object.entries(research.reports)) for (const row of reports) document('disclosure_reports', `${code}-${row.id}`, code, row);
for (const row of research.earnings) document('earnings_events', `${row.code}-${row.id}`, row.code, row);
research.exampleQueries.forEach((query, i) => statements.push(`insert into public.research_queries (id, query) values (${quote(i)}, ${quote(query)}) on conflict (id) do update set query = excluded.query;`));
statements.push('commit;', '');
fs.writeFileSync(new URL('../supabase/seed.sql', import.meta.url), statements.join('\n'));
