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

## v216 · Personalized reading
Open 渐进阅读 → 个性化选读 (or 学习建议 → 个性化综合阅读). Select load and length; recommendations use existing local cloze evidence, not actual unknown-word counts or CEFR. No new storage.

## v215 · Adaptive context-review timing

Device-local timing samples (last 30 valid samples within 30 days) adapt delayed-context review estimates after five samples; no changes to learning or archive schemas. Reset from Daily plan. Estimates include feedback time and exclude interrupted/resumed partial items, skips and reveals. Older releases ignore the separate timing key.

## v214 · 每日计划与延迟语境复测

学习中心 → 学习建议 → 核对延迟语境复测。核对仅在手动点击时读取归档，不改变历史。常规到期任务先分配预算；剩余时间按每题 60 秒（暂定估计）安排最多 6 道不同语境，再考虑新内容。开始前重新核对候选题、预算和课程记录。离开学习中心后清除临时预览，返回需重新核对。若归档不可用，常规计划保持可用。新增历史、生态与公共资金分配三篇 200+ 词综合复习（18 道复现、9 道辨析、3 道篇章表达）。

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

## v195 — Local progress backup archive

Open Learning center → 管理本机备份归档, or Learning report → 本机备份归档. Create immutable snapshots from the currently persisted learning records and journals, list them, download the existing v12 JSON format, or delete an individual snapshot. Restore through the existing import control. The separate IndexedDB database uses one transaction for metadata and payload, with CRC32 and UTF-8 byte-length verification on export. It refuses to overwrite old archives at eight snapshots or 32 MiB of JSON payload (browser overhead/quota are separate). Snapshot reads compare localStorage bytes before and after validation, but are not a cross-store atomic read. Clearing site data can remove all local archives; save external JSON backups. No automatic live-journal migration, cloud sync, or cross-tab guarantee for grades. Native IndexedDB navigation was blocked in the test environment; Chromium integration tests use a deterministic simulated backend.

## v194 — History retention and query reliability

The learning center now reports separate retention limits: 2,000 regular study events, 2,000 reading semantic/phrase evidence events, and 4,000 reading cloze/recap events. All are rolling limits, not a complete archive. No new storage keys or backup schema are required. The v12 backup format remains unchanged. Export before updating or downgrading, and use the same origin. History panels react to storage notifications; exporting refreshes the latest persisted histories. Only the history journals are refreshed, not every learning-progress store. Concurrent read/modify/write operations are still not transactional. See migration notes for details.

## v193: Word profile

Open the learning center and expand 个人词汇证据 / Word profile. Filter by word, exercise type and time period; inspect separate outcome counts and paginated event history. Only explicit word associations from catalog IDs are used. Free-writing and older aggregate history can be unattributed. Existing backup controls include these events.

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

# v180 · 工程表达、资源利用与双向词族改写

新增 10 个目标词（specification, configuration, modification, adjustment, alignment, utilization, optimization, coordination, integration, estimation）、5 篇双语阅读（含 296 词综合长篇）与 5 组双向词性转换专题（10 道改写）。600 个目标词均有至少三轮不同后续语境；1,959 道复现题全部具备英文线索。旧词库、历史课程、CSS 及学习记录保持不变。增量包请覆盖 v179，保留原访问地址，并提前导出 v11 学习记录备份。

# v179 · 服务连续性与词族学习

新增 5 个目标词（continuity, disruption, recovery, restoration, degradation）、4 篇双语阅读（含 306 词综合长篇）、5 组词族和对应句式改写、1 组语义网络。590 个阅读目标词和 1,929 道复现题，均具备完整的三轮复现及英文线索。旧词库、历史课程、CSS 及学习记录保持不变；覆盖更新前请备份原学习记录。

## v178 · Analytical and regulatory vocabulary

Ten new targets, five bilingual lessons and two curated semantic networks cover data analysis and institutional authority. The new networks connect fourteen vocabulary nodes (ten new, four historical), four sentence frames and six transfer questions. All 585 reading targets retain at least three different later recap stems; all 1,914 recap occurrences have contextual English clues. No UI, scoring or storage changes beyond version references.

## v177 · Focused cross-course practice and per-type feedback

Choose 仅语义辨析 or 仅英文短语 under 跨课回忆设置 to focus on one native exercise type; recap-only remains the default. Combined and focused rounds show separate final outcomes by type and optional follow-up suggestions based on wrong, revealed or assisted responses. Pending or skipped items do not imply weakness. The original eight-word cap and records remain unchanged. Five resource-management targets (funding, expenditure, procurement, distribution, provision), four bilingual lessons and 40 exercise/delayed contexts bring the curriculum to 575 targets and 271 lessons, with English clues for all 1,884 recap occurrences.

## v176 · Mixed-skill practice and service lifecycle vocabulary

Optional combined practice rotates cloze, semantic choice and English-concept phrase completion, up to eight distinct previously attempted target words. The cue scope applies to recap cloze only. Native question records are reused; hinted phrase matches remain separate. Four bilingual lessons and five new targets bring the curriculum to 570 words and 267 lessons. All 1,869 current recap occurrences retain an English clue.

