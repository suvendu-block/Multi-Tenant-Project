import { queueService } from "../service/queue.service.js";
import { emailService } from "../service/email.service.js";

interface EmailJobData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

interface NotificationJobData {
  userId: string;
  organizationId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
}

async function initializeQueues() {
  await queueService.connect();

  const emailQueue = await queueService.createQueue({
    name: "email",
    concurrency: 5,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    },
  });

  const notificationQueue = await queueService.createQueue({
    name: "notifications",
    concurrency: 10,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: 200,
      removeOnFail: 100,
    },
  });

  await queueService.createWorker("email", async (job) => {
    const data = job.data as EmailJobData;
    const result = await emailService.sendEmail({
      to: data.to,
      subject: data.subject,
      html: data.html,
      ...(data.text !== undefined ? { text: data.text } : {}),
    });
    return { sent: result };
  }, 5);

  await queueService.createWorker("notifications", async (job) => {
    const data = job.data as NotificationJobData;
    console.log(`[Notification] Processing notification for user ${data.userId}: ${data.title}`);
    return { processed: true };
  }, 10);

  console.log("[Queue] Initialized email and notification queues");
}

export { initializeQueues, queueService };