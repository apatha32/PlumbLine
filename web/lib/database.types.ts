
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "data_quality_reports": {
                  Row: {
                    "created_at": string,"data_class": string,"id": string,"markdown": string,"report": NonNullable<Json>,"scope": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"data_class": string,"id"?: string,"markdown": string,"report": NonNullable<Json>,"scope": string
                  }
                  Update: {
                    "created_at"?: string,"data_class"?: string,"id"?: string,"markdown"?: string,"report"?: NonNullable<Json>,"scope"?: string
                  }
                  Relationships: [
                    
                  ]
                },"documents": {
                  Row: {
                    "addendum_no": number | null,"created_at": string,"generator_version": string | null,"id": string,"is_synthetic": boolean,"kind": string,"page_count": number | null,"project_id": string,"revision": string | null,"sha256": string,"source_id": string | null,"source_url": string | null,"storage_path": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "addendum_no"?: number | null,"created_at"?: string,"generator_version"?: string | null,"id"?: string,"is_synthetic"?: boolean,"kind": string,"page_count"?: number | null,"project_id": string,"revision"?: string | null,"sha256": string,"source_id"?: string | null,"source_url"?: string | null,"storage_path"?: string | null,"title": string
                  }
                  Update: {
                    "addendum_no"?: number | null,"created_at"?: string,"generator_version"?: string | null,"id"?: string,"is_synthetic"?: boolean,"kind"?: string,"page_count"?: number | null,"project_id"?: string,"revision"?: string | null,"sha256"?: string,"source_id"?: string | null,"source_url"?: string | null,"storage_path"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "documents_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "documents_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "documents_source_id_fkey"
      columns: ["source_id"]
isOneToOne: false
      referencedRelation: "sources"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "attempts": number,"created_at": string,"error": string | null,"id": number,"kind": string,"locked_at": string | null,"locked_by": string | null,"max_attempts": number,"payload": NonNullable<Json>,"run_after": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"created_at"?: string,"error"?: string | null,"id"?: never,"kind": string,"locked_at"?: string | null,"locked_by"?: string | null,"max_attempts"?: number,"payload"?: NonNullable<Json>,"run_after"?: string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"created_at"?: string,"error"?: string | null,"id"?: never,"kind"?: string,"locked_at"?: string | null,"locked_by"?: string | null,"max_attempts"?: number,"payload"?: NonNullable<Json>,"run_after"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"llm_calls": {
                  Row: {
                    "cache_creation_input_tokens": number | null,"cache_read_input_tokens": number | null,"cost_usd": number | null,"created_at": string,"error": string | null,"finished_at": string | null,"id": number,"input_tokens": number | null,"job_id": number | null,"model": string,"output_tokens": number | null,"purpose": string,"request_id": string | null,"reserved_usd": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cache_creation_input_tokens"?: number | null,"cache_read_input_tokens"?: number | null,"cost_usd"?: number | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: never,"input_tokens"?: number | null,"job_id"?: number | null,"model": string,"output_tokens"?: number | null,"purpose": string,"request_id"?: string | null,"reserved_usd": number,"status": string
                  }
                  Update: {
                    "cache_creation_input_tokens"?: number | null,"cache_read_input_tokens"?: number | null,"cost_usd"?: number | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: never,"input_tokens"?: number | null,"job_id"?: number | null,"model"?: string,"output_tokens"?: number | null,"purpose"?: string,"request_id"?: string | null,"reserved_usd"?: number,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "llm_calls_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"page_spans": {
                  Row: {
                    "boxes": NonNullable<Json>,"char_end": number,"char_start": number,"created_at": string,"id": string,"kind": string,"page_id": string,"ref_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "boxes"?: NonNullable<Json>,"char_end": number,"char_start": number,"created_at"?: string,"id"?: string,"kind": string,"page_id": string,"ref_id"?: string | null
                  }
                  Update: {
                    "boxes"?: NonNullable<Json>,"char_end"?: number,"char_start"?: number,"created_at"?: string,"id"?: string,"kind"?: string,"page_id"?: string,"ref_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "page_spans_page_id_fkey"
      columns: ["page_id"]
isOneToOne: false
      referencedRelation: "pages"
      referencedColumns: ["id"]
    }
                  ]
                },"pages": {
                  Row: {
                    "created_at": string,"document_id": string,"garbled_text_layer": boolean,"id": string,"image_height": number | null,"image_path": string | null,"image_redactions": number | null,"image_width": number | null,"method": string,"ocr_confidence": number | null,"ocr_engine": string | null,"page_no": number,"pii_redactions": number,"search": unknown,"text": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"document_id": string,"garbled_text_layer"?: boolean,"id"?: string,"image_height"?: number | null,"image_path"?: string | null,"image_redactions"?: number | null,"image_width"?: number | null,"method": string,"ocr_confidence"?: number | null,"ocr_engine"?: string | null,"page_no": number,"pii_redactions"?: number,"search"?: never,"text"?: string
                  }
                  Update: {
                    "created_at"?: string,"document_id"?: string,"garbled_text_layer"?: boolean,"id"?: string,"image_height"?: number | null,"image_path"?: string | null,"image_redactions"?: number | null,"image_width"?: number | null,"method"?: string,"ocr_confidence"?: number | null,"ocr_engine"?: string | null,"page_no"?: number,"pii_redactions"?: number,"search"?: never,"text"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pages_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "document_stats"
      referencedColumns: ["document_id"]
    },{
      foreignKeyName: "pages_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"id": string,"is_demo": boolean,"is_synthetic": boolean,"name": string,"owner_org": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"is_synthetic"?: boolean,"name": string,"owner_org"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_demo"?: boolean,"is_synthetic"?: boolean,"name"?: string,"owner_org"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"rfi_references": {
                  Row: {
                    "created_at": string,"id": string,"ref_text": string,"resolved": boolean | null,"rfi_id": string,"sheet_id": string | null,"spec_section_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"ref_text": string,"resolved"?: never,"rfi_id": string,"sheet_id"?: string | null,"spec_section_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"ref_text"?: string,"resolved"?: never,"rfi_id"?: string,"sheet_id"?: string | null,"spec_section_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rfi_references_rfi_id_fkey"
      columns: ["rfi_id"]
isOneToOne: false
      referencedRelation: "rfis"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rfi_references_sheet_id_fkey"
      columns: ["sheet_id"]
isOneToOne: false
      referencedRelation: "sheets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rfi_references_spec_section_id_fkey"
      columns: ["spec_section_id"]
isOneToOne: false
      referencedRelation: "spec_sections"
      referencedColumns: ["id"]
    }
                  ]
                },"rfis": {
                  Row: {
                    "answer": string | null,"attributes": NonNullable<Json>,"closed_at": string | null,"created_at": string,"csi_division": string | null,"duplicate_of": string | null,"generator_version": string | null,"id": string,"is_synthetic": boolean,"number": string,"opened_at": string | null,"phase": string,"project_id": string,"question": string,"responsible_party": string | null,"search": unknown,"source_document_id": string | null,"source_page": number | null,"status": string,"subject": string | null,"submitted_by": string | null,"trade": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"attributes"?: NonNullable<Json>,"closed_at"?: string | null,"created_at"?: string,"csi_division"?: string | null,"duplicate_of"?: string | null,"generator_version"?: string | null,"id"?: string,"is_synthetic"?: boolean,"number": string,"opened_at"?: string | null,"phase": string,"project_id": string,"question": string,"responsible_party"?: string | null,"search"?: never,"source_document_id"?: string | null,"source_page"?: number | null,"status": string,"subject"?: string | null,"submitted_by"?: string | null,"trade"?: string | null
                  }
                  Update: {
                    "answer"?: string | null,"attributes"?: NonNullable<Json>,"closed_at"?: string | null,"created_at"?: string,"csi_division"?: string | null,"duplicate_of"?: string | null,"generator_version"?: string | null,"id"?: string,"is_synthetic"?: boolean,"number"?: string,"opened_at"?: string | null,"phase"?: string,"project_id"?: string,"question"?: string,"responsible_party"?: string | null,"search"?: never,"source_document_id"?: string | null,"source_page"?: number | null,"status"?: string,"subject"?: string | null,"submitted_by"?: string | null,"trade"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rfis_duplicate_of_fkey"
      columns: ["duplicate_of"]
isOneToOne: false
      referencedRelation: "rfis"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rfis_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "rfis_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rfis_source_document_id_fkey"
      columns: ["source_document_id"]
isOneToOne: false
      referencedRelation: "document_stats"
      referencedColumns: ["document_id"]
    },{
      foreignKeyName: "rfis_source_document_id_fkey"
      columns: ["source_document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    }
                  ]
                },"sheets": {
                  Row: {
                    "created_at": string,"discipline": string | null,"document_id": string,"id": string,"method": string,"page_no": number,"project_id": string,"sheet_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"discipline"?: string | null,"document_id": string,"id"?: string,"method": string,"page_no": number,"project_id": string,"sheet_number"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"discipline"?: string | null,"document_id"?: string,"id"?: string,"method"?: string,"page_no"?: number,"project_id"?: string,"sheet_number"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sheets_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "document_stats"
      referencedColumns: ["document_id"]
    },{
      foreignKeyName: "sheets_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheets_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "sheets_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"sources": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"name": string,"notes": string | null,"retrieved_at": string | null,"terms_summary": string,"terms_url": string | null,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"name": string,"notes"?: string | null,"retrieved_at"?: string | null,"terms_summary": string,"terms_url"?: string | null,"url"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"name"?: string,"notes"?: string | null,"retrieved_at"?: string | null,"terms_summary"?: string,"terms_url"?: string | null,"url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"spec_sections": {
                  Row: {
                    "created_at": string,"csi_number": string,"division": string,"document_id": string,"id": string,"in_toc": boolean | null,"issues": NonNullable<Json>,"marked_pages": number,"page_end": number,"page_start": number,"project_id": string,"search": unknown,"title": string | null,"toc_pages": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"csi_number": string,"division": string,"document_id": string,"id"?: string,"in_toc"?: boolean | null,"issues"?: NonNullable<Json>,"marked_pages": number,"page_end": number,"page_start": number,"project_id": string,"search"?: never,"title"?: string | null,"toc_pages"?: number | null
                  }
                  Update: {
                    "created_at"?: string,"csi_number"?: string,"division"?: string,"document_id"?: string,"id"?: string,"in_toc"?: boolean | null,"issues"?: NonNullable<Json>,"marked_pages"?: number,"page_end"?: number,"page_start"?: number,"project_id"?: string,"search"?: never,"title"?: string | null,"toc_pages"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "spec_sections_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "document_stats"
      referencedColumns: ["document_id"]
    },{
      foreignKeyName: "spec_sections_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "documents"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "spec_sections_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "spec_sections_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "document_stats": {
                  Row: {
                    "blank": number | null,"document_id": string | null,"garbled_text_layer": number | null,"images": number | null,"ocr": number | null,"ocr_confidence": number | null,"ocr_pending": number | null,"pages": number | null,"pii_redactions": number | null,"project_id": string | null,"text_layer": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "documents_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_stats"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "documents_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["id"]
    }
                  ]
                },"llm_spend_monthly": {
                  Row: {
                    "completed_calls": number | null,"month": string | null,"open_or_unknown_calls": number | null,"spent_usd": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"project_stats": {
                  Row: {
                    "documents": number | null,"open_questions": number | null,"pages": number | null,"project_id": string | null,"questions": number | null,"references_resolved": number | null,"references_total": number | null,"sections": number | null,"sheets": number | null,"sheets_unresolved": number | null
                  }
                  ComputedFields: never
                  Insert: {
                           "documents"?: never,"open_questions"?: never,"pages"?: never,"project_id"?: string | null,"questions"?: never,"references_resolved"?: never,"references_total"?: never,"sections"?: never,"sheets"?: never,"sheets_unresolved"?: never
                         }
                        Update: {
                           "documents"?: never,"open_questions"?: never,"pages"?: never,"project_id"?: string | null,"questions"?: never,"references_resolved"?: never,"references_total"?: never,"sections"?: never,"sheets"?: never,"sheets_unresolved"?: never
                         }
                        Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "claim_job":
{ Args: { "p_kinds"?: (string)[],"p_worker": string }; Returns: {
              "attempts": number,
"created_at": string,
"error": string | null,
"id": number,
"kind": string,
"locked_at": string | null,
"locked_by": string | null,
"max_attempts": number,
"payload": NonNullable<Json>,
"run_after": string,
"status": string,
"updated_at": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "jobs"
        isOneToOne: false
        isSetofReturn: true
      } },
"finish_job":
{ Args: { "p_error"?: string,"p_id": number }; Returns: undefined
                           },
"search_kb":
{ Args: { "p_limit"?: number,"p_project"?: string,"p_scope"?: string,"q": string }; Returns: {
              "document_id": string,"id": string,"is_synthetic": boolean,"kind": string,"label": string,"page_no": number,"project_id": string,"rank": number,"snippet": string,"title": string
            }[]
                           },
"viewer_is_member":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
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
  "public": {
          Enums: {
            
          }
        }
} as const
