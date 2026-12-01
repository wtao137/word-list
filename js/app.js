import { loadAllData } from './core/data.js';
import { mountPartials } from './core/partials.js';
import { initPWA } from './ui/pwa.js';
import { initChrome } from './ui/chrome.js';
import { enhanceSelects } from './ui/selects.js';
import { createStorageManager } from './core/storage.js';
import { createAudioManager } from './core/audio.js';
import { normalizeQuery, createSearchEngine } from './core/search.js';
import { createReportSection, dl } from './sections/report.js';
import { installSearchClarity, installCuratedFilter, installSearchClear, installQueryUtilities } from './ui/search-tools.js';
import { createDialectSection } from './sections/dialect.js';
import { createPrepositionsSection } from './sections/prepositions.js';
import { createCollectionsSection } from './sections/collections.js';
import { createRootsSection } from './sections/roots.js';
import { createAnalyticsSection } from './sections/analytics.js';

(async () => {
'use strict';
const $ = id => document.getElementById(id);

initPWA();

const bootBar = $('lex-boot-bar');
const bootText = $('lex-boot-text');
const {
  words,
  editorial: EDITORIAL,
  dialectRows: DIALECT_ROWS,
  prepositions: PREPOSITIONS_DATA,
  learnerContent: LEARNER_DATA,
  morphology: MORPHOLOGY_DATA,
  semantics: SEMANTICS_DATA,
  editorialSupplements: EDITORIAL_SUPPS,
  senseRelations: SENSE_REL_DATA,
  partials: BUNDLED_PARTIALS
} = await loadAllData((loaded, total) => {
  if (bootBar) bootBar.style.width = `${Math.round((loaded / total) * 100)}%`;
  if (bootText) bootText.textContent = `正在加载离线词库分片 (${loaded} / ${total})…`;
});

await mountPartials($('lex-sections-mount'), BUNDLED_PARTIALS);

if (!EDITORIAL || EDITORIAL.version !== 'v424' || !EDITORIAL.pairs || !EDITORIAL.usage_examples || !Array.isArray(EDITORIAL.contrast_guides) || Object.keys(EDITORIAL.pairs).length < 3500) {
  throw new Error('双语词义数据未完整加载');
}

const lookup = new Map();
for (const w of words) lookup.set(w.word, w);
for (const w of EDITORIAL.supplemental_words || []) {
  if (!w.word || lookup.has(w.word) || !w.supplemental || !w.definition || !Number.isInteger(w.level) || w.level < 1 || w.level > 10) {
    throw new Error('Invalid supplemental headword: ' + w.word);
  }
  lookup.set(w.word, w);
  words.push(w);
}

const LEXICON_HEADWORD_FIXES = EDITORIAL_SUPPS.headwordFixes;
for (const [word, fix] of Object.entries(LEXICON_HEADWORD_FIXES)) {
  const w = lookup.get(word);
  if (w) Object.assign(w, fix);
}
const CHINESE_FORM_CORRECTIONS = EDITORIAL_SUPPS.chineseFormCorrections;
for (const [word, zh] of Object.entries(CHINESE_FORM_CORRECTIONS)) {
  const w = lookup.get(word);
  if (w) w.zh = zh;
}

const { gram: LEARN_GRAM, chunks: LEARN_CHUNKS, tone: LEARN_TONE, precisionLessons: PRECISION_LESSONS, precisionItems: PRECISION_ITEMS } = LEARNER_DATA;
const { rootGroups: ROOT_GROUPS, rootGuides: ROOT_GUIDES, morphCases: MORPH_CASES, derivationGroups: DERIVATION_GROUPS } = MORPHOLOGY_DATA;
const { semanticData: SEMANTIC_DATA, atlasData: ATLAS_DATA, atlasTopicLessons: ATLAS_TOPIC_LESSONS, semanticLessons: SEMANTIC_LESSONS, extendedContrasts: EXTENDED_CONTRASTS, semanticDeepGuides: SEMANTIC_DEEP_GUIDES } = SEMANTICS_DATA;
const { usageNotes: USAGE_NOTES, v30UsageExamples: V30_USAGE_EXAMPLES, senseFocus: SENSE_FOCUS, lex40Contrasts: LEX40_CONTRASTS } = EDITORIAL_SUPPS;
const { edges: senseRelationEdges, drills: senseRelationDrills, expressions: relationExpressionData, transfers: relationTransferData, retests: relationRetestData } = SENSE_REL_DATA;

let prepSection = null;
let dialectSection = null;
let storageMgr = null;
let audioMgr = null;
let collectionsSection = null;
let rootsSection = null;
let analyticsSection = null;
let reportSection = null;
let searchEngine = null;

function prepEntryPanel(w) { return prepSection ? prepSection.prepEntryPanel(w) : ''; }
function setPrepTab(t) { return prepSection?.setPrepTab(t); }
function dialectFor(word) { return dialectSection ? dialectSection.dialectFor(word) : []; }
function dialectText(r) { return dialectSection ? dialectSection.dialectText(r) : ''; }
function dialectMatches(w, q) { return dialectSection ? dialectSection.dialectMatches(w, q) : true; }
function dialectTypes(w) { return dialectSection ? dialectSection.dialectTypes(w) : []; }
function dialectMainSpelling(w) { return dialectSection ? dialectSection.dialectMainSpelling(w) : null; }
function dialectMini(w) { return dialectSection ? dialectSection.dialectMini(w) : ''; }
function dialectTag(w) { return dialectSection ? dialectSection.dialectTag(w) : ''; }
function dialectPanel(w) { return dialectSection ? dialectSection.dialectPanel(w) : ''; }
function renderDialect() { return dialectSection?.renderDialect(); }
const dialectByWord = { get: k => dialectSection ? dialectSection.dialectByWord.get(k) : undefined };
const dialectSearchIndex = { get: k => dialectSection ? dialectSection.dialectSearchIndex.get(k) : undefined };

function eventUID() { return storageMgr?.eventUID(); }
function validEventUID(v) { return storageMgr ? storageMgr.validEventUID(v) : false; }
function ledgerAuto(source, entry) { return storageMgr?.ledgerAuto(source, entry); }
function ledgerRows(source, events) { return storageMgr ? storageMgr.ledgerRows(source, events) : []; }
function ledgerTransaction(mode, run) { return storageMgr.ledgerTransaction(mode, run); }
function ledgerValidateRow(r, now) { return storageMgr.ledgerValidateRow(r, now); }
function ledgerWord(row) { return storageMgr.ledgerWord(row); }
function longProfileMerge(primary, archived) { return storageMgr.longProfileMerge(primary, archived); }
function longProfileRead(word, days, now) { return storageMgr.longProfileRead(word, days, now); }
function installArchives(capture) { return storageMgr.installArchives(capture); }
function installLedger() { return storageMgr.installLedger(); }
const LEDGER_LIMIT = 50000;



// English in Context · curated L2 learner companion
const learnAnchors=new Map();
for(const [kind,items] of [['patterns',LEARN_GRAM],['chunks',LEARN_CHUNKS]])for(const item of items){const key=item.word.toLowerCase();if(!learnAnchors.has(key))learnAnchors.set(key,{patterns:[],chunks:[]});learnAnchors.get(key)[kind].push(item)}
let learnTab='patterns',learnCategory='all',learnPage=1,learnPageCount=1,learnPageSize=12,learnPracticeType='mixed';
let learnDrillIndex=0,learnDrills=[],learnReveal=false,learnTyped='',learnAnswered=false;
let learnProgress={};try{learnProgress=JSON.parse(localStorage.getItem('lexicon-learner-progress-v19')||'{}')||{}}catch(e){learnProgress={}}
const learnEsc=(s)=>escapeHTML(String(s||''));
const academicEntriesByWord=new Map();
for(const item of EDITORIAL.academic_expressions||[])for(const word of new Set(item.words.split(' ').filter(Boolean))){if(!academicEntriesByWord.has(word))academicEntriesByWord.set(word,[]);academicEntriesByWord.get(word).push(item);}
function academicEntryPanel(word){const items=academicEntriesByWord.get(word)||[];if(!items.length)return '';return `<section class="reading-word-detail" data-surface="inset" aria-label="表达与构式"><div class="minor-title">表达与构式 · Expressions & constructions</div><div class="grid gap-2 min-w-0">${items.map(x=>`<div><strong class="text-sm">${escapeHTML(x.goal)}</strong><p lang="en" class="detail-text">${escapeHTML(x.pattern)}</p></div>`).join('')}<div class="reading-actions"><button type="button" class="lex-return-action" data-academic-word="${escapeHTML(word)}">搜索表达与构式 · ${items.length} 项直接关联 →</button></div></div></section>`}
function learnerEntryPanel(w){const m=learnAnchors.get(w.word.toLowerCase())||{patterns:[],chunks:[]};const practice=precisionWordMap.get(w.word.toLowerCase());if(!m.patterns.length&&!m.chunks.length&&!practice)return '';
 const g=m.patterns[0],c=m.chunks[0];const lines=[];if(practice)lines.push(`<div class="precision-learner-link"><button type="button" data-prec-word="${learnEsc(w.word)}">练习该词的语境用法 · ${practice.length} 题 →</button></div>`);
 if(g)lines.push(`<p><b>${learnEsc(g.category)}</b> · ${learnEsc(g.pattern)}<br><span>${learnEsc(g.why)}</span></p>`);
 if(c)lines.push(`<p><b>自然语块</b> · <i>${learnEsc(c.phrase)}</i> — ${learnEsc(c.zh)}</p>`);
 return `<div class="learner-focus"><h4>LEARN TO USE · 活用提示</h4>${lines.join('')}<button type="button" data-learn-anchor="${learnEsc(w.word)}">打开该词的句型与语块 →</button></div>`;
}
// v99: full-sentence choices test fidelity to the supplied facts, not grammar alone.
const academicChoiceItems=EDITORIAL.academic_choices||[];
const academicChoiceGuides=new Map((EDITORIAL.academic_expressions||[]).map(g=>[g.id,g]));
// Exact head-verb index, never substring search in translations or examples.
const coreVerbIndex=new Map();
for(const g of academicChoiceGuides.values()){
 const heads=g.core_verbs||(g.category.startsWith('短语动词 · ')?g.pattern.split(' / ').map(p=>p.trim().split(/\s+/)[0]):[]);
 for(const v of new Set(heads)){if(!coreVerbIndex.has(v))coreVerbIndex.set(v,new Set());coreVerbIndex.get(v).add(g.id)}
}
const expressionIntentIndex=new Map(Object.entries(EDITORIAL.expression_intents||{}).map(([k,ids])=>[k,new Set(ids)]));
let intentScope=null,intentMatches=[];
function intentReady(q,now=Date.now()){const p=learnProgress[q.id];return !p?.attempts||(Number(p.due)||0)<=now}
function intentPool(ids,mode){const set=new Set(ids);return mode==='choice'?academicChoiceItems.filter(q=>set.has(q.guide)):mode==='construction'?constructionDrills.filter(q=>set.has(q.guide)):paragraphDrills.filter(q=>set.has(q.guide)&&(mode!=='paragraph-free'||q.uncued))}
function intentCounts(ids,mode){const pool=intentPool(ids,mode),now=Date.now();return {total:pool.length,due:pool.filter(q=>learnProgress[q.id]?.attempts&&intentReady(q,now)).length,fresh:pool.filter(q=>!learnProgress[q.id]?.attempts).length}}
function renderIntentPanel(arr,intent){const host=$('learner-intent-panel');const show=learnTab==='academic'&&intent!=='all';host.classList.toggle('hidden',!show);intentMatches=show?arr.map(g=>g.id):[];if(!show){if(host.firstChild)host.replaceChildren();delete host.dataset.renderedMarkup;return}const ids=intentMatches;const choices=intentPool(ids,'choice').length;const modes=[['construction','句子表达'],['paragraph-free','无提示篇章'],['paragraph','全部篇章']];const markup=`<article class="learner-card" data-intent-panel="${learnEsc(intent)}"><span class="learner-card-kicker">INTENT PRACTICE · 专题训练</span><h3>${learnEsc(intent)}</h3><p>${ids.length} 组匹配构式 · 练习范围遵循当前搜索、类型、核心动词与表达意图筛选，不限于当前页。</p><div class="flex flex-wrap items-center gap-2"><button class="lex-return-action" data-intent-start="choice" type="button" ${choices?'':'disabled'}>表达辨析 · ${choices} 题 →</button>${modes.map(([mode,label])=>{const c=intentCounts(ids,mode);return `<button class="lex-return-action" data-intent-start="${mode}" type="button" ${c.due+c.fresh?'':'disabled'}>${label} · ${c.due} 到期 / ${c.fresh} 未学 →</button>`}).join('')}</div><p class="learner-small">辨析为本轮即时反馈，不计间隔复习；表达练习仅选取到期或未学题目，已安排在未来的题目不提前推进。</p></article>`;if(host.dataset.renderedMarkup!==markup){host.innerHTML=markup;host.dataset.renderedMarkup=markup;}}
function intentExamples(item,expanded=false){return item.register_examples?.length?`<details class="learner-small" ${expanded?'open':''}><summary class="text-sm font-semibold">表达方式与使用条件 · ${item.register_examples.length} 个示例</summary><div class="grid gap-3 mt-3">${item.register_examples.map(v=>`<div><span class="learner-card-kicker">${learnEsc(v.label)}</span><div lang="en" class="text-sm text-ink">${learnEsc(v.text)}</div><div class="text-sub">${learnEsc(v.note)}</div></div>`).join('')}</div></details>`:''}
function intentScroll(id,focusSelector){const el=$(id);if(!el)return;const header=document.querySelector('header.top');const offset=(header?.getBoundingClientRect().height||0)+12;window.scrollTo({top:Math.max(0,window.scrollY+el.getBoundingClientRect().top-offset),behavior:'instant'});el.querySelector(focusSelector)?.focus({preventScroll:true})}
function intentBanner(){$('academic-choice-category').disabled=intentScope?.mode==='choice';$('learner-drill-type').disabled=!!intentScope&&intentScope.mode!=='choice';$('learner-queue-filter').disabled=!!intentScope&&intentScope.mode!=='choice';for(const id of ['learner-intent-scope','academic-intent-scope']){const el=$(id);if(!el)continue;el.classList.toggle('hidden',!intentScope);el.innerHTML=intentScope?`<div class="flex flex-wrap items-center gap-2"><strong class="text-sm">专题：${learnEsc(intentScope.intent)} · ${intentScope.ids.length} 组构式</strong><button class="lex-return-action" type="button" data-intent-return="1">返回专题 →</button><button class="lex-return-action" type="button" data-intent-restart="1">专题新一轮</button></div>`:''}}
function intentReturn(){const scope=intentScope;if(!scope)return;setLearnTab('academic');$('learner-search').value=scope.query;learnCategory=scope.category;rootSyncSelect('learner-category',scope.category);rootSyncSelect('learner-intent',scope.intent);rootSyncSelect('learner-core-verb',scope.core);learnPage=scope.page||1;renderLearnerList();const host=$('learner-intent-panel'),button=host.querySelector(`[data-intent-start="${scope.mode}"]:enabled`)||host.querySelector('[data-intent-start]:enabled');intentScroll('learner-intent-panel','[data-intent-start]:enabled');button?button.focus({preventScroll:true}):$('learner-search').focus({preventScroll:true})}
function intentRound(){const scope=intentScope;if(!scope)return;const mode=scope.mode;if(mode==='choice'){const pool=intentPool(scope.ids,mode);if(!scope.remaining?.length)scope.remaining=acShuffle(pool.map(q=>q.id));const batch=new Set(scope.remaining.splice(0,8));acStart(pool.filter(q=>batch.has(q.id)));return}historyReset();learnPracticeType=mode;constructionGuide='';paragraphGuide='';constructionResult='';resetParagraph();const now=Date.now();const pool=intentPool(scope.ids,mode).filter(q=>intentReady(q,now));pool.sort((a,b)=>Number(!!learnProgress[b.id]?.attempts)-Number(!!learnProgress[a.id]?.attempts)||(Number(learnProgress[a.id]?.due)||0)-(Number(learnProgress[b.id]?.due)||0));learnDrills=pool.slice(0,mode==='construction'?12:4);learnDrillIndex=0;learnReveal=false;learnTyped='';learnAnswered=false;renderLearnerDrill()}
function intentOpen(mode){if(!['choice','construction','paragraph','paragraph-free'].includes(mode)||!intentMatches.length)return;const scope={ids:[...intentMatches],mode,intent:$('learner-intent').value,query:$('learner-search').value,category:learnCategory,core:$('learner-core-verb').value,page:learnPage};setLearnTab(mode==='choice'?'academic-choice':'practice');intentScope=scope;if(mode==='choice'){$('academic-choice-category').value='all'}else{rootSyncSelect('learner-drill-type',mode);rootSyncSelect('learner-queue-filter','normal')}intentRound();intentBanner();intentScroll(mode==='choice'?'academic-intent-scope':'learner-intent-scope','[data-intent-return]')}
function renderIntentFilter(){const el=$('learner-intent');el.classList.toggle('hidden',learnTab!=='academic');el.innerHTML='<option value="all">全部表达意图</option>'+[...expressionIntentIndex].map(([k,ids])=>`<option value="${learnEsc(k)}">${learnEsc(k)} · ${ids.size} 组</option>`).join('');el.value='all';}
function renderCoreVerbFilter(){const el=$('learner-core-verb');el.classList.toggle('hidden',learnTab!=='academic');el.innerHTML='<option value="all">全部核心动词</option>'+[...coreVerbIndex].sort(([a],[b])=>a.localeCompare(b)).map(([v,ids])=>`<option value="${learnEsc(v)}">${learnEsc(v)} · ${ids.size} 组</option>`).join('');el.value='all';}

let acRound=[],acIndex=0,acSelected=-1,acCorrect=0,acMissed=[];
function acShuffle(values){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function acStart(items=null){const cat=$('academic-choice-category').value;const pool=items??academicChoiceItems.filter(q=>cat==='all'||q.category===cat);acRound=acShuffle(pool).slice(0,8).map(q=>({q,order:acShuffle(q.options.map((_,i)=>i))}));acIndex=0;acSelected=-1;acCorrect=0;acMissed=[];acRender();$('academic-choice-content').querySelector('[data-ac-question], [data-ac-start]')?.focus({preventScroll:true})}
function acProgress(){const total=acRound.length,done=Math.min(total,acIndex+Number(acSelected>=0));return total?`<div class="sense-round-progress"><progress value="${done}" max="${total}" aria-label="本轮学术表达辨析进度"></progress><p class="text-sub text-sm" role="status">已完成 ${done} / ${total} · 准确 ${acCorrect} 题</p></div>`:''}
function acCanRestart(){return !acRound.length||acIndex>=acRound.length||(acIndex===0&&acSelected<0)||window.confirm('本轮尚未结束，是否放弃当前进度并开始新一轮？')}
function acNext(){if(acSelected<0||acIndex>=acRound.length)return false;acIndex++;acSelected=-1;acRender();$('academic-choice-content').querySelector('[data-ac-question], [data-ac-start]')?.focus({preventScroll:true});return true}
function acRender(){const host=$('academic-choice-content'),row=acRound[acIndex];if(!row){host.innerHTML=`<article class="precision-quizcard"><p class="precision-lesson-label">EXPRESSION PRECISION</p>${acProgress()}<h3>${acRound.length?'本轮完成':'准备开始'}</h3><p>${acRound.length?`本轮准确选择 ${acCorrect} / ${acRound.length} 题。`:'请选择主题并开始。'}</p><div class="precision-actions"><button class="precision-action" type="button" data-ac-start="1">新一轮</button>${acMissed.length?`<button class="precision-outline" type="button" data-ac-retry="1">重练本轮错题（${acMissed.length}）</button>`:''}<button type="button" class="precision-outline" data-ac-guide="all">返回表达与构式</button></div></article>`;return}
 const {q,order}=row,answered=acSelected>=0;const guide=academicChoiceGuides.get(q.guide);
 host.innerHTML=`<article class="precision-quizcard" data-ac-id="${learnEsc(q.id)}"><div class="precision-questiontop"><span>${learnEsc(q.category)}</span><span>第 ${acIndex+1} / ${acRound.length} 题</span></div>${acProgress()}<h3 tabindex="-1" data-ac-question>哪一句最准确地反映给定事实？</h3><p class="precision-stem">${learnEsc(q.stem)}</p><div class="grid gap-2" role="group" aria-label="选择最准确的完整句子">${order.map((n,i)=>`<button type="button" class="precision-option ${answered?(n===0?'correct':n===acSelected?'incorrect':''):''}" data-ac-option="${n}" ${answered?'disabled':''}><span class="precision-option-letter">${String.fromCharCode(65+i)}</span><span><span lang="en">${learnEsc(q.options[n].text)}</span>${answered&&n===0?'<strong> · 正确答案</strong>':answered&&n===acSelected?'<strong> · 你的选择</strong>':''}</span></button>`).join('')}</div>${answered?`<div class="precision-explanation" role="status"><strong>${acSelected===0?'选择准确':'参考答案：'+String.fromCharCode(65+order.indexOf(0))}</strong>${order.map((n,i)=>`<p><b>${String.fromCharCode(65+i)} · ${n===0?'符合事实':'不符合题设'}</b> — ${learnEsc(q.options[n].why)}</p>`).join('')}</div><div class="precision-actions"><button class="precision-action" type="button" data-ac-next="1">${acIndex+1===acRound.length?'查看本轮结果':'下一题 →'}</button>${guide?`<button class="precision-outline" type="button" data-ac-guide="${learnEsc(q.guide)}">查看对应表达指南</button>`:''}</div>`:'<p class="precision-footnote">请以题设为准，而非选择看起来最正式或最复杂的句子。支持数字键选择选项。</p>'}</article>`;
}
function acChoose(n){const row=acRound[acIndex];if(!row||acSelected>=0||!Number.isInteger(n)||!row.order.includes(n))return false;acSelected=n;if(n===0)acCorrect++;else acMissed.push(row.q);acRender();$('academic-choice-content').querySelector('[data-ac-next]')?.focus({preventScroll:true});return true}
function acOpen(id){const q=academicChoiceItems.find(x=>x.guide===id);if(!q)return;setLearnTab('academic-choice');$('academic-choice-category').value=q.category;acStart([q]);$('academic-choice-pane').scrollIntoView({block:'start',behavior:'instant'})}
function acGuide(id){const g=academicChoiceGuides.get(id);$('learner-search').value=g?.goal||'';setLearnTab('academic');if(g){learnCategory=g.category;$('learner-category').value=g.category;renderLearnerList(true)}$('learner-list-pane').scrollIntoView({block:'start',behavior:'instant'})}
const familyDirectory=(EDITORIAL.word_family_guides||[]).map(g=>({...g,category:EDITORIAL.family_categories[g.id],searchText:[g.id,g.title,g.summary,...g.members.flatMap(m=>[m.word,m.pos,m.note])].join(' ')})).sort((a,b)=>a.id.localeCompare(b.id));
const networksByFamily=new Map(familyDirectory.map(g=>{const members=new Set([g.id,...g.members.map(m=>m.word)]);return [g.id,(EDITORIAL.semantic_networks||[]).filter(n=>members.has(n.anchor)||n.edges.some(e=>members.has(e.word)))]}));
function familyNetworkLinks(id){const links=networksByFamily.get(id)||[];return links.length?`<div class="grid gap-1 mt-3"><span class="text-sub text-sm">相关语义网络</span><div class="reading-actions">${links.map(n=>`<button type="button" class="lex-return-action" data-network-open="${learnEsc(n.id)}">${networkFamilyOrigin?.family===id&&networkFamilyOrigin.network===n.id?"返回原语义网络 · ":""}${learnEsc(n.title)} ↗</button>`).join('')}</div></div>`:''}
const transformationDirectory=(EDITORIAL.transformation_guides||[]).map(g=>({...g,searchText:g.drills.flatMap(q=>[q.source,q.target,q.model,q.note]).join(" ")}));
const familyTransformIndex=new Map();for(const g of transformationDirectory)for(const id of g.families||[]){if(!familyTransformIndex.has(id))familyTransformIndex.set(id,[]);familyTransformIndex.get(id).push(g)}
function familyTransformLinks(id){return (familyTransformIndex.get(id)||[]).map(g=>`<button type="button" class="lex-return-action" data-family-start="${learnEsc(g.id)}">双向改写 · ${g.drills.length} 题 →</button>`).join('')}
let rewriteDirectoryReturn=null;
let familyNetworkReturn=null;
let networkFamilyOrigin=null;
function returnFamilyNetwork(id){const saved=familyNetworkReturn;if(!saved||saved.network!==id)return false;familyNetworkReturn=null;navigate("learner");$("learner-search").value=saved.query;setLearnTab("families");learnCategory=saved.category;rootSyncSelect("learner-category",learnCategory);rootSyncSelect("learner-task-state",saved.taskState||"all");learnPage=saved.page;renderLearnerList();const card=[...$("learner-items").querySelectorAll("[data-family-id]")].find(c=>c.dataset.familyId===saved.family);const button=card&&[...card.querySelectorAll("[data-network-open]")].find(b=>b.dataset.networkOpen===id);if(button){button.scrollIntoView({block:"center",behavior:"instant"});button.focus({preventScroll:true})}else{$("learner-search").scrollIntoView({block:"center",behavior:"instant"});$("learner-search").focus({preventScroll:true})}return true;}
function familyDirectoryOpen(id=''){const saved=section==='learner'&&learnTab==='practice'&&rewriteDirectoryReturn?.guide===id?rewriteDirectoryReturn:null;rewriteDirectoryReturn=null;navigate('learner');$('learner-search').value=saved?saved.query:id;setLearnTab(saved?saved.tab:id.startsWith('transform-')?'transforms':'families');if(saved){learnCategory=saved.category;rootSyncSelect('learner-category',learnCategory);rootSyncSelect('learner-task-state',saved.taskState||'all');learnPage=saved.page;renderLearnerList();const button=[...$('learner-items').querySelectorAll('[data-family-start]')].find(b=>b.dataset.familyStart===id);if(button){button.scrollIntoView({block:'nearest',behavior:'instant'});button.focus({preventScroll:true});return}$('learner-search').focus({preventScroll:true})}$('learner-list-pane').scrollIntoView({block:'start',behavior:'instant'});if(id){const button=[...$('learner-items').querySelectorAll('[data-family-start]')].find(b=>b.dataset.familyStart===id);if(button){button.scrollIntoView({block:'center',behavior:'instant'});button.focus({preventScroll:true})}}}
function learnerRecords(){return learnTab==='transforms'?transformationDirectory:learnTab==='families'?familyDirectory:learnTab==='academic'?(EDITORIAL.academic_expressions||[]):learnTab==='patterns'?LEARN_GRAM:learnTab==='chunks'?LEARN_CHUNKS:LEARN_TONE}
function renderLearnerCategory(){const arr=learnerRecords();const cats=[...new Set(arr.map(x=>x.category))];const sel=$('learner-category');const old=learnCategory;
sel.innerHTML='<option value="all">全部类型</option>'+cats.map(x=>`<option value="${learnEsc(x)}">${learnEsc(x)}</option>`).join('');learnCategory=cats.includes(old)?old:'all';sel.value=learnCategory;
}
function learnerCard(item,expanded=false){if(learnTab==='transforms'){const due=item.drills.filter(q=>learnProgress[q.id]&&(learnProgress[q.id].due||0)<=Date.now()).length,unseen=item.drills.filter(q=>!learnProgress[q.id]).length;return `<article class="learner-card" data-transform-id="${learnEsc(item.id)}"><span class="learner-card-kicker">${learnEsc(item.category)}</span><h3>${learnEsc(item.title)}</h3><p>${learnEsc(item.summary)}</p><div class="learner-example" lang="en">${learnEsc(item.example)}</div><div class="learner-small"><strong>转换原则</strong><p>${learnEsc(item.note)}</p></div><div class="reading-actions mt-3"><span class="text-sub text-sm">${item.drills.length} 题 · ${due} 到期 · ${unseen} 未学</span><button type="button" class="lex-return-action" data-family-start="${learnEsc(item.id)}">句法转换练习${$('learner-task-state').value==='all'?'':` · ${item.drills.filter(q=>learnerTaskState(q.id,Date.now())===$('learner-task-state').value).length} 道匹配题`} →</button></div></article>`}if(learnTab==='families'){const q=EDITORIAL.family_rewrites[item.id],p=learnProgress['family-rewrite:'+item.id],status=!p?'尚未练习':(p.due||0)<=Date.now()?'已到期':'已安排复习';return `<article class="learner-card" data-family-id="${learnEsc(item.id)}"><span class="learner-card-kicker">${learnEsc(item.category)} · ${status}</span><h3 lang="en">${learnEsc(item.id)}</h3><div class="text-sm font-semibold text-ink">${learnEsc(item.title)}</div><p>${learnEsc(item.summary)}</p><div class="grid gap-2">${item.members.map(m=>`<div><div class="flex flex-wrap items-center gap-2">${lookup.has(m.word)?`<button type="button" class="lex-return-action" data-lword="${learnEsc(m.word)}" lang="en">${learnEsc(m.word)} ↗</button>`:`<strong lang="en" class="text-ink">${learnEsc(m.word)}</strong>`}<span class="text-sub text-sm">${learnEsc(m.pos)}${lookup.has(m.word)?'':' · 补充形式'}</span></div><p class="text-sm">${learnEsc(m.note)}</p></div>`).join('')}</div>${q||familyTransformIndex.has(item.id)?`<div class="reading-actions mt-3">${q?`<button class="lex-return-action" type="button" data-family-start="${learnEsc(item.id)}">句式改写 →</button>`:''}${familyTransformLinks(item.id)}</div>`:''}${familyNetworkLinks(item.id)}</article>`}if(learnTab==='academic')return `<article class="learner-card" data-academic-id="${learnEsc(item.id)}"><span class="learner-card-kicker">${learnEsc(item.category)}</span><h3>${learnEsc(item.goal)}</h3><div class="learner-phrase" lang="en">${learnEsc(item.pattern)}</div><div class="learner-example" lang="en">${learnEsc(item.example)}</div><p>${learnEsc(item.zh)}</p><div class="learner-small"><strong>使用条件 · Usage</strong><p>${learnEsc(item.tip)}</p></div>${intentExamples(item,expanded)}<div class="grid gap-2"><div class="flex flex-wrap gap-2">${item.words.split(' ').filter(w=>lookup.has(w)).map(w=>`<button class="lex-return-action" type="button" data-lword="${learnEsc(w)}" lang="en">${learnEsc(w)} ↗</button>`).join('')}</div>${academicChoiceItems.some(q=>q.guide===item.id)?`<div class="reading-actions"><button type="button" class="lex-return-action" data-ac-open="${learnEsc(item.id)}">表达辨析 →</button>${constructionDrills.some(q=>q.guide===item.id)?`<button type="button" class="lex-return-action" data-construction-open="${learnEsc(item.id)}">主动表达 →</button>`:''}${paragraphDrills.some(q=>q.guide===item.id)?`<button type="button" class="lex-return-action" data-paragraph-open="${learnEsc(item.id)}">篇章表达 →</button>`:''}</div>`:''}</div></article>`;
if(learnTab==='patterns'){
 return `<article class="learner-card"><span class="learner-card-kicker">${learnEsc(item.category)}</span><h3>${learnEsc(item.word)}</h3><div class="learner-compare"><div><small>避免直译</small><p>${learnEsc(item.avoid)}</p></div><div class="learner-good"><small>推荐表达</small><p>${learnEsc(item.prefer)}</p></div></div><p>${learnEsc(item.why)}</p><div class="learner-small">常见结构 · ${learnEsc(item.pattern)}</div>${lookup.has(item.word)?`<button class="learner-mini-link" type="button" data-lword="${learnEsc(item.word)}">查看 ${learnEsc(item.word)} 的完整词条 ↗</button>`:''}</article>`;
}
if(learnTab==='chunks')return `<article class="learner-card"><span class="learner-card-kicker">${learnEsc(item.category)} · ${learnEsc(item.register)}</span><div class="learner-phrase">${learnEsc(item.phrase)}</div><h3 class="learner-card-translation">${learnEsc(item.zh)}</h3><div class="learner-example">${learnEsc(item.example)}</div><p>${learnEsc(item.tip)}</p>${lookup.has(item.word)?`<button class="learner-mini-link" type="button" data-lword="${learnEsc(item.word)}">查看词条 ${learnEsc(item.word)} ↗</button>`:''}</article>`;
return `<article class="learner-card"><span class="learner-card-kicker">${learnEsc(item.category)} · ${learnEsc(item.tone)}</span><h3>${learnEsc(item.goal)}</h3><div class="learner-compare"><div><small>偏直白</small><p>${learnEsc(item.direct)}</p></div><div class="learner-good"><small>更自然</small><p>${learnEsc(item.natural)}</p></div></div><p>${learnEsc(item.why)}</p></article>`;
}
const learnerSearchIndex=new WeakMap();
function learnerCardTaskIds(item){return learnTab==='families'?(EDITORIAL.family_rewrites[item.id]?['family-rewrite:'+item.id]:[]):learnTab==='transforms'?item.drills.map(q=>q.id):[]}
function learnerTaskState(id,now){const p=learnProgress[id];return !p?'new':(p.due||0)<=now?'due':'scheduled'}
let learnerLastQuery=null;
function learnerSearchText(item){if(!learnerSearchIndex.has(item)){const flatten=v=>v==null?[]:typeof v==='object'?Object.values(v).flatMap(flatten):[String(v)];learnerSearchIndex.set(item,normalizeQuery(flatten(item).join(' ')))}return learnerSearchIndex.get(item)}
let learnerStaticScope=null;
function learnerScopedRecords(records,tab,tokens,cat,core,intent){
 const key=JSON.stringify([tab,tokens,cat,core,intent]);
 if(learnerStaticScope?.records===records&&learnerStaticScope.key===key)return learnerStaticScope;
 const keywordMatches=x=>!tokens.length||tokens.every(t=>learnerSearchText(x).includes(t));
 const matches=records.filter(keywordMatches);
 const scoped=matches.filter(x=>(intent==='all'||expressionIntentIndex.get(intent)?.has(x.id))&&(cat==='all'||x.category===cat)&&(core==='all'||coreVerbIndex.get(core)?.has(x.id)));
 return learnerStaticScope={records,key,matches,scoped};
}
function learnerText(host,value){if(host.textContent!==value)host.textContent=value;}
let learnerRenderedMarkup=null,learnerRenderedFirst=null,learnerRenderedCount=0,learnerRenderedTab=null;
function renderLearnerList(reset=false){if(reset)learnPage=1;if(learnTab==='practice'||learnTab==='precision'||learnTab==='academic-choice')return;
learnerLastQuery=$('learner-search').value;const tokens=[...new Set(normalizeQuery(learnerLastQuery).split(/[\s,;、，；]+/).filter(Boolean))],q=tokens.join(' ');const cat=learnCategory;
const core=learnTab==='academic'?$('learner-core-verb').value:'all';
const intent=learnTab==='academic'?$('learner-intent').value:'all';
const taskFilter=$('learner-task-state').value,taskNow=Date.now();const taskMatches=x=>taskFilter==='all'||learnerCardTaskIds(x).some(id=>learnerTaskState(id,taskNow)===taskFilter);const records=learnerRecords();const {matches,scoped}=learnerScopedRecords(records,learnTab,tokens,cat,core,intent);const arr=scoped.filter(taskMatches);const taskRecoverCount=!arr.length&&taskFilter!=='all'?scoped.length:0;const recoverCount=!arr.length&&(cat!=='all'||core!=='all'||intent!=='all'||taskFilter!=='all')?matches.length:0;
// Put focused comparisons first, preserving the original order within each group.
if(intent!=='all')arr.sort((a,b)=>Number(b.category==='表达意图 · 跨构式辨析')-Number(a.category==='表达意图 · 跨构式辨析'));
if(learnTab==='families'&&q){const rank=x=>x.id===q?3:tokens.includes(x.id)?2:x.members.some(m=>tokens.includes(m.word))?1:0;arr.sort((a,b)=>rank(b)-rank(a))}
renderIntentPanel(arr,intent);
const scope=$('learner-scope-progress');const ids=arr.flatMap(learnerCardTaskIds);const now=Date.now(),seen=ids.filter(id=>learnProgress[id]),due=seen.filter(id=>(learnProgress[id].due||0)<=now).length;scope.classList.toggle('hidden',!ids.length);learnerText(scope,ids.length?`当前结果（卡片内全部题目） · ${learnTab==='families'?'词族改写':'句法转换'} ${ids.length} 题 · ${ids.length-seen.length} 未练 · ${due} 到期 · ${seen.length-due} 已安排复习`:'');

const total=learnPageCount=Math.max(1,Math.ceil(arr.length/learnPageSize));learnPage=Math.min(Math.max(learnPage,1),total);
const items=arr.slice((learnPage-1)*learnPageSize,learnPage*learnPageSize);
const host=$('learner-items');host.classList.toggle('items-start',learnTab==='academic');const markup=items.length?items.map(x=>learnerCard(x,arr.length===1)).join(''):`<div class="learner-empty"><p>${recoverCount?(q?'关键词匹配到学习内容，但不符合当前筛选。':'当前筛选组合没有匹配内容。'):'没有匹配的学习内容，请尝试其他关键词或类型。'}</p><div class="reading-actions mt-3">${taskRecoverCount?`<button type="button" class="lex-return-action" data-learn-clear="task">仅取消复习状态筛选 · ${taskRecoverCount} 项</button>`:''}${recoverCount&&(!taskRecoverCount||recoverCount!==taskRecoverCount)?`<button type="button" class="lex-return-action" data-learn-clear="filters">${q?'保留关键词，清除筛选':'清除筛选'} · ${recoverCount} 项</button>`:''}${q?'<button type="button" class="lex-return-action" data-learn-clear="query">仅清除关键词</button>':''}${cat!=='all'||core!=='all'||intent!=='all'||taskFilter!=='all'?'<button type="button" class="lex-return-action" data-learn-clear="all">清除全部筛选</button>':''}</div></div>`;
if(learnerRenderedTab!==learnTab||learnerRenderedMarkup!==markup||host.firstElementChild!==learnerRenderedFirst||host.childElementCount!==learnerRenderedCount){host.innerHTML=markup;host.querySelectorAll('article.learner-card').forEach(card=>card.tabIndex=-1);learnerRenderedMarkup=markup;learnerRenderedFirst=host.firstElementChild;learnerRenderedCount=host.childElementCount;learnerRenderedTab=learnTab;}learnerText($('learner-results'),arr.length?`${arr.length} 项 · 第 ${learnPage}/${total} 页`:'0 项 · 无匹配结果');
const pagerMarkup=total>1?`<button data-learn-page="prev" ${learnPage===1?'disabled':''}>上一页</button><span>第 ${learnPage} / ${total} 页</span><button data-learn-page="next" ${learnPage===total?'disabled':''}>下一页</button>`:'';const pager=$('learner-pages');if(pager.dataset.renderedMarkup!==pagerMarkup){pager.innerHTML=pagerMarkup;pager.dataset.renderedMarkup=pagerMarkup;}
}
function setLearnTab(tab){if(tab!=='practice')rewriteDirectoryReturn=null;clearReadingTransfer();historyInterrupt();if(intentScope){if(intentScope.mode==='choice'){acRound=[];acIndex=0;acSelected=-1;acMissed=[]}else{learnDrills=[];learnDrillIndex=0;learnReveal=false;learnTyped='';constructionResult='';resetParagraph()}}intentScope=null;intentBanner();learnTab=tab;learnCategory='all';learnPage=1;const taskSelect=$('learner-task-state');taskSelect.classList.toggle('hidden',!['families','transforms'].includes(tab));rootSyncSelect('learner-task-state','all');renderCoreVerbFilter();renderIntentFilter();
 const hint=$('learner-list-pane').querySelector('.lex-query-heading small');if(hint)hint.textContent=tab==='transforms'?'词性转换、句法重组与语义保留':tab==='families'?'词族成员、词性、搭配与中文说明':tab==='academic'?'按表达意图、核心动词与构式类型探索':'句型、词组与语气表达';
 document.querySelectorAll('[data-ltab]').forEach(b=>{const on=b.dataset.ltab===tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on))});
 $('learner-list-pane').classList.toggle('hidden',tab==='practice'||tab==='precision'||tab==='academic-choice');$('academic-choice-pane').classList.toggle('hidden',tab!=='academic-choice');$('learner-practice-pane').classList.toggle('hidden',tab!=='practice');$('precision-page').classList.toggle('hidden',tab!=='precision');
 if(tab==='academic-choice'){if(!acRound.length)acStart();else acRender()}else if(tab==='precision'){precisionShowStats();precisionRenderGuide()}else if(tab==='practice'){if(!learnDrills.length)buildLearnDrills();renderLearnerDrill()}else{renderLearnerCategory();renderLearnerList(true)}
}
function openLearnerAnchor(word){navigate('learner');$('learner-search').value=word;
 const m=learnAnchors.get(word.toLowerCase());setLearnTab(m?.patterns?.length?'patterns':'chunks');
 $('learner-search').value=word;renderLearnerList(true);
 $('learner-page').scrollIntoView({block:'start',behavior:'smooth'});
}
function normalizeLearnerAnswer(text){return String(text||'').toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/[^a-z0-9'\s-]/g,'').replace(/\s+/g,' ').trim()}
function allLearnDrills(){const e=LEARN_GRAM.filter(x=>x.category!=='语用与语域').map((x,i)=>({id:'g'+i,type:'edit',word:x.word,title:'改写句子，使它更自然、符合常用语法。',prompt:x.avoid,answer:x.prefer,explain:x.why}));
 const p=LEARN_CHUNKS.map((x,i)=>({id:'c'+i,type:'phrase',word:x.word,title:'看到中文提示，尝试自己写出英语语块。',prompt:x.zh,answer:x.phrase,explain:x.tip,example:x.example}));return e.concat(p)}
const constructionDrills=(EDITORIAL.construction_production||[]).map(q=>({...q,type:'construction',title:'根据中文情境，主动写出完整英文句子。'}));
const paragraphDrills=(EDITORIAL.paragraph_production||[]).map(q=>({...q,type:'paragraph'}));
const rewriteDrills=familyDirectory.filter(g=>EDITORIAL.family_rewrites[g.id]).map(g=>{const q=EDITORIAL.family_rewrites[g.id];return {id:'family-rewrite:'+g.id,type:'rewrite',guide:g.id,title:'使用 '+q.target+' 改写句子',prompt:q.source,focus:q.target,answer:q.model,explain:q.note,checks:['使用指定词形，词性与句法位置恰当。','保留原句的事实、语气和限定条件。','搭配与语法自然；已对照参考表达及解析。']}});
rewriteDrills.push(...transformationDirectory.flatMap(g=>g.drills.map(q=>({id:q.id,type:'rewrite',guide:g.id,title:q.uncued?q.target:'按要求改写：'+q.target,prompt:q.source,focus:q.focus||q.target,answer:q.model,explain:q.note,uncued:!!q.uncued,checks:q.checks||['满足指定词形或句法要求。','保留原句的施事、时态、事实与限定条件。','搭配与语法自然；已对照参考表达及解析。']}))));
const learnAllDrills=allLearnDrills().concat(constructionDrills,paragraphDrills,rewriteDrills);
const selfReviewType=q=>['paragraph','rewrite'].includes(q?.type);
function openRewrite(id,exact='',taskFilter='all'){rewriteDirectoryReturn=null;const pool=rewriteDrills.filter(q=>q.guide===id&&(!exact||q.id===exact)&&(taskFilter==='all'||learnerTaskState(q.id,Date.now())===taskFilter));if(!pool.length)return;navigate('learner');setLearnTab('practice');$('learner-drill-type').value='rewrite';rootSyncSelect('learner-queue-filter','normal');learnPracticeType='rewrite';paragraphGuide=id;learnDrills=pool;learnDrillIndex=0;learnReveal=false;learnTyped='';resetParagraph();renderLearnerDrill();$('learner-practice-pane').scrollIntoView({block:'start',behavior:'instant'})}
let paragraphGuide='',paragraphChecks=[],paragraphAttempt=false;
function resetParagraph(){paragraphChecks=[];paragraphAttempt=false}
function openParagraph(id,exact=''){const pool=paragraphDrills.filter(q=>q.guide===id&&(!exact||q.id===exact));if(!pool.length)return;setLearnTab('practice');$('learner-drill-type').value='paragraph';rootSyncSelect('learner-queue-filter','normal');learnPracticeType='paragraph';paragraphGuide=id;learnDrills=pool;learnDrillIndex=0;learnReveal=false;learnTyped='';resetParagraph();renderLearnerDrill();$('learner-practice-pane').scrollIntoView({block:'start',behavior:'instant'})}
function paragraphCanGrade(){return paragraphAttempt&&paragraphChecks.length===learnDrills[learnDrillIndex]?.checks.length&&paragraphChecks.every(Boolean)}
function paragraphGrade(level){const q=learnDrills[learnDrillIndex];if(!selfReviewType(q)||!learnReveal||![0,1,2].includes(level))return;const grade=paragraphCanGrade()?Math.max(0,Math.min(2,level)):0;const p=learnProgress[q.id]||{};const now=Date.now();const next={...learnProgress,[q.id]:{...p,attempts:(Number(p.attempts)||0)+1,last:now,due:now+[1,3,7][grade]*86400000,grade,lastResult:paragraphAttempt?'self-reviewed':'revealed',selfReviewed:(Number(p.selfReviewed)||0)+(paragraphAttempt?1:0)}};if(!learnerSave(next))return;historyRecord(q.type,q.id,paragraphAttempt?(grade===0?"self-hard":"self-reviewed"):"revealed");learnDrillIndex++;learnReveal=false;learnTyped='';resetParagraph();renderLearnerDrill()}
function learnerSubmittedAnswer(value){const text=String(value??'');return `<div class="reading-submitted-answer"><p class="text-sub text-sm">你的作答</p>${text.trim()?`<p lang="en">${learnEsc(text)}</p>`:'<p class="text-sub text-sm">未填写答案</p>'}</div>`;}
function focusLearnerFeedback(){const node=$('learner-drill').querySelector('.learner-feedback');if(node){node.tabIndex=-1;revealReadingNode(node,true);}}
function paragraphCheckSummary(q){return `已核对 ${q.checks.filter((_,i)=>paragraphChecks[i]===true).length} / ${q.checks.length} 项`;}
function paragraphChecklist(q){const items=q.checks.map((c,i)=>paragraphAttempt?`<label class="flex items-start gap-2"><input type="checkbox" data-paragraph-check="${i}" ${paragraphChecks[i]?'checked':''}/><span>${learnEsc(c)}</span></label>`:`<li>${learnEsc(c)}</li>`).join('');return paragraphAttempt?`<div class="learner-small"><strong>内容自查（非自动评分）</strong><p data-paragraph-check-summary role="status">${paragraphCheckSummary(q)}</p><div class="grid gap-2 mt-3">${items}</div></div>`:`<div class="learner-small"><strong>下次练习的检查要点</strong><ul class="reading-reference-alternates">${items}</ul></div>`;}
function updateParagraphCheck(host,target){const q=learnDrills[learnDrillIndex];if(!selfReviewType(q)||!learnReveal||!paragraphAttempt||target?.dataset?.paragraphCheck===undefined)return false;const i=Number(target.dataset.paragraphCheck);if(!Number.isInteger(i)||i<0||i>=q.checks.length||host.querySelector(`[data-paragraph-check="${i}"]`)!==target)return false;const root=target.closest('[data-paragraph-id],[data-rewrite-id]');if(!root||(root.dataset.paragraphId||root.dataset.rewriteId)!==q.id)return false;paragraphChecks[i]=!!target.checked;const summary=host.querySelector('[data-paragraph-check-summary]'),text=paragraphCheckSummary(q);if(summary&&summary.textContent!==text)summary.textContent=text;host.querySelectorAll('[data-lgrade="1"],[data-lgrade="2"]').forEach(b=>b.disabled=!paragraphCanGrade());return true;}
function renderParagraph(q){const freeRewrite=learnPracticeType==='rewrite-free',rewrite=freeRewrite||learnPracticeType==='rewrite'||q?.type==='rewrite',pool=intentScope?intentPool(intentScope.ids,intentScope.mode):rewrite?(freeRewrite?rewriteDrills.filter(q=>q.uncued):rewriteDrills):learnPracticeType==='paragraph-free'?paragraphDrills.filter(q=>q.uncued):paragraphDrills,name=rewrite?(freeRewrite?'无提示短表达':'词族与句式改写'):learnPracticeType==='paragraph-free'?'无提示篇章':'篇章',back=rewrite?'data-family-directory':'data-ac-guide';const pending=pool.filter(x=>!learnProgress[x.id]||(learnProgress[x.id].due||0)<=Date.now()).length;$('learner-quiz-stats').textContent=paragraphGuide?`本轮 ${learnDrills.length} 题 · 已处理 ${Math.min(learnDrillIndex,learnDrills.length)} 题 · 剩余 ${Math.max(0,learnDrills.length-learnDrillIndex)} 题`:`${name} ${pool.length} 题 · ${pending} 道待练（含未学）`;const host=$('learner-drill');if(!q){host.innerHTML=`<div class="learner-practice-main"><h3>${learnDrills.length?'已完成本轮'+name+'练习':'目前没有到期或未学的'+name+'题'}</h3><p>根据自查结果安排复习，而非自动评分。</p><div class="learner-practice-actions">${paragraphGuide?`<button class="learner-primary" ${back}="${learnEsc(paragraphGuide)}">返回对应指南</button>`:'<button class="learner-primary" data-lrestart="1">重新选题</button>'}</div></div>`;return}
 host.innerHTML=`<div class="learner-practice-main" ${rewrite?'data-rewrite-id':'data-paragraph-id'}="${learnEsc(q.id)}"><div class="learner-tasktype">${rewrite?(q.uncued?'意图迁移 · 无指定词汇':q.guide.startsWith('transform-')?'句式转换':'词族改写'):q.uncued?'自由表达 · 无词汇提示':'段落写作'} · ${learnDrillIndex+1} / ${learnDrills.length}</div><div class="learner-prompt">${learnEsc(q.title)}</div><div class="learner-example learner-prompt-example">${learnEsc(q.prompt)}</div><div class="learner-small learner-drill-instruction">${rewrite?(q.uncued?'根据表达意图写一至两句英文，自主选择词汇和句法；提交后再查看参考表达。':'按指定词形或句法要求写一个完整句子，尽量保留原意。'):q.uncued?'用 3–5 句英文独立表达，不要求使用指定词汇；提交后再对照参考表达。':'用 3–5 句英文组织一个连贯段落。建议使用：'+learnEsc(q.focus)+'。'} 不自动判断语法或写作质量。</div>${learnReveal?learnerSubmittedAnswer(learnTyped):`<textarea id="learner-answer" rows="${rewrite?3:6}" spellcheck="false" aria-label="${rewrite?'输入英文改写':'输入英文段落'}" placeholder="${rewrite?'在这里写下你的改写句子…':'在这里写下你的段落…'}">${learnEsc(learnTyped)}</textarea>`}${!learnReveal?`<div class="learner-practice-actions"><button class="learner-primary" data-lcheck="1">提交并自查</button><button class="learner-secondary" data-lreveal="1">直接查看示例</button></div>`:`<div class="learner-feedback"><b>${rewrite?'参考改写': '参考段落'} · ${paragraphAttempt?'请自行比较':'未提交独立写作'}</b><p class="learner-example" lang="en">${learnEsc(q.answer)}</p>${q.uncued?`<p class="learner-small"><strong>可参考的表达（非必需）</strong> · ${learnEsc(q.focus)}</p>`:''}${q.explain?`<p>${learnEsc(q.explain)}</p>`:''}${paragraphChecklist(q)}<p class="learner-grade-note">${paragraphAttempt?'逐项核对自己的表达；全部符合后才可选择较长复习间隔。':'只查看示例，明天再次尝试。'} 自查不是语法评分。</p><div class="learner-grades"><button data-lgrade="0">明天复习</button>${paragraphAttempt?`<button data-lgrade="1" ${paragraphCanGrade()?'':'disabled'}>有点犹豫 · 3 天后</button><button data-lgrade="2" ${paragraphCanGrade()?'':'disabled'}>能独立表达 · 7 天后</button>`:''}</div></div>`}<div class="reading-actions"><button class="lex-return-action" ${back}="${learnEsc(q.guide)}">返回对应${rewrite?(q.guide.startsWith('transform-')?'专题':'词族'):'篇章'}指南</button></div></div>`;
}
let constructionGuide='',constructionResult='';
function constructionNormalize(text){return String(text||'').normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/[–—‑]/g,'-').trim().replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim()}
function openConstruction(id){const pool=constructionDrills.filter(q=>q.guide===id);if(!pool.length)return;setLearnTab('practice');$('learner-drill-type').value='construction';rootSyncSelect('learner-queue-filter','normal');learnPracticeType='construction';constructionGuide=id;learnDrills=pool;learnDrillIndex=0;learnReveal=false;learnTyped='';constructionResult='';renderLearnerDrill();$('learner-practice-pane').scrollIntoView({block:'start',behavior:'instant'})}
function constructionGrade(level){const q=learnDrills[learnDrillIndex];if(q?.type!=='construction'||!learnReveal||!constructionResult||![0,1,2].includes(level))return;const matched=constructionResult==='matched';const grade=matched?Math.max(0,Math.min(2,level)):0;const p=learnProgress[q.id]||{};const now=Date.now();const next={...learnProgress,[q.id]:{attempts:(Number(p.attempts)||0)+1,last:now,due:now+[1,3,7][grade]*86400000,grade,lastResult:constructionResult,independentMatches:(Number(p.independentMatches)||0)+(matched?1:0)}};
 if(!learnerSave(next))return;historyRecord(q.type,q.id,constructionResult);learnDrillIndex++;learnReveal=false;learnTyped='';constructionResult='';renderLearnerDrill();}
function renderConstructionDrill(q){const p=learnProgress[q.id]||{},guide=academicChoiceGuides.get(q.guide);const result=constructionResult;const matched=result==='matched',reference=matched?q.accepted.find(a=>constructionNormalize(a)===constructionNormalize(learnTyped))||q.answer:q.answer,alternates=q.accepted.filter(a=>constructionNormalize(a)!==constructionNormalize(reference));const labels={matched:'独立匹配成功',unmatched:'未匹配预设表达（不等于语法错误）',revealed:'参考答案（未独立作答）'};
 $('learner-drill').innerHTML=`<div class="learner-practice-main" data-construction-id="${learnEsc(q.id)}"><div class="learner-tasktype">构式表达 · ${learnDrillIndex+1} / ${learnDrills.length}</div><div class="learner-prompt">${learnEsc(q.title)}</div><div class="learner-example learner-prompt-example">${learnEsc(q.prompt)}</div><div class="learner-small learner-drill-instruction">不提供英文选项。请使用指定构式表达完整含义。${p.attempts?' · 此题已练 '+p.attempts+' 次':''}</div>${learnReveal?learnerSubmittedAnswer(learnTyped):`<textarea id="learner-answer" spellcheck="false" aria-label="输入完整英文句子" placeholder="在这里输入完整英文句子…">${learnEsc(learnTyped)}</textarea><div class="learner-practice-actions"><button class="learner-primary" data-lcheck="1">核对表达</button><button class="learner-secondary" data-lreveal="1">查看参考答案</button>${guide?`<button class="lex-return-action" type="button" data-ac-guide="${learnEsc(q.guide)}">返回对应构式指南</button>`:''}</div>`}${learnReveal?`<div class="learner-feedback" role="status"><b>${labels[result]}</b><div class="learner-phrase learner-answer-large" lang="en">${learnEsc(reference)}</div>${alternates.length?`<p class="text-sub text-sm">其他已收录表达：</p><ul class="reading-reference-alternates" lang="en">${alternates.map(a=>`<li>${learnEsc(a)}</li>`).join('')}</ul>`:''}<p>${learnEsc(q.explain)}</p><div class="learner-grade-note">${matched?'根据实际回忆难度安排下次复习。':'仅对预设表达进行匹配；其他合理表达可能未被收录。本题安排明天再练，不计独立匹配。'}</div><div class="learner-grades"><button data-lgrade="0">${matched?'还不熟悉 · 明天复习':'明天复习 · 下一题'}</button>${matched?'<button data-lgrade="1">有点犹豫 · 3 天后</button><button data-lgrade="2">能独立使用 · 7 天后</button>':''}</div></div>${guide?`<div class="reading-actions"><button class="lex-return-action" type="button" data-ac-guide="${learnEsc(q.guide)}">返回对应构式指南</button></div>`:''}`:''}</div>`;
}
function buildLearnDrills(){rewriteDirectoryReturn=null;clearReadingTransfer();historyReset();const now=Date.now();const mode=$('learner-drill-type').value;learnPracticeType=mode;constructionGuide='';constructionResult='';paragraphGuide='';resetParagraph();
 const filter=$('learner-queue-filter').value;
 let pool=learnAllDrills.filter(q=>{if(!(mode==='mixed'?!selfReviewType(q):mode==='paragraph-free'?q.type==='paragraph'&&q.uncued:mode==='rewrite-free'?q.type==='rewrite'&&q.uncued:q.type===mode))return false;const p=learnProgress[q.id];if(filter==='due')return !!p?.attempts&&(Number(p.due)||0)<=now;if(filter==='new')return !p?.attempts;return !['construction','paragraph','rewrite'].includes(q.type)||!p||(p.due||0)<=now});
 // Prioritize due and missed items; shuffle equal-priority items to avoid a rigid first-page loop.
 if(filter==='due')pool=orderedDue(pool,mode==='paragraph-free'?'paragraph':mode==='rewrite-free'?'rewrite':mode,q=>learnProgress[q.id],q=>q.id,now);else pool=pool.map(q=>({q,weight:!learnProgress[q.id]?2:(learnProgress[q.id].due||0)<=now?3:0,random:Math.random()})).sort((a,b)=>b.weight-a.weight||a.random-b.random).map(x=>x.q);
 learnDrills=pool.slice(0,cappedRound(Math.min(['paragraph','paragraph-free'].includes(mode)?4:['rewrite','rewrite-free'].includes(mode)?8:20,pool.length)));learnDrillIndex=0;learnReveal=false;learnTyped='';learnAnswered=false;
 renderLearnerDrill();}
function renderLearnerDrill(){learnerRoundUI();const q=learnDrills[learnDrillIndex];if(q)historyBegin(q.type,q.id);const now=Date.now();if(['paragraph','paragraph-free','rewrite','rewrite-free'].includes(learnPracticeType)||selfReviewType(q)){renderParagraph(q);return}if(learnPracticeType==='construction'||q?.type==='construction'){const pool=intentScope?intentPool(intentScope.ids,'construction'):constructionDrills,pending=pool.filter(x=>!learnProgress[x.id]||(learnProgress[x.id].due||0)<=now).length;$('learner-quiz-stats').textContent=`构式 ${pool.length} 题 · ${pending} 道待练（含未学）`;if(!q){$('learner-drill').innerHTML=`<div class="learner-practice-main"><h3>${learnDrills.length?'已完成本轮构式练习':'目前没有到期或未学的构式题'}</h3><p>按到期日期安排后续练习；也可以从构式指南主动重练指定题目。</p><div class="learner-practice-actions"><button class="learner-primary" data-lrestart="1">重新选题</button>${constructionGuide?`<button class="learner-secondary" data-ac-guide="${learnEsc(constructionGuide)}">返回对应指南</button>`:''}</div></div>`;return}renderConstructionDrill(q);return}if(!q){$('learner-drill').innerHTML='<div class="learner-practice-main"><h3>已完成本轮练习</h3><p>你可以重新练习，或切换题型巩固薄弱环节。</p><div class="learner-practice-actions"><button class="learner-primary" data-lrestart="1">开始下一轮</button></div></div>';return}
 const p=learnProgress[q.id]||{};
 $('learner-quiz-stats').textContent=`共 ${learnAllDrills.length} 道 · 已练 ${Object.keys(learnProgress).length} 道`;
 $('learner-drill').innerHTML=`<div class="learner-practice-main" data-learner-task-id="${learnEsc(q.id)}"><div class="learner-tasktype">${q.type==='edit'?'句子改错':'语块回忆'} · ${learnDrillIndex+1} / ${learnDrills.length}</div><div class="learner-prompt">${learnEsc(q.title)}</div><div class="learner-example learner-prompt-example">${learnEsc(q.prompt)}</div><div class="learner-small learner-drill-instruction">${q.type==='edit'?'输入一个自然、准确的完整句子。':'只写最贴切的英语语块，不必写完整句子。'}${p.attempts?' · 此题已经练习 '+p.attempts+' 次':''}</div>${learnReveal?learnerSubmittedAnswer(learnTyped):`<textarea id="learner-answer" spellcheck="false" aria-label="输入你的英语答案" placeholder="在这里输入…">${learnEsc(learnTyped)}</textarea><div class="learner-practice-actions"><button class="learner-primary" data-lcheck="1">核对参考答案</button><button class="learner-secondary" data-lreveal="1">查看参考答案</button></div>`}${learnReveal?`<div class="learner-feedback"><b>${!learnAnswered?'参考答案（未独立提交）':normalizeLearnerAnswer(learnTyped)===normalizeLearnerAnswer(q.answer)?'与示例答案一致':'参考答案（并非唯一解）'}</b><div class="learner-phrase learner-answer-large" lang="en">${learnEsc(q.answer)}</div><p>${learnEsc(q.explain)}</p>${q.example?`<p class="learner-example" lang="en">${learnEsc(q.example)}</p>`:''}<div class="learner-grade-note">根据自己能否主动写出正确表达，选择复习间隔。</div><div class="learner-grades"><button data-lgrade="0">${learnAnswered?'还不会 · 明天复习':'明天复习'}</button>${learnAnswered?'<button data-lgrade="1">有点犹豫 · 3 天后</button><button data-lgrade="2">能独立使用 · 7 天后</button>':''}</div><div class="reading-actions"><button class="lex-return-action" data-lnext="1">暂不掌握 · 下一题 →</button></div></div>`:''}</div>`;
}
function learnerActionIsCurrent(button,q){if(!q||!button||button.disabled||learnTab!=='practice'||section!=='learner')return false;const host=$('learner-drill'),root=button.closest('.learner-practice-main');if(!host||!root||host.querySelector('.learner-practice-main')!==root||!root.contains(button))return false;const key=selfReviewType(q)?(q.type==='rewrite'?'rewriteId':'paragraphId'):q.type==='construction'?'constructionId':'learnerTaskId';return root.dataset[key]===q.id;}
function learnerShowSaveError(message){const node=$('learner-save-status');node.textContent=message;node.tabIndex=-1;revealReadingNode(node,true);}
function learnerSave(next){try{localStorage.setItem('lexicon-learner-progress-v19',JSON.stringify(next))}catch(e){learnerShowSaveError('本次作答未保存，当前内容已保留，请重新选择复习间隔。');return false}learnProgress=next;$('learner-save-status').textContent='';return true}
function learnerRoundUI(){const total=learnDrills.length,done=Math.min(total,learnDrillIndex),bar=$('learner-round-progress');bar.max=Math.max(1,total);bar.value=done;bar.hidden=!total;$('learner-round-label').textContent=total?`本轮已保存 ${done} / ${total} 题`:'';$('learner-save-status').textContent='';}
function gradeLearner(level,skip=false){const q=learnDrills[learnDrillIndex];if(!q||!learnReveal||![0,1,2].includes(level))return;if(selfReviewType(q)){paragraphGrade(level);return}if(q.type==='construction'){constructionGrade(level);return}const grade=learnAnswered&&!skip?level:0,days=[1,3,7][grade],now=Date.now(),p=learnProgress[q.id]||{},result=skip?'skipped':!learnAnswered?'revealed':['self-hard','self-good','self-easy'][grade];const next={...learnProgress,[q.id]:{...p,attempts:(Number(p.attempts)||0)+1,last:now,due:now+days*86400000,grade,lastResult:result}};if(!learnerSave(next))return;historyRecord(q.type,q.id,result);learnDrillIndex++;learnReveal=false;learnTyped='';learnAnswered=false;renderLearnerDrill();}
function installLearner(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-family-start],[data-family-directory]');if(!b||b.closest('#learner-page'))return;if(b.dataset.familyStart!==undefined)openRewrite(b.dataset.familyStart);else {const n=section==='reading'&&b.closest('#reading-network-content')?networksByLesson.get(readingLessons[readingIndex]?.id):null;networkFamilyOrigin=n?{network:n.id,family:b.dataset.familyDirectory,previous:familyNetworkReturn}:null;familyDirectoryOpen(b.dataset.familyDirectory)}});
 $('academic-choice-content').addEventListener('keydown',e=>{if(learnTab!=='academic-choice'||e.isComposing||e.keyCode===229||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;const row=acRound[acIndex];if(!row)return;if(acSelected<0&&/^[1-9]$/.test(e.key)){const n=row.order[Number(e.key)-1];if(n!==undefined){e.preventDefault();acChoose(n)}}else if(acSelected>=0&&e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();acNext()}});
 const acCat=$('academic-choice-category');for(const cat of new Set(academicChoiceItems.map(x=>x.category))){const o=document.createElement('option');o.value=cat;o.textContent=cat;acCat.append(o)}
 $('learner-grammar-count').textContent=LEARN_GRAM.length;$('learner-chunk-count').textContent=LEARN_CHUNKS.length;$('learner-drill-count').textContent=learnAllDrills.length;
 document.querySelectorAll('[data-ltab]').forEach(b=>b.addEventListener('click',()=>setLearnTab(b.dataset.ltab)));
 $('learner-task-state').addEventListener('change',()=>renderLearnerList(true));$('learner-intent').addEventListener('change',()=>renderLearnerList(true));$('learner-core-verb').addEventListener('change',()=>renderLearnerList(true));const learnerSearch=$('learner-search');let learnerComposing=false;const refreshLearnerQuery=()=>{if(learnerLastQuery===learnerSearch.value)return;renderLearnerList(true)};learnerSearch.addEventListener('compositionstart',()=>{learnerComposing=true});learnerSearch.addEventListener('compositionend',()=>{learnerComposing=false;refreshLearnerQuery()});learnerSearch.addEventListener('input',e=>{if(learnerComposing||e.isComposing)return;refreshLearnerQuery()});$('learner-category').addEventListener('change',e=>{learnCategory=e.target.value;renderLearnerList(true)});
 const learnerCards=()=>[...$('learner-items').querySelectorAll('article.learner-card')];const focusLearnerCard=card=>{if(!card)return;card.focus({preventScroll:true});const offset=(document.querySelector('header.top')?.getBoundingClientRect().height||0)+12;window.scrollTo({top:Math.max(0,window.scrollY+card.getBoundingClientRect().top-offset),behavior:'instant'})};learnerSearch.addEventListener('keydown',e=>{if(learnerComposing||e.isComposing||e.keyCode===229||!['Enter','ArrowDown'].includes(e.key))return;const first=learnerCards()[0];if(first){e.preventDefault();focusLearnerCard(first)}});$('learner-items').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();learnerSearch.focus();return}const cards=learnerCards(),i=cards.indexOf(e.target);if(i<0||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowDown'&&i===cards.length-1&&learnPage<learnPageCount){learnPage++;renderLearnerList();focusLearnerCard(learnerCards()[0]);return}if(e.key==='ArrowUp'&&i===0&&learnPage>1){learnPage--;renderLearnerList();focusLearnerCard(learnerCards().at(-1));return}const n=e.key==='Home'?0:e.key==='End'?cards.length-1:e.key==='ArrowDown'?Math.min(cards.length-1,i+1):Math.max(0,i-1);focusLearnerCard(cards[n])});
 $('learner-queue-filter').addEventListener('change',()=>{intentScope=null;intentBanner();buildLearnDrills()});$('learner-drill-type').addEventListener('change',()=>{intentScope=null;intentBanner();buildLearnDrills()});$('learner-restart').addEventListener('click',()=>intentScope?intentRound():buildLearnDrills());
 $('learner-drill').addEventListener('input',e=>{if(selfReviewType(learnDrills[learnDrillIndex])&&!learnReveal&&e.target.id==='learner-answer')learnTyped=e.target.value});
 $('learner-drill').addEventListener('change',e=>updateParagraphCheck(e.currentTarget,e.target));
 $('learner-page').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.learnClear){if(b.dataset.learnClear==='task'){rootSyncSelect('learner-task-state','all');renderLearnerList(true);$('learner-search').focus();return}if(b.dataset.learnClear!=='filters')$('learner-search').value='';if(b.dataset.learnClear!=='query'){learnCategory='all';rootSyncSelect('learner-category','all');rootSyncSelect('learner-core-verb','all');rootSyncSelect('learner-intent','all');rootSyncSelect('learner-task-state','all')}renderLearnerList(true);$('learner-search').focus();return}
 if(b.dataset.learnPage){const direction=b.dataset.learnPage;learnPage+=direction==='next'?1:-1;renderLearnerList();const first=learnerCards()[0];if(first)focusLearnerCard(first);else learnerSearch.focus();return}
 if(b.dataset.acOpen!==undefined){acOpen(b.dataset.acOpen);return}
 if(b.dataset.familyStart!==undefined){e.stopPropagation();const snapshot=['families','transforms'].includes(learnTab)?{guide:b.dataset.familyStart,tab:learnTab,query:$('learner-search').value,category:learnCategory,page:learnPage,taskState:$('learner-task-state').value}:null;openRewrite(b.dataset.familyStart,'',snapshot?.tab==='transforms'?snapshot.taskState:'all');rewriteDirectoryReturn=snapshot;return}
 if(b.dataset.familyDirectory!==undefined){e.stopPropagation();familyDirectoryOpen(b.dataset.familyDirectory);return}
 if(b.dataset.paragraphOpen!==undefined){openParagraph(b.dataset.paragraphOpen);return}
 if(b.dataset.constructionOpen!==undefined){openConstruction(b.dataset.constructionOpen);return}
 if(b.dataset.intentStart!==undefined){intentOpen(b.dataset.intentStart);return}
 if(b.dataset.intentReturn!==undefined){intentReturn();return}
 if(b.dataset.intentRestart!==undefined){if(intentScope?.mode!=='choice'||acCanRestart())intentRound();return}
 if(b.dataset.acStart!==undefined){if(!acCanRestart())return;if(intentScope?.mode==='choice')intentRound();else acStart();return}
 if(b.dataset.acRetry!==undefined){if(acIndex>=acRound.length&&acMissed.length)acStart([...acMissed]);return}
 if(b.dataset.acOption!==undefined){acChoose(Number(b.dataset.acOption));return}
 if(b.dataset.acNext!==undefined){acNext();return}
 if(b.dataset.acGuide!==undefined){if(intentScope&&b.dataset.acGuide==='all')intentReturn();else acGuide(b.dataset.acGuide);return}
 if(b.dataset.lword){const card=b.closest('[data-family-id]');if(learnTab==='families'&&card){e.stopPropagation();familyToDictionary(card.dataset.familyId,b.dataset.lword);return}if(['academic','patterns','chunks'].includes(learnTab)&&b.closest('#learner-items')){e.stopPropagation();learnerToDictionary(b);return}openLinkedWord(b.dataset.lword);}
 if(b.dataset.lcheck!==undefined||b.dataset.lreveal!==undefined){const q=learnDrills[learnDrillIndex];if(learnReveal||!learnerActionIsCurrent(b,q))return;const ta=$('learner-answer');learnTyped=ta?.value||'';const attempt=b.dataset.lcheck!==undefined;if(attempt&&!expressionHasInput(learnTyped)){$('learner-save-status').textContent='请先输入英文表达。';ta?.focus();return}learnAnswered=attempt;if(selfReviewType(q)){if(b.dataset.lcheck!==undefined&&!learnTyped){ta?.focus();return}paragraphAttempt=b.dataset.lcheck!==undefined;paragraphChecks=q.checks.map(()=>false);learnReveal=true;renderLearnerDrill();focusLearnerFeedback();return}if(q?.type==='construction'){if(b.dataset.lcheck!==undefined&&!learnTyped){ta?.focus();return}constructionResult=b.dataset.lreveal!==undefined?'revealed':q.accepted.some(a=>constructionNormalize(a)===constructionNormalize(learnTyped))?'matched':'unmatched';}learnReveal=true;renderLearnerDrill();focusLearnerFeedback();}
 if(b.dataset.lnext!==undefined){const q=learnDrills[learnDrillIndex];if(!learnerActionIsCurrent(b,q)||['construction','paragraph','rewrite'].includes(q.type))return;gradeLearner(0,true)}
 if(b.dataset.lgrade!==undefined&&learnerActionIsCurrent(b,learnDrills[learnDrillIndex]))gradeLearner(Number(b.dataset.lgrade));
 if(b.dataset.lrestart!==undefined){if(intentScope)intentRound();else buildLearnDrills();}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('[data-academic-word]');if(!b)return;e.stopPropagation();navigate('learner');setLearnTab('academic');const input=$('learner-search');input.value=b.dataset.academicWord;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:true});$('learner-list-pane').scrollIntoView({block:'start',behavior:'instant'})},true);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-learn-anchor]');if(!b)return;e.stopPropagation();openLearnerAnchor(b.dataset.learnAnchor)},true);
}
let learnerFirstVisit=true;function enterLearner(){if(learnerFirstVisit){learnerFirstVisit=false;setLearnTab(learnTab)}else renderLearnerList()}

/* v20 · Practical English progression, all material embedded offline. */
const precisionWordMap=new Map();
PRECISION_ITEMS.forEach((q,i)=>{q.id='ctx20-'+(i+1);const k=q.word.toLowerCase();if(!precisionWordMap.has(k))precisionWordMap.set(k,[]);precisionWordMap.get(k).push(q)});
const precisionTopics=PRECISION_LESSONS.map(x=>x.topic);
const precisionEsc=(s)=>escapeHTML(String(s??''));
const precisionStoreKey='lexicon-context-progress-v20';
let precisionProgress={};try{const r=JSON.parse(localStorage.getItem(precisionStoreKey)||'{}');if(r&&typeof r==='object'&&!Array.isArray(r))precisionProgress=r}catch(e){}
let precisionTopic='动词句型',precisionView='guide',precisionMode='all',precisionQueue=[],precisionIndex=0,precisionAnswered=false,precisionSelected=-1,precisionCorrect=0,precisionTestAnchor='',precisionOrders=new Map(),precisionPending=-1;
const precisionGet=q=>precisionProgress[q.id]||{};
const precisionDue=(q,now=Date.now())=>{const p=precisionGet(q);return p.attempts>0&&(p.due||0)<=now};
function precisionStats(){let done=0,correct=0,due=0,wrong=0;const now=Date.now();for(const q of PRECISION_ITEMS){const p=precisionGet(q);if(p.attempts){done++;correct+=p.correct||0;if(precisionDue(q,now))due++;if(p.lastCorrect===false)wrong++;}}return{done,correct,due,wrong,total:PRECISION_ITEMS.length}}
function precisionSave(){try{localStorage.setItem(precisionStoreKey,JSON.stringify(precisionProgress))}catch(e){return false}precisionShowStats();return true}
function precisionShowStats(){let s=precisionStats();const el=$('precision-stat');if(el)el.innerHTML=`<span><strong>${s.total}</strong> 情境题</span><span><strong>${s.done}</strong> 已练</span><span><strong>${s.due}</strong> 待复习</span><span><strong>${s.wrong}</strong> 最近错题</span>`}
function precisionSetView(next){historyInterrupt();precisionView=next;for(const [id,mode] of [['precision-guide','guide'],['precision-quiz','quiz'],['precision-tracks','track'],['precision-recall','recall']])$(id).classList.toggle('hidden',next!==mode);document.querySelectorAll('[data-precision-view]').forEach(b=>{const on=b.dataset.precisionView===next;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});if(next==='guide')precisionRenderGuide();else if(next==='quiz')precisionRenderQuiz();else if(next==='track')v21TrackRender();else if(next==='recall')v21RecallRender()}
function precisionChooseTopic(next){if(!precisionTopics.includes(next))return;precisionTopic=next;precisionRenderGuide()}
function precisionRenderGuide(){const target=$('precision-guide');if(!target)return;const l=PRECISION_LESSONS.find(x=>x.topic===precisionTopic)||PRECISION_LESSONS[0];const wordExamples=PRECISION_ITEMS.filter(x=>x.topic===l.topic).map(x=>x.word);const uniq=[...new Set(wordExamples)].filter(x=>lookup.has(x)).slice(0,10);
 const modules=PRECISION_LESSONS.map(x=>{let n=PRECISION_ITEMS.filter(q=>q.topic===x.topic).length;let done=PRECISION_ITEMS.filter(q=>q.topic===x.topic&&precisionGet(q).attempts).length;return `<button type="button" class="precision-topic ${x.topic===l.topic?'active':''}" data-prec-topic="${precisionEsc(x.topic)}"><span>${precisionEsc(x.en)}</span><strong>${precisionEsc(x.topic)}</strong><small>${done}/${n} · 已练</small></button>`}).join('');
 target.innerHTML=`<div class="precision-topics" aria-label="学习主题">${modules}</div><article class="precision-lesson"><div class="precision-lesson-label">主题精读</div><h3>${precisionEsc(l.topic)}<span lang="en">${precisionEsc(l.en)}</span></h3><p class="precision-lead">${precisionEsc(l.summary)}</p><div class="precision-lesson-columns"><div><h4>选择表达时要注意</h4><ol>${l.rules.map(r=>`<li>${precisionEsc(r)}</li>`).join('')}</ol></div><div><h4>语境例句</h4>${l.examples.map(e=>`<p class="precision-model" lang="en">${precisionEsc(e)}</p>`).join('')}<p class="precision-trap"><b>常见误区</b> ${precisionEsc(l.pitfall)}</p></div></div><div class="precision-lesson-end"><p><b>学习目标：</b>${precisionEsc(l.goal)}</p><button class="precision-action" type="button" data-prec-start-topic="${precisionEsc(l.topic)}">练习本主题的 10 道题 <span aria-hidden="true">→</span></button></div>${uniq.length?`<div class="precision-wordlinks"><span>相关词条</span>${uniq.map(w=>`<button type="button" data-prec-linked="${precisionEsc(w)}">${precisionEsc(w)}</button>`).join('')}</div>`:''}</article>`}
function precisionCandidates(topic,mode){const now=Date.now();return PRECISION_ITEMS.filter(q=>(topic==='all'||q.topic===topic)&&(mode==='all'||mode==='new'&&!precisionGet(q).attempts||mode==='due'&&precisionDue(q,now)||mode==='wrong'&&precisionGet(q).lastCorrect===false));}
function precisionHash(str){let h=2166136261;for(const c of str){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0}
function precisionChoices(q){if(!precisionOrders.has(q.id))precisionOrders.set(q.id,acShuffle([q.answer,q.w1,q.w2,q.w3].map((v,i)=>({text:v,index:i}))));return precisionOrders.get(q.id);}
function precisionRoundProgress(){const n=precisionQueue.length,done=Math.min(n,precisionIndex+Number(precisionAnswered));return n?`<div class="sense-round-progress"><progress value="${done}" max="${n}" aria-label="本轮语境测验进度"></progress><p class="text-sub text-sm" role="status">已完成 ${done} / ${n} · 答对 ${precisionCorrect} 题</p></div>`:'';}
function precisionBegin(topic='all',mode='all',anchor=''){historyReset();precisionMode=mode;precisionOrders=new Map();precisionPending=-1;precisionAnswered=false;precisionSelected=-1;precisionCorrect=0;const candidates=precisionCandidates(topic,mode);if(!candidates.length){precisionQueue=[];precisionIndex=0;precisionTestAnchor='';precisionSetView('quiz');return}
 const today=Math.floor(Date.now()/86400000);const arr=mode==='due'?orderedDue(candidates,'context-choice',precisionGet,q=>q.id):candidates.slice().sort((a,b)=>{const pa=precisionGet(a),pb=precisionGet(b);const weight=x=>x.attempts===undefined?0:x.lastCorrect===false?-4:(x.due||0)<=Date.now()?-3:2;return weight(pa)-weight(pb)||precisionHash(a.id+today)-precisionHash(b.id+today)});if(anchor)arr.sort((a,b)=>(a.word===anchor?-1:0)-(b.word===anchor?-1:0));
 precisionQueue=arr.slice(0,cappedRound(Math.min(20,arr.length)));precisionIndex=0;precisionCorrect=0;precisionAnswered=false;precisionSelected=-1;precisionTestAnchor=anchor;
 rootSyncSelect('precision-filter-topic',topic);rootSyncSelect('precision-filter-mode',mode);precisionSetView('quiz');}
function precisionRenderQuiz(){if(!precisionAnswered&&precisionQueue[precisionIndex])historyBegin("context-choice",precisionQueue[precisionIndex].id);const area=$('precision-quiz-content');if(!area)return;const q=precisionQueue[precisionIndex];if(!q){const s=precisionStats();area.innerHTML=`<div class="precision-quizcard"><p class="precision-lesson-label">语境测验</p>${precisionRoundProgress()}<h3>${precisionIndex?'本轮练习完成':'没有符合条件的题目'}</h3><p>${precisionIndex?`本轮答对 ${precisionCorrect} / ${precisionIndex} 题。错误的题目已经进入复习队列。`:'试试切换“全部题目”或其他主题。'}</p><div class="precision-actions"><button type="button" class="precision-action" data-prec-restart="all">全部题目重新练习</button><button type="button" class="precision-outline" data-prec-restart="wrong">练习最近错题（${s.wrong}）</button><button type="button" class="precision-outline" data-prec-guide="1">返回主题精读</button></div></div>`;return}
 const opts=precisionChoices(q);const p=precisionGet(q);
 area.innerHTML=`<article class="precision-quizcard"><div class="precision-questiontop"><span>${precisionEsc(q.topic)} · ${precisionIndex+1} / ${precisionQueue.length}</span><span>${p.attempts?`已练 ${p.attempts} 次`:'首次练习'}</span></div>${precisionRoundProgress()}<h3 tabindex="-1" data-prec-question>选择最贴合语境的表达</h3><p class="precision-stem" lang="en">${precisionEsc(q.stem).replace(/___/g,'<strong class="precision-blank">______</strong>')}</p><div class="precision-options" role="group" aria-label="选择答案">${opts.map((o,i)=>{let cl=precisionAnswered?(o.index===0?'correct':i===precisionSelected?'incorrect':''):'';return `<button type="button" class="precision-option ${cl}" data-prec-answer="${i}" ${precisionAnswered?'disabled':''} ${precisionPending===i?'aria-describedby="precision-save-failure"':''}><span class="precision-option-letter">${String.fromCharCode(65+i)}</span><span>${precisionEsc(o.text)}</span></button>`}).join('')}</div>${precisionAnswered?`<div class="precision-explanation" role="status"><strong>${opts[precisionSelected]?.index===0?'答对了':'正确答案：'+precisionEsc(q.answer)}</strong>${opts[precisionSelected]?.index!==0?`<p>你的选择：${precisionEsc(opts[precisionSelected]?.text||'')}</p>`:''}<p lang="en">${precisionEsc(q.stem.replace(/___/g,q.answer))}</p><p>${precisionEsc(q.explain)}</p><span>记忆线索：${precisionEsc(q.takeaway)}</span></div><div class="precision-actions"><button type="button" class="precision-action" data-prec-next="1">${precisionIndex+1===precisionQueue.length?'查看本轮结果':'下一题 →'}</button>${lookup.has(q.word)?`<button type="button" class="precision-outline" data-prec-linked="${precisionEsc(q.word)}">查阅完整词条</button>`:''}</div>`:`${precisionPending>=0?`<p id="precision-save-failure" class="precision-footnote" role="alert">本次作答未保存，未计入成绩。你的选择：${precisionEsc(opts[precisionPending]?.text||'')}。请重新选择或重试。</p><div class="precision-actions"><button class="precision-action" type="button" data-prec-answer="${precisionPending}">重试保存</button></div>`:''}<p class="precision-footnote">选择后显示答案解析。支持数字键 1–4。</p>`}</article>`}
function precisionAnswer(index){if(precisionAnswered)return false;const q=precisionQueue[precisionIndex];if(!q)return false;const choices=precisionChoices(q);if(!Number.isInteger(index)||index<0||index>=choices.length)return false;const correct=choices[index].index===0,p=precisionGet(q),streak=correct?(p.streak||0)+1:0,days=correct?[1,3,7,14,30][Math.min(streak,5)-1]:1,previous=precisionProgress[q.id],now=Date.now();
 precisionProgress[q.id]={attempts:(p.attempts||0)+1,correct:(p.correct||0)+(correct?1:0),streak,lastCorrect:correct,due:now+days*86400000,lastAt:now};if(!precisionSave()){if(previous===undefined)delete precisionProgress[q.id];else precisionProgress[q.id]=previous;precisionPending=index;precisionRenderQuiz();$('precision-quiz-content').querySelector('#precision-save-failure + button')?.focus({preventScroll:true});return false;}precisionPending=-1;if(correct)precisionCorrect++;precisionAnswered=true;precisionSelected=index;historyRecord("context-choice",q.id,correct?"correct":"wrong");precisionRenderQuiz();$('precision-quiz-content').querySelector('[data-prec-next]')?.focus({preventScroll:true});return true;}
function precisionNext(){if(!precisionAnswered||precisionIndex>=precisionQueue.length)return false;precisionIndex++;precisionAnswered=false;precisionSelected=-1;precisionPending=-1;precisionRenderQuiz();$('precision-quiz-content').querySelector('[data-prec-question], [data-prec-restart]')?.focus({preventScroll:true});return true;}
function precisionOpenWord(word){navigate('learner');setLearnTab('precision');precisionBegin('all','all',word);$('precision-page').scrollIntoView({behavior:'smooth',block:'start'});}
function precisionExport(){const data={app:'Lexicon',version:20,type:'context-practice',exportedAt:new Date().toISOString(),progress:precisionProgress};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='Lexicon-context-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function precisionInstall(){const el=$('precision-page');if(!el)return;
 el.addEventListener('click',e=>{const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.precTopic!==undefined){precisionChooseTopic(btn.dataset.precTopic);return}
 if(btn.dataset.precStartTopic!==undefined){precisionBegin(btn.dataset.precStartTopic,'all');return}
 if(btn.dataset.precisionView!==undefined){precisionSetView(btn.dataset.precisionView);return}
 if(btn.dataset.precBegin!==undefined){precisionBegin($('precision-filter-topic').value,$('precision-filter-mode').value);return}
 if(btn.dataset.precAnswer!==undefined){precisionAnswer(Number(btn.dataset.precAnswer));return}
 if(btn.dataset.precNext!==undefined){precisionNext();return}
 if(btn.dataset.precGuide!==undefined){precisionSetView('guide');return}
 if(btn.dataset.precRestart!==undefined){precisionBegin('all',btn.dataset.precRestart);return}
 if(btn.dataset.precLinked!==undefined){openLinkedWord(btn.dataset.precLinked);return}
 if(btn.dataset.precExport!==undefined){precisionExport();return}
 if(btn.dataset.precImport!==undefined){$('precision-import-file').click();return}
 });
 $('precision-import-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;const data=JSON.parse(await file.text());if(data.type!=='context-practice'||!data.progress||typeof data.progress!=='object'||Array.isArray(data.progress))throw Error('格式不符');const clean={};for(const [id,p] of Object.entries(data.progress)){if(!/^ctx20-\d+$/.test(id)||!p||typeof p!=='object')continue;const attempts=Math.min(10000,Math.max(0,Number(p.attempts)||0));const due=Math.max(0,Number(p.due)||0);clean[id]={attempts,correct:Math.max(0,Number(p.correct)||0),streak:Math.max(0,Number(p.streak)||0),lastCorrect:p.lastCorrect===true,due,lastAt:Number(p.lastAt)||0};}const previous=precisionProgress;precisionProgress=clean;if(!precisionSave()){precisionProgress=previous;toast('导入未保存，原有记录已保留');return;}precisionRenderGuide();toast('语境练习记录已导入')}catch(err){toast('导入失败：文件格式不正确')}finally{e.target.value=''}});
 document.addEventListener('click',e=>{const a=e.target.closest('[data-prec-word]');if(!a)return;e.stopPropagation();precisionOpenWord(a.dataset.precWord)},true);
 document.addEventListener('keydown',e=>{if(section!=='learner'||learnTab!=='precision'||precisionView!=='quiz')return;if(e.isComposing||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable=true]'))return;if(!precisionAnswered&&/^[1-4]$/.test(e.key)){e.preventDefault();precisionAnswer(Number(e.key)-1)}else if(precisionAnswered&&e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();precisionNext()}});
}

/* v21 learning paths and answer-first retrieval, no external service required. */
const V21_TRACKS=[
 {name:'日常交流',icon:'✦',en:'Everyday fluency',intro:'听懂、接话、表达意见以及自然地处理日常交流。',topics:['日常互动','口语与正式语','短语动词','短语动词应用','语气与情态','介词选择','词义辨析']},
 {name:'职场协作',icon:'◇',en:'Workplace communication',intro:'在邮件、会议、项目沟通中清晰而得体地提出请求、跟进和反馈。',topics:['职场邮件','邮件与礼貌','动词句型','搭配与用词','逻辑与衔接','日常互动']},
 {name:'学术英语',icon:'◈',en:'Academic reading & writing',intro:'控制证据强度、说明局限、构建论证并熟悉专业搭配。',topics:['学术搭配','论证与局限','学术证据','因果与比较','表达与改写','词形与词性']},
 {name:'语法基础',icon:'□',en:'Grammar for accuracy',intro:'稳固时态、条件、定语从句、词形和常见语法结构。',topics:['冠词与数量','时态与习惯','时间与时态','关系从句','条件与让步','近形易混']}
];
function v21TrackRender(){const host=$('v21-tracks');if(!host)return;
 host.innerHTML=`<div class="v21-guide"><div class="precision-lesson-label">学习路线</div><h3>选择你的学习方向</h3><p>每条路线都连接已有讲解和语境练习。完成率按相关主题中已经练习的题目计算，可以自由切换路线。</p></div><div class="v21-trackgrid">${V21_TRACKS.map(t=>{const qs=PRECISION_ITEMS.filter(q=>t.topics.includes(q.topic));const done=qs.filter(q=>precisionGet(q).attempts).length;const next=t.topics.find(n=>PRECISION_ITEMS.some(q=>q.topic===n&&!precisionGet(q).attempts))||t.topics[0];const pct=Math.round(done/Math.max(1,qs.length)*100);return `<article class="v21-track"><span class="v21-track-icon">${t.icon}</span><div class="v21-track-en">${precisionEsc(t.en)}</div><h3>${precisionEsc(t.name)}</h3><p>${precisionEsc(t.intro)}</p><div class="v21-track-meter" role="progressbar" aria-label="${precisionEsc(t.name)}完成度" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div><div class="v21-track-count">已练 ${done} / ${qs.length} 题 · ${pct}%</div><div class="v21-track-chips">${t.topics.map(s=>`<button type="button" data-v21-topic="${precisionEsc(s)}">${precisionEsc(s)}</button>`).join('')}</div><button class="precision-action v21-track-go" type="button" data-v21-topic="${precisionEsc(next)}">继续：${precisionEsc(next)} <span aria-hidden="true">→</span></button></article>`}).join('')}</div>`;
}
const V21_RECALL_KEY='lexicon-recall-progress-v21';let v21RecallProgress={};try{const p=JSON.parse(localStorage.getItem(V21_RECALL_KEY)||'{}');if(p&&typeof p==='object'&&!Array.isArray(p))v21RecallProgress=p;}catch(e){}
let v21RecallQueue=[],v21RecallIndex=0,v21RecallRevealed=false,v21RecallGraded=0,v21RecallMastered=0;
function v21RecallSave(){try{localStorage.setItem(V21_RECALL_KEY,JSON.stringify(v21RecallProgress))}catch(e){}}
function v21RecallGet(q){return v21RecallProgress[q.id]||{}}
function v21RecallDue(q){const p=v21RecallGet(q);return !!(p.attempts&&Number(p.due||0)<=Date.now())}
function v21RecallStats(){const practiced=PRECISION_ITEMS.filter(q=>v21RecallGet(q).attempts).length;const due=PRECISION_ITEMS.filter(v21RecallDue).length;return {practiced,due}}
function v21RecallStart(){historyReset();let topic=$('v21-recall-topic').value,mode=$('v21-recall-filter').value;
 let pool=PRECISION_ITEMS.filter(q=>(topic==='all'||q.topic===topic)&&(mode==='all'||mode==='new'&&!v21RecallGet(q).attempts||mode==='due'&&v21RecallDue(q)));
 const today=Math.floor(Date.now()/86400000);
 if(mode==='due')pool=orderedDue(pool,'context-recall',v21RecallGet,q=>q.id);else pool.sort((a,b)=>{let pa=v21RecallGet(a),pb=v21RecallGet(b);let wa=pa.attempts?(v21RecallDue(a)?-1:1):0,wb=pb.attempts?(v21RecallDue(b)?-1:1):0;return wa-wb||precisionHash(a.id+today)-precisionHash(b.id+today)});
 v21RecallQueue=pool.slice(0,cappedRound(20));v21RecallIndex=0;v21RecallRevealed=false;v21RecallGraded=0;v21RecallMastered=0;v21RecallRender();
}
function v21RecallRender(){if(v21RecallQueue[v21RecallIndex])historyBegin("context-recall",v21RecallQueue[v21RecallIndex].id);const area=$('v21-recall-content');if(!area)return;const s=v21RecallStats(),q=v21RecallQueue[v21RecallIndex];
 if(!q){area.innerHTML=`<article class="v21-recall-card"><span class="precision-lesson-label">主动回忆</span><h3>${v21RecallGraded?'本轮回忆完成':'不看选项，先自己回忆'}</h3><p>${v21RecallGraded?`这轮完成 ${v21RecallGraded} 题，其中 ${v21RecallMastered} 题自评掌握。`:'先根据句子的上下文填空，随后展示推荐答案与解释。没有机器“自由表达评分”，请根据你实际想到的内容自评。'}</p><div class="v21-recall-foot"><span>累计练习 ${s.practiced} / ${PRECISION_ITEMS.length}</span><span>今日到期 ${s.due} 题</span></div><div class="precision-actions"><button class="precision-action" type="button" data-v21-recall-start="1">${v21RecallGraded?'开始下一轮':'开始主动回忆'}</button></div></article>`;return;}
 area.innerHTML=`<article class="v21-recall-card"><div class="precision-questiontop"><span>${precisionEsc(q.topic)} · ${v21RecallIndex+1} / ${v21RecallQueue.length}</span><span>${v21RecallGet(q).attempts?'已复习 '+v21RecallGet(q).attempts+' 次':'首次回忆'}</span></div><h3>不看选项，尝试补全句子</h3><p class="precision-stem" lang="en">${precisionEsc(q.stem).replace('___','<span class="v21-recall-blank">__________</span>')}</p><div class="v21-recall-coach">提示：先在心中说出答案，或用纸笔写下；再展开参考答案。部分语境存在其他合理表达，应根据含义与语法自评。</div>${v21RecallRevealed?`<div class="precision-explanation v21-recall-answer"><strong>推荐答案：${precisionEsc(q.answer)}</strong><p>${precisionEsc(q.explain)}</p><span>语块：${precisionEsc(q.takeaway)}</span></div><div class="v21-recall-grades"><button type="button" data-v21-recall-grade="0">还不熟悉 · 明日复习</button><button type="button" data-v21-recall-grade="1">已经掌握 · 延后复习</button>${lookup.has(q.word)?`<button class="precision-outline" data-v21-linked="${precisionEsc(q.word)}" type="button">查看 ${precisionEsc(q.word)} 的词条</button>`:''}</div>`:`<div class="precision-actions"><button type="button" class="precision-action" data-v21-recall-reveal="1">显示参考答案与解释</button></div>`}</article>`;
}
function v21RecallGrade(ok){if(!v21RecallRevealed)return;const q=v21RecallQueue[v21RecallIndex];if(!q)return;const prev=v21RecallGet(q);const streak=ok?(prev.streak||0)+1:0;const span=ok?[1,3,7,14,30][Math.min(streak,5)-1]:1;
 v21RecallProgress[q.id]={attempts:(prev.attempts||0)+1,streak,lastCorrect:!!ok,due:Date.now()+span*86400000,lastAt:Date.now()};v21RecallSave();historyRecord("context-recall",q.id,ok?"self-good":"self-hard");v21RecallIndex++;v21RecallGraded++;if(ok)v21RecallMastered++;v21RecallRevealed=false;v21RecallRender();}
function v21RecallExport(){dl('Lexicon-active-recall-v21.json',JSON.stringify({app:'Lexicon',type:'active-recall',version:21,exportedAt:new Date().toISOString(),progress:v21RecallProgress},null,2),'application/json;charset=utf-8')}
function v21Install(){const el=$('precision-page');if(!el)return;const sel=$('v21-recall-topic');sel.innerHTML='<option value="all">全部主题</option>'+PRECISION_LESSONS.map(x=>`<option value="${precisionEsc(x.topic)}">${precisionEsc(x.topic)}</option>`).join('');
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.v21Topic!==undefined){precisionChooseTopic(b.dataset.v21Topic);precisionSetView('guide');$('precision-guide').scrollIntoView({behavior:'smooth',block:'start'});}
 else if(b.dataset.v21RecallStart!==undefined){v21RecallStart()}
 else if(b.dataset.v21RecallReveal!==undefined){v21RecallRevealed=true;v21RecallRender()}
 else if(b.dataset.v21RecallGrade!==undefined){v21RecallGrade(b.dataset.v21RecallGrade==='1')}
 else if(b.dataset.v21RecallExport!==undefined){v21RecallExport()}
 else if(b.dataset.v21RecallImport!==undefined){$('v21-recall-file').click()}
 else if(b.dataset.v21Linked!==undefined){openLinkedWord(b.dataset.v21Linked)}
 });
 $('v21-recall-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;const obj=JSON.parse(await file.text());if(obj.type!=='active-recall'||!obj.progress||typeof obj.progress!=='object'||Array.isArray(obj.progress))throw Error('type');const clean={};for(const [id,val] of Object.entries(obj.progress)){if(!/^ctx20-\d+$/.test(id)||!val||typeof val!=='object')continue;clean[id]={attempts:Math.max(0,Math.min(10000,Number(val.attempts)||0)),streak:Math.max(0,Math.min(30,Number(val.streak)||0)),lastCorrect:val.lastCorrect===true,due:Math.max(0,Number(val.due)||0),lastAt:Math.max(0,Number(val.lastAt)||0)}}v21RecallProgress=clean;v21RecallSave();v21RecallRender();toast('主动回忆记录已恢复')}catch(err){toast('无法导入主动回忆记录')}finally{e.target.value=''}});
}

const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(n||0).toLocaleString('en-US');
const TODAY=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const FLIMIT=[8,25,60,150,350,850,2000,5000,12000];
const sourceLabel={core:'托福精选',va:'Verbal Advantage',reading:'阅读拓展'};
let focusedWord=null;let showZh=true;let section='all',expanded='',layout='list',pageSize=24,currentPage=1,filtered=[],studyDeck=[],studyIndex=0,revealed=false,sessionDone=0,progress={};let themeChoice='system';
try{progress=JSON.parse(localStorage.getItem('lexicon-progress-v2')||'{}')||{};if(typeof progress!=='object'||Array.isArray(progress))progress={}}catch(e){progress={}}
try{layout=localStorage.getItem('lexicon-layout-v14')==='grid'?'grid':'list'}catch(e){}
try{showZh=localStorage.getItem('lexicon-show-zh')!=='false';const t=localStorage.getItem('lexicon-theme-v6');if(['system','light','dark'].includes(t))themeChoice=t;const n=Number(localStorage.getItem('lexicon-page-size'));if([24,48,96].includes(n))pageSize=n}catch(e){}

// The vocabulary atlas has three distinct kinds of groups: sourced exam tags,
// cumulative study paths, and frequency-ranked learning selections.
const COLLECTION_CATEGORY=[
 {id:'spoken',title:'实用交流',en:'Everyday communication',subtitle:'依据词频构建的逐级练习词组，并非词族覆盖率的直接换算'},
 {id:'school',title:'中国教育阶段',en:'School & university',subtitle:'中考、高考与大学四、六级：可先学习当前层级，也可复习累计词汇'},
 {id:'exam',title:'专项考试',en:'Academic & test preparation',subtitle:'依据原词典考试标签筛选，GRE 提供优先词和完整扩展词组'},
 {id:'advanced',title:'高级表达',en:'Precision & style',subtitle:'保留 Verbal Advantage 十级进阶与托福精选词表'}
];
const COLLECTION_DEFS=[
 {id:'spoken500',category:'spoken',tier:1,title:'日常核心 · 500',subtitle:'高频入门',short:'优先掌握高频动词、名词和常用表达',kind:'rank',limit:500},
 {id:'spoken1500',category:'spoken',tier:2,title:'日常交流 · 1,500',subtitle:'扩展交流',short:'生活话题、简单叙事和常用描述',kind:'rank',limit:1500},
 {id:'spoken3000',category:'spoken',tier:3,title:'广泛交流 · 3,000',subtitle:'更宽的口语主题',short:'较复杂对话、个人观点和生活信息',kind:'rank',limit:3000},
 {id:'spoken5000',category:'spoken',tier:4,title:'日常与阅读 · 5,000',subtitle:'扩展常用词',short:'一般阅读、听力与进一步词汇积累',kind:'rank',limit:5000},
 {id:'cn-junior',category:'school',tier:1,title:'中考词汇',subtitle:'初中阶段',short:'来自中考标记的单词',kind:'tags',tags:'中'},
 {id:'cn-high',category:'school',tier:2,title:'高中累计',subtitle:'中考 + 高考',short:'合并初中与高考词表，不重复计数',kind:'tags',tags:'中高'},
 {id:'cet4',category:'school',tier:3,title:'CET-4 累计',subtitle:'初高中 + 四级',short:'面向大学英语四级的阶段性拓展',kind:'tags',tags:'中高四'},
 {id:'cet6',category:'school',tier:4,title:'CET-6 累计',subtitle:'初高中 + 四六级',short:'在四级基础上继续扩展书面语和抽象词汇',kind:'tags',tags:'中高四六'},
 {id:'postgrad',category:'exam',tier:1,title:'考研英语',subtitle:'Postgraduate English',short:'考研标签，偏向抽象表达和长篇阅读',kind:'tags',tags:'研'},
 {id:'toefl',category:'exam',tier:2,title:'TOEFL',subtitle:'Reading & lectures',short:'托福标签与精选学术核心词',kind:'toefl'},
 {id:'ielts',category:'exam',tier:3,title:'IELTS',subtitle:'General & academic',short:'雅思标签，强调书面表达与跨话题理解',kind:'tags',tags:'雅'},
 {id:'gre-priority',category:'exam',tier:4,title:'GRE · 优先 3,000',subtitle:'High-priority selection',short:'从 GRE 标签词中按阅读频率选择的优先练习词',kind:'grePriority'},
 {id:'gre',category:'exam',tier:5,title:'GRE · 完整扩展',subtitle:'Advanced verbal',short:'GRE 标签全部收录词，覆盖更多稀有和正式词汇',kind:'tags',tags:'宝'},
 {id:'core',category:'advanced',tier:1,title:'托福精选',subtitle:'Core academic vocabulary',short:'精选学术高价值词汇，适合精读和复习',kind:'core'},
 {id:'va',category:'advanced',tier:2,title:'Verbal Advantage',subtitle:'10 progressive levels',short:'按原书 10 级、每级 50 个关键词学习',kind:'va'}
];
const collectionById=new Map(COLLECTION_DEFS.map(g=>[g.id,g]));
// Only cumulative, nested learning paths have a meaningful predecessor.
const COLLECTION_PREVIOUS={'spoken1500':'spoken500','spoken3000':'spoken1500','spoken5000':'spoken3000','cn-high':'cn-junior','cet4':'cn-high','cet6':'cet4','gre':'gre-priority'};
let onlyNew=false;
try{onlyNew=localStorage.getItem('lexicon-collection-only-new')==='true'}catch(e){}

let activeCollectionId='',practiceCollectionId='',autoOpenCollectionWord=false;
let grePriority=null;function getGrePriority(){return grePriority??=new Set(words.filter(w=>(w.examTags||'').includes('宝')).sort((a,b)=>(a.frequencyOrder||1e9)-(b.frequencyOrder||1e9)).slice(0,3000).map(w=>w.word))}
function belongsToCollection(w,id){
 const g=collectionById.get(id);if(!g)return true;
 if(g.kind==='rank')return !!w.frequencyOrder&&w.frequencyOrder<=g.limit;
 if(g.kind==='tags')return [...g.tags].some(t=>(w.examTags||'').includes(t));
 if(g.kind==='toefl')return !!w.core||(w.examTags||'').includes('托');
 if(g.kind==='grePriority')return getGrePriority().has(w.word);
 if(g.kind==='core')return !!w.core;
 if(g.kind==='va')return !!w.va;
 return true;
}
const collectionCounts=new Map();
function groupMember(w,id){const previous=COLLECTION_PREVIOUS[id];return belongsToCollection(w,id)&&(!onlyNew||!previous||!belongsToCollection(w,previous))}
const incrementalCounts=new Map();
function groupCount(id){const prev=onlyNew?COLLECTION_PREVIOUS[id]:null,cache=prev?incrementalCounts:collectionCounts;if(!collectionById.has(id))return undefined;if(!cache.has(id))cache.set(id,words.reduce((n,w)=>n+Number(belongsToCollection(w,id)&&(!prev||!belongsToCollection(w,prev))),0));return cache.get(id)}
function updateCollectionMode() { return collectionsSection?.updateCollectionMode(); }
function setCollectionMode(value) { return collectionsSection?.setCollectionMode(value); }
function renderCollections() { return collectionsSection?.renderCollections(); }
function openCollection(id) { return collectionsSection?.openCollection(id); }
function startCollectionPractice(id) { return collectionsSection?.startCollectionPractice(id); }

function getP(w){return Object.hasOwn(progress,w)&&progress[w]&&typeof progress[w]==='object'?progress[w]:{}}
function isDue(w){const p=getP(w);return !!p.seen&&(!Number.isFinite(Number(p.next))||Number(p.next||0)<=Date.now())}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.add('hidden'),3400)}
function save(){try{localStorage.setItem('lexicon-progress-v2',JSON.stringify(progress))}catch(e){toast('本地保存失败，请检查存储空间后重试');return false}refreshMetrics();return true}
function commitWordProgress(word,mutate){if(!lookup.has(word))return false;const had=Object.hasOwn(progress,word),previous=progress[word];mutate();if(save())return true;if(had)progress[word]=previous;else delete progress[word];return false;}
function refreshMetrics(){let saved=0,known=0;for(const word of Object.keys(progress)){if(!lookup.has(word))continue;const p=getP(word);if(p.star)saved++;if(p.stage>=2)known++} $('m-learned').textContent=fmt(known);$('m-saved').textContent=fmt(saved);const sb=$('nav-saved-badge');if(sb){sb.textContent=fmt(saved);sb.classList.toggle('hidden',!saved);}const pct=(known/words.length*100).toFixed(1)+'%';const sub=$('m-learned-sub');if(sub){sub.textContent=pct;sub.title=pct+' · 识别阶段 ≥ 2';}}
function wordBand(w){return w.freqLevel?'F'+w.freqLevel:'F?'}
function scopeOK(w){return section==='group-words'?groupMember(w,activeCollectionId):section==='saved'?!!getP(w.word).star:section==='core'?w.core:section==='va'?!!w.va:true}
function bestScore(w){return (w.level||10)*1e8+(w.core?0:w.va?1:2)*1e6+(w.va||0)*10000+(w.freqPages||100000)/40}
const matchingWords = q => searchEngine.matchingWords(q);
let searchGeneration=0,searchPending=false,searchFailed=false,searchIndicatorTimer=0;
function searchBusyUI(busy,message='',failed=false){
 const entries=$('entries'),pager=$('pagination'),field=$('search')?.closest('.lex-search-field');
 clearTimeout(searchIndicatorTimer);
 searchFailed=failed;entries.inert=failed;pager.inert=failed;
 for(const el of [entries,pager]){
  if(busy)el.setAttribute('aria-busy','true');else el.removeAttribute('aria-busy');
  el.classList.toggle('lex-search-stale',failed);
 }
 if(field){
  if(busy){searchIndicatorTimer=setTimeout(()=>field.classList.add('is-searching'),160);}
  else field.classList.remove('is-searching');
 }
 $('search-work-status').textContent=failed?message:'';
 $('search-retry').hidden=!failed;
}
function cancelPendingSearch(){searchGeneration++;searchPending=false;searchBusyUI(false)}
// View settings are applied when the active search finishes. Do not start a
// synchronous full-dictionary scan just to change card layout or page size.
function refreshLibraryPresentation(reset=false){if(reset)currentPage=1;if(searchPending||searchFailed)return;renderFilteredPage()}
function prepareSearchInIdle() { return searchEngine?.prepareSearchInIdle(() => searchPending); }
function collectSearch(query, valid = () => true, metrics = null) { return searchEngine.collectSearch(query, valid, metrics); }
async function searchFromInput(generation,reset=true){
 if(generation!==searchGeneration||$('library').classList.contains('hidden'))return;
 const query=normalizeQuery($('search').value);
 const valid=()=>generation===searchGeneration&&!focusedWord&&!$('library').classList.contains('hidden')&&normalizeQuery($('search').value)===query;
 if(!query||focusedWord||searchEngine.hasCachedSearch(query)){render(reset);return}
 searchPending=true;searchBusyUI(true);
 try{const result=await collectSearch(query,valid);if(result!==null&&valid())render(reset)}
 catch(err){if(valid())searchBusyUI(false,'搜索未完成；下方为上次结果，暂不可操作。请重试或修改关键词。',true);console.error('Lexicon search',err)}
 finally{if(generation===searchGeneration){searchPending=false;if(!searchFailed)searchBusyUI(false);prepareSearchInIdle()}}
}
const orderedSearchCandidates = (c, q, s) => searchEngine.orderedSearchCandidates(c, q, s);
const getSortedWords = s => searchEngine.getSortedWords(s);
let lexOnlyCurated=false;
try{lexOnlyCurated=localStorage.getItem('lexicon-v39-curated-only')==='1'}catch(_e){}
function pick(){const q=normalizeQuery($('search').value),o=$('origin').value,d=$('difficulty').value,f=$('frequency').value,v=$('verbal').value,p=$('pos').value,s=$('state').value,sort=$('sort').value,g=$('group-filter').value,variant=$('dialect-filter').value,focus=$('study-focus').value;
 const candidates=focusedWord?[lookup.get(focusedWord)].filter(Boolean):matchingWords(q);
 const ordered=focusedWord?candidates:candidates?orderedSearchCandidates(candidates,q,sort):getSortedWords(sort);
 return ordered.filter(w=>(!lexOnlyCurated||focusedWord===w.word||Object.prototype.hasOwnProperty.call(SENSE_GLANCE,w.word))&&(focus==='all'||focus==='contrast'&&Object.prototype.hasOwnProperty.call(LEX40_CONTRASTS,w.word)||focus==='usage'&&(Object.hasOwn(USAGE_NOTES,w.word)||Object.hasOwn(V30_USAGE_EXAMPLES,w.word)))&&(!atlasBrowseSet||atlasBrowseSet.has(w.word))&&scopeOK(w)&&(g==='all'||groupMember(w,g))&&(o==='all'||(o==='core'&&w.core)||(o==='va'&&w.va)||(o==='reading'&&w.origin==='词典阅读拓展')||(o==='exam'&&w.origin==='考试扩展'))&&(d==='all'||w.level===+d)&&(f==='all'||w.freqLevel===+f)&&(v==='all'||(v==='none'&&!w.va)||w.va===+v)&&(p==='all'||partsOfSpeech(w).includes(p))&&(variant==='all'||(variant==='any'?dialectFor(w.word).length:dialectTypes(w).includes(variant)))&&(s==='all'||(s==='new'&&!getP(w.word).seen)||(s==='learning'&&getP(w.word).seen&&(getP(w.word).stage||0)<2)||(s==='known'&&(getP(w.word).stage||0)>=2)||(s==='due'&&isDue(w.word))) );}

function tag(w){return `<span class="tag">D${w.level}</span><span class="tag fre">${wordBand(w)}</span>${w.va?`<span class="tag va">VA ${w.va}</span>`:w.core?'<span class="tag core">核心</span>':''}`}
function actIcon(name){return name==='star'?'<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="m12 3 2.9 6 6.6.9-4.8 4.7 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6-4.8-4.7 6.6-.9z"/></svg>':name==='speak'?'<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg>':'<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>'}
const posCache=new WeakMap();
function partsOfSpeech(w){
 if(posCache.has(w))return posCache.get(w);
 const pos=[],known={'n.':'n.','vt.':'v.','vi.':'v.','v.':'v.','a.':'adj.','adj.':'adj.','ad.':'adv.','adv.':'adv.','prep.':'prep.','conj.':'conj.','pron.':'pron.','num.':'num.','interj.':'interj.'};
 const add=p=>{const label=known[p];if(label&&!pos.includes(label))pos.push(label)};
 for(const label of (w.pos||'').match(/(?:adj|adv|prep|conj|pron|interj|num|vt|vi|n|v|a|ad)\./g)||[])add(label);
 for(const m of (w.zh||'').matchAll(/(?:^|[\n;；])\s*(n\.|vt\.|vi\.|v\.|a\.|adj\.|ad\.|adv\.|prep\.|conj\.|pron\.|num\.|interj\.)\s/g))add(m[1]);
 for(const unit of sensesByWord.get(w.word)||[])for(const label of unit.pos.match(/(?:adj|adv|prep|conj|pron|interj|num|vt|vi|n|v|a|ad)\./g)||[])add(label);
 if(!pos.length&&w.pos)pos.push(w.pos);
 posCache.set(w,pos);return pos;
}
// Curated etymological families; membership is explicit, never inferred by a shared spelling substring.
const rootsByWord=new Map();for(const root of ROOT_GROUPS){for(const word of root.words){if(!lookup.has(word))continue;const arr=rootsByWord.get(word)||[];arr.push(root);rootsByWord.set(word,arr)}}

const ensureSenseIndex = () => searchEngine.ensureSenseIndex();
const synonymsPanel = w => searchEngine.synonymsPanel(w);
// A curated, inspectable index. Every displayed member exists in this Lexicon.
const rootMembers=new Map(ROOT_GROUPS.map(r=>[r.id,[...new Set(r.words.filter(x=>lookup.has(x)))].sort((a,b)=>(lookup.get(a).frequencyOrder||1e8)-(lookup.get(b).frequencyOrder||1e8))]));
// activeRoot state managed by rootsSection
function rootOrigin(r){if(r.label.startsWith('Latin'))return 'latin';if(r.label.startsWith('Greek'))return 'greek';return 'other'}
function rootKind(r){return r.type||'root'}
/* Semantics — editorial classification; all word details come from the embedded dictionary. */
let atlasBrowseSet=null;let atlasPracticeSet=null;let atlasPracticeName='';
const SEMANTIC_BY_ID = new Map();
const SEMANTIC_BY_WORD = new Map();
let semanticActive = '', semanticSearch = '';
for (const cat of SEMANTIC_DATA) {
  for (const group of cat.groups) {
    group.category = cat.id; group.categoryName = cat.name;
    group.words = [...new Set(group.words.filter(word => lookup.has(word)))];
    if (!group.words.length) continue;
    SEMANTIC_BY_ID.set(group.id,group);
    for (const word of group.words) {
      if (!SEMANTIC_BY_WORD.has(word)) SEMANTIC_BY_WORD.set(word, []);
      SEMANTIC_BY_WORD.get(word).push(group);
    }
  }
}
function semanticPanel(w) {
  const gs=SEMANTIC_BY_WORD.get(w.word)||[];
  if (!gs.length) return atlasPanel(w);
  const cards=gs.slice(0,4).map(g=>{
    const related=g.words.filter(x=>x!==w.word).slice(0,8);
    return `<div class="sem-inline-group"><button type="button" class="sem-link-head" data-sem-open="${escapeHTML(g.id)}"><span>${escapeHTML(g.name)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg></button><div class="sem-inline-words">${related.map(x=>`<button type="button" data-related-word="${escapeHTML(x)}">${escapeHTML(x)}</button>`).join('')}</div></div>`;
  }).join('');
  return `<section class="semantic-context"><div class="minor-title">语义关联 · Meaning networks</div>${cards}<p class="semantic-caution">同一主题中的词未必能在所有语境中互换。相近、相反和专题关联已区分标注。</p></section>`+atlasPanel(w);
}
let semanticRenderedFilter;
const semanticSearchCache=new WeakMap();
function semanticSearchFields(g){
 let fields=semanticSearchCache.get(g);if(fields)return fields;
 fields=[g.name,g.english,g.categoryName,...g.words,...g.words.flatMap(w=>EDITORIAL.pairs[w]||[])].map(normalizeQuery);
 semanticSearchCache.set(g,fields);return fields;
}
function semanticMatches(g,q){return !q||q.split(' ').every(t=>semanticSearchFields(g).some(f=>f.includes(t)))}
function renderSemantic() {
  const q=normalizeQuery($('semantic-search').value);semanticSearch=q;
  const catChoice=$('semantic-category').value;
  const typeChoice=$('semantic-type').value;
  const key=JSON.stringify([q,catChoice,typeChoice]);
  const rebuilt=!semanticActive&&key!==semanticRenderedFilter;
  if(rebuilt){
  const arr=[...SEMANTIC_BY_ID.values()].filter(g=>(catChoice==='all'||g.category===catChoice)&&(typeChoice==='all'||g.type===typeChoice)&&semanticMatches(g,q));
  $('semantic-count').textContent=`${fmt(arr.length)} / ${fmt(SEMANTIC_BY_ID.size)} 个语义组 · ${fmt(SEMANTIC_BY_WORD.size)} 个全库关联词`;
  $('semantic-index').innerHTML=arr.length?arr.map(g=>{
    const ex=g.words.slice(0,5).join(' · ');
    const label=g.type==='contrast'?'对照词':g.type==='similar'?'近义聚合':'专题关联';
    return `<button type="button" class="semantic-tile" data-sem-open="${escapeHTML(g.id)}"><span class="sem-tile-kicker"><span>${escapeHTML(g.categoryName)}</span><span>${label}</span></span><span class="sem-tile-title">${escapeHTML(g.name)}</span><span class="sem-tile-en">${escapeHTML(g.english)}</span><span class="sem-tile-words">${escapeHTML(ex)}</span><span class="sem-tile-bottom">${g.words.length} 个词 <svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7m-8 0h8v8"/></svg></span></button>`;
  }).join(''):'<div class="root-empty">没有找到匹配的语义组。</div>';
  semanticRenderedFilter=key;
  }
  $('semantic-index').classList.toggle('hidden',!!semanticActive);
  $('semantic-detail').classList.toggle('hidden',!semanticActive);
  if(semanticActive) renderSemanticDetail();
  return rebuilt;
}
function renderSemanticDetail() {
  const g=SEMANTIC_BY_ID.get(semanticActive);if(!g)return;
  $('semantic-detail-title').textContent=g.name;
  $('semantic-detail-en').textContent=g.english+' · '+g.categoryName;
  $('semantic-detail-type').textContent=g.type==='contrast'?'对照关系':g.type==='similar'?'意义相近':'专题关联';
  $('semantic-detail-count').textContent=`${g.words.length} 个收录词条`;
  $('semantic-members').innerHTML=g.words.slice().sort((a,b)=>(lookup.get(a).frequencyOrder||999999)-(lookup.get(b).frequencyOrder||999999)).map(x=>{
    const w=lookup.get(x);
    const meaning=(EDITORIAL.pairs[x]?.[1]||w.zhBrief||w.zh||w.definition||'').split('\n')[0].slice(0,75);
    return `<button type="button" class="semantic-member" data-related-word="${escapeHTML(x)}"><span class="sem-word-en">${escapeHTML(x)}</span><span class="sem-word-zh">${escapeHTML(meaning)}</span><span class="sem-word-arrow" aria-hidden="true"><svg class="lex-ico" viewBox="0 0 24 24"><path d="M7 17 17 7m-8 0h8v8"/></svg></span></button>`;
  }).join('');
}
function openSemantic(id) {
  if (!SEMANTIC_BY_ID.has(id))return;
  semanticActive=id;if(section==='semantics')renderSemantic();else navigate('semantics');
}
function updateSemanticSearch(search,composing){if(composing||normalizeQuery(search.value)===semanticSearch)return false;semanticActive='';renderSemantic();return true;}
function semanticSearchKey(e,search,composing){if(composing||e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey)return false;if(e.key==='Escape'){if(!search.value)return false;e.preventDefault();search.value='';updateSemanticSearch(search,false);window.lexSearchClarity?.update();return true;}if(e.key!=='ArrowDown')return false;if(semanticActive)return false;const first=$('semantic-index').querySelector('[data-sem-open]');if(!first)return false;e.preventDefault();revealReadingNode(first,true);return true;}
function closeSemantic(){const id=semanticActive;semanticActive='';renderSemantic();const target=[...$('semantic-index').querySelectorAll('[data-sem-open]')].find(b=>b.dataset.semOpen===id)||$('semantic-search');revealReadingNode(target,true);}
function installSemantic() {
  const catSel=$('semantic-category');
  for(const c of SEMANTIC_DATA){
    const opt=document.createElement('option');opt.value=c.id;opt.textContent=c.name;catSel.append(opt);
  }
  const search=$('semantic-search');let composing=false;
  const refresh=()=>updateSemanticSearch(search,composing);
  search.addEventListener('keydown',e=>semanticSearchKey(e,search,composing));
  search.addEventListener('compositionstart',()=>{composing=true});
  search.addEventListener('compositionend',()=>{composing=false;refresh()});
  search.addEventListener('input',e=>{if(!composing&&!e.isComposing)refresh()});
  catSel.addEventListener('change',()=>{semanticActive='';renderSemantic()});
  $('semantic-type').addEventListener('change',()=>{semanticActive='';renderSemantic()});
  $('semantic-index').addEventListener('click',e=>{const b=e.target.closest('[data-sem-open]');if(b)openSemantic(b.dataset.semOpen)});
  $('semantic-members').addEventListener('click',e=>{const b=e.target.closest('[data-related-word]');if(b)openLinkedWord(b.dataset.relatedWord)});
  $('semantic-close').addEventListener('click',closeSemantic);
  $('entries').addEventListener('click',e=>{const atlas=e.target.closest('[data-atlas-open]');if(atlas){e.preventDefault();e.stopPropagation();openAtlasTopic(atlas.dataset.atlasOpen);return}const b=e.target.closest('[data-sem-open]');if(b){e.preventDefault();e.stopPropagation();openSemantic(b.dataset.semOpen)}},true);
}


/* A meaning-first concept navigator. Reference site contributes only its navigational framework;
   all word membership is independently curated/matched against local dictionary data. */
const ATLAS_PAIRS = [{"a":"implication","b":"inference","label":"隐含与推断"},{"a":"imply","b":"infer","label":"暗示与推断"},{"a":"affect","b":"effect","label":"影响与结果"},{"a":"adapt","b":"adopt","label":"调整与采用"},{"a":"historic","b":"historical","label":"具有历史意义与历史有关"},{"a":"economic","b":"economical","label":"经济领域与节约成本"},{"a":"explicit","b":"implicit","label":"明确与隐含"},{"a":"credible","b":"credulous","label":"可信与轻信"},{"a":"compliment","b":"complement","label":"赞美与补充"},{"a":"persecute","b":"prosecute","label":"迫害与起诉"},{"a":"continuous","b":"continual","label":"持续不断与频繁发生"},{"a":"conscience","b":"conscious","label":"良知与意识状态"},{"a":"stationary","b":"stationery","label":"静止与文具"},{"a":"elicit","b":"illicit","label":"引出与非法"},{"a":"allude","b":"elude","label":"暗指与躲避"},{"a":"emigrate","b":"immigrate","label":"移出与迁入"},{"a":"principle","b":"principal","label":"原则与主要"},{"a":"comprise","b":"compose","label":"包含与组成"},{"a":"precede","b":"proceed","label":"先于与继续"},{"a":"corroborate","b":"collaborate","label":"证实与合作"}];
const atlasDomains=new Map(ATLAS_DATA.map(d=>[d.id,d]));
const atlasTopics=new Map(ATLAS_DATA.flatMap(d=>d.topics.map(t=>[t.id,{...t,domainId:d.id,domainName:d.name}])));
const atlasByWord=new Map();
for(const t of atlasTopics.values())for(const word of t.words){let a=atlasByWord.get(word);if(!a){a=[];atlasByWord.set(word,a)}a.push(t)}
let atlasDomain='',atlasTopic='',atlasSearching='';
function atlasText(w){return escapeHTML((w.zhBrief||w.zh||'').split('\n')[0].slice(0,110));}
function atlasPanel(w){
 const ts=atlasByWord.get(w.word)||[];if(!ts.length)return '';
 const groups=ts.slice(0,4).map(t=>`<button type="button" class="atlas-small" data-atlas-open="${escapeHTML(t.id)}" title="查看 ${escapeHTML(t.name)} 概念组">${escapeHTML(t.name)}</button>`).join('');
 return `<section class="atlas-related-inline"><div class="minor-title">概念归属 · Concept atlas</div>${groups}<p class="semantic-caution">概念关联不一定等于可以直接替换的同义词。</p></section>`;
}
function atlasMatches(d,q){if(!q)return true;return(`${d.name} ${d.english} `+d.topics.map(t=>`${t.name} ${t.english} ${t.words.join(' ')} ${t.candidates.join(' ')}`).join(' ')).toLowerCase().includes(q)}
function atlasWordCard(word){let w=lookup.get(word);if(!w)return '';
 let english=(w.definition||((w.glosses||[]).find(x=>typeof x==='string'))||'').replace(/\s+/g,' ').slice(0,135);
 return `<button type="button" class="atlas-word" data-related-word="${escapeHTML(word)}"><span class="aw-top"><span class="aw-name">${escapeHTML(word)}</span><span class="aw-level">D${w.level} · F${w.freqLevel||'?'}</span></span><span class="aw-zh">${atlasText(w)}</span><span class="aw-en">${escapeHTML(english)}</span></button>`;
}
const ROOT_ICON_LEFT='<svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7"/></svg>';
function atlasLesson(t){
 const n=ATLAS_TOPIC_LESSONS[t.id];if(!n)return '';
 return `<section class="atlas-lesson"><span class="atlas-lesson-kicker">词义辨析</span><p class="atlas-lesson-core">${escapeHTML(n.core)}</p><p class="atlas-lesson-nuance">${escapeHTML(n.nuance)}</p><blockquote lang="en">${escapeHTML(n.example)}</blockquote></section>`;
}
function atlasRender(){
 const q=$('atlas-search').value.trim().toLowerCase();
 const candidates=$('atlas-show-candidates').checked;
 const allCurated=new Set([...atlasByWord.keys()]);
 $('atlas-metrics').innerHTML=`<div class="atlas-metric"><b>${ATLAS_DATA.length}</b><span>语义领域</span></div><div class="atlas-metric"><b>${atlasTopics.size}</b><span>细分概念</span></div><div class="atlas-metric"><b>${fmt(allCurated.size)}</b><span>精选关联词</span></div>`;
 $('atlas-home').classList.toggle('hidden',!atlasDomain&&!atlasTopic);
 const ds=ATLAS_DATA.filter(d=>atlasMatches(d,q));
 $('atlas-domains').classList.toggle('hidden',!!atlasDomain||!!atlasTopic);
 $('atlas-topics').classList.toggle('hidden',!atlasDomain||!!atlasTopic);
 $('atlas-topic-detail').classList.toggle('hidden',!atlasTopic);
 if(!atlasDomain&&!atlasTopic){
  $('atlas-trail').innerHTML=q?`找到 <strong>${ds.length}</strong> 个匹配领域`:'选择一个领域，继续查看细分概念';
  $('atlas-domains').innerHTML=ds.map((d,i)=>`<button type="button" data-surface="panel" class="atlas-domain" data-atlas-domain="${d.id}"><span class="atlas-domain-num">领域 ${String(ATLAS_DATA.indexOf(d)+1).padStart(2,'0')}</span><span class="atlas-domain-title">${escapeHTML(d.name)}</span><span class="atlas-domain-sub">${escapeHTML(d.english)}</span><span class="atlas-domain-count">${d.topics.length} 个概念 <span aria-hidden="true">→</span></span></button>`).join('')||'<p class="atlas-note">未找到匹配领域。请尝试其他关键词。</p>';
 }else if(atlasDomain&&!atlasTopic){
  const d=atlasDomains.get(atlasDomain);
  $('atlas-trail').innerHTML=`<button type="button" class="atlas-crumb" data-atlas-crumb="all">全部领域</button><span class="atlas-crumb-chevron"><svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span><span class="atlas-crumb current">${escapeHTML(d.name)} · ${d.topics.length} 个概念</span>`;
  const topics=d.topics.filter(t=>!q||(`${t.name} ${t.english} ${t.words.join(' ')} ${t.candidates.join(' ')}`).toLowerCase().includes(q));
  $('atlas-topics').innerHTML=topics.map(t=>`<button type="button" data-surface="panel" class="atlas-topic" data-atlas-open="${t.id}"><strong>${escapeHTML(t.name)}</strong><em>${escapeHTML(t.english)}</em><small>${escapeHTML(t.words.slice(0,7).join(' · '))}</small><span class="atlas-topic-foot">${t.words.length} 个精选词 · 查看 →</span></button>`).join('')||'<p class="atlas-note">当前领域没有匹配概念。</p>';
 }else{
  const t=atlasTopics.get(atlasTopic);const d=atlasDomains.get(t.domainId);
  $('atlas-trail').innerHTML=`<button type="button" class="atlas-crumb" data-atlas-crumb="all">全部领域</button><span class="atlas-crumb-chevron"><svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span><button type="button" class="atlas-crumb" data-atlas-crumb="domain">${escapeHTML(d.name)}</button><span class="atlas-crumb-chevron"><svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span><span class="atlas-crumb current">${escapeHTML(t.name)}</span>`;
  const extra=t.candidates.filter(w=>!t.words.includes(w));
  const selected=candidates?t.words.concat(extra):t.words;
  $('atlas-topic-detail').innerHTML=`<div class="atlas-topic-heading"><div><h3>${escapeHTML(t.name)}</h3><em>${escapeHTML(t.english)} · ${escapeHTML(d.name)}</em></div><button class="atlas-back" type="button" data-atlas-back="topics">${ROOT_ICON_LEFT} 返回概念列表</button></div>
  <p class="atlas-note">精选成员来自词库内的词义对应。${candidates?'扩展词按中文词典释义中的关键词匹配，只供进一步检索，不保证彼此同义。':''}</p>
  ${atlasLesson(t)}<div class="atlas-word-heading">精选词汇 · ${t.words.length} 词</div><div class="atlas-word-grid">${t.words.map(atlasWordCard).join('')}</div>
  ${candidates&&extra.length?`<div class="atlas-word-heading">释义匹配的扩展候选 · ${extra.length} 词</div><div class="atlas-word-grid">${extra.map(atlasWordCard).join('')}</div>`:''}
  <p class="atlas-note">需要更详细的解释、词源及同义词时，点击单词即可在此页面查看完整词卡，关闭后继续当前主题。</p><div class="atlas-quick-actions"><button type="button" class="atlas-back" data-atlas-browse="${t.id}">浏览本主题单词 →</button><button type="button" class="atlas-back" data-atlas-practice="${t.id}">闪卡练习本主题 →</button></div>`;
 }
}
function openAtlasTopic(id){const t=atlasTopics.get(id);if(!t)return;atlasDomain=t.domainId;atlasTopic=id;navigate('semantics');atlasRender();$('semantics-page').scrollIntoView({behavior:'smooth',block:'start'});}
function atlasRenderPairs(){
 $('atlas-pairs').innerHTML=ATLAS_PAIRS.map(p=>{
  const a=lookup.get(p.a),b=lookup.get(p.b);if(!a||!b)return '';
  return `<article class="atlas-pair"><div class="atlas-pair-label">${escapeHTML(p.label)}</div><div class="atlas-pair-words">${[a,b].map(w=>`<button type="button" data-related-word="${escapeHTML(w.word)}"><strong>${escapeHTML(w.word)}</strong><span>${escapeHTML((w.definition||w.zhBrief||w.zh||'').slice(0,165))}</span></button>`).join('')}</div></article>`;
 }).join('');
}
function installAtlas(){
 $('atlas-domains').addEventListener('click',e=>{const b=e.target.closest('[data-atlas-domain]');if(b){atlasDomain=b.dataset.atlasDomain;atlasTopic='';atlasRender();}});
 $('atlas-topics').addEventListener('click',e=>{const b=e.target.closest('[data-atlas-open]');if(b){atlasTopic=b.dataset.atlasOpen;atlasRender();}});
 $('atlas-topic-detail').addEventListener('click',e=>{
  const w=e.target.closest('[data-related-word]');if(w){openLinkedWord(w.dataset.relatedWord);return}
  const b=e.target.closest('[data-atlas-back]');if(b){atlasTopic='';atlasRender();return}
  const pr=e.target.closest('[data-atlas-practice]');if(pr){
   const t=atlasTopics.get(pr.dataset.atlasPractice);if(!t||!confirmStudyRestart())return;readingReview=false;
   atlasPracticeSet=new Set(t.words.concat($('atlas-show-candidates').checked?t.candidates:[]));atlasPracticeName=t.name;
   $('atlas-study-label').textContent=`本次复习：${t.name} · ${atlasPracticeSet.size} 词`;$('atlas-study-banner').classList.remove('hidden');
   practiceCollectionId='';navigate('study',false,'',true);return;
  }
  const l=e.target.closest('[data-atlas-browse]');if(l){
   const t=atlasTopics.get(l.dataset.atlasBrowse);if(!t)return;
   const all=t.words.concat($('atlas-show-candidates').checked?t.candidates:[]);
   semanticReturnTopic=t.id;atlasBrowseSet=new Set(all);focusedWord=null;$('search').value='';$('group-filter').value='all';['origin','difficulty','frequency','verbal','pos','state'].forEach(k=>$(k).value='all');$('atlas-scope-label').textContent=`语义主题：${t.name} · ${fmt(atlasBrowseSet.size)} 词`;
   $('atlas-scope-bar').classList.remove('hidden');navigate('all');render();$('library-title').scrollIntoView({behavior:'smooth',block:'start'});
  }
 });
 $('atlas-home').addEventListener('click',()=>{atlasDomain='';atlasTopic='';$('atlas-search').value='';atlasRender()});
 $('atlas-search').addEventListener('input',()=>{if(atlasTopic){atlasTopic='';atlasDomain=''}atlasRender()});
 $('atlas-show-candidates').addEventListener('change',atlasRender);
 $('atlas-pairs').addEventListener('click',e=>{const b=e.target.closest('[data-related-word]');if(b)openLinkedWord(b.dataset.relatedWord)});
 $('atlas-scope-clear').addEventListener('click',()=>{atlasBrowseSet=null;$('atlas-scope-bar').classList.add('hidden');render()});
 $('atlas-study-clear').addEventListener('click',()=>{if(!confirmStudyRestart())return;readingReview=false;atlasPracticeSet=null;atlasPracticeName='';practiceCollectionId='';rootSyncSelect('practice-scope','default');syncPracticeContext();startStudy(true)});
}
let atlasFirstVisit=true;function enterSemantics(){if(atlasFirstVisit){atlasFirstVisit=false;atlasRenderPairs();atlasRender()}networkIndex();renderSemantic()}


/* Original semantic lessons & precise comparison teaching data */

// Additional independently written near-synonym distinctions.

// Curated comparisons: preserve distinct sense and collocation.
const semanticContrastPairs=[];
for(const p of EXTENDED_CONTRASTS){if(lookup.has(p.a)&&lookup.has(p.b))semanticContrastPairs.push(p)}
let semanticPreviewCurrent='',semanticPreviewHistory=[],semanticPreviewLastFocus=null,semanticReturnTopic='';
let semanticPreviewSequence=[];
function semanticPreviewContextWords(source){
 const node=source&&source.closest?.('#semantic-members, #atlas-topic-detail, #atlas-pairs, #root-members, #root-study-cases');
 let a=[];
 if(node?.id==='semantic-members'&&semanticActive){a=(SEMANTIC_BY_ID.get(semanticActive)?.words||[])}
 else if(node?.id==='atlas-topic-detail'&&atlasTopic){const t=atlasTopics.get(atlasTopic);a=(t?.words||[]).concat($('atlas-show-candidates').checked?t?.candidates||[]:[])}
 else if(node?.id==='atlas-pairs'){const pair=source.closest('.atlas-pair');a=[...pair?.querySelectorAll('[data-related-word]')||[]].map(e=>e.dataset.relatedWord)}
 else if((node?.id==='root-members'||node?.id==='root-study-cases')&&rootsSection?.getActiveRoot()){a=rootMembers.get(rootsSection.getActiveRoot())||[]}
 else if(atlasTopic){const t=atlasTopics.get(atlasTopic);a=t?.words||[]}
 else if(semanticActive){a=SEMANTIC_BY_ID.get(semanticActive)?.words||[]}
 return [...new Set(a.filter(w=>lookup.has(w)))];
}
function semanticUpdateNav(){
 const idx=semanticPreviewSequence.indexOf(semanticPreviewCurrent);
 const prev=$('semantic-preview-prev'),next=$('semantic-preview-next');
 prev.disabled=idx<=0;next.disabled=idx<0||idx>=semanticPreviewSequence.length-1;
 $('semantic-preview-position').textContent=idx>=0?`${idx+1} / ${semanticPreviewSequence.length}`:'';
 $('semantic-preview-history').hidden=!semanticPreviewHistory.length;
}
function semanticPreview(word,skipHistory=false){
 const w=lookup.get(word);if(!w)return;
 if(!skipHistory&&semanticPreviewCurrent&&semanticPreviewCurrent!==word)semanticPreviewHistory.push(semanticPreviewCurrent);
 semanticPreviewCurrent=word;
 const root=$('semantic-preview'),hadFocus=root.contains(document.activeElement);root.classList.remove('hidden');document.body.classList.add('semantic-preview-active');
 const secNames={all:'词汇探索',core:'托福精选',va:'Verbal Advantage',saved:'我的收藏','group-words':'词汇组',roots:'词根与词缀',semantics:'语义分类',dialect:'英美差异',prepositions:'介词与搭配',learner:'英语活用',reading:'渐进阅读',senses:'多义词学习',study:'记忆练习',review:'学习中心',analysis:'词汇分析',insights:'学习报告'};
 const secLabel=secNames[section]||'词典';
 const fromComparison=!!semanticPreviewLastFocus?.closest('.atlas-pair[data-comparison-key]');
 const prefix=section==='roots'&&rootsSection?.getActiveRoot()?`${rootsSection.rootPretty(ROOT_GROUPS.find(r=>r.id===rootsSection.getActiveRoot()))} / `:fromComparison?'易混词辨析 / ':(section==='semantics'&&atlasTopic?`${atlasTopics.get(atlasTopic)?.name||'语义主题'} / `:`${secLabel} / `);
 $('semantic-preview-path').textContent=prefix+word;
 $('semantic-preview-close').querySelector('span').textContent=section==='roots'?'返回词根词族':fromComparison?'返回辨析目录':section==='semantics'?'返回主题':'关闭';
 document.querySelector('.semantic-preview-kicker').textContent=fromComparison?'正在易混词辨析中查看':`词条详情 · 来自${secLabel}`;
 semanticUpdateNav();
 const old=expanded;expanded=word;$('semantic-preview-content').innerHTML=entryHTML(w);expanded=old;
 $('semantic-preview-content').scrollTop=0;
 // Preserve toolbar focus, but recover focus if a re-render removed the active control.
 if(hadFocus&&(!root.contains(document.activeElement)||document.activeElement.disabled||!document.activeElement.getClientRects().length))$('semantic-preview-close').focus({preventScroll:true});
}
// Only restore inert states that this preview changed. Do not isolate its ancestors.
let semanticPreviewInert=[];
function semanticPreviewIsolate(){
 if(semanticPreviewInert.length)return;
 for(let node=$('semantic-preview');node&&node!==document.body;node=node.parentElement){
  for(const sibling of node.parentElement.children){if(sibling===node||sibling.inert||!(sibling instanceof HTMLElement)||['SCRIPT','STYLE','LINK','TEMPLATE'].includes(sibling.tagName))continue;sibling.inert=true;semanticPreviewInert.push(sibling)}
 }
}
function semanticPreviewClose(){
 for(const el of semanticPreviewInert)el.inert=false;semanticPreviewInert=[];
 $('semantic-preview').classList.add('hidden');document.body.classList.remove('semantic-preview-active');
 semanticPreviewCurrent='';semanticPreviewHistory=[];semanticPreviewSequence=[];
 const source=semanticPreviewLastFocus;semanticPreviewLastFocus=null;if(source?.isConnected&&source.getClientRects().length&&!source.disabled)source.focus({preventScroll:true});else{const fallback=section==='roots'?$(rootsSection?.getActiveRoot()?'root-member-search':'root-search'):$('contrast-search');if(fallback?.getClientRects().length)fallback.focus({preventScroll:true});}
}
function semanticOpenInline(word,source){
 if(!lookup.has(word))return;const opening=$('semantic-preview').classList.contains('hidden');if(opening){semanticPreviewLastFocus=source?.isConnected?source:document.activeElement;semanticPreviewHistory=[];semanticPreviewSequence=semanticPreviewContextWords(source)}
 if(!semanticPreviewSequence.includes(word)&&!semanticPreviewCurrent){semanticPreviewSequence=[word]}
 semanticPreview(word);if(opening&&!$('semantic-preview').classList.contains('hidden')){ $('semantic-preview-close').focus({preventScroll:true});semanticPreviewIsolate(); }
}
function semanticAdjacent(delta){
 const idx=semanticPreviewSequence.indexOf(semanticPreviewCurrent);
 const next=semanticPreviewSequence[idx+delta];
 if(idx<0||!next)return;
 semanticPreview(next);if(!document.activeElement||!$('semantic-preview').contains(document.activeElement)||document.activeElement.disabled)$('semantic-preview-close').focus({preventScroll:true});
}
function installSemanticPreview(){
 const p=$('semantic-preview');
 $('semantics-page').addEventListener('click',e=>{
   const b=e.target.closest('[data-related-word]');if(!b)return;
   e.preventDefault();e.stopPropagation();semanticOpenInline(b.dataset.relatedWord,b);
 },true);
 p.addEventListener('click',e=>{
  if(e.target.closest('[data-close-preview]')){semanticPreviewClose();return}
  const b=e.target.closest('[data-related-word],[data-open-root],[data-star],[data-known],[data-speak],[data-review],[data-open],[data-sem-open],[data-atlas-open]');if(!b)return;
  e.stopPropagation();e.preventDefault();
  if(b.dataset.relatedWord){semanticPreview(b.dataset.relatedWord);return}
  if(b.dataset.star||b.dataset.known||b.dataset.review){if(mark(b.dataset.star||b.dataset.known||b.dataset.review,b.dataset.star?'star':b.dataset.known?'known':'review'))semanticPreview(semanticPreviewCurrent,true);return}
  if(b.dataset.speak){speak(b.dataset.speak,b.dataset.accent||'us');return}
  if(b.dataset.openRoot){semanticPreviewClose();openRoot(b.dataset.openRoot);return}
  if(b.dataset.atlasOpen){semanticPreviewClose();openAtlasTopic(b.dataset.atlasOpen);return}
  if(b.dataset.semOpen){semanticPreviewClose();openSemantic(b.dataset.semOpen);$('atlas-curated').open=true;return}
  if(b.dataset.open){semanticPreview(semanticPreviewCurrent,true)}
 });
 $('semantic-preview-close').addEventListener('click',semanticPreviewClose);
 $('semantic-preview-prev').addEventListener('click',()=>semanticAdjacent(-1));
 $('semantic-preview-next').addEventListener('click',()=>semanticAdjacent(1));
 $('semantic-preview-history').addEventListener('click',()=>{if(!semanticPreviewHistory.length)return;const last=semanticPreviewHistory.pop();semanticPreview(last,true)});
 $('semantic-preview').addEventListener('keydown',e=>{if(e.key==='Tab'){const focusable=[...p.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(el=>el.tabIndex>=0&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');const first=focusable[0],last=focusable.at(-1);if(first&&last&&((e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)||!p.contains(document.activeElement))){e.preventDefault();(e.shiftKey?last:first).focus()}return}if(e.target.closest('input,textarea,select'))return;if(e.key==='ArrowLeft'){e.preventDefault();semanticAdjacent(-1)}if(e.key==='ArrowRight'){e.preventDefault();semanticAdjacent(1)}});
 $('semantic-preview-full').addEventListener('click',()=>{
    const w=semanticPreviewCurrent;
    semanticReturnContext={domain:atlasDomain,topic:atlasTopic,legacy:semanticActive,root:section==='roots'?(rootsSection?.getActiveRoot()||''):'',title:section==='roots'?('词根 '+(rootsSection?.getActiveRoot()||'')):atlasTopic?(atlasTopics.get(atlasTopic)?.name||'语义主题'):semanticActive?(SEMANTIC_BY_ID.get(semanticActive)?.name||'精选语义关系'):'语义分类'};
    const comparison=semanticPreviewLastFocus?.closest('.atlas-pair[data-comparison-key]');
    if(comparison){Object.assign(semanticReturnContext,{title:'易混词辨析',comparison:{query:$('contrast-search').value,headwords:comparisonHeadwordsOnly(),practice:comparisonPracticeOnly(),missed:comparisonMissedOnly(),page:contrastPage,key:comparison.dataset.comparisonKey,word:semanticPreviewLastFocus.dataset.relatedWord}});}
    semanticPreviewClose();openLinkedWordInLibrary(w);semanticShowReturn();
  });
  $('semantic-explore-back').addEventListener('click',semanticRestoreContext);
  $('semantic-explore-dismiss').addEventListener('click',()=>{semanticReturnContext=null;semanticShowReturn()});
  $('contrast-search').addEventListener('input',()=>{contrastPage=0;contrastFilter()});
  $('contrast-headwords').addEventListener('click',()=>{comparisonMode(!comparisonHeadwordsOnly());contrastPage=0;contrastFilter();});
  $('contrast-practice-only').addEventListener('click',()=>{comparisonPracticeMode(!comparisonPracticeOnly());contrastPage=0;contrastFilter();});
  $('contrast-missed-only').addEventListener('click',()=>{if(!comparisonDisplayProgress()){toast('无法读取辨析学习记录。');return;}comparisonMissedMode(!comparisonMissedOnly());contrastPage=0;contrastFilter();});
  $('contrast-more').addEventListener('click',()=>{contrastPage++;contrastFilter(true)});
  $('contrast-prev').addEventListener('click',()=>{contrastPage--;contrastFilter(true)});
  $('atlas-pairs').addEventListener('click',comparisonPracticeClick);
  $('comparison-mixed').addEventListener('click',comparisonMixedClick);
  window.addEventListener('storage',e=>{if(e.key===COMPARISON_PROGRESS_KEY||e.key===null)comparisonRefreshExternal();});
  renderSemanticComparisons();
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!p.classList.contains('hidden')){e.preventDefault();semanticPreviewClose()}});
 $('atlas-origin-return').addEventListener('click',()=>{
   if(semanticReturnTopic){atlasTopic=semanticReturnTopic;const t=atlasTopics.get(atlasTopic);if(t)atlasDomain=t.domainId}
   navigate('semantics');atlasRender();$('atlas-curated').open=true;semanticReturnTopic='';
   $('semantics-page').scrollIntoView({behavior:'smooth',block:'start'});
 });
 $('atlas-trail').addEventListener('click',e=>{const b=e.target.closest('[data-atlas-crumb]');if(!b)return;const step=b.dataset.atlasCrumb;
   if(step==='all'){atlasDomain='';atlasTopic=''}else if(step==='domain'){atlasTopic=''}
   atlasRender();
 });
}
// Extra study guidance is attached to the existing meaning taxonomy rather than displayed as another directory.

function renderSemanticLesson(id){
 const x=SEMANTIC_LESSONS[id],g=SEMANTIC_BY_ID.get(id);if(!x||!g)return '';
 const deep=SEMANTIC_DEEP_GUIDES[id];
 const extra=deep?`<div class="semantic-deep-guide"><div class="semantic-choice"><h4>如何选词 · Choosing the right word</h4><p>${escapeHTML(deep.choice)}</p></div><div class="semantic-pitfall"><h4>容易误用 · Watch out</h4><p>${escapeHTML(deep.pitfall)}</p></div><div class="semantic-example-pair"><h4>对照语境 · Compare in context</h4>${deep.examples.map(e=>`<p lang="en">${escapeHTML(e)}</p>`).join('')}</div></div>`:'';
 return `<div class="sem-lesson-body"><div><h4>核心概念</h4><p>${escapeHTML(x.core)}</p></div><div><h4>辨析重点</h4><p>${escapeHTML(x.nuance)}</p></div><div><h4>语境示例</h4><blockquote lang="en">${escapeHTML(x.example)}</blockquote></div>${extra}</div>`;
}
// v354: One searchable comparison directory, combining curated and historical groups.
function buildComparisonIndex(guides,legacy){
 const index=new Map(),key=words=>[...new Set(words)].sort().join('|');
 const add=(words,rule,examples,label)=>{
  const k=key(words);if(index.has(k)){const prior=index.get(k);prior.haystack+=' '+normalizeQuery([rule,label,...examples.flat()].join(' '));const known=new Set(prior.examples.map(([en])=>normalizeQuery(en)));for(const e of examples)if(!known.has(normalizeQuery(e[0]))){prior.examples.push(e);known.add(normalizeQuery(e[0]))}return;}
  const record={words,rule,examples:[...examples],label};
  record.haystack=normalizeQuery([words.join(' '),rule,label,...examples.flat()].join(' '));
  index.set(k,record);
 };
 for(const g of guides)add(g.words,g.rule,g.examples,g.words.join(' / '));
 for(const p of legacy)add([p.a,p.b],p.note,[[p.exampleA,''],[p.exampleB,'']],p.label);
 return [...index.values()];
}
function comparisonMatches(index,query,headwordsOnly=false){
 const tokens=normalizeQuery(query).split(/[\s/,，、;；]+/).filter(Boolean);
 if(!tokens.length)return index;
 return index.map((g,i)=>({g,i,score:tokens.reduce((n,t)=>n+(g.words.includes(t)?3:g.words.some(w=>w.startsWith(t))?1:0),0)}))
  .filter(({g})=>tokens.every(t=>headwordsOnly?g.words.some(w=>normalizeQuery(w)===t):g.haystack.includes(t)))
  .sort((a,b)=>b.score-a.score||a.i-b.i).map(({g})=>g);
}
let comparisonIndex=null,comparisonByWord=null;
function comparisonRecords(){
 if(!comparisonIndex)comparisonIndex=buildComparisonIndex(EDITORIAL.contrast_guides,semanticContrastPairs);
 return comparisonIndex;
}
function comparisonsForWord(word){
 if(!comparisonByWord){comparisonByWord=new Map();for(const g of comparisonRecords())for(const w of new Set(g.words)){if(!comparisonByWord.has(w))comparisonByWord.set(w,[]);comparisonByWord.get(w).push(g);}}
 return comparisonByWord.get(word)||[];
}
function comparisonKey(g){return [...new Set(g.words)].sort().join('|');}
function comparisonMode(on){$('contrast-headwords').setAttribute('aria-pressed',String(!!on));}
function comparisonHeadwordsOnly(){return $('contrast-headwords').getAttribute('aria-pressed')==='true';}
function comparisonPracticeMode(on){$('contrast-practice-only').setAttribute('aria-pressed',String(!!on));}
function comparisonPracticeOnly(){return $('contrast-practice-only').getAttribute('aria-pressed')==='true';}
function comparisonMissedMode(on){$('contrast-missed-only').setAttribute('aria-pressed',String(!!on));}
function comparisonMissedOnly(){return $('contrast-missed-only').getAttribute('aria-pressed')==='true';}
function comparisonPracticeRecords(records,only,missed=false,rows=null){return (!only&&!missed)?records:records.filter(g=>{const q=EDITORIAL.comparison_choices?.[comparisonKey(g)]||[];return q.length&&(!missed||q.some(x=>rows?.[x.id]?.lastCorrect===false));});}
function openWordComparisons(word){
 if(!comparisonsForWord(word).length)return;
 if(comparisonFocusActive())return;
 if(!$('semantic-preview').classList.contains('hidden'))semanticPreviewClose();
 semanticReturnContext=null;semanticShowReturn();
 navigate('semantics');$('contrast-search').value=word;comparisonMode(true);comparisonPracticeMode(false);comparisonMissedMode(false);
 $('contrast-search').dispatchEvent(new Event('input',{bubbles:true}));
 $('contrast-count').focus({preventScroll:true});$('contrast-count').scrollIntoView({block:'start',behavior:'instant'});
}
function renderSemanticComparisons(){
 if(!comparisonIndex)comparisonIndex=buildComparisonIndex(EDITORIAL.contrast_guides,semanticContrastPairs);
 const header=document.querySelector('.atlas-comp-header p');if(header)header.textContent=`${comparisonIndex.length} 组辨析 · ${comparisonPracticeRecords(comparisonIndex,true).length} 组含语境选词练习。点击单词查看词卡。`;
 contrastFilter();
}
function comparisonCard(g,rows=comparisonDisplayProgress()){
 const word=w=>{const entry=lookup.get(w),def=EDITORIAL.pairs[w]?.[0]||entry?.definition||entry?.zhBrief||'';
 return entry?`<button type="button" data-related-word="${escapeHTML(w)}"><strong>${escapeHTML(w)}</strong><span>${escapeHTML(def)}</span></button>`:`<span>${escapeHTML(w)}</span>`};
 const key=comparisonKey(g), questions=EDITORIAL.comparison_choices?.[key]||[];
 return `<article class="atlas-pair" data-comparison-key="${escapeHTML(key)}"><div class="atlas-pair-label">${escapeHTML(g.label)}</div><div class="atlas-pair-words">${g.words.map(word).join('')}</div>${questions.length?`<button type="button" class="lex-return-action comparison-start" data-choice-action="start" aria-expanded="false">语境选词 · ${questions.length} 题</button><button type="button" class="lex-return-action comparison-history-retry" data-choice-action="history-missed" ${comparisonStats(questions,rows)?.missed?'':'hidden'}>巩固历史错题 · ${comparisonStats(questions,rows)?.missed||0} 题</button><div class="comparison-learning-status">${comparisonStatusMarkup(questions,rows)}</div>`:''}<div class="comparison-explanation"><p class="atlas-pair-note">${escapeHTML(g.rule)}</p><div class="atlas-pair-example">${g.examples.map(([en,zh])=>`<div><p lang="en">${escapeHTML(en)}</p>${zh?`<p class="atlas-pair-translation" lang="zh-CN">${escapeHTML(zh)}</p>`:''}</div>`).join('')}</div></div>${questions.length?'<div class="comparison-practice" hidden></div>':''}</article>`;
}

// v358: independent persisted comparison results; never modifies SRS records.
const COMPARISON_PROGRESS_KEY='lexicon-comparison-progress-v1';
// Cooperative origin-wide serialization; older browsers keep the synchronous fallback.
function comparisonWithWriteLock(write,locks=globalThis.navigator?.locks){
 if(typeof locks?.request==='function')return locks.request(COMPARISON_PROGRESS_KEY,{mode:'exclusive'},write);
 return Promise.resolve().then(write);
}
let comparisonKnownIds=null;
function comparisonIds(){if(!comparisonKnownIds)comparisonKnownIds=new Set(Object.values(EDITORIAL.comparison_choices||{}).flat().map(q=>q.id));return comparisonKnownIds;}
function sanitizeComparisonProgress(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('invalid comparison progress');
 const out=Object.create(null),ids=comparisonIds();
 for(const [id,r] of Object.entries(raw)){if(!ids.has(id))continue;
  if(!r||!Number.isSafeInteger(r.attempts)||r.attempts<1||!Number.isSafeInteger(r.correct)||r.correct<0||r.correct>r.attempts||typeof r.lastCorrect!=='boolean'||(r.lastCorrect&&r.correct<1)||(!r.lastCorrect&&r.correct===r.attempts)||!Number.isSafeInteger(r.last)||r.last<1)throw Error('invalid comparison record');
  out[id]={attempts:r.attempts,correct:r.correct,lastCorrect:r.lastCorrect,last:r.last};
 }return out;
}
function comparisonReadProgress(){return sanitizeComparisonProgress(JSON.parse(localStorage.getItem(COMPARISON_PROGRESS_KEY)||'{}'));}
function comparisonDisplayProgress(){try{return comparisonReadProgress()}catch(e){return null}}
// Save a batch atomically. Failed writes leave the caller's queue intact.
function comparisonRecordBatch(entries){
 if(!entries.length)return true;
 try{const rows=comparisonReadProgress();
  for(const {q,answer,at} of entries){
   if(!comparisonIds().has(q.id)||!q.options.includes(answer)||!Number.isSafeInteger(at)||at<1)return false;
   const old=rows[q.id],correct=answer===q.answer,newest=!old||at>=old.last;
   rows[q.id]={attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+(correct?1:0),lastCorrect:newest?correct:old.lastCorrect,last:newest?at:old.last};
  }
  localStorage.setItem(COMPARISON_PROGRESS_KEY,JSON.stringify(sanitizeComparisonProgress(rows)));return true;
 }catch(e){return false}
}
function comparisonRecordAnswer(q,answer,at=Date.now()){return comparisonRecordBatch([{q,answer,at}]);}
function comparisonStats(questions,rows){if(!rows)return null;let tried=0,latestCorrect=0,missed=0;for(const q of questions){const r=rows[q.id];if(r){tried++;if(r.lastCorrect)latestCorrect++;else missed++;}}return {tried,latestCorrect,missed,total:questions.length};}
function comparisonStatusMarkup(questions,rows){const stat=comparisonStats(questions,rows);if(!stat)return '<span class="text-sub text-sm">学习记录暂不可读取</span>';return `<span class="text-sub text-sm">已练 ${stat.tried}/${stat.total} · 最近答对 ${stat.latestCorrect} · 待巩固 ${stat.missed}</span>`;}
function comparisonUpdateSummary(rows=comparisonDisplayProgress()){
 const all=Object.values(EDITORIAL.comparison_choices||{}).flat(),stat=comparisonStats(all,rows),node=$('contrast-learning-summary');
 if(node)node.textContent=stat?`全部语境题：已练 ${stat.tried}/${stat.total} · 最近答对 ${stat.latestCorrect} · 待巩固 ${stat.missed}`:'本地辨析记录无法读取；请检查存储或从备份恢复。';
 comparisonMixedUpdate(rows);
}
function comparisonUpdateCard(card,rows=comparisonDisplayProgress()){
 const questions=EDITORIAL.comparison_choices?.[card.dataset.comparisonKey]||[],status=card.querySelector('.comparison-learning-status'),retry=card.querySelector('[data-choice-action="history-missed"]'),stat=comparisonStats(questions,rows);
 if(status){status.hidden=false;status.innerHTML=comparisonStatusMarkup(questions,rows);}if(retry){retry.hidden=!stat?.missed;retry.textContent=`巩固历史错题 · ${stat?.missed||0} 题`;}
}
// Current rounds retain only transient state.
const comparisonPracticeRounds=new WeakMap();
function comparisonShuffle(items,random=Math.random){const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
function comparisonNewRound(questions,kind='full',random=Math.random){return {questions:comparisonShuffle(questions,random).map(q=>({...q,options:comparisonShuffle(q.options,random)})),base:[...questions],baseKind:kind,kind,index:0,correct:0,answered:'',missed:[],pending:[],saveNotice:'',saving:false,lastAnswerAt:0};}
// Restart always returns to the original selected pool, even after a wrong-answer-only round.
function comparisonRetryRound(previous,onlyMissed,random=Math.random){
 if(!previous||previous.saving||previous.index!==previous.questions.length)return null;
 const base=previous.base||previous.questions,baseKind=previous.baseKind||previous.kind;
 const questions=onlyMissed?previous.missed:base;if(!questions.length)return null;
 const next=comparisonNewRound(questions,onlyMissed?'missed':baseKind,random);next.base=base;next.baseKind=baseKind;next.pending=[...previous.pending];next.lastAnswerAt=previous.lastAnswerAt;return next;
}
function comparisonActiveCard(){return [...($('atlas-pairs')?.querySelectorAll('[data-comparison-key]')||[])].find(c=>comparisonPracticeRounds.has(c))||null;}
function comparisonActiveHost(){const panel=$('comparison-mixed');return panel&&comparisonPracticeRounds.has(panel)?panel:comparisonActiveCard();}
function comparisonFocusActive(){const active=comparisonActiveHost();if(!active)return false;navigate('semantics');active.scrollIntoView({block:'start',behavior:'instant'});(active.querySelector('[data-choice-feedback]')||active.querySelector('[data-choice-focus]'))?.focus({preventScroll:true});toast('请先结束当前辨析练习。');return true;}
function comparisonDirectoryControls(){return [$('contrast-pagination'),$('contrast-count'),document.querySelector('.atlas-comparisons .comparison-filter-row'),document.querySelector('.atlas-comparisons [data-lex-search="contrast"]')];}
function comparisonSingleVisibility(card,active){
 for(const el of [...comparisonDirectoryControls(),$('comparison-mixed')])el?.classList.toggle('comparison-mixed-hidden',active);
 const grid=$('atlas-pairs');grid.classList.toggle('comparison-single-active',active);
 for(const c of grid.querySelectorAll('[data-comparison-key]')){c.classList.toggle('comparison-single-current',active&&c===card);c.classList.toggle('comparison-mixed-hidden',active&&c!==card);}
}
function comparisonRoundDone(round){return Math.min(round.questions.length,round.index+(round.answered?1:0));}
function comparisonMayExit(round,ask=message=>confirm(message)){
 if(!round)return true;
 if(round.saving){toast('正在保存作答，请稍后再结束练习。');return false;}
 if(round.pending.length)return ask('仍有 '+round.pending.length+' 次作答未能保存。退出将丢失这些记录。确定退出？');
 const done=comparisonRoundDone(round);return done===0||done===round.questions.length||ask('当前练习尚未完成。已保存的答题记录会保留，但本轮未答题目与进度不会保留。确定退出？');
}
async function comparisonFlushPending(round,render=()=>{}){
 if(round.saving)return false;
 if(!round.pending.length)return true;
 const batch=[...round.pending];round.saving=true;round.saveNotice='';render();
 try{
  const saved=await comparisonWithWriteLock(()=>comparisonRecordBatch(batch));
  if(!saved)return false;
  round.pending.splice(0,batch.length);round.saveNotice=`已保存 ${batch.length} 次待写入作答。`;return true;
 }catch(e){return false;}finally{round.saving=false;}
}
async function comparisonSaveRoundAnswer(round,render){
 const wasPending=round.pending.length;const at=Math.max(Date.now(),round.lastAnswerAt+1);round.lastAnswerAt=at;
 round.pending.push({q:round.questions[round.index],answer:round.answered,at});round.saveNotice='';
 const saved=await comparisonFlushPending(round,render);if(saved&&!wasPending)round.saveNotice='';
 if(!saved)toast('本次答题暂未保存，可在练习中重试。');return saved;
}
async function comparisonRetrySave(card,round){
 if(!round||round.saving||!round.pending.length)return;
 await comparisonFlushPending(round,()=>comparisonPracticeRender(card,round));comparisonUpdateSummary();comparisonPracticeRender(card,round);
 const host=card.querySelector('.comparison-practice');(host.querySelector('[data-choice-action="retry-save"]')||host.querySelector('[data-choice-save-status]'))?.focus({preventScroll:true});
}
function comparisonImportBlocked(){if(section==='senses'&&senseDeck.length&&sensePosition<senseDeck.length&&!$('sense-quiz').classList.contains('hidden')){toast('请先结束义项练习，再导入学习记录。');return true;}if(comparisonActiveHost()){toast('请先结束辨析练习，再导入学习记录。');return true;}return false;}
function comparisonChoiceTransition(round,action,value){
 if(round.saving)return false;
 if(action==='answer'&&!round.answered&&round.index<round.questions.length){
  const q=round.questions[round.index];if(!q.options.includes(value))return false;
  round.answered=value;if(value===q.answer)round.correct++;else round.missed.push(q);return true;
 }
 if(action==='next'&&round.answered&&round.index<round.questions.length){round.index++;round.answered='';return true;}
 return false;
}
function comparisonPracticeRender(card,round){
 const host=card.querySelector('.comparison-practice');
 const q=round.questions[round.index],total=round.questions.length,done=comparisonRoundDone(round);
 const progress=`<div class="comparison-choice-progress"><div class="text-sub text-sm">${round.kind==='missed'?'错题重练':round.kind==='history'?'历史错题':round.kind==='mixed-new'?'混合 · 未练':round.kind==='mixed-missed'?'混合 · 待巩固':round.kind==='mixed-all'?'混合 · 随机':'语境选词'} · 已答 ${done}/${total} · 正确 ${round.correct}</div><progress max="${total}" value="${done}" aria-label="本轮答题进度">${done}/${total}</progress>${round.saving?'<p class="text-sub text-sm comparison-saving" role="status">正在保存作答…</p>':round.pending.length?`<div class="comparison-save-warning"><p class="text-sm" role="status">有 ${round.pending.length} 次作答待保存。请勿刷新或关闭页面。</p><button class="lex-return-action" type="button" data-choice-action="retry-save">重试保存</button></div>`:round.saveNotice?`<p class="text-sub text-sm" role="status" tabindex="-1" data-choice-save-status>${escapeHTML(round.saveNotice)}</p>`:''}</div>`;
 if(!q){host.innerHTML=`${progress}<h4 tabindex="-1" data-choice-focus>本轮完成 · ${round.correct}/${total} 题正确</h4><p class="text-sub text-sm">${round.missed.length?`还有 ${round.missed.length} 道错题，可只重练这些语境。`:'本轮全部答对。'} 本练习不改变单词或义项的间隔复习计划。</p><div class="comparison-choice-actions">${round.missed.length?`<button class="action" type="button" data-choice-action="retry-missed">重练错题 · ${round.missed.length} 题</button>`:''}<button class="lex-return-action" type="button" data-choice-action="restart">${round.base.length>total?`重练原始题组 · ${round.base.length} 题`:'重练全部'}</button><button class="lex-return-action" type="button" data-choice-action="close">返回辨析</button></div>`;}
 else{const answered=!!round.answered,correct=round.answered===q.answer;
 host.innerHTML=`${progress}<div class="text-sub text-sm">第 ${round.index+1} / ${total} 题 · 选择最符合语境的表达</div><h4 tabindex="-1" data-choice-focus lang="en">${escapeHTML(q.stem)}</h4><div class="comparison-choice-options" role="group" aria-label="选择最适合语境的词">${q.options.map(option=>`<button type="button" class="lex-return-action" data-choice-action="answer" data-choice-value="${escapeHTML(option)}" ${answered?`disabled data-choice-result="${option===q.answer?'correct':option===round.answered?'incorrect':'other'}"`:''}>${escapeHTML(option)}${answered&&option===q.answer?' · 正确答案':answered&&option===round.answered?' · 你的选择':''}</button>`).join('')}</div>${answered?`<div class="comparison-choice-feedback" tabindex="-1" data-choice-feedback><strong>${correct?'回答正确':'参考答案：'+escapeHTML(q.answer)}</strong><p>${escapeHTML(q.explanation)}</p><p class="text-sub text-sm">${escapeHTML(q.zh)}</p></div><div class="comparison-choice-actions"><button type="button" class="action" data-choice-action="next" ${round.saving?'disabled aria-disabled="true"':''}>${round.index+1===total?'查看结果':'下一题'}</button></div>`:''}`;}
 (host.querySelector('[data-choice-feedback]')||host.querySelector('[data-choice-focus]'))?.focus({preventScroll:true});
}
async function comparisonPracticeClick(e){
 const button=e.target.closest('[data-choice-action]');if(!button)return;
 const card=button.closest('[data-comparison-key]');if(!card)return;
 const action=button.dataset.choiceAction,host=card.querySelector('.comparison-practice'),start=card.querySelector('.comparison-start'),explanation=card.querySelector('.comparison-explanation');
 if(!host||!start||!explanation)return;
 if(action==='close'||(action==='start'&&comparisonPracticeRounds.has(card))){if(!comparisonMayExit(comparisonPracticeRounds.get(card)))return;comparisonPracticeRounds.delete(card);comparisonSingleVisibility(card,false);host.hidden=true;host.replaceChildren();explanation.hidden=false;card.querySelector('.atlas-pair-words').hidden=false;start.setAttribute('aria-expanded','false');start.textContent=`语境选词 · ${EDITORIAL.comparison_choices[card.dataset.comparisonKey].length} 题`;const key=card.dataset.comparisonKey;contrastFilter();const restored=[...$('atlas-pairs').querySelectorAll('[data-comparison-key]')].find(c=>c.dataset.comparisonKey===key);const target=restored?.querySelector('.comparison-start')||$('contrast-count');target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'});return;}
 if(action==='start'||action==='restart'||action==='retry-missed'||action==='history-missed'){
  const previous=comparisonPracticeRounds.get(card);
  if((action==='start'||action==='history-missed')&&comparisonActiveHost())return;
  const all=EDITORIAL.comparison_choices?.[card.dataset.comparisonKey]||[],rows=action==='history-missed'?comparisonDisplayProgress():null;
  const questions=action==='history-missed'?all.filter(q=>rows?.[q.id]?.lastCorrect===false):all;
  const round=action==='restart'||action==='retry-missed'?comparisonRetryRound(previous,action==='retry-missed'):questions.length?comparisonNewRound(questions,action==='history-missed'?'history':'full'):null;if(!round)return;
  comparisonPracticeRounds.set(card,round);comparisonSingleVisibility(card,true);host.hidden=false;const historyButton=card.querySelector('[data-choice-action="history-missed"]');if(historyButton)historyButton.hidden=true;const status=card.querySelector('.comparison-learning-status');if(status)status.hidden=true;explanation.hidden=true;card.querySelector('.atlas-pair-words').hidden=true;start.setAttribute('aria-expanded','true');start.textContent='结束练习 · 返回辨析';comparisonPracticeRender(card,round);card.scrollIntoView({block:'start',behavior:'instant'});return;
 }
 const round=comparisonPracticeRounds.get(card);if(action==='retry-save'){comparisonRetrySave(card,round);return;}if(round&&comparisonChoiceTransition(round,action,button.dataset.choiceValue)){if(action==='answer'){await comparisonSaveRoundAnswer(round,()=>comparisonPracticeRender(card,round));comparisonUpdateSummary();}comparisonPracticeRender(card,round);}
}
// v359: independent cross-topic session, with a diverse bounded question pool.
const COMPARISON_MIXED_LIMIT=12;
function comparisonMixedPool(groups,mode,rows,limit=COMPARISON_MIXED_LIMIT,random=Math.random){
 if(!['all','new','missed'].includes(mode)||(mode!=='all'&&!rows)||!Number.isSafeInteger(limit)||limit<1)return [];
 const queues=comparisonShuffle(Object.values(groups||{}).map(qs=>comparisonShuffle(qs.filter(q=>mode==='all'||(mode==='new'?!rows[q.id]:rows[q.id]?.lastCorrect===false)),random)).filter(qs=>qs.length),random);
 const out=[],seen=new Set();while(out.length<limit&&queues.some(qs=>qs.length)){for(const qs of queues){if(out.length>=limit)break;const q=qs.shift();if(q&&!seen.has(q.id)){seen.add(q.id);out.push(q);}}}return out;
}
function comparisonMixedUpdate(rows=comparisonDisplayProgress()){
 const panel=$('comparison-mixed');if(!panel)return;
 const all=Object.values(EDITORIAL.comparison_choices||{}).flat(),stat=comparisonStats(all,rows);
 for(const [mode,count] of [['all',all.length],['new',stat?stat.total-stat.tried:null],['missed',stat?stat.missed:null]]){
  const b=panel.querySelector(`[data-mixed-mode="${mode}"]`);if(!b)continue;
  b.disabled=count===null||count===0;b.textContent=`${{all:'随机混合',new:'仅未练',missed:'待巩固'}[mode]} · ${count===null?'不可读取':`${Math.min(count,COMPARISON_MIXED_LIMIT)} / ${count} 题`}`;
 }
}
function comparisonMixedVisibility(active){
 const panel=$('comparison-mixed');panel.querySelector('.comparison-mixed-controls').hidden=active;
 panel.querySelector('.comparison-practice').hidden=!active;panel.querySelector('.comparison-mixed-exit').hidden=!active;
 // Hide the answer-bearing directory while the fixed mixed session is active.
 for(const el of [$('atlas-pairs'),...comparisonDirectoryControls()])el?.classList.toggle('comparison-mixed-hidden',active);
}
async function comparisonMixedClick(e){
 const button=e.target.closest('[data-mixed-mode],[data-choice-action]');if(!button||button.disabled)return;
 const panel=$('comparison-mixed'),host=panel.querySelector('.comparison-practice'),mode=button.dataset.mixedMode,action=button.dataset.choiceAction;
 let round=comparisonPracticeRounds.get(panel);
 if(mode){if(round)return;if([...$('atlas-pairs').querySelectorAll('[data-comparison-key]')].some(c=>comparisonPracticeRounds.has(c))){toast('请先结束正在进行的单组练习。');return;}const questions=comparisonMixedPool(EDITORIAL.comparison_choices,mode,comparisonDisplayProgress());if(!questions.length){comparisonMixedUpdate();return;}
  round=comparisonNewRound(questions,'mixed-'+mode);comparisonPracticeRounds.set(panel,round);comparisonMixedVisibility(true);comparisonPracticeRender(panel,round);panel.scrollIntoView({block:'start',behavior:'instant'});return;
 }
 if(!round)return;
 if(action==='retry-save'){comparisonRetrySave(panel,round);return;}
 if(action==='close'){if(!comparisonMayExit(round))return;comparisonPracticeRounds.delete(panel);host.replaceChildren();comparisonMixedVisibility(false);contrastFilter();panel.querySelector('[data-mixed-mode="all"]').focus({preventScroll:true});return;}
 if(action==='restart'||action==='retry-missed'){
  const next=comparisonRetryRound(round,action==='retry-missed');if(!next)return;comparisonPracticeRounds.set(panel,next);comparisonPracticeRender(panel,next);return;
 }
 if(comparisonChoiceTransition(round,action,button.dataset.choiceValue)){if(action==='answer'){await comparisonSaveRoundAnswer(round,()=>comparisonPracticeRender(panel,round));comparisonUpdateSummary();}comparisonPracticeRender(panel,round);}
}
window.addEventListener('beforeunload',event=>{const host=comparisonActiveHost(),round=host&&comparisonPracticeRounds.get(host);if(round?.pending.length){event.preventDefault();event.returnValue='';}});
function comparisonRefreshExternal(){
 const rows=comparisonDisplayProgress();comparisonUpdateSummary(rows);
 const cards=[...$('atlas-pairs').querySelectorAll('[data-comparison-key]')];
 // Do not discard an active individual round to refresh another tab's results.
 if(!cards.some(c=>comparisonPracticeRounds.has(c))&&!comparisonPracticeRounds.has($('comparison-mixed'))&&comparisonMissedOnly()){contrastFilter();return;}
 for(const card of cards)if(!comparisonPracticeRounds.has(card))comparisonUpdateCard(card,rows);
}

/* Enhancements to existing render functions are installed without altering word data. */
const oldRenderSemantic=renderSemantic;
renderSemantic=function(){if(!oldRenderSemantic())return;document.querySelectorAll('#semantic-index [data-sem-open]').forEach(t=>{
  const n=SEMANTIC_LESSONS[t.dataset.semOpen];if(!n)return;
  let span=t.querySelector('.sem-tile-insight');if(!span){span=document.createElement('span');span.className='sem-tile-insight';const anchor=t.querySelector('.sem-tile-bottom');t.insertBefore(span,anchor||null)}span.textContent=n.core;
 });
};
const oldRenderSemanticDetail=renderSemanticDetail;
renderSemanticDetail=function(){oldRenderSemanticDetail();$('semantic-lesson').innerHTML=renderSemanticLesson(semanticActive)};
const oldOpenSemantic=openSemantic;
openSemantic=function(id){if(!SEMANTIC_BY_ID.has(id))return;$('atlas-curated').open=true;oldOpenSemantic(id);revealReadingNode($('semantic-detail-title'),true)};
const oldAtlasRenderPairs=atlasRenderPairs;
atlasRenderPairs=function(){renderSemanticComparisons()};


let semanticReturnContext=null;
const CONTRAST_PAGE_SIZE=16;
let contrastPage=0;
function contrastFilter(moveFocus=false){
 // Keep the live DOM and its round state until the learner explicitly exits.
 if(comparisonActiveHost()){comparisonUpdateSummary();return;}
 if(!comparisonIndex)comparisonIndex=buildComparisonIndex(EDITORIAL.contrast_guides,semanticContrastPairs);
 const rows=comparisonDisplayProgress();comparisonUpdateSummary(rows);
 const chosen=comparisonPracticeRecords(comparisonMatches(comparisonIndex,$('contrast-search').value,comparisonHeadwordsOnly()),comparisonPracticeOnly(),comparisonMissedOnly(),rows);
 const pages=Math.max(1,Math.ceil(chosen.length/CONTRAST_PAGE_SIZE));
 contrastPage=Math.max(0,Math.min(contrastPage,pages-1));
 const first=contrastPage*CONTRAST_PAGE_SIZE,last=Math.min(first+CONTRAST_PAGE_SIZE,chosen.length);
 $('atlas-pairs').innerHTML=chosen.length?chosen.slice(first,last).map(g=>comparisonCard(g,rows)).join(''):'<p class="prep-empty">未找到匹配的辨析。请尝试其他关键词或取消筛选。</p>';
 const count=$('contrast-count');count.textContent=chosen.length?`${chosen.length} 组匹配 · 显示 ${first+1}–${last} 组`:'0 组匹配';
 $('contrast-prev').disabled=contrastPage===0;$('contrast-more').disabled=contrastPage>=pages-1;
 $('contrast-pagination').hidden=pages===1;
 $('contrast-page').textContent=`${contrastPage+1} / ${pages}`;
 if(moveFocus){count.focus({preventScroll:true});count.scrollIntoView({block:'start',behavior:'instant'})}
}
function semanticShowReturn(){
 const c=semanticReturnContext;
 if(!c){$('semantic-explore-return').classList.add('hidden');return}
 $('semantic-explore-title').textContent=`返回：${c.title}`;
 $('semantic-explore-return').classList.remove('hidden');
}
function semanticRestoreContext(){
 const c=semanticReturnContext;if(!c)return;
 if(c.comparison&&comparisonFocusActive())return;
 if(c.root){semanticReturnContext=null;semanticShowReturn();openRoot(c.root);return;}
 atlasDomain=c.domain;atlasTopic=c.topic;semanticActive=c.legacy;
 navigate('semantics');$('atlas-curated').open=true;atlasRender();renderSemantic();
 semanticReturnContext=null;semanticShowReturn();
 if(c.comparison){
  const r=c.comparison;$('contrast-search').value=r.query;comparisonMode(r.headwords);comparisonPracticeMode(r.practice);comparisonMissedMode(r.missed);
  $('contrast-search').dispatchEvent(new Event('input',{bubbles:true}));contrastPage=r.page;contrastFilter();
  const card=[...$('atlas-pairs').querySelectorAll('[data-comparison-key]')].find(el=>el.dataset.comparisonKey===r.key);
  const target=[...card?.querySelectorAll('[data-related-word]')||[]].find(el=>el.dataset.relatedWord===r.word)||$('contrast-count');
  target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'});return;
 }
 const target=c.legacy?$('semantic-detail'):c.topic?$('atlas-topic-detail'):$('semantics-page');
 setTimeout(()=>target.scrollIntoView({behavior:'smooth',block:'start'}),40);
}

/* Accessible, theme-consistent custom dropdowns, preserving native <select> values and change events. */


function rootSyncSelect(id, value) { return rootsSection?.rootSyncSelect(id, value); }
function renderRoots() { return rootsSection?.renderRoots(); }
function renderRootDetail() { return rootsSection?.renderRootDetail(); }
function renderRootMembers() { return rootsSection?.renderRootMembers(); }
function openRoot(id) { return rootsSection?.openRoot(id); }
function etymologyPanel(w) { return rootsSection ? rootsSection.etymologyPanel(w) : ''; }
function openLinkedWordInLibrary(word,scrollToTitle=true){
 const w=lookup.get(word);if(!w)return;
 atlasBrowseSet=null;$('atlas-scope-bar').classList.add('hidden');
 ['origin','difficulty','frequency','verbal','pos','state','dialect-filter','study-focus','group-filter'].forEach(k=>rootSyncSelect(k,'all'));
 activeCollectionId='';$('search').value='';focusedWord=word;
 navigate('all',false,word);
 if(scrollToTitle)$('library-title').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}
function openLinkedWord(word,scrollToTitle=true){
 const w=lookup.get(word);if(!w)return;
 if($('semantic-preview')){semanticOpenInline(word,document.activeElement);return;}
 openLinkedWordInLibrary(word,scrollToTitle);
}


const derivationsByWord=new Map();
for(const [id,arr] of Object.entries(DERIVATION_GROUPS)) {
 const found=[...new Set(arr)].filter(x=>lookup.has(x));
 if(found.length<2)continue;
 for(const word of found) {
  const previous=derivationsByWord.get(word)||[];
  previous.push({id,words:found});
  derivationsByWord.set(word,previous);
 }
}
const contrastsByWord=new Map();
for(const p of EXTENDED_CONTRASTS){
 if(!lookup.has(p.a)||!lookup.has(p.b))continue;
 for(const word of [p.a,p.b]){
  const earlier=contrastsByWord.get(word)||[];
  if(!earlier.some(x=>x.a===p.a&&x.b===p.b))earlier.push(p);
  contrastsByWord.set(word,earlier);
 }
}
function precisionPanel(w){
 const raw=USAGE_NOTES[w.word],v=V30_USAGE_EXAMPLES[w.word];const u=raw&&v&&raw[1]?.length===1&&raw[1][0][0]===v[0]&&raw[2]===v[2]?null:raw;
 const forms=(derivationsByWord.get(w.word)||[]).slice(0,2);
 const contrasts=LEX40_CONTRASTS[w.word]?.length?[]:(contrastsByWord.get(w.word)||[]).slice(0,3);
 if(!u&&!forms.length&&!contrasts.length)return '';
 const usage=u?`<div class="precision-usage">
 ${showZh&&u[0]!==u[1]?.[0]?.[1]?`<p class="precision-lead">${escapeHTML(u[0])}</p>`:''}
 <div class="precision-label">Useful patterns · 常用搭配</div>
 <div class="precision-patterns">${u[1].map(p=>`<div class="precision-pattern"><strong>${escapeHTML(p[0])}</strong>${showZh?`<span>${escapeHTML(p[1])}</span>`:''}</div>`).join('')}</div>
 <blockquote lang="en" class="precision-example">${escapeHTML(u[2])}</blockquote>
 ${showZh&&u[4]?`<p class="lex42-usage-translation" lang="zh-CN">${escapeHTML(u[4])}</p>`:''}${showZh&&u[3]?`<p class="precision-caution"><strong>使用提示</strong> ${escapeHTML(u[3])}</p>`:''}
 </div>`:'';
 const formSection=forms.map(g=>`<div class="precision-deriv-group"><div class="precision-label">Word family · 同源与派生</div><div class="precision-links">${g.words.map(word=>word===w.word?`<span class="precision-current">${escapeHTML(word)}</span>`:`<button type="button" data-related-word="${escapeHTML(word)}">${escapeHTML(word)}</button>`).join('')}</div></div>`).join('');
 const contrastSection=contrasts.length?`<div class="precision-contrasts"><div class="precision-label">Frequently confused · 易混淆词</div>${contrasts.map(c=>{let other=c.a===w.word?c.b:c.a;return `<div class="precision-contrast"><button type="button" data-related-word="${escapeHTML(other)}">${escapeHTML(other)} <svg class="lex-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7m-8 0h8v8"/></svg></button>${showZh?`<p>${escapeHTML(c.note)}</p>`:''}<div class="precision-contrast-examples" lang="en"><span>${escapeHTML(c.exampleA)}</span><span>${escapeHTML(c.exampleB)}</span></div></div>`}).join('')}</div>`:'';
 return `<section class="precision-panel"><div class="minor-title">精准用法与关联 <span>USAGE & CONNECTIONS</span></div>${usage}${formSection}${contrastSection}</section>`;
}


// Curated meanings for polysemous high-frequency words, with contextual examples.
// Common words with several sharply different senses, tagged by part of speech.
const SENSE_GLANCE=EDITORIAL.pairs;
// Keep the curated-filter count consistent with the actual dataset in future versions.
document.querySelectorAll('.lex-switch-count').forEach(el=>{el.textContent=Object.keys(SENSE_GLANCE).length.toLocaleString('en-US')});
function senseFocusPanel(w){
 const senses=SENSE_FOCUS[w.word];if(!senses?.length)return '';
 return `<section class="sense-focus-panel"><div class="minor-title">词义精读 <span>· MEANING IN CONTEXT</span></div><div class="sense-focus-grid">${senses.map(([pos,en,zh,example])=>`<div class="sense-focus-card"><div class="sense-focus-top"><span class="sense-focus-pos">${escapeHTML(pos)}</span><strong>${escapeHTML(en)}</strong></div>${showZh?`<p class="sense-focus-zh">${escapeHTML(zh)}</p>`:''}<p class="sense-focus-example" lang="en">${escapeHTML(example)}</p></div>`).join('')}</div><p class="sense-focus-caption">不同词性或语境可能对应不同读音、搭配与意思。此处为重点义项示例；全部词典释义仍保留在下方。</p></section>`;
}


/* v22: learner-focused verb patterns and sense distinctions. */

// Lexicon v25 · curated UK/US contrasts. No automatic letter-rule conversions.


/* v37 curated bilingual additions: independent short explanations, not unreviewed gloss translation. */
/* v37 contextual examples */

/* v38 — concise bilingual explanations for frequent vocabulary. */
function v30UsageNote(word){const x=V30_USAGE_EXAMPLES[word];if(!x)return '';return `<div class="lex-usage-note"><div class="lex-usage-note-title">IN CONTEXT · 实际用法</div><div class="lex-usage-note-pattern">${escapeHTML(x[0])} ${showZh?`<span>${escapeHTML(x[1])}</span>`:''}</div><p lang="en">${escapeHTML(x[2])}</p>${showZh?`<p lang="zh-CN">${escapeHTML(x[3])}</p>`:''}</div>`;}

/* v40: contextual disambiguation. Compare English examples instead of guessing from a single gloss. */
function lex40ContrastPanel(word){
 const notes=LEX40_CONTRASTS[word]||[],total=comparisonsForWord(word).length;
 if(!notes.length&&!total)return '';
 const cards=notes.slice(0,2).map(c=>{
   const links=c.words.map(x=>lookup.has(x)?`<button type="button" data-related-word="${escapeHTML(x)}" title="查看 ${escapeHTML(x)} 的词条">${escapeHTML(x)}</button>`:`<span>${escapeHTML(x)}</span>`).join('');
   const examples=c.examples.map(([en,zh])=>`<div class="lex40-contrast-example"><p lang="en">${escapeHTML(en)}</p>${showZh?`<p lang="zh-CN">${escapeHTML(zh)}</p>`:''}</div>`).join('');
   return `<section class="lex40-contrast-card rounded-md border border-rule bg-panel" aria-label="英语易混词辨析"><div class="lex40-contrast-head"><span class="lex40-contrast-title">WORD CHOICES · 易混辨析</span><div class="lex40-contrast-links">${links}</div></div>${showZh?`<p class="lex40-contrast-explain">${escapeHTML(c.rule)}</p>`:''}<div class="lex40-contrast-examples">${examples}</div></section>`;
 }).join('');
 return cards+(total?`<div class="comparison-detail-link"><button type="button" class="lex-return-action" data-word-comparisons="${escapeHTML(word)}">查看全部相关辨析 · ${total} 组 ↗</button></div>`:'');
}


/* v42 · selected bilingual explanations and usage notes (source: versioned curated-bilingual JSON). */

/* v43 · additional editorially paired senses, usage and comparisons. */

/* v44: concise, sense-aligned high-impact adverbs and academic expressions. */


/* v45: matched high-frequency senses, contextual examples and word-choice guidance. */


/* v46: sense-aligned editorial refinements; no inferred/automatic gloss matching. */


/* v47 · curated editorial updates; no automated meaning guesswork. */


/* v48: sense-verified bilingual notes, contextual usage & contrast guides */
// Deep dictionary material is rendered once per attached disclosure, on demand.
function entryExample(w){const normalize=x=>String(x||'').normalize('NFKC').trim().replace(/\s+/g,' ').replace(/\.$/,'');const duplicate=normalize(w.example)===normalize(V30_USAGE_EXAMPLES[w.word]?.[2]);return `${w.example&&!duplicate?`<section class="lex-sentence-example" aria-label="语境例句"><h4 class="minor-title detail-section-spacing">In a sentence <span lang="zh-CN">· 语境例句</span></h4><blockquote class="quote-ex" lang="en">${escapeHTML(w.example)}</blockquote></section>`:''}`}
function renderDeepEntry(w){
 const matchedPair=SENSE_GLANCE[w.word],glanceEn=matchedPair?.[0]||w.definition;
 const examLabels={'中':'中考','高':'高考','四':'CET-4','六':'CET-6','研':'考研','托':'TOEFL','雅':'IELTS','宝':'GRE'};const examOverview=w.examTags?`<div class="exam-roles"><span>词汇组</span>${[...w.examTags].map(t=>`<span class="exam-role">${examLabels[t]||t}</span>`).join('')}</div>`:'';
 const expl=w.explain?`<p class="detail-story">${escapeHTML(w.explain)}</p>`:'';
 const book=w.bookDefinition?`<section class="book-panel"><div class="minor-title">Verbal Advantage · Level ${w.va}, word ${w.vaOrder}</div><p class="book-definition">${escapeHTML(w.bookDefinition)}</p>${w.bookExplanation?`<p class="book-discussion">${escapeHTML(w.bookExplanation)}</p>`:''}<div class="book-credit"><span>Charles Harrington Elster · ${w.bookTruncated?'Selected discussion':'Keyword discussion'}</span><span>p. ${w.bookPage}</span></div></section>`:'';
 const glossItem=(sense,i)=>`<li><span class="sense-number">${String(i+1).padStart(2,'0')}</span><span>${escapeHTML(sense)}</span></li>`;
 const gl=w.glosses||[]; const primary=gl.slice(0,6);const more=gl.slice(6);
 const glosses=gl.length?`<div class="minor-title">Distinct meanings · Dictionary senses <span class="sense-total">${gl.length} senses</span></div><ol class="sense-list">${primary.map(glossItem).join('')}</ol>${more.length?`<details class="sense-more"><summary>显示其他 ${more.length} 个词典义项</summary><ol class="sense-list" start="7">${more.map((x,i)=>glossItem(x,i+6)).join('')}</ol></details>`:''}`:'';
 const detailZh=showZh&&matchedPair&&w.zh?`<div class="minor-title">中文释义 · Chinese meaning</div><p class="detail-zh">${escapeHTML(w.zh)}</p>`:'';
 return `${matchedPair&&w.definition!==glanceEn?`<details class="lex-original-meaning"><summary>查看词典英文原文与详细说明</summary><p lang="en" class="detail-text">${escapeHTML(w.definition)}</p></details>`:''}${examOverview}${detailZh}${expl}${learnerEntryPanel(w)}${prepEntryPanel(w)}${semanticPanel(w)}${synonymsPanel(w)}${glosses}${book}`;
}
function completeSynonyms(pending,w){
 ensureSenseIndex().then(()=>{
  if(pending.isConnected)pending.outerHTML=synonymsPanel(w);
 }).catch(error=>{
  console.error('Lexicon synonym index',error);
  if(!pending.isConnected)return;
  pending.removeAttribute('aria-busy');
  const status=pending.querySelector('[role="status"]');status.textContent='同义词索引未能完成。';
  const retry=document.createElement('button');retry.type='button';retry.className='syn-word';retry.textContent='重试';
  retry.addEventListener('click',()=>{retry.remove();pending.setAttribute('aria-busy','true');status.textContent='正在准备同义词索引…';completeSynonyms(pending,w)},{once:true});pending.append(retry);
 });
}
function hydrateDeepEntry(details){
 if(!details.open||details.dataset.hydrated)return;
 const word=details.closest('[data-entry-word]')?.dataset.entryWord,w=lookup.get(word);
 const content=details.querySelector(':scope > .lex40-deep-content');
 if(!w||!content)return;
 content.innerHTML=renderDeepEntry(w);details.dataset.hydrated="1";
 const pending=content.querySelector('[data-synonyms-pending]');
 if(pending)completeSynonyms(pending,w);

}
function entryHTML(w,index,list){const p=getP(w.word),open=expanded===w.word,id=escapeHTML(w.word);
 let source=w.supplemental?((w.origin||'词汇补充')+' · 原创'):w.core?'托福精选':w.va?'Verbal Advantage':'阅读拓展';
 const right=w.freqPages?`约每 ${fmt(w.freqPages)} 页出现一次`:'词频未收录';
 const poses=partsOfSpeech(w);
 const matchedPair=SENSE_GLANCE[w.word];
 const glanceEn=matchedPair?.[0]||w.definition;
 const glanceZh=matchedPair?.[1]||w.zh||w.zhBrief||'';
 // All entries retain Chinese dictionary meanings. Only independently edited pairs
 // receive a matched bilingual label; generic dictionary senses are never
 // misrepresented as sentence-by-sentence translations.
 const meaningHeader=matchedPair?'双语词义 · 重点义项':'词典释义 · 意义概览';
 const meaningStatus=matchedPair?'<span class="lex-meaning-verified">校订对照</span>':'';
 const meaningChinese=showZh&&glanceZh?`<div lang="zh-CN" class="lex-meaning-zh"><span class="lex-meaning-subtitle">中文${matchedPair?'讲解':'释义'}</span><p>${escapeHTML(glanceZh)}</p></div>`:'';
 const bilingualPanel=open?`<section class="lex-meaning-pair rounded-lg border border-rule bg-wash px-4 py-4 md:p-5" aria-label="词义解释"><div class="lex-meaning-label"><span class="lex-meaning-kicker">${meaningHeader}</span>${meaningStatus}</div><div class="lex-meaning-english"><span class="lex-meaning-subtitle">英文说明</span><p lang="en" class="lex-meaning-en">${escapeHTML(glanceEn)}</p></div>${meaningChinese}<div class="lex46-meaning-actions"><button type="button" class="lex46-copy-meaning" data-copy-meaning="${id}" title="复制当前词义解释" aria-label="复制 ${id} 的词义解释"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>复制释义</span></button></div></section>`:'';
 const chinese=showZh?(glanceZh?`<div class="entry-zh" title="${escapeHTML(glanceZh)}">${escapeHTML(glanceZh)}</div>`:'' ):'';
 const ipa=w.ipa?`<span class="word-ipa" title="ECDICT 词典发音标注（不一定是标准 IPA）">/${escapeHTML(w.ipa.replace(/^\/+|\/+$/g,''))}/</span>`:'';
 return `<article data-entry-word="${id}" data-surface="reading" class="entry min-w-0 rounded-lg border border-rule bg-panel transition-colors duration-150 ${open?'expanded':''}"><div class="entry-head grid min-w-0 items-center gap-3" data-entry-header="${id}">
  <div class="entry-name"><span class="wordname">${id}</span><span class="part">${escapeHTML(poses.join(' / '))}</span><div class="word-foot">${source} · ${right}</div>${dialectMini(w)}${w.bookPronunciation?`<div class="word-pron" title="Verbal Advantage 发音拼写">/${escapeHTML(w.bookPronunciation)}/</div>`:ipa}</div>
  <div class="entry-meaning"><div class="entry-def" title="${escapeHTML(glanceEn)}">${escapeHTML(glanceEn)}</div>${chinese}</div>
  <div class="tagbar">${tag(w)}${dialectTag(w)}<div class="entry-actions"><button class="square ${p.star?'on':''}" data-star="${id}" title="${p.star?'取消收藏':'收藏'}" aria-label="${p.star?'取消收藏':'收藏'} ${id}" aria-pressed="${!!p.star}">${actIcon('star')}</button><button class="square ${p.stage>=2?'learned':''}" data-known="${id}" title="${p.stage>=2?'取消已掌握':'标记已掌握'}" aria-label="${p.stage>=2?'取消已掌握':'标记掌握'} ${id}" aria-pressed="${p.stage>=2}">${actIcon('known')}</button><button class="square" data-speak="${escapeHTML(dialectMainSpelling(w)?.us||w.word)}" data-accent="us" title="美音 · 在线录音优先，失败后朗读" aria-label="美式发音 ${id}">${actIcon('speak')}<span class="accent-mark">US</span></button><button class="square" data-speak="${escapeHTML(dialectMainSpelling(w)?.uk||w.word)}" data-accent="uk" title="英音 · 在线录音优先，失败后朗读" aria-label="英式发音 ${id}">${actIcon('speak')}<span class="accent-mark">UK</span></button></div><button class="expand-toggle" data-open="${id}" aria-expanded="${open}" aria-label="${open?'收起':'展开'} ${id} 的详细释义" title="${open?'收起释义':'展开详细释义'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></div></div>
 ${open?`<div class="more-detail">${Array.isArray(list)?`<nav class="lex44-reading-nav" aria-label="词条阅读导航"><span class="lex44-reading-caption">连续阅读 <span class="lex44-reading-position" aria-label="当前词条位置">${fmt(index+1)} / ${fmt(list.length)}</span></span><div class="lex44-reading-actions"><button type="button" data-entry-step="-1" aria-label="查看上一词" ${index===0?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg>上一词</button><button type="button" data-entry-step="1" aria-label="查看下一词" ${index===list.length-1?'disabled':''}>下一词<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div></nav>`:''}<div class="details-grid"><div class="entry-detail-main">${bilingualPanel}${v30UsageNote(w.word)}${entryExample(w)}${etymologyPanel(w)}${lex40ContrastPanel(w.word)}${dialectPanel(w)}${senseFocusPanel(w)}${precisionPanel(w)}${senseLink(w.word)}${wordPathPanel(w.word,'dictionary')}${readingCourseLinks(w.word)}${compactStudyExtras(w.word)}<details class="lex40-deep-details"><summary><span>深入阅读 · 更多词典义项与百科说明</span><span class="lex40-deep-arrow"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></summary><div class="lex40-deep-content"></div></details></div><div class="side-details"><div class="stat-detail"><div class="minor-title">学习难度</div><div class="val">D${w.level} / 10 · 难度估算</div><p>学习分级仅供参考，不是官方 CEFR 或托福等级。</p></div><div class="stat-detail"><div class="minor-title">词频分级</div><div class="val">${wordBand(w)} / 10 · ${right}</div><p>词典语料内相对使用频率，不是考试出现概率。</p></div>${w.va?`<div class="stat-detail"><div class="minor-title">Verbal Advantage</div><div class="val">Level ${w.va} / 10</div></div>`:''}<button class="action" data-review="${id}">加入明日复习</button></div></div></div>`:''}</article>`}
function renderPager(totalPages){
 const el=$('pagination');if(!el)return;
 if(!filtered.length){el.innerHTML='';return}
 const btn=(label,page,extra='',disabled=false)=>`<button type="button" data-page="${page}" class="${extra}" ${disabled?'disabled':''} ${extra==='current'?'aria-current="page"':''} aria-label="${extra.includes('pager-prev')?'上一页':extra.includes('pager-next')?'下一页':'跳转到第 '+page+' 页'}">${label}</button>`;
 const range=new Set([1,totalPages]);for(let p=Math.max(1,currentPage-2);p<=Math.min(totalPages,currentPage+2);p++)range.add(p);
 const pages=[...range].sort((a,b)=>a-b);let numbers='',prior=0;for(const p of pages){if(prior&&p-prior>1)numbers+=`<span class="page-ellipsis" aria-hidden="true">…</span>`;numbers+=btn(p,p,p===currentPage?'current':'');prior=p}
 el.innerHTML=`${btn('<svg class="pager-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',Math.max(1,currentPage-1),'pager-arrow pager-prev',currentPage===1)}${numbers}${btn('<svg class="pager-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',Math.min(totalPages,currentPage+1),'pager-arrow pager-next',currentPage===totalPages)}<span class="page-fraction">第 ${fmt(currentPage)} / ${fmt(totalPages)} 页</span>${totalPages>10?`<label class="page-jump">跳至 <input id="page-jump" type="number" min="1" max="${totalPages}" value="${currentPage}" aria-label="输入页码"/> 页 <button type="button" data-jump="1">跳转</button></label>`:''}`;
}
function render(reset=true){cancelPendingSearch();if(reset)currentPage=1;filtered=pick();renderFilteredPage()}
// Presentation-only updates reuse the last committed result set.
function renderFilteredPage(){const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));currentPage=Math.min(totalPages,Math.max(1,currentPage));const first=(currentPage-1)*pageSize;const slice=filtered.slice(first,first+pageSize);if(section==='group-words'&&autoOpenCollectionWord){expanded=slice[0]?.word||'';autoOpenCollectionWord=false;}
 $('entries').classList.toggle('grid',layout==='grid');$('entries').innerHTML=filtered.length?slice.map((w,i)=>entryHTML(w,first+i,filtered)).join(''):(section==='saved'&&!normalizeQuery($('search').value)?`<div class="no-results lex43-empty" role="status"><strong>暂无收藏词条</strong><p>浏览词表时点击星标即可收藏重点词汇，方便随时回顾与专项练习。</p><button type="button" class="lex43-empty-reset" data-reset-search="1">浏览全部词汇</button></div>`:`<div class="no-results lex43-empty" role="status"><strong>没有匹配的词汇</strong><p>试试更短的关键词，或清除当前筛选条件，重新浏览全部词汇。</p>${normalizeQuery($('search').value)?'<button type="button" class="lex43-empty-reset" data-reset-keyword="1">仅清除关键词</button>':''}<button type="button" class="lex43-empty-reset" data-reset-search="1">清除全部条件</button></div>`);
 $('result').textContent=filtered.length?`第 ${fmt(first+1)}–${fmt(first+slice.length)} 词 / 共 ${fmt(filtered.length)} 词`:'0 个匹配词';renderPager(totalPages);
 $('list-view').classList.toggle('selected',layout==='list');$('grid-view').classList.toggle('selected',layout==='grid');$('list-view').setAttribute('aria-pressed',layout==='list');$('grid-view').setAttribute('aria-pressed',layout==='grid');prepareSearchInIdle();
}
function visibleEntry(word){return Array.from($('entries').children).find(el=>el.dataset.entryWord===word)}
function setEntryExpansion(card,open){
 if(!card)return;
 const word=card.dataset.entryWord;card.classList.toggle('expanded',open);
 for(const button of card.querySelectorAll('[data-open]')){
  if(button.dataset.open!==word)continue;
  button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',(open?'收起':'展开')+' '+word+' 的详细释义');
  if(button.classList.contains('expand-toggle'))button.title=open?'收起释义':'展开详细释义';
 }
 const detail=card.querySelector(':scope > .more-detail');
 if(!open){detail?.remove();return}
 if(detail)return;
 const w=lookup.get(word),index=filtered.indexOf(w);if(!w||index<0)return;
 const template=document.createElement('template');template.innerHTML=entryHTML(w,index,filtered);
 const next=template.content.querySelector('.more-detail');if(next)card.append(next);
}
function expandVisibleWord(word){
 const card=visibleEntry(word);if(!card)return false;
 const previous=expanded;expanded=word;
 if(previous&&previous!==word)setEntryExpansion(visibleEntry(previous),false);
 setEntryExpansion(card,true);return true;
}
function toggleVisibleWord(word){if(expanded===word){expanded='';setEntryExpansion(visibleEntry(word),false)}else expandVisibleWord(word)}
function patchEntryProgress(word){
 const card=visibleEntry(word);if(!card)return;
 const p=getP(word),star=card.querySelector('[data-star]'),known=card.querySelector('[data-known]');
 if(star){star.classList.toggle('on',!!p.star);star.setAttribute('aria-pressed',String(!!p.star));star.title=p.star?'取消收藏':'收藏';star.setAttribute('aria-label',star.title+' '+word)}
 if(known){const done=p.stage>=2;known.classList.toggle('learned',done);known.setAttribute('aria-pressed',String(done));known.title=done?'取消已掌握':'标记已掌握';known.setAttribute('aria-label',(done?'取消已掌握':'标记掌握')+' '+word)}
}
function mark(word,action){if(!lookup.has(word)||!['star','known','review'].includes(action))return false;const p={...getP(word)};
 if(action==='star')p.star=!p.star;
 if(action==='known'){delete p.intervalDays;if(p.stage>=2){p.stage=0;p.seen=false;p.next=0}else{p.stage=2;p.seen=true;p.next=TODAY()+7*86400000}}
 if(action==='review'){delete p.intervalDays;p.seen=true;p.stage=1;p.next=TODAY()+86400000}
 if(!commitWordProgress(word,()=>{progress[word]=p}))return false;patchEntryProgress(word);
 // A progress-dependent filter may change membership. Other views can retain the DOM,
 // including open details, text selections, drafts and pending searches.
 if(!$('library').classList.contains('hidden')&&((section==='saved'&&action==='star')||($('state').value!=='all'&&action!=='star'))){cancelPendingSearch();searchFromInput(searchGeneration,false)}
 return true;
}
function warmAudio(wordsToWarm) { return audioMgr?.warmAudio(wordsToWarm); }
function speak(word, accent = 'us') { return audioMgr?.speak(word, accent); }
// All Chinese explanations shown here are incorporated at BUILD time.
function cacheDB(){return new Promise((resolve,reject)=>{try{if(!('indexedDB' in window))return reject(Error('IndexedDB disabled'));let r=indexedDB.open('Lexicon-bilingual-v3',1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('assets'))r.result.createObjectStore('assets')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)}catch(e){reject(e)}})}
async function cacheGet(key){const db=await cacheDB();return new Promise((resolve,reject)=>{const tx=db.transaction('assets','readonly'),r=tx.objectStore('assets').get(key);r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>{db.close();reject(r.error)}})}
async function cachePut(key,value){const db=await cacheDB();return new Promise((resolve,reject)=>{const tx=db.transaction('assets','readwrite'),r=tx.objectStore('assets').put(value,key);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}

function zhSummary(){const count=words.filter(w=>Boolean(w.zh)).length;const el=$('zh-status');if(el)el.textContent=`中文释义 ${fmt(count)} / ${fmt(words.length)}` ;return count}
function initBilingual(){zhSummary()}
function navigate(s,keepReading=false,openWord='',newStudy=false){if(s!==section&&s!=='reading')familyNetworkReturn=null;if(s!==section&&s!=='learner')networkFamilyOrigin=null;if(s!==section&&['review','insights'].includes(section))releaseHiddenRelationDetails(section);stopReadingEffort('页面切换');if(relationTransferSession&&s!==relationTransferSession.where){interruptMigrationEffort();relationTransferSession=null;}if(relationBatch&&s!==relationBatch.where){interruptRelationTiming();relationBatch=null;}if(s!=='senses')relationStudyOrigin='';if(s!=='review'&&section==='review'){invalidatePlanTransfer();planReading=null;planReadingMessage='';}exitReadingFocus(false);if(s!=='learner')clearReadingTransfer();historyInterrupt();cancelPendingSearch();if(s!=='all'){readingLookupReturn=null;readingOriginUI()}section=s;document.body.classList.toggle('view-collections',s==='collections');if($('root-origin-return'))$('root-origin-return').classList.toggle('hidden',!(s==='all'&&rootsSection?.getRootReturnId()));expanded=openWord;currentPage=1;
 if(s==='va')$('sort').value='va';else if(s==='all'&&$('sort').value==='va')$('sort').value='recommended';
 document.querySelectorAll('.nav button').forEach(b=>{const on=b.dataset.section===(s==='group-words'?'collections':s);b.classList.toggle('active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 const lib=!['review','study','insights','analysis','collections','roots','semantics','prepositions','learner','dialect','reading','senses'].includes(s);$('library').classList.toggle('hidden',!lib);$('practice').classList.toggle('hidden',s!=='study');$('review-page').classList.toggle('hidden',s!=='review');$('reading-page').classList.toggle('hidden',s!=='reading');$('sense-page').classList.toggle('hidden',s!=='senses');$('report').classList.toggle('hidden',s!=='insights');$('analytics').classList.toggle('hidden',s!=='analysis');$('collections-page').classList.toggle('hidden',s!=='collections');$('roots-page').classList.toggle('hidden',s!=='roots');$('semantics-page').classList.toggle('hidden',s!=='semantics');$('prepositions-page').classList.toggle('hidden',s!=='prepositions');$('dialect-page').classList.toggle('hidden',s!=='dialect');$('learner-page').classList.toggle('hidden',s!=='learner');$('prep-return').classList.toggle('hidden',!(s==='all'&&prepSection?.getPrepReturn()));$('collection-toolbar').classList.toggle('hidden',s!=='group-words');
 $('breadcrumb').textContent={all:'词汇探索',core:'托福精选',va:'Verbal Advantage',saved:'我的收藏',review:'学习中心',study:'记忆练习',reading:'渐进阅读',senses:'多义词学习',insights:'学习报告',analysis:'词汇分析',collections:'词汇组与层级',roots:'词根与词缀',semantics:'语义分类',prepositions:'介词与搭配',dialect:'英美差异',learner:'英语活用','group-words':collectionById.get(activeCollectionId)?.title||'词汇组'}[s];
 const heads={all:['词汇探索','按难度、词频、词性与语境精确查词。'],core:['托福精选','232 个核心学术高频词。'],va:['Verbal Advantage','按 Level 1–10 循序掌握 500 个进阶关键词。'],saved:['我的收藏','个人重点词表，随时回顾与专项练习。'],senses:['多义词学习','按具体义项与真实英文语境分别练习。'],reading:['渐进阅读','在短文语境中理解、填空并间隔复现。'],review:['学习中心','查看到期任务、今日计划与学习投入。'],study:['记忆练习','到期优先、主动回忆，按间隔巩固。'],insights:['学习报告','查看掌握进度、D/F 分布并备份数据。'],analysis:['词汇分析','查看词库难度、词频与来源的统计分布。'],collections:['词汇组与层级','按目标与水平选择分级词组。'],roots:['词根与词缀','通过 201 组词根、前缀与后缀理解构词家族。'],semantics:['语义分类','按 50 个语义领域与易混词对照深入辨析。'],dialect:['英美差异','对照英式与美式英语的拼写、用词、词义与用法。'],prepositions:['介词与搭配','系统梳理 51 个高频介词的核心概念、辨析与搭配。'],learner:['英语活用','句型纠错、自然语块、语气语域与语境精练。'],'group-words':[escapeHTML(collectionById.get(activeCollectionId)?.title||'词汇组'),collectionById.get(activeCollectionId)?.short||'']};
 $('title').innerHTML=heads[s][0];$('subtitle').textContent=heads[s][1];$('library-title').textContent=s==='core'?'托福精选':s==='va'?'Verbal Advantage':s==='saved'?'我的收藏':s==='group-words'?collectionById.get(activeCollectionId)?.title||'当前词组':'词表';
 if(s==='group-words'){const g=collectionById.get(activeCollectionId);$('collection-current-name').textContent=g?.title||'';updateCollectionMode();}if(lib)render();if(s==='collections')renderCollections();if(s==='roots')renderRoots();if(s==='semantics')enterSemantics();if(s==='prepositions')setPrepTab(prepSection?.getPrepTab()||'map');if(s==='dialect')renderDialect();if(s==='learner')enterLearner();if(s==='reading'){if(!keepReading){renderReading();restoreReadingSavedDraft();}else{if(readingWord)readingDetail(readingWord);readingProgressUI();delayedOverview()}}if(s==='senses')renderSensePage();if(s==='review')renderReviewOverview();if(s==='study'){syncPracticeContext(newStudy||!studySettingsSnapshot);startStudy(newStudy);}if(s==='insights'){report();senseSummary();}if(s==='analysis')renderAnalysis();window.scrollTo({top:0,behavior:'instant'});
}

// Sense-level learning. Stable editorial IDs are independent of word-level progress.
const SENSE_KEY='lexicon-sense-progress-v1', EXPRESSION_KEY='lexicon-sense-expression-v1';
const SENSE_DAY=86400000,SENSE_INTERVALS=[0,1,3,7,14,30,60,90];
const senseExpressions=EDITORIAL.sense_expressions||{};
const senseUnits=EDITORIAL.sense_units||[];
// Authored alternatives are distractors, not sense units or scheduling IDs.
function senseRecognitionOptions(s){const group=sensesByWord.get(s.word).slice();if(group.length!==1)return group;const distractors=EDITORIAL.sense_recognition_distractors?.[s.id]||[];return group.concat(distractors.map((d,i)=>({id:`distractor:${s.id}:${i}`,zh:d.label,note:d.note})));}
const senseById=new Map(senseUnits.map(s=>[s.id,s])),sensesByWord=new Map();
for(const s of senseUnits){if(!sensesByWord.has(s.word))sensesByWord.set(s.word,[]);sensesByWord.get(s.word).push(s)}
// Q14: context evidence uses authored content as identity, not array positions.
function senseContextKeys(s,mode){return mode==='expression'?(senseExpressions[s.id]?.prompts||[]).map(q=>'e:'+JSON.stringify([q.stem,q.cue,q.answers])):s.contexts.map(c=>'r:'+c)}
function senseEvidenceInt(x,max){return Number.isSafeInteger(x)&&x>=0?Math.min(x,max):0}
function sanitizeSenseEvidence(raw,s,mode,totals){const out=Object.create(null);if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;let attempts=0,correct=0,revealed=0;for(const k of senseContextKeys(s,mode)){const v=Object.hasOwn(raw,k)?raw[k]:null;if(!v||typeof v!=='object'||Array.isArray(v))continue;const a=senseEvidenceInt(v.attempts,totals.attempts),c=senseEvidenceInt(v.correct,a),r=senseEvidenceInt(v.revealed,a-c),last=senseEvidenceInt(v.last,totals.last);if(!a||!last||!['correct','wrong','revealed'].includes(v.lastResult))continue;if((v.lastResult==='correct'&&!c)||(v.lastResult==='revealed'&&!r)||(v.lastResult==='wrong'&&a===c+r))continue;attempts+=a;correct+=c;revealed+=r;out[k]={attempts:a,correct:c,revealed:r,last,lastResult:v.lastResult}}if(attempts>totals.attempts||correct>totals.correct||revealed>totals.revealed||attempts-correct-revealed>totals.attempts-totals.correct-totals.revealed)return Object.create(null);return out}
function sanitizeSenseRecords(raw,mode='recognition'){const out=Object.create(null);if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('invalid sense records');for(const [id,r] of Object.entries(raw)){if(!senseById.has(id))continue;if(!r||typeof r!=='object'||Array.isArray(r))throw Error('invalid sense record');const int=senseEvidenceInt,attempts=int(r.attempts,1e9),correct=int(r.correct,attempts),revealed=int(r.revealed,attempts-correct);if(!attempts)continue;const record={attempts,correct,revealed,stage:int(r.stage,SENSE_INTERVALS.length-1),next:int(r.next,8640000000000000),last:int(r.last,8640000000000000),...(r.lastResult==='correct'&&Number.isSafeInteger(r.lastRecallGap)&&r.lastRecallGap>0&&r.lastRecallGap<=r.last?{lastRecallGap:r.lastRecallGap}:{}),lastResult:['correct','wrong','revealed'].includes(r.lastResult)?r.lastResult:'unknown'};const evidence=sanitizeSenseEvidence(r.contextEvidence,senseById.get(id),mode,record);if(Object.keys(evidence).length)record.contextEvidence=evidence;out[id]=record}return out}
function senseContextCoverage(s,mode,record){const keys=[...new Set(senseContextKeys(s,mode))],e=record?.contextEvidence||{};return {total:keys.length,seen:keys.filter(k=>e[k]?.attempts>0).length,matched:keys.filter(k=>e[k]?.lastResult==='correct').length}}
function senseContextEvidenceNext(s,mode,old,index,result,now){const key=senseContextKeys(s,mode)[index],e={...old.contextEvidence},prev=e[key]||{};e[key]={attempts:(prev.attempts||0)+1,correct:(prev.correct||0)+(result==='correct'?1:0),revealed:(prev.revealed||0)+(result==='revealed'?1:0),last:now,lastResult:result};return e}
function senseContextIndex(s,mode,r,extra=false){const keys=senseContextKeys(s,mode),n=keys.length;if(!n)return 0;const offset=(r?.attempts||0)%n,e=r?.contextEvidence||{};const order=Array.from({length:n},(_,i)=>(offset+i)%n).sort((a,b)=>{const x=e[keys[a]],y=e[keys[b]];return Number(!!x)-Number(!!y)||((x?.last||0)-(['wrong','revealed'].includes(x?.lastResult)?SENSE_DAY:0))-((y?.last||0)-(['wrong','revealed'].includes(y?.lastResult)?SENSE_DAY:0))||Number(x?.lastResult==='correct')-Number(y?.lastResult==='correct')});if(extra){const seen=order.filter(i=>e[keys[i]]?.attempts>0);if(seen.length)return seen[0];}return order[0]}
// Q15: derive diagnosis only from recorded outcomes; missing evidence is not failure.
function senseRecentWeak(r){return !!r&&(['wrong','revealed'].includes(r.lastResult)||Object.values(r.contextEvidence||{}).some(v=>['wrong','revealed'].includes(v?.lastResult)))}
function senseDirectionDiagnosis(s,mode,r,now=Date.now()){const c=senseContextCoverage(s,mode,r),weak=senseRecentWeak(r),due=!!r&&r.next<=now;return {...c,weak,due,status:!r?'new':weak?'weak':!c.seen?'legacy':c.seen<c.total?'partial':c.matched===c.total?'recent-match':'partial'}}
// Q16: only a formal answer changes the plan; gate stage advancement by current evidence.
function senseSchedule(s,mode,old,index,result,now){const contextEvidence=senseContextEvidenceNext(s,mode,old,index,result,now),record={...old,lastResult:result,contextEvidence},d=senseDirectionDiagnosis(s,mode,record,now);let stage=0,interval=600000,reason='retry';if(result==='correct'){const candidate=Math.min(SENSE_INTERVALS.length-1,senseEvidenceInt(old.stage,SENSE_INTERVALS.length-1)+1);const cap=d.weak?1:d.matched<d.total?2:SENSE_INTERVALS.length-1;stage=Math.min(candidate,cap);interval=SENSE_INTERVALS[stage]*SENSE_DAY;reason=d.weak?'weak':d.matched<d.total?'coverage':'advance'}return {stage,interval,reason,contextEvidence}}
function senseScheduleNote(reason){return ({retry:'本次未独立匹配，短间隔重练。',weak:'仍有其他语境待巩固，正确作答的间隔最多 1 天。',coverage:'语境证据尚不完整，正确作答的间隔最多 3 天。',advance:'各语境最近均独立匹配，按连续复习阶段延长间隔。'})[reason]}
function senseDiagnosisCounts(mode,records,now=Date.now()){const counts={new:0,weak:0,legacy:0,partial:0,'recent-match':0,weakDue:0};for(const s of senseUnits){const d=senseDirectionDiagnosis(s,mode,records[s.id],now);counts[d.status]++;if(d.weak&&d.due)counts.weakDue++}return counts}
function senseDiagnosisLabel(d){return ({new:'尚未开始',weak:'有待巩固的作答证据',legacy:'有旧成绩，尚无语境证据',partial:'语境证据尚不完整','recent-match':'各语境最近均独立匹配'})[d.status]}
function senseContextEvidenceMarkup(s){const now=Date.now();return `<div class="grid gap-1 text-sub text-sm" data-sense-context-evidence>${[['recognition','识别',senseProgress],['expression','表达',expressionProgress]].map(([mode,label,records])=>{const d=senseDirectionDiagnosis(s,mode,records[s.id],now);return `<p>${label}：${d.seen}/${d.total} 已练 · ${d.matched}/${d.total} 最近独立${mode==='recognition'?'答对':'匹配'} · ${senseDiagnosisLabel(d)}${d.weak&&d.due?' · 已到期，优先复习':''}</p>`}).join('')}</div>`}
let senseProgress=Object.create(null),expressionProgress=Object.create(null),senseMode='recognition',senseFilterDue=false,senseFilterLong=false,senseExtra=false,senseOriginId='',senseWord='',senseDeck=[],sensePosition=0,senseAnswered=false,senseSelected='',senseSessionCorrect=0,senseSessionRevealed=0,sensePresented=null;
try{senseProgress=sanitizeSenseRecords(JSON.parse(localStorage.getItem(SENSE_KEY)||'{}'))}catch(e){console.warn('Sense progress could not be loaded',e)}
try{expressionProgress=sanitizeSenseRecords(JSON.parse(localStorage.getItem(EXPRESSION_KEY)||'{}'),'expression')}catch(e){console.warn('Expression progress could not be loaded',e)}
function activeSenseRecords(){return senseMode==='expression'?expressionProgress:senseProgress}
function senseDue(s,now=Date.now(),records=activeSenseRecords()){const r=records[s.id];return !!r&&r.next<=now}
function senseLongDue(s,now=Date.now(),records=activeSenseRecords()){const r=records[s.id];return !!r&&r.lastResult==='correct'&&r.next<=now&&now-r.last>=14*SENSE_DAY}
function senseGapLabel(gap){return gap>=SENSE_DAY?`${Math.floor(gap/SENSE_DAY)} 天`:gap>=3600000?`${Math.floor(gap/3600000)} 小时`:gap>=60000?`${Math.floor(gap/60000)} 分钟`:'不足 1 分钟'}
function senseState(s){const r=activeSenseRecords()[s.id];return !r?'未练习':senseDue(s)?'待复习':r.lastResult==='correct'?'已安排复习':'待巩固'}
function senseLink(word){if(!sensesByWord.has(word))return '';return `<section class="reading-word-detail" data-surface="inset"><div class="minor-title">具体义项 · Sense practice</div><p class="text-sub text-sm">已整理 ${sensesByWord.get(word).length} 个常用义项，分别学习和复习。</p><button type="button" class="lex-return-action" data-sense-open="${escapeHTML(word)}">查看义项与独立练习 ↗</button></section>`}
function senseMetrics(records=activeSenseRecords()){const seen=senseUnits.filter(s=>records[s.id]),due=seen.filter(s=>senseDue(s,Date.now(),records));return {seen:seen.length,due:due.length,unseen:senseUnits.length-seen.length}}
function senseSummary(){const m=senseMetrics(),r=senseMetrics(senseProgress),e=senseMetrics(expressionProgress),d=senseDiagnosisCounts(senseMode,activeSenseRecords());$('sense-summary').textContent=`${sensesByWord.size} 个精选词 · ${senseUnits.length} 个精选义项 · ${m.seen} 个有作答记录 · ${m.due} 个到期 · ${senseUnits.filter(s=>senseLongDue(s)).length} 个长期到期。当前方向：${d.weakDue} 项到期且待巩固 · ${d.legacy} 项仅有旧成绩 · ${d.partial} 项语境证据不完整 · ${d['recent-match']} 项各语境最近均独立匹配。`;$('sense-report-summary').textContent=`${r.seen} / ${senseUnits.length} 个义项有作答记录 · ${r.due} 个到期（识别）。表达产出 ${e.seen} / ${senseUnits.length} · ${e.due} 个到期。两种成绩独立；不等同于完整表达能力。语境记录从 Q14 开始累积，旧成绩不会推算为语境证据。到期排序对待巩固义项给予两天等效优先加权；正式作答后根据语境证据调整下一次复习间隔。`;if(section==='insights'){senseDiagnosisPanel();relationStudyPanel('insights')}}
function senseDiagnosisPanel(now=Date.now()){let host=$('sense-diagnosis-panel');if(!host){$('sense-report-summary').insertAdjacentHTML('afterend','<section id="sense-diagnosis-panel" class="grid gap-3 min-w-0" aria-label="义项学习诊断"></section>');host=$('sense-diagnosis-panel')}
const modes=[['recognition','语境识别',senseProgress],['expression','主动表达',expressionProgress]],labels=[['new','尚未开始'],['legacy','仅有旧成绩'],['partial','语境证据不完整'],['weak','待巩固'],['recent-match','各语境最近均独立匹配']];let rows=[];const cards=modes.map(([mode,label,records])=>{const counts=senseDiagnosisCounts(mode,records,now);const due=orderedDue(senseUnits.filter(s=>senseDue(s,now,records)&&senseRecentWeak(records[s.id])),'sense-'+mode,s=>records[s.id],s=>s.id,now);rows.push(...due.map(s=>({s,mode,label,r:records[s.id]})));return `<article class="reading-word-detail min-w-0 bg-wash" data-surface="inset" data-diagnosis-direction="${mode}"><div class="reading-detail-head"><strong>${label}</strong><span class="text-sub text-sm">${counts.weakDue} 项到期待巩固</span></div><div class="row-bars">${labels.map(([key,text])=>`<div class="bar-row" data-diagnosis-status="${key}">${text}<b>${counts[key]}</b></div>`).join('')}</div></article>`}).join('');rows.sort((a,b)=>duePriority('sense-'+b.mode,b.r,now).score-duePriority('sense-'+a.mode,a.r,now).score||a.r.next-b.r.next||a.s.id.localeCompare(b.s.id)||a.mode.localeCompare(b.mode));const items=rows.slice(0,6).map(({s,mode,label,r})=>`<div class="reading-word-detail min-w-0 bg-wash" data-surface="inset"><div class="reading-detail-head"><strong lang="en">${escapeHTML(s.word)}</strong><span class="text-sub text-sm">${label}</span></div><p>${escapeHTML(s.zh)}</p><button type="button" class="lex-return-action" data-sense-open="${escapeHTML(s.word)}" data-sense-unit-target="${escapeHTML(s.id)}" data-sense-mode-target="${mode}">复习此义项 ↗</button></div>`).join('');host.innerHTML=`<div class="minor-title">语境学习证据 · 分方向诊断</div><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${cards}</div><p class="text-sub text-sm">未练语境不是错误；全部语境最近独立匹配也不代表长期掌握。两种方向各有 ${senseUnits.length} 个精选义项。</p><div class="minor-title">到期且待巩固 · ${rows.length} 项</div>${items||'<p class="text-sub text-sm">当前没有到期且有待巩固证据的义项。</p>'}${rows.length>6?'<p class="text-sub text-sm">显示优先级最高的 6 项；完整队列请进入待练清单。</p>':''}`}
function senseModeUI(inQuiz=false){$('sense-plan').classList.toggle('hidden',inQuiz);for(const m of ['recognition','expression']){const b=$('sense-mode-'+m);b.setAttribute('aria-pressed',String(m===senseMode));b.disabled=inQuiz}$('sense-start').disabled=inQuiz;$('sense-due').disabled=inQuiz;$('sense-mode-note').textContent=senseMode==='expression'?'根据中文提示输入本课目标英文词组。允许列出的常见变体；其他合理表达不一定错误。':'识别句中义项；两种方向分别记忆和安排复习。';$('sense-mode-note').textContent+=' 到期后优先巩固仍有错误证据的义项；先覆盖未练语境。正式答对后，若仍有待巩固语境，间隔最多 1 天；证据不完整时最多 3 天。';$('sense-quiz-heading').textContent=(senseMode==='expression'?'义项表达产出':'语境义项辨识')+(inQuiz&&senseExtra?' · 额外练习':'');$('sense-extra-note').classList.toggle('hidden',!(inQuiz&&senseExtra))}
const senseSearchIndex=new Map(senseUnits.map(s=>[s.id,[s.word,s.zh,s.en,s.collocation,s.example,s.translation,senseExpressions[s.id]?.frame,senseExpressions[s.id]?.note].map(normalizeQuery)]));
function senseMatches(ignoreDue=false){const q=normalizeQuery($('sense-search').value),records=activeSenseRecords(),now=Date.now(),tokens=q?q.split(' '):[];return [...sensesByWord].map(([word,units])=>[word,units.filter(s=>(ignoreDue||!senseFilterDue||senseDue(s,now,records))&&(ignoreDue||!senseFilterLong||senseLongDue(s,now,records))&&tokens.every(token=>senseSearchIndex.get(s.id).some(x=>x.includes(token))))]).filter(([,units])=>units.length)}
function refreshSenseFilters(preferExact=false){senseListLimit=24;const q=normalizeQuery($('sense-search').value),matches=senseMatches().sort(([a],[b])=>senseMatchRank(a,q)-senseMatchRank(b,q)||a.localeCompare(b));if(matches.length&&((preferExact&&q&&senseMatchRank(matches[0][0],q)<=1)||!matches.some(([w])=>w===senseWord)))senseWord=matches[0][0];senseBrowse(matches)}
let senseListLimit=24;
function senseMatchRank(word,q){const w=normalizeQuery(word);return !q?3:w===q?0:q.split(' ').includes(w)?1:w.startsWith(q)?2:3}
function senseRenderWordList(matched=senseMatches()){const records=activeSenseRecords(),q=normalizeQuery($('sense-search').value),filtered=!!q||senseFilterDue||senseFilterLong;matched=matched.slice().sort(([a],[b])=>senseMatchRank(a,q)-senseMatchRank(b,q)||a.localeCompare(b));
 const visible=matched.slice(0,senseListLimit);if(!visible.some(([w])=>w===senseWord)){const current=matched.find(([w])=>w===senseWord);if(current)visible.push(current)}
 const more=$('sense-list-more');more.hidden=visible.length>=matched.length;more.parentElement.classList.toggle('hidden',more.hidden);more.textContent=`显示更多（${visible.length} / ${matched.length}）`;$('sense-filter-due').setAttribute('aria-pressed',String(senseFilterDue));$('sense-filter-long').setAttribute('aria-pressed',String(senseFilterLong));$('sense-filter-count').textContent=`${matched.length} 个词 · ${matched.reduce((n,[,units])=>n+units.length,0)} 个匹配义项${filtered&&matched.length>0&&!matched.some(([w])=>w===senseWord)?' · 当前词不在筛选结果中':''}`;const keywordActive=!!normalizeQuery($('sense-search').value),keywordOnlyUseful=keywordActive&&(senseFilterDue||senseFilterLong);$('sense-keyword-reset').hidden=!keywordOnlyUseful;$('sense-keyword-reset').classList.toggle('hidden',!keywordOnlyUseful);$('sense-filter-reset').hidden=!filtered;$('sense-filter-reset').classList.toggle('hidden',!filtered);const dueReset=$('sense-due-reset'),recoverable=keywordActive&&(senseFilterDue||senseFilterLong)?senseMatches(true):[];const canRecover=recoverable.length>matched.length||recoverable.reduce((n,[,u])=>n+u.length,0)>matched.reduce((n,[,u])=>n+u.length,0);dueReset.hidden=!canRecover;dueReset.classList.toggle('hidden',!canRecover);dueReset.textContent=`保留关键词，取消到期筛选 · ${recoverable.length} 个词`;const available=senseUpdateStart('sense-filter-start',matched.flatMap(([,units])=>units),senseFilterDue||senseFilterLong);const freshCount=(senseFilterDue||senseFilterLong)?0:matched.flatMap(([,units])=>units).filter(unit=>!records[unit.id]).length;const dueCount=available-freshCount;$('sense-filter-count').textContent+=` · ${available} 个可练${available?`（到期 ${dueCount} · 未练 ${freshCount}）`:''}`;$('sense-word-list').innerHTML=matched.length?visible.map(([word,units])=>{const all=sensesByWord.get(word);return `<button type="button" class="lex-return-action" data-sense-word="${escapeHTML(word)}" aria-pressed="${word===senseWord}"><span lang="en">${escapeHTML(word)}</span> · ${filtered?`${units.length}/${all.length} 匹配`:`${all.filter(s=>records[s.id]).length}/${all.length} 已练`}${units.some(s=>senseDue(s))?' · 到期':''}</button>`}).join(''):`<p class="text-sub text-sm">${canRecover?'有匹配关键词的义项，但不符合当前到期条件。':keywordActive?'没有匹配的词。请修改搜索关键词。':'没有符合当前到期条件的义项。'}</p>`}
// Q18: editorial sense relationships, independent of word-level relations and scores.
const senseRelationLabels={near:'特定语境近义',contrast:'语境对照',distinction:'用法或概念辨析',related:'概念或搭配关联'};
let senseRelationIndex;
function senseRelations(id){
 if(!senseRelationIndex){const index=new Map(),seen=new Set();for(const [a,b,kind,note] of senseRelationEdges){const key=JSON.stringify([a,b].sort());if(a===b||!senseById.has(a)||!senseById.has(b)||!Object.hasOwn(senseRelationLabels,kind)||!note||seen.has(key))continue;seen.add(key);for(const [from,to] of [[a,b],[b,a]]){if(!index.has(from))index.set(from,[]);index.get(from).push({target:to,kind,note});}}senseRelationIndex=index;}
 return senseRelationIndex.get(id)||[];
}
// Q19: curated, independent relationship practice. Session only; never updates formal review records.
let senseRelationDrillIndex;
const senseRelationDrillSession=new Map();
function relationDrills(id){if(!senseRelationDrillIndex){const index=new Map(),seen=new Set();for(const q of senseRelationDrills){const [qid,a,b,c,stem,x,y,n]=q;if(seen.has(qid)||!senseRelations(a).some(e=>e.target===b)||![0,1].includes(c)||!stem||!x||!y||!n||x===y)continue;seen.add(qid);for(const sid of [a,b]){if(!index.has(sid))index.set(sid,[]);index.get(sid).push(q);}}senseRelationDrillIndex=index;}return senseRelationDrillIndex.get(id)||[];}
function relationDrillBody(id){const qs=relationDrills(id);if(!qs.length)return '';const st=senseRelationDrillSession.get(id)||{index:0,answer:null};const q=qs[st.index], [qid,a,b,c,stem,x,y,n]=q;const order=parseInt(qid.slice(-2),16)%2?[1,0]:[0,1];const labels=[x,y],selected=st.answer!==null;return `<div class="grid gap-3 min-w-0" data-relation-drill-question="${escapeHTML(qid)}"><div class="reading-detail-head"><span class="minor-title">语境辨析</span><span class="text-sub text-sm">${st.index+1} / ${qs.length}</span></div><p class="text-sub text-sm" data-relation-study-info>${escapeHTML(st.study?relationStudyFeedback(st.study):relationStudyInfo(qid))}</p><p lang="en">${escapeHTML(stem)}</p><p class="text-sub text-sm">${stem.includes('___')?'选择最符合语境的表达。':'根据题干要求选择最合适的答案。'}</p><div class="grid gap-2">${order.map(i=>`<button type="button" class="reading-semantic-option text-left" data-relation-drill-answer="${i}" data-answer="${selected&&i===c}" aria-pressed="${st.answer===i}" ${selected?'disabled':''}><span lang="en">${escapeHTML(labels[i])}</span></button>`).join('')}</div><div role="status" aria-live="polite" class="grid gap-1" data-relation-drill-feedback>${selected?`<strong>${st.answer===c?'回答正确':'本次未匹配'} · ${escapeHTML(labels[c])}</strong><p class="text-sm">${escapeHTML(n)}</p><p class="text-sub text-sm">${escapeHTML(senseRelations(a).find(e=>e.target===b).note)}</p>`:''}</div><div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action" data-relation-drill-action="prev" ${st.index===0?'disabled':''}>上一题</button><button type="button" class="lex-return-action" data-relation-drill-action="retry" ${selected?'':'disabled'}>重练本题</button><button type="button" class="lex-return-action" data-relation-drill-action="next" ${st.index===qs.length-1?'disabled':''}>下一题</button></div></div>`;}
function relationDrillCard(s){const qs=relationDrills(s.id);if(!qs.length)return '';return `<details class="lex-original-meaning" data-relation-drill="${escapeHTML(s.id)}"><summary>义项关系练习 · ${qs.length} 题</summary><div class="grid gap-2 min-w-0"><p class="text-sub text-sm">独立辨析语境 · 首次或到期作答更新独立关系复习记录，不影响正式义项或阅读成绩。</p><div data-relation-drill-body>${relationDrillBody(s.id)}</div>${relationStudyReturnMarkup()}</div></details>`;}
function handleRelationDrill(button){const host=button.closest('[data-relation-drill]');if(!host||button.disabled||!button.isConnected)return false;const id=host.dataset.relationDrill,qs=relationDrills(id),body=host.querySelector('[data-relation-drill-body]');if(!qs.length||!body)return false;const old=senseRelationDrillSession.get(id)||{index:0,answer:null};if(body.querySelector('[data-relation-drill-question]')?.dataset.relationDrillQuestion!==qs[old.index]?.[0])return false;let next={...old};const action=button.dataset.relationDrillAction;if(button.hasAttribute('data-relation-drill-answer')){const a=button.dataset.relationDrillAnswer;if(old.answer!==null||!['0','1'].includes(a))return false;next.answer=Number(a);next.study=relationStudyRecord(qs[old.index][0],next.answer===qs[old.index][3]?'correct':'wrong');}else if(action==='retry'&&old.answer!==null){next.answer=null;delete next.study;}else if(action==='next'&&old.index+1<qs.length)next={index:old.index+1,answer:null};else if(action==='prev'&&old.index>0)next={index:old.index-1,answer:null};else return false;senseRelationDrillSession.set(id,next);body.innerHTML=relationDrillBody(id);const focus=next.answer===null?body.querySelector('[data-relation-drill-answer]'):body.querySelector('[data-relation-drill-action="retry"]');focus?.focus({preventScroll:true});return true;}
function senseRelationCard(s){const edges=senseRelations(s.id);if(!edges.length)return '';return `<details class="lex-original-meaning" data-sense-relations="${escapeHTML(s.id)}"><summary>义项关系与辨析 · ${edges.length} 项</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">只针对当前义项；近义不意味着所有搭配均可互换。</p>${edges.map((e,i)=>{const t=senseById.get(e.target);return `<div class="grid gap-1 min-w-0${i?' border-t border-rule pt-3':''}" data-sense-edge="${escapeHTML(t.id)}"><div class="minor-title">${escapeHTML(senseRelationLabels[e.kind])}</div><div><strong lang="en">${escapeHTML(t.word)}</strong> · ${escapeHTML(t.zh)} <span class="text-sub text-sm">${escapeHTML(t.pos)}</span></div><p class="text-sm">${escapeHTML(e.note)}</p><p lang="en" class="reading-collocation">${escapeHTML(t.example)}</p><p class="text-sub text-sm">${escapeHTML(t.translation)}</p><div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action text-left" data-sense-relation-source="${escapeHTML(s.id)}" data-sense-relation-target="${escapeHTML(t.id)}">查看此义项 ↗</button></div></div>`;}).join('')}</div></details>`;}
function senseRelationWordMarkup(word){const units=(sensesByWord.get(word)||[]).filter(s=>senseRelations(s.id).length);if(!units.length)return '';return `<details class="lex-original-meaning" data-sense-relation-word="${escapeHTML(word)}"><summary>精选义项关系 · ${units.length} 个义项</summary><div class="grid gap-2 min-w-0"><p class="text-sub text-sm">按具体含义进入相关义项，而非仅按词形。</p><div class="flex flex-wrap items-center gap-2">${units.map(s=>`<button type="button" class="lex-return-action text-left" data-sense-relation-word-source="${escapeHTML(word)}" data-sense-relation-target="${escapeHTML(s.id)}">${escapeHTML(s.zh)} · ${senseRelations(s.id).length} 项 ↗</button>`).join('')}</div></div></details>`;}
function openSenseRelation(target,source,word){const s=senseById.get(target);if(!s)return false;if(source){if(!senseRelations(source).some(e=>e.target===target))return false;}else if(word!==s.word||!senseRelations(target).length)return false;senseWord=s.word;$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;senseListLimit=24;navigate('senses');const card=$('sense-cards').querySelector(`[data-sense-card="${CSS.escape(target)}"]`);if(!card)return false;const details=card.querySelector('[data-sense-relations]');if(details)details.open=true;card.focus({preventScroll:true});card.scrollIntoView({block:'start',behavior:'instant'});const header=document.querySelector('header.top');if(header&&['fixed','sticky'].includes(getComputedStyle(header).position)){const offset=card.getBoundingClientRect().top-header.getBoundingClientRect().bottom-12;if(offset<0)window.scrollBy({top:offset,behavior:'instant'});}return true;}
// Q21: constrained relationship rewriting, separate from formal scheduling and multiple-choice drills.
let relationExpressionIndex;
const relationExpressionSession=new Map();
function relationExpressions(id){
 if(!relationExpressionIndex){const index=new Map(),seen=new Set();for(const q of relationExpressionData){if(seen.has(q.id)||!senseById.has(q.a)||!senseById.has(q.b)||![q.a,q.b].includes(q.target)||!senseRelations(q.a).some(e=>e.target===q.b)||q.stem.split('___').length!==2||!q.answers.length)continue;seen.add(q.id);for(const sid of [q.a,q.b]){if(!index.has(sid))index.set(sid,[]);index.get(sid).push(q)}}relationExpressionIndex=index;}return relationExpressionIndex.get(id)||[];
}
// Q24: question-ID based relation review. Shared across both sense endpoints.
const RELATION_STUDY_KEY='lexicon-relation-study-v1', RELATION_INTERVALS=[0,1,3,7,14,30,60,90].map(d=>d*86400000);
let relationStudyCatalogCache=null,relationStudyRaw,relationStudyCache,relationStudyError=false;
function relationStudyCatalog(){if(!relationStudyCatalogCache){const m=new Map();for(const s of senseUnits){for(const q of relationDrills(s.id))if(!m.has(q[0]))m.set(q[0],{id:q[0],mode:'drill',a:q[1],b:q[2],target:q[1]});for(const q of relationExpressions(s.id))if(!m.has(q.id))m.set(q.id,{id:q.id,mode:'expression',a:q.a,b:q.b,target:q.target});}relationStudyCatalogCache=m;}return relationStudyCatalogCache;}
// Q28: cumulative evidence from due batch reviews after a previous correct result.
// A formal-record gap is not proof of no intervening exposure or of novel-context transfer.
const RELATION_RETENTION_BINS=[{min:1,max:3,label:'1–<3 天'},{min:3,max:7,label:'3–<7 天'},{min:7,max:30,label:'7–<30 天'},{min:30,max:Infinity,label:'30 天及以上'}];
function relationRetentionClean(value,r,mode){
 if(!Array.isArray(value)||value.length!==RELATION_RETENTION_BINS.length)throw Error('Invalid relation retention evidence');
 const clean=value.map(row=>{if(!row||!Array.isArray(row)||row.length!==3||!row.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=r.attempts))throw Error('Invalid retention counts');return row.slice();});
 const totals=[0,0,0];for(const row of clean)row.forEach((n,i)=>totals[i]+=n);
 const total=totals.reduce((a,b)=>a+b,0);
 if(total>r.attempts-1||total>r.correct||(total>0&&totals[0]>=r.correct)||totals[1]>r.attempts-r.correct-r.revealed||totals[2]>r.revealed||(mode==='drill'&&totals[2]>0))throw Error('Retention counts exceed formal results');
 return clean;
}
function relationRetentionBin(old,now,source){if(source!=='batch'||old?.last!=='correct'||now<old.next)return -1;const days=(now-old.at)/86400000;return RELATION_RETENTION_BINS.findIndex(b=>days>=b.min&&days<b.max);}
function relationRetentionNext(old,result,now,source){
 const prior=old?.retention,index=relationRetentionBin(old,now,source);
 if(index<0)return prior;
 const rows=prior?prior.map(row=>row.slice()):RELATION_RETENTION_BINS.map(()=>[0,0,0]);
 rows[index][result==='correct'?0:result==='wrong'?1:2]++;
 return rows;
}
function relationRetentionSummary(records,now=Date.now()){
 const out={drill:{questions:0,tracked:0,bins:RELATION_RETENTION_BINS.map(()=>({matched:0,unmatched:0,revealed:0,questions:0}))},expression:{questions:0,tracked:0,bins:RELATION_RETENTION_BINS.map(()=>({matched:0,unmatched:0,revealed:0,questions:0}))}};
 for(const q of relationStudyCatalog().values()){
  const r=records[q.id],mode=out[q.mode];if(!r||r.at>now)continue;mode.questions++;
  if(!r.retention?.some(row=>row.some(Boolean)))continue;mode.tracked++;
  r.retention.forEach((row,i)=>{const b=mode.bins[i];b.matched+=row[0];b.unmatched+=row[1];b.revealed+=row[2];if(row.some(Boolean))b.questions++;});
 }
 return out;
}
function relationRetentionMarkup(records,now){
 const stats=relationRetentionSummary(records,now);
 return `<details class="lex-original-meaning mt-3" data-relation-retention><summary>关系练习 · 间隔回忆证据</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">从 Q28 起，只统计上次正式结果为匹配、间隔至少 1 天、且本次在连续训练中到期作答的记录。旧成绩不会推算为历史证据。相同题目可能重复出现；间隔不保证期间未额外练习，也不代表新语境迁移。</p><div class="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">${Object.entries(stats).map(([mode,s])=>`<article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset" data-retention-mode="${mode}"><div class="reading-detail-head"><strong>${mode==='drill'?'语境辨析':'主动表达'}</strong><span class="text-sub text-sm">${s.tracked} / ${s.questions} 已练题有证据</span></div>${s.bins.map((b,i)=>{const submitted=b.matched+b.unmatched;return `<div class="grid gap-1" data-retention-bin="${i}"><div class="flex flex-wrap items-center justify-between gap-1 text-sm"><strong>${escapeHTML(RELATION_RETENTION_BINS[i].label)}</strong><span class="text-sub tabular-nums">${b.questions} 道不同题</span></div><div class="text-sm tabular-nums">匹配 ${b.matched} · 未匹配 ${b.unmatched} · 查看 ${b.revealed}</div>${submitted>=10?`<div class="bar-bg"><div class="bar-fill" style="width:${100*b.matched/submitted}%"></div></div><p class="text-sub text-sm">独立提交匹配率 ${Math.round(100*b.matched/submitted)}%（${submitted} 次）</p>`:`<p class="text-sub text-sm">${submitted?'独立提交不足 10 次，暂不展示比例':'暂无独立提交'}</p>`}</div>`}).join('')}</article>`).join('')}</div><p class="text-sub text-sm">查看答案单独计数，不进入独立提交比例；题目数不是作答次数，比例不是总体词汇掌握率。记录随关系学习备份保存。</p></div></details>`;
}

// Q29: first offered holdout context, linked to a previously matched expression.
// Evidence is independent of ordinary scheduling; exposure is persisted before showing the prompt.
const RELATION_TRANSFER_DAY=86400000;
const relationTransferBySource=new Map(relationTransferData.map(q=>[q.source,q]));
const relationRetestBySource=new Map(relationRetestData.map(q=>[q.source,q]));
let relationTransferSession=null;
function relationRepairClean(v,id,time){
 const q=relationRetestBySource.get(id),out={};
 if(Object.hasOwn(v,'repairAt')){if(!q||!['wrong','revealed'].includes(v.result)||!time(v.repairAt)||v.repairAt<v.answered)throw Error('Invalid repair');out.repairAt=v.repairAt;}
 if(Object.hasOwn(v,'retest')){const t=v.retest;if(!out.repairAt||!t||typeof t!=='object'||Array.isArray(t)||t.prompt!==q.id||!time(t.opened)||t.opened-out.repairAt<RELATION_TRANSFER_DAY||!['opened','correct','wrong','revealed'].includes(t.result)||(t.result==='opened'?Object.hasOwn(t,'answered'):!time(t.answered)||t.answered<t.opened))throw Error('Invalid retest');out.retest={prompt:q.id,opened:t.opened,result:t.result,...(t.result==='opened'?{}:{answered:t.answered})};}return out;
}
function relationRetestState(q,r,now){const t=r?.transfer;if(!t||!['wrong','revealed'].includes(t.result)||t.answered>now)return 'waiting';if(t.retest)return t.retest.opened>now||t.retest.answered>now?'opened':t.retest.result;if(!t.repairAt)return 'repair';return now-t.repairAt>=RELATION_TRANSFER_DAY?'ready':'delay';}
function relationRetestSummary(records,now=Date.now()){const s={total:relationRetestData.length,waiting:0,repair:0,delay:0,ready:0,opened:0,correct:0,wrong:0,revealed:0};for(const q of relationRetestData)s[relationRetestState(q,records[q.source],now)]++;return s;}
function relationRetestStart(where,now=Date.now(),source=null){
 if(where!=='review'||section!==where||relationBatch||relationTransferSession||!Number.isSafeInteger(now)||now<=0)return false;
 try{const records=readRelationStudy(),q=relationRetestData.filter(q=>(source===null||source===q.source)&&relationRetestState(q,records[q.source],now)==='ready').sort((a,b)=>records[a.source].transfer.repairAt-records[b.source].transfer.repairAt||a.id.localeCompare(b.id))[0];if(!q)return false;const r=records[q.source],t=relationTransferClean({...r.transfer,retest:{prompt:q.id,opened:now,result:'opened'}},r,q.source);relationTransferWrite(records,q.source,{...r,transfer:t});relationTransferSession={where,q,exposure:t,baseAt:r.at,baseAttempts:r.attempts,value:'',result:null,retest:true};relationStudyPanel(where);const host=$('relation-study-'+where);host?.scrollIntoView({block:'start',behavior:'instant'});const header=document.querySelector('header.top');if(header&&['fixed','sticky'].includes(getComputedStyle(header).position))window.scrollBy(0,-header.getBoundingClientRect().bottom-12);host?.querySelector('[data-relation-transfer-input]')?.focus({preventScroll:true});return true;}catch(e){toast('第二次迁移题未打开：无法保存首次展示记录');return false;}
}
function relationRetestMarkup(records,now,where){const s=relationRetestSummary(records,now);return `<details class="lex-original-meaning mt-3" data-relation-retest><summary>巩固后迁移验证（${s.ready} 题可测）</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">已覆盖 ${s.total} / 389 个精选义项。首次未匹配或查看答案后，在定向巩固列表选择“记录巩固”；匹配后至少等待 24 小时。第二套语境只首次展示一次。普通重练不计入巩固记录，未完成首次测试不算失败。</p><div class="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"><article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset"><strong class="text-ink">巩固进度</strong><div class="row-bars"><div class="bar-row">未进入巩固路径<b>${s.waiting}</b></div><div class="bar-row">待记录巩固匹配<b>${s.repair}</b></div><div class="bar-row">等待间隔<b>${s.delay}</b></div><div class="bar-row">可测试<b>${s.ready}</b></div></div></article><article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset"><strong class="text-ink">第二次首次结果</strong><div class="row-bars"><div class="bar-row">匹配<b>${s.correct}</b></div><div class="bar-row">未匹配<b>${s.wrong}</b></div><div class="bar-row">查看答案<b>${s.revealed}</b></div><div class="bar-row">已展示但无结果<b>${s.opened}</b></div></div></article></div><p class="text-sub text-sm">这些是巩固后新语境表现，不是因果意义上的教学效果估计。原题成绩及第一次迁移结果不变。</p>${where==='review'?`<button type="button" class="lex-return-action" data-relation-retest-start ${s.ready?'':'disabled'}>开始第二套新语境</button>`:''}</div></details>`;}
document.addEventListener('click',e=>{const el=e.target.closest('button[data-relation-repair],button[data-relation-retest-start]');if(!el||el.disabled||!el.isConnected)return;if(el.hasAttribute('data-relation-repair'))relationTransferPracticeStart(el.dataset.relationRepair,section,Date.now(),true);else relationRetestStart(section);});

function relationTransferClean(v,r,id){
 const q=relationTransferBySource.get(id),time=x=>Number.isSafeInteger(x)&&x>0&&x<=8640000000000000;
 if(!q||!v||typeof v!=='object'||Array.isArray(v)||v.prompt!==q.id||!time(v.opened)||!time(v.baseAt)||v.opened-v.baseAt<RELATION_TRANSFER_DAY||v.baseAt>r.at||!Number.isSafeInteger(v.baseAttempts)||v.baseAttempts<1||v.baseAttempts>r.attempts||r.correct<1||(v.baseAttempts===r.attempts&&(v.baseAt!==r.at||r.last!=='correct'))||!['opened','correct','wrong','revealed'].includes(v.result))throw Error('Invalid relation transfer evidence: '+id);
 if((v.result==='opened'?Object.hasOwn(v,'answered'):!time(v.answered)||v.answered<v.opened)||(v.baseAttempts<r.attempts&&r.at<(v.answered??v.opened)))throw Error('Invalid relation transfer answer time');
 return {prompt:q.id,opened:v.opened,baseAt:v.baseAt,baseAttempts:v.baseAttempts,result:v.result,...(v.result==='opened'?{}:{answered:v.answered}),...relationRepairClean(v,id,time)};
}
function relationTransferEligible(q,r,now){return !!r&&r.last==='correct'&&!r.transfer&&now-r.at>=RELATION_TRANSFER_DAY;}
function relationTransferQueue(records,now=Date.now()){return relationTransferData.filter(q=>relationTransferEligible(q,records[q.source],now)).sort((a,b)=>records[a.source].at-records[b.source].at||a.id.localeCompare(b.id));}
function relationTransferSummary(records,now=Date.now()){
 const s={total:relationTransferData.length,ready:0,waiting:0,opened:0,correct:0,wrong:0,revealed:0};
 for(const q of relationTransferData){const r=records[q.source],t=r?.transfer;if(t){s[t.opened<=now&&(t.result==='opened'||t.answered<=now)?t.result:'opened']++;}else if(relationTransferEligible(q,r,now))s.ready++;else s.waiting++;}return s;
}
function relationTransferWrite(records,id,next){const value={...records,[id]:next},raw=JSON.stringify(value);localStorage.setItem(RELATION_STUDY_KEY,raw);relationStudyCache=value;relationStudyRaw=raw;}
function relationTransferStart(where,now=Date.now()){
 if(where!=='review'||section!==where||relationBatch||relationTransferSession||!Number.isSafeInteger(now)||now<=0)return false;
 try{const records=readRelationStudy(),q=relationTransferQueue(records,now)[0];if(!q)return false;const r=records[q.source];const t=relationTransferClean({prompt:q.id,opened:now,baseAt:r.at,baseAttempts:r.attempts,result:'opened'},r,q.source);relationTransferWrite(records,q.source,{...r,transfer:t});relationTransferSession={where,q,exposure:t,value:'',result:null};relationStudyPanel(where);const host=$('relation-study-'+where);host?.scrollIntoView({block:'start',behavior:'instant'});const header=document.querySelector('header.top');if(header&&['fixed','sticky'].includes(getComputedStyle(header).position))window.scrollBy(0,-header.getBoundingClientRect().bottom-12);host?.querySelector('[data-relation-transfer-input]')?.focus({preventScroll:true});return true;}catch(e){toast('迁移题未打开：无法保存首次展示记录');return false;}
}
// Q30: already exposed holdouts can be practised without overwriting first evidence.
function relationTransferRemediation(records,now=Date.now()){
 return relationTransferData.filter(q=>{const t=records[q.source]?.transfer;return t&&t.prompt===q.id&&t.opened<=now&&['wrong','revealed','opened'].includes(t.result)&&(t.result==='opened'||t.answered<=now);}).sort((a,b)=>{const x=records[a.source].transfer,y=records[b.source].transfer;return (x.result==='opened')-(y.result==='opened')||x.opened-y.opened||a.id.localeCompare(b.id);});
}
function relationTransferRemediationMarkup(records,now){const qs=relationTransferRemediation(records,now);if(!qs.length)return '<p class="text-sub text-sm">暂无需要定向巩固的已展示语境。</p>';return `<details class="lex-original-meaning" data-transfer-remediation><summary>已展示语境 · 定向巩固（${qs.length} 题）</summary><p class="text-sub text-sm">优先显示未匹配、查看答案的题，其次为未完成题。仅重练已展示的语境，不能提高首次迁移成绩；原题练习遵循正常复习规则。</p><div class="grid gap-2 min-w-0">${qs.map(q=>{const s=senseById.get(q.target),r=records[q.source].transfer;return `<div class="grid gap-1 border-b border-rule pb-2"><div><strong lang="en">${escapeHTML(s.word)}</strong> · ${escapeHTML(s.zh)} <span class="text-sub text-sm">${r.result==='wrong'?'首次未匹配':r.result==='revealed'?'查看答案':'已展示未完成'}</span></div><div class="flex flex-wrap gap-2"><button class="lex-return-action" type="button" data-relation-transfer-practice="${escapeHTML(q.source)}">重练已见语境</button>${relationRetestBySource.has(q.source)&&!r.repairAt&&['wrong','revealed'].includes(r.result)?`<button class="lex-return-action" type="button" data-relation-repair="${escapeHTML(q.source)}">记录巩固</button>`:r.repairAt?'<span class="text-sub text-sm">已记录巩固匹配</span>':''}<button class="lex-return-action" type="button" data-relation-study-open="${escapeHTML(q.source)}" data-relation-study-origin="review">复习原题</button></div></div>`}).join('')}</div></details>`;}
function relationTransferPracticeStart(id,where,now=Date.now(),tracked=false){
 if(where!=='review'||section!==where||relationBatch||relationTransferSession)return false;
 try{const records=readRelationStudy(),q=relationTransferRemediation(records,now).find(x=>x.source===id);if(!q)return false;const exposure=records[id].transfer;if(tracked&&(!relationRetestBySource.has(id)||exposure.repairAt||!['wrong','revealed'].includes(exposure.result)))return false;relationTransferSession={where,q,exposure,value:'',result:null,practice:true,tracked};relationStudyPanel(where);const host=$('relation-study-'+where);host?.scrollIntoView({block:'start',behavior:'instant'});const header=document.querySelector('header.top');if(header&&['fixed','sticky'].includes(getComputedStyle(header).position))window.scrollBy(0,-header.getBoundingClientRect().bottom-12);host?.querySelector('[data-relation-transfer-input]')?.focus({preventScroll:true});return true;}catch(e){toast('无法读取定向巩固题');return false;}
}

function relationTransferSubmit(action,value='',now=Date.now()){
 const s=relationTransferSession;if(!s||s.result||section!==s.where||!['check','reveal'].includes(action)||!Number.isSafeInteger(now)||now<(s.retest?s.exposure.retest.opened:s.exposure.opened))return false;
 if(action==='check'&&(typeof value!=='string'||!expressionHasInput(value)||value.length>300))return false;
 const assessment=action==='check'?expressionAssess(s.q,value):null,result=assessment?(assessment.matched?'correct':'wrong'):'revealed';const effortSeconds=takeMigrationEffort(s,result);let saved=false;
 if(s.practice){if(s.tracked&&result==='correct'){try{const records=readRelationStudy(),r=records[s.q.source];if(!r||JSON.stringify(r.transfer)!==JSON.stringify(s.exposure)||now<s.exposure.answered)throw Error('Stale repair');const transfer=relationTransferClean({...r.transfer,repairAt:now},r,s.q.source);relationTransferWrite(records,s.q.source,{...r,transfer});saved=true;}catch(e){toast('巩固结果未保存');}}s.value=action==='check'?value:s.value;s.result={result,assessment,saved};finishMigrationEffort(s,result,saved,effortSeconds,now);relationStudyPanel(s.where);$('relation-study-'+s.where)?.querySelector('[data-relation-transfer-close]')?.focus({preventScroll:true});return true;}
 if(s.retest){try{const records=readRelationStudy(),r=records[s.q.source];if(!r||JSON.stringify(r.transfer)!==JSON.stringify(s.exposure)||r.at!==s.baseAt||r.attempts!==s.baseAttempts)throw Error('Stale retest');const transfer=relationTransferClean({...r.transfer,retest:{...r.transfer.retest,result,answered:now}},r,s.q.source);relationTransferWrite(records,s.q.source,{...r,transfer});saved=true;}catch(e){toast('第二次迁移结果未保存');}s.value=action==='check'?value:s.value;s.result={result,assessment,saved};finishMigrationEffort(s,result,saved,effortSeconds,now);relationStudyPanel(s.where);$('relation-study-'+s.where)?.querySelector('[data-relation-transfer-close]')?.focus({preventScroll:true});return true;}
 try{const records=readRelationStudy(),r=records[s.q.source];if(!r||JSON.stringify(r.transfer)!==JSON.stringify(s.exposure)||r.at!==s.exposure.baseAt||r.attempts!==s.exposure.baseAttempts)throw Error('Source changed');const transfer=relationTransferClean({...s.exposure,result,answered:now},r,s.q.source);relationTransferWrite(records,s.q.source,{...r,transfer});saved=true;}catch(e){toast('迁移结果未保存：记录已变化或存储异常');}
 s.value=action==='check'?value:s.value;s.result={result,assessment,saved};finishMigrationEffort(s,result,saved,effortSeconds,now);relationStudyPanel(s.where);$('relation-study-'+s.where)?.querySelector('[data-relation-transfer-close]')?.focus({preventScroll:true});return true;
}
function relationTransferMarkup(records,now,where){const s=relationTransferSummary(records,now),n=s.correct+s.wrong;
 return `<details class="lex-original-meaning mt-3" data-relation-transfer><summary>关系表达 · 新语境迁移（${s.ready} 题可测）</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">从 Q29 起独立编写的语境；原表达题最近匹配且距离该次正式作答至少 24 小时后可测。每道新题只首次展示一次；退出或重载后不再作为首次迁移证据。指定目标词，不是开放写作测试。</p><div class="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"><article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset"><strong class="text-ink">测试进度</strong><div class="row-bars"><div class="bar-row">独立新语境总数<b>${s.total}</b></div><div class="bar-row">等待前置学习或时间间隔<b>${s.waiting}</b></div><div class="bar-row">可测试<b>${s.ready}</b></div><div class="bar-row">已展示但无已保存结果<b>${s.opened}</b></div></div></article><article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset"><strong class="text-ink">首次结果</strong><div class="row-bars"><div class="bar-row">首次匹配<b>${s.correct}</b></div><div class="bar-row">首次未匹配<b>${s.wrong}</b></div><div class="bar-row">查看参考表达<b>${s.revealed}</b></div></div></article></div><p class="text-sub text-sm">${n>=10?`独立提交匹配率 ${Math.round(100*s.correct/n)}%（${n} 次）`:'独立提交不足 10 次，暂不展示比例'}；查看答案和无结果单独计数。不更改原题成绩、间隔或耗时估计；记录随关系备份保存。</p>${where==='review'?`<div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action" data-relation-transfer-start ${!s.ready?'disabled':''}>开始一道新语境题</button></div>${relationTransferRemediationMarkup(records,now)}`:'<p class="text-sub text-sm">在学习中心的关系练习模块启动测试。</p>'}</div></details>`;
}
function relationTransferQuestionMarkup(s){const q=s.q,r=s.result,done=!!r;return `<div class="reading-meta"><h3>${s.retest?'关系表达 · 巩固后新语境':s.tracked?'关系表达 · 记录巩固':s.practice?'关系表达 · 定向巩固':'关系表达 · 新语境迁移'}</h3></div><div class="reading-word-detail min-w-0 bg-wash grid gap-3" data-surface="inset" data-relation-transfer-question="${escapeHTML(q.id)}"><p class="text-sub text-sm">${s.retest?'第二套语境已首次展示；不会更新原题成绩。':s.tracked?'匹配后记录巩固时间；至少 24 小时后可做第二套语境。':s.practice?'已展示语境的额外巩固；不记录首次结果、不更新原题复习时间。':'首次展示已记录。作答或查看答案后返回；不更新原题复习时间。'}</p><p lang="en">${escapeHTML(q.cue)}</p><p lang="en" class="reading-collocation">${escapeHTML(q.stem)}</p><p class="text-sub text-sm">使用 ${escapeHTML(senseById.get(q.target).word)}，输入空缺词组或完整句。</p><form class="grid gap-2 min-w-0" data-relation-transfer-form><label class="text-sub text-sm">英文表达<input class="reading-answer" lang="en" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" data-relation-transfer-input value="${escapeHTML(s.value)}" ${done?'disabled':''}></label><div class="flex flex-wrap gap-2"><button class="action primary" type="submit" data-relation-transfer-check ${done?'hidden':''} ${done||!expressionHasInput(s.value)?'disabled':''}>检查表达</button><button type="button" class="lex-return-action" data-relation-transfer-reveal ${done?'hidden disabled':''}>查看参考表达</button></div></form>${done?`<div class="reading-feedback grid gap-1" data-feedback-state="${r.result}" role="status"><strong>${r.result==='correct'?'已匹配参考表达':r.result==='revealed'?'已查看参考表达':'本次未匹配'}</strong><p class="text-sub text-sm">${s.retest?(r.saved?'已保存第二次迁移结果；首次证据不变。':'第二次结果未保存；已展示状态保留。'):s.tracked?(r.saved?'已记录巩固匹配；首次迁移证据和正式复习记录均不变。':'未记录巩固匹配；首次迁移证据不变。'):s.practice?'本次为额外巩固，首次迁移证据和正式复习记录均不变。':r.saved?'已保存首次迁移结果。':'结果未保存；此前首次展示记录仍保留（若未被外部修改）。'}</p>${r.assessment?`<p class="text-sub text-sm">你的表达：<span lang="en">${escapeHTML(s.value.trim())}</span></p><p class="text-sub text-sm">${escapeHTML(expressionAssessmentNote(r.assessment))}</p>`:''}<p lang="en">${escapeHTML(q.stem.replace('___',()=>q.answers[0]))}</p><p class="text-sub text-sm">已收录表达：${escapeHTML(q.answers.join(' / '))}</p><p>${escapeHTML(q.note)}</p></div>`:''}<button type="button" class="lex-return-action" data-relation-transfer-close>${done||s.practice?'返回关系练习':'退出本题（保留已展示状态）'}</button></div>`;}
function relationTransferHost(el){const s=relationTransferSession,h=el.closest('[data-relation-transfer-question]');return !!s&&el.isConnected&&section===s.where&&h?.dataset.relationTransferQuestion===s.q.id;}
const relationInputComposing=new WeakSet();
const relationInputSelector='[data-relation-transfer-input],[data-relation-batch-input],[data-relation-expression-input]';
function relationInputIsComposing(form){const input=form.querySelector(relationInputSelector);return !!input&&relationInputComposing.has(input);}
document.addEventListener('compositionstart',e=>{if(!e.target.matches(relationInputSelector))return;relationInputComposing.add(e.target);const check=e.target.closest('form')?.querySelector('[type=submit]');if(check)check.disabled=true;});
function relationInputCompositionEnd(e){if(!e.target.matches(relationInputSelector)||!relationInputComposing.has(e.target))return;relationInputComposing.delete(e.target);e.target.dispatchEvent(new Event('input',{bubbles:true}));}
document.addEventListener('compositionend',relationInputCompositionEnd);
document.addEventListener('focusout',relationInputCompositionEnd);
document.addEventListener('input',e=>{const el=e.target;if(!el.matches('[data-relation-transfer-input]')||!relationTransferHost(el)||relationTransferSession.result)return;relationTransferSession.value=el.value.slice(0,300);el.closest('form').querySelector('[data-relation-transfer-check]').disabled=e.isComposing||relationInputComposing.has(el)||!expressionHasInput(relationTransferSession.value);});
document.addEventListener('submit',e=>{const el=e.target;if(!el.matches('[data-relation-transfer-form]'))return;e.preventDefault();if(!relationInputIsComposing(el)&&relationTransferHost(el))relationTransferSubmit('check',el.querySelector('[data-relation-transfer-input]').value);});
document.addEventListener('click',e=>{const el=e.target.closest('button[data-relation-transfer-practice],button[data-relation-transfer-start],button[data-relation-transfer-reveal],button[data-relation-transfer-close]');if(!el||el.disabled||!el.isConnected)return;if(el.hasAttribute('data-relation-transfer-practice')){relationTransferPracticeStart(el.dataset.relationTransferPractice,section);return;}if(el.hasAttribute('data-relation-transfer-start')){relationTransferStart(section);return;}if(!relationTransferHost(el))return;if(el.hasAttribute('data-relation-transfer-reveal'))relationTransferSubmit('reveal');else{const where=relationTransferSession.where;interruptMigrationEffort();relationTransferSession=null;relationStudyPanel(where);const d=$('relation-study-'+where)?.querySelector('[data-relation-transfer]');if(d){d.open=true;d.querySelector('summary')?.focus({preventScroll:true});}}});

function sanitizeRelationStudy(raw){if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid relation study records');const out=Object.create(null),catalog=relationStudyCatalog();for(const [id,r] of Object.entries(raw)){if(!catalog.has(id))continue;if(!r||typeof r!=='object'||Array.isArray(r)||!['correct','wrong','revealed'].includes(r.last)||!Number.isSafeInteger(r.attempts)||r.attempts<1||r.attempts>1000000||!Number.isSafeInteger(r.correct)||r.correct<0||r.correct>r.attempts||!Number.isSafeInteger(r.revealed)||r.revealed<0||r.correct+r.revealed>r.attempts||!Number.isSafeInteger(r.stage)||r.stage<0||r.stage>=RELATION_INTERVALS.length||!Number.isSafeInteger(r.at)||r.at<=0||!Number.isSafeInteger(r.next)||r.next<r.at||r.next-r.at>RELATION_INTERVALS.at(-1)||r.next>8640000000000000||r.last==='correct'&&(r.correct<1||r.stage===0)||r.last!=='correct'&&r.stage!==0||r.last==='revealed'&&(catalog.get(id).mode!=='expression'||r.revealed<1)||r.last==='wrong'&&r.correct+r.revealed>=r.attempts)throw Error('Invalid relation study record: '+id);out[id]={attempts:r.attempts,correct:r.correct,revealed:r.revealed,stage:r.stage,at:r.at,next:r.next,last:r.last,...(Object.hasOwn(r,"retention")?{retention:relationRetentionClean(r.retention,r,catalog.get(id).mode)}:{}),...(Object.hasOwn(r,"transfer")?{transfer:relationTransferClean(r.transfer,r,id)}:{})};}return out;}
function readRelationStudy(){const raw=localStorage.getItem(RELATION_STUDY_KEY);if(raw!==relationStudyRaw||!relationStudyCache){relationStudyCache=sanitizeRelationStudy(JSON.parse(raw??'{}'));relationStudyRaw=raw;}relationStudyError=false;return relationStudyCache;}
function relationStudySnapshot(){try{return readRelationStudy()}catch(e){relationStudyError=true;return relationStudyCache||Object.create(null);}}
function relationStudyRecord(id,result,now=Date.now(),source="card",receipt=null){const meta=relationStudyCatalog().get(id);if(!meta||!['correct','wrong','revealed'].includes(result)||result==='revealed'&&meta.mode!=='expression'||!Number.isSafeInteger(now)||now<=0)return 'invalid';try{const records=readRelationStudy(),old=records[id];if(old&&(old.next>now||Math.max(old.transfer?.answered??old.transfer?.opened??0,old.transfer?.repairAt??0,old.transfer?.retest?.answered??old.transfer?.retest?.opened??0)>now))return 'extra';if(old?.attempts>=1000000)return 'limit';const stage=result==='correct'?Math.min(RELATION_INTERVALS.length-1,(old?.stage||0)+1):0,interval=stage?RELATION_INTERVALS[stage]:600000;const next={attempts:(old?.attempts||0)+1,correct:(old?.correct||0)+(result==='correct'?1:0),revealed:(old?.revealed||0)+(result==='revealed'?1:0),stage,at:now,next:now+interval,last:result};const retention=relationRetentionNext(old,result,now,source);if(retention)next.retention=retention;if(old?.transfer)next.transfer=old.transfer;const value={...records,[id]:next},raw=JSON.stringify(value);localStorage.setItem(RELATION_STUDY_KEY,raw);relationStudyCache=value;relationStudyRaw=raw;if(receipt)receipt.interval=relationRetentionBin(old,now,source);return 'saved';}catch(e){relationStudyError=true;toast('关系练习记录未保存：本地存储或记录格式异常');return 'error';}}
function relationStudyFeedback(status){return status==='saved'?'已保存本题复习记录。':status==='extra'?'本题尚未到期：额外练习，不改变复习记录。':status==='error'?'保存失败；本次反馈仅保留在当前会话。':status==='limit'?'已达记录次数上限，未更新。':'';}
function relationStudyInfo(id){const r=relationStudySnapshot()[id];return relationStudyError?'学习记录暂不可读取':!r?'首次练习 · 将独立记录本题':r.next<=Date.now()?'本题已到期 · 可更新复习记录':`额外练习 · 下次复习 ${new Date(r.next).toLocaleString()}`;}
function relationStudyQueue(mode,records=relationStudySnapshot(),now=Date.now()){const all=[...relationStudyCatalog().values()].filter(q=>q.mode===mode),due=all.filter(q=>records[q.id]&&records[q.id].next<=now).sort((a,b)=>records[a.id].next-records[b.id].next||a.id.localeCompare(b.id)),fresh=all.filter(q=>!records[q.id]);return {all,due,fresh,scheduled:all.length-due.length-fresh.length};}
// Q25: bounded, in-place relation review; no changes to the Q24 record schema.
let relationBatch=null;
const relationBatchPrefs={mode:'mixed',scope:'due',limit:10};
function relationBatchQueue(mode,scope,limit,records,now){
 if(!['mixed','drill','expression'].includes(mode)||!['due','due-new','new'].includes(scope)||![5,10,20].includes(limit))return [];
 const modes=mode==='mixed'?['drill','expression']:[mode],parts=modes.map(m=>relationStudyQueue(m,records,now));
 const due=parts.flatMap(p=>p.due).sort((a,b)=>records[a.id].next-records[b.id].next||a.id.localeCompare(b.id));
 const fresh=[];for(let i=0;i<Math.max(...parts.map(p=>p.fresh.length));i++)for(const p of parts)if(p.fresh[i])fresh.push(p.fresh[i]);
 return (scope==='due'?due:scope==='new'?fresh:[...due,...fresh]).slice(0,limit).map(q=>q.id);
}
function relationBatchStart(where,mode,scope,limit){
 if(!['review','insights'].includes(where)||section!==where||relationBatch||relationTransferSession)return false;
 const records=relationStudySnapshot();if(relationStudyError)return false;
 const ids=relationBatchQueue(mode,scope,limit,records,Date.now());if(!ids.length)return false;
 Object.assign(relationBatchPrefs,{mode,scope,limit});relationBatch={where,ids,index:0,value:'',result:null,results:[],finished:false};relationStudyPanel(where);if(where==='review'&&relationPlanOptIn)renderDailyPlan(reviewQueueMetrics());relationBatchFocus();return true;
}
function relationBatchCurrent(){const b=relationBatch;if(!b||b.finished)return null;const meta=relationStudyCatalog().get(b.ids[b.index]);if(!meta)return null;const q=meta.mode==='drill'?relationDrills(meta.target).find(x=>x[0]===meta.id):relationExpressions(meta.target).find(x=>x.id===meta.id);return q?{meta,q}:null;}
function relationBatchStats(b){const out={correct:0,wrong:0,revealed:0,skipped:0,saved:0,extra:0,unsaved:0};for(const r of b.results){out[r.outcome]++;if(r.status==='saved')out.saved++;else if(r.status==='extra')out.extra++;else if(r.outcome!=='skipped')out.unsaved++;}return out;}
function relationBatchSubmit(id,action,value=''){
 const b=relationBatch,c=relationBatchCurrent();if(!b||!c||b.result||section!==b.where||c.meta.id!==id)return false;
 const {meta,q}=c;let outcome,assessment,answer;
 if(action==='skip'){outcome='skipped';}
 else if(meta.mode==='drill'&&action==='choose'&&['0','1'].includes(value)){answer=Number(value);outcome=answer===q[3]?'correct':'wrong';}
 else if(meta.mode==='expression'&&action==='check'&&typeof value==='string'&&expressionHasInput(value)&&value.length<=300){assessment=expressionAssess(q,value);outcome=assessment.matched?'correct':'wrong';b.value=value;}
 else if(meta.mode==='expression'&&action==='reveal'){outcome='revealed';}
 else return false;
 const sample=takeRelationTiming(b,id,outcome),at=Date.now(),receipt={},status=outcome==='skipped'?'skipped':relationStudyRecord(id,outcome,at,'batch',receipt);saveRelationTiming(sample,status);saveRelationEffort(meta.mode,outcome,status,sample,at,receipt.interval,id);b.result={id,outcome,status,assessment,answer};b.results.push(b.result);return true;
}
function relationBatchAdvance(){const b=relationBatch;if(!b||b.finished||!b.result)return false;if(b.index+1>=b.ids.length)b.finished=true;else{b.index++;b.value='';b.result=null;}return true;}
function relationBatchFinish(){if(!relationBatch)return false;interruptRelationTiming();relationBatch.finished=true;return true;}
function relationBatchFocus(){const b=relationBatch;if(!b)return;const host=$('relation-study-'+b.where);host?.querySelector(b.finished?'[data-relation-batch-close]':b.result?'[data-relation-batch-next]':'[data-relation-batch-input],[data-relation-batch-choice]')?.focus({preventScroll:true});beginRelationTiming();}
function relationBatchLaunchMarkup(){const p=relationBatchPrefs;return `<div class="grid gap-2 min-w-0 border-b border-rule pb-3 mb-3"><div class="minor-title">连续关系复习</div><p class="text-sub text-sm">在此页连续作答，不展示义项卡片释义。到期优先，新题可选；每轮最多 20 题。此处手动训练不受每日建议预算约束。</p><div class="flex flex-wrap items-end gap-2"><label class="text-sub text-sm grid gap-1">类型<select class="learner-select" data-relation-batch-mode><option value="mixed" ${p.mode==='mixed'?'selected':''}>混合</option><option value="drill" ${p.mode==='drill'?'selected':''}>语境辨析</option><option value="expression" ${p.mode==='expression'?'selected':''}>主动表达</option></select></label><label class="text-sub text-sm grid gap-1">范围<select class="learner-select" data-relation-batch-scope><option value="due" ${p.scope==='due'?'selected':''}>仅到期</option><option value="due-new" ${p.scope==='due-new'?'selected':''}>到期后补新题</option><option value="new" ${p.scope==='new'?'selected':''}>仅新题</option></select></label><label class="text-sub text-sm grid gap-1">上限<select class="learner-select" data-relation-batch-limit>${[5,10,20].map(n=>`<option value="${n}" ${p.limit===n?'selected':''}>${n} 题</option>`).join('')}</select></label><button type="button" class="lex-return-action" data-relation-batch-start>开始连续复习</button></div><p class="text-sub text-sm" role="status" data-relation-batch-available></p></div>`;}
function relationBatchAvailability(host){const mode=host.querySelector('[data-relation-batch-mode]')?.value,scope=host.querySelector('[data-relation-batch-scope]')?.value,limit=Number(host.querySelector('[data-relation-batch-limit]')?.value),btn=host.querySelector('[data-relation-batch-start]');if(!btn)return;const records=relationStudySnapshot(),ids=relationStudyError?[]:relationBatchQueue(mode,scope,limit,records,Date.now());btn.disabled=!ids.length;host.querySelector('[data-relation-batch-available]').textContent=relationStudyError?'学习记录读取失败。':`本轮可安排 ${ids.length} 题。`;Object.assign(relationBatchPrefs,{mode,scope,limit});}
function relationBatchMarkup(b){const stats=relationBatchStats(b),n=b.ids.length;
 const counts=`<div class="sense-round-progress"><progress max="${Math.max(1,n)}" value="${b.results.length}" aria-label="本轮已处理题目进度"></progress><p class="text-sub text-sm" role="status">已处理 ${b.results.length}/${n} · 匹配 ${stats.correct} · 未匹配 ${stats.wrong} · 查看答案 ${stats.revealed} · 跳过 ${stats.skipped}</p></div>`;
 if(b.finished)return `<div class="reading-meta"><h3>连续关系复习 · 本轮总结</h3></div>${counts}<div class="row-bars"><div class="bar-row">已保存正式关系记录<b>${stats.saved}</b></div><div class="bar-row">额外作答（未改计划）<b>${stats.extra}</b></div><div class="bar-row">未保存作答<b>${stats.unsaved}</b></div><div class="bar-row">未处理<b>${n-b.results.length}</b></div></div><p class="text-sub text-sm">总结仅针对本轮，不表示长期掌握；跳过和未处理题保留原复习计划。</p><button class="lex-return-action" type="button" data-relation-batch-close>返回关系复习队列</button>`;
 const c=relationBatchCurrent();if(!c)return '<p role="alert">无法读取当前题目。</p><button type="button" class="lex-return-action" data-relation-batch-end>结束本轮</button>';
 const {meta,q}=c,r=b.result,done=!!r,skipped=r?.outcome==='skipped';let body='';
 if(meta.mode==='drill'){const [qid,a,bb,correct,stem,x,y,note]=q,order=parseInt(qid.slice(-2),16)%2?[1,0]:[0,1],labels=[x,y];body=`<p lang="en">${escapeHTML(stem)}</p><p class="text-sub text-sm">选择最符合题干的答案。</p><div class="grid gap-2">${order.map(i=>`<button type="button" class="reading-semantic-option text-left" data-relation-batch-choice="${i}" data-answer="${done&&!skipped&&i===correct}" aria-pressed="${r?.answer===i}" ${done?'disabled':''}>${escapeHTML(labels[i])}</button>`).join('')}</div>${done&&!skipped?`<div class="reading-feedback grid gap-1" data-feedback-state="${r.outcome}" role="status"><strong>${r.outcome==='correct'?'回答正确':'本次未匹配'} · ${escapeHTML(labels[correct])}</strong><p>${escapeHTML(note)}</p><p class="text-sub text-sm">${escapeHTML(senseRelations(a).find(e=>e.target===bb).note)}</p></div>`:''}`;}
 else{body=`<p lang="en">${escapeHTML(q.cue)}</p><p lang="en" class="reading-collocation">${escapeHTML(q.stem)}</p><p class="text-sub text-sm">${escapeHTML(q.zh)} · 使用 ${escapeHTML(senseById.get(q.target).word)}，可输入空缺词组或完整句。</p><form class="grid gap-2 min-w-0" data-relation-batch-form><label class="text-sub text-sm">英文表达<input class="reading-answer" lang="en" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" data-relation-batch-input value="${escapeHTML(b.value)}" ${done?'disabled':''}></label><div class="flex flex-wrap gap-2"><button class="action primary" type="submit" data-relation-batch-check ${done?'hidden':''} ${done||!expressionHasInput(b.value)?'disabled':''}>检查表达</button><button type="button" class="lex-return-action" data-relation-batch-reveal ${done?'hidden disabled':''}>查看参考表达</button></div></form>${done&&!skipped?`<div class="reading-feedback grid gap-1" data-feedback-state="${r.outcome}" role="status"><strong>${r.outcome==='correct'?'已匹配参考表达':r.outcome==='revealed'?'已查看参考表达':'本次未匹配'}</strong>${r.assessment?`<p class="text-sub text-sm">你的表达：<span lang="en">${escapeHTML(b.value.trim())}</span></p><p class="text-sub text-sm">${escapeHTML(expressionAssessmentNote(r.assessment))}</p>`:''}<p lang="en">${escapeHTML(q.stem.replace('___',()=>q.answers[0]))}</p><p class="text-sub text-sm">已收录表达：${escapeHTML(q.answers.join(' / '))}</p><p>${escapeHTML(q.note)}</p></div>`:''}`;}
 return `<div class="reading-meta"><h3>连续关系复习</h3></div>${counts}<div class="reading-word-detail min-w-0 bg-wash grid gap-3" data-surface="inset" data-relation-batch-id="${escapeHTML(meta.id)}"><div class="reading-detail-head"><strong>${meta.mode==='drill'?'语境辨析':'主动表达'}</strong><span class="text-sub text-sm">${b.index+1} / ${n}</span></div><p class="text-sub text-sm" role="status">${escapeHTML(done?(skipped?'已跳过，未改变复习计划。':relationStudyFeedback(r.status)):relationStudyInfo(meta.id))}</p>${body}<div class="flex flex-wrap gap-2"><button class="lex-return-action" type="button" data-relation-batch-skip ${done?'hidden disabled':''}>跳过</button><button class="lex-return-action" type="button" data-relation-batch-next ${done?'':'hidden disabled'}>${b.index+1===n?'查看总结':'下一题'}</button><button class="lex-return-action" type="button" data-relation-batch-end>结束本轮</button></div></div>`;
}
function relationBatchRefresh(){if(relationBatch){relationStudyPanel(relationBatch.where);if(relationBatch.where==='review'){if(relationPlanOptIn||effortOptIn)renderDailyPlan(reviewQueueMetrics());else renderEffortPanel();}relationBatchFocus();}}
function relationBatchHost(el){const b=relationBatch,host=el.closest('[data-relation-batch-id]');return b&&host&&el.isConnected&&host.dataset.relationBatchId===b.ids[b.index]&&section===b.where?host:null;}
document.addEventListener('change',e=>{if(e.target.matches('[data-relation-batch-mode],[data-relation-batch-scope],[data-relation-batch-limit]'))relationBatchAvailability(e.target.closest('section'));});
document.addEventListener('input',e=>{if(!e.target.matches('[data-relation-batch-input]'))return;const host=relationBatchHost(e.target);if(!host||relationBatch.result)return;relationBatch.value=e.target.value.slice(0,300);host.querySelector('[data-relation-batch-check]').disabled=e.isComposing||relationInputComposing.has(e.target)||!expressionHasInput(relationBatch.value);});
document.addEventListener('submit',e=>{if(!e.target.matches('[data-relation-batch-form]'))return;e.preventDefault();if(relationInputIsComposing(e.target))return;const host=relationBatchHost(e.target);if(host&&relationBatchSubmit(host.dataset.relationBatchId,'check',host.querySelector('[data-relation-batch-input]').value))relationBatchRefresh();});
document.addEventListener('click',e=>{const el=e.target.closest('button[data-relation-batch-start],button[data-relation-batch-close],button[data-relation-batch-end],button[data-relation-batch-next],button[data-relation-batch-choice],button[data-relation-batch-reveal],button[data-relation-batch-skip]');if(!el||el.disabled||!el.isConnected)return;if(el.hasAttribute('data-relation-batch-start')){const host=el.closest('section');relationBatchStart(section,host.querySelector('[data-relation-batch-mode]').value,host.querySelector('[data-relation-batch-scope]').value,Number(host.querySelector('[data-relation-batch-limit]').value));return;}if(!relationBatch||section!==relationBatch.where)return;if(el.hasAttribute('data-relation-batch-close')){const where=relationBatch.where;relationBatch=null;if(where==='review')renderReviewOverview();else relationStudyPanel(where);$('relation-study-'+where)?.querySelector('[data-relation-batch-start]')?.focus({preventScroll:true});return;}const host=relationBatchHost(el);if(!host)return;if(el.hasAttribute('data-relation-batch-end'))relationBatchFinish();else if(el.hasAttribute('data-relation-batch-next')){if(!relationBatchAdvance())return;}else{const action=el.hasAttribute('data-relation-batch-choice')?'choose':el.hasAttribute('data-relation-batch-reveal')?'reveal':'skip';if(!relationBatchSubmit(host.dataset.relationBatchId,action,el.dataset.relationBatchChoice))return;}relationBatchRefresh();});

// Q36: read-only evidence synthesis, not a causal diagnosis or mastery score.
const RELATION_DIAG_FILTERS=[['attention','需关注'],['repeat','再次迁移困难'],['transfer','首次迁移待处理'],['recognition','识别待巩固'],['expression','表达待巩固'],['contrast','关系辨析待巩固'],['retention','历史间隔困难'],['pending','迁移未完成'],['recovered','再次匹配'],['unobserved','无作答证据'],['all','全部义项']];
let relationDiagFilter='attention',relationDiagLimit=12;
function relationDiagnosticRows(records,recognition,expression,now=Date.now()){
 const rows=new Map(senseUnits.map(s=>[s.id,{s,recognition:null,expression:null,drill:{total:0,seen:0,weak:0,due:[]},produce:{total:0,seen:0,weak:0,due:[]},history:{matched:0,wrong:0,revealed:0},transfer:'unseen',source:null,flags:[],observed:false}]));
 const bad=v=>v==='wrong'||v==='revealed';
 for(const row of rows.values())for(const [mode,rs] of [['recognition',recognition],['expression',expression]]){const r=rs[row.s.id];if(r&&r.last<=now){const d=senseDirectionDiagnosis(row.s,mode,r,now);row[mode]={weak:d.weak,due:d.due,seen:d.seen,total:d.total};row.observed=true;}}
 for(const meta of relationStudyCatalog().values()){
  const r=records[meta.id],valid=r&&r.at<=now,ids=meta.mode==='drill'?[...new Set([meta.a,meta.b])]:[meta.target];
  for(const id of ids){const row=rows.get(id);if(!row)continue;const group=meta.mode==='drill'?row.drill:row.produce;group.total++;if(!valid)continue;row.observed=true;group.seen++;if(bad(r.last)){group.weak++;if(r.next<=now)group.due.push(meta.id);}if(r.retention)for(const bin of r.retention){row.history.matched+=bin[0];row.history.wrong+=bin[1];row.history.revealed+=bin[2];}}
 }
 for(const q of relationTransferData){const row=rows.get(q.target),r=records[q.source],t=r?.transfer;if(!row)continue;row.source=q.source;if(!r||r.at>now||!t||t.opened>now)continue;row.observed=true;if(t.result==='opened'||t.answered>now){row.transfer='incomplete';continue;}if(t.result==='correct'){row.transfer='first-match';continue;}const state=relationRetestState(relationRetestBySource.get(q.source),r,now);row.transfer=state==='correct'?'recovered':state==='wrong'?'repeat-wrong':state==='revealed'?'repeat-revealed':state==='opened'?'second-incomplete':state==='ready'?'ready':state==='delay'?'delay':'repair';row.first=t.result;}
 for(const row of rows.values()){
  const f=row.flags;if(row.recognition?.weak)f.push('recognition');if(row.expression?.weak||row.produce.weak)f.push('expression');if(row.drill.weak)f.push('contrast');if(row.history.wrong+row.history.revealed)f.push('retention');if(['repeat-wrong','repeat-revealed'].includes(row.transfer))f.push('repeat');if(['repair','delay','ready'].includes(row.transfer))f.push('transfer');if(['incomplete','second-incomplete'].includes(row.transfer))f.push('pending');if(row.transfer==='recovered')f.push('recovered');if(!row.observed)f.push('unobserved');if(f.some(x=>['recognition','expression','contrast','repeat','transfer'].includes(x)))f.push('attention');
  // Priority orders explicit evidence and actionable items, not inferred probability of mastery.
  row.priority=f.includes('repeat')?0:row.transfer==='ready'||row.transfer==='repair'?1:row.recognition?.weak&&row.recognition.due||row.expression?.weak&&row.expression.due||row.drill.due.length||row.produce.due.length?2:f.includes('attention')?3:f.includes('pending')?4:f.includes('retention')?5:6;
 }
 return [...rows.values()].sort((a,b)=>a.priority-b.priority||a.s.word.localeCompare(b.s.word)||a.s.id.localeCompare(b.s.id));
}
function relationDiagCounts(rows){return Object.fromEntries(RELATION_DIAG_FILTERS.map(([key])=>[key,key==='all'?rows.length:rows.filter(r=>r.flags.includes(key)).length]));}
const RELATION_DIAG_TRANSFER={unseen:'未获得迁移结果','first-match':'首次匹配',incomplete:'首次已展示，未完成',repair:'首次未匹配或查看答案，待巩固',delay:'巩固已匹配，等待间隔',ready:'可进行第二套语境',recovered:'第二次匹配（保留首次困难）','repeat-wrong':'第二次仍未匹配','repeat-revealed':'第二次查看答案','second-incomplete':'第二次已展示，未完成'};
function relationDiagMarkup(records,now,where){const rows=relationDiagnosticRows(records,senseProgress,expressionProgress,now),counts=relationDiagCounts(rows),filtered=rows.filter(r=>relationDiagFilter==='all'||r.flags.includes(relationDiagFilter));return `<details class="lex-original-meaning mt-3" data-relation-diag><summary>综合学习诊断（${counts.attention} 个义项需关注）</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">仅汇总已有证据，不推断错误原因或掌握率。辨析题涉及两个义项，双方均显示关联证据；表达只计入目标义项。历史间隔困难不代表当前仍有困难。各筛选项可以重叠。</p><div class="flex flex-wrap items-end gap-2"><label class="text-sub text-sm grid gap-1">证据筛选<select class="learner-select" data-relation-diag-filter>${RELATION_DIAG_FILTERS.map(([k,label])=>`<option value="${k}" ${k===relationDiagFilter?'selected':''}>${label} · ${counts[k]}</option>`).join('')}</select></label><span class="text-sub text-sm">显示 ${Math.min(filtered.length,relationDiagLimit)} / ${filtered.length} 个义项</span></div><div class="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0">${filtered.slice(0,relationDiagLimit).map(row=>{const s=row.s,senseButton=(m,label)=>`<button type="button" class="lex-return-action" data-sense-open="${escapeHTML(s.word)}" data-sense-unit-target="${escapeHTML(s.id)}" data-sense-mode-target="${m}">${label}</button>`,action=(a,label)=>`<button type="button" class="lex-return-action" data-relation-diag-action="${a}" data-relation-diag-id="${escapeHTML(s.id)}">${label}</button>`,senseLine=(v)=>v?`${v.seen}/${v.total} 个语境有证据${v.weak?' · 待巩固':''}${v.due?' · 到期':''}`:'无记录';return `<article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset" data-relation-diag-row="${escapeHTML(s.id)}"><div class="reading-detail-head"><strong class="text-ink" lang="en">${escapeHTML(s.word)}</strong><span class="text-sub text-sm">${escapeHTML(s.pos)}</span></div><p>${escapeHTML(s.zh)}</p><div class="grid gap-1 text-sub text-sm"><div>义项识别：${senseLine(row.recognition)}</div><div>义项表达：${senseLine(row.expression)}</div><div>关联辨析：${row.drill.seen}/${row.drill.total} 已练 · ${row.drill.weak} 最近待巩固（共享）</div><div>关系表达：${row.produce.seen}/${row.produce.total} 已练 · ${row.produce.weak} 最近待巩固</div><div>历史间隔：匹配 ${row.history.matched} · 未匹配 ${row.history.wrong} · 查看 ${row.history.revealed}（含关联辨析）</div><div class="text-ink">迁移：${RELATION_DIAG_TRANSFER[row.transfer]}</div></div><div class="flex flex-wrap gap-2">${row.recognition?.weak?senseButton('recognition','练习识别'):''}${row.expression?.weak?senseButton('expression','练习义项表达'):''}${row.drill.due.length||row.produce.due.length?action('due','连续复习到期弱项'):''}${row.transfer==='repair'?action('repair','记录巩固'):row.transfer==='ready'?action('retest','开始第二次测试'):['repeat-wrong','repeat-revealed','second-incomplete'].includes(row.transfer)?action('practice2','重练第二套已见语境'):row.transfer==='incomplete'?action('practice1','重练首次已见语境'):''}<button type="button" class="lex-return-action" data-sense-open="${escapeHTML(s.word)}">查看该词义项</button></div></article>`;}).join('')}</div>${filtered.length?'':'<p class="text-sub text-sm">此筛选暂无证据。未练习不等于错误。</p>'}${filtered.length>relationDiagLimit?'<button type="button" class="lex-return-action" data-relation-diag-more>显示更多义项</button>':''}</div></details>`;}
function relationDiagAction(id,action,where,now=Date.now()){
 if(!['review','insights'].includes(where)||section!==where||relationBatch||relationTransferSession)return false;
 let records;try{records=readRelationStudy()}catch(e){toast('无法读取诊断记录');return false;}
 const row=relationDiagnosticRows(records,senseProgress,expressionProgress,now).find(r=>r.s.id===id);if(!row)return false;
 if(action==='due'){const ids=[...new Set([...row.drill.due,...row.produce.due])].sort((a,b)=>records[a].next-records[b].next||a.localeCompare(b)).slice(0,20);if(!ids.length)return false;relationBatch={where,ids,index:0,value:'',result:null,results:[],finished:false};relationStudyPanel(where);if(where==='review'&&relationPlanOptIn)renderDailyPlan(reviewQueueMetrics());relationBatchFocus();return true;}
 const valid=action==='repair'&&row.transfer==='repair'||action==='retest'&&row.transfer==='ready'||action==='practice1'&&row.transfer==='incomplete'||action==='practice2'&&['repeat-wrong','repeat-revealed','second-incomplete'].includes(row.transfer);if(!valid||!row.source)return false;
 if(where==='insights')navigate('review');
 if(action==='repair'||action==='practice1')return relationTransferPracticeStart(row.source,'review',now,action==='repair');
 if(action==='retest')return relationRetestStart('review',now,row.source);
 // Reuse ordinary practice rendering and submission without saving. Only previously displayed second context.
 try{const r=readRelationStudy()[row.source],q=relationRetestBySource.get(row.source),state=relationRetestState(q,r,now);if(!q||!r?.transfer?.retest||r.transfer.retest.opened>now||!['wrong','revealed','opened'].includes(state)||r.transfer.retest.answered>now)return false;relationTransferSession={where:'review',q,exposure:r.transfer,value:'',result:null,practice:true,tracked:false};relationStudyPanel('review');$('relation-study-review')?.querySelector('[data-relation-transfer-input]')?.focus();return true;}catch(e){toast('无法打开已见语境');return false;}
}
document.addEventListener('change',e=>{const el=e.target;if(!el.matches('[data-relation-diag-filter]')||!el.isConnected||!RELATION_DIAG_FILTERS.some(([k])=>k===el.value)||!['review','insights'].includes(section))return;relationDiagFilter=el.value;relationDiagLimit=12;relationStudyPanel(section);$('relation-study-'+section)?.querySelector('[data-relation-diag-filter]')?.focus({preventScroll:true});});
document.addEventListener('click',e=>{const el=e.target.closest('[data-relation-diag-more],[data-relation-diag-action]');if(!el||!el.isConnected||el.disabled||!['review','insights'].includes(section))return;if(el.hasAttribute('data-relation-diag-more')){relationDiagLimit+=12;relationStudyPanel(section);$('relation-study-'+section)?.querySelector('[data-relation-diag-more]')?.focus({preventScroll:true});}else if(!relationDiagAction(el.dataset.relationDiagId,el.dataset.relationDiagAction,section))toast('该建议已变化，请刷新诊断。');});

const RELATION_REPORT_TYPES=['retention','transfer','retest','diag'];
function releaseHiddenRelationDetails(where){
 const host=$('relation-study-'+where);if(!host)return;
 for(const kind of RELATION_REPORT_TYPES){const d=host.querySelector(':scope > details[data-relation-'+kind+']');if(d)while(d.children.length>1)d.lastElementChild.remove();}
}

function relationReportMarkup(kind,records,now,where,open){
 if(open){switch(kind){case 'retention':return relationRetentionMarkup(records,now);case 'transfer':return relationTransferMarkup(records,now,where);case 'retest':return relationRetestMarkup(records,now,where);case 'diag':return relationDiagMarkup(records,now,where);}}
 let title;
 switch(kind){case 'retention':title='关系练习 · 间隔回忆证据';break;case 'transfer':title=`关系表达 · 新语境迁移（${relationTransferSummary(records,now).ready} 题可测）`;break;case 'retest':title=`巩固后迁移验证（${relationRetestSummary(records,now).ready} 题可测）`;break;case 'diag':title=`综合学习诊断（${relationDiagnosticRows(records,senseProgress,expressionProgress,now).filter(r=>r.flags.includes('attention')).length} 个义项需关注）`;break;default:return '';}
 return `<details class="lex-original-meaning mt-3" data-relation-${kind}><summary>${title}</summary></details>`;
}
// Do not rebuild the rest of the panel on a native disclosure toggle. Always use current records.
document.addEventListener('toggle',e=>{
 const d=e.target;if(!d?.isConnected||d.tagName!=='DETAILS')return;
 const kind=RELATION_REPORT_TYPES.find(k=>d.hasAttribute('data-relation-'+k));if(!kind)return;
 const host=d.parentElement,where=host?.id==='relation-study-review'?'review':host?.id==='relation-study-insights'?'insights':null;
 if(!where||section!==where||relationBatch?.where===where||relationTransferSession?.where===where)return;
 if(!d.open){while(d.children.length>1)d.lastElementChild.remove();return;}
 const records=relationStudySnapshot();if(relationStudyError){relationStudyPanel(where);return;}
 // If the full body was just rendered by relationStudyPanel, it already uses current data.
 if(d.children.length>1)return;
 const tmp=document.createElement('template');tmp.innerHTML=relationReportMarkup(kind,records,Date.now(),where,true);
 const fresh=tmp.content.firstElementChild;if(!fresh)return;
 d.firstElementChild.textContent=fresh.firstElementChild.textContent;
 d.append(...Array.from(fresh.children).slice(1));
},true);
function relationStudyPanel(where){const anchor=$(where==='review'?'review-overview':'sense-diagnosis-panel');if(!anchor)return;const id='relation-study-'+where;let host=$(id);if(!host){anchor.insertAdjacentHTML('afterend',`<section id="${id}" class="reading-panel rounded-xl border border-rule bg-panel min-w-0 mb-4" data-surface="panel" aria-label="关系练习复习"></section>`);host=$(id);}if(relationTransferSession?.where===where){host.innerHTML=relationTransferQuestionMarkup(relationTransferSession);beginMigrationEffort(relationTransferSession);return;}if(relationBatch?.where===where){host.innerHTML=relationBatchMarkup(relationBatch);return;}const records=relationStudySnapshot(),now=Date.now(),retentionOpen=!!host.querySelector('[data-relation-retention]')?.open,transferOpen=!!host.querySelector('[data-relation-transfer]')?.open,retestOpen=!!host.querySelector('[data-relation-retest]')?.open,diagOpen=!!host.querySelector('[data-relation-diag]')?.open,trendOpen=!!host.querySelector('[data-learning-trend]')?.open;host.innerHTML=`<div class="reading-meta"><h3>关系练习 · 独立复习</h3></div><p class="text-sub text-sm">可以将到期题纳入每日学习建议；手动训练仍可单独启动。两端入口共用题目记录；首次或到期作答安排下次复习，提前重练不改计划。记录是辅助练习证据，并非盲测掌握成绩。</p><div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 min-w-0">${relationStudyError?'<p role="alert">关系学习记录读取失败；暂不提供复习队列。</p>':['drill','expression'].map(mode=>{const q=relationStudyQueue(mode,records,now),match=q.all.filter(x=>records[x.id]?.last==='correct').length,weak=q.all.filter(x=>records[x.id]&&records[x.id].last!=='correct').length;return `<article class="reading-word-detail min-w-0 bg-wash grid gap-2" data-surface="inset" data-relation-study-mode="${mode}"><div class="reading-detail-head"><strong>${mode==='drill'?'语境辨析':'主动表达'}</strong><span class="text-sub text-sm">${q.all.length} 题</span></div><div class="row-bars"><div class="bar-row">未练<b>${q.fresh.length}</b></div><div class="bar-row">已到期<b>${q.due.length}</b></div><div class="bar-row">未到期<b>${q.scheduled}</b></div><div class="bar-row">最近匹配<b>${match}</b></div><div class="bar-row">最近未匹配或查看答案<b>${weak}</b></div></div><div class="flex flex-wrap items-center gap-2">${q.due.length?`<button type="button" class="lex-return-action" data-relation-study-open="${escapeHTML(q.due[0].id)}" data-relation-study-origin="${where}">复习下一道到期题 ↗</button>`:''}${q.fresh.length?`<button type="button" class="lex-return-action" data-relation-study-open="${escapeHTML(q.fresh[0].id)}" data-relation-study-origin="${where}">练习一道新题 ↗</button>`:''}</div></article>`}).join('')}</div>`;if(!relationStudyError){host.querySelector(':scope > .grid')?.insertAdjacentHTML('beforebegin',relationBatchLaunchMarkup());relationBatchAvailability(host);host.insertAdjacentHTML("beforeend",relationReportMarkup('retention',records,now,where,retentionOpen));host.querySelector("[data-relation-retention]").open=retentionOpen;host.insertAdjacentHTML("beforeend",relationReportMarkup('transfer',records,now,where,transferOpen));host.querySelector("[data-relation-transfer]").open=transferOpen;host.insertAdjacentHTML('beforeend',relationReportMarkup('retest',records,now,where,retestOpen));host.querySelector('[data-relation-retest]').open=retestOpen;host.insertAdjacentHTML('beforeend',relationReportMarkup('diag',records,now,where,diagOpen));host.querySelector('[data-relation-diag]').open=diagOpen;host.insertAdjacentHTML('beforeend',learningTrendMarkup());const trend=host.querySelector('[data-learning-trend]');trend.open=trendOpen;if(trendOpen)renderLearningTrend(trend);}}
let relationStudyOrigin='';
function openRelationStudy(id,origin){const meta=relationStudyCatalog().get(id);if(!meta||!['review','insights'].includes(origin))return false;const s=senseById.get(meta.target);if(!s)return false;const mode=meta.mode,qs=mode==='drill'?relationDrills(s.id):relationExpressions(s.id),index=qs.findIndex(q=>(mode==='drill'?q[0]:q.id)===id);if(index<0)return false;const session=mode==='drill'?senseRelationDrillSession:relationExpressionSession;session.set(s.id,mode==='drill'?{index,answer:null}:{index,value:'',result:null});senseWord=s.word;$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;senseListLimit=24;relationStudyOrigin=origin;navigate('senses');const card=$('sense-cards').querySelector(`[data-sense-card="${CSS.escape(s.id)}"]`),panel=card?.querySelector(`[data-relation-${mode}]`);if(!panel)return false;panel.open=true;panel.querySelector('summary')?.focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'instant'});const header=document.querySelector('header.top');if(header&&['fixed','sticky'].includes(getComputedStyle(header).position)){const offset=panel.getBoundingClientRect().top-header.getBoundingClientRect().bottom-12;if(offset<0)window.scrollBy({top:offset,behavior:'instant'});}return true;}
function relationStudyReturnMarkup(){return relationStudyOrigin?'<button type="button" class="lex-return-action" data-relation-study-return>返回关系复习队列</button>':'';}
document.addEventListener('click',e=>{const open=e.target.closest('[data-relation-study-open]'),back=e.target.closest('[data-relation-study-return]');if(open){openRelationStudy(open.dataset.relationStudyOpen,open.dataset.relationStudyOrigin)}else if(back&&relationStudyOrigin){const origin=relationStudyOrigin;relationStudyOrigin='';navigate(origin);$(origin==='review'?'relation-study-review':'relation-study-insights')?.scrollIntoView({block:'center',behavior:'instant'});}});

function relationExpressionState(id){return relationExpressionSession.get(id)||{index:0,value:'',result:null};}
function relationExpressionBody(id){const qs=relationExpressions(id),st=relationExpressionState(id),q=qs[st.index];if(!q)return '';const done=!!st.result;const label=st.result?.kind==='revealed'?'已查看参考表达':st.result?.matched?'已匹配参考表达':'本次未匹配';return `<div class="grid gap-3 min-w-0" data-relation-expression-question="${escapeHTML(q.id)}"><div class="reading-detail-head"><span class="minor-title">主动改写</span><span class="text-sub text-sm">${st.index+1} / ${qs.length}</span></div><p class="text-sub text-sm" data-relation-study-info>${escapeHTML(st.study?relationStudyFeedback(st.study):relationStudyInfo(q.id))}</p><p lang="en">${escapeHTML(q.cue)}</p><p lang="en" class="reading-collocation">${escapeHTML(q.stem)}</p><p class="text-sub text-sm">${escapeHTML(q.zh)} · 使用 ${escapeHTML(senseById.get(q.target).word)}，可输入空缺词组或完整改写句。</p><form class="grid gap-2 min-w-0" data-relation-expression-form><label class="text-sub text-sm">英文表达<input class="reading-answer" type="text" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="300" data-relation-expression-input value="${escapeHTML(st.value)}" ${done?'disabled':''}></label><div class="flex flex-wrap items-center gap-2"><button type="submit" class="lex-return-action" data-relation-expression-action="check" ${done?'hidden':''} ${done||!expressionHasInput(st.value)?'disabled':''}>检查表达</button><button type="button" class="lex-return-action" data-relation-expression-action="reveal" ${done?'hidden disabled':''}>查看参考表达</button></div></form><div role="status" aria-live="polite" class="grid gap-1" data-relation-expression-feedback>${done?`<strong>${label}</strong>${st.result.kind==='revealed'?'':`<p class="text-sub text-sm">你的表达：<span lang="en">${escapeHTML(st.value.trim())}</span></p><p class="text-sub text-sm">${escapeHTML(expressionAssessmentNote(st.result))}</p>`}<p lang="en">${escapeHTML(q.stem.replace('___',()=>q.answers[0]))}</p><p class="text-sub text-sm">已收录表达：${escapeHTML(q.answers.join(' / '))}</p><p class="text-sm">${escapeHTML(q.note)}</p>`:''}</div><div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action" data-relation-expression-action="prev" ${st.index===0?'disabled':''}>上一题</button><button type="button" class="lex-return-action" data-relation-expression-action="retry" ${done?'':'disabled'}>重练本题</button><button type="button" class="lex-return-action" data-relation-expression-action="next" ${st.index===qs.length-1?'disabled':''}>下一题</button></div></div>`;}
function relationExpressionCard(s){const qs=relationExpressions(s.id);return qs.length?`<details class="lex-original-meaning" data-relation-expression="${escapeHTML(s.id)}"><summary>义项关系主动表达 · ${qs.length} 题</summary><div class="grid gap-2 min-w-0"><p class="text-sub text-sm">指定目标词的改写练习；其他自然表达可能成立。首次或到期作答更新独立关系复习记录，不影响正式义项或阅读成绩。</p><div data-relation-expression-body>${relationExpressionBody(s.id)}</div>${relationStudyReturnMarkup()}</div></details>`:'';}
function relationExpressionHost(el){if(!el?.isConnected)return null;const host=el.closest('[data-relation-expression]');if(!host)return null;const id=host.dataset.relationExpression,qs=relationExpressions(id),st=relationExpressionState(id),body=host.querySelector('[data-relation-expression-body]'),q=qs[st.index];if(!q||!body||body.querySelector('[data-relation-expression-question]')?.dataset.relationExpressionQuestion!==q.id||!body.contains(el))return null;return {id,qs,st,body,q};}
function handleRelationExpression(el,action){const h=relationExpressionHost(el);if(!h||el.disabled)return false;const {id,qs,st,body,q}=h;let next={...st};if(action==='check'&&!st.result){const value=body.querySelector('[data-relation-expression-input]').value.slice(0,300);if(!expressionHasInput(value))return false;next.value=value;next.result=expressionAssess(q,value);next.study=relationStudyRecord(q.id,next.result.matched?'correct':'wrong');}else if(action==='reveal'&&!st.result){next.value=body.querySelector('[data-relation-expression-input]').value.slice(0,300);next.result={matched:false,kind:'revealed'};next.study=relationStudyRecord(q.id,'revealed');}else if(action==='retry'&&st.result)next={index:st.index,value:'',result:null};else if(action==='next'&&st.index+1<qs.length)next={index:st.index+1,value:'',result:null};else if(action==='prev'&&st.index>0)next={index:st.index-1,value:'',result:null};else return false;relationExpressionSession.set(id,next);body.innerHTML=relationExpressionBody(id);body.querySelector(next.result?'[data-relation-expression-action="retry"]':'[data-relation-expression-input]')?.focus({preventScroll:true});return true;}
document.addEventListener('input',e=>{if(!e.target.matches('[data-relation-expression-input]'))return;const h=relationExpressionHost(e.target);if(!h||h.st.result)return;const value=e.target.value.slice(0,300);relationExpressionSession.set(h.id,{...h.st,value});h.body.querySelector('[data-relation-expression-action="check"]').disabled=e.isComposing||relationInputComposing.has(e.target)||!expressionHasInput(value);});
document.addEventListener('submit',e=>{if(!e.target.matches('[data-relation-expression-form]'))return;e.preventDefault();if(!relationInputIsComposing(e.target))handleRelationExpression(e.target,'check');});
document.addEventListener('click',e=>{const el=e.target.closest('[data-relation-expression-action]');if(!el||el.dataset.relationExpressionAction==='check')return;handleRelationExpression(el,el.dataset.relationExpressionAction);});

function senseBrowse(precomputedMatches){$('sense-search').dataset.renderedQuery=normalizeQuery($('sense-search').value);senseContrastReset();senseExtra=false;historyInterrupt();senseSummary();senseModeUI();$('sense-quiz').classList.add('hidden');$('sense-browser').classList.remove('hidden');const records=activeSenseRecords(),matched=precomputedMatches||senseMatches(),q=normalizeQuery($('sense-search').value),filtered=!!q||senseFilterDue||senseFilterLong;if(matched.length&&!matched.some(([w])=>w===senseWord))senseWord=matched.slice().sort(([a],[b])=>senseMatchRank(a,q)-senseMatchRank(b,q)||a.localeCompare(b))[0][0];$('sense-word-heading').textContent=senseWord||'选择一个多义词';$('sense-detail-jump').textContent=senseWord?`查看 ${senseWord} 的义项 ↓`:'查看当前词义项 ↓';$('sense-detail-jump').disabled=!senseWord;senseRenderWordList(matched);const hasMatches=matched.length>0;$('sense-detail-panel').classList.toggle('hidden',!hasMatches);$('sense-detail-panel').hidden=!hasMatches;$('sense-detail-jump').parentElement.classList.toggle('hidden',!hasMatches);$('sense-detail-jump').disabled=!hasMatches||!senseWord;const matchedIds=new Set((matched.find(([w])=>w===senseWord)?.[1]||[]).map(s=>s.id));const units=(sensesByWord.get(senseWord)||[]).slice().sort((a,b)=>Number(matchedIds.has(b.id))-Number(matchedIds.has(a.id)));const readingLinks=new Map(readingContextSenseSnapshot(senseWord).filter(g=>g.senseUnit).map(g=>[g.senseUnit,g]));$('sense-cards').innerHTML=units.map(s=>{const f=senseExpressions[s.id],r=records[s.id];return `<article class="reading-word-detail min-w-0 bg-wash" data-surface="inset" tabindex="-1" data-sense-card="${escapeHTML(s.id)}"><div class="reading-detail-head"><strong>${escapeHTML(s.zh)}</strong><span class="text-sub text-sm">${escapeHTML(s.pos)} · ${senseState(s)}${filtered?matchedIds.has(s.id)?' · 符合筛选':' · 其他义项':''}</span></div><p lang="en">${escapeHTML(s.en)}</p><p class="reading-collocation" lang="en">${escapeHTML(s.collocation)}</p><div class="reading-example"><p lang="en">${escapeHTML(s.example)}</p><p>${escapeHTML(s.translation)}</p></div>${f?`<div class="grid gap-1"><div class="minor-title">表达框架 · Usage pattern</div><p class="reading-collocation">${escapeHTML(f.frame)}</p><p class="text-sub text-sm">${escapeHTML(f.note)}</p></div>`:''}<p class="text-sub text-sm">${r?`独立答对 ${r.correct} / ${r.attempts} 次 · 下次：${new Date(r.next).toLocaleString()}`:'尚无此方向的具体义项记录'}</p>${r?.lastRecallGap?`<p class="text-sub text-sm">最近连续正确作答的间隔：${senseGapLabel(r.lastRecallGap)}（并非无接触保持时长）</p>`:''}${senseContextEvidenceMarkup(s)}${senseReadingLinkMarkup(s,readingLinks.get(s.id))}${relationDrillCard(s)}${relationExpressionCard(s)}${senseRelationCard(s)}<div class="reading-actions"><button type="button" class="lex-return-action" data-sense-unit="${escapeHTML(s.id)}">${r&&!senseDue(s)?'额外练习（不改计划）':'练习此义项'}</button>${senseReadingLinkAction(s,readingLinks.get(s.id))}</div></article>`}).join('');$('sense-linked-path').innerHTML=wordPathPanel(senseWord,'sense');senseUpdateStart('sense-word-start',units.filter(s=>matchedIds.has(s.id)),senseFilterDue||senseFilterLong);senseUpdateStart('sense-start',senseUnits);senseUpdateStart('sense-due',senseUnits,true);$('sense-dictionary').disabled=!units.length}
function renderSensePage(){senseWord=sensesByWord.has(senseWord)?senseWord:senseUnits[0]?.word||'';senseDeck=[];senseOriginId='';senseBrowse()}
function senseEligible(pool,records=activeSenseRecords(),now=Date.now(),dueOnly=false){return pool.filter(s=>senseDue(s,now,records)||(!dueOnly&&!records[s.id])).length}
function senseRoundSize(pool,records=activeSenseRecords(),now=Date.now(),dueOnly=false){const limit=cappedRound(15),due=pool.filter(s=>senseDue(s,now,records)).length,fresh=dueOnly?0:pool.filter(s=>!records[s.id]).length;return Math.min(limit,due+Math.min(5,fresh))}
function senseUpdateStart(id,pool,dueOnly=false){const records=activeSenseRecords(),now=Date.now(),n=senseEligible(pool,records,now,dueOnly),round=senseRoundSize(pool,records,now,dueOnly),b=$(id);if(!b.dataset.baseLabel)b.dataset.baseLabel=b.textContent.trim();b.disabled=!round;b.textContent=(id==='sense-word-start'&&(normalizeQuery($('sense-search').value)||senseFilterDue||senseFilterLong)?'练习此词的匹配义项':b.dataset.baseLabel)+(round?` · ${round} 题`:'');b.title=round?`${n} 个可安排的义项；本轮 ${round} 题（最多 5 个新义项）`:'没有可安排的到期或新义项；可单独额外练习。';return n}
function senseStart(scope){const records=activeSenseRecords(),now=Date.now(),pool=scope==='word'?(senseMatches().find(([word])=>word===senseWord)?.[1]||[]):scope==='filtered'?senseMatches().flatMap(([,units])=>units):senseUnits;const due=orderedDue(scope==='new'?[]:pool.filter(s=>senseDue(s,now)),'sense-'+senseMode,s=>records[s.id],s=>s.id,now);const fresh=pool.filter(s=>!records[s.id]);const limit=cappedRound(15),scheduledDue=due.slice(0,limit);const deck=[...scheduledDue,...(scope==='due'||(['word','filtered'].includes(scope)&&(senseFilterDue||senseFilterLong))?[]:fresh.slice(0,Math.max(0,Math.min(5,limit-scheduledDue.length))))].slice(0,limit);if(!deck.length){senseBrowse();return}senseExtra=false;senseOriginId="";historyReset();senseDeck=deck;senseBegin()}
function senseStartUnit(id){const s=senseById.get(id);if(!s||s.word!==senseWord)return;historyReset();senseOriginId=id;const r=activeSenseRecords()[id];senseExtra=!!r&&!senseDue(s);senseDeck=[s];senseBegin()}
function senseBegin(){sensePresented=null;sensePosition=0;senseAnswered=false;senseSelected='';senseSessionCorrect=0;senseSessionRevealed=0;$('sense-feedback').textContent='';delete $('sense-feedback').dataset.feedbackState;$('sense-browser').classList.add('hidden');$('sense-quiz').classList.remove('hidden');senseModeUI(true);senseRenderQuestion(true)}
function senseQuizProgress(){const total=senseDeck.length,done=Math.min(total,sensePosition+(senseAnswered?1:0)),bar=$('sense-quiz-progress');bar.max=Math.max(1,total);bar.value=done;bar.hidden=!total;studyText('sense-quiz-progress-label',total?`已完成 ${done} / ${total} · 独立${senseMode==='expression'?'匹配':'答对'} ${senseSessionCorrect} · 查看答案 ${senseSessionRevealed}`:'');}
function senseQuizActions(state){senseQuizProgress();for(const id of ['sense-check','sense-reveal','sense-next'])$(id).classList.toggle('hidden',state==='done'||(id==='sense-next'?state==='question':state==='answered'));$('sense-next').textContent=sensePosition+1>=senseDeck.length?'查看结果':'下一题';$('sense-exit').textContent=state==='done'?'返回义项列表':'结束练习';}
function senseRenderQuestion(focus=false){if(!senseExtra&&!senseAnswered&&senseDeck[sensePosition])historyBegin("sense-"+senseMode,senseDeck[sensePosition].id);const s=senseDeck[sensePosition],host=$('sense-question');$('sense-quiz-count').textContent=s?`${sensePosition+1} / ${senseDeck.length}`:`${senseDeck.length} 个义项 · ${senseSessionCorrect} 个独立答对`;if(!s){sensePresented=null;senseQuizActions('done');host.innerHTML=`<h3 tabindex="-1" class="sense-completion-title">${senseDeck.length?'本轮完成':'暂无到期义项或新义项'}</h3><p class="text-sub text-sm">${senseDeck.length?`${senseMode==='expression'?'独立匹配':'独立答对'} ${senseSessionCorrect} / ${senseDeck.length}，${senseMode==='expression'?'未匹配':'未答对'} ${senseDeck.length-senseSessionCorrect-senseSessionRevealed}，查看答案 ${senseSessionRevealed}。${senseExtra?'额外练习不改变已有记录。':'未到期义项不会被提前抽取。'}`:'可以浏览释义，或稍后再复习。'}</p>`;$('sense-check').disabled=true;$('sense-reveal').disabled=true;$('sense-next').disabled=true;if(focus)revealReadingNode(host.querySelector('h3'),true);return}const r=activeSenseRecords()[s.id],contextIndex=senseContextIndex(s,senseMode,r,senseExtra);sensePresented={id:s.id,mode:senseMode,index:contextIndex};senseQuizActions('question');if(senseExtra){const key=senseContextKeys(s,senseMode)[contextIndex];$('sense-extra-note').textContent=r?.contextEvidence?.[key]?.attempts>0?'额外练习：复用有作答证据的语境，不计入间隔复习记录。':'额外练习：旧记录未保存语境明细，可能展示未见过的题干；不计入间隔复习记录。';}if(senseMode==='expression'){const q=senseExpressions[s.id].prompts[contextIndex];host.innerHTML=`<div class="grid gap-3"><label class="reading-prompt" for="sense-expression-input"><span lang="en">${escapeHTML(q.stem)}</span><small>${escapeHTML(q.cue)} · 输入空缺词组或完整句子</small></label><div class="reading-answer-row"><input id="sense-expression-input" aria-describedby="sense-feedback" class="reading-answer" type="text" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" placeholder="输入英文表达"></div><p class="text-sub text-sm">检查针对本课表达；不匹配不代表其他英语表达一定错误。</p></div>`;$('sense-feedback').textContent='';delete $('sense-feedback').dataset.feedbackState;$('sense-check').disabled=true;$('sense-reveal').disabled=false;$('sense-next').disabled=true;if(focus)revealReadingNode($('sense-expression-input'),true);return}const ctx=s.contexts[contextIndex],group=senseRecognitionOptions(s),offset=(s.id.split('').reduce((a,c)=>a+c.charCodeAt(0),0)+(r?.attempts||0))%group.length,options=group.slice(offset).concat(group.slice(0,offset));host.innerHTML=`<fieldset class="reading-semantic-fieldset min-w-0"><legend tabindex="-1" class="reading-semantic-legend" lang="en">${escapeHTML(ctx)}</legend><p class="text-sub text-sm">此处 <strong lang="en">${escapeHTML(s.word)}</strong> ${sensesByWord.get(s.word).length===1?'最接近哪个意思？':'表达哪个义项？'}</p>${sensesByWord.get(s.word).length===1&&group.length>1?'<p class="text-sub text-sm">辨析选项用于区分词义，不代表该词的其他义项。</p>':''}<div class="reading-semantic-options">${options.map(o=>`<label class="reading-semantic-option"><input type="radio" name="sense-answer" value="${escapeHTML(o.id)}"><span>${escapeHTML(o.zh)}</span></label>`).join('')}</div></fieldset>`;$('sense-feedback').textContent='';delete $('sense-feedback').dataset.feedbackState;$('sense-check').disabled=true;$('sense-reveal').disabled=false;$('sense-next').disabled=true;if(focus)revealReadingNode(host.querySelector('legend'),true)}
// Q13: only deterministic surface equivalences are scored as matches.
function normalizeExpression(v){return String(v).normalize('NFKC').replace(/[’‘]/g,"'").replace(/[\u2010\u2011]/g,'-').replace(/\s+/g,' ').trim().toLowerCase().replace(/[.!?]+$/,'').trim()}
function expressionSingleEdit(a,b){if(a===b||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,edits=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edits>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++;}return edits+(a.length-i)+(b.length-j)===1;}
function expressionNearWords(a,b){const x=a.split(' '),y=b.split(' ');if(x.length!==y.length)return false;const diffs=x.map((w,i)=>[w,y[i]]).filter(([a,b])=>a!==b);if(diffs.length!==1||!diffs[0].every(w=>/^[a-z]{5,}$/.test(w)))return false;const [u,v]=diffs[0];if(expressionSingleEdit(u,v))return true;if(u.length!==v.length)return false;let i=0;while(i<u.length&&u[i]===v[i])i++;return i+1<u.length&&u[i]===v[i+1]&&u[i+1]===v[i]&&u.slice(i+2)===v.slice(i+2);}
function expressionHasInput(value){return /[a-z]/.test(normalizeExpression(value));}
function expressionAssess(q,value){const input=normalizeExpression(value),answers=Array.isArray(q?.answers)?q.answers:[];if(!/[a-z]/.test(input))return {matched:false,kind:'empty'};const refs=[];for(const a of answers){const phrase=normalizeExpression(a);if(input===phrase)return {matched:true,kind:'phrase'};refs.push(phrase);if(typeof q.stem==='string'&&q.stem.split('___').length===2){const sentence=normalizeExpression(q.stem.replace('___',()=>a));if(input===sentence)return {matched:true,kind:'sentence'};refs.push(sentence);}}if(input.length<=300&&input.split(' ').length<=40&&refs.some(ref=>expressionNearWords(ref,input)))return {matched:false,kind:'near'};return {matched:false,kind:'unmatched'};}
function expressionAssessmentNote(result){return result.kind==='sentence'?'已匹配完整参考句（也可只填写空缺部分）。':result.kind==='near'?'与参考表达有一处字母差异或相邻字母颠倒；请核对拼写或词形。本次未自动判为正确。':result.kind==='unmatched'?'未匹配已收录的参考表达；其他自然表达可能正确，系统无法自动确认语义或语法。':result.kind==='empty'?'请先输入英文表达。':'';}
function enrollReadingExpression(p,id,action,now=Date.now()){if((action==='check'||action==='reveal')&&!delayedValue(p,'dd:',id))p['dd:'+id]=now+DELAYED_DAY;}
function senseAnswer(reveal=false){const s=senseDeck[sensePosition];if(!s||senseAnswered||sensePresented?.id!==s.id||sensePresented.mode!==senseMode||(!reveal&&!senseSelected))return;if(!reveal&&senseMode==='expression'&&!expressionHasInput(senseSelected)){$('sense-feedback').textContent='请先输入英文短语或完整句子。';$('sense-expression-input')?.focus();return}const records=activeSenseRecords(),old=records[s.id]||{},contextIndex=sensePresented.index,q=senseMode==='expression'?senseExpressions[s.id].prompts[contextIndex]:null,assessment=q&&!reveal?expressionAssess(q,senseSelected):null,correct=!reveal&&(q?assessment.matched:senseSelected===s.id),now=Date.now(),schedule=senseSchedule(s,senseMode,old,contextIndex,reveal?'revealed':correct?'correct':'wrong',now),{stage,interval}=schedule;const wrongChoice=!q&&!reveal&&!correct?senseRecognitionOptions(s).find(o=>o.id===senseSelected):null;const next={attempts:(old.attempts||0)+1,correct:(old.correct||0)+(correct?1:0),revealed:(old.revealed||0)+(reveal?1:0),stage,next:now+interval,last:now,lastResult:reveal?'revealed':correct?'correct':'wrong',...(correct&&old.lastResult==='correct'&&old.last>0&&now>old.last?{lastRecallGap:now-old.last}:{})};if(!senseExtra){next.contextEvidence=schedule.contextEvidence;const updated={...records,[s.id]:next};try{localStorage.setItem(q?EXPRESSION_KEY:SENSE_KEY,JSON.stringify(updated))}catch(e){const feedback=$('sense-feedback');feedback.dataset.feedbackState='wrong';feedback.textContent='本次作答未能保存。答案仍保留，请检查浏览器存储后重试检查或查看答案。本轮成绩尚未更新。';toast('义项记录未能保存');return}if(q)expressionProgress=updated;else senseProgress=updated;historyRecord("sense-"+senseMode,s.id,reveal?"revealed":q?(correct?"matched":"unmatched"):(correct?"correct":"wrong"));}else historyReset();senseAnswered=true;if(correct)senseSessionCorrect++;if(reveal)senseSessionRevealed++;$('sense-question').querySelectorAll('input').forEach(x=>{x.disabled=true;if(!q&&x.value===s.id)x.closest('label').dataset.answer='true'});$('sense-feedback').dataset.feedbackState=reveal?'revealed':correct?'correct':'wrong';$('sense-feedback').innerHTML=`<strong>${correct?(q?'独立匹配':'独立答对'):reveal?'参考答案':q?'未匹配本课目标表达':'本次未答对'} · ${escapeHTML(s.zh)}</strong>${q?`${!reveal?`<p class="text-sub text-sm">${escapeHTML(expressionAssessmentNote(assessment))}</p><p class="text-sub text-sm">你的表达：<span lang="en">${escapeHTML(senseSelected.trim())}</span></p>`:""}<p lang="en">${escapeHTML(q.stem.replace("___",q.answers[0]))}</p><p class="text-sub text-sm">可接受表达：${escapeHTML(q.answers.join(" / "))}</p><p>${escapeHTML(senseExpressions[s.id].note)}</p>`:""}${wrongChoice?`<p class="text-sub text-sm">你的选择：${escapeHTML(wrongChoice.zh)}${wrongChoice.note?' · '+escapeHTML(wrongChoice.note):''}</p>`:""}<p lang="en">${escapeHTML(s.en)}</p><p lang="en">${escapeHTML(s.collocation)}</p><div class="reading-example"><p lang="en">${escapeHTML(s.example)}</p><p>${escapeHTML(s.translation)}</p></div><p class="text-sub text-sm">${senseExtra?'额外练习：不改变计划、学习记录或间隔证据。':`下次复习：${senseGapLabel(interval)}后。${senseScheduleNote(schedule.reason)} 仅更新此义项的当前练习方向。${next.lastRecallGap?` 最近连续正确作答间隔：${senseGapLabel(next.lastRecallGap)}。`:''}`}</p>`;$('sense-check').disabled=true;$('sense-reveal').disabled=true;$('sense-next').disabled=false;senseQuizActions('answered');senseSummary();revealReadingNode($('sense-feedback'),true)}
function senseSearchKey(e,search,composing,update){if(e.isComposing||composing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey)return false;if(e.key==='Escape'){if(!search.value)return false;e.preventDefault();search.value='';update();return true;}if(!['Enter','ArrowDown'].includes(e.key)||e.repeat&&e.key==='Enter')return false;const buttons=$('sense-word-list').querySelectorAll('[data-sense-word]');if(!buttons.length)return false;e.preventDefault();const selected=[...buttons].find(b=>b.dataset.senseWord===senseWord)||buttons[0];if(e.key==='ArrowDown')revealReadingNode(selected,true);else selected.click();return true;}
function installSenses(){installSenseContrast();senseSummary();const senseSearch=$('sense-search');let senseComposing=false;
 const updateSenseSearch=()=>{if(senseComposing||senseSearch.dataset.renderedQuery===normalizeQuery(senseSearch.value))return;refreshSenseFilters(true)};
 senseSearch.addEventListener('compositionstart',()=>{senseComposing=true});senseSearch.addEventListener('compositionend',()=>{senseComposing=false;updateSenseSearch()});senseSearch.addEventListener('input',e=>{if(!e.isComposing)updateSenseSearch()});
 senseSearch.addEventListener('keydown',e=>senseSearchKey(e,senseSearch,senseComposing,updateSenseSearch));
 $('sense-word-list').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();senseSearch.focus({preventScroll:true});senseSearch.scrollIntoView({block:'center'});return;}const buttons=[...$('sense-word-list').querySelectorAll('[data-sense-word]')],i=buttons.indexOf(e.target);if(i<0||!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1)));revealReadingNode(buttons[next],true);});
 $('sense-word-heading').addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();senseSearch.focus({preventScroll:true});senseSearch.scrollIntoView({block:'center'});}});$('sense-keyword-reset').addEventListener('click',()=>{$('sense-search').value='';refreshSenseFilters(true);$('sense-search').focus()});$('sense-filter-reset').addEventListener('click',()=>{$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;refreshSenseFilters();$('sense-search').focus()});$('sense-due-reset').addEventListener('click',()=>{senseFilterDue=false;senseFilterLong=false;refreshSenseFilters(true);senseSearch.focus()});$('sense-list-more').addEventListener('click',()=>{const oldWords=new Set([...$('sense-word-list').querySelectorAll('[data-sense-word]')].map(b=>b.dataset.senseWord));senseListLimit+=24;senseRenderWordList();const firstNew=[...$('sense-word-list').querySelectorAll('[data-sense-word]')].find(b=>!oldWords.has(b.dataset.senseWord));if(firstNew)revealReadingNode(firstNew,true);});$('sense-filter-due').addEventListener('click',()=>{senseFilterDue=!senseFilterDue;senseFilterLong=false;refreshSenseFilters()});$('sense-filter-long').addEventListener('click',()=>{senseFilterLong=!senseFilterLong;senseFilterDue=false;refreshSenseFilters()});$('sense-cards').addEventListener('click',e=>{const b=e.target.closest('[data-sense-unit]');if(b)senseStartUnit(b.dataset.senseUnit);else{const link=e.target.closest('[data-sense-reading-unit]');if(link)openSenseReading(link.dataset.senseReadingUnit)}});$('sense-filter-start').addEventListener('click',()=>senseStart('filtered'));for(const m of ['recognition','expression'])$('sense-mode-'+m).addEventListener('click',()=>{senseMode=m;refreshSenseFilters()});let senseAnswerComposing=false;const syncSenseInput=e=>{if(e.target.id!=='sense-expression-input'||senseAnswered)return;senseSelected=e.target.value;$('sense-check').disabled=senseAnswerComposing||!expressionHasInput(senseSelected)};$('sense-question').addEventListener('compositionstart',e=>{if(e.target.id==='sense-expression-input'){senseAnswerComposing=true;$('sense-check').disabled=true}});$('sense-question').addEventListener('compositionend',e=>{senseAnswerComposing=false;syncSenseInput(e)});$('sense-question').addEventListener('focusout',e=>{if(e.target.id==='sense-expression-input'&&senseAnswerComposing){senseAnswerComposing=false;syncSenseInput(e)}});$('sense-question').addEventListener('input',e=>{if(!e.isComposing)syncSenseInput(e)});$('sense-question').addEventListener('keydown',e=>{if(e.target.id==='sense-expression-input'&&e.key==='Enter'&&!senseAnswerComposing&&!e.isComposing&&e.keyCode!==229&&!$('sense-check').disabled){e.preventDefault();senseAnswer(false)}});document.addEventListener('click',e=>{const b=e.target.closest('[data-sense-open]');if(!b)return;senseWord=b.dataset.senseOpen||senseWord;if(['recognition','expression'].includes(b.dataset.senseModeTarget))senseMode=b.dataset.senseModeTarget;$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;const unit=senseById.get(b.dataset.senseUnitTarget);navigate('senses');if(unit&&unit.word===senseWord)senseStartUnit(unit.id)});const jumpToSenseDetail=()=>revealReadingNode($('sense-word-heading'),true);$('sense-detail-jump').addEventListener('click',jumpToSenseDetail);$('sense-word-list').addEventListener('click',e=>{const b=e.target.closest('[data-sense-word]');if(!b)return;senseWord=b.dataset.senseWord;senseBrowse();jumpToSenseDetail()});for(const [id,scope] of [['sense-start','all'],['sense-due','due'],['sense-word-start','word']])$(id).addEventListener('click',()=>senseStart(scope));$('sense-dictionary').addEventListener('click',()=>{if(senseWord)openLinkedWord(senseWord)});$('sense-question').addEventListener('change',e=>{if(e.target.name!=='sense-answer'||senseAnswered)return;senseSelected=e.target.value;$('sense-check').disabled=false});$('sense-check').addEventListener('click',()=>senseAnswer(false));$('sense-reveal').addEventListener('click',()=>senseAnswer(true));$('sense-next').addEventListener('click',()=>{if(!senseAnswered)return;sensePosition++;senseSelected='';senseAnswered=false;$('sense-feedback').textContent='';delete $('sense-feedback').dataset.feedbackState;senseRenderQuestion(true)});$('sense-exit').addEventListener('click',()=>{const origin=senseOriginId;senseOriginId='';senseDeck=[];senseBrowse();if($('sense-detail-panel').hidden){senseSearch.focus({preventScroll:true});senseSearch.scrollIntoView({block:'center'});return;}const b=origin?$('sense-cards').querySelector(`[data-sense-unit="${CSS.escape(origin)}"]`):null;if(b){b.closest('article').scrollIntoView({block:'start',behavior:'instant'});b.focus({preventScroll:true})}else{$('sense-word-heading').scrollIntoView({block:'start',behavior:'instant'});$('sense-word-heading').focus({preventScroll:true})}})}

// Progressive reading: authored lessons use the same versioned editorial source and existing review scheduler.
const READING_KEY='lexicon-reading-progress-v1';
const readingLessons=EDITORIAL.reading_lessons;
if(!Array.isArray(readingLessons)||!readingLessons.length||readingLessons.some(l=>!l.targets.every(w=>lookup.has(w))))throw Error('渐进阅读课程数据不完整');
const readingKeys=new Set(readingLessons.map(l=>l.id));
let readingProgress=Object.create(null),readingIndex=0,readingWord='',readingTranslation=false,readingReview=false,readingAnchor=null;
try{const old=JSON.parse(localStorage.getItem(READING_KEY)||'{}');for(const id of readingKeys){if(old?.[id]&&typeof old[id]==='object'&&!Array.isArray(old[id]))readingProgress[id]=old[id]}const selected=localStorage.getItem('lexicon-reading-lesson-v1');const index=readingLessons.findIndex(l=>l.id===selected);if(index>=0)readingIndex=index}catch(e){}
function readingRecord(l){return readingProgress[l.id]||{}}
function readingWords(l){return l.review_only?l.recap:l.targets}
function readingTotal(l){return l.review_only?l.recap.length:l.exercises.length}
function readingScore(l){const p=readingRecord(l);if(l.review_only)return l.recap.filter(w=>[1,2].includes(Number(p['re:'+w]))).length;return l.exercises.reduce((n,q,i)=>n+(p['q'+i]===1?1:0),0)}
function readingFinished(l){const p=readingRecord(l);if(l.review_only)return l.recap.length>0&&l.recap.every(w=>[1,2,3].includes(Number(p['re:'+w])));return l.exercises.every((q,i)=>[1,2].includes(p['q'+i]))}
function readingEverFinished(l){return readingFinished(l)||Number(readingRecord(l).completedAt)>0}
function readingSave(){try{localStorage.setItem(READING_KEY,JSON.stringify(readingProgress));}catch(e){toast('阅读记录未能保存，请导出学习记录备份');return false}if(readingFocus?.targeted){try{checkpointTargetedRound();}catch(e){const status=$('reading-focus-save-status');if(status)status.textContent='作答已保存，但轮次暂存失败 · 请勿依赖刷新恢复';}}return true;}
function readingAttemptSnapshot(){const f=readingFocus;return f?.origin?{outcomes:f.outcomes.slice(),cueResults:f.cueResults?.slice()}:null;}
function readingAttemptSaved(l,previousRecord,form,input,snapshot=null){if(readingSave()){if(readingFocus){readingFocus.saveFailed=false;readingFocusAttemptStatus();}return true;}if(previousRecord===undefined)delete readingProgress[l.id];else readingProgress[l.id]=previousRecord;if(readingFocus){if(snapshot){readingFocus.outcomes=snapshot.outcomes;if(snapshot.cueResults)readingFocus.cueResults=snapshot.cueResults;}readingFocus.saveFailed=true;readingFocusAttemptStatus();}const feedback=form?.querySelector('.reading-feedback');if(feedback)feedback.textContent='记录未能保存，本次作答未计入成绩。当前输入或选择已保留，请重试。';input?.focus({preventScroll:true});return false;}
function readingFocusAttemptStatus(){const status=$('reading-focus-attempt-status');if(!status)return;const failed=!!readingFocus?.saveFailed;status.hidden=!failed;status.textContent=failed?'本次作答未保存、未计分。请重新提交，或主动跳过本题。':'';}
function readingFocusProgressState(session,done){const total=session?.queue.length||0;return {total,value:Math.max(0,Math.min(total,(session?.pos||0)+(done?1:0)))};}
// Only explicit, lesson-scoped surface forms: avoid false matches from generic stemming.
const readingPassageMatchers=new WeakMap();
function readingPassageMatcher(l){const cached=readingPassageMatchers.get(l);if(cached)return cached;const vocab=new Map([...l.targets,...l.recap].map(w=>[w,w]));for(const [word,forms] of Object.entries(l.forms||{})){if(!vocab.has(word))continue;for(const form of forms){const f=form.toLowerCase();if(!vocab.has(f))vocab.set(f,word)}}const re=vocab.size?new RegExp('\\b('+[...vocab.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\\b','gi'):null;const result={vocab,re};readingPassageMatchers.set(l,result);return result;}
function readingPassage(l,text){const {vocab,re}=readingPassageMatcher(l);if(!re)return escapeHTML(text);let start=0,out='';for(const match of text.matchAll(re)){const w=vocab.get(match[0].toLowerCase());out+=escapeHTML(text.slice(start,match.index))+`<button type="button" class="reading-inline-word" data-reading-word="${escapeHTML(w)}" data-recap="${l.recap.includes(w)}" aria-pressed="false" aria-label="查看 ${escapeHTML(w)} 词义">${escapeHTML(match[0])}</button>`;start=match.index+match[0].length}return out+escapeHTML(text.slice(start))}
function readingFamilyLinks(word){const groups=familyByWord.get(word)||[];return groups.length?`<section class="reading-word-detail" data-surface="inset"><div class="minor-title">词族与改写 · Word families</div><div class="reading-actions">${groups.map(g=>`<button type="button" class="lex-return-action" data-family-directory="${escapeHTML(g.id)}">${escapeHTML(g.title)} · 学习词族</button>`).join('')}</div></section>`:''}
function readingBookmark(button){const word=button.dataset.readingBookmark,l=readingLessons[readingIndex];if(word!==readingWord||!lookup.has(word)||![...l.targets,...l.recap].includes(word))return;const host=$('reading-word-detail'),status=host.querySelector('[data-reading-bookmark-status]');const previous=progress[word],had=Object.hasOwn(progress,word),star=!getP(word).star;progress[word]={...getP(word),star};try{localStorage.setItem('lexicon-progress-v2',JSON.stringify(progress))}catch(e){if(had)progress[word]=previous;else delete progress[word];if(status)status.textContent='收藏状态未保存，请重试。';return;}if(readingDetailSnapshot?.host===host)readingDetailSnapshot.html=null;button.setAttribute('aria-pressed',String(star));button.textContent=star?'取消收藏':'收藏这个词';if(status)status.textContent=star?'已收藏。':'已取消收藏。';refreshMetrics();refreshWordPath(host);}
let readingDetailSnapshot=null;
function updateReadingDetail(host,lesson,word,html){
 const prior=readingDetailSnapshot,same=prior?.host===host&&prior.lesson===lesson&&prior.word===word&&!!host.querySelector('[data-reading-detail-heading]');
 if(same&&prior.html===html)return false;
 const selectors=['#reading-general-meaning','details[data-reading-sense-word]','details[data-reading-legacy-context]'];
 const states=same?selectors.map(sel=>host.querySelector(sel)?.open):[];
 const notice=same?host.querySelector('[data-reading-bookmark-status]')?.textContent:'',bookmark=same?host.querySelector('[data-reading-bookmark]')?.getAttribute('aria-pressed'):null;
 host.innerHTML=html;readingDetailSnapshot={host,lesson,word,html};
 if(same){selectors.forEach((sel,i)=>{const el=host.querySelector(sel);if(el&&typeof states[i]==='boolean')el.open=states[i]});const status=host.querySelector('[data-reading-bookmark-status]');if(status&&notice&&bookmark===host.querySelector('[data-reading-bookmark]')?.getAttribute('aria-pressed'))status.textContent=notice;}
 return true;
}
function readingDetailContext(l,word){
 const target=l.exercises.find(q=>q.word===word),actual=target||(l.recap.includes(word)?readingRecapQuestion(l,word):null),planned=target||(l.recap.includes(word)?readingRecapVariants[l.id]?.[word]||actual:null);
 const differs=!!(actual&&planned&&['stem','cue','collocation'].some(k=>actual[k]!==planned[k]));
 return {target,actual,planned,differs};
}
function readingLegacyContextHTML(ctx){
 if(!ctx.differs)return '';
 const q=ctx.actual;
 return `<details class="lex-original-meaning" data-reading-legacy-context><summary>当前复现练习沿用旧题干</summary><p class="text-sub text-sm">为保留原有作答证据，实际练习使用以下语境，而非上方本课搭配。</p><p lang="en">${escapeHTML(q.stem)}</p><p>${escapeHTML(q.cue)}</p><p lang="en" class="reading-collocation">${escapeHTML(q.collocation)}</p></details>`;
}
// Use the visible reading viewport, not the area behind the sticky top bar.
function readingViewportBounds(){
 const header=document.querySelector('header.top'),rect=header?.getBoundingClientRect(),height=window.innerHeight;
 const top=Math.max(0,Math.min(height,rect?.bottom||0));
 return {top:Math.min(height,top+8),bottom:Math.max(top,height-8)};
}
function revealReadingNode(node,focus=false,force=false){
 if(!node)return false;
 if(focus)node.focus({preventScroll:true});
 const rect=node.getBoundingClientRect(),bounds=readingViewportBounds();
 if(!force&&rect.top>=bounds.top&&rect.bottom<=bounds.bottom)return false;
 const available=Math.max(0,bounds.bottom-bounds.top),offset=bounds.top+Math.max(0,(available-rect.height)/2);
 window.scrollTo({top:Math.max(0,window.scrollY+rect.top-offset),behavior:'instant'});
 return true;
}
function readingReturnAnchor(word,preferred=readingAnchor){
 if(!word)return null;
 const hosts=[$('reading-passage'),$('reading-targets')];
 const usable=b=>!!b?.isConnected&&b.dataset.readingWord===word&&hosts.some(h=>h.contains(b))&&b.getClientRects().length>0;
 if(usable(preferred))return preferred;
 for(const h of hosts){const b=[...h.querySelectorAll('[data-reading-word]')].find(usable);if(b)return b;}
 return null;
}
function showReadingWordDetail(keyboard=false){
 const host=$('reading-word-detail'),heading=host.querySelector('[data-reading-detail-heading]');
 revealReadingNode(heading||host,keyboard&&!!heading);
}
function returnToReadingAnchor(){
 const anchor=readingReturnAnchor(readingWord);readingAnchor=anchor;
 if(anchor)revealReadingNode(anchor,true,true);else focusReadingPassage();
}
function readingDetail(word){const l=readingLessons[readingIndex];if(![...l.targets,...l.recap].includes(word))return;readingWord=word;const w=lookup.get(word),pair=SENSE_GLANCE[word],usage=V30_USAGE_EXAMPLES[word];const ctx=readingDetailContext(l,word),targetItem=ctx.target,item=ctx.planned,contextEnglish=item?readingQuestionEnglishClue(word,item):'';updateReadingDetail($('reading-word-detail'),l.id,word,`<div class="reading-detail-head"><strong lang="en" tabindex="-1" data-reading-detail-heading>${escapeHTML(word)}</strong><button type="button" class="lex-return-action" data-reading-audio="${escapeHTML(word)}" aria-label="播放 ${escapeHTML(word)} 发音">听读</button>${readingReturnAnchor(word)?'<button type="button" class="lex-return-action" data-reading-back>返回选词位置</button>':''}</div>${w.ipa?`<p class="text-sub text-sm">${escapeHTML(w.ipa)}</p>`:''}${item?`<div class="minor-title">本课语境与搭配</div><p data-reading-context-zh>${escapeHTML(item.cue)}</p>${contextEnglish?`<p lang="en" data-reading-context-en>${escapeHTML(contextEnglish)}</p>`:''}<p lang="en" class="reading-collocation">${escapeHTML(item.collocation)}</p>`:''}${readingLegacyContextHTML(ctx)}<p class="text-sub text-sm">识别：${directionRecord(word,'recognition').seen?'有记录':'无记录'} · 主动回忆：${directionRecord(word,'production').seen?'已评分':'未评分'}${targetItem?' · 填空：'+(['尚无记录','首次独立答对','重试后独立答对','看过答案','尚未答对','历史独立答对'][readingEvidence(l,l.targets.indexOf(word))]||'尚无记录'):''}</p>${readingContextSensePanel(word)}<details class="lex-original-meaning" id="reading-general-meaning"${item?'':' open'}><summary>通用词典释义与例句</summary><p class="text-sub text-sm">${escapeHTML(w.pos||'')}</p><p class="text-sub text-sm">以下为词典常用义，可能与本课的语境义不同。</p><p lang="en">${escapeHTML(pair?.[0]||w.definition||'')}</p><p>${escapeHTML(pair?.[1]||w.zhBrief||w.zh||'')}</p>${usage?`<div class="reading-example"><p lang="en">${escapeHTML(usage[2])}</p><p>${escapeHTML(usage[3])}</p></div>`:''}</details><div class="reading-actions"><button type="button" class="lex-return-action" data-reading-dictionary="${escapeHTML(word)}">查看完整词条 ↗</button><button type="button" class="lex-return-action" data-reading-directory-word="${escapeHTML(word)}">查找本词课程</button><button type="button" class="lex-return-action" data-reading-bookmark="${escapeHTML(word)}" aria-pressed="${!!getP(word).star}">${getP(word).star?'取消收藏':'收藏这个词'}</button></div><p class="text-sub text-sm" data-reading-bookmark-status role="status"></p>${wordPathPanel(word,'reading')}`);for(const id of ['reading-targets','reading-passage'])$(id).querySelectorAll('[data-reading-word]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.readingWord===word)))}
// Contextual evidence is independent of flashcard grades and includes later recap attempts.
function readingEvidence(l,i){const p=readingRecord(l),word=l.targets[i];let result=Number(p['e'+i])||(p['q'+i]===1?5:p['q'+i]===2?3:0),time=Number(p['d'+i])||0;for(const item of (readingContextIndex.get(word)||[])){if(!item.recap)continue;const later=item.l;const r=readingRecord(later),stamp=Number(r['rd:'+word])||0;const evidence=Number(r['re:'+word])||Number(r['rh:'+word]);if(stamp>time&&evidence){time=stamp;result=evidence}}return result}
const readingRecapExercises=EDITORIAL.reading_recap_exercises||{};
// An old attempt retains its original question. New attempts pin the lesson-specific variant,
// using the existing scalar-only reading backup record (no migration of old scores).
const readingRecapVariants=EDITORIAL.reading_recap_variants||{};
function readingRecapQuestion(l,word){const p=readingRecord(l),variant=readingRecapVariants[l.id]?.[word];return variant&&((!p['re:'+word]&&!p['rh:'+word])||p['rv:'+word]==='v86')?variant:readingRecapExercises[word]}
function readingRecapTarget(form){const l=readingLessons[readingIndex];if(!l||!form?.isConnected||!$('reading-recap-exercises').contains(form)||form.dataset.recapLesson!==l.id)return null;const word=form.dataset.readingRecapExercise;if(!l.recap.includes(word))return null;const q=readingRecapQuestion(l,word);return q?{l,word,q}:null;}
function resetReadingRecap(form){const target=readingRecapTarget(form);if(!target)return;const {l,word}=target,p={...readingRecord(l)};if(p['re:'+word]!==3)return;if(!confirm('重新练习此题？查看答案的历史证据仍保留，直到新的作答。'))return;if(readingFinished(l)&&!p.completedAt)p.completedAt=Date.now();p['rh:'+word]=p['re:'+word];delete p['re:'+word];delete p['rcue:'+word];p['rt:'+word]=0;const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,form,null))return;const input=form.querySelector('input');input.value='';readingDraftChange(form,true);input.disabled=false;form.querySelector('[type=submit]').disabled=false;form.querySelector('[data-reading-recap-reveal]').disabled=false;readingResetVisibility(form.querySelector('[data-reading-recap-reset]'),true);form.querySelector('.reading-feedback').textContent='';form.dataset.result='';readingProgressUI();input.focus({preventScroll:true});}
function chooseReadingRecaps(l){const now=Date.now(),p=readingRecord(l);const candidates=l.recap.map(word=>{const source=readingTargetSource.get(word),e=source?readingEvidence(source[0],source[1]):0,rec=directionRecord(word,'recognition'),prod=directionRecord(word,'production'),attempted=!!p['re:'+word],stable=[1,2,5].includes(e)&&Number(rec.stage)>=2&&Number(prod.stage)>=2&&rec.seen&&prod.seen&&!directionDue(word,'recognition',now)&&!directionDue(word,'production',now);return {word,attempted,stable,score:([3,4].includes(e)?30:e===2?15:e===0?20:0)+(directionDue(word,'recognition',now)||directionDue(word,'production',now)?20:0)+(!prod.seen?10:0)}}).filter(x=>readingRecapQuestion(l,x.word));return [...candidates.filter(x=>x.attempted),...candidates.filter(x=>!x.attempted&&!x.stable).sort((a,b)=>b.score-a.score).slice(0,2)].map(x=>x.word)}
function readingRecapForm(l,word,i){const q=readingRecapQuestion(l,word),e=Number(readingRecord(l)['re:'+word])||0;return `<form class="reading-exercise" data-reading-recap-exercise="${escapeHTML(word)}" data-recap-lesson="${escapeHTML(l.id)}" data-result="${e===1||e===2?'correct':e===3?'revealed':''}"><label for="recap-answer-${i}"><span lang="en">${i+1}. ${escapeHTML(q.stem)}</span><small>${escapeHTML(q.cue)}</small></label><div class="reading-answer-row" ${[1,2].includes(e)?'hidden':''}><input id="recap-answer-${i}" class="reading-answer" type="text" lang="en" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="输入复现词原形" aria-describedby="recap-feedback-${i}" ${e===1||e===2?'disabled value="'+escapeHTML(word)+'"':''}/><button type="submit" class="action primary" ${e===1||e===2?'disabled':''}>检查</button><button type="button" class="lex-return-action" data-reading-recap-reveal ${[1,2,3].includes(e)?'disabled':''}>看答案</button><span data-reading-reset-wrap ${e===3?'':'hidden'}><button type="button" class="lex-return-action" data-reading-recap-reset ${e===3?'':'hidden'}>重新练习</button></span></div><p class="reading-feedback" id="recap-feedback-${i}" role="status">${[1,2,3].includes(e)?escapeHTML((e===3?'参考答案：':'已答对：')+word+' · '+q.collocation):''}</p></form>`}
function renderReadingRecaps(l){const selected=l.review_only?l.recap:chooseReadingRecaps(l),host=$('reading-recap-exercises');$('reading-recap-panel').classList.toggle('hidden',!l.recap.length);host.innerHTML=selected.map((word,i)=>readingRecapForm(l,word,i)).join('');const extra=l.recap.filter(w=>!selected.includes(w)&&readingRecapQuestion(l,w));const button=$('reading-recap-more');$('reading-recap-more-row').hidden=!extra.length;button.textContent='练习其余 '+extra.length+' 个复现词';$('reading-recap-note').textContent=l.review_only?'本课没有新目标词。全部复现词均为本课语境练习；查看答案不计独立答对。':selected.length?'已练习的题目保留；另推荐最多两道未练且需加强的题。可展开其余旧词；不改变闪卡到期时间。':'当前没有优先推荐的旧词。仍可主动练习本课复现词。';}
function expandReadingRecaps(){const l=readingLessons[readingIndex],host=$('reading-recap-exercises'),existing=new Set([...host.querySelectorAll('[data-reading-recap-exercise]')].map(f=>f.dataset.readingRecapExercise));const extra=l.recap.filter(w=>!existing.has(w)&&readingRecapQuestion(l,w));if(!extra.length)return;const start=existing.size;host.insertAdjacentHTML('beforeend',extra.map((w,i)=>readingRecapForm(l,w,start+i)).join(''));$('reading-recap-more-row').hidden=true;host.querySelectorAll('form')[start]?.querySelector('input:not(:disabled)')?.focus({preventScroll:true});$('reading-recap-note').textContent='已显示本课全部复现词。练习记录与闪卡到期时间相互独立。';}
function answerReadingRecap(form,reveal){const target=readingRecapTarget(form);if(!target)return;const {l,word,q}=target;const p={...readingRecord(l)},key='re:'+word,prev=Number(p[key])||0,input=form.querySelector('input'),feedback=form.querySelector('.reading-feedback');if(prev===1||prev===2||(reveal&&prev===3))return;const text=input.value.normalize('NFKC').trim().toLowerCase();if(!reveal&&!expressionHasInput(text)){feedback.textContent='请输入英文目标词。';input.focus();return}if(!reveal){const prior=Number(p['ra:'+word])||0;p['rt:'+word]=(Number(p['rt:'+word]??prior)||0)+1;p['ra:'+word]=prior+1;}let e=prev,message;if(reveal){e=3;message='参考答案：'+word+' · '+q.collocation}else if(text===word){e=prev===3?3:p['rt:'+word]===1?1:2;message=(e===3?'复练正确（已看过答案）：':'正确：')+word+' · '+q.collocation}else{e=prev===3?3:4;message='尚未匹配目标词，请再试一次。'}if(readingRecapVariants[l.id]?.[word]===q)p['rv:'+word]='v86';p[key]=e;p['rd:'+word]=Date.now();const wasFinished=l.review_only&&readingFinished(l);delete p['rcue:'+word];const focusBefore=readingAttemptSnapshot(),focusItem=readingFocus?.origin&&readingFocus.queue[readingFocus.pos];if(focusItem?.kind==='recap'&&focusItem.lesson===readingIndex&&focusItem.word===word){readingFocus.outcomes[readingFocus.pos]=[1,2].includes(e)?'correct':e===3?'revealed':'wrong';if([1,2].includes(e)&&[1,2,3].includes(readingFocus.exposure)){p['rcue:'+word]=readingFocus.exposure;if(readingFocus.targeted)readingFocus.cueResults[readingFocus.pos]=readingFocus.exposure;}}const previousRecord=readingProgress[l.id],priorDraftIds=readingFocus?null:readingDraftDirectoryIds().join('\n');readingProgress[l.id]=p;if(l.review_only&&!wasFinished&&readingFinished(l)){p.completedAt=Date.now();p.completedRounds=(Number(p.completedRounds)||0)+1}if(!readingAttemptSaved(l,previousRecord,form,input,focusBefore))return;if(!readingFocus&&(reveal||text===word))readingDraftChange(form,true,priorDraftIds);recordContextEvent(l,word,'recap',readingRecapVariants[l.id]?.[word]===q?'v86':'base',reveal?'revealed':text===word?(e===3?'exposed-match':'match'):e===3?'exposed-wrong':'wrong',focusItem?.kind==='recap'&&focusItem.lesson===readingIndex&&focusItem.word===word?readingFocus.exposure:0);feedback.textContent=message;form.dataset.result=e===1||e===2?'correct':e===3?'revealed':'retry';if(e===1||e===2){input.disabled=true;form.querySelector('[type=submit]').disabled=true;form.querySelector('.reading-answer-row').hidden=true}if([1,2,3].includes(e))form.querySelector('[data-reading-recap-reveal]').disabled=true;readingResetVisibility(form.querySelector('[data-reading-recap-reset]'),e!==3);readingProgressUI();if([1,2].includes(e)){feedback.tabIndex=-1;revealReadingNode(feedback,true)}}

function readingPlan(now=Date.now()){
 const next=readingLessons.findIndex(l=>!readingEverFinished(l)),limit=next<0?readingLessons.length-1:next,newLimit=Math.min(5,Math.max(0,Number($('practice-new-limit').value)||0)),queues={recognition:[],production:[]};
 for(const [lessonIndex,l] of readingLessons.entries())for(const [i,word] of l.targets.entries()){
   const evidence=readingEvidence(l,i),semanticWeak=semanticQuestions(l).some(q=>q.word===word&&[3,4].includes(semanticEvidence(l,q))),rec=directionRecord(word,'recognition'),prod=directionRecord(word,'production');
   if(lessonIndex>limit&&lessonIndex!==readingIndex&&!evidence&&!semanticWeak&&!rec.seen&&!prod.seen)continue;
   for(const mode of ['recognition','production']){const p=mode==='recognition'?rec:prod,due=directionDue(word,mode,now);if(mode==='production'&&!/[\u3400-\u9fff]/.test(productionPrompt(lookup.get(word))))continue;
     if(due||(newLimit>0&&!p.seen&&(evidence>0||semanticWeak||(mode==='production'&&rec.seen)||(mode==='recognition'&&prod.seen))))queues[mode].push({word,score:(due?100:0)+([3,4].includes(evidence)?30:evidence===2?15:0)+(semanticWeak?8:0)+(p.lapses?Math.min(10,Number(p.lapses)||0):0),due});
   }
 }
 for(const q of Object.values(queues))q.sort((a,b)=>b.score-a.score);const mode=queues.production[0]?.score>(queues.recognition[0]?.score??-1)?'production':queues.recognition.length?'recognition':'production';const chosen=queues[mode],dueItems=chosen.filter(x=>x.due).slice(0,5),fresh=chosen.filter(x=>!x.due).slice(0,Math.min(newLimit,5-dueItems.length));return {next,mode,items:[...dueItems,...fresh],due:queues.recognition.filter(x=>x.due).length+queues.production.filter(x=>x.due).length};
}
const readingCurriculumTargets=new Set(readingLessons.flatMap(l=>l.targets));
const readingCoverageGroups=[{id:'toefl',total:0,targets:[]},{id:'va',total:0,targets:[]},{id:'tag',total:0,targets:[]}];
for(const w of words){const target=readingCurriculumTargets.has(w.word);const flags=[!!w.core,!!w.va,String(w.examTags||'').includes('托')];for(let i=0;i<3;i++)if(flags[i]){const g=readingCoverageGroups[i];g.total++;if(target)g.targets.push(w.word)}}
const readingTargetSource=new Map(readingLessons.flatMap(l=>l.targets.map((w,i)=>[w,[l,i]])));
// A distinct prompt, rather than a lesson visit, is the unit of context evidence.
const readingContextIndex=new Map([...readingCurriculumTargets].map(w=>[w,[]]));
for(const [index,l] of readingLessons.entries()){
 for(const [i,q] of l.exercises.entries())if(readingContextIndex.has(q.word))readingContextIndex.get(q.word).push({l,index,i,word:q.word,recap:false});
 for(const word of l.recap)if(readingContextIndex.has(word))readingContextIndex.get(word).push({l,index,word,recap:true});
}
// v192: bounded answer-event journal, independent of last-result records and scheduling.
const CONTEXT_EVENT_KEY='lexicon-context-events-v192',CONTEXT_EVENT_LIMIT=4000;
// v194: keep the existing on-disk format. Reuse a validated snapshot only if
// the actual persisted bytes still match; refresh external changes before writes.
const journalCache=new Map();
function rememberJournal(key,raw,value){journalCache.set(key,{raw,value});return value;}
function readJournal(key,sanitize,now=Date.now(),futureTolerance=0){
 const raw=localStorage.getItem(key),cached=journalCache.get(key);
 if(cached&&cached.raw===raw&&(cached.value.at(-1)?.at??0)<=now+futureTolerance)return cached.value;
 return rememberJournal(key,raw,sanitize(JSON.parse(raw??'[]'),now));
}
function writeJournal(key,value){const raw=JSON.stringify(value);localStorage.setItem(key,raw);return rememberJournal(key,raw,value);}
function appendJournal(base,entry){return base.length&&base.at(-1).at>entry.at?[...base,entry].sort((a,b)=>a.at-b.at):[...base,entry];}

const CONTEXT_EVENT_RESULTS=new Set(['match','wrong','revealed','exposed-match','exposed-wrong']);
const contextEventLessons=new Map(readingLessons.map(l=>[l.id,l]));
// The teaching catalogue is immutable for this release. Preindex only real
// prompt IDs; imported invalid IDs cannot grow the map.
const contextStemIndex=new Map();
function contextStemKey(e){return JSON.stringify([e.lesson,e.word,e.kind,e.variant]);}
// Immutable editorial prompts only. Keep live evidence, timestamps and progress uncached.
const readingStemKeys=new WeakMap();
function readingStemKey(q){let key=readingStemKeys.get(q);if(key===undefined){key=q.stem.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();readingStemKeys.set(q,key);}return key;}
function indexContextStem(l,w,kind,variant,q){if(!readingCurriculumTargets.has(w)||typeof q?.stem!=='string')return;contextStemIndex.set(contextStemKey({lesson:l.id,word:w,kind,variant}),readingStemKey(q));}
for(const l of readingLessons){for(const q of l.exercises)indexContextStem(l,q.word,'cloze','base',q);for(const w of l.recap){indexContextStem(l,w,'recap','base',readingRecapExercises[w]);indexContextStem(l,w,'recap','v86',readingRecapVariants[l.id]?.[w]);}}
function contextEventStem(e){if(!e||!['lesson','word','kind','variant'].every(k=>typeof e[k]==='string'))return '';return contextStemIndex.get(contextStemKey(e))||'';}

function sanitizeContextEvents(value,now=Date.now()){
 if(!Array.isArray(value))throw Error('invalid context events');
 return value.filter(e=>e&&typeof e==='object'&&Number.isSafeInteger(e.at)&&e.at>0&&e.at<=now&&CONTEXT_EVENT_RESULTS.has(e.result)&&[0,1,2,3].includes(e.cue)&&contextEventStem(e)).map(e=>({at:e.at,lesson:e.lesson,word:e.word,kind:e.kind,variant:e.variant,result:e.result,cue:e.cue,...(validEventUID(e.uid)?{uid:e.uid}:{})})).sort((a,b)=>a.at-b.at).slice(-CONTEXT_EVENT_LIMIT);
}
let contextEvents=[],contextEventError=false,contextEventPage=0;
try{contextEvents=readJournal(CONTEXT_EVENT_KEY,sanitizeContextEvents)}catch(e){contextEventError=true;}
function recordContextEvent(l,word,kind,variant,result,cue){
 const entry={at:Date.now(),lesson:l.id,word,kind,variant,result,cue:[1,2,3].includes(cue)?cue:0,uid:eventUID()};if(!contextEventStem(entry)||!CONTEXT_EVENT_RESULTS.has(result))return;
 // A failed journal write does not roll back or regrade the existing answer. Read latest persisted journal before appending; concurrent tabs are still not transactional.
 try{const base=readJournal(CONTEXT_EVENT_KEY,sanitizeContextEvents,entry.at);contextEvents=writeJournal(CONTEXT_EVENT_KEY,appendJournal(base,entry).slice(-CONTEXT_EVENT_LIMIT));contextEventError=false;ledgerAuto('context',entry);}catch(e){contextEventError=true;}
}
function clearContextEvents(){try{localStorage.removeItem(CONTEXT_EVENT_KEY);contextEvents=rememberJournal(CONTEXT_EVENT_KEY,null,[]);contextEventError=false;renderContextEvents();renderWordProfile();return true;}catch(e){contextEventError=true;renderContextEvents();return false;}}
function contextEventSummary(events=contextEvents,now=Date.now()){
 const rows=[{label:'1–6 天',min:1,max:6},{label:'7–13 天',min:7,max:13},{label:'14–29 天',min:14,max:29},{label:'30 天及以上',min:30,max:Infinity}].map(r=>({...r,attempts:0,context:0,en:0,zh:0,unknown:0,wrong:0,revealed:0,exposed:0}));
 const totals={context:0,en:0,zh:0,unknown:0,wrong:0,revealed:0,exposed:0},byWord=new Map();
 function category(e){return e.result==='match'?(['unknown','context','en','zh'][e.cue]||'unknown'):e.result.startsWith('exposed-')?'exposed':e.result;}
 for(const e of events){if(e.at<=0||e.at>now)continue;const key=contextEventStem(e);if(!key)continue;const k=category(e);totals[k]++;const group=byWord.get(e.word)||[];group.push({...e,key,k});byWord.set(e.word,group);}
 for(const group of byWord.values()){
  const ordered=group.sort((a,b)=>a.at-b.at);let prior=null;
  for(let i=0;i<ordered.length;){let j=i+1;while(j<ordered.length&&ordered[j].at===ordered[i].at)j++;const batch=ordered.slice(i,j),at=batch[0].at;
   if(prior){const days=Math.floor((at-prior.at)/86400000),row=rows.find(r=>days>=r.min&&days<=r.max);if(row){const seen=new Set();for(const e of batch){if(prior.keys.has(e.key)||seen.has(e.key))continue;seen.add(e.key);const same=batch.filter(x=>x.key===e.key);const conservative=same.find(x=>x.result!=='match')||same.find(x=>x.cue===0)||same.reduce((a,b)=>b.cue>a.cue?b:a);row.attempts++;row[conservative.k]++;}}}
   prior=batch.every(e=>e.result==='match')?{at,keys:new Set(batch.map(e=>e.key))}:null;i=j;
  }
 }
 return {totals,rows,words:byWord.size};
}
// Journal snapshots are replaced, not mutated. Cache only the visible timestamp prefix.
let contextSelectionCache=null;
function contextVisibleEnd(events,now){let lo=0,hi=events.length;while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(events[mid].at<=now)lo=mid+1;else hi=mid;}return lo;}
function contextSelection(events,now,wanted){
 const end=contextVisibleEnd(events,now);let index=contextSelectionCache;
 if(index?.events!==events||index.end!==end){const valid=events.slice(0,end),groups=new Map();for(const e of valid){if(!groups.has(e.word))groups.set(e.word,[]);groups.get(e.word).push(e);}index={events,end,valid,groups,choices:[...groups.keys()].sort(),selection:null};contextSelectionCache=index;}
 const choice=index.groups.has(wanted)?wanted:'';if(index.selection?.choice===choice)return index.selection;
 const filtered=choice?index.groups.get(choice):index.valid,summary=contextEventSummary(filtered,now);return index.selection={choice,choices:index.choices,filtered,summary,total:index.end};
}
function renderContextEvents(){
 const details=$('review-events-details');if(!details?.open)return;const now=Date.now(),host=$('review-events-rows'),select=$('review-events-word');
 const {choices,choice,filtered,summary,total}=contextSelection(contextEvents,now,select.value),t=summary.totals,pages=Math.max(1,Math.ceil(filtered.length/12));
 historyHTML(select,JSON.stringify(choices),()=>'<option value="">全部单词</option>'+choices.map(w=>`<option value="${escapeHTML(w)}">${escapeHTML(w)}</option>`).join(''));if(select.value!==choice)rootSyncSelect('review-events-word',choice);
 contextEventPage=Math.max(0,Math.min(contextEventPage,pages-1));const end=filtered.length-contextEventPage*12,recent=filtered.slice(Math.max(0,end-12),end).reverse();
 historyText($('review-events-summary'),`${total} / ${CONTEXT_EVENT_LIMIT} 条 · 当前筛选 ${filtered.length} 条 / ${summary.words} 个词 · 仅统计已记录的阅读填空${contextEventError?' · 本机保存或读取失败，记录可能不完整':''}${total===CONTEXT_EVENT_LIMIT?' · 已达容量上限，旧事件将滚动移除':''}`);
 $('review-events-prev').disabled=contextEventPage===0;$('review-events-next').disabled=contextEventPage>=pages-1;historyText($('review-events-page'),`${contextEventPage+1} / ${pages} 页`);
 historyText($('review-events-totals'),`仅语境 ${t.context} · 英文 ${t.en} · 中文 ${t.zh} · 线索未分类 ${t.unknown} · 未匹配 ${t.wrong} · 看答案 ${t.revealed} · 已揭晓后的练习 ${t.exposed}`);
 const labels={'match':'匹配目标词','wrong':'未匹配','revealed':'查看答案','exposed-match':'揭晓后匹配','exposed-wrong':'揭晓后未匹配'};
 historyHTML(host,JSON.stringify(recent),()=>recent.length?recent.map(e=>`<div class="flex flex-wrap items-center justify-between gap-2 text-sm"><strong lang="en" class="text-ink">${escapeHTML(e.word)}</strong><span lang="en" class="text-sub">${escapeHTML(contextEventLessons.get(e.lesson).title)}</span><span class="text-sub">${escapeHTML(new Date(e.at).toLocaleString('zh-CN'))} · ${e.kind==='recap'?'复现':'首学'} · ${labels[e.result]} · ${['线索未分类','仅语境','英文','中文'][e.cue]}</span></div>`).join(''):'<p class="text-sub text-sm">暂无符合条件的作答事件。</p>');
 historyHTML($('review-events-intervals'),JSON.stringify(summary.rows),()=>summary.rows.map(r=>`<div class="rounded-lg border border-rule bg-wash p-3 min-w-0 grid gap-1"><strong class="text-ink text-sm">${r.label} · ${r.attempts} 次</strong><p class="text-sub text-sm">${r.attempts?[["仅语境",r.context],["英文",r.en],["中文",r.zh],["未分类",r.unknown],["未匹配",r.wrong],["看答案",r.revealed],["揭晓后",r.exposed]].filter(([,n])=>n).map(([label,n])=>`${label} ${n}`).join(" · "):"暂无符合条件的事件。"}</p></div>`).join(''));
}
// Planned later stems are separate from observed recall and exclude the initial exercise.
const readingPlannedRecapCounts=[...readingContextIndex.values()].map(contexts=>new Set(contexts.filter(x=>x.recap).map(x=>(readingRecapVariants[x.l.id]?.[x.word]||readingRecapExercises[x.word])?.stem?.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()).filter(Boolean)).size);
const readingPlannedRecapCoverage={two:readingPlannedRecapCounts.filter(n=>n>=2).length,three:readingPlannedRecapCounts.filter(n=>n>=3).length,total:readingPlannedRecapCounts.length};
function readingContextSnapshot(word,now=Date.now()){
 const contexts=readingContextIndex.get(word)||[],groups=new Map();let latest=null;
 for(const x of contexts){const p=readingRecord(x.l);const q=x.recap?readingRecapQuestion(x.l,word):x.l.exercises[x.i];if(!q?.stem)continue;
  const result=x.recap?(Number(p['re:'+word])||Number(p['rh:'+word])||0):(Number(p['e'+x.i])||(p['q'+x.i]===1?5:p['q'+x.i]===2?3:0));
  const at=x.recap?Number(p['rd:'+word])||0:Number(p['d'+x.i])||0;
  const key=readingStemKey(q);const good=[1,2,5].includes(result),valid=[1,2,3,4,5].includes(result);
  const recordedCue=x.recap?p['rcue:'+word]:p['fcue'+x.i];
  const cue=good&&[1,2,3].includes(recordedCue)?recordedCue:0;
  const evidence={...x,key,result:valid?result:0,at,good,cue};
  let group=groups.get(key);if(!group){group={entries:[],last:null};groups.set(key,group)}group.entries.push(evidence);
  // Legacy status without a timestamp remains evidence; ties resolve conservatively.
  if(valid){if(!group.last||at>group.last.at||at===group.last.at&&!good&&group.last.good)group.last=evidence;if(!latest||at>latest.at||at===latest.at&&!good&&latest.good)latest=evidence;}
 }
 const passed=[...groups.values()].filter(g=>g.last?.good).length;
 const attempted=[...groups.values()].filter(g=>g.last).length;
 const state=!latest?'untried':!latest.good?'weak':passed>=2?'multiple':'single';
 const rec=directionRecord(word,'recognition'),prod=directionRecord(word,'production');
 const opportunities=[...groups.values()].filter(g=>!g.last||!g.last.good).flatMap(g=>g.entries.filter(x=>x.recap&&![1,2].includes(x.result)));
 const pending=[...groups.values()].filter(g=>!g.last||!g.last.good);
 const candidate=(state==='weak'&&latest&&!latest.good)?latest:pending.map(g=>g.last&&!g.last.good?g.last:g.entries[0]).sort((a,b)=>a.index-b.index)[0];
 const contextAction=candidate?{index:candidate.index,word,recap:candidate.recap,i:candidate.i??null,result:candidate.result}:null;
 // Only latest outcomes for distinct actual prompts; legacy timestamps cannot prove spacing.
 const observed=[...groups.values()].map(g=>g.last).filter(Boolean),dated=observed.filter(x=>x.good&&x.at>0&&x.at<=now).map(x=>x.at);
 const first=dated.length?Math.min(...dated):null,last=dated.length?Math.max(...dated):null;
 const untouched=[...groups.values()].filter(g=>!g.last).flatMap(g=>g.entries.filter(x=>x.recap)).sort((a,b)=>a.index-b.index)[0];
 const transfer=state==='multiple'&&dated.length>=2&&latest.at>0&&latest.at<=now&&now-last>=7*86400000&&untouched?{index:untouched.index,word,recap:true,i:null,result:0}:null;
 // Only explicitly recorded cue levels count; legacy unclassified answers remain unknown.
 const cueCounts=[1,2,3,0].map(c=>observed.filter(x=>x.good&&x.cue===c).length);
 const cueRetest=latest?.good&&[2,3].includes(latest.cue)&&latest.at>0&&latest.at<=now&&now-latest.at>=3*86400000&&untouched?{index:untouched.index,word,recap:true,i:null,result:0,cueRetest:true}:null;
 const evidence={cueCounts,latestCue:latest?.good?latest.cue:0,firstTry:observed.filter(x=>x.result===1).length,retry:observed.filter(x=>x.result===2).length,legacy:observed.filter(x=>x.result===5).length,revealed:observed.filter(x=>x.result===3).length,wrong:observed.filter(x=>x.result===4).length,dated:dated.length,spanDays:dated.length>=2?Math.floor((last-first)/86400000):null,lastDays:last===null?null:Math.floor((now-last)/86400000)};
 return {word,passed,attempted,total:groups.size,state,recognition:!!rec.seen,production:!!prod.seen,opportunities,contextAction,evidence,transfer,cueRetest,observed};
}
// Reading senses are explicit editorial assignments to exact exercise stems. They do not
// import grades into the independent sense scheduler, or infer unannotated meanings.
const readingContextSenses=EDITORIAL.reading_context_senses||{};
const readingContextSenseIndex=new Map(Object.entries(readingContextSenses).map(([word,groups])=>[word,new Map(groups.flatMap(g=>g.stems.map(stem=>[stem,g])))]));
// Q12: auxiliary practice derives eligibility from the reviewed sense bank.
// Reading evidence stays separate; no auxiliary answers update formal records.
const senseContrastWords=new Set([...sensesByWord.keys()].filter(w=>senseContrastItems(w).length>1));
let senseContrastRound=null;
// Additional contextual production exercises deliberately do not update the scheduler.
const senseTransferPrompts=EDITORIAL.reading_sense_transfer||{};
function senseAuxPrompts(unit){
 const f=senseExpressions[unit.id];if(!f)return [];
 const groups=(readingContextSenses[unit.word]||[]).filter(g=>g.senseUnit===unit.id);
 const fresh=groups.map(g=>senseTransferPrompts[g.id]).filter(Boolean);
 const seen=new Set(),out=[];
 for(const [prompts,source] of [[fresh,'额外表达语境'],[f.prompts||[],'独立义项表达库']])for(const q of prompts){
  if(typeof q?.stem!=='string'||q.stem.split('___').length!==2||typeof q.cue!=='string'||!q.cue.trim()||!Array.isArray(q.answers)||!q.answers.length||!q.answers.every(a=>typeof a==='string'&&a.trim()))continue;
  const key=q.stem.trim().toLowerCase();if(seen.has(key))continue;seen.add(key);out.push({...q,source});
 }return out;
}
function senseTransferItems(word,round=0){
 const units=senseContrastItems(word).map(x=>senseById.get(x.id));
 const items=units.map(u=>{const f=senseExpressions[u.id],prompts=senseAuxPrompts(u);if(!prompts.length)return null;const q=prompts[round%prompts.length];return {id:u.id,label:u.zh,stem:q.stem,cue:q.cue,answers:q.answers,frame:f.frame||u.collocation||'',note:f.note||u.en||'',source:q.source};});
 return items.length>1&&items.every(Boolean)?items:[];
}
function sensePracticeModes(mode){const available=senseTransferItems(senseWord).length>0;return `<div class="theme-toggle justify-self-start" role="group" aria-label="同词异义训练方式"><button type="button" data-contrast-action="recognition" aria-pressed="${mode==='recognition'}">语境辨义</button><button type="button" data-contrast-action="transfer" aria-pressed="${mode==='transfer'}" ${available?'':'disabled'}>表达回忆</button></div>`;}
// Auxiliary rounds never affect formal learning evidence. A retry selects only
// unresolved sense IDs, while recognition retains the full distractor set.
function senseRetryItems(items,only){return Array.isArray(only)?items.filter(q=>only.includes(q.id)):items;}
function sensePracticeRetryControls(mode){return `<button type="button" class="lex-return-action hidden" data-contrast-action="retry" hidden>重练未匹配义项</button>${mode==='recognition'?'<button type="button" class="lex-return-action hidden" data-contrast-action="continue-transfer" hidden>进入表达回忆</button>':''}`;}
function sensePracticeFinish(form,r,misses){r.misses=misses;const retry=form.querySelector('[data-contrast-action="retry"]');retry.hidden=!misses.length;retry.classList.toggle('hidden',!misses.length);retry.textContent=`重练未匹配义项（${misses.length}）`;const transfer=form.querySelector('[data-contrast-action="continue-transfer"]');if(transfer&&senseTransferItems(r.word).length){transfer.hidden=false;transfer.classList.remove('hidden');}}
function senseTransferRender(round=0,only=null){
 const word=senseWord,items=senseRetryItems(senseTransferItems(word,round),only);if(!items.length)return;
 const shift=(round+1)%items.length,questions=items.slice(shift).concat(items.slice(0,shift));
 senseContrastRound={word,round,questions,mode:'transfer',targeted:Array.isArray(only)};const host=$('sense-contrast');host.hidden=false;host.classList.remove('hidden');$('sense-contrast-open').setAttribute('aria-expanded','true');
 host.innerHTML=`<div class="reading-meta"><h3 tabindex="-1" id="sense-contrast-heading">义项表达回忆 · <span lang="en">${escapeHTML(word)}</span></h3><button type="button" class="lex-return-action" data-contrast-action="close">关闭</button></div>${sensePracticeModes('transfer')}<p class="text-sub text-sm">使用上方目标词补全整个英文空缺。中文提示只限定本题表达；其他自然表达可能也正确。本练习不计入正式成绩。切换模式会开启新一组。${only?` 本轮仅练习 ${questions.length} 个待巩固义项。`:""}</p><form id="sense-transfer-form" class="grid gap-3">${questions.map((q,i)=>`<fieldset class="reading-semantic-fieldset min-w-0"><legend class="reading-semantic-legend" lang="en">${i+1}. ${escapeHTML(q.stem)}</legend><label class="grid gap-2" for="sense-transfer-${i}"><span class="text-sub text-sm">${escapeHTML(q.cue)}</span><input id="sense-transfer-${i}" name="transfer-${i}" class="reading-answer" type="text" lang="en" maxlength="300" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="输入完整空缺词组" required></label><div class="reading-feedback grid gap-1" role="status" data-transfer-feedback="${i}" hidden></div></fieldset>`).join('')}<div class="reading-actions"><button type="submit" class="action primary">检查全部</button><button type="button" class="lex-return-action" data-contrast-action="reveal">查看参考表达</button><button type="button" class="lex-return-action hidden" data-contrast-action="next" hidden>再练一组</button>${sensePracticeRetryControls('transfer')}</div><p class="text-sub text-sm" id="sense-contrast-result" role="status" aria-live="polite"></p></form>`;
 $('sense-contrast-heading').focus({preventScroll:true});host.scrollIntoView({block:'start',behavior:'instant'});
}
function senseTransferSubmit(form,reveal=false){
 const r=senseContrastRound;if(!r||r.mode!=='transfer'||r.word!==senseWord||r.done)return;
 const selected=new FormData(form);if(!reveal){const invalid=r.questions.findIndex((q,i)=>!expressionHasInput(selected.get('transfer-'+i)||''));if(invalid>=0){$('sense-contrast-result').textContent=`第 ${invalid+1} 题尚未输入英文表达。`;form.querySelector(`[name="transfer-${invalid}"]`)?.focus();return;}}
 let correct=0;const misses=[];r.questions.forEach((q,i)=>{const value=selected.get('transfer-'+i)||'',assessment=reveal?null:expressionAssess(q,value),good=!!assessment?.matched;if(good)correct++;else misses.push(q.id);const feedback=form.querySelector(`[data-transfer-feedback="${i}"]`);feedback.hidden=false;feedback.dataset.feedbackState=reveal?'revealed':good?'correct':'wrong';feedback.innerHTML=`<strong>${reveal?'参考表达':good?'匹配本题表达':'未匹配本题表达'} · ${escapeHTML(q.label)}</strong>${!reveal?`<p class="text-sub">${escapeHTML(expressionAssessmentNote(assessment))}</p><p class="text-sub">你的表达：<span lang="en">${escapeHTML(String(value).trim())}</span></p>`:""}<p lang="en">${escapeHTML(q.stem.replace('___',q.answers[0]))}</p><p class="text-sub">可接受表达：<span lang="en">${escapeHTML(q.answers.join(' / '))}</span></p><p class="reading-collocation">${escapeHTML(q.frame)}</p><p class="text-sub">${escapeHTML(q.note)} · ${escapeHTML(q.source)}</p>`;form.querySelector(`[name="transfer-${i}"]`).disabled=true;});
 r.done=true;sensePracticeFinish(form,r,misses);for(const b of [form.querySelector('[type=submit]'),form.querySelector('[data-contrast-action="reveal"]')]){b.disabled=true;b.hidden=true;b.classList.add('hidden');}const next=form.querySelector('[data-contrast-action="next"]');next.hidden=false;next.classList.remove('hidden');$('sense-contrast-result').textContent=reveal?'已显示参考表达 · 本组未评分。':`本组匹配 ${correct} / ${r.questions.length} · 不写入正式成绩。`;next.focus({preventScroll:true});
}

function senseContrastItems(word,round=0){
 const units=sensesByWord.get(word)||[];
 const items=units.map(u=>{const contexts=[...new Set((u.contexts||[]).filter(s=>typeof s==='string'&&s.trim()&&!s.includes('___')))];if(!contexts.length||!u.zh||!u.en)return null;
 const sentence=contexts[round%contexts.length];return {id:u.id,label:u.zh,sentence,clue:u.en};});
 // Require a complete, distinguishable option set; don't silently drop meanings.
 return items.length>1&&items.every(Boolean)&&new Set(items.map(x=>x.label)).size===items.length&&new Set(items.map(x=>x.sentence)).size===items.length?items:[];
}
function senseContrastReset(){senseContrastRound=null;const host=$('sense-contrast');host.hidden=true;host.classList.add('hidden');host.replaceChildren();$('sense-contrast-open').setAttribute('aria-expanded','false');const b=$('sense-contrast-open'),unavailable=!senseContrastItems(senseWord).length;b.hidden=unavailable;b.classList.toggle('hidden',unavailable);}
function senseContrastRender(round=0,only=null){
 const word=senseWord,labels=senseContrastItems(word,round),items=senseRetryItems(labels,only);if(!items.length)return;
 const shift=(round+1)%items.length;const questions=items.slice(shift).concat(items.slice(0,shift));
 senseContrastRound={word,round,questions,mode:'recognition',targeted:Array.isArray(only)};const host=$('sense-contrast');host.hidden=false;host.classList.remove('hidden');$('sense-contrast-open').setAttribute('aria-expanded','true');
 host.innerHTML=`<div class="reading-meta"><h3 tabindex="-1" id="sense-contrast-heading">同词异义对比 · <span lang="en">${escapeHTML(word)}</span></h3><button type="button" class="lex-return-action" data-contrast-action="close">关闭</button></div>${sensePracticeModes('recognition')}<p class="text-sub text-sm">切换模式会开启新一组。从精选义项库选择完整例句，独立判断每句话的含义。每个选项可重复选择；再练时部分句子可能重复。这里的例句不一定来自阅读课程，也不保证与表达题完全不同。本练习不计入成绩或复习计划。${only?` 本轮仅练习 ${questions.length} 个待巩固义项。`:""}</p><form id="sense-contrast-form" class="grid gap-3">${questions.map((q,i)=>`<fieldset class="reading-semantic-fieldset min-w-0"><legend class="reading-semantic-legend" lang="en">${i+1}. ${escapeHTML(q.sentence)}</legend><div class="reading-semantic-options">${labels.map(o=>`<label class="reading-semantic-option"><input type="radio" name="contrast-${i}" value="${escapeHTML(o.id)}" required><span>${escapeHTML(o.label)}</span></label>`).join('')}</div><div class="reading-feedback grid gap-1" role="status" data-contrast-feedback="${i}" hidden></div></fieldset>`).join('')}<div class="reading-actions"><button type="submit" class="action primary">检查全部</button><button type="button" class="lex-return-action hidden" data-contrast-action="next" hidden>再练一组</button>${sensePracticeRetryControls('recognition')}</div><p class="text-sub text-sm" id="sense-contrast-result" role="status" aria-live="polite"></p></form>`;
 $('sense-contrast-heading').focus({preventScroll:true});host.scrollIntoView({block:'start',behavior:'instant'});
}
function senseContrastSubmit(e){
 if(e.target.id==='sense-transfer-form'){e.preventDefault();senseTransferSubmit(e.target);return;}if(e.target.id!=='sense-contrast-form')return;e.preventDefault();const r=senseContrastRound;if(!r||r.word!==senseWord||r.done)return;
 const form=e.target,selected=new FormData(form);if(r.questions.some((q,i)=>!selected.get('contrast-'+i)))return;let correct=0;const misses=[];
 r.questions.forEach((q,i)=>{const choice=selected.get('contrast-'+i),good=choice===q.id,chosen=senseById.get(choice);if(good)correct++;else misses.push(q.id);const feedback=form.querySelector(`[data-contrast-feedback="${i}"]`);feedback.hidden=false;feedback.dataset.feedbackState=good?'correct':'wrong';feedback.innerHTML=`<strong>${good?'正确':'本次未匹配'} · ${escapeHTML(q.label)}</strong>${!good&&chosen?`<p class="text-sub">你的选择：${escapeHTML(chosen.zh)}</p>`:""}<p lang="en">${escapeHTML(q.clue)}</p>`;for(const input of form.querySelectorAll(`[name="contrast-${i}"]`)){input.disabled=true;if(input.value===q.id)input.closest('label').dataset.answer='true';}});
 r.done=true;sensePracticeFinish(form,r,misses);const submit=form.querySelector('[type=submit]');submit.disabled=true;submit.hidden=true;submit.classList.add('hidden');const next=form.querySelector('[data-contrast-action="next"]');next.hidden=false;next.classList.remove('hidden');$('sense-contrast-result').textContent=`本组辨义 ${correct} / ${r.questions.length} · 不写入正式成绩。`;next.focus({preventScroll:true});
}
function installSenseContrast(){const host=$('sense-contrast');host.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.isComposing||e.keyCode===229)&&e.target.closest('#sense-transfer-form'))e.preventDefault();});$('sense-contrast-open').addEventListener('click',()=>{if(senseContrastRound){senseContrastReset();return;}senseContrastRender();});host.addEventListener('submit',senseContrastSubmit);host.addEventListener('click',e=>{const b=e.target.closest('[data-contrast-action]');if(!b)return;if(b.dataset.contrastAction==='close'){senseContrastReset();$('sense-contrast-open').focus({preventScroll:true});}else if(b.dataset.contrastAction==='recognition'&&senseContrastRound?.mode!=='recognition')senseContrastRender();else if(b.dataset.contrastAction==='transfer'&&senseContrastRound?.mode!=='transfer')senseTransferRender();else if(b.dataset.contrastAction==='reveal')senseTransferSubmit($('sense-transfer-form'),true);else if(b.dataset.contrastAction==='retry'&&senseContrastRound?.done&&senseContrastRound.misses?.length){const r=senseContrastRound;(r.mode==='transfer'?senseTransferRender:senseContrastRender)(r.round+1,r.misses);}else if(b.dataset.contrastAction==='continue-transfer'&&senseContrastRound?.done&&senseContrastRound.mode==='recognition'){const r=senseContrastRound;senseTransferRender(0,r.questions.map(q=>q.id));}else if(b.dataset.contrastAction==='next'&&senseContrastRound?.done){const r=senseContrastRound;(r.mode==='transfer'?senseTransferRender:senseContrastRender)(r.round+1);}});}

function readingContextSenseSnapshot(word){
 const assignments=readingContextSenseIndex.get(word);if(!assignments)return [];
 const groups=readingContextSenses[word].map(g=>({...g,questions:new Map(),observed:[]})),byId=new Map(groups.map(g=>[g.id,g]));
 const snap=readingContextSnapshot(word);
 for(const x of readingContextIndex.get(word)||[]){const q=x.recap?readingRecapQuestion(x.l,word):x.l.exercises[x.i],g=byId.get(assignments.get(q?.stem)?.id);if(!g)continue;
  const key=q.stem.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();if(!g.questions.has(key))g.questions.set(key,{...x,key});
 }
 for(const x of snap.observed){const q=x.recap?readingRecapQuestion(x.l,word):x.l.exercises[x.i],g=byId.get(assignments.get(q?.stem)?.id);if(g)g.observed.push(x);}
 return groups.map(g=>{
  const observed=new Map(g.observed.map(x=>[x.key,x])),latest=[...g.observed].sort((a,b)=>b.at-a.at||Number(a.good)-Number(b.good)||a.index-b.index)[0];
  const pending=[...g.questions.values()].filter(x=>!observed.get(x.key)?.good),weak=pending.map(x=>observed.get(x.key)).filter(x=>x&&!x.good).sort((a,b)=>b.at-a.at||a.index-b.index),next=weak[0]||pending.sort((a,b)=>a.index-b.index)[0]||null;
  const cueCounts=[1,2,3,0].map(c=>g.observed.filter(x=>x.good&&x.cue===c).length);
  // Advisory only. A successful answer with a known clue can motivate trying one step less.
  // Unknown, revealed, or wrong latest outcomes must not produce a no-clue recommendation.
  const suggestedCue=latest?.good&&[1,2,3].includes(latest.cue)?Math.max(1,latest.cue-1):3;
  return {id:g.id,label:g.label,senseUnit:g.senseUnit||null,total:g.questions.size,passed:g.observed.filter(x=>x.good).length,attempted:g.observed.length,cueCounts,latest:latest?{index:latest.index,recap:latest.recap,good:latest.good,cue:latest.cue,result:latest.result,at:latest.at}:null,next:next?{index:next.index,recap:next.recap,i:next.i??null}:null,suggestedCue};
 });
}
// Reverse link from an independent sense card to a reviewed, currently pending reading stem.
function senseReadingLinkMarkup(unit,g){
 if(!readingContextSenseIndex.has(unit.word))return '';
 if(!g)return '<p class="text-sub text-sm">此义项尚无精确关联的阅读题干。</p>';
 return `<div class="grid gap-1" data-sense-reading-evidence="${escapeHTML(unit.id)}"><p class="text-sub text-sm">阅读证据（独立统计）：${g.passed} / ${g.total} 题干答对${g.next?' · 建议专注线索：'+readingCueLabels[g.suggestedCue]:''}</p>${g.next?'':g.total?'<p class="text-sub text-sm">当前无待练的关联题干。</p>':'<p class="text-sub text-sm">此义项尚无精确关联的阅读题干，可先完成独立义项练习。</p>'}</div>`;
}
function senseReadingLinkAction(unit,g){return g?.next?`<button type="button" class="lex-return-action" data-sense-reading-unit="${escapeHTML(unit.id)}">同义项填空 · 第 ${g.next.index+1} 课</button>`:'';}
function openSenseReading(id){const unit=senseById.get(id);if(!unit)return false;const g=readingContextSenseSnapshot(unit.word).find(x=>x.senseUnit===id);if(!g?.next){senseBrowse();return false;}navigate('reading');openReadingContext({dataset:{readingContextIndex:String(g.next.index),readingContextWord:unit.word,readingContextRecap:g.next.recap?'1':'0'}});return true;}
function readingContextSenseContent(word){
 const l=readingLessons[readingIndex],assignments=readingContextSenseIndex.get(word);if(!assignments)return '';
 const target=l.exercises.find(q=>q.word===word),actual=target||(l.recap.includes(word)?readingRecapQuestion(l,word):null),planned=target||(l.recap.includes(word)?(readingRecapVariants[l.id]?.[word]||actual):null);
 const current=assignments.get(planned?.stem)?.id,actualId=assignments.get(actual?.stem)?.id;
 const groups=readingContextSenseSnapshot(word);
 return `<p class="text-sub text-sm">只统计已人工关联的阅读题干及各题干最近有效结果，不等同于词典全部义项或独立义项成绩。</p>${current&&actualId&&current!==actualId?'<p class="text-sub text-sm">历史复现记录沿用旧题干，实际填空义项可能不同于本课正文。</p>':''}<div class="grid gap-2">${groups.map(g=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0" data-reading-sense-id="${escapeHTML(g.id)}"><div class="reading-meta"><strong>${escapeHTML(g.label)}</strong><span class="text-sub text-sm tabular-nums" data-reading-sense-count>${g.total?`${g.passed} / ${g.total} 题干答对`:'当前无可用题干'}</span></div>${current===g.id||actualId===g.id?`<p class="text-sub text-sm">${current===g.id?'本课语境':''}${current===g.id&&actualId===g.id?' · ':''}${actualId===g.id?'当前填空义项':''}</p>`:''}<p class="text-sub text-sm" data-reading-sense-cues>仅语境 ${g.cueCounts[0]} · 英文 ${g.cueCounts[1]} · 中文 ${g.cueCounts[2]} · 未分类 ${g.cueCounts[3]}</p><p class="text-sub text-sm">${g.attempted?'有记录 '+g.attempted+' 个题干':'尚无作答记录'}${g.next?' · 下次专注回忆可尝试：'+readingCueLabels[g.suggestedCue]:''}</p>${g.next||g.senseUnit?`<div class="reading-actions">${g.next?`<button type="button" class="lex-return-action" data-reading-context-word="${escapeHTML(word)}" data-reading-context-index="${g.next.index}" data-reading-context-recap="${g.next.recap?'1':'0'}">打开${g.latest&&!g.latest.good?'巩固':'后续'}填空 · 第 ${g.next.index+1} 课</button>`:''}${g.senseUnit?`<button type="button" class="lex-return-action" data-sense-open="${escapeHTML(word)}" data-sense-unit-target="${escapeHTML(g.senseUnit)}">此义项专项练习 ↗</button>`:''}</div>`:''}</div>`).join('')}</div><p class="text-sub text-sm">线索为建议，不会自动切换填空模式；仅记录页面提示，不代表完全无辅助回忆。</p>`;
}
function readingContextSensePanel(word){if(!readingContextSenseIndex.has(word))return '';const l=readingLessons[readingIndex],q=l.exercises.find(q=>q.word===word)||(l.recap.includes(word)?readingRecapVariants[l.id]?.[word]||readingRecapQuestion(l,word):null),g=readingContextSenseIndex.get(word).get(q?.stem);return `<details class="lex-original-meaning" data-reading-sense-word="${escapeHTML(word)}"><summary>义项与阅读证据 · ${readingContextSenses[word].length} 组${g?' · 本课语境：'+escapeHTML(g.label):''}</summary><div data-reading-sense-content>${readingContextSenseContent(word)}</div></details>`;}
function refreshReadingContextSensePanel(){const panel=$('reading-word-detail')?.querySelector('[data-reading-sense-word]');if(!panel)return;const host=panel.querySelector('[data-reading-sense-content]'),html=readingContextSenseContent(panel.dataset.readingSenseWord);if(host.innerHTML!==html){if(readingDetailSnapshot?.host===$('reading-word-detail'))readingDetailSnapshot.html=null;const button=document.activeElement?.closest('[data-reading-sense-id]')?.dataset.readingSenseId;host.innerHTML=html;if(button)host.querySelector(`[data-reading-sense-id="${CSS.escape(button)}"] button`)?.focus({preventScroll:true});}}
const readingContextLabels={untried:'无填空记录',weak:'最近需巩固',single:'单一语境答对',multiple:'多语境答对'};
// Keep unlike evidence separate; no composite mastery score or new saved fields.
let readingSkillIndex;
function readingSkillSnapshot(word){
 if(!readingSkillIndex){readingSkillIndex=new Map([...readingCurriculumTargets].map(w=>[w,{semantic:[],phrase:[],delayed:[]}]));
  for(const l of readingLessons){for(const q of semanticQuestions(l))readingSkillIndex.get(q.word)?.semantic.push({l,q});for(const q of productionQuestions(l))readingSkillIndex.get(q.word)?.phrase.push({l,q});}
  for(const x of delayedItems)readingSkillIndex.get(x.q.word)?.delayed.push(x);
 }
 const item=readingSkillIndex.get(word)||{semantic:[],phrase:[],delayed:[]};
 const semantic={total:item.semantic.length,attempted:0,correct:0};for(const {l,q} of item.semantic){const e=semanticEvidence(l,q);if(e)semantic.attempted++;if([1,2].includes(e))semantic.correct++;}
 const phrase={total:item.phrase.length,current:0,ever:0,attempted:0};for(const {l,q} of item.phrase){const p=readingRecord(l),st=productionStatus(l,q);if(st||p['ph:'+q.id]||p['pb:'+q.id])phrase.attempted++;if([1,2].includes(st))phrase.current++;if(p['pb:'+q.id]===1||[1,2].includes(st))phrase.ever++;}
 const delayed={total:0,matched:0,due:0,lastWeak:0};for(const x of item.delayed){const p=readingRecord(x.l);delayed.total+=x.variants.length;delayed.matched+=delayedContextCount(x,p);if(delayedDue(x))delayed.due++;if(['revealed','unmatched'].includes(p['dr:'+x.q.id]))delayed.lastWeak++;}
 const units=sensesByWord.get(word)||[],sense={total:units.length,recognition:0,expression:0};for(const u of units){if(senseProgress[u.id]?.lastResult==='correct')sense.recognition++;if(expressionProgress[u.id]?.lastResult==='correct')sense.expression++;}
 // Open the exact exercise; do not imply that a drill exists if none does.
 const unfinishedSemantic=item.semantic.find(({l,q})=>![1,2].includes(semanticEvidence(l,q)));
 const unfinishedPhrase=item.phrase.find(({l,q})=>{const p=readingRecord(l);return p['pb:'+q.id]!==1&&![1,2].includes(productionStatus(l,q));});
 const action=unfinishedSemantic?{kind:'semantic',index:readingLessons.indexOf(unfinishedSemantic.l),id:unfinishedSemantic.q.id}:unfinishedPhrase?{kind:'phrase',index:readingLessons.indexOf(unfinishedPhrase.l),id:unfinishedPhrase.q.id}:null;
 return {semantic,phrase,delayed,sense,action};
}
// Linked study routes: derive from the existing exercise indexes and records, never persist a composite score.
function wordPathSnapshot(word){
 const context=readingContextSnapshot(word),skills=readingSkillSnapshot(word),index=readingSkillIndex.get(word)||{semantic:[],phrase:[],delayed:[]};
 const actions={};
 const sem=index.semantic.find(({l,q})=>![1,2].includes(semanticEvidence(l,q)));
 const phrase=index.phrase.find(({l,q})=>readingRecord(l)['pb:'+q.id]!==1&&![1,2].includes(productionStatus(l,q)));
 for(const [kind,x] of [['semantic',sem],['phrase',phrase]])if(x)actions[kind]={index:readingLessons.indexOf(x.l),id:x.q.id};
 const now=Date.now(),units=sensesByWord.get(word)||[],sense={};
 for(const [mode,records] of [['recognition',senseProgress],['expression',expressionProgress]]){
  const due=orderedDue(units.filter(u=>senseDue(u,now,records)),'sense-'+mode,u=>records[u.id],u=>u.id,now),fresh=units.filter(u=>!records[u.id]);
  sense[mode]={due:due.length,fresh:fresh.length,next:(due[0]||fresh[0])?.id||null};
 }
 return {context,skills,actions,sense,delayed:index.delayed.filter(x=>delayedDue(x,now)),courses:readingByWord.get(word)||[],families:familyByWord.get(word)||[],guides:(EDITORIAL.academic_expressions||[]).filter(g=>g.words.split(' ').includes(word)),networks:networksByWord.get(word)||[]};
}
function wordPathContent(word,surface){
 const x=wordPathSnapshot(word),c=x.context,k=x.skills,buttons=[];
 const add=(kind,label)=>buttons.push(`<button type="button" class="lex-return-action" data-word-path="${kind}" data-path-word="${escapeHTML(word)}">${escapeHTML(label)} →</button>`);
 if(c.total){if(c.contextAction)add('context',`语境填空 · ${c.passed}/${c.total}`);else add('course','回到首学课程');}
 if(x.actions.semantic)add('semantic',`语义辨析 · ${k.semantic.correct}/${k.semantic.total}`);
 if(x.actions.phrase)add('phrase',`主动短语 · ${k.phrase.ever}/${k.phrase.total}`);
 if(x.delayed.length)add('delayed',`延迟表达 · ${x.delayed.length} 道到期`);
 if(surface!=='sense'&&k.sense.total){for(const [mode,label] of [['recognition','义项识别'],['expression','义项表达']]){const st=x.sense[mode];add('sense-'+mode,`${label} · ${st.due+st.fresh?st.due+st.fresh+' 待练':'查看义项'}`);}}
 if(x.guides.length)add('academic',`表达与构式 · ${x.guides.length} 组`);
 if(!buttons.length)return '';
 return `<p class="text-sub text-sm">从已有记录选择具体练习；各项证据独立，不合并为掌握率。</p><div class="flex flex-wrap items-center gap-2">${buttons.join('')}</div>`;
}
// Q17: keep curated relation categories independent; no inferred synonymy.
let wordChoiceRelationIndex;
function wordChoiceRelations(word){
 if(!wordChoiceRelationIndex){wordChoiceRelationIndex=new Map();readingLessons.forEach((l,index)=>semanticQuestions(l).forEach((q,i)=>{for(const w of new Set([q.word,...(q.options||[])].filter(w=>lookup.has(w)))){if(!wordChoiceRelationIndex.has(w))wordChoiceRelationIndex.set(w,[]);wordChoiceRelationIndex.get(w).push({id:JSON.stringify([index,q.id]),label:`第 ${index+1} 课 · 辨析 ${i+1}`,index,question:q.id});}}));}
 return wordChoiceRelationIndex.get(word)||[];
}
function wordRelationSnapshot(word){
 if(!lookup.has(word))return [];
 const unique=(items,key)=>[...new Map(items.map(x=>[key(x),x])).values()];
 const group=(kind,label,items)=>({kind,label,items:unique(items,x=>x.id)});
 const roots=(rootsByWord.get(word)||[]).filter(r=>rootMembers.get(r.id)?.includes(word)).map(r=>({id:r.id,label:(rootsSection?.rootPretty(r)||r.id)+' · '+r.meaning}));
 const families=(familyByWord.get(word)||[]).map(g=>({id:g.id,label:g.title}));
 const concepts=(SEMANTIC_BY_WORD.get(word)||[]).map(g=>({id:g.id,label:g.name+' · '+({similar:'意义相近',contrast:'对照关系',topic:'专题关联'}[g.type]||'语义关联')}));
 const topics=(atlasByWord.get(word)||[]).map(t=>({id:t.id,label:t.name}));
 const networks=(networksByWord.get(word)||[]).map(g=>({id:g.id,label:g.title}));
 const pairs=(contrastsByWord.get(word)||[]).map(p=>{const other=p.a===word?p.b:p.a;return {id:[p.a,p.b].sort().join('|'),label:other+' · '+p.label,other,note:p.note,examples:[p.exampleA,p.exampleB]}});
 return [group('root','构词关联 · 不等同于同义',roots),group('family','精编词族与改写',families),group('pair','易混词对照',pairs),group('concept','语义关系组',concepts),group('topic','概念专题',topics),group('network','课程语义网络',networks),group('choice','课内辨析题 · 涉及本词',wordChoiceRelations(word))].filter(g=>g.items.length);
}
function wordRelationMarkup(word){
 const groups=wordRelationSnapshot(word);if(!groups.length)return '';
 const btn=(kind,x)=>`<button type="button" class="lex-return-action text-left" data-relation-kind="${kind}" data-relation-id="${escapeHTML(x.id)}" data-relation-word="${escapeHTML(word)}">${escapeHTML(x.label)} ↗</button>`;
 return `<details class="lex-original-meaning" data-word-relations="${escapeHTML(word)}"><summary>词汇关系与辨析 · ${groups.length} 类 / ${groups.reduce((n,g)=>n+g.items.length,0)} 项</summary><div class="grid gap-3 min-w-0"><p class="text-sub text-sm">词级关系并非适用于每个义项；同根、同主题或易混不代表同义。辨析题可能包含本词作为选项，不表示同义或正确答案。</p>${groups.map(g=>`<div class="grid gap-2 min-w-0" data-relation-group="${g.kind}"><div class="minor-title">${escapeHTML(g.label)} · ${g.items.length}</div>${g.kind==='pair'?g.items.map(x=>`<details class="lex-original-meaning" data-relation-pair="${escapeHTML(x.id)}"><summary>${escapeHTML(x.label)}</summary><div class="grid gap-2 min-w-0"><p class="text-sm">${escapeHTML(x.note)}</p>${x.examples.filter(Boolean).map(e=>`<p lang="en" class="reading-collocation">${escapeHTML(e)}</p>`).join('')}<div class="flex flex-wrap items-center gap-2">${btn('pair', {...x,label:'查看 '+x.other+' 词条'})}</div></div></details>`).join(''):`<div class="flex flex-wrap items-center gap-2">${g.items.map(x=>btn(g.kind,x)).join('')}</div>`}</div>`).join('')}</div></details>`;
}
function openWordRelation(word,kind,id){
 const item=wordRelationSnapshot(word).find(g=>g.kind===kind)?.items.find(x=>x.id===id);if(!item)return false;
 if(kind==='root')openRoot(id);
 else if(kind==='family')familyDirectoryOpen(id);
 else if(kind==='pair')openLinkedWord(item.other);
 else if(kind==='concept')openSemantic(id);
 else if(kind==='topic')openAtlasTopic(id);
 else if(kind==='network')openCourseNetwork(id);
 else if(kind==='choice'){if(section!=='reading')navigate('reading');openReadingSkill({dataset:{readingSkillIndex:String(item.index),readingSkillId:item.question,readingSkill:'semantic'}});}
 else return false;
 return true;
}
function wordPathPanel(word,surface){
 const html=wordPathContent(word,surface),relations=wordRelationMarkup(word),senseLinks=surface==='sense'?'':senseRelationWordMarkup(word);if(!html&&!relations&&!senseLinks)return '';
 return `<section class="reading-word-detail" data-surface="inset" aria-label="关联学习" data-word-path-panel="${escapeHTML(word)}" data-path-surface="${surface}"><div class="minor-title">关联学习</div><div data-word-path-content>${html}</div>${senseLinks}${relations}</section>`;
}
function refreshWordPath(host){if(!host)return;const panel=host.querySelector('[data-word-path-panel]');if(!panel)return;const content=panel.querySelector('[data-word-path-content]'),html=wordPathContent(panel.dataset.wordPathPanel,panel.dataset.pathSurface);if(content.innerHTML!==html){if(readingDetailSnapshot?.host===host)readingDetailSnapshot.html=null;const focused=document.activeElement?.dataset.wordPath;content.innerHTML=html;if(focused)content.querySelector(`[data-word-path="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});}}
function installWordPaths(){document.addEventListener('click',e=>{
 const comparison=e.target.closest('[data-word-comparisons]');if(comparison){openWordComparisons(comparison.dataset.wordComparisons);return;}
 const drill=e.target.closest('[data-relation-drill-answer],[data-relation-drill-action]');if(drill){handleRelationDrill(drill);return;}
 const sr=e.target.closest('[data-sense-relation-target]');if(sr){openSenseRelation(sr.dataset.senseRelationTarget,sr.dataset.senseRelationSource,sr.dataset.senseRelationWordSource);return;}
 const relation=e.target.closest('[data-relation-kind]');if(relation){openWordRelation(relation.dataset.relationWord,relation.dataset.relationKind,relation.dataset.relationId);return;}
 const b=e.target.closest('[data-word-path]');if(!b)return;
 const word=b.dataset.pathWord,kind=b.dataset.wordPath;if(!lookup.has(word))return;
 const x=wordPathSnapshot(word);
 if(kind==='context'&&x.context.contextAction){const a=x.context.contextAction;if(section!=='reading')navigate('reading');openReadingContext({dataset:{readingContextIndex:String(a.index),readingContextWord:word,readingContextRecap:a.recap?'1':'0'}});return;}
 if(kind==='course'&&x.courses.length){openWordCourse(x.courses[0].index,word);return;}
 if((kind==='semantic'||kind==='phrase')&&x.actions[kind]){const a=x.actions[kind];if(section!=='reading')navigate('reading');openReadingSkill({dataset:{readingSkillIndex:String(a.index),readingSkillId:a.id,readingSkill:kind}});return;}
 if(kind==='delayed'&&x.delayed.length){if(section!=='reading')navigate('reading');delayedLaunch(x.delayed);return;}
 if(kind==='sense-recognition'||kind==='sense-expression'){
  const mode=kind.slice(6),a=x.sense[mode];if(!x.skills.sense.total)return;senseWord=word;senseMode=mode;$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;senseListLimit=24;navigate('senses');if(a.next)senseStartUnit(a.next);else $('sense-word-heading').scrollIntoView({block:'start',behavior:'instant'});return;
 }
 if(kind==='academic'&&x.guides.length){navigate('learner');if(x.guides.length===1){acGuide(x.guides[0].id);}else{setLearnTab('academic');const input=$('learner-search');input.value=word;input.dispatchEvent(new Event('input',{bubbles:true}));$('learner-list-pane').scrollIntoView({block:'start',behavior:'instant'});}return;}
});}
function readingSkillLabel(k){return k.total?`${k.correct} / ${k.total} 最近答对`:'暂无专门题目'}
function readingSkillMarkup(x){const {semantic,phrase,delayed,sense}=x.skills;return `<div class="grid grid-cols-2 gap-2 mt-3"><div><span class="text-sub text-sm">语义辨析</span><p class="text-ink text-sm">${readingSkillLabel(semantic)}</p></div><div><span class="text-sub text-sm">课内短语</span><p class="text-ink text-sm">${phrase.total?`${phrase.ever} / ${phrase.total} 曾无提示匹配 · 本轮 ${phrase.current}`:'暂无专门题目'}</p></div><div><span class="text-sub text-sm">延迟短语</span><p class="text-ink text-sm">${delayed.total?`${delayed.matched} / ${delayed.total} 曾匹配 · ${delayed.due} 题到期${delayed.lastWeak?' · 最近需巩固 '+delayed.lastWeak+' 题':''}`:'暂无专门题目'}</p></div><div><span class="text-sub text-sm">独立义项</span><p class="text-ink text-sm">${sense.total?`识别 ${sense.recognition} / ${sense.total} · 表达 ${sense.expression} / ${sense.total}（最近答对）`:'暂无专门义项题'}</p></div></div>`;}
function readingContextOverview(now=Date.now()){
 // Array.map passes an index as its second argument: always pass the shared timestamp explicitly.
 const entries=[...readingCurriculumTargets].map(word=>readingContextSnapshot(word,now)),counts={untried:0,weak:0,single:0,multiple:0},suggestions=new Map();
 for(const x of entries){counts[x.state]++;
  if(x.state==='untried')continue;
  const next=x.opportunities.sort((a,b)=>Number(a.result===3)-Number(b.result===3)||a.index-b.index)[0];if(!next)continue;
  const old=suggestions.get(next.index)||{index:next.index,weak:0,single:0,multiple:0,revealed:0};old[x.state]++;if(next.result===3)old.revealed++;suggestions.set(next.index,old);
 }
 return {entries,counts,suggestions:[...suggestions.values()].sort((a,b)=>b.weak-a.weak||b.single-a.single||b.multiple-a.multiple||a.index-b.index).slice(0,3)};
}
function readingCueEvidence(){
 const fresh=()=>({context:0,en:0,zh:0,unknown:0}),first=fresh(),recap=fresh();
 const add=(counts,code)=>counts[code===1?'context':code===2?'en':code===3?'zh':'unknown']++;
 // Only saved lesson records can contribute cue evidence; ignore unknown imported IDs.
 for(const id of Object.keys(readingProgress)){const l=contextEventLessons.get(id);if(!l)continue;const p=readingRecord(l);for(const [i] of l.exercises.entries())if(p['q'+i]===1)add(first,p['fcue'+i]);for(const w of l.recap)if([1,2].includes(Number(p['re:'+w])))add(recap,p['rcue:'+w]);}
 return {first,recap};
}
function renderReadingCueEvidence(){
 if(!$('reading-cue-evidence-details').open)return;
 const ce=readingCueEvidence(),cueLine=c=>`仅语境 ${c.context} 题 · 英文 ${c.en} 题 · 中文 ${c.zh} 题 · 未分类 ${c.unknown} 题`;
 $('reading-first-cue-evidence-summary').textContent=cueLine(ce.first);$('reading-cue-evidence-summary').textContent=cueLine(ce.recap);
}
function renderReadingContextRows(entries=null,now=Date.now()){
 if(!$('reading-context-evidence-details').open)return;
 const l=readingLessons[readingIndex],current=[...new Set([...l.targets,...l.recap])].filter(w=>readingCurriculumTargets.has(w)),host=$('reading-context-evidence-rows');
 const index=entries?new Map(entries.filter(x=>current.includes(x.word)).map(x=>[x.word,x])):null;
 const rows=current.map(w=>({... (index?.get(w)||readingContextSnapshot(w,now)),skills:readingSkillSnapshot(w)}));
 const stamp=JSON.stringify([l.id,rows.map(({word,passed,total,state,recognition,production,skills,contextAction})=>({word,passed,total,state,recognition,production,skills,contextAction}))]);
 if(host.dataset.snapshot===stamp)return;
 host.innerHTML=rows.map(x=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><div class="reading-meta"><strong lang="en">${escapeHTML(x.word)}</strong><span class="text-sub text-sm tabular-nums">${x.passed} / ${x.total} 语境</span></div><p class="text-sub text-sm">${readingContextLabels[x.state]} · 闪卡识别${x.recognition?'有记录':'未评分'} · 主动回忆${x.production?'有记录':'未评分'}</p>${readingSkillMarkup(x)}${x.contextAction?`<div class="reading-actions"><button type="button" class="lex-return-action" data-reading-context-word="${escapeHTML(x.word)}" data-reading-context-index="${x.contextAction.index}" data-reading-context-recap="${x.contextAction.recap?'1':'0'}">${x.contextAction.result===3?'重练已看答案的填空':'练习语境填空'} · 第 ${x.contextAction.index+1} 课 →</button></div>`:''}${x.skills.action?`<div class="reading-actions"><button type="button" class="lex-return-action" data-reading-skill="${x.skills.action.kind}" data-reading-skill-index="${x.skills.action.index}" data-reading-skill-id="${escapeHTML(x.skills.action.id)}">${x.skills.action.kind==='semantic'?'练习语义辨析':'练习主动短语'} →</button></div>`:''}</div>`).join('');
 host.dataset.snapshot=stamp;
}
function renderReadingContextEvidence(){
 refreshWordPath($('reading-word-detail'));refreshReadingContextSensePanel();renderReadingCueEvidence();
 const now=Date.now(),{entries,counts,suggestions}=readingContextOverview(now);
 $('reading-context-evidence-total').textContent=`${entries.length} 个目标词`;
 const c=readingPlannedRecapCoverage;$('reading-planned-recap-coverage').textContent=`教材复现机会（不含初学题）：至少 2 个不同题干 ${c.two} / ${c.total} · 至少 3 个 ${c.three} / ${c.total}。非实际掌握率。`;
 const summary=$('reading-context-evidence-summary'),summaryStamp=JSON.stringify(counts);
 if(summary.dataset.snapshot!==summaryStamp){
 $('reading-context-evidence-summary').innerHTML=Object.entries(readingContextLabels).map(([k,label])=>`<div class="rounded-lg bg-wash p-3 min-w-0"><span class="text-sub text-sm">${label}</span><div class="text-ink text-xl font-semibold tabular-nums">${counts[k]}</div></div>`).join('');
 summary.dataset.snapshot=summaryStamp;}
 const next=$('reading-context-suggestions'),nextStamp=JSON.stringify(suggestions);
 if(next.dataset.snapshot!==nextStamp){
 $('reading-context-suggestions').innerHTML=suggestions.length?suggestions.map(x=>`<div class="reading-word-detail" data-surface="inset"><div class="reading-meta"><strong>第 ${x.index+1} 课</strong><span class="text-sub text-sm">${[x.weak?x.weak+' 个需巩固':'',x.single?x.single+' 个仅单语境':'',x.multiple?x.multiple+' 个继续复现':'',x.revealed?x.revealed+' 题曾看答案':''].filter(Boolean).join(' · ')}</span></div><p class="text-ink text-sm">${escapeHTML(readingLessons[x.index].topic)}</p><button type="button" class="lex-return-action" data-reading-context-lesson="${x.index}" data-reading-index="${x.index}">打开回练课程</button></div>`).join(''):'<p class="text-sub text-sm">暂无可推荐的回练语境；可继续当前课程或重练旧题。</p>';
 next.dataset.snapshot=nextStamp;}
 renderReadingContextRows(entries,now);
}
function installReadingEvidenceDetails(){
 const cue=$('reading-cue-evidence-details'),rows=$('reading-context-evidence-details');
 cue.addEventListener('toggle',()=>{if(cue.open)renderReadingCueEvidence()});
 rows.addEventListener('toggle',()=>{if(rows.open)renderReadingContextRows()});
}
function renderReadingCoverage(){
 const targetCount=readingCurriculumTargets.size,cache=new Map();$('reading-coverage-total').textContent=targetCount+' 个目标词';
 for(const g of readingCoverageGroups){const evidence=g.targets.filter(w=>{if(!cache.has(w)){const [l,i]=readingTargetSource.get(w);cache.set(w,[1,2,5].includes(readingEvidence(l,i)));}return cache.get(w)}).length;$('reading-coverage-'+g.id).textContent=`${g.targets.length} / ${g.total}`;$('reading-evidence-'+g.id).textContent=`独立填空 ${evidence} / ${g.targets.length}`;}
}
// Reading feedback: a voluntary, lesson-scoped self-report, not assessment evidence.
const readingFeedbackLabels={1:'轻松',2:'适中',3:'困难'};
const readingUnknownLabels={0:'0 个',1:'1–5 个',2:'6–10 个',3:'11 个以上'};
function readingFeedback(l){const p=readingRecord(l);return {level:[1,2,3].includes(p.rfLevel)?p.rfLevel:null,unknown:[0,1,2,3].includes(p.rfUnknown)?p.rfUnknown:null,at:Number.isFinite(p.rfAt)&&p.rfAt>0?p.rfAt:0,levelAt:Number.isFinite(p.rfLevelAt)&&p.rfLevelAt>=0?p.rfLevelAt:Number.isFinite(p.rfAt)&&p.rfAt>0?p.rfAt:0}}
function readingFeedbackSuggestion(l){
 const f=readingFeedback(l);if(!f.level)return null;
 const words=readingPassageLength(l),eligible=readingLessons.map((x,i)=>({x,i,n:readingPassageLength(x)})).filter(({x,n})=>x.id!==l.id&&x.review_only&&!readingEverFinished(x)&&x.recap.length&&x.recap.every(w=>{const src=readingTargetSource.get(w);if(!src)return false;const p=readingRecord(src[0]);return p['q'+src[1]]===1||[1,2,5].includes(p['e'+src[1]])})&&(f.level===3?n<words:f.level===1?n>words:true));
 eligible.sort((a,b)=>f.level===3?a.n-b.n||a.x.recap.length-b.x.recap.length||a.i-b.i:f.level===1?Math.abs(a.n-words)-Math.abs(b.n-words)||a.i-b.i:Math.abs(a.n-words)-Math.abs(b.n-words)||a.i-b.i);
 return eligible[0]||null;
}
// Derived latest-per-lesson feedback overview. No additional persistence or proficiency score.
function readingFeedbackOverview(){
 const records=readingLessons.map((l,i)=>({i,l,f:readingFeedback(l),words:readingPassageLength(l)})).filter(({f})=>f.level!==null||f.unknown!==null);
 const count=(arr,key,values)=>values.map(v=>arr.filter(r=>r.f[key]===v).length);
 const summarize=arr=>({total:arr.length,levels:count(arr,'level',[1,2,3]),unknown:count(arr,'unknown',[0,1,2,3])});
 const groups=[records.filter(r=>r.words<100),records.filter(r=>r.words>=100&&r.words<180),records.filter(r=>r.words>=180)];
 const recent=records.slice().sort((a,b)=>b.f.at-a.f.at||a.i-b.i).slice(0,8);
 return {...summarize(records),bands:groups.map(summarize),recent};
}
function renderReadingFeedbackOverview(){
 const panel=$('reading-feedback-overview'),host=$('reading-feedback-overview-content');if(!panel.open){$('reading-feedback-overview-count').textContent=`${readingLessons.filter(l=>{const f=readingFeedback(l);return f.level!==null||f.unknown!==null}).length} / ${readingLessons.length} 课`;return;}const data=readingFeedbackOverview(),stamp=JSON.stringify([data.total,data.levels,data.unknown,data.bands,data.recent.map(({i,f,words})=>[i,f,words])]);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;host.replaceChildren();
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 const sum=a=>a.reduce((x,y)=>x+y,0);const line=(label,counts,labels)=>`${label}（${sum(counts)} 课）：`+labels.map((v,i)=>`${v}：${counts[i]}`).join(' · ');
 $('reading-feedback-overview-count').textContent=`${data.total} / ${readingLessons.length} 课`;
 if(!data.total){host.append(el('p','text-sub text-sm','暂无阅读反馈。为任意课程记录难度或自估陌生词数后，即可在此查看汇总。'));return}
 host.append(el('p','text-sm text-ink',line('实际难度',data.levels,Object.values(readingFeedbackLabels))),el('p','text-sm text-ink',line('自估陌生词',data.unknown,Object.values(readingUnknownLabels))));
 const bands=el('div','grid gap-2');for(const [i,name] of ['短篇（少于 100 词）','中篇（100–179 词）','长篇（≥180 词）'].entries()){
  const b=data.bands[i],row=el('div','reading-word-detail');row.append(el('div','minor-title',`${name} · ${b.total} 课有反馈`),el('p','text-sub text-sm',sum(b.levels)?line('难度',b.levels,Object.values(readingFeedbackLabels)):'暂无难度评价'),el('p','text-sub text-sm',sum(b.unknown)?line('生词',b.unknown,Object.values(readingUnknownLabels)):'暂无生词数评价'));bands.append(row);
 }host.append(bands,el('div','minor-title','最近更新的课程（最多 8 课）'));
 const recent=el('div','grid gap-2');for(const {i,l,f,words} of data.recent){const row=el('div','reading-word-detail'),button=el('button','lex-return-action',`第 ${i+1} 课 · ${l.title}`);button.type='button';button.dataset.readingFeedbackHistory=String(i);const date=f.at>0&&f.at<=8640000000000000?new Date(f.at).toLocaleDateString():'未记录日期';row.append(button,el('p','text-sub text-sm',`${date} · ${words} 词 · ${f.level===null?'未评难度':readingFeedbackLabels[f.level]} · ${f.unknown===null?'未报生词数':readingUnknownLabels[f.unknown]}`));recent.append(row)}host.append(recent);
}
function renderReadingFeedback(){renderReadingFeedbackOverview();const panel=$('reading-feedback-panel');if(!panel.open)return;const l=readingLessons[readingIndex],f=readingFeedback(l),suggestion=readingFeedbackSuggestion(l);for(const b of $('reading-feedback-panel').querySelectorAll('[data-reading-feedback-level]')){const v=Number(b.dataset.readingFeedbackLevel),on=v===f.level;b.setAttribute('aria-pressed',String(on));b.textContent=(on?'✓ ':'')+readingFeedbackLabels[v]}for(const b of $('reading-feedback-panel').querySelectorAll('[data-reading-feedback-unknown]')){const v=Number(b.dataset.readingFeedbackUnknown),on=v===f.unknown;b.setAttribute('aria-pressed',String(on));b.textContent=(on?'✓ ':'')+readingUnknownLabels[v]}$('reading-feedback-clear').parentElement.hidden=f.level===null&&f.unknown===null;$('reading-feedback-state').textContent=f.level===null&&f.unknown===null?'暂无反馈（可跳过）。':`已保存：${f.level===null?'未评难度':readingFeedbackLabels[f.level]} · ${f.unknown===null?'未报生词数':'自估生词 '+readingUnknownLabels[f.unknown]}`;const next=$('reading-feedback-suggestion'),button=$('reading-feedback-open');button.parentElement.hidden=!suggestion;button.disabled=!suggestion;if(suggestion){button.dataset.readingFeedbackIndex=String(suggestion.i);next.textContent=`可选回练：第 ${suggestion.i+1} 课 · ${suggestion.x.title}（${suggestion.n} 词，${suggestion.x.recap.length} 个复现词）。仅选初次填空已有独立答对记录的词。`}else{delete button.dataset.readingFeedbackIndex;next.textContent=f.level===null?'评价难度后，可获得基于篇幅和已练词的可选回练建议。':'暂无满足条件的未完成复习课；可继续原有课程或使用目录筛选。'} }
function saveReadingFeedback(field,value){const l=readingLessons[readingIndex],p={...readingRecord(l)};if(field==='clear'){delete p.rfLevel;delete p.rfUnknown;delete p.rfAt;delete p.rfLevelAt}else if(field==='rfLevel'&&[1,2,3].includes(value)||field==='rfUnknown'&&[0,1,2,3].includes(value)){const now=Date.now();if(field==='rfLevel')p.rfLevelAt=now;else if([1,2,3].includes(p.rfLevel)&&!Number.isFinite(p.rfLevelAt))p.rfLevelAt=readingFeedback(l).levelAt||0;p[field]=value;p.rfAt=now}else return;const updated={...readingProgress};if(Object.keys(p).length)updated[l.id]=p;else delete updated[l.id];try{localStorage.setItem(READING_KEY,JSON.stringify(updated))}catch(e){toast('阅读反馈未能保存，请检查本地存储');return}readingProgress=updated;renderReadingFeedback();renderReadingPassageEvidence();renderPersonalReading()}
function installReadingFeedback(){for(const id of ['reading-feedback-overview','reading-feedback-panel']){const panel=$(id);panel.addEventListener('toggle',()=>{if(panel.open)renderReadingFeedback()});}$('reading-feedback-overview').addEventListener('click',e=>{const b=e.target.closest('[data-reading-feedback-history]');if(!b)return;const i=Number(b.dataset.readingFeedbackHistory);if(Number.isInteger(i)&&i>=0&&i<readingLessons.length){selectReading(i);const panel=$('reading-feedback-panel');panel.open=true;panel.querySelector('summary').focus();}});$('reading-feedback-panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.readingFeedbackLevel!==undefined)saveReadingFeedback('rfLevel',Number(b.dataset.readingFeedbackLevel));else if(b.dataset.readingFeedbackUnknown!==undefined)saveReadingFeedback('rfUnknown',Number(b.dataset.readingFeedbackUnknown));else if(b.id==='reading-feedback-clear'){saveReadingFeedback('clear');$('reading-feedback-panel').querySelector('[data-reading-feedback-level]').focus({preventScroll:true})}else if(b.id==='reading-feedback-open'){const suggestion=readingFeedbackSuggestion(readingLessons[readingIndex]);if(suggestion)selectReading(suggestion.i)}})}
function readingRecommendationUI(){renderReadingSource();renderPersonalReading();renderReadingMixedPreview();renderReadingFeedback();renderReadingPassageEvidence();renderReadingCoverage();renderReadingContextEvidence();const l=readingLessons[readingIndex],plan=readingPlan(),items=readingWords(l),n=items.length;const count=mode=>items.filter(w=>directionRecord(w,mode).seen).length;$('reading-rec-count').textContent=`${count('recognition')} / ${n}`;$('reading-prod-count').textContent=`${count('production')} / ${n}`;$('reading-context-count').textContent=`${l.review_only?readingScore(l):l.targets.filter((w,i)=>[1,2,5].includes(readingEvidence(l,i))).length} / ${n}`;const next=plan.next<0?'所有课程均已完成至少一轮练习。':`建议继续第 ${plan.next+1} 课：${readingLessons[plan.next].topic}。`;$('reading-recommendation').textContent=next+(plan.items.length?` 待练：${plan.items.map(x=>x.word).join('、')}（${plan.mode==='production'?'中 → 英':'英 → 释义'}）。`:' 暂无基于已有记录推荐的待练词。');$('reading-recommended').disabled=plan.next<0;$('reading-weak-review').disabled=!plan.items.length;renderReadingNextAction();}
function startReadingWeakReview(){const plan=readingPlan();if(!plan.items.length||!confirmStudyRestart())return;atlasPracticeSet=new Set(plan.items.map(x=>x.word));atlasPracticeName='阅读 · 待练词';practiceCollectionId='';readingReview=true;rootSyncSelect('practice-direction',plan.mode);navigate('study',false,'',true)}
// Only choose a next action; never write scores, start a review round automatically, or change due dates.
// Ephemeral view only. Existing forms remain the sole owners of answers and scoring.
let readingFocus=null;
const readingFocusHidden=new Set();
function readingFocusPending(l=readingLessons[readingIndex]){
 const p=readingRecord(l),out=[];
 for(const [i,q] of l.exercises.entries())if(![1,2].includes(p['q'+i]))out.push({kind:'cloze',index:i});
 for(const w of l.recap)if(readingRecapQuestion(l,w)&&![1,2,3].includes(Number(p['re:'+w])))out.push({kind:'recap',word:w});
 for(const [i,q] of productionQuestions(l).entries())if(![1,2,3,5].includes(productionStatus(l,q)))out.push({kind:'production',index:i});
 return out;
}
// Use only uncompleted recap contexts for words with an actual cloze history.
// Keep the queue ephemeral; do not reset a revealed answer, duplicate scores, or change due dates.
function readingMixedQueue(scope=$('reading-mixed-scope').value){
 const type=$('reading-mixed-types').value;if(['combined','semantic','production'].includes(type))return readingCombinedQueue(scope,type);
 const states={weak:0,single:1,multiple:2},pool=[];
 for(const word of readingCurriculumTargets){
  const snap=readingContextSnapshot(word);if(!snap.attempted)continue;
  const options=snap.opportunities.filter(x=>[0,4].includes(Number(readingRecord(x.l)['re:'+word])||0)&&readingRecapQuestion(x.l,word)&&(scope!=='reviewed'||!!readingEnglishRecapClue(x.l,word)));
  if(options.length)pool.push({word,state:snap.state,passed:snap.passed,options});
 }
 pool.sort((a,b)=>(states[a.state]??3)-(states[b.state]??3)||a.passed-b.passed);
 const used=new Map(),queue=[];
 for(const x of pool.slice(0,8)){
  const options=[...x.options].sort((a,b)=>Number(b.result===4)-Number(a.result===4)||(used.get(a.index)||0)-(used.get(b.index)||0)||a.index-b.index);
  const q=options[0];used.set(q.index,(used.get(q.index)||0)+1);queue.push({kind:'recap',word:x.word,lesson:q.index});
 }
 return queue;
}
// Optional mixed skills: retain native question IDs and choose at most one task per word.
// A balanced rotation chooses the highest priority candidate of each available type.
function readingCombinedQueue(scope,type='combined'){
 const states={weak:0,single:1,multiple:2},pool=[],usedWords=new Set(),usedLessons=new Map(),queue=[];
 const snapshots=new Map();for(const word of readingCurriculumTargets){const snap=readingContextSnapshot(word);if(!snap.attempted)continue;snapshots.set(word,snap);
  for(const x of snap.opportunities)if([0,4].includes(Number(readingRecord(x.l)['re:'+word])||0)&&readingRecapQuestion(x.l,word)&&(scope!=='reviewed'||readingEnglishRecapClue(x.l,word)))pool.push({kind:'recap',word,lesson:x.index,retry:x.result===4});
 }
 for(const [lesson,l] of readingLessons.entries()){
  for(const [index,q] of semanticQuestions(l).entries())if(snapshots.has(q.word)&&[0,4].includes(semanticState(l,q)))pool.push({kind:'semantic',word:q.word,lesson,index,retry:semanticState(l,q)===4});
  for(const [index,q] of productionQuestions(l).entries())if(q.concept&&snapshots.has(q.word)&&[0,4].includes(productionStatus(l,q)))pool.push({kind:'production',word:q.word,lesson,index,retry:productionStatus(l,q)===4});
 }
 const types=['recap','semantic','production'];
 for(let i=0;i<8;i++){
  const remaining=pool.filter(x=>!usedWords.has(x.word)&&(type==='combined'||x.kind===type));if(!remaining.length)break;
  const ranked=remaining.sort((a,b)=>(states[snapshots.get(a.word).state]??3)-(states[snapshots.get(b.word).state]??3)||Number(b.retry)-Number(a.retry)||snapshots.get(a.word).passed-snapshots.get(b.word).passed||(usedLessons.get(a.lesson)||0)-(usedLessons.get(b.lesson)||0)||a.lesson-b.lesson);
  const x=ranked.find(x=>x.kind===types[i%3])||ranked[0];usedWords.add(x.word);usedLessons.set(x.lesson,(usedLessons.get(x.lesson)||0)+1);const {retry,...q}=x;queue.push(q);
 }return queue;
}
// Preview only the actual next queue; evidence is per distinct word, never a mastery score.
function readingMixedPreview(queue=readingMixedQueue()){
 const recaps=queue.filter(q=>q.kind==='recap'),words=new Set(recaps.map(q=>q.word)),lessAssisted=new Set();
 const available=recaps.filter(q=>!!readingEnglishRecapClue(readingLessons[q.lesson],q.word)).length;
 for(const l of readingLessons){const p=readingRecord(l);for(const w of l.recap){if(words.has(w)&&[1,2].includes(Number(p['re:'+w]))&&[1,2].includes(p['rcue:'+w]))lessAssisted.add(w);}}
 const n=recaps.length,ready=lessAssisted.size;
 const mode=!n?null:ready>=3&&ready*2>=n?'context':available===n?'en':available*2>=n?'en':'zh';
 return {n,available,ready,mode};
}
// Count actual active stems (including legacy stems selected by restored learning records), not distinct dictionary headwords.
function readingMixedClueCoverage(){let total=0,available=0;for(const l of readingLessons)for(const w of l.recap){if(!readingRecapQuestion(l,w))continue;total++;if(readingEnglishRecapClue(l,w))available++;}return {total,available};}
function renderReadingMixedPreview(){
 const settings=$('reading-mixed-settings');if(!settings.open||readingFocus)return;
 const queue=readingMixedQueue(),{n,available,ready,mode}=readingMixedPreview(queue);
 const restricted=$('reading-mixed-scope').value==='reviewed';
 const coverage=readingMixedClueCoverage();
 $('reading-mixed-coverage').textContent=`教材当前题干：${coverage.available} / ${coverage.total} 道复现题有英文线索。`+(coverage.total&&coverage.available===coverage.total?' 当前全部语境均支持英文线索，无需额外筛选。':'');
 if(['combined','semantic','production'].includes($('reading-mixed-types').value)){const sem=queue.filter(q=>q.kind==='semantic').length,phrase=queue.filter(q=>q.kind==='production').length;$('reading-mixed-preview').textContent=!queue.length?'当前题型暂无可练题；可切换训练题型，或先尝试新词填空。':`本轮预计 ${queue.length} 题：语境填空 ${n}，语义辨析 ${sem}，英文短语 ${phrase}。${n?`填空中 ${available} 题有英文线索，${ready} 个词已有较少辅助答对记录；建议${mode==='context'?'仅语境':mode==='en'?'英文线索':'中文线索'}。`:''} 辨析题保留选项，短语题保留英文概念线索；三类证据分别保存。`;return;}
 $('reading-mixed-preview').textContent=!n?(restricted?'此范围暂无可练题；可改用全部可练语境。':'暂无可选回忆题。先尝试新词填空。'):`本轮预计 ${n} 题，其中 ${available} 题有英文线索；${ready} 个词已有英文辅助或仅语境答对记录。`+(mode==='context'?' 可尝试仅语境（已有至少三个词、且不少于本轮半数词的较少辅助记录）。':mode==='en'?` 可尝试英文线索${available<n?'（其余题自动使用纯语境）':''}。`:' 可先使用中文线索，或自主尝试纯语境。')+' 建议仅供选择，不自动切换，也不代表掌握程度。';
}
function readingFocusDrafts(){
 const out=[];for(const f of $('reading-layout-main').querySelectorAll('form[data-reading-exercise],form[data-reading-recap-exercise],form[data-reading-production]')){
  const input=f.querySelector('input:not(:disabled)');if(!input||!input.value)continue;
  const q=f.dataset.readingRecapExercise!==undefined?{kind:'recap',word:f.dataset.readingRecapExercise}:f.dataset.readingExercise!==undefined?{kind:'cloze',index:Number(f.dataset.readingExercise)}:{kind:'production',index:Number(f.dataset.readingProduction)};
  out.push({q,value:input.value});
 }return out;
}
function readingFocusRestoreDrafts(drafts){
 if(drafts.some(x=>x.q.kind==='recap'))expandReadingRecaps();
 for(const {q,value} of drafts){const input=readingFocusForm(q)?.querySelector('input:not(:disabled)');if(input)input.value=value;}
}
function readingFocusForm(q){if(q.kind==='semantic')return $('reading-semantic-form');if(q.kind==='cloze')return $('reading-exercise-'+q.index);if(q.kind==='recap')return [...$('reading-recap-exercises').querySelectorAll('form')].find(f=>f.dataset.readingRecapExercise===q.word);return $('reading-production-exercises').querySelector(`[data-reading-production="${q.index}"]`);}
// Cue display is temporary; the original question, grading and storage remain unchanged.
let readingFocusCue=null;
const readingEnglishRecapClues=EDITORIAL.reading_english_recap_clues||{};
function readingQuestionEnglishClue(word,q){if(!q)return '';const byWord=Object.hasOwn(readingEnglishRecapClues,word)?readingEnglishRecapClues[word]:null;return byWord&&Object.hasOwn(byWord,q.stem)&&typeof byWord[q.stem]==='string'?byWord[q.stem]:'';}
function readingEnglishRecapClue(l,word){return readingQuestionEnglishClue(word,readingRecapQuestion(l,word));}
function readingFocusRestore(){
 if(readingFocusCue){const {node,text,lang}=readingFocusCue;node.textContent=text;if(lang===null)node.removeAttribute('lang');else node.setAttribute('lang',lang);readingFocusCue=null;}
 for(const e of readingFocusHidden)e.hidden=false;readingFocusHidden.clear();
}
function readingFocusApplyCue(f,q,l){
 const row=$('reading-focus-cue-row'),mixed=!!readingFocus.origin,exposure=$('reading-focus-exposure');row.hidden=!mixed||q.kind!=='recap';exposure.hidden=!mixed||q.kind!=='recap';if(!mixed||q.kind!=='recap')return;
 const mode=readingFocus.cueMode||'zh';rootSyncSelect('reading-focus-cue-mode',mode);
 const button=$('reading-focus-more-cue'),select=$('reading-focus-cue-mode'),targeted=!!readingFocus.targeted;
 select.closest('label').hidden=targeted;button.hidden=!targeted;
 const hasEnglish=!!readingEnglishRecapClue(l,q.word);
 button.disabled=mode==='zh'||[1,2,3].includes(Number(readingRecord(l)['re:'+q.word]));
 button.textContent=mode==='zh'?'已显示中文线索':mode==='context'&&hasEnglish?'显示英文线索':'显示中文线索';
 const english=mode==='en'?readingEnglishRecapClue(l,q.word):'';const saved=readingRecord(l)['rcue:'+q.word],result=Number(readingRecord(l)['re:'+q.word]);
 if(![1,2,3].includes(result))readingFocus.exposure=Math.max(readingFocus.exposure||0,mode==='zh'?3:english?2:1);
 const level=[1,2].includes(result)?saved:readingFocus.exposure;exposure.textContent=([1,2].includes(result)?'本题答对记录：':result===3?'已查看答案，不计答对证据。此前线索：':'本题本轮已显示的最强线索：')+(['','仅语境','英文','中文'][level]||'未分类');
 if(mode==='zh')return;
 const small=f.querySelector('label small');if(!small)return;
 readingFocusCue={node:small,text:small.textContent,lang:small.getAttribute('lang')};
 const clue=english;
 small.textContent=clue|| (mode==='en'?'No reviewed English clue for this prompt · context only':'Context only · no definition');small.lang='en';
}
function readingFocusHide(e){if(e&&!e.hidden){e.hidden=true;readingFocusHidden.add(e)}}
function readingFocusSync(move=false){
 if(!readingFocus)return;
 readingFocusRestore();
 const q=readingFocus.queue[readingFocus.pos],f=readingFocusForm(q),layout=$('reading-layout-main');
 if(!f){exitReadingFocus(false);return;}
 const main=layout.querySelector('.reading-main'),panel=[...main.children].find(e=>e.contains(f));
 if(!panel){exitReadingFocus(false);return;}
 for(const e of main.children)if(e!==panel)readingFocusHide(e);
 readingFocusHide(layout.querySelector('.reading-aside'));
 for(const e of panel.children)if(!e.contains(f)&&e.tagName!=='H3')readingFocusHide(e);
 for(const e of f.parentElement.querySelectorAll('form'))if(e!==f)readingFocusHide(e);
 const l=readingLessons[readingIndex],p=readingRecord(l),done=q.kind==='cloze'?[1,2].includes(p['q'+q.index]):q.kind==='recap'?[1,2,3].includes(Number(p['re:'+q.word])):q.kind==='semantic'?[1,2,3].includes(semanticState(l,semanticQuestions(l)[q.index])):[1,2,3,5].includes(productionStatus(l,productionQuestions(l)[q.index]));
 if(readingFocus.origin){for(const b of f.querySelectorAll('[data-production-reset],#reading-semantic-retry,[data-reading-recap-reset],[data-reading-source-reset]')){b.disabled=true;readingFocusHide(b);}}
 $('reading-focus-heading').textContent=readingFocus.targeted?'针对性补强 · Practice round':readingFocus.origin?'跨课回忆 · Mixed context recall':'专注回忆 · Focus recall';$('reading-focus-pause').hidden=!readingFocus.targeted;$('reading-focus-save-status').hidden=!readingFocus.targeted;$('reading-focus-exit').textContent=readingFocus.targeted?'退出，返回学习中心':'退出，返回正文';
 readingFocusApplyCue(f,q,l);
 $('reading-focus-description').textContent=readingFocus.origin?(q.kind==='semantic'?'语义辨析：选择最合适的表达。选择题证据独立保存，不计为主动词汇回忆。':q.kind==='production'?'英文短语：根据题目线索与句框作答。额外提示会显示目标词；匹配预设表达不等于自由表达评分。':q.kind==='cloze'?'首学语境：复练尚未完成的原题，沿用所选首学线索。':readingFocus.targeted?'旧词语境：先只显示英文句子，可逐级显示英文、中文线索。答对时记录本轮最强线索；查看答案或跳过不会计为独立答对。':'依据已有填空记录选择未完成的不同语境，每词最多一题。可切换线索；英文线索缺失时仅显示语境。切换不改变评分；答对时记录本题本轮显示过的最强线索。跳过不记录证据。'):'一次只显示一题，暂时隐藏正文、目标词表及其他题目。保留题目本身的线索，可查看答案或跳过。使用原有作答记录；不额外计分。';
 $('reading-focus-position').textContent=`${readingFocus.pos+1} / ${readingFocus.queue.length} · ${readingFocus.origin?'第 '+(q.lesson+1)+' 课'+(q.kind==='semantic'?' · 语义辨析':q.kind==='production'?' · 英文短语':q.kind==='cloze'?' · 首学语境':' · 旧词语境'):q.kind==='cloze'?'语境填空':q.kind==='recap'?'旧词回练':'短语回忆'}`;
 const progress=readingFocusProgressState(readingFocus,done),bar=$('reading-focus-progress');bar.max=Math.max(1,progress.total);bar.value=progress.value;$('reading-focus-progress-label').textContent=`本轮已处理或跳过 ${progress.value} / ${progress.total} 题`;readingFocusAttemptStatus();
 $('reading-focus-next').textContent=readingFocus.pos===readingFocus.queue.length-1?(done?'结束本轮':'跳过并结束'):(done?'下一题':'跳过此题');
 $('reading-focus-next').classList.toggle('root-primary-action',done);$('reading-focus-next').classList.toggle('lex-return-action',!done);
 if(move){const input=q.kind==='semantic'?f.querySelector('legend'):f.querySelector('input:not(:disabled)');(input||$('reading-focus-heading')).focus({preventScroll:true});f.scrollIntoView({block:'center',behavior:'instant'});}
 if(readingFocus.targeted&&!readingFocus.restoring)checkpointTargetedRound();
 if(move)beginTransferTiming(readingFocus,q);
}
function clearReadingFocusLayout(){
 interruptTransferTiming();readingFocus=null;readingFocusRestore();
 const layout=$('reading-layout-main');layout.classList.remove('grid','gap-4');layout.classList.add('reading-layout');$('reading-focus-toolbar').hidden=true;$('reading-focus-cue-row').hidden=true;
}
function exitReadingFocus(returnToReading=true,finished=false){
 if(!readingFocus)return;
 const session=readingFocus;if(session.targeted&&returnToReading){try{localStorage.removeItem(TARGETED_PAUSE_KEY)}catch(e){}}const origin=session.origin,summary=origin?readingMixedRoundSummary(session):null,byType=origin?readingMixedTypeSummary(session):null;clearReadingFocusLayout();
 if(origin){readingIndex=origin.index;readingTranslation=origin.translation;readingWord=origin.word;semanticIndex=origin.semantic;renderReading();readingFocusRestoreDrafts(origin.drafts);if(origin.semanticChoice!==null){const radio=$('reading-semantic-form')?.querySelector(`input[value="${origin.semanticChoice}"]:not(:disabled)`);if(radio)radio.checked=true;}}renderReadingMixedPreview();
 if(returnToReading&&session.targeted){
  navigate('review');const labels={recap:'旧词语境',cloze:'首学语境',semantic:'辨析',production:'短语'},c=[1,2,3].map(n=>session.cueResults.filter(v=>v===n).length);
  const result=$('review-boost-round-result');result.replaceChildren();result.hidden=false;
  const line=(tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;result.append(el);};
  line('strong',`${finished?'本轮结束':'已退出本轮'} · 共 ${summary.total} 题`,'text-ink');
  for(const [k,v] of Object.entries(byType)){const outcomes=[[k==='production'?'无额外提示匹配':'答对',v.correct],['提示后匹配',v.assisted],['看答案',v.revealed],['未答对',v.wrong],['跳过',v.skipped],['未处理',v.pending]].filter(x=>x[1]);line('p',`${labels[k]}（${v.total}）：${outcomes.map(([label,n])=>label+' '+n).join(' · ')}`);}
  if(byType.recap)line('p',`旧词答对时本轮最强线索：仅语境 ${c[0]}，英文 ${c[1]}，中文 ${c[2]}。`);
  line('p','各类题型独立保存；本轮统计不代表掌握率。');result.focus({preventScroll:true});result.scrollIntoView({block:'center',behavior:'instant'});return;
 }
 if(returnToReading){const note=$('reading-focus-note');note.hidden=false;note.textContent=origin?`${finished?'本轮结束':'已退出跨课回忆'} · 共 ${summary.total} 题：${summary.assisted!==undefined?'答对或匹配':'答对'} ${summary.correct}${summary.assisted!==undefined?'（另有提示后匹配 '+summary.assisted+'）':''}，查看答案 ${summary.revealed}，未答对 ${summary.wrong}，跳过 ${summary.skipped}，未处理 ${summary.pending}。已返回原课程；未答对或跳过的题仍可练习，已看答案或提示后匹配的题可在原课手动重练。${summary.assisted!==undefined?' 各题型的学习证据分别记录，不合并为掌握率。':''}`:finished?'已浏览本轮题目。跳过或未答对的题目仍可继续练习。':'已退出专注回忆；作答记录与未提交草稿保留在本课。';if(byType&&Object.keys(byType).some(k=>k!=='recap'))appendReadingMixedTypeFeedback(note,byType);const b=$(origin?'reading-mixed-start':'reading-focus-start');b.focus({preventScroll:true});b.scrollIntoView({block:'center',behavior:'instant'});}
}
function loadReadingMixedItem(session){
 clearReadingFocusLayout();const q=session.queue[session.pos];
 readingIndex=q.lesson;readingTranslation=false;readingWord='';semanticIndex=q.kind==='semantic'?q.index:0;renderReading();if(q.kind==='recap')expandReadingRecaps();
 if(!session.resuming){session.exposure=0;if(session.targeted)session.cueMode='context';}const restoring=!!session.resuming;delete session.resuming;session.restoring=restoring;readingFocus=session;const layout=$('reading-layout-main');layout.classList.remove('reading-layout');layout.classList.add('grid','gap-4');$('reading-focus-toolbar').hidden=false;readingFocusSync(true);delete session.restoring;
}
// Round-local outcomes only; not a new learning score or persistent record.
function readingMixedRoundSummary(session){const counts={total:session.queue.length,correct:0,revealed:0,wrong:0,skipped:0,pending:0};if(session.queue.some(q=>q.kind!=='recap'))counts.assisted=0;for(let i=0;i<session.queue.length;i++){const outcome=session.outcomes[i];counts[['correct','revealed','wrong','skipped'].includes(outcome)||outcome==='assisted'&&counts.assisted!==undefined?outcome:'pending']++;}return counts;}
// Separate round outcomes by native exercise type; no persistent scores or inferred mastery.
function readingMixedTypeSummary(session){
 const result={};for(const kind of ['recap','semantic','production',...(session.targeted?['cloze']:[])]){
  const counts={total:0,correct:0,assisted:0,revealed:0,wrong:0,skipped:0,pending:0};
  session.queue.forEach((q,i)=>{if(q.kind!==kind)return;counts.total++;const outcome=session.outcomes[i];counts[['correct','assisted','revealed','wrong','skipped'].includes(outcome)?outcome:'pending']++;});
  if(counts.total)result[kind]=counts;
 }return result;
}
function appendReadingMixedTypeFeedback(note,byType){
 const labels={recap:'语境填空',semantic:'语义辨析',production:'英文短语'},actions={recap:'语境填空',semantic:'仅语义辨析',production:'仅英文短语'};
 const group=document.createElement('span');group.className='grid gap-2 mt-3 rounded-lg bg-wash p-3';note.append(group);
 const add=(text,id)=>{const span=document.createElement('span');if(id)span.id=id;const at=text.indexOf('：');if(at>=0){const title=document.createElement('strong');title.className='text-ink font-semibold';title.textContent=text.slice(0,at+1);span.append(title,document.createTextNode(text.slice(at+1)));}else span.textContent=text;group.append(span);};
 for(const [kind,c] of Object.entries(byType))add(`${labels[kind]} ${c.total} 题：${kind==='production'?'独立匹配':'答对'} ${c.correct}${kind==='production'?'，提示后匹配 '+c.assisted:''}，查看答案 ${c.revealed}，未答对 ${c.wrong}，跳过 ${c.skipped}，未处理 ${c.pending}。`,'reading-round-type-'+kind);
 const ranked=Object.entries(byType).map(([k,c])=>({k,n:c.wrong+c.revealed+c.assisted})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
 if(ranked.length){const choices=ranked.filter(x=>x.n===ranked[0].n).map(x=>actions[x.k]);add(`下轮可尝试：在跨课回忆设置中选择${choices.join('或')}。依据本轮未答对、查看答案或提示后匹配的题数，不是能力评级；已揭晓的题请在原课手动重练。`,'reading-round-type-advice');}
 else if(Object.values(byType).some(c=>c.skipped||c.pending))add('本轮仍有跳过或未处理的题，可继续练习；没有据此推断薄弱题型。','reading-round-type-advice');
}
function startReadingMixed(){
 if(readingFocus)return;
 const queue=readingMixedQueue(),note=$('reading-focus-note');
 if(!queue.length){note.hidden=false;note.textContent=['combined','semantic','production'].includes($('reading-mixed-types').value)?'当前题型暂无可练题；可切换训练题型，或先尝试新词填空。已查看答案的题可在原课手动重练。':$('reading-mixed-scope').value==='reviewed'?'暂无具有英文线索的可练题；可在跨课回忆设置中选择全部可练语境。':'暂无适合跨课回忆的语境题。先尝试新词填空；已查看答案的题可在原课手动重练。';return;}
 const origin={index:readingIndex,translation:readingTranslation,word:readingWord,semantic:semanticIndex,semanticChoice:$('reading-semantic-form')?.querySelector('input:checked:not(:disabled)')?.value??null,drafts:readingFocusDrafts()};
 const initial=$('reading-mixed-initial-cue').value;loadReadingMixedItem({queue,pos:0,origin,outcomes:[],cueMode:['zh','en','context'].includes(initial)?initial:'zh'});
}
function startReadingFocus(){stopReadingEffort('进入练习');
 if(readingFocus)return;
 const queue=readingFocusPending(),note=$('reading-focus-note');
 if(!queue.length){note.hidden=false;note.textContent='本课语境与短语题均已有本轮处理记录；可在原练习中重练已查看答案的题目。';return;}
 note.hidden=true;
 if(queue.some(q=>q.kind==='recap'))expandReadingRecaps();
 readingFocus={queue,pos:0};const layout=$('reading-layout-main');layout.classList.remove('reading-layout');layout.classList.add('grid','gap-4');$('reading-focus-toolbar').hidden=false;readingFocusSync(true);
}
function advanceReadingFocus(){if(!readingFocus)return;readingFocus.saveFailed=false;finishTransferTiming(readingFocus);if(readingFocus.origin&&!readingFocus.outcomes[readingFocus.pos])readingFocus.outcomes[readingFocus.pos]='skipped';if(++readingFocus.pos>=readingFocus.queue.length){exitReadingFocus(true,true);return}if(readingFocus.origin){loadReadingMixedItem(readingFocus);return}readingFocusSync(true)}
function readingNextAction(l=readingLessons[readingIndex]){
 const p=readingRecord(l),total=readingTotal(l);
 if(!readingFinished(l)){
  const pending=l.review_only?l.recap.filter(w=>![1,2,3].includes(Number(p['re:'+w]))).length:l.exercises.filter((q,i)=>![1,2].includes(p['q'+i])).length;
  if(pending)return {kind:'cloze',label:l.review_only?'继续旧词回练':'继续语境填空',reason:`本轮还有 ${pending} / ${total} 道语境题未处理。查看答案不计独立答对，可跳过建议。`};
 }
 const sem=semanticQuestions(l),si=sem.findIndex(q=>![1,2,3].includes(semanticState(l,q)));
 if(si>=0)return {kind:'semantic',index:si,label:'继续语义辨析',reason:`还有 ${sem.filter(q=>![1,2,3].includes(semanticState(l,q))).length} 道可选辨析题未处理。`};
 const prod=productionQuestions(l),pi=prod.findIndex(q=>![1,2,3,5].includes(productionStatus(l,q)));
 if(pi>=0)return {kind:'production',index:pi,label:'继续短语回忆',reason:`还有 ${prod.filter(q=>![1,2,3,5].includes(productionStatus(l,q))).length} 道可选短语题未处理。`};
 const transfer=readingTransferTasks(l).find(([,q])=>!learnProgress[q.id]);
 if(transfer)return {kind:'transfer',id:transfer[1].id,label:'尝试'+transfer[0],reason:'本课语境与其他可选题已有本轮处理记录；可以尝试尚未练习的关联自主表达题。'};
 const next=readingLessons.findIndex(x=>x.id!==l.id&&!readingEverFinished(x));
 const revealed=l.review_only?l.recap.filter(w=>Number(p['re:'+w])===3).length:l.exercises.filter((q,i)=>p['q'+i]===2).length;
 const note=revealed?`本课有 ${revealed} 道语境题查看过答案，可单独回练。`:'本课当前语境练习已处理。';
 return next>=0?{kind:'lesson',index:next,label:`继续第 ${next+1} 课`,reason:note+' 建议回到最早尚未完成的课程；可自行选择其他课程。'}:{kind:'plan',label:'查看学习建议',reason:note+' 所有课程已有完成记录，可查看到期待练与复习建议。'};
}
function renderReadingNextAction(){const b=$('reading-next-action');if(!b)return;const a=readingNextAction();const label='下一步：'+a.label;if(b.textContent!==label)b.textContent=label;const reason=$('reading-next-action-reason');if(reason.textContent!==a.reason)reason.textContent=a.reason;readingFocusSync();}
function openReadingNextAction(){const a=readingNextAction();if(a.kind==='lesson'){selectReading(a.index);return}if(a.kind==='transfer'){startReadingTransfer(a.id);return}if(a.kind==='cloze'){
 const l=readingLessons[readingIndex],p=readingRecord(l),review=l.review_only,idx=review?l.recap.findIndex(w=>![1,2,3].includes(Number(p['re:'+w]))):l.exercises.findIndex((q,i)=>![1,2].includes(p['q'+i]));
 const f=review?[...$('reading-recap-exercises').querySelectorAll('form')].find(x=>x.dataset.readingRecapExercise===l.recap[idx]):$('reading-exercise-'+idx);if(f){f.querySelector('input:not(:disabled)')?.focus({preventScroll:true});f.scrollIntoView({block:'center',behavior:'instant'});}return;
 }
 if(a.kind==='semantic'){semanticIndex=a.index;renderSemanticQuiz(true);$('reading-semantic-form').scrollIntoView({block:'center',behavior:'instant'});return}
 if(a.kind==='production'){const f=$('reading-production-exercises').querySelector(`[data-reading-production="${a.index}"]`);if(f){f.querySelector('input:not(:disabled)')?.focus({preventScroll:true});f.scrollIntoView({block:'center',behavior:'instant'})}return}
 const h=$('reading-plan-heading');h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'instant'});
}
function readingProgressUI(){renderReadingPrerequisites();renderReadingFollowups();readingRecommendationUI();const l=readingLessons[readingIndex],score=readingScore(l),complete=readingLessons.filter(readingEverFinished).length;$('reading-course-progress').textContent=`已完成练习 ${complete} / ${readingLessons.length} 课`;$('reading-restart').hidden=false;$('reading-restart').disabled=l.review_only?!l.recap.some(w=>readingRecord(l)['re:'+w]):!l.exercises.some((q,i)=>readingRecord(l)['q'+i]||readingRecord(l)['a'+i]);$('reading-exercise-status').textContent=`本轮独立答对 ${score} / ${readingTotal(l)} 题。${readingFinished(l)?'本课练习已完成，可复习目标词或继续下一课。':'可以继续尝试，或查看答案后在下次练习中重新回忆。'}`;renderReadingDirectory()}
const readingTracks=EDITORIAL.reading_tracks||[];
const readingTrackByLesson=new Map(readingTracks.flatMap(g=>g.lessons.map(id=>[id,g])));
// v92 · Exact, bidirectional curriculum links and editorial family usage.
const readingByWord=new Map(),familyByWord=new Map();
for(const [index,l] of readingLessons.entries())for(const [role,items] of [['target',l.targets],['recap',l.recap]])for(const word of items){if(!readingByWord.has(word))readingByWord.set(word,[]);readingByWord.get(word).push({index,role})}
for(const g of EDITORIAL.word_family_guides||[])for(const word of new Set(g.members.map(m=>m.word))){if(!lookup.has(word))continue;if(!familyByWord.has(word))familyByWord.set(word,[]);familyByWord.get(word).push(g)}
let readingLookupReturn=null;
function readingOriginUI(){const box=$('reading-origin-return');if(!box)return;box.classList.toggle('hidden',!readingLookupReturn);if(readingLookupReturn){$('reading-origin-label').textContent=readingLookupReturn.learner?`${{academic:'学术表达',patterns:'句型',chunks:'语块'}[readingLookupReturn.learner.tab]} · ${readingLookupReturn.word}`:readingLookupReturn.family?`词族 · ${readingLookupReturn.family.id}${readingLookupReturn.family.id===readingLookupReturn.word?'':` · ${readingLookupReturn.word}`}`:readingLookupReturn.network?`语义网络 · ${readingLookupReturn.word}`:`第 ${readingLookupReturn.index+1} 课 · ${readingLookupReturn.word}`;$('reading-origin-back-label').textContent=readingLookupReturn.learner?'返回原学习列表':readingLookupReturn.family?'返回原词族列表':readingLookupReturn.network?'返回原语义网络':'返回原阅读位置'}}
function readingCourseLinks(word){
 const items=readingByWord.get(word)||[];if(!items.length)return '';
 const ordered=[...items].sort((a,b)=>Number(b.role==='target')-Number(a.role==='target')||a.index-b.index),targetCount=ordered.filter(x=>x.role==='target').length;
 const card=({index,role})=>{const l=readingLessons[index],n=String(index+1).padStart(2,'0');return `<button type="button" class="reading-lesson" data-word-course="${index}" data-course-word="${escapeHTML(word)}"><span class="reading-lesson-number">${n}</span><span><strong lang="en">${escapeHTML(l.title)}</strong><small>${role==='target'?'目标词 · 首次学习':'复现词 · 旧词回顾'} · ${escapeHTML(l.topic)}</small></span></button>`};
 return `<section class="reading-word-detail" data-surface="inset" aria-label="相关阅读课程"><div class="minor-title">相关阅读 · Course links</div><p class="text-sub text-sm">${items.length} 课 · 首次学习 ${targetCount} · 复现 ${items.length-targetCount}（不等同于掌握）</p><div class="grid gap-2 min-w-0">${ordered.slice(0,3).map(card).join('')}</div>${ordered.length>3?`<details class="lex-original-meaning" data-word-course-more><summary>其余 ${ordered.length-3} 课 · 继续复现</summary><div class="grid gap-2 min-w-0">${ordered.slice(3).map(card).join('')}</div></details>`:''}</section>`;
}
// v93: open-ended sentence transformations, without scoring or scheduling.
function familyRewrite(g){const q=EDITORIAL.family_rewrites?.[g.id];if(!q)return '';return `<div class="reading-example grid gap-2 min-w-0" data-family-rewrite="${escapeHTML(g.id)}"><div class="minor-title">句式转换 · Rewrite</div><p lang="en" class="detail-text">${escapeHTML(q.source)}</p><p class="text-sm">用 <strong lang="en">${escapeHTML(q.target)}</strong> 改写句子，尽量保留原意。</p><label class="learner-practice"><span class="text-sub text-sm">Try your own version · 自主改写（临时草稿）</span><textarea rows="2" spellcheck="false" lang="en" placeholder="Write a sentence…"></textarea></label><details class="lex-original-meaning"><summary>参考改写与解析 · Model answer</summary><p lang="en" class="detail-text">${escapeHTML(q.model)}</p>${showZh?`<p class="text-sm">${escapeHTML(q.note)}</p>`:''}<p class="text-sub text-sm">参考表达并非唯一答案。本练习不自动评分，也不计入复习进度。</p></details></div>`}
function familyGuidePanel(word){const groups=familyByWord.get(word)||[];if(!groups.length)return '';return `<section class="reading-word-detail" data-surface="inset" aria-label="词族用法"><div class="minor-title">词族与用法 · Word families</div>${groups.map(g=>`<div class="grid gap-2 min-w-0"><strong>${escapeHTML(g.title)}</strong>${showZh&&g.summary?`<p class="text-sm">${escapeHTML(g.summary)}</p>`:''}${g.members.map(m=>`<div><div class="reading-actions">${m.word===word?`<span class="text-sm font-semibold text-ink" lang="en" aria-current="true">${escapeHTML(m.word)} <span class="text-sub">· 当前词</span></span>`:lookup.has(m.word)?`<button type="button" class="lex-return-action" data-related-word="${escapeHTML(m.word)}" lang="en">${escapeHTML(m.word)}</button>`:`<span class="text-sm font-semibold text-ink" lang="en">${escapeHTML(m.word)}</span>`}<span class="text-sub text-sm">${escapeHTML(m.pos)}${lookup.has(m.word)?'':' · 补充形式，无独立词条'}</span></div>${showZh?`<p class="text-sm">${escapeHTML(m.note)}</p>`:''}</div>`).join('')}${familyRewrite(g)}<div class="reading-actions"><button type="button" class="lex-return-action" data-family-start="${escapeHTML(g.id)}">加入词族与句式改写练习 →</button><button type="button" class="lex-return-action" data-family-directory="${escapeHTML(g.id)}">查看精编词族 →</button></div></div>`).join('')}<p class="text-sub text-sm">相关形式或对照词不一定同义；注意词性及常用结构。</p></section>`}

// Keep word meaning and core learning links prominent; extended material opens only on demand.
function compactStudyExtras(word){
 const groups=[['academic','表达与构式',academicEntriesByWord.get(word)?.length||0],['family','词族与改写',familyByWord.get(word)?.length||0],['network','课程语义网络',networksByWord.get(word)?.length||0]];
 return groups.filter(g=>g[2]).map(([kind,label,n])=>`<details class="lex-original-meaning lex-study-extra" data-word-study-extra="${kind}"><summary>${label} · ${n} ${kind==='academic'?'项':'组'}</summary><div class="lex-study-extra-content"></div></details>`).join('');
}
function hydrateStudyExtra(details){
 if(!details.open||details.dataset.hydrated)return;
 const word=details.closest('[data-entry-word]')?.dataset.entryWord,content=details.querySelector(':scope > .lex-study-extra-content');
 if(!word||!lookup.has(word)||!content)return;
 const renderer={academic:academicEntryPanel,family:familyGuidePanel,network:networkLinks}[details.dataset.wordStudyExtra];
 if(!renderer)return;
 content.innerHTML=renderer(word);details.dataset.hydrated='1';
}
function hydrateEntryDisclosure(event){
 const el=event.target;
 if(el.matches('details.lex40-deep-details'))hydrateDeepEntry(el);
 else if(el.matches('details[data-word-study-extra]'))hydrateStudyExtra(el);
}

function readingToDictionary(word){if(section!=='reading'||!lookup.has(word)||!readingByWord.get(word)?.some(x=>x.index===readingIndex))return;readingLookupReturn={index:readingIndex,word,anchor:readingAnchor,scroll:window.scrollY};openLinkedWord(word,false);readingOriginUI();intentScroll('reading-origin-return','#reading-origin-back')}
function networkToDictionary(word){const n=networksByLesson.get(readingLessons[readingIndex]?.id);if(section!=='reading'||!n||!lookup.has(word)||![n.anchor,...n.edges.map(e=>e.word)].includes(word))return;readingLookupReturn={index:readingIndex,word,network:n.id,origin:familyNetworkReturn};openLinkedWord(word,false);readingOriginUI();intentScroll('reading-origin-return','#reading-origin-back')}
function familyToDictionary(id,word){if(section!=='learner'||learnTab!=='families'||!lookup.has(word))return;const family=familyDirectory.find(g=>g.id===id);if(!family?.members.some(m=>m.word===word))return;readingLookupReturn={word,family:{id,query:$('learner-search').value,category:learnCategory,page:learnPage,taskState:$('learner-task-state').value,origin:networkFamilyOrigin}};openLinkedWord(word,false);readingOriginUI();intentScroll('reading-origin-return','#reading-origin-back')}
function learnerToDictionary(button){const word=button.dataset.lword;if(section!=='learner'||!lookup.has(word))return;const buttons=[...$('learner-items').querySelectorAll('[data-lword]')].filter(b=>b.dataset.lword===word),ordinal=buttons.indexOf(button);if(ordinal<0)return;readingLookupReturn={word,learner:{tab:learnTab,query:$('learner-search').value,category:learnCategory,page:learnPage,taskState:$('learner-task-state').value,core:$('learner-core-verb').value,intent:$('learner-intent').value,ordinal}};openLinkedWord(word,false);readingOriginUI();intentScroll('reading-origin-return','#reading-origin-back')}
function returnToReading(){const old=readingLookupReturn;if(!old)return;if(old.learner){const saved=old.learner;navigate('learner');setLearnTab(saved.tab);$('learner-search').value=saved.query;learnCategory=saved.category;rootSyncSelect('learner-category',saved.category);rootSyncSelect('learner-task-state',saved.taskState||'all');if(saved.tab==='academic'){rootSyncSelect('learner-core-verb',saved.core);rootSyncSelect('learner-intent',saved.intent)}learnPage=saved.page;renderLearnerList();const matches=[...$('learner-items').querySelectorAll('[data-lword]')].filter(b=>b.dataset.lword===old.word);const b=matches[saved.ordinal];if(b){b.scrollIntoView({block:'center',behavior:'instant'});b.focus({preventScroll:true})}else intentScroll('learner-list-pane','#learner-search');return}if(old.family){const saved=old.family;navigate('learner');$('learner-search').value=saved.query;setLearnTab('families');learnCategory=saved.category;rootSyncSelect('learner-category',learnCategory);rootSyncSelect('learner-task-state',saved.taskState||'all');learnPage=saved.page;networkFamilyOrigin=saved.origin;renderLearnerList();const card=[...$('learner-items').querySelectorAll('[data-family-id]')].find(c=>c.dataset.familyId===saved.id);const b=card&&[...card.querySelectorAll('[data-lword]')].find(b=>b.dataset.lword===old.word);if(b){b.scrollIntoView({block:'center',behavior:'instant'});b.focus({preventScroll:true})}else intentScroll('learner-list-pane','#learner-search');return}if(old.index!==readingIndex)return;if(old.network){const n=networksByLesson.get(readingLessons[old.index]?.id);if(!n||n.id!==old.network)return;navigate('reading',true);familyNetworkReturn=old.origin;renderCourseNetwork();const button=$('reading-network-content').querySelector(`[data-network-word="${CSS.escape(old.word)}"]`);if(button){button.scrollIntoView({block:'center',behavior:'instant'});button.focus({preventScroll:true})}else intentScroll('reading-network-panel','#reading-network-heading');return}readingWord=old.word;readingAnchor=old.anchor?.isConnected?old.anchor:null;navigate('reading',true);const b=readingReturnAnchor(old.word);readingAnchor=b;if(b)revealReadingNode(b,true,true);else window.scrollTo({top:old.scroll,behavior:'instant'})}
function openWordCourse(index,word){if(!Number.isInteger(index)||!readingByWord.get(word)?.some(x=>x.index===index))return;const preserve=readingLookupReturn?.index===index&&readingIndex===index;const saved=readingLookupReturn;if(section!=='reading')navigate('reading',preserve);if(index!==readingIndex)selectReading(index);readingAnchor=readingReturnAnchor(word,preserve&&saved?.word===word?saved.anchor:null);readingDetail(word);if(readingAnchor)revealReadingNode(readingAnchor,true,true)}
function installReadingBridge(){
 $('reading-origin-back').addEventListener('click',returnToReading);$('reading-origin-dismiss').addEventListener('click',()=>{readingLookupReturn=null;readingOriginUI();$('search').focus({preventScroll:true});$('search').scrollIntoView({block:'center',behavior:'instant'})});
 $('entries').addEventListener('click',e=>{const b=e.target.closest('[data-word-course]');if(b)openWordCourse(Number(b.dataset.wordCourse),b.dataset.courseWord)});
 $('reading-page').addEventListener('click',e=>{const b=e.target.closest('[data-reading-dictionary]');if(b)readingToDictionary(b.dataset.readingDictionary)});
}
// Count whitespace-separated English tokens consistently in the directory and lesson header.
const readingPassageLengths=new Map();
function readingPassageLength(l){if(!readingPassageLengths.has(l.id))readingPassageLengths.set(l.id,l.paragraphs.join(" ").trim().split(/\s+/).filter(Boolean).length);return readingPassageLengths.get(l.id)}
// Descriptive reading-load metrics, not a standardized proficiency estimate.
const readingPassageProfiles=new Map();
function readingPassageProfile(l){if(!readingPassageProfiles.has(l.id)){
 const words=readingPassageLength(l),sentences=l.paragraphs.reduce((n,p)=>n+p.trim().split(/[.!?]+(?:\s+|$)/).filter(x=>x.trim()).length,0);
 readingPassageProfiles.set(l.id,{words,paragraphs:l.paragraphs.length,sentences,average:sentences?words/sentences:0,targets:l.targets.length,recaps:l.recap.length});
 }return readingPassageProfiles.get(l.id)}
// Reviewed surface-form aliases for this curriculum; exact targets take precedence.
// This is not a general lemmatizer, word-family merger or word-sense classifier.
const readingInflectedForms=new Map(Object.entries(EDITORIAL.reading_inflected_forms||{}).filter(([f,w])=>f!==w&&readingCurriculumTargets.has(w)&&!readingCurriculumTargets.has(f)));
function readingPassageMatch(paragraphs,assignedWords){
 const assigned=new Set(assignedWords),tokens=new Set((paragraphs.join(' ').normalize('NFKC').toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g)||[])),exact=new Set(),aliases=new Map();
 for(const token of tokens){if(readingCurriculumTargets.has(token)){exact.add(token);continue}const w=readingInflectedForms.get(token);if(w){if(!aliases.has(w))aliases.set(w,[]);aliases.get(w).push(token)}}
 const incidental=[...new Set([...exact,...aliases.keys()])].filter(w=>!assigned.has(w)).sort();
 const inflectedOnly=incidental.filter(w=>!exact.has(w));
 const forms=Object.fromEntries([...aliases].sort(([a],[b])=>a.localeCompare(b)).map(([w,fs])=>[w,fs.sort()]));
 return {assigned:[...assigned],incidental,inflectedOnly,forms};
}
const readingPassageTargetIndex=new Map();
function readingPassageTargets(l){if(!readingPassageTargetIndex.has(l.id))readingPassageTargetIndex.set(l.id,readingPassageMatch(l.paragraphs,[...l.targets,...l.recap]));return readingPassageTargetIndex.get(l.id)}
// A related family member is a separate lexical item, never inherited evidence.
const readingFamilyGroups=(EDITORIAL.word_family_guides||[]).map(g=>({id:g.id,title:g.title,members:[...new Set(g.members.map(m=>m.word))].filter(w=>lookup.has(w))})).filter(g=>g.members.some(w=>readingCurriculumTargets.has(w)));
function readingPassageFamilyMatch(paragraphs,match){
 const tokens=new Set(paragraphs.join(' ').normalize('NFKC').toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g)||[]),tracked=new Set([...match.assigned,...match.incidental]);
 return readingFamilyGroups.map(g=>({id:g.id,title:g.title,tracked:g.members.filter(w=>tracked.has(w)),related:g.members.filter(w=>!readingCurriculumTargets.has(w)&&!readingInflectedForms.has(w)&&tokens.has(w))})).filter(g=>g.tracked.length||g.related.length);
}
const readingPassageFamilyIndex=new Map();
function readingPassageFamilies(l){if(!readingPassageFamilyIndex.has(l.id))readingPassageFamilyIndex.set(l.id,readingPassageFamilyMatch(l.paragraphs,readingPassageTargets(l)));return readingPassageFamilyIndex.get(l.id)}
function readingPassageFamilyHTML(l){
 const groups=readingPassageFamilies(l);if(!groups.length)return '';
 const words=ws=>ws.map(escapeHTML).join(' · ');
 return `<details class="lex-original-meaning" data-reading-family-links><summary>相关词族 · ${groups.length} 组</summary><p class="text-sub text-sm">从本篇已追踪词或正文实际出现的其他词族成员进入词族指南。派生词独立学习，不继承原词的作答证据。</p><div class="rounded-lg border border-rule bg-panel p-3 grid gap-2 min-w-0">${[...groups].sort((a,b)=>b.related.length-a.related.length||b.tracked.length-a.tracked.length).map((g,i,arr)=>`<div class="${i<arr.length-1?'border-b border-rule pb-2':''} min-w-0">${familyTransformIndex.has(g.id)?`<div class="text-sm font-semibold text-ink">${escapeHTML(g.title)}</div><div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action" data-family-directory="${escapeHTML(g.id)}">词族学习 →</button>${familyTransformLinks(g.id)}</div>`:`<button type="button" class="lex-return-action" data-family-directory="${escapeHTML(g.id)}">${escapeHTML(g.title)} · 词族学习 →</button>`}${g.tracked.length?`<div class="text-sub text-sm">本篇追踪词：<span lang="en">${words(g.tracked)}</span></div>`:''}${g.related.length?`<div class="text-sub text-sm">正文其他成员（未纳入目标词证据）：<span lang="en">${words(g.related)}</span></div>`:''}</div>`).join('')}</div></details>`;
}

function readingPassageEvidence(l,cache=new Map()){
 const {assigned,incidental,inflectedOnly,forms}=readingPassageTargets(l),groups={untried:[],weak:[],single:[],multiple:[]};
 for(const w of [...assigned,...incidental]){if(!cache.has(w))cache.set(w,readingContextSnapshot(w));groups[cache.get(w).state].push(w)}
 return {assigned,incidental,inflectedOnly,forms,groups};
}
// On-demand reading-load guidance, using the existing distinct-context evidence only.
// A missing record is not an unknown word; no inferred proficiency or probability.
function personalReadingCandidates(load='balanced',length='long',current=readingIndex){
 const ranges={gentle:[0,2,1],balanced:[3,6,4.5],challenge:[7,Infinity,8]},bands={all:[0,Infinity],short:[0,99],medium:[100,179],long:[180,Infinity]};
 const [min,max,ideal]=ranges[load]||ranges.balanced,[lo,hi]=bands[length]||bands.long,cache=new Map(),rows=[];
 let evidence=0,eligible=0;
 for(const word of readingCurriculumTargets){const snap=readingContextSnapshot(word);cache.set(word,snap);if(snap.attempted)evidence++;}
 if(!evidence)return {evidence,eligible,matched:0,rows:[]};
 for(const [i,l] of readingLessons.entries()){
  const n=readingPassageLength(l);if(i===current||!l.review_only||readingEverFinished(l)||!l.recap.length||n<lo||n>hi)continue;
  const {groups}=readingPassageEvidence(l,cache),untried=groups.untried.length,weak=groups.weak.length,single=groups.single.length,multiple=groups.multiple.length,tracked=untried+weak+single+multiple,load=untried+weak;
  // Require evidence in this passage, not just elsewhere in the curriculum.
  if(!tracked||tracked===untried)continue;eligible++;
  if(load<min||load>max)continue;
  rows.push({i,n,untried,weak,single,multiple,tracked,load,density:load*100/n});
 }
 rows.sort((a,b)=>Math.abs(a.load-ideal)-Math.abs(b.load-ideal)||b.weak-a.weak||b.single-a.single||a.density-b.density||a.i-b.i);
 return {evidence,eligible,matched:rows.length,rows:rows.slice(0,5)};
}
// Opt-in difficulty guidance from distinct recent course self-reports. Never infer word mastery from a rating.
function personalReadingFeedback(length='long',now=Date.now()){
 const bands={all:[0,Infinity],short:[0,99],medium:[100,179],long:[180,Infinity]},[lo,hi]=bands[length]||bands.long;
 const recent=readingLessons.map((l,i)=>({i,f:readingFeedback(l),n:readingPassageLength(l)})).filter(({f,n})=>f.level!==null&&f.levelAt>0&&f.levelAt<=now&&now-f.levelAt<=30*86400000&&n>=lo&&n<=hi).sort((a,b)=>b.f.levelAt-a.f.levelAt||a.i-b.i).slice(0,5);
 const counts=[1,2,3].map(v=>recent.filter(x=>x.f.level===v).length),n=recent.length,threshold=Math.ceil(n*2/3);
 const load=n>=3&&counts[2]>=threshold?'gentle':n>=3&&counts[0]>=threshold?'challenge':'balanced';
 return {n,counts,load};
}
function personalReadingSelection(){const mode=$('reading-personal-load').value,length=$('reading-personal-length').value,feedback=personalReadingFeedback(length);return {...personalReadingCandidates(mode==='auto'?feedback.load:mode,length),feedback,mode};}
function renderPersonalReading(){
 const panel=$('reading-personal-plan');if(!panel?.open)return;
 const result=personalReadingSelection(),host=$('reading-personal-results'),status=$('reading-personal-status'),stamp=JSON.stringify(result);
 const f=result.feedback,labels={gentle:'轻松 · 0–2 个',balanced:'适中 · 3–6 个',challenge:'挑战 · 7 个及以上'};
 $('reading-personal-feedback').textContent=(result.mode==='auto'?'反馈模式：'+labels[f.load]+'。':'手动范围不随反馈改变。')+` 所选篇幅近 30 天最近 ${f.n} 篇难度反馈：轻松 ${f.counts[0]} · 适中 ${f.counts[1]} · 困难 ${f.counts[2]}。`+(f.n<3?' 至少三篇后才调整范围。':' 至少三分之二同向反馈才调整；不改变篇幅。');
 if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 status.textContent=!result.evidence?'暂无填空证据。先按正常顺序完成首学或复现题，再核对个性化建议。':`已有 ${result.evidence} / ${readingCurriculumTargets.size} 个词的填空证据 · ${result.eligible} 篇具备相关证据的未完成复习课 · ${result.matched} 篇符合所选范围。`;
 host.innerHTML=result.rows.length?result.rows.map(x=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><button type="button" class="lex-return-action" data-personal-reading="${x.i}">第 ${x.i+1} 课 · ${escapeHTML(readingLessons[x.i].title)} →</button><p class="text-sub text-sm">${escapeHTML(readingLessons[x.i].topic)} · ${x.n} 词</p><p class="text-sm text-ink">待巩固 ${x.load} / ${x.tracked} 个追踪词 · 每百词 ${x.density.toFixed(1)} 个</p><p class="text-sub text-sm">无记录 ${x.untried} · 最近需巩固 ${x.weak} · 单语境 ${x.single} · 多语境 ${x.multiple}</p></div>`).join(''):result.evidence?'<p class="text-sub text-sm">暂无符合条件的课程。可调整期望词数或篇幅，或继续正常课程；不会自动放宽范围。</p>':'';
}
// Static teaching inventory and separate, live local fill-in evidence.
let readingSourceCache=null,readingSourcePage=0;
const readingSourcePageSizes=new Set([15,30,50]);
function readingSourcePageSize(){const n=Number($('reading-source-page-size').value);return readingSourcePageSizes.has(n)?n:15;}
function readingSourceInventory(){
 if(readingSourceCache)return readingSourceCache;
 const rows=words.filter(w=>!w.supplemental).map(w=>({word:w.word,coca:Number.isFinite(w.cocaRank)&&w.cocaRank>0?w.cocaRank:null,va:Number.isInteger(w.va)&&w.va>=1&&w.va<=10?w.va:0,toefl:String(w.examTags||'').includes('托'),covered:readingCurriculumTargets.has(w.word)})).filter(w=>w.va||w.toefl).sort((a,b)=>a.word<b.word?-1:a.word>b.word?1:0);
 const groups={va:rows.filter(w=>w.va),toefl:rows.filter(w=>w.toefl),overlap:rows.filter(w=>w.va&&w.toefl),union:rows};
 const stats=xs=>({total:xs.length,covered:xs.filter(w=>w.covered).length});
 return readingSourceCache={groups,summary:Object.fromEntries(Object.entries(groups).map(([k,x])=>[k,stats(x)])),levels:Array.from({length:10},(_,i)=>stats(groups.va.filter(w=>w.va===i+1)))};
}
function readingSourceEvidence(kind='overlap',level='all'){
 const rows=(readingSourceInventory().groups[kind]||[]).filter(w=>w.covered&&(level==='all'||w.va===Number(level))),snapshots=new Map(),counts={untried:0,weak:0,single:0,multiple:0};
 for(const row of rows){const snap=readingContextSnapshot(row.word);snapshots.set(row.word,snap);counts[snap.state]++;}
 return {snapshots,counts,total:rows.length};
}
function readingSourceResults(kind='overlap',level='all',state='gap',query='',evidence='all',snapshot=null,sort='alpha'){
 const xs=readingSourceInventory().groups[kind]||[];const q=normalizeQuery(query);
 const data=evidence==='all'?null:(snapshot||readingSourceEvidence(kind,level));
 const result=xs.filter(w=>(level==='all'||w.va===Number(level))&&(state==='all'||(state==='covered'?w.covered:state==='gap'&&!w.covered))&&(!q||w.word.toLowerCase().includes(q))&&(evidence==='all'||w.covered&&data.snapshots.get(w.word)?.state===evidence));
 if(sort==='frequency')result.sort((a,b)=>(a.coca??Infinity)-(b.coca??Infinity)||(a.word<b.word?-1:a.word>b.word?1:0));
 if(sort==='va')result.sort((a,b)=>(a.va||99)-(b.va||99)||(a.word<b.word?-1:a.word>b.word?1:0));
 return result;
}
// Route from live source evidence to an existing question without modifying its record.
function readingSourcePractice(word,snap=readingContextSnapshot(word)){
 if(!readingCurriculumTargets.has(word))return null;
 const action=snap.contextAction;
 if(!action)return null;
 const l=readingLessons[action.index];
 if(!l||!(action.recap?l.recap:l.targets).includes(word))return null;
 const label=action.result===3?'查看并手动重练':snap.state==='weak'?'巩固此题':snap.state==='untried'?'开始填空':'继续语境练习';
 return {...action,label};
}
function openReadingSourcePractice(word){
 // Recompute at click time, rather than relying on a stale row or cached question.
 const action=readingSourcePractice(word);
 if(!action){renderReadingSource();toast('当前没有待练语境。');return false;}
 if(readingFocus){toast('请先结束当前专注练习。');return false;}
 openReadingContext({dataset:{readingContextIndex:String(action.index),readingContextWord:word,readingContextRecap:action.recap?'1':'0'}});
 return true;
}
function readingSourceSkillMarkup(word,snap){
 const k=readingSkillSnapshot(word);
 return `<details data-source-skill-detail="${escapeHTML(word)}" class="lex-original-meaning"><summary>其他学习证据</summary><p class="text-sub text-sm" data-source-direction-evidence>词义闪卡 ${snap.recognition?'有记录':'无记录'} · 主动回忆闪卡 ${snap.production?'有记录':'无记录'}</p>${readingSkillMarkup({skills:k})}${k.action?`<button type="button" class="lex-return-action" data-source-skill="${escapeHTML(word)}">${k.action.kind==='semantic'?'继续辨析':'继续短语练习'} →</button>`:''}</details>`;
}
function openReadingSourceSkill(word){
 if(!readingCurriculumTargets.has(word)||readingFocus)return false;
 const a=readingSkillSnapshot(word).action;
 if(!a){renderReadingSource();return false;}
 openReadingSkill({dataset:{readingSkillIndex:String(a.index),readingSkillId:a.id,readingSkill:a.kind}});return true;
}
function readingSourceDefaultKind(){
 const {summary}=readingSourceInventory();return ['overlap','va','toefl'].find(k=>summary[k].covered<summary[k].total)||'union';
}
const readingSourceRenderedHTML=new WeakMap();
function readingSourceUpdateHTML(host,html,restore){
 if(readingSourceRenderedHTML.get(host)===html)return false;
 host.innerHTML=html;readingSourceRenderedHTML.set(host,html);restore?.();return true;
}
function renderReadingSource(){
 const panel=$('reading-source-audit');if(!panel.open)return;
 const {summary,levels}=readingSourceInventory();const labels={va:'Verbal Advantage',toefl:'本地 TOEFL 标签',overlap:'两者重叠',union:'去重合并'};
 const host=$('reading-source-summary');if(!host.childElementCount)rootSyncSelect('reading-source-kind',readingSourceDefaultKind());if(!host.childElementCount)host.innerHTML=Object.entries(summary).map(([k,v])=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><div class="reading-meta"><button type="button" class="lex-return-action" data-source-kind="${k}">${labels[k]} →</button><span class="tabular-nums">${v.covered} / ${v.total}</span></div><p class="text-sub text-sm">教学覆盖 ${(100*v.covered/Math.max(1,v.total)).toFixed(1)}% · 缺口 ${v.total-v.covered}</p></div>`).join('');
 const lv=$('reading-source-levels');if(!lv.childElementCount)lv.innerHTML=levels.map((x,i)=>`<div class="reading-meta"><button type="button" class="lex-return-action" data-reading-source-level="${i+1}">Level ${i+1}</button><span class="text-sub text-sm tabular-nums">${x.covered} / ${x.total} · ${x.covered===x.total?'已覆盖':`缺口 ${x.total-x.covered}`}</span></div>`).join('');
 const kind=$('reading-source-kind').value,level=$('reading-source-level').value,filter=$('reading-source-evidence').value,ev=readingSourceEvidence(kind,level);
 for(const el of lv.querySelectorAll('[data-reading-source-level]'))el.setAttribute('aria-pressed',String(kind==='va'&&el.dataset.readingSourceLevel===level));
 $('reading-source-evidence-total').textContent=`${ev.total-ev.counts.untried} / ${ev.total} 有记录`;
 for(const el of host.querySelectorAll('[data-source-kind]'))el.setAttribute('aria-pressed',String(el.dataset.sourceKind===kind));
 const evHost=$('reading-source-evidence-summary');
 const evHTML=Object.entries(ev.counts).map(([k,n])=>`<button type="button" class="lex-return-action reading-meta" data-source-evidence-filter="${k}" aria-pressed="${String(filter===k)}"><span>${readingContextLabels[k]}</span><span class="tabular-nums">${n}</span></button>`).join('');
 const activeEvidence=document.activeElement?.dataset.sourceEvidenceFilter;readingSourceUpdateHTML(evHost,evHTML,()=>{if(activeEvidence)evHost.querySelector(`[data-source-evidence-filter="${activeEvidence}"]`)?.focus({preventScroll:true});});
 const nextGap=levels.findIndex(x=>x.covered<x.total),gapButton=$('reading-source-next-gap');
 const toeflGap=summary.toefl.total-summary.toefl.covered,allCovered=nextGap<0&&toeflGap===0;
 gapButton.disabled=allCovered;gapButton.textContent=nextGap>=0?`查看 Level ${nextGap+1} 剩余词汇 →`:allCovered?'教学覆盖已完成':'查看 TOEFL 剩余词汇 →';
 $('reading-source-next-gap-count').textContent=nextGap>=0?`尚余 ${levels[nextGap].total-levels[nextGap].covered} 个`:allCovered?'VA 与本地 TOEFL 均已覆盖':`VA 已全部覆盖 · TOEFL 尚余 ${toeflGap.toLocaleString('en-US')} 个`;
 $('reading-source-clear-query').hidden=!$('reading-source-query').value;
 const pageSize=readingSourcePageSize();
 const rows=readingSourceResults(kind,level,$('reading-source-state').value,$('reading-source-query').value,filter,ev,$('reading-source-sort').value),pages=Math.ceil(rows.length/pageSize);
 readingSourcePage=Math.max(0,Math.min(readingSourcePage,Math.max(0,pages-1)));const start=readingSourcePage*pageSize,end=Math.min(start+pageSize,rows.length);
 const scoped=readingSourceInventory().groups[kind].filter(w=>level==='all'||w.va===Number(level));
 const complete=filter==='all'&&$('reading-source-state').value==='gap'&&!$('reading-source-query').value.trim()&&scoped.length>0&&scoped.every(w=>w.covered);
 $('reading-source-status').textContent=rows.length?`匹配 ${rows.length} 个词头 · 显示 ${start+1}–${end}`:complete?`当前范围的教学覆盖已完成（${scoped.length} / ${scoped.length}）；可查看已覆盖词汇并练习。`:'没有符合条件的词头，请调整筛选。';
 $('reading-source-complete').hidden=!complete;
 const rowHost=$('reading-source-results'),active=document.activeElement,activeRow=active?.closest('[data-source-row]'),activeAction=activeRow&&['sourceDictionary','sourceCourse','sourcePractice','sourceSkill'].find(k=>active.dataset[k]!==undefined),activeSummary=activeRow&&active.tagName==='SUMMARY';
 const openSkills=new Set([...$('reading-source-results').querySelectorAll('details[data-source-skill-detail][open]')].map(e=>e.dataset.sourceSkillDetail));
 const resultHTML=rows.slice(start,end).map(w=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0" data-source-row="${escapeHTML(w.word)}"><div class="reading-meta"><strong lang="en">${escapeHTML(w.word)}</strong><span class="text-sub text-sm">${w.covered?'已覆盖':'未覆盖'}</span></div><p class="text-sub text-sm">${[w.va?'VA '+w.va:'',w.toefl?'TOEFL 标签':'',w.coca?'COCA '+w.coca.toLocaleString('en-US'):'COCA 无排名'].filter(Boolean).join(' · ')}</p>${w.covered?`<p class="text-sub text-sm" data-source-evidence-state="${ev.snapshots.get(w.word).state}">${readingContextLabels[ev.snapshots.get(w.word).state]} · 不同题干答对 ${ev.snapshots.get(w.word).passed} / ${ev.snapshots.get(w.word).total}</p>`:'<p class="text-sub text-sm">尚无课程填空题，不评估证据。</p>'}<div class="reading-actions"><button type="button" class="lex-return-action" data-source-dictionary="${escapeHTML(w.word)}">查看词义 →</button>${w.covered?`<button type="button" class="lex-return-action" data-source-course="${escapeHTML(w.word)}">首学课程 →</button>${(()=>{const a=readingSourcePractice(w.word,ev.snapshots.get(w.word));return a?`<button type="button" class="lex-return-action" data-source-practice="${escapeHTML(w.word)}" aria-label="${escapeHTML(a.label+' · '+w.word)}">${escapeHTML(a.label)} →</button>`:''})()}`:''}</div>${w.covered?readingSourceSkillMarkup(w.word,ev.snapshots.get(w.word)):''}</div>`).join('');
 readingSourceUpdateHTML(rowHost,resultHTML,()=>{
 for(const el of rowHost.querySelectorAll('details[data-source-skill-detail]'))if(openSkills.has(el.dataset.sourceSkillDetail))el.open=true;
 if(activeRow){const row=[...rowHost.querySelectorAll('[data-source-row]')].find(x=>x.dataset.sourceRow===activeRow.dataset.sourceRow);const target=activeSummary?row?.querySelector('summary'):activeAction?[...(row?.querySelectorAll('button')||[])].find(b=>b.dataset[activeAction]!==undefined):null;(target||$('reading-source-status')).focus({preventScroll:true});}
 });
 $('reading-source-page').textContent=pages?`${readingSourcePage+1} / ${pages}`:'0 / 0';$('reading-source-prev').disabled=readingSourcePage===0;$('reading-source-next').disabled=readingSourcePage+1>=pages;
 $('reading-source-bottom').hidden=pages<2; $('reading-source-page-bottom').textContent=$('reading-source-page').textContent; $('reading-source-prev-bottom').disabled=$('reading-source-prev').disabled; $('reading-source-next-bottom').disabled=$('reading-source-next').disabled;
}
function installReadingSource(){
 const panel=$('reading-source-audit'),resetPage=()=>{readingSourcePage=0;renderReadingSource()};
 $('reading-source-open').addEventListener('click',()=>{panel.open=true;renderReadingSource();panel.querySelector('summary').focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'instant'})});
 panel.addEventListener('toggle',()=>{if(panel.open)renderReadingSource()});
 for(const id of ['reading-source-kind','reading-source-level','reading-source-state','reading-source-sort','reading-source-page-size'])$(id).addEventListener('change',resetPage);
 $('reading-source-evidence').addEventListener('change',()=>{if($('reading-source-evidence').value!=='all'&&$('reading-source-state').value==='gap')rootSyncSelect('reading-source-state','covered');resetPage()});
 $('reading-source-state').addEventListener('change',()=>{if($('reading-source-state').value==='gap'&&$('reading-source-evidence').value!=='all'){rootSyncSelect('reading-source-evidence','all');resetPage()}});
 const query=$('reading-source-query');let composing=false;
 query.addEventListener('compositionstart',()=>{composing=true});
 query.addEventListener('compositionend',()=>{composing=false;resetPage()});
 query.addEventListener('input',e=>{if(!composing&&!e.isComposing)resetPage()});
 query.addEventListener('keydown',e=>{if(composing||e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;if(e.key==='Escape'&&query.value){e.preventDefault();query.value='';resetPage();return;}if(e.key==='Enter'||e.key==='ArrowDown'){const first=$('reading-source-results').querySelector('[data-source-dictionary]');if(first){e.preventDefault();first.focus({preventScroll:true});first.scrollIntoView({block:'nearest',behavior:'instant'});}}});
 panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='reading-source-clear-query'){$('reading-source-query').value='';resetPage();$('reading-source-query').focus({preventScroll:true});return}
 if(b.id==='reading-source-next-gap'){const inventory=readingSourceInventory(),i=inventory.levels.findIndex(x=>x.covered<x.total);if(i<0&&inventory.summary.toefl.covered===inventory.summary.toefl.total)return;rootSyncSelect('reading-source-kind',i<0?'toefl':'va');rootSyncSelect('reading-source-level',i<0?'all':String(i+1));rootSyncSelect('reading-source-state','gap');rootSyncSelect('reading-source-evidence','all');rootSyncSelect('reading-source-sort','frequency');$('reading-source-query').value='';resetPage();$('reading-source-status').focus({preventScroll:true});$('reading-source-status').scrollIntoView({block:'nearest',behavior:'instant'});return}
 if(b.id==='reading-source-reset'){rootSyncSelect('reading-source-kind',readingSourceDefaultKind());rootSyncSelect('reading-source-level','all');rootSyncSelect('reading-source-state','gap');rootSyncSelect('reading-source-evidence','all');rootSyncSelect('reading-source-sort','alpha');rootSyncSelect('reading-source-page-size','15');$('reading-source-query').value='';resetPage();return}
 if(b.dataset.sourceKind){rootSyncSelect('reading-source-kind',b.dataset.sourceKind);rootSyncSelect('reading-source-level','all');resetPage();return}
 if(b.dataset.sourceEvidenceFilter){const k=b.dataset.sourceEvidenceFilter,next=$('reading-source-evidence').value===k?'all':k;rootSyncSelect('reading-source-evidence',next);if(next!=='all'&&$('reading-source-state').value==='gap')rootSyncSelect('reading-source-state','covered');resetPage();return}
 if(b.dataset.readingSourceLevel){const same=$('reading-source-kind').value==='va'&&$('reading-source-level').value===b.dataset.readingSourceLevel;rootSyncSelect('reading-source-kind','va');rootSyncSelect('reading-source-level',same?'all':b.dataset.readingSourceLevel);resetPage();$('reading-source-status').scrollIntoView({block:'nearest',behavior:'instant'});return}
 if(b.id==='reading-source-show-covered'){rootSyncSelect('reading-source-state','covered');resetPage();$('reading-source-status').focus({preventScroll:true});return}
 if(/^reading-source-(prev|next)(-bottom)?$/.test(b.id)){if(b.disabled)return;readingSourcePage+=b.id.includes('-prev')?-1:1;renderReadingSource();$('reading-source-status').scrollIntoView({block:'nearest',behavior:'instant'});if(b.id.endsWith('-bottom')||b.disabled)$('reading-source-status').focus({preventScroll:true});return}
 if(b.dataset.sourceDictionary&&lookup.has(b.dataset.sourceDictionary)){openLinkedWord(b.dataset.sourceDictionary);return}
 if(b.dataset.sourceSkill){openReadingSourceSkill(b.dataset.sourceSkill);return}
 if(b.dataset.sourcePractice){openReadingSourcePractice(b.dataset.sourcePractice);return}
 if(b.dataset.sourceCourse){const w=b.dataset.sourceCourse,src=readingTargetSource.get(w);if(src){const i=readingLessons.indexOf(src[0]);openWordCourse(i,w)} }
 });
}
function installPersonalReading(){const panel=$('reading-personal-plan');$('reading-personal-open').addEventListener('click',()=>{panel.open=true;renderPersonalReading();panel.querySelector('summary').focus({preventScroll:true});panel.scrollIntoView({block:'start',behavior:'instant'})});panel.addEventListener('toggle',()=>{if(panel.open)renderPersonalReading()});panel.addEventListener('change',e=>{if(['reading-personal-load','reading-personal-length'].includes(e.target.id))renderPersonalReading()});panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='reading-personal-refresh'){renderPersonalReading();return}if(b.id==='reading-personal-rate'){const f=$('reading-feedback-panel');f.open=true;f.querySelector('summary').focus({preventScroll:true});f.scrollIntoView({block:'start',behavior:'instant'});return}if(b.dataset.personalReading===undefined)return;const i=Number(b.dataset.personalReading);if(personalReadingSelection().rows.some(x=>x.i===i))selectReading(i);else{renderPersonalReading();toast('学习记录或候选课已变化，请重新选择。');}});}
function readingEvidenceCandidates(l,cache=new Map()){
 const current=readingPassageEvidence(l,cache),words=new Set([...current.assigned,...current.incidental]),f=readingFeedback(l),length=readingPassageLength(l),out=[];
 for(const [i,x] of readingLessons.entries()){
  if(x.id===l.id||!x.review_only||readingEverFinished(x)||!x.recap.length)continue;
  const n=readingPassageLength(x);if(f.level===3&&n>=length||f.level===1&&n<=length)continue;
  const overlap=x.recap.filter(w=>words.has(w));if(!overlap.length)continue;
  if(!x.recap.every(w=>{if(!cache.has(w))cache.set(w,readingContextSnapshot(w));return cache.get(w).state!=='untried'}))continue;
  const weak=overlap.filter(w=>cache.get(w).state==='weak').length,single=overlap.filter(w=>cache.get(w).state==='single').length;
  const profile=readingPassageEvidence(x,cache);out.push({i,n,overlap,weak,single,untried:profile.groups.untried.length,tracked:profile.assigned.length+profile.incidental.length});
 }
 return out.sort((a,b)=>b.weak-a.weak||b.single-a.single||b.overlap.length-a.overlap.length||a.untried-b.untried||Math.abs(a.n-length)-Math.abs(b.n-length)||a.i-b.i).slice(0,3);
}
function renderReadingPassageEvidence(){
 const panel=$('reading-passage-evidence');if(!panel.open||!$('reading-tools-menu').open)return;
 const l=readingLessons[readingIndex],cache=new Map(),{assigned,incidental,inflectedOnly,forms,groups}=readingPassageEvidence(l,cache),host=$('reading-passage-evidence-content');
 const candidates=readingEvidenceCandidates(l,cache),stamp=JSON.stringify([l.id,groups,candidates]);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 const words=(xs)=>xs.map(w=>`<span lang="en">${escapeHTML(w)}</span>`).join(' · ');
 const familyOpen=host.dataset.familyLesson===l.id&&host.querySelector('[data-reading-family-links]')?.open;host.dataset.familyLesson=l.id;
 host.innerHTML=`<p class="text-sub text-sm">${assigned.length} 个本课指定词 · ${incidental.length} 个正文中额外出现的既有目标词（其中 ${inflectedOnly.length} 个仅通过词形映射识别）。</p>`+(Object.keys(forms).length?`<details class="lex-original-meaning"><summary>词形匹配明细 · ${Object.keys(forms).length} 个词</summary><div class="text-sub text-sm" lang="en">${Object.entries(forms).map(([w,fs])=>`${fs.map(escapeHTML).join(' / ')} → ${escapeHTML(w)}`).join(' · ')}</div></details>`:'')+Object.entries(readingContextLabels).map(([k,label])=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><div class="reading-meta"><strong>${label}</strong><span class="text-sub text-sm tabular-nums">${groups[k].length} 词</span></div>${groups[k].length?`<div class="text-sub text-sm">${words(groups[k])}</div>`:''}</div>`).join('')+readingPassageFamilyHTML(l)+`<div class="minor-title">相关回练 · 可选</div><p class="text-sub text-sm">只推荐未完成且所有指定复现词都有填空记录的课程，优先重叠的薄弱词、单语境词；若已评价本课难度，也考虑篇幅方向。</p>`+(candidates.length?candidates.map(c=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><button type="button" class="lex-return-action" data-reading-evidence-lesson="${c.i}">第 ${c.i+1} 课 · ${escapeHTML(readingLessons[c.i].title)} →</button><div class="text-sub text-sm">${c.n} 词 · 重叠 ${c.overlap.length} 词（需巩固 ${c.weak}，单语境 ${c.single}）· 已追踪词：${c.untried}/${c.tracked} 无填空记录</div><div class="text-sub text-sm">${words(c.overlap)}</div></div>`).join(''):'<p class="text-sub text-sm">暂无符合条件的相关回练；可继续原计划。</p>');
 if(familyOpen){const f=host.querySelector('[data-reading-family-links]');if(f)f.open=true}
}
function installReadingPassageEvidence(){const tools=$('reading-tools-menu');tools.addEventListener('toggle',()=>{if(tools.open)renderReadingPassageEvidence()});const p=$('reading-passage-evidence');p.addEventListener('toggle',()=>{if(p.open)renderReadingPassageEvidence()});p.addEventListener('click',e=>{const b=e.target.closest('[data-reading-evidence-lesson]');if(!b)return;const i=Number(b.dataset.readingEvidenceLesson);if(readingEvidenceCandidates(readingLessons[readingIndex]).some(x=>x.i===i)){selectReading(i);focusReadingPassage()}})}
function readingProfileText(l){const p=readingPassageProfile(l);return `${p.paragraphs} 段 · 约 ${p.sentences} 句 · 平均 ${p.average.toFixed(1)} 词/句 · ${p.targets} 新目标词 / ${p.recaps} 复现词`}
function readingLengthBand(l){const n=readingPassageLength(l);return n<100?"short":n<180?"medium":"long"}
// Static search keys are built once; only the visible page creates DOM nodes.
const readingDirectoryPageSize=20;
// Accept common list separators, while preserving apostrophes and hyphens in headwords.
const readingDirectoryQuery=value=>normalizeQuery(String(value||'').replace(/[,;，；、]+/g,' '));
let readingDirectoryIndex;
function getReadingDirectoryIndex(){return readingDirectoryIndex??=readingLessons.map((l,i)=>{const g=readingTrackByLesson.get(l.id);return {l,i,g,band:readingLengthBand(l),corpus:[l.title,l.topic,g?.title||'',`lesson ${i+1}`,String(i+1).padStart(2,'0'),...l.targets,...l.recap].map(readingDirectoryQuery).join(' ')}});}
let readingDirectoryPage=0,readingDirectoryLastIndex=-1,readingDirectoryHTML='',readingDirectoryRows=[],syncReadingDirectorySearch=()=>{};
// Only cloze evidence determines this status; other practice and reading feedback are independent.
function readingDirectoryState(l){
 if(readingEverFinished(l))return 'finished';
 const p=readingRecord(l),attempted=l.recap.some(w=>Number(p['re:'+w])>0||Number(p['rh:'+w])>0)||(!l.review_only&&l.exercises.some((q,i)=>Number(p['q'+i])>0||Number(p['e'+i])>0||Number(p['a'+i])>0));
 return attempted?'started':'unstarted';
}
const readingDirectoryStateLabels={finished:'已完成填空',started:'填空进行中',unstarted:'尚无填空记录'};
// Find another unfinished cloze lesson in the current ordered, filtered result.
// Prefer started lessons, then unsubmitted drafts, then other unstarted lessons. Exclude current.
function readingDirectoryContinueCandidate(rows=readingDirectoryRows,stateOf=readingDirectoryState,draftsOf=readingValidDraftRows){
 const current=rows.findIndex(x=>x.i===readingIndex);
 let firstDraft=null,firstUnstarted=null;
 for(let offset=1;offset<=rows.length;offset++){
  const row=rows[(current+offset)%rows.length];
  if(row.i===readingIndex)continue;
  const state=stateOf(row.l);
  if(state==='started')return row;
  if(!firstDraft&&draftsOf(row.l).length)firstDraft=row;
  if(state==='unstarted'&&!firstUnstarted)firstUnstarted=row;
 }
 return firstDraft||firstUnstarted;
}
// Build exact-word postings only on first nonempty exact-word search. All rows
// remain in original order; progress filters are evaluated live, never cached.
let readingDirectoryPostings=null;
function readingExactDirectoryPostings(){
 if(readingDirectoryPostings)return readingDirectoryPostings;
 const maps={target:new Map(),recap:new Map(),assigned:new Map()};
 for(const row of getReadingDirectoryIndex()){
  const add=(map,w)=>{if(!map.has(w))map.set(w,[]);map.get(w).push(row)};
  for(const w of row.l.targets)add(maps.target,w);
  for(const w of row.l.recap)add(maps.recap,w);
  for(const w of new Set([...row.l.targets,...row.l.recap]))add(maps.assigned,w);
 }
 return readingDirectoryPostings=maps;
}
let readingDirectoryStaticCache=null;
function readingDirectoryStaticMatches(tokens,match,track,length,type){
 const key=JSON.stringify([tokens,match,track,length,type]);
 if(readingDirectoryStaticCache?.key===key)return readingDirectoryStaticCache.rows;
 let candidates=getReadingDirectoryIndex();
 if(tokens.length&&match!=='all'){
  const map=readingExactDirectoryPostings()[match]||readingExactDirectoryPostings().assigned;
  for(const t of tokens){const posting=map.get(t);if(!posting)return [];if(posting.length<candidates.length)candidates=posting;}
 }else if(tokens.length){
  const numeric=tokens.find(t=>/^\d+$/.test(t));
  if(numeric!==undefined){const row=getReadingDirectoryIndex()[Number(numeric)-1];if(!row)return [];candidates=[row];}
 }
 const rows=candidates.filter(({l,i,g,band,corpus})=>{
  if(track!=='all'&&g?.id!==track)return false;
  if(length!=='all'&&band!==length)return false;
  if(type==='new'&&!l.targets.length||type==='review'&&!l.review_only)return false;
  if(!tokens.every(t=>match==='all'?(/^\d+$/.test(t)?Number(t)===i+1:corpus.includes(t)):match==='target'?l.targets.includes(t):match==='recap'?l.recap.includes(t):l.targets.includes(t)||l.recap.includes(t)))return false;
  return true;
 });
 readingDirectoryStaticCache={key,rows};return rows;
}
function readingDirectoryMatches(tokens,match,track,status,length,type,stateOf=readingDirectoryState,draftsOf=readingValidDraftRows){
 const rows=readingDirectoryStaticMatches(tokens,match,track,length,type);
 // Always return a fresh array: the caller may reverse or sort it.
 if(status==='all')return rows.slice();
 return rows.filter(({l})=>status==='draft'?draftsOf(l).length>0:status==='unfinished'?stateOf(l)!=='finished':stateOf(l)===status);
}
// Shortcut counts ignore only the status filter; they share all other constraints.
function readingDirectoryScope(rows,status,stateOf,draftsOf){
 const selected=[];let started=0,draft=0;
 for(const row of rows){const state=stateOf(row.l),hasDraft=draftsOf(row.l).length>0;
  if(state==='started')started++;if(hasDraft)draft++;
  if(status==='all'||(status==='draft'?hasDraft:status==='unfinished'?state!=='finished':state===status))selected.push(row);
 }
 return {rows:selected,started,draft};
}
function readingDirectorySnapshot(){
 const states=new Map(),drafts=new Map();
 return {stateOf:l=>{if(!states.has(l.id))states.set(l.id,readingDirectoryState(l));return states.get(l.id)},draftsOf:l=>{if(!drafts.has(l.id))drafts.set(l.id,readingValidDraftRows(l));return drafts.get(l.id)}};
}
function renderReadingDirectory({follow=false,reset=false}={}){
 const query=readingDirectoryQuery($('reading-directory-search').value),tokens=[...new Set(query.split(' ').filter(Boolean))],track=$('reading-directory-track').value,status=$('reading-directory-status').value,length=$('reading-directory-length').value,type=$('reading-directory-type').value,order=$('reading-directory-order').value,match=$('reading-directory-match').value;
 syncReadingDirectorySearch();
 const {stateOf,draftsOf}=readingDirectorySnapshot();
 const scope=readingDirectoryScope(readingDirectoryStaticMatches(tokens,match,track,length,type),status,stateOf,draftsOf),rows=scope.rows;
 if(order==='newest')rows.reverse();
 else if(order==='shortest'||order==='longest')rows.sort((a,b)=>(order==='shortest'?1:-1)*(readingPassageLength(a.l)-readingPassageLength(b.l))||a.i-b.i);
 readingDirectoryRows=rows;
 $('reading-directory-search').placeholder=match==='all'?'搜索课程、主题或词汇':'完整英文词头（空格或逗号分隔）';
 const position=rows.findIndex(x=>x.i===readingIndex),pages=Math.ceil(rows.length/readingDirectoryPageSize);
 if(reset)readingDirectoryPage=0;
 else if((follow||readingDirectoryLastIndex!==readingIndex)&&position>=0)readingDirectoryPage=Math.floor(position/readingDirectoryPageSize);
 readingDirectoryLastIndex=readingIndex;
 readingDirectoryPage=Math.max(0,Math.min(readingDirectoryPage,Math.max(0,pages-1)));
 const start=readingDirectoryPage*readingDirectoryPageSize,end=Math.min(start+readingDirectoryPageSize,rows.length);
 $('reading-directory-count').textContent=`${rows.length} / ${readingLessons.length} 课`;
 const progressCounts={finished:0,started:0,unstarted:0};for(const row of rows)progressCounts[stateOf(row.l)]++;
 const {finished:finishedCount,started:startedCount}=progressCounts,scopeProgress=$('reading-directory-scope-progress');
 scopeProgress.hidden=!rows.length;scopeProgress.textContent=rows.length?`当前结果 · 曾完成填空 ${finishedCount} 课 · 尚未完成 ${rows.length-finishedCount} 课${startedCount?`（其中 ${startedCount} 课进行中）`:''}`:'';
 const startedShortcut=$('reading-directory-started');startedShortcut.hidden=!scope.started&&status!=='started';startedShortcut.setAttribute('aria-pressed',String(status==='started'));$('reading-directory-started-label').textContent=status==='started'?'显示全部填空状态':'仅看填空进行中';$('reading-directory-started-count').textContent=status==='started'?'':`${scope.started} 课`;if(startedShortcut.hidden&&document.activeElement===startedShortcut)$('reading-directory-search').focus({preventScroll:true});
 $('reading-directory-academic').setAttribute('aria-pressed',String(track==='academic-integrated'));
 $('reading-directory-senses').setAttribute('aria-pressed',String(track==='sense-contexts'));
 $('reading-directory-drafts').setAttribute('aria-pressed',String(status==='draft'));
 $('reading-directory-drafts-label').textContent=status==='draft'?'显示全部填空状态':'有练习草稿';
 $('reading-directory-drafts-count').textContent=status==='draft'?'':`${scope.draft} 课`;
 $('reading-directory-senses-count').textContent=`${readingTracks.find(g=>g.id==='sense-contexts')?.lessons.length||0} 课`;
 $('reading-directory-academic-count').textContent=`${readingTrackByLesson.size?readingTracks.find(g=>g.id==='academic-integrated')?.lessons.length||0:0} 课`;
 $('reading-directory-current').textContent=position>=0?`当前第 ${readingIndex+1} 课 · ${readingTrackByLesson.get(readingLessons[readingIndex].id)?.title||''}${position<start||position>=end?' · 位于第 '+(Math.floor(position/readingDirectoryPageSize)+1)+' 页':''}`:`当前第 ${readingIndex+1} 课不在筛选结果中；正文未改变。`;
 $('reading-directory-locate').textContent=position>=0?'定位当前课':'清除筛选并定位当前课';
 const candidate=readingDirectoryContinueCandidate(rows,stateOf,draftsOf),continueButton=$('reading-directory-continue');
 continueButton.disabled=!candidate;
 continueButton.textContent=candidate?`${stateOf(candidate.l)==='started'?'继续进行中':draftsOf(candidate.l).length?'继续草稿':'继续筛选结果'} · 第 ${candidate.i+1} 课`:'没有其他待继续课程';
 const preview=$('reading-directory-continue-preview');preview.hidden=!candidate;
 $('reading-directory-continue-title').textContent=candidate?candidate.l.title:'';
 $('reading-directory-continue-score').textContent=candidate?`独立答对 ${readingScore(candidate.l)} / ${candidate.l.review_only?candidate.l.recap.length:candidate.l.exercises.length}${draftsOf(candidate.l).length?' · 有未提交草稿（不计成绩）':''}`:'';

 const activeFilters=[['track','all'],['status','all'],['length','all'],['type','all'],['match','all'],['order','original']].map(([key,base])=>{const el=$('reading-directory-'+key);return el.value!==base?el.selectedOptions[0]?.textContent?.trim():null}).filter(Boolean);
 const filterCount=$('reading-directory-filter-count'),filterSummary=$('reading-directory-filter-summary');
 filterCount.dataset.active=String(activeFilters.length>0);filterCount.textContent=activeFilters.length?`已应用 ${activeFilters.length} 项`:'6 个可选条件';
 filterSummary.hidden=!activeFilters.length;filterSummary.textContent=activeFilters.join(' · ');
 const hasConstraints=track!=='all'||status!=='all'||length!=='all'||type!=='all'||match!=='all';
 const recoverable=!rows.length&&hasConstraints?readingDirectoryMatches(tokens,'all','all','all','all','all').length:0;
 $('reading-directory-refine-row').hidden=!recoverable;
 $('reading-directory-refine').textContent=(query?'保留关键词，清除筛选':'清除筛选')+(recoverable?` · ${recoverable} 课`:'');
 $('reading-directory-reset-row').hidden=!$('reading-directory-search').value&&track==='all'&&status==='all'&&length==='all'&&type==='all'&&order==='original'&&match==='all';
 $('reading-directory-clear').hidden=!$('reading-directory-search').value;
 const host=$('reading-lessons'),active=document.activeElement?.closest('[data-reading-index]');
 const html=rows.length?rows.slice(start,end).map(({l:x,i,g})=>{
  const wordMatches=w=>tokens.some(t=>match==='all'?w.includes(t):w===t),targets=query&&match!=='recap'?x.targets.filter(wordMatches):[],recaps=query&&match!=='target'?x.recap.filter(wordMatches):[];
  const matched=[targets.length?`目标词：${targets.join('、')}`:'',recaps.length?`复现词：${recaps.join('、')}`:''].filter(Boolean).join(' · ');
  return `<button type="button" class="reading-lesson" data-reading-index="${i}" ${i===readingIndex?'aria-current="step"':''}><span class="reading-lesson-number">${String(i+1).padStart(2,'0')}</span><span><strong lang="en">${escapeHTML(x.title)}</strong><small>${escapeHTML(x.topic)} · ${readingDirectoryStateLabels[stateOf(x)]}</small><small>${readingPassageLength(x)} words · ${[x.targets.length?`${x.targets.length} 新词`:"",x.recap.length?`${x.recap.length} 复现词`:""].filter(Boolean).join(" / ")||"无指定目标词"} · ${x.targets.length&&x.recap.length?"主练习":""}独立答对 ${readingScore(x)}/${readingTotal(x)}</small>${matched?`<small>${escapeHTML(matched)}</small>`:''}${draftsOf(x).length?'<small>有未提交草稿</small>':''}</span>${stateOf(x)==='finished'?'<span aria-label="练习完成">✓</span>':''}</button>`;
 }).join(''):`<p class="text-sub text-sm">${recoverable?'当前筛选没有结果，清除筛选即可恢复课程。':query?'没有匹配当前关键词的课程。请尝试其他关键词。':'没有符合条件的课程。'}</p>`;
 if(html!==readingDirectoryHTML){host.innerHTML=html;readingDirectoryHTML=html;if(active)(host.querySelector(`[data-reading-index="${active.dataset.readingIndex}"]`)||host.querySelector('[data-reading-index]')||$('reading-directory-search')).focus({preventScroll:true});}
 const label=pages?`${readingDirectoryPage+1} / ${pages} · ${start+1}–${end}`:'0 / 0';
 for(const suffix of ['', '-bottom']){$('reading-directory-page'+suffix).textContent=label;$('reading-directory-prev'+suffix).disabled=readingDirectoryPage===0;$('reading-directory-next'+suffix).disabled=readingDirectoryPage+1>=pages;}
 const jump=$('reading-directory-jump'),jumpStamp=String(rows.length);
 if(jump.dataset.options!==jumpStamp){jump.replaceChildren(...Array.from({length:pages},(_,i)=>new Option(`第 ${i+1} 页 · ${i*readingDirectoryPageSize+1}–${Math.min(rows.length,(i+1)*readingDirectoryPageSize)}`,String(i))));jump.dataset.options=jumpStamp;}
 if(pages)rootSyncSelect('reading-directory-jump',String(readingDirectoryPage));
 $('reading-directory-jump-row').hidden=pages<2;
 $('reading-directory-pager').hidden=pages===0;$('reading-directory-bottom').hidden=pages<2;
}
// A compositionend may be followed by an input event with the same normalized text.
function installReadingDirectorySearch(input,refresh,firstResult,focusResult){
 let composing=false,last=readingDirectoryQuery(input.value);
 const sync=()=>{const next=readingDirectoryQuery(input.value);if(next===last){$('reading-directory-clear').hidden=!input.value;$('reading-directory-reset-row').hidden=!input.value&&['track','status','length','type','match','order'].every(k=>$('reading-directory-'+k).value===(k==='order'?'original':'all'));return}last=next;refresh()};
 input.addEventListener('compositionstart',()=>{composing=true});
 input.addEventListener('compositionend',()=>{composing=false;sync()});
 input.addEventListener('input',e=>{if(!composing&&!e.isComposing)sync()});
 input.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||composing||e.isComposing||e.keyCode===229)return;
  if(e.key==='Escape'&&input.value){e.preventDefault();input.value='';last='';refresh();return}
  if(!['Enter','ArrowDown'].includes(e.key))return;
  const first=firstResult();if(first){e.preventDefault();focusResult(first)}
 });
 // Programmatic search changes (clear/reset/word link) do not fire input.
 return ()=>{last=readingDirectoryQuery(input.value)};
}
function installReadingDirectory(){
 const select=$('reading-directory-track');for(const g of readingTracks){const opt=document.createElement('option');opt.value=g.id;opt.textContent=`${g.title} · ${g.lessons.length} 课`;select.append(opt)}
 const resetPage=()=>renderReadingDirectory({reset:true});
 const focusDirectoryResult=el=>{if(el)revealReadingNode(el,true)};
 $('reading-lessons').addEventListener('keydown',e=>{const current=e.target.closest('[data-reading-index]');if(!current||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;if(e.key==='Escape'){e.preventDefault();focusDirectoryResult($('reading-directory-search'));return;}const keys=['ArrowDown','ArrowUp','Home','End'];if(!keys.includes(e.key))return;const pageItems=[...$('reading-lessons').querySelectorAll('[data-reading-index]')],i=pageItems.indexOf(current);if(i<0)return;e.preventDefault();const delta=e.key==='ArrowDown'?1:-1;const next=e.key==='Home'?0:e.key==='End'?pageItems.length-1:i+delta;if(next>=0&&next<pageItems.length){focusDirectoryResult(pageItems[next]);return}const target=readingDirectoryPage+delta;if(target<0||target>=Math.ceil(readingDirectoryRows.length/readingDirectoryPageSize))return;readingDirectoryPage=target;renderReadingDirectory();const items=$('reading-lessons').querySelectorAll('[data-reading-index]');focusDirectoryResult(delta>0?items[0]:items[items.length-1]);});
 const clearFilters=()=>{$('reading-directory-search').value='';for(const id of ['reading-directory-track','reading-directory-status','reading-directory-length','reading-directory-type','reading-directory-match'])rootSyncSelect(id,'all');rootSyncSelect('reading-directory-order','original');};
 const directorySearch=$('reading-directory-search');syncReadingDirectorySearch=installReadingDirectorySearch(directorySearch,resetPage,()=> $('reading-lessons').querySelector('[data-reading-index]'),focusDirectoryResult);for(const id of ['reading-directory-track','reading-directory-status','reading-directory-length','reading-directory-type','reading-directory-match','reading-directory-order'])$(id).addEventListener('change',resetPage);
 $('reading-directory-jump').addEventListener('change',()=>{const page=Number($('reading-directory-jump').value);if(Number.isInteger(page)&&page>=0&&page<Math.ceil(readingDirectoryRows.length/readingDirectoryPageSize)){readingDirectoryPage=page;renderReadingDirectory();}});
 $('reading-directory-clear').addEventListener('click',()=>{$('reading-directory-search').value='';resetPage();$('reading-directory-search').focus({preventScroll:true})});
 $('reading-directory-reset').addEventListener('click',()=>{clearFilters();resetPage();$('reading-directory-search').focus({preventScroll:true})});
 $('reading-directory-refine').addEventListener('click',()=>{const query=$('reading-directory-search').value,order=$('reading-directory-order').value;clearFilters();$('reading-directory-search').value=query;rootSyncSelect('reading-directory-order',order);resetPage();$('reading-directory-search').focus({preventScroll:true})});
 $('reading-word-detail').addEventListener('click',e=>{const b=e.target.closest('[data-reading-directory-word]');if(!b)return;const order=$('reading-directory-order').value;clearFilters();rootSyncSelect('reading-directory-order',order);rootSyncSelect('reading-directory-match','assigned');$('reading-directory-filter-panel').open=true;$('reading-directory-search').value=b.dataset.readingDirectoryWord;resetPage();focusDirectoryResult($('reading-directory-heading'));});
 for(const [id,track] of [['reading-directory-academic','academic-integrated'],['reading-directory-senses','sense-contexts']])$(id).addEventListener('click',()=>{const active=select.value===track;rootSyncSelect('reading-directory-track',active?'all':track);resetPage();});
 $('reading-directory-drafts').addEventListener('click',()=>{const active=$('reading-directory-status').value==='draft';rootSyncSelect('reading-directory-status',active?'all':'draft');resetPage();});
 $('reading-directory-started').addEventListener('click',()=>{const active=$('reading-directory-status').value==='started';rootSyncSelect('reading-directory-status',active?'all':'started');resetPage();if($('reading-directory-started').hidden)focusDirectoryResult($('reading-directory-search'));});
 $('reading-directory-continue').addEventListener('click',()=>{const candidate=readingDirectoryContinueCandidate();if(candidate)selectReading(candidate.i);else renderReadingDirectory()});
 $('reading-directory-locate').addEventListener('click',()=>{if(!readingDirectoryRows.some(x=>x.i===readingIndex)){const order=$('reading-directory-order').value;clearFilters();rootSyncSelect('reading-directory-order',order);}renderReadingDirectory({follow:true});const active=$('reading-lessons').querySelector('[aria-current="step"]');if(active){focusDirectoryResult(active)}});
 for(const suffix of ['', '-bottom'])for(const [direction,delta] of [['prev',-1],['next',1]]){$('reading-directory-'+direction+suffix).addEventListener('click',()=>{readingDirectoryPage+=delta;renderReadingDirectory();focusDirectoryResult($('reading-lessons').querySelector('[data-reading-index]'))})}
 $('reading-open-directory').addEventListener('click',()=>{renderReadingDirectory({follow:true});focusDirectoryResult($('reading-directory-heading'))});
}
function readingResetVisibility(b,hide){b.hidden=hide;b.closest("[data-reading-reset-wrap]").hidden=hide;}
function readingSourceTarget(form){const l=readingLessons[readingIndex];if(!l||!form?.isConnected||!$('reading-exercises').contains(form)||form.dataset.sourceLesson!==l.id||!/^\d+$/.test(form.dataset.readingExercise||''))return null;const i=Number(form.dataset.readingExercise);if(!Number.isSafeInteger(i)||$('reading-exercise-'+i)!==form)return null;const q=l.exercises[i];return q?{l,i,q}:null;}
function readingExerciseFeedback(i,message){const l=readingLessons[readingIndex],q=l.exercises[i],record=readingRecord(l),status=record['q'+i],form=$('reading-exercise-'+i);if(!form)return;const feedback=form.querySelector('.reading-feedback');feedback.textContent=message||(status===1?'已答对：'+q.word+' · '+q.collocation:status===2?'参考答案：'+q.word+' · '+q.collocation:'');form.querySelector('input').disabled=status===1;form.querySelector('.reading-answer-row').hidden=status===1;form.querySelector('button[type=submit]').disabled=status===1;form.querySelector('[data-reading-reveal]').disabled=status===1||status===2;readingResetVisibility(form.querySelector('[data-reading-source-reset]'),status!==2);form.dataset.result=status===1?'correct':status===2?'revealed':message?'retry':'';if(status===1)form.querySelector('input').value=q.word}
// Semantic discrimination is separate evidence, using stable question IDs in the existing course backup.
// Sense-specific authored edges. Membership is indexed in both directions, not treated as transitive synonymy.
const courseNetworks=EDITORIAL.semantic_networks||[];
const networksByWord=new Map(),networksByLesson=new Map();
for(const n of courseNetworks){networksByLesson.set(n.lesson,n);for(const w of new Set([n.anchor,...n.edges.map(e=>e.word)])){if(!networksByWord.has(w))networksByWord.set(w,[]);networksByWord.get(w).push(n)}}
function networkLinks(word){const groups=networksByWord.get(word)||[];if(!groups.length)return '';return `<section class="reading-word-detail" data-surface="inset"><div class="minor-title">课程语义网络 · 义项联系</div><div class="reading-actions">${groups.map(n=>`<button type="button" class="lex-return-action" data-network-open="${escapeHTML(n.id)}">${escapeHTML(n.title)} ↗</button>`).join('')}</div></section>`}
// Match all search tokens against authored concept labels, members, frames and collocations.
const networkSearchText=new Map(courseNetworks.map(n=>[n.id,normalizeQuery([n.anchor,n.title,n.intent,n.note,...n.edges.flatMap(e=>[e.word,e.relation,e.note,e.collocation]),...(n.frames||[]).flatMap(f=>[f.title,f.pattern,f.example,f.translation,f.note])].join(' '))]));
const networkLessonsById=new Map(readingLessons.map(l=>[l.id,l]));
function networkMatchedMembers(n,tokens,exact=false){return [...new Set(n.edges.map(e=>e.word))].filter(w=>{const word=normalizeQuery(w);return w!==n.anchor&&tokens.some(t=>t===word||(!exact&&t.length>=3&&/^[a-z][a-z-]*$/.test(t)&&word.startsWith(t)))})}
function networkSearchRank(n,q,tokens){const anchor=normalizeQuery(n.anchor);return !q?5:anchor===q?0:tokens.includes(anchor)?1:networkMatchedMembers(n,tokens,true).length?2:tokens.some(t=>t.length>=3&&anchor.startsWith(t))?3:networkMatchedMembers(n,tokens).length?4:5}
function networkProgress(n){const l=networkLessonsById.get(n.lesson),total=n.exercises.length,correct=l?n.exercises.filter(q=>[1,2].includes(semanticEvidence(l,q))).length:0;return {total,correct,complete:total>0&&correct===total}}
let networkIndexQuery=null,networkIndexCandidates=[],networkIndexHTML=null;
function networkCandidates(q,tokens){
 if(q!==networkIndexQuery){networkIndexQuery=q;networkIndexCandidates=courseNetworks.filter(n=>tokens.every(t=>networkSearchText.get(n.id).includes(t))).map(n=>({n,rank:networkSearchRank(n,q,tokens),members:networkMatchedMembers(n,tokens)})).sort((a,b)=>a.rank-b.rank)}
 return networkIndexCandidates;
}
function networkIndex(){
 const count=document.querySelector('#course-network-index .atlas-curated-count'),totalLabel=courseNetworks.length+' 组';if(count.textContent!==totalLabel)count.textContent=totalLabel;
 if(!$('course-network-index').open)return;
 const host=$('network-index-list'),q=normalizeQuery($('network-index-search').value),tokens=q.split(' ').filter(Boolean),unfinished=$('network-index-unfinished').checked;
 const eligible=networkCandidates(q,tokens).map(entry=>({...entry,p:networkProgress(entry.n)})),pending=eligible.filter(({p})=>p.total&&!p.complete).length,pendingQuestions=eligible.reduce((sum,{p})=>sum+p.total-p.correct,0),matches=eligible.filter(({p})=>!unfinished||(p.total&&!p.complete));
 const label=`显示 ${matches.length}/${eligible.length} 组 · 待答对 ${pending} 组 / ${pendingQuestions} 题`;if($('network-index-count').textContent!==label)$('network-index-count').textContent=label;
 $('network-index-clear').hidden=!q;$('network-index-clear').classList.toggle('hidden',!q);const canResetProgress=unfinished&&eligible.length>0&&!matches.length;$('network-index-reset-progress').hidden=!canResetProgress;$('network-index-reset-progress').classList.toggle('hidden',!canResetProgress);
 const html=matches.length?matches.map(({n,p,members})=>`<button type="button" class="semantic-member" data-network-open="${escapeHTML(n.id)}"><span class="sem-word-en" lang="en">${escapeHTML(n.anchor)}</span><span class="sem-word-zh grid gap-1"><span>${escapeHTML(n.title)}</span>${members.length?`<span class="text-sub">匹配关联词：<span lang="en">${escapeHTML(members.join(" · "))}</span></span>`:""}<span class="text-sub tabular-nums">${p.total?`独立答对 ${p.correct} / ${p.total}${p.complete?' · 已全部答对':''}`:'暂无迁移题'}</span></span><span class="sem-word-arrow" aria-hidden="true">↗</span></button>`).join(''):'<p class="text-sub text-sm">'+(!eligible.length?'没有匹配的网络。试试其他词汇或概念。':unfinished?'匹配的网络没有待答对的迁移题。可取消进度筛选查看全部匹配网络。':'没有匹配的网络。')+'</p>';
 if(html!==networkIndexHTML){const active=document.activeElement,focused=host.contains(active)?active.closest('[data-network-open]')?.dataset.networkOpen:null;host.innerHTML=html;networkIndexHTML=html;if(focused){const next=[...host.querySelectorAll('[data-network-open]')].find(el=>el.dataset.networkOpen===focused);(next||$('network-index-search')).focus({preventScroll:true})}}
}

function returnNetworkIndex(id){navigate('semantics');$('course-network-index').open=true;networkIndex();intentScroll('course-network-index',`[data-network-open="${id}"]`);if(!$('network-index-list').querySelector(`[data-network-open="${id}"]`))$('network-index-search').focus({preventScroll:true})}

function renderCourseNetwork(){const l=readingLessons[readingIndex],n=networksByLesson.get(l.id),host=$('reading-network-content');$('reading-network-panel').classList.toggle('hidden',!n);if(!n)return;
 const pair=SENSE_GLANCE[n.anchor],anchorEdge=n.edges.find(e=>e.word===n.anchor),node=(w,caption,desc,collocation)=>`<div class="grid gap-2 rounded-lg border border-rule bg-wash p-3 min-w-0" data-surface="inset"><div class="reading-detail-head"><button type="button" class="lex-return-action" data-network-word="${escapeHTML(w)}" lang="en">${escapeHTML(w)} ↗</button><span class="text-sub text-sm">${escapeHTML(caption)}</span></div><p>${escapeHTML(desc)}</p>${collocation?`<p lang="en" class="reading-collocation">${escapeHTML(collocation)}</p>`:''}${familyByWord.has(w)?`<div class="reading-actions">${(familyByWord.get(w)||[]).map(g=>`<button type="button" class="lex-return-action" data-family-directory="${escapeHTML(g.id)}" data-family-member="${escapeHTML(w)}">${g.id===w?"词族与改写":escapeHTML(g.id)+" · 词族与改写"} ↗</button>`).join('')}</div>`:''}</div>`;
 const frames=(n.frames||[]).length?`<section class="grid gap-2" aria-label="语义与句法框架"><h4 class="text-ink">语义与句法框架</h4>${n.frames.map(f=>`<div class="grid gap-2 rounded-lg border border-rule bg-wash p-3 min-w-0" data-surface="inset" data-concept-frame><strong class="text-ink">${escapeHTML(f.title)}</strong><div lang="en" class="reading-collocation">${escapeHTML(f.pattern)}</div><div lang="en">${escapeHTML(f.example)}</div><div class="text-sub text-sm">${escapeHTML(f.translation)}</div><div class="text-sub text-sm">${escapeHTML(f.note)}</div></div>`).join('')}</section>`:'';
 const guides=(n.guides||[]).map(id=>academicChoiceGuides.get(id)).filter(Boolean);const links=guides.length?`<section class="grid gap-2" aria-label="关联表达构式"><h4 class="text-ink">关联表达构式</h4><p class="text-sub text-sm">把概念转化为完整表达；可进入对应构式、辨析或句子练习。</p><div class="reading-actions">${guides.map(g=>`<button type="button" class="lex-return-action" data-network-guide="${escapeHTML(g.id)}">${escapeHTML(g.goal)} ↗</button>`).join('')}</div>${n.intent?`<div class="reading-actions"><button type="button" class="lex-return-action" data-network-intent="${escapeHTML(n.intent)}">浏览「${escapeHTML(n.intent)}」专题 ↗</button></div>`:''}</section>`:'';
 host.innerHTML=`<div class="grid gap-2"><div class="reading-actions"><button type="button" class="lex-return-action" data-network-return="${escapeHTML(n.id)}">${familyNetworkReturn?.network===n.id?"返回词族列表":"返回语义网络目录"}</button></div><strong class="text-ink">${escapeHTML(n.title)}</strong><p class="text-sub text-sm">${escapeHTML(n.note)}</p>${l.production_exercises?.some(q=>q.concept)?`<div class="reading-actions"><button type="button" class="lex-return-action" data-network-recall>英文概念回忆 · 不显示候选词 ↗</button></div>`:''}${frames}${links}${node(n.anchor,anchorEdge?'核心词 · '+anchorEdge.relation:'核心词',anchorEdge?.note||pair?.[1]||lookup.get(n.anchor).zhBrief||'',anchorEdge?.collocation||'')}<div class="grid gap-2 sm:grid-cols-2">${n.edges.filter(e=>e!==anchorEdge).map(e=>node(e.word,e.relation,e.note,e.collocation)).join('')}</div></div>`;networkStatusUI();
}
function networkStatusUI(){const l=readingLessons[readingIndex],n=networksByLesson.get(l.id);if(!n)return;const correct=n.exercises.filter(q=>[1,2].includes(semanticEvidence(l,q))).length,remaining=n.exercises.length-correct;$('reading-network-count').textContent=`${new Set([n.anchor,...n.edges.map(e=>e.word)]).size} 个关联词 · 迁移题 ${correct} / ${n.exercises.length} 独立答对`;const button=$('reading-network-panel').querySelector('[data-network-quiz]');button.hidden=!n.exercises.length;button.disabled=!n.exercises.length;button.textContent=remaining?`练习新语境 · 待答对 ${remaining} 题`:'重温迁移题';}
function openCourseNetwork(id){const n=courseNetworks.find(x=>x.id===id);if(!n)return;const i=readingLessons.findIndex(l=>l.id===n.lesson);if(i<0)return;if(section!=='reading')navigate('reading');if(i!==readingIndex)selectReading(i);renderCourseNetwork();intentScroll('reading-network-panel','#reading-network-heading')}
function installCourseNetworks(){$('network-index-unfinished').addEventListener('change',networkIndex);$('network-index-reset-progress').addEventListener('click',()=>{$('network-index-unfinished').checked=false;networkIndex();$('network-index-unfinished').focus()});const networkSearch=$('network-index-search');let networkComposing=false;networkSearch.addEventListener('compositionstart',()=>{networkComposing=true});networkSearch.addEventListener('compositionend',()=>{networkComposing=false;networkIndex()});networkSearch.addEventListener('input',e=>{if(!networkComposing&&!e.isComposing)networkIndex()});$('course-network-index').addEventListener('toggle',()=>{if($('course-network-index').open)networkIndex()});$('network-index-clear').addEventListener('click',()=>{$('network-index-search').value='';networkIndex();$('network-index-search').focus()});document.addEventListener('click',e=>{const b=e.target.closest('[data-network-open],[data-network-word],[data-network-quiz],[data-network-practice],[data-network-return],[data-network-guide],[data-network-intent],[data-network-recall]');if(!b)return;
 if(b.dataset.networkReturn){if(!returnFamilyNetwork(b.dataset.networkReturn))returnNetworkIndex(b.dataset.networkReturn);return}if(b.dataset.networkGuide){navigate('learner');acGuide(b.dataset.networkGuide);return}if(b.dataset.networkIntent){const intent=b.dataset.networkIntent;navigate('learner');setLearnTab('academic');$('learner-search').value='';rootSyncSelect('learner-intent',intent);renderLearnerList(true);intentScroll('learner-intent-panel','button');return}
 if(b.dataset.networkOpen){const card=b.closest("[data-family-id]");const origin=networkFamilyOrigin;networkFamilyOrigin=null;if(section==="learner"&&learnTab==="families"&&origin&&origin.family===card?.dataset.familyId&&origin.network===b.dataset.networkOpen){familyNetworkReturn=origin.previous;openCourseNetwork(b.dataset.networkOpen);return}familyNetworkReturn=section==="learner"&&learnTab==="families"&&card?{network:b.dataset.networkOpen,family:card.dataset.familyId,query:$("learner-search").value,category:learnCategory,page:learnPage,taskState:$("learner-task-state").value}:null;openCourseNetwork(b.dataset.networkOpen);return}if(b.dataset.networkWord){networkToDictionary(b.dataset.networkWord);return}
 const l=readingLessons[readingIndex],n=networksByLesson.get(l.id);if(!n)return;
 if(b.hasAttribute('data-network-recall')){const i=productionQuestions(l).findIndex(q=>q.concept&&![1,2].includes(productionStatus(l,q)));const j=i<0?productionQuestions(l).findIndex(q=>q.concept):i;const form=document.querySelector(`[data-reading-production="${j}"]`);if(form){form.scrollIntoView({block:'center',behavior:'instant'});form.querySelector('input:not(:disabled),button[data-production-reset]')?.focus({preventScroll:true})}return}
 if(b.hasAttribute('data-network-quiz')){const target=n.exercises.find(q=>![1,2].includes(semanticEvidence(l,q)))||n.exercises[0];if(!target)return;const index=semanticQuestions(l).findIndex(q=>q.id===target.id);if(index<0)return;semanticIndex=index;renderSemanticQuiz(true);intentScroll('reading-semantic-panel','legend');return}
 if(!confirmStudyRestart())return;atlasPracticeSet=new Set([n.anchor,...n.edges.map(e=>e.word)]);atlasPracticeName='阅读 · '+n.title;practiceCollectionId='';readingReview=true;navigate('study',false,'',true);
 })}
const semanticKinds={transfer:'语义迁移',contrast:'语境辨析',collocation:'搭配选择',preposition:'介词选择',correction:'表达判断'};
let semanticIndex=0;
function semanticQuestions(l=readingLessons[readingIndex]){return [...(l.semantic_exercises||[]),...(networksByLesson.get(l.id)?.exercises||[])]}
function semanticEvidence(l,q){const p=readingRecord(l);return [1,2,3,4].includes(Number(p['se:'+q.id]))?Number(p['se:'+q.id]):0}
function semanticState(l,q){const p=readingRecord(l);return [1,2,3,4].includes(Number(p['sq:'+q.id]))?Number(p['sq:'+q.id]):0}
function renderSemanticQuiz(focus=false){
 const l=readingLessons[readingIndex],qs=semanticQuestions(l),host=$('reading-semantic-quiz');
 $('reading-semantic-panel').classList.toggle('hidden',!qs.length);if(!qs.length)return;
 semanticIndex=Math.min(Math.max(0,semanticIndex),qs.length-1);const q=qs[semanticIndex],p=readingRecord(l),e=semanticState(l,q),done=[1,2,3].includes(e),picked=p['sp:'+q.id],score=qs.filter(x=>[1,2].includes(semanticEvidence(l,x))).length,attempted=qs.filter(x=>semanticEvidence(l,x)).length;
 $('reading-semantic-count').textContent=`第 ${semanticIndex+1} / ${qs.length} 题 · 最近记录独立答对 ${score} / ${qs.length} · 已有记录 ${attempted}`;
 $('reading-semantic-prev').disabled=semanticIndex===0;$('reading-semantic-next').disabled=semanticIndex===qs.length-1;$('reading-semantic-reset').disabled=!qs.some(x=>semanticState(l,x));
 const feedback=e===1?'首次独立答对。':e===2?'重试后独立答对。':e===3?'已查看答案（不计独立答对）。':e===4?'尚未选中本题最佳表达。请再试一次。':'';
 host.innerHTML=`<form class="reading-exercise" id="reading-semantic-form" data-result="${e===1||e===2?'correct':e===3?'revealed':e===4?'retry':''}"><fieldset class="reading-semantic-fieldset min-w-0" ${done?'disabled':''}><legend class="reading-semantic-legend" tabindex="-1"><small class="text-sub text-sm">${semanticKinds[q.kind]}</small><span lang="en">${escapeHTML(q.stem)}</span></legend><div class="reading-semantic-options">${q.options.map((o,i)=>`<label class="reading-semantic-option" data-answer="${done&&o===q.answer?'true':'false'}"><input type="radio" name="semantic-choice" value="${i}" ${picked===i?'checked':''}/><span lang="en">${escapeHTML(o)}</span>${done&&o===q.answer?'<small class="text-sub">参考答案</small>':''}</label>`).join('')}</div></fieldset><div class="reading-actions"><button type="submit" class="action primary" ${done?'disabled':''}>检查</button><button type="button" class="lex-return-action" id="reading-semantic-reveal" ${done?'disabled':''}>看解析</button></div><p class="reading-feedback" role="status">${escapeHTML(feedback)}</p>${done?`<div class="reading-reference"><p>${escapeHTML(q.explanation)}</p>${e===3?'<button type="button" class="lex-return-action" id="reading-semantic-retry">重新练习此题</button>':''}</div>`:''}</form>`;
 networkStatusUI();renderReadingNextAction();if(focus)host.querySelector('legend')?.focus({preventScroll:true});
}
function answerSemantic(reveal){const l=readingLessons[readingIndex],q=semanticQuestions(l)[semanticIndex],form=$('reading-semantic-form');if(!q||!form||[1,2,3].includes(semanticState(l,q)))return;
 const selected=form.querySelector('input:checked'),p={...readingRecord(l)},key=q.id;if(!reveal&&!selected){form.querySelector('.reading-feedback').textContent='请选择一个表达。';form.querySelector('input')?.focus();return}
 const attempts=Number(p['sr:'+key])||0;let status;if(reveal)status=3;else{const i=Number(selected.value);p['sp:'+key]=i;p['sr:'+key]=attempts+1;p['sa:'+key]=(Number(p['sa:'+key])||0)+1;status=q.options[i]===q.answer?(attempts===0?1:2):4}
 const focusBefore=readingAttemptSnapshot(),focusItem=readingFocus?.origin&&readingFocus.queue[readingFocus.pos];if(focusItem?.kind==='semantic'&&focusItem.lesson===readingIndex&&focusItem.index===semanticIndex)readingFocus.outcomes[readingFocus.pos]=[1,2].includes(status)?'correct':status===3?'revealed':'wrong';
 p['sq:'+key]=status;p['se:'+key]=status;p['sd:'+key]=Date.now();const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,form,selected,focusBefore))return;historyRecord('reading-semantic',readingHistoryId(l,q),status===3?'revealed':status===4?'wrong':'correct');renderSemanticQuiz();readingRecommendationUI();
 const updated=$('reading-semantic-form');if(status===4){updated.querySelector('input:checked')?.focus({preventScroll:true})}else updated.querySelector('legend')?.focus({preventScroll:true});
}
function installSemanticQuiz(){$('reading-go-semantic').addEventListener('click',()=>{$('reading-semantic-heading').focus({preventScroll:true});$('reading-semantic-heading').scrollIntoView({block:'start',behavior:'instant'})});const move=delta=>{semanticIndex+=delta;renderSemanticQuiz(true)};$('reading-semantic-prev').addEventListener('click',()=>move(-1));$('reading-semantic-next').addEventListener('click',()=>move(1));$('reading-semantic-panel').addEventListener('submit',e=>{if(e.target.id==='reading-semantic-form'){e.preventDefault();answerSemantic(false)}});$('reading-semantic-panel').addEventListener('click',e=>{if(e.target.closest('#reading-semantic-retry')){const l=readingLessons[readingIndex],q=semanticQuestions(l)[semanticIndex],p={...readingRecord(l)};if(!q||semanticState(l,q)!==3)return;for(const prefix of ['sq:','sr:','sp:'])delete p[prefix+q.id];const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,$('reading-semantic-form'),null))return;renderSemanticQuiz(true);readingRecommendationUI();return}if(e.target.closest('#reading-semantic-reveal'))answerSemantic(true)});$('reading-semantic-reset').addEventListener('click',()=>{if(!confirm('重新练习本课语义题？累计次数及上次作答证据保留。'))return;const l=readingLessons[readingIndex],p={...readingRecord(l)};for(const q of semanticQuestions(l))for(const prefix of ['sq:','sr:','sp:'])delete p[prefix+q.id];const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,$('reading-semantic-form'),null))return;semanticIndex=0;renderSemanticQuiz(true)})}

// Phrase production: separate from cloze and flashcard evidence. The current
// round records hint/reveal use; retries never inflate unassisted results.
function productionQuestions(l){return l.production_exercises||[]}
function productionStatus(l,q){return Number(readingRecord(l)['ps:'+q.id])||0}
function productionNormalize(value){return normalizeExpression(value)}
function productionSummary(l){renderReadingNextAction();renderCourseDelayed(l);const qs=productionQuestions(l),p=readingRecord(l);$('reading-production-count').textContent=`本轮未用目标词提示匹配 ${qs.filter(q=>[1,2].includes(productionStatus(l,q))).length} / ${qs.length} · 曾未用目标词提示匹配 ${qs.filter(q=>p['pb:'+q.id]===1).length} / ${qs.length}`}
function productionReference(q,value,matched){const refs=q.answers;if(!matched)return null;const input=normalizeExpression(value);return refs.find(a=>input===normalizeExpression(a)||(typeof q.stem==='string'&&q.stem.split('___').length===2&&input===normalizeExpression(q.stem.replace('___',()=>a))))||null;}
function readingProductionForm(l,q,i,p=readingRecord(l),assessment=null){const st=productionStatus(l,q),done=[1,2,3,5].includes(st),hint=!!p['ph:'+q.id],answer=p['pv:'+q.id]||'',matchedReference=done?productionReference(q,answer,[1,2,5].includes(st)):null,reference=matchedReference||q.answers[0],alternates=done?q.answers.filter(a=>a!==reference):[];return `<form class="reading-exercise" data-reading-production="${i}" data-production-id="${escapeHTML(q.id)}" data-production-lesson="${escapeHTML(l.id)}" data-result="${[1,2].includes(st)?'correct':st===5?'assisted':st===3?'revealed':st===4?'retry':''}">${done?'<div class="reading-prompt">':`<label for="production-answer-${i}">`}<span lang="en">${i+1}. ${escapeHTML(q.stem)}</span><small ${q.concept?'lang="en"':''}>${q.concept?'Concept clue · ':''}${escapeHTML(q.translation)}</small>${done?'</div>':'</label>'}<div class="reading-answer-row"><input id="production-answer-${i}" class="reading-answer" type="text" lang="en" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="短语或完整句子" maxlength="240" aria-describedby="production-feedback-${i}" ${done?'disabled hidden':''} value="${escapeHTML(answer)}"/>${done?`<div class="reading-submitted-answer"><p class="text-sub text-sm">你的作答</p>${answer.trim()?`<p lang="en">${escapeHTML(answer)}</p>`:'<p class="text-sub text-sm">未填写答案</p>'}</div>`:`<button type="submit" class="action primary">检查</button><button type="button" class="lex-return-action" data-production-hint ${hint?'disabled':''}>提示</button><button type="button" class="lex-return-action" data-production-reveal>看解析</button>`}</div><p class="text-sub text-sm" ${hint?'':'hidden'}>目标词：<strong lang="en">${escapeHTML(q.word)}</strong></p><p class="reading-feedback" id="production-feedback-${i}" role="status">${escapeHTML(({1:'首次匹配（未用目标词提示）。',2:'重试后匹配（未用目标词提示）。',3:'已查看解析，不计未用目标词提示的匹配。',4:'尚未匹配预设表达。',5:'使用目标词提示后匹配。'})[st]||'')}${[1,2,4,5].includes(st)?' '+escapeHTML(expressionAssessmentNote(assessment||expressionAssess(q,answer))):''}</p>${done?`<div class="reading-reference"><p class="text-sub text-sm">${matchedReference?'匹配的参考表达':'参考表达'}</p><p lang="en">${escapeHTML(q.stem.replace('___',()=>q.stem.startsWith('___')?reference[0].toUpperCase()+reference.slice(1):reference))}</p>${alternates.length?`<p class="text-sub text-sm">其他已收录表达：</p><ul class="reading-reference-alternates" lang="en">${alternates.map(a=>`<li>${escapeHTML(a)}</li>`).join('')}</ul>`:''}<p>${escapeHTML(q.note)}</p><button type="button" class="lex-return-action" data-production-reset>重新练习此题</button></div>`:''}</form>`}
function renderReadingProduction(l){const host=$('reading-production-exercises'),p=readingRecord(l),qs=productionQuestions(l);$('reading-production-panel').classList.toggle('hidden',!qs.length);host.innerHTML=qs.map((q,i)=>readingProductionForm(l,q,i,p)).join('');productionSummary(l)}
function readingProductionTarget(form,action){if(!form?.isConnected||!['check','hint','reveal','reset'].includes(action)||!$('reading-production-exercises').contains(form))return null;const l=readingLessons[readingIndex],i=Number(form.dataset.readingProduction);if(!l||!/^\d+$/.test(form.dataset.readingProduction||'')||!Number.isSafeInteger(i)||i<0)return null;const q=productionQuestions(l)[i];return q&&form.dataset.productionId===q.id&&form.dataset.productionLesson===l.id?{l,i,q}:null;}
function focusReadingProductionResult(current,action,selection){const input=current?.querySelector('input');if(!input)return;if(input.disabled){const feedback=current.querySelector('.reading-feedback');if(feedback){feedback.tabIndex=-1;revealReadingNode(feedback,true);}return;}revealReadingNode(input,true);if(action==='hint'&&selection&&typeof input.setSelectionRange==='function'){const limit=input.value.length;input.setSelectionRange(Math.min(selection[0],limit),Math.min(selection[1],limit),selection[2]||'none');}}
function answerReadingProduction(form,action){const target=readingProductionTarget(form,action);if(!target)return;const {l,i,q}=target;const p={...readingRecord(l)},id=q.id,st=productionStatus(l,q),input=form.querySelector('input'),value=input.value.trim(),feedback=form.querySelector('.reading-feedback'),selection=typeof input.selectionStart==='number'?[input.selectionStart,input.selectionEnd,input.selectionDirection]:null;let assessment=null;if(action==='reset'){if(![1,2,3,5].includes(st))return;for(const key of ['ps:','ph:','pa:','pv:'])delete p[key+id]}else{if([1,2,3,5].includes(st))return;if(action==='hint'){p['ph:'+id]=1;p['pv:'+id]=input.value.slice(0,240)}else if(action==='reveal'){p['ps:'+id]=3;p['pv:'+id]=value.slice(0,240)}else{assessment=expressionAssess(q,value);if(assessment.kind==='empty'){feedback.textContent='请先输入英文短语或完整句子。';revealReadingNode(input,true);return}p['pa:'+id]=(Number(p['pa:'+id])||0)+1;p['pv:'+id]=value.slice(0,240);const match=assessment.matched;p['ps:'+id]=match?(p['ph:'+id]?5:p['pa:'+id]===1?1:2):4;if([1,2].includes(p['ps:'+id]))p['pb:'+id]=1;}enrollReadingExpression(p,id,action);}const focusBefore=readingAttemptSnapshot(),focusItem=readingFocus?.origin&&readingFocus.queue[readingFocus.pos];if(focusItem?.kind==='production'&&focusItem.lesson===readingIndex&&focusItem.index===i&&['check','reveal'].includes(action)){const result=p['ps:'+id];readingFocus.outcomes[readingFocus.pos]=[1,2].includes(result)?'correct':result===5?'assisted':result===3?'revealed':'wrong';}const clearDraft=!readingFocus&&[1,2,3,5].includes(p['ps:'+id])&&(readingDrafts.get(l.id)||[]).some(r=>r.production===true&&r.key===id),priorDraftIds=clearDraft?readingDraftDirectoryIds().join('\n'):null;const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,form,input.disabled?null:input,focusBefore))return;if(clearDraft)readingDraftChange(form,true,priorDraftIds);if(action==='check'||action==='reveal'){const result=p['ps:'+id];historyRecord('reading-phrase',readingHistoryId(l,q),result===3?'revealed':result===5?'assisted-match':result===4?'unmatched':'matched');}delayedOverview();renderReadingContextEvidence();
 // Replace only the active exercise so the other in-progress answer survives.
 const host=$('reading-production-exercises');form.outerHTML=readingProductionForm(l,q,i,p,assessment);productionSummary(l);const current=host.querySelector(`[data-reading-production="${i}"]`);if(!current)return;readingFocusSync();focusReadingProductionResult(current,action,selection);}
function installReadingProduction(){$('reading-go-production').addEventListener('click',()=>{revealReadingNode($('reading-production-heading'),true)});const host=$('reading-production-exercises');host.addEventListener('submit',e=>{const form=e.target.closest('[data-reading-production]');if(form){e.preventDefault();answerReadingProduction(form,'check')}});host.addEventListener('click',e=>{const button=e.target.closest('button[data-production-hint],button[data-production-reveal],button[data-production-reset]');if(!button)return;answerReadingProduction(button.closest('form'),button.hasAttribute('data-production-hint')?'hint':button.hasAttribute('data-production-reveal')?'reveal':'reset')})}

// Delayed phrase recall is distinct from immediate phrase practice and flashcards.
const DELAYED_DAY=86400000, DELAYED_INTERVALS=[1,3,7,14,30];
const delayedItems=readingLessons.flatMap(l=>productionQuestions(l).map(q=>({l,q,variants:[EDITORIAL.delayed_production?.[q.id],EDITORIAL.delayed_production_alternates?.[q.id]].filter(Boolean)}))).filter(x=>x.variants.length);
const delayedByLesson=new Map();for(const x of delayedItems){if(!delayedByLesson.has(x.l.id))delayedByLesson.set(x.l.id,[]);delayedByLesson.get(x.l.id).push(x)}
function renderCourseDelayed(l=readingLessons[readingIndex]){const items=delayedByLesson.get(l.id)||[],now=Date.now(),registered=items.filter(x=>delayedValue(readingRecord(l),'dd:',x.q.id)),due=registered.filter(x=>delayedDue(x,now)),next=Math.min(...registered.filter(x=>!delayedDue(x,now)).map(x=>delayedValue(readingRecord(l),'dd:',x.q.id))),host=$('reading-production-delayed');host.classList.toggle('hidden',!items.length);$('reading-production-delayed-start').disabled=!due.length;const text=`已登记 ${registered.length} / ${items.length} · ${due.length} 道到期。`+(due.length?'只练本课到期题；也可在学习中心混合复习。':Number.isFinite(next)?'下次到期：'+new Date(next).toLocaleString()+'。':'提交课内表达、使用提示或查看解析后登记，至少一天后复习。');const status=$('reading-production-delayed-status');if(status.textContent!==text)status.textContent=text;}

// Context numbers are stable (1 = v88, 2 = v89). A v88 attempt necessarily used context 1.
function delayedLastContext(x,p=readingRecord(x.l)){const n=delayedValue(p,'dv:',x.q.id);return Number.isInteger(n)&&n<=x.variants.length&&n>0?n:delayedValue(p,'da:',x.q.id)||delayedValue(p,'dc:',x.q.id)?1:0}
function delayedContextMask(x,p=readingRecord(x.l)){const n=p['dm:'+x.q.id];return Number.isInteger(n)&&n>=0&&n<(1<<x.variants.length)?n:delayedValue(p,'dc:',x.q.id)>0?1:0}
function delayedSelect(x){const context=delayedLastContext(x)%x.variants.length+1;return {...x,context,variant:x.variants[context-1]}}
function delayedContextCount(x,p=readingRecord(x.l)){return x.variants.reduce((n,_,i)=>n+((delayedContextMask(x,p)&(1<<i))?1:0),0)}
let delayedDeck=[],delayedPosition=0,delayedAnswered=false,delayedCorrect=0,delayedCourseOrigin=null;
function delayedValue(p,key,id){const n=Number(p[key+id]);return Number.isFinite(n)&&n>0?n:0}
function delayedDue(x,now=Date.now()){const due=delayedValue(readingRecord(x.l),'dd:',x.q.id);return due>0&&due<=now}
function delayedPersist(l,p){const updated={...readingProgress,[l.id]:p};try{localStorage.setItem(READING_KEY,JSON.stringify(updated))}catch(e){toast('延迟表达记录未能保存，请检查本地存储');return false}readingProgress=updated;return true}
function delayedEnrollLegacy(){const now=Date.now();let updated=null;for(const {l,q} of delayedItems){const p=(updated||readingProgress)[l.id]||{},id=q.id;if(delayedValue(p,'dd:',id)||!(p['ps:'+id]||p['pb:'+id]))continue;if(!updated)updated={...readingProgress};updated[l.id]={...p,['dd:'+id]:now+DELAYED_DAY}}if(!updated)return;try{localStorage.setItem(READING_KEY,JSON.stringify(updated));readingProgress=updated}catch(e){toast('无法登记延迟复习，请检查本地存储')}}
function delayedOverview(){renderCourseDelayed();const now=Date.now(),registered=delayedItems.filter(x=>delayedValue(readingRecord(x.l),'dd:',x.q.id)),due=registered.filter(x=>delayedDue(x,now)),next=Math.min(...registered.filter(x=>!delayedDue(x,now)).map(x=>delayedValue(readingRecord(x.l),'dd:',x.q.id))),passed=registered.filter(x=>delayedValue(readingRecord(x.l),'dc:',x.q.id)>0).length,multi=registered.filter(x=>x.variants.length>1&&delayedContextCount(x)===x.variants.length).length;$('delayed-due-count').textContent=`${due.length} 道到期`;$('delayed-start').disabled=!due.length;$('delayed-overview').textContent=`已登记 ${registered.length} / ${delayedItems.length} · 曾延迟独立匹配 ${passed} · 两种语境均匹配 ${multi}。`+(due.length?' 每轮最多 8 题。':Number.isFinite(next)?' 下次到期：'+new Date(next).toLocaleString()+'。':' 先完成或查看课内主动表达题，至少一天后开始。')+' 旧版无时间戳，从首次登记起计时。'}
function delayedExit(){historyInterrupt();delayedCourseOrigin=null;delayedDeck=[];delayedPosition=0;delayedAnswered=false;delayedCorrect=0;$('delayed-panel').classList.add('hidden');$('reading-course-layout').classList.remove('hidden');delayedOverview();renderReadingContextEvidence()}
function delayedStart(){delayedLaunch(delayedItems)}
function delayedLaunch(items,courseId=null){exitReadingFocus(false);historyReset();const now=Date.now(),due=orderedDue(items.filter(x=>delayedDue(x,now)),'delayed-expression',delayedPriorityRecord,x=>x.q.id,now);if(!due.length){delayedOverview();return}delayedCourseOrigin=courseId;const byScore=new Map();for(const x of due){const score=duePriority('delayed-expression',delayedPriorityRecord(x),now).score;if(!byScore.has(score))byScore.set(score,[]);byScore.get(score).push(x)}const ranked=[];for(const group of byScore.values()){const seen=new Set(),first=[],rest=[];for(const x of group){(seen.has(x.l.id)?rest:first).push(x);seen.add(x.l.id)}ranked.push(...first,...rest)}delayedDeck=ranked.slice(0,cappedRound(8)).map(delayedSelect);delayedPosition=0;delayedAnswered=false;delayedCorrect=0;$('reading-course-layout').classList.add('hidden');$('delayed-panel').classList.remove('hidden');delayedRender();$('delayed-heading').scrollIntoView({block:'start',behavior:'instant'});$('delayed-answer')?.focus({preventScroll:true})}
function delayedRoundUI(){const total=delayedDeck.length,done=Math.min(total,delayedPosition+Number(delayedAnswered)),bar=$('delayed-progress'),next=$('delayed-next');bar.max=Math.max(1,total);bar.value=done;bar.hidden=!total;$('delayed-progress-label').textContent=total?`已完成 ${done} / ${total} · 独立匹配 ${delayedCorrect}`:'';next.disabled=!delayedAnswered||delayedPosition>=total;next.classList.toggle('hidden',next.disabled);next.textContent=delayedPosition===total-1?'查看结果':'下一题';}
function delayedRender(){if(delayedDeck[delayedPosition])historyBegin("delayed-expression",delayedDeck[delayedPosition].q.id);const x=delayedDeck[delayedPosition],host=$('delayed-question');delayedAnswered=false;delayedRoundUI();if(!x){$('delayed-position').textContent='本轮完成';host.innerHTML=`<div class="reading-word-detail" data-surface="inset"><strong>独立匹配 ${delayedCorrect} / ${delayedDeck.length}</strong><p class="text-sub text-sm">本轮成绩独立保存。下一次到期会切换语境；未到期题目不会提前抽取。</p></div>`;$('delayed-exit').focus({preventScroll:true});return}$('delayed-position').textContent=`${delayedPosition+1} / ${delayedDeck.length}`;host.innerHTML=`<form class="reading-exercise" id="delayed-form"><label for="delayed-answer"><span lang="en">${escapeHTML(x.variant.stem)}</span><small ${x.q.concept?'lang="en"':''}>${x.q.concept?'Concept clue · ':''}${escapeHTML(x.variant.translation)}</small></label><div class="reading-answer-row"><input class="reading-answer" id="delayed-answer" type="text" lang="en" maxlength="240" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="输入完整英文短语" aria-describedby="delayed-feedback"><button type="submit" class="action primary">检查</button><button type="button" class="lex-return-action" id="delayed-reveal">看解析</button></div><div class="reading-feedback" id="delayed-feedback" role="status"></div></form>`}
function delayedAnswer(reveal){const x=delayedDeck[delayedPosition];if(!x||delayedAnswered)return;const input=$('delayed-answer'),value=input.value.trim();const assessment=reveal?null:expressionAssess(x.variant,value);if(!reveal&&assessment.kind==='empty'){$('delayed-feedback').textContent='请先输入英文短语或完整句子。';input.focus();return}if(!delayedDue(x)){toast('这道题已不再到期，请重新进入混合训练');delayedExit();return}const {l,q,variant,context}=x,id=q.id,p={...readingRecord(l)},correct=!reveal&&assessment.matched,now=Date.now(),stage=correct?Math.min(4,Math.max(0,Math.trunc(delayedValue(p,'ds:',id)))+1):0,days=DELAYED_INTERVALS[stage];p['dm:'+id]=delayedContextMask(x,p)|(correct?(1<<(context-1)):0);p['dv:'+id]=context;p['ds:'+id]=stage;p['dd:'+id]=now+days*DELAYED_DAY;p['dt:'+id]=now;p['da:'+id]=delayedValue(p,'da:',id)+1;p['dc:'+id]=delayedValue(p,'dc:',id)+(correct?1:0);p['dr:'+id]=correct?'correct':reveal?'revealed':'unmatched';if(!delayedPersist(l,p)){$('delayed-feedback').textContent='本次作答未保存，未计入成绩；输入已保留，请重新提交。';input.focus({preventScroll:true});return}historyRecord("delayed-expression",id,p["dr:"+id]);delayedAnswered=true;if(correct)delayedCorrect++;const f=$('delayed-form');f.dataset.result=correct?'correct':reveal?'revealed':'retry';f.querySelectorAll('input,button').forEach(e=>e.disabled=true);const sentence=variant.stem.replace('___',variant.stem.startsWith('___')?variant.answers[0][0].toUpperCase()+variant.answers[0].slice(1):variant.answers[0]);$('delayed-feedback').innerHTML=`<strong>${correct?'独立匹配成功':reveal?'已查看解析':'未匹配预设表达'}</strong>${!reveal?`<p class="text-sub text-sm">${escapeHTML(expressionAssessmentNote(assessment))}</p><p class="text-sub text-sm">你的表达：<span lang="en">${escapeHTML(value)}</span></p>`:""}<p lang="en">${escapeHTML(sentence)}</p><p class="text-sub text-sm">接受的表达：${escapeHTML(variant.answers.join(' / '))}</p><p>${escapeHTML(variant.note)}</p><p class="text-sub text-sm">已独立匹配 ${delayedContextCount(x,p)} / ${x.variants.length} 种语境 · ${days} 天后复习 · 不影响闪卡间隔</p>`;delayedRoundUI();$('delayed-next').focus({preventScroll:true});delayedOverview()}
function installDelayed(){ $('delayed-start').addEventListener('click',delayedStart);$('reading-production-delayed-start').addEventListener('click',()=>{const l=readingLessons[readingIndex];delayedLaunch(delayedByLesson.get(l.id)||[],l.id)});$('delayed-exit').addEventListener('click',()=>{const local=delayedCourseOrigin===readingLessons[readingIndex].id;delayedExit();const target=local?($('reading-production-delayed-start').disabled?$('reading-production-heading'):$('reading-production-delayed-start')):$('delayed-start');target.focus({preventScroll:true});target.scrollIntoView({block:'center',behavior:'instant'})});$('delayed-next').addEventListener('click',()=>{if(!delayedAnswered||delayedPosition>=delayedDeck.length)return;delayedPosition++;delayedRender();$('delayed-answer')?.focus({preventScroll:true})});$('delayed-question').addEventListener('submit',e=>{if(e.target.id==='delayed-form'){e.preventDefault();delayedAnswer(false)}});$('delayed-question').addEventListener('click',e=>{if(e.target.closest('#delayed-reveal'))delayedAnswer(true)});window.addEventListener('focus',()=>{if(section==='reading'){delayedOverview();renderReadingContextEvidence()}});setInterval(()=>{if(section==='reading'&&!document.hidden)delayedOverview()},60000)}

let readingTransferOrigin=null;
function clearReadingTransfer(){readingTransferOrigin=null;const host=$('learner-reading-return-wrap');if(host)host.hidden=true}
function readingTransferTasks(l){const link=EDITORIAL.reading_transfer_links?.[l.id];if(!link)return [];return [['短表达',rewriteDrills.find(q=>q.id===link.rewrite&&q.uncued)],['篇章表达',paragraphDrills.find(q=>q.id===link.paragraph&&q.uncued)]].filter(x=>x[1])}
function renderReadingTransfer(l){const host=$('reading-transfer'),tasks=readingTransferTasks(l);host.classList.toggle('hidden',!tasks.length);if(!tasks.length){host.innerHTML='';return}const link=EDITORIAL.reading_transfer_links[l.id];host.innerHTML=`<div class="minor-title">从阅读到自主表达 · Transfer</div><p class="text-sub text-sm">${escapeHTML(link.note)} 阅读和语境练习后，可选做以下${tasks.length===1?"一项":"两项"}；不指定目标词，使用原有练习记录，不影响本课完成条件。</p><div class="grid gap-2 min-w-0">${tasks.map(([label,q])=>{const p=learnProgress[q.id];const status=!p?'未练':p.lastResult==='revealed'?'最近查看示例':p.lastResult==='self-reviewed'?'最近已自查':'已有练习记录';return `<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><div class="reading-meta"><strong>${label}</strong><span class="text-sub text-sm">${status}</span></div><p class="text-sm">${escapeHTML(q.title)}</p><button type="button" class="lex-return-action" data-reading-transfer="${escapeHTML(q.id)}">开始练习 →</button></div>`}).join('')}</div>`}
function startReadingTransfer(id){const l=readingLessons[readingIndex],task=readingTransferTasks(l).find(x=>x[1].id===id)?.[1];if(!task)return;const origin=readingIndex;if(task.type==='rewrite')openRewrite(task.guide,task.id);else{navigate('learner');openParagraph(task.guide,task.id)}readingTransferOrigin={index:origin,id};const host=$('learner-reading-return');$('learner-reading-return-wrap').hidden=false;host.textContent='← 返回第 '+(origin+1)+' 课阅读';host.focus({preventScroll:true});host.scrollIntoView({block:'center',behavior:'instant'})}
function returnReadingTransfer(){const origin=readingTransferOrigin;if(origin===null)return;navigate('reading',true);if(readingIndex!==origin.index)selectReading(origin.index);else renderReadingTransfer(readingLessons[readingIndex]);renderReadingNextAction();const host=$('reading-transfer');const button=[...host.querySelectorAll('button')].find(b=>b.dataset.readingTransfer===origin.id);button?.focus({preventScroll:true});host.scrollIntoView({block:'center',behavior:'instant'})}
function renderReadingConstructions(l){const host=$('reading-constructions'),links=(l.construction_links||[]).filter(x=>academicChoiceGuides.has(x.guide));host.classList.toggle('hidden',!links.length);host.innerHTML=links.length?`<div class="minor-title">本课构式 · From reading to expression</div><p class="text-sub text-sm">结合正文及改写语境，继续练习相关表达。</p><div class="grid gap-3 min-w-0">${links.map(x=>`<div><strong class="text-sm">${escapeHTML(academicChoiceGuides.get(x.guide).goal)}</strong><p class="detail-text" lang="en">${escapeHTML(x.example)}</p><p class="text-sub text-sm">${escapeHTML(x.note)}</p><div class="reading-actions"><button type="button" class="lex-return-action" data-reading-construction="${escapeHTML(x.guide)}">查看构式与练习 →</button></div></div>`).join('')}</div>`:''}
// Optional prerequisites: derive from existing evidence, never write learning records.
const readingLinkStack=[];
// Reverse links reuse the existing context index; no new course data or scores.
function readingFollowupGroups(l){
 const groups=new Map();for(const w of l.targets){for(const item of readingContextIndex.get(w)||[]){if(!item.recap)continue;if(!groups.has(item.index))groups.set(item.index,[]);groups.get(item.index).push(w);}}
 return [...groups].map(([i,words])=>({i,words})).sort((a,b)=>a.i-b.i);
}
// Follow-up statuses concern all assigned recap questions, not first-study questions.
// A revealed answer is processed, not correct. Existing grading and storage remain unchanged.
function readingFollowupStatus(l){const p=readingRecord(l),total=l.recap.length;let correct=0,revealed=0;for(const w of l.recap){const v=Number(p['re:'+w]);if(v===1||v===2)correct++;else if(v===3)revealed++;}return {total,correct,revealed,pending:total-correct-revealed};}
// Rank followups with pending recap questions by observed prerequisite evidence, not a mastery score.
function readingFollowupRecommendation(groups,now=Date.now()){
 const snapshots=new Map(),evidence=w=>{if(!snapshots.has(w))snapshots.set(w,{state:readingContextSnapshot(w,now).state,due:directionDue(w,'recognition',now)||directionDue(w,'production',now)});return snapshots.get(w)};
 const candidates=groups.filter(g=>readingFollowupStatus(readingLessons[g.i]).pending>0).map(g=>{const words=[...new Set(readingLessons[g.i].recap)],ready=words.filter(w=>['single','multiple'].includes(evidence(w).state)),due=ready.filter(w=>evidence(w).due).length;return {...g,good:ready.length,total:words.length,missing:words.length-ready.length,due}});
 // Readiness stays primary. Due card reviews break ties; this does not discharge those reviews.
 return candidates.sort((a,b)=>a.missing-b.missing||b.due-a.due||b.words.length-a.words.length||a.i-b.i)[0]||null;
}
function renderReadingFollowups(){
 const panel=$('reading-followups'),host=$('reading-followups-content'),l=readingLessons[readingIndex],groups=readingFollowupGroups(l);
 panel.classList.toggle('hidden',!groups.length);if(panel.dataset.lesson!==l.id){panel.open=false;panel.dataset.lesson=l.id;panel.dataset.all='false';panel.dataset.unfinished='false';delete host.dataset.snapshot;}
 if(!groups.length){host.textContent='';panel.open=false;return;}
 const entries=groups.map(g=>({...g,status:readingFollowupStatus(readingLessons[g.i])})),done=entries.filter(g=>g.status.correct===g.status.total).length;
 $('reading-followups-summary').textContent=`后续复现课程 · ${groups.length} 课 · ${done} 课复现题全部答对`;
 if(!panel.open)return;
 const recommended=readingFollowupRecommendation(groups),rec=$('reading-followups-recommendation');rec.hidden=!recommended;
 if(recommended){const b=$('reading-followups-next');b.dataset.readingRecommendedSource=recommended.i;b.textContent=`第 ${recommended.i+1} 课 · ${readingLessons[recommended.i].title} →`;$('reading-followups-next-note').textContent=`复现词 ${recommended.good}/${recommended.total} 最近答对 · 与本课共享 ${recommended.words.length} 词 · 先考虑阅读准备度，再考虑到期词`;}
 const unfinished=panel.dataset.unfinished==='true',filter=$('reading-followups-filter');$('reading-followups-filter-row').hidden=!done&&!unfinished;filter.setAttribute('aria-pressed',String(unfinished));filter.textContent='仅显示未全部答对';const filtered=unfinished?entries.filter(g=>g.status.correct<g.status.total):entries;$('reading-followups-filter-status').textContent=`显示 ${filtered.length} / ${entries.length} 课`;const all=panel.dataset.all==='true',rows=all?filtered:filtered.slice(0,8),stamp=JSON.stringify([l.id,unfinished,rows]);
 const common=rows.length>1?rows[0].words.filter(w=>rows.every(g=>g.words.includes(w))):[],shared=$('reading-followups-common');shared.hidden=!common.length;shared.textContent=common.length?'所列课程共同复现：'+common.join(' · '):'';
 if(host.dataset.snapshot!==stamp){host.dataset.snapshot=stamp;host.innerHTML=rows.map(g=>{const x=g.status,extra=g.words.filter(w=>!common.includes(w));const progress=`复现题：答对 ${x.correct}/${x.total}${x.revealed?' · 已查看答案 '+x.revealed:''}${x.pending?' · 待处理 '+x.pending:''}`;return `<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><button type="button" class="lex-return-action text-left" data-reading-followup-source="${g.i}">第 ${g.i+1} 课 · ${escapeHTML(readingLessons[g.i].title)}</button><div class="flex flex-wrap items-baseline justify-between gap-2 mt-2">${extra.length?`<span class="text-sub text-sm" lang="en">${extra.map(escapeHTML).join(' · ')}</span>`:''}<span class="text-sub text-sm">${progress}</span></div>${x.revealed?'<p class="text-sub text-sm mt-2">已查看答案的题可在原课重新练习。</p>':''}</div>`;}).join('')||'<p class="text-sub text-sm">所有关联课程的复现题均有答对记录。可切换至全部状态重新查看。</p>';}
 $('reading-followups-more-row').hidden=filtered.length<=8;$('reading-followups-more').textContent=all?'收起其余课程':`显示其余 ${filtered.length-8} 课`;
}
// Linked visits maintain an in-memory stack; drafts are not evidence.
function readingDraftKind(row){return row.production===true?'production':row.recap?'recap':'cloze';}
function readingDraftQuestion(l,row){const kind=readingDraftKind(row);if(kind==='production')return productionQuestions(l).find(q=>q.id===row.key);if(kind==='recap')return l.recap.includes(row.key)?readingRecapQuestion(l,row.key):null;return /^(0|[1-9]\d*)$/.test(row.key)?l.exercises[Number(row.key)]:null;}
function readingDraftForm(l,row){const kind=readingDraftKind(row);if(kind==='production'){const i=productionQuestions(l).findIndex(q=>q.id===row.key);return i<0?null:$('reading-production-exercises').querySelector(`[data-reading-production="${i}"]`);}if(kind==='recap')return Array.from($('reading-recap-exercises').querySelectorAll('form')).find(f=>f.dataset.readingRecapExercise===row.key);return $('reading-exercise-'+row.key);}
function restoreReadingLinkDraft(l,rows){
 if(rows.some(r=>readingDraftKind(r)==='recap'&&!readingDraftForm(l,r)))expandReadingRecaps();
 for(const row of rows){const q=readingDraftQuestion(l,row);if(!q||q.stem!==row.stem)continue;const input=readingDraftForm(l,row)?.querySelector('input');if(input&&!input.disabled)input.value=row.value;}
}
// Local drafts are separate from scored records; old cloze/recap rows remain compatible.
const readingDraftKey='lexicon-reading-drafts-v1',readingDraftLimit=40,readingDraftRowsLimit=24;
const readingDrafts=new Map();let readingDraftPersistent=true;
try{const saved=JSON.parse(localStorage.getItem(readingDraftKey)||'[]');if(Array.isArray(saved)){for(const entry of saved.slice(-readingDraftLimit)){if(!Array.isArray(entry)||typeof entry[0]!=='string'||!readingLessons.some(l=>l.id===entry[0])||!Array.isArray(entry[1]))continue;const rows=entry[1].slice(0,readingDraftRowsLimit).filter(r=>r&&typeof r.recap==='boolean'&&(r.production===undefined||typeof r.production==='boolean')&&!(r.recap&&r.production)&&typeof r.key==='string'&&typeof r.stem==='string'&&typeof r.value==='string'&&r.value.length<=240&&r.value.trim());if(rows.length)readingDrafts.set(entry[0],rows)}}}catch(e){readingDraftPersistent=false}
const readingDraftLessonById=new Map(readingLessons.map(l=>[l.id,l]));
function readingValidDraftRows(l){const rows=readingDrafts.get(l.id)||[];if(!rows.length)return rows;const p=readingRecord(l);return rows.filter(r=>{const q=readingDraftQuestion(l,r),kind=readingDraftKind(r);return q&&q.stem===r.stem&&(kind==='production'?![1,2,3,5].includes(Number(p['ps:'+r.key])):kind==='recap'?![1,2].includes(Number(p['re:'+r.key])):p['q'+r.key]!==1)});}
function readingDraftDirectoryIds(){return [...readingDrafts.keys()].filter(id=>{const l=readingDraftLessonById.get(id);return l&&readingValidDraftRows(l).length;}).sort();}
function readingDraftCounts(rows){const counts={cloze:0,recap:0,production:0};for(const row of rows)counts[readingDraftKind(row)]++;return counts;}
function readingDraftUI(){const panel=$('reading-draft-panel'),rows=readingValidDraftRows(readingLessons[readingIndex]);panel.hidden=!rows.length;const counts=readingDraftCounts(rows),parts=[['cloze','填空'],['recap','回练'],['production','表达']].filter(([k])=>counts[k]).map(([k,label])=>label+' '+counts[k]);const text=parts.join(' · ')+' · '+(readingDraftPersistent?'已保存在本机，不计成绩':'仅保存在当前页面，不计成绩');const status=$('reading-draft-status');if(status.textContent!==text)status.textContent=text;}
function readingDraftCommit(id,rows,priorIds=null){if(!rows.length&&!readingDrafts.has(id)){readingDraftUI();return}const before=priorIds??readingDraftDirectoryIds().join('\n');readingDrafts.delete(id);if(rows.length)readingDrafts.set(id,rows.slice(-readingDraftRowsLimit));while(readingDrafts.size>readingDraftLimit)readingDrafts.delete(readingDrafts.keys().next().value);try{localStorage.setItem(readingDraftKey,JSON.stringify([...readingDrafts]));readingDraftPersistent=true}catch(e){readingDraftPersistent=false}readingDraftUI();if(before!==readingDraftDirectoryIds().join('\n'))renderReadingDirectory();}
function readingDraftChange(form,remove=false,priorIds=null){if(readingFocus||!form)return;const l=readingLessons[readingIndex],production=form.hasAttribute('data-reading-production'),recap=form.hasAttribute('data-reading-recap-exercise'),key=production?productionQuestions(l)[Number(form.dataset.readingProduction)]?.id:recap?form.dataset.readingRecapExercise:form.dataset.readingExercise;if(typeof key!=='string')return;const row={recap,key,...(production?{production:true}:{})},q=readingDraftQuestion(l,row),input=form.querySelector('input');if(!q||!input)return;const rows=(readingDrafts.get(l.id)||[]).filter(r=>readingDraftKind(r)!==readingDraftKind(row)||r.key!==key);if(!remove&&!input.disabled&&input.value.trim())rows.push({...row,stem:q.stem,value:input.value.slice(0,240)});readingDraftCommit(l.id,rows,priorIds)}
function readingDraftClearKind(l,kind,priorIds=null){const rows=readingDrafts.get(l.id)||[],keep=rows.filter(row=>readingDraftKind(row)!==kind);if(keep.length!==rows.length)readingDraftCommit(l.id,keep,priorIds);}
function restoreReadingSavedDraft(){const l=readingLessons[readingIndex],rows=readingDrafts.get(l.id)||[];if(rows.length){const valid=readingValidDraftRows(l);restoreReadingLinkDraft(l,valid);if(valid.length!==rows.length)readingDraftCommit(l.id,valid);}readingDraftUI()}
function installReadingDrafts(){const page=$('reading-page'),formOf=e=>e.target.closest('#reading-exercises form, #reading-recap-exercises form, #reading-production-exercises form');page.addEventListener('input',e=>{if(e.target.matches('input[type=text]'))readingDraftChange(formOf(e))});$('reading-draft-clear').addEventListener('click',()=>{const l=readingLessons[readingIndex];if(!readingValidDraftRows(l).length||!confirm('清除本课所有未提交的练习草稿？已保存的学习记录不会被删除。'))return;for(const row of readingDrafts.get(l.id)||[]){const input=readingDraftForm(l,row)?.querySelector('input');if(input&&!input.disabled)input.value='';}readingDraftCommit(l.id,[])});}
function openReadingLink(i,kind){
 if(i===readingIndex||!Number.isInteger(i)||i<0||i>=readingLessons.length)return;
 const origin=readingIndex;readingLinkStack.push({origin,source:i,kind,translation:readingTranslation,all:$('reading-followups').dataset.all==='true',unfinished:$('reading-followups').dataset.unfinished==='true',followOpen:$('reading-followups').open,prereqOpen:$('reading-prerequisites').open});selectReading(i,true);
}

function readingPrereqGroups(l){
 const groups=new Map();for(const w of l.recap){const src=readingTargetSource.get(w);if(!src)continue;const i=readingLessons.indexOf(src[0]);if(i<0)continue;const snap=readingContextSnapshot(w);if(!groups.has(i))groups.set(i,[]);groups.get(i).push({word:w,state:snap.state,passed:snap.passed,total:snap.total});}return [...groups].map(([i,words])=>({i,words})).sort((a,b)=>a.i-b.i);
}
function renderReadingPrerequisites(){
 const panel=$('reading-prerequisites'),host=$('reading-prereq-content'),l=readingLessons[readingIndex];
 const back=$('reading-prereq-return'),link=readingLinkStack.at(-1);
 back.hidden=!link;if(link){$('reading-prereq-back').textContent='← 返回第 '+(link.origin+1)+' 课'+(link.kind==='followup'?'首学阅读':'复现阅读');$('reading-link-depth').textContent=`关联路径 · ${readingLinkStack.length} 层`;}
 panel.classList.toggle('hidden',!l.recap.length);if(!l.recap.length){host.textContent='';delete host.dataset.snapshot;panel.open=false;return;}
 if(panel.dataset.lesson!==l.id){panel.open=false;panel.dataset.lesson=l.id;}
 const groups=readingPrereqGroups(l),all=groups.flatMap(g=>g.words),good=all.filter(w=>w.state==='single'||w.state==='multiple').length;
 $('reading-prereq-summary').textContent=`复现词与首学课程 · ${good}/${all.length} 最近答对`;
 if(!panel.open)return;
 const stamp=JSON.stringify([l.id,groups]);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 host.innerHTML=groups.map(g=>`<div class="rounded-lg border border-rule bg-panel p-3 min-w-0"><button type="button" class="lex-return-action text-left" data-reading-prereq-source="${g.i}">第 ${g.i+1} 课 · ${escapeHTML(readingLessons[g.i].title)} →</button><div class="grid gap-2 mt-2">${g.words.map(w=>`<div class="flex flex-wrap items-baseline justify-between gap-2"><strong lang="en">${escapeHTML(w.word)}</strong><span class="text-sub text-sm">${readingContextLabels[w.state]} · ${w.passed}/${w.total} 语境</span></div>`).join('')}</div></div>`).join('');
}
function installReadingPrerequisites(){
 const panel=$('reading-prerequisites'),follow=$('reading-followups');
 panel.addEventListener('toggle',()=>{if(panel.open)renderReadingPrerequisites()});
 follow.addEventListener('toggle',()=>{if(follow.open)renderReadingFollowups()});
 panel.addEventListener('click',e=>{const b=e.target.closest('[data-reading-prereq-source]');if(!b)return;const i=Number(b.dataset.readingPrereqSource);if(readingPrereqGroups(readingLessons[readingIndex]).some(g=>g.i===i))openReadingLink(i,'prereq');});
 follow.addEventListener('click',e=>{const b=e.target.closest('[data-reading-followup-source]');if(!b)return;const i=Number(b.dataset.readingFollowupSource);if(readingFollowupGroups(readingLessons[readingIndex]).some(g=>g.i===i))openReadingLink(i,'followup');});
 $('reading-followups-next').addEventListener('click',()=>{const rec=readingFollowupRecommendation(readingFollowupGroups(readingLessons[readingIndex]));if(rec)openReadingLink(rec.i,'followup');});
 $('reading-followups-more').addEventListener('click',()=>{follow.dataset.all=String(follow.dataset.all!=='true');renderReadingFollowups();});
 $('reading-followups-filter').addEventListener('click',()=>{follow.dataset.unfinished=String(follow.dataset.unfinished!=='true');follow.dataset.all='false';renderReadingFollowups();});
 $('reading-prereq-back').addEventListener('click',()=>{const link=readingLinkStack.pop();if(!link)return;selectReading(link.origin,true);readingTranslation=link.translation;syncReadingTranslation();follow.dataset.all=String(link.all);follow.dataset.unfinished=String(!!link.unfinished);follow.open=link.followOpen;panel.open=link.prereqOpen;renderReadingFollowups();renderReadingPrerequisites();const target=link.kind==='followup'?'reading-followups-summary':'reading-prereq-summary';$(target).focus({preventScroll:true});});
}
// Reader presentation is independent of progress and shared across lessons.
const readingSizeKey='lexicon-reading-size-v1';
let readingSize='normal';
try{const saved=localStorage.getItem(readingSizeKey);if(['small','normal','large'].includes(saved))readingSize=saved}catch(e){}
function syncReadingSize(){const passage=$('reading-passage');passage.dataset.readingSize=readingSize;for(const b of document.querySelectorAll('button[data-reading-size]'))b.setAttribute('aria-pressed',String(b.dataset.readingSize===readingSize));}
// Optional per-paragraph translations: leave the English nodes and vocabulary anchors intact.
const readingParagraphKey='lexicon-reading-paragraph-v1';let readingParagraphMode=false;
try{readingParagraphMode=localStorage.getItem(readingParagraphKey)==='1'}catch(e){}
function syncReadingParagraphs(){
 const passage=$('reading-passage'),l=readingLessons[readingIndex],b=$('reading-paragraph-toggle');
 const available=l.paragraphs.length>0&&l.paragraphs.length===l.translation.length;
 b.disabled=!available;b.setAttribute('aria-pressed',String(available&&readingParagraphMode&&!readingTranslation));b.textContent=readingTranslation&&available?'切换逐段译文':readingParagraphMode&&available?'关闭逐段译文':'逐段译文';
 if(!available||!readingParagraphMode){for(const node of passage.querySelectorAll('.reading-paragraph-aid'))node.remove();return;}
 for(const node of passage.querySelectorAll('.reading-paragraph-aid'))node.hidden=readingTranslation;
 if(readingTranslation)return;
 const paragraphs=Array.from(passage.children).filter(p=>p.tagName==='P');
 paragraphs.forEach((p,i)=>{if(p.nextElementSibling?.classList.contains('reading-paragraph-aid'))return;
 const aid=document.createElement('div');aid.className='reading-paragraph-aid';aid.lang='zh-CN';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='lex-return-action';trigger.dataset.readingParagraph=String(i);trigger.setAttribute('aria-controls','reading-paragraph-zh-'+i);trigger.setAttribute('aria-expanded','false');trigger.textContent='第 '+(i+1)+' 段译文';
 const content=document.createElement('div');content.id='reading-paragraph-zh-'+i;content.className='reading-paragraph-zh';content.lang='zh-CN';content.hidden=true;content.textContent=l.translation[i];
 aid.append(trigger,content);p.after(aid);
 });
}
function setReadingParagraphMode(value){readingParagraphMode=value;try{localStorage.setItem(readingParagraphKey,value?'1':'0')}catch(e){}if(value)readingTranslation=false;syncReadingTranslation();}
function syncReadingTranslation(){const translation=$('reading-translation');translation.classList.toggle('hidden',!readingTranslation);for(const id of ['reading-translation-toggle','reading-translation-top']){$(id).setAttribute('aria-expanded',String(readingTranslation));$(id).textContent=readingTranslation?(id==='reading-translation-top'?'隐藏全文':'隐藏全文中文'):(id==='reading-translation-top'?'全文译文':'查看全文中文')}syncReadingParagraphs();}
function toggleReadingFullTranslation(scroll=false){readingTranslation=!readingTranslation;syncReadingTranslation();if(scroll&&readingTranslation)$('reading-translation').scrollIntoView({block:'nearest',behavior:'instant'});}
// Display only: keep word buttons, translations and learning evidence intact.
const readingMarksKey='lexicon-reading-marks-v1';let readingMarks=true;
try{readingMarks=localStorage.getItem(readingMarksKey)!=='0'}catch(e){}
function syncReadingMarks(){ $('reading-passage').dataset.readingMarks=String(readingMarks);$('reading-marks-toggle').setAttribute('aria-pressed',String(readingMarks));$('reading-marks-toggle').textContent=readingMarks?'标记：开':'标记：关'; }
const readingCleanKey='lexicon-reading-clean-v1';let readingClean=false;
try{readingClean=localStorage.getItem(readingCleanKey)==='1'}catch(e){}
function syncReadingClean(){const article=$('reading-passage').closest('article');article.dataset.readingClean=String(readingClean);const b=$('reading-clean-toggle');b.setAttribute('aria-pressed',String(readingClean));b.textContent=readingClean?'恢复完整界面':'简洁阅读';}
// Display preference and conservative page-session cue exposure. Never regrade a historical answer.
// Track the strongest rendered clue, even if a learner switches mode or navigates away.
// A page reload starts a new exposure session; external aids and previous sessions are not observed.
const readingFirstCueExposure=new Map();
const readingCueLabels=['未分类','仅语境','英文','中文'];
function readingFirstExposureKey(l,i){return l.id+':'+i;}
function readingFirstExposure(l,i){return readingFirstCueExposure.get(readingFirstExposureKey(l,i))||0;}
function readingFirstMarkExposure(l,i,code){const key=readingFirstExposureKey(l,i);readingFirstCueExposure.set(key,Math.max(readingFirstExposure(l,i),code));}
function readingFirstExposureUI(l,i){const node=$('reading-exercise-'+i)?.querySelector('[data-reading-first-exposure]');if(!node)return;const p=readingRecord(l),done=p['q'+i]===1;const code=done?p['fcue'+i]:readingFirstExposure(l,i);node.textContent=(done?'答对时记录的线索：':'本页面会话最强线索：')+(readingCueLabels[code]||readingCueLabels[0]);}

const readingFirstCueKey='lexicon-reading-first-cue-v1';let readingFirstCue='zh';
try{const saved=localStorage.getItem(readingFirstCueKey);if(['zh','en','context'].includes(saved))readingFirstCue=saved}catch(e){}
function syncReadingFirstCues(){
 const l=readingLessons[readingIndex];$('reading-first-cue-row').hidden=!l.exercises.length;
 for(const b of document.querySelectorAll('[data-reading-first-cue]'))b.setAttribute('aria-pressed',String(b.dataset.readingFirstCue===readingFirstCue));
 for(const [i,q] of l.exercises.entries()){
  const node=$('reading-exercise-'+i)?.querySelector('[data-reading-first-clue]');if(!node)continue;
  const english=readingQuestionEnglishClue(q.word,q);node.hidden=readingFirstCue==='context'||(readingFirstCue==='en'&&!english);
  node.textContent=readingFirstCue==='zh'?q.cue:readingFirstCue==='en'?english:'';node.lang=readingFirstCue==='zh'?'zh-CN':'en';
  if(readingRecord(l)['q'+i]!==1)readingFirstMarkExposure(l,i,readingFirstCue==='zh'&&q.cue?3:readingFirstCue==='en'&&english?2:1);readingFirstExposureUI(l,i);
 }
}
function installReadingDisplay(){for(const b of document.querySelectorAll('[data-reading-first-cue]'))b.addEventListener('click',()=>{readingFirstCue=b.dataset.readingFirstCue;try{localStorage.setItem(readingFirstCueKey,readingFirstCue)}catch(e){}syncReadingFirstCues()});syncReadingSize();syncReadingClean();syncReadingMarks();$('reading-marks-toggle').addEventListener('click',()=>{readingMarks=!readingMarks;syncReadingMarks();try{localStorage.setItem(readingMarksKey,readingMarks?'1':'0')}catch(e){}});$('reading-clean-toggle').addEventListener('click',()=>{readingClean=!readingClean;syncReadingClean();try{localStorage.setItem(readingCleanKey,readingClean?'1':'0')}catch(e){}});for(const b of document.querySelectorAll('button[data-reading-size]'))b.addEventListener('click',()=>{readingSize=b.dataset.readingSize;syncReadingSize();try{localStorage.setItem(readingSizeKey,readingSize)}catch(e){}});$('reading-translation-top').addEventListener('click',()=>toggleReadingFullTranslation(true));$('reading-paragraph-toggle').addEventListener('click',()=>setReadingParagraphMode(!readingParagraphMode||readingTranslation));$('reading-passage').addEventListener('click',e=>{const b=e.target.closest('button[data-reading-paragraph]');if(!b)return;const content=$(b.getAttribute('aria-controls'));if(!content)return;content.hidden=!content.hidden;b.setAttribute('aria-expanded',String(!content.hidden));b.textContent='第 '+(Number(b.dataset.readingParagraph)+1)+' 段'+(content.hidden?'译文':' · 隐藏译文');});}
function renderReading(){stopReadingEffort('课程切换');exitReadingFocus(false);$('reading-focus-note').hidden=true;delayedExit();delayedEnrollLegacy();delayedOverview();readingAnchor=null;const l=readingLessons[readingIndex];$('reading-kicker').textContent=`LESSON ${String(readingIndex+1).padStart(2,'0')} · ${l.topic}`;$('reading-title').textContent=l.title;$('reading-wordcount').textContent=`${readingPassageLength(l)} words · ${l.review_only?l.recap.length+' 个复现词 · 无新词':l.targets.length+' 目标词'}`;$('reading-passage-profile').textContent=readingProfileText(l);$('reading-go-exercises').textContent=l.review_only?'旧词回练':'语境练习';$('reading-exercise-heading').textContent=l.review_only?'综合复习进度':'语境应用';$('reading-exercise-intro').textContent=l.review_only?'在旧词回练中完成全部题目，独立答对与查看答案分别记录。':'阅读后尝试输入本课目标词的原形；所选线索限定本题训练词，不代表其他英语表达一定错误。';$('reading-passage').innerHTML=l.paragraphs.map(p=>`<p>${readingPassage(l,p)}</p>`).join('');readingEffortNotice='';renderReadingEffortControl();renderReadingConstructions(l);renderReadingTransfer(l);$('reading-translation').innerHTML=l.translation.map(p=>`<p>${escapeHTML(p)}</p>`).join('');syncReadingTranslation();$('reading-targets').innerHTML=l.targets.map(w=>`<button type="button" class="lex-return-action" data-reading-word="${escapeHTML(w)}" aria-pressed="false" lang="en">${escapeHTML(w)}</button>`).join('')+(l.recap.length?'<p class="text-sub text-sm">旧词复现</p>'+l.recap.map(w=>`<button type="button" class="lex-return-action" data-reading-word="${escapeHTML(w)}" aria-pressed="false" lang="en">${escapeHTML(w)}</button>`).join(''):'');readingDetailSnapshot=null;$('reading-word-detail').innerHTML='<p class="text-sub text-sm">先猜测词义，再查看解释。</p>';if(readingWord)readingDetail(readingWord);$('reading-exercises').innerHTML=l.exercises.map((q,i)=>`<form class="reading-exercise" id="reading-exercise-${i}" data-reading-exercise="${i}" data-source-lesson="${escapeHTML(l.id)}"><label for="reading-answer-${i}"><span lang="en">${i+1}. ${escapeHTML(q.stem)}</span><small data-reading-first-clue>${escapeHTML(q.cue)}</small></label><div class="reading-answer-row"><input id="reading-answer-${i}" class="reading-answer" type="text" lang="en" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="输入目标词" aria-describedby="reading-feedback-${i}"/><button type="submit" class="action primary">检查</button><button type="button" class="lex-return-action" data-reading-reveal="${i}">看答案</button><span data-reading-reset-wrap hidden><button type="button" class="lex-return-action" data-reading-source-reset="${i}" hidden>重新练习</button></span></div><p class="reading-feedback" id="reading-feedback-${i}" role="status"></p><p class="text-sub text-xs" data-reading-first-exposure></p></form>`).join('');syncReadingFirstCues();l.exercises.forEach((q,i)=>readingExerciseFeedback(i));renderReadingRecaps(l);renderCourseNetwork();renderSemanticQuiz();renderReadingProduction(l);$('reading-go-production-wrap').hidden=!productionQuestions(l).length;$('reading-go-semantic-wrap').hidden=!semanticQuestions(l).length;const jumpCount=(id,label,count)=>{const b=$(id);b.textContent=count?`${label} · ${count}`:label;b.hidden=!count};const practice=$('reading-jump-practice');practice.hidden=false;practice.textContent=l.review_only?'复习进度':`语境练习 · ${l.exercises.length}`;jumpCount('reading-jump-recap','旧词回练',l.recap.length);$('reading-jump-network').hidden=$('reading-network-panel').classList.contains('hidden');jumpCount('reading-jump-semantic','语义辨析',semanticQuestions(l).length);jumpCount('reading-jump-production','主动表达',productionQuestions(l).length);$('reading-prev').disabled=readingIndex===0;$('reading-next').disabled=readingIndex===readingLessons.length-1;readingProgressUI();readingDraftUI()}
function focusReadingPassage(){const h=$('reading-title');h.focus({preventScroll:true});const rect=(h.closest('article')||h).getBoundingClientRect();window.scrollTo({top:Math.max(0,window.scrollY+rect.top-readingViewportBounds().top),behavior:'instant'})}
function openReadingDirectoryLesson(index){if(index===readingIndex&&!readingFocus){focusReadingPassage();return;}selectReading(index);}
function selectReading(index,linked=false){if(!Number.isInteger(index)||index<0||index>=readingLessons.length)return;if(familyNetworkReturn&&networksByLesson.get(readingLessons[index].id)?.id!==familyNetworkReturn.network)familyNetworkReturn=null;if(!linked)readingLinkStack.length=0;exitReadingFocus(false);readingIndex=index;semanticIndex=0;readingWord='';readingTranslation=false;try{localStorage.setItem('lexicon-reading-lesson-v1',readingLessons[index].id)}catch(e){}renderReading();restoreReadingSavedDraft();focusReadingPassage()}
function readingAnswer(form,reveal){const target=readingSourceTarget(form);if(!target)return;const {l,i,q}=target,input=form.querySelector('input'),record={...readingRecord(l)},key='q'+i;if(record[key]===1||(reveal&&record[key]===2))return;const text=input.value.normalize('NFKC').trim().toLowerCase();if(!reveal&&!expressionHasInput(text)){readingExerciseFeedback(i,'请先输入英文目标词。');input.focus();return}if(!reveal){record['a'+i]=(Number(record['a'+i])||0)+1;record['t'+i]=(Number(record['t'+i])||0)+1}let message;if(reveal){record[key]=2;message='参考答案：'+q.word+' · '+q.collocation+'。可再次输入答案练习。'}else if(text===q.word){if(record[key]===2){message='复练正确：'+q.word+' · '+q.collocation+'（本次已看过答案）';record[key]=2}else{record[key]=1;message='正确：'+q.word+' · '+q.collocation}}else{message='尚未匹配本课目标词。请结合提示再试一次。'}record['e'+i]=record[key]===2?3:record[key]===1?(record['t'+i]===1?1:2):4;record['d'+i]=Date.now();const cue=readingFirstExposure(l,i);if(record[key]===1&&[1,2,3].includes(cue))record['fcue'+i]=cue;else delete record['fcue'+i];const focusBefore=readingAttemptSnapshot(),focusItem=readingFocus?.targeted&&readingFocus.queue[readingFocus.pos];if(focusItem?.kind==='cloze'&&focusItem.lesson===readingIndex&&focusItem.index===i)readingFocus.outcomes[readingFocus.pos]=record[key]===1?'correct':record[key]===2?'revealed':'wrong';const wasFinished=readingFinished(l),previousRecord=readingProgress[l.id],priorDraftIds=readingFocus?null:readingDraftDirectoryIds().join('\n');readingProgress[l.id]=record;if(!wasFinished&&readingFinished(l)){record.completedAt=Date.now();record.completedRounds=(Number(record.completedRounds)||0)+1}if(!readingAttemptSaved(l,previousRecord,form,input,focusBefore))return;if(!readingFocus&&(reveal||text===q.word))readingDraftChange(form,true,priorDraftIds);recordContextEvent(l,q.word,'cloze','base',reveal?'revealed':text===q.word?(record[key]===2?'exposed-match':'match'):record[key]===2?'exposed-wrong':'wrong',cue);readingExerciseFeedback(i,message);readingFirstExposureUI(l,i);readingProgressUI();if(record[key]===1){const feedback=form.querySelector('.reading-feedback');feedback.tabIndex=-1;revealReadingNode(feedback,true)}}
function resetReadingSource(form){const target=readingSourceTarget(form);if(!target)return;const {l,i}=target,p={...readingRecord(l)};if(p['q'+i]!==2)return;if(!confirm('重新练习此题？查看答案的历史证据仍保留，直到新的作答。'))return;if(readingFinished(l)&&!p.completedAt)p.completedAt=Date.now();if(!p['e'+i])p['e'+i]=3;delete p['q'+i];delete p['t'+i];const previousRecord=readingProgress[l.id];readingProgress[l.id]=p;if(!readingAttemptSaved(l,previousRecord,form,null))return;form.querySelector('input').value='';readingDraftChange(form,true);readingExerciseFeedback(i);syncReadingFirstCues();readingProgressUI();form.querySelector('input').focus({preventScroll:true});}
function openReadingContext(button){const index=Number(button.dataset.readingContextIndex),word=button.dataset.readingContextWord,l=readingLessons[index],recap=button.dataset.readingContextRecap==='1';if(!l||!(recap?l.recap:l.targets).includes(word))return;if(index!==readingIndex)selectReading(index);let f;if(recap){f=[...$('reading-recap-exercises').querySelectorAll('[data-reading-recap-exercise]')].find(x=>x.dataset.readingRecapExercise===word);if(!f){expandReadingRecaps();f=[...$('reading-recap-exercises').querySelectorAll('[data-reading-recap-exercise]')].find(x=>x.dataset.readingRecapExercise===word)}}else{const i=l.exercises.findIndex(q=>q.word===word);f=$('reading-exercise-'+i)}if(!f)return;f.scrollIntoView({block:'center',behavior:'instant'});const control=f.querySelector('[data-reading-recap-reset]:not([hidden]),[data-reading-source-reset]:not([hidden])')||f.querySelector('input:not(:disabled)');control?.focus({preventScroll:true});}
function openReadingSkill(button){const index=Number(button.dataset.readingSkillIndex),l=readingLessons[index],id=button.dataset.readingSkillId,kind=button.dataset.readingSkill;if(!l)return;const qs=kind==='semantic'?semanticQuestions(l):kind==='phrase'?productionQuestions(l):[],i=qs.findIndex(q=>q.id===id);if(i<0)return;if(index!==readingIndex)selectReading(index);if(kind==='semantic'){semanticIndex=i;renderSemanticQuiz(true);$('reading-semantic-form')?.scrollIntoView({block:'center',behavior:'instant'});$('reading-semantic-retry')?.focus({preventScroll:true});}else{const f=$('reading-production-exercises').querySelector(`[data-reading-production="${i}"]`);f?.scrollIntoView({block:'center',behavior:'instant'});(f?.querySelector('input:not(:disabled)')||f?.querySelector('[data-production-reset]'))?.focus({preventScroll:true});}}
function installReadingInputGuard(page){const active=new WeakSet();const relevant=e=>e.target.matches?.('input[type=text]')&&e.target.closest('form[data-reading-exercise],form[data-reading-recap-exercise],form[data-reading-production],form#delayed-form');page.addEventListener('compositionstart',e=>{if(relevant(e))active.add(e.target)});page.addEventListener('compositionend',e=>{active.delete(e.target)});page.addEventListener('keydown',e=>{if(e.key==='Enter'&&relevant(e)&&(e.isComposing||e.keyCode===229||active.has(e.target)))e.preventDefault()},true);page.addEventListener('submit',e=>{const input=e.target.querySelector?.('input[type=text]');if(input&&active.has(input)){e.preventDefault();e.stopImmediatePropagation()}},true)}
function installReading(){installReadingInputGuard($('reading-page'));installReadingDisplay();installReadingPrerequisites();installReadingEvidenceDetails();installReadingDrafts();$('reading-focus-more-cue').addEventListener('click',()=>{if(!readingFocus?.targeted)return;const q=readingFocus.queue[readingFocus.pos];if(q.kind!=='recap'||$('reading-focus-more-cue').disabled)return;readingFocus.cueMode=readingFocus.cueMode==='context'&&readingEnglishRecapClue(readingLessons[q.lesson],q.word)?'en':'zh';readingFocusSync();});$('reading-mixed-settings').addEventListener('toggle',renderReadingMixedPreview);$('reading-mixed-scope').addEventListener('change',renderReadingMixedPreview);$('reading-mixed-types').addEventListener('change',renderReadingMixedPreview);$('reading-focus-cue-mode').addEventListener('change',e=>{if(readingFocus?.origin&&!readingFocus.targeted&&['zh','en','context'].includes(e.target.value)){readingFocus.cueMode=e.target.value;readingFocusSync();}});$('reading-mixed-start').addEventListener('click',startReadingMixed);$('reading-focus-start').addEventListener('click',startReadingFocus);$('reading-focus-next').addEventListener('click',advanceReadingFocus);$('reading-focus-exit').addEventListener('click',()=>exitReadingFocus());document.addEventListener('keydown',e=>{if(e.key==='Escape'&&section==='reading'&&readingFocus&&!e.defaultPrevented&&!e.isComposing){e.preventDefault();exitReadingFocus()}});$('reading-next-action').addEventListener('click',openReadingNextAction);$('reading-transfer').addEventListener('click',e=>{const b=e.target.closest('[data-reading-transfer]');if(b)startReadingTransfer(b.dataset.readingTransfer)});$('learner-reading-return').addEventListener('click',returnReadingTransfer);installReadingFeedback();installReadingPassageEvidence();installPersonalReading();installReadingSource();$('reading-constructions').addEventListener('click',e=>{const b=e.target.closest('[data-reading-construction]');if(!b)return;const id=b.dataset.readingConstruction;if(!academicChoiceGuides.has(id))return;navigate('learner');acGuide(id)});installReadingBridge();installReadingDirectory();installDelayed();installReadingProduction();$('reading-recap-more').addEventListener('click',expandReadingRecaps);installCourseNetworks();installSemanticQuiz();$('reading-recommended').addEventListener('click',()=>{const plan=readingPlan();if(plan.next>=0)selectReading(plan.next)});$('reading-weak-review').addEventListener('click',startReadingWeakReview);const page=$('reading-page');page.addEventListener('submit',e=>{const recap=e.target.closest('[data-reading-recap-exercise]');if(recap){e.preventDefault();answerReadingRecap(recap,false);return}const f=e.target.closest('[data-reading-exercise]');if(!f)return;e.preventDefault();readingAnswer(f,false)});page.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.readingJump){const h=$(b.dataset.readingJump);if(h){if(h.id==='reading-title')focusReadingPassage();else{h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'instant'})}}return}if(b.dataset.readingContextWord!==undefined){openReadingContext(b);return}if(b.dataset.readingSourceReset!==undefined){resetReadingSource(b.closest('form'));return}if(b.dataset.readingSkill!==undefined){openReadingSkill(b);return}if(b.dataset.readingRecapReset!==undefined){resetReadingRecap(b.closest('form'));return}if(b.dataset.readingRecapReveal!==undefined){answerReadingRecap(b.closest('form'),true);return}if(b.dataset.readingBack!==undefined){returnToReadingAnchor();return}if(b.dataset.readingIndex!==undefined){openReadingDirectoryLesson(Number(b.dataset.readingIndex));}else if(b.dataset.readingWord){readingAnchor=b;readingDetail(b.dataset.readingWord);showReadingWordDetail(e.detail===0)}else if(b.dataset.readingAudio)speak(b.dataset.readingAudio);else if(b.dataset.readingBookmark){readingBookmark(b)}else if(b.dataset.readingReveal!==undefined)readingAnswer(b.closest('form'),true)});$('reading-go-exercises').addEventListener('click',()=>{const review=readingLessons[readingIndex].review_only;const h=$(review?'reading-recap-heading':'reading-exercise-heading'),input=$(review?'reading-recap-exercises':'reading-exercises').querySelector('input:not(:disabled)');(input||h).focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'instant'})});$('reading-restart').addEventListener('click',()=>{const l=readingLessons[readingIndex],p={...readingRecord(l)};if(l.review_only){if(!l.recap.some(w=>p['re:'+w]))return;if(!confirm('重新开始本课旧词回练？历史答题证据、累计作答次数、已完成课程记录及短语练习均保留。'))return;if(readingFinished(l)&&!p.completedAt)p.completedAt=Date.now();for(const w of l.recap){if(p['re:'+w])p['rh:'+w]=p['re:'+w];delete p['re:'+w];delete p['rcue:'+w];p['rt:'+w]=0;}const previousRecord=readingProgress[l.id],priorDraftIds=readingDraftDirectoryIds().join('\n');readingProgress[l.id]=p;if(!readingSave()){if(previousRecord===undefined)delete readingProgress[l.id];else readingProgress[l.id]=previousRecord;return}readingDraftClearKind(l,'recap',priorDraftIds);renderReading();$('reading-recap-heading').scrollIntoView({block:'start',behavior:'instant'});$('reading-recap-exercises').querySelector('input:not(:disabled)')?.focus({preventScroll:true});return;}if(!l.exercises.some((q,i)=>p['q'+i]||p['a'+i]))return;if(!confirm('重新开始本课填空？已完成课程记录、累计作答次数与词汇复习记录均保留。'))return;if(readingFinished(l)&&!p.completedAt)p.completedAt=Date.now();l.exercises.forEach((q,i)=>{if(!p['e'+i]&&p['q'+i])p['e'+i]=p['q'+i]===1?5:3;delete p['q'+i];delete p['t'+i]});const previousRecord=readingProgress[l.id],priorDraftIds=readingDraftDirectoryIds().join('\n');readingProgress[l.id]=p;if(!readingSave()){if(previousRecord===undefined)delete readingProgress[l.id];else readingProgress[l.id]=previousRecord;return}readingDraftClearKind(l,'cloze',priorDraftIds);renderReading();$('reading-exercise-heading').scrollIntoView({block:'start',behavior:'instant'});$('reading-answer-0').focus({preventScroll:true})});$('reading-prev').addEventListener('click',()=>selectReading(readingIndex-1));$('reading-next').addEventListener('click',()=>selectReading(readingIndex+1));$('reading-translation-toggle').addEventListener('click',()=>toggleReadingFullTranslation());$('reading-review').addEventListener('click',()=>{if(!confirmStudyRestart())return;const l=readingLessons[readingIndex];atlasPracticeSet=new Set(readingWords(l));atlasPracticeName='阅读 · '+l.title;practiceCollectionId='';readingReview=true;navigate('study',false,'',true)});$('reading-study-return').addEventListener('click',()=>navigate('reading'))}

// Review scheduling is deliberately transparent, not a calibrated FSRS model.
const STUDY_DAY=86400000, STUDY_RETRY=10*60000;
let practicePlan={due:0,unseen:0,initial:0},practiceRetries=new Set(),practiceSeen=new Set(),practiceCounts={again:0,hard:0,good:0,easy:0},practiceMode='recognition';
function syncPracticeContext(resetFilter=true){if(resetFilter&&(atlasPracticeSet||practiceCollectionId))rootSyncSelect('practice-task-filter','normal');const option=$('practice-scope').querySelector('[value="context"]');const context=!!(atlasPracticeSet||practiceCollectionId);option.disabled=!context;option.textContent=atlasPracticeSet?atlasPracticeName:collectionById.get(practiceCollectionId)?.title||'当前专题';if(context)rootSyncSelect('practice-scope','context');else if($('practice-scope').value==='context')rootSyncSelect('practice-scope','default');$('atlas-study-banner').classList.toggle('hidden',!context);if(context)$('atlas-study-label').textContent='本次复习：'+option.textContent;$('reading-study-return').classList.toggle('hidden',!readingReview||!context||!atlasPracticeName.startsWith('阅读 · '));}
// Never expose the target spelling in a production prompt. Chinese glosses sometimes
// begin with the English headword or quote it later; omit that label and mask repeats.
const productionPrompts=new WeakMap();
function productionPrompt(w){if(productionPrompts.has(w))return productionPrompts.get(w);const raw=SENSE_GLANCE[w.word]?.[1]||w.zhBrief||w.zh||'';const head=w.word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const lead=new RegExp('^\\s*'+head+'(?=\\s|[：:，,。；;]|[\\u3400-\\u9fff])\\s*','i');const target=new RegExp('(^|[^a-zA-Z0-9])'+head+'(?=$|[^a-zA-Z0-9])','gi');const cue=raw.replace(lead,'').replace(target,'$1____').trim();productionPrompts.set(w,cue);return cue}
function practiceEligible(){const scope=$('practice-scope').value;return getSortedWords('recommended').filter(w=>scope==='context'?(atlasPracticeSet?atlasPracticeSet.has(w.word):!!practiceCollectionId&&groupMember(w,practiceCollectionId)):scope==='saved'?!!getP(w.word).star:scope==='all'?true:scope==='core'?!!w.core:scope==='va'?!!w.va:!!(w.core||w.va))}
// Legacy v76 records did not store direction: preserve them as the recognition baseline.
// New production fields remain scalar so old and new backups are interoperable.
const REVIEW_FIELDS=['seen','stage','intervalDays','next','reviews','lastReviewed','lapses'];
function directionRecord(word,mode){const p=getP(word);if(mode!=='production')return p;const out={};for(const k of REVIEW_FIELDS){const key='production'+k[0].toUpperCase()+k.slice(1);if(Object.hasOwn(p,key))out[k]=p[key]}return out}
function directionDue(word,mode,now=Date.now()){const p=directionRecord(word,mode);return !!p.seen&&(!Number.isFinite(Number(p.next))||Number(p.next||0)<=now)}
function storeDirection(word,mode,p){if(mode!=='production'){progress[word]={...getP(word),...p};return}const base={...getP(word)};for(const k of REVIEW_FIELDS){if(Object.hasOwn(p,k))base['production'+k[0].toUpperCase()+k.slice(1)]=p[k]}progress[word]=base}
function practicePool(){const mode=$('practice-direction').value,now=Date.now(),eligible=practiceEligible().filter(w=>mode!=='production'||/[\u3400-\u9fff]/.test(productionPrompt(w))),due=orderedDue(eligible.filter(w=>directionDue(w.word,mode,now)),'word-'+mode,w=>directionRecord(w.word,mode),w=>w.word,now),unseen=eligible.filter(w=>!directionRecord(w.word,mode).seen);return {due,unseen}}
// Shared due-only priority: actual overdue days plus bounded evidence bonus.
function reviewWeak(kind,p){
 if(kind.startsWith('word-'))return Number.isFinite(p.stage)&&p.reviews>0?p.stage<=1:null;
 if(kind.startsWith('sense-'))return senseRecentWeak(p)?true:p.lastResult==='correct'?false:null;
 if(kind.startsWith('context-'))return typeof p.lastCorrect==='boolean'?!p.lastCorrect:null;
 if(kind==='construction')return ['matched','unmatched','revealed'].includes(p.lastResult)?p.lastResult!=='matched':null;
 if(kind==='delayed-expression')return ['correct','unmatched','revealed'].includes(p.lastResult)?p.lastResult!=='correct':null;
 return Number.isFinite(p.grade)?p.grade===0:null;
}
function duePriority(kind,p,now=Date.now()){
 const raw=Number(kind.startsWith('word-')||kind.startsWith('sense-')?p.next:p.due),known=Number.isFinite(raw)&&raw>0&&raw<=now;
 const overdue=known?Math.floor((now-raw)/86400000):0,weak=reviewWeak(kind,p)===true;
 // Only word records carry explicit lapse counts; capped to a one-day bonus.
 const lapse=kind.startsWith('word-')&&Number(p.lapses)>=2?1:0;
 return {score:overdue+(weak?2:0)+lapse,overdue,weak,due:known?raw:now};
}
function orderedDue(items,kind,record,id,now=Date.now()){
 return items.map(q=>({q,p:duePriority(kind,record(q),now),id:String(id(q))})).sort((a,b)=>b.p.score-a.p.score||a.p.due-b.p.due||a.id.localeCompare(b.id)).map(x=>x.q);
}
function delayedPriorityRecord(x){const p=readingRecord(x.l);return {due:delayedValue(p,'dd:',x.q.id),lastResult:p['dr:'+x.q.id]}}
// Derived dashboard: no duplicate progress store; one task per existing stable record.
const REVIEW_GROUPS=[['单词与义项',[['word-recognition','单词识别',20],['word-production','单词主动回忆',20],['sense-recognition','义项识别',15],['sense-expression','义项表达',15]]],['语境与构式',[['context-choice','语境选择',20],['context-recall','语境主动回忆',20],['edit','句式纠错',20],['phrase','语块回忆',20],['construction','构式主动表达',20],['delayed-expression','阅读延迟表达',8]]],['词族与篇章',[['rewrite','词族与句式改写',8],['paragraph','篇章表达',4]]]];
let reviewCuratedWords=null,reviewCuratedIds=null,reviewCuratedProductionIds=null;
const REVIEW_PRIORITY_CAPS=Object.fromEntries(REVIEW_GROUPS.flatMap(([,rows])=>rows.map(([key,,cap])=>[key,cap])));
// Keep only the best scores needed by the daily plan, including ties.
function retainReviewPriority(scores,score,cap){
 if(scores.length===cap&&score<=scores[cap-1])return;
 let i=scores.length;while(i>0&&scores[i-1]<score)i--;
 scores.splice(i,0,score);if(scores.length>cap)scores.pop();
}
function reviewQueueMetrics(now=Date.now()){
 const m=Object.create(null);for(const [,rows] of REVIEW_GROUPS)for(const [key] of rows)m[key]={due:0,fresh:0,seen:0,priority:0,weakDue:0,oldest:0,priorities:[]};
 function mark(k,p){const r=m[k],v=duePriority(k,p,now);r.due++;retainReviewPriority(r.priorities,v.score,REVIEW_PRIORITY_CAPS[k]);r.priority=Math.max(r.priority,v.score);r.oldest=Math.max(r.oldest,v.overdue);if(v.weak)r.weakDue++}
 // All tracked words contribute to due/seen; only curated words contribute to fresh.
 if(!reviewCuratedWords){reviewCuratedWords=words.filter(w=>w.core||w.va);reviewCuratedIds=new Set(reviewCuratedWords.map(w=>w.word));reviewCuratedProductionIds=new Set(reviewCuratedWords.filter(w=>/[\u3400-\u9fff]/.test(productionPrompt(w))).map(w=>w.word));}
 m['word-recognition'].fresh=reviewCuratedIds.size;m['word-production'].fresh=reviewCuratedProductionIds.size;
 for(const word of Object.keys(progress)){const w=lookup.get(word);if(!w)continue;for(const mode of ['recognition','production']){const p=directionRecord(word,mode);if(!p.seen||mode==='production'&&!/[\u3400-\u9fff]/.test(productionPrompt(w)))continue;const r=m['word-'+mode];r.seen++;if((mode==='recognition'?reviewCuratedIds:reviewCuratedProductionIds).has(word))r.fresh--;if(!Number.isFinite(Number(p.next))||Number(p.next||0)<=now)mark('word-'+mode,p)}}
 for(const unit of senseUnits)for(const [key,records] of [['sense-recognition',senseProgress],['sense-expression',expressionProgress]]){const r=m[key];if(records[unit.id]){r.seen++;if(senseDue(unit,now,records))mark(key,records[unit.id])}else r.fresh++}
 for(const q of PRECISION_ITEMS)for(const [key,p] of [['context-choice',precisionGet(q)],['context-recall',v21RecallGet(q)]]){const r=m[key];if(p.attempts){r.seen++;if((Number(p.due)||0)<=now)mark(key,p)}else r.fresh++}
 for(const q of learnAllDrills){const r=m[q.type],p=learnProgress[q.id];if(!r)continue;if(p?.attempts){r.seen++;if((Number(p.due)||0)<=now)mark(q.type,p)}else r.fresh++}
 for(const x of delayedItems){const p=readingRecord(x.l),due=delayedValue(p,'dd:',x.q.id);if(due){m['delayed-expression'].seen++;if(due<=now)mark('delayed-expression',{due,lastResult:p['dr:'+x.q.id]})}}
 return m;
}
// A plan is a derived recommendation, never a second queue or progress store.
const PLAN_SECONDS={'word-recognition':25,'word-production':40,'sense-recognition':40,'sense-expression':65,'context-choice':40,'context-recall':50,edit:55,phrase:40,construction:75,'delayed-expression':65,rewrite:110,paragraph:240};
const PLAN_META=REVIEW_GROUPS.flatMap(([,rows])=>rows);
const HISTORY_KEY='lexicon-study-history-v1',HISTORY_LIMIT=2000,PROFILE_HISTORY_LIMIT=2000,HISTORY_RESULTS=new Set(['correct','wrong','revealed','matched','unmatched','self-forgotten','self-hard','self-good','self-easy','self-reviewed','skipped']);
// v193: retain validated item IDs alongside the existing timing history. Older
// records without IDs remain useful for aggregate timing, never for word attribution.
const historyPrecisionItems=new Map(PRECISION_ITEMS.map(q=>[q.id,q]));
const historyLearnerItems=new Map(learnAllDrills.map(q=>[q.id,q]));
const historyDelayedItems=new Map(delayedItems.map(x=>[x.q.id,x.q]));
const historyReadingItems={ 'reading-semantic':new Map(), 'reading-phrase':new Map() };
const readingHistoryId=(l,q)=>JSON.stringify([l.id,q.id]);
for(const l of readingLessons)for(const [kind,questions] of [['reading-semantic',semanticQuestions(l)],['reading-phrase',productionQuestions(l)]])for(const q of questions){historyReadingItems[kind].set(readingHistoryId(l,q),{...q,title:l.title});}
const PROFILE_ONLY_RESULTS={'reading-semantic':new Set(['correct','wrong','revealed']),'reading-phrase':new Set(['matched','unmatched','revealed','assisted-match'])};
function isProfileOnly(kind){return Object.hasOwn(PROFILE_ONLY_RESULTS,kind);}
function validHistoryResult(kind,result){return isProfileOnly(kind)?PROFILE_ONLY_RESULTS[kind].has(result):Object.hasOwn(PLAN_SECONDS,kind)&&HISTORY_RESULTS.has(result);}
function historyItem(kind,id){
 if(typeof id!=='string'||id.length>240)return null;
 if(kind==='word-recognition'||kind==='word-production')return lookup.has(id)?{id,word:id,label:id}:null;
 let q;if(kind==='sense-recognition'||kind==='sense-expression'){q=senseById.get(id);if(kind==='sense-expression'&&!senseExpressions[id])return null;}
 else if(kind==='context-choice'||kind==='context-recall')q=historyPrecisionItems.get(id);
 else if(kind==='delayed-expression')q=historyDelayedItems.get(id);
 else if(isProfileOnly(kind))q=historyReadingItems[kind].get(id);
 else {q=historyLearnerItems.get(id);if(q?.type!==kind)return null;}
 if(!q)return null;return {id,word:typeof q.word==='string'&&lookup.has(q.word)?q.word:'',label:q.zh||q.title||q.topic||q.word||id};
}
// Keep reading-only evidence out of the timing/history retention budget.
// A single chronologically ordered array preserves the v193 backup schema.
function retainHistory(sorted){
 let regular=0,profile=0;const kept=[];
 for(let i=sorted.length-1;i>=0;i--){const e=sorted[i];if(isProfileOnly(e.kind)?profile++<PROFILE_HISTORY_LIMIT:regular++<HISTORY_LIMIT)kept.push(e);}
 return kept.reverse();
}
function sanitizeHistory(value,now=Date.now()){if(!Array.isArray(value))throw Error('invalid study history');return retainHistory(value.filter(x=>x&&validHistoryResult(x.kind,x.result)&&(!isProfileOnly(x.kind)||historyItem(x.kind,x.item))&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=now+60000).map(x=>{const item=historyItem(x.kind,x.item);return {kind:x.kind,at:x.at,result:x.result,seconds:!isProfileOnly(x.kind)&&!["revealed","skipped"].includes(x.result)&&Number.isFinite(x.seconds)&&x.seconds>=2&&x.seconds<=Math.min(900,PLAN_SECONDS[x.kind]*6)?Math.round(x.seconds):null,...(item?{item:item.id}:{}),...(validEventUID(x.uid)?{uid:x.uid}:{})}}).sort((a,b)=>a.at-b.at))}
let studyHistory=[],historyTimer=null,historyStorageError=false;try{studyHistory=readJournal(HISTORY_KEY,sanitizeHistory,Date.now(),60000)}catch(e){historyStorageError=true;}
function historyInterrupt(){if(historyTimer)historyTimer.interrupted=true}
function historyReset(){historyTimer=null}
function historyBegin(kind,id){stopReadingEffort('进入练习');if(!id||!Object.hasOwn(PLAN_SECONDS,kind)||document.hidden)return;const expected=kind.startsWith('word-')?'study':kind.startsWith('sense-')?'senses':kind==='delayed-expression'?'reading':'learner';if(section!==expected)return;if(historyTimer?.kind===kind&&historyTimer.id===id)return;historyTimer={kind,id,start:performance.now()}}
function historyRecord(kind,id,result){stopReadingEffort('提交练习');if(!validHistoryResult(kind,result))return;const item=historyItem(kind,id);if(isProfileOnly(kind)&&!item)return;let seconds=null;if(!isProfileOnly(kind)){const t=historyTimer;historyTimer=null;const elapsed=t?.kind===kind&&t.id===id&&!t.interrupted&&!document.hidden?(performance.now()-t.start)/1000:0;seconds=elapsed>=2&&elapsed<=Math.min(900,PLAN_SECONDS[kind]*6)&&!['revealed','skipped'].includes(result)?Math.round(elapsed):null;}try{const at=Date.now(),base=readJournal(HISTORY_KEY,sanitizeHistory,at,60000),entry={kind,at,result,seconds,...(item?{item:item.id}:{}),uid:eventUID()},next=retainHistory(appendJournal(base,entry));studyHistory=writeJournal(HISTORY_KEY,next);historyStorageError=false;ledgerAuto('study',entry)}catch(e){historyStorageError=true}}
// A storage notification is advisory, not a transaction. Read the current
// bytes rather than trusting an older queued notification. Failed reads leave
// the last valid snapshot intact and expose an error instead of erasing it.
function refreshJournals(){let ok=true;try{studyHistory=readJournal(HISTORY_KEY,sanitizeHistory,Date.now(),60000)}catch(e){historyStorageError=true;ok=false;}try{contextEvents=readJournal(CONTEXT_EVENT_KEY,sanitizeContextEvents)}catch(e){contextEventError=true;ok=false;}return ok;}
window.addEventListener('storage',e=>{if(e.key!==null&&e.key!==HISTORY_KEY&&e.key!==CONTEXT_EVENT_KEY)return;refreshJournals();if(section==='review'){renderStudyHistory();renderContextEvents();renderWordProfile();renderDailyPlan(reviewQueueMetrics());}});
// Journal snapshots are sorted by timestamp and replaced rather than mutated.
function historyLowerBound(entries,at){let lo=0,hi=entries.length;while(lo<hi){const mid=lo+Math.floor((hi-lo)/2);if(entries[mid].at<at)lo=mid+1;else hi=mid;}return lo;}
function historyCosts(now=Date.now()){const out={},byKind=new Map(PLAN_META.map(([k])=>[k,[]]));let remaining=byKind.size;for(let i=studyHistory.length-1;i>=0&&remaining;i--){const x=studyHistory[i];if(x.at<now-30*86400000)break;const a=byKind.get(x.kind);if(a&&a.length<30&&x.at<=now&&x.seconds!==null){a.push(x.seconds);if(a.length===30)remaining--;}}for(const [k] of PLAN_META){const samples=byKind.get(k).sort((a,b)=>a-b);const base=PLAN_SECONDS[k],n=samples.length,median=n?(samples[Math.floor((n-1)/2)]+samples[Math.floor(n/2)])/2:base;const weight=n>=5?Math.min(.8,n/(n+5)):0;out[k]={n,seconds:Math.max(Math.ceil(base*.5),Math.min(base*3,Math.round(base*(1-weight)+median*weight))),adaptive:weight>0}}return out}
let historyRetentionSnapshot=null;
function historyRetentionCounts(){if(historyRetentionSnapshot?.entries===studyHistory)return historyRetentionSnapshot.counts;let profile=0;for(const e of studyHistory)if(isProfileOnly(e.kind))profile++;const counts={regular:studyHistory.length-profile,profile};historyRetentionSnapshot={entries:studyHistory,counts};return counts;}
function historyLocalDay(t){const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function historyWeek(now=Date.now()){const start=new Date(now);start.setDate(start.getDate()-6);start.setHours(0,0,0,0);const days=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-6+i);return {day:historyLocalDay(d),n:0,seconds:0,timed:0}}),byDay=new Map(days.map(d=>[d.day,d]));for(let i=historyLowerBound(studyHistory,+start);i<studyHistory.length;i++){const x=studyHistory[i];if(x.at>now)break;if(isProfileOnly(x.kind))continue;const d=byDay.get(historyLocalDay(x.at));if(!d)continue;d.n++;if(x.seconds!==null){d.seconds+=x.seconds;d.timed++}}return days;}
function historyText(node,text){if(node.textContent!==text)node.textContent=text;}
function historyHTML(node,stamp,build){if(node.dataset.snapshot!==stamp){node.innerHTML=build();node.dataset.snapshot=stamp;}}
function renderStudyHistory(){const host=$('review-history-rows'),summary=$('review-history-summary'),now=Date.now(),days=historyWeek(now),costs=historyCosts(now),counts=historyRetentionCounts();const total=days.reduce((a,b)=>a+b.n,0),timed=days.reduce((a,b)=>a+b.timed,0),seconds=days.reduce((a,b)=>a+b.seconds,0);historyText($('review-history-retention'),`专项活动 ${counts.regular} / ${HISTORY_LIMIT} 条 · 阅读辨析与短语 ${counts.profile} / ${PROFILE_HISTORY_LIMIT} 条 · 独立滚动保留`);historyText(summary,`近 7 日 ${days.filter(d=>d.n>0).length} / 7 天有专项记录 · ${total} 次新记录 · ${timed} 次有效计时 · ${seconds===0?'0 分钟':seconds<60?`${seconds} 秒`:`${Math.round(seconds/60)} 分钟`}（仅有效样本）${historyStorageError?' · 历史保存失败':''}`);const max=Math.max(1,...days.map(d=>d.n));historyHTML(host,JSON.stringify(days.map(d=>[d.day,d.n])),()=>days.map(d=>`<div class="grid gap-1"><div class="flex items-center justify-between gap-2 text-sm"><span class="text-sub">${d.day.slice(5)}</span><strong class="text-ink tabular-nums">${d.n} 次</strong></div><div class="bar-bg"><div class="bar-fill" style="width:${100*d.n/max}%"></div></div></div>`).join(''));historyHTML($('review-history-costs'),JSON.stringify(costs),()=>PLAN_META.map(([k,label])=>`<div class="flex items-center justify-between gap-2 text-sm"><span class="text-ink">${label}</span><span class="text-sub tabular-nums">${costs[k].seconds} 秒 · ${costs[k].n} 个样本${costs[k].adaptive?' · 已适配':' · 默认'}</span></div>`).join(''))}
// Cross-module evidence view: preserve the semantics of each source, never pool scores.
const PROFILE_LABELS={'word-recognition':'闪卡识别（自评）','word-production':'闪卡回忆（自评）','sense-recognition':'义项识别','sense-expression':'义项表达','context-choice':'语境选择','context-recall':'语境回忆（自评）','edit':'语法改写（自评）','phrase':'语块（自评）','construction':'句式构造','delayed-expression':'延迟表达','rewrite':'句式改写（自评）','paragraph':'篇章表达（自评）','cloze':'阅读首学填空','recap':'阅读复现填空','reading-semantic':'阅读语义辨析','reading-phrase':'阅读短语表达'};
const PROFILE_RESULTS={'correct':'答对','wrong':'未答对 / 未匹配','revealed':'查看答案','matched':'匹配','unmatched':'未匹配','self-forgotten':'自评忘记','self-hard':'自评困难','self-good':'自评良好','self-easy':'自评容易','self-reviewed':'完成自查','skipped':'跳过','match':'匹配目标词','exposed-match':'揭晓后匹配','exposed-wrong':'揭晓后未匹配','assisted-match':'提示后匹配'};
let profilePage=0,profileIndex=null,profileSelectionCache=null;
function profileMergedEvents(history=studyHistory,contexts=contextEvents){
 // The persisted journal snapshots are replaced, not mutated. Build the merged
 // evidence index only when one source changes; filters operate on the index.
 let out;if(history===studyHistory&&contexts===contextEvents&&profileIndex?.history===history&&profileIndex?.contexts===contexts)out=profileIndex.events;
 else{out=[];for(const e of history){if(e.at<=0)continue;const item=historyItem(e.kind,e.item);out.push({at:e.at,kind:e.kind,result:e.result,word:item?.word||'',label:item?.label||'',item:item?.id||'',seconds:e.seconds,cue:null});}
 for(const e of contexts){if(e.at<=0||!contextEventStem(e))continue;out.push({at:e.at,kind:e.kind,result:e.result,word:e.word,label:contextEventLessons.get(e.lesson).title,item:e.lesson,seconds:null,cue:e.cue});}
 out.sort((a,b)=>b.at-a.at);if(history===studyHistory&&contexts===contextEvents)profileIndex={history,contexts,events:out};}
 return out;
}
// Descending timestamps; include both time boundaries and exclude future events.
function profileBoundary(events,at,inclusive){let lo=0,hi=events.length;while(lo<hi){const mid=lo+Math.floor((hi-lo)/2),t=events[mid].at;if(t>at||(!inclusive&&t===at))lo=mid+1;else hi=mid;}return lo;}
function profileEvents(now=Date.now(),history=studyHistory,contexts=contextEvents){const all=profileMergedEvents(history,contexts),start=profileBoundary(all,now,true);return start?all.slice(start):all;}
function profileSelection(events,now,period,wantedWord,wantedKind){
 const start=profileBoundary(events,now,true),end=period==='all'?events.length:profileBoundary(events,now-Number(period)*86400000,false);
 const previous=profileSelectionCache;if(previous?.events===events&&previous.start===start&&previous.end===end&&previous.wantedWord===wantedWord&&previous.wantedKind===wantedKind)return previous;
 const wordsSet=new Set();for(let i=start;i<end;i++)if(events[i].word)wordsSet.add(events[i].word);
 const words=[...wordsSet].sort(),word=wordsSet.has(wantedWord)||wantedWord==='@unknown'?wantedWord:'';
 const scope=[];const available=new Set();for(let i=start;i<end;i++){const e=events[i];if(word&&(word==='@unknown'?e.word:e.word!==word))continue;scope.push(e);available.add(e.kind);}
 const kinds=Object.keys(PROFILE_LABELS).filter(k=>available.has(k)),kind=kinds.includes(wantedKind)?wantedKind:'',filtered=kind?scope.filter(e=>e.kind===kind):scope;
 const linked=new Set();let unknown=0;for(const e of filtered){if(e.word)linked.add(e.word);else unknown++;}
 const summary=profileSummary(filtered),result={events,start,end,wantedWord:word,wantedKind:kind,words,word,kinds,kind,filtered,summary,linked:linked.size,unknown};profileSelectionCache=result;return result;
}
function profileSummary(events){const groups=new Map();for(const e of events){let row=groups.get(e.kind);if(!row){row={kind:e.kind,count:0,results:Object.create(null)};groups.set(e.kind,row)}row.count++;row.results[e.result]=(row.results[e.result]||0)+1;}return Object.keys(PROFILE_LABELS).filter(k=>groups.has(k)).map(k=>groups.get(k));}
function renderWordProfile(){
 const details=$('review-profile-details');if(!details?.open)return;
 const wordSelect=$('review-profile-word'),kindSelect=$('review-profile-kind'),period=$('review-profile-period').value,host=$('review-profile-rows'),selection=profileSelection(profileMergedEvents(),Date.now(),period,wordSelect.value,kindSelect.value),{words,word,kinds,kind,filtered,summary,linked,unknown}=selection;
 historyHTML(wordSelect,JSON.stringify(words),()=>'<option value="">全部记录</option><option value="@unknown">未关联具体词汇</option>'+words.map(w=>`<option value="${escapeHTML(w)}">${escapeHTML(w)}</option>`).join(''));if(wordSelect.value!==word)wordSelect.value=word;
 historyHTML(kindSelect,JSON.stringify(kinds),()=>'<option value="">全部练习</option>'+kinds.map(k=>`<option value="${escapeHTML(k)}">${escapeHTML(PROFILE_LABELS[k])}</option>`).join(''));if(kindSelect.value!==kind)kindSelect.value=kind;
 const pages=Math.max(1,Math.ceil(filtered.length/12));profilePage=Math.max(0,Math.min(profilePage,pages-1));const recent=filtered.slice(profilePage*12,(profilePage+1)*12);
 historyText($('review-profile-summary'),`当前 ${filtered.length} 条事件 · 已关联词汇 ${linked} 个 · 未关联词汇 ${unknown} 条${historyStorageError||contextEventError?' · 本机保存可能不完整':''}`);
 historyHTML($('review-profile-groups'),JSON.stringify(summary),()=>summary.length?summary.map(r=>`<div class="rounded-lg border border-rule bg-wash p-3 min-w-0 grid gap-1"><strong class="text-ink text-sm">${escapeHTML(PROFILE_LABELS[r.kind])} · ${r.count} 次</strong><span class="text-sub text-sm">${Object.entries(r.results).map(([k,n])=>escapeHTML(PROFILE_RESULTS[k])+' '+n).join(' · ')}</span></div>`).join(''):'<p class="text-sub text-sm">暂无符合条件的学习记录。</p>');
 historyHTML(host,JSON.stringify(recent),()=>recent.length?recent.map(e=>`<div class="flex flex-wrap items-center justify-between gap-2 text-sm"><strong lang="en" class="text-ink">${escapeHTML(e.word||'未关联词汇')}</strong><span class="text-sub">${escapeHTML(PROFILE_LABELS[e.kind])} · ${escapeHTML(PROFILE_RESULTS[e.result])}${e.cue!==null?' · '+['线索未分类','仅语境','英文线索','中文线索'][e.cue]:''}</span><span class="text-sub">${escapeHTML(new Date(e.at).toLocaleString('zh-CN'))}</span>${e.label&&e.label!==e.word?`<span class="text-sub">${escapeHTML(e.label)}</span>`:''}</div>`).join(''):'<p class="text-sub text-sm">没有记录。</p>');
 $('review-profile-prev').disabled=profilePage===0;$('review-profile-next').disabled=profilePage>=pages-1;historyText($('review-profile-page'),`${profilePage+1} / ${pages} 页`);
}
function installWordProfile(){for(const id of ['review-profile-word','review-profile-kind','review-profile-period'])$(id).addEventListener('change',()=>{profilePage=0;renderWordProfile()});$('review-profile-details').addEventListener('toggle',renderWordProfile);for(const [id,d] of [['review-profile-prev',-1],['review-profile-next',1]])$(id).addEventListener('click',()=>{profilePage+=d;renderWordProfile()});}

window.addEventListener('blur',historyInterrupt);document.addEventListener('visibilitychange',historyInterrupt);

// A plan's explicit cap is transient: it constrains the initial queue only.
let planRoundCap=null;
function cappedRound(n){return planRoundCap===null?n:Math.min(n,planRoundCap)}
let planBudget=30;try{const n=Number(localStorage.getItem('lexicon-plan-budget-v1'));if([15,30,45].includes(n))planBudget=n}catch(e){}
function reviewEvidence(now=Date.now()){
 const out=Object.fromEntries(PLAN_META.map(([k])=>[k,{known:0,weak:0,recent:0,attempts:0}]));
 function add(k,p,weak,t,n){const r=out[k];if(typeof weak==='boolean'){r.known++;if(weak)r.weak++}if(Number(t)>now-7*86400000&&Number(t)<=now)r.recent++;if(Number.isFinite(Number(n))&&Number(n)>0)r.attempts+=Number(n)}
 for(const word of Object.keys(progress)){if(!lookup.has(word))continue;for(const mode of ['recognition','production']){const p=directionRecord(word,mode);if(!p.seen)continue;add('word-'+mode,p,Number.isFinite(p.stage)&&p.reviews>0?p.stage<=1:null,p.lastReviewed,p.reviews)}}
 for(const u of senseUnits)for(const [k,records] of [['sense-recognition',senseProgress],['sense-expression',expressionProgress]]){const p=records[u.id];if(p?.attempts)add(k,p,['correct','wrong','revealed'].includes(p.lastResult)?p.lastResult!=='correct':null,p.last,p.attempts)}
 for(const q of PRECISION_ITEMS)for(const [k,p] of [['context-choice',precisionGet(q)],['context-recall',v21RecallGet(q)]])if(p.attempts)add(k,p,typeof p.lastCorrect==='boolean'?!p.lastCorrect:null,p.lastAt,p.attempts);
 for(const q of learnAllDrills){const p=learnProgress[q.id];if(!p?.attempts||!out[q.type])continue;const w=q.type==='construction'?(['matched','unmatched','revealed'].includes(p.lastResult)?p.lastResult!=='matched':null):Number.isFinite(p.grade)?p.grade===0:null;add(q.type,p,w,p.last,p.attempts)}
 for(const x of delayedItems){const p=readingRecord(x.l),id=x.q.id,n=delayedValue(p,'da:',id),r=p['dr:'+id];if(n)add('delayed-expression',p,['correct','unmatched','revealed'].includes(r)?r!=='correct':null,delayedValue(p,'dt:',id),n)}
 return out;
}
// Balance only among comparably urgent, affordable tasks; never change each queue's due order.
const PLAN_TRANSFER_COST=60,PLAN_TRANSFER_CAP=6;
// Device-local effort estimate, independent of achievement and event-ledger schemas.
const TRANSFER_TIMING_KEY='lexicon-transfer-timing-v1',TRANSFER_TIMING_LIMIT=30,TRANSFER_TIMING_WINDOW=30*86400000;
let transferTimer=null;
function transferTimingSamples(now=Date.now()){
 try{const rows=JSON.parse(localStorage.getItem(TRANSFER_TIMING_KEY)||'[]');if(!Array.isArray(rows))return [];return rows.filter(x=>x&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=now&&x.at>=now-TRANSFER_TIMING_WINDOW&&Number.isInteger(x.seconds)&&x.seconds>=2&&x.seconds<=360).sort((a,b)=>a.at-b.at).slice(-TRANSFER_TIMING_LIMIT).map(({at,seconds})=>({at,seconds}));}catch(e){return [];}
}
function transferTimingCost(now=Date.now()){
 const samples=transferTimingSamples(now).map(x=>x.seconds).sort((a,b)=>a-b),n=samples.length,median=n?(samples[Math.floor((n-1)/2)]+samples[Math.floor(n/2)])/2:PLAN_TRANSFER_COST,weight=n>=5?Math.min(.8,n/(n+5)):0;
 return {n,seconds:Math.max(30,Math.min(180,Math.round(PLAN_TRANSFER_COST*(1-weight)+median*weight))),adaptive:weight>0};
}
function beginTransferTiming(session,q){transferTimer=null;if(session.targeted&&q.kind==='recap'&&!session.restoring&&!session.outcomes[session.pos]&&!document.hidden)transferTimer={session,pos:session.pos,start:performance.now()};}
function interruptTransferTiming(){transferTimer=null;}
function finishTransferTiming(session){const t=transferTimer;transferTimer=null;if(!t||t.session!==session||t.pos!==session.pos||document.hidden||!['correct','wrong'].includes(session.outcomes[session.pos]))return;const elapsed=(performance.now()-t.start)/1000;if(elapsed<2||elapsed>360)return;try{const at=Date.now(),rows=transferTimingSamples(at);rows.push({at,seconds:Math.round(elapsed)});localStorage.setItem(TRANSFER_TIMING_KEY,JSON.stringify(rows.slice(-TRANSFER_TIMING_LIMIT)));}catch(e){/* Timing failure never blocks practice. */}}
window.addEventListener('blur',interruptTransferTiming);document.addEventListener('visibilitychange',interruptTransferTiming);

let planTransfer=null,planTransferBusy=false,planTransferRevision=0,planTransferMessage='';
function invalidatePlanTransfer(){planTransfer=null;planTransferRevision++;planTransferBusy=false;planTransferMessage='';}
// Ephemeral, explicit opt-in; no additional persisted scores or timing data.
let planReading=null,planReadingMessage='';
function planReadingCost(words){return Math.max(60,Math.ceil(words*60/120+30));}
function planReadingProposal(){const r=personalReadingSelection();return {mode:r.mode,length:$('reading-personal-length').value,feedback:r.feedback,rows:r.rows.map(x=>({...x,seconds:planReadingCost(x.n)}))};}
function planReadingRecordsCurrent(){try{const stored=JSON.parse(localStorage.getItem(READING_KEY)||'{}');if(!stored||typeof stored!=='object'||Array.isArray(stored))return false;return readingLessons.every(l=>JSON.stringify(stored[l.id]||{})===JSON.stringify(readingRecord(l)));}catch(e){return false;}}
function runPlanReading(launch=false,displayedIndex=-1,displayedSeconds=0){
 if(section!=='review'||planTransferBusy)return;
 if(!planReadingRecordsCurrent()){planReading=null;planReadingMessage='课程记录与本机保存状态不一致，请刷新或备份后再试。';renderDailyPlan(reviewQueueMetrics());return;}
 const previous=planReading,next=planReadingProposal();planReading=next;planReadingMessage='';
 if(launch){const row=dailyPlan(reviewQueueMetrics(),reviewEvidence(),planBudget,Date.now(),planTransfer,next).rows.find(r=>r.mode==='reading');
  if(!previous||JSON.stringify(previous)!==JSON.stringify(next)||!row||row.i!==displayedIndex||row.seconds!==displayedSeconds||readTargetedPause()){planReadingMessage='选读建议已变化或有暂存轮次，请重新确认。';renderDailyPlan(reviewQueueMetrics());return;}
  navigate('reading');selectReading(row.i);return;
 }
 renderDailyPlan(reviewQueueMetrics());
}
// Q26: opt-in, estimated relation due allocation; the existing ordinary due order is unchanged.
let relationPlanOptIn=false;
const RELATION_PLAN_COST=Object.freeze({drill:30,expression:60}),RELATION_PLAN_CAP=20;
// Q27: local-only timing for uninterrupted, independently submitted continuous relation questions.
const RELATION_TIMING_KEY='lexicon-relation-timing-v1',RELATION_TIMING_LIMIT=30,RELATION_TIMING_WINDOW=30*86400000;
let relationTimer=null;
function relationTimingSamples(now=Date.now()){
 const clean={drill:[],expression:[]};try{const raw=JSON.parse(localStorage.getItem(RELATION_TIMING_KEY)||'{}');for(const mode of Object.keys(clean)){if(!Array.isArray(raw?.[mode]))continue;clean[mode]=raw[mode].filter(x=>x&&Number.isSafeInteger(x.at)&&x.at>0&&x.at<=now&&x.at>=now-RELATION_TIMING_WINDOW&&Number.isInteger(x.seconds)&&x.seconds>=2&&x.seconds<=360).sort((a,b)=>a.at-b.at).slice(-RELATION_TIMING_LIMIT).map(({at,seconds})=>({at,seconds}));}}catch(e){}return clean;
}
function relationTimingCosts(now=Date.now()){
 const samples=relationTimingSamples(now),out={};for(const mode of Object.keys(samples)){const base=RELATION_PLAN_COST[mode],a=samples[mode].map(x=>x.seconds).sort((x,y)=>x-y),n=a.length,median=n?(a[Math.floor((n-1)/2)]+a[Math.floor(n/2)])/2:base,weight=n>=5?Math.min(.8,n/(n+5)):0;out[mode]={n,adaptive:weight>0,seconds:Math.max(Math.ceil(base/2),Math.min(base*3,Math.round(base*(1-weight)+median*weight)))};}return out;
}
function interruptRelationTiming(){relationTimer=null;}
function beginRelationTiming(){const b=relationBatch;if(!b||b.finished||b.result||b.timingIndex===b.index)return;interruptRelationTiming();b.timingIndex=b.index;const c=relationBatchCurrent();if(c&&!document.hidden&&section===b.where)relationTimer={batch:b,index:b.index,id:c.meta.id,mode:c.meta.mode,start:performance.now()};}
function takeRelationTiming(b,id,outcome){const t=relationTimer;interruptRelationTiming();if(!t||t.batch!==b||t.index!==b.index||t.id!==id||document.hidden||section!==b.where||!['correct','wrong'].includes(outcome))return null;const elapsed=(performance.now()-t.start)/1000;if(elapsed<2||elapsed>360)return null;return {mode:t.mode,at:Date.now(),seconds:Math.round(elapsed)};}
function saveRelationTiming(sample,status){if(!sample||status!=='saved')return false;try{const rows=relationTimingSamples(sample.at);rows[sample.mode].push({at:sample.at,seconds:sample.seconds});localStorage.setItem(RELATION_TIMING_KEY,JSON.stringify({...rows,[sample.mode]:rows[sample.mode].slice(-RELATION_TIMING_LIMIT)}));return true;}catch(e){return false;}}
window.addEventListener('blur',interruptRelationTiming);document.addEventListener('visibilitychange',interruptRelationTiming);

// Q37: cumulative, opt-in planning based on recorded independent activity.
// Relation activity is separate from scores and the short adaptive timing sample window.
const RELATION_EFFORT_KEY='lexicon-relation-effort-v1',EFFORT_PREF_KEY='lexicon-effort-budget-v1',RELATION_EFFORT_LIMIT=12000;
let effortOptIn=false,effortWriteError=false;
try{effortOptIn=localStorage.getItem(EFFORT_PREF_KEY)==='1';}catch(e){}
// Q40: independent activity journal for saved migration and tracked repair submissions.
const MIGRATION_EFFORT_KEY='lexicon-migration-effort-v1', MIGRATION_EFFORT_LIMIT=12000, MIGRATION_EFFORT_COST=60;
const migrationEffortKinds=new Set(['first','retest','repair']);
let migrationEffortTimer=null;
function migrationEffortKind(s){return s.retest?'retest':s.tracked?'repair':s.practice?null:'first';}
function beginMigrationEffort(s){if(s.effortStarted)return;s.effortStarted=true;migrationEffortTimer=null;if(migrationEffortKind(s)&&!document.hidden&&section===s.where&&!s.result)migrationEffortTimer={session:s,start:performance.now()};}
function interruptMigrationEffort(){migrationEffortTimer=null;}
function takeMigrationEffort(s,result){const t=migrationEffortTimer;interruptMigrationEffort();if(!t||t.session!==s||document.hidden||section!==s.where||!['correct','wrong'].includes(result))return null;const elapsed=(performance.now()-t.start)/1000;return Number.isFinite(elapsed)&&elapsed>=2&&elapsed<=360?Math.round(elapsed):null;}
window.addEventListener('blur',interruptMigrationEffort);document.addEventListener('visibilitychange',interruptMigrationEffort);
function sanitizeMigrationEffort(value){
 if(!Array.isArray(value)||value.length>MIGRATION_EFFORT_LIMIT)throw Error('invalid migration effort');
 const clean=value.map(x=>{if(!x||!Number.isSafeInteger(x.at)||x.at<=0||x.at>8640000000000000||!migrationEffortKinds.has(x.kind)||!relationTransferBySource.has(x.source)||(x.kind!=='first'&&!relationRetestBySource.has(x.source))||!['correct','wrong'].includes(x.result)||(x.kind==='repair'&&x.result!=='correct')||!(x.seconds===null||Number.isInteger(x.seconds)&&x.seconds>=2&&x.seconds<=360))throw Error('invalid migration effort entry');return {at:x.at,kind:x.kind,source:x.source,result:x.result,seconds:x.seconds};});
 return clean.sort((a,b)=>a.at-b.at);
}
function migrationEffortRead(now=Date.now()){return readJournal(MIGRATION_EFFORT_KEY,sanitizeMigrationEffort,now);}
function saveMigrationEffort(s,result,saved,seconds,at){const kind=migrationEffortKind(s);if(!saved||!kind||!['correct','wrong'].includes(result))return false;
 try{const entry=sanitizeMigrationEffort([{at,kind,source:s.q.source,result,seconds}])[0],base=migrationEffortRead(at);if(base.some(x=>x.at===at&&x.kind===kind&&x.source===entry.source))return false;writeJournal(MIGRATION_EFFORT_KEY,appendJournal(base,entry).slice(-MIGRATION_EFFORT_LIMIT));return true;}catch(e){effortWriteError=true;return false;}
}
function finishMigrationEffort(s,result,saved,seconds,now){if(saved&&migrationEffortKind(s)&&['correct','wrong'].includes(result)){saveMigrationEffort(s,result,saved,seconds,now);renderDailyPlan(reviewQueueMetrics());}}

// Q41: explicit foreground passage reading. No inferred history or answer timing.
const READING_EFFORT_KEY='lexicon-reading-effort-v1', READING_EFFORT_LIMIT=12000;
const READING_EFFORT_MAX=1800, READING_EFFORT_IDLE=180000, READING_EFFORT_GAP=5000;
let readingEffortSession=null,readingEffortInterval=null,readingEffortNotice='';
function sanitizeReadingEffort(value){
 if(!Array.isArray(value)||value.length>READING_EFFORT_LIMIT)throw Error('invalid reading effort');
 return value.map(x=>{if(!x||!Number.isSafeInteger(x.at)||x.at<=0||x.at>8640000000000000||!contextEventLessons.has(x.lesson)||!Number.isInteger(x.seconds)||x.seconds<2||x.seconds>READING_EFFORT_MAX)throw Error('invalid reading effort entry');return {at:x.at,lesson:x.lesson,seconds:x.seconds};}).sort((a,b)=>a.at-b.at);
}
function readingEffortRead(now=Date.now()){return readJournal(READING_EFFORT_KEY,sanitizeReadingEffort,now);}
function saveReadingEffort(lesson,seconds,at){
 try{const entry=sanitizeReadingEffort([{at,lesson,seconds}])[0],base=readingEffortRead(at);if(base.some(x=>x.at===at&&x.lesson===lesson&&x.seconds===seconds))return false;writeJournal(READING_EFFORT_KEY,appendJournal(base,entry).slice(-READING_EFFORT_LIMIT));return true;}catch(e){effortWriteError=true;return false;}
}
function readingEffortVisible(){const p=$('reading-passage');if(section!=='reading'||readingFocus||document.hidden||!document.hasFocus()||!p||!p.getClientRects().length)return false;const r=p.getBoundingClientRect();return Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>=Math.min(32,r.height)&&Math.min(r.right,innerWidth)-Math.max(r.left,0)>0;}
function renderReadingEffortControl(){
 const passage=$('reading-passage');if(!passage)return;let host=$('reading-effort-control');if(!host){passage.insertAdjacentHTML('beforebegin','<div id="reading-effort-control" class="rounded-lg border border-rule bg-panel p-3 mb-3 grid gap-1"><div class="flex flex-wrap items-center justify-between gap-2"><button type="button" class="lex-return-action" id="reading-effort-toggle" aria-pressed="false">开始正文计时</button><span id="reading-effort-elapsed" class="text-ink text-sm tabular-nums"></span></div><p class="text-sub text-sm" id="reading-effort-status" role="status"></p></div>');host=$('reading-effort-control');$('reading-effort-toggle').addEventListener('click',()=>readingEffortSession?stopReadingEffort('已暂停'):startReadingEffort());}
 const s=readingEffortSession,b=$('reading-effort-toggle');b.textContent=s?'暂停并记录':'开始正文计时';b.setAttribute('aria-pressed',String(!!s));$('reading-effort-elapsed').textContent=s?effortDuration(Math.floor(s.ms/1000)):'';const status=$('reading-effort-status'),message=s?'正文计时中 · 离开正文、窗口失焦或 3 分钟无操作将自动结束。':readingEffortNotice||'手动开启，仅累计前台可见正文；每段最多 30 分钟。不计练习与反馈。';if(status.textContent!==message)status.textContent=message;
}
function startReadingEffort(){
 if(readingEffortSession||!readingEffortVisible()){readingEffortNotice='请先让英文正文显示在当前窗口，再开始计时。';renderReadingEffortControl();return false;}
 historyInterrupt();const now=performance.now();readingEffortSession={lesson:readingLessons[readingIndex].id,last:now,active:now,ms:0};readingEffortNotice='';readingEffortInterval=setInterval(()=>readingEffortTick(),1000);renderReadingEffortControl();return true;
}
function readingEffortTick(now=performance.now()){
 const s=readingEffortSession;if(!s)return false;const delta=now-s.last;
 if(!readingEffortVisible()||s.lesson!==readingLessons[readingIndex].id){stopReadingEffort('已离开正文');return false;}
 if(!Number.isFinite(delta)||delta<0||delta>READING_EFFORT_GAP){stopReadingEffort('计时中断');return false;}
 const allowed=Math.max(0,Math.min(delta,s.active+READING_EFFORT_IDLE-s.last,READING_EFFORT_MAX*1000-s.ms));s.ms+=allowed;s.last=now;
 if(now-s.active>=READING_EFFORT_IDLE||s.ms>=READING_EFFORT_MAX*1000){stopReadingEffort(now-s.active>=READING_EFFORT_IDLE?'长时间无操作':'已达单段上限');return false;}
 renderReadingEffortControl();return true;
}
function stopReadingEffort(reason='已暂停'){
 const s=readingEffortSession;if(!s)return false;readingEffortSession=null;clearInterval(readingEffortInterval);readingEffortInterval=null;const seconds=Math.floor(s.ms/1000);const saved=seconds>=2&&saveReadingEffort(s.lesson,seconds,Date.now());readingEffortNotice=reason+' · '+(seconds<2?'不足 2 秒，未记录。':saved?'已记录 '+effortDuration(seconds)+'。':'本段未保存，请检查本机存储。');renderReadingEffortControl();return saved;
}
// Stop rather than resume automatically, and never accrue the unobserved tail.
window.addEventListener('blur',()=>stopReadingEffort('窗口失焦'));
window.addEventListener('pagehide',()=>stopReadingEffort('页面关闭'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopReadingEffort('页面隐藏');});
function readingEffortActivity(e){if(!readingEffortSession||!e.isTrusted)return;if(!readingEffortVisible()){stopReadingEffort('已离开正文');return;}const target=e.target;if((e.type==='pointerdown'||e.type==='focusin')&&target instanceof Element&&!target.closest('#reading-passage,#reading-effort-control')){stopReadingEffort('已离开正文');return;}if(e.type==='keydown'&&target instanceof Element&&target.closest('input,textarea,select,[contenteditable=true]')){stopReadingEffort('进入练习');return;}readingEffortSession.active=performance.now();}
for(const type of ['pointerdown','focusin','keydown','scroll','wheel','touchstart'])document.addEventListener(type,readingEffortActivity,{capture:true,passive:true});

// Q42: portable, versioned effort snapshot; omitted group means legacy backup.
function sanitizeEffortBackup(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!['relation','migration','reading','relationTiming','transferTiming','cumulative'].every(k=>Object.hasOwn(value,k))||typeof value.cumulative!=='boolean')throw Error('invalid effort backup');
 const timing=(rows,limit)=>{if(!Array.isArray(rows)||rows.length>limit)throw Error('invalid timing backup');return rows.map(x=>{if(!x||!Number.isSafeInteger(x.at)||x.at<=0||x.at>8640000000000000||!Number.isInteger(x.seconds)||x.seconds<2||x.seconds>360)throw Error('invalid timing sample');return {at:x.at,seconds:x.seconds};}).sort((a,b)=>a.at-b.at);};
 const r=value.relationTiming;if(!r||typeof r!=='object'||Array.isArray(r)||!Object.hasOwn(r,'drill')||!Object.hasOwn(r,'expression'))throw Error('invalid relation timing backup');
 return {relation:sanitizeRelationEffort(value.relation),migration:sanitizeMigrationEffort(value.migration),reading:sanitizeReadingEffort(value.reading),relationTiming:{drill:timing(r.drill,RELATION_TIMING_LIMIT),expression:timing(r.expression,RELATION_TIMING_LIMIT)},transferTiming:timing(value.transferTiming,TRANSFER_TIMING_LIMIT),cumulative:value.cumulative};
}
function effortBackupKeys(){return [RELATION_EFFORT_KEY,MIGRATION_EFFORT_KEY,READING_EFFORT_KEY,RELATION_TIMING_KEY,TRANSFER_TIMING_KEY,EFFORT_PREF_KEY];}
function effortBackupFromRaw(raw){
 if(raw[5]!==null&&!['0','1'].includes(raw[5]))throw Error('invalid cumulative preference');
 return sanitizeEffortBackup({relation:JSON.parse(raw[0]??'[]'),migration:JSON.parse(raw[1]??'[]'),reading:JSON.parse(raw[2]??'[]'),relationTiming:JSON.parse(raw[3]??'{"drill":[],"expression":[]}'),transferTiming:JSON.parse(raw[4]??'[]'),cumulative:raw[5]==='1'});
}
function effortBackupWrites(e){return effortBackupKeys().map((key,i)=>[key,[e.relation,e.migration,e.reading,e.relationTiming,e.transferTiming,e.cumulative?'1':'0'][i]]);}
// Raw preference strings are already serialized; all other stores use JSON.
function backupWriteValue(key,value){return key===EFFORT_PREF_KEY?value:JSON.stringify(value);}
function backupEventCount(o){return o.studyHistory.length+o.contextEvents.length+(o.modules?.effort?[o.modules.effort.relation,o.modules.effort.migration,o.modules.effort.reading].reduce((n,a)=>n+a.length,0):0);}

function sanitizeRelationEffort(value){
 if(!Array.isArray(value)||value.length>RELATION_EFFORT_LIMIT)throw Error('invalid relation effort');
 const clean=value.map(x=>{if(!x||!Object.hasOwn(RELATION_PLAN_COST,x.mode)||!['correct','wrong'].includes(x.result)||!Number.isSafeInteger(x.at)||x.at<=0||x.at>8640000000000000||!(x.seconds===null||Number.isInteger(x.seconds)&&x.seconds>=2&&x.seconds<=360))throw Error('invalid relation effort entry');if(Object.hasOwn(x,'interval')&&(!Number.isInteger(x.interval)||x.interval<0||x.interval>=RELATION_RETENTION_BINS.length))throw Error('invalid effort interval');if(Object.hasOwn(x,'item')&&relationStudyCatalog().get(x.item)?.mode!==x.mode)throw Error('invalid effort item');return {at:x.at,mode:x.mode,result:x.result,seconds:x.seconds,...(Object.hasOwn(x,'interval')?{interval:x.interval}:{}),...(Object.hasOwn(x,'item')?{item:x.item}:{})};});
 return clean.sort((a,b)=>a.at-b.at);
}
function relationEffortRead(now=Date.now()){return readJournal(RELATION_EFFORT_KEY,sanitizeRelationEffort,now);}
function saveRelationEffort(mode,outcome,status,sample,at,interval=-1,item=undefined){
 if(status!=='saved'||!Object.hasOwn(RELATION_PLAN_COST,mode)||!['correct','wrong'].includes(outcome))return false;
 try{const entry=sanitizeRelationEffort([{at,mode,result:outcome,seconds:sample?.seconds??null,...(interval===-1?{}:{interval}),...(item===undefined?{}:{item})}])[0],base=relationEffortRead(at);writeJournal(RELATION_EFFORT_KEY,appendJournal(base,entry).slice(-RELATION_EFFORT_LIMIT));return true;}catch(e){effortWriteError=true;return false;}
}
function effortDays(now,history,relations,migrations=[],readings=[]){
 const days=Array.from({length:28},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-27+i);return {day:historyLocalDay(d),regular:0,relation:0,migration:0,reading:0,readingSeconds:0,timed:0,measured:0,estimated:0};}),byDay=new Map(days.map(d=>[d.day,d]));
 const start=new Date(now);start.setDate(start.getDate()-27);start.setHours(0,0,0,0);const cutoff=start.getTime();
 function add(x,kind,base){if(x.at>now||!Number.isSafeInteger(x.at)||x.at<=0||x.at<cutoff)return;const d=byDay.get(historyLocalDay(x.at));if(!d)return;d[kind]++;if(Number.isInteger(x.seconds)&&x.seconds>=2){d.timed++;d.measured+=x.seconds;}else d.estimated+=base;}
 for(const x of history)if(Object.hasOwn(PLAN_SECONDS,x.kind)&&!['revealed','skipped'].includes(x.result))add(x,'regular',PLAN_SECONDS[x.kind]);
 for(const x of relations)if(Object.hasOwn(RELATION_PLAN_COST,x.mode))add(x,'relation',RELATION_PLAN_COST[x.mode]);
 for(const x of migrations)if(migrationEffortKinds.has(x.kind))add(x,'migration',MIGRATION_EFFORT_COST);
 for(const x of readings){if(!Number.isSafeInteger(x.at)||x.at<=0||x.at<cutoff||x.at>now||!Number.isInteger(x.seconds)||x.seconds<2||x.seconds>READING_EFFORT_MAX)continue;const d=byDay.get(historyLocalDay(x.at));if(d){d.reading++;d.readingSeconds+=x.seconds;d.timed++;d.measured+=x.seconds;}}
 return days;
}
let effortAggregateCache=null;
function effortSnapshot(now=Date.now()){
 let history=[],relations=[],readError=false;try{history=readJournal(HISTORY_KEY,sanitizeHistory,now,60000);}catch(e){readError=true;}
 try{relations=relationEffortRead(now);}catch(e){readError=true;}
 let migrations=[];try{migrations=migrationEffortRead(now);}catch(e){readError=true;}
 let readings=[];try{readings=readingEffortRead(now);}catch(e){readError=true;}
 const arrays=[history,relations,migrations,readings],day=historyLocalDay(now),zone=Intl.DateTimeFormat().resolvedOptions().timeZone,eligible=!readError&&arrays.every(a=>(a.at(-1)?.at??0)<=now),cached=effortAggregateCache;let days;
 if(eligible&&cached&&cached.day===day&&cached.zone===zone&&arrays.every((a,i)=>a===cached.arrays[i]))days=cached.days;else {days=effortDays(now,...arrays);if(eligible){days.forEach(Object.freeze);Object.freeze(days);effortAggregateCache={arrays,day,zone,days};}else effortAggregateCache=null;}
 const today=days.at(-1),used=today.measured+today.estimated;
 return {days,today,used,readError,partial:historyStorageError||effortWriteError,regularLimit:history.filter(x=>!isProfileOnly(x.kind)).length>=HISTORY_LIMIT,relationLimit:relations.length>=RELATION_EFFORT_LIMIT,migrationLimit:migrations.length>=MIGRATION_EFFORT_LIMIT,readingLimit:readings.length>=READING_EFFORT_LIMIT};
}
function effortBudget(budget,now){if(!effortOptIn)return null;const s=effortSnapshot(now),limit=budget*60;return {used:s.used,available:s.readError?limit:Math.max(0,limit-s.used),readError:s.readError};}
function effortDuration(seconds){return seconds>=60?`${Math.floor(seconds/60)} 分 ${seconds%60} 秒`:`${seconds} 秒`;}
function effortSum(days){return days.reduce((r,d)=>{for(const k of ['regular','relation','migration','reading','readingSeconds','timed','measured','estimated'])r[k]+=d[k];return r;},{regular:0,relation:0,migration:0,reading:0,readingSeconds:0,timed:0,measured:0,estimated:0});}
function renderEffortPanel(){
 const anchor=$('review-plan-rows');if(!anchor)return;let host=$('effort-budget-panel');if(!host){anchor.insertAdjacentHTML('afterend','<section id="effort-budget-panel" class="rounded-lg border border-rule bg-panel p-3 mt-3 grid gap-2" aria-label="每日累计投入"></section>');host=$('effort-budget-panel');}
 const s=effortSnapshot(),t=s.today,limit=planBudget*60,left=Math.max(0,limit-s.used),open=!!host.querySelector('details')?.open,stamp=JSON.stringify([s,limit,effortOptIn]);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 const recent=s.days.slice(-7),max=Math.max(1,...recent.map(d=>d.measured+d.estimated)),weeks=Array.from({length:4},(_,i)=>{const ds=s.days.slice(i*7,i*7+7);return {label:`${ds[0].day.slice(5)} – ${ds.at(-1).day.slice(5)}`,...effortSum(ds)};});
 host.innerHTML=`<div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-ink">每日累计投入</strong><button type="button" class="lex-return-action" data-effort-toggle aria-pressed="${effortOptIn}">${effortOptIn?'累计预算：已启用':'启用累计预算'}</button></div><div class="grid grid-cols-2 gap-2"><div class="rounded-lg bg-wash p-2"><span class="text-sub text-sm">今日记录投入</span><div class="text-ink font-semibold tabular-nums">${effortDuration(s.used)}</div></div><div class="rounded-lg bg-wash p-2"><span class="text-sub text-sm">目标剩余（估算）</span><div class="text-ink font-semibold tabular-nums">${s.readError?'不可计算':effortDuration(left)}</div></div></div><p class="text-sub text-sm">有效计时 ${effortDuration(t.measured)} · 默认估算 ${effortDuration(t.estimated)} · 专项 ${t.regular} 次 · 连续关系 ${t.relation} 次 · 迁移与记录巩固 ${t.migration} 次 · 正文 ${t.reading} 段（${effortDuration(t.readingSeconds)}）。</p>${s.readError?'<p role="alert" class="text-ink text-sm">部分日志无法读取；累计扣减暂不生效，恢复每轮建议预算。</p>':s.partial?'<p role="alert" class="text-ink text-sm">本次会话有日志写入失败，统计可能偏低。</p>':''}<p class="text-sub text-sm">启用后从每日目标中扣除已记录投入；无有效计时的独立作答按固定默认耗时估算。已保存的首次／再次迁移独立提交、成功记录的巩固匹配纳入（默认 60 秒）；手动记录的正文前台计时纳入；额外练习及反馈时间不计入。仍可自由练习，不是硬限额。</p><details ${open?'open':''}><summary class="text-ink text-sm">近 7 日与四个 7 日区间</summary><div class="grid gap-2 mt-2">${recent.map(d=>`<div class="grid gap-1"><div class="flex flex-wrap justify-between gap-1 text-sm"><span class="text-sub">${d.day.slice(5)} · ${d.regular+d.relation+d.migration} 次作答 · ${d.reading} 段正文</span><strong class="text-ink tabular-nums">${effortDuration(d.measured+d.estimated)}</strong></div><div class="bar-bg"><div class="bar-fill" style="width:${100*(d.measured+d.estimated)/max}%"></div></div><span class="text-sub text-sm">计时 ${effortDuration(d.measured)} / 估算 ${effortDuration(d.estimated)}</span></div>`).join('')}<div class="border-t border-rule pt-2 grid gap-2">${weeks.map(w=>`<div class="flex flex-wrap justify-between gap-1 text-sm"><span class="text-sub">${w.label} · ${w.regular+w.relation+w.migration} 次作答 · ${w.reading} 段正文</span><span class="text-ink tabular-nums">计时 ${effortDuration(w.measured)} · 估算 ${effortDuration(w.estimated)}</span></div>`).join('')}</div><p class="text-sub text-sm">按本机日期、提交或阅读段结束时刻归类。关系投入从 Q37 起记录，Q42 起随学习备份导出；迁移投入从 Q40 起记录，正文投入从 Q41 起手动记录，旧记录不补造历史。专项历史最多 ${HISTORY_LIMIT} 条，关系投入最多 ${RELATION_EFFORT_LIMIT} 条，迁移投入最多 ${MIGRATION_EFFORT_LIMIT} 条，正文投入最多 ${READING_EFFORT_LIMIT} 条；未记录或已淘汰不等于未学习。${s.regularLimit||s.relationLimit||s.migrationLimit||s.readingLimit?' 日志已达到保留上限。':''}</p></div></details>`;
}
function effortToggle(){try{const next=!effortOptIn;localStorage.setItem(EFFORT_PREF_KEY,next?'1':'0');effortOptIn=next;renderReviewOverview();}catch(e){toast('无法保存累计预算设置。');}}
window.addEventListener('storage',e=>{if(e.key!==null&&e.key!==RELATION_EFFORT_KEY&&e.key!==MIGRATION_EFFORT_KEY&&e.key!==READING_EFFORT_KEY&&e.key!==EFFORT_PREF_KEY)return;if(e.key===null||e.key===EFFORT_PREF_KEY){try{effortOptIn=localStorage.getItem(EFFORT_PREF_KEY)==='1';}catch(err){effortOptIn=false;}}if(section==='review')renderReviewOverview();});

// Q38: dated evidence, not mastery estimates. No inference of old event dates.
const TREND_METRICS=[['relation-drill','连续关系辨析','relation'],['relation-expression','连续关系表达','relation'],...['drill','expression'].flatMap(mode=>RELATION_RETENTION_BINS.map((b,i)=>[`interval-${mode}-${i}`,`${mode==='drill'?'辨析':'表达'}间隔 ${b.label}`,'relation'])),['sense-recognition','义项识别','history'],['sense-expression','义项表达','history'],['delayed-expression','延迟表达','history'],['transfer-first','首次迁移','transfer'],['transfer-retest','巩固后再次迁移','transfer']];
let trendMetric='relation-expression';
function learningTrendStart(now){const d=new Date(now);d.setDate(d.getDate()-27);d.setHours(0,0,0,0);return d.getTime();}
function learningTrendDays(now,history,relations,records,metric){
 const since=learningTrendStart(now);
 const days=Array.from({length:28},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-27+i);return {day:historyLocalDay(d),matched:0,unmatched:0,revealed:0,opened:0};}),byDay=new Map(days.map(d=>[d.day,d]));
 function add(at,result){if(!Number.isSafeInteger(at)||at<=0||at<since||at>now)return;const d=byDay.get(historyLocalDay(at));if(!d)return;const k=({correct:'matched',matched:'matched',wrong:'unmatched',unmatched:'unmatched',revealed:'revealed',opened:'opened'})[result];if(k&&Object.hasOwn(d,k))d[k]++;}
 const config=TREND_METRICS.find(x=>x[0]===metric);if(!config)return days;
 if(config[2]==='relation'){for(const e of relations){if(metric===`relation-${e.mode}`||Number.isInteger(e.interval)&&metric===`interval-${e.mode}-${e.interval}`)add(e.at,e.result);}}
 else if(config[2]==='history'){for(const e of history)if(e.kind===metric)add(e.at,e.result);}
 else {for(const r of Object.values(records)){const t=metric==='transfer-first'?r.transfer:r.transfer?.retest;if(!t)continue;add(t.opened,'opened');if(t.result!=='opened'&&t.answered>=t.opened)add(t.answered,t.result);}}
 return days;
}
function learningTrendSum(days){return days.reduce((r,d)=>{for(const k of ['matched','unmatched','revealed','opened'])r[k]+=d[k];return r;},{matched:0,unmatched:0,revealed:0,opened:0});}
function learningTrendRate(row){const n=row.matched+row.unmatched;return n>=10?`${Math.round(100*row.matched/n)}%`:null;}
// Q39: exact item identity, first observed independent submission in each local-day window.
function learningPairedTrend(now,relations,metric){
 const config=TREND_METRICS.find(x=>x[0]===metric);if(config?.[2]!=='relation')return null;
 const days=Array.from({length:28},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()-27+i);return historyLocalDay(d);}),byDay=new Map(days.map((d,i)=>[d,i<14?0:1])),items=[new Map(),new Map()],catalog=relationStudyCatalog();
 const eligible=[0,0],untagged=[0,0],since=learningTrendStart(now);
 for(const e of relations){if(!Number.isSafeInteger(e.at)||e.at<=0||e.at<since||e.at>now||!['correct','wrong'].includes(e.result))continue;
  if(metric!==`relation-${e.mode}`&&(!Number.isInteger(e.interval)||metric!==`interval-${e.mode}-${e.interval}`))continue;const w=byDay.get(historyLocalDay(e.at));if(w===undefined)continue;
  eligible[w]++;if(catalog.get(e.item)?.mode!==e.mode){untagged[w]++;continue;}
  const old=items[w].get(e.item);if(!old||e.at<old.e.at)items[w].set(e.item,{e,ambiguous:false});else if(e.at===old.e.at&&(e.result!==old.e.result||e.seconds!==old.e.seconds))old.ambiguous=true;
 }
 const unique=items.map(m=>m.size),ambiguous=items.map(m=>[...m.values()].filter(x=>x.ambiguous).length),counts={bothMatched:0,improved:0,declined:0,bothUnmatched:0},timed=[[],[]];let pairs=0;
 for(const [id,a] of items[0]){const b=items[1].get(id);if(!b||a.ambiguous||b.ambiguous)continue;const x=a.e,y=b.e;pairs++;counts[x.result==='correct'?(y.result==='correct'?'bothMatched':'declined'):(y.result==='correct'?'improved':'bothUnmatched')]++;
  if([x,y].every(e=>Number.isInteger(e.seconds)&&e.seconds>=2&&e.seconds<=360)){timed[0].push(x.seconds);timed[1].push(y.seconds);}
 }
 const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2:null;};
 return {windows:[[days[0],days[13]],[days[14],days[27]]],eligible,untagged,unique,ambiguous,pairs,counts,timedPairs:timed[0].length,medians:timed.map(median)};
}
function learningPairedMarkup(p){if(!p)return '';const c=p.counts,n=p.pairs,rate=x=>`${Math.round(100*x/n)}%`,names=[['两期均匹配',c.bothMatched],['未匹配 → 匹配',c.improved],['匹配 → 未匹配',c.declined],['两期均未匹配',c.bothUnmatched]];
 return `<article data-learning-paired class="rounded-lg bg-wash p-2 grid gap-2 min-w-0"><strong class="text-ink">同题纵向比较 · 两个 14 日区间</strong><p class="text-sub text-sm">只比较相同题目 ID 在每个区间的首次保留独立提交；同一时间有冲突的题目不配对。Q39 起关系日志才保存题目 ID。不是随机对照，也不代表整体掌握率。</p><div class="grid grid-cols-2 gap-2 min-w-0">${p.windows.map((w,i)=>`<div class="grid gap-1 min-w-0"><strong class="text-ink text-sm">${w[0].slice(5)} – ${w[1].slice(5)}</strong><span class="text-sub text-sm">${p.eligible[i]} 次提交 · ${p.unique[i]} 道可识别题</span><span class="text-sub text-sm">无有效题 ID ${p.untagged[i]} 次 · 时间冲突 ${p.ambiguous[i]} 题</span></div>`).join('')}</div><strong class="text-ink">${n} 道有效配对题${n<10?' · 样本不足':''}</strong>${n?`<div class="grid grid-cols-2 gap-2">${names.map(([label,value])=>`<div class="grid gap-1"><span class="text-sub text-sm">${label}</span><strong class="text-ink tabular-nums">${value}</strong></div>`).join('')}</div>`:'<p class="text-sub text-sm">尚无跨区间同题证据。</p>'}${n>=10?`<p class="text-sub text-sm">同组题目匹配率：${rate(c.bothMatched+c.declined)} → ${rate(c.bothMatched+c.improved)}。仅为已配对题目的观察结果。</p>`:''}<p class="text-sub text-sm">两期均有有效计时：${p.timedPairs} 道配对题${p.timedPairs>=10?` · 各期耗时中位数 ${p.medians[0]} → ${p.medians[1]} 秒`:''}。计时不含反馈阅读，速度变化不等于能力变化。</p></article>`;
}

function learningTrendSnapshot(metric=trendMetric,now=Date.now()){
 let history=[],relations=[],records={},readError=false,partial=false,capped=false;const config=TREND_METRICS.find(x=>x[0]===metric);
 if(!config)throw Error('Unknown trend metric');
 try{if(config[2]==='relation'){relations=relationEffortRead(now);capped=relations.length>=RELATION_EFFORT_LIMIT;partial=effortWriteError;}else if(config[2]==='history'){history=readJournal(HISTORY_KEY,sanitizeHistory,now,60000);capped=history.filter(x=>!isProfileOnly(x.kind)).length>=HISTORY_LIMIT;partial=historyStorageError;}else records=readRelationStudy();}catch(e){readError=true;}
 const days=learningTrendDays(now,history,relations,records,metric);return {days,readError,partial,capped,paired:readError?null:learningPairedTrend(now,relations,metric)};
}
function learningTrendMarkup(){return `<details class="lex-original-meaning mt-3" data-learning-trend><summary>学习成效趋势 · 独立证据</summary><div class="grid gap-3 min-w-0"><label class="text-sub text-sm grid gap-1">证据类型<select class="learner-select" data-learning-trend-select>${TREND_METRICS.map(([k,label])=>`<option value="${k}" ${k===trendMetric?'selected':''}>${escapeHTML(label)}</option>`).join('')}</select></label><div data-learning-trend-body class="grid gap-3 min-w-0"></div></div></details>`;}
function renderLearningTrend(panel){
 if(!panel?.isConnected||!panel.open)return;const host=panel.querySelector('[data-learning-trend-body]');if(!host)return;const select=panel.querySelector('[data-learning-trend-select]');if(select&&select.value!==trendMetric)select.value=trendMetric;const s=learningTrendSnapshot(),config=TREND_METRICS.find(x=>x[0]===trendMetric),transfer=config[2]==='transfer',interval=trendMetric.startsWith('interval-'),total=learningTrendSum(s.days),stamp=JSON.stringify([trendMetric,s]);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 const source=config[2]==='history'?'原有专项历史中的判定结果；自评、跳过和辅助结果不计入。':transfer?'按实际展示日期和结果提交日期分别计数，两者可能跨日；再次迁移仅针对符合巩固条件的子集，不能与首次比例作因果比较。':interval?'Q38 起连续关系独立提交的实际间隔区间。Q28 累计间隔证据未补造日期；查看答案不在投入日志中。':'Q37 起已保存的连续关系独立提交；查看答案、跳过和额外练习不计入。';
 const row=(d,label)=>{const n=d.matched+d.unmatched,rate=learningTrendRate(d);return `<div class="grid gap-1 min-w-0 border-b border-rule pb-2"><div class="flex flex-wrap justify-between items-center gap-1 text-sm"><strong class="text-ink">${label}</strong><span class="text-sub tabular-nums">${n?`${n} 次独立提交`:'无独立提交'}${rate?` · ${rate}`:n?' · 样本不足':''}</span></div>${rate?`<div class="bar-bg"><div class="bar-fill" style="width:${100*d.matched/n}%"></div></div>`:''}<span class="text-sub text-sm tabular-nums">匹配 ${d.matched} · 未匹配 ${d.unmatched}${config[2]!=='relation'?` · 查看 ${d.revealed}`:''}${transfer?` · 展示 ${d.opened}`:''}</span></div>`;};
 const weeks=Array.from({length:4},(_,i)=>{const ds=s.days.slice(i*7,i*7+7);return row(learningTrendSum(ds),`${ds[0].day.slice(5)} – ${ds.at(-1).day.slice(5)}`);}).join('');
 host.innerHTML=`<p class="text-sub text-sm">${source} 按本机日期统计最近 28 天；仅表示保留记录中的表现，不是词汇掌握率。</p>${s.readError?'<p role="alert" class="text-ink text-sm">本类证据读取失败，暂不展示统计。</p>':`<div class="rounded-lg bg-wash p-2 grid gap-1"><strong class="text-ink">近 28 日</strong>${row(total,'全部保留记录')}</div><div class="grid grid-cols-1 md:grid-cols-2 gap-3 min-w-0"><article class="grid gap-2 min-w-0"><strong class="text-ink">最近 7 日</strong>${s.days.slice(-7).map(d=>row(d,d.day.slice(5))).join('')}</article><article class="grid gap-2 min-w-0"><strong class="text-ink">四个 7 日区间</strong>${weeks}<p class="text-sub text-sm">比例仅在独立提交不少于 10 次时展示。样本构成、题目难度及重复练习可能不同，不能直接比较为能力增减。</p></article></div>${learningPairedMarkup(s.paired)}${s.partial||s.capped?'<p role="status" class="text-sub text-sm">日志可能不完整（写入失败或达到滚动保留上限）。</p>':''}<p class="text-sub text-sm">无记录不代表没有学习。关系日期日志仅保存在本机；专项及迁移证据可能随备份恢复而变化。</p>`}`;
}
document.addEventListener('toggle',e=>{if(e.target.matches?.('[data-learning-trend]')&&e.target.open)renderLearningTrend(e.target);},true);
document.addEventListener('change',e=>{const el=e.target;if(!el.matches?.('[data-learning-trend-select]')||!el.isConnected||!TREND_METRICS.some(x=>x[0]===el.value))return;trendMetric=el.value;const panel=el.closest('[data-learning-trend]');renderLearningTrend(panel);panel.querySelector('[data-learning-trend-select]')?.focus({preventScroll:true});});
window.addEventListener('storage',e=>{if(e.key!==null&&![HISTORY_KEY,RELATION_EFFORT_KEY,RELATION_STUDY_KEY].includes(e.key))return;if(['review','insights'].includes(section))renderLearningTrend($('relation-study-'+section)?.querySelector('[data-learning-trend]'));});

function relationPlanInput(now){
 if(!relationPlanOptIn)return null;
 const records=relationStudySnapshot();if(relationStudyError)return null;
 const due=['drill','expression'].flatMap(mode=>relationStudyQueue(mode,records,now).due).sort((a,b)=>records[a.id].next-records[b.id].next||a.id.localeCompare(b.id));
 return {due:due.map(({id,mode})=>({id,mode})),costs:relationTimingCosts(now)};
}
function relationPlanFit(due,left,costs=null){
 const ids=[];let seconds=0;
 for(const q of due){const base=Object.hasOwn(RELATION_PLAN_COST,q.mode)?RELATION_PLAN_COST[q.mode]:0,estimate=costs?.[q.mode]?.seconds,cost=base&&Number.isInteger(estimate)&&estimate>=base/2&&estimate<=base*3?estimate:base;if(ids.length>=RELATION_PLAN_CAP||!cost||seconds+cost>left)break;ids.push(q.id);seconds+=cost;}
 return ids.length?{key:'relation-due',label:'关系到期复习',mode:'relation',n:ids.length,seconds,ids}:null;
}
function renderRelationPlanToggle(){
 const note=$('review-plan-options');if(!note)return;let host=$('relation-plan-options');
 if(!host){note.insertAdjacentHTML('beforeend','<div id="relation-plan-options" class="rounded-lg border border-rule bg-panel p-3 mt-3 grid gap-2"><strong class="text-ink">关系复习 · 可选</strong><div class="flex flex-wrap items-center gap-2"><button type="button" class="lex-return-action" data-relation-plan-toggle aria-pressed="false"></button><span class="text-sub text-sm" data-relation-plan-status></span></div><p class="text-sub text-sm">启用后，常规到期及已核对的延迟复测优先；剩余时间用于到期关系题，每轮最多 20 题。不自动加入新关系题。预算遵循上方累计设置，不是每日硬限额。</p><div class="flex flex-wrap items-center gap-2"><span class="text-sub text-sm" data-relation-timing-status></span><button type="button" class="lex-return-action" data-relation-timing-reset>重置关系计时</button></div><p class="text-sub text-sm">只采集连续训练中已保存的独立作答耗时；每类近 30 日最多 30 条，至少 5 条后适配。切换窗口、跳过、查看答案与未保存作答不计时。保存在本机，并随 Q42 起的学习备份导出。</p></div>');host=$('relation-plan-options');}
 const button=host.querySelector('[data-relation-plan-toggle]');button.setAttribute('aria-pressed',String(relationPlanOptIn));button.textContent=relationPlanOptIn?'关系到期：已纳入':'纳入到期关系题';
 const costs=relationTimingCosts();host.querySelector('[data-relation-timing-status]').textContent=['drill','expression'].map(mode=>`${mode==='drill'?'辨析':'表达'} ${costs[mode].seconds} 秒/题 · ${costs[mode].n}/30 样本（${costs[mode].adaptive?'已适配':'默认'}）`).join('；');host.querySelector('[data-relation-timing-reset]').disabled=!!relationBatch||!Object.values(costs).some(c=>c.n);
 const input=relationPlanInput(Date.now());host.querySelector('[data-relation-plan-status]').textContent=!relationPlanOptIn?'当前未启用（本次会话设置）':!input?'关系记录读取失败，常规建议不受影响。':`${input.due.length} 道关系题到期`;
}
function launchRelationPlan(displayed){
 if(section!=='review'||relationBatch||relationTransferSession||planTransferBusy||readTargetedPause()||!relationPlanOptIn){toast('请先结束当前轮次或继续暂存任务，再确认关系复习建议。');return false;}
 const now=Date.now(),input=relationPlanInput(now),row=dailyPlan(reviewQueueMetrics(now),reviewEvidence(),planBudget,now,planTransfer,planReading,input).rows.find(r=>r.mode==='relation');
 if(!row||JSON.stringify(row)!==JSON.stringify(displayed)){renderReviewOverview();toast('关系复习建议已变化，请重新确认。');return false;}
 relationBatch={where:'review',ids:row.ids.slice(),index:0,value:'',result:null,results:[],finished:false};relationStudyPanel('review');renderDailyPlan(reviewQueueMetrics());$('relation-study-review')?.scrollIntoView({block:'center',behavior:'instant'});relationBatchFocus();return true;
}

function dailyPlan(m,e,budget,now=Date.now(),transfer=null,reading=null,relation=relationPlanInput(now)){
 const costs=historyCosts(now),effort=effortBudget(budget,now),total=effort?effort.available:budget*60;let left=total,remaining=Object.values(m).reduce((a,b)=>a+b.due,0);
 const rows=[],byKey=new Map(),groupOf=Object.fromEntries(REVIEW_GROUPS.flatMap(([g,rs])=>rs.map(([k])=>[k,g]))),groupUsed={},kindUsed={},recent={},recentGroup={};
 // Use recorded effort, with default estimates for un-timed independent attempts. No fabricated history.
 const recentStart=new Date(now);recentStart.setHours(0,0,0,0);recentStart.setDate(recentStart.getDate()-6);
 for(const x of studyHistory){if(isProfileOnly(x.kind)||x.at<+recentStart||x.at>now||['revealed','skipped'].includes(x.result))continue;const t=x.seconds??costs[x.kind].seconds;recent[x.kind]=(recent[x.kind]||0)+t;const g=groupOf[x.kind];recentGroup[g]=(recentGroup[g]||0)+t}
 const sum=Object.values(recent).reduce((a,b)=>a+b,0),weight=sum?total*.25/sum:0;
 function allocation(k){return byKey.get(k)?.n||0}
 while(left>0){
  const candidates=PLAN_META.map(([k,label,cap],i)=>({k,label,cap,i,n:allocation(k),cost:costs[k].seconds,g:groupOf[k]})).filter(x=>x.n<Math.min(x.cap,m[x.k].due)&&x.cost<=left).map(x=>({...x,score:m[x.k].priorities[x.n]??m[x.k].priority}));
  if(!candidates.length)break;
  const max=Math.max(...candidates.map(x=>x.score));
  // First item is the most urgent. Later, a three-day score band bounds balancing.
  // Prefer an existing round within a group to reduce navigation overhead.
  const band=candidates.filter(x=>x.score>=max-(rows.length?3:0));
  band.sort((a,b)=>((groupUsed[a.g]||0)+(recentGroup[a.g]||0)*weight)-((groupUsed[b.g]||0)+(recentGroup[b.g]||0)*weight)||(Number(byKey.has(b.k))-Number(byKey.has(a.k)))||((kindUsed[a.k]||0)+(recent[a.k]||0)*weight-Math.min(30,30*m[a.k].weakDue/Math.max(1,m[a.k].due)))-((kindUsed[b.k]||0)+(recent[b.k]||0)*weight-Math.min(30,30*m[b.k].weakDue/Math.max(1,m[b.k].due)))||b.score-a.score||a.i-b.i);
  const x=band[0];let r=byKey.get(x.k);if(!r){r={key:x.k,label:x.label,mode:'due',n:0,seconds:0};rows.push(r);byKey.set(x.k,r)}r.n++;r.seconds+=x.cost;left-=x.cost;remaining--;groupUsed[x.g]=(groupUsed[x.g]||0)+x.cost;kindUsed[x.k]=(kindUsed[x.k]||0)+x.cost;
 }
 // Verified delayed context transfer is optional and budgeted after ordinary due allocations.
 // Do not count it as a conventional scheduled item; cap the initial blind round.
 const transferCost=transferTimingCost(now),transferDue=transfer?.eligible||0,transferN=Math.min(transferDue,transfer?.queue.length||0,PLAN_TRANSFER_CAP,Math.floor(left/transferCost.seconds));
 if(transferN){const seconds=transferN*transferCost.seconds;rows.push({key:'delayed-context-transfer',label:'延迟语境复测',mode:'transfer',n:transferN,seconds});left-=seconds;}
 const transferRemaining=transferDue-transferN;
 const relationDue=relation?.due||[],relationCount=relationDue.length;
 const relationRow=!remaining&&!transferRemaining?relationPlanFit(relationDue,left,relation?.costs):null;
 if(relationRow){rows.push(relationRow);left-=relationRow.seconds;}
 const relationRemaining=relationCount-(relationRow?.n||0);
 // Reading-only estimate: choose the first of the explicitly checked ranked candidates that fits.
 if(!remaining&&!transferRemaining&&!relationRemaining&&reading){const candidate=reading.rows.find(x=>x.seconds<=left);if(candidate){rows.push({key:'personal-reading',label:'个性化选读',mode:'reading',n:1,seconds:candidate.seconds,i:candidate.i});left-=candidate.seconds;}}
 // New material is only proposed once every due task is covered. Rotate by recent activity and exposure.
 if(!remaining&&!transferRemaining&&!relationRemaining){const fresh=PLAN_META.filter(([k])=>m[k].fresh&&costs[k].seconds<=left).sort((a,b)=>(recent[a[0]]||0)-(recent[b[0]]||0)||m[a[0]].seen/(m[a[0]].seen+m[a[0]].fresh)-m[b[0]].seen/(m[b[0]].seen+m[b[0]].fresh)||PLAN_META.indexOf(a)-PLAN_META.indexOf(b))[0];if(fresh){const [k,label,cap]=fresh,n=Math.min(k.startsWith('word-')||k.startsWith('sense-')?5:cap,m[k].fresh,Math.floor(left/costs[k].seconds)),seconds=n*costs[k].seconds;rows.push({key:k,label,mode:'new',n,seconds});left-=seconds}}
 return {rows,remaining,transferRemaining,relationRemaining,transferCost,seconds:total-left,...(effort?{effort}:{})};
}
// A shortcut into the existing plan, not an additional queue or evidence store.
function reviewQuickChoice(p,paused,next){
 if(paused)return {kind:'resume',pos:paused.pos,n:paused.queue.length,stamp:paused.stamp,at:paused.at};
 if(p.effort&&!p.effort.available)return {kind:'budget',remaining:p.remaining,transferRemaining:p.transferRemaining,relationRemaining:p.relationRemaining};
 const first=p.rows[0];
 if(first&&['due','transfer','relation','reading'].includes(first.mode))return {kind:'plan',row:first};
 if(p.remaining||p.transferRemaining||p.relationRemaining)return {kind:'budget',remaining:p.remaining,transferRemaining:p.transferRemaining,relationRemaining:p.relationRemaining};
 if(next>=0)return {kind:'course',i:next};
 return first?{kind:'plan',row:first}:{kind:'none'};
}
function reviewQuickAux(now=Date.now()){
 const candidates=[];
 for(const word of senseContrastWords){
  if(!sensesByWord.has(word)||!senseContrastItems(word).length)continue;
  let rec=0,exp=0;const recIds=[],expIds=[],transferAvailable=senseTransferItems(word).length>0;
  for(const u of sensesByWord.get(word))for(const [mode,records] of [['recognition',senseProgress],['expression',expressionProgress]]){
   if(mode==='expression'&&!transferAvailable)continue;
   const p=records[u.id];if(p&&senseDue(u,now,records)&&reviewWeak('sense-'+mode,p)===true){if(mode==='recognition'){rec++;recIds.push(u.id);}else{exp++;expIds.push(u.id);}}
  }
  candidates.push({word,rec,exp,mode:rec?'recognition':'transfer',ids:rec?recIds:expIds});
 }
 candidates.sort((a,b)=>(b.rec+b.exp)-(a.rec+a.exp)||b.rec-a.rec||a.word.localeCompare(b.word));
 const best=candidates[0];if(best&&(best.rec||best.exp))return best;
 return candidates.find(x=>x.word==='current')||best||null;
}
let reviewQuickDisplayed=null,reviewQuickAuxDisplayed=null;
function renderReviewQuick(p){
 const choice=reviewQuickChoice(p,readTargetedPause(),readingLessons.findIndex(l=>!readingEverFinished(l))),aux=reviewQuickAux();
 reviewQuickDisplayed=JSON.stringify(choice);reviewQuickAuxDisplayed=JSON.stringify(aux);
 const label=$('review-quick-label'),note=$('review-quick-note'),start=$('review-quick-start');
 $('review-quick-budget').textContent=planBudget+' 分钟预算';start.disabled=choice.kind==='none'||planTransferBusy||!!(relationBatch&&choice.kind==='plan'&&choice.row.mode==='relation');
 if(choice.kind==='resume'){label.textContent='继续暂存的针对性训练';note.textContent=`第 ${choice.pos+1} / ${choice.n} 题 · 恢复原轮次，不额外生成成绩。`;start.textContent='继续训练';}
 else if(choice.kind==='plan'){const r=choice.row;label.textContent=r.label;note.textContent=`${r.mode==='due'?'到期优先':r.mode==='new'?'新内容':r.mode==='relation'?'到期关系题':'已核对的可选任务'} · ${r.n} 项 · 约 ${Math.ceil(r.seconds/60)} 分钟（估算）`;start.textContent='开始本轮';}
 else if(choice.kind==='budget'){label.textContent='仍有待安排任务';note.textContent='当前预算没有可启动的计划项，可调整预算或查看全部到期任务。';start.textContent='查看计划';}
 else if(choice.kind==='course'){label.textContent=`Lesson ${choice.i+1} · ${readingLessons[choice.i].title}`;note.textContent='常规到期任务已清空；继续下一篇未完成课程。此快捷阅读不属于本轮建议；开启正文计时后会计入今日投入。';start.textContent='开始阅读';}
 else{label.textContent='暂无下一步任务';note.textContent='可以浏览已有内容或自由练习。';start.textContent='暂无任务';}
 const l=readingLessons[readingIndex];$('review-quick-reading').textContent=l?`Lesson ${readingIndex+1} · ${l.title}`:'尚未选择课程';$('review-quick-read').disabled=!l;
 $('review-quick-aux-note').textContent=aux?`${aux.word} · ${aux.rec||aux.exp?`有 ${aux.rec+aux.exp} 项正式义项记录到期且存在待巩固证据，本轮针对 ${aux.ids.length} 个义项进行${aux.mode==='recognition'?'辨义':'表达'}。`:'自由练习示例，尚无匹配的到期困难记录。'} 不计入正式成绩。`:'暂无可用辅助训练。';
 $('review-quick-aux').disabled=!aux;$('review-quick-aux').textContent=aux&&(aux.rec||aux.exp)&&aux.mode==='transfer'?'开始表达回忆':'开始语境辨义';
}
function reviewQuickPlanFocus(){const h=$('review-plan-title');h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:'instant'});}
function reviewQuickCurrent(){const now=Date.now(),paused=readTargetedPause(),p=dailyPlan(reviewQueueMetrics(now),reviewEvidence(),planBudget,now,planTransfer,planTransferBusy||paused?null:planReading);return reviewQuickChoice(p,paused,readingLessons.findIndex(l=>!readingEverFinished(l)));}
function reviewQuickLaunch(){
 if(section!=='review'||planTransferBusy)return;
 const choice=reviewQuickCurrent();if(JSON.stringify(choice)!==reviewQuickDisplayed){renderReviewOverview();$('review-quick-status').textContent='任务已变化，请确认更新后的建议。';return;}
 $('review-quick-status').textContent='';
 if(choice.kind==='resume')resumeTargetedRound();else if(choice.kind==='budget')reviewQuickPlanFocus();else if(choice.kind==='course'){navigate('reading');selectReading(choice.i);}else if(choice.kind==='plan'){const r=choice.row;if(r.mode==='relation')launchRelationPlan(r);else if(r.mode==='transfer')runPlanTransfer(true,r.n,r.seconds);else if(r.mode==='reading')runPlanReading(true,r.i,r.seconds);else startReviewQueue(r.key,r.mode,r.n);}
}
function installReviewQuick(){
 $('review-quick-start').addEventListener('click',reviewQuickLaunch);$('review-quick-plan').addEventListener('click',reviewQuickPlanFocus);$('review-quick-read').addEventListener('click',()=>navigate('reading'));$('review-quick-senses').addEventListener('click',()=>navigate('senses'));
 $('review-quick-aux').addEventListener('click',()=>{if(section!=='review')return;const a=reviewQuickAux();if(JSON.stringify(a)!==reviewQuickAuxDisplayed){renderReviewOverview();$('review-quick-status').textContent='辅助练习建议已变化，请重新确认。';return;}if(!a)return;senseWord=a.word;senseFilterDue=false;senseFilterLong=false;$('sense-search').value='';navigate('senses');if(a.rec||a.exp){(a.mode==='transfer'?senseTransferRender:senseContrastRender)(0,a.ids);}else senseContrastRender();});
}
function renderDailyPlan(m){renderRelationPlanToggle();renderEffortPanel();const e=reviewEvidence(),p=dailyPlan(m,e,planBudget,Date.now(),planTransfer,planTransferBusy||readTargetedPause()?null:planReading),host=$('review-plan-rows'),stamp=JSON.stringify([p,planTransferBusy,!!readTargetedPause(),!!relationBatch]);document.querySelectorAll('[data-plan-budget]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.planBudget)===planBudget)));$('review-plan-note').textContent=`预计 ${Math.ceil(p.seconds/60)} / ${planBudget} 分钟 · ${p.remaining} 项常规到期未列入本次建议${planTransfer?` · ${p.transferRemaining} 项可复测未列入`:""}${relationPlanOptIn?` · ${p.relationRemaining} 项关系到期未列入`:""}${!p.rows.length?' · 可在下方手动选择任务':''}。建议会随记录更新，不是硬性时间限制。${p.effort?` 累计预算：本轮可用 ${effortDuration(p.effort.available)}${p.effort.readError?'（日志异常，已回退）':''}。`:''}`;
 const readingRow=p.rows.find(x=>x.mode==='reading'),readingLabels={gentle:'轻松',balanced:'适中',challenge:'挑战',auto:'反馈模式'},lengthLabels={all:'不限篇幅',short:'短篇',medium:'中篇',long:'长篇'};
 $('plan-reading-scan').disabled=planTransferBusy;$('plan-reading-clear').classList.toggle('hidden',!planReading);
 $('plan-reading-status').textContent=planReadingMessage||(planReading?`${readingLabels[planReading.mode]}${planReading.mode==='auto'?'（'+readingLabels[planReading.feedback.load]+'）':''} · ${lengthLabels[planReading.length]} · ${!planReading.rows.length?'无符合条件的课程':readingRow?'已安排一篇正文阅读':'当前预算、到期任务或暂存轮次不允许安排选读'}。按 120 词/分钟加 30 秒估计，至少 60 秒。`:'未核对；暂按原有计划安排。');
 renderReviewQuick(p);
 $('plan-transfer-timing').textContent=`本机近 30 日有效旧词语境样本 ${p.transferCost.n} / ${TRANSFER_TIMING_LIMIT} · ${p.transferCost.adaptive?'已适配':'至少 5 个样本后适配'} · 每题约 ${p.transferCost.seconds} 秒。`;
 $('plan-transfer-reset-timing').disabled=planTransferBusy;
 $('plan-transfer-scan').disabled=planTransferBusy;$('plan-transfer-status').textContent=(planTransferMessage||(planTransfer?`已核对：${planTransfer.eligible} 个词可复测，每题约 ${p.transferCost.seconds} 秒（${p.transferCost.adaptive?'个人历史':'默认'}）。`:'未核对；暂按常规计划安排。'))+(readTargetedPause()?' 有暂存轮次，请先继续或放弃。':'');
 if(host.dataset.snapshot!==stamp){const focused=host.contains(document.activeElement)?document.activeElement.dataset.reviewQueue:null;host.innerHTML=p.rows.map(x=>`<div class="rounded-lg border border-rule bg-wash p-3 flex flex-wrap items-center justify-between gap-2"><div class="grid gap-1 min-w-0"><strong class="text-ink">${x.label}</strong>${x.mode==='reading'?`<span class="text-ink text-sm">${escapeHTML(readingLessons[x.i].title)} · ${readingPassageLengths.get(readingLessons[x.i].id)} 词</span>`:''}<span class="text-sub text-sm">${x.mode==='reading'?'仅正文阅读':x.mode==='transfer'?'仅语境 · 未见题干':x.mode==='relation'?'关系到期 · 估算':x.mode==='due'?'到期':'未学'} ${x.n} 项 · 约 ${x.seconds<60?x.seconds+' 秒':(x.seconds/60).toFixed(1).replace(/\.0$/,'')+' 分钟'}</span></div><button type="button" class="lex-return-action" data-review-queue="${x.key}" data-review-mode="${x.mode}" data-plan-count="${x.n}" data-plan-seconds="${x.seconds}" ${x.mode==='reading'?`data-plan-reading-index="${x.i}"`:''} ${x.mode==='relation'?`data-plan-relation="${escapeHTML(JSON.stringify(x))}"`:''} ${(x.mode==='transfer'||x.mode==='relation')&&(planTransferBusy||readTargetedPause()||x.mode==='relation'&&relationBatch)?'disabled':''}>${x.mode==='reading'?'打开文章':'开始 '+x.n+' 项'}</button></div>`).join('');host.dataset.snapshot=stamp;if(focused)host.querySelector(`[data-review-queue="${focused}"]`)?.focus({preventScroll:true})}
 const total=Object.values(e).reduce((a,b)=>a+b.recent,0),weak=Object.values(e).reduce((a,b)=>a+b.weak,0);const summary=$('review-evidence-summary'),summaryStamp=total+':'+weak;if(summary.dataset.snapshot!==summaryStamp){summary.innerHTML=`<div class="rounded-lg bg-wash p-3"><span class="text-sub text-sm">近 7 日有最新作答</span><div class="text-ink text-xl font-semibold tabular-nums">${fmt(total)}</div></div><div class="rounded-lg bg-wash p-3"><span class="text-sub text-sm">最近结果需巩固</span><div class="text-ink text-xl font-semibold tabular-nums">${fmt(weak)}</div></div>`;summary.dataset.snapshot=summaryStamp}
 const evidenceHost=$('review-evidence-rows'),es=JSON.stringify(e);if(evidenceHost.dataset.snapshot!==es){evidenceHost.innerHTML=PLAN_META.map(([k,label])=>{const r=e[k];const kind=k.startsWith('word-')||['context-recall','edit','phrase','rewrite','paragraph'].includes(k)?'自评需巩固':k==='context-choice'||k==='sense-recognition'?'答错或看答案':'未匹配或看答案';return `<div class="rounded-lg border border-rule bg-wash p-3"><strong class="text-ink">${label}</strong><p class="text-sub text-sm">${kind} ${fmt(r.weak)} / ${fmt(r.known)} 项有结果 · 近 7 日 ${fmt(r.recent)} 项 · 累计 ${fmt(r.attempts)} 次记录</p></div>`}).join('');evidenceHost.dataset.snapshot=es}
}
// Derived, word-specific recommendations. No new persisted scores or scheduling rules.
const BOOST_LABELS={'word-recognition':'单词识别','word-production':'单词主动回忆','context':'语境填空','semantic':'语义辨析','phrase':'主动短语','sense-recognition':'义项识别','sense-expression':'义项表达','delayed':'延迟表达'};
function targetedBoosts(now=Date.now()){
 const result=[];
 if(!readingSkillIndex)readingSkillSnapshot(readingCurriculumTargets.values().next().value);
 const scope=new Set([...readingCurriculumTargets,...sensesByWord.keys()]);
 for(const word of scope){
  const w=lookup.get(word);if(!w)continue;
  const rec=directionRecord(word,'recognition'),prod=directionRecord(word,'production'),units=sensesByWord.get(word)||[];
  const context=readingContextSnapshot(word,now),index=readingSkillIndex.get(word)||{semantic:[],phrase:[],delayed:[]};
  const candidates=[];
  function add(kind,tier,reason,action={},urgency=0){candidates.push({word,kind,tier,reason,urgency,...action})}
  for(const [mode,p] of [['recognition',rec],['production',prod]]){
   if(mode==='production'&&!/[\u3400-\u9fff]/.test(productionPrompt(w)))continue;
   if(p.seen&&directionDue(word,mode,now)&&reviewWeak('word-'+mode,p)===true)add('word-'+mode,0,'已到期；最近自评需巩固',{},duePriority('word-'+mode,p,now).score);
  }
  if(context.state==='weak'&&context.contextAction)add('context',0,'最近语境填空未独立答对',context.contextAction);
  for(const {l,q} of index.semantic){if([3,4].includes(semanticEvidence(l,q)))add('semantic',0,'已有语义辨析困难记录',{index:readingLessons.indexOf(l),id:q.id});}
  for(const {l,q} of index.phrase){const p=readingRecord(l),st=productionStatus(l,q);if([3,4,5].includes(st))add('phrase',0,'最近短语未独立匹配',{index:readingLessons.indexOf(l),id:q.id});}
  for(const x of index.delayed){if(!delayedDue(x,now))continue;const p=delayedPriorityRecord(x);if(reviewWeak('delayed-expression',p)===true)add('delayed',0,'延迟表达已到期；最近未匹配或看答案',{id:x.q.id},duePriority('delayed-expression',p,now).score);}
  for(const u of units){for(const [mode,records] of [['recognition',senseProgress],['expression',expressionProgress]]){const p=records[u.id];if(p&&senseDue(u,now,records)&&reviewWeak('sense-'+mode,p)===true)add('sense-'+mode,0,'该义项已到期；最近作答或其他已练语境仍待巩固',{id:u.id},duePriority('sense-'+mode,p,now).score);}
   if(senseProgress[u.id]?.lastResult==='correct'&&!expressionProgress[u.id])add('sense-expression',1,'该义项已识别答对，尚无表达记录',{id:u.id});}
  if(!prod.seen&&(/[\u3400-\u9fff]/.test(productionPrompt(w)))&&(context.passed>0||(rec.seen&&rec.reviews>0&&Number(rec.stage)>=2)))add('word-production',1,'已有识别或语境答对记录，尚无单词主动回忆记录');
  if(context.state==='single'&&context.contextAction)add('context',2,'仅一个不同语境答对，可尝试另一语境',context.contextAction);
  if(context.cueRetest)add('context',1,'最近答对使用了'+(context.evidence.latestCue===3?'中文':'英文')+'线索；至少三天后尝试新语境',context.cueRetest,2);
  if(context.transfer)add('context',2,'至少七天未有新的语境成功记录；尝试尚未作答的新语境',{...context.transfer,spaced:true},1);
  if(context.passed>0){const sem=index.semantic.find(({l,q})=>!semanticEvidence(l,q));if(sem)add('semantic',2,'已有语境答对记录，另有未练语义辨析',{index:readingLessons.indexOf(sem.l),id:sem.q.id});const phrase=index.phrase.find(({l,q})=>{const p=readingRecord(l);return !productionStatus(l,q)&&!p['pb:'+q.id]&&!p['ph:'+q.id]});if(phrase)add('phrase',2,'已有语境答对记录，另有未练主动短语',{index:readingLessons.indexOf(phrase.l),id:phrase.q.id});}
  candidates.sort((a,b)=>a.tier-b.tier||b.urgency-a.urgency);
  if(candidates.length)result.push(candidates[0]);
 }
 return result.sort((a,b)=>a.tier-b.tier||b.urgency-a.urgency||a.word.localeCompare(b.word));
}
let boostFilter='all',boostPage=0;
function filteredBoosts(all){return all.filter(x=>boostFilter==='all'||(boostFilter==='weak'?x.tier===0:boostFilter==='spaced'?x.spaced:x.tier!==0));}
function targetedReadingQueue(all=targetedBoosts(),limit=6){
 const queue=[];
 for(const x of filteredBoosts(all)){
  const l=readingLessons[x.index];if(!l)continue;
  if(x.kind==='context'&&x.recap&&[0,4].includes(x.result)&&[0,4].includes(Number(readingRecord(l)['re:'+x.word])||0)&&!readingRecord(l)['rh:'+x.word]&&readingRecapQuestion(l,x.word))queue.push({kind:'recap',word:x.word,lesson:x.index});
  else if(x.kind==='context'&&!x.recap&&Number.isInteger(x.i)&&l.exercises[x.i]?.word===x.word&&[0,4].includes(x.result)&&![1,2].includes(readingRecord(l)['q'+x.i]))queue.push({kind:'cloze',word:x.word,lesson:x.index,index:x.i});
  else if(x.kind==='semantic'){const index=semanticQuestions(l).findIndex(q=>q.id===x.id);const q=semanticQuestions(l)[index];if(q&&[0,4].includes(semanticState(l,q))&&[0,4].includes(semanticEvidence(l,q)))queue.push({kind:'semantic',word:x.word,lesson:x.index,index});}
  else if(x.kind==='phrase'){const index=productionQuestions(l).findIndex(q=>q.id===x.id);const q=productionQuestions(l)[index];if(q&&[0,4].includes(productionStatus(l,q))&&!readingRecord(l)['ph:'+q.id]&&!readingRecord(l)['pb:'+q.id])queue.push({kind:'production',word:x.word,lesson:x.index,index});}
  if(queue.length>=limit)break;
 }
 return queue;
}
const TARGETED_PAUSE_KEY='lexicon-targeted-pause-v190';
function targetedOrigin(){return {index:readingIndex,translation:readingTranslation,word:readingWord,semantic:semanticIndex,semanticChoice:$('reading-semantic-form')?.querySelector('input:checked:not(:disabled)')?.value??null,drafts:readingFocusDrafts()};}
function targetedPauseStamp(queue){return JSON.stringify(queue.map(q=>[readingLessons[q.lesson].id,readingRecord(readingLessons[q.lesson])]));}
function validTargetedItem(q){if(!q||!Number.isInteger(q.lesson)||!readingLessons[q.lesson]||typeof q.word!=='string')return false;const l=readingLessons[q.lesson];if(q.kind==='recap')return l.recap.includes(q.word)&&!!readingRecapQuestion(l,q.word);if(!Number.isInteger(q.index)||q.index<0)return false;return (q.kind==='cloze'?l.exercises[q.index]:q.kind==='semantic'?semanticQuestions(l)[q.index]:q.kind==='production'?productionQuestions(l)[q.index]:null)?.word===q.word;}
function readTargetedPause(){try{const raw=localStorage.getItem(TARGETED_PAUSE_KEY);if(!raw)return null;const p=JSON.parse(raw);if(!p||p.version!==190||!Number.isFinite(p.at)||p.at>Date.now()||Date.now()-p.at>86400000||!Array.isArray(p.queue)||p.queue.length<1||p.queue.length>6||!p.queue.every(validTargetedItem)||new Set(p.queue.map(q=>q.word)).size!==p.queue.length||!Number.isInteger(p.pos)||p.pos<0||p.pos>=p.queue.length||!Array.isArray(p.outcomes)||p.outcomes.length>p.queue.length||!p.outcomes.every(v=>v===null||['correct','assisted','wrong','revealed','skipped'].includes(v))||!Array.isArray(p.cueResults)||p.cueResults.length>p.queue.length||!p.cueResults.every(v=>v===null||[1,2,3].includes(v))||!['context','en','zh'].includes(p.cueMode)||![0,1,2,3].includes(p.exposure)||p.stamp!==targetedPauseStamp(p.queue))return null;return p;}catch(e){return null;}}
function discardTargetedPause(){try{localStorage.removeItem(TARGETED_PAUSE_KEY)}catch(e){}renderTargetedBoosts();}
// Save after UI state changes; checkpoint is a local draft, never an additional grade.
function checkpointTargetedRound(manual=false){const ok=writeTargetedCheckpoint(manual),status=$('reading-focus-save-status');if(status&&readingFocus?.targeted){const msg=ok?'本轮已保存到本机 · 24 小时内可继续':'当前未能保存轮次 · 请勿依赖刷新恢复';if(status.textContent!==msg)status.textContent=msg;}return ok;}
function writeTargetedCheckpoint(manual=false){const f=readingFocus;if(!f?.targeted||f.pos>=f.queue.length)return false;const q=f.queue[f.pos],form=readingFocusForm(q),draft=form?.querySelector('input[type=text]:not(:disabled)')?.value||'',choice=form?.querySelector('input[type=radio]:checked:not(:disabled)')?.value??null;const p={version:190,at:Date.now(),queue:f.queue,pos:f.pos,outcomes:f.outcomes,cueResults:f.cueResults,cueMode:f.cueMode,exposure:f.exposure||0,stamp:targetedPauseStamp(f.queue),draft:draft.slice(0,2000),choice,automatic:!manual};try{const stored=JSON.parse(localStorage.getItem(READING_KEY)||'{}');const current=JSON.stringify(f.queue.map(q=>[readingLessons[q.lesson].id,stored[readingLessons[q.lesson].id]||{}]));if(current!==p.stamp)return false;localStorage.setItem(TARGETED_PAUSE_KEY,JSON.stringify(p));return !!readTargetedPause();}catch(e){return false;}}
function pauseTargetedRound(){if(!readingFocus?.targeted)return;if(!checkpointTargetedRound(true)){toast('无法保存暂存轮次，当前练习仍保持打开。');return;}exitReadingFocus(false);navigate('review');$('review-boost-resume').focus({preventScroll:true});$('review-boost-resume').scrollIntoView({block:'center',behavior:'instant'});}
function resumeTargetedRound(){const p=readTargetedPause();if(!p){renderTargetedBoosts();return;}navigate('reading');const origin=targetedOrigin();loadReadingMixedItem({queue:p.queue,pos:p.pos,origin,outcomes:p.outcomes,cueResults:p.cueResults,targeted:true,cueMode:p.cueMode,exposure:p.exposure,resuming:true});const form=readingFocusForm(p.queue[p.pos]),input=form?.querySelector('input[type=text]:not(:disabled)');if(input&&typeof p.draft==='string')input.value=p.draft.slice(0,2000);for(const radio of form?.querySelectorAll('input[type=radio]:not(:disabled)')||[])if(radio.value===p.choice)radio.checked=true;checkpointTargetedRound();}
function renderTargetedRound(all){
 const paused=readTargetedPause();if(!paused){try{if(localStorage.getItem(TARGETED_PAUSE_KEY)!==null)localStorage.removeItem(TARGETED_PAUSE_KEY)}catch(e){}}$('review-boost-pause-row').hidden=!paused;$('review-boost-pause-note').textContent=paused?`${paused.automatic?'已自动保存':'已暂存'}第 ${paused.pos+1} / ${paused.queue.length} 题；24 小时内可继续。`:' ';
 const queue=targetedReadingQueue(all),counts={recap:0,cloze:0,semantic:0,production:0};for(const q of queue)counts[q.kind]++;
 $('review-boost-round-start').disabled=!queue.length||!!paused;
 $('review-boost-round-preview').textContent=queue.length?`下一轮 ${queue.length} 题 · 旧词语境 ${counts.recap} · 首学语境 ${counts.cloze} · 辨析 ${counts.semantic} · 短语 ${counts.production}。按当前筛选和优先级选取。`:'当前筛选暂无适合连续练习的未完成题。其他建议可逐项打开。';
}
function startTargetedRound(queue=targetedReadingQueue()){
 if(readTargetedPause()){toast('请先继续或放弃暂存的轮次');return;}if(!queue.length){renderTargetedBoosts();return;}
 $('review-boost-round-result').replaceChildren();$('review-boost-round-result').hidden=true;navigate('reading');
 const origin={index:readingIndex,translation:readingTranslation,word:readingWord,semantic:semanticIndex,semanticChoice:$('reading-semantic-form')?.querySelector('input:checked:not(:disabled)')?.value??null,drafts:readingFocusDrafts()};
 loadReadingMixedItem({queue,pos:0,origin,outcomes:[],targeted:true,cueMode:'context',cueResults:[]});
}
const BOOST_PAGE_SIZE=8;
// Observational evidence only: compare distinct prompts with their retained latest results.
// A failure/reveal or conflicting simultaneous results breaks the successful baseline.
function contextIntervalEvidence(observed,now=Date.now()){
 const groups=new Map(),rows=[];for(const x of observed){if(!Number.isFinite(x.at)||x.at<=0||x.at>now)continue;const group=groups.get(x.at)||[];group.push(x);groups.set(x.at,group);}
 let prior=null;for(const [at,group] of [...groups].sort((a,b)=>a[0]-b[0])){
  if(prior!==null){const days=Math.floor((at-prior)/86400000);if(days>=1)for(const x of group)rows.push({days,good:x.good,cue:x.cue,result:x.result});}
  prior=group.every(x=>x.good)?at:null;
 }return rows;
}
function learningIntervalSummary(now=Date.now()){
 const rows=[{label:'1–6 天',min:1,max:6},{label:'7–13 天',min:7,max:13},{label:'14–29 天',min:14,max:29},{label:'30 天及以上',min:30,max:Infinity}].map(x=>({...x,attempts:0,correct:0,context:0,en:0,zh:0,unknown:0,revealed:0,wrong:0,words:new Set()}));
 let datedWords=0;for(const word of readingCurriculumTargets){const observed=readingContextSnapshot(word,now).observed;if(observed.some(x=>x.at>0&&x.at<=now&&Number.isFinite(x.at)))datedWords++;for(const x of contextIntervalEvidence(observed,now)){const row=rows.find(r=>x.days>=r.min&&x.days<=r.max);if(!row)continue;row.attempts++;row.words.add(word);if(x.good){row.correct++;row[(['unknown','context','en','zh'][x.cue]||'unknown')]++;}else if(x.result===3)row.revealed++;else row.wrong++;}}
 return {datedWords,rows:rows.map(({words,...r})=>({...r,words:words.size}))};
}
function renderLearningIntervals(){
 const details=$('review-interval-details');if(!details.open)return;const data=learningIntervalSummary(),host=$('review-interval-rows'),stamp=JSON.stringify(data);if(host.dataset.snapshot===stamp)return;host.dataset.snapshot=stamp;
 const total=data.rows.reduce((n,r)=>n+r.attempts,0);$('review-interval-summary').textContent=total?`${total} 个可比较的语境记录 · ${data.datedWords} 个词具有有效日期（并非全部可比较）。`:'暂无跨日可比较记录；完成不同语境的练习后再查看。';
 host.innerHTML=data.rows.map(r=>`<div class="rounded-lg border border-rule bg-wash p-3 min-w-0 grid gap-2"><div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-ink">${r.label}</strong><span class="text-sub text-sm">${r.attempts} 个语境 · ${r.words} 个词</span></div>${r.attempts?`<div class="bar-bg"><div class="bar-fill" style="width:${100*r.correct/r.attempts}%"></div></div><p class="text-ink text-sm">答对 ${r.correct} · 未答对 ${r.wrong} · 看答案 ${r.revealed}</p><p class="text-sub text-sm">答对时线索：仅语境 ${r.context} · 英文 ${r.en} · 中文 ${r.zh} · 未分类 ${r.unknown}</p>`:'<p class="text-sub text-sm">暂无符合条件的记录。</p>'}</div>`).join('');
}
function boostEvidence(word,now=Date.now()){
 const c=readingContextSnapshot(word,now),k=readingSkillSnapshot(word),e=c.evidence,parts=[];
 for(const [mode,label] of [['recognition','单词识别'],['production','主动回忆']]){const p=directionRecord(word,mode);parts.push([label,!p.seen?'无记录':`${Number(p.reviews)||0} 次评分 · ${directionDue(word,mode,now)?'到期':'未到期'}`]);}
 if(c.total){parts.push(['不同语境',`${c.passed} / ${c.total} 最近答对 · ${c.attempted} 已尝试`]);parts.push(['语境结果',`首次 ${e.firstTry} · 重试 ${e.retry} · 旧记录 ${e.legacy} · 看答案 ${e.revealed} · 未答对 ${e.wrong}`]);parts.push(['成功时最强线索',`仅语境 ${e.cueCounts[0]} · 英文 ${e.cueCounts[1]} · 中文 ${e.cueCounts[2]} · 未分类 ${e.cueCounts[3]}`]);parts.push(['已观察成功间隔',e.spanDays===null?'不足两个有效日期':`${e.spanDays} 天（${e.dated} 个有日期的不同语境）`]);parts.push(['最近有日期的语境成功',e.lastDays===null?'暂无有效日期':`${e.lastDays} 天前`]);}
 if(k.semantic.total)parts.push(['语义辨析',`${k.semantic.correct} / ${k.semantic.total} 最近答对`]);
 if(k.phrase.total)parts.push(['主动短语',`${k.phrase.ever} / ${k.phrase.total} 曾无提示匹配`]);
 if(k.delayed.total)parts.push(['延迟表达',`${k.delayed.matched} / ${k.delayed.total} 个语境曾匹配 · ${k.delayed.due} 题到期`]);
 if(k.sense.total)parts.push(['义项（最近答对）',`识别 ${k.sense.recognition} / ${k.sense.total} · 表达 ${k.sense.expression} / ${k.sense.total}`]);
 return parts;
}
function renderTargetedBoosts(){
 const now=Date.now(),all=targetedBoosts(now),filtered=filteredBoosts(all),host=$('review-boost-rows');renderTargetedRound(all);
 const pages=Math.max(1,Math.ceil(filtered.length/BOOST_PAGE_SIZE));boostPage=Math.max(0,Math.min(boostPage,pages-1));
 const visible=filtered.slice(boostPage*BOOST_PAGE_SIZE,(boostPage+1)*BOOST_PAGE_SIZE),rows=visible.map(x=>({...x,evidence:boostEvidence(x.word,now)})),stamp=JSON.stringify([boostFilter,boostPage,rows]);
 $('review-boost-summary').textContent=all.length?`${all.length} 个词有补强建议 · ${all.filter(x=>x.tier===0).length} 个有困难记录 · ${filtered.length} 个符合当前筛选。`:'当前尚无足够的关联记录来推荐具体补强练习。先学习一课或完成到期任务。';
 $('review-boost-prev').disabled=boostPage===0;$('review-boost-next').disabled=boostPage>=pages-1;$('review-boost-page').textContent=filtered.length?`第 ${boostPage+1} / ${pages} 页 · ${boostPage*BOOST_PAGE_SIZE+1}–${Math.min(filtered.length,(boostPage+1)*BOOST_PAGE_SIZE)} 项`:'无符合筛选的建议';
 document.querySelectorAll('[data-boost-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.boostFilter===boostFilter)));
 if(host.dataset.snapshot===stamp)return;
 host.classList.toggle('md:grid-cols-2',rows.length>1);
 const focused=host.contains(document.activeElement)?document.activeElement:null,focusedWord=focused?.closest('[data-boost-card]')?.dataset.boostCard,focusSummary=focused?.tagName==='SUMMARY',expanded=new Set([...host.querySelectorAll('details[open]')].map(d=>d.closest('[data-boost-card]').dataset.boostCard));host.dataset.snapshot=stamp;
 host.innerHTML=rows.map(x=>`<div data-boost-card="${escapeHTML(x.word)}" class="rounded-lg border border-rule bg-wash p-3 min-w-0 grid gap-2"><div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-ink" lang="en">${escapeHTML(x.word)}</strong><span class="text-sub text-sm">${x.cueRetest?'减少提示依赖':x.spaced?'跨时段语境':BOOST_LABELS[x.kind]}</span></div><p class="text-sub text-sm">${escapeHTML(x.reason)}</p><div><button type="button" class="lex-return-action" data-boost-word="${escapeHTML(x.word)}" data-boost-kind="${x.kind}">练习此词 →</button></div><details ${expanded.has(x.word)?'open':''}><summary class="text-sub text-sm">查看学习证据</summary><div class="grid gap-2 mt-2">${x.evidence.map(([label,value])=>`<div class="flex flex-wrap items-center justify-between gap-2"><span class="text-sub text-sm">${escapeHTML(label)}</span><span class="text-ink text-sm">${escapeHTML(value)}</span></div>`).join('')}<p class="text-sub text-sm">仅为已有作答记录；不等于记忆保持率。未分类不代表无提示，首学题也计入未分类。</p></div></details></div>`).join('');
 if(focusedWord){const card=host.querySelector(`[data-boost-card="${CSS.escape(focusedWord)}"]`);(card?.querySelector(focusSummary?'summary':'[data-boost-word]')||$('review-boost-title')).focus({preventScroll:true});}
}
function launchTargetedBoost(word,kind){const x=targetedBoosts().find(q=>q.word===word&&q.kind===kind);if(!x){renderTargetedBoosts();return false}
 if(x.cueRetest){startTargetedRound([{kind:'recap',word:x.word,lesson:x.index}]);return true;}
 if(kind.startsWith('word-')){if(!confirmStudyRestart())return false;const mode=kind.slice(5);readingReview=false;atlasPracticeSet=new Set([word]);atlasPracticeName='针对性补强 · '+word;practiceCollectionId='';rootSyncSelect('practice-direction',mode);rootSyncSelect('practice-new-limit','5');navigate('study',false,'',true);return true;}
 if(kind.startsWith('sense-')){senseWord=word;senseMode=kind.slice(6);$('sense-search').value='';senseFilterDue=false;senseFilterLong=false;senseListLimit=24;navigate('senses');senseStartUnit(x.id);return true;}
 navigate('reading');
 if(kind==='context')openReadingContext({dataset:{readingContextIndex:String(x.index),readingContextWord:word,readingContextRecap:x.recap?'1':'0'}});
 if(kind==='semantic'||kind==='phrase')openReadingSkill({dataset:{readingSkillIndex:String(x.index),readingSkillId:x.id,readingSkill:kind}});
 if(kind==='delayed')delayedLaunch(delayedItems.filter(q=>q.q.id===x.id&&q.q.word===word));
 return true;
}
function installTargetedBoosts(){installWordProfile();$('review-events-details').addEventListener('toggle',renderContextEvents);$('review-events-word').addEventListener('change',()=>{contextEventPage=0;renderContextEvents()});$('review-events-prev').addEventListener('click',()=>{contextEventPage--;renderContextEvents()});$('review-events-next').addEventListener('click',()=>{contextEventPage++;renderContextEvents()});$('review-events-clear').addEventListener('click',()=>{if(confirm('仅清空滚动语境作答历史？原有课程成绩和复习计划不变；独立事件库及备份归档须另行管理。'))toast(clearContextEvents()?'语境事件已清空':'未能清空本机事件');});$('review-interval-details').addEventListener('toggle',renderLearningIntervals);const layout=$('reading-layout-main');for(const type of ['input','change'])layout.addEventListener(type,()=>{if(readingFocus?.targeted)checkpointTargetedRound()});window.addEventListener('pagehide',()=>{if(readingFocus?.targeted)checkpointTargetedRound()});$('reading-focus-pause').addEventListener('click',pauseTargetedRound);$('review-boost-resume').addEventListener('click',resumeTargetedRound);$('review-boost-discard').addEventListener('click',discardTargetedPause);$('review-boost').addEventListener('click',e=>{const f=e.target.closest('[data-boost-filter]'),b=e.target.closest('[data-boost-word]');if(f){boostFilter=f.dataset.boostFilter;boostPage=0;renderTargetedBoosts()}else if(e.target.closest('#review-boost-round-start'))startTargetedRound();else if(b)launchTargetedBoost(b.dataset.boostWord,b.dataset.boostKind);else if(e.target.closest('#review-boost-prev,#review-boost-next')){const nav=e.target.closest('#review-boost-prev,#review-boost-next');boostPage+=nav.id==='review-boost-prev'?-1:1;renderTargetedBoosts();if(nav.disabled)$('review-boost-title').focus({preventScroll:true});}});}
function reviewQueueCounts(now=Date.now()){return Object.fromEntries(Object.entries(reviewQueueMetrics(now)).map(([k,v])=>[k,v.due]))}
const REVIEW_OVERVIEW_FILTER_KEY='lexicon-review-overview-filter-v1';
let reviewOverviewFilter='all';try{const stored=localStorage.getItem(REVIEW_OVERVIEW_FILTER_KEY);if(['all','due','new'].includes(stored))reviewOverviewFilter=stored}catch(e){}
function renderReviewOverview(){if(section!=='review')return;relationStudyPanel('review');refreshJournals();delayedEnrollLegacy();const m=reviewQueueMetrics(),total=Object.values(m).reduce((a,b)=>a+b.due,0);$('review-overview-total').textContent=fmt(total)+' 项到期';const db=$('nav-due-badge');if(db){db.textContent=fmt(total);db.classList.toggle('hidden',!total);}$('review-overview-note').textContent=total?'建议先完成一轮到期练习，再按学习目标选择新内容。':'目前没有常规到期任务。可以选择新内容，继续渐进阅读，或查看独立关系复习。';
 renderDailyPlan(m);renderStudyHistory();renderTargetedBoosts();renderLearningIntervals();renderContextEvents();renderWordProfile();
 const host=$('review-overview-actions'),focus=document.activeElement,focusKey=host.contains(focus)?focus.dataset.reviewQueue:null,focusMode=focusKey?focus.dataset.reviewMode:null;
 // Refresh only when derived counts change (preserves focus during periodic refresh).
 const groups=REVIEW_GROUPS.map(([title,rows])=>[title,rows.filter(([key])=>reviewOverviewFilter==='all'||(reviewOverviewFilter==='due'?m[key].due>0:key!=='delayed-expression'&&m[key].fresh>0))]).filter(([,rows])=>rows.length);
 document.querySelectorAll('[data-review-overview-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.reviewOverviewFilter===reviewOverviewFilter)));
 $('review-overview-filter-count').textContent=`${groups.reduce((n,[,rs])=>n+rs.length,0)} 类任务${reviewOverviewFilter==='all'?'':` · ${fmt(groups.reduce((n,[,rs])=>n+rs.reduce((sum,[key])=>sum+m[key][reviewOverviewFilter==='due'?'due':'fresh'],0),0))} 项${reviewOverviewFilter==='due'?'到期':'未学'}`} ` .trim();
 const snapshot=JSON.stringify([reviewOverviewFilter,groups.map(([title,rows])=>[title,rows.map(([key])=>{const r=m[key];return [key,r.seen,reviewOverviewFilter==='new'?null:[r.due,r.due?r.oldest:null,r.due?r.weakDue:null],reviewOverviewFilter==='due'||key==='delayed-expression'?null:r.fresh]})])]);
 if(host.dataset.snapshot!==snapshot){
 const markup=groups.map(([title,rows])=>`<section class="grid gap-2"><h4 class="text-ink text-sm font-semibold">${title}</h4><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${rows.map(([key,label,cap])=>{const r=m[key],delay=key==='delayed-expression';return `<article class="rounded-lg border border-rule bg-wash p-3 min-w-0" data-review-item="${key}"><div class="flex items-center justify-between gap-2"><strong class="text-ink font-semibold">${label}</strong><span class="text-sub text-sm tabular-nums">${fmt(r.seen)} ${delay?'已登记':'已练'}</span></div><div class="grid ${reviewOverviewFilter==='all'?'grid-cols-2':'grid-cols-1'} gap-2 mt-2">${reviewOverviewFilter!=='new'?`<button class="lex-return-action" type="button" data-review-queue="${key}" data-review-mode="due" ${r.due?'':'disabled'}>到期 <span class="tabular-nums">${fmt(r.due)}</span></button>`:''}${reviewOverviewFilter==='due'?'':delay?'<span class="text-sub text-sm">由阅读登记</span>':`<button class="lex-return-action" type="button" data-review-queue="${key}" data-review-mode="new" ${r.fresh?'':'disabled'}>未学 <span class="tabular-nums">${fmt(r.fresh)}</span></button>`}</div><p class="text-sub text-sm mt-2">${reviewOverviewFilter!=='new'&&r.due?`最久逾期 ${r.oldest} 天 · ${r.weakDue} 项需巩固 · `:''}每轮最多 ${cap} 项${reviewOverviewFilter==='due'?'':key.startsWith('word-')?' · 新词最多 5 项':key.startsWith('sense-')?' · 新义项最多 5 项':''}</p></article>`}).join('')}</div></section>`).join('');
 host.innerHTML=markup||`<p class="text-sub text-sm rounded-lg border border-rule bg-wash p-3">${reviewOverviewFilter==='new'?'当前没有可安排的未学任务。切换至全部任务查看其他学习状态。':'当前没有到期任务。切换至全部或仅未学可查看新内容。'}</p>`;host.dataset.snapshot=snapshot;if(focusKey){const next=host.querySelector(`[data-review-queue="${CSS.escape(focusKey)}"][data-review-mode="${CSS.escape(focusMode)}"]`);(next&&!next.disabled?next:document.querySelector(`[data-review-overview-filter="${reviewOverviewFilter}"]`)).focus({preventScroll:true})}}
 let done=0,idx=-1;for(let i=0;i<readingLessons.length;i++){if(readingEverFinished(readingLessons[i]))done++;else if(idx<0)idx=i;}$('review-reading-progress').textContent=`${done} / ${readingLessons.length} 课完成`;$('review-reading-next').textContent=idx<0?'全部课程已有完成记录。':`Lesson ${idx+1} · ${readingLessons[idx].title}`;$('review-reading-start').disabled=idx<0;
}
function startReviewQueue(key,mode='due',limit=null){const previous=planRoundCap;planRoundCap=Number.isSafeInteger(limit)&&limit>0?limit:null;try{return launchReviewQueue(key,mode)}finally{planRoundCap=previous}}
function launchReviewQueue(key,mode='due'){const r=reviewQueueMetrics()[key];if(!r||!r[mode==='due'?'due':'fresh']){renderReviewOverview();return}if(key==='delayed-expression'){navigate('reading');delayedStart();return}if(key.startsWith('word-')){if(!confirmStudyRestart())return;readingReview=false;atlasPracticeSet=null;atlasPracticeName='';practiceCollectionId='';rootSyncSelect('practice-scope',mode==='due'?'all':'default');rootSyncSelect('practice-direction',key==='word-production'?'production':'recognition');rootSyncSelect('practice-new-limit',mode==='due'?'0':'5');rootSyncSelect('practice-task-filter',mode);navigate('study',false,'',true);$('flash').focus({preventScroll:true});return}if(key.startsWith('sense-')){senseMode=key==='sense-expression'?'expression':'recognition';senseFilterDue=false;senseFilterLong=false;$('sense-search').value='';navigate('senses');senseStart(mode);return}navigate('learner');if(key==='context-choice'||key==='context-recall'){setLearnTab('precision');if(key==='context-choice')precisionBegin('all',mode);else{rootSyncSelect('v21-recall-topic','all');rootSyncSelect('v21-recall-filter',mode);precisionSetView('recall');v21RecallStart()}$('precision-page').scrollIntoView({block:'start',behavior:'instant'});return}setLearnTab('practice');rootSyncSelect('learner-drill-type',key);rootSyncSelect('learner-queue-filter',mode);buildLearnDrills();$('learner-practice-pane').scrollIntoView({block:'start',behavior:'instant'});}
// Explicit scan avoids a full archive read on every periodic overview render.
// A launch must reproduce the preview using current history, current budget and current records.
async function runPlanTransfer(launch=false,displayedN=0,displayedSeconds=0){
 if(planTransferBusy||section!=='review')return;
 if(launch&&readTargetedPause()){toast('请先继续或放弃暂存的轮次');return;}
 const previous=planTransfer,previousPlan=dailyPlan(reviewQueueMetrics(),reviewEvidence(),planBudget,Date.now(),previous),oldN=previousPlan.rows.find(r=>r.mode==='transfer')?.n||0,budget=planBudget;
 if(launch&&(!previous||!oldN||oldN!==displayedN||previousPlan.rows.find(r=>r.mode==='transfer')?.seconds!==displayedSeconds)){planTransferMessage='复测建议已变化，请重新确认。';renderDailyPlan(reviewQueueMetrics());return;}
 const revision=++planTransferRevision;planTransferBusy=true;planTransferMessage='正在核对保留的语境历史…';renderDailyPlan(reviewQueueMetrics());
 try{
  const result=await delayedTransferBatch();if(revision!==planTransferRevision||section!=='review')return;
  planTransfer=result;planTransferMessage='';
  if(launch){
   const nextRow=dailyPlan(reviewQueueMetrics(),reviewEvidence(),planBudget,Date.now(),result).rows.find(r=>r.mode==='transfer'),n=nextRow?.n||0;
   const queue=result.queue.slice(0,n);
   if(!n||n!==oldN||nextRow.seconds!==displayedSeconds||budget!==planBudget||JSON.stringify(queue)!==JSON.stringify(previous.queue.slice(0,oldN))){planTransferMessage='复测建议已变化，请重新确认。';return;}
   if(readTargetedPause()){planTransferMessage='请先继续或放弃暂存的轮次。';return;}
   const stored=JSON.parse(localStorage.getItem(READING_KEY)||'{}');
   if(queue.some(q=>(readingContextIndex.get(q.word)||[]).some(x=>JSON.stringify(stored[x.l.id]||{})!==JSON.stringify(readingRecord(x.l))))){planTransfer=null;planTransferMessage='其他页面的课程记录已变化，请刷新后再试。';return;}
   startTargetedRound(queue);
  }
 }catch(e){if(revision===planTransferRevision){planTransfer=null;planTransferMessage='无法核对复测：'+(e?.message||'未知错误')+'。常规计划不受影响。';}}
 finally{if(revision===planTransferRevision){planTransferBusy=false;if(section==='review')renderDailyPlan(reviewQueueMetrics());}}
}
function installReviewOverview(){$('review-overview').addEventListener('click',e=>{const b=e.target.closest('[data-review-overview-filter]');if(!b)return;const next=b.dataset.reviewOverviewFilter;if(!['all','due','new'].includes(next)||next===reviewOverviewFilter)return;reviewOverviewFilter=next;try{localStorage.setItem(REVIEW_OVERVIEW_FILTER_KEY,next)}catch(e){}renderReviewOverview()});$('review-daily-plan').addEventListener('click',e=>{const budget=e.target.closest('[data-plan-budget]'),b=e.target.closest('[data-review-queue]');if(e.target.closest('[data-effort-toggle]')){effortToggle();}else if(e.target.closest('[data-relation-timing-reset]')){if(!relationBatch){try{localStorage.removeItem(RELATION_TIMING_KEY);renderReviewOverview();toast('关系计时已重置，正式学习记录不变。');}catch(e){toast('计时重置失败。');}}}else if(e.target.closest('[data-relation-plan-toggle]')){relationPlanOptIn=!relationPlanOptIn;renderReviewOverview();}else if(budget){planBudget=Number(budget.dataset.planBudget);try{localStorage.setItem('lexicon-plan-budget-v1',String(planBudget))}catch(e){}renderReviewOverview()}else if(e.target.closest('#plan-transfer-reset-timing')){try{localStorage.removeItem(TRANSFER_TIMING_KEY);if(planTransfer)planTransferMessage='';renderDailyPlan(reviewQueueMetrics());}catch(e){toast('无法清除本机计时样本');}}else if(e.target.closest('#plan-transfer-scan'))runPlanTransfer();else if(e.target.closest('#plan-reading-settings')){navigate('reading');$('reading-personal-open').click();}else if(e.target.closest('#plan-reading-scan'))runPlanReading();else if(e.target.closest('#plan-reading-clear')){planReading=null;planReadingMessage='';renderDailyPlan(reviewQueueMetrics());}else if(b&&!b.disabled){if(b.dataset.reviewMode==='relation'){try{launchRelationPlan(JSON.parse(b.dataset.planRelation));}catch(e){toast('关系复习建议已变化，请重新确认。');}}else if(b.dataset.reviewMode==='reading')runPlanReading(true,Number(b.dataset.planReadingIndex),Number(b.dataset.planSeconds));else if(b.dataset.reviewMode==='transfer')runPlanTransfer(true,Number(b.dataset.planCount),Number(b.dataset.planSeconds));else{if(effortOptIn){const p=dailyPlan(reviewQueueMetrics(),reviewEvidence(),planBudget,Date.now(),planTransfer,planTransferBusy||readTargetedPause()?null:planReading);if(!p.rows.some(r=>r.key===b.dataset.reviewQueue&&r.mode===b.dataset.reviewMode&&r.n===Number(b.dataset.planCount)&&r.seconds===Number(b.dataset.planSeconds))){renderReviewOverview();toast('累计预算或任务已变化，请重新确认。');return;}}startReviewQueue(b.dataset.reviewQueue,b.dataset.reviewMode,Number(b.dataset.planCount))}}});$('review-overview-actions').addEventListener('click',e=>{const b=e.target.closest('[data-review-queue]');if(b&&!b.disabled)startReviewQueue(b.dataset.reviewQueue,b.dataset.reviewMode)});document.querySelectorAll('[data-review-home],#sense-review-link,#report-review-link').forEach(b=>b.addEventListener('click',()=>navigate('review')));$('review-reading-start').addEventListener('click',()=>{const i=readingLessons.findIndex(l=>!readingEverFinished(l));if(i>=0){navigate('reading');selectReading(i)}});$('review-reading-open').addEventListener('click',()=>navigate('reading'));window.addEventListener('focus',renderReviewOverview);document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderReviewOverview()});setInterval(()=>{if(!document.hidden)renderReviewOverview()},60000)}
function chooseStudy(){const {due,unseen}=practicePool();const limit=Math.max(0,Math.min(20,Number($('practice-new-limit').value)||0));const filter=$('practice-task-filter').value;const reviews=filter==='new'?[]:due.slice(0,20),fresh=filter==='due'?[]:unseen.slice(0,Math.min(limit,20-reviews.length));const deck=[...reviews,...fresh].slice(0,cappedRound(reviews.length+fresh.length));const dueCount=Math.min(reviews.length,deck.length);practicePlan={due:dueCount,unseen:deck.length-dueCount,initial:deck.length};return deck}
function intervalFor(p,n,retry=false){const previous=Number(p.intervalDays);const legacy=Math.max(1,Math.min(90,3*Math.pow(1.7,Math.max(0,(Number(p.stage)||0)-2))));const interval=Number.isFinite(previous)&&previous>0?previous:(p.seen?legacy:0);if(n===0)return STUDY_RETRY/STUDY_DAY;if(retry)return 1;if(n===1)return Math.min(60,Math.max(1,Math.round(interval*.7)));if(n===2)return Math.min(180,Math.max(3,Math.round(interval*2)));return Math.min(365,Math.max(7,Math.round(interval*3)))}
function studyIntervalLabel(days){return days<1?'10 分钟':days+' 天'}
function studySaveStatus(message=""){const host=$("study-save-status");host.textContent=message;host.hidden=!message;}
const STUDY_SETTING_IDS=["practice-scope","practice-direction","practice-new-limit","practice-task-filter"];
let studySettingsSnapshot=null;
function captureStudySettings(){studySettingsSnapshot=Object.fromEntries(STUDY_SETTING_IDS.map(id=>[id,$(id).value]));}
function confirmStudyRestart(){return !studyDeck[studyIndex]||(!sessionDone&&!revealed)||confirm("当前轮次尚未结束。已保存的评分不会丢失，但剩余卡片与本轮进度将重置。确定开始新一轮？");}
function acceptStudySetting(id){if(!studySettingsSnapshot)return true;if(studySettingsSnapshot[id]===$(id).value)return false;if(!confirmStudyRestart()){rootSyncSelect(id,studySettingsSnapshot[id]);return false;}return true;}
function syncStudyProgress(){const bar=$("study-round-progress");bar.max=Math.max(1,studyDeck.length);bar.value=Math.min(sessionDone,studyDeck.length);bar.hidden=!studyDeck.length;}
function startStudy(force){const fresh=force||!studySettingsSnapshot;if(fresh){studySaveStatus();historyReset();studyDeck=chooseStudy();studyIndex=0;sessionDone=0;practiceRetries=new Set();practiceSeen=new Set();practiceCounts={again:0,hard:0,good:0,easy:0};practiceMode=$('practice-direction').value;captureStudySettings();revealed=false;}renderCard();if(!fresh)historyInterrupt();}
function studyText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
function studyAnswerDescription(revealed,done){const ids=["card-tip"];if(revealed&&!done)for(const id of ["card-def","card-zh","card-example","card-dialect"]){const el=$(id);if(el.textContent&&!el.classList.contains("hidden"))ids.push(id);}return ids.join(" ");}
function renderCard(refreshPool=true){syncStudyProgress();const current=studyDeck[studyIndex];if(current)historyBegin("word-"+practiceMode,current.word);const w=studyDeck[studyIndex],done=!w,reverse=practiceMode==='production',pair=w?SENSE_GLANCE[w.word]:null,usage=w?V30_USAGE_EXAMPLES[w.word]:null,zh=w?(pair?.[1]||w.zhBrief||w.zh||''):'';const english=w?(pair?.[0]||w.definition||''):'';const retry=!!w&&practiceSeen.has(w.word);$('card-count').textContent=done?'SESSION COMPLETE':`${retry?'RETRY':'CARD'} ${studyIndex+1} / ${studyDeck.length}`;$('card-word').textContent=done?(practicePlan.initial?'Well done.':'All caught up.'):reverse?productionPrompt(w):w.word;$('flash').dataset.direction=reverse?'production':'recognition';$('card-pos').textContent=done?(practicePlan.initial?'完成本轮学习':'当前计划没有需要学习的词'):(reverse?'回忆对应英文（可能有多个合理答案） · '+w.pos:w.pos);$('card-def').textContent=w?(reverse?w.word+' — '+english:english):'';$('card-zh').textContent=zh;$('card-zh').classList.toggle('hidden',!revealed||done||!showZh||!zh||reverse);$('card-example').textContent=w?(usage?usage[2]+'\n'+(showZh?usage[3]:''):(w.example||'')):'';const dialectLine=w?dialectMainSpelling(w):null;$('card-dialect').textContent=dialectLine?`UK ${dialectLine.uk}  ·  US ${dialectLine.us}`:'';$('card-dialect').classList.toggle('hidden',!revealed||!dialectLine);$('card-def').classList.toggle('hidden',!revealed||done);$('card-example').classList.toggle('hidden',!revealed||done||!$('card-example').textContent);$('card-tip').textContent=done?(practicePlan.initial?'本轮结束。可开启新一轮，到期词优先。':'可更换范围或允许学习新词；未到期词不会被提前抽取。'):revealed?'根据回忆质量评分（1–4），按钮显示预计复习间隔。':'先在心中回答，再点击卡片或按空格翻开答案。';studyText('session',`${sessionDone} / ${studyDeck.length}`);if(refreshPool){const {due,unseen}=practicePool();$('practice-due').textContent=fmt(due.length);$('practice-unseen').textContent=fmt(unseen.length);}studyText('practice-summary',done&&practicePlan.initial?`完成 ${practicePlan.initial} 个词，追加 ${practiceRetries.size} 次错词复练。忘记 ${practiceCounts.again} 次。`:`本轮初始计划：到期 ${practicePlan.due} · 新词 ${practicePlan.unseen}。${practiceRetries.size?' 已追加 '+practiceRetries.size+' 次复练。':''}`);$('practice-speak').disabled=done||(reverse&&!revealed);if($('practice-speak-uk'))$('practice-speak-uk').disabled=done||(reverse&&!revealed);if($('practice-open-entry')){$('practice-open-entry').classList.toggle('hidden',done||(reverse&&!revealed));$('practice-open-entry').dataset.word=w?w.word:'';}$('flash').setAttribute('aria-pressed',String(revealed));$('flash').setAttribute('aria-disabled',String(done));$('flash').setAttribute('aria-describedby',studyAnswerDescription(revealed,done));$('flash').tabIndex=done?-1:0;document.querySelectorAll('[data-grade]').forEach(b=>{const n=Number(b.dataset.grade),label=['1 · 忘记了','2 · 较困难','3 · 记得','4 · 很熟悉'][n];b.disabled=!revealed||done;b.textContent=label+(w&&revealed?' · '+studyIntervalLabel(intervalFor(directionRecord(w.word,practiceMode),n,retry)):'')})}
function flip(){if(!studyDeck[studyIndex])return;revealed=!revealed;renderCard(false)}
function grade(n){const w=studyDeck[studyIndex];if(!w||!revealed||![0,1,2,3].includes(n))return;const p={...directionRecord(w.word,practiceMode)},retry=practiceSeen.has(w.word),days=intervalFor(p,n,retry),old=Math.max(0,Math.min(9,Number(p.stage)||0));p.seen=true;p.stage=n===0?0:n===1?1:Math.min(9,Math.max(2,old+(n===3?2:1)));p.intervalDays=days;p.next=Date.now()+Math.round(days*STUDY_DAY);p.reviews=(Number(p.reviews)||0)+1;p.lastReviewed=Date.now();if(n===0)p.lapses=(Number(p.lapses)||0)+1;if(!commitWordProgress(w.word,()=>storeDirection(w.word,practiceMode,p))){studySaveStatus('本次评分未保存、未计分；请重新评分。');return;}studySaveStatus();if(n===0&&!practiceRetries.has(w.word)){practiceRetries.add(w.word);studyDeck.push(w)}practiceSeen.add(w.word);practiceCounts[['again','hard','good','easy'][n]]++;historyRecord("word-"+practiceMode,w.word,["self-forgotten","self-hard","self-good","self-easy"][n]);studyIndex++;sessionDone++;revealed=false;renderCard();revealReadingNode(studyDeck[studyIndex]?$('flash'):$('newdeck'),true)}
function getAnalysisWords() { return analyticsSection?.getAnalysisWords() || []; }
function drawScatter(data) { return analyticsSection?.drawScatter(data); }
function renderAnalysis() { return analyticsSection?.renderAnalysis(); }
function report() { return reportSection?.report(); }
function csv() { return reportSection?.csv(); }
function resetFilters(){atlasBrowseSet=null;$('atlas-scope-bar').classList.add('hidden');lexOnlyCurated=false;const curatedControl=$('only-bilingual');if(curatedControl){curatedControl.checked=false;curatedControl.closest('.lex-curated-toggle')?.classList.remove('is-active')}try{localStorage.removeItem('lexicon-v39-curated-only')}catch(_e){}focusedWord=null;['group-filter','origin','difficulty','frequency','verbal','pos','state','dialect-filter','study-focus'].forEach(k=>$(k).value='all');$('sort').value='recommended';$('search').value='';activeCollectionId='';navigate('all')}
function applyTheme(choice=themeChoice){themeChoice=choice;const dark=choice==='dark'||(choice==='system'&&window.matchMedia?.('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=dark?'dark':'light';document.querySelectorAll('[data-theme-choice]').forEach(el=>{const on=el.dataset.themeChoice===choice;el.setAttribute('aria-pressed',String(on));el.classList.remove('selected','active')});try{localStorage.setItem('lexicon-theme-v6',choice)}catch(e){}if(section==='analysis')renderAnalysis()}
// v195: a non-destructive IndexedDB snapshot archive. Live grading and the
// v12 backup schema remain unchanged. Two stores are written in one transaction.
function longProfileRead(word,days=0,now=Date.now()){
 const since=days?now-days*86400000:0,rows=[];let invalid=0;
 return ledgerTransaction('readonly',(tx,done,fail)=>{const q=tx.objectStore('events').index('at').openCursor(IDBKeyRange.bound(Math.max(0,since),now),'prev');q.onsuccess=()=>{try{const c=q.result;if(!c){done({rows,invalid});return;}const r=c.value;try{if(ledgerWord(r)===word)rows.push(ledgerValidateRow(r,now));}catch(_){invalid++;}c.continue();}catch(e){fail(e)}}});
}
function longProfileEvidence(rows,now=Date.now()){
 const contexts=[],history=[],origins={live:0,archive:0,both:0};for(const {row,origin} of rows){origins[origin]++;(row.source==='context'?contexts:history).push(row.data);}
 const intervals=contextEventSummary(contexts,now),groups=profileSummary(profileEvents(now,history,contexts));
 // Consecutive 30-day observation windows, not a causal estimate or mastery score.
 const windows=[{label:'最近 30 天',min:0,max:30},{label:'之前 30 天',min:30,max:60}].map(w=>{const counts={context:0,en:0,zh:0,unknown:0,wrong:0,revealed:0,exposed:0};for(const e of contexts){const age=(now-e.at)/86400000;if(age<w.min||age>=w.max)continue;const k=e.result==='match'?(['unknown','context','en','zh'][e.cue]||'unknown'):e.result.startsWith('exposed-')?'exposed':e.result;counts[k]++;}return {...w,...counts,total:Object.values(counts).reduce((a,b)=>a+b,0)};});
 return {origins,intervals,groups,windows};
}
// v199: conservative, read-only proposal for a fresh delayed transfer prompt.
// A threshold is the elapsed band, not three independently scheduled tests.
function delayedTransferProposal(word,merged,now=Date.now()){
 if(merged.conflicts||merged.invalid||merged.archiveError||merged.primaryError)return {reason:'历史读取不完整或存在冲突，暂不推荐复测。'};
 const events=merged.rows.filter(x=>x.row.source==='context'&&x.row.data.word===word&&x.row.at<=now).map(x=>x.row.data);
 if(!events.length)return {reason:'暂无可验证的语境作答基线。'};
 const at=Math.max(...events.map(e=>e.at)),latest=events.filter(e=>e.at===at);
 if(!latest.every(e=>e.result==='match'&&e.cue===1))return {reason:'最近语境记录不是明确的仅语境匹配；请先使用常规补强。'};
 const days=Math.floor((now-at)/86400000),band=days>=30?30:days>=14?14:days>=7?7:0;
 if(!band)return {reason:`最近仅语境匹配距今 ${days} 天；满 7 天后再检查。`};
 const used=new Set(events.map(contextEventStem)),observed=readingContextSnapshot(word,now).observed;
 for(const x of observed){used.add(x.key);if(x.at>at||x.at===at&&(!x.good||x.cue!==1))return {reason:'当前课程结果比历史基线更新或不一致，请先完成常规补强。'};}
 for(const x of readingContextIndex.get(word)||[]){if(!x.recap)continue;const p=readingRecord(x.l),q=readingRecapQuestion(x.l,word);if(!q?.stem||p['re:'+word]||p['rh:'+word]||p['rt:'+word]||p['ra:'+word])continue;
  const key=q.stem.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();if(used.has(key))continue;
  return {band,days,at,queue:[{kind:'recap',word,lesson:x.index}],key};}
 return {reason:'没有其他未见于保留记录的可用复现题。'};
}
async function readDelayedTransfer(word,now=Date.now()){
 const primaryError=!refreshJournals(),primary=ledgerRows('context',contextEvents).filter(r=>r.data.word===word&&r.at<=now);let archiveError='',archived={rows:[],invalid:0};
 try{archived=await longProfileRead(word,0,now)}catch(e){archiveError=e?.message||'数据库不可用';}
 return delayedTransferProposal(word,{...longProfileMerge(primary,archived.rows),invalid:archived.invalid,archiveError,primaryError},now);
}
// Batch selection hides target words before practice. Read one consistent archive snapshot.
async function delayedTransferBatch(now=Date.now(),limit=6){
 if(!refreshJournals())throw Error('当前历史读取失败');
 const primary=ledgerRows('context',contextEvents).filter(r=>r.at<=now),archived=[];
 await ledgerTransaction('readonly',(tx,done,fail)=>{const q=tx.objectStore('events').index('at').openCursor(IDBKeyRange.bound(0,now),'prev');q.onsuccess=()=>{try{const c=q.result;if(!c){done();return;}if(c.value.source==='context'){if(archived.length>=LEDGER_LIMIT)throw Error('事件数量超过限制');archived.push(ledgerValidateRow(c.value,now));}c.continue();}catch(e){fail(e)}}});
 if(!refreshJournals()||JSON.stringify(ledgerRows('context',contextEvents).filter(r=>r.at<=now))!==JSON.stringify(primary))throw Error('核对期间语境记录已变化，请重新检查');
 const merged=longProfileMerge(primary,archived);if(merged.conflicts)throw Error('语境事件存在冲突，请先核对历史');
 const groups=new Map();for(const x of merged.rows){const w=x.row.data.word;if(!groups.has(w))groups.set(w,[]);groups.get(w).push(x);}
 const eligible=[];for(const [word,rows] of groups){const p=delayedTransferProposal(word,{rows},now);if(p.queue)eligible.push(p);}
 eligible.sort((a,b)=>b.days-a.days||a.queue[0].word.localeCompare(b.queue[0].word));
 const chosen=eligible.slice(0,Math.min(6,Math.max(1,limit))),counts={7:0,14:0,30:0};for(const p of chosen)counts[p.band]++;
 return {eligible:eligible.length,counts,queue:chosen.flatMap(p=>p.queue)};
}
function installDelayedTransferBatch(){
 const scan=$('transfer-batch-scan'),start=$('transfer-batch-start'),note=$('transfer-batch-note');let busy=false,preview=null;
 async function run(launch){if(busy)return;if(launch&&readTargetedPause()){toast('请先继续或放弃暂存的轮次');return;}
  busy=true;scan.disabled=start.disabled=true;note.textContent='正在核对保留的语境历史…';try{const p=await delayedTransferBatch();if(section!=='review'){preview=null;note.textContent='重新检查后开始复测。';return;}
   const stamp=JSON.stringify(p.queue),same=preview===stamp;preview=stamp;note.textContent=p.queue.length?`可复测 ${p.eligible} 个词；本轮 ${p.queue.length} 题 · 7–13 天 ${p.counts[7]} · 14–29 天 ${p.counts[14]} · 30 天及以上 ${p.counts[30]}。`:'当前没有符合条件且具有可用新语境的词。';
   if(launch&&p.queue.length&&same){const stored=JSON.parse(localStorage.getItem(READING_KEY)||'{}');if(p.queue.some(q=>(readingContextIndex.get(q.word)||[]).some(x=>JSON.stringify(stored[x.l.id]||{})!==JSON.stringify(readingRecord(x.l))))){preview=null;note.textContent='其他页面的课程记录已变化，请刷新后再试。';return;}preview=null;note.textContent='本轮已开始；完成后重新检查。';startTargetedRound(p.queue);}
   else if(launch&&p.queue.length&&!same)note.textContent+=' 题目已更新，请确认后再开始。';
  }catch(e){preview=null;note.textContent='无法生成复测轮次：'+(e?.message||'未知错误')+'。原有练习不受影响。';}finally{busy=false;scan.disabled=false;start.disabled=!preview||preview==='[]';}}
 scan.addEventListener('click',()=>run(false));start.addEventListener('click',()=>run(true));
}
function installLongProfile(){
 const details=$('long-profile-details'),wordInput=$('long-profile-word'),daysInput=$('long-profile-period'),load=$('long-profile-load'),status=$('long-profile-status'),host=$('long-profile-rows'),prev=$('long-profile-prev'),next=$('long-profile-next');let revision=0,page=0,snapshot=null,busy=false;
 const transfer=$('long-profile-transfer'),transferNote=$('long-profile-transfer-note');
 const empty=()=>{snapshot=null;page=0;transfer.disabled=true;transferNote.textContent='查询全部历史后检查延迟复测条件。';host.replaceChildren();$('long-profile-evidence').replaceChildren();$('long-profile-page').textContent='';prev.disabled=next.disabled=true;};
 const invalidate=()=>{revision++;empty();status.textContent='输入精确单词后查询；结果为查询时的只读快照。';};
 const render=()=>{if(!snapshot)return;const {rows,duplicates,conflicts,invalid,evidence,archiveError,primaryError,now,word,days}=snapshot;const n=rows.length,pages=Math.max(1,Math.ceil(n/12));page=Math.max(0,Math.min(page,pages-1));const {origins,intervals,groups,windows}=evidence;
 const proposal=days?{reason:'请切换至全部历史，避免遗漏已作答语境。'}:delayedTransferProposal(word,snapshot,now);transfer.disabled=!proposal.queue;transferNote.textContent=proposal.queue?`已达到 ${proposal.band} 天间隔（实际 ${proposal.days} 天）；可练习一条未见于保留记录的不同语境。`:proposal.reason;
 status.textContent=`${word} · ${n} 条独立事件 · 仅当前 ${origins.live} · 仅归档 ${origins.archive} · 两者一致 ${duplicates} · 冲突排除 ${conflicts} · 无效排除 ${invalid}${archiveError?' · 归档读取失败，仅显示可读当前记录：'+archiveError:''}${primaryError?' · 当前历史读取不完整':''} · 查询于 ${new Date(now).toLocaleString('zh-CN')}`;
 const counts=r=>[['仅语境',r.context],['英文线索',r.en],['中文线索',r.zh],['未分类',r.unknown],['未匹配',r.wrong],['看答案',r.revealed],['揭晓后',r.exposed]].filter(([,n])=>n>0).map(([label,n])=>`${label} ${n}`).join(' · ')||'暂无语境记录';
 const panel=(title,body)=>`<div class="rounded-lg border border-rule bg-wash p-3 min-w-0 grid gap-1"><strong class="text-ink text-sm">${escapeHTML(title)}</strong><span class="text-sub text-sm">${escapeHTML(body)}</span></div>`;
 $('long-profile-evidence').innerHTML=groups.map(r=>panel(PROFILE_LABELS[r.kind]+' · '+r.count+' 次',Object.entries(r.results).map(([k,v])=>PROFILE_RESULTS[k]+' '+v).join(' · '))).join('')+panel('语境提示证据（所选范围）',counts(intervals.totals))+((!days||days>=60)?windows.map(w=>panel(w.label+' · '+w.total+' 次',w.total?counts(w):'暂无记录')).join(''):'')+intervals.rows.map(r=>panel('跨语境间隔 '+r.label+' · '+r.attempts+' 个',r.attempts?counts(r):'暂无可比较记录')).join('');
 host.innerHTML=rows.slice(page*12,(page+1)*12).map(({row,origin})=>{const e=row.data,kind=e.kind;return `<div class="flex flex-wrap items-center justify-between gap-2 text-sm"><strong class="text-ink">${escapeHTML(PROFILE_LABELS[kind]||kind)}</strong><span class="text-sub">${escapeHTML(PROFILE_RESULTS[e.result]||e.result)}${row.source==='context'?' · '+['线索未分类','仅语境','英文线索','中文线索'][e.cue]:''}</span><span class="text-sub">${escapeHTML(new Date(row.at).toLocaleString('zh-CN'))} · ${({live:'当前',archive:'归档',both:'两者'})[origin]}</span></div>`}).join('')||'<p class="text-sub text-sm">暂无符合条件的记录。</p>';
 $('long-profile-page').textContent=`${page+1} / ${pages} 页`;prev.disabled=page===0;next.disabled=page>=pages-1;};
 transfer.addEventListener('click',async()=>{if(busy||!snapshot||snapshot.days||readTargetedPause()) {if(readTargetedPause())toast('请先继续或放弃暂存的轮次');return;}
  const word=snapshot.word,rev=revision;busy=true;transfer.disabled=true;load.disabled=true;try{const p=await readDelayedTransfer(word);if(rev!==revision||section!=='review')return;if(!p.queue){transferNote.textContent=p.reason;return;}
   // Recheck local course state against the persisted record before launching.
   const stored=JSON.parse(localStorage.getItem(READING_KEY)||'{}');if((readingContextIndex.get(word)||[]).some(x=>JSON.stringify(stored[x.l.id]||{})!==JSON.stringify(readingRecord(x.l)))){transferNote.textContent='其他页面的课程记录已变化，请刷新后再试。';return;}
   startTargetedRound(p.queue);
  }catch(e){if(rev===revision)transferNote.textContent='复测检查失败，请重新查询。';}finally{busy=false;load.disabled=false;}});
 wordInput.addEventListener('input',invalidate);daysInput.addEventListener('change',invalidate);prev.addEventListener('click',()=>{page--;render()});next.addEventListener('click',()=>{page++;render()});
 load.addEventListener('click',async()=>{if(busy)return;const word=wordInput.value.trim().toLowerCase(),days=Number(daysInput.value),now=Date.now(),rev=++revision;empty();if(!lookup.has(word)){status.textContent='请输入词库中存在的精确英文词条。';return;}busy=true;load.disabled=true;status.textContent='正在读取当前与归档事件…';try{const primaryError=!refreshJournals(),since=days?now-days*86400000:0,primary=[...ledgerRows('study',studyHistory),...ledgerRows('context',contextEvents)].filter(r=>r.at>=since&&r.at<=now&&ledgerWord(r)===word);let archiveError='',archived={rows:[],invalid:0};try{archived=await longProfileRead(word,days,now)}catch(e){archiveError=e?.message||'数据库不可用';}if(rev!==revision)return;const merged=longProfileMerge(primary,archived.rows);snapshot={...merged,invalid:archived.invalid,evidence:longProfileEvidence(merged.rows,now),archiveError,primaryError,now,word,days};render();}catch(e){if(rev===revision)status.textContent='查询未完成：'+(e?.message||'未知错误');}finally{busy=false;load.disabled=false;}});
 invalidate();
}


// Debounce a normalized query only while the same generation is pending.
// A filter change or programmatic navigation invalidates the generation.
function installLibrarySearch(){
 const input=$('search');let handle=0,composing=false,scheduledQuery=null,scheduledGeneration=-1;
 const schedule=(immediate=false)=>{
  const query=normalizeQuery(input.value);
  if(!immediate&&searchPending&&scheduledGeneration===searchGeneration&&scheduledQuery===query)return;
  focusedWord=null;clearTimeout(handle);cancelPendingSearch();const generation=searchGeneration;
  scheduledQuery=query;scheduledGeneration=generation;
  if(immediate){searchFromInput(generation);return}
  searchPending=true;searchBusyUI(true);handle=setTimeout(()=>searchFromInput(generation),90);
 };
 input.addEventListener('compositionstart',()=>{composing=true;clearTimeout(handle);cancelPendingSearch();searchPending=true});
 input.addEventListener('compositionend',()=>{composing=false;schedule()});
 input.addEventListener('input',e=>{if(!composing&&!e.isComposing)schedule()});
 input.addEventListener('keydown',e=>{
  if(composing||e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(e.key==='Escape'&&input.value){e.preventDefault();input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));return}
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)schedule(true);return}
  if(e.key==='ArrowDown'&&!searchPending&&!searchFailed){const first=$('entries').querySelector('[data-open]');if(first){e.preventDefault();revealReadingNode(first,true)}}
 });
 $('search-retry').addEventListener('click',()=>{if(!composing){input.focus();schedule(true)}});
}
function install(){
 // Native toggle does not bubble; capture also handles keyboard and programmatic opening.
 for(const id of ['entries','semantic-preview-content'])$(id).addEventListener('toggle',hydrateEntryDisclosure,true);
for(let i=1;i<=10;i++){$('difficulty').insertAdjacentHTML('beforeend',`<option value="${i}">D${i} · ${['非常基础','基础','常用进阶','中等','中高','较难','高级','很难','罕见','极高难度'][i-1]}</option>`);$('frequency').insertAdjacentHTML('beforeend',`<option value="${i}">F${i} · ${['极高频','很高频','高频','较高频','中频','中低频','较低频','低频','很低频','罕见'][i-1]}</option>`);$('verbal').insertAdjacentHTML('beforeend',`<option value="${i}">Level ${i}</option>`)}
 for(const c of COLLECTION_CATEGORY){const opt=document.createElement('optgroup');opt.label=c.title;for(const g of COLLECTION_DEFS.filter(x=>x.category===c.id)){const o=document.createElement('option');o.value=g.id;o.textContent=g.title;opt.append(o)}$('group-filter').append(opt)}
 applyTheme(themeChoice);updateCollectionMode();$('audio-mode').value=audioMgr.getAudioMode();$('page-size').value=String(pageSize);$('show-chinese').checked=showZh;$('m-all').textContent=fmt(words.length);$('m-va').textContent=fmt(words.filter(w=>w.va).length);$('nav-n').textContent=(words.length/1000).toFixed(1)+'k';if($('lex-curated-count'))$('lex-curated-count').textContent=fmt(Object.keys(EDITORIAL.pairs).length);
 document.querySelectorAll('#nav button').forEach(b=>b.addEventListener('click',()=>{prepSection?.setPrepReturn(false);focusedWord=null;if(b.dataset.section!=='group-words'){$('group-filter').value='all';activeCollectionId='';}navigate(b.dataset.section)}));
 ['group-filter','origin','difficulty','frequency','verbal','pos','state','dialect-filter','study-focus','sort'].forEach(k=>$(k).addEventListener('change',()=>{focusedWord=null;cancelPendingSearch();searchFromInput(searchGeneration)}));
 installLibrarySearch();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)prepareSearchInIdle()});
 const filterBreakpoint=window.matchMedia?.('(max-width:680px)');
 const filterPreferences={wide:true,narrow:false};
 const filterLayout=()=>filterBreakpoint?.matches?'narrow':'wide';
 const setFilterExpanded=expanded=>{const panel=$('filters'),button=$('filters-button');if(!expanded&&panel.contains(document.activeElement))button.focus({preventScroll:true});panel.classList.toggle('hide',!expanded);button.setAttribute('aria-expanded',String(expanded));};
 setFilterExpanded(filterPreferences[filterLayout()]);
 filterBreakpoint?.addEventListener?.('change',()=>setFilterExpanded(filterPreferences[filterLayout()]));
 $('filters-button').addEventListener('click',()=>{const expanded=$('filters').classList.contains('hide');filterPreferences[filterLayout()]=expanded;setFilterExpanded(expanded);});$('scale-guide').addEventListener('click',()=>{navigate('insights');setTimeout(()=>$('scale-guide-panel').scrollIntoView({block:'start',behavior:'smooth'}),30)});
 $('pagination').addEventListener('click',e=>{if(searchPending||searchFailed)return;const b=e.target.closest('[data-page],[data-jump]');if(!b)return;const page=b.dataset.page?Number(b.dataset.page):Number($('page-jump')?.value);const max=Math.max(1,Math.ceil(filtered.length/pageSize));if(Number.isFinite(page)){const keyboard=e.detail===0;currentPage=Math.max(1,Math.min(max,Math.trunc(page)));expanded='';renderFilteredPage();const title=$('library-title');if(keyboard)title.focus({preventScroll:true});title.scrollIntoView({behavior:keyboard||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})}});
 $('pagination').addEventListener('keydown',e=>{if(e.target.id==='page-jump'&&e.key==='Enter'){e.preventDefault();$('pagination').querySelector('[data-jump]')?.click()}});
 $('page-size').addEventListener('change',e=>{pageSize=Number(e.target.value)||24;try{localStorage.setItem('lexicon-page-size',String(pageSize))}catch(err){}refreshLibraryPresentation(true)});
 document.querySelectorAll('[data-theme-choice]').forEach(b=>b.addEventListener('click',()=>applyTheme(b.dataset.themeChoice)));
 const mq=window.matchMedia?.('(prefers-color-scheme: dark)');mq?.addEventListener?.('change',()=>{if(themeChoice==='system')applyTheme('system')});
 $('analysis-scope').addEventListener('change',renderAnalysis);
 $('collection-catalog').addEventListener('click',e=>{const a=e.target.closest('[data-open-collection],[data-study-collection]');if(!a)return;const id=a.dataset.openCollection||a.dataset.studyCollection;if(a.dataset.studyCollection)startCollectionPractice(id);else openCollection(id)});
 $('collection-catalog').addEventListener('keydown',e=>{const card=e.target.closest('.collection-tile[data-open-collection]');if(!card||e.target!==card||!['Enter',' '].includes(e.key))return;e.preventDefault();openCollection(card.dataset.openCollection)});
 document.querySelectorAll('[data-collection-mode]').forEach(b=>b.addEventListener('click',()=>setCollectionMode(b.dataset.collectionMode==='new')));
 $('audio-mode').addEventListener('change',e=>{audioMgr.setAudioMode(e.target.value);toast(audioMgr.getAudioMode()==='speech'?'使用浏览器英语朗读':'在线录音优先 · 查询超时将快速回退朗读');});
 $('collection-back').addEventListener('click',()=>{activeCollectionId='';$('group-filter').value='all';navigate('collections')});
 $('collection-practice').addEventListener('click',()=>{if(activeCollectionId)startCollectionPractice(activeCollectionId)});
 $('correlation-heatmap').addEventListener('click',e=>{const b=e.target.closest('[data-d][data-f]');if(!b)return;['origin','difficulty','frequency','verbal','pos','state'].forEach(k=>$(k).value='all');$('difficulty').value=b.dataset.d;$('frequency').value=b.dataset.f;$('sort').value='diff-asc';$('search').value='';navigate('all')});
 let resizeTimer=0;window.addEventListener('resize',()=>{if(section==='analysis'){clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>drawScatter(getAnalysisWords()),150)}});

 $('show-chinese').addEventListener('change',e=>{showZh=!!e.target.checked;try{localStorage.setItem('lexicon-show-zh',String(showZh))}catch(err){}refreshLibraryPresentation(false);if(section==='study')renderCard()});
 $('list-view').addEventListener('click',()=>{layout='list';try{localStorage.setItem('lexicon-layout-v14',layout)}catch(e){}refreshLibraryPresentation(false)});
 $('grid-view').addEventListener('click',()=>{layout='grid';try{localStorage.setItem('lexicon-layout-v14',layout)}catch(e){}refreshLibraryPresentation(false)});
 $('entries').addEventListener('click',e=>{
  if(searchPending||searchFailed)return;
  if(e.target.closest('[data-reset-keyword]')){const input=$('search');input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();return;}
  if(e.target.closest('[data-reset-search]')){resetFilters();$('search').focus();return;}
  const a=e.target.closest('[data-star],[data-known],[data-speak],[data-open],[data-review],[data-related-word],[data-open-root]');if(!a){const header=e.target.closest('[data-entry-header]');if(header&&!e.target.closest('button,a,input,select,textarea,summary,[contenteditable]')&&!window.getSelection()?.toString())toggleVisibleWord(header.dataset.entryHeader);return;}
  if(a.dataset.openRoot){openRoot(a.dataset.openRoot);return}
  if(a.dataset.relatedWord){openLinkedWord(a.dataset.relatedWord);return}
  if(a.dataset.star)mark(a.dataset.star,'star');
  else if(a.dataset.known)mark(a.dataset.known,'known');
  else if(a.dataset.speak)speak(a.dataset.speak,a.dataset.accent||'us');
  else if(a.dataset.review){if(mark(a.dataset.review,'review'))toast('已加入明日复习')}
  else if(a.dataset.open)toggleVisibleWord(a.dataset.open)
});
 rootsSection.installRoots();
  $('flash').addEventListener('click',flip);$('flash').addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)flip()}else if(/^[1-4]$/.test(e.key)&&revealed){e.preventDefault();if(!e.repeat)grade(+e.key-1)}});
 for(const id of ['practice-scope','practice-direction','practice-new-limit','practice-task-filter']){const el=$(id);try{const saved=localStorage.getItem('lexicon-'+id);if(saved&&saved!=='context'&&Array.from(el.options).some(o=>o.value===saved))el.value=saved;else if(id==='practice-new-limit')el.value='5'}catch(e){if(id==='practice-new-limit')el.value='5'}el.addEventListener('change',()=>{if(!acceptStudySetting(id))return;try{localStorage.setItem('lexicon-'+id,el.value==='context'?'default':el.value)}catch(e){}if(id==='practice-scope'&&el.value!=='context'){readingReview=false;$('reading-study-return').classList.add('hidden');$('atlas-study-banner').classList.add('hidden');atlasPracticeSet=null;atlasPracticeName='';practiceCollectionId='';el.querySelector('[value="context"]').disabled=true}startStudy(true)})}
 $('newdeck').addEventListener('click',()=>{if(confirmStudyRestart())startStudy(true)});$('practice-speak').addEventListener('click',()=>{let w=studyDeck[studyIndex];if(w&&(practiceMode!=='production'||revealed))speak(w.word)});
if($('practice-speak-uk'))$('practice-speak-uk').addEventListener('click',()=>{let w=studyDeck[studyIndex];if(w&&(practiceMode!=='production'||revealed))speak(w.word,'uk')});
if($('practice-open-entry'))$('practice-open-entry').addEventListener('click',()=>{let w=studyDeck[studyIndex];if(w&&(revealed||practiceMode!=='production'))openLinkedWord(w.word)});
 document.querySelectorAll('[data-grade]').forEach(b=>b.addEventListener('click',()=>grade(Number(b.dataset.grade))));
 document.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229||e.target.closest('input,select,textarea'))return;if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,a,summary,[role=button],[contenteditable]'))return;if(e.key===' '&&section==='study'){e.preventDefault();if(!e.repeat)flip()}else if(!e.repeat&&/^[1-4]$/.test(e.key)&&section==='study'&&revealed){e.preventDefault();grade(+e.key-1)}else if(!e.repeat&&e.key.toLowerCase()==='s'&&section==='study'){const w=studyDeck[studyIndex];if(w&&(practiceMode!=='production'||revealed)){e.preventDefault();speak(w.word)}}});
 $('export-csv').addEventListener('click',csv);$('export-all').addEventListener('click',()=>{dl('Lexicon-dictionary.json',JSON.stringify({name:'Lexicon vocabulary',count:words.length,words},null,1),'application/json;charset=utf-8');toast('已导出完整词库 JSON')});
 $('clear-filters').addEventListener('click',resetFilters);
 const recordObject=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const safeRecords=(obj,keys=null)=>{if(!recordObject(obj))throw Error('invalid progress');const out=Object.create(null);for(const [key,value] of Object.entries(obj)){if(key==='__proto__'||key==='constructor'||key==='prototype'||(keys&&!keys.has(key)))continue;if(!recordObject(value))throw Error('invalid record');out[key]=Object.fromEntries(Object.entries(value).filter(([k,v])=>!['__proto__','constructor','prototype'].includes(k)&&['string','number','boolean'].includes(typeof v)&&!(typeof v==='number'&&!Number.isFinite(v))))}return out};
 // Snapshot only successfully persisted data, not stale in-memory copies.
 const captureArchive=()=>{const keys=['lexicon-progress-v2','lexicon-learner-progress-v19',precisionStoreKey,V21_RECALL_KEY,READING_KEY,SENSE_KEY,EXPRESSION_KEY,HISTORY_KEY,CONTEXT_EVENT_KEY,RELATION_STUDY_KEY,...effortBackupKeys(),COMPARISON_PROGRESS_KEY],raw=keys.map(k=>localStorage.getItem(k)),v=raw.slice(0,10).map((x,i)=>JSON.parse(x??(i===7||i===8?'[]':'{}')));const snapshot={app:'Lexicon',version:13,exportedAt:new Date().toISOString(),progress:safeRecords(v[0],lookup),modules:{learner:safeRecords(v[1]),context:safeRecords(v[2]),recall:safeRecords(v[3]),reading:safeRecords(v[4],readingKeys),senses:sanitizeSenseRecords(v[5]),senseExpressions:sanitizeSenseRecords(v[6],'expression'),relationStudy:sanitizeRelationStudy(v[9]),effort:effortBackupFromRaw(raw.slice(10,-1)),comparison:sanitizeComparisonProgress(JSON.parse(raw.at(-1)||'{}'))},studyHistory:sanitizeHistory(v[7]),contextEvents:sanitizeContextEvents(v[8])};if(keys.some((k,i)=>localStorage.getItem(k)!==raw[i]))throw Error('保存期间学习数据发生变化，请重试');return snapshot;};
 installArchives(captureArchive);installLedger();installLongProfile();installDelayedTransferBatch();
 $('export-progress').addEventListener('click',()=>{try{const snapshot=captureArchive();dl('Lexicon-progress.json',JSON.stringify(snapshot),'application/json;charset=utf-8');toast('已导出已保存的学习记录与投入日志。');}catch(e){toast('无法导出完整快照：本机数据读取或校验失败。原数据未改变。');}});
 $('export-progress').textContent='导出学习记录与投入';$('import-progress').textContent='导入学习记录与投入';
 $('export-progress').closest('.actions').insertAdjacentHTML('beforebegin','<p class="text-sub text-sm mt-2">备份包含已保存的成绩、滚动历史、辨析语境题记录、三类投入日志及个人耗时样本。未保存的当前练习不包含；长期事件库仍单独导出。旧备份缺少投入字段时保留本机投入。</p>');
 $('import-progress').addEventListener('click',()=>{if(!comparisonImportBlocked())$('progress-file').click();});$('progress-file').addEventListener('change',async e=>{try{const file=e.target.files[0];if(!file)return;if(comparisonImportBlocked())return;if(readingEffortSession){toast('请先结束正文计时，再导入学习记录。');return;}if(file.size>32*1024*1024)throw Error('file too large');const o=JSON.parse(await file.text());if(!o||typeof o!=='object'||Array.isArray(o)||(o.app!==undefined&&o.app!=='Lexicon')||(o.version!==undefined&&(!Number.isInteger(o.version)||o.version<1||o.version>13)))throw Error('invalid backup header');const next=safeRecords(o.progress,lookup);const modules=o.modules;if(modules&&!recordObject(modules))throw Error('invalid modules');const learner=modules?.learner!==undefined?safeRecords(modules.learner):null,context=modules?.context!==undefined?safeRecords(modules.context):null,recall=modules?.recall!==undefined?safeRecords(modules.recall):null,reading=modules?.reading!==undefined?safeRecords(modules.reading,readingKeys):null,senses=modules?.senses!==undefined?sanitizeSenseRecords(modules.senses):null,expressions=modules?.senseExpressions!==undefined?sanitizeSenseRecords(modules.senseExpressions,'expression'):null,relations=modules?.relationStudy!==undefined?sanitizeRelationStudy(modules.relationStudy):null;const effort=modules?.effort!==undefined?sanitizeEffortBackup(modules.effort):null;const comparison=modules?.comparison!==undefined?sanitizeComparisonProgress(modules.comparison):null;if(o.version===13&&!effort)throw Error('missing effort group');const history=o.studyHistory===undefined?[]:sanitizeHistory(o.studyHistory),events=o.contextEvents===undefined?[]:sanitizeContextEvents(o.contextEvents);if(!confirm('导入将替换词汇学习记录及备份中包含的专项练习记录；旧备份没有学习历史或语境事件时将清空对应本地历史。'+(effort?'本机投入日志、个人耗时样本及累计预算开关也将被替换。':'备份没有投入字段，保留本机投入日志与计时设置。')+(comparison?'辨析语境练习记录也将被替换。':'备份没有辨析记录，保留本机辨析记录。')+' 建议先导出当前备份。确定继续？'))return;const writes=[[HISTORY_KEY,history],[CONTEXT_EVENT_KEY,events],['lexicon-progress-v2',next],...(learner?[['lexicon-learner-progress-v19',learner]]:[]),...(context?[[precisionStoreKey,context]]:[]),...(recall?[[V21_RECALL_KEY,recall]]:[]),...(reading?[[READING_KEY,reading]]:[]),...(senses?[[SENSE_KEY,senses]]:[]),...(expressions?[[EXPRESSION_KEY,expressions]]:[]),...(relations?[[RELATION_STUDY_KEY,relations]]:[]),...(effort?effortBackupWrites(effort):[]),...(comparison?[[COMPARISON_PROGRESS_KEY,comparison]]:[])];if(readingEffortSession){toast('请先结束正文计时，再导入学习记录。');return;}if(comparisonImportBlocked())return;await comparisonWithWriteLock(()=>{if(comparisonImportBlocked()||readingEffortSession)return;const old=writes.map(([k])=>[k,localStorage.getItem(k)]);let written=0;try{for(const [k,v] of writes){if(localStorage.getItem(k)!==old[written][1])throw Error('concurrent backup change');localStorage.setItem(k,backupWriteValue(k,v));written++}if(writes.some(([k,v])=>localStorage.getItem(k)!==backupWriteValue(k,v)))throw Error('concurrent backup change');}catch(err){let incomplete=false;for(let i=written-1;i>=0;i--){const [k,v]=old[i];try{if(localStorage.getItem(k)!==backupWriteValue(k,writes[i][1])){incomplete=true;continue;}if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){incomplete=true;console.warn('Progress rollback failed',k,e)}}if(incomplete)throw Error('backup rollback incomplete');throw err}progress=next;studyHistory=rememberJournal(HISTORY_KEY,JSON.stringify(history),history);contextEvents=rememberJournal(CONTEXT_EVENT_KEY,JSON.stringify(events),events);contextEventError=false;historyReset();historyStorageError=false;if(effort){for(const k of effortBackupKeys())journalCache.delete(k);effortOptIn=effort.cumulative;effortWriteError=false;}if(learner)learnProgress=learner;if(context)precisionProgress=context;if(recall)v21RecallProgress=recall;if(reading)readingProgress=reading;if(senses)senseProgress=senses;if(expressions)expressionProgress=expressions;if(relations||effort){interruptRelationTiming();interruptMigrationEffort();interruptTransferTiming();relationTransferSession=null;relationBatch=null;}if(relations){relationStudyRaw=undefined;relationStudyCache=undefined;senseRelationDrillSession.clear();relationExpressionSession.clear();}senseSummary();if(section==='senses')renderSensePage();if(section==='reading')renderReading();if(section==='study')startStudy(true);if(section==='review')renderReviewOverview();if(section==='semantics')contrastFilter();refreshMetrics();report();if(! $('library').classList.contains('hidden'))render(false);toast('学习记录已恢复')});}catch(err){toast(err.message==='backup rollback incomplete'?'恢复失败且回滚不完整：请停止学习并从外部备份恢复。':'无法恢复学习记录：文件格式或本地存储异常')}finally{e.target.value=''}});

 refreshMetrics();render();initBilingual();}

/* v44: navigation through currently visible words; never discards filters or study progress. */
(function(){const host=document.getElementById('entries');if(!host)return;
 host.addEventListener('click',e=>{const target=e.target.closest('[data-entry-step]');if(!target||target.disabled||searchPending||searchFailed)return;
 e.preventDefault();e.stopPropagation();
 const card=target.closest('.entry');if(!card)return;
 const index=filtered.findIndex(w=>w.word===card.dataset.entryWord);
 const nextIndex=index+Number(target.dataset.entryStep),next=filtered[nextIndex];
 if(index<0||!next)return;const word=next.word;
 const nextPage=Math.floor(nextIndex/pageSize)+1;if(nextPage===currentPage&&expandVisibleWord(word)){}else{currentPage=nextPage;expanded=word;renderFilteredPage()};
 const active=[...host.querySelectorAll('.entry[data-entry-word]')].find(el=>el.dataset.entryWord===word);
 if(active){const button=active.querySelector(`[data-entry-step="${target.dataset.entryStep}"]:not(:disabled)`)||active.querySelector('.expand-toggle');revealReadingNode(button||active,!!button,true)}
 },true);
})();


// Reviewed edition takes precedence over historical inline teaching notes.
Object.setPrototypeOf(SENSE_GLANCE,null);Object.setPrototypeOf(V30_USAGE_EXAMPLES,null);Object.setPrototypeOf(USAGE_NOTES,null);Object.setPrototypeOf(LEX40_CONTRASTS,null);
Object.assign(V30_USAGE_EXAMPLES,EDITORIAL.usage_examples);
const contrastKey=g=>[...g.words].sort().join('|');
const byWord=new Map();for(const guide of EDITORIAL.contrast_guides){for(const word of guide.words){const a=byWord.get(word)||[];a.push(guide);byWord.set(word,a)}}
for(const [word,guides] of byWord){const seen=new Set();LEX40_CONTRASTS[word]=[...guides,...(LEX40_CONTRASTS[word]||[])].filter(g=>{const k=contrastKey(g);if(seen.has(k))return false;seen.add(k);return true})}

audioMgr = createAudioManager({ toast });
audioMgr.installPrefetchListener();
dialectSection = createDialectSection({ rows: DIALECT_ROWS, $, lookup, normalizeQuery, escapeHTML, openLinkedWord });
prepSection = createPrepositionsSection({ data: PREPOSITIONS_DATA, $, lookup, normalizeQuery, escapeHTML, navigate, openLinkedWord });
collectionsSection = createCollectionsSection({
  words, $, fmt, escapeHTML,
  COLLECTION_CATEGORY, COLLECTION_DEFS, COLLECTION_PREVIOUS, collectionById, groupCount,
  getOnlyNew: () => onlyNew,
  setOnlyNew: v => { onlyNew = v; },
  getActiveCollectionId: () => activeCollectionId,
  setActiveCollectionId: (id, autoOpen = false) => { activeCollectionId = id; if (autoOpen) autoOpenCollectionWord = true; },
  getSection: () => section,
  renderLibrary: () => render(),
  navigate,
  confirmStudyRestart,
  onStartCollectionPractice: id => {
    readingReview = false;
    activeCollectionId = id;
    atlasPracticeSet = null;
    atlasPracticeName = '';
    practiceCollectionId = id;
  }
});
rootsSection = createRootsSection({
  ROOT_GROUPS, ROOT_GUIDES, MORPH_CASES, EDITORIAL, lookup, rootMembers, rootsByWord, rootKind, rootOrigin,
  $, fmt, escapeHTML, normalizeQuery,
  getSection: () => section,
  navigate,
  revealReadingNode,
  semanticOpenInline,
  confirmStudyRestart,
  onStartRootStudy: (id, members) => {
    readingReview = false;
    atlasPracticeSet = new Set(members);
    atlasPracticeName = '词根 ' + id;
    practiceCollectionId = '';
    $('atlas-study-label').textContent = '词根：' + id;
    $('atlas-study-banner').classList.remove('hidden');
    navigate('study', false, '', true);
  },
  onExploreRoot: (id, members) => {
    atlasBrowseSet = new Set(members);
    focusedWord = null;
    $('search').value = '';
    $('group-filter').value = 'all';
    ['origin', 'difficulty', 'frequency', 'verbal', 'pos', 'state'].forEach(k => ($(k).value = 'all'));
    $('atlas-scope-label').textContent = '词根组：' + id + ' · ' + atlasBrowseSet.size + ' 词';
    $('atlas-scope-bar').classList.remove('hidden');
    navigate('all');
    render();
  },
  onClearRootBrowse: () => {
    atlasBrowseSet = null;
    $('atlas-scope-bar').classList.add('hidden');
  }
});
searchEngine = createSearchEngine({
  words, lookup, EDITORIAL, SENSE_GLANCE, V30_USAGE_EXAMPLES, USAGE_NOTES,
  dialectByWord, dialectFor, dialectText, bestScore, escapeHTML
});
analyticsSection = createAnalyticsSection({
  words, EDITORIAL, getP, $, fmt,
  onFilterExam: action => {
    if (action.origin) {
      navigate(action.origin === 'core' ? 'core' : action.origin === 'va' ? 'va' : 'all');
    } else if (action.group) {
      openCollection(action.group);
    }
  },
  onFilterFreq: band => {
    ['origin', 'difficulty', 'frequency', 'verbal', 'pos', 'state', 'group-filter'].forEach(k => rootSyncSelect(k, 'all'));
    rootSyncSelect('frequency', String(band));
    rootSyncSelect('sort', 'freq-asc');
    $('search').value = '';
    navigate('all');
  }
});
reportSection = createReportSection({
  words, FLIMIT, $, fmt, getP,
  getSection: () => section,
  getFiltered: () => filtered,
  dialectMainSpelling, dialectTypes, toast
});
storageMgr = createStorageManager({
  $, fmt, dl, navigate, backupEventCount, sanitizeEffortBackup,
  sanitizeContextEvents, sanitizeHistory, historyItem, refreshJournals,
  getContextEvents: () => contextEvents,
  getStudyHistory: () => studyHistory,
  PROFILE_LABELS, PROFILE_RESULTS
});
const installDialect = () => dialectSection.installDialect();
const installPrepositions = () => prepSection.installPrepositions();
install();installSenses();installWordPaths();installReviewOverview();installReviewQuick();installTargetedBoosts();installReading();installDialect();installLearner();precisionInstall();v21Install();installPrepositions();installSemantic();installAtlas();installSemanticPreview();enhanceSelects();installSearchClarity({ $, getSection: () => section, clearActiveCollection: () => { activeCollectionId = ''; }, navigate, resetFilters });
installCuratedFilter({
  getOnlyCurated: () => lexOnlyCurated,
  setOnlyCurated: v => { focusedWord = null; lexOnlyCurated = v; },
  curatedCount: Object.keys(EDITORIAL.pairs).length,
  onChange: () => { cancelPendingSearch(); searchFromInput(searchGeneration); }
});
installSearchClear();
installQueryUtilities();prepareSearchInIdle();
try {
  const qm = reviewQueueMetrics();
  const dueTotal = Object.values(qm).reduce((a, b) => a + b.due, 0);
  const db = $('nav-due-badge');
  if (db) { db.textContent = fmt(dueTotal); db.classList.toggle('hidden', !dueTotal); }
} catch (_) {}
initChrome({
  getWords: () => words,
  getCuratedPair: w => SENSE_GLANCE[w],
  onJumpWord: w => openLinkedWord(w),
  onJumpSection: s => { prepSection?.setPrepReturn(false); focusedWord = null; if (s !== 'group-words') { $('group-filter').value = 'all'; activeCollectionId = ''; } navigate(s); }
});


})().catch(err=>{
 const el=document.getElementById('entries')||document.body;
 const message=document.createElement('p');
 message.style.cssText='font:14px/1.8 sans-serif;color:#9e3c3c;padding:1.5rem';
 const bootErr = document.getElementById('lex-boot-state'); if (bootErr) bootErr.remove(); message.className='lex-boot-error'; message.textContent='词库初始化失败：'+(err&&err.message?err.message:String(err));
 el.prepend(message);
 console.error('Lexicon initialization error',err);
});



