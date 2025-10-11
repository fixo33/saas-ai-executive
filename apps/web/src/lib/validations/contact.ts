import { z } from 'zod';

export const contactFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name must be less than 100 characters'),
  email: z.string().email('Invalid email address'),
  subject: z.enum([
    'Upgrade to Premium',
    'Technical Support',
    'General Inquiry',
    'Trial Extension Request',
  ], {
    errorMap: () => ({ message: 'Please select a valid subject' }),
  }),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000, 'Message must be less than 2000 characters'),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;