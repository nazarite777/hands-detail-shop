/**
 * Gallery filtering and interaction functionality
 */

// ===== BEFORE/AFTER DRAG SLIDER =====
function initComparisonSliders() {
  document.querySelectorAll('.comparison-slider').forEach(function (slider) {
    const container = slider.querySelector('.before-after-container');
    if (!container) return;

    const beforeEl = container.querySelector('.before-image');
    const afterEl = container.querySelector('.after-image');
    if (!beforeEl || !afterEl) return;

    // Store original background styles
    const beforeBg = beforeEl.getAttribute('style') || '';
    const afterBg = afterEl.getAttribute('style') || '';
    const height = beforeEl.style.height || '300px';

    // Restructure into overlay layout
    container.style.cssText =
      'position:relative;overflow:hidden;cursor:ew-resize;user-select:none;height:' + height;
    container.style.borderRadius = '8px';

    // Base (before) layer
    beforeEl.style.cssText = beforeBg + ';position:absolute;inset:0;width:100%;height:100%;';
    // Labels remain as-is inside beforeEl

    // Overlay (after) layer — clipped to right half initially at 50%
    afterEl.style.cssText =
      afterBg +
      ';position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 50% 0 0);transition:clip-path 0s;';

    // Drag handle
    const handle = document.createElement('div');
    handle.className = 'slider-handle';
    handle.style.cssText =
      'position:absolute;top:0;left:50%;transform:translateX(-50%);width:3px;height:100%;background:rgba(255,255,255,0.9);z-index:10;pointer-events:none;';
    const knob = document.createElement('div');
    knob.style.cssText =
      'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:36px;height:36px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;font-size:14px;color:#333;pointer-events:none;';
    knob.textContent = '⇔';
    handle.appendChild(knob);
    container.appendChild(handle);

    // Hint label
    const hint = document.createElement('div');
    hint.textContent = 'Drag to compare';
    hint.style.cssText =
      'position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.6);color:#fff;padding:4px 10px;border-radius:12px;font-size:0.75rem;pointer-events:none;z-index:11;opacity:1;transition:opacity 0.3s;';
    container.appendChild(hint);

    let dragging = false;

    function setPosition(x) {
      const rect = container.getBoundingClientRect();
      const pct = Math.max(2, Math.min(98, ((x - rect.left) / rect.width) * 100));
      afterEl.style.clipPath = 'inset(0 ' + (100 - pct) + '% 0 0)';
      handle.style.left = pct + '%';
      hint.style.opacity = '0';
    }

    container.addEventListener('mousedown', function (e) {
      dragging = true;
      setPosition(e.clientX);
    });
    container.addEventListener(
      'touchstart',
      function (e) {
        dragging = true;
        setPosition(e.touches[0].clientX);
      },
      { passive: true }
    );
    window.addEventListener('mousemove', function (e) {
      if (dragging) setPosition(e.clientX);
    });
    window.addEventListener(
      'touchmove',
      function (e) {
        if (dragging) setPosition(e.touches[0].clientX);
      },
      { passive: true }
    );
    window.addEventListener('mouseup', function () {
      dragging = false;
    });
    window.addEventListener('touchend', function () {
      dragging = false;
    });
  });
}

// Gallery filter functionality
document.addEventListener('DOMContentLoaded', function () {
  initComparisonSliders();
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');
  const emptyState = document.getElementById('emptyState');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', function () {
      // Update active state
      filterBtns.forEach((b) => b.classList.remove('active'));
      this.classList.add('active');

      const filter = this.getAttribute('data-filter');
      let visibleCount = 0;

      // Filter gallery items
      galleryItems.forEach((item) => {
        const categories = item.getAttribute('data-category');

        if (filter === 'all' || categories.includes(filter)) {
          item.style.display = 'block';
          // Add fade-in animation
          item.style.animation = 'fadeIn 0.5s ease-in';
          visibleCount++;
        } else {
          item.style.display = 'none';
        }
      });

      // Show/hide empty state
      if (visibleCount === 0) {
        emptyState.style.display = 'block';
      } else {
        emptyState.style.display = 'none';
      }
    });
  });

  // Filtering done; hover effects handled by CSS
});

// Add fade-in animation keyframes if not already in CSS
const style = document.createElement('style');
style.textContent = `
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
document.head.appendChild(style);
