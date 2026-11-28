# v272 — Complete academic phrase-production coverage

- Add 56 optional phrase exercises and 112 delayed prompts in 14 existing academic first-study courses. All 120 academic targets now have one immediate and two delayed contexts. No new lessons or target words; preserve existing course IDs, passages, cloze, semantic and production questions, and scheduling fields.
- Reuse the course-local delayed recall, daily plan and existing scoring; no data migration. Incremental base: v271. Predefined matching is not unrestricted English assessment.

# v271 — Natural-science phrase production and real browser offline checks

- Add 32 optional phrase-production items and 64 delayed prompts for eight existing academic courses (radiation, ecology, optics, aquatic science, geology, astronomy, electronics and materials). Academic expression coverage grows to 64/120; previous course IDs, cloze questions, semantic questions and production data are preserved.
- Reuse the existing course-local delayed recall and global schedule; no new scoring or storage schema. Test the served PWA with real Chromium storage and service-worker offline reload in addition to standalone regression.

# v270 — Historical academic phrase production and course-scoped delayed recall

- Add 24 immediate phrase-production prompts and 48 delayed contexts for six existing academic first-study courses (mathematics, phonetics, geometry, quantitative reasoning and syntax). No new target headwords or lessons; all prior prompts, IDs, answers and scheduling fields preserved.
- Introduce a course-local delayed recall summary and launch button. It filters the existing due queue to the current lesson and returns focus to the lesson when exiting. Global mixed recall and daily budget rules remain unchanged.
- Historical cloze completion is unchanged; new production exercises remain optional and begin with no evidence. Submitting, hinting or revealing enrolls an eligible prompt under the existing schedule. Predefined answer matching is not a free-expression grade. No migration of existing progress required; use the v269 incremental base.

# v269 — Spatial transformations, speech and expression

- Add 8 TOEFL headwords, 12 bilingual readings, 56 cloze and 16 semantic questions.
- Add 8 immediate phrase-production exercises with 16 alternate delayed contexts; reuse existing grading and scheduling.
- Clarify that phrase matching without the extra target-word hint still uses a sentence frame and translation/concept cue. Existing progress keys and course data remain unchanged.

## v265 — mathematical reasoning, speech sounds, and indexed directory search

- Add eight locally tagged TOEFL headwords (logic, proposition, algebra, notation, linguistic, vowel, consonant, phonetics), ten topic readings and two cross-topic readings, 56 fill-ins and 16 semantic questions. Existing lessons and stems unchanged.
- Build lazy exact-word postings for target/recap/assigned searches, choose the smallest posting list for multiword queries and directly address numeric course numbers. Preserve original ordering, query normalization, all filters, live progress, and sorting; no new persisted data.
- Add reproducible local frequency-band inventory and editorial candidate queue in `scripts/coverage_plan_v265.py` and `docs/coverage-plan-v265.json`; not an exam syllabus or a new personal study plan.
- Existing course IDs, data storage and study evidence are compatible; no migration is required. The v264 archive remains the incremental update base.

## v264 — water resources, terrain, and evidence calculation

- Add eight locally tagged TOEFL headwords (drought, reservoir, irrigation, runoff, terrain, slope, drainage, basin), ten topic readings and two cross-topic readings, 56 fill-ins and 16 semantic questions. Existing lessons and stems unchanged.
- Reuse normalized keys for immutable editorial question objects in the event index and context snapshot. Compute cue counts from saved lesson records rather than scanning the entire course catalogue. Unknown lesson IDs are ignored, live results and time-dependent evidence are not cached. No new storage or grade migration.
- v263 next-step shortcuts use the existing plan and target weak linked senses; these remain unchanged.

## v262 — targeted auxiliary practice and atmospheric science

- Add four local TOEFL headwords (atmosphere, pressure, humidity, condensation), five topic readings and one 246-word cross-topic reading. Add 28 fill-ins (4 first, 24 recap) and 8 semantic questions. Existing lessons, stems, dictionary and prior editorial entries unchanged.
- Auxiliary recognition and phrase recall now offer a targeted retry of unmatched sense IDs, using the next available variant. Recognition retains all distractors. After recognition, enter expression recall for that round's sense IDs. Full round remains available; revealing expressions marks all items for optional retry, not as errors or grades.
- No new storage or formal grading. Retry history is ephemeral and resets when leaving the panel or choosing a full round.

# v261 — 义项表达回忆

20 个词、46 个义项新增独立语境表达题，另复用 111 条现有义项表达题。通过同词异义训练在辨义与表达回忆间切换，支持完整词组匹配、参考表达、搭配框架、换组。辅助练习不更新正式成绩、复习间隔或学习记录；切换模式开启新组，不保存草稿。保留所有历史课程、题干和义项记录，原有存储无需迁移。

# v260 — 同词异义对比

新增 4 篇双语阅读、8 个既有词的阅读义项与 16 个精确题干；多义词语境阅读共 12 篇。20 个词支持同屏辨义对比，使用已关联阅读题干，提交后显示解释；不改变正式成绩、复习间隔或学习记录。全部历史课程、题干、词典和义项关联保留。

# v259 — 2026-11-27

- Add eight bilingual sense-context readings (32 recap prompts, 16 previously unrepresented independent senses).
- New directory shortcut for the dedicated track; exact sense links use the existing independent reading evidence.
- Existing lessons, prompts, grades and dictionary unchanged; no storage migration required.

## v258 — Bidirectional sense evidence

- Review 31 additional words and 160 exact reading stems; 46 words, 69 groups, 237 stems total.
- Independent sense cards show separate reading evidence and a live pending same-sense reading link; unrepresented senses remain unlinked.
- Correct three English clues (constant, proof, withdraw) plus the corresponding Chinese cues and collocations in four question records; no question identity, score, or storage migration changes.

## v257 — 义项与阅读证据

- 首批 15 个词、32 个阅读义项、77 条不同题干的明确关联；其中 15 组对应现有独立义项 ID。
- 在阅读词义卡按义项显示最近有效题干结果及线索分类，提供同义项未完成填空入口和保守的线索建议。
- 历史复现沿用实际旧题干，不将作答归属到新版文章的不同义项；重复题干去重。
- 不改变课程、原词典、题目、历史学习记录或独立义项调度；建议不自动切换模式。
- 本轮未增加新词；关联为首批精选，不是完整词典义项体系。

## v256 · 首学线索证据

- 修正全量语境证据概览误将数组下标传为时间戳的问题，统一采用同一个实际时间。
- 本次不新增词汇或修改教学题干；1,012 课与词典数据保持不变。
- 首学填空记录页面会话中渲染过的最强线索（中文 > 英文 > 仅语境），不记录是否实际看过提示。普通复现与跨课复现的旧规则不变。
- 答对时保存可选标量 `fcueN`，作答事件保留 `cue`；历史缺失字段保持未分类，评分、闪卡到期规则、草稿结构不变。
- 当前页面内跨课切换保留最强线索；刷新开始新会话，无法推断之前的暴露或外部帮助。较早版本可能在导入事件时丢弃首学线索分类。

## v255 — Exact first-cloze clues and course lookup

- Quality-focused release: no added target words or lessons. All 348 missing first-cloze English clues are now keyed to their original stems (319 existing recap clues reused, 29 explicitly revised). All 1,212 first questions have exact clue associations; 5,101 recap occurrences and all previous clues, lessons, IDs and exercise stems are unchanged. The change inventory is `docs/first-clues-v255.json` in QA; this is editorial comparison, not independent linguistic review.
- First-cloze display supports Chinese, English and context-only modes, with Chinese as default. The separate `lexicon-reading-first-cue-v1` preference does not record hint strength or change grading. Focus recall retains the selected first-cloze cue; recap cue behavior is unchanged.
- Course search supports keyword matching (old default), exact assigned headwords, exact first-study headwords and exact recap headwords. Exact matching applies to explicitly assigned words, not incidental words in the passage. Multiple tokens use AND matching. The word card's course-search action clears existing directory filters and finds all assigned occurrences without navigating away or modifying progress. Clear search preserves scope; reset restores all defaults.
- Upgrade from v254 by exporting a study backup, preserving the original origin and overlaying the v255 update. No change to learning/draft schema. Older versioned editorial assets may remain unused. Windows execution and native installed PWA behavior require host verification.

## v254 — Contextual reading and engineering science

- 8 locally TOEFL-tagged targets, 12 bilingual readings (including two interdisciplinary bridge readings), 56 contextual cloze exercises, and 16 semantic questions. 1,012 lessons, 1,212 unique targets and 5,101 recap occurrences. Existing 1,000 lessons, raw dictionary and historical editorial records retained.
- Optional paragraph-level translations preserve English DOM nodes, word anchors and study records. Full translation and paragraph translation are mutually exclusive. Display preference is separate from study storage; individual opened paragraphs reset on lesson changes.
- Reading word cards show the lesson cue, exact question-specific English clue when available, and collocation before the expandable general dictionary sense, POS and examples. This avoids conflating context-specific senses with general dictionary definitions. Older first questions without exact English clues retain their original Chinese cues.
- Structural audit covers all lessons, bilingual paragraph pairs, first and recap questions, semantic questions, production answers and track references. 348 historical first questions lack exact English clues; three titles are duplicated across distinct IDs. This is not a linguistic review.
- Upgrade from v253 by exporting a study backup, preserving the original origin and overlaying the v254 update. No change to learning/draft record schemas. Paragraph preference has a separate localStorage key. Older versioned editorial assets may remain unused. Windows execution and native installed PWA behavior require host verification.

## v251 — 2026-11-27

- Add 8 locally tagged TOEFL target words, 12 academic readings (including two 312-word interdisciplinary articles), 56 contextual fill-ins and 16 semantic questions.
- Linked reading supports multi-level back navigation; each frame stores only unsubmitted fill-in text, source stem, translation and open panel states in page memory. Ordinary course selection clears the path. Reloading does not restore drafts.
- Follow-up recommendation: among currently unfinished linked courses, minimize the number of recap words without latest correct evidence, then maximize overlap with the current source, then choose earlier curriculum order. Original list remains in curriculum order. This heuristic does not measure mastery or replace spaced-repetition scheduling.
- Existing lesson IDs, progress schema and base dictionaries remain unchanged.

## v250

- 8 cognitive-science targets, 12 connected readings, 48 recap occurrences, 16 semantic exercises.
- Optional bidirectional reading links; linked return restores origin cloze drafts and translation in memory only.
- No learning-record schema change. Ordinary navigation or reload discards unsent drafts; only the immediate linked return is supported.

## v249 — Historical and economic reading; prerequisite links

- Eight new locally TOEFL-tagged targets, ten connected bilingual readings and two cross-topic bridge readings (251 and 242 words); 56 cloze and 16 meaning-choice questions. Local TOEFL coverage is 700/6,682; VA stays 500/500. Neither measure is mastery or an official syllabus.
- Optional prerequisite panel groups each assigned recap word by its original lesson, displays existing context evidence, and links to that lesson with a temporary return action. It never writes study evidence or locks a lesson. Navigation behaves like ordinary course selection and does not preserve unsubmitted draft answers.
- All 940 prior lessons, existing editorial entries, raw dictionary and learning storage schema are preserved. Export a backup, keep the same origin, overlay the v248→v249 update and reload. The older versioned editorial file may remain unused.
- Verified in Chromium with simulated storage: actual new answers, complete directory traversal, prerequisite links and state, long passage layouts and 108 sampled directory filter combinations. The full 2,160-case matrix timed out and is not claimed as passed. Other historical suites were not rerun. Native PWA installation/persistence and Windows execution need host verification. New linguistic content has not received independent human review.

## v248 — Social sciences and reader display

- Eight new locally TOEFL-tagged targets, ten connected bilingual readings and two cross-topic bridge readings (246 and 250 words); 56 cloze and 16 meaning-choice exercises. The local TOEFL inventory now covers 692/6,682 exact headwords; local VA remains 500/500. This is course coverage, not mastery or an official test syllabus.
- Independent three-level passage font size; preference stored as `lexicon-reading-size-v1`. Translation controls above and below the passage stay in sync; translation is directly below the passage. Existing study evidence is unaffected.
- All 928 prior lesson IDs, raw dictionary and existing editorial entries are preserved. Export a backup before updating, keep the same origin, overlay the v247→v248 package and reload. The older versioned editorial file may remain unused; do not delete browser study data.
- See the separately supplied QA package for tests and limitations. Native PWA installation, persistence and Windows execution need host verification.

## v246 — Academic integrated reading

