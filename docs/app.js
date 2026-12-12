'use strict';
const user = 'hakankayaci-smilegames';
const root = document.documentElement;
const byId = id => document.getElementById(id);
const themes = ['cyber','cachy','kubuntu'];
function setTheme(theme) {
  if (!themes.includes(theme)) return;
  root.dataset.theme = theme;
  document.querySelectorAll('[data-skin]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.skin === theme)));
  try { localStorage.setItem('hako-skin', theme); } catch {}
}
try { setTheme(localStorage.getItem('hako-skin') || 'cyber'); } catch { setTheme('cyber'); }
document.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.skin)));

const featured = [
  ['foodchain','FoodChain','GraphRAG-powered food traceability and evidence verification.'],
  ['dive-find','Dive&Find','A Godot underwater exploration and survival game.'],
  ['heic-to-jpeg','HEIC & Media Tools','Cross-platform image conversion and media optimization.'],
  ['pdf-tool-lite','PDF Tool Lite','Local-first PDF editing and organization.']
];
const palette = ['#78c9ed','#f3c96c','#a28ff0','#f29b84','#82e3ad','#b4bdc8'];
const number = n => typeof n === 'number' ? new Intl.NumberFormat('en-US').format(n) : '—';
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function renderProjects(repos = []) {
  const map = new Map(repos.map(r => [r.name,r]));
  const selected = featured.map(([name,title,description]) => ({ name,title,description, data:map.get(name) }));
  const extra = repos.filter(r => !r.fork && r.name !== user && !featured.some(f => f[0] === r.name)).sort((a,b) => b.stargazers_count-a.stargazers_count || String(b.pushed_at).localeCompare(String(a.pushed_at))).slice(0,4);
  extra.forEach(r => selected.push({name:r.name,title:r.name,description:r.description || 'Explore this repository on GitHub.',data:r}));
  const grid = byId('project-grid'); grid.replaceChildren();
  for (const p of selected) {
    const card = el('article',undefined,'panel project'), top = el('div',undefined,'project-top'), h = el('h3');
    const a = el('a',p.title); a.href = 'https://github.com/'+user+'/'+encodeURIComponent(p.name);
    h.append(a); top.append(h,el('span','Public','tag')); card.append(top,el('p',p.description));
    const bottom = el('div',undefined,'project-bottom'), lang = el('span',undefined);
    lang.append(el('i',undefined,'language-dot'),document.createTextNode(p.data?.language || 'Repository'));
    bottom.append(lang,el('span','★ '+number(p.data?.stargazers_count)+'  /  forks '+number(p.data?.forks_count)));
    card.append(bottom); grid.append(card);
  }
}
function renderData(profile,repos) {
  byId('repos').textContent=number(profile.public_repos);
  byId('followers').textContent=number(profile.followers);
  byId('stars').textContent=number(repos.reduce((n,r)=>n+(r.stargazers_count||0),0));
  byId('forks').textContent=number(repos.reduce((n,r)=>n+(r.forks_count||0),0));
  renderProjects(repos);
  const counts = new Map();
  for(const r of repos) if(!r.fork && r.language) counts.set(r.language,(counts.get(r.language)||0)+1);
  const items=[...counts].sort((a,b)=>b[1]-a[1]), total=items.reduce((n,x)=>n+x[1],0);
  const bar=byId('language-bar'), list=byId('language-list');bar.replaceChildren();list.replaceChildren();
  if(!total) list.append(el('span','No language data returned.','muted'));
  items.forEach(([lang,count],i)=>{
    const color=palette[i%palette.length], pct=100*count/total, segment=el('span');
    segment.style.width=pct+'%';segment.style.background=color;bar.append(segment);
    const row=el('div',undefined,'language-item'), left=el('span'), dot=el('i',undefined,'language-dot');
    dot.style.background=color;left.append(dot,document.createTextNode(lang));row.append(left,el('span',count+' repo'+(count===1?'':'s')));list.append(row);
  });
}
async function getJSON(url) {
  const response=await fetch(url,{headers:{Accept:'application/vnd.github+json'},cache:'no-cache'});
  if(!response.ok) throw new Error('HTTP '+response.status);
  return response.json();
}
async function load() {
  renderProjects();
  let cache;
  try {cache=JSON.parse(sessionStorage.getItem('hako-data-v1'));}catch{}
  if(cache && Date.now()-cache.time<15*60*1000){
    renderData(cache.profile,cache.repos);byId('source-status').textContent='Public GitHub data · cached for this session.';return;
  }
  try {
    const base='https://api.github.com/users/'+user;
    const [profile,first]=await Promise.all([getJSON(base),getJSON(base+'/repos?type=owner&per_page=100&page=1')]);
    const repos=[...first];let page=2, last=first;
    while(last.length===100){last=await getJSON(base+'/repos?type=owner&per_page=100&page='+page++);repos.push(...last);}
    renderData(profile,repos);
    byId('source-status').textContent='Live public GitHub data · '+new Date().toLocaleString();
    try{sessionStorage.setItem('hako-data-v1',JSON.stringify({profile,repos,time:Date.now()}));}catch{}
  }catch{
    if(cache?.profile && cache?.repos){renderData(cache.profile,cache.repos);byId('source-status').textContent='GitHub unavailable · showing cached public data.';}
    else byId('source-status').textContent='Live GitHub data unavailable (network or API rate limit). Featured projects remain available; unknown statistics are not estimated.';
  }
}
load();
