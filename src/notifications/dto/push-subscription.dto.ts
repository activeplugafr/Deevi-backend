import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsObject, IsOptional, IsString, IsUrl, MaxLength, Min, ValidateNested } from 'class-validator';

export class PushSubscriptionKeysDto {
  @ApiProperty({ description: 'Browser Push subscription p256dh key' })
  @IsString()
  @MaxLength(512)
  p256dh: string;

  @ApiProperty({ description: 'Browser Push subscription auth secret' })
  @IsString()
  @MaxLength(512)
  auth: string;
}

export class RegisterPushSubscriptionDto {
  @ApiProperty({ description: 'Push service endpoint URL' })
  @IsString()
  @IsUrl({ require_tld: true, require_protocol: true, protocols: ['https'] })
  @MaxLength(2048)
  endpoint: string;

  @ApiPropertyOptional({ description: 'Subscription expiration time, milliseconds since epoch, or null' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expirationTime?: number | null;

  @ApiProperty({ type: PushSubscriptionKeysDto })
  @IsObject()
  @ValidateNested()
  @Type(() => PushSubscriptionKeysDto)
  keys: PushSubscriptionKeysDto;

  @ApiPropertyOptional({ description: 'Optional device label supplied by the client' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  deviceLabel?: string;
}

export class UnregisterPushSubscriptionDto {
  @ApiProperty({ description: 'Push service endpoint URL to remove' })
  @IsString()
  @IsUrl({ require_tld: true, require_protocol: true, protocols: ['https'] })
  @MaxLength(2048)
  endpoint: string;
}

export class PushPublicKeyDto {
  @ApiProperty({ description: 'VAPID public key for Web Push subscriptions' })
  publicKey: string;
}