- Added 12 locally TOEFL-tagged headwords, three original reading sequences (15 bilingual passages), 60 cloze items and 24 meaning/context choices. VA remains 500/500.
- New directory shortcut and track: 学术综合阅读. Activating it clears other filters; activating again returns to the unfiltered directory without changing the open lesson or learning records.
- Existing 901 lesson IDs, editorial records, base word data and progress storage schema are preserved. Local source coverage is not an official exam syllabus or personal mastery measure.
- Update by overlaying the v245→v246 archive onto v245, then reload. Older curated JSON may remain on disk but is not in the v246 cache or runtime manifest.

## v243 · VA Level 9 complete and course ordering

- 21 additional targets, 15 bilingual micro-context lessons (three first-learning groups and twelve review groups), 21 initial cloze, 84 review cloze, 42 meaning-choice questions. Local VA Levels 1–9 are now 50/50 each; 453/500 in total. Coverage is not mastery. The material uses micro-contexts rather than continuous long articles.
- Course directory supports original order, newest first, shortest first and longest first. Length ties retain original order. Sorting resets the result page without changing study progress; reset restores the default order. Existing pagination, search and theme controls are reused. The directory filter grid adapts to available width, keeping the longer track field full-width and pairing shorter fields.
- Historical editorial data, lesson IDs, raw dictionary and storage keys remain unchanged. Back up progress before overlaying the v242 update and keep the same origin. Old versioned editorial files may remain unused. Real browser PWA installation/persistence and Windows execution need host verification.

## v242 · VA Level 9 and indexed evidence

- Added 20 targets and 20 micro-context lessons. Local VA coverage 432/500. Added directory page jump and reused word/context indices for evidence queries; separated QA logs from runtime archives.

## v241 · VA Level 8 and paginated course directory

- Completed local VA Level 8: 35 targets, seven themed first-learning sets and 28 review sets; 35 initial cloze, 140 review cloze, 70 semantic items. These are bilingual micro-context sets, not long contiguous readings.
- Course directory now shows at most 20 lessons per page, with synchronized top/bottom navigation, course-type filter, search clear and explicit current-lesson location. Search corpus is precomputed, unchanged result HTML retains its DOM nodes. Filters do not change the active lesson or study history.
- Preserves historical lesson IDs, dictionary data, and progress storage keys. Existing v240 installations may overlay the update; the old editorial JSON can remain harmlessly unused.
- Verification scripts and reports accompany the release; native offline behavior depends on the actual browser/host.

## v240 — 完成 VA Level 7；词表浏览精修

- 32 个新增目标词，8 组首学微情境与 32 组复现微情境（每组 4 个双语短段），32 道首学填空、128 道复现填空、64 道释义选择。总计 1013 个目标词、786 课、4177 个复现出现项；本地 VA Level 1–7 各 50/50，总计 377/500。微情境不是连续长文，教学覆盖不等同于掌握率。
- 词表覆盖面板提供首个未完成 VA 等级快捷入口（清空旧的搜索及证据过滤，按 COCA 排序）；搜索框沿用统一样式并提供清空及焦点恢复；每页 15/30/50 词头可选，切换时回到第一页；重置恢复默认分页数量。这些浏览操作不写入学习记录。
- 保持 v239 的历史 746 课、旧词义数据、原始词库及学习记录结构不变。更新前建议导出学习备份；保持同一目录、同一浏览器 origin 覆盖更新包。旧的版本化数据文件可保留（不再加载），勿清理浏览器学习数据。PWA 缓存版本 v240。

## v239 — 完成 VA Level 6；词表浏览与学习证据

- 16 个新增目标词，4 组首学微情境 + 16 组复现微情境（每组 4 个双语短段），16 道首学填空、64 道复现填空、32 道释义选择。总计 981 个目标词、746 课、4049 个复现出现项；本地 VA Level 1–6 各 50/50，总计 345/500。微情境适合短时学习，不是长篇连续阅读。教学覆盖不等同于掌握率。
- 分级快捷按钮显示选中态，再次点击取消等级限定；已完成的范围提供清晰说明和直达已覆盖词汇的入口。结果显示 COCA 排名（缺失明确标注）；页顶和页底分页状态同步，页底操作将焦点移回结果状态。沿用现有语义样式。
- 保持 v238 历史 726 课、词库原始字节、历史词义和学习存储结构不变。升级前建议导出备份；在同一目录、同一浏览器 origin 覆盖更新包。旧的版本化数据文件可保留（不再加载），勿清理浏览器数据。PWA 缓存版本 v239。

## v238 — 词表覆盖界面与 Level 6 新内容

- 来源统计卡片可直接选择来源，证据统计可一键选择/取消筛选；筛选切换与下拉同步，排序切换回第一页。来源卡片明确清除 VA 等级筛选，其他筛选保持不变。
- 新增按词头、当地 COCA 词频和 VA 等级排序；缺失排名置后，同排名按字母排序。桌面双列筛选，窄屏自适应。焦点及仍可见的逐词证据展开状态在刷新后保留。使用现有 Tailwind 组件及语义颜色，无新增 !important。
- 5 个 VA Level 6 目标词、5 篇原创双语短文、5 道首学填空、20 道不同语境复现、9 道辨析及 5 组双语词义和用法；965 个目标词、726 篇课程、3985 个复现出现项。历史 721 篇、所有旧内容和存储结构不变。教学覆盖不是掌握率。
- 从 v237 更新前先导出学习备份；在同一目录、同一浏览器 origin 覆盖更新包。旧的版本化数据文件可保留（不再加载），勿删除学习数据。浏览器 PWA 更新需用户确认，离线缓存版本更新为 v238。

## v237

- 词表覆盖面板新增逐词语境练习入口，使用实时证据选题。已揭示答案的题仅跳转，需手动确认重练；不自动改变成绩。无可练题时不显示入口。另新增可展开的独立证据（闪卡有无记录、辨析、短语、延迟短语及义项），并提供现有辨析或短语练习入口。教学内容、存储结构和样式不变。

## v236 — 词表覆盖与个人填空证据

按词表及等级汇总无记录、最近需巩固、单语境、多语境答对；支持证据筛选，保留原始记录和课程 ID。不读取长期归档，不推断掌握率。此次不新增课程，不改变存储结构。

## v235

Five Level 6 targets and five lessons; revised 23 historical model answers and nine contrast stems with stable IDs, answers and options. No storage schema change. Back up learning data before upgrading.

## v234 — complete local VA Level 5

15 new targets, 15 lessons, 60 recap contexts, 27 independent contrasts, 3 uncued writing tasks. 955 targets, 716 lessons, 3945 recap occurrences. All 250 VA Level 1–5 headwords and all 185 local TOEFL overlaps covered. No CSS, learning algorithm or storage schema changes. Back up learning data before upgrading.

## v233 — complete local TOEFL / VA overlap

20 new target words (19 remaining overlapping words and insatiable), 20 bilingual lessons, 80 distinct recap prompts, 36 independently written contrasts and 4 uncued writing tasks. 940 target words, 701 lessons, 3885 recap occurrences. Existing lesson IDs, storage schemas and CSS unchanged. The source panel defaults to remaining VA gaps after the overlap is complete, and clearly distinguishes full coverage from a search with no results. New model writing answers follow the 3–5 sentence recommendation. Back up learning data before upgrading; replace runtime files with the matching release. Local exact-headword coverage does not measure mastery or official exam coverage.

## v232

Ten new VA Level 5–6 targets, including the last four locally TOEFL-tagged gaps in levels 5–6. Ten lessons, forty recap contexts, eighteen independent semantic contrasts and two uncued paragraph tasks. No storage or CSS changes.

# v231

Ten additional VA Level 5–6 TOEFL-tagged targets, ten lessons, forty recap items, eighteen independent semantic contrasts and two uncued paragraph tasks. Existing storage and historical content unchanged. Source coverage is based on local headwords, not an official syllabus. Back up learning records before applying the incremental package.

# v230

15 VA Level 5–6 local TOEFL-tagged words, 15 lessons, 60 distinct recap prompts, 27 independent contrast questions and 3 uncued writing tasks. Existing IDs and storage unchanged.

# v229

Completes local VA Levels 1–4 (200 headwords), adds dilemma from Level 5. 25 lessons, 100 recap contexts, 45 discrimination items and 5 uncued writing tasks; no storage or style changes. Back up learning records before overlaying the previous release.

## v228

Ten new VA Level 3–4 headwords; 40 recap contexts, 18 semantic exercises and two uncued writing tasks. Existing storage and course IDs unchanged. Local TOEFL overlap for levels 3–4 completed. Back up learning records before replacing files.

## v227

15 additional VA Level 3–4 / local TOEFL overlap targets, 15 lessons, 60 recap contexts, 27 semantic questions and 3 uncued paragraph tasks. 850 targets, 611 lessons, 3525 recap occurrences. No storage or runtime behavior changes. Back up learning data before overlaying the update in the same folder and origin.

## v226

Ten additional VA Level 3–4 / local TOEFL overlap targets, ten lessons, forty recap contexts, 18 semantic questions and two uncued paragraph tasks. No storage or runtime behavior changes. Back up learning data before overlaying the update in the same folder and origin.

## v225 — VA Level 1–2 complete

20 new local VA targets, 20 bilingual lessons, 80 recap contexts, 36 semantic exercises and 4 uncued writing tasks. 825 targets, 586 lessons, 3425 recap occurrences. All 100 Level 1–2 local headwords covered. No new storage keys or CSS. Existing records remain compatible.

## v224 · VA Level 1–2 覆盖扩充

新增十个目标词（含本地 TOEFL 重叠缺口的最后八个 Level 1–2 词）、十篇课程及四十个复现题干。805 个目标词均至少有四种复现题干。旧课程、词库、样式与存储不变；覆盖率仅为本地词头教学覆盖。

## v223 · VA 与 TOEFL 重叠词汇扩充

新增十个 Level 1–2 目标词、十篇课程及四十个复现题干；保留旧课程 ID、词库、样式与存储。

## v222 · 词表覆盖与缺口

阅读页新增可筛选词表覆盖面板，按本地词头、VA 等级、教学覆盖状态搜索及分页；支持直达词典与首学课程。不改变学习成绩或存储结构。原有 546 篇课程与 785 个目标词完整保留。

## v221 — Local source coverage and new lessons

- Added ten VA Level 1–2 and locally TOEFL-tagged targets, ten lessons, forty recap items, eighteen semantic questions and two paragraph tasks.
- Source coverage audit and ranked gap inventory: `docs/source-coverage-v221.json`, `docs/source-gaps-v221.csv`. Exact local headword counts, not official examination coverage.
- Existing IDs, dictionary, CSS and learning storage unchanged. No migration needed; back up learning records before updating.

# v220 — Advanced vocabulary and cross-cohort reading

15 new targets (withdrawal, decline, agricultural geography), 15 lessons, 60 distinct recap prompts, 27 discrimination questions and 3 uncued writing tasks. 775 targets, 536 lessons, 3225 recap occurrences. No storage migration; existing content and runtime logic retained. Browser verification uses simulated storage.

## v219 — 审计质量、证据一致性、材料渗透

新增 15 个目标词、15 篇课程、60 道复现题、27 道辨析及 3 道自主篇章表达。三个综合阅读跨批次自然复现已学词。共 760 个目标词、521 篇课程、3,165 道复现题。保留历史 ID 与记录，运行时仅更新版本校验，无算法、CSS 或存储结构变更。更新前建议备份学习记录。原创教学材料，非官方考试词表；填空的目标词匹配不排斥其他合理表达。

## v218 — 每日计划中的可选个性化阅读

从学习中心点击「核对个性化阅读」，沿用阅读页负担与篇幅设置（包括反馈模式）。到期任务和已核对的延迟复测全部安排后，从前五个候选中选择首篇能放入剩余预算的正文阅读，再安排新练习。正文估时按 120 词/分钟加 30 秒，最低 60 秒；不含练习，不自动完成课程。核对仅在当前学习中心会话有效，离开即清除；可手动移除。启动前重新检查候选、预算及本机课程记录；暂存轮次或复测扫描时不安排阅读。未启用时旧计划不变。无新增持久化字段，历史教学数据仅版本变化。

## v217 — 阅读反馈与个性化选读

可选反馈模式：按所选篇幅最近 30 天最多五篇独立课程的难度自评；至少三篇且三分之二同向才调整词汇负担范围。保留手动筛选，不改变篇幅、成绩或备份格式。沿用阅读记录，新增可选 rfLevelAt 难度自评时间；旧记录使用 rfAt 作为近似时间，单独编辑陌生词数不再刷新难度时间。反馈汇总与选读采用同一篇幅边界。

## v216
- Added optional evidence-based reading-load recommendations with selectable load and length bands; no new persisted data.
- Preserves all existing editorial records.

## v215 · Adaptive context-review timing

Device-local timing samples (last 30 valid samples within 30 days) adapt delayed-context review estimates after five samples; no changes to learning or archive schemas. Reset from Daily plan. Estimates include feedback time and exclude interrupted/resumed partial items, skips and reveals. Older releases ignore the separate timing key.

