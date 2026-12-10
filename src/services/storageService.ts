/**
 * S3 Storage API Service
 * Upload & Delete:
 * 1. Authorization & Token Verification: Handled securely via Supabase Edge Function (secrets remain server-side).
 * 2. Upload: Streamed directly using authorized signed parameters without passing heavy audio payload through Supabase bandwidth.
 * 3. Read: Direct public audio streaming.
 */

import { supabase } from '@/integrations/supabase/client';
import { normalizeToMp3 } from '@/utils/audioConverter';

export interface UploadAssetResult {
  url: string;
  assetId?: number | string;
  fileName: string;
}

/**
 * Upload audio file to S3-compatible storage.
 * Requests upload authorization from Supabase, then streams the file with accurate progress tracking.
 */
export async function uploadToStorage(
  file: File | Blob,
  desiredFileName: string,
  onProgress?: (percent: number) => void
): Promise<UploadAssetResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('يجب تسجيل الدخول أولاً للقيام برفع الملفات');
  }

  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
    || `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co`;
  const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (onProgress) onProgress(5);

  // Background audio normalization & ID3 metadata stripping (Client-side)
  const normalizedFile = await normalizeToMp3(file, desiredFileName);
  const finalFileName = normalizedFile.name;

  if (onProgress) onProgress(15);

  // Step 1: Request upload authorization from Supabase Edge Function (lightweight JSON, zero audio bandwidth on Supabase)
  const authFunctionUrl = `${SUPABASE_URL}/functions/v1/media-storage`;
  const authResponse = await fetch(authFunctionUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fileName: finalFileName,
    }),
  });

  const authData = await authResponse.json().catch(() => ({}));
  if (!authResponse.ok || authData?.error) {
    throw new Error(`فشل التحقق من صلاحيات الرفع: ${authData?.error || authResponse.statusText}`);
  }

  const { uploadUrl, headers, publicUrl, fileName } = authData;
  if (!uploadUrl) {
    throw new Error('لم يتم استلام رابط الرفع المصرح به');
  }

  if (onProgress) onProgress(20);

  // Step 2: Stream audio directly using XMLHttpRequest to provide real upload progress without buffering on Supabase
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);

    // Apply authorized headers (such as LOW Auth, Content-Type, etc.)
    if (headers && typeof headers === 'object') {
      Object.entries(headers).forEach(([k, v]) => {
        xhr.setRequestHeader(k, String(v));
      });
    }

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        // Map progress from 20% to 95%
        const percentComplete = 20 + Math.round((e.loaded / e.total) * 75);
        onProgress(Math.min(percentComplete, 95));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100);
        resolve();
      } else {
        reject(new Error(`فشل رفع الملف إلى التخزين السحابي (${xhr.status}): ${xhr.statusText}`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('حدث خطأ في شبكة الاتصال أثناء رفع الملف الصوتي'));
    };

    xhr.send(normalizedFile);
  });

  return {
    url: publicUrl,
    assetId: fileName,
    fileName: fileName,
  };
}

/**
 * Delete audio file from S3-compatible storage via Supabase Edge Function.
 * Resilient against non-existing or pending files.
 */
export async function deleteFromStorage(fileUrlOrName: string): Promise<boolean> {
  if (!fileUrlOrName) return true;

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) return false;

    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
      || `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co`;
    const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    let fileName = fileUrlOrName.includes('/')
      ? fileUrlOrName.substring(fileUrlOrName.lastIndexOf('/') + 1)
      : fileUrlOrName;

    // Clean query parameters if present
    if (fileName.includes('?')) {
      fileName = fileName.substring(0, fileName.indexOf('?'));
    }

    const functionUrl = `${SUPABASE_URL}/functions/v1/media-storage?file_name=${encodeURIComponent(fileName)}`;

    const response = await fetch(functionUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
    });

    return response.ok;
  } catch (err) {
    console.warn('تنبيه أثناء حذف الملف من التخزين (تم التجاوز بأمان):', err);
    return true;
  }
}

// Backward-compatible aliases
export const uploadToGitHubRelease = uploadToStorage;
export const deleteFromGitHubRelease = deleteFromStorage;
