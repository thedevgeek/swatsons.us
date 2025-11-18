/* s3-gallery.js
   Loads images from S3 bucket 'swatsons.us' under 'images/' prefix.
   Features:
   - Pagination (listObjectsV2, MaxKeys)
   - Thumbnail-first (looks for common thumbnail keys, falls back to full image)
   - Blur-up / shimmer placeholders while thumbs load
   - Modal preview with prev/next buttons and keyboard navigation
   - Exposes initializeGallery() on window
*/
(function () {
    'use strict';

    // Configuration
    const S3_IMAGE_BUCKET = 'swatsons.us';
    const GALLERY_PREFIX = 'images/';
    const PAGE_SIZE = 24;

    if (!window.AWS) {
        console.error('AWS SDK not found. Gallery requires AWS SDK to be loaded.');
        return;
    }

    const s3 = new AWS.S3();

    // State
    let continuationToken = null;
    let loadingMore = false;
    let allImages = []; // { Key, Name, ThumbUrl, FullUrl }
    let currentIndex = -1;

    async function initializeGallery() {
        const grid = document.getElementById('gallery-grid');
        if (!grid) return;
        grid.innerHTML = '<div class="loading">Loading gallery...</div>';

        try {
            continuationToken = null;
            allImages = [];
            grid.innerHTML = '';
            await loadMoreImages();
        } catch (err) {
            grid.innerHTML = '<div class="error-message">Error loading gallery: ' + err.message + '</div>';
            console.error('Gallery init error:', err);
        }
    }

    function listS3Images() {
        const params = {
            Bucket: S3_IMAGE_BUCKET,
            Prefix: GALLERY_PREFIX,
            MaxKeys: PAGE_SIZE
        };
        if (continuationToken) params.ContinuationToken = continuationToken;

        return s3.listObjectsV2(params).promise()
            .then(data => {
                continuationToken = data.IsTruncated ? data.NextContinuationToken : null;
                return (data.Contents || []).filter(obj => obj.Key.match(/\.(jpe?g|png|gif|webp)$/i));
            })
            .catch(err => { throw new Error('Failed to list gallery images: ' + err.message); });
    }

    function getImageUrl(key) {
        const params = { Bucket: S3_IMAGE_BUCKET, Key: key, Expires: 3600 };
        return s3.getSignedUrlPromise('getObject', params)
            .catch(err => { throw new Error('Failed to get image URL: ' + err.message); });
    }

    async function findThumbnailKey(fullKey) {
        const idx = fullKey.lastIndexOf('/');
        const dir = idx >= 0 ? fullKey.substring(0, idx + 1) : '';
        const basename = fullKey.substring(idx + 1);
        const candidates = [
            dir + 'thumbs/' + basename,
            dir + 'thumb/' + basename,
            dir + basename.replace(/(\.[^/.]+)$/, '-thumb$1'),
            dir + basename.replace(/(\.[^/.]+)$/, '.thumb$1')
        ];

        for (const candidate of candidates) {
            try {
                await s3.headObject({ Bucket: S3_IMAGE_BUCKET, Key: candidate }).promise();
                return candidate;
            } catch (err) {
                // ignore not found
            }
        }
        return null;
    }

    function renderLoadMore() {
        const container = document.getElementById('gallery-grid');
        const existing = document.getElementById('gallery-loadmore');
        if (existing) existing.remove();

        if (!continuationToken) return;

        const wrapper = document.createElement('div');
        wrapper.id = 'gallery-loadmore';
        wrapper.className = 'w-100 text-center mt-3';
        const btn = document.createElement('button');
        btn.id = 'galleryLoadMoreBtn';
        btn.className = 'btn btn-accent';
        btn.textContent = 'Load more';
        wrapper.appendChild(btn);
        container.parentNode.appendChild(wrapper);

        btn.addEventListener('click', async () => {
            if (loadingMore) return;
            loadingMore = true;
            btn.textContent = 'Loading...';
            await loadMoreImages();
            btn.textContent = 'Load more';
            loadingMore = false;
        });
    }

    async function loadMoreImages() {
        const grid = document.getElementById('gallery-grid');
        try {
            const imgs = await listS3Images();
            if (!imgs || imgs.length === 0) {
                if (allImages.length === 0) grid.innerHTML = '<p class="muted">No images found in the gallery.</p>';
                renderLoadMore();
                return;
            }
            await displayGallery(imgs);
        } catch (err) {
            grid.innerHTML = '<div class="error-message">Error loading gallery: ' + err.message + '</div>';
            console.error(err);
        }
    }

    async function displayGallery(objects) {
        const container = document.getElementById('gallery-grid');
        
        // Process images in parallel for faster loading
        const imagePromises = objects.map(async (obj, index) => {
            try {
                const name = obj.Key.split('/').pop();
                const globalIdx = allImages.length + index;

                let thumbUrl;
                try {
                    const thumbKey = await findThumbnailKey(obj.Key);
                    if (thumbKey) thumbUrl = await getImageUrl(thumbKey);
                    else thumbUrl = await getImageUrl(obj.Key);
                } catch (err) {
                    console.warn('Thumb lookup failed, using full image:', obj.Key, err);
                    thumbUrl = await getImageUrl(obj.Key);
                }

                return { Key: obj.Key, Name: name, ThumbUrl: thumbUrl, FullUrl: null, index: globalIdx };
            } catch (err) {
                console.error('Error processing image:', obj.Key, err);
                return null;
            }
        });

        const processedImages = await Promise.all(imagePromises);
        
        // Add valid images to allImages array
        processedImages.forEach(imgData => {
            if (imgData) {
                allImages.push(imgData);
            }
        });

        // Create DOM elements for each image
        processedImages.forEach((imgData, index) => {
            if (!imgData) return;
            
            try {
                const { Name: name, ThumbUrl: thumbUrl, index: globalIdx } = imgData;
                
                const tile = document.createElement('div');
                tile.className = 'gallery-tile';
                // Faster animation delays for smoother loading
                tile.style.animationDelay = (index * 15) + 'ms';

                const card = document.createElement('div');
                card.className = 'card h-100 border-0';

                const imgWrap = document.createElement('div');
                imgWrap.className = 'img-wrap';

                const img = document.createElement('img');
                img.alt = name;
                // Removed lazy loading for immediate loading
                img.className = '';
                
                // Preload image for faster display
                const preloadImg = new Image();
                preloadImg.onload = () => {
                    img.src = thumbUrl;
                    img.classList.add('preloaded', 'loaded');
                    imgWrap.classList.add('loaded');
                };
                preloadImg.onerror = () => {
                    img.src = thumbUrl; // Still try to load even if preload fails
                    img.classList.add('loaded');
                    imgWrap.classList.add('loaded');
                    img.alt = name + ' (failed)';
                };
                preloadImg.src = thumbUrl;

                img.addEventListener('load', () => {
                    img.classList.add('loaded');
                    imgWrap.classList.add('loaded');
                });
                img.addEventListener('error', () => {
                    imgWrap.classList.add('loaded');
                    img.alt = name + ' (failed)';
                });

                imgWrap.appendChild(img);

                const body = document.createElement('div');
                body.className = 'card-body p-2';
                body.innerHTML = `<div class="small muted">${name}</div>`;

                card.appendChild(imgWrap);
                card.appendChild(body);
                tile.appendChild(card);

                tile.addEventListener('click', () => openModalAtIndex(globalIdx));

                container.appendChild(tile);
            } catch (err) {
                console.error('Error building tile:', err);
            }
        });

        renderLoadMore();
    }

    function openModalAtIndex(idx) {
        if (idx < 0 || idx >= allImages.length) return;
        currentIndex = idx;
        const entry = allImages[idx];
        const modalImg = document.getElementById('galleryModalImg');
        const caption = document.getElementById('galleryModalCaption');
        caption.textContent = entry.Name;

        (async () => {
            try {
                if (!entry.FullUrl) entry.FullUrl = await getImageUrl(entry.Key);
                modalImg.src = entry.FullUrl;

                // prefetch neighbors
                if (allImages[currentIndex + 1] && !allImages[currentIndex + 1].FullUrl) {
                    getImageUrl(allImages[currentIndex + 1].Key).then(u => allImages[currentIndex + 1].FullUrl = u).catch(() => {});
                }
                if (allImages[currentIndex - 1] && !allImages[currentIndex - 1].FullUrl) {
                    getImageUrl(allImages[currentIndex - 1].Key).then(u => allImages[currentIndex - 1].FullUrl = u).catch(() => {});
                }
            } catch (err) {
                modalImg.src = '';
                caption.textContent = entry.Name + ' (failed to load)';
                console.error('Failed to load full-size image', err);
            }
        })();

        const modalEl = document.getElementById('galleryModal');
        if (!modalEl) return;
        const modal = new bootstrap.Modal(modalEl);
        modal.show();

        const prevBtn = document.getElementById('galleryPrevBtn');
        const nextBtn = document.getElementById('galleryNextBtn');
        if (prevBtn) prevBtn.onclick = prevImage;
        if (nextBtn) nextBtn.onclick = nextImage;

        function keyHandler(e) {
            if (!document.getElementById('galleryModal')) return;
            if (e.key === 'ArrowLeft') prevImage();
            if (e.key === 'ArrowRight') nextImage();
            if (e.key === 'Escape') modal.hide();
        }

        document.addEventListener('keydown', keyHandler);
        modalEl.addEventListener('hidden.bs.modal', () => document.removeEventListener('keydown', keyHandler), { once: true });
    }

    function prevImage() {
        if (currentIndex <= 0) return;
        openModalAtIndex(currentIndex - 1);
    }

    function nextImage() {
        if (currentIndex >= allImages.length - 1) return;
        openModalAtIndex(currentIndex + 1);
    }

    // Expose to global
    window.initializeGallery = initializeGallery;

})();