## v175 adds ten reading targets, five bilingual lessons and full contextual English recap clues for all 565 targets and 1,854 current recap occurrences. No learning-record format or UI behavior change.

## v174 · Complete exact-stem English recall coverage

All 555 target words now have English clues for every stored recap stem (2,027 distinct word–stem associations, covering all 1,824 active recap occurrences). Added 173 words and 680 associations, including separate definitions for polysemous cases such as objective, validity, transparency and integrity. The mixed-recall settings display active-stem coverage; both scopes and all three cue modes remain available. No new lessons, no new progress fields, no changed scoring.

## v173 · English clue expansion and mixed-recall round summaries

Added 105 clue words and 315 exact-stem associations (382 words, 1,347 associations, 1,281 of 1,824 fresh recap occurrences). Reviewed sense-specific cases include didactic, confirm, regulate, consistent, significant, establish, censure and random. No new reading lessons: all 258 lessons and 555 target words are retained. The cross-course recall exit message now summarizes final outcomes for this round only: correct, answer viewed, still incorrect, skipped without attempting, and pending. A previously wrong question skipped this round is a skip, not a new wrong attempt; repeated attempts count once by final outcome. Early exit preserves pending items. This is an ephemeral summary, not a new score or stored history.

## v172 · Reviewed-English-only mixed recall and evaluation vocabulary

In 阅读 → 跨课回忆设置, select 题目范围 → 仅有英文线索 to select only eligible, exact-stem reviewed English prompts. Filtering precedes word prioritization and the eight-word cap. This does not change the starting cue automatically; use 英文线索（如有） to start in English. Empty restricted queues explicitly suggest switching to all contexts. Scope is session-only and affects new rounds, not scores, scheduling, or backups. 258 lessons, 555 targets, 277 clue words, 1,032 exact stem pairs.

## v171 · Queue-specific cue guidance and measurement vocabulary

The mixed-recall settings preview the next queue, available exact English clues and number of distinct queued words with current English/context correct records. The suggestion is optional and does not change the selected cue: try context-only when at least three and at least half the queued words have such evidence; otherwise suggest English when at least half the actual prompts have an English clue. No new scores or storage fields. 254 reading lessons, 550 targets, 182 cue words and 740 exact clue pairs.

## v170 · Cue evidence and expanded English clues

Choose the starting cue in 阅读 → 跨课回忆设置 before entering a mixed round. Switching from Chinese to English or context-only does not retrospectively make a response less assisted: the strongest cue displayed during that question visit is recorded only on a correct response. See 跨语境学习证据 → 跨课回忆 · 线索记录. The statistics count currently correct recap items, not distinct mastered words or lifetime attempts. Prior visits, external reference use, and ordinary practice are not classified. English clues cover 117 words and 527 exact stem pairs. No new reading lessons; 250 lessons and 545 targets are preserved.

# v169 — 渐进提示与英文语境回忆

跨课回忆新增中文线索、英文线索（如有）及仅英文语境三档。线索绑定实际题干，不猜测词典义项。缺少英文线索时明确显示纯语境提示；切换不清空当前输入、不改变原题评分或复习间隔。每轮默认中文，模式仅在本轮保持。57 个目标词、238 个确切题干具有审核过的英文线索，包含多义词的语境区分。新增十个目标词、五篇双语课与 80 项练习及延迟语境；250 篇课、545 个目标词全部至少三个不同后续复现题干。

# v168 — 跨课回忆

阅读操作栏新增「跨课回忆」。仅从有实际填空历史的目标词中选择尚未答对、当前可作答的复现语境；优先薄弱词，每轮最多八个不同词，尽量分散课程。直接使用原题，保留中文提示，不自动重置已查看答案题。退出恢复原课程、译文和未提交草稿；临时跨课位置不写入阅读位置。跳过不记录作答，放弃当前临时输入。本版新增 intervention、sufficient、justification、sustainable、biased 五个目标词，四篇双语课和六道历史词新复现题。

# v167 · 单题专注回忆

阅读正文后点击「专注回忆」，按本轮未处理的语境题、旧词回练（含原来折叠的可选项）及短语题顺序练习，一次仅显示一题，隐藏正文、目标词表及其他题目。题目原有中文或英文线索保留，提示和查看答案的记分逻辑不变。跳过不记录作答，退出或 Esc 恢复正文与本课草稿；换课或切换模块自动退出。新增四篇双语阅读及五个目标词（correlation、inconsistent、reversible、irreversible、systematically），241 篇课程、530 个目标词均提供三个不同后续复现题干。

# v166 · 下一步学习指引与跨阶段复现

阅读操作栏的主要建议按钮按本轮记录定位未处理的语境题、辨析、短语回忆、关联自主表达和最早未完成课。手动入口保留，建议不改变成绩或到期时间。新增 4 篇阅读（最长 329 词）、5 个新词、24 道复现题（含 9 个历史目标词）、49 项练习与延迟语境，237 篇课程、525 个目标词均有三轮不同后续复现。

# v164 · 从阅读到自主表达

## v165 · 阅读优先

正文置于学习建议和证据之前，按语境练习、复现、语义与短语回忆组织。目录、建议、学习证据使用原样式快捷跳转；无对应练习时隐藏入口。新增 4 篇阅读、5 个目标词、40 项练习与延迟语境，10 篇文章共 20 个自主表达入口。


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

