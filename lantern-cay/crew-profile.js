export const crewColors=['#f3b564','#59cad2','#f48b80','#a2ce79','#c59eea','#e5cc60'];
export const choices={
  color:['Amber','Lagoon','Coral','Palm','Lilac','Lemon'],
  avatar:['Harbor skipper','Reef guide','Island navigator'],
  hair:['Captain’s cap','Short curls','Long braid','Swept fringe'],
  outfit:['Sailor uniform','Striped jersey','Dive suit','Deck vest'],
  boat:['Cabin launch','Fishing boat','Outrigger','Steam boat','Pirate boat','Sailing ship']
};
export function crewProfile(input,slot,others){
  const pick=(key)=>Number.isInteger(input?.[key])&&input[key]>=0&&input[key]<choices[key].length?input[key]:slot%choices[key].length;
  let color=pick('color');
  while(others.some(p=>p.profile?.color===color))color=(color+1)%crewColors.length;
  const base=(typeof input?.name==='string'?input.name:'').normalize('NFKC').replace(/[^\p{L}\p{N} _'-]/gu,'').trim().slice(0,18)||'Skipper '+(slot+1);
  let name=base,n=2;while(others.some(p=>p.name.toLowerCase()===name.toLowerCase()))name=base+' '+n++;
  return {name,color,avatar:pick('avatar'),hair:pick('hair'),outfit:pick('outfit'),boat:pick('boat')};
}

