import { Logger } from '@nestjs/common';
// import webpush from 'web-push';
import * as webpush from 'web-push';
import type { DeliveryResult, PushMessage, PushProvider, WebPushSubscription } from './notification-provider.interface.js';

interface WebPushSendResult extends DeliveryResult {
  expiredEndpoints?: string[];
}

export class WebPushProvider implements PushProvider {
  readonly name = 'web-push';
  readonly isMock = false;
  private readonly logger = new Logger(WebPushProvider.name);

  constructor(
    subject: string,
    publicKey: string,
    privateKey: string,
  ) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
  }

  async send(message: PushMessage): Promise<WebPushSendResult> {
    const subscriptions = message.subscriptions ?? [];
    if (!subscriptions.length) {
      return { delivered: false, provider: this.name, error: 'No web push subscriptions registered', mocked: false };
    }

    const payload = JSON.stringify({
      title: message.title,
      body: message.body,
      data: message.data ?? {},
    });

    const expiredEndpoints: string[] = [];
    let deliveredCount = 0;
    let lastError: string | undefined;

    await Promise.all(subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(this.toWebPushSubscription(subscription), payload, {
          TTL: 60 * 60,
          urgency: 'normal',
        });
        deliveredCount += 1;
      } catch (err: any) {
        const statusCode = err?.statusCode ?? err?.status;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.push(subscription.endpoint);
          return;
        }
        lastError = err?.body || err?.message || 'Web push delivery failed';
        this.logger.warn(`Web push delivery failed (${statusCode ?? 'unknown'})`);
      }
    }));

    return {
      delivered: deliveredCount > 0,
      provider: this.name,
      error: deliveredCount === 0 ? lastError ?? 'Web push delivery failed' : undefined,
      mocked: false,
      expiredEndpoints,
    };
  }

  private toWebPushSubscription(subscription: WebPushSubscription): webpush.PushSubscription {
    return {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime ?? null,
      keys: {
        p256dh: subscription.p256dh,
        auth: subscription.auth,
      },
    };
  }
}
