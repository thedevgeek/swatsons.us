# Swatsons.us Video Portal

This is a modern web application that serves as a video portal for swatsons.us, featuring both YouTube content from @stevethedevgeek and privately hosted videos from AWS S3.

## Project Structure

```
src/
├── assets/            # Static assets
├── css/
│   └── styles.css    # Custom styles
├── js/
│   ├── main.js           # Main JavaScript file
│   ├── youtube-api.js    # YouTube API integration
│   ├── aws-config.js     # AWS configuration
│   └── s3-video-player.js# S3 video player implementation
├── index.html        # Home page
├── youtube.html      # YouTube videos page
└── hosted-videos.html# AWS S3 hosted videos page
```

## Setup Instructions

1. Configure YouTube API:
   - Get a YouTube Data API key from Google Cloud Console
   - Replace `API_KEY` in `js/youtube-api.js`

2. Configure AWS S3:
   - Create an AWS S3 bucket for video hosting
   - Update AWS configuration in `js/aws-config.js`:
     - Region
     - Access Key ID
     - Secret Access Key
     - Bucket name

3. Upload videos to S3:
   - Create a 'videos' folder in your S3 bucket
   - Upload your video files
   - Ensure proper CORS configuration

## Features

- Responsive design using Bootstrap 5
- YouTube channel integration
- AWS S3 video hosting
- Dynamic video loading
- Secure signed URLs for S3 content
- Thumbnail generation
- Error handling
- Loading states

## Security Notes

- Never commit AWS credentials to version control
- Use environment variables for sensitive data
- Implement proper CORS policies
- Set appropriate S3 bucket permissions
- Use signed URLs with expiration for S3 content

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Development

To run the project locally:
1. Clone the repository
2. Configure API keys and AWS credentials
3. Serve the files using a local web server
4. Access the site through localhost