## v214

- 每日计划支持显式核对并预算化安排延迟语境复测，保留常规到期优先级及既有定时机制。
- 开始前重新读取历史，候选变化需重新确认；其他页面的课程记录变化阻止启动；归档读取失败时回退常规计划。
- 添加三篇 200+ 词独立综合复习，历史教学数据、词库、CSS 不变。

## v213 — Intervention, conciliation and emerging faults

15 new targets, 15 lessons, 60 distinct recap prompts, 27 semantic choices, and three uncued paragraph tasks. All 745 targets retain four distinct recap stems or more; 503 lessons, 3,087 recap occurrences. Three extended readings of 185–186 words integrate older vocabulary. The daily plan and delayed-transfer batch remain separate: no scheduling or persistence change. Back up learning data before overlaying the v212 update. Original content, not an official exam syllabus; alternative cloze answers may be valid. Native PWA/IndexedDB and Windows execution are not verified.


## v212 — 15 new targets; three extended synthesis passages
Adds 15 lessons, 60 distinct recap prompts, 27 contrasts and 3 uncued paragraph tasks. 730 targets retain at least four distinct recap stems. Existing IDs and scoring logic unchanged. Back up learning data before updating.

# v211 — Information flow, funding and analytical boundaries

Three first-study lessons introduce 15 dictionary-linked words; twelve review lessons supply four distinct recap stems per new target. Includes 15 first-study clozes, 60 recap clozes, 27 independently worded semantic choices and three uncued paragraph tasks (105 activities). Total 473 lessons, 715 targets and 2,967 recap occurrences; every target has at least four distinct recap stems. Three closing passages integrate vocabulary from previous cohorts in longer original texts; those additional old-word appearances are contextual exposure, not new scored recap items. Existing course IDs, content, dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v210 update. Only the v211 editorial file is loaded. Content is original academic practice, not an official exam syllabus or legal advice. Fill-in target matching is not a judgment that all alternatives are wrong. Browser tests use simulated storage, and delayed-transfer selections use synthetic context-only recap evidence. Native IndexedDB/PWA upgrade and Windows execution remain unverified. Consult the QA report for exact test coverage.

# v210 — Restraint, institutional decisions and evidence synthesis

Three first-study lessons introduce 15 dictionary-linked words; twelve review lessons supply four distinct recap stems per new target. Includes 15 first-study clozes, 60 recap clozes, 27 independently worded semantic choices and three uncued paragraph tasks (105 activities). Total 458 lessons, 700 targets, 2,907 recap occurrences; every target has at least four distinct recap stems. Existing course IDs, content, dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v209 update. Only the v210 editorial file is loaded. Content is original academic practice, not an official exam syllabus or legal advice. Fill-in target matching is not a judgment that all alternatives are wrong. Chromium tests use simulated storage, and the 45 delayed-transfer selections use synthetic context-only recap evidence. Native IndexedDB/PWA upgrade and Windows execution remain unverified. All 15 new courses passed interaction and layout tests; full historical layout traversal was not repeated.

# v209 — Prevention, precise communication and measurement boundaries

Three first-study lessons introduce 15 dictionary-linked words in risk prevention, communication and measurement interpretation. Twelve subsequent review lessons supply four distinct recap stems for each new target, with English clues and Chinese glosses. Includes 15 first-study clozes, 60 recap clozes, 27 semantic choices and three uncued paragraph tasks (105 activities). Total 443 lessons, 685 targets, 2,847 recap occurrences; every target has at least four distinct recap stems. Existing course positions, records, dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v208 update. Only the v209 editorial file is loaded. Content is original academic practice, not an official TOEFL or Verbal Advantage syllabus. Chromium uses simulated storage; native IndexedDB/PWA upgrade and Windows execution remain unverified. First-study cloze evidence does not establish a context-only delayed-transfer baseline; the 45 subsequent recall selections were verified after simulated context-only recap evidence. All 15 new courses passed interaction and layout tests; full historical layout traversal was not repeated this release.

# v208 — New academic vocabulary with complete recall coverage

Three first-study lessons introduce 15 dictionary-linked words in scientific evidence, responsible work and argumentation. Twelve subsequent review lessons supply four distinct recap stems for each new target, with English clues and Chinese glosses. Includes 15 first-study clozes, 60 recap clozes, 27 semantic choices and three uncued paragraph tasks (105 activities). Total 428 lessons, 670 targets, 2,787 recap occurrences; every target has at least four distinct recap stems. Existing course positions, records, dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v207 update. Only the v208 editorial file is loaded. Content is original academic practice, not an official TOEFL or Verbal Advantage syllabus. Chromium uses simulated storage; native IndexedDB/PWA upgrade and Windows execution remain unverified. First-study cloze evidence does not establish a context-only delayed-transfer baseline; the 45 subsequent recall selections were verified after simulated context-only recap evidence.

# v207 — Complete fourth-context coverage

Sixteen original bilingual consolidation lessons add 97 distinct recap prompts, 48 semantic distinctions and 16 uncued paragraph tasks (161 activities). All 655 targets now have at least four distinct recap stems, with 413 lessons and 2,727 recap occurrences. Affinity had four occurrences but only three distinct stems in v206; its new prompt corrects the coverage gap without rewriting old prompts. Existing IDs, variants, scoring, dictionary and CSS are preserved. Back up learning data before overlaying the previous version. The four four-lesson Chromium batches passed using simulated storage. This is original editorial practice, not official TOEFL or Verbal Advantage content. Native IndexedDB and Windows execution remain unverified.

# v206 — Standards, evidence and responsible decisions

Twelve original bilingual consolidation lessons; 72 new contexts for previously three-context words, 36 semantic distinctions, 12 uncued paragraph tasks. Total: 397 lessons, 655 targets, 2,630 recap occurrences; 558 words have at least four distinct recap stems, 97 remain at three. Existing lesson IDs, positions, question variants, learning keys, scheduling rules, dictionary and CSS remain unchanged. Back up study data before installing; only v206 editorial data is loaded after an overlay. Original editorial practice, not official TOEFL or Verbal Advantage content. Both six-lesson browser test batches passed; storage fixtures are simulated.

# v205 — Precision, evidence and coordinated action

Twelve original bilingual consolidation lessons; 72 new contexts for previously three-context words, 36 semantic distinctions, 12 uncued paragraph tasks. Total: 385 lessons, 655 targets, 2,558 recap occurrences; 486 words now have at least four distinct recap stems. Existing lesson IDs, positions, question variants, learning keys, scheduling rules, dictionary and CSS remain unchanged. Back up study data before installing; only v205 editorial data is loaded after an overlay. Original editorial practice, not official TOEFL or Verbal Advantage content. Both six-lesson browser test batches passed; storage fixtures are simulated.

# v204 — Evidence, reasoning and practical communication

Twelve original bilingual consolidation lessons; 72 new contexts for previously three-context words, 36 semantic distinctions, 12 uncued paragraph tasks. Total: 373 lessons, 655 targets, 2,486 recap occurrences, 414 words with at least four distinct recap stems. Existing lesson IDs, positions, question variants, learning keys, scheduling rules, dictionary and CSS remain unchanged. Back up study data before installing; only v204 editorial data is loaded after an overlay. Original editorial practice, not official TOEFL or Verbal Advantage content.

# v203 — Reasoning, systems and precise expression

Ten original bilingual review lessons with sixty new recap contexts for sixty previously three-context headwords, thirty contrast questions and ten uncued paragraph tasks. Total: 361 lessons, 655 target words, 2,414 recap occurrences; 342 target words now have at least four distinct recap stems. Prior lesson positions, IDs, variants, clues, teaching data and learning keys remain unchanged. The dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v202 update or using a full package. Only the v203 editorial file is used; older data files left by an overlay are not loaded. Original practice material, not official TOEFL or Verbal Advantage content. All 361 course exercise-entry visibility checks were run in two ranges using Chromium; storage and clock fixtures are simulated.

# v202 — Evidence, reasoning and cross-domain transfer

Ten original bilingual review lessons with sixty new recap contexts for sixty previously three-context headwords, thirty contrast questions and ten uncued paragraph tasks. Total: 351 lessons, 655 target words, 2,354 recap occurrences; 282 target words now have at least four distinct recap stems. Prior lesson positions, IDs, variants, clues, teaching data and learning keys remain unchanged. The dictionary, CSS and scheduling rules remain unchanged. Back up learning data before overlaying the v201 update or using a full package. Only the v202 editorial file is used; older data files left by an overlay are not loaded. Original practice material, not official TOEFL or Verbal Advantage content.

# v200 — Cross-domain consolidation and extended transfer bank

Ten original bilingual review lessons, each with six existing headwords previously supported by three recap occurrences, an additional distinct context and English clue for each, three contrast questions, and one uncued paragraph task. Total: 331 lessons, 655 target words, 2,234 recap occurrences. All prior lesson IDs, positions, question versions, clue entries and learning keys remain unchanged. App runtime JS, dictionary, regional data and CSS are unchanged. Existing delayed-transfer selection can draw on the new contexts without a new scheduling rule. Save an ordinary study backup before updating; overlay the v199 update bundle or use a full package. The old v186 editorial file may remain after an overlay, but only v200 is referenced by the runtime. Content is original editorial practice, not an official TOEFL or Verbal Advantage syllabus.

# v199 — Delayed context transfer

Long-term word profile offers a fresh recap after 7/14/30 elapsed days since the most recent explicitly context-only match. Also offers a blind batch of up to six eligible words, ranked by elapsed days without previewing word identities. Full retained history required; failed reads/conflicts suppress proposals. Uses existing targeted round; no new schedule or score format. Not a guarantee of unseen material or retention.

## v198 — Long-term per-word learning evidence

- Learning center → 个人词汇证据 → 长期词汇证据: explicitly query an exact dictionary headword, with all-history / 7 / 30 / 90-day range. Read the current retained journals and the long-term event ledger, merge by canonical event identity, preserve legacy duplicate multiplicities, exclude conflicting identities within the selected scope, and display counts for live-only, archive-only and overlapping evidence. Do not write to either history, grades, schedules, or capture settings. Failed ledger access falls back to readable current history with a warning. Filtering invalidates the displayed snapshot; refresh for new events.
- Show distinct exercise-outcome groups, cue-dependent context evidence, two consecutive 30-day observation windows when the selected range covers both, and observed cross-context interval groups (1–6, 7–13, 14–29, 30+ days). Display only nonzero outcome counts, retain unknown cues and unsuccessful attempts, and paginate the resulting snapshot at 12 events per page. These are counts of recorded evidence, not mastery probabilities, causal improvement, or a controlled retention test. Archive queries use the existing time-index cursor and filter by headword; a broad scan and a large selected-word result may still be expensive. Conflicts outside the selected word/date scope are not reconciled by this view. The complete independent-event reconciliation control remains separate.
- Apply the existing search-field shell, clear affordance, and focus styling to both ledger lookup and long-term word-profile lookup. No new CSS, database schema, storage keys, backup-format change, or curriculum change. Daily planning continues to use the original rolling journals, and there is no automatic new delayed-test scheduling. Chromium integration uses simulated IndexedDB/localStorage because native origin navigation remains blocked by administrator policy. Native persistence, multi-tab transactions, 50,000-event performance, and Windows execution are not established.

## v197 — Long-term event import and indexed browsing

- Import the independent `event-ledger-v1` JSON format with explicit confirmation; validate source, event result, date, catalog reference, canonical fields and UID/legacy identity before any write. Reject duplicate IDs in the file, incompatible records, files larger than 64 MiB and imports exceeding the 50,000-event limit. Existing identical events are skipped; a conflicting ID aborts the merge. Import is permitted while capture is paused, without enabling capture, changing scores or modifying the rolling histories. No database schema change.
- Query long-term history using the existing time index and a descending cursor. Filter by exact headword, event source, and 7/30/90-day or all-history range. Show at most 12 events per page plus a next-page indicator. Reuse existing outcome labels and control styles. Queries are read-only; the current result is invalidated when filters change. Pagination is offset-based over the filtered cursor, so sparse filters and deep pages can scan many records, and new writes may shift page boundaries; re-query to refresh.
- The independent event file is not a v12 progress backup. Import may reject events whose catalog associations are no longer recognized; keep the external original. Daily analysis still uses the original rolling history. No automatic reconciliation, no atomic cross-storage guarantee, no recovery of previously evicted events. Native IndexedDB navigation remained blocked; tests use simulated transactions/cursors with real Chromium UI. No native 50,000-event performance claim, curriculum or CSS change.

## v196 — Optional long-term event ledger

