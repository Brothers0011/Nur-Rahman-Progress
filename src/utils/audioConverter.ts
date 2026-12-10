// @ts-ignore
import lamejs from 'lamejs';

/**
 * Strips ID3 metadata headers from MP3 buffer (Client-side)
 */
export function stripMp3Metadata(buffer: ArrayBuffer): ArrayBuffer {
  // Only inspect first 10MB and last 1MB to avoid processing entire 250MB in loops
  const headBytes = new Uint8Array(buffer.slice(0, Math.min(buffer.byteLength, 1024 * 1024)));
  let startOffset = 0;
  let endOffset = buffer.byteLength;

  if (headBytes.length >= 10 && headBytes[0] === 0x49 && headBytes[1] === 0x44 && headBytes[2] === 0x33) {
    const tagSize =
      ((headBytes[6] & 0x7f) << 21) |
      ((headBytes[7] & 0x7f) << 14) |
      ((headBytes[8] & 0x7f) << 7) |
      (headBytes[9] & 0x7f);
    startOffset = 10 + tagSize;
  }

  if (buffer.byteLength > 128) {
    const tailBytes = new Uint8Array(buffer.slice(buffer.byteLength - 128));
    if (tailBytes[0] === 0x54 && tailBytes[1] === 0x41 && tailBytes[2] === 0x47) {
      endOffset = buffer.byteLength - 128;
    }
  }

  if (startOffset >= endOffset || startOffset >= buffer.byteLength) {
    return buffer;
  }

  return buffer.slice(startOffset, endOffset);
}

/**
 * Converts Float32Array PCM samples to Int16Array
 */
function convertFloatToInt16(samples: Float32Array): Int16Array {
  const int16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return int16;
}

/**
 * Encodes AudioBuffer into clean standard MP3 binary (128 kbps CBR)
 */
export function encodeAudioBufferToMp3(audioBuffer: AudioBuffer): Blob {
  const channels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const kbps = 128;

  const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, kbps);
  const mp3Data: Uint8Array[] = [];

  const leftChannel = convertFloatToInt16(audioBuffer.getChannelData(0));
  const rightChannel = channels > 1 ? convertFloatToInt16(audioBuffer.getChannelData(1)) : undefined;

  const sampleBlockSize = 1152;
  const numSamples = leftChannel.length;

  for (let i = 0; i < numSamples; i += sampleBlockSize) {
    const leftChunk = leftChannel.subarray(i, i + sampleBlockSize);
    let mp3buf: Int8Array;

    if (channels === 2 && rightChannel) {
      const rightChunk = rightChannel.subarray(i, i + sampleBlockSize);
      mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
    } else {
      mp3buf = mp3encoder.encodeBuffer(leftChunk);
    }

    if (mp3buf.length > 0) {
      mp3Data.push(new Uint8Array(mp3buf));
    }
  }

  const endBuf: Int8Array = mp3encoder.flush();
  if (endBuf.length > 0) {
    mp3Data.push(new Uint8Array(endBuf));
  }

  return new Blob(mp3Data as unknown as BlobPart[], { type: 'audio/mpeg' });
}

/**
 * Ensures any uploaded audio/video file (MP4, M4A, WAV, OGG, etc.)
 * is completely normalized and converted to clean MP3 without metadata.
 * Runs completely in the background without affecting the UI.
 */
export async function normalizeToMp3(file: File | Blob, desiredName: string): Promise<File> {
  const cleanName = desiredName.replace(/\.[^/.]+$/, '') + '.mp3';

  // If already MP3, just sanitize ID3 metadata directly for instant speed
  if (file.type === 'audio/mpeg' || cleanName.toLowerCase().endsWith('.mp3')) {
    const buffer = await file.arrayBuffer();
    const cleanBuffer = stripMp3Metadata(buffer);
    return new File([cleanBuffer], cleanName, { type: 'audio/mpeg' });
  }

  // If any other format (MP4, M4A, WAV, OGG), transcode audio tracks to MP3 via Web Audio API
  try {
    const arrayBuffer = await file.arrayBuffer();
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const decodedAudio = await audioContext.decodeAudioData(arrayBuffer);
    const mp3Blob = encodeAudioBufferToMp3(decodedAudio);
    await audioContext.close();

    return new File([mp3Blob], cleanName, { type: 'audio/mpeg' });
  } catch (err) {
    console.warn('Fallback: Direct binary passthrough with clean ID3', err);
    const buffer = await file.arrayBuffer();
    const cleanBuffer = stripMp3Metadata(buffer);
    return new File([cleanBuffer], cleanName, { type: 'audio/mpeg' });
  }
}