- 新增 10 个目标词、5 篇双语课程及 80 个练习与延迟语境。现有 200 篇课程、468 个目标词均提供至少三个不同后续复现题干。
- 目录新增按英文空白分词计数的文章篇幅筛选（≤120、121–180、≥181），可与主题、进度及关键词联合筛选。篇幅不代表校准后的难度等级。
- 保留历史课程、词库、CSS 与学习记录格式。筛选不修改当前课程或复习记录；升级前建议备份并保持原访问地址及端口。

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

120 progressive readings, 375 targets, and all targets have at least two distinct planned later recap prompts. Seven new lessons, 15 new target words, 54 new recap prompts, 10 semantic choices, 7 phrase exercises with 14 delayed variants, and 2 new paragraph tasks (16 total). A derived context-evidence panel deduplicates normalized question stems, treats revealed answers as non-independent, keeps flashcard self-ratings separate, and suggests later practice for attempted words. It adds no storage fields and does not change spaced-repetition intervals. The existing CSS, dictionary and prior lesson IDs are unchanged. Actual Chromium UI checks and Linux HTTP asset tests passed; the localhost PWA upgrade and offline reload were blocked by browser administrator policy. Native Windows execution was not tested. Export v11 progress before upgrading.

# v139 · 跨语境复现与连贯表达

12 new readings, 10 new TOEFL/Verbal Advantage targets, 112 fresh recap contexts, 14 semantic questions, 12 phrase tasks with 24 delayed variants, and 6 guided discourse tasks. All 350 previous targets now have at least two later recap lessons; all 360 targets have at least one. Explicit track membership for new lessons. Dictionary and stylesheet unchanged. Export v11 progress before upgrading. Actual Chromium UI regression and Linux HTTP asset checks passed; localhost navigation was blocked by the test environment administrator policy, so actual service-worker upgrade/offline reload remains unverified.

# v138 · 句式转换与语义保留

8 sentence transformation topics and 16 self-reviewed drills (89 total rewrites including 73 families), two consolidation readings (101 total), 20 second recaps (252 of 350 targets have at least two), four construction bridges. The existing rewrite queue now includes both families and transformations. No CSS or schema changes. Export v11 progress before upgrading.

# v137 · 词族转换与阅读复现

12 new editorial word families and 12 scheduled rewrites (73 total), two consolidation readings (99 total), 20 second recaps (232 of 350 targets have at least two), four construction bridges. Family index deduplicates members with different parts of speech and ranks exact headword matches first. No CSS or schema changes. Export v11 progress before upgrading.

## v136 · 表达意图索引

新增 16 类表达意图，覆盖全部 124 组构式指南；新增 8 组指南、8 道辨析和 16 道主动表达。与核心动词、类型及关键词交集筛选。保留 v11 备份格式和历史 ID。

# Lexicon v135

Core-verb index: 45 verbs across 38 guides, with exact intersection of verb, topic and text search. 12 new cross-particle guides, 12 choices and 24 scheduled production prompts. Reading content unchanged (97 lessons). Existing records and v11 backup unchanged. Export before updating; overlay and restart at the same origin.

# Lexicon v134

12 new particle guides (in, on, back, along, across, around), 12 choices and 24 scheduled production prompts. Two consolidation readings add 20 recaps, 36 practice contexts and four construction links. All 350 targets have a later recap; 212 have two or more. Existing IDs, dictionary, CSS and v11 backup unchanged. Export before updating; overlay and restart at the same origin.

# Lexicon v133

14 particle-based construction guides (up, down, out, off, over, through, away), 14 scenario choices, 28 scheduled production prompts. Two progressive readings add 10 targets, 12 second recaps, four construction bridges, 48 reading practice contexts. 95 lessons, 350 targets. Existing IDs and backup v11 unchanged. Upgrade after exporting progress, exit launcher, overlay and restart at same origin.

# Lexicon v132

9 additional common polysemous headwords, 27 independent senses, 54 recognition contexts and 54 production contexts (98 words / 302 senses total). Two consolidation lessons add 20 recap contexts, 4 contrast tasks, 4 phrase tasks and 8 delayed contexts, plus 4 construction links. 93 courses (68 progressive, 25 consolidation); all 340 targets have a later recap, 190 have at least two. Historical content, raw dictionary, CSS and v11 backup unchanged.

v130 uses bounded due-priority balancing and recent study history for daily plans, with consecutive rounds preferred and an initial round cap. All earlier task IDs remain unchanged.

Upgrade: export learning backup, close launcher, overlay update, restart at the same origin. v11 backup unchanged. Native Windows and real installed PWA upgrade not verified.

# Lexicon v129

Learning center: 15/30/45-minute budget-aware recommendations; initial deck size matches the suggested count. New local activity history records up to 2,000 graded/skip events across all 12 scheduled directions. With five valid timing samples in a category within 30 days, a bounded median-based estimate gradually adjusts the default time. No answers, drafts or target identifiers are retained. The estimate is question dwell time, not measured attention or full study time. Old records are not backfilled.