- Add an opt-in IndexedDB event ledger (`lexicon-event-ledger-v1`) with settings and events stores, time/source indexes, and a 50,000-event limit. The current localStorage journals remain authoritative for grading, scheduling and analytics.
- Enable / reconcile by copying validated retained events, preserving duplicate multiplicities for legacy events. New events receive optional random `uid` fields in the existing v12 backup format. Repeated sync is idempotent while IDs are preserved; conflicting records abort the transaction. Legacy identity is based on the canonical tuple and its occurrence number, not a reconstruction of lost events.
- Successful rolling journal writes trigger an asynchronous ledger append when enabled. A failed append can be repaired from still-retained history using manual sync. The read-only reconciliation control reports exact matches, missing and conflicting entries. Pausing or clearing the ledger does not alter live grades; clearing or importing live history does not remove independent ledger data.
- Export a separate `event-ledger-v1` JSON file for archival/analysis; it is NOT a v12 progress backup and cannot yet be imported into the ledger or used in the in-app analytics. Ledger and localStorage writes are not a single atomic transaction. A crash, quota failure, disabled capture, multiple tabs, downgrade, or old export without UIDs may create gaps or duplicate identities. No automatic eviction; full ledger rejects new entries. Save external copies; clearing site data can remove both stores.
- Chromium tests use simulated IndexedDB/localStorage because native origin navigation is blocked. Native persistence, browser restart and multi-tab concurrency are not established. No curriculum or CSS change.

## v195 — Local backup archive

- Add an on-demand IndexedDB archive separate from live progress. Metadata and JSON payload are stored/deleted in one transaction; transactional limits are eight snapshots and 32 MiB of payload, with no silent eviction.
- Capture and validate persisted progress and journals, recheck source bytes, and reject malformed stored JSON. CRC32 and byte-length checks guard against accidental archive corruption before download.
- Provide an accessible learning-center shortcut, archive listing, capacity feedback, download and confirmed deletion; use the existing v12 import for restore. No new CSS, changes to scores, or live-history migration.
- Verify archive interactions, injected failures, capacity boundaries and round-trip import in Chromium with mock IndexedDB/localStorage. Native persistence, browser restart and multi-tab transactions are not verified.

## v194 — History retention and query reliability

- Retain 2,000 regular and 2,000 profile-only study events independently, so reading evidence cannot evict timed regular activity. Retain the existing 4,000 context events separately.
- Cache validated journal snapshots only while persisted bytes match; append rechecks storage, external storage notifications refresh history panels, and export rereads journal bytes. Failed writes retain the last valid snapshot and warn; successful writes recover the warning. Invalid JSON is not silently overwritten by an ordinary append.
- Index real context stems once and cache the merged profile by source snapshot identity; compute all timing sample sets in one reverse pass. No scheduling or score semantics changed.
- Show retained counts using the existing layout and CSS. Backup format v12 and storage keys remain unchanged. No IndexedDB migration or cross-tab transaction guarantee.

## v193 — Cross-module word profile

- Retain validated catalog item IDs in the existing study history. Legacy records without IDs are not retrospectively attributed.
- Add a combined word profile with word, exercise type, time range and pagination filters. Preserve self-ratings, objective choices, exact expression matching, assistance and reveals as distinct evidence.
- Record immediate reading semantic/phrase results without treating these as timed samples or plan effort. Shared history remains capped at 2,000 events; reading cloze journal remains capped at 4,000.
- Sort history before retention and validate IDs on import. Existing scheduling and learning content are unchanged.

## v192 — Context answer journal and historical transfer evidence

Records genuine submitted reading cloze and recap attempts (including incorrect submissions, reveals and post-reveal practice), retaining the newest 4,000 valid events locally. Each event stores a lesson, word, question variant, timestamp, outcome and known cue level; never stores the entered answer. Blank submissions, navigation, previews, skips and locked correct submissions do not generate events. The learning center offers a word filter, 12-event pagination, and 1–6 / 7–13 / 14–29 / 30+ elapsed-day comparisons to a different prompt. Failed or exposed outcomes break the baseline; same-stem and simultaneous attempts do not create an elapsed interval. These are observational events, not a calibrated retention estimate. Legacy reading records and due dates are unchanged, and old outcomes are not backfilled. Backup schema v12 includes `contextEvents`; restoring a backup without it clears this journal (confirmation shown), and importing rolls back on storage failure on a best-effort basis. Explicit journal clearing does not erase grades. The journal is bounded and localStorage-based: failed writes, concurrent tabs, system-clock changes, storage quota and browser deletion may cause gaps. Export before updating and keep the same origin. All editorial and CSS assets remain byte-identical to v191.

## v191 — Observed intervals and automatic round checkpoints

Adds an optional learning-center view grouped by 1–6, 7–13, 14–29, and 30+ elapsed days between retained, distinct context outcomes. A failed/revealed outcome breaks the success baseline; missing/future timestamps and simultaneous intervals are excluded. This is observational evidence, not retention or a complete event history. Existing v190 pause key and schema remain compatible; new automatic checkpoints save current queue, draft, cue and outcomes after state changes and input. Storage failures are shown explicitly. Explicit exit/completion clears the checkpoint. Drafts are local-only, valid for 24 hours, and not exported as grades. Do not rely on cross-tab concurrency or crash recovery beyond the last successful checkpoint. Native browser reload and actual PWA upgrade were not verified due to browser management blocking navigation; fresh documents initialized from persisted storage fixtures were tested instead. All curriculum/CSS files remain unchanged. Back up learning records and retain the same browser origin when upgrading.

## v188 — Spaced transfer and inspectable evidence

Optional new-context practice after at least two dated, independent successes and seven days since the latest such success; excludes previously attempted prompts. The evidence panel separates first attempts, retries, old records, reveals and nonmatches, and reports only observed time spans. All recommendations can be paged and filtered; no storage or scheduling changes. Data and CSS remain byte-identical to v187.

## v187 — Targeted practice

Adds word-specific optional recommendations in the learning center, using existing flashcard, reading, semantic, phrase, sense and delayed-expression records. Difficulties and missing evidence are distinguished; one action per word, eight displayed, exact exercise navigation. Scheduled tasks are never pulled forward by this panel. Daily-plan balancing includes a bounded 30-second adjustment for the fraction of actually due tasks marked weak, without changing the existing urgency band or queue order. Editorial data remains v186 byte-for-byte; CSS and storage keys are unchanged. Export records before upgrading and keep the same browser origin. No new progress schema or migration is required.

## v186 — depth of mastery

Six review-only lessons (36 distinct recap prompts, 18 semantic contrasts), six uncued paragraph tasks linked directly to reading, and nine sense units across concession, resolution, protocol and discretion (27 contexts and 27 expression prompts). Existing lesson IDs, sense IDs, and storage keys are preserved. No new reading targets or CSS changes.

## v184 — Economics, cultural heritage and media

Ten new reading targets: subsidy, tariff, inflation, revenue, deficit, heritage, censorship, propaganda, impartiality and attribution. Five bilingual passages, 30 distinct recap contexts, 10 initial clozes, 10 semantic choices, 10 concept prompts, 20 delayed variants and 10 self-reviewed transformations. All 640 curriculum targets have at least three distinct later prompts; all 2,086 recap occurrences have authored English clues. Historical editorial entries and existing CSS remain unchanged. The supplemental dictionary is included in target validation. Update from v183 by extracting the overlay into the existing installation; retain the same browser origin and export learning records before updating.

## v183 — Education, learning and interpersonal understanding

Ten new reading targets: literacy, comprehension, proficiency, fluency, curriculum, autonomy, motivation, perseverance, empathy and compassion. Five bilingual passages, 37 new recap prompts (including seven historical targets), 10 initial clozes, 10 semantic choices, 10 concept prompts, 20 delayed variants and 10 self-reviewed transformations. All 630 targets have at least three distinct later contexts; all 2,056 recap occurrences have an exact English clue. No change to storage schema, review intervals, CSS or runtime behavior beyond version references. For an update, extract the v182-to-v183 overlay over the existing installation; retain browser profile and back up learning records first.

## v182 — Social English and contextual expression

Ten new targets, five bilingual lessons, 30 subsequent cloze contexts, 10 semantic choices, 10 concept phrases, 20 delayed variants, and 10 self-reviewed transformations. All 620 curriculum targets retain at least three distinct later prompts; all 2,019 recap occurrences have authored English clues. Runtime source, CSS and learning-record format remain unchanged except version references. Update by replacing the runtime files from the v182 update archive; retain the existing origin and local storage.

# v181 · 供应风险、信号链路与介词搭配

新增 10 个目标词（dependence, concentration, diversification, availability, substitution, acquisition, transmission, reception, propagation, amplification）、5 篇双语阅读（含 273 词综合长篇）、5 组介词方向与句法重组专题（10 道改写）。610 个目标词具有至少三轮不同后续语境；1,989 道复现题均有英文线索。介词专题可从英语活用的句法转换目录搜索进入。旧词库、历史课程、CSS 及学习记录保持不变；增量包请覆盖 v180，使用原访问地址并提前导出 v11 学习记录备份。

## v180 · 工程表达、资源利用与双向词族改写

新增 10 个目标词（specification, configuration, modification, adjustment, alignment, utilization, optimization, coordination, integration, estimation）、5 篇双语阅读（含 296 词综合长篇）与 5 组双向词性转换专题（10 道改写）。600 个目标词均有至少三轮不同后续语境；1,959 道复现题全部具备英文线索。旧词库、历史课程、CSS 及学习记录保持不变。增量包请覆盖 v179，保留原访问地址，并提前导出 v11 学习记录备份。

## v179 · 服务连续性与词族学习

新增 5 个目标词（continuity, disruption, recovery, restoration, degradation）、4 篇双语阅读（含 306 词综合长篇）、5 组词族和对应句式改写、1 组语义网络。590 个阅读目标词和 1,929 道复现题，均具备完整的三轮复现及英文线索。旧词库、历史课程、CSS 及学习记录保持不变；覆盖更新前请备份原学习记录。

## v178

- Add aggregation, normalization, detection, classification, prediction, regulation, enforcement, exemption, mandate and authorization.
- Add five bilingual lessons, ten initial cloze tasks, thirty later recap tasks, ten semantic choices, ten English-concept phrase tasks and twenty delayed variants.
- Add two semantic networks, fourteen member links, four bilingual frames and six semantic transfer questions.
- Retain the prior data, dictionary, CSS and native learning record format.

## v177

- Add focused cross-course semantic and English-concept phrase rounds, using existing records.
- Show per-type final outcomes and optional focused practice advice; no new score or storage.
- Add five public-resource words, four bilingual lessons, 15 subsequent recap prompts, 5 semantic choices, 5 concept exercises and 10 delayed variants.

## v176

- Add optional combined cross-course practice; preserve default recap-only mode.
- Keep native semantic, phrase and recap records separate; report hinted phrase matches separately. Restore original translation, text drafts and unsubmitted semantic choice.
- Add implementation, adoption, deployment, maintenance and durability; 4 bilingual lessons, 15 subsequent recap prompts, 5 semantic choices, 5 English concept exercises, 10 delayed variants.

## v175 — Added adherence, retention, attrition, prevalence, incidence, accessibility, compatibility, vulnerability, redundancy and deterioration. Five original bilingual lessons, 10 initial cloze tasks, 30 subsequent recap prompts, 10 semantic choices, 10 English concept tasks and 20 delayed variants. Full English recap clue coverage retained; existing records, dictionary and styles unchanged.

## v174

- Complete English recall clues for the existing 555-word curriculum: 680 added associations.
- Show actual current prompt coverage in mixed recall settings, including legacy prompts.
- Preserve all historical lessons, scores, clues and CSS.

## v173

- Add 315 exact-stem English clues for 105 additional words; 382/555 target words have clues.
- Show a round-local outcome summary after mixed recall completion or explicit exit, using actual new attempts only. Preserve original scoring, cue classifications, navigation and backup semantics.
- Keep all 258 historical reading lessons, vocabulary data and CSS unchanged.

## v172

- Add four bilingual lessons and five evaluation vocabulary targets, with 40 exercises/delayed contexts.
- Review 95 additional target words and 292 exact English clue pairs, including separate senses of sanction, plateau and mediate.
- Optional reviewed-English-only queue scope, synchronized preview, and explicit empty state. Preserve CSS, existing data and scoring.

## v171

- Add four bilingual lessons, five measurement-related targets and 40 exercises/delayed contexts.
- Add 213 reviewed English clue pairs across 65 words; preserve historical clues and course IDs.
- Preview actual mixed queue cue availability and distinct less-assisted word evidence; optional recommendation only.

## v170

