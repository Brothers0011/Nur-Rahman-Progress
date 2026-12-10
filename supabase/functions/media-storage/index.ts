// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-file-name',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
};

/**
 * Multi-provider S3 Client Adapter
 * Supports:
 * 1. Internet Archive S3 (s3.us.archive.org) via 'Authorization: LOW <access>:<secret>'
 * 2. Standard S3-Compatible providers
 */
class S3StorageAdapter {
  endpoint: string;
  bucket: string;
  accessKey: string;
  secretKey: string;
  isArchiveOrg: boolean;

  constructor() {
    this.endpoint = (Deno.env.get('S3_ENDPOINT') || 'https://s3.us.archive.org').replace(/\/+$/, '');
    this.bucket = Deno.env.get('S3_BUCKET_NAME') || 'nur-rahman-jumaa';
    this.accessKey = Deno.env.get('S3_ACCESS_KEY') || '';
    this.secretKey = Deno.env.get('S3_SECRET_KEY') || '';
    this.isArchiveOrg = this.endpoint.includes('archive.org');
  }

  getPublicUrl(fileName: string): string {
    if (this.isArchiveOrg) {
      return `https://archive.org/download/${this.bucket}/${encodeURIComponent(fileName)}`;
    }
    return `${this.endpoint}/${this.bucket}/${encodeURIComponent(fileName)}`;
  }

  getUploadTarget(fileName: string) {
    const targetUrl = `${this.endpoint}/${this.bucket}/${encodeURIComponent(fileName)}`;
    const headers: Record<string, string> = {
      'Content-Type': 'audio/mpeg',
    };

    if (this.isArchiveOrg) {
      headers['Authorization'] = `LOW ${this.accessKey}:${this.secretKey}`;
      headers['x-archive-meta-mediatype'] = 'audio';
      headers['x-archive-meta-collection'] = 'opensource_audio';
      headers['x-archive-auto-make-bucket'] = '1';
      // Bypass derivation queue: skips derive.php and makes audio instantly streamable/downloadable
      headers['x-archive-queue-derive'] = '0';
      headers['x-archive-keep-old-version'] = '0';
      headers['x-archive-meta-title'] = encodeURI('مؤسسة نور الرحمن - خطب الجمعة');
      headers['x-archive-meta-description'] = encodeURI('خطب الجمعة - مؤسسة نور الرحمن');
      headers['x-archive-meta-subject'] = encodeURI('خطبة الجمعة;إسلام');
      headers['x-archive-meta-language'] = 'ara';
    }

    return {
      uploadUrl: targetUrl,
      headers,
      publicUrl: this.getPublicUrl(fileName),
      fileName,
    };
  }

  async deleteObject(fileName: string) {
    const targetUrl = `${this.endpoint}/${this.bucket}/${encodeURIComponent(fileName)}`;
    const headers: Record<string, string> = {};

    if (this.isArchiveOrg) {
      headers['Authorization'] = `LOW ${this.accessKey}:${this.secretKey}`;
    }

    try {
      const res = await fetch(targetUrl, {
        method: 'DELETE',
        headers,
      });

      // 404 is considered deleted / clean
      if (!res.ok && res.status !== 404) {
        const errText = await res.text();
        console.warn(`S3 delete non-fatal status (${res.status}): ${errText}`);
      }
    } catch (e) {
      console.warn('S3 delete network warning (ignored):', e);
    }

    return true;
  }
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const s3 = new S3StorageAdapter();

    if (!s3.accessKey || !s3.secretKey) {
      return new Response(JSON.stringify({ error: 'S3_ACCESS_KEY or S3_SECRET_KEY is not configured in Supabase Secrets' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 1. Verify Authorization Header & User Identity
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Invalid or expired session' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Role-Based Verification: Only students are forbidden
    // If user is a student, reject
    const { data: studentRecord } = await supabaseClient
      .from('students')
      .select('id')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (studentRecord) {
      return new Response(JSON.stringify({ error: 'Forbidden: Students cannot manage sermons' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Handle DELETE Request
    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      let fileName = url.searchParams.get('file_name');
      if (!fileName) {
        try {
          const body = await req.json();
          fileName = body?.file_name;
        } catch (_) {}
      }

      if (!fileName) {
        return new Response(JSON.stringify({ error: 'Bad Request: file_name is required for deletion' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (fileName.includes('/')) {
        fileName = fileName.substring(fileName.lastIndexOf('/') + 1);
      }
      if (fileName.includes('?')) {
        fileName = fileName.substring(0, fileName.indexOf('?'));
      }

      await s3.deleteObject(fileName);

      return new Response(JSON.stringify({ success: true, message: 'File deleted successfully' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 4. Handle POST: Authorize and generate authorized upload instruction
    // Payload contains { fileName } — lightweight JSON only, NO audio payload through Supabase!
    const body = await req.json().catch(() => ({}));
    let rawFileName = (body?.fileName || body?.file_name || `jumaa-${Date.now()}.mp3`).trim();

    if (rawFileName.includes('/')) {
      rawFileName = rawFileName.substring(rawFileName.lastIndexOf('/') + 1);
    }
    if (rawFileName.includes('\\')) {
      rawFileName = rawFileName.substring(rawFileName.lastIndexOf('\\') + 1);
    }

    // Sanitize file extension to mp3
    let fileName = rawFileName;
    if (!fileName.toLowerCase().endsWith('.mp3')) {
      fileName = fileName.replace(/\.[^/.]+$/, '') + '.mp3';
    }

    // Enforce Friday sermon filename pattern
    if (!fileName.startsWith('jumaa-')) {
      fileName = `jumaa-${fileName}`;
    }

    const uploadTarget = s3.getUploadTarget(fileName);

    return new Response(
      JSON.stringify({
        uploadUrl: uploadTarget.uploadUrl,
        headers: uploadTarget.headers,
        publicUrl: uploadTarget.publicUrl,
        url: uploadTarget.publicUrl,
        fileName: uploadTarget.fileName,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Internal Server Error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
