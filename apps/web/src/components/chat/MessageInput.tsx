'use client';

import { useState, KeyboardEvent, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Send, Mic, Paperclip, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentGroups } from '@/lib/api/document-groups';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Folder } from 'lucide-react';
import AudioRecorder from './audio-recorder';
import InlineAudioRecorder from './InlineAudioRecorder';

interface MessageInputProps {
  value?: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  onAudioMessage?: (audioBlob: Blob) => void;
  useInlineRecorder?: boolean; // Toggle between inline and modal recorder
}

export function MessageInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  className,
  onAudioMessage,
  useInlineRecorder = true // Default to inline recorder
}: MessageInputProps) {
  const [isComposing, setIsComposing] = useState(false);
  const { data: groupsData } = useDocumentGroups();

  // @mentions state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{id: string, name: string, mention: string, description?: string}>>([]);
  const [cursorPosition, setCursorPosition] = useState(0);
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);

  // Audio recorder state
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [isInlineRecording, setIsInlineRecording] = useState(false);

  const groups = groupsData?.groups || [];

  const handleKeyDown = (e: KeyboardEvent) => {
    // Submit on Enter (but not when composing with IME)
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      if (value?.trim() && !disabled) {
        onSubmit(e as unknown as React.FormEvent);
      }
    }
  };

  // Handle @mentions detection and suggestions
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const newCursorPosition = e.target.selectionStart || 0;

    onChange(newValue);
    setCursorPosition(newCursorPosition);

    // Find @ symbol before cursor
    const atPosition = -1;
    for (let i = newCursorPosition - 1; i >= 0; i--) {
      // if (newValue[i] === '@') {
      //   atPosition = i;
      //   break;
      // }
      if (newValue[i] === ' ' || newValue[i] === '\n') {
        break;
      }
    }

    if (atPosition !== -1) {
      const searchText = newValue.substring(atPosition + 1, newCursorPosition).toLowerCase();

      if (searchText.length >= 1) {
        const filteredGroups = groups.filter(group =>
          group.name.toLowerCase().includes(searchText) &&
          (group.description?.toLowerCase().includes(searchText) || false)
        );

        const newSuggestions = filteredGroups.map(group => ({
          id: group.id,
          name: group.name,
          mention: `@${group.name}`,
          description: group.description
        }));

        setSuggestions(newSuggestions);
        setShowSuggestions(true);
        setMentionStartIndex(atPosition);
      } else {
        // Show all groups when just @ is typed
        const allSuggestions = groups.map(group => ({
          id: group.id,
          name: group.name,
          mention: `@${group.name}`,
          description: group.description
        }));
        setSuggestions(allSuggestions);
        setShowSuggestions(true);
        setMentionStartIndex(atPosition);
      }
    } else {
      setShowSuggestions(false);
      setMentionStartIndex(-1);
    }
  };

  // Handle suggestion selection - solo inserta mención, no maneja estado global
  const selectSuggestion = (suggestion: {id: string, name: string, mention: string}) => {
    if (mentionStartIndex === -1) return;

    const beforeMention = value?.substring(0, mentionStartIndex) || '';
    const afterMention = value?.substring(cursorPosition) || '';

    // Replace the @mention with the complete mention and add a space
    const newValue = `${beforeMention}${suggestion.mention} ${afterMention}`.replace(/\s+/g, ' ').trim();

    onChange(newValue);
    setShowSuggestions(false);
    setMentionStartIndex(-1);

    // Focus back to textarea after selection
    setTimeout(() => {
      const textarea = document.querySelector('textarea');
      if (textarea) {
        textarea.focus();
        // Set cursor to end of the mention
        const newCursorPosition = beforeMention.length + suggestion.mention.length + 1;
        textarea.setSelectionRange(newCursorPosition, newCursorPosition);
      }
    }, 0);
  };

  // Handle keyboard navigation for suggestions
  const handleKeyDownWithSuggestions = (e: KeyboardEvent) => {
    if (showSuggestions) {
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        setMentionStartIndex(-1);
        return;
      }
    }

    handleKeyDown(e);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value?.trim() && !disabled) {
      onSubmit(e);
    }
  };

  // Audio recorder handlers - Memoized to prevent InlineAudioRecorder re-renders
  const handleAudioRecorded = useCallback((audioBlob: Blob) => {
    setShowAudioRecorder(false);
    setIsInlineRecording(false);
    if (onAudioMessage) {
      onAudioMessage(audioBlob);
    }
  }, [onAudioMessage]);

  const handleAudioError = useCallback((error: string) => {
    console.error('Audio recording error:', error);
    setShowAudioRecorder(false);
    setIsInlineRecording(false);
    // You could show a toast notification here
  }, []);

  const handleAudioCancel = useCallback(() => {
    setShowAudioRecorder(false);
    setIsInlineRecording(false);
  }, []);

  const handleMicrophoneClick = () => {
    if (useInlineRecorder) {
      setIsInlineRecording(true);
    } else {
      setShowAudioRecorder(true);
    }
  };

  const isSendDisabled = disabled || !value?.trim() || value.trim().length === 0;

  // 🔍 DEBUG: Log MessageInput renders
  useEffect(() => {
    console.log('🔵 MessageInput RENDER', {
      isInlineRecording,
      showAudioRecorder,
      disabled,
      valueLength: value?.length,
      isSendDisabled
    });
  });

  // 🔍 DEBUG: Log when isInlineRecording changes
  useEffect(() => {
    console.log('🎙️ isInlineRecording changed:', isInlineRecording);
  }, [isInlineRecording]);

  return (
    <div className={cn("p-3", className)}>
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">

        {/* Single glassmorphic container for textarea/recorder and controls */}
        <div className="relative group">
          {/* Angled border background */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

          {/* Conditional Render: Inline Recorder OR Textarea */}
          {isInlineRecording ? (
            <InlineAudioRecorder
              key="audio-recorder-stable" // ⭐ Stable key prevents remounting
              onComplete={handleAudioRecorded}
              onCancel={handleAudioCancel}
              disabled={disabled}
            />
          ) : (
            <div className="relative bg-card-glassmorphism backdrop-blur-glassmorphism border border-border-glassmorphism rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
              {/* Textarea section */}
              <div className="p-3 pb-2">
              <div className="relative">
                <div className="relative">
                  <textarea
                    value={value || ''}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDownWithSuggestions}
                    onCompositionStart={() => setIsComposing(true)}
                    onCompositionEnd={() => setIsComposing(false)}
                    disabled={disabled}
                    className={cn(
                      "w-full min-h-[40px] max-h-[120px] px-3 py-2 resize-none",
                      "border-0 bg-transparent shadow-none",
                      "focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0",
                      "text-sm placeholder:text-muted-foreground/40",
                      "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted/20"
                    )}
                    placeholder=""
                    rows={1}
                    style={{
                      overflow: 'hidden',
                      height: 'auto'
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                      target.style.height = `${target.scrollHeight}px`;
                    }}
                  />

                  {/* Suggestions dropdown */}
                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute bottom-full left-0 mb-2 z-50">
                      <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg min-w-[200px] max-w-[300px]">
                        <ScrollArea className="h-48">
                          <div className="p-1">
                            {suggestions.map((suggestion) => {
                              const group = groups.find(g => g.id === suggestion.id);
                              return (
                                <div
                                  key={suggestion.id}
                                  className="flex items-center gap-2 p-2 hover:bg-muted/50 rounded cursor-pointer transition-colors"
                                  onClick={() => selectSuggestion(suggestion)}
                                >
                                  <div className="flex items-center gap-2 flex-shrink-0">
                                    {group?.color && (
                                      <div
                                        className="w-3 h-3 rounded-full border"
                                        style={{ backgroundColor: group.color }}
                                      />
                                    )}
                                    {group?.icon && <span className="text-sm">{group.icon}</span>}
                                    {!group?.color && !group?.icon && <Folder className="h-4 w-4 text-muted-foreground" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium truncate">{suggestion.mention}</div>
                                    {suggestion.description && (
                                      <div className="text-xs text-muted-foreground truncate">
                                        {suggestion.description}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>
                  )}
                </div>

                {/* Character count indicator */}
                {value && value.length > 1800 && (
                  <div className="absolute right-2 top-2 text-xs text-muted-foreground/60 bg-background/90 backdrop-blur-sm px-1 rounded">
                    {value.length}/2000
                  </div>
                )}
              </div>
            </div>

            {/* Controls section */}
            <div className="px-3 pb-3">
              <div className="flex items-center justify-between gap-3">
                {/* Left side buttons */}
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    aria-label="Adjuntar archivo"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    aria-label="Grabar audio"
                    onClick={handleMicrophoneClick}
                    disabled={disabled}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                </div>

                {/* Send button */}
                <Button
                  type="submit"
                  disabled={isSendDisabled}
                  size="sm"
                  className={cn(
                    "h-8 px-3 transition-all duration-200",
                    isSendDisabled
                      ? "bg-muted text-muted-foreground hover:bg-muted"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm hover:shadow-md"
                  )}
                  aria-label="Enviar mensaje"
                >
                  {disabled ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

              {/* Subtle bottom accent line */}
              <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-primary/20 via-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </div>
          )}
        </div>

        {/* Helper text outside the glassmorphic container */}
        <div className="text-xs text-muted-foreground/60 text-center mt-2">
          <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs">Enter</kbd> enviar •
          <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs ml-1">Shift+Enter</kbd> nueva línea
        </div>
      </form>

      {/* Audio Recorder Modal */}
      {showAudioRecorder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            {/* Modal header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Grabar Audio</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleAudioCancel}
                className="h-8 w-8 p-0"
                aria-label="Cerrar"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Modal body */}
            <div className="p-4">
              <AudioRecorder
                onAudioRecorded={handleAudioRecorded}
                onError={handleAudioError}
                onCancel={handleAudioCancel}
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}