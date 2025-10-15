"use client";

import { useState } from "react";
import { Button } from "./button";
import { useToast } from "@/lib/hooks/use-toast";
import { Toast, ToastProvider } from "./toast";

export function ToastTest() {
  const { toast } = useToast();

  return (
    <ToastProvider>
      <div className="p-6 space-y-4">
        <h3 className="text-lg font-semibold">Toast Test</h3>
        <p className="text-sm text-gray-600">
          Test toast functionality for error handling
        </p>
        <div className="flex flex-wrap gap-2">
          {/* TODO: Update toast API for new version */}
          {/* <Button
            onClick={() =>
              toast({
                title: "Success Toast",
                description: "This is a success message",
                variant: "default",
              })
            }
          >
            Show Success
          </Button>
          <Button
            onClick={() =>
              toast({
                title: "Error Toast",
                description: "AI service temporarily unavailable. Please try again in a moment.",
                variant: "destructive",
              })
            }
          >
            Show Error
          </Button>
          <Button
            onClick={() =>
              toast({
                description: "Connection lost. Please refresh and try again.",
                variant: "destructive",
              })
            }
          >
            Show Warning
          </Button> */}
        </div>
      </div>
    </ToastProvider>
  );
}