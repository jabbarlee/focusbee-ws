# Google Cloud Pub/Sub Setup Guide

This guide will help you set up Google Cloud Pub/Sub integration with your FocusBee WebSocket server.

## Prerequisites

1. Google Cloud Platform account
2. Google Cloud project with Pub/Sub API enabled
3. Service account with appropriate permissions

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Note your Project ID (you'll need this for configuration)

## Step 2: Enable Pub/Sub API

1. In the Google Cloud Console, go to **APIs & Services** > **Library**
2. Search for "Cloud Pub/Sub API"
3. Click on it and press **Enable**

## Step 3: Create a Service Account

1. Go to **IAM & Admin** > **Service Accounts**
2. Click **Create Service Account**
3. Fill in the details:
   - **Name**: `focusbee-pubsub-service`
   - **Description**: `Service account for FocusBee Pub/Sub operations`
4. Click **Create and Continue**

## Step 4: Assign Roles

Assign the following roles to your service account:

- **Pub/Sub Publisher**: Allows publishing messages to topics
- **Pub/Sub Subscriber**: Allows creating and managing subscriptions
- **Pub/Sub Admin**: Allows creating and managing topics (optional, for development)

## Step 5: Generate Service Account Key

1. In the Service Accounts list, find your newly created service account
2. Click on it, then go to the **Keys** tab
3. Click **Add Key** > **Create new key**
4. Choose **JSON** format
5. Download the key file and save it securely

## Step 6: Local Development Setup

1. Create a `credentials` directory in your project root:

   ```bash
   mkdir credentials
   ```

2. Copy your service account key file to the credentials directory:

   ```bash
   cp /path/to/your/service-account-key.json ./credentials/
   ```

3. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

4. Update your `.env` file with your Google Cloud configuration:
   ```env
   GOOGLE_CLOUD_PROJECT_ID=your-actual-project-id
   GOOGLE_APPLICATION_CREDENTIALS=./credentials/service-account-key.json
   ```

## Step 7: Install Dependencies

```bash
npm install
```

## Step 8: Test the Setup

1. Start the server:

   ```bash
   npm start
   ```

2. Look for these log messages:
   - ✅ Google Cloud Pub/Sub service initialized successfully
   - 📝 Created topic: focusbee-session-events
   - 📝 Created subscription: session-analytics for topic: focusbee-session-events

## Step 9: Docker Deployment

1. Make sure your service account key is in the `credentials` directory
2. Update your `.env` file with production values
3. Build and run with Docker Compose:
   ```bash
   docker-compose up --build
   ```

## Topics and Subscriptions

The service automatically creates the following topics and subscriptions:

### Topics:

- `focusbee-session-events`: Session-related events (start, end, complete)
- `focusbee-user-events`: User-related events
- `focusbee-system-events`: System and server events

### Subscriptions:

- `session-analytics`: Processes session events for analytics
- `user-analytics`: Processes user events for analytics
- `system-monitoring`: Processes system events for monitoring

## Event Types

The server publishes events with the following structure:

```json
{
  "type": "focus-session-start",
  "sessionId": "session_123",
  "userId": "user_456",
  "duration": 1500000,
  "timestamp": 1697123456789,
  "publishedAt": "2023-10-12T10:30:56.789Z",
  "serverId": "focusbee-ws-docker",
  "metadata": {
    "socketId": "abc123",
    "userAgent": "Mozilla/5.0...",
    "ip": "192.168.1.100"
  }
}
```

### Supported Event Types:

- `focus-session-start`: When a focus session begins
- `focus-session-end`: When a focus session ends
- `ritual-complete`: When a ritual is completed

## Troubleshooting

### Common Issues:

1. **Authentication Error**:

   - Verify your service account key file path
   - Check that the service account has the correct roles

2. **Permission Denied**:

   - Ensure Pub/Sub API is enabled
   - Verify service account roles

3. **Project Not Found**:
   - Check your `GOOGLE_CLOUD_PROJECT_ID` in the `.env` file

### Debug Mode:

Set `NODE_ENV=development` to see more detailed logs.

## Security Best Practices

1. **Never commit service account keys** to version control
2. **Use IAM roles** with minimal required permissions
3. **Rotate service account keys** regularly
4. **Use Google Cloud's managed credentials** when running on GCP

## Production Deployment

For production on Google Cloud Platform:

1. **Use Workload Identity** or **default credentials** instead of service account keys
2. Set `USE_DEFAULT_CREDENTIALS=true` in your environment
3. Remove the `GOOGLE_APPLICATION_CREDENTIALS` variable

This eliminates the need for service account key files and improves security.
