import amqp from "amqplib";
import type { Channel, Connection } from "amqplib";

interface MessageHandler {
  (message: any): Promise<void>;
}

class MessagingService {
  private connection: any = null;
  private channel: any = null;
  private connected = false;

  async connect() {
    if (this.connected) return;

    try {
      const url = process.env.RABBITMQ_URL || "amqp://localhost:5672";
      this.connection = await amqp.connect(url);
      this.channel = await this.connection.createChannel();
      
    this.connection.on("error", (err: any) => {
      console.error("[RabbitMQ] Connection error:", err.message);
    });

    this.connection.on("close", () => {
      console.log("[RabbitMQ] Connection closed");
      this.connected = false;
    });

      console.log("[RabbitMQ] Connected successfully");
      this.connected = true;
    } catch (error) {
      console.error("[RabbitMQ] Failed to connect:", error);
      this.connected = false;
    }
  }

  async disconnect() {
    if (this.channel) await this.channel.close();
    if (this.connection) await this.connection.close();
    this.channel = null;
    this.connection = null;
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async publish(exchange: string, routingKey: string, message: any) {
    if (!this.channel) await this.connect();
    if (!this.channel) throw new Error("RabbitMQ channel not available");

    await this.channel.assertExchange(exchange, "topic", { durable: true });
    const buffer = Buffer.from(JSON.stringify(message));
    this.channel.publish(exchange, routingKey, buffer, { persistent: true });
    console.log(`[RabbitMQ] Published to ${exchange}/${routingKey}`);
  }

  async subscribe(exchange: string, routingKey: string, queueName: string, handler: MessageHandler) {
    if (!this.channel) await this.connect();
    if (!this.channel) throw new Error("RabbitMQ channel not available");

    await this.channel.assertExchange(exchange, "topic", { durable: true });
    const q = await this.channel.assertQueue(queueName, { durable: true });
    await this.channel.bindQueue(q.queue, exchange, routingKey);

    await this.channel.consume(q.queue, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          await handler(content);
          this.channel!.ack(msg);
        } catch (error) {
          console.error("[RabbitMQ] Message handler error:", error);
          this.channel!.nack(msg, false, false);
        }
      }
    });

    console.log(`[RabbitMQ] Subscribed to ${exchange}/${routingKey} on queue ${queueName}`);
  }

  async sendToQueue(queueName: string, message: any) {
    if (!this.channel) await this.connect();
    if (!this.channel) throw new Error("RabbitMQ channel not available");

    await this.channel.assertQueue(queueName, { durable: true });
    const buffer = Buffer.from(JSON.stringify(message));
    this.channel.sendToQueue(queueName, buffer, { persistent: true });
    console.log(`[RabbitMQ] Sent to queue ${queueName}`);
  }

  async consumeFromQueue(queueName: string, handler: MessageHandler) {
    if (!this.channel) await this.connect();
    if (!this.channel) throw new Error("RabbitMQ channel not available");

    await this.channel.assertQueue(queueName, { durable: true });
    await this.channel.consume(queueName, async (msg: any) => {
      if (msg) {
        try {
          const content = JSON.parse(msg.content.toString());
          await handler(content);
          this.channel!.ack(msg);
        } catch (error) {
          console.error("[RabbitMQ] Message handler error:", error);
          this.channel!.nack(msg, false, false);
        }
      }
    });

    console.log(`[RabbitMQ] Consuming from queue ${queueName}`);
  }
}

export const messagingService = new MessagingService();