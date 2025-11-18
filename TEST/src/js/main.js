// Main JavaScript file

document.addEventListener('DOMContentLoaded', function() {
    // Initialize mobile-specific features
    initializeMobileFeatures();
    
    // Initialize components based on current page
    const currentPage = window.location.pathname.split('/').pop();

    switch(currentPage) {
        case 'youtube.html':
            initializeYouTubeVideos();
            break;
        case 'hosted-videos.html':
            initializeHostedVideos();
            break;
        case 'gallery.html':
            initializeGallery();
            break;
        default:
            // Homepage initialization if needed
            break;
    }
});

// Mobile-specific features
function initializeMobileFeatures() {
    // Improve touch interactions
    addTouchFeedback();
    
    // Handle orientation changes
    handleOrientationChange();
    
    // Optimize scrolling performance
    optimizeScrolling();
}

function addTouchFeedback() {
    // Add touch feedback to interactive elements
    const interactiveElements = document.querySelectorAll('.btn, .card, .nav-link, .social-icon, .control-btn, .list-group-item');
    
    interactiveElements.forEach(element => {
        element.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.98)';
        }, { passive: true });
        
        element.addEventListener('touchend', function() {
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        }, { passive: true });
    });
}

function handleOrientationChange() {
    window.addEventListener('orientationchange', function() {
        // Trigger layout recalculation after orientation change
        setTimeout(() => {
            window.dispatchEvent(new Event('resize'));
        }, 100);
    });
}

function optimizeScrolling() {
    // Add smooth scrolling behavior
    document.documentElement.style.scrollBehavior = 'smooth';
    
    // Prevent iOS bounce scrolling on body
    document.body.addEventListener('touchmove', function(e) {
        if (e.target === document.body) {
            e.preventDefault();
        }
    }, { passive: false });
}

// Error handling utility
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    document.querySelector('.container').appendChild(errorDiv);
}

// Loading spinner utility
function showLoading(elementId) {
    const container = document.getElementById(elementId);
    container.innerHTML = `
        <div class="loading">
            <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
        </div>
    `;
}

// Format date utility
function formatDate(dateString) {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}