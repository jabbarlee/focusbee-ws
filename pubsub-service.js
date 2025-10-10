/**
 * Google Cloud Pub/Sub Configuration and Service
 * Handles publishing events to Google Cloud Pub/Sub topics
 */

const { PubSub } = require("@google-cloud/pubsub");

class PubSubService {
  constructor() {
    this.pubsub = null;
    this.isInitialized = false;
    this.initialize();
  }

  /**
   * Initialize the Pub/Sub client
   */
  initialize() {
    try {
      // Initialize Pub/Sub client
      // Authentication can be done via:
      // 1. GOOGLE_APPLICATION_CREDENTIALS environment variable pointing to service account key
      // 2. Default credentials when running on Google Cloud
      // 3. Explicit credentials passed in options
      const options = {};

      if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        console.log(
          "Using service account credentials from:",
          process.env.GOOGLE_APPLICATION_CREDENTIALS
        );
      } else if (process.env.GOOGLE_CLOUD_PROJECT_ID) {
        options.projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
        console.log("Using project ID:", process.env.GOOGLE_CLOUD_PROJECT_ID);
      }

      this.pubsub = new PubSub(options);
      this.isInitialized = true;
      console.log("✅ Google Cloud Pub/Sub service initialized successfully");
    } catch (error) {
      console.error(
        "❌ Failed to initialize Google Cloud Pub/Sub:",
        error.message
      );
      this.isInitialized = false;
    }
  }

  /**
   * Check if the service is ready to publish messages
   */
  isReady() {
    return this.isInitialized && this.pubsub !== null;
  }

  /**
   * Publish an event to a specific topic
   * @param {string} topicName - The name of the topic
   * @param {Object} eventData - The event data to publish
   * @param {Object} attributes - Optional message attributes
   */
  async publishEvent(topicName, eventData, attributes = {}) {
    if (!this.isReady()) {
      console.warn("Pub/Sub service not ready, skipping event publication");
      return null;
    }

    try {
      const topic = this.pubsub.topic(topicName);

      // Prepare the message
      const messageData = {
        ...eventData,
        publishedAt: new Date().toISOString(),
        serverId: process.env.SERVER_ID || "unknown",
      };

      // Convert to Buffer
      const dataBuffer = Buffer.from(JSON.stringify(messageData));

      // Add default attributes
      const messageAttributes = {
        source: "focusbee-ws",
        environment: process.env.NODE_ENV || "development",
        ...attributes,
      };

      // Publish the message
      const messageId = await topic.publishMessage({
        data: dataBuffer,
        attributes: messageAttributes,
      });

      console.log(
        `📤 Event published to topic '${topicName}' with ID: ${messageId}`
      );
      return messageId;
    } catch (error) {
      console.error(
        `❌ Failed to publish event to topic '${topicName}':`,
        error.message
      );
      throw error;
    }
  }

  /**
   * Ensure a topic exists, create it if it doesn't
   * @param {string} topicName - The name of the topic
   */
  async ensureTopicExists(topicName) {
    if (!this.isReady()) {
      console.warn("Pub/Sub service not ready, cannot ensure topic exists");
      return false;
    }

    try {
      const topic = this.pubsub.topic(topicName);
      const [exists] = await topic.exists();

      if (!exists) {
        await topic.create();
        console.log(`📝 Created topic: ${topicName}`);
      } else {
        console.log(`✅ Topic exists: ${topicName}`);
      }

      return true;
    } catch (error) {
      console.error(
        `❌ Failed to ensure topic '${topicName}' exists:`,
        error.message
      );
      return false;
    }
  }

  /**
   * Create a subscription for a topic
   * @param {string} topicName - The name of the topic
   * @param {string} subscriptionName - The name of the subscription
   * @param {Object} options - Subscription options
   */
  async createSubscription(topicName, subscriptionName, options = {}) {
    if (!this.isReady()) {
      console.warn("Pub/Sub service not ready, cannot create subscription");
      return false;
    }

    try {
      const topic = this.pubsub.topic(topicName);
      const subscription = topic.subscription(subscriptionName);
      const [exists] = await subscription.exists();

      if (!exists) {
        const defaultOptions = {
          ackDeadlineSeconds: 60,
          messageRetentionDuration: 7 * 24 * 60 * 60, // 7 days in seconds
          ...options,
        };

        await subscription.create(defaultOptions);
        console.log(
          `📝 Created subscription: ${subscriptionName} for topic: ${topicName}`
        );
      } else {
        console.log(`✅ Subscription exists: ${subscriptionName}`);
      }

      return true;
    } catch (error) {
      console.error(
        `❌ Failed to create subscription '${subscriptionName}':`,
        error.message
      );
      return false;
    }
  }

  /**
   * Initialize common topics and subscriptions for FocusBee
   */
  async initializeFocusBeeTopics() {
    const topics = [
      "focusbee-session-events",
      "focusbee-user-events",
      "focusbee-system-events",
    ];

    const subscriptions = [
      { topic: "focusbee-session-events", subscription: "session-analytics" },
      { topic: "focusbee-user-events", subscription: "user-analytics" },
      { topic: "focusbee-system-events", subscription: "system-monitoring" },
    ];

    // Ensure topics exist
    for (const topicName of topics) {
      await this.ensureTopicExists(topicName);
    }

    // Create subscriptions
    for (const { topic, subscription } of subscriptions) {
      await this.createSubscription(topic, subscription);
    }
  }
}

// Create and export a singleton instance
const pubSubService = new PubSubService();

// Helper function for easy event publishing
const publishEvent = async (topicName, eventData, attributes = {}) => {
  return await pubSubService.publishEvent(topicName, eventData, attributes);
};

module.exports = {
  PubSubService,
  pubSubService,
  publishEvent,
};
