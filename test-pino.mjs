import pino from 'pino';

const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

logger.info('Test info message');
logger.error('Test error message');
logger.warn('Test warn message');

console.log('Pino logging test complete');