Due priority: overdue days plus bounded recent difficulty and word-lapse bonuses; the recommendation uses only due records, with oldest overdue days and weak-due counts displayed in the task grid. No new progress fields.

Reading: 85 courses (66 progressive, 19 consolidation), 330 targets, 315 with a later recap, 143 with two or more. Lessons 82–85 cover signal diagnosis, ecological change, collaboration and historic restoration.

Backup remains v11, with optional studyHistory. An old backup without history clears that history on confirmed restore. Export before updating or downgrading.

# v125 · Unified learning center

New sidebar 学习中心 links 12 independent due queues (word recognition/production, sense recognition/expression, context choice/recall, sentence repair, phrase recall, construction production, delayed reading expression, family rewriting, paragraph production) and 11 new-only queues. Due counts cover all registered eligible records; new flashcards use deduplicated TOEFL essentials + Verbal Advantage (up to five); other fresh counts use their respective practice inventories. Delayed expression requires enrollment from reading. The separate course path resumes the earliest unfinished reading or last opened lesson. Each queue uses existing stable IDs, grading and intervals; never treats practice counts as mastery. The center derives counts only when visible, on focus/visibility and at one-minute intervals. The practice mode selectors keep due/new-only isolation on restarting a round; direct guide practice remains unrestricted. Session-only academic choice is deliberately not scheduled. No changes to editorial data except version, dictionary, CSS or backup schema v11. Existing backups load and export without extra progress keys. Before upgrading, export progress, close the old launcher, overlay files and restart at the same origin. Chromium regression covers all 12 due and 11 fresh routes, seeded import/export, reading continuation and clock advancement using simulated storage/time; native Windows and installed PWA lifecycle not verified.

# v124 · Word family directory and scheduled rewriting

All 61 curated families are now searchable by headword, member, part of speech and Chinese usage notes, with four editorial topic categories and 12 cards per page. Open 英语活用 → 精编词族 or use the dictionary family buttons. All 61 existing sentence rewrites now have independent `family-rewrite:<id>` records in the existing learner storage and backup v11 envelope. Self-review checks cover target form, preservation of meaning and natural grammar/collocation; only independent submission and all checks permit longer 3/7-day intervals, while reveal or incomplete checks schedule tomorrow. Up to eight due/new rewrites per scheduled round, excluded from ordinary mixed practice. Direct guide practice bypasses due filter. Existing quick dictionary rewrite remains unscheduled; use the dedicated practice button to save progress. Drafts persist only within the current round, not across reloads. All prior editorial content, dictionary and CSS unchanged; categories are learning topics, not etymological classifications. No automatic language scoring. Upgrade by exporting progress, closing launcher, overlaying files and restarting at the same origin.

# v123 · Academic word families

15 additional curated word-family guides (52 forms) and 15 open-ended sentence transformations; 61 guides and 61 rewrites in total. New overview notes distinguish grammatical function and meaning; current and unlinked forms use existing theme-aware ink. Six forms are explained without independent dictionary entries. Dictionary, other editorial content, CSS and backup schema v11 unchanged. Rewrites are temporary, self-guided and not scheduled. Upgrade by exporting progress, stopping the launcher, overlaying files and restarting at the same origin. Native Windows and installed PWA upgrade not tested.

# v122 · Guided paragraph production

Eight new paragraph tasks, two per discourse guide, with 24 content self-check items. Choose 英语活用 → 主动练习 → 篇章表达 · 自查, or open a discourse guide. No automatic language grading. Drafts persist when switching tabs in the current round only; not stored after reload. Submitted self-review is recorded separately from exact sentence matches. Revealing the model or incomplete self-check schedules tomorrow; completed self-check permits 1/3/7-day self-rated intervals. Ordinary mixed practice excludes paragraphs by design. At most four paragraph tasks per scheduled round. Existing data and CSS unchanged; backup schema v11 remains, with new paragraph IDs and scalar selfReviewed/lastResult fields. Export progress before downgrade. Chromium test uses simulated storage and time; native Windows and installed PWA upgrade not verified.

# Lexicon v121 — Discourse and reading

Three original readings, 15 target words, 18 recap contexts, four new discourse guides with four choice and eight typed prompts. Ten existing readings gain two contextual construction links each, preserving text and question IDs. 74 readings (60 progressive, 14 consolidation), 300 target words, 78 expression guides, 84 construction production prompts. CSS and backup envelope v11 unchanged.

# Lexicon v120 — Reading meets construction practice

Three new readings (15 target words, 18 recap contexts, 9 explicit reading-to-construction links). The new links appear after vocabulary lookup and translation controls, and open the exact existing expression guide. Returning via Progressive reading retains the selected lesson. All 270 previous target words now have at least one subsequent planned recap. 285 target words, 71 lessons (57 progressive, 14 consolidation), 2,788 authored exercises/contexts. 15 new words await a subsequent recap. Original dictionary and prior editorial records preserved; 1 bilingual pair and 6 usage records added, runtime word digest unchanged. Tests use actual Chromium with simulated localStorage, not an installed PWA or Windows runtime. CSS and v11 backup unchanged.

# Lexicon v119 — Preposition semantics

