
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocked_dates": {
                  Row: {
                    "day": string,"photographer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"photographer_id": string
                  }
                  Update: {
                    "day"?: string,"photographer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocked_dates_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "amount_cents": number,"client_id": string,"completed_at": string | null,"created_at": string,"event_date": string,"event_type": string,"hours": number,"id": string,"location": string,"paid_at": string,"paid_out_at": string | null,"photographer_id": string,"platform_fee_cents": number,"quote_id": string,"reference": string,"start_time": string,"status": Database["public"]['Enums']["booking_status"],"stripe_charge_id": string | null,"stripe_checkout_session_id": string | null,"stripe_payment_intent_id": string | null,"stripe_transfer_id": string | null,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"client_id": string,"completed_at"?: string | null,"created_at"?: string,"event_date": string,"event_type": string,"hours": number,"id"?: string,"location"?: string,"paid_at"?: string,"paid_out_at"?: string | null,"photographer_id": string,"platform_fee_cents": number,"quote_id": string,"reference": string,"start_time": string,"status"?: Database["public"]['Enums']["booking_status"],"stripe_charge_id"?: string | null,"stripe_checkout_session_id"?: string | null,"stripe_payment_intent_id"?: string | null,"stripe_transfer_id"?: string | null,"thread_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"client_id"?: string,"completed_at"?: string | null,"created_at"?: string,"event_date"?: string,"event_type"?: string,"hours"?: number,"id"?: string,"location"?: string,"paid_at"?: string,"paid_out_at"?: string | null,"photographer_id"?: string,"platform_fee_cents"?: number,"quote_id"?: string,"reference"?: string,"start_time"?: string,"status"?: Database["public"]['Enums']["booking_status"],"stripe_charge_id"?: string | null,"stripe_checkout_session_id"?: string | null,"stripe_payment_intent_id"?: string | null,"stripe_transfer_id"?: string | null,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_quote_id_fkey"
      columns: ["quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: true
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"kind": Database["public"]['Enums']["message_kind"],"quote_id": string | null,"sender_id": string,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["message_kind"],"quote_id"?: string | null,"sender_id": string,"thread_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["message_kind"],"quote_id"?: string | null,"sender_id"?: string,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_quote_fk"
      columns: ["quote_id"]
isOneToOne: false
      referencedRelation: "quotes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"photographer_profiles": {
                  Row: {
                    "bio": string,"city": string,"created_at": string,"display_name": string,"id": string,"portrait_url": string | null,"published": boolean,"reply_time": string,"slug": string,"specialties": (string)[],"starting_rate_cents": number,"stripe_account_id": string | null,"stripe_onboarded": boolean,"years_experience": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string,"city"?: string,"created_at"?: string,"display_name": string,"id": string,"portrait_url"?: string | null,"published"?: boolean,"reply_time"?: string,"slug": string,"specialties"?: (string)[],"starting_rate_cents": number,"stripe_account_id"?: string | null,"stripe_onboarded"?: boolean,"years_experience"?: number
                  }
                  Update: {
                    "bio"?: string,"city"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"portrait_url"?: string | null,"published"?: boolean,"reply_time"?: string,"slug"?: string,"specialties"?: (string)[],"starting_rate_cents"?: number,"stripe_account_id"?: string | null,"stripe_onboarded"?: boolean,"years_experience"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "photographer_profiles_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"portfolio_items": {
                  Row: {
                    "caption": string,"category": string | null,"created_at": string,"id": string,"image_url": string,"photographer_id": string,"position": number,"storage_path": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string,"category"?: string | null,"created_at"?: string,"id"?: string,"image_url": string,"photographer_id": string,"position"?: number,"storage_path"?: string | null
                  }
                  Update: {
                    "caption"?: string,"category"?: string | null,"created_at"?: string,"id"?: string,"image_url"?: string,"photographer_id"?: string,"position"?: number,"storage_path"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "portfolio_items_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "active_mode": Database["public"]['Enums']["account_mode"],"avatar_url": string | null,"city": string,"created_at": string,"full_name": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_mode"?: Database["public"]['Enums']["account_mode"],"avatar_url"?: string | null,"city"?: string,"created_at"?: string,"full_name"?: string,"id": string
                  }
                  Update: {
                    "active_mode"?: Database["public"]['Enums']["account_mode"],"avatar_url"?: string | null,"city"?: string,"created_at"?: string,"full_name"?: string,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"quotes": {
                  Row: {
                    "amount_cents": number,"created_at": string,"event_date": string,"hours": number,"id": string,"notes": string,"photographer_id": string,"start_time": string,"status": Database["public"]['Enums']["quote_status"],"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_cents": number,"created_at"?: string,"event_date": string,"hours": number,"id"?: string,"notes"?: string,"photographer_id": string,"start_time": string,"status"?: Database["public"]['Enums']["quote_status"],"thread_id": string
                  }
                  Update: {
                    "amount_cents"?: number,"created_at"?: string,"event_date"?: string,"hours"?: number,"id"?: string,"notes"?: string,"photographer_id"?: string,"start_time"?: string,"status"?: Database["public"]['Enums']["quote_status"],"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quotes_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quotes_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "body": string,"booking_id": string,"client_id": string,"created_at": string,"id": string,"photographer_id": string,"rating": number
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string,"booking_id": string,"client_id": string,"created_at"?: string,"id"?: string,"photographer_id": string,"rating": number
                  }
                  Update: {
                    "body"?: string,"booking_id"?: string,"client_id"?: string,"created_at"?: string,"id"?: string,"photographer_id"?: string,"rating"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reviews_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"threads": {
                  Row: {
                    "client_id": string,"client_last_read_at": string,"created_at": string,"event_date": string | null,"event_type": string,"id": string,"last_message_at": string,"location": string,"photographer_id": string,"photographer_last_read_at": string,"status": Database["public"]['Enums']["thread_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"client_last_read_at"?: string,"created_at"?: string,"event_date"?: string | null,"event_type"?: string,"id"?: string,"last_message_at"?: string,"location"?: string,"photographer_id": string,"photographer_last_read_at"?: string,"status"?: Database["public"]['Enums']["thread_status"]
                  }
                  Update: {
                    "client_id"?: string,"client_last_read_at"?: string,"created_at"?: string,"event_date"?: string | null,"event_type"?: string,"id"?: string,"last_message_at"?: string,"location"?: string,"photographer_id"?: string,"photographer_last_read_at"?: string,"status"?: Database["public"]['Enums']["thread_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "threads_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "photographer_ratings": {
                  Row: {
                    "average": number | null,"count": number | null,"photographer_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "reviews_photographer_id_fkey"
      columns: ["photographer_id"]
isOneToOne: false
      referencedRelation: "photographer_profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "is_thread_participant":
{ Args: { "t": string }; Returns: boolean
                           }
          }
          Enums: {
            "account_mode": "client"|"photographer","booking_status": "paid"|"completed"|"paid_out"|"cancelled","message_kind": "text"|"quote"|"system","quote_status": "sent"|"accepted"|"superseded","thread_status": "inquiry"|"quoted"|"booked"|"closed"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_mode": ["client", "photographer"],"booking_status": ["paid", "completed", "paid_out", "cancelled"],"message_kind": ["text", "quote", "system"],"quote_status": ["sent", "accepted", "superseded"],"thread_status": ["inquiry", "quoted", "booked", "closed"]
          }
        }
} as const
