import { Body, Controller, Delete, Get, Headers, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationsReadService } from './notifications.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { ApiPaginatedResponse } from '../common/decorators/api-paginated.decorator.js';
import { MessageResponseDto } from '../common/dto/api-error.dto.js';
import { loadConfiguration } from '../config/configuration.js';
import {
  ListNotificationsQueryDto, NotificationDto, NotificationPreferencesDto,
  PushPublicKeyDto, PushTokenDto, RegisterPushSubscriptionDto, UnregisterPushSubscriptionDto,
  UnreadCountDto, UpdateNotificationPreferencesDto,
} from './dto/notification.dto.js';
import type { AuthUser } from '../common/types/auth-user.js';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsReadService) {}

  @Get()
  @ApiOperation({ summary: 'List my notifications', description: 'Newest first, paginated.' })
  @ApiPaginatedResponse(NotificationDto)
  list(@CurrentUser() user: AuthUser, @Query() query: ListNotificationsQueryDto) {
    return this.notifications.list(user.id, {
      page: query.page,
      limit: query.limit,
      unreadOnly: query.unreadOnly,
      type: query.type,
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Count my unread notifications' })
  @ApiOkResponse({ type: UnreadCountDto })
  async unreadCount(@CurrentUser() user: AuthUser): Promise<UnreadCountDto> {
    return { unread: await this.notifications.unreadCount(user.id) };
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark every notification as read' })
  @ApiOkResponse({ type: MessageResponseDto })
  async markAllRead(@CurrentUser() user: AuthUser): Promise<MessageResponseDto> {
    const count = await this.notifications.markAllRead(user.id);
    return { message: `${count} notification(s) marked as read` };
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark one notification as read' })
  @ApiOkResponse({ type: MessageResponseDto })
  async markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MessageResponseDto> {
    await this.notifications.markRead(user.id, id);
    return { message: 'Notification marked as read' };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Archive a notification' })
  @ApiOkResponse({ type: MessageResponseDto })
  async archive(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MessageResponseDto> {
    await this.notifications.archive(user.id, id);
    return { message: 'Notification archived' };
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Get my notification preferences' })
  @ApiOkResponse({ type: NotificationPreferencesDto })
  getPreferences(@CurrentUser() user: AuthUser) {
    return this.notifications.getPreferences(user.id);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Update my notification preferences' })
  @ApiOkResponse({ type: NotificationPreferencesDto })
  updatePreferences(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateNotificationPreferencesDto,
  ) {
    const values: Record<string, unknown> = {};
    if (dto.inAppEnabled !== undefined) values.in_app_enabled = dto.inAppEnabled;
    if (dto.emailEnabled !== undefined) values.email_enabled = dto.emailEnabled;
    if (dto.pushEnabled !== undefined) values.push_enabled = dto.pushEnabled;
    if (dto.smsEnabled !== undefined) values.sms_enabled = dto.smsEnabled;
    if (dto.mutedTypes !== undefined) values.muted_types = dto.mutedTypes;
    return this.notifications.updatePreferences(user.id, values);
  }

  @Get('push/public-key')
  @Public()
  @ApiOperation({ summary: 'Get the VAPID public key for Web Push subscriptions' })
  @ApiOkResponse({ type: PushPublicKeyDto })
  getPushPublicKey(): PushPublicKeyDto {
    const config = loadConfiguration();
    return { publicKey: config.push.vapidPublicKey };
  }

  @Post('push-subscriptions')
  @ApiOperation({ summary: 'Register a browser push subscription for the current user' })
  @ApiOkResponse({ type: MessageResponseDto })
  async registerPushSubscription(
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterPushSubscriptionDto,
    @Headers('user-agent') userAgent?: string,
  ): Promise<MessageResponseDto> {
    await this.notifications.registerPushSubscription(user.id, {
      endpoint: dto.endpoint,
      keys: dto.keys,
      expirationTime: dto.expirationTime,
      deviceLabel: dto.deviceLabel,
      userAgent,
    });
    return { message: 'Push subscription registered' };
  }

  @Delete('push-subscriptions')
  @ApiOperation({ summary: 'Remove a browser push subscription for the current user' })
  @ApiOkResponse({ type: MessageResponseDto })
  async removePushSubscription(
    @CurrentUser() user: AuthUser,
    @Body() body?: { endpoint?: string },
    @Query('endpoint') endpoint?: string,
  ): Promise<MessageResponseDto> {
    const target = (typeof body?.endpoint === 'string' && body.endpoint) ? body.endpoint : endpoint;
    if (target) await this.notifications.removePushSubscription(user.id, target);
    return { message: 'Push subscription removed' };
  }

  @Post('push-tokens')
  @ApiOperation({ summary: 'Register a device push token' })
  @ApiOkResponse({ type: MessageResponseDto })
  async registerToken(
    @CurrentUser() user: AuthUser,
    @Body() dto: PushTokenDto,
  ): Promise<MessageResponseDto> {
    await this.notifications.registerPushToken(user.id, dto.token);
    return { message: 'Push token registered' };
  }

  @Delete('push-tokens/:token')
  @ApiOperation({ summary: 'Remove a device push token' })
  @ApiOkResponse({ type: MessageResponseDto })
  async removeToken(
    @CurrentUser() user: AuthUser,
    @Param('token') token: string,
  ): Promise<MessageResponseDto> {
    await this.notifications.removePushToken(user.id, token);
    return { message: 'Push token removed' };
  }
}
