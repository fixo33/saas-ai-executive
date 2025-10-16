import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ContactService } from './contact.service';
import { ContactDto } from './dto/contact.dto';

@Controller('contact')
export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  @Post()
  @Throttle({ default: { limit: 3, ttl: 3600000 } }) // 3 submissions per hour
  @HttpCode(HttpStatus.OK)
  async submitContactForm(
    @Body() contactDto: ContactDto,
  ): Promise<{ success: boolean; message: string }> {
    return this.contactService.sendContactEmail(contactDto);
  }
}
