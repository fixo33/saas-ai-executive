import { SetMetadata } from '@nestjs/common';

export const ADMIN_KEY = 'isAdmin';
export const AdminKey = () => SetMetadata(ADMIN_KEY, true);
