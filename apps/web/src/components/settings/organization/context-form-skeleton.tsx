'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function ContextFormSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96" />
      </div>

      {/* Main Form Card */}
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32 mb-2" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent>
          <div className="space-y-8">
            {/* Company Overview Section */}
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />

              {/* Description Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-96" />
                <Skeleton className="h-24 w-full rounded-md" />
                <Skeleton className="h-3 w-20" />
              </div>

              {/* Industry Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>

              {/* Company Size Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>

            {/* Business Section */}
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />

              {/* Main Products Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-64" />
                <div className="flex gap-2">
                  <Skeleton className="flex-1 h-10 rounded-md" />
                  <Skeleton className="h-10 w-20 rounded-md" />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Skeleton className="h-6 w-24 rounded-full" />
                  <Skeleton className="h-6 w-32 rounded-full" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                </div>
              </div>

              {/* Target Customers Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-3 w-20" />
              </div>

              {/* Business Model Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>

            {/* Strategy Section */}
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />

              {/* Strategic Goals Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <div className="flex gap-2">
                  <Skeleton className="flex-1 h-10 rounded-md" />
                  <Skeleton className="h-10 w-20 rounded-md" />
                </div>
                <div className="flex gap-2 flex-wrap">
                  <Skeleton className="h-6 w-28 rounded-full" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
              </div>

              {/* Cultural Values Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <div className="flex gap-2">
                  <Skeleton className="flex-1 h-10 rounded-md" />
                  <Skeleton className="h-10 w-20 rounded-md" />
                </div>
              </div>
            </div>

            {/* Technical Section */}
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />

              {/* Technical Constraints Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-20 w-full rounded-md" />
                <Skeleton className="h-3 w-20" />
              </div>

              {/* Preferred Tone Field */}
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>

            {/* Confidentiality Section */}
            <div className="space-y-4">
              <Skeleton className="h-5 w-40" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            </div>

            {/* Last Saved */}
            <Skeleton className="h-3 w-48" />
          </div>
        </CardContent>
      </Card>

      {/* Actions Skeleton */}
      <div className="flex gap-3 justify-end">
        <Skeleton className="h-10 w-24 rounded-md" />
        <Skeleton className="h-10 w-20 rounded-md" />
      </div>
    </div>
  );
}
