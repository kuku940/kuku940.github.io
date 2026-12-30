import {afterEach} from 'node:test';

// Keep the public Actions summary useful even when the full log requires
// sign-in. Include only the scenario name and source position, never page data.
if(process.env.GITHUB_ACTIONS==='true')afterEach(t=>{
  if(!t.error)return;
  const where=t.error.stack?.match(/tests\/browser\/[\w.-]+\.mjs:\d+/)?.[0];
  const name=t.name.replaceAll('%','%25').replaceAll('\r','%0D').replaceAll('\n','%0A');
  console.error('::error::'+name+(where?' ('+where+')':''));
});
