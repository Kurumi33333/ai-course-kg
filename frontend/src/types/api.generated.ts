export interface paths {
    "/api/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Health */
        get: operations["health_api_health_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Register */
        post: operations["register_api_auth_register_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Login */
        post: operations["login_api_auth_login_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Me */
        get: operations["me_api_auth_me_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Users */
        get: operations["users_api_users_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/users/{user_id}/role": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Role */
        patch: operations["role_api_users__user_id__role_patch"];
        trace?: never;
    };
    "/api/users/{user_id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Status */
        patch: operations["status_api_users__user_id__status_patch"];
        trace?: never;
    };
    "/api/courses": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Courses */
        get: operations["courses_api_courses_get"];
        put?: never;
        /** Create */
        post: operations["create_api_courses_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail */
        get: operations["detail_api_courses__course_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_courses__course_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_courses__course_id__patch"];
        trace?: never;
    };
    "/api/courses/{course_id}/resources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Resources */
        get: operations["resources_api_courses__course_id__resources_get"];
        put?: never;
        /** Upload */
        post: operations["upload_api_courses__course_id__resources_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/resources/{resource_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Resource */
        get: operations["resource_api_resources__resource_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_resources__resource_id__delete"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/resources/{resource_id}/segments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Resource Segments */
        get: operations["resource_segments_api_resources__resource_id__segments_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/resources/{resource_id}/open": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Open Resource */
        get: operations["open_resource_api_resources__resource_id__open_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction/llm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Llm Status */
        get: operations["llm_status_api_extraction_llm_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction/llm/test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Llm Test */
        post: operations["llm_test_api_extraction_llm_test_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/resources/{resource_id}/extract": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Extract */
        post: operations["extract_api_resources__resource_id__extract_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction-tasks/{task_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Task */
        get: operations["task_api_extraction_tasks__task_id__get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/extraction-tasks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tasks */
        get: operations["tasks_api_courses__course_id__extraction_tasks_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/review-summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Review Summary */
        get: operations["review_summary_api_courses__course_id__review_summary_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/review-candidates/nodes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Course Candidate Nodes */
        get: operations["course_candidate_nodes_api_courses__course_id__review_candidates_nodes_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/review-candidates/relations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Course Candidate Relations */
        get: operations["course_candidate_relations_api_courses__course_id__review_candidates_relations_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction-tasks/{task_id}/candidate-nodes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Candidate Nodes */
        get: operations["candidate_nodes_api_extraction_tasks__task_id__candidate_nodes_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction-tasks/{task_id}/candidate-relations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Candidate Relations */
        get: operations["candidate_relations_api_extraction_tasks__task_id__candidate_relations_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-nodes/{candidate_id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Accept Candidate Node */
        post: operations["accept_candidate_node_api_candidate_nodes__candidate_id__accept_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-nodes/{candidate_id}/accept-with-edit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Edit Candidate Node */
        post: operations["edit_candidate_node_api_candidate_nodes__candidate_id__accept_with_edit_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-nodes/{candidate_id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reject Candidate Node */
        post: operations["reject_candidate_node_api_candidate_nodes__candidate_id__reject_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-relations/{candidate_id}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Accept Candidate Relation */
        post: operations["accept_candidate_relation_api_candidate_relations__candidate_id__accept_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-relations/{candidate_id}/accept-with-edit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Edit Candidate Relation */
        post: operations["edit_candidate_relation_api_candidate_relations__candidate_id__accept_with_edit_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/candidate-relations/{candidate_id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Reject Candidate Relation */
        post: operations["reject_candidate_relation_api_candidate_relations__candidate_id__reject_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/extraction-tasks/{task_id}/bulk-accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Bulk */
        post: operations["bulk_api_extraction_tasks__task_id__bulk_accept_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/nodes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Nodes */
        get: operations["nodes_api_courses__course_id__nodes_get"];
        put?: never;
        /** Create */
        post: operations["create_api_courses__course_id__nodes_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/nodes/{node_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Detail */
        get: operations["detail_api_nodes__node_id__get"];
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_nodes__node_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_nodes__node_id__patch"];
        trace?: never;
    };
    "/api/courses/{course_id}/relations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Relations */
        get: operations["relations_api_courses__course_id__relations_get"];
        put?: never;
        /** Create */
        post: operations["create_api_courses__course_id__relations_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/relations/{relation_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Delete */
        delete: operations["delete_api_relations__relation_id__delete"];
        options?: never;
        head?: never;
        /** Update */
        patch: operations["update_api_relations__relation_id__patch"];
        trace?: never;
    };
    "/api/courses/{course_id}/graph": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Graph */
        get: operations["graph_api_courses__course_id__graph_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/nodes/{node_id}/neighbors": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Neighbors */
        get: operations["neighbors_api_nodes__node_id__neighbors_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/nodes/{node_id}/learning-path": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Learning Path */
        get: operations["learning_path_api_nodes__node_id__learning_path_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/search": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Search */
        get: operations["search_api_courses__course_id__search_get"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/courses/{course_id}/search/intent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Intent */
        post: operations["intent_api_courses__course_id__search_intent_post"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Body_upload_api_courses__course_id__resources_post */
        Body_upload_api_courses__course_id__resources_post: {
            /** File */
            file: string;
        };
        /** BulkAcceptFailure */
        BulkAcceptFailure: {
            /** Candidate Id */
            candidate_id: number;
            /** Reason */
            reason: string;
        };
        /** BulkAcceptRequest */
        BulkAcceptRequest: {
            /**
             * Min Confidence
             * @default 0.85
             */
            min_confidence: number;
            /**
             * Include Nodes
             * @default true
             */
            include_nodes: boolean;
            /**
             * Include Relations
             * @default true
             */
            include_relations: boolean;
        };
        /** BulkAcceptResponse */
        BulkAcceptResponse: {
            /** Accepted Nodes */
            accepted_nodes: number;
            /** Accepted Relations */
            accepted_relations: number;
            /** Failed Nodes */
            failed_nodes: components["schemas"]["BulkAcceptFailure"][];
            /** Failed Relations */
            failed_relations: components["schemas"]["BulkAcceptFailure"][];
        };
        /** CandidateNodeEdit */
        CandidateNodeEdit: {
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
            /** Keywords */
            keywords?: string[] | null;
            /** Evidence Text */
            evidence_text?: string | null;
            /** Review Note */
            review_note?: string | null;
        };
        /** CandidateNodeRead */
        CandidateNodeRead: {
            /** Id */
            id: number;
            /** Task Id */
            task_id: number;
            /** Course Id */
            course_id: number;
            /** Resource Id */
            resource_id: number;
            /** Source Segment Id */
            source_segment_id: number | null;
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter: string | null;
            /** Description */
            description: string | null;
            /** Keywords */
            keywords: string[] | null;
            /** Keywords Text */
            keywords_text: string | null;
            /** Confidence */
            confidence: number;
            /** Evidence Text */
            evidence_text: string | null;
            status: components["schemas"]["CandidateStatus"];
            /** Final Node Id */
            final_node_id: number | null;
            /** Reviewed By */
            reviewed_by: number | null;
            /** Reviewed At */
            reviewed_at: string | null;
            /** Edited Payload */
            edited_payload: {
                [key: string]: unknown;
            } | null;
            /** Review Note */
            review_note: string | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /** CandidateRelationEdit */
        CandidateRelationEdit: {
            /** Source Name */
            source_name: string;
            /** Target Name */
            target_name: string;
            /** Relation Type */
            relation_type: string;
            /** Confidence */
            confidence?: number | null;
            /** Evidence Text */
            evidence_text?: string | null;
            /** Review Note */
            review_note?: string | null;
        };
        /** CandidateRelationRead */
        CandidateRelationRead: {
            /** Id */
            id: number;
            /** Task Id */
            task_id: number;
            /** Course Id */
            course_id: number;
            /** Resource Id */
            resource_id: number;
            /** Source Segment Id */
            source_segment_id: number | null;
            /** Source Name */
            source_name: string;
            /** Target Name */
            target_name: string;
            /** Relation Type */
            relation_type: string;
            /** Confidence */
            confidence: number;
            /** Evidence Text */
            evidence_text: string | null;
            status: components["schemas"]["CandidateStatus"];
            /** Final Relation Id */
            final_relation_id: number | null;
            /** Reviewed By */
            reviewed_by: number | null;
            /** Reviewed At */
            reviewed_at: string | null;
            /** Edited Payload */
            edited_payload: {
                [key: string]: unknown;
            } | null;
            /** Review Note */
            review_note: string | null;
            /** Auto Created Nodes */
            auto_created_nodes: {
                [key: string]: unknown;
            }[] | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * CandidateStatus
         * @enum {string}
         */
        CandidateStatus: "pending" | "accepted" | "rejected" | "edited";
        /** CourseCreate */
        CourseCreate: {
            /** Name */
            name: string;
            /** Code */
            code?: string | null;
            /** Description */
            description?: string | null;
            /** Cover Url */
            cover_url?: string | null;
        };
        /** CourseRead */
        CourseRead: {
            /** Name */
            name: string;
            /** Code */
            code?: string | null;
            /** Description */
            description?: string | null;
            /** Cover Url */
            cover_url?: string | null;
            /** Id */
            id: number;
            /** Created By */
            created_by: number | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /**
             * Resource Count
             * @default 0
             */
            resource_count: number;
            /**
             * Node Count
             * @default 0
             */
            node_count: number;
            /**
             * Relation Count
             * @default 0
             */
            relation_count: number;
        };
        /** CourseUpdate */
        CourseUpdate: {
            /** Name */
            name?: string | null;
            /** Code */
            code?: string | null;
            /** Description */
            description?: string | null;
            /** Cover Url */
            cover_url?: string | null;
        };
        /** ExtractionStartRequest */
        ExtractionStartRequest: {
            /**
             * Mode
             * @default hybrid
             */
            mode: string;
        };
        /** ExtractionTaskRead */
        ExtractionTaskRead: {
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Resource Id */
            resource_id: number;
            /** Mode */
            mode: string;
            status: components["schemas"]["ExtractionTaskStatus"];
            /** Prompt Version */
            prompt_version: string | null;
            /** Model Name */
            model_name: string | null;
            /** Error Message */
            error_message: string | null;
            /** Progress Done */
            progress_done?: number | null;
            /** Progress Total */
            progress_total?: number | null;
            /** Progress Partial */
            progress_partial?: number | null;
            /** Progress Note */
            progress_note?: string | null;
            /**
             * Candidate Node Count
             * @default 0
             */
            candidate_node_count: number;
            /**
             * Candidate Relation Count
             * @default 0
             */
            candidate_relation_count: number;
            /**
             * Pending Candidate Node Count
             * @default 0
             */
            pending_candidate_node_count: number;
            /**
             * Pending Candidate Relation Count
             * @default 0
             */
            pending_candidate_relation_count: number;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
        };
        /**
         * ExtractionTaskStatus
         * @enum {string}
         */
        ExtractionTaskStatus: "pending" | "running" | "completed" | "failed";
        /** GraphEdge */
        GraphEdge: {
            /** Id */
            id: string;
            /** Relation Id */
            relation_id: number;
            /** Source */
            source: string;
            /** Target */
            target: string;
            /** Label */
            label: string;
            /** Relation Type */
            relation_type: string;
        };
        /** GraphNode */
        GraphNode: {
            /** Id */
            id: string;
            /** Node Id */
            node_id: number;
            /** Label */
            label: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
        };
        /** GraphResponse */
        GraphResponse: {
            /** Nodes */
            nodes: components["schemas"]["GraphNode"][];
            /** Edges */
            edges: components["schemas"]["GraphEdge"][];
        };
        /** HTTPValidationError */
        HTTPValidationError: {
            /** Detail */
            detail?: components["schemas"]["ValidationError"][];
        };
        /** IntentSearchRequest */
        IntentSearchRequest: {
            /** Query */
            query: string;
        };
        /** IntentSearchResponse */
        IntentSearchResponse: {
            /** Intent */
            intent: string;
            /** Keyword */
            keyword: string;
            /** Results */
            results: components["schemas"]["SearchResult"][];
        };
        /**
         * LLMStatus
         * @description Whether the LLM provider is configured. Never carries the API key.
         */
        LLMStatus: {
            /** Enabled */
            enabled: boolean;
            /** Configured */
            configured: boolean;
            /** Provider Host */
            provider_host?: string | null;
            /** Model */
            model?: string | null;
            /**
             * Missing
             * @default []
             */
            missing: string[];
        };
        /** LLMTestResult */
        LLMTestResult: {
            /** Ok */
            ok: boolean;
            /** Latency Ms */
            latency_ms?: number | null;
            /** Message */
            message: string;
        };
        /** LearningPathResponse */
        LearningPathResponse: {
            /** Target Node Id */
            target_node_id: number;
            /** Path */
            path: components["schemas"]["GraphNode"][];
        };
        /** LoginRequest */
        LoginRequest: {
            /** Username */
            username: string;
            /** Password */
            password: string;
        };
        /** NodeDetail */
        NodeDetail: {
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
            /** Keywords */
            keywords?: string[] | null;
            /** Evidence Text */
            evidence_text?: string | null;
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Keywords Text */
            keywords_text: string | null;
            /** Source Resource Id */
            source_resource_id: number | null;
            /** Source Candidate Id */
            source_candidate_id: number | null;
            /** Created By Ai */
            created_by_ai: boolean;
            /** Created By */
            created_by: number | null;
            /** Updated By */
            updated_by: number | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /**
             * Prerequisites
             * @default []
             */
            prerequisites: components["schemas"]["NodeRead"][];
            /**
             * Successors
             * @default []
             */
            successors: components["schemas"]["NodeRead"][];
            /**
             * Related
             * @default []
             */
            related: components["schemas"]["NodeRead"][];
            /**
             * Applications
             * @default []
             */
            applications: components["schemas"]["NodeRead"][];
            /**
             * Contains
             * @default []
             */
            contains: components["schemas"]["NodeRead"][];
            /**
             * Contained By
             * @default []
             */
            contained_by: components["schemas"]["NodeRead"][];
        };
        /** NodeNeighborsResponse */
        NodeNeighborsResponse: {
            /** Nodes */
            nodes: components["schemas"]["GraphNode"][];
            /** Relations */
            relations: components["schemas"]["RelationRead"][];
        };
        /** NodePayload */
        NodePayload: {
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
            /** Keywords */
            keywords?: string[] | null;
            /** Evidence Text */
            evidence_text?: string | null;
        };
        /** NodeRead */
        NodeRead: {
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
            /** Keywords */
            keywords?: string[] | null;
            /** Evidence Text */
            evidence_text?: string | null;
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Keywords Text */
            keywords_text: string | null;
            /** Source Resource Id */
            source_resource_id: number | null;
            /** Source Candidate Id */
            source_candidate_id: number | null;
            /** Created By Ai */
            created_by_ai: boolean;
            /** Created By */
            created_by: number | null;
            /** Updated By */
            updated_by: number | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
        };
        /** NodeUpdate */
        NodeUpdate: {
            /** Name */
            name?: string | null;
            /** Type */
            type?: string | null;
            /** Chapter */
            chapter?: string | null;
            /** Description */
            description?: string | null;
            /** Keywords */
            keywords?: string[] | null;
            /** Evidence Text */
            evidence_text?: string | null;
        };
        /** OkResponse */
        OkResponse: {
            /**
             * Ok
             * @constant
             */
            ok: true;
        };
        /** Page[CandidateNodeRead] */
        Page_CandidateNodeRead_: {
            /** Items */
            items: components["schemas"]["CandidateNodeRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[CandidateRelationRead] */
        Page_CandidateRelationRead_: {
            /** Items */
            items: components["schemas"]["CandidateRelationRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[CourseRead] */
        Page_CourseRead_: {
            /** Items */
            items: components["schemas"]["CourseRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[ExtractionTaskRead] */
        Page_ExtractionTaskRead_: {
            /** Items */
            items: components["schemas"]["ExtractionTaskRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[NodeRead] */
        Page_NodeRead_: {
            /** Items */
            items: components["schemas"]["NodeRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[RelationRead] */
        Page_RelationRead_: {
            /** Items */
            items: components["schemas"]["RelationRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[ResourceRead] */
        Page_ResourceRead_: {
            /** Items */
            items: components["schemas"]["ResourceRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** Page[UserRead] */
        Page_UserRead_: {
            /** Items */
            items: components["schemas"]["UserRead"][];
            /** Total */
            total: number;
            /** Page */
            page: number;
            /** Page Size */
            page_size: number;
        };
        /** RejectRequest */
        RejectRequest: {
            /** Review Note */
            review_note?: string | null;
        };
        /** RelationPayload */
        RelationPayload: {
            /** Source Node Id */
            source_node_id: number;
            /** Target Node Id */
            target_node_id: number;
            /** Relation Type */
            relation_type: string;
            /** Confidence */
            confidence?: number | null;
            /** Evidence Text */
            evidence_text?: string | null;
        };
        /** RelationRead */
        RelationRead: {
            /** Source Node Id */
            source_node_id: number;
            /** Target Node Id */
            target_node_id: number;
            /** Relation Type */
            relation_type: string;
            /** Confidence */
            confidence?: number | null;
            /** Evidence Text */
            evidence_text?: string | null;
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Source Resource Id */
            source_resource_id: number | null;
            /** Source Candidate Id */
            source_candidate_id: number | null;
            /** Created By Ai */
            created_by_ai: boolean;
            /** Created By */
            created_by: number | null;
            /** Updated By */
            updated_by: number | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
        };
        /** RelationUpdate */
        RelationUpdate: {
            /** Source Node Id */
            source_node_id?: number | null;
            /** Target Node Id */
            target_node_id?: number | null;
            /** Relation Type */
            relation_type?: string | null;
            /** Confidence */
            confidence?: number | null;
            /** Evidence Text */
            evidence_text?: string | null;
        };
        /**
         * ResourceParseStatus
         * @enum {string}
         */
        ResourceParseStatus: "pending" | "parsed" | "failed" | "completed";
        /** ResourceRead */
        ResourceRead: {
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Filename */
            filename: string;
            /** Original Filename */
            original_filename: string;
            /** File Type */
            file_type: string;
            /** File Size */
            file_size: number;
            parse_status: components["schemas"]["ResourceParseStatus"];
            /** Uploaded By */
            uploaded_by: number | null;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /**
             * Updated At
             * Format: date-time
             */
            updated_at: string;
            /** Preview Text */
            preview_text?: string | null;
        };
        /**
         * ReviewCandidateFilterStatus
         * @enum {string}
         */
        ReviewCandidateFilterStatus: "pending" | "accepted" | "rejected";
        /** ReviewCounts */
        ReviewCounts: {
            /**
             * Pending
             * @default 0
             */
            pending: number;
            /**
             * Accepted
             * @default 0
             */
            accepted: number;
            /**
             * Rejected
             * @default 0
             */
            rejected: number;
        };
        /** ReviewSummary */
        ReviewSummary: {
            /** Course Id */
            course_id: number;
            counts: components["schemas"]["ReviewCounts"];
            node_counts: components["schemas"]["ReviewCounts"];
            relation_counts: components["schemas"]["ReviewCounts"];
            /** Tasks */
            tasks: components["schemas"]["ExtractionTaskRead"][];
        };
        /** SearchResult */
        SearchResult: {
            /** Node Id */
            node_id: number;
            /** Name */
            name: string;
            /** Type */
            type: string;
            /** Chapter */
            chapter?: string | null;
            /** Relation Type */
            relation_type?: string | null;
        };
        /** SegmentRead */
        SegmentRead: {
            /** Id */
            id: number;
            /** Course Id */
            course_id: number;
            /** Resource Id */
            resource_id: number;
            /** Segment Index */
            segment_index: number;
            /** Title */
            title: string | null;
            /** Content */
            content: string;
            /** Position Label */
            position_label: string | null;
            /** Char Count */
            char_count: number;
        };
        /** TokenResponse */
        TokenResponse: {
            /** Access Token */
            access_token: string;
            /**
             * Token Type
             * @default bearer
             */
            token_type: string;
            user: components["schemas"]["UserRead"];
        };
        /** UserCreate */
        UserCreate: {
            /** Username */
            username: string;
            /**
             * Email
             * Format: email
             */
            email: string;
            /** Password */
            password: string;
        };
        /** UserRead */
        UserRead: {
            /** Id */
            id: number;
            /** Username */
            username: string;
            /** Email */
            email: string;
            role: components["schemas"]["UserRole"];
            /** Is Active */
            is_active: boolean;
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
        };
        /**
         * UserRole
         * @enum {string}
         */
        UserRole: "user" | "admin";
        /** UserRoleUpdate */
        UserRoleUpdate: {
            /** Role */
            role: string;
        };
        /** UserStatusUpdate */
        UserStatusUpdate: {
            /** Is Active */
            is_active: boolean;
        };
        /** ValidationError */
        ValidationError: {
            /** Location */
            loc: (string | number)[];
            /** Message */
            msg: string;
            /** Error Type */
            type: string;
            /** Input */
            input?: unknown;
            /** Context */
            ctx?: Record<string, never>;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    health_api_health_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    register_api_auth_register_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    login_api_auth_login_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TokenResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    me_api_auth_me_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserRead"];
                };
            };
        };
    };
    users_api_users_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_UserRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    role_api_users__user_id__role_patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                user_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserRoleUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    status_api_users__user_id__status_patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                user_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserStatusUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    courses_api_courses_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CourseRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_courses_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CourseCreate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CourseRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    detail_api_courses__course_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CourseRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_courses__course_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OkResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_courses__course_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CourseUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CourseRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resources_api_courses__course_id__resources_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_ResourceRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    upload_api_courses__course_id__resources_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": components["schemas"]["Body_upload_api_courses__course_id__resources_post"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ResourceRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resource_api_resources__resource_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                resource_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ResourceRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_resources__resource_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                resource_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OkResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    resource_segments_api_resources__resource_id__segments_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                resource_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SegmentRead"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    open_resource_api_resources__resource_id__open_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                resource_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    llm_status_api_extraction_llm_get: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LLMStatus"];
                };
            };
        };
    };
    llm_test_api_extraction_llm_test_post: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LLMTestResult"];
                };
            };
        };
    };
    extract_api_resources__resource_id__extract_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                resource_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ExtractionStartRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExtractionTaskRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    task_api_extraction_tasks__task_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                task_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExtractionTaskRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    tasks_api_courses__course_id__extraction_tasks_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_ExtractionTaskRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    review_summary_api_courses__course_id__review_summary_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReviewSummary"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    course_candidate_nodes_api_courses__course_id__review_candidates_nodes_get: {
        parameters: {
            query?: {
                status?: components["schemas"]["ReviewCandidateFilterStatus"] | null;
                task_id?: number | null;
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CandidateNodeRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    course_candidate_relations_api_courses__course_id__review_candidates_relations_get: {
        parameters: {
            query?: {
                status?: components["schemas"]["ReviewCandidateFilterStatus"] | null;
                task_id?: number | null;
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CandidateRelationRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    candidate_nodes_api_extraction_tasks__task_id__candidate_nodes_get: {
        parameters: {
            query?: {
                status?: string | null;
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                task_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CandidateNodeRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    candidate_relations_api_extraction_tasks__task_id__candidate_relations_get: {
        parameters: {
            query?: {
                status?: string | null;
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                task_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CandidateRelationRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    accept_candidate_node_api_candidate_nodes__candidate_id__accept_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateNodeRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    edit_candidate_node_api_candidate_nodes__candidate_id__accept_with_edit_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CandidateNodeEdit"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateNodeRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    reject_candidate_node_api_candidate_nodes__candidate_id__reject_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RejectRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateNodeRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    accept_candidate_relation_api_candidate_relations__candidate_id__accept_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateRelationRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    edit_candidate_relation_api_candidate_relations__candidate_id__accept_with_edit_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CandidateRelationEdit"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateRelationRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    reject_candidate_relation_api_candidate_relations__candidate_id__reject_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                candidate_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RejectRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CandidateRelationRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    bulk_api_extraction_tasks__task_id__bulk_accept_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                task_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BulkAcceptRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BulkAcceptResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    nodes_api_courses__course_id__nodes_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_NodeRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_courses__course_id__nodes_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NodePayload"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NodeRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    detail_api_nodes__node_id__get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                node_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NodeDetail"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_nodes__node_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                node_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OkResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_nodes__node_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                node_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["NodeUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NodeRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    relations_api_courses__course_id__relations_get: {
        parameters: {
            query?: {
                page?: number;
                page_size?: number;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_RelationRead_"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    create_api_courses__course_id__relations_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RelationPayload"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RelationRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    delete_api_relations__relation_id__delete: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                relation_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OkResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    update_api_relations__relation_id__patch: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                relation_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RelationUpdate"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RelationRead"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    graph_api_courses__course_id__graph_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GraphResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    neighbors_api_nodes__node_id__neighbors_get: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                node_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NodeNeighborsResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    learning_path_api_nodes__node_id__learning_path_get: {
        parameters: {
            query?: {
                max_depth?: number;
            };
            header?: never;
            path: {
                node_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LearningPathResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    search_api_courses__course_id__search_get: {
        parameters: {
            query: {
                keyword: string;
            };
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SearchResult"][];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
    intent_api_courses__course_id__search_intent_post: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                course_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["IntentSearchRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IntentSearchResponse"];
                };
            };
            /** @description Validation Error */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HTTPValidationError"];
                };
            };
        };
    };
}
