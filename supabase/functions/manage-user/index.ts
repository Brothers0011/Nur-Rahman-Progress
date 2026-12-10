import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      // @ts-ignore: Deno environment
      Deno.env.get('SUPABASE_URL') ?? '',
      // @ts-ignore: Deno environment
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    const { action, userType, authUserId, recordId, newPassword, userData } = payload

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
      return new Response(JSON.stringify({ error: 'Forbidden: Students are not authorized to manage users' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 403
      })
    }

    if (callerRole === 'parent') {
      if (action !== 'update_password' || userType !== 'student') {
        return new Response(JSON.stringify({ error: 'Forbidden: Parents can only update student passwords' }), {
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
      } else if (recordId) {
        const { data: student } = await supabaseClient
          .from('students')
          .select('parent_id')
          .eq('id', recordId)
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
      const isSuperAdmin = callerRecord.can_manage_admin === true

      if (!isSuperAdmin) {
        if (userType === 'teacher' && !callerRecord.can_manage_teachers) {
          return new Response(JSON.stringify({ error: 'Forbidden: You do not have permission to manage teachers' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 403
          })
        }
        if (userType === 'student' && !callerRecord.can_manage_students) {
          return new Response(JSON.stringify({ error: 'Forbidden: You do not have permission to manage students' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 403
          })
        }
        if (userType === 'parent' && !callerRecord.can_manage_parents) {
          return new Response(JSON.stringify({ error: 'Forbidden: You do not have permission to manage parents' }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 403
          })
        }
      }
    }

    const tableMap: Record<string, string> = {
      'teacher': 'teachers',
      'student': 'students',
      'parent': 'parents'
    }

    const table = tableMap[userType]
    if (!table) throw new Error(`Invalid userType: ${userType}`)

    // --- CASE: CREATE ---
    if (action === 'create') {
      const email = `${userData.username.toLowerCase()}@${userType}.nur-rahman.com`
      
      const { data: authUser, error: authError } = await supabaseClient.auth.admin.createUser({
        email,
        password: userData.password,
        email_confirm: true,
        user_metadata: { type: userType }
      })

      if (authError) throw authError

      const insertData: any = {
        username: userData.username.toUpperCase(),
        password: userData.password, // Legacy/Display
        auth_user_id: authUser.user.id,
        ...userData.additionalFields
      }

      const { data: dbUser, error: dbError } = await supabaseClient
        .from(table)
        .insert([insertData])
        .select()
        .single()

      if (dbError) throw dbError

      // Special case for students: increment class count
      if (userType === 'student' && dbUser.class_name) {
        await supabaseClient.rpc('add_student_to_class', {
          class_name_input: dbUser.class_name,
          student_id_input: dbUser.student_number
        })
        await supabaseClient.rpc('increment_student_count', { class_name_input: dbUser.class_name })
      }

      return new Response(JSON.stringify({ success: true, data: dbUser }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // --- CASE: UPDATE PASSWORD ---
    if (action === 'update_password') {
      if (!newPassword) throw new Error("Missing newPassword")

      let targetAuthId = authUserId
      
      if (!targetAuthId && recordId) {
        const { data: dbUser, error: fetchError } = await supabaseClient.from(table).select('auth_user_id, username').eq('id', recordId).single()
        if (fetchError || !dbUser) throw new Error(`User not found: ${fetchError?.message || 'Unknown'}`)
        targetAuthId = dbUser?.auth_user_id

        if (!targetAuthId && dbUser?.username) {
            const email = `${dbUser.username.toLowerCase()}@${userType}.nur-rahman.com`
            const { data: newUser, error: createError } = await supabaseClient.auth.admin.createUser({
                email,
                password: newPassword,
                email_confirm: true,
                user_metadata: { type: userType }
            })

            if (createError) {
                if (createError.message.toLowerCase().includes('already') || createError.message.toLowerCase().includes('exists')) {
                    const { data: searchData, error: searchError } = await supabaseClient.auth.admin.listUsers()
                    if (!searchError) {
                        const existingUser = searchData.users.find(u => u.email === email)
                        targetAuthId = existingUser?.id
                    }
                }
                if (!targetAuthId) throw new Error(`Auth creation failed: ${createError.message}`)
            } else {
                targetAuthId = newUser.user.id
            }

            await supabaseClient.from(table).update({ auth_user_id: targetAuthId }).eq('id', recordId)
        }
      }

      if (!targetAuthId) throw new Error("Could not find or create Auth user")

      const { error: authError } = await supabaseClient.auth.admin.updateUserById(targetAuthId, { password: newPassword })
      if (authError) throw new Error(`Auth update failed: ${authError.message}`)

      const { error: dbError } = await supabaseClient.from(table).update({ password: newPassword, password_changed: false }).eq('auth_user_id', targetAuthId)
      if (dbError) throw new Error(`DB update failed: ${dbError.message}`)

      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // --- CASE: DELETE ---
    if (action === 'delete') {
      if (!recordId) throw new Error("Missing recordId")
      
      let targetAuthId = authUserId
      if (!targetAuthId) {
        const { data } = await supabaseClient.from(table).select('auth_user_id').eq('id', recordId).single()
        targetAuthId = data?.auth_user_id
      }

      if (userType === 'student') {
        const { data: st } = await supabaseClient.from('students').select('student_number, class_name').eq('id', recordId).single()
        if (st?.class_name) {
          await supabaseClient.rpc('remove_student_from_class', { class_name_input: st.class_name, student_id_input: st.student_number })
          await supabaseClient.rpc('decrement_student_count', { class_name_input: st.class_name })
        }
      }

      if (targetAuthId) {
        await supabaseClient.auth.admin.deleteUser(targetAuthId).catch(console.error)
      }

      const { error: dbError } = await supabaseClient.from(table).delete().eq('id', recordId)
      if (dbError) throw dbError

      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    // --- CASE: UPDATE (Profile/Username) ---
    if (action === 'update') {
      if (!recordId || !userData) throw new Error("Missing recordId or userData")
      
      let targetAuthId = authUserId
      if (!targetAuthId) {
        const { data } = await supabaseClient.from(table).select('auth_user_id').eq('id', recordId).single()
        targetAuthId = data?.auth_user_id
      }

      if (userData.username && targetAuthId) {
        const newEmail = `${userData.username.toLowerCase()}@${userType}.nur-rahman.com`
        const { error: authError } = await supabaseClient.auth.admin.updateUserById(targetAuthId, {
          email: newEmail,
          email_confirm: true
        })
        if (authError) throw authError
      }

      if (userData.password && targetAuthId) {
        const { error: authError } = await supabaseClient.auth.admin.updateUserById(targetAuthId, {
          password: userData.password
        })
        if (authError) throw authError
      }

      const updateData: any = { ...userData.additionalFields }
      if (userData.username) updateData.username = userData.username.toUpperCase()
      if (userData.password) {
        updateData.password = userData.password
        updateData.password_changed = false
      }

      const { error: dbError } = await supabaseClient.from(table).update(updateData).eq('id', recordId)
      if (dbError) throw dbError

      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
    }

    throw new Error("Invalid action")
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 })
  }
})