10 new guides across space and state, paths and boundaries, evidence and perspective, authority and exchange. Adds 10 sentence-choice and 20 typed contexts (74 guides, 76 construction-production tasks, 2,716 total authored prompts/contexts). Spatial metaphors are mnemonic aids, not universal rules for English collocations. All previous editorial content, dictionary, CSS and v11 backup format preserved.

# Lexicon v118 — Preposition constructions

12 new guides across relationships, sources and causes, constraints, and participation. 12 sentence-choice items and 24 independently authored typed contexts, for 64 expression guides, 56 construction-production tasks and 2,686 total authored prompts/contexts. Existing data, styles, and v11 backup envelope are unchanged. Only actual dictionary headwords are linked; prepositions absent from the source dictionary remain in the explanation.

# Lexicon v117 — Active construction production

32 original full-sentence construction prompts, each with explicit target construction, Chinese cue, reference expression, accepted variants and explanation. In 英语活用 → 表达与构式, choose 主动表达; or choose 构式主动表达 under 主动练习 to work through new and due items. Each of the 16 v116 guides has two new contexts. A matching submitted answer can be scheduled for 1, 3 or 7 days; revealing the answer or not matching a preset expression schedules tomorrow and cannot increase independent matches. This is offline reference matching, not a general English grammar evaluator. Guide-specific practice can override the due queue. Results are recorded when the learner chooses the next review interval. 2,650 authored prompts/contexts in total; all previous content preserved. The v11 backup envelope and existing learner store are retained. CSS unchanged.


Lexicon is a local-first bilingual vocabulary explorer and learning PWA. The original 20,821-word dictionary plus 16 independently edited supplementary headwords, bookmarks and earlier editorial resources remain intact.

v116: 16 new cross-word construction guides and 16 matching full-sentence choices across four categories (causative/permission, state/change, action/result, transfer/direction), 10 new comparisons. 52 expression guides, 52 corresponding choices, 476 comparisons, 2,618 authored prompts/contexts. The existing Academic Expression UI is renamed Expressions & Constructions; earlier IDs, CSS and v11 storage are unchanged. Choice results remain session-only.

v115: 81 polysemous headwords, 251 selected senses, 40 new senses across get, make, put, keep, give, bring, carry, reach, pass and raise. 160 new prompts (80 recognition, 80 expression); total 2,602 authored prompts/contexts. All earlier study IDs preserved.

v114: 71 polysemous headwords, 211 selected senses, two independent recognition contexts and two typed expression prompts for each new sense. Adds 32 senses and 128 prompts, total 2,442 authored prompts/contexts. Existing courses and dictionary unchanged.

v113: 54 new-word courses plus 14 consolidation-only readings; 270 unique target words, 255 with at least one explicit subsequent recap, 87 with at least two. Three new readings and one consolidation add 90 prompts/contexts, bringing the total to 2,314. Completed review rounds can be restarted; cumulative attempts, latest previous evidence and phrase progress survive reset. Select “综合复习 · 无新词” in the reading directory. Completion is based on all recap questions being answered or revealed, while independent answers are counted separately.

## Run
- Windows: extract the complete archive and run `Lexicon-Start.exe`.
- Linux: `chmod +x Lexicon-Start-Linux && ./Lexicon-Start-Linux`; macOS: build `Lexicon-Start.go` with Go, or serve this directory with an HTTP server.
- Standalone: open `Lexicon-v119-Standalone.html` in a modern Chromium browser.
- Web: serve via localhost or HTTPS for service workers.
- Upgrade from v118: export a progress backup, stop the server, overlay the incremental ZIP, optionally run the existing cleanup tool, restart at the same origin and browser profile. The cleanup only removes known retired application files, never browser storage.