- Review 60 additional vocabulary targets and 289 exact English clue pairs, including the clock-offset sense.
- Choose the initial mixed-recall cue before entry. Record the strongest displayed cue for a correct mixed-recall item (context, English, or Chinese). Unknown historic records remain unclassified.
- Optional scalar `rcue:<word>` metadata travels in existing v11 reading backups. Clearing or restarting a recap clears its current classification; original score and scheduling semantics unchanged.
- Add compact cue-evidence summary and preserve existing CSS and all historical course content.

## v169

- 跨课回忆三档线索；逐题匹配已审核英文解释，缺失时显示英文语境。
- 修复下拉菜单 Esc 与专注模式退出冲突；保持草稿、原题成绩、阅读位置及原 CSS。
- 新增 10 个目标词、5 篇阅读、30 道后续复现题、10 道辨析、10 道概念题、20 个延迟语境。
- 添加 57 词、238 个题干的英文线索。

## v168

- 跨课回忆：最多八个不同词的待练复现语境；实际作答写入原课程记录，不增设复习类别。
- 新增四篇课，五个目标词，21 道后续复现题（含六道历史词）、五道语义题、五道概念题及十个延迟语境。
- 修复发布包缺少 check:styles 所引用脚本的问题，加入不依赖额外包的静态样式检查。

# v167

- 新增单题专注回忆，复用现有语境、旧词复现、短语题及作答记录；不新增分数或复习队列。
- 修复填空重练按钮隐藏状态，保持 CSS 与原版一致。
- 新增 4 篇阅读、5 个目标词、15 道复现填空、5 道语义题、5 道短语题、10 个延迟语境（连同 5 道初始填空，共 40 项）。

# v166

新增动态学习建议；4 篇文章、5 个目标词（priority、counterproductive、proportional、optimum、viability）；跨阶段复现旧词 9 道；14 篇文章共 28 个关联表达入口；99 项已审核词形映射。旧课程、词库、CSS 与记录格式保留。

# v164 · 从阅读到自主表达

## v165

- 阅读正文优先；练习后置学习建议与证据，新增聚焦跳转与返回正文。
- 新增 criterion、applicable、distortion、intuitive、contradiction，及三篇复习课；233 篇、520 个目标词均有三轮不同后续复现。
- 新增 8 个阅读到现有表达题的关联；补充 criteria → criterion 和 preserved → preserve。


- 新增 4 篇双语阅读及 5 个目标词（pilot、operational、optimize、evaluation、verification），共 229 篇、515 个目标词，所有词至少具有三个不同后续复现题干；新增 40 项练习和延迟语境。
- 6 篇阅读（含两篇既有综合长文）新增精确的自主短表达及篇章练习入口。直接打开对应既有练习，返回阅读时保留原课、译文状态及入口焦点。显示最近自查/查看示例状态，不增加新成绩或复习队列，也不作为阅读完成条件；多篇文章可关联同一题，记录共享。自主表达是自评，不是自动评分。
- 补充 distributed → distribute 已审核词形映射（共 93 项）。原有课程对象、词库、CSS 及 v11 备份格式不变。建议升级前备份，旧版本可能不认识新增课程。

# v163 · 无指定词汇的表达意图迁移

- 新增 8 组表达意图专题（16 道短表达题）及 8 道无词汇提示篇章题；共 28 组句式转换、56 道转换题、40 道篇章题（20 道无提示）。
- 英语活用 → 主动练习 → 无词汇提示 · 短表达，支持常规、仅到期、仅未学筛选。每轮最多 8 道短表达、4 道篇章。保持原有 12 类复习队列与同一自评记录；参考表达、可选搭配与逐题自查在提交/揭示后显示。
- 原有 225 篇课程、510 个目标词三轮复现、词库、CSS 与 v11 备份格式不变。建议升级前备份；旧版本可能无法识别新增练习。自评不是自动语法或语义评分。

# v162 · 词族双向句式转换

- 新增 12 组双向词性转换指南、24 道独立自评练习；句式转换合计 20 组、40 题。重点涵盖名词化与去名词化、形容词/副词、比较、否定、统计限定和证据表达。
- 相关词族面板与词族指南提供双向转换入口，复用既有练习、自评、到期队列和 v11 备份格式。查看和导航不会改变成绩；不使用自动语言评分。保留原 16 道转换题与 73 道词族改写。
- 保留 225 篇课程、510 个目标词与三轮复现完整覆盖；保留原词库、历史课程、CSS 及持久化格式。升级前建议备份、保留原访问地址和端口；降级后旧版可能无法显示新练习记录。

# v161 · 词族学习与名词化表达

- 新增 4 篇双语课、5 个目标词（fluctuation、persistence、efficiency、adaptation、assessment），5 道初始填空、15 道复现填空、5 道辨析、5 道英文概念短语题、10 个延迟语境。225 篇课程，510/510 个目标词至少三个后续题干。
- 本篇词汇证据新增可展开的相关词族：本篇追踪词与实际出现的其他词族成员分开显示，使用现有词族指南入口；未追踪派生词不继承原词证据，不计入回练排序。采用原有词族指南及精确匹配，不自动推断新词族或语义。
- 屈折词形表增至 92 项、62 个原词。相同 510 词集合下，比原形匹配额外识别 224 个课程—词汇匹配，涉及 134 篇。无新增持久化字段、CSS 声明；保留原有历史课程和词库。升级前建议备份，保留原访问地址和端口。

# v160 · 词形匹配与测量解释课程

- 新增 4 篇双语课、5 个目标词（distinguish、differentiate、quantify、characterize、interpretation），5 道初始填空、15 道复现填空、5 道辨析、5 道英文概念短语题和 10 个延迟语境。221 篇课程；505/505 个目标词具备至少三个不同后续题干。
- 正文词汇证据采用精确原词优先和经检查的屈折词形表。88 个实际出现的词形映射到 59 个原词，131 篇文章额外识别 213 个课程—词汇匹配（相对于使用相同 505 词集合的原形匹配）。原形及变体按原词去重；可展开查看映射明细。
- 不对任意未审核词形猜测，不拆分连字符复合词，不合并派生词，不识别具体义项或估算全文生词率。词形匹配只影响本篇词汇证据和相关回练排序，不生成作答成绩、不改变复习间隔或备份格式。旧课程 ID、数据、CSS 和词库保持不变。升级前建议备份、保留原访问地址与端口。

# v159 · 综合阅读与词汇学习证据

- 新增两篇 331/340 词的双语综合阅读，20 道不同语境复现填空。217 篇课程；500/500 个目标词均提供至少三个不同后续题干。没有增加目标词总数。
- 正文前新增可展开词汇证据，统计指定目标词与按原形匹配的其他教材目标词，区分无填空记录、最近需巩固、单语境答对、多语境答对。不是全文生词率或掌握率。
- 提供最多三篇可选相关回练，要求指定复现词都有填空记录，优先重叠薄弱词与单语境词；结合可选难度反馈限定篇幅方向。不改变旧推荐、课程顺序、成绩、复习间隔或备份格式。
- 四篇历史复习课补入综合复习目录，原有 ID、正文和练习不变。CSS 与词库保持字节一致。升级前建议备份并保持原访问地址和端口。

# v158 · 500 词阶段目标与阅读反馈汇总

- 新增 12 个目标词和 5 篇双语课（2 篇各 6 新词，3 篇综合复习），12 道新词填空、36 道后续复现、12 道辨析、12 道英文概念短语题、24 个延迟语境。215 篇课程；500/500 个目标词提供至少三个不同后续题干。
- 阅读反馈下方新增可展开汇总，分别显示难度和自估陌生词数的有效记录数及分布，按短/中/长篇分组，并提供最近更新的 8 门课程跳转。每课只取现有最近一次反馈，不推断能力趋势，不新增持久字段；缺失评价不计入对应分布。
- 原词库、历史课程、CSS 与 v11 备份格式保持不变。升级前建议备份、保留访问地址和端口；降级不保证识别新增课程。

# v157 · 阅读反馈与可选回练

- 新增 10 个目标词、5 篇双语课，其中三篇为 227–241 词的综合阅读；10 道新词填空、30 道后续复现、10 道辨析、10 道英文概念短语题、20 个延迟语境。210 篇课程；488/488 个目标词均提供三个不同后续题干。
- 可选记录每课实际难度与自估陌生词数。仅根据难度与篇幅为全部目标词初次填空已有独立答对记录的未完成复习课提供可选建议，不改变常规课程顺序、学习证据、复习间隔或成绩。自估生词数仅记录，不作为推荐条件。
- 三个可选标量字段存入现有阅读记录并随 v11 备份导出；旧课 ID、词库和 CSS 不变。清除反馈保留作答记录；升级前备份并保持访问地址与端口。降级可能无法识别新课记录。

# v156 · 综合长篇阅读与阅读负担统计

- 新增 10 个目标词、5 篇双语课，其中三篇约 250–260 词的综合复习；10 道新词填空、30 道后续复现、10 道辨析、10 道英文概念题、20 个延迟语境。205 篇课程；478/478 个目标词均提供三个不同后续复现题干。
- 文章标题下新增可展开的阅读负担统计，显示段数、估算句数、平均句长及指定新词与复现词数量；不属于 CEFR 等标准化难度评估，亦不代表个人生词率。
- 历史课程、学习记录格式、词库及 CSS 不变。升级前备份并保持访问地址与端口；降级可能无法识别新课记录。

# v155 · 篇幅筛选与词汇扩充

- 10 个新词，5 篇双语课，80 个练习与延迟语境；三轮后续复现 468/468。
- 课程目录显示篇幅与目标词数，支持组合筛选和键盘操作。
- 原词库、历史课程、CSS 与备份格式不变。

# v154 · 长篇渐进阅读与词汇扩充

- 新增 15 个目标词、6 篇双语文章、15 道新词填空、45 道后续复现、15 道辨析、15 道英文概念短语题及 30 个延迟语境。195 篇课程；458 个目标词均具有至少三个不同后续题干。
- 新词课各 5 个目标词，英文正文 131–135 词；三篇交错复习课正文 174–185 词，各复现 15 个目标词。每个新词的四个填空题干两两比较，最高字符相似度 51.91%；文章统计和相似度仅作教学编排辅助，不是标准化难度评估。
- 原词库、历史课程、CSS、学习记录格式及运行逻辑保持不变（版本标记除外）。升级前建议备份、保留访问地址和端口；降级可能无法识别新课记录。

# v153 · 新词扩充与三轮复现同步

- 新增 10 个目标词、5 篇双语文章、10 道新词填空、30 道后续复现、10 道辨析、10 道英文概念短语题及 20 个延迟语境。189 篇课程；443 个目标词均具有三个以上不同后续题干（含三个）。
- 新词四个填空题干两两比较，最高字符相似度 58.46%；报告记录新课英文词数和句数，作为教学编排参考，不作为标准化难度评估。
- 原词库、历史课程、CSS、学习记录格式及运行逻辑保持不变（版本标记除外）。升级前建议备份、保留访问地址和端口；降级可能无法识别新课记录。

# v152 · 第三轮复现全覆盖

- 新增 10 篇双语复习课、95 道复现填空、6 道辨析、6 道英文概念短语题和 12 个延迟语境。184 篇课程，433 个目标词均具备至少三个不同后续题干（100%）。
- 新旧复现题逐词比较字符序列相似度，改写高相似题 emerge；最终最高 62.82%。相似度是措辞辅助指标，不等同于语义差异。
- 原词库、历史课程、CSS、学习记录格式和复习推荐逻辑保持不变。升级前建议备份并保持访问地址与端口；降级可能无法识别新课记录。
- 预设答案匹配不等于自由表达评估。浏览器测试采用模拟存储和时钟，真实 PWA 升级与 Windows 实机状态见验证报告。

# v151 · 第三轮复现与跨主题应用

- 新增 8 篇双语复习课、78 道复现填空、6 道辨析、6 道英文概念短语练习和 12 个延迟语境。174 篇课程，433 个目标词；338 个词具备至少三个不同后续题干（78.1%），全部具备至少两个。
- 逐词比较新旧题干的字符序列相似度，改写三道高相似题，最终最高 64.9%。此检查不是语义等价判断。
- 原有学习记录、复习推荐逻辑、词库和 CSS 保持不变。升级前建议备份并保持访问地址、端口。降级可能无法识别新课记录。
- 预设答案匹配不等同于自由表达评估。浏览器测试采用模拟存储和时钟，真实 PWA 升级与 Windows 实机状态见验证报告。

# v150 · 第三轮复现与跨主题回忆

