import { Queue, Worker, Job } from "bullmq";
import IORedis from "ioredis";

interface QueueOptions {
  name: string;
  concurrency?: number;
  defaultJobOptions?: {
    attempts?: number;
    backoff?: { type: string; delay: number };
    removeOnComplete?: boolean | number;
    removeOnFail?: boolean | number;
  };
}

class QueueService {
  private queues: Map<string, Queue> = new Map();
  private workers: Map<string, Worker> = new Map();
  private connection: any = null;

  async connect() {
    this.connection = new (IORedis as any)({
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
      password: process.env.REDIS_PASSWORD || undefined,
      db: parseInt(process.env.REDIS_DB || "0", 10),
      maxRetriesPerRequest: null,
    });
  }

  async createQueue(options: QueueOptions): Promise<Queue> {
    if (!this.connection) await this.connect();
    
    const queue = new Queue(options.name, {
      connection: this.connection!,
      defaultJobOptions: options.defaultJobOptions || {
        attempts: 3,
        backoff: { type: "exponential", delay: 1000 },
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    });
    
    this.queues.set(options.name, queue);
    return queue;
  }

  async createWorker(queueName: string, processor: (job: Job) => Promise<any>, concurrency = 5) {
    if (!this.connection) await this.connect();
    
    const worker = new Worker(queueName, processor, {
      connection: this.connection!,
      concurrency,
    });
    
    worker.on("completed", (job) => {
      console.log(`[Queue:${queueName}] Job ${job.id} completed`);
    });
    
    worker.on("failed", (job, err) => {
      console.error(`[Queue:${queueName}] Job ${job?.id} failed:`, err.message);
    });
    
    this.workers.set(queueName, worker);
    return worker;
  }

  async addJob(queueName: string, data: any, options?: { delay?: number; priority?: number; attempts?: number }) {
    const queue = this.queues.get(queueName);
    if (!queue) throw new Error(`Queue ${queueName} not found`);
    
    return await queue.add(queueName, data, {
      ...(options?.delay !== undefined ? { delay: options.delay } : {}),
      ...(options?.priority !== undefined ? { priority: options.priority } : {}),
      ...(options?.attempts !== undefined ? { attempts: options.attempts } : {}),
    });
  }

  async getQueue(queueName: string): Promise<Queue | undefined> {
    return this.queues.get(queueName);
  }

  async getWorker(queueName: string): Promise<Worker | undefined> {
    return this.workers.get(queueName);
  }

  async closeAll() {
    for (const worker of this.workers.values()) {
      await worker.close();
    }
    for (const queue of this.queues.values()) {
      await queue.close();
    }
    if (this.connection) {
      await this.connection.quit();
    }
  }
}

export const queueService = new QueueService();