## Learning system
- v109: three original readings, 15 new source-list targets, 18 previously unrepeated old targets, 72 prompts/contexts, 15 reviewed definitions and usage entries (1 new pair, 9 new usage entries), six contrast guides. Total 51 lessons, 255 targets, 1,994 prompts/contexts. Audit explicit recap intervals by lesson, not elapsed days or mastery. Prior data IDs, CSS and runtime dictionary unchanged.
- v108: three new original readings, 15 source-list targets, 18 distinct previously unrepeated targets in planned recap slots, 72 prompts/contexts, 15 reviewed pairs and usage records (4 new usage records), five contrast guides. Total 48 lessons, 240 targets, 1,922 prompts/contexts. Planned recap coverage of the prior 225 targets rises from 93 to 111. Prior courses, study IDs, raw dictionary and CSS unchanged. See recap-audit-v108.json; counts exclude incidental occurrences and do not measure mastery.
- v107: add three readings, 15 gap-led targets, 72 prompts/contexts and six contrast guides. Add four editorial supplementary headwords to close missing references (farther, although, apparently, figuratively). Review 19 pairs and usage records (7 new pairs, 11 new usage records). 45 lessons, 225 targets, 1,850 prompts/contexts; 20,837 headwords. Discard consumed inline payload text from live DOM after validation; no heap savings or startup speedup claimed. Existing word objects, original compressed data, CSS and v11 backup unchanged.
- v106: stream the external compressed dictionary directly into native gzip decompression, with arrayBuffer fallback when response.body is absent. Reuse one headword Map for validation, supplements and lookup; apply source corrections by direct lookup. Compute curriculum coverage in one traversal. Add two original readings, ten source-list targets, 48 prompts/contexts, ten reviewed pairs and usage records (2 new pairs, 6 new usage records), four contrast guides. Total 42 lessons, 210 targets, 1,778 prompts/contexts. Runtime word-object checksum, base dictionary, CSS and v11 study schema unchanged. JSON parsing still requires the full decompressed text. See browser-report-v106.json.
- v105: build the shared-sense index cooperatively on demand with a single shared promise; show other deep details immediately and replace only the synonym placeholder when the complete index is ready. Failed index construction can be retried. Two original readings, 10 source-list targets, 48 prompts/contexts, 10 reviewed pairs and usage records (5 new usage records), 3 new contrast guides. Total 40 lessons, 200 targets, 1,730 prompts/contexts. Base data, CSS and v11 study schema unchanged. See browser-report-v105.json; times are single-run JavaScript processing measurements.
- v104: defer the deep dictionary disclosure and shared-sense index until first use; preserve hydrated nodes across repeated disclosure toggles and progress buttons. 15 reviewed pairs and usage records, 2 new usage records, 4 new contrast guides. All courses, study IDs and CSS unchanged.
- v103: keep visible word cards and their headers in place when expanding, collapsing, bookmarking or marking known; update only the affected detail or buttons. Recompute progress-sensitive result sets when needed. Metrics iterate recorded words, not the whole dictionary. 13 reviewed pairs/usage records, 4,257 pairs, 1,427 usage records and 433 contrast guides. All courses, senses, storage IDs and CSS unchanged. See browser-report-v103.json for synthetic JavaScript event timings (excluding rendering and paint).
- v102: lazy collection counts and deferred rendering of hidden learning panels, native base64 decoding where supported, cooperative searches on filter changes, and two original readings with 10 source-list targets and 48 prompts/contexts. 38 lessons, 190 targets, 4,255 curated pairs, 1,419 usage records, 428 contrast guides. Existing progress IDs, base dictionary and CSS remain intact. Startup measurements exclude HTML parsing and painting.
- v101: idle search preparation and cancellable cooperative input queries, with 15 reviewed bilingual entries and usage records. 4,253 curated pairs, 1,415 usage records, 424 contrast guides. No new CSS or learning-storage schema. See browser-report-v101.json for measured cold search time and slice duration. Older development scripts require their baseline source.
- v100: bounded eight-query candidate cache with prefix narrowing; exact cross-links avoid full dictionary traversal and duplicate render; continuous reading across result pages, IME-aware main search, explicit multi-POS matching, compact alphabetical sense directory, and 20 reviewed bilingual explanations and usage records (9 new usage entries), plus 8 contrast guides. All 36 lessons, 179 senses, 1,634 prompts/contexts, v11 backup and CSS remain unchanged. Browser reports use simulated localStorage because direct file and localhost navigation are restricted; performance numbers are search/filter-only. The refinement and content-edit scripts are development records requiring v99 source; normal operation does not need them.
- v99 adds four original readings (20 source-list targets, 96 independent prompts/contexts), 12 searchable editorial headwords, 32 revised definitions and usage records, eight contrast guides. Total: 36 lessons, 180 targets, 20,833 headwords, 1,634 authored prompts/contexts. Supplemental difficulty is an editorial estimate; no source-corpus frequency, exam label, or dictionary audio is invented. Base dictionary and existing IDs remain unchanged.
- v98 adds three original readings with 15 targets and 72 prompts/contexts, 23 selected senses across eight existing headwords (46 recognition and 46 expression prompts), 39 reviewed bilingual definitions and usage records, and 15 contrast guides. Total: 32 readings, 160 targets, 179 senses across 63 headwords and 1,538 authored prompts/contexts. All 29 prior readings and 156 prior sense IDs remain intact; v11 backup unchanged.
- v97 added 26 senses and 104 prompts, with 32 reviewed headwords and 11 contrast guides.
- v96 added five readings, 25 target words and 14 specific senses. 1,270 authored exercises in v96.
- v95 adds six academic expression guides (36 total, 72 linked dictionary headwords) and 36 original full-sentence semantic choices, with explanations for every option. Select a topic, start a round of up to eight randomized questions, review missed questions and open the corresponding guide. A guide can launch its individual question. Results are session-only, not mastery evidence or scheduled review. Existing study storage and CSS unchanged.
- v94 added 30 bilingual academic patterns across six communicative functions.
- v93 expands the 20 previous word-family guides to 46, covering 118 distinct forms (106 indexed headwords and 12 reference-only forms). 46 independent sentence-rewrite prompts with editable temporary drafts and collapsible model answers. These are ungraded, session-local exercises, not scheduled review tasks. Existing 1,012 tracked/authored prompts and prior lessons are unchanged. CSS and v11 backup unchanged.
- v91: 24 readings, 120 target words, four thematic paths, 48 phrase production prompts and 96 delayed contexts. The course directory filters by title, topic, number, target/recap word and completion. Filters do not change the active reading or chronological recommendation. 1,012 authored prompts.
- v90: 22 readings, 110 target words, 44 phrase production prompts, 88 delayed contexts; three new reasoning and scope themes. 964 authored prompts. Existing schedule, lesson IDs and v11 backup are unchanged.
- v89: 38 additional original delayed expression contexts (76 total). Each registered phrase cycles through two stable contexts; v88 attempts are attributed only to the original context. Matching both contexts is tracked separately from total successes. The schedule and backup version remain unchanged; 892 authored prompts total.
- v88: 38 alternate phrase prompts and an independent due-only mixed review queue, at most eight per session. First registration waits 24 hours, successful checks schedule 3/7/14/30 days; unmatched or revealed answers schedule one day. Historical practice without timestamps starts at registration. Course text is hidden during mixed recall. The general review queue also lists delayed expression. 854 authored prompts total.
- v87: 38 new original phrase-production prompts, two per existing reading. Typed phrases are matched against curated alternatives after normalizing case, whitespace and punctuation. Optional word hints and revealed answers are distinguished from unassisted matches; a repeat retains historical unassisted-match evidence without treating immediate repeats as delayed recall. Existing data and v11 backup are retained. No CSS changes. 816 distinct authored prompts total.
- v86 adds two academic readings (temporal patterns and interventions), ten target words, eleven recap appearances and 42 distinct additional recap questions (four first-occurrence and 38 later-context questions). All 86 planned recap appearances now have independent authored stems for new attempts. Historical attempted questions retain their original stems; a scalar `rv:<word>` marker pins a v86 variant on first attempt. Two not-yet-attempted weak questions can be recommended in addition to already attempted questions. Coverage shows exact membership in local TOEFL精选, Verbal Advantage and TOEFL-tagged lists, with independent contextual recall counts; these are not official exam coverage or mastery rates. The existing backup version 11 remains readable. Do not downgrade to v85 if retaining the identity of variant questions matters. No new CSS rules.
- v85: 17 authored reading lessons, 85 distinct target words, 75 planned recap appearances, 44 alternate recap prompts, 17 semantic networks (68 edges, 81 headwords), 85 semantic questions, 34 transfer questions, 21 conceptual syntax frames, and 712 distinct authored practice prompts in total. Three new lessons cover confounding, generalization and measurement/validation. Explicit lesson-scoped inflected forms preserve natural text and resolve to dictionary headwords. Two recommended recap questions remain the default; users can expand to all recap words without losing text already entered. CSS and backup schema are unchanged. Earlier version descriptions below are historical.
- v84 adds four authored readings (causality, concession, purpose/conditions, strength of evidence), 20 target words and 22 additional planned recap appearances. Four new concept networks contain 12 explicitly contrasted syntax frames, accessible from the existing reading and semantic index. Twenty-six new edited bilingual entries, 32 new usage entries and seven contrast guides; revised 20 course-target explanations and 14 existing usage notes. 660 total distinct authored prompts, including 20 new clozes, 20 semantic questions, eight transfer questions and three additional recap prompts. All 116 sense IDs and their expression data are unchanged. No new storage keys or CSS sources.
- v83 adds 25 selected sense/construction units across 10 high-value verbs, with 50 recognition and 50 expression prompts. The review overview in Practice lists four independent due queues across the full dictionary: word recognition, word production, sense recognition and expression. Selecting a queue starts a new due-only session (word queues use all words and a zero new-word limit without writing the saved defaults). Counts are eligible task counts, not unique words or mastery scores. There is no new storage schema. A shared scrollable navigation region keeps the last links reachable in short desktop windows and mobile drawers.
- v82 adds 36 selected senses to 12 headwords, 72 new recognition contexts and 72 typed prompts. All existing sense IDs and backup v11 keys remain unchanged. Search English, Chinese, collocations and usage frames; the scoped quiz uses only matching senses and the due-only filter excludes unseen and future items. The main dictionary also indexes curated sense text. The selected word remains visible as a complete reference; matched senses are listed first when choosing a word.
- All 116 selected senses and constructions now include a curated expression frame and register/grammar note, with two new typed cloze prompts each (232 prompts). Switch between contextual recognition and expressive retrieval in the sense module. The expressive direction has independent due dates and attempt history; existing v80 scores are not inferred as expression evidence. Answers accept explicitly authored variants and normalize case, whitespace, Unicode width and apostrophes. Unlisted alternatives are not necessarily incorrect English; this is targeted phrase retrieval, not free-writing assessment. Recognition and production share the same transparent heuristic interval policy but not records.
- New sense practice: 40 selected headwords, 116 stable sense/construction IDs, 116 bilingual examples and 232 independent test contexts. Individual sense records are separate from whole-word recognition and production. Sessions prioritize due senses, up to 15 total and at most 5 new; due-only mode excludes new and future items. Correct recognition advances through 1/3/7/14/30-day intervals; wrong or revealed answers reset to 10 minutes. Alternating contexts reduce simple sentence memorization but do not eliminate it. These are selected senses and heuristic recognition evidence, not an exhaustive dictionary or validated mastery model. Dictionary entries and reports link to the sense module.
- Fourteen authored, sense-specific course networks: 66 dictionary headwords, 56 labelled edges (near-synonym, contrast, antonym, broader meaning or association). A relation is specific to the described sense and is not automatically transitive. All 66 headwords have edited bilingual definitions and usage notes. Access from the reading lesson, a matching dictionary entry, or the semantic index. Click a member to explore its full dictionary entry and existing root/family resources.
- Twenty-eight additional transfer-choice prompts, two per lesson, appended to the five original semantic exercises using stable IDs. Evidence belongs to the actual tested word, not automatically to the network anchor. Network scores are separate summaries; reviewing or opening a word never marks it as mastered. The network-scoped flashcard action uses the existing independent recognition/production scheduler, respects due dates and the chosen new-word limit. Answers and reset/export use existing reading evidence keys; no storage migration.

