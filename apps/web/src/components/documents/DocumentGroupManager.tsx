'use client';

import { useState, useEffect, useMemo } from 'react';
import { useCreateGroup, useUpdateGroup } from '@/lib/api/document-groups';
import { createGroupSchema, updateGroupSchema, CreateGroupDto, UpdateGroupDto } from '@/lib/api/document-groups';
import { DocumentGroup } from '@/lib/stores/documentGroupsStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import {
  Loader2,
  X,
  Folder,
  Briefcase,
  FileText,
  Heart,
  Star,
  Tag,
  Archive,
  Inbox,
} from 'lucide-react';

interface DocumentGroupManagerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  group?: DocumentGroup;
}

// Available icons for groups
const availableIcons = [
  { value: 'folder', label: 'Folder', icon: Folder },
  { value: 'briefcase', label: 'Business', icon: Briefcase },
  { value: 'fileText', label: 'Documents', icon: FileText },
  { value: 'heart', label: 'Favorites', icon: Heart },
  { value: 'star', label: 'Important', icon: Star },
  { value: 'tag', label: 'Tags', icon: Tag },
  { value: 'archive', label: 'Archive', icon: Archive },
  { value: 'inbox', label: 'Inbox', icon: Inbox },
];

// Default colors for groups
const defaultColors = [
  { value: '#3B82F6', label: 'Blue' },
  { value: '#10B981', label: 'Green' },
  { value: '#F59E0B', label: 'Amber' },
  { value: '#EF4444', label: 'Red' },
  { value: '#8B5CF6', label: 'Purple' },
  { value: '#EC4899', label: 'Pink' },
  { value: '#6B7280', label: 'Gray' },
  { value: '#059669', label: 'Emerald' },
];

export function DocumentGroupManager({
  isOpen,
  onClose,
  mode,
  group,
}: DocumentGroupManagerProps) {
  const createGroupMutation = useCreateGroup();
  const updateGroupMutation = useUpdateGroup();

  // Form state
  const [formData, setFormData] = useState<CreateGroupDto>({
    name: '',
    description: '',
    color: '#3B82F6',
    icon: 'folder',
  });

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Initialize form data when editing
  useEffect(() => {
    if (mode === 'edit' && group) {
      setFormData({
        name: group.name || '',
        description: group.description || '',
        color: group.color || '#3B82F6',
        icon: group.icon || 'folder',
      });
    } else {
      // Reset form for create mode
      setFormData({
        name: '',
        description: '',
        color: '#3B82F6',
        icon: 'folder',
      });
    }
    setErrors({});
  }, [mode, group, isOpen]);

  // Store initial values for change detection
  const initialGroup = useMemo(() => {
    if (mode === 'edit' && group) {
      return {
        name: group.name || '',
        description: group.description || '',
        color: group.color || '#3B82F6',
        icon: group.icon || 'folder',
      };
    }
    return null;
  }, [mode, group]);

  // Detect changes in form data
  const hasChanges = useMemo(() => {
    if (mode === 'create') {
      return formData.name.trim().length > 0 ||
             formData.description.trim().length > 0 ||
             formData.color !== '#3B82F6' ||
             formData.icon !== 'folder';
    }

    if (!initialGroup) return false;

    return (
      formData.name !== initialGroup.name ||
      formData.description !== initialGroup.description ||
      formData.color !== initialGroup.color ||
      formData.icon !== initialGroup.icon
    );
  }, [formData, initialGroup, mode]);

  const validateForm = (): boolean => {
    const schema = mode === 'create' ? createGroupSchema : updateGroupSchema;
    const result = schema.safeParse(formData);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        fieldErrors[issue.path[0] as string] = issue.message;
      });
      setErrors(fieldErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      if (mode === 'create') {
        await createGroupMutation.mutateAsync(formData);
        toast({
          title: 'Group created',
          description: `Group "${formData.name}" has been created successfully.`,
        });
      } else if (mode === 'edit' && group) {
        await updateGroupMutation.mutateAsync({
          groupId: group.id,
          data: formData as UpdateGroupDto,
        });
        toast({
          title: 'Grupo actualizado',
          description: `El grupo "${formData.name}" se ha actualizado correctamente.`,
        });
      }

      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'No se pudo guardar el grupo',
        variant: 'destructive',
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const isPending = createGroupMutation.isPending || updateGroupMutation.isPending;
  const title = mode === 'create' ? 'Crear Nuevo Grupo' : 'Editar Grupo';
  const submitButtonText = mode === 'create' ? 'Crear Grupo' : 'Guardar cambios';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Folder className="w-5 h-5" />
            {title}
          </DialogTitle>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
              onClick={onClose}
              aria-label="Close dialog"
            >
              
            </Button>
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4">
            {/* Name field */}
            <div className="grid gap-2">
              <Label htmlFor="name">Nombre *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Ingresa el nombre del grupo"
                maxLength={100}
                className={errors.name ? 'border-red-500' : ''}
                aria-required="true"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'name-error' : undefined}
              />
              {errors.name && (
                <p id="name-error" className="text-sm text-red-600" role="alert">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Description field */}
            <div className="grid gap-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Descripción opcional para este grupo"
                rows={3}
                maxLength={500}
              />
            </div>

            {/* Color picker */}
            <div className="grid gap-2">
              <Label htmlFor="color">Color</Label>
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded border border-gray-300"
                  style={{ backgroundColor: formData.color }}
                />
                <Input
                  id="color"
                  type="color"
                  value={formData.color}
                  onChange={(e) => handleInputChange('color', e.target.value)}
                  className="w-20 h-8"
                />
                <Input
                  value={formData.color}
                  onChange={(e) => handleInputChange('color', e.target.value)}
                  placeholder="#3B82F6"
                  pattern="^#[0-9A-Fa-f]{6}$"
                  className={`flex-1 ${errors.color ? 'border-red-500' : ''}`}
                  aria-invalid={!!errors.color}
                  aria-describedby={errors.color ? 'color-error' : undefined}
                />
              </div>
              {errors.color && (
                <p id="color-error" className="text-sm text-red-600" role="alert">
                  {errors.color}
                </p>
              )}
              <div className="flex gap-2 mt-2">
                {defaultColors.map((color) => (
                  <button
                    key={color.value}
                    type="button"
                    onClick={() => handleInputChange('color', color.value)}
                    className="w-6 h-6 rounded border border-gray-300 hover:scale-110 transition-transform"
                    style={{ backgroundColor: color.value }}
                    title={color.label}
                    aria-label={`Select ${color.label} color`}
                  />
                ))}
              </div>
            </div>

            {/* Icon selector */}
            <div className="grid gap-2">
              <Label htmlFor="icon">Ícono</Label>
              <Select
                value={formData.icon}
                onValueChange={(value) => handleInputChange('icon', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an icon" />
                </SelectTrigger>
                <SelectContent>
                  {availableIcons.map((icon) => (
                    <SelectItem key={icon.value} value={icon.value}>
                      <div className="flex items-center gap-2">
                        <icon.icon className="w-4 h-4" />
                        {icon.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isPending || !formData.name.trim() || (mode === 'edit' && !hasChanges)}
              aria-describedby={isPending ? 'submit-loading' : undefined}
            >
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {submitButtonText}
            </Button>
            {isPending && (
              <p id="submit-loading" className="sr-only">
                Saving group, please wait...
              </p>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}