- 新增 8 篇双语复习课、74 道复现填空、16 道辨析、16 道英文概念短语练习和 32 个延迟语境。课程总数 166，阅读目标词仍为 433；其中 260 个词具备至少三个不同后续题干（60.0%），全部具备至少两个。
- 新题与历史复现题逐词执行字符序列相似度审计，人工改写高相似题干。最高相似度约 63.3%；这是措辞辅助检查，而非语义等价判断。
- 本轮保持 v149 复习推荐逻辑、v11 备份格式、历史练习及词库、样式不变。升级前建议备份，保持访问地址与端口不变；降级后旧版可能无法识别新课的记录。
- 英文概念线索和句框属于提示；预设答案匹配不等于全面的表达质量评估。浏览器回归采用模拟存储和时钟。实际 PWA 更新及 Windows 原生实机验证以验证报告为准。

# v149 · 第三轮复现与英文概念回忆

- 新增 8 篇双语长跨度复习文章、78 道复现填空、16 道语义辨析、16 道英文概念短语题和 32 个延迟表达语境；本轮优先巩固旧词，不增加新目标词。
- 158 篇课程、433 个阅读目标词、80 组课程语义网络。186 个目标词具备至少三个不同后续复现题干（v148 为 108）；全部目标词具备至少两个。复现机会不代表实际掌握率。
- 数据审计保留所有历史课程、练习 ID、词库和 CSS，并验证新增题干确实不同。无额外持久化字段，保持 v11 备份格式。升级前建议备份，保持原有访问地址和端口；降级后新课程记录可能不被旧版识别。
- 英文概念和句框仍属于提示，匹配预设答案不能评价所有自然表达。浏览器回归使用模拟存储和时钟；真实 PWA 升级与 Windows 实机需独立验证。

# v148 · 英文概念回忆与第三轮跨语境复现

- 新增 6 篇阅读、10 个目标词、50 道复现填空、10 道课内辨析、6 道网络迁移题、16 道英文概念短语题与 32 道延迟表达语境。两篇长跨度复习专门覆盖此前仅有两个不同复现题干的 24 个词。
- 150 篇课程、433 个阅读目标词、80 组课程语义网络；全部目标词具备两个不同的后续复现题干，108 个具备至少三个。基础词库及历史课程保持不变。
- 两组新网络可直接定位本课英文概念回忆，优先尚未无提示匹配的题目。题目没有词汇候选项；英文概念线索和句框仍然属于提示，并非完全自由表达。自动检查采用有限的预设短语匹配，未匹配不等于表达有误。
- 沿用原有阅读短语记录与到期复习机制及 v11 备份格式。升级前建议导出记录，保持访问地址与端口不变。降级可能无法显示新版新增课程及练习的记录。
- 复习时钟与 localStorage 测试使用模拟数据，Windows 实机及真实已安装 PWA 升级需另行验证。

# v147 · 语义概念网络与主动表达联动

- 课程语义网络由 70 组增至 78 组：8 个专题、42 条词汇角色说明（含核心词）、16 个双语句法框架、24 道迁移选择题、24 个明确构式链接。
- 语义分类 → 课程语义网络：按中英文概念、成员词、搭配、框架多关键词搜索，支持大小写及全角归一化；复用统一搜索框清除控件。打开网络后可返回目录并恢复关键词和焦点。
- 阅读网络可直接打开相关表达构式或表达意图专题；词条原有网络入口自动接入新增网络。合并重复核心词卡片，网络计数按不同关联词统计。题目沿用原有阅读语义辨析证据，不改变闪卡复习间隔。
- 144 篇阅读、423 个阅读目标词和至少两道不同后续复现题的覆盖率保持不变；词库和 CSS 字节一致，所有原有课程、练习 ID、v11 备份格式保留。此次没有新增阅读目标词。降级可能忽略新版迁移题记录，建议升级前导出备份。
- 实际 Chromium DOM 测试使用模拟 localStorage 与时钟。迁移选择题不代表无提示表达能力，自动匹配也不代表全面语言质量评分。Windows 原生启动及真实已安装 PWA 升级需要实机验证。

# v146 · 表达意图专题训练与语域辨析

- 英语活用 → 表达与构式 → 表达意图：16 类专题可按当前关键词、类型和核心动词的交集，跨分页启动表达辨析、句子表达、无提示篇章或全部篇章练习。
- 134 组构式指南、134 道表达辨析、196 道句子表达、32 道篇章题（12 道无提示）；本轮新增 10 组、30 个不同语境/语域示例、10 道辨析、20 道句子表达（每题至少两种预设合理表达）、6 道无提示篇章。示例不是简单的词汇难度等级，而是语义、语域和场景区别。
- 专题辨析每轮最多 8 道，在当前专题会话中轮换、不重复直到选完；错题可立即重练。专题句子表达每轮最多 12 道，篇章每轮最多 4 道，仅到期或未学题优先。已安排在未来的题目不提前推进，返回恢复筛选条件。专题选择本身不持久化；作答继续沿用原有记录类型。表达辨析仅本轮即时反馈，不计间隔复习。
- 新增两篇长跨度复习文章和 26 道不同题干的复现填空，均使用已有目标词；共 144 篇、423 个阅读目标词，全部至少两道不同后续复现题。词库、历史课程、CSS 逐字节或结构一致。
- 原有学习记录 ID 与 v11 备份格式不变。建议升级前导出备份，保持访问地址与端口不变；若降级，新课程和新增练习记录可能被旧版本忽略或清理。
- 浏览器自动化使用真实 Chromium DOM、模拟本地存储和时钟。预设表达匹配不等于全面语言评分；自由写作使用参考答案及自查。Windows 原生启动及已安装 PWA 升级需要在真实设备验证。

# v145 · 词汇关联学习与跨模块训练

- 142 篇渐进阅读、423 个目标词；本轮新增 5 篇、10 个目标词、34 道复现填空、10 道辨析、10 道短语、20 个延迟表达语境。全部目标词有至少两道不同的后续复现题干。
- 114 个多义词、338 个精选义项；补充 delegate、supplement、remedy、coordinate 的 8 个义项，各有三道识别语境和三道表达提示。
- 在展开词条、阅读选词及独立义项页增加关联学习入口。基于既有记录定位填空、辨析、短语、到期延迟表达或具体义项；相关词族、构式和课程语义网络使用原有入口。义项的识别与表达各自优先到期项，然后未学项；没有待练义项时进入浏览，不提前改变计划。
- 语义辨析看过答案后可独立重练，保留上次作答证据与累计次数，直到新的结果产生；旧词复现详情补充实际练习的提示及搭配。
- 不增加持久化字段，不改复习间隔或学习记录 ID。保留 v11 备份格式，原有词库、历史课程及 CSS 字节一致。升级前建议导出备份并保持访问地址、端口不变；若降级，新课程与新义项记录可能被旧版本忽略或清理。
- 浏览器测试采用 Chromium DOM、模拟本地存储和时钟。自动答案匹配不能评估所有合理英语表达；Windows 原生启动及真实已安装 PWA 更新需要实机验证。

# v144 · 多义词精练与长期复现

- 137 篇渐进阅读、413 个目标词；新增 5 篇（其中 1 篇为早期 12 词的长跨度复习）、10 个目标词、38 道复现填空、10 道辨析、10 道短语、20 个延迟表达语境。全部目标词有至少两道不同的后续复现题干。
- 110 个多义词、330 个精选义项；补充 reserve、withdraw、objective、advocate、attribute、offset、warrant、marginal、articulate、elaborate、capacity、bias 的 28 个义项，各有 3 道识别语境和 3 道独立表达提示，识别与表达分别安排复习。
- 每个义项可单独开始练习；未到期的额外练习重用上一次题干，不写入记录、不修改复习计划、不影响学习历史。返回时恢复原义项按钮的焦点与滚动位置。
- 义项正确复习的间隔增加 60、90 天（原有 1、3、7、14、30 天不变；错答或看答案重置为 10 分钟）。长期到期筛选仅匹配已到期、距上次正确作答至少 14 天的义项。
- v11 备份格式保留。义项记录增加可选字段 `lastRecallGap`，仅在连续两次正确的计划作答之间记录实际时间差；旧记录无此字段时不推断。间隔表示计划作答的时间差，不表示期间从未接触该词。旧版 v143 导入 v144 的备份时可能丢弃该新字段并把阶段 6/7 限制为 5；建议保留升级前备份。所有其他学习记录 ID 保留。
- 样式只调整义项卡片内部间距与滚动定位；继续使用现有主题和 TailwindCSS 构建，无 `!important`。基础词典保持不变。
- Chromium 测试使用模拟 localStorage 和时钟；Windows 原生启动及真实已安装 PWA 升级需实机验证。表达检查基于预设答案匹配，不匹配不意味着其他表达错误。

# v142 · 精确语境回练与新词课程

- 新增 4 篇阅读课程、10 个目标词，各有两套不同后续填空、辨析和短语练习。
- 证据面板可直接定位语境题，自动展开折叠旧词；已查看答案的新词填空可独立重练，保留历史证据。
- 保持 v11 备份格式、旧学习记录 ID、原有词典与 CSS。升级前建议导出备份。

# v141 · 分项学习证据与单题回练

- 124 篇渐进阅读、383 个目标词；本轮新增 4 篇、8 个目标词、26 道复现填空、9 道辨析、9 道短语、18 个延迟语境、2 道篇章练习。全部 383 个目标词至少有两个不同的计划复现题干。
- 学习证据逐词关联填空、语义辨析、课内短语、延迟短语与独立义项；不同统计口径分别标明。新词和复现词按当前课程顺序展示，缺少专门题目不代表能力不足。直接定位相关辨析/短语题目；旧词看过答案后可单独重新练习，历史证据仍保留。
- 不增加持久化字段，不改变现有复习间隔或学习记录 ID。保留 v11 备份格式，旧数据和词典不变；覆盖安装前请导出备份并保持访问地址、端口不变。
- Chromium 测试使用模拟 localStorage 和时钟；Windows 原生启动与实际安装的 PWA 升级需实机验证。短语匹配为预设表达匹配，不代表自由表达评分。


# v140 · 跨语境证据与自适应回练

Added the contextual evidence index, four exclusive evidence states, current-lesson per-word evidence and optional recap-course recommendations. Restarting a prompt or seeing its answer cannot inflate independent-context counts. The reading panel uses the existing theme tokens and responsive grid. Added seven readings, 15 words, 54 recaps, 10 contrast tasks, 7 immediate and 14 delayed phrase prompts, two paragraph tasks. No storage schema or stylesheet changes.

# v139 · 跨语境复现与连贯表达

Added nine consolidation readings completing second recurrence coverage for the original 350 targets, two new-word readings, one new-word consolidation reading, and six paragraph tasks (14 total). Historical IDs and content retained.

# v138 · 句式转换与语义保留

Added eight sentence transformation topics, 16 independent rewrite IDs, 20 new recap contexts, 4 contrasts, 4 phrase tasks and 8 delayed contexts. Topic search and category filters, return navigation, self-review and existing rewrite queue. Fixed custom select wrappers remaining visible when their native controls were hidden. Historical data unchanged.

# v137 · 词族转换与阅读复现

12 new family guides with 36 member entries, 12 self-reviewed rewrites, 20 new recap contexts, 4 contrasts, 4 phrase tasks and 8 delayed contexts. Family group deduplication and exact-headword prioritization. Historical records unchanged.

## v136 · 表达意图索引

新增 16 类表达意图，覆盖全部 124 组构式指南；新增 8 组指南、8 道辨析和 16 道主动表达。与核心动词、类型及关键词交集筛选。保留 v11 备份格式和历史 ID。

# v135 · Core-verb construction index

Added a verb filter to Expressions & constructions, 12 comparative guides and 24 scheduled production prompts. Existing particle guides are indexed automatically by their head verbs. No CSS or schema changes.

# v134 · Particle semantics and consolidation

12 guides, 12 choices, 24 production prompts; two consolidation readings, 20 recaps (10 first and 10 second), four bridges and 36 practice contexts. No CSS or schema changes.

# v133 · Particle-based phrasal verbs and progressive reading

14 guides, 14 choices, 28 scheduled prompts; two progressive readings, 10 targets, 12 second recaps and four bridges. No CSS or schema changes.

# v132 · High-frequency verbs and consolidation

9 headwords / 27 senses with 108 recognition and production contexts. 2 consolidation readings with 20 recaps, 36 practice contexts and 4 construction links. All 340 targets have a recap, 190 have two or more. Existing editorial entries, CSS and backup format unchanged.

# v131 · Polysemy and connected reading

8 headwords / 24 senses, each with two recognition and two expression contexts; 2 progressive readings, 10 new targets, 12 second recaps, 4 reading construction links and direct reading-to-family navigation. Reused theme switch for sense modes. Historical content, raw dictionary, CSS and v11 backup preserved.

# v130 · Balanced learning plan

Allocate due tasks within a bounded priority window; recent seven-day effort and current plan effort guide balance, while preferring fewer small rounds. Four consolidation readings, 40 recaps, 72 contexts; all 330 targets recapped, 168 twice or more.