- Seventy authored semantic-choice exercises (one per target word): 28 semantic contrasts, 14 collocations, 13 prepositions and 15 expression judgments. Each has three options and a Chinese explanation. Latest evidence distinguishes first-try, retry, revealed and unsuccessful responses. Reset retains prior evidence and cumulative attempts; backups reuse the existing reading record. Weak results can prioritize otherwise eligible review words but do not change grades or due dates. Choice evidence is not productive recall.
- Fourteen original reading lessons, five new words per lesson, 57 planned recap appearances, 70 primary fill-in prompts, 28 alternate recap prompts.
- Recommendation chooses the first unfinished lesson; optional weak-word review selects up to five items from the reached curriculum, prioritizing due reviews, latest contextual difficulties, and untrained directions. The new-word limit is honored. No forced early review.
- Recognition and production have independent stages, due dates and grades. Legacy v76 shared records become recognition history; production starts without inferred grades. Manual vocabulary markings still affect recognition history only. Grade labels and metrics are training evidence, not measured proficiency.
- Context answers preserve first-try correct, retry correct, revealed, unsuccessful, or historical independently correct evidence; the latest timestamp determines which evidence is displayed. Recap prompts are selected from lesson recap words, up to two, omitting words with both directions at stage >=2 and not due plus independent contextual evidence. Already attempted recaps remain visible. Context attempts do not change flashcard intervals.
- Reading course text remains authored and fixed; recommendations and recap selection are adaptive, not generative. Scheduling is heuristic, not FSRS or a validated estimate of mastery.
- Backup v11 adds independent sense-expression records and retains v10 sense recognition records and retains scalar production fields and context records; older backups can still be imported. Export before upgrading. Data is origin-specific.

