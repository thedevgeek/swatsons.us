// S3 Video Player implementation

const S3_BUCKET_NAME = 'swatsons.us';
const s3 = new AWS.S3();

async function initializeHostedVideos() {
    showLoading('hosted-videos');
    
    try {
        const videos = await getS3Videos();
        displayHostedVideos(videos);
    } catch (error) {
        showError('Error loading hosted videos: ' + error.message);
    }
}

async function getS3Videos() {
    const params = {
        Bucket: S3_BUCKET_NAME,
        Prefix: 'videos/' // Assuming videos are stored in a 'videos' folder
    };

    try {
        const data = await s3.listObjectsV2(params).promise();
        return data.Contents.filter(object => 
            object.Key.match(/\.(mp4|webm|ogg)$/i)
        );
    } catch (error) {
        throw new Error('Failed to fetch videos from S3: ' + error.message);
    }
}

async function getVideoUrl(key) {
    const params = {
        Bucket: S3_BUCKET_NAME,
        Key: key,
        Expires: 3600 // URL expires in 1 hour
    };

    try {
        return await s3.getSignedUrlPromise('getObject', params);
    } catch (error) {
        throw new Error('Failed to generate video URL: ' + error.message);
    }
}

function displayHostedVideos(videos) {
    const container = document.getElementById('hosted-videos');
    container.innerHTML = '';

    videos.forEach(async (video) => {
        try {
            const videoUrl = await getVideoUrl(video.Key);
            const videoName = video.Key.split('/').pop().replace(/\.[^/.]+$/, '');
            
            const videoElement = document.createElement('div');
            videoElement.className = 'col-md-6 mb-4';
            videoElement.innerHTML = `
                <div class="card h-100">
                    <div class="video-container">
                        <video controls>
                            <source src="${videoUrl}" type="video/${video.Key.split('.').pop()}">
                            Your browser does not support the video tag.
                        </video>
                    </div>
                    <div class="card-body">
                        <h5 class="video-title">${videoName}</h5>
                        <p class="card-text">
                            <small class="text-muted">Last modified: ${formatDate(video.LastModified)}</small>
                        </p>
                    </div>
                </div>
            `;
            
            container.appendChild(videoElement);
        } catch (error) {
            console.error(`Error loading video ${video.Key}:`, error);
        }
    });
}