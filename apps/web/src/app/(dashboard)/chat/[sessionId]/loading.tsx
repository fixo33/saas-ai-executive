import { Skeleton } from '@/components/ui/skeleton';

export default function ChatLoading() {
  return (
    <div className="container mx-auto h-[calc(100vh-8rem)] p-4">
      <div className="h-full flex flex-col space-y-4">
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="flex-1 space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-20 flex-1 rounded-lg" />
            </div>
          ))}
        </div>
        <Skeleton className="h-16 w-full rounded-lg" />
      </div>
    </div>
  );
}