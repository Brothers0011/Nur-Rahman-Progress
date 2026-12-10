export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      semesters: {
        Row: {
          id: string
          name: string
          is_current: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          is_current?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          is_current?: boolean
          created_at?: string
        }
        Relationships: []
      }

      classes: {
        Row: {
          class_name: string | null
          created_at: string
          id: string
          student_count: number | null
          teacher_id: string | null
          student_numbers: number[];

        }
        Insert: {
          class_name?: string | null
          created_at?: string
          id?: string
          student_count?: number | null
          teacher_id?: string | null
          student_numbers?: number[];

        }
        Update: {
          class_name?: string | null
          created_at?: string
          id?: string
          student_count?: number | null
          teacher_id?: string | null
          student_numbers?: number[];
        }
        Relationships: [
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }

      announcements: {
        Row: {
          content: string
          created_at: string
          id: string
          pic_url: string | null
          target_class: string | null
          teacher_id: string
          title: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          pic_url?: string | null
          target_class?: string | null
          teacher_id: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          pic_url?: string | null
          target_class?: string | null
          teacher_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }

      messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_status: boolean | null
          recipient_id: string
          recipient_type: string
          sender_id: string
          sender_type: string
          subject: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_status?: boolean | null
          recipient_id: string
          recipient_type: string
          sender_id: string
          sender_type: string
          subject: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_status?: boolean | null
          recipient_id?: string
          recipient_type?: string
          sender_id?: string
          sender_type?: string
          subject?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string
          created_at: string
          id: string
          student_id: string
          teacher_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          student_id: string
          teacher_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          student_id?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      parents: {
        Row: {
          created_at: string
          first_name: string
          id: string
          password: string
          auth_user_id: string | null
          password_changed: boolean | null
          updated_at: string
          username: string
        }
        Insert: {
          created_at?: string
          first_name: string
          id?: string
          password: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          password?: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      permission_requests: {
        Row: {
          created_at: string
          description: string
          id: string
          reason_type: string
          status: string
          student_id: string
          teacher_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          reason_type: string
          status?: string
          student_id: string
          teacher_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          reason_type?: string
          status?: string
          student_id?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_requests_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      recitations: {
        Row: {
          created_at: string
          id: string
          lesson_id: number | null
          pages_quanity: number[] | null
          recitation_type: string | null
          recitations_category: string | null
          student_number: number | null
          verses_quantity: number[] | null
          surah_name: string | null
          surah_name_end: string | null
          recitation_mark: string | null
          subject_category: string | null
          notes: string | null
          semester_id?: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          lesson_id?: number | null
          pages_quanity?: number[] | null
          recitation_type?: string | null
          recitations_category?: string | null
          student_number?: number | null
          verses_quantity?: number[] | null
          surah_name?: string | null
          surah_name_end?: string | null
          recitation_mark?: string | null
          subject_category?: string | null
          notes?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lesson_id?: number | null
          pages_quanity?: number[] | null
          recitation_type?: string | null
          recitations_category?: string | null
          student_number?: number | null
          verses_quantity?: number[] | null
          surah_name?: string | null
          surah_name_end?: string | null
          recitation_mark?: string | null
          subject_category?: string | null
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recitations_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "attendance_lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recitations_student_number_fkey"
            columns: ["student_number"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_number"]
          },
        ]
      }
      students: {
        Row: {
          age?: number
          birth_year: number
          class_name: string
          created_at: string
          first_name: string
          id: string
          last_name: string
          parent_id: string | null
          password: string
          auth_user_id: string | null
          password_changed: boolean | null
          updated_at: string
          username: string
          student_number: number;
          status?: string | null;
        }
        Insert: {
          age?: number
          birth_year: number
          class_name: string
          created_at?: string
          first_name: string
          id?: string
          last_name: string
          parent_id?: string | null
          password: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username: string
          student_number?: number;
          status?: string | null;
        }
        Update: {
          age?: number
          birth_year?: number
          class_name?: string
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          parent_id?: string | null
          password?: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username?: string
          student_number?: number;
          status?: string | null;
        }
        Relationships: [
          {
            foreignKeyName: "students_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "parents"
            referencedColumns: ["id"]
          },
        ]
      }

      attendance_lessons: {
        Row: {
          id: number
          lesson_date: string | null
          created_at: string
          lesson_day: string | null
          class_name: string | null
          students_here: number[] | null
          students_absent: number[] | null
          students_excused: number[] | null

        }
        Insert: {
          id?: number
          lesson_date?: string | null
          created_at?: string
          lesson_day?: string | null
          class_name?: string | null
          students_here?: number[] | null
          students_absent?: number[] | null
          students_excused?: number[] | null
          semester_id?: string | null
        }
        Update: {
          id?: number
          lesson_date?: string | null
          created_at?: string
          lesson_day?: string | null
          class_name?: string | null
          students_here?: number[] | null
          students_absent?: number[] | null
          students_excused?: number[] | null
          semester_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_lessons_class_name_fkey"
            columns: ["class_name"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["class_name"]
          },
        ]
      }

      reports: {
        Row: {
          created_at: string
          homework: string
          id: number
          note: string
          pages_quantity: number[]
          points: number
          recitation_type: string
          students_name: string
          teacher_name: string
          verses_quantity: number[]
          semester_id?: string | null
        }
        Insert: {
          created_at?: string
          homework: string
          id?: number
          note: string
          pages_quantity: number[]
          points: number
          recitation_type: string
          students_name: string
          teacher_name: string
          verses_quantity: number[]
          semester_id?: string | null
        }
        Update: {
          created_at?: string
          homework?: string
          id?: number
          note?: string
          pages_quantity?: number[]
          points?: number
          recitation_type?: string
          students_name?: string
          teacher_name?: string
          verses_quantity?: number[]
          semester_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_students_name_fkey"
            columns: ["students_name"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["username"]
          },
          {
            foreignKeyName: "reports_teacher_name_fkey"
            columns: ["teacher_name"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["username"]
          },
        ]
      }

      teachers: {
        Row: {
          classes: string[] | null
          created_at: string
          id: string
          name: string
          password: string
          auth_user_id: string | null
          password_changed: boolean | null
          updated_at: string
          username: string
        }
        Insert: {
          classes?: string[] | null
          created_at?: string
          id?: string
          name: string
          password: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username: string
        }
        Update: {
          classes?: string[] | null
          created_at?: string
          id?: string
          name?: string
          password?: string
          auth_user_id?: string | null
          password_changed?: boolean | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
  | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
  ? R
  : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
    DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] &
    DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
  ? R
  : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I
  }
  ? I
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I
  }
  ? I
  : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U
  }
  ? U
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U
  }
  ? U
  : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
  | keyof DefaultSchema["Enums"]
  | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
  | keyof DefaultSchema["CompositeTypes"]
  | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
