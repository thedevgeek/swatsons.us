(() => {
    // Initialize AWS S3
    const s3 = new AWS.S3();
    
    // Audio player state
    const state = {
        playlist: [],
        currentTrackIndex: 0,
        isPlaying: false,
        audio: new Audio(),
        volume: 0.8,
    };

    // DOM Elements
    const elements = {
        playPauseBtn: document.getElementById('playPause'),
        previousBtn: document.getElementById('previousTrack'),
        nextBtn: document.getElementById('nextTrack'),
        currentTrackEl: document.getElementById('currentTrack'),
        playlistEl: document.getElementById('playlist'),
        progressBar: document.getElementById('progress-bar'),
        progressThumb: document.getElementById('progressThumb'),
        progressContainer: document.getElementById('progressContainer'),
        currentTimeEl: document.getElementById('currentTime'),
        durationEl: document.getElementById('duration'),
        volumeSlider: document.getElementById('volumeSlider'),
        volumeLevel: document.getElementById('volumeLevel'),
        trackNumber: document.getElementById('trackNumber'),
        totalTracks: document.getElementById('totalTracks'),
        playlistCount: document.getElementById('playlistCount'),
        equalizer: document.getElementById('equalizer'),
    };

    // Initialize the player
    async function init() {
        try {
            // Set initial volume
            state.audio.volume = state.volume;
            elements.volumeSlider.value = state.volume * 100;
            elements.volumeLevel.textContent = Math.round(state.volume * 100);
            
            await loadPlaylist();
            setupEventListeners();
            startEqualizerAnimation();
            
            if (state.playlist.length > 0) {
                loadTrack(0);
                updateTrackCounter();
            }
        } catch (error) {
            console.error('Error initializing player:', error);
            elements.currentTrackEl.textContent = 'Error loading playlist';
        }
    }

    // Load playlist from S3 bucket
    async function loadPlaylist() {
        try {
            const params = {
                Bucket: 'swatsons.us',
                Prefix: 'music/' // Adjust this prefix based on your S3 bucket structure
            };

            const response = await s3.listObjectsV2(params).promise();
            state.playlist = response.Contents
                .filter(item => item.Key.match(/\.(mp3|wav|ogg)$/i))
                .map(item => ({
                    key: item.Key,
                    name: item.Key.split('/').pop().replace(/\.[^/.]+$/, '')
                }));

            updatePlaylistUI();
        } catch (error) {
            console.error('Error loading playlist:', error);
            throw error;
        }
    }

    // Update playlist UI
    function updatePlaylistUI() {
        if (state.playlist.length === 0) {
            elements.playlistEl.innerHTML = '<li class="playlist-item"><span class="track-number">--</span><span class="track-name">No tracks found</span><span class="track-status">ERROR</span></li>';
            return;
        }

        elements.playlistEl.innerHTML = state.playlist
            .map((track, index) => `
                <li class="playlist-item ${index === state.currentTrackIndex ? 'active' : ''}" 
                    data-index="${index}">
                    <span class="track-number">${String(index + 1).padStart(2, '0')}</span>
                    <span class="track-name">${track.name}</span>
                    <span class="track-status">${index === state.currentTrackIndex && state.isPlaying ? 'PLAYING' : 'READY'}</span>
                </li>
            `).join('');
        
        // Update playlist counter
        if (elements.playlistCount) {
            elements.playlistCount.textContent = state.playlist.length;
        }
    }

    // Load and prepare a track with smooth transitions
    async function loadTrack(index) {
        if (index < 0 || index >= state.playlist.length) return;

        // Show loading state with smooth animation
        elements.currentTrackEl.style.opacity = '0.5';
        elements.currentTrackEl.textContent = 'Loading...';
        
        // Add subtle loading animation to 3D record player
        if (window.recordPlayer3D && window.recordPlayer3D.vinyl) {
            const vinyl = window.recordPlayer3D.vinyl;
            vinyl.material.opacity = 0.7;
            vinyl.material.transparent = true;
        }

        state.currentTrackIndex = index;
        const track = state.playlist[index];

        try {
            const params = {
                Bucket: 'swatsons.us',
                Key: track.key,
                Expires: 3600 // URL expires in 1 hour
            };

            const url = await s3.getSignedUrlPromise('getObject', params);
            state.audio.src = url;
            
            // Smooth transition back to normal state
            setTimeout(() => {
                elements.currentTrackEl.style.opacity = '1';
                elements.currentTrackEl.textContent = track.name;
                
                // Restore 3D record player opacity
                if (window.recordPlayer3D && window.recordPlayer3D.vinyl) {
                    const vinyl = window.recordPlayer3D.vinyl;
                    vinyl.material.opacity = 1;
                }
                
                updatePlaylistUI();
                updateTrackCounter();
                
                // If was playing, continue playing the new track
                if (state.isPlaying) {
                    state.audio.play();
                }
            }, 200);

        } catch (error) {
            console.error('Error loading track:', error);
            elements.currentTrackEl.style.opacity = '1';
            elements.currentTrackEl.textContent = 'Error loading track';
            
            if (window.recordPlayer3D && window.recordPlayer3D.vinyl) {
                const vinyl = window.recordPlayer3D.vinyl;
                vinyl.material.opacity = 1;
            }
        }
    }

    // Start 3D record player animation
    function startVinylAnimation() {
        if (window.recordPlayer3D) {
            window.recordPlayer3D.startSpinning();
        }
    }

    // Stop 3D record player animation
    function stopVinylAnimation() {
        if (window.recordPlayer3D) {
            window.recordPlayer3D.stopSpinning();
        }
    }

    // Update progress bar and thumb position
    function updateProgressBar() {
        if (state.audio.duration) {
            const progress = (state.audio.currentTime / state.audio.duration) * 100;
            elements.progressBar.style.width = `${progress}%`;
            
            if (elements.progressThumb) {
                elements.progressThumb.style.left = `${progress}%`;
            }
            
            elements.currentTimeEl.textContent = formatTime(state.audio.currentTime);
        }
    }

    // Play/Pause toggle
    function togglePlayPause() {
        if (state.audio.paused) {
            state.audio.play();
            state.isPlaying = true;
            elements.playPauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i><span class="btn-label">PAUSE</span>';
            startVinylAnimation();
        } else {
            state.audio.pause();
            state.isPlaying = false;
            elements.playPauseBtn.innerHTML = '<i class="bi bi-play-fill"></i><span class="btn-label">PLAY</span>';
            stopVinylAnimation();
        }
        
        // Update playlist UI to show playing status
        updatePlaylistUI();
    }

    // Format time in seconds to MM:SS
    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        seconds = Math.floor(seconds % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }

    // Update track counter display
    function updateTrackCounter() {
        if (elements.trackNumber && elements.totalTracks) {
            elements.trackNumber.textContent = `Track ${String(state.currentTrackIndex + 1).padStart(2, '0')}`;
            elements.totalTracks.textContent = String(state.playlist.length).padStart(2, '0');
        }
    }

    // Start equalizer animation with smooth, realistic movement
    function startEqualizerAnimation() {
        if (!elements.equalizer) return;
        
        const bars = elements.equalizer.querySelectorAll('.eq-bar');
        const barData = Array.from(bars).map((bar, index) => ({
            element: bar,
            currentHeight: 20,
            targetHeight: 20,
            velocity: 0,
            baseFreq: 0.5 + index * 0.2, // Different base frequencies for each bar
            phase: Math.random() * Math.PI * 2
        }));
        
        let animationTime = 0;
        
        const animateEqualizer = () => {
            animationTime += 0.016; // Roughly 60fps
            
            barData.forEach((data, index) => {
                if (state.isPlaying) {
                    // Create more realistic audio-responsive animation
                    const audioResponse = Math.sin(animationTime * data.baseFreq + data.phase) * 0.5 + 0.5;
                    const randomVariation = Math.sin(animationTime * (2 + index * 0.3)) * 0.3 + 0.7;
                    const bassBoost = index < 2 ? 1.3 : 1.0; // Lower bars get more movement
                    
                    data.targetHeight = (audioResponse * randomVariation * bassBoost * 60) + 25;
                    
                    // Add some cross-bar influence for realism
                    if (index > 0) {
                        const prevInfluence = barData[index - 1].currentHeight * 0.1;
                        data.targetHeight += prevInfluence;
                    }
                    
                    data.targetHeight = Math.min(95, Math.max(15, data.targetHeight));
                } else {
                    // Gradually return to rest position
                    data.targetHeight = 18;
                }
                
                // Smooth interpolation with physics-like movement
                const diff = data.targetHeight - data.currentHeight;
                data.velocity += diff * 0.15; // Spring force
                data.velocity *= 0.85; // Damping
                data.currentHeight += data.velocity;
                
                // Apply the height with smooth transitions
                data.element.style.height = `${data.currentHeight}%`;
                data.element.style.transition = 'none'; // Remove CSS transition for smooth JS animation
            });
            
            requestAnimationFrame(animateEqualizer);
        };
        
        animateEqualizer();
    }

    // Setup event listeners
    function setupEventListeners() {
        // Playback controls
        elements.playPauseBtn.addEventListener('click', togglePlayPause);
        elements.previousBtn.addEventListener('click', () => {
            loadTrack((state.currentTrackIndex - 1 + state.playlist.length) % state.playlist.length);
        });
        elements.nextBtn.addEventListener('click', () => {
            loadTrack((state.currentTrackIndex + 1) % state.playlist.length);
        });

        // Volume control
        if (elements.volumeSlider) {
            elements.volumeSlider.addEventListener('input', (e) => {
                const volume = e.target.value / 100;
                state.volume = volume;
                state.audio.volume = volume;
                elements.volumeLevel.textContent = Math.round(volume * 100);
            });
        }

        // Playlist click handling
        elements.playlistEl.addEventListener('click', (e) => {
            const li = e.target.closest('.playlist-item');
            if (li && li.dataset.index) {
                const index = parseInt(li.dataset.index);
                loadTrack(index);
            }
        });

        // Audio element events
        state.audio.addEventListener('timeupdate', updateProgressBar);

        state.audio.addEventListener('loadedmetadata', () => {
            elements.durationEl.textContent = formatTime(state.audio.duration);
        });

        // Remove the old ended event listener since we have a new one above

        state.audio.addEventListener('play', () => {
            state.isPlaying = true;
            elements.playPauseBtn.innerHTML = '<i class="bi bi-pause-fill"></i><span class="btn-label">PAUSE</span>';
            startVinylAnimation();
            updatePlaylistUI();
        });

        state.audio.addEventListener('pause', () => {
            state.isPlaying = false;
            elements.playPauseBtn.innerHTML = '<i class="bi bi-play-fill"></i><span class="btn-label">PLAY</span>';
            stopVinylAnimation();
            updatePlaylistUI();
        });

        state.audio.addEventListener('ended', () => {
            stopVinylAnimation();
            // Auto-play next track
            setTimeout(() => {
                loadTrack((state.currentTrackIndex + 1) % state.playlist.length);
                if (state.isPlaying) {
                    state.audio.play();
                }
            }, 500);
        });

        // Progress bar interaction
        setupProgressBarInteraction();
    }

    // Setup progress bar interaction
    function setupProgressBarInteraction() {
        if (!elements.progressContainer) return;

        let isDragging = false;

        // Click to seek
        elements.progressContainer.addEventListener('click', (e) => {
            if (state.audio.duration && !isDragging) {
                const rect = elements.progressContainer.getBoundingClientRect();
                const percentage = (e.clientX - rect.left) / rect.width;
                state.audio.currentTime = percentage * state.audio.duration;
                updateProgressBar();
            }
        });

        // Thumb dragging
        if (elements.progressThumb) {
            elements.progressThumb.addEventListener('mousedown', (e) => {
                isDragging = true;
                elements.progressThumb.classList.add('dragging');
                e.preventDefault();
            });

            document.addEventListener('mousemove', (e) => {
                if (isDragging && state.audio.duration) {
                    const rect = elements.progressContainer.getBoundingClientRect();
                    const percentage = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    const newTime = percentage * state.audio.duration;
                    
                    elements.progressBar.style.width = `${percentage * 100}%`;
                    elements.progressThumb.style.left = `${percentage * 100}%`;
                    elements.currentTimeEl.textContent = formatTime(newTime);
                }
            });

            document.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    elements.progressThumb.classList.remove('dragging');
                    
                    if (state.audio.duration) {
                        const rect = elements.progressContainer.getBoundingClientRect();
                        const thumbPosition = parseFloat(elements.progressThumb.style.left) / 100;
                        state.audio.currentTime = thumbPosition * state.audio.duration;
                    }
                }
            });
        }
    }

    // Initialize the player when the page loads
    init();
})();