# v129 · Due-task priority and cross-context reading

All 12 scheduled due routes rank known overdue days with a bounded 2-day bonus for weak latest evidence, and a 1-day bonus for word records with at least two recorded lapses. Missing dates do not masquerade as epoch timestamps. The daily plan ranks due categories by maximum priority, weak-due count and due count, retaining adaptive costs and strict due/new isolation. Delayed expression retains lesson diversity within equal-score buckets. The task grid shows maximum overdue days and due items needing consolidation. Four new readings (82–85), 15 new targets, 28 second-recap contexts, 6 construction links, and 90 authored prompts/contexts. 85 courses (66 progressive, 19 consolidation), 330 targets, 315 have a later recap, 143 have at least two. Historical content, original dictionary, CSS and v11 backup unchanged. Priority is a heuristic, not a validated retention model. Chromium regression, history, priority and reading suites passed with simulated storage/clock.

# v128 · Local activity history and adaptive time estimates

Records up to 2,000 new graded/skip events across the 12 scheduled directions, without answers, drafts or target identifiers. The seven-day view uses local calendar dates. Only uninterrupted plausible question dwell times count toward the time estimate; reveal/skip excluded. Five valid observations within 30 days activate a conservative median blended with default, with bounded adjustment. No retrospective fabrication. Backup v11 has optional `studyHistory`; importing a legacy backup explicitly clears history but preserves the previous v11 module handling. Two consolidation readings (80–81) give 20 existing words a second planned recap, with 36 prompts/contexts. 81 courses (63 progressive, 18 consolidation), all 315 targets have a later recap; 115 have at least two. Historical content and CSS unchanged.

# v127 · Budget-aware review and consolidation

Partial review rounds now honor the remaining time budget. The recommended count constrains the initial deck across all 12 due routes and 11 fresh routes; manual restart uses the ordinary round cap. Word retry cards can extend actual time. Reused the existing segmented theme style for budget controls and preserved keyboard focus on plan refresh. Two review-only readings (78–79) add 20 recap questions, four semantic questions, four phrase prompts and eight delayed contexts. All 315 targets now have a scheduled recap, and 95 have at least two. Previous content, IDs, dictionary and CSS unchanged; backup v11.

# v126 · Daily plan and learning evidence

15/30/45-minute estimates and latest-result signals, plus three progressive readings (75–77) with 15 new targets and 18 recap contexts. This is a derived recommendation, not a time tracker or mastery score.

# v125 · Unified learning center

New sidebar 学习中心 links 12 independent due queues (word recognition/production, sense recognition/expression, context choice/recall, sentence repair, phrase recall, construction production, delayed reading expression, family rewriting, paragraph production) and 11 new-only queues. Due counts cover all registered eligible records; new flashcards use deduplicated TOEFL essentials + Verbal Advantage (up to five); other fresh counts use their respective practice inventories. Delayed expression requires enrollment from reading. The separate course path resumes the earliest unfinished reading or last opened lesson. Each queue uses existing stable IDs, grading and intervals; never treats practice counts as mastery. The center derives counts only when visible, on focus/visibility and at one-minute intervals. The practice mode selectors keep due/new-only isolation on restarting a round; direct guide practice remains unrestricted. Session-only academic choice is deliberately not scheduled. No changes to editorial data except version, dictionary, CSS or backup schema v11. Existing backups load and export without extra progress keys. Before upgrading, export progress, close the old launcher, overlay files and restart at the same origin. Chromium regression covers all 12 due and 11 fresh routes, seeded import/export, reading continuation and clock advancement using simulated storage/time; native Windows and installed PWA lifecycle not verified.

# v124 · Word family directory and scheduled rewriting

All 61 curated families are now searchable by headword, member, part of speech and Chinese usage notes, with four editorial topic categories and 12 cards per page. Open 英语活用 → 精编词族 or use the dictionary family buttons. All 61 existing sentence rewrites now have independent `family-rewrite:<id>` records in the existing learner storage and backup v11 envelope. Self-review checks cover target form, preservation of meaning and natural grammar/collocation; only independent submission and all checks permit longer 3/7-day intervals, while reveal or incomplete checks schedule tomorrow. Up to eight due/new rewrites per scheduled round, excluded from ordinary mixed practice. Direct guide practice bypasses due filter. Existing quick dictionary rewrite remains unscheduled; use the dedicated practice button to save progress. Drafts persist only within the current round, not across reloads. All prior editorial content, dictionary and CSS unchanged; categories are learning topics, not etymological classifications. No automatic language scoring. Upgrade by exporting progress, closing launcher, overlaying files and restarting at the same origin.

# v123 · Academic word families

15 additional curated word-family guides (52 forms) and 15 open-ended sentence transformations; 61 guides and 61 rewrites in total. New overview notes distinguish grammatical function and meaning; current and unlinked forms use existing theme-aware ink. Six forms are explained without independent dictionary entries. Dictionary, other editorial content, CSS and backup schema v11 unchanged. Rewrites are temporary, self-guided and not scheduled. Upgrade by exporting progress, stopping the launcher, overlaying files and restarting at the same origin. Native Windows and installed PWA upgrade not tested.

# v122 · Guided paragraph production

Eight new paragraph tasks, two per discourse guide, with 24 content self-check items. Choose 英语活用 → 主动练习 → 篇章表达 · 自查, or open a discourse guide. No automatic language grading. Drafts persist when switching tabs in the current round only; not stored after reload. Submitted self-review is recorded separately from exact sentence matches. Revealing the model or incomplete self-check schedules tomorrow; completed self-check permits 1/3/7-day self-rated intervals. Ordinary mixed practice excludes paragraphs by design. At most four paragraph tasks per scheduled round. Existing data and CSS unchanged; backup schema v11 remains, with new paragraph IDs and scalar selfReviewed/lastResult fields. Export progress before downgrade. Chromium test uses simulated storage and time; native Windows and installed PWA upgrade not verified.

## v121
- Add three readings and 72 associated questions/contexts.
- Add four discourse guides, four choices and eight active production prompts.
- Add 29 contextual construction links (20 in existing lessons and 9 in new ones).
- Preserve old passage and question IDs; only optional links added to ten prior courses.

## v120
- Add three original readings: capacity and control, preliminary evidence, negotiation and generosity.
- Add 15 new target words, 18 recap contexts, 15 semantic questions, 6 phrase tasks, 12 delayed production contexts and 6 network transfer questions (72 contexts total).
- Link nine explicit contextual constructions to existing guides. Keep lookup and translation controls above the optional panel.
- All previous reading and exercise IDs, dictionary, styles and v11 backups retained.

## v119
- Add 10 semantic preposition guides, 10 choices, 20 typed contexts.
- Preserve all earlier data, IDs and styles.

## v118
- Add 12 preposition construction guides with 12 choice and 24 typed production contexts. Existing due scheduling and guide-specific practice apply.
- Preserve all previous editorial data, IDs, dictionary and CSS. No new state schema.

## v117
- Add 32 authored full-sentence construction-production tasks (two for each of the 16 v116 construction guides). Link them directly from guides and add a construction filter to the existing active-practice pane.
- Distinguish independent predefined-answer match, unmatched answer and explicit reveal; do not equate unmatched answers with incorrect grammar. Revealed/unmatched tasks can only be scheduled for tomorrow, independent matches offer 1/3/7-day intervals. Keep cumulative independent matches and last result in the existing learner progress store. The construction queue excludes future scheduled items; guide-specific manual practice remains available. Existing choice and legacy practice remain intact.
- Reuse existing components and mt-3 spacing, no CSS change. Preserve all v116 editorial records, dictionary, IDs and v11 backup envelope.

## v116
- Expand academic expression into Expressions & Constructions: 16 guides and 16 sentence-choice tasks in four new categories; preserve the 36 academic guides and questions. Add ten linked contrast guides. Reuse current UI, session-only quiz and dictionary links. Use the existing gap-2 utility to separate dictionary links from the practice action in expression cards. No new storage fields or CSS.

## v115
- Add 40 selected senses across ten core verbs and 160 authored contexts. Emphasize causative, result-state, motion, transfer and light-verb constructions. Preserve all old data, IDs, storage and styles.

## v114
- Add 32 selected senses for hold, serve, run, set, take, stand, turn and strike. Each includes bilingual examples, grammar frames and two recognition plus two typed production prompts. Preserve all previous sense IDs and records, base dictionary, courses and CSS.

## v113
- Three original new-word readings (15 source-list targets) and one consolidation reading; 28 new lesson-specific recap variants, 90 prompts/contexts, 5 contrast guides, 2 new bilingual pairs and 9 new usage records. Existing course IDs, questions, CSS and v11 storage format unchanged.

## v112
- Five cross-topic consolidation readings cover the remaining 50 targets without planned recaps; all 255 targets now have at least one planned subsequent recap. Add 50 contextual recall questions, ten semantic questions, ten phrase tasks and twenty delayed contexts. No new target words or schema changes. Preserve historical courses, IDs and CSS.

## v111
- Four interleaved consolidation readings, 40 first planned recaps, eight semantic questions, eight phrase tasks and sixteen delayed contexts. Explicit recurrence covers 205/255 targets, up from 165. No new target words.
- Enable repeatable review rounds; retain previous evidence, cumulative attempts, completion history and phrase progress, with independent first-attempt classification per round. Keep scalar v11 backup structure. Old content and CSS unchanged.

## v110
- Four consolidation-only readings, 36 first planned recaps, eight semantic questions, eight phrase tasks and sixteen delayed contexts. No new target words. Separate recap-based course completion and score, directory track and existing flashcard links. Historical content, CSS and v11 backup structure unchanged.

## v109
- Add three readings (models and observations, argument clarity, system boundaries), 15 gap-led targets and 18 first planned recaps; six contrasts and 72 prompts/contexts. Audit per-word recurrence positions and lesson intervals. Existing lessons, IDs, runtime dictionary and CSS unchanged.

## v108
- Add three readings about causal evidence, logical validity and negotiation. Prioritize 18 old targets that had no planned recap. Add 15 source-list targets, 72 prompts/contexts, five contrast guides and four new usage records. Preserve old IDs and CSS.
- Audit explicit recap distribution, with remaining gaps recorded in docs/recap-audit-v108.json.

## v107
- Three original readings (measurement quality, conversational focus, iterative improvement), 15 source-list targets and 72 prompts/contexts. Review 19 word pairs and usage entries; add six contrast guides.
- Four missing contrast headwords are independently edited supplements, not corpus-ranked entries; all 450 editorial contrast groups resolve. Correct supplement provenance label and initial static counts.
- Release consumed embedded source text in live DOM after successful loading and validation; no measured heap reduction claimed.
- Preserve existing runtime word-object digest, old lessons and IDs, original compressed dictionary, CSS and v11 backup.

## v106
- Stream external compressed word data into native decompression; retain buffered fallback and the standalone path. Use a single headword map and direct correction lookups. Combine curriculum coverage counts in one pass.
- Add two readings, ten gap-led targets, 48 prompts/contexts, ten reviewed pairs and usage records, four contrast guides.
- Verify exact runtime word-object checksums, identity of lookup values, streamed and buffered browser paths, and both new lessons. Headword setup median 29.0 ms to 18.7 ms; overall inline loading timing showed no stable gain.

## v105
- Build the exact shared-sense index in cooperative slices with a shared promise and publish only complete results. Deep dictionary content appears without waiting for the whole index; the synonym placeholder is replaced only while attached. Retain a retry path on failure.
- Add two original readings, ten gap-led target words, 48 prompts/contexts, ten reviewed pairs and usage records, three contrast guides. Existing learning IDs, raw dictionary, CSS and v11 backup unchanged.
- Verify full index checksum, 12 final deep HTML comparisons and both new reading lessons in Chromium.

## v104
- Render deep dictionary details on first disclosure, including programmatic and keyboard opening; retain hydrated DOM on close/reopen. Build the shared-sense index only when needed, using the original exact normalized-sense matching algorithm.
- Review 15 argumentation-related word pairs and usage records; add 2 usage records and 4 contrast guides. No CSS, study ID or storage schema changes.

## v103
- Incremental detail updates and progress buttons; retain existing article and header nodes, preserve open disclosures and rewrite drafts while marking words. Preserve keyboard focus and prevent repeated-key toggles. Same-page adjacent navigation uses local updates; cross-page and progress-sensitive filters retain full result updates.
- Count metrics only from dictionary-backed progress records.
- 13 reviewed word pairs and usage records (2 new pairs, 8 new usage entries), 5 new contrast guides. Existing courses, sense IDs and CSS unchanged.
- Chromium event-handler benchmark and interaction checks, simulated localStorage.

