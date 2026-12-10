import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      // @ts-ignore
      Deno.env.get('SUPABASE_URL') ?? '',
      // @ts-ignore
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    )

    const payload = await req.json()
    const { action, studentData, parentData, createParent, studentId, newPassword, authUserId } = payload

    // 1. Get and verify the caller's JWT
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401
      })
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token)
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized or invalid token' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 401
      })
    }

    // 2. Fetch the caller's identity and specific permissions from the database
    let callerRole: 'teacher' | 'parent' | 'student' | null = null
    let callerRecord: any = null

    // Query teachers table
    const { data: teacherData } = await supabaseClient
      .from('teachers')
      .select('*')
      .eq('auth_user_id', user.id)
      .maybeSingle()

    if (teacherData) {
      callerRole = 'teacher'
      callerRecord = teacherData
    } else {
      // Query parents table
      const { data: parentData } = await supabaseClient
        .from('parents')
        .select('*')
        .eq('auth_user_id', user.id)
        .maybeSingle()
        
      if (parentData) {
        callerRole = 'parent'
        callerRecord = parentData
      } else {
        // Query students table
        const { data: studentData } = await supabaseClient
          .from('students')
          .select('*')
          .eq('auth_user_id', user.id)
          .maybeSingle()
          
        if (studentData) {
          callerRole = 'student'
          callerRecord = studentData
        }
      }
    }

    if (!callerRole || !callerRecord) {
      return new Response(JSON.stringify({ error: 'Forbidden: Caller profile not found' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403
      })
    }

    // 3. Enforce Role-Based Access Control (RBAC)
    if (callerRole === 'student') {
      return new Response(JSON.stringify({ error: 'Forbidden: Students are not authorized' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403
      })
    }

    if (callerRole === 'parent') {
      if (action !== 'update_password') {
        return new Response(JSON.stringify({ error: 'Forbidden: Parents can only update passwords' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 403
        })
      }

      // Check if student belongs to this parent
      let belongs = false
      if (authUserId) {
        const { data: student } = await supabaseClient
          .from('students')
          .select('parent_id')
          .eq('auth_user_id', authUserId)
          .maybeSingle()
        if (student && student.parent_id === callerRecord.id) {
          belongs = true
        }
      } else if (studentId) {
        const { data: student } = await supabaseClient
          .from('students')
          .select('parent_id')
          .eq('id', studentId)
          .maybeSingle()
        if (student && student.parent_id === callerRecord.id) {
          belongs = true
        }
      }
      
      if (!belongs) {
        return new Response(JSON.stringify({ error: 'Forbidden: Student does not belong to this parent' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 403
        })
      }
    }

    if (callerRole === 'teacher') {
      const isAuthorizedTeacher = callerRecord.can_manage_students === true || callerRecord.can_manage_admin === true
      if (!isAuthorizedTeacher) {
        return new Response(JSON.stringify({ error: 'Forbidden: You do not have permission to manage students' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 403
        })
      }
    }

    // --- CASE: CREATE ---
    if (action === 'create') {
      let parentRecordId = studentData.parent_id

      // 1. Handle Parent Creation if needed
      if (createParent && parentData) {
        const parentEmail = `${parentData.username.toLowerCase()}@parent.nur-rahman.com`
        
        const { data: authParent, error: authParentError } = await supabaseClient.auth.admin.createUser({
          email: parentEmail,
          password: parentData.password,
          email_confirm: true,
          user_metadata: { type: 'parent' }
        })

        if (authParentError) throw authParentError

        const { data: dbParent, error: dbParentError } = await supabaseClient
          .from('parents')
          .insert([{
            first_name: parentData.first_name,
            username: parentData.username.toUpperCase(),
            password: parentData.password,
            auth_user_id: authParent.user.id
          }])
          .select()
          .single()

        if (dbParentError) throw dbParentError
        parentRecordId = dbParent.id
      }

      // 2. Handle Student Creation
      const studentEmail = `${studentData.username.toLowerCase()}@student.nur-rahman.com`
      
      const { data: authStudent, error: authStudentError } = await supabaseClient.auth.admin.createUser({
        email: studentEmail,
        password: studentData.password,
        email_confirm: true,
        user_metadata: { type: 'student' }
      })

      if (authStudentError) throw authStudentError

      const { data: dbStudent, error: dbStudentError } = await supabaseClient
        .from('students')
        .insert([{
          first_name: studentData.first_name,
          last_name: studentData.last_name,
          username: studentData.username.toUpperCase(),
          password: studentData.password,
          birth_year: Number(studentData.birth_year),
          class_name: studentData.class_name,
          parent_id: parentRecordId || null,
          auth_user_id: authStudent.user.id,
          password_changed: false
        }])
        .select()
        .single()

      if (dbStudentError) throw dbStudentError

      // 3. Update Class
      if (dbStudent.class_name) {
        await supabaseClient.rpc('add_student_to_class', {
          class_name_input: dbStudent.class_name,
          student_id_input: dbStudent.student_number
        })
        await supabaseClient.rpc('increment_student_count', { class_name_input: dbStudent.class_name })
      }

      return new Response(JSON.stringify({ success: true, data: dbStudent }), { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 200 
      })
    }

    // --- CASE: DELETE ---
    if (action === 'delete') {
      if (!studentId) throw new Error("Missing studentId")

      // 1. Get student details before deletion to cleanup classes
      const { data: student, error: fetchError } = await supabaseClient
        .from('students')
        .select('student_number, class_name, auth_user_id')
        .eq('id', studentId)
        .single()

      if (fetchError || !student) throw new Error("Student not found")

      // 2. Cleanup classes table
      if (student.class_name) {
        await supabaseClient.rpc('remove_student_from_class', {
          class_name_input: student.class_name,
          student_id_input: student.student_number
        })
        await supabaseClient.rpc('decrement_student_count', { class_name_input: student.class_name })
      }

      // 3. Delete from Auth if exists
      const targetAuthId = authUserId || student.auth_user_id
      if (targetAuthId) {
        try {
          const { error: authError } = await supabaseClient.auth.admin.deleteUser(targetAuthId)
          if (authError) {
            console.error("Auth deletion error (continuing):", authError.message)
          }
        } catch (e: any) {
          console.error("Auth deletion caught error:", e.message)
        }
      }

      // 4. Delete from Students table
      const { error: dbError } = await supabaseClient
        .from('students')
        .delete()
        .eq('id', studentId)

      if (dbError) throw dbError

      return new Response(JSON.stringify({ success: true }), { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 200 
      })
    }

    // --- CASE: UPDATE PASSWORD ---
    if (action === 'update_password') {
      if (!authUserId || !newPassword) throw new Error("Missing authUserId or newPassword")

      // 1. Update Auth
      const { error: authError } = await supabaseClient.auth.admin.updateUserById(authUserId, {
        password: newPassword
      })

      if (authError) throw authError

      // 2. Update Students table
      const { error: dbError } = await supabaseClient
        .from('students')
        .update({
          password: newPassword, // For display/legacy
          password_changed: false,
          updated_at: new Date().toISOString()
        })
        .eq('auth_user_id', authUserId)

      if (dbError) throw dbError

      return new Response(JSON.stringify({ success: true }), { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
        status: 200 
      })
    }

    throw new Error("Invalid action")

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, 
      status: 400 
    })
  }
})
