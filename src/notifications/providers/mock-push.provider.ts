import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { DeliveryResult, PushMessage, PushProvider } from './notification-provider.interface.js';

/** Development push adapter. In-app notifications remain fully functional. */
export class MockPushProvider implements PushProvider {
  readonly name = 'mock';
  readonly isMock = true;
  private readonly logger = new Logger('MockPush');

  async send(message: PushMessage): Promise<DeliveryResult> {
    const tokenCount = message.tokens?.length ?? 0;
    const subscriptionCount = message.subscriptions?.length ?? 0;
    if (!tokenCount && !subscriptionCount) {
      return { delivered: false, provider: this.name, error: 'No push targets registered', mocked: true };
    }
    this.logger.log(`[MOCK PUSH] tokens=${tokenCount} subscriptions=${subscriptionCount} title="${message.title}"`);
    return {
      delivered: true,
      provider: this.name,
      providerMessageId: `mock-${randomUUID()}`,
      mocked: true,
    };
  }
}