## v102
- Defer collection counts, GRE priority set and hidden preposition, learner, precision and atlas panels until first use; remove an unused full-corpus scan. Native base64 decoding when available with compatibility fallback.
- Apply cooperative search to filter changes; preserve cached and empty query behavior.
- Two original readings, ten gap-led target words, 48 new prompts/contexts, ten reviewed pairs and usage records, four contrast guides. Existing IDs and CSS unchanged.

## v101
- Prepare full-text fields in short idle slices; cancel obsolete input queries, keep previous results until a complete result is ready, and preserve IME and the bounded prefix cache. Cold matching uses cooperative slices (target 6 ms, not a hard guarantee). Non-input synchronous callers retain their existing behavior.
- Cache headword and regional search text, bypass unnecessary Unicode normalization for ASCII, and leave the original search semantics intact.
- 15 reviewed bilingual definitions/usage records, 2 new curated entries, 11 new usage records, 3 new contrast guides. All lessons, senses, exercise IDs, raw dictionary and CSS unchanged.
- Browser test: 18 search comparisons, cancellation, clear, IME, idle completion and responsive usage display. Timing report distinguishes total matching time from maximum slice duration.

## v100
- Reuse cached lexical candidates on repeated searches and progressively longer substring queries; still apply current filters and progress independently.
- Search nested curated usage notes; support explicit multiple parts of speech; direct linked-word lookup, one render.
- Previous/next across page boundaries; skip generation of collapsed detailed panels, and skip identical filter summaries. Respect main search IME composition.
- Alphabetical sense directory, 24 visible words plus current selection, expand on demand; matching quiz still uses full filtered scope.
- 20 revised definitions and usage records, 9 new usage entries, 8 new contrast guides. All existing study data and styles unchanged.
- Verify v100 cache against brute-force results, compare search/filter time to v99, verify archive references and overlay.

# Lexicon v99

- Four original readings targeting uncovered TOEFL and Verbal Advantage vocabulary; 20 targets, 24 recap appearances, 96 new prompts/contexts.
- Added 12 independent searchable editorial headwords, completing the 46 existing word-family guides. No fabricated corpus frequency or exam-list membership.
- Revised 32 bilingual definitions and usage records; eight new contrast guides. Total: 20,833 headwords, 4,251 bilingual entries, 1,395 usage records, 413 contrasts, 36 readings, 180 targets, 1,634 prompts.
- Preserved all existing lesson and sense IDs, original compressed source dictionary and v11 schema. Improved dark-mode rewrite-label and textarea placeholder contrast using existing theme tokens.

# Lexicon v98

- Three original progressive readings: memory and emotion, resource cycles, and behavioural incentives; 15 new targets, 18 recap appearances, 72 authored prompts and contexts.
- Eight high-frequency polysemous headwords, 23 selected senses, 46 recognition and 46 typed prompts. Distinct countable practice-task and uncountable physical-activity senses of exercise.
- Revised 39 bilingual definitions and usage records (15 new bilingual entries, 31 new usage records), 15 new contrast guides. Total: 32 readings, 160 targets, 179 senses across 63 words, 1,538 authored prompts/contexts.
- All 29 old lessons, 156 old sense units, identifiers, base word data, CSS and v11 backup schema preserved. Two targeted Chromium suites passed using simulated storage. Native Windows launch and installed offline updates not tested.

# Lexicon v97

- Nine high-utility polysemous headwords, 26 selected senses, 52 recognition contexts and 52 typed expressions.
- Revised 32 bilingual definitions and usage examples (3 new bilingual entries and 21 new usage notes); 11 new contrast guides.
- Preserved all 29 reading lessons, 130 pre-existing sense units and prompts, original 20,821-word dataset and CSS. Total 156 selected senses, 55 headwords and 1,374 authored exercises.
- Corrected stale package metadata and README launch instructions.
- No new storage schema. Chromium display, recognition, typed expression and v11 export/import tests passed with simulated localStorage. Native Windows launch and installed PWA updates remain untested.

# Lexicon v95

- Six additional academic expression guides, 36 total; 72 linked dictionary headwords. Added 36 full-sentence precision choices, with an independent explanation for each of 108 alternatives. Topics cover causality, evidence, comparison, conditions, scope and research methods.
- Independent session-only rounds (up to eight randomized questions), category selection, missed-only retry and exact guide-to-question links. Answer selection does not affect the existing spaced-review queues. Scores do not measure mastery. Single-column options and textual answer markers use existing components and CSS.
- Original word data, all other editorial fields and first 30 academic guides remain unchanged. v11 backup format unchanged. Corrected stale sidebar version and refreshed service worker cache. Chromium functional tests and 14 theme/width combinations passed with simulated localStorage; native Windows execution and installed offline update not tested.

# Lexicon v94

- Academic expression tab within English in context: 30 original bilingual patterns across six communicative functions, searchable and category-filterable. 59 existing dictionary headwords linked in both directions. Each pattern provides a complete example, translation and usage boundary.
- Reuses the existing cards, filters and styles; no new stylesheet rules. Existing learner tabs and navigation tested.
- Existing editorial data (apart from version), base dictionary, CSS and learning storage format preserved. No new graded exercises or scheduling changes. Word-entry links perform ordinary text search and may return additional relevant matches.
- Actual Chromium tests with simulated storage: bilingual/category filters, empty results, linked headwords, 14 responsive theme/width cases, existing tab navigation. Native Windows and installed-PWA offline update not tested.

# Lexicon v93

- 26 additional editorial family/usage groups, 46 total; 118 distinct forms, 106 linked dictionary headwords and 12 reference-only forms.
- 46 ungraded sentence rewrites, including explicit notes on collocation, grammatical structure, agency and modality. Model answers remain collapsed until opened; draft input is not saved and is preserved on answer toggle.
- Previous family groups, reading lessons, review data, base dictionary and CSS preserved. No storage schema change.
- Actual Chromium bridge/rewrite tests passed, including 28 responsive cases. Release manifest and incremental overlay validated.

# Lexicon v91

- Searchable course directory with four primary learning themes, course number, titles, target and recap vocabulary, completed/unfinished filters, result counts and a direct directory jump. Filtering does not select a course or alter review scheduling. Shared search and select components; CSS unchanged.
- Two original readings on trends and economic inequality, ten new targets, twelve separate recap contexts, ten fills and ten semantic questions, four transfer questions, four phrase prompts, eight delayed contexts. 1,012 authored prompts in total.
- Ten bilingual explanations and usage records refined; three contrast guides added. First 22 lessons, existing exercise identifiers and v11 backup schema unchanged.

# Lexicon v90

- Three new original progressive academic readings (22 total): logical reasoning, scope and composition, quality of arguments. 15 unique additional target words (110 total), 18 lesson-specific recaps, 15 contextual fills and 15 semantic choices, 6 transfer prompts, 6 phrase-production prompts and 12 delayed contexts. Total authored prompts: 964.
- Refined 12 bilingual definitions, 4 usage records (2 new), 3 contrast guides. Formal logical entailment versus ordinary pragmatic implication; whole-to-parts versus parts-to-whole constructions; persuasive appearance versus sound reasoning.
- Old 19 lessons, networks, recap prompts and identifiers preserved. Existing delayed contexts and schedule unchanged, v11 backup format unchanged. CSS byte-identical to v89.
- Answer matching remains limited to authored alternatives; no open-ended correctness claim. Course coverage refers to local wordlists, not official examination coverage.

## v96 — Content depth and coverage
- Five original readings (25 new target words), 30 contextual recap prompts, 25 typed target prompts, 25 semantic prompts, 10 semantic transfer prompts, 10 in-course phrases and 20 delayed contexts (120 questions total).
- Reviewed 45 bilingual definitions and 45 usage records (including 6 and 22 newly curated entries, respectively), added 12 contrast groups.
- Added 14 sense units across sanction, obscure, integral, adhere, accommodate and mandate, with 28 recognition contexts and 28 typed expression prompts. Existing 116 sense IDs are unchanged.
- Curriculum, semantic networks, existing phrase variants, academic guides, and old question IDs preserved. Existing CSS and raw dictionary unchanged.
- Chromium tests: five new lessons and phrase enrollment/rotation; new sense recognition, production and backup; curriculum/coverage, existing academic choice and learner tabs. Test fixtures use simulated localStorage.

## v143 — Uncued transfer
- Added six free-transfer paragraph tasks with post-submission expression notes and a dedicated new/due/normal practice filter; retained the existing paragraph record type and self-review intervals.
- Added four reading lessons, ten TOEFL-tagged targets, 27 recap prompts, ten discrimination and phrase prompts, and twenty delayed phrase variants. All 403 targets retain two distinct later recap stems.

## v185
- 15 new law, sociology and public-administration reading targets; 10 bilingual lessons; 52 contextual reviews, including seven prior-target occurrences.
- 3 semantic networks (21 edges, 6 expression frames, 9 transfer questions), 15 concept prompts with 30 delayed alternatives, 6 transformation guides and 12 rewrites.
- Existing editorial content, dictionary, CSS and progress identifiers retained; versioned offline cache updated.

## v189 — Targeted practice rounds
- Start up to six eligible reading exercises from the current targeted-practice filter, in recommendation priority order, at most one per word. Native cloze, recap, semantic and phrase tasks retain their question IDs and scoring.
- Recaps start with context only and progressively expose English then Chinese clues. Existing `rcue:` records capture the strongest clue displayed in the current successful attempt; earlier sessions and outside exposure are not inferred.
- Return to the learning center with separate task-type results and cue counts. Skips and unfinished items are not scored. Exposed/completed tasks, flashcards and timed reviews stay outside the continuous round.
- No changes to editorial data, dictionary, CSS or persistent storage schema; round summary is transient.

## v190 — Cue-dependent retest and explicit pause
- Retest a previously assisted success in an untouched context after at least three days. This is a rule, not calibrated retention. Historical unknown cue levels remain unknown. Direct retest opens context-only focused practice.
- Explicit pause saves a local 24-hour checkpoint, including queue, position, outcome, cue exposure and current draft/selection. It is not included in exported study scores. A changed relevant course record or expired/invalid checkpoint prevents restore. Resume consumes the checkpoint; ordinary exit or an unexpected close without pausing is not recoverable. A new version does not promise to restore an old checkpoint.
- All teaching data and CSS remain byte-identical to v189. Existing review schedules unchanged.
- Chromium tests use synthetic clock/storage; fresh-page initialization was tested using persisted storage copied into a new page. Actual PWA upgrade and native Windows execution not verified. Full course layout run timed out in v190.

## v201 — expanded cross-context review
Ten new review-only lessons, 60 distinct contextual recall items, 30 semantic contrasts and 10 uncued paragraph tasks. Existing lesson IDs, scores, dictionary, CSS and scheduling rules remain unchanged. Upgrade over v200 after exporting a backup.

## v244
- VA Level 10: 16 additional headwords, 20 micro-context lessons, 80 contextual cloze prompts (16 initial and 64 recap), 32 semantic-choice questions. Local VA coverage 469/500.
- Course directory: distinguish no cloze evidence, ongoing cloze work, and historical completion. Wrong attempts and revealed answers are evidence of starting, not independent recall. Reading feedback alone does not count as a cloze attempt. Optional recap attempts in mixed lessons do count as starting. Completion and score retain the existing main-exercise semantics. Directory cards show both target and recap counts and label independent-correct counts.
- Historical lesson IDs, editorial records, base dictionary, local storage keys and completion rules remain unchanged. Upgrade by overlaying the v244 update onto v243; retain a backup of learning records.

## v252 — Life sciences and local cloze drafts
- Added 12 original bilingual academic readings (8 new target headwords, 48 new recap items, 16 semantic questions); the local VA inventory remains fully covered.
- The reading cloze draft store uses a separate `lexicon-reading-drafts-v1` key, bounded to 40 recent lessons, 24 items per lesson, and 240 characters per answer. Navigation restores only matching stems and unfinished inputs. Submission, reveal, clear and explicit restart remove relevant drafts. Storage failures retain the current in-memory copy; drafts are not grades or included in progress exports. Linked navigation history remains session-only. No migration of scored reading records is required.
- Browser tests use an injected storage adapter; actual native PWA persistence and Windows execution require device verification.

## v266
- Added eight local TOEFL headwords for geometry, 12 connected bilingual readings, 56 fill-ins and 16 semantic questions. Existing lessons and stems are unchanged.
- Added a draft directory shortcut and progress filter, with valid per-lesson draft markers, live membership, and shared restoration validation. Unassigned recap keys, stale stems and disabled questions are excluded. Typing within an existing draft does not re-render the directory unless membership changes.

## v268
Adds eight quantitative reasoning and language structure targets, twelve readings, and a persistent visual word-mark preference. The previous course IDs, stems, answers and data are unchanged. Hidden marks retain word lookup and keyboard access.
