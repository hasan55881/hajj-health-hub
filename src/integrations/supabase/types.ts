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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      diagnoses: {
        Row: {
          case_type: string | null
          created_at: string | null
          diagnosed_by: string
          diagnosis_ar: string
          diagnosis_en: string | null
          doctor_id: string | null
          icd_code: string | null
          id: string
          medications: string | null
          organization_id: string
          patient_id: string
          severity: string | null
          treatment_plan: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          case_type?: string | null
          created_at?: string | null
          diagnosed_by: string
          diagnosis_ar: string
          diagnosis_en?: string | null
          doctor_id?: string | null
          icd_code?: string | null
          id?: string
          medications?: string | null
          organization_id: string
          patient_id: string
          severity?: string | null
          treatment_plan?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          case_type?: string | null
          created_at?: string | null
          diagnosed_by?: string
          diagnosis_ar?: string
          diagnosis_en?: string | null
          doctor_id?: string | null
          icd_code?: string | null
          id?: string
          medications?: string | null
          organization_id?: string
          patient_id?: string
          severity?: string | null
          treatment_plan?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diagnoses_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnoses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnoses_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnoses_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name_ar: string
          name_en: string
          organization_id: string
          specialty_ar: string | null
          specialty_en: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name_ar: string
          name_en: string
          organization_id: string
          specialty_ar?: string | null
          specialty_en?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name_ar?: string
          name_en?: string
          organization_id?: string
          specialty_ar?: string | null
          specialty_en?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctors_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lab_requests: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          organization_id: string
          patient_id: string
          requested_by: string
          results: string | null
          status: Database["public"]["Enums"]["request_status"] | null
          test_name_ar: string
          test_name_en: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          patient_id: string
          requested_by: string
          results?: string | null
          status?: Database["public"]["Enums"]["request_status"] | null
          test_name_ar: string
          test_name_en?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          patient_id?: string
          requested_by?: string
          results?: string | null
          status?: Database["public"]["Enums"]["request_status"] | null
          test_name_ar?: string
          test_name_en?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lab_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_requests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lab_requests_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message_ar: string
          message_en: string | null
          patient_id: string | null
          recipient_organization_id: string | null
          recipient_user_id: string | null
          sender_organization_id: string | null
          title_ar: string
          title_en: string | null
          type: Database["public"]["Enums"]["notification_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message_ar: string
          message_en?: string | null
          patient_id?: string | null
          recipient_organization_id?: string | null
          recipient_user_id?: string | null
          sender_organization_id?: string | null
          title_ar: string
          title_en?: string | null
          type: Database["public"]["Enums"]["notification_type"]
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message_ar?: string
          message_en?: string | null
          patient_id?: string | null
          recipient_organization_id?: string | null
          recipient_user_id?: string | null
          sender_organization_id?: string | null
          title_ar?: string
          title_en?: string | null
          type?: Database["public"]["Enums"]["notification_type"]
        }
        Relationships: [
          {
            foreignKeyName: "notifications_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_organization_id_fkey"
            columns: ["recipient_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_sender_organization_id_fkey"
            columns: ["sender_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          capacity: number | null
          commercial_registry_url: string | null
          created_at: string | null
          health_license_url: string | null
          id: string
          is_active: boolean | null
          latitude: number | null
          location_ar: string | null
          location_en: string | null
          longitude: number | null
          name_ar: string
          name_en: string
          phone: string | null
          status: Database["public"]["Enums"]["org_status"]
          type: Database["public"]["Enums"]["organization_type"]
          unified_number: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          capacity?: number | null
          commercial_registry_url?: string | null
          created_at?: string | null
          health_license_url?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          location_ar?: string | null
          location_en?: string | null
          longitude?: number | null
          name_ar: string
          name_en: string
          phone?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          type: Database["public"]["Enums"]["organization_type"]
          unified_number?: string | null
          updated_at?: string | null
        }
        Update: {
          capacity?: number | null
          commercial_registry_url?: string | null
          created_at?: string | null
          health_license_url?: string | null
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          location_ar?: string | null
          location_en?: string | null
          longitude?: number | null
          name_ar?: string
          name_en?: string
          phone?: string | null
          status?: Database["public"]["Enums"]["org_status"]
          type?: Database["public"]["Enums"]["organization_type"]
          unified_number?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      patients: {
        Row: {
          age: number
          allergies: string | null
          blood_type: string | null
          case_completed: boolean | null
          chronic_diseases: string | null
          created_at: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          id: string
          nationality: string
          nusk_number: string
          organization_id: string
          passport_number: string
          phone: string | null
          registered_by: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          age: number
          allergies?: string | null
          blood_type?: string | null
          case_completed?: boolean | null
          chronic_diseases?: string | null
          created_at?: string | null
          full_name: string
          gender: Database["public"]["Enums"]["gender"]
          id?: string
          nationality: string
          nusk_number: string
          organization_id: string
          passport_number: string
          phone?: string | null
          registered_by: string
          updated_at?: string | null
        }
        Update: {
          age?: number
          allergies?: string | null
          blood_type?: string | null
          case_completed?: boolean | null
          chronic_diseases?: string | null
          created_at?: string | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender"]
          id?: string
          nationality?: string
          nusk_number?: string
          organization_id?: string
          passport_number?: string
          phone?: string | null
          registered_by?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patients_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      prescriptions: {
        Row: {
          created_at: string | null
          diagnosis_id: string | null
          doctor_id: string | null
          dosage: string
          drug_name_ar: string
          drug_name_en: string | null
          duration: string | null
          frequency: string
          id: string
          instructions: string | null
          is_active: boolean | null
          organization_id: string
          patient_id: string
          prescribed_by: string
          quantity: number | null
          refills: number | null
          route: string | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          diagnosis_id?: string | null
          doctor_id?: string | null
          dosage: string
          drug_name_ar: string
          drug_name_en?: string | null
          duration?: string | null
          frequency: string
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          organization_id: string
          patient_id: string
          prescribed_by: string
          quantity?: number | null
          refills?: number | null
          route?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          created_at?: string | null
          diagnosis_id?: string | null
          doctor_id?: string | null
          dosage?: string
          drug_name_ar?: string
          drug_name_en?: string | null
          duration?: string | null
          frequency?: string
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          organization_id?: string
          patient_id?: string
          prescribed_by?: string
          quantity?: number | null
          refills?: number | null
          route?: string | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_diagnosis_id_fkey"
            columns: ["diagnosis_id"]
            isOneToOne: false
            referencedRelation: "diagnoses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          full_name: string
          id: string
          organization_id: string | null
          status: Database["public"]["Enums"]["account_status"]
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          full_name: string
          id?: string
          organization_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          full_name?: string
          id?: string
          organization_id?: string | null
          status?: Database["public"]["Enums"]["account_status"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      radiology_requests: {
        Row: {
          body_part_ar: string | null
          body_part_en: string | null
          created_at: string | null
          id: string
          notes: string | null
          organization_id: string
          patient_id: string
          requested_by: string
          results: string | null
          scan_type_ar: string
          scan_type_en: string | null
          status: Database["public"]["Enums"]["request_status"] | null
          updated_at: string | null
          visit_id: string | null
        }
        ComputedFields: never
        Insert: {
          body_part_ar?: string | null
          body_part_en?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          patient_id: string
          requested_by: string
          results?: string | null
          scan_type_ar: string
          scan_type_en?: string | null
          status?: Database["public"]["Enums"]["request_status"] | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Update: {
          body_part_ar?: string | null
          body_part_en?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          patient_id?: string
          requested_by?: string
          results?: string | null
          scan_type_ar?: string
          scan_type_en?: string | null
          status?: Database["public"]["Enums"]["request_status"] | null
          updated_at?: string | null
          visit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "radiology_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radiology_requests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "radiology_requests_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          created_at: string
          from_organization_id: string
          id: string
          notes: string | null
          patient_id: string
          priority: string
          reason_ar: string
          reason_en: string | null
          referred_by: string
          responded_at: string | null
          responded_by: string | null
          response_notes: string | null
          status: string
          to_organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_organization_id: string
          id?: string
          notes?: string | null
          patient_id: string
          priority?: string
          reason_ar: string
          reason_en?: string | null
          referred_by: string
          responded_at?: string | null
          responded_by?: string | null
          response_notes?: string | null
          status?: string
          to_organization_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_organization_id?: string
          id?: string
          notes?: string | null
          patient_id?: string
          priority?: string
          reason_ar?: string
          reason_en?: string | null
          referred_by?: string
          responded_at?: string | null
          responded_by?: string | null
          response_notes?: string | null
          status?: string
          to_organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_from_organization_id_fkey"
            columns: ["from_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_to_organization_id_fkey"
            columns: ["to_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_calls: {
        Row: {
          answered_at: string | null
          callee_doctor_id: string | null
          callee_user_id: string
          caller_id: string
          created_at: string
          ended_at: string | null
          id: string
          organization_id: string
          patient_id: string
          reason: string | null
          room_id: string
          started_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          callee_doctor_id?: string | null
          callee_user_id: string
          caller_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          organization_id: string
          patient_id: string
          reason?: string | null
          room_id: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          answered_at?: string | null
          callee_doctor_id?: string | null
          callee_user_id?: string
          caller_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          organization_id?: string
          patient_id?: string
          reason?: string | null
          room_id?: string
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      visits: {
        Row: {
          chief_complaint_ar: string | null
          chief_complaint_en: string | null
          created_at: string | null
          created_by: string
          doctor_id: string | null
          id: string
          organization_id: string
          patient_id: string
          queue_entered_at: string
          queue_stage: Database["public"]["Enums"]["queue_stage"]
          status: string
          updated_at: string | null
          visit_notes: string | null
          visit_type: string
        }
        ComputedFields: never
        Insert: {
          chief_complaint_ar?: string | null
          chief_complaint_en?: string | null
          created_at?: string | null
          created_by: string
          doctor_id?: string | null
          id?: string
          organization_id: string
          patient_id: string
          queue_entered_at?: string
          queue_stage?: Database["public"]["Enums"]["queue_stage"]
          status?: string
          updated_at?: string | null
          visit_notes?: string | null
          visit_type?: string
        }
        Update: {
          chief_complaint_ar?: string | null
          chief_complaint_en?: string | null
          created_at?: string | null
          created_by?: string
          doctor_id?: string | null
          id?: string
          organization_id?: string
          patient_id?: string
          queue_entered_at?: string
          queue_stage?: Database["public"]["Enums"]["queue_stage"]
          status?: string
          updated_at?: string | null
          visit_notes?: string | null
          visit_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      vital_signs: {
        Row: {
          blood_pressure_diastolic: number | null
          blood_pressure_systolic: number | null
          created_at: string | null
          heart_rate: number | null
          height: number | null
          id: string
          notes: string | null
          organization_id: string
          oxygen_saturation: number | null
          patient_id: string
          recorded_by: string
          respiratory_rate: number | null
          temperature: number | null
          visit_id: string | null
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          blood_pressure_diastolic?: number | null
          blood_pressure_systolic?: number | null
          created_at?: string | null
          heart_rate?: number | null
          height?: number | null
          id?: string
          notes?: string | null
          organization_id: string
          oxygen_saturation?: number | null
          patient_id: string
          recorded_by: string
          respiratory_rate?: number | null
          temperature?: number | null
          visit_id?: string | null
          weight?: number | null
        }
        Update: {
          blood_pressure_diastolic?: number | null
          blood_pressure_systolic?: number | null
          created_at?: string | null
          heart_rate?: number | null
          height?: number | null
          id?: string
          notes?: string | null
          organization_id?: string
          oxygen_saturation?: number | null
          patient_id?: string
          recorded_by?: string
          respiratory_rate?: number | null
          temperature?: number | null
          visit_id?: string | null
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vital_signs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vital_signs_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vital_signs_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_organization: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_facility_admin_of: { Args: { _org: string }; Returns: boolean }
    }
    Enums: {
      account_status: "pending" | "approved" | "rejected"
      app_role:
        | "admin"
        | "staff"
        | "facility_admin"
        | "receptionist"
        | "nurse"
        | "doctor"
        | "pharmacist"
        | "lab_tech"
        | "radiology_tech"
        | "viewer"
      gender: "male" | "female"
      notification_type:
        | "patient_transfer"
        | "lab_result"
        | "radiology_result"
        | "general"
      org_status: "pending" | "approved" | "rejected"
      organization_type:
        | "hospital"
        | "clinic"
        | "pharmacy"
        | "laboratory"
        | "health_center"
        | "medical_complex"
      queue_stage:
        | "reception"
        | "nurse"
        | "doctor"
        | "pharmacy"
        | "lab"
        | "radiology"
        | "completed"
      request_status: "pending" | "in_progress" | "completed" | "cancelled"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      account_status: ["pending", "approved", "rejected"],
      app_role: [
        "admin",
        "staff",
        "facility_admin",
        "receptionist",
        "nurse",
        "doctor",
        "pharmacist",
        "lab_tech",
        "radiology_tech",
        "viewer",
      ],
      gender: ["male", "female"],
      notification_type: [
        "patient_transfer",
        "lab_result",
        "radiology_result",
        "general",
      ],
      org_status: ["pending", "approved", "rejected"],
      organization_type: [
        "hospital",
        "clinic",
        "pharmacy",
        "laboratory",
        "health_center",
        "medical_complex",
      ],
      queue_stage: [
        "reception",
        "nurse",
        "doctor",
        "pharmacy",
        "lab",
        "radiology",
        "completed",
      ],
      request_status: ["pending", "in_progress", "completed", "cancelled"],
    },
  },
} as const
