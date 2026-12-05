/* 博客系统：从 blogs/articles.html 读取轻量元数据，
   渲染文章列表（首页 / 博客页）、博客概述与文章页的导航增强。
   新增文章只需在 blogs/articles.html 中复制一段 <template>。 */
(function () {
	'use strict';

	var articleList = document.querySelector('[data-article-list]');
	var articleView = document.querySelector('[data-article-view]');
	var introView = document.querySelector('[data-article-intro]');

	if (!articleList && !articleView && !introView) {
		return;
	}

	/* ---------- 专栏定义 ----------
	   文章模板里用 data-column="<key>" 归入某个专栏；
	   留空表示「随笔」，会归入随笔板块并支持板块内导航与上下篇。 */
	var COLUMNS = {
		cpp: {
			title: 'C++ 编程实践',
			desc: '从第一个控制台程序，到自己写的终端控制库。边写边记，踩过的坑都留在文章里。'
		},
		tools: {
			title: '工具与协作',
			desc: '把开发流程交给工具：版本控制、写作与自动化。'
		}
	};

	var columnKeys = Object.keys(COLUMNS);

	/* 正文长度：中日韩文字按字算，其余按单词算（避免代码与标点撑大数字） */
	function countWords(template) {
		var savedCount = Number(template.dataset.wordCount);
		if (Number.isFinite(savedCount)) {
			return savedCount;
		}
		var body = template.content.querySelector('.article-body') || template.content;
		var text = (body.textContent || '').replace(/\s+/g, ' ');

		var cjk = text.match(/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uac00-\ud7af]/g);
		var words = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
		return (cjk ? cjk.length : 0) + (words ? words.length : 0);
	}

	

	/* ---------- 搜索 ---------- */
	function searchTextParts(template) {
		var body = (template.content.querySelector('.article-body') || template.content).textContent || '';
		var imgNotes = [];
		Array.from(template.content.querySelectorAll('img')).forEach(function (img) {
			if (img.alt) imgNotes.push(img.alt);
			if (img.title) imgNotes.push(img.title);
		});
		Array.from(template.content.querySelectorAll('figcaption')).forEach(function (cap) {
			imgNotes.push(cap.textContent || '');
		});
		var key = columnOf(template);
		var column = columnTitle(key);
		return {
			title: template.dataset.title || '',
			excerpt: template.dataset.excerpt || '',
			tags: template.dataset.tags || '',
			column: column,
			body: body.replace(/\s+/g, ' ').trim(),
			notes: imgNotes.join(' ').replace(/\s+/g, ' ').trim()
		};
	}

	function searchTextOf(template) {
		var p = searchTextParts(template);
		return [p.title, p.excerpt, p.tags, p.column, p.body, p.notes].join(' ').toLocaleLowerCase();
	}

	function buildSearchIndex(templates) {
		return templates.map(function (template) {
			var p = searchTextParts(template);
			return { template: template, parts: p, hay: [p.title, p.excerpt, p.tags, p.column, p.body, p.notes].join(' ').toLocaleLowerCase() };
		});
	}

	/* 正文只在用户搜索时按需读取，索引页初始化不加载文章全文。 */
	var articleSearchCache = Object.create(null);
	var articleSearchRequests = Object.create(null);

	function articleSearchContent(id) {
		if (articleSearchCache[id]) {
			return Promise.resolve(articleSearchCache[id]);
		}
		if (articleSearchRequests[id]) {
			return articleSearchRequests[id];
		}

		articleSearchRequests[id] = fetch(siteBasePath() + 'blogs/' + id + '/')
			.then(function (response) {
				if (!response.ok) {
					throw new Error('Could not load article page ' + id + ' for full-text search');
				}
				return response.text();
			})
			.then(function (html) {
				var page = new DOMParser().parseFromString(html, 'text/html');
				var body = page.querySelector('.article-body');
				if (!body) {
					throw new Error('Article page ' + id + ' has no .article-body');
				}
				var notes = [];
				Array.from(body.querySelectorAll('img')).forEach(function (img) {
					if (img.alt) notes.push(img.alt);
					if (img.title) notes.push(img.title);
				});
				Array.from(body.querySelectorAll('figcaption')).forEach(function (caption) {
					notes.push(caption.textContent || '');
				});
				var content = {
					body: (body.textContent || '').replace(/\s+/g, ' ').trim(),
					notes: notes.join(' ').replace(/\s+/g, ' ').trim()
				};
				articleSearchCache[id] = content;
				delete articleSearchRequests[id];
				return content;
			})
			.catch(function (error) {
				delete articleSearchRequests[id];
				throw error;
			});

		return articleSearchRequests[id];
	}

	function ensureFullText(index) {
		return Promise.all(index.map(function (item) {
			return articleSearchContent(item.template.dataset.articleId).then(function (content) {
				item.parts.body = content.body;
				item.parts.notes = content.notes;
				item.hay = [item.parts.title, item.parts.excerpt, item.parts.tags, item.parts.column, content.body, content.notes]
					.join(' ').toLocaleLowerCase();
			});
		}));
	}

	function queryTerms(query) {
		if (!query) return [];
		return query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
	}

	function searchHit(hay, query) {
		var terms = queryTerms(query);
		if (!terms.length) return true;
		return terms.every(function (term) { return hay.indexOf(term) !== -1; });
	}

	function escHtml(s) {
		return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
	}

	function highlightText(text, query) {
		var terms = queryTerms(query).filter(function (t, i, a) { return a.indexOf(t) === i; }).sort(function (a,b){ return b.length - a.length; });
		if (!terms.length) return document.createTextNode(text);
		var lower = text.toLocaleLowerCase();
		var frag = document.createDocumentFragment();
		var i = 0;
		while (i < text.length) {
			var best = -1, bestTerm = '';
			terms.forEach(function (term) {
				var at = lower.indexOf(term, i);
				if (at !== -1 && (best === -1 || at < best || (at === best && term.length > bestTerm.length))) { best = at; bestTerm = term; }
			});
			if (best === -1) { frag.appendChild(document.createTextNode(text.slice(i))); break; }
			if (best > i) frag.appendChild(document.createTextNode(text.slice(i, best)));
			var mark = document.createElement('mark');
			mark.className = 'search-mark';
			mark.textContent = text.slice(best, best + bestTerm.length);
			frag.appendChild(mark);
			i = best + bestTerm.length;
		}
		return frag;
	}

	function snippetFor(item, query) {
		var terms = queryTerms(query);
		var p = item.parts;
		if (!terms.length) return { text: p.excerpt, source: 'excerpt' };
		var hay = [p.excerpt, p.body, p.notes].join(' ');
		var lower = hay.toLocaleLowerCase();
		var pos = -1;
		terms.forEach(function (term) { var at = lower.indexOf(term); if (at !== -1 && (pos === -1 || at < pos)) pos = at; });
		if (pos === -1) return { text: p.excerpt, source: 'excerpt' };
		var start = Math.max(0, pos - 42);
		var end = Math.min(hay.length, pos + 88);
		var snip = (start > 0 ? '…' : '') + hay.slice(start, end).trim() + (end < hay.length ? '…' : '');
		return { text: snip, source: pos < p.excerpt.length ? 'excerpt' : (pos < p.excerpt.length + 1 + p.body.length ? 'body' : 'image') };
	}

	function siteBasePath() {
		var path = location.pathname.replace(/\\/g, '/');
		var i = path.indexOf('/blogs/');
		if (i !== -1) return path.slice(0, i + 1);
		if (/\/blogs\/?$/.test(path)) return path.replace(/\/blogs\/?$/, '/');
		var parts = path.split('/').filter(Boolean);
		if (parts.length && /\./.test(parts[parts.length - 1])) parts.pop();
		return '/' + (parts.length ? parts.join('/') + '/' : '');
	}

	function mountNavSearch(templates) {
		var actions = document.querySelector('.nav-actions');
		if (!actions || document.querySelector('[data-nav-search]')) return;
		var index = buildSearchIndex(templates.filter(function (t) { return /^\d+$/.test(t.dataset.articleId); }));
		var base = siteBasePath();

		var host = makeElement('div', 'nav-search');
		host.setAttribute('data-nav-search', '');
		var btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'icon-btn nav-search-toggle';
		btn.setAttribute('aria-label', '搜索文章');
		btn.setAttribute('aria-expanded', 'false');
		btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
		var pop = makeElement('div', 'nav-search-pop');
		pop.hidden = true;
		var box = makeElement('label', 'search-box nav-search-box');
		box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg>';
		var input = document.createElement('input');
		input.type = 'search';
		input.placeholder = '搜索文章标题、正文或图片备注';
		input.autocomplete = 'off';
		input.setAttribute('aria-label', '搜索文章');
		box.appendChild(input);
		var panel = makeElement('div', 'nav-search-panel');
		pop.append(box, panel);
		host.append(btn, pop);
		actions.insertBefore(host, actions.firstChild);

		function close() { pop.hidden = true; btn.setAttribute('aria-expanded', 'false'); host.classList.remove('is-open'); }
		function openPop() { pop.hidden = false; btn.setAttribute('aria-expanded', 'true'); host.classList.add('is-open'); input.focus(); }
		function renderNow(query) {
			panel.replaceChildren();
			if (!query) { panel.appendChild(makeElement('p', 'site-search-empty', '输入关键词搜索文章标题、正文或图片备注。')); return; }
			var hits = index.filter(function (item) { return searchHit(item.hay, query); });
			if (!hits.length) { panel.appendChild(makeElement('p', 'site-search-empty', '没有找到匹配的文章。')); return; }
			var list = makeElement('ul', 'site-search-list');
			hits.slice(0, 8).forEach(function (item) {
				var t = item.template;
				var sn = snippetFor(item, query);
				var li = document.createElement('li');
				var a = makeElement('a', 'site-search-item');
				a.href = base + 'blogs/' + t.dataset.articleId + '/';
				var title = makeElement('span', 'site-search-title');
				title.appendChild(highlightText(t.dataset.title, query));
				var cKey = columnOf(t); var cTitle = cKey && COLUMNS[cKey] ? ' · ' + COLUMNS[cKey].title : ''; var meta = makeElement('span', 'site-search-meta', formatDate(t.dataset.date) + ' · ' + (t.dataset.tags || '').split(',').join(' / ') + cTitle);
				var snippet = makeElement('span', 'site-search-snippet');
				snippet.appendChild(highlightText(sn.text, query));
				a.append(title, meta, snippet);
				li.appendChild(a); list.appendChild(li);
			});
			panel.appendChild(list);
		}

		var renderSequence = 0;
		function render(query) {
			var sequence = ++renderSequence;
			if (!query) {
				renderNow(query);
				return;
			}
			panel.replaceChildren(makeElement('p', 'site-search-empty', '正在搜索文章正文…'));
			ensureFullText(index).then(function () {
				if (sequence === renderSequence) renderNow(query);
			}).catch(function (error) {
				if (window.console) console.error('[articles] 全文搜索载入失败', error);
				if (sequence === renderSequence) {
					panel.replaceChildren(makeElement('p', 'site-search-empty', '全文搜索暂时无法载入，请检查网络后重试。'));
				}
			});
		}

		btn.addEventListener('click', function (e) { e.preventDefault(); pop.hidden ? openPop() : close(); });
		var timer;
		input.addEventListener('input', function () { clearTimeout(timer); var q = input.value.trim(); timer = setTimeout(function(){ render(q); document.dispatchEvent(new CustomEvent('site-search:query',{detail:{query:q}})); }, 80); });
		document.addEventListener('click', function (e) { if (!host.contains(e.target)) close(); });
		document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); pop.hidden ? openPop() : close(); } });
		render('');
	}

	function formatDate(value) {
		var date = new Date(value + 'T12:00:00');
		return new Intl.DateTimeFormat('zh-CN', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		}).format(date);
	}

	function makeElement(tagName, className, text) {
		var element = document.createElement(tagName);
		if (className) {
			element.className = className;
		}
		if (text) {
			element.textContent = text;
		}
		return element;
	}

	function arrowIcon() {
		var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		svg.setAttribute('fill', 'none');
		svg.setAttribute('stroke', 'currentColor');
		svg.setAttribute('stroke-width', '2.4');
		svg.setAttribute('stroke-linecap', 'round');
		svg.setAttribute('stroke-linejoin', 'round');
		svg.setAttribute('aria-hidden', 'true');
		var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', 'M5 12h14M13 6l6 6-6 6');
		svg.appendChild(path);
		return svg;
	}

	function sortByNumber(templates) {
		return templates.slice().sort(function (first, second) {
			return Number(second.dataset.articleId) - Number(first.dataset.articleId);
		});
	}

	function sortByDate(templates) {
		return templates.slice().sort(function (first, second) {
			return second.dataset.date.localeCompare(first.dataset.date) ||
				Number(second.dataset.articleId) - Number(first.dataset.articleId);
		});
	}

	function columnTitle(key) {
		return key === 'essays' ? '随笔' : (COLUMNS[key] ? COLUMNS[key].title : '');
	}

	function columnDescription(key) {
		return key === 'essays'
			? '收录没有归入专栏的独立文章，记录项目之外的见闻、思考与沿途手记。'
			: (COLUMNS[key] ? COLUMNS[key].desc : '');
	}

	function columnHref(key) {
		return siteBasePath() + 'blogs/columns/' + encodeURIComponent(key) + '/';
	}

	function columnOf(template) {
		var key = template.dataset.column;
		if (key && COLUMNS[key]) {
			return key;
		}
		return 'essays';
	}

	/* 专栏内文章：按时间正序（自前到后，最早的在前） */
	function articlesOfColumn(templates, key) {
		return sortByDate(templates.filter(function (item) {
			return columnOf(item) === key;
		})).reverse();
	}

	/* ---------- 列表（首页 / 博客页） ---------- */

	function renderArticleList(templates) {
		var articleBase = articleList.dataset.articleBase || './';
		var limit = parseInt(articleList.dataset.articleLimit, 10);
		var columnPage = articleList.dataset.columnPage;
		if (columnPage !== 'essays' && !COLUMNS[columnPage]) columnPage = '';
		var items = templates.filter(function (template) {
			return /^\d+$/.test(template.dataset.articleId) &&
				(!columnPage || columnOf(template) === columnPage);
		});
		var searchIndex = Object.create(null);
		buildSearchIndex(items).forEach(function (item) {
			searchIndex[item.template.dataset.articleId] = item;
		});
		var search = document.querySelector('[data-article-search]');
		var sortControl = document.querySelector('[data-article-sort]');
		var empty = document.querySelector('[data-article-empty]');
		var count = document.querySelector('[data-article-count]');
		var searchIndexItems = Object.keys(searchIndex).map(function (id) { return searchIndex[id]; });
		var searchSequence = 0;
		var searchError = null;

		function sortedItems() {
			var sorted = sortControl && sortControl.value === 'date'
				? sortByDate(items)
				: sortByNumber(items);
			return isNaN(limit) ? sorted : sorted.slice(0, limit);
		}

		function makeCard(template) {
			var articleId = template.dataset.articleId;
			var article = makeElement('article', 'article-preview card');
			article.dataset.articleId = articleId;
			var number = makeElement('span', 'article-preview-number', String(articleId).padStart(2, '0'));
			var content = makeElement('div', 'article-preview-content');
			var header = makeElement('div', 'article-preview-meta');
			var time = makeElement('time', '', formatDate(template.dataset.date));
			var tags = makeElement('span', 'article-preview-tags', (template.dataset.tags || '').split(',').join(' / '));
			var titleLink = makeElement('a', '', template.dataset.title);
			var title = makeElement('h2', 'article-preview-title');
			var excerpt = makeElement('p', 'article-preview-excerpt', template.dataset.excerpt);
			excerpt.dataset.originalExcerpt = template.dataset.excerpt || '';
			var readLink = makeElement('a', 'article-preview-link', '阅读全文');

			titleLink.href = articleBase + articleId + '/';
			readLink.href = titleLink.href;
			time.dateTime = template.dataset.date;
			readLink.appendChild(arrowIcon());
			header.append(time, tags);

			var column = columnOf(template);
			if (columnTitle(column)) {
				var badge = makeElement('a', 'article-preview-column', columnTitle(column));
				badge.href = columnHref(column);
				header.appendChild(badge);
			}

			title.appendChild(titleLink);
			content.append(header, title, excerpt, readLink);
			article.append(number, content);
			return article;
		}

		function applyListSearchNow(query, error) {
			var visible = 0;
			Array.from(articleList.querySelectorAll('.article-preview')).forEach(function (article) {
				var item = searchIndex[article.dataset.articleId];
				var matches = !!item && searchHit(item.hay, query);
				article.hidden = !matches;
				var excerpt = article.querySelector('.article-preview-excerpt');
				if (excerpt && item) {
					if (!query) {
						excerpt.textContent = excerpt.dataset.originalExcerpt || '';
					} else if (matches) {
						var sn = snippetFor(item, query);
						excerpt.replaceChildren(highlightText(sn.text, query));
					}
				}
				visible += matches ? 1 : 0;
			});
			if (empty) empty.hidden = visible !== 0 || !query;
			if (searchError) searchError.remove();
			searchError = null;
			if (error && query) {
				searchError = makeElement('p', 'article-feed-status', '全文搜索暂时无法载入，当前仅按标题、摘要和标签筛选。');
				searchError.setAttribute('role', 'status');
				articleList.appendChild(searchError);
			}
		}

		function applyListSearch(query) {
			var sequence = ++searchSequence;
			if (!query) {
				applyListSearchNow(query, false);
				return;
			}
			ensureFullText(searchIndexItems).then(function () {
				if (sequence === searchSequence) applyListSearchNow(query, false);
			}).catch(function (error) {
				if (window.console) console.error('[articles] 全文搜索载入失败', error);
				if (sequence === searchSequence) applyListSearchNow(query, true);
			});
		}

		function renderCards() {
			var fragment = document.createDocumentFragment();
			sortedItems().forEach(function (template) {
				fragment.appendChild(makeCard(template));
			});
			articleList.replaceChildren(fragment);
			applyListSearch(search ? search.value.trim() : '');
		}

		articleList.setAttribute('aria-busy', 'false');
		if (count) count.textContent = String(items.length).padStart(2, '0');

		if (columnPage) {
			var title = document.querySelector('[data-column-title]');
			var description = document.querySelector('[data-column-description]');
			if (title) title.textContent = columnPage === 'essays' ? '随笔与手记' : columnTitle(columnPage);
			if (description) description.textContent = columnDescription(columnPage);
			document.title = (columnPage === 'essays' ? '随笔与手记' : columnTitle(columnPage)) + ' - 537的科技树';
		}
		renderCards();

		if (search) {
			search.placeholder = '搜索标题、标签、专栏、内容或图片备注';
			search.addEventListener('input', function () { applyListSearch(search.value.trim()); });
		}
		if (sortControl) sortControl.addEventListener('change', renderCards);
		/* 顶栏搜索在有列表页时同步过滤列表 */
		document.addEventListener('site-search:query', function (e) {
			var q = (e.detail && e.detail.query) || '';
			if (search) search.value = q;
			applyListSearch(q);
		});
	}

	/* ---------- 博客概述文章 ---------- */

	function renderIntro(template, templates) {
		if (!introView) {
			return;
		}

		if (!template) {
			introView.hidden = true;
			return;
		}

		introView.replaceChildren(template.content.cloneNode(true));
		introView.hidden = false;
		introView.setAttribute('aria-busy', 'false');

		var sorted = sortByDate(templates.filter(function (item) {
			return /^\d+$/.test(item.dataset.articleId);
		}));
		var base = introView.dataset.articleBase || './';

		/* 专栏索引 */
		var columnBox = introView.querySelector('[data-column-index]');
		if (columnBox) {
			var fragment = document.createDocumentFragment();

			orderedColumnKeys(templates).forEach(function (key) {
				var list = articlesOfColumn(templates, key);
				if (!list.length) {
					return;
				}

				var card = makeElement('article', 'column-card');
				card.dataset.columnKey = key;
				var cover = makeElement('a', 'column-card-cover');
				cover.href = columnHref(key);
				cover.setAttribute('aria-label', '进入' + columnTitle(key));
				cover.append(
					makeElement('span', 'column-card-cover-kicker', '537 / TREE'),
					makeElement('strong', 'column-card-cover-mark', key === 'essays' ? 'NOTES' : key === 'cpp' ? 'C++' : 'TOOLS'),
					makeElement('span', 'column-card-cover-count', String(list.length).padStart(2, '0') + ' ARTICLES')
				);

				var content = makeElement('div', 'column-card-content');
				var head = makeElement('div', 'column-card-head');
				var title = makeElement('h3', 'column-card-title');
				var count = makeElement('span', 'column-card-count', list.length + ' 篇');
				var desc = makeElement('p', 'column-card-desc', columnDescription(key));
				var recentLabel = makeElement('span', 'column-card-recent-label', '最近更新');
				var ol = makeElement('ol', 'column-card-list');

				sortByDate(list).slice(0, 2).forEach(function (item) {
					var li = makeElement('li');
					var link = makeElement('a', '', item.dataset.title);
					link.href = base + item.dataset.articleId + '/';
					li.append(link, makeElement('span', 'date', formatDate(item.dataset.date)));
					ol.appendChild(li);
				});

				var titleLink = makeElement('a', '', columnTitle(key));
				titleLink.href = columnHref(key);
				title.appendChild(titleLink);
				head.append(title, count);
				var open = makeElement('a', 'column-card-open', '进入专栏');
				open.href = columnHref(key);
				open.appendChild(arrowIcon());
				content.append(head, desc, recentLabel, ol, open);
				card.append(cover, content);
				fragment.appendChild(card);
			});

			columnBox.replaceChildren(fragment);
		}

		/* 置顶文章：模板上带 data-pinned="1" 的，按日期从新到旧，最多 3 篇 */
		var pinnedBox = introView.querySelector('[data-pinned-list]');
		if (pinnedBox) {
			var pinned = sorted.filter(function (item) {
				return (item.dataset.pinned || '') === '1';
			}).slice(0, 3);

			if (pinned.length) {
				var pinFragment = document.createDocumentFragment();

				pinned.forEach(function (item) {
					var card = makeElement('a', 'pinned-card');
					card.href = base + item.dataset.articleId + '/';

					var top = makeElement('div', 'pinned-card-top');
					top.append(
						makeElement('span', 'pixel', String(item.dataset.articleId).padStart(2, '0')),
						makeElement('span', 'date', formatDate(item.dataset.date))
					);

					card.append(
						top,
						makeElement('h3', 'pinned-card-title', item.dataset.title),
						makeElement('p', 'pinned-card-desc', item.dataset.excerpt)
					);

					var column = columnOf(item);
					if (columnTitle(column)) {
						card.appendChild(makeElement('span', 'pinned-card-column', columnTitle(column)));
					}

					pinFragment.appendChild(card);
				});

				pinnedBox.replaceChildren(pinFragment);
				pinnedBox.hidden = false;
			} else {
				/* 一篇都没置顶时整段隐藏，避免留下空标题 */
				var section = pinnedBox.closest('.blog-intro-section');
				if (section) {
					section.hidden = true;
				}
				pinnedBox.replaceChildren();
				pinnedBox.hidden = true;
			}
		}

		/* 概述里的统计数字：正文总字数按「中文字 + 英文单词」计 */
		var format = {
			articles: function (value) { return String(value).padStart(2, '0'); },
			columns: function (value) { return String(value).padStart(2, '0'); },
			words: function (value) { return value.toLocaleString('zh-CN'); }
		};

		introView.querySelectorAll('[data-stat]').forEach(function (node) {
			var kind = node.dataset.stat;
			var value = kind === 'articles' ? sorted.length
				: kind === 'columns' ? orderedColumnKeys(templates).length
					: kind === 'words' ? sorted.reduce(function (sum, item) {
						return sum + countWords(item);
					}, 0)
						: 0;
			node.textContent = (format[kind] || String)(value);
		});

		introView.querySelectorAll('.reveal').forEach(function (node) {
			node.classList.add('is-visible');
		});
	}

	/* 有文章的专栏，按最早一篇的时间正序排列 */
	function orderedColumnKeys(templates) {
		var keys = columnKeys.filter(function (key) {
			return articlesOfColumn(templates, key).length > 0;
		});
		if (articlesOfColumn(templates, 'essays').length) keys.push('essays');
		return keys.sort(function (a, b) {
			return articlesOfColumn(templates, a)[0].dataset.date
				.localeCompare(articlesOfColumn(templates, b)[0].dataset.date);
		});
	}

	/* ---------- 专栏内文章列表（类似 B 站分 P） ---------- */

	function renderColumnNav(templates, template) {
		var key = columnOf(template);
		var box = articleView.querySelector('[data-column-nav]');
		if (!box) {
			return;
		}

		if (!key) {
			box.remove();
			return;
		}

		var list = articlesOfColumn(templates, key);
		var currentId = template.dataset.articleId;
		var base = box.dataset.base || '../';

		var head = makeElement('div', 'column-nav-head');
		var columnLink = makeElement('a', 'column-nav-title', key === 'essays' ? '随笔与手记' : COLUMNS[key].title);
		columnLink.href = columnHref(key);
		head.append(
			makeElement('span', 'kicker', key === 'essays' ? 'ESSAYS / 随笔板块' : 'COLUMN / 专栏'),
			columnLink
		);

		var ol = makeElement('ol', 'column-nav-list');

		list.forEach(function (item, index) {
			var id = item.dataset.articleId;
			var li = makeElement('li');
			var link = makeElement('a', 'column-nav-item');

			link.href = base + id + '/';
			link.append(
				makeElement('span', 'part pixel', String(index + 1).padStart(2, '0')),
				makeElement('span', 'name', item.dataset.title),
				makeElement('span', 'date', formatDate(item.dataset.date))
			);

			if (id === currentId) {
				li.className = 'is-current';
				link.setAttribute('aria-current', 'page');
			}

			li.appendChild(link);
			ol.appendChild(li);
		});

		box.replaceChildren(head, ol);
		box.hidden = false;
	}

	/* ---------- 左侧目录 ---------- */

	function slugify(text, index) {
		var slug = text.trim().toLowerCase()
			.replace(/[\s　]+/g, '-')
			.replace(/[^\w\u4e00-\u9fa5-]/g, '')
			.replace(/-+/g, '-')
			.replace(/^-|-$/g, '');
		return 'sec-' + (slug || 'x') + '-' + index;
	}

	function buildToc(body) {
		var headings = Array.from(body.querySelectorAll('h2, h3, h4, h5, h6'));
		if (!headings.length) {
			return [];
		}

		var used = Object.create(null);

		return headings.map(function (heading, index) {
			var id = slugify(heading.textContent, index);
			while (used[id]) id += '-x';
			used[id] = true;

			heading.id = id;
			heading.classList.add('has-anchor');

			var link = makeElement('a', 'toc-link toc-level-' + heading.tagName[1]);
			link.href = '#' + id;
			link.textContent = heading.textContent;
			link.dataset.target = id;
			link.appendChild(makeElement('span', 'toc-mark', ''));

			return { id: id, level: Number(heading.tagName[1]), link: link };
		});
	}

	/* 无目录时把布局收成单列，否则正文会掉进左侧目录那一列 */
	function syncLayoutForToc(hasToc) {
		var layout = document.querySelector('.article-layout');
		if (layout) {
			layout.classList.toggle('is-no-toc', !hasToc);
		}
	}

	/* 窄屏：目录挪到「专栏」下方、正文上方；宽屏再放回左侧栏 */
	var tocNarrow = window.matchMedia('(max-width: 1023px)');

	function placeToc() {
		var toc = document.querySelector('[data-article-toc]');
		var layout = document.querySelector('.article-layout');
		var view = document.querySelector('[data-article-view]');
		var body = view && view.querySelector('.article-body');

		if (!toc || !layout || !body) {
			return;
		}

		if (tocNarrow.matches) {
			/* 正文被 .article-entry 包了一层，所以要插到 body 真正的父节点里 */
			if (toc.parentNode !== body.parentNode || toc.nextElementSibling !== body) {
				toc.classList.add('is-inline');
				body.parentNode.insertBefore(toc, body);
			}
		} else if (toc.parentNode !== layout || toc !== layout.firstElementChild) {
			toc.classList.remove('is-inline');
			layout.insertBefore(toc, layout.firstChild);
		}
	}

	if (typeof tocNarrow.addEventListener === 'function') {
		tocNarrow.addEventListener('change', placeToc);
	}

	function renderToc(items) {
		var nav = document.querySelector('[data-article-toc]');
		if (!nav) {
			return;
		}

		if (!items.length) {
			nav.hidden = true;
			syncLayoutForToc(false);
			return;
		}

		var list = makeElement('ol', 'toc-list');

		items.forEach(function (item) {
			var li = makeElement('li', 'toc-item toc-level-' + item.level);
			li.appendChild(item.link);
			list.appendChild(li);
		});

		var counter = makeElement('p', 'toc-progress');
		var counterText = makeElement('span', '', '阅读进度 0%');
		counter.appendChild(makeElement('span', 'bar', ''), counterText);

		nav.replaceChildren(makeElement('p', 'toc-title', '目录'), list, counter);
		nav.hidden = false;
		syncLayoutForToc(true);

		/* 进度与高亮 */
		var body = document.querySelector('.article-body');
		var links = Array.from(nav.querySelectorAll('.toc-link'));
		var bar = counter.querySelector('.bar');
		var ticking = false;

		/* 高亮阈值要和锚点跳转的落点一致，否则点目录后标题仍不高亮 */
		var spyTop = 0;
		var firstHeading = items[0] && document.getElementById(items[0].id);

		if (firstHeading) {
			spyTop = (parseFloat(getComputedStyle(firstHeading).scrollMarginTop) || 0)
				+ (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
		}
		if (!spyTop) {
			spyTop = 140;
		}
		/* 平滑滚动停在落点上，留一点余量避免最后一帧差几个像素不高亮 */
		spyTop += 10;

		function update() {
			ticking = false;
			var total = body.scrollHeight - window.innerHeight;
			var scrolled = Math.min(Math.max(window.scrollY - body.offsetTop, 0), Math.max(total, 1));
			var percent = total > 0 ? Math.round((scrolled / total) * 100) : 100;
			counterText.textContent = '阅读进度 ' + Math.min(100, Math.max(0, percent)) + '%';
			bar.style.width = Math.min(100, Math.max(0, percent)) + '%';

			var current = items[0];
			items.forEach(function (item) {
				var heading = document.getElementById(item.id);
				if (heading && heading.getBoundingClientRect().top <= spyTop) {
					current = item;
				}
			});

			links.forEach(function (link) {
				link.classList.toggle('is-active', link.dataset.target === current.id);
			});
		}

		function onScroll() {
			if (!ticking) {
				window.requestAnimationFrame(update);
				ticking = true;
			}
		}

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		update();
	}

	/* ---------- 文章正文 ---------- */

	function renderArticle(templates) {
		var articleId = articleView.dataset.articleView;
		var template = templates.find(function (item) {
			return item.dataset.articleId === articleId;
		});

		if (!articleView.querySelector('.article-entry')) {
			articleView.textContent = '没有找到这篇文章。';
			articleView.setAttribute('aria-busy', 'false');
			return;
		}

		articleView.setAttribute('aria-busy', 'false');
		if (!template) {
			if (window.console) {
				console.error('[articles] 静态文章页缺少对应索引元数据：' + articleId);
			}
			return;
		}

		document.title = template.dataset.title + ' - 537的科技树';

		/* 文章编号沿用 blogs 文件夹编号（1 为最早） */
		var eyebrow = articleView.querySelector('.article-eyebrow');
		if (eyebrow && /^\d+$/.test(articleId)) {
			eyebrow.textContent = 'JOURNAL / ' + String(articleId).padStart(3, '0');
		}

		var description = document.querySelector('meta[name="description"]');
		if (description) {
			description.content = template.dataset.excerpt;
		}

		/* 原始出处：作者卡片下方给出原文链接 */
		var sourceUrl = (template.dataset.source || '').trim();
		var sourceHost = document.querySelector('[data-article-source]');
		if (sourceHost) {
			if (/^https?:\/\//.test(sourceUrl)) {
				var sourceLink = document.createElement('a');
				sourceLink.href = sourceUrl;
				sourceLink.target = '_blank';
				sourceLink.rel = 'noopener noreferrer';
				sourceLink.append(
					makeElement('span', 'label', '本文首发于'),
					makeElement('span', 'host', sourceUrl.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]),
					makeElement('span', 'arrow', '↗')
				);
				sourceHost.replaceChildren(sourceLink);
				sourceHost.hidden = false;
			} else {
				sourceHost.hidden = true;
				sourceHost.replaceChildren();
			}
		}

		/* 专栏内文章列表 */
		renderColumnNav(templates, template);

		/* 正文静态输出；在列表页增强完成后再挂载代码高亮与复制按钮。 */
		if (window.SiteCodeHighlight) {
			window.SiteCodeHighlight.apply(articleView);
		}

		/* 分享按钮（标题右下方 + 文章底部） */
		if (window.SiteShare) {
			window.SiteShare.mount(articleView);
		}

		/* 左侧目录 */
		renderToc(buildToc(articleView.querySelector('.article-body') || articleView));
		placeToc();

		/* 上一篇 / 下一篇：仅专栏内文章显示，且只在同专栏内跳转 */
		var pager = document.querySelector('[data-article-pager]');
		var key = columnOf(template);

		if (pager) {
			if (key) {
				var columnList = articlesOfColumn(templates, key);
				var columnPosition = columnList.findIndex(function (item) {
					return item.dataset.articleId === articleId;
				});

				var base = pager.dataset.articleBase || '../';
				/* 专栏列表为时间正序：往后的更新，往前的更早 */
				var newer = columnList[columnPosition + 1];
				var older = columnList[columnPosition - 1];
				var fragment = document.createDocumentFragment();

				function pagerLink(item, dir, extraClass) {
					var link = makeElement('a', extraClass || '');
					link.href = base + item.dataset.articleId + '/';
					link.append(makeElement('span', 'dir', dir), makeElement('span', 'name', item.dataset.title));
					return link;
				}

				fragment.appendChild(older ? pagerLink(older, '← 上一篇') : makeElement('span', 'placeholder'));
				fragment.appendChild(newer ? pagerLink(newer, '下一篇 →', 'next') : makeElement('span', 'placeholder'));
				pager.replaceChildren(fragment);
				/* 专栏内只有这一篇时不显示空翻页区 */
				pager.hidden = !newer && !older;

				/* 专栏说明：把上一页/下一页的语义写清楚 */
				var note = document.querySelector('[data-pager-note]');
				if (note) {
					note.textContent = key === 'essays'
						? '仅在随笔板块内翻页'
						: '仅在专栏「' + COLUMNS[key].title + '」内翻页';
					note.hidden = pager.hidden;
				}
			}
		}

		var comments = articleView.querySelector('[data-utterances]');
		if (comments && window.SiteComments) {
			window.SiteComments.mount(comments);
		}
	}

	fetch('/blogs/articles.html', { cache: 'no-store' })
		.then(function (response) {
			if (!response.ok) {
				throw new Error('Could not load article templates');
			}
			return response.text();
		})
		.then(function (html) {
			var source = new DOMParser().parseFromString(html, 'text/html');
			var all = Array.from(source.querySelectorAll('template[data-article-id], template[data-article-intro]'));
			var intro = all.filter(function (item) {
				return item.hasAttribute('data-article-intro');
			})[0] || null;
			var templates = all.filter(function (item) {
				return !item.hasAttribute('data-article-intro');
			});

			if (articleList) {
				renderArticleList(templates);
			}
			if (introView) {
				renderIntro(intro, templates);
			}
			if (articleView) {
				renderArticle(templates);
			}
			mountNavSearch(templates);
		})
		.catch(function (err) {
			if (window.console) { console.error('[articles] 文章索引载入失败', err); }
			var target = articleList || introView;
			if (target) {
				target.textContent = '文章暂时无法载入，请检查网络后刷新页面。';
				target.setAttribute('aria-busy', 'false');
			}
			if (articleView) {
				articleView.setAttribute('aria-busy', 'false');
			}
		});
}());
