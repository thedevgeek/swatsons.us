// YouTube API integration

const CHANNEL_USERNAME = '@SteveTheDevGeek';
let API_KEY = 'AIzaSyCyZMaDdvRWZ9JcHbaz28t_UQZHnRsfEEs';

async function initializeYouTubeVideos() {
    showLoading('youtube-videos');
    
    try {
        // First, get the channel ID from the username
        const channelId = await getChannelId();
        // Then get the videos for that channel
        const videos = await getChannelVideos(channelId);
        displayYouTubeVideos(videos);
    } catch (error) {
        showError('Error loading YouTube videos: ' + error.message);
    }
}

async function getChannelId() {
    // Accept a few formats for CHANNEL_USERNAME:
    // - channel ID (starts with "UC...") -> return as-is
    // - handle (starts with "@handle") -> strip @ and try lookups
    // - legacy username -> try channels?forUsername=...
    let name = CHANNEL_USERNAME.trim();

    if (!name) {
        throw new Error('Channel identifier is empty');
    }

    // If the value looks like a channel ID already, return it
    if (name.startsWith('UC')) {
        return name;
    }

    // Strip leading @ from handles
    if (name.startsWith('@')) {
        name = name.substring(1);
    }

    // First try the legacy username lookup
    let response = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=id&forUsername=${encodeURIComponent(name)}&key=${API_KEY}`);
    let data = await response.json();

    if (data && data.items && data.items.length > 0) {
        return data.items[0].id;
    }

    // Fallback: search for a channel matching the name/handle
    response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=id&type=channel&q=${encodeURIComponent(name)}&key=${API_KEY}`);
    data = await response.json();

    if (data && data.items && data.items.length > 0) {
        // search results put the channel id under id.channelId
        const first = data.items[0];
        if (first.id && first.id.channelId) {
            return first.id.channelId;
        }
    }

    throw new Error('Channel not found');
}

async function getChannelVideos(channelId) {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${channelId}&maxResults=12&order=date&type=video&key=${API_KEY}`);
    const data = await response.json();
    
    if (!data.items) {
        throw new Error('No videos found');
    }
    
    return data.items;
}

function displayYouTubeVideos(videos) {
    const container = document.getElementById('youtube-videos');
    container.innerHTML = '';

    videos.forEach(video => {
        const videoId = video.id.videoId;
        const snippet = video.snippet;
        
        const videoElement = document.createElement('div');
        videoElement.className = 'col-md-4 mb-4';
        videoElement.innerHTML = `
            <div class="card h-100">
                <div class="video-container">
                    <iframe 
                        src="https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1" 
                        frameborder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
                        allowfullscreen
                        loading="lazy"
                        title="${snippet.title}">
                    </iframe>
                </div>
                <div class="card-body">
                    <h5 class="video-title">${snippet.title}</h5>
                    <p class="card-text">${snippet.description.substring(0, 100)}...</p>
                    <p class="card-text"><small class="text-muted">Published on ${formatDate(snippet.publishedAt)}</small></p>
                </div>
            </div>
        `;
        
        container.appendChild(videoElement);
    });
}