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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      beschluss_dokumente: {
        Row: {
          beschluss_id: string
          created_at: string
          hochgeladen_von: string | null
          id: string
          im_register_sichtbar: boolean
          name: string
          pfad: string
        }
        ComputedFields: never
        Insert: {
          beschluss_id: string
          created_at?: string
          hochgeladen_von?: string | null
          id?: string
          im_register_sichtbar?: boolean
          name: string
          pfad: string
        }
        Update: {
          beschluss_id?: string
          created_at?: string
          hochgeladen_von?: string | null
          id?: string
          im_register_sichtbar?: boolean
          name?: string
          pfad?: string
        }
        Relationships: [
          {
            foreignKeyName: "beschluss_dokumente_beschluss_id_fkey"
            columns: ["beschluss_id"]
            isOneToOne: false
            referencedRelation: "beschluss_register"
            referencedColumns: ["id"]
          },
        ]
      }
      beschluss_historie: {
        Row: {
          aktion: string
          beschluss_id: string
          durchgefuehrt_am: string
          durchgefuehrt_von: string | null
          id: string
          nach_status: string | null
          notizen: string | null
          von_status: string | null
          zusatz_daten: Json | null
        }
        ComputedFields: never
        Insert: {
          aktion: string
          beschluss_id: string
          durchgefuehrt_am?: string
          durchgefuehrt_von?: string | null
          id?: string
          nach_status?: string | null
          notizen?: string | null
          von_status?: string | null
          zusatz_daten?: Json | null
        }
        Update: {
          aktion?: string
          beschluss_id?: string
          durchgefuehrt_am?: string
          durchgefuehrt_von?: string | null
          id?: string
          nach_status?: string | null
          notizen?: string | null
          von_status?: string | null
          zusatz_daten?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "beschluss_historie_beschluss_id_fkey"
            columns: ["beschluss_id"]
            isOneToOne: false
            referencedRelation: "beschluss_register"
            referencedColumns: ["id"]
          },
        ]
      }
      beschluss_kategorien: {
        Row: {
          created_at: string
          farbe: string
          id: string
          name: string
          schlagwoerter: string[]
          sortierung: number
          standard_ausgeblendet: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          farbe?: string
          id?: string
          name: string
          schlagwoerter?: string[]
          sortierung?: number
          standard_ausgeblendet?: boolean
        }
        Update: {
          created_at?: string
          farbe?: string
          id?: string
          name?: string
          schlagwoerter?: string[]
          sortierung?: number
          standard_ausgeblendet?: boolean
        }
        Relationships: []
      }
      beschluss_register: {
        Row: {
          abstimmung_enthaltung: number | null
          abstimmung_ja: number | null
          abstimmung_nein: number | null
          aufgehoben_am: string | null
          aufgehoben_durch_id: string | null
          aufhebung_notiz: string | null
          beschluss_nummer: string
          beschreibung: string | null
          bestaetigt_in_sitzung_am: string | null
          betrag: number | null
          beziehung_typ: string | null
          command_decision_id: string | null
          command_decision_item_id: string | null
          created_at: string
          erstellt_am: string
          erstellt_von: string | null
          genehmigt_am: string | null
          genehmigt_von: string | null
          gueltig_bis: string | null
          hebt_auf_id: string | null
          id: string
          ist_historisch: boolean | null
          jahr: number
          kategorie_ids: string[]
          meeting_decision_id: string | null
          meeting_id: string | null
          nur_kommando: boolean
          order_id: string | null
          original_nummer: string | null
          pdf_generated_at: string | null
          pdf_url: string | null
          pruef_status: string
          status: string
          stempel_url: string | null
          titel: string
          typ: string
          unterschrift_url: string | null
          unterzeichner_funktion: string | null
          unterzeichner_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abstimmung_enthaltung?: number | null
          abstimmung_ja?: number | null
          abstimmung_nein?: number | null
          aufgehoben_am?: string | null
          aufgehoben_durch_id?: string | null
          aufhebung_notiz?: string | null
          beschluss_nummer: string
          beschreibung?: string | null
          bestaetigt_in_sitzung_am?: string | null
          betrag?: number | null
          beziehung_typ?: string | null
          command_decision_id?: string | null
          command_decision_item_id?: string | null
          created_at?: string
          erstellt_am?: string
          erstellt_von?: string | null
          genehmigt_am?: string | null
          genehmigt_von?: string | null
          gueltig_bis?: string | null
          hebt_auf_id?: string | null
          id?: string
          ist_historisch?: boolean | null
          jahr?: number
          kategorie_ids?: string[]
          meeting_decision_id?: string | null
          meeting_id?: string | null
          nur_kommando?: boolean
          order_id?: string | null
          original_nummer?: string | null
          pdf_generated_at?: string | null
          pdf_url?: string | null
          pruef_status?: string
          status?: string
          stempel_url?: string | null
          titel: string
          typ: string
          unterschrift_url?: string | null
          unterzeichner_funktion?: string | null
          unterzeichner_name?: string | null
          updated_at?: string
        }
        Update: {
          abstimmung_enthaltung?: number | null
          abstimmung_ja?: number | null
          abstimmung_nein?: number | null
          aufgehoben_am?: string | null
          aufgehoben_durch_id?: string | null
          aufhebung_notiz?: string | null
          beschluss_nummer?: string
          beschreibung?: string | null
          bestaetigt_in_sitzung_am?: string | null
          betrag?: number | null
          beziehung_typ?: string | null
          command_decision_id?: string | null
          command_decision_item_id?: string | null
          created_at?: string
          erstellt_am?: string
          erstellt_von?: string | null
          genehmigt_am?: string | null
          genehmigt_von?: string | null
          gueltig_bis?: string | null
          hebt_auf_id?: string | null
          id?: string
          ist_historisch?: boolean | null
          jahr?: number
          kategorie_ids?: string[]
          meeting_decision_id?: string | null
          meeting_id?: string | null
          nur_kommando?: boolean
          order_id?: string | null
          original_nummer?: string | null
          pdf_generated_at?: string | null
          pdf_url?: string | null
          pruef_status?: string
          status?: string
          stempel_url?: string | null
          titel?: string
          typ?: string
          unterschrift_url?: string | null
          unterzeichner_funktion?: string | null
          unterzeichner_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beschluss_register_aufgehoben_durch_id_fkey"
            columns: ["aufgehoben_durch_id"]
            isOneToOne: false
            referencedRelation: "beschluss_register"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_command_decision_id_fkey"
            columns: ["command_decision_id"]
            isOneToOne: false
            referencedRelation: "command_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_command_decision_item_id_fkey"
            columns: ["command_decision_item_id"]
            isOneToOne: false
            referencedRelation: "command_decision_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_hebt_auf_id_fkey"
            columns: ["hebt_auf_id"]
            isOneToOne: false
            referencedRelation: "beschluss_register"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_meeting_decision_id_fkey"
            columns: ["meeting_decision_id"]
            isOneToOne: false
            referencedRelation: "meeting_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beschluss_register_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_item_vote_history: {
        Row: {
          changed_at: string
          id: string
          item_id: string
          new_reason: string | null
          new_vote: string
          old_reason: string | null
          old_vote: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          item_id: string
          new_reason?: string | null
          new_vote: string
          old_reason?: string | null
          old_vote?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          item_id?: string
          new_reason?: string | null
          new_vote?: string
          old_reason?: string | null
          old_vote?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_item_vote_history_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "command_decision_items"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_item_votes: {
        Row: {
          created_at: string
          id: string
          item_id: string
          reason: string | null
          user_id: string
          vote: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          reason?: string | null
          user_id: string
          vote: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          reason?: string | null
          user_id?: string
          vote?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_item_votes_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "command_decision_items"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_item_votes_missing: {
        Row: {
          id: string
          item_id: string
          recorded_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          item_id: string
          recorded_at?: string
          user_id: string
        }
        Update: {
          id?: string
          item_id?: string
          recorded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_item_votes_missing_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "command_decision_items"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_items: {
        Row: {
          created_at: string
          decision_id: string
          description: string
          id: string
          item_number: number
          meeting_confirmed_at: string | null
          meeting_confirmed_in: string | null
          requires_decision: boolean
          status: string
          titel: string | null
          updated_at: string
          vorlage_formel: string | null
          voting_closed_at: string | null
          voting_closed_by: string | null
          voting_opened_at: string | null
          voting_override_at: string | null
          voting_override_by: string | null
          voting_override_reason: string | null
          voting_result: string | null
          voting_status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_id: string
          description: string
          id?: string
          item_number?: number
          meeting_confirmed_at?: string | null
          meeting_confirmed_in?: string | null
          requires_decision?: boolean
          status?: string
          titel?: string | null
          updated_at?: string
          vorlage_formel?: string | null
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_opened_at?: string | null
          voting_override_at?: string | null
          voting_override_by?: string | null
          voting_override_reason?: string | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Update: {
          created_at?: string
          decision_id?: string
          description?: string
          id?: string
          item_number?: number
          meeting_confirmed_at?: string | null
          meeting_confirmed_in?: string | null
          requires_decision?: boolean
          status?: string
          titel?: string | null
          updated_at?: string
          vorlage_formel?: string | null
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_opened_at?: string | null
          voting_override_at?: string | null
          voting_override_by?: string | null
          voting_override_reason?: string | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_items_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "command_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "command_decision_items_meeting_confirmed_in_fkey"
            columns: ["meeting_confirmed_in"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_vote_history: {
        Row: {
          changed_at: string
          decision_id: string
          id: string
          new_reason: string | null
          new_vote: string
          old_reason: string | null
          old_vote: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          decision_id: string
          id?: string
          new_reason?: string | null
          new_vote: string
          old_reason?: string | null
          old_vote?: string | null
          user_id: string
        }
        Update: {
          changed_at?: string
          decision_id?: string
          id?: string
          new_reason?: string | null
          new_vote?: string
          old_reason?: string | null
          old_vote?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_vote_history_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "command_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_votes: {
        Row: {
          created_at: string
          decision_id: string
          id: string
          reason: string | null
          user_id: string
          vote: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_id: string
          id?: string
          reason?: string | null
          user_id: string
          vote: string
        }
        Update: {
          created_at?: string
          decision_id?: string
          id?: string
          reason?: string | null
          user_id?: string
          vote?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_votes_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "command_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decision_votes_missing: {
        Row: {
          decision_id: string
          id: string
          recorded_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          decision_id: string
          id?: string
          recorded_at?: string
          user_id: string
        }
        Update: {
          decision_id?: string
          id?: string
          recorded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "command_decision_votes_missing_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "command_decisions"
            referencedColumns: ["id"]
          },
        ]
      }
      command_decisions: {
        Row: {
          attachment_name: string | null
          attachment_url: string | null
          created_at: string
          created_by: string
          description: string | null
          email_status: string | null
          id: string
          reference_number: string
          status: string
          submitted_at: string | null
          title: string
          updated_at: string
          voting_closed_at: string | null
          voting_closed_by: string | null
          voting_opened_at: string | null
          voting_override_at: string | null
          voting_override_by: string | null
          voting_override_reason: string | null
          voting_result: string | null
          voting_status: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          email_status?: string | null
          id?: string
          reference_number: string
          status?: string
          submitted_at?: string | null
          title: string
          updated_at?: string
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_opened_at?: string | null
          voting_override_at?: string | null
          voting_override_by?: string | null
          voting_override_reason?: string | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Update: {
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          email_status?: string | null
          id?: string
          reference_number?: string
          status?: string
          submitted_at?: string | null
          title?: string
          updated_at?: string
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_opened_at?: string | null
          voting_override_at?: string | null
          voting_override_by?: string | null
          voting_override_reason?: string | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Relationships: []
      }
      conversations: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          conversation_key: string
          created_at: string
          created_by: string
          id: string
          is_closed: boolean | null
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          conversation_key: string
          created_at?: string
          created_by: string
          id?: string
          is_closed?: boolean | null
          subject?: string | null
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          conversation_key?: string
          created_at?: string
          created_by?: string
          id?: string
          is_closed?: boolean | null
          subject?: string | null
        }
        Relationships: []
      }
      crew_rollcontainer: {
        Row: {
          active: boolean
          beschreibung: string | null
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          beschreibung?: string | null
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          beschreibung?: string | null
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      crew_vehicles: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          positions: string[]
          roco_max: number
          roco_slots: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          positions?: string[]
          roco_max?: number
          roco_slots?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          positions?: string[]
          roco_max?: number
          roco_slots?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      event_activity_log: {
        Row: {
          acting_as: string | null
          action: string
          actor_id: string | null
          area_id: string | null
          area_name: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          event_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          acting_as?: string | null
          action: string
          actor_id?: string | null
          area_id?: string | null
          area_name?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          event_id: string
          id?: string
        }
        Update: {
          acting_as?: string | null
          action?: string
          actor_id?: string | null
          area_id?: string | null
          area_name?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          event_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_activity_log_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "event_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_log_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_area_members: {
        Row: {
          area_id: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          event_id: string
          id: string
          requested_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          event_id: string
          id?: string
          requested_at?: string
          status?: string
          user_id: string
        }
        Update: {
          area_id?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          event_id?: string
          id?: string
          requested_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_area_members_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "event_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_area_members_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_area_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_area_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_area_stats: {
        Row: {
          area_id: string
          done_count: number
          event_id: string
          needs_help: boolean
          task_count: number
        }
        ComputedFields: never
        Insert: {
          area_id: string
          done_count?: number
          event_id: string
          needs_help?: boolean
          task_count?: number
        }
        Update: {
          area_id?: string
          done_count?: number
          event_id?: string
          needs_help?: boolean
          task_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "event_area_stats_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: true
            referencedRelation: "event_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_area_stats_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_areas: {
        Row: {
          confidential: boolean
          created_at: string
          created_by: string | null
          deputy_id: string | null
          event_id: string
          id: string
          name: string
          responsible_id: string | null
          show_on_posting: boolean
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidential?: boolean
          created_at?: string
          created_by?: string | null
          deputy_id?: string | null
          event_id: string
          id?: string
          name: string
          responsible_id?: string | null
          show_on_posting?: boolean
          sort_order?: number
          updated_at?: string
        }
        Update: {
          confidential?: boolean
          created_at?: string
          created_by?: string | null
          deputy_id?: string | null
          event_id?: string
          id?: string
          name?: string
          responsible_id?: string | null
          show_on_posting?: boolean
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_areas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_areas_deputy_id_fkey"
            columns: ["deputy_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_areas_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_areas_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_creator_grants: {
        Row: {
          granted_at: string
          granted_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_creator_grants_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_creator_grants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_form_templates: {
        Row: {
          adjustment: string
          adjustment_note: string | null
          categories: Json | null
          created_at: string
          created_by: string
          date_time: string
          description: string | null
          event_name: string
          id: string
          location: string
          name: string
          registration_deadline: string
          updated_at: string
          vehicles: string | null
        }
        ComputedFields: never
        Insert: {
          adjustment: string
          adjustment_note?: string | null
          categories?: Json | null
          created_at?: string
          created_by: string
          date_time: string
          description?: string | null
          event_name: string
          id?: string
          location: string
          name: string
          registration_deadline: string
          updated_at?: string
          vehicles?: string | null
        }
        Update: {
          adjustment?: string
          adjustment_note?: string | null
          categories?: Json | null
          created_at?: string
          created_by?: string
          date_time?: string
          description?: string | null
          event_name?: string
          id?: string
          location?: string
          name?: string
          registration_deadline?: string
          updated_at?: string
          vehicles?: string | null
        }
        Relationships: []
      }
      event_member_contacts: {
        Row: {
          consent_at: string | null
          created_at: string
          event_id: string
          id: string
          phone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consent_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          phone: string
          updated_at?: string
          user_id: string
        }
        Update: {
          consent_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_member_contacts_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_member_contacts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_members: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          event_id: string
          id: string
          invited_at: string
          invited_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          event_id: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          event_id?: string
          id?: string
          invited_at?: string
          invited_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_members_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_module_settings: {
        Row: {
          id: boolean
          module_visible: boolean
          notifications_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          module_visible?: boolean
          notifications_enabled?: boolean
          updated_at?: string
        }
        Update: {
          id?: boolean
          module_visible?: boolean
          notifications_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      event_need_items: {
        Row: {
          area_id: string | null
          buyer_id: string | null
          created_at: string
          created_by: string | null
          days_before: number | null
          due_date: string | null
          due_date_clamped: boolean
          event_id: string
          id: string
          notes: string | null
          quantity: number | null
          sort_order: number
          source: string | null
          status: string
          storage_location: string | null
          supplier: string | null
          unit: string | null
          updated_at: string
          what: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          buyer_id?: string | null
          created_at?: string
          created_by?: string | null
          days_before?: number | null
          due_date?: string | null
          due_date_clamped?: boolean
          event_id: string
          id?: string
          notes?: string | null
          quantity?: number | null
          sort_order?: number
          source?: string | null
          status?: string
          storage_location?: string | null
          supplier?: string | null
          unit?: string | null
          updated_at?: string
          what: string
        }
        Update: {
          area_id?: string | null
          buyer_id?: string | null
          created_at?: string
          created_by?: string | null
          days_before?: number | null
          due_date?: string | null
          due_date_clamped?: boolean
          event_id?: string
          id?: string
          notes?: string | null
          quantity?: number | null
          sort_order?: number
          source?: string | null
          status?: string
          storage_location?: string | null
          supplier?: string | null
          unit?: string | null
          updated_at?: string
          what?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_need_items_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "event_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_need_items_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_need_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_need_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participation_amount_history: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          change_reason: string | null
          changed_at: string
          changed_by: string
          event_participation_id: string
          id: string
          new_amount: number
          notification_sent: boolean | null
          notification_sent_at: string | null
          original_amount: number
          requires_approval: boolean | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          change_reason?: string | null
          changed_at?: string
          changed_by: string
          event_participation_id: string
          id?: string
          new_amount: number
          notification_sent?: boolean | null
          notification_sent_at?: string | null
          original_amount: number
          requires_approval?: boolean | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          change_reason?: string | null
          changed_at?: string
          changed_by?: string
          event_participation_id?: string
          id?: string
          new_amount?: number
          notification_sent?: boolean | null
          notification_sent_at?: string | null
          original_amount?: number
          requires_approval?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "event_participation_amount_history_event_participation_id_fkey"
            columns: ["event_participation_id"]
            isOneToOne: false
            referencedRelation: "event_participations"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participations: {
        Row: {
          amount_change_reason: string | null
          amount_confirmed: boolean | null
          amount_confirmed_at: string | null
          amount_confirmed_by: string | null
          approved_at: string | null
          approved_by: string | null
          attachment_name: string | null
          attachment_url: string | null
          confirmed_amount: number | null
          cost_mode: string | null
          created_at: string
          created_by: string
          description: string | null
          email_status: string | null
          estimated_costs: number
          event_date: string
          event_location: string | null
          event_name: string
          id: string
          max_participants: number
          min_participants: number | null
          notes: string | null
          organizer: string | null
          organizer_bank_name: string | null
          organizer_iban: string | null
          overnight_required: boolean | null
          payment_details_accepted: boolean | null
          payment_method: string | null
          payment_settled_at: string | null
          payment_settled_by: string | null
          payment_settled_externally: boolean
          payment_settled_note: string | null
          reapproved_at: string | null
          reapproved_by: string | null
          reference_number: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          requires_reapproval: boolean | null
          status: string
          submitted_at: string | null
          transport_type: string | null
          updated_at: string
          verpflegung_amount: number | null
          verpflegung_approved_at: string | null
          verpflegung_approved_by: string | null
          verpflegung_category: string | null
          verpflegung_days: number | null
          verpflegung_payment_order_id: string | null
          verpflegung_rejection_reason: string | null
          verpflegung_requested: boolean | null
          verpflegung_status: string | null
        }
        ComputedFields: never
        Insert: {
          amount_change_reason?: string | null
          amount_confirmed?: boolean | null
          amount_confirmed_at?: string | null
          amount_confirmed_by?: string | null
          approved_at?: string | null
          approved_by?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          confirmed_amount?: number | null
          cost_mode?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          email_status?: string | null
          estimated_costs?: number
          event_date: string
          event_location?: string | null
          event_name: string
          id?: string
          max_participants?: number
          min_participants?: number | null
          notes?: string | null
          organizer?: string | null
          organizer_bank_name?: string | null
          organizer_iban?: string | null
          overnight_required?: boolean | null
          payment_details_accepted?: boolean | null
          payment_method?: string | null
          payment_settled_at?: string | null
          payment_settled_by?: string | null
          payment_settled_externally?: boolean
          payment_settled_note?: string | null
          reapproved_at?: string | null
          reapproved_by?: string | null
          reference_number: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          requires_reapproval?: boolean | null
          status?: string
          submitted_at?: string | null
          transport_type?: string | null
          updated_at?: string
          verpflegung_amount?: number | null
          verpflegung_approved_at?: string | null
          verpflegung_approved_by?: string | null
          verpflegung_category?: string | null
          verpflegung_days?: number | null
          verpflegung_payment_order_id?: string | null
          verpflegung_rejection_reason?: string | null
          verpflegung_requested?: boolean | null
          verpflegung_status?: string | null
        }
        Update: {
          amount_change_reason?: string | null
          amount_confirmed?: boolean | null
          amount_confirmed_at?: string | null
          amount_confirmed_by?: string | null
          approved_at?: string | null
          approved_by?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          confirmed_amount?: number | null
          cost_mode?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          email_status?: string | null
          estimated_costs?: number
          event_date?: string
          event_location?: string | null
          event_name?: string
          id?: string
          max_participants?: number
          min_participants?: number | null
          notes?: string | null
          organizer?: string | null
          organizer_bank_name?: string | null
          organizer_iban?: string | null
          overnight_required?: boolean | null
          payment_details_accepted?: boolean | null
          payment_method?: string | null
          payment_settled_at?: string | null
          payment_settled_by?: string | null
          payment_settled_externally?: boolean
          payment_settled_note?: string | null
          reapproved_at?: string | null
          reapproved_by?: string | null
          reference_number?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          requires_reapproval?: boolean | null
          status?: string
          submitted_at?: string | null
          transport_type?: string | null
          updated_at?: string
          verpflegung_amount?: number | null
          verpflegung_approved_at?: string | null
          verpflegung_approved_by?: string | null
          verpflegung_category?: string | null
          verpflegung_days?: number | null
          verpflegung_payment_order_id?: string | null
          verpflegung_rejection_reason?: string | null
          verpflegung_requested?: boolean | null
          verpflegung_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_participations_payment_settled_by_fkey"
            columns: ["payment_settled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_photos: {
        Row: {
          created_at: string
          event_id: string
          id: string
          storage_path: string
          task_id: string | null
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          storage_path: string
          task_id?: string | null
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          storage_path?: string
          task_id?: string | null
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_photos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_photos_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_reminders: {
        Row: {
          channel: string
          created_at: string
          event_id: string
          id: string
          kind: string
          need_item_id: string | null
          recipient_id: string
          scheduled_for: string
          sent_at: string | null
          status: string
          task_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          event_id: string
          id?: string
          kind: string
          need_item_id?: string | null
          recipient_id: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          task_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          event_id?: string
          id?: string
          kind?: string
          need_item_id?: string | null
          recipient_id?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_reminders_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reminders_need_item_id_fkey"
            columns: ["need_item_id"]
            isOneToOne: false
            referencedRelation: "event_need_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reminders_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_reminders_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      event_task_helpers: {
        Row: {
          created_at: string
          created_by: string | null
          event_id: string
          id: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_id: string
          id?: string
          task_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_id?: string
          id?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_task_helpers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_task_helpers_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_task_helpers_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_task_helpers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_tasks: {
        Row: {
          area_id: string | null
          assignee_id: string | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          days_before: number | null
          due_date: string | null
          due_date_clamped: boolean
          event_id: string
          id: string
          notes: string | null
          parent_task_id: string | null
          sort_order: number
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          days_before?: number | null
          due_date?: string | null
          due_date_clamped?: boolean
          event_id: string
          id?: string
          notes?: string | null
          parent_task_id?: string | null
          sort_order?: number
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          days_before?: number | null
          due_date?: string | null
          due_date_clamped?: boolean
          event_id?: string
          id?: string
          notes?: string | null
          parent_task_id?: string | null
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_tasks_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "event_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "event_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      event_template_areas: {
        Row: {
          confidential: boolean
          id: string
          name: string
          sort_order: number
          template_id: string
        }
        ComputedFields: never
        Insert: {
          confidential?: boolean
          id?: string
          name: string
          sort_order?: number
          template_id: string
        }
        Update: {
          confidential?: boolean
          id?: string
          name?: string
          sort_order?: number
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_template_areas_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "event_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      event_template_need_items: {
        Row: {
          id: string
          notes: string | null
          quantity: number | null
          sort_order: number
          source: string | null
          template_id: string
          unit: string | null
          what: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          notes?: string | null
          quantity?: number | null
          sort_order?: number
          source?: string | null
          template_id: string
          unit?: string | null
          what: string
        }
        Update: {
          id?: string
          notes?: string | null
          quantity?: number | null
          sort_order?: number
          source?: string | null
          template_id?: string
          unit?: string | null
          what?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_template_need_items_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "event_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      event_template_tasks: {
        Row: {
          area_id: string | null
          days_before: number
          id: string
          sort_order: number
          template_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          days_before?: number
          id?: string
          sort_order?: number
          template_id: string
          title: string
        }
        Update: {
          area_id?: string | null
          days_before?: number
          id?: string
          sort_order?: number
          template_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_template_tasks_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "event_template_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_template_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "event_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      event_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string
          created_by: string
          deputy_id: string | null
          description: string | null
          ends_at: string | null
          expected_visitors: number | null
          id: string
          kind: string | null
          location: string
          name: string
          responsible_id: string
          starts_at: string
          status: string
          template_source_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          created_by?: string
          deputy_id?: string | null
          description?: string | null
          ends_at?: string | null
          expected_visitors?: number | null
          id?: string
          kind?: string | null
          location: string
          name: string
          responsible_id: string
          starts_at: string
          status?: string
          template_source_id?: string | null
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          created_by?: string
          deputy_id?: string | null
          description?: string | null
          ends_at?: string | null
          expected_visitors?: number | null
          id?: string
          kind?: string | null
          location?: string
          name?: string
          responsible_id?: string
          starts_at?: string
          status?: string
          template_source_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_deputy_id_fkey"
            columns: ["deputy_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_categories: {
        Row: {
          created_at: string
          id: string
          is_default: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean | null
          name?: string
        }
        Relationships: []
      }
      expense_report_items: {
        Row: {
          amount: number
          category_custom: string | null
          category_id: string | null
          created_at: string
          description: string
          expense_report_id: string
          id: string
          position_number: number
        }
        ComputedFields: never
        Insert: {
          amount?: number
          category_custom?: string | null
          category_id?: string | null
          created_at?: string
          description: string
          expense_report_id: string
          id?: string
          position_number: number
        }
        Update: {
          amount?: number
          category_custom?: string | null
          category_id?: string | null
          created_at?: string
          description?: string
          expense_report_id?: string
          id?: string
          position_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "expense_report_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "expense_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_report_items_expense_report_id_fkey"
            columns: ["expense_report_id"]
            isOneToOne: false
            referencedRelation: "expense_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_report_payment_orders: {
        Row: {
          amount: number
          created_at: string
          expense_report_id: string
          id: string
          payment_order_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          expense_report_id: string
          id?: string
          payment_order_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expense_report_id?: string
          id?: string
          payment_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_report_payment_orders_expense_report_id_fkey"
            columns: ["expense_report_id"]
            isOneToOne: false
            referencedRelation: "expense_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_report_payment_orders_payment_order_id_fkey"
            columns: ["payment_order_id"]
            isOneToOne: false
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_reports: {
        Row: {
          advance_amount: number
          balance_amount: number
          created_at: string
          created_by: string
          event_date_from: string
          event_date_to: string | null
          event_name: string
          id: string
          notes: string | null
          participants: string | null
          payment_order_id: string | null
          reference_number: string
          responsible_person: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_amount?: number
          balance_amount?: number
          created_at?: string
          created_by: string
          event_date_from: string
          event_date_to?: string | null
          event_name: string
          id?: string
          notes?: string | null
          participants?: string | null
          payment_order_id?: string | null
          reference_number: string
          responsible_person: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          advance_amount?: number
          balance_amount?: number
          created_at?: string
          created_by?: string
          event_date_from?: string
          event_date_to?: string | null
          event_name?: string
          id?: string
          notes?: string | null
          participants?: string | null
          payment_order_id?: string | null
          reference_number?: string
          responsible_person?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_reports_payment_order_id_fkey"
            columns: ["payment_order_id"]
            isOneToOne: false
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      function_module_permissions: {
        Row: {
          created_at: string
          function_name: string
          id: string
          module_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          function_name: string
          id?: string
          module_key: string
        }
        Update: {
          created_at?: string
          function_name?: string
          id?: string
          module_key?: string
        }
        Relationships: []
      }
      functions: {
        Row: {
          created_at: string
          id: string
          label: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          name?: string
        }
        Relationships: []
      }
      idea_categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      idea_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          idea_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          idea_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          idea_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_comments_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_image_votes: {
        Row: {
          created_at: string
          id: string
          image_id: string
          user_id: string
          vote_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          image_id: string
          user_id: string
          vote_type: string
        }
        Update: {
          created_at?: string
          id?: string
          image_id?: string
          user_id?: string
          vote_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_image_votes_image_id_fkey"
            columns: ["image_id"]
            isOneToOne: false
            referencedRelation: "idea_images"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_images: {
        Row: {
          created_at: string
          id: string
          idea_id: string
          image_url: string
          sort_order: number
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idea_id: string
          image_url: string
          sort_order?: number
          uploaded_by: string
        }
        Update: {
          created_at?: string
          id?: string
          idea_id?: string
          image_url?: string
          sort_order?: number
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_images_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_poll_votes: {
        Row: {
          created_at: string
          id: string
          option_index: number
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          option_index: number
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          option_index?: number
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "idea_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_polls: {
        Row: {
          created_at: string
          created_by: string
          id: string
          idea_id: string
          options: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          idea_id: string
          options?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          idea_id?: string
          options?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "idea_polls_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: true
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_reads: {
        Row: {
          id: string
          idea_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          idea_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          idea_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_reads_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_vote_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          idea_id: string
          new_vote: string | null
          previous_vote: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          idea_id: string
          new_vote?: string | null
          previous_vote?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          idea_id?: string
          new_vote?: string | null
          previous_vote?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_vote_logs_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_votes: {
        Row: {
          created_at: string
          id: string
          idea_id: string
          user_id: string
          vote_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idea_id: string
          user_id: string
          vote_type: string
        }
        Update: {
          created_at?: string
          id?: string
          idea_id?: string
          user_id?: string
          vote_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_votes_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      ideas: {
        Row: {
          category: string
          created_at: string
          created_by: string
          deadline_notification_sent: boolean | null
          description: string | null
          id: string
          image_url: string | null
          status: string
          title: string
          updated_at: string
          voting_deadline: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by: string
          deadline_notification_sent?: boolean | null
          description?: string | null
          id?: string
          image_url?: string | null
          status?: string
          title: string
          updated_at?: string
          voting_deadline?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string
          deadline_notification_sent?: boolean | null
          description?: string | null
          id?: string
          image_url?: string | null
          status?: string
          title?: string
          updated_at?: string
          voting_deadline?: string | null
        }
        Relationships: []
      }
      meeting_agenda_item_attachments: {
        Row: {
          agenda_item_id: string
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          mime_type: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          agenda_item_id: string
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          mime_type: string
          uploaded_by: string
        }
        Update: {
          agenda_item_id?: string
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          mime_type?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_agenda_item_attachments_agenda_item_id_fkey"
            columns: ["agenda_item_id"]
            isOneToOne: false
            referencedRelation: "meeting_agenda_items"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_agenda_items: {
        Row: {
          category: string | null
          created_at: string
          decision_required: boolean | null
          deferred_from_meeting_id: string | null
          deferred_reason: string | null
          deferred_to_meeting_id: string | null
          description: string | null
          discussion_notes: string | null
          for_profile_id: string | null
          id: string
          is_fixed_item: boolean
          is_mandatory: boolean
          meeting_id: string
          priority: string | null
          requires_decision: boolean | null
          sort_order: number
          status: Database["public"]["Enums"]["agenda_item_status"]
          submitted_by: string
          submitted_by_name: string | null
          title: string
          traffic_light: string | null
          updated_at: string
          vorlage_formel: string | null
          vorlage_text: string | null
          vorlage_titel: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          decision_required?: boolean | null
          deferred_from_meeting_id?: string | null
          deferred_reason?: string | null
          deferred_to_meeting_id?: string | null
          description?: string | null
          discussion_notes?: string | null
          for_profile_id?: string | null
          id?: string
          is_fixed_item?: boolean
          is_mandatory?: boolean
          meeting_id: string
          priority?: string | null
          requires_decision?: boolean | null
          sort_order?: number
          status?: Database["public"]["Enums"]["agenda_item_status"]
          submitted_by: string
          submitted_by_name?: string | null
          title: string
          traffic_light?: string | null
          updated_at?: string
          vorlage_formel?: string | null
          vorlage_text?: string | null
          vorlage_titel?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          decision_required?: boolean | null
          deferred_from_meeting_id?: string | null
          deferred_reason?: string | null
          deferred_to_meeting_id?: string | null
          description?: string | null
          discussion_notes?: string | null
          for_profile_id?: string | null
          id?: string
          is_fixed_item?: boolean
          is_mandatory?: boolean
          meeting_id?: string
          priority?: string | null
          requires_decision?: boolean | null
          sort_order?: number
          status?: Database["public"]["Enums"]["agenda_item_status"]
          submitted_by?: string
          submitted_by_name?: string | null
          title?: string
          traffic_light?: string | null
          updated_at?: string
          vorlage_formel?: string | null
          vorlage_text?: string | null
          vorlage_titel?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meeting_agenda_items_deferred_from_meeting_id_fkey"
            columns: ["deferred_from_meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_agenda_items_deferred_to_meeting_id_fkey"
            columns: ["deferred_to_meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_agenda_items_for_profile_id_fkey"
            columns: ["for_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_agenda_items_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_attendance: {
        Row: {
          function_name: string | null
          id: string
          is_voting_member: boolean
          meeting_id: string
          notes: string | null
          profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          substitute_for: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          function_name?: string | null
          id?: string
          is_voting_member?: boolean
          meeting_id: string
          notes?: string | null
          profile_id: string
          status?: Database["public"]["Enums"]["attendance_status"]
          substitute_for?: string | null
          updated_at?: string
        }
        Update: {
          function_name?: string | null
          id?: string
          is_voting_member?: boolean
          meeting_id?: string
          notes?: string | null
          profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          substitute_for?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_attendance_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_attendance_substitute_for_fkey"
            columns: ["substitute_for"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_decision_votes: {
        Row: {
          decision_id: string
          id: string
          profile_id: string
          vote: string
          voted_at: string
        }
        ComputedFields: never
        Insert: {
          decision_id: string
          id?: string
          profile_id: string
          vote: string
          voted_at?: string
        }
        Update: {
          decision_id?: string
          id?: string
          profile_id?: string
          vote?: string
          voted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_decision_votes_decision_id_fkey"
            columns: ["decision_id"]
            isOneToOne: false
            referencedRelation: "meeting_decisions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decision_votes_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_decisions: {
        Row: {
          command_decision_item_id: string | null
          created_at: string
          decided_at: string
          decision_number: string | null
          decision_text: string
          gueltig_bis: string | null
          hebt_auf_id: string | null
          id: string
          is_in_register: boolean | null
          meeting_id: string
          order_id: string | null
          recused_members: string[] | null
          register_added_at: string | null
          result: string | null
          source: string | null
          titel: string | null
          votes_abstain: number
          votes_against: number
          votes_for: number
        }
        ComputedFields: never
        Insert: {
          command_decision_item_id?: string | null
          created_at?: string
          decided_at?: string
          decision_number?: string | null
          decision_text: string
          gueltig_bis?: string | null
          hebt_auf_id?: string | null
          id?: string
          is_in_register?: boolean | null
          meeting_id: string
          order_id?: string | null
          recused_members?: string[] | null
          register_added_at?: string | null
          result?: string | null
          source?: string | null
          titel?: string | null
          votes_abstain?: number
          votes_against?: number
          votes_for?: number
        }
        Update: {
          command_decision_item_id?: string | null
          created_at?: string
          decided_at?: string
          decision_number?: string | null
          decision_text?: string
          gueltig_bis?: string | null
          hebt_auf_id?: string | null
          id?: string
          is_in_register?: boolean | null
          meeting_id?: string
          order_id?: string | null
          recused_members?: string[] | null
          register_added_at?: string | null
          result?: string | null
          source?: string | null
          titel?: string | null
          votes_abstain?: number
          votes_against?: number
          votes_for?: number
        }
        Relationships: [
          {
            foreignKeyName: "meeting_decisions_command_decision_item_id_fkey"
            columns: ["command_decision_item_id"]
            isOneToOne: false
            referencedRelation: "command_decision_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decisions_hebt_auf_id_fkey"
            columns: ["hebt_auf_id"]
            isOneToOne: false
            referencedRelation: "beschluss_register"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decisions_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meeting_decisions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_fixed_agenda_items: {
        Row: {
          created_at: string
          id: string
          is_mandatory: boolean | null
          meeting_type: string | null
          sort_order: number
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_mandatory?: boolean | null
          meeting_type?: string | null
          sort_order: number
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          is_mandatory?: boolean | null
          meeting_type?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      meetings: {
        Row: {
          closed_at: string | null
          created_at: string
          created_by: string
          entry_deadline_hours: number
          id: string
          is_quorate: boolean | null
          kdt_present: boolean | null
          location: string
          meeting_number: string
          meeting_type: Database["public"]["Enums"]["meeting_type"]
          next_meeting_date: string | null
          next_meeting_location: string | null
          next_meeting_time: string | null
          protocol_generated_at: string | null
          protocol_sent_at: string | null
          scheduled_date: string
          scheduled_time: string
          started_at: string | null
          status: Database["public"]["Enums"]["meeting_status"]
          timer_duration_seconds: number | null
          timer_pause_count: number
          timer_started_at: string | null
          title: string | null
          updated_at: string
          voting_members_present: number | null
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          created_by: string
          entry_deadline_hours?: number
          id?: string
          is_quorate?: boolean | null
          kdt_present?: boolean | null
          location?: string
          meeting_number: string
          meeting_type: Database["public"]["Enums"]["meeting_type"]
          next_meeting_date?: string | null
          next_meeting_location?: string | null
          next_meeting_time?: string | null
          protocol_generated_at?: string | null
          protocol_sent_at?: string | null
          scheduled_date: string
          scheduled_time?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["meeting_status"]
          timer_duration_seconds?: number | null
          timer_pause_count?: number
          timer_started_at?: string | null
          title?: string | null
          updated_at?: string
          voting_members_present?: number | null
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          created_by?: string
          entry_deadline_hours?: number
          id?: string
          is_quorate?: boolean | null
          kdt_present?: boolean | null
          location?: string
          meeting_number?: string
          meeting_type?: Database["public"]["Enums"]["meeting_type"]
          next_meeting_date?: string | null
          next_meeting_location?: string | null
          next_meeting_time?: string | null
          protocol_generated_at?: string | null
          protocol_sent_at?: string | null
          scheduled_date?: string
          scheduled_time?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["meeting_status"]
          timer_duration_seconds?: number | null
          timer_pause_count?: number
          timer_started_at?: string | null
          title?: string | null
          updated_at?: string
          voting_members_present?: number | null
        }
        Relationships: []
      }
      min_order_value_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          reason: string
          rejection_reason: string | null
          requested_by: string
          status: string
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason: string
          rejection_reason?: string | null
          requested_by: string
          status?: string
          supplier_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason?: string
          rejection_reason?: string | null
          requested_by?: string
          status?: string
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "min_order_value_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "min_order_value_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "min_order_value_requests_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      module_permissions: {
        Row: {
          created_at: string
          has_access: boolean
          id: string
          module_key: string
          module_label: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          has_access?: boolean
          id?: string
          module_key: string
          module_label: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          has_access?: boolean
          id?: string
          module_key?: string
          module_label?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          idea_id: string | null
          is_read: boolean
          is_reply: boolean | null
          message: string
          notification_type: string | null
          order_id: string | null
          original_recipients: string[] | null
          sender_id: string | null
          step_id: string | null
          subject: string | null
          task_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          idea_id?: string | null
          is_read?: boolean
          is_reply?: boolean | null
          message: string
          notification_type?: string | null
          order_id?: string | null
          original_recipients?: string[] | null
          sender_id?: string | null
          step_id?: string | null
          subject?: string | null
          task_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          idea_id?: string | null
          is_read?: boolean
          is_reply?: boolean | null
          message?: string
          notification_type?: string | null
          order_id?: string | null
          original_recipients?: string[] | null
          sender_id?: string | null
          step_id?: string | null
          subject?: string | null
          task_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_idea_id_fkey"
            columns: ["idea_id"]
            isOneToOne: false
            referencedRelation: "ideas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "task_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_attachments: {
        Row: {
          created_at: string
          file_name: string
          file_path: string
          file_size: number
          id: string
          mime_type: string
          order_id: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          file_name: string
          file_path: string
          file_size: number
          id?: string
          mime_type: string
          order_id: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          mime_type?: string
          order_id?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_attachments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_clarifications: {
        Row: {
          author_name: string
          created_at: string
          created_by: string
          id: string
          note: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          created_at?: string
          created_by: string
          id?: string
          note: string
          order_id: string
        }
        Update: {
          author_name?: string
          created_at?: string
          created_by?: string
          id?: string
          note?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_clarifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_history: {
        Row: {
          action: string
          comment: string | null
          created_at: string
          email_status: Database["public"]["Enums"]["email_status"] | null
          id: string
          new_status: Database["public"]["Enums"]["order_status"]
          old_status: Database["public"]["Enums"]["order_status"] | null
          order_id: string
          performed_by: string
        }
        ComputedFields: never
        Insert: {
          action: string
          comment?: string | null
          created_at?: string
          email_status?: Database["public"]["Enums"]["email_status"] | null
          id?: string
          new_status: Database["public"]["Enums"]["order_status"]
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id: string
          performed_by: string
        }
        Update: {
          action?: string
          comment?: string | null
          created_at?: string
          email_status?: Database["public"]["Enums"]["email_status"] | null
          id?: string
          new_status?: Database["public"]["Enums"]["order_status"]
          old_status?: Database["public"]["Enums"]["order_status"] | null
          order_id?: string
          performed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_history_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_vote_history: {
        Row: {
          changed_at: string
          id: string
          new_reason: string | null
          new_vote: string
          old_reason: string | null
          old_vote: string | null
          order_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          new_reason?: string | null
          new_vote: string
          old_reason?: string | null
          old_vote?: string | null
          order_id: string
          user_id: string
        }
        Update: {
          changed_at?: string
          id?: string
          new_reason?: string | null
          new_vote?: string
          old_reason?: string | null
          old_vote?: string | null
          order_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_vote_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_vote_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_votes: {
        Row: {
          created_at: string
          id: string
          order_id: string
          reason: string | null
          user_id: string
          vote: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          reason?: string | null
          user_id: string
          vote: string
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          reason?: string | null
          user_id?: string
          vote?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_votes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_votes_missing: {
        Row: {
          id: string
          order_id: string
          recorded_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          order_id: string
          recorded_at?: string
          user_id: string
        }
        Update: {
          id?: string
          order_id?: string
          recorded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_votes_missing_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_votes_missing_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount: number
          archived_at: string | null
          archived_by: string | null
          bereichsleiter_approved_at: string | null
          bereichsleiter_id: string | null
          created_at: string
          created_by: string
          description: string | null
          escalation_extended_at: string | null
          escalation_extended_by: string | null
          escalation_extended_until: string | null
          escalation_extension_reason: string | null
          id: string
          invoice_to: string | null
          is_archived: boolean
          kassier_bestellt: boolean | null
          kassier_bestellt_at: string | null
          kassier_bestellt_by: string | null
          kommandant_approved_at: string | null
          kommandant_id: string | null
          kommandomitglied_approved_at: string | null
          kommandomitglied_override_at: string | null
          kommandomitglied_override_by: string | null
          kommandomitglied_override_reason: string | null
          order_executed: boolean | null
          order_executed_at: string | null
          order_executed_by: string | null
          order_received: boolean | null
          order_received_at: string | null
          order_received_by: string | null
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          requires_kommandant_approval: boolean
          requires_kommandomitglied_approval: boolean
          reset_at: string | null
          reset_by: string | null
          reset_reason: string | null
          status: Database["public"]["Enums"]["order_status"]
          submitted_at: string | null
          supplier_id: string | null
          title: string
          updated_at: string
          voting_closed_at: string | null
          voting_closed_by: string | null
          voting_last_reminder_at: string | null
          voting_opened_at: string | null
          voting_reminder_count: number | null
          voting_result: string | null
          voting_status: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          archived_at?: string | null
          archived_by?: string | null
          bereichsleiter_approved_at?: string | null
          bereichsleiter_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          escalation_extended_at?: string | null
          escalation_extended_by?: string | null
          escalation_extended_until?: string | null
          escalation_extension_reason?: string | null
          id?: string
          invoice_to?: string | null
          is_archived?: boolean
          kassier_bestellt?: boolean | null
          kassier_bestellt_at?: string | null
          kassier_bestellt_by?: string | null
          kommandant_approved_at?: string | null
          kommandant_id?: string | null
          kommandomitglied_approved_at?: string | null
          kommandomitglied_override_at?: string | null
          kommandomitglied_override_by?: string | null
          kommandomitglied_override_reason?: string | null
          order_executed?: boolean | null
          order_executed_at?: string | null
          order_executed_by?: string | null
          order_received?: boolean | null
          order_received_at?: string | null
          order_received_by?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          requires_kommandant_approval?: boolean
          requires_kommandomitglied_approval?: boolean
          reset_at?: string | null
          reset_by?: string | null
          reset_reason?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          submitted_at?: string | null
          supplier_id?: string | null
          title: string
          updated_at?: string
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_last_reminder_at?: string | null
          voting_opened_at?: string | null
          voting_reminder_count?: number | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Update: {
          amount?: number
          archived_at?: string | null
          archived_by?: string | null
          bereichsleiter_approved_at?: string | null
          bereichsleiter_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          escalation_extended_at?: string | null
          escalation_extended_by?: string | null
          escalation_extended_until?: string | null
          escalation_extension_reason?: string | null
          id?: string
          invoice_to?: string | null
          is_archived?: boolean
          kassier_bestellt?: boolean | null
          kassier_bestellt_at?: string | null
          kassier_bestellt_by?: string | null
          kommandant_approved_at?: string | null
          kommandant_id?: string | null
          kommandomitglied_approved_at?: string | null
          kommandomitglied_override_at?: string | null
          kommandomitglied_override_by?: string | null
          kommandomitglied_override_reason?: string | null
          order_executed?: boolean | null
          order_executed_at?: string | null
          order_executed_by?: string | null
          order_received?: boolean | null
          order_received_at?: string | null
          order_received_by?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          requires_kommandant_approval?: boolean
          requires_kommandomitglied_approval?: boolean
          reset_at?: string | null
          reset_by?: string | null
          reset_reason?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          submitted_at?: string | null
          supplier_id?: string | null
          title?: string
          updated_at?: string
          voting_closed_at?: string | null
          voting_closed_by?: string | null
          voting_last_reminder_at?: string | null
          voting_opened_at?: string | null
          voting_reminder_count?: number | null
          voting_result?: string | null
          voting_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_bereichsleiter_id_fkey"
            columns: ["bereichsleiter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_kommandant_id_fkey"
            columns: ["kommandant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_kommandomitglied_override_by_fkey"
            columns: ["kommandomitglied_override_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_rejected_by_fkey"
            columns: ["rejected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_voting_closed_by_fkey"
            columns: ["voting_closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_orders: {
        Row: {
          advance_reminder_sent_at: string | null
          amount: number
          approved_at: string | null
          approved_by: string | null
          attachment_name: string | null
          attachment_url: string | null
          created_at: string
          created_by: string
          email_status: string | null
          id: string
          is_advance: boolean
          is_direct_to_organizer: boolean | null
          is_verpflegung: boolean
          linked_event_participation_id: string | null
          no_expense_report_required: boolean | null
          notes: string | null
          order_id: string | null
          paid_at: string | null
          paid_by: string | null
          payment_method: string
          purpose: string
          recipient_iban: string | null
          recipient_name: string
          reference_number: string
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          status: string
          submitted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_reminder_sent_at?: string | null
          amount: number
          approved_at?: string | null
          approved_by?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          created_by: string
          email_status?: string | null
          id?: string
          is_advance?: boolean
          is_direct_to_organizer?: boolean | null
          is_verpflegung?: boolean
          linked_event_participation_id?: string | null
          no_expense_report_required?: boolean | null
          notes?: string | null
          order_id?: string | null
          paid_at?: string | null
          paid_by?: string | null
          payment_method: string
          purpose: string
          recipient_iban?: string | null
          recipient_name: string
          reference_number: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Update: {
          advance_reminder_sent_at?: string | null
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          created_at?: string
          created_by?: string
          email_status?: string | null
          id?: string
          is_advance?: boolean
          is_direct_to_organizer?: boolean | null
          is_verpflegung?: boolean
          linked_event_participation_id?: string | null
          no_expense_report_required?: boolean | null
          notes?: string | null
          order_id?: string | null
          paid_at?: string | null
          paid_by?: string | null
          payment_method?: string
          purpose?: string
          recipient_iban?: string | null
          recipient_name?: string
          reference_number?: string
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          status?: string
          submitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_orders_linked_event_participation_id_fkey"
            columns: ["linked_event_participation_id"]
            isOneToOne: false
            referencedRelation: "event_participations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_reports: {
        Row: {
          admin_notes: string | null
          assigned_to: string | null
          browser_info: string | null
          console_logs: string | null
          created_at: string
          created_by: string | null
          description: string
          id: string
          page_url: string | null
          priority: string
          resolved_at: string | null
          resolved_by: string | null
          screenshot_url: string | null
          status: string
          tester_feedback: string | null
          tester_feedback_at: string | null
          tester_feedback_result: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          assigned_to?: string | null
          browser_info?: string | null
          console_logs?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          page_url?: string | null
          priority?: string
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_url?: string | null
          status?: string
          tester_feedback?: string | null
          tester_feedback_at?: string | null
          tester_feedback_result?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          assigned_to?: string | null
          browser_info?: string | null
          console_logs?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          page_url?: string | null
          priority?: string
          resolved_at?: string | null
          resolved_by?: string | null
          screenshot_url?: string | null
          status?: string
          tester_feedback?: string | null
          tester_feedback_at?: string | null
          tester_feedback_result?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_reports_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          absence_reason: string | null
          absent_until: string | null
          access_level: string
          created_at: string
          default_bereichsleiter_id: string | null
          email: string
          full_name: string
          functions: string[] | null
          home_page: string
          id: string
          is_absent: boolean | null
          is_active: boolean
          is_instructor: boolean | null
          menu_favorites: string[] | null
          role: Database["public"]["Enums"]["user_role"]
          substitute_id: string | null
          todo_notifications: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          absence_reason?: string | null
          absent_until?: string | null
          access_level?: string
          created_at?: string
          default_bereichsleiter_id?: string | null
          email: string
          full_name?: string
          functions?: string[] | null
          home_page?: string
          id: string
          is_absent?: boolean | null
          is_active?: boolean
          is_instructor?: boolean | null
          menu_favorites?: string[] | null
          role?: Database["public"]["Enums"]["user_role"]
          substitute_id?: string | null
          todo_notifications?: Json | null
          updated_at?: string
        }
        Update: {
          absence_reason?: string | null
          absent_until?: string | null
          access_level?: string
          created_at?: string
          default_bereichsleiter_id?: string | null
          email?: string
          full_name?: string
          functions?: string[] | null
          home_page?: string
          id?: string
          is_absent?: boolean | null
          is_active?: boolean
          is_instructor?: boolean | null
          menu_favorites?: string[] | null
          role?: Database["public"]["Enums"]["user_role"]
          substitute_id?: string | null
          todo_notifications?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_bereichsleiter_id_fkey"
            columns: ["default_bereichsleiter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_substitute_id_fkey"
            columns: ["substitute_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      registration_settings: {
        Row: {
          allowed_domain: string
          auto_approve_registration: boolean
          created_at: string | null
          id: string
          require_email_confirmation: boolean
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          allowed_domain?: string
          auto_approve_registration?: boolean
          created_at?: string | null
          id?: string
          require_email_confirmation?: boolean
          updated_at?: string | null
        }
        Update: {
          allowed_domain?: string
          auto_approve_registration?: boolean
          created_at?: string | null
          id?: string
          require_email_confirmation?: boolean
          updated_at?: string | null
        }
        Relationships: []
      }
      rental_contracts: {
        Row: {
          additional_costs: number | null
          additional_costs_reason: string | null
          condition_pickup: string | null
          condition_return: string | null
          contract_number: string
          created_at: string
          created_by: string | null
          custom_price: number | null
          customer_address: string
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          damage_notes: string | null
          delivery_cost: number
          has_custom_price: boolean | null
          id: string
          includes_delivery: boolean
          is_sponsor: boolean
          items: NonNullable<Json>
          pdf_url: string | null
          rental_end: string
          rental_start: string
          returned_at: string | null
          status: string
          subtotal: number
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_costs?: number | null
          additional_costs_reason?: string | null
          condition_pickup?: string | null
          condition_return?: string | null
          contract_number: string
          created_at?: string
          created_by?: string | null
          custom_price?: number | null
          customer_address: string
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          damage_notes?: string | null
          delivery_cost?: number
          has_custom_price?: boolean | null
          id?: string
          includes_delivery?: boolean
          is_sponsor?: boolean
          items?: NonNullable<Json>
          pdf_url?: string | null
          rental_end: string
          rental_start: string
          returned_at?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          additional_costs?: number | null
          additional_costs_reason?: string | null
          condition_pickup?: string | null
          condition_return?: string | null
          contract_number?: string
          created_at?: string
          created_by?: string | null
          custom_price?: number | null
          customer_address?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          damage_notes?: string | null
          delivery_cost?: number
          has_custom_price?: boolean | null
          id?: string
          includes_delivery?: boolean
          is_sponsor?: boolean
          items?: NonNullable<Json>
          pdf_url?: string | null
          rental_end?: string
          rental_start?: string
          returned_at?: string | null
          status?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      rental_items: {
        Row: {
          condition_notes: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_single_item: boolean
          item_type: string
          name: string
          price_2days: number
          price_3days: number
          price_day: number | null
          price_short: number | null
          price_week: number | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          condition_notes?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_single_item?: boolean
          item_type?: string
          name: string
          price_2days?: number
          price_3days?: number
          price_day?: number | null
          price_short?: number | null
          price_week?: number | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          condition_notes?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_single_item?: boolean
          item_type?: string
          name?: string
          price_2days?: number
          price_3days?: number
          price_day?: number | null
          price_short?: number | null
          price_week?: number | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      supplier_contacts: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          position: string | null
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          position?: string | null
          supplier_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          position?: string | null
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_contacts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_documents: {
        Row: {
          created_at: string
          description: string | null
          document_type: string | null
          file_name: string
          file_path: string
          file_size: number
          id: string
          mime_type: string
          supplier_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          document_type?: string | null
          file_name: string
          file_path: string
          file_size: number
          id?: string
          mime_type: string
          supplier_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          document_type?: string | null
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          mime_type?: string
          supplier_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_documents_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          assigned_bereichsleiter_id: string | null
          created_at: string
          created_by: string | null
          customer_number: string | null
          discount_percent: number | null
          id: string
          is_approved: boolean
          link: string | null
          minimum_order_value: number | null
          name: string
          offered_articles: string | null
          order_days: string[] | null
          order_email: string | null
          order_methods: string[] | null
          order_phone: string | null
          password: string | null
          payment_terms: string | null
          special_conditions: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          assigned_bereichsleiter_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_number?: string | null
          discount_percent?: number | null
          id?: string
          is_approved?: boolean
          link?: string | null
          minimum_order_value?: number | null
          name: string
          offered_articles?: string | null
          order_days?: string[] | null
          order_email?: string | null
          order_methods?: string[] | null
          order_phone?: string | null
          password?: string | null
          payment_terms?: string | null
          special_conditions?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          assigned_bereichsleiter_id?: string | null
          created_at?: string
          created_by?: string | null
          customer_number?: string | null
          discount_percent?: number | null
          id?: string
          is_approved?: boolean
          link?: string | null
          minimum_order_value?: number | null
          name?: string
          offered_articles?: string | null
          order_days?: string[] | null
          order_email?: string | null
          order_methods?: string[] | null
          order_phone?: string | null
          password?: string | null
          payment_terms?: string | null
          special_conditions?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_steps: {
        Row: {
          assigned_to: string | null
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          sort_order: number
          task_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          task_id: string
          title: string
        }
        Update: {
          assigned_to?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          task_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          category: string | null
          created_at: string
          created_by: string
          depends_on: string | null
          description: string | null
          end_date: string
          id: string
          is_recurring: boolean
          parent_task_id: string | null
          priority: string
          progress: number
          recurrence_interval: number | null
          recurrence_type: Database["public"]["Enums"]["recurrence_type"] | null
          start_date: string
          status: string
          title: string
          updated_at: string
          visible_to_all: boolean
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category?: string | null
          created_at?: string
          created_by: string
          depends_on?: string | null
          description?: string | null
          end_date: string
          id?: string
          is_recurring?: boolean
          parent_task_id?: string | null
          priority?: string
          progress?: number
          recurrence_interval?: number | null
          recurrence_type?:
            | Database["public"]["Enums"]["recurrence_type"]
            | null
          start_date: string
          status?: string
          title: string
          updated_at?: string
          visible_to_all?: boolean
        }
        Update: {
          assigned_to?: string | null
          category?: string | null
          created_at?: string
          created_by?: string
          depends_on?: string | null
          description?: string | null
          end_date?: string
          id?: string
          is_recurring?: boolean
          parent_task_id?: string | null
          priority?: string
          progress?: number
          recurrence_interval?: number | null
          recurrence_type?:
            | Database["public"]["Enums"]["recurrence_type"]
            | null
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
          visible_to_all?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "tasks_depends_on_fkey"
            columns: ["depends_on"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_parent_task_id_fkey"
            columns: ["parent_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_favorites: {
        Row: {
          created_at: string
          id: string
          item_id: string
          item_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          item_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          item_type?: string
          user_id?: string
        }
        Relationships: []
      }
      todo_group_shares: {
        Row: {
          created_at: string
          group_id: string
          id: string
          permission: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          permission?: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          permission?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_group_shares_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "todo_list_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_list_groups: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      todo_list_shares: {
        Row: {
          created_at: string
          id: string
          list_id: string
          permission: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          list_id: string
          permission?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          list_id?: string
          permission?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_list_shares_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "todo_lists"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_lists: {
        Row: {
          color: string | null
          created_at: string
          created_by: string
          group_id: string | null
          icon: string | null
          id: string
          is_smart_list: boolean
          name: string
          show_completed: boolean
          smart_list_type: string | null
          sort_by: string
          sort_direction: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          created_by: string
          group_id?: string | null
          icon?: string | null
          id?: string
          is_smart_list?: boolean
          name: string
          show_completed?: boolean
          smart_list_type?: string | null
          sort_by?: string
          sort_direction?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          created_by?: string
          group_id?: string | null
          icon?: string | null
          id?: string
          is_smart_list?: boolean
          name?: string
          show_completed?: boolean
          smart_list_type?: string | null
          sort_by?: string
          sort_direction?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_lists_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "todo_list_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_tags: {
        Row: {
          color: string
          created_at: string
          created_by: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by: string
          id?: string
          name: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      todo_task_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_read: boolean
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_read?: boolean
          task_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_read?: boolean
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "todo_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_task_shares: {
        Row: {
          created_at: string
          id: string
          permission: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission?: string
          task_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          permission?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_task_shares_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "todo_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_task_steps: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          is_completed: boolean
          sort_order: number
          task_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          sort_order?: number
          task_id: string
          title: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          sort_order?: number
          task_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_task_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "todo_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_task_tags: {
        Row: {
          created_at: string
          id: string
          tag_id: string
          task_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          tag_id: string
          task_id: string
        }
        Update: {
          created_at?: string
          id?: string
          tag_id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_task_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "todo_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_task_tags_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "todo_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      todo_tasks: {
        Row: {
          agenda_item_id: string | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_to: string | null
          attachment_name: string | null
          attachment_url: string | null
          change_history: Json | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          deleted_at: string | null
          due_date: string | null
          due_date_changed_at: string | null
          due_date_changed_by: string | null
          due_time: string | null
          id: string
          is_completed: boolean
          is_deleted: boolean
          is_important: boolean
          is_in_my_day: boolean
          list_id: string | null
          meeting_id: string | null
          my_day_date: string | null
          notes: string | null
          notes_updated_at: string | null
          notes_updated_by: string | null
          priority: number | null
          recurrence_end_date: string | null
          recurrence_interval: number | null
          recurrence_type: string | null
          reminder_at: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agenda_item_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          change_history?: Json | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          due_date?: string | null
          due_date_changed_at?: string | null
          due_date_changed_by?: string | null
          due_time?: string | null
          id?: string
          is_completed?: boolean
          is_deleted?: boolean
          is_important?: boolean
          is_in_my_day?: boolean
          list_id?: string | null
          meeting_id?: string | null
          my_day_date?: string | null
          notes?: string | null
          notes_updated_at?: string | null
          notes_updated_by?: string | null
          priority?: number | null
          recurrence_end_date?: string | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          reminder_at?: string | null
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          agenda_item_id?: string | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to?: string | null
          attachment_name?: string | null
          attachment_url?: string | null
          change_history?: Json | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          due_date?: string | null
          due_date_changed_at?: string | null
          due_date_changed_by?: string | null
          due_time?: string | null
          id?: string
          is_completed?: boolean
          is_deleted?: boolean
          is_important?: boolean
          is_in_my_day?: boolean
          list_id?: string | null
          meeting_id?: string | null
          my_day_date?: string | null
          notes?: string | null
          notes_updated_at?: string | null
          notes_updated_by?: string | null
          priority?: number | null
          recurrence_end_date?: string | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          reminder_at?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_tasks_agenda_item_id_fkey"
            columns: ["agenda_item_id"]
            isOneToOne: false
            referencedRelation: "meeting_agenda_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_tasks_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "todo_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_tasks_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "meetings"
            referencedColumns: ["id"]
          },
        ]
      }
      training_categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      training_plan_display_settings: {
        Row: {
          id: number
          max_vehicle_images_per_month: number
          no_duplicate_vehicle_per_page: boolean
          random_vehicle_images: boolean
          show_qr_codes: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          max_vehicle_images_per_month?: number
          no_duplicate_vehicle_per_page?: boolean
          random_vehicle_images?: boolean
          show_qr_codes?: boolean
          updated_at?: string
        }
        Update: {
          id?: number
          max_vehicle_images_per_month?: number
          no_duplicate_vehicle_per_page?: boolean
          random_vehicle_images?: boolean
          show_qr_codes?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      training_plan_role_permissions: {
        Row: {
          created_at: string
          id: string
          permission_level: string
          role_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          permission_level?: string
          role_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          permission_level?: string
          role_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      training_plan_tags: {
        Row: {
          color: string
          created_at: string
          id: string
          label: string
          sort_order: number
          text_color: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          label: string
          sort_order?: number
          text_color?: string
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
          text_color?: string
          updated_at?: string
        }
        Relationships: []
      }
      training_plan_user_permissions: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          permission_level: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          permission_level?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          permission_level?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      training_plan_vehicles: {
        Row: {
          active: boolean
          builtin_key: string | null
          created_at: string
          id: string
          image_url: string | null
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          builtin_key?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          builtin_key?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      training_plans: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          period: string
          sessions: NonNullable<Json>
          updated_at: string
          year: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          period?: string
          sessions?: NonNullable<Json>
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          period?: string
          sessions?: NonNullable<Json>
          updated_at?: string
          year?: number
        }
        Relationships: []
      }
      training_recurrence_rules: {
        Row: {
          created_at: string
          created_by: string
          day_of_week: number | null
          description: string | null
          id: string
          interval_type: string | null
          interval_weeks: number
          name: string
          scenario_template_id: string | null
          updated_at: string
          week_of_period: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          day_of_week?: number | null
          description?: string | null
          id?: string
          interval_type?: string | null
          interval_weeks?: number
          name: string
          scenario_template_id?: string | null
          updated_at?: string
          week_of_period?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string
          day_of_week?: number | null
          description?: string | null
          id?: string
          interval_type?: string | null
          interval_weeks?: number
          name?: string
          scenario_template_id?: string | null
          updated_at?: string
          week_of_period?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "training_recurrence_rules_scenario_template_id_fkey"
            columns: ["scenario_template_id"]
            isOneToOne: false
            referencedRelation: "training_scenario_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      training_scenario_templates: {
        Row: {
          category_ids: string[] | null
          created_at: string
          created_by: string
          default_instructor: string | null
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_ids?: string[] | null
          created_at?: string
          created_by: string
          default_instructor?: string | null
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          category_ids?: string[] | null
          created_at?: string
          created_by?: string
          default_instructor?: string | null
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_presence: {
        Row: {
          created_at: string
          id: string
          last_seen: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_access_meeting: { Args: { p_meeting_id: string }; Returns: boolean }
      can_decide_participations: {
        Args: { _user_id: string }
        Returns: boolean
      }
      can_manage_meetings: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_view_meetings: { Args: Record<PropertyKey, never>; Returns: boolean }
      check_and_escalate_orders: {
        Args: Record<PropertyKey, never>
        Returns: {
          escalated_count: number
          escalated_orders: string[]
        }[]
      }
      event_abschliessen: { Args: { p_event: string }; Returns: undefined }
      event_bereich_uebersicht: {
        Args: { p_event: string }
        Returns: {
          area_id: string
          area_name: string
          can_edit: boolean
          deputy_id: string
          done_count: number
          full_access: boolean
          is_confidential: boolean
          needs_help: boolean
          on_posting: boolean
          responsible_id: string
          task_count: number
        }[]
      }
      event_bereich_vertraulich: { Args: { p_area: string }; Returns: boolean }
      event_darf_aufgabe: { Args: { p_task: string }; Returns: boolean }
      event_darf_aufgabe_sehen: { Args: { p_task: string }; Returns: boolean }
      event_darf_bearbeiten: { Args: { p_event: string }; Returns: boolean }
      event_darf_bereich: {
        Args: { p_area: string; p_event: string }
        Returns: boolean
      }
      event_darf_bereich_sehen: {
        Args: { p_area: string; p_event: string }
        Returns: boolean
      }
      event_darf_sehen: { Args: { p_event: string }; Returns: boolean }
      event_darf_verwalten: { Args: { p_event: string }; Returns: boolean }
      event_fortschritt: {
        Args: { p_event: string }
        Returns: {
          done_count: number
          task_count: number
        }[]
      }
      event_ist_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      event_ist_admin_oder_kdt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      event_ist_anleger: { Args: Record<PropertyKey, never>; Returns: boolean }
      event_ist_bereichsleitung: {
        Args: { p_area: string; p_event: string }
        Returns: boolean
      }
      event_ist_freigegeben: {
        Args: { p_event: string; p_user: string }
        Returns: boolean
      }
      event_ist_fuehrung: { Args: Record<PropertyKey, never>; Returns: boolean }
      event_ist_teilnehmer: {
        Args: { p_event: string; p_user: string }
        Returns: boolean
      }
      event_modul_sichtbar: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      event_offen: { Args: { p_event: string }; Returns: boolean }
      event_pfad_id: { Args: { p_name: string }; Returns: string }
      event_pfad_task_id: { Args: { p_name: string }; Returns: string }
      event_wiedereroeffnen: { Args: { p_event: string }; Returns: undefined }
      generate_expense_report_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_rental_contract_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_training_plan_edit: { Args: { _user_id: string }; Returns: boolean }
      is_group_member: { Args: { _group_id: string }; Returns: boolean }
      is_group_owner: { Args: { _group_id: string }; Returns: boolean }
      is_in_setting_users: { Args: { p_key: string }; Returns: boolean }
      is_list_group_member: { Args: { _list_id: string }; Returns: boolean }
      is_list_member: { Args: { _list_id: string }; Returns: boolean }
      is_list_owner: { Args: { _list_id: string }; Returns: boolean }
      is_meeting_attendee: { Args: { p_meeting_id: string }; Returns: boolean }
      is_role_in_setting: { Args: { p_key: string }; Returns: boolean }
      is_task_member: { Args: { _task_id: string }; Returns: boolean }
      is_task_owner: { Args: { _task_id: string }; Returns: boolean }
      is_training_plan_admin: { Args: { _user_id: string }; Returns: boolean }
      ist_antrag_genehmiger: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_antragsformulare_viewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_beschluss_kommando: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_beschluss_register_viewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_beschluss_storno_berechtigt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_beschluss_verwalter: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_erweitertes_kommando: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_freigaben_viewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_ideas_pool_viewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_kdt_stv_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      ist_kommandant_oder_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_kommando_stimmberechtigt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      ist_orders_viewer: { Args: Record<PropertyKey, never>; Returns: boolean }
      ist_rental_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      ist_sitzungen_viewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      user_has_meeting_invitations: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      user_has_step_in_task: {
        Args: { p_task_id: string; p_user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      agenda_item_status: "offen" | "behandelt" | "vertagt" | "zurueckgestellt"
      attendance_status:
        | "anwesend"
        | "remote"
        | "entschuldigt"
        | "unentschuldigt"
        | "offen"
      email_status: "none" | "sent" | "failed" | "partial"
      meeting_status: "geplant" | "laufend" | "abgeschlossen" | "abgesagt"
      meeting_type: "kommandositzung" | "erweitertes_kommando"
      order_status:
        | "entwurf"
        | "eingereicht"
        | "ausstehend_bereichsleitung"
        | "ausstehend_kommandant"
        | "freigegeben_bereichsleitung"
        | "genehmigt"
        | "abgelehnt"
        | "abgeschlossen"
        | "ausstehend_kommandomitglieder"
        | "freigegeben_kommandant"
      recurrence_type:
        | "daily"
        | "weekly"
        | "monthly"
        | "quarterly"
        | "yearly"
        | "custom"
      user_role:
        | "mitglied"
        | "admin"
        | "bereichsleiter"
        | "kommandant"
        | "nutzer"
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
      agenda_item_status: ["offen", "behandelt", "vertagt", "zurueckgestellt"],
      attendance_status: [
        "anwesend",
        "remote",
        "entschuldigt",
        "unentschuldigt",
        "offen",
      ],
      email_status: ["none", "sent", "failed", "partial"],
      meeting_status: ["geplant", "laufend", "abgeschlossen", "abgesagt"],
      meeting_type: ["kommandositzung", "erweitertes_kommando"],
      order_status: [
        "entwurf",
        "eingereicht",
        "ausstehend_bereichsleitung",
        "ausstehend_kommandant",
        "freigegeben_bereichsleitung",
        "genehmigt",
        "abgelehnt",
        "abgeschlossen",
        "ausstehend_kommandomitglieder",
        "freigegeben_kommandant",
      ],
      recurrence_type: [
        "daily",
        "weekly",
        "monthly",
        "quarterly",
        "yearly",
        "custom",
      ],
      user_role: [
        "mitglied",
        "admin",
        "bereichsleiter",
        "kommandant",
        "nutzer",
      ],
    },
  },
} as const
