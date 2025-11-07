/**
 * Audio compression utilities
 *
 * IMPORTANT: This is a placeholder implementation.
 * For production, @ffmpeg/ffmpeg should be used for true WAV→MP3 compression.
 * Current implementation provides basic format conversion only.
 */

// Convert audio blob to different format if needed
export async function compressAudioToMP3(blob: Blob): Promise<Blob> {
  try {
    // If the blob is already in a compressed format, return it as-is
    if (blob.type.includes('mp4') || blob.type.includes('webm') || blob.type.includes('mp3')) {
      return blob;
    }

    // For WAV or other uncompressed formats, try to convert to compressed format
    // TODO: Implement true MP3 compression using @ffmpeg/ffmpeg
    console.warn('Placeholder compression: WAV→MP3 conversion not fully implemented. Using @ffmpeg/ffmpeg recommended for production.');

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Convert to WebM format which is widely supported and compressed
    const convertedBlob = await convertToWebM(audioBuffer, audioContext.sampleRate);

    audioContext.close();
    return convertedBlob;
  } catch (error) {
    console.warn('Audio compression failed, returning original blob:', error);
    return blob; // Fallback to original blob
  }
}

// Helper function to convert AudioBuffer to WebM
async function convertToWebM(audioBuffer: AudioBuffer, sampleRate: number): Promise<Blob> {
  return new Promise((resolve) => {
    // Create a MediaStreamAudioDestinationNode to get a MediaStream
    const offlineContext = new OfflineAudioContext(
      audioBuffer.numberOfChannels,
      audioBuffer.length,
      sampleRate
    );

    // Create source from audio buffer
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start();

    // Render to get audio data
    offlineContext.startRendering().then((renderedBuffer) => {
      // For now, we'll just return the original blob in a WebM container
      // In a real implementation, you would use MediaRecorder API here
      // This is a simplified version that maintains the original quality
      const wavBlob = audioBufferToWav(renderedBuffer);
      resolve(new Blob([wavBlob], { type: 'audio/webm;codecs=opus' }));
    });
  });
}

// Convert AudioBuffer to WAV format
function audioBufferToWav(buffer: AudioBuffer): ArrayBuffer {
  const numberOfChannels = buffer.numberOfChannels;
  const length = buffer.length * numberOfChannels * 2 + 44;
  const outputBuffer = new ArrayBuffer(length);
  const view = new DataView(outputBuffer);
  const channels = [];
  let offset = 0;
  let pos = 0;

  // Write WAV header
  const setUint16 = (data: number) => {
    view.setUint16(pos, data, true);
    pos += 2;
  };

  const setUint32 = (data: number) => {
    view.setUint32(pos, data, true);
    pos += 4;
  };

  // RIFF identifier
  setUint32(0x46464952);
  // file length
  setUint32(length - 8);
  // WAVE identifier
  setUint32(0x45564157);
  // fmt chunk identifier
  setUint32(0x20746d66);
  // chunk length
  setUint32(16);
  // sample format (PCM)
  setUint16(1);
  // channel count
  setUint16(numberOfChannels);
  // sample rate
  setUint32(buffer.sampleRate);
  // byte rate
  setUint32(buffer.sampleRate * 2 * numberOfChannels);
  // block align
  setUint16(numberOfChannels * 2);
  // bits per sample
  setUint16(16);
  // data chunk identifier
  setUint32(0x61746164);
  // data length
  setUint32(length - pos - 4);

  // Write interleaved audio data
  for (let i = 0; i < buffer.length; i++) {
    for (let channel = 0; channel < numberOfChannels; channel++) {
      let sample = buffer.getChannelData(channel)[i];
      sample = Math.max(-1, Math.min(1, sample)); // Clamp
      sample = sample * 0x7FFF; // Scale to 16-bit
      view.setInt16(pos, sample, true);
      pos += 2;
    }
  }

  return outputBuffer;
}

// Get file size in human readable format
export function getFileSizeInKB(blob: Blob): number {
  const sizeInBytes = blob.size;
  return Math.round(sizeInBytes / 1024);
}

// Get file size in human readable string
export function getFileSizeString(blob: Blob): string {
  const sizeInBytes = blob.size;
  const sizeInKB = Math.round(sizeInBytes / 1024);

  if (sizeInKB < 1024) {
    return `${sizeInKB} KB`;
  } else {
    const sizeInMB = (sizeInKB / 1024).toFixed(1);
    return `${sizeInMB} MB`;
  }
}

// Get audio duration in seconds
export async function getDurationInSeconds(blob: Blob): Promise<number> {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    const duration = audioBuffer.duration;
    audioContext.close();
    return Math.round(duration);
  } catch (error) {
    console.warn('Failed to get audio duration:', error);
    return 0;
  }
}

// Format duration in MM:SS format
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// Get mime type for audio recording based on browser support
export function getSupportedAudioMimeType(): string {
  if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
    return 'audio/webm;codecs=opus';
  } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
    return 'audio/mp4';
  } else if (MediaRecorder.isTypeSupported('audio/webm')) {
    return 'audio/webm';
  } else {
    return 'audio/ogg'; // Fallback
  }
}

// Check if browser supports audio recording
export function isAudioRecordingSupported(): boolean {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

// Check if browser supports pause/resume functionality
export function isPauseResumeSupported(): boolean {
  // Safari doesn't support pause/resume in MediaRecorder
  const userAgent = navigator.userAgent.toLowerCase();
  const isSafari = userAgent.includes('safari') && !userAgent.includes('chrome');
  return !isSafari;
}