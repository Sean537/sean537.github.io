(function () {
	'use strict';

	var selector = '.article-body img, .hero-frame img, .work-media img';
	var dialog;
	var previewImage;
	var caption;
	var previous;
	var next;
	var currentImages = [];
	var currentIndex = 0;
	var trigger;

	function imageBlock(node) {
		if (!node || node.nodeType !== 1) {
			return null;
		}

		var isFigure = node.matches('figure.article-figure');
		if (!isFigure && !node.matches('p')) {
			return null;
		}

		var images = Array.from(node.querySelectorAll('img'));
		if (!images.length) {
			return null;
		}

		var allowed = isFigure ? ['IMG', 'FIGCAPTION'] : ['IMG'];
		var hasOnlyImages = Array.from(node.childNodes).every(function (child) {
			return child.nodeType === 3
				? !child.textContent.trim()
				: child.nodeType === 1 && allowed.indexOf(child.tagName) !== -1;
		});
		return hasOnlyImages ? {
			node: node,
			images: images,
			captions: isFigure ? Array.from(node.children).filter(function (child) {
				return child.tagName === 'FIGCAPTION';
			}) : [],
			isFigure: isFigure
		} : null;
	}

	function makeGalleryTile(image) {
		var figure = document.createElement('figure');
		figure.className = 'article-figure';
		figure.appendChild(image);
		return figure;
	}

	function nextImageNode(node) {
		var sibling = node.nextSibling;
		while (sibling && (sibling.nodeType === 8 || (sibling.nodeType === 3 && !sibling.textContent.trim()))) {
			sibling = sibling.nextSibling;
		}
		return sibling && sibling.nodeType === 1 ? sibling : null;
	}

	function groupConsecutiveImages() {
		Array.from(document.querySelectorAll('.article-body')).forEach(function (body) {
			var node = body.firstElementChild;
			while (node) {
				var blocks = [];
				var cursor = node;
				while (cursor) {
					var block = imageBlock(cursor);
					if (!block) {
						break;
					}
					blocks.push(block);
					cursor = nextImageNode(cursor);
				}

				var imageCount = blocks.reduce(function (count, block) {
					return count + block.images.length;
				}, 0);
				if (imageCount > 1) {
					var gallery = document.createElement('div');
					gallery.className = 'article-image-gallery';
					gallery.dataset.count = String(imageCount);
					gallery.dataset.layout = imageCount === 3 ? 'feature-three'
						: imageCount === 5 ? 'feature-five'
							: imageCount >= 6 ? 'grid-three' : 'grid-two';
					gallery.setAttribute('role', 'group');
					gallery.setAttribute('aria-label', '图片组，共 ' + imageCount + ' 张图片');
					body.insertBefore(gallery, blocks[0].node);

					blocks.forEach(function (block) {
						if (block.isFigure && block.images.length === 1) {
							gallery.appendChild(block.node);
						} else {
							block.images.forEach(function (image, index) {
								var tile = makeGalleryTile(image);
								if (index === block.images.length - 1) {
									block.captions.forEach(function (caption) {
										tile.appendChild(caption);
									});
								}
								gallery.appendChild(tile);
							});
							block.node.remove();
						}
					});
					node = gallery.nextElementSibling;
				} else {
					node = node.nextElementSibling;
				}
			}
		});
	}

	function icon(paths) {
		var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		svg.setAttribute('aria-hidden', 'true');
		svg.classList.add('image-preview-icon');
		paths.forEach(function (data) {
			var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
			path.setAttribute('d', data);
			svg.appendChild(path);
		});
		return svg;
	}

	function createDialog() {
		if (dialog) {
			return;
		}

		dialog = document.createElement('dialog');
		dialog.className = 'image-preview-dialog';
		dialog.setAttribute('aria-label', '图片预览');

		var close = document.createElement('button');
		close.className = 'image-preview-close';
		close.type = 'button';
		close.setAttribute('aria-label', '关闭图片预览');
		close.appendChild(icon(['M18 6 6 18', 'm6 6 12 12']));

		previous = document.createElement('button');
		previous.className = 'image-preview-nav image-preview-previous';
		previous.type = 'button';
		previous.setAttribute('aria-label', '上一张图片');
		previous.appendChild(icon(['m15 18-6-6 6-6']));

		next = document.createElement('button');
		next.className = 'image-preview-nav image-preview-next';
		next.type = 'button';
		next.setAttribute('aria-label', '下一张图片');
		next.appendChild(icon(['m9 18 6-6-6-6']));

		previewImage = document.createElement('img');
		caption = document.createElement('p');
		caption.className = 'image-preview-caption';
		dialog.append(close, previous, previewImage, next, caption);
		document.body.appendChild(dialog);

		close.addEventListener('click', function () { dialog.close(); });
		previous.addEventListener('click', function () { showImage(currentIndex - 1); });
		next.addEventListener('click', function () { showImage(currentIndex + 1); });
		dialog.addEventListener('click', function (event) {
			if (event.target === dialog) {
				dialog.close();
			}
		});
		dialog.addEventListener('keydown', function (event) {
			if (event.key === 'Escape') {
				event.preventDefault();
				dialog.close();
			} else if (event.key === 'ArrowLeft') {
				showImage(currentIndex - 1);
			} else if (event.key === 'ArrowRight') {
				showImage(currentIndex + 1);
			}
		});
		dialog.addEventListener('close', function () {
			if (trigger) {
				trigger.focus();
			}
		});
	}

	function showImage(index) {
		currentIndex = (index + currentImages.length) % currentImages.length;
		var item = currentImages[currentIndex];
		previewImage.src = item.currentSrc || item.src;
		previewImage.alt = item.alt || '图片预览';
		caption.textContent = (item.alt || '图片') + '　' + (currentIndex + 1) + ' / ' + currentImages.length;
		previous.hidden = currentImages.length < 2;
		next.hidden = currentImages.length < 2;
	}

	document.addEventListener('click', function (event) {
		var item = event.target.closest(selector);
		if (!item) {
			return;
		}
		if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) {
			window.open(item.currentSrc || item.src, '_blank', 'noopener');
			return;
		}

		event.preventDefault();
		event.stopPropagation();
		trigger = item;
		item.tabIndex = 0;
		item.focus({ preventScroll: true });
		var gallery = item.closest('.article-image-gallery');
		var group = gallery || item.closest('.article-body') || item.closest('.work-card') || item.closest('.hero-visual') || document.body;
		var seen = Object.create(null);
		currentImages = Array.from(group.querySelectorAll('img')).filter(function (image) {
			return image.matches(selector);
		}).filter(function (image) {
			var source = image.currentSrc || image.src;
			if (seen[source]) {
				return false;
			}
			seen[source] = true;
			return true;
		});
		currentIndex = currentImages.indexOf(item);
		createDialog();
		showImage(currentIndex);
		if (!dialog.open) {
			dialog.showModal();
		}
		dialog.querySelector('.image-preview-close').focus();
	}, true);

	document.addEventListener('keydown', function (event) {
		var item = event.target.closest && event.target.closest(selector);
		if (item && (event.key === 'Enter' || event.key === ' ')) {
			event.preventDefault();
			item.click();
		}
	});

	groupConsecutiveImages();

	var observer = new MutationObserver(function (records) {
		records.forEach(function (record) {
			record.addedNodes.forEach(function (node) {
				if (node.nodeType !== 1) {
					return;
				}
				var items = node.matches && node.matches(selector) ? [node] : Array.from(node.querySelectorAll ? node.querySelectorAll(selector) : []);
				items.forEach(function (item) {
					item.tabIndex = 0;
					item.setAttribute('role', 'button');
					item.setAttribute('aria-label', '放大预览：' + (item.alt || '图片'));
				});
			});
		});
	});
	observer.observe(document.documentElement, { childList: true, subtree: true });
}());