## Build
`npm install` then `npm run build:css`, `npm run check:styles`, `npm run check:data`, `npm run build:standalone`. Only two maintained CSS sources, one compiled runtime stylesheet, zero `!important` declarations. Chromium tests require Python Playwright and the Linux chromium executable (adjust for other systems). Reports under `docs/` record actual test coverage. Windows executable is cross-built; native execution and persistent offline PWA operation are not certified by the browser simulation tests.

## v94 · Academic expressions

English in context → 学术表达: 30 patterns, 6 categories, 59 linked existing headwords. Search in English or Chinese; choose a category, read examples and usage notes, and open the corresponding word entry. A related expression search is also available within the expanded dictionary entry. This material is reference content rather than a new scored quiz.

## v96 content update
29 progressive readings / 145 target words; 4,219 curated bilingual definitions, 1,322 usage records, 379 contrast groups, 130 sense units across 46 words. 1,270 individual learning prompts/contexts (including unscored sentence transformations and academic-choice prompts). The raw 20,821-word dictionary and CSS are unchanged. See `docs/migration-report-v96.json` and the browser test reports. All new reading and sense content is integrated into existing learning workflows.

### v143：无词汇提示的篇章迁移
在英语活用 → 练习中选择“无词汇提示 · 篇章迁移”。先独立写作；提交后展示参考段落与可参考表达，使用自然同义表达也可以。选择仅未学或仅到期可分别进行新题与回练。按内容自查安排 1/3/7 天间隔；直接查看示例只安排次日复习。此功能不自动评估自由写作的准确性。

## v185 reading expansion
655 target words; 315 bilingual lessons; 2,138 review occurrences with English clues. Law, social science and public administration. Three independent later contexts for each new target. Includes semantic networks, active expression and delayed review.

### v189 continuous targeted practice
In Learning center → Targeted practice, choose a filter and start the continuous round. Up to six eligible native reading exercises are selected from all matching recommendations, not just the visible page. Recap prompts start with the sentence only; reveal extra clues one step at a time. Other tasks keep native prompts. The per-round results distinguish correct, assisted phrase match, reveal, wrong, skip and pending; cue levels reflect only the current round, not past exposure or mastery. Exit returns to the learning center. Timed tasks and already-revealed exercises remain available through their normal individual entry points. The active round is not persisted across reload.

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

### v266
The reading directory includes 有填空草稿 (lessons with unsent cloze drafts). Click to filter, then select a lesson to restore the saved draft; click again to clear filters. This is a local draft view, not a scored learning status. It can be combined with search and other directory filters. Geometry lessons 1055–1066 add eight new target headwords and two cross-topic readings.

## v268
Adds eight quantitative reasoning and language structure targets, twelve readings, and a persistent visual word-mark preference. The previous course IDs, stems, answers and data are unchanged. Hidden marks retain word lookup and keyboard access.
