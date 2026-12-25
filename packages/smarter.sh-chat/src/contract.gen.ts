/**
 * The Smarter Chat api contract: generated from contract/chat-contract.schema.json by
 * scripts/contract-types.mjs. Do not edit; run `npm run contract:types`.
 */

/**
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "JsonValue".
 */
export type JsonValue = unknown;

/**
 * The requests and responses of the Smarter Chat configuration and prompt apis, versions 1 and 2. Generated from smarter.apps.backoffice.prompt.contract.models; do not edit.
 */
export interface SmarterChatAPIContract {
  [k: string]: unknown;
}
/**
 * A turn of a conversation, in the format of Anthropic's Messages api.
 *
 * The api has no system or tool messages: the system prompt is the request's ``system``, an assistant's tool calls
 * are its ``tool_use`` blocks, and the tools' results are ``tool_result`` blocks of the user's turn that follows.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAnthropicMessage".
 */
export interface PromptChatApiAnthropicMessage {
  /**
   * The turn's text, or its blocks: text, image, tool_use and tool_result blocks.
   */
  content:
    | string
    | {
        [k: string]: JsonValue;
      }[];
  /**
   * Whose turn it is.
   */
  role: "user" | "assistant";
  [k: string]: unknown;
}
/**
 * The chat session's conversation, as the body of a request to Anthropic's ``v1/messages`` api.
 *
 * It is what Smarter sends a Provider whose ``api`` is ``anthropic-messages`` (ADR-045): the conversation of
 * :class:`PromptChatApiProviderRequest`, translated, without any of Smarter's own content. It can be sent with curl,
 * with the Provider's api key and the ``anthropic-version`` header. Fields without a value are left out.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAnthropicRequest".
 */
export interface PromptChatApiAnthropicRequest {
  /**
   * The most tokens that the answer may have, which the api requires.
   */
  max_tokens: number;
  /**
   * The conversation's turns, the user's and the assistant's in turn.
   */
  messages?: PromptChatApiAnthropicMessage[];
  /**
   * The LLM's model, e.g. claude-opus-5-5.
   */
  model?: string | null;
  /**
   * The effort of the answer, e.g. {"effort": "low"}.
   */
  output_config?: {
    [k: string]: JsonValue;
  } | null;
  /**
   * The system prompt.
   */
  system?: string | null;
  /**
   * {"type": "auto"}, when the request has tools.
   */
  tool_choice?: {
    [k: string]: JsonValue;
  } | null;
  /**
   * The tools that the LLM may call: a name, a description and an input_schema each.
   */
  tools?:
    | {
        [k: string]: JsonValue;
      }[]
    | null;
  [k: string]: unknown;
}
/**
 * A file that the person attached to a message, as Smarter Chat shows it.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAttachment".
 */
export interface PromptChatApiAttachment {
  /**
   * Why the file can't be read, in words for the person.
   */
  error?: string | null;
  /**
   * An image's height, in pixels.
   */
  height?: number | null;
  /**
   * Whether the LLM sees the file as an image, or reads its text. Null until it is ready.
   */
  kind?: ("image" | "document") | null;
  /**
   * The file's name, e.g. budget.xlsx.
   */
  name?: string | null;
  /**
   * The file's number in the conversation, once it is sent, counting from 1.
   */
  number?: number | null;
  /**
   * The file's size, in bytes.
   */
  size?: number | null;
  /**
   * Whether Smarter has prepared the file for the LLM.
   */
  status?: "processing" | "ready" | "failed";
  /**
   * The file's token, by which the chat names it.
   */
  token: string;
  /**
   * The link that shows the image, or downloads the document.
   */
  url?: string | null;
  /**
   * An image's width, in pixels.
   */
  width?: number | null;
  [k: string]: unknown;
}
/**
 * The attachment api's request body, once a file is uploaded: which files are ready, or which one to delete.
 *
 * The upload itself is a form (``multipart/form-data``), whose ``file`` is the file.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAttachmentRequest".
 */
export interface PromptChatApiAttachmentRequest {
  /**
   * The chat session's key, unless the session_key query parameter has it.
   */
  session_key?: string | null;
  /**
   * The tokens of the files that the chat asks about.
   *
   * @maxItems 50
   */
  smarter_attachments?: string[];
  /**
   * The token of a file to delete, which the person removed before they sent it.
   */
  smarter_remove_attachment?: string | null;
  [k: string]: unknown;
}
/**
 * The attachment api's response: the uploaded file, or the files that the chat asked about.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAttachmentResponse".
 */
export interface PromptChatApiAttachmentResponse {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiSmarterAttachments;
  metadata?: PromptChatApiJournalMetadata;
  [k: string]: unknown;
}
/**
 * The attachment api's data.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterAttachments".
 */
export interface PromptChatApiSmarterAttachments {
  smarter_attachments: PromptChatApiAttachment[];
  [k: string]: unknown;
}
/**
 * The journal's command and thing.
 */
export interface PromptChatApiJournalMetadata {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * A message's audio part.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiAudioPart".
 */
export interface PromptChatApiAudioPart {
  input_audio: PromptChatApiInputAudio;
  type: "input_audio";
  [k: string]: unknown;
}
/**
 * The audio of an audio part: base64 encoded.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiInputAudio".
 */
export interface PromptChatApiInputAudio {
  data: string;
  format: "wav" | "mp3";
  [k: string]: unknown;
}
/**
 * An order's cart, which an Interview's cart step fills from a Catalog, and Smarter prices.
 *
 * The chat may show it beside the conversation. Its amounts are decimals written as strings, e.g. '33.50', so that
 * they are exact.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiCart".
 */
export interface PromptChatApiCart {
  /**
   * The ISO 4217 code of the prices' currency.
   */
  currency: string;
  /**
   * The lines, in the order added.
   */
  lines?: PromptChatApiCartLine[];
  /**
   * The sum of the lines' totals: a decimal.
   */
  subtotal: string;
  [k: string]: unknown;
}
/**
 * One line of an order's cart: an item, its choices, how many, and what it costs.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiCartLine".
 */
export interface PromptChatApiCartLine {
  /**
   * The item's id in the Catalog.
   */
  item_id: string;
  /**
   * The line's id, by which the LLM changes or removes it.
   */
  line_id: number;
  /**
   * The item's name.
   */
  name: string;
  /**
   * What the person asked for that no option covers.
   */
  note?: string;
  /**
   * The options that it picked, each with its group's name, e.g. 'Size: Large'.
   */
  options?: string[];
  /**
   * How many of it.
   */
  quantity: number;
  /**
   * The ingredients that it leaves off.
   */
  removals?: string[];
  /**
   * The unit price times the quantity: a decimal.
   */
  total: string;
  /**
   * What one costs, with its options: a decimal, e.g. '16.75'.
   */
  unit_price: string;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The LLMClient, in version 1 of the configuration, whose keys are renamed: llmclient becomes chatbot.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiChatbotV1".
 */
export interface PromptChatApiChatbotV1 {
  app_assistant?: string | null;
  /**
   * Whether the person can attach files, which the attachment api prepares for the LLM: the LLMClient's spec.config.media.attachments.
   */
  app_attachments?: boolean | null;
  app_example_prompts?: string[] | null;
  app_file_attachment?: boolean | null;
  app_info_url?: string | null;
  /**
   * Whether the chat shows a microphone, whose recordings the transcription api turns into text: the LLMClient's spec.config.media.transcription.
   */
  app_microphone?: boolean | null;
  app_name?: string | null;
  app_placeholder?: string | null;
  app_welcome_message?: string | null;
  default_model?: string | null;
  /**
   * The system prompt of a new chat session.
   */
  default_system_role?: string | null;
  deployed?: boolean | null;
  /**
   * Whether, and how, the chat asks people if they like the LLM's messages.
   */
  feedback?: PromptChatApiFeedbackSettings | null;
  id: number;
  name: string;
  provider?: string | null;
  /**
   * The look of the chat: the manifest's spec.config.styles, with snake_case keys.
   */
  styles?: PromptChatApiStyles | null;
  /**
   * The number of the LLMClient's extensions, plugins and MCPClients.
   */
  total_tools?: number | null;
  /**
   * The url of the LLMClient's prompt api.
   */
  url_chatbot: string;
  version?: string | null;
  [k: string]: unknown;
}
/**
 * How people say whether they like one of the LLM's messages: the manifest's ``spec.config.feedback``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFeedbackSettings".
 */
export interface PromptChatApiFeedbackSettings {
  /**
   * Show a like and a dislike button beneath each of them.
   */
  buttons?: boolean;
  /**
   * The LLMClient keeps something about the visitors who agree to it: a profile of their tastes, from their likes and dislikes (the manifest's spec.config.profile), or facts that they told it (spec.config.memory). The chat then offers to forget the visitor.
   */
  profile?: boolean;
  /**
   * Dragging one to the right likes it, and to the left dislikes it.
   */
  swipe?: boolean;
  [k: string]: unknown;
}
/**
 * The look of the LLMClient's chat: its manifest's ``spec.config.styles``, with snake_case keys.
 *
 * Smarter Chat applies it as css custom properties. Every setting is optional, and one that is
 * left out keeps the chat's default.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiStyles".
 */
export interface PromptChatApiStyles {
  app_background_image_size?: ("cover" | "contain" | "auto") | null;
  app_background_image_url?: string | null;
  app_logo_url?: string | null;
  assistant_avatar_url?: string | null;
  border_radius?: string | null;
  buttons?: PromptChatApiStyleSection | null;
  conversation_header?: PromptChatApiStyleSection | null;
  font_family?: string | null;
  font_size?: string | null;
  google_font?: string | null;
  incoming_message?: PromptChatApiStyleSection | null;
  main_container?: PromptChatApiStyleSection | null;
  message_input?: PromptChatApiStyleSection | null;
  message_list?: PromptChatApiStyleSection | null;
  outgoing_message?: PromptChatApiStyleSection | null;
  typing_indicator?: PromptChatApiStyleSection | null;
  user_avatar_url?: string | null;
  [k: string]: unknown;
}
/**
 * A section of the LLMClient's styles: the colors of one of chatscope's components.
 *
 * A section has only the settings that its component has, in the manifest's
 * ``spec.config.styles``. See :mod:`smarter.apps.frontoffice.llmclient.manifest.models.llmclient.spec.config.styles`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiStyleSection".
 */
export interface PromptChatApiStyleSection {
  background_color?: string | null;
  border_color?: string | null;
  color?: string | null;
  editor_background_color?: string | null;
  info_color?: string | null;
  link_color?: string | null;
  placeholder_color?: string | null;
  [k: string]: unknown;
}
/**
 * A choice of a chat completion.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiChoice".
 */
export interface PromptChatApiChoice {
  /**
   * e.g. stop, length or tool_calls.
   */
  finish_reason?: string | null;
  index?: number;
  message?: PromptChatApiMessage | null;
  [k: string]: unknown;
}
/**
 * A message, in the format of the OpenAI chat completion api.
 *
 * Smarter adds two roles, which are only displayed and never sent to an LLM: ``smarter``, a note
 * about what the backend did, and ``smarter_error``, a failed prompt's error.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiMessage".
 */
export interface PromptChatApiMessage {
  /**
   * The message's text, or its parts. Null for an assistant message that only calls tools.
   */
  content?:
    | string
    | (
        | PromptChatApiTextPart
        | PromptChatApiImagePart
        | PromptChatApiAudioPart
        | PromptChatApiFilePart
        | PromptChatApiRefusalPart
      )[]
    | null;
  /**
   * The name of a tool message's function.
   */
  name?: string | null;
  /**
   * system, assistant, user, tool, smarter or smarter_error.
   */
  role: string;
  /**
   * The files that the person attached to the message. The content is then only what they wrote.
   */
  smarter_attachments?: PromptChatApiAttachment[] | null;
  /**
   * The id that Smarter gave the LLM's message, which the feedback api takes. Other messages have none.
   */
  smarter_message_id?: string | null;
  /**
   * When the message was added to the conversation, in ISO 8601, which Smarter Chat displays. Messages that were saved before Smarter kept it have none.
   */
  smarter_sent_at?: string | null;
  /**
   * What wrote a smarter note, which Smarter Chat displays in a style of its own: interview, for the notes of the LLMClient's Interview, or team, for those that say which LLMClient of a run that the conversation started went to work. The platform's own notes have none.
   */
  smarter_source?: string | null;
  /**
   * The tool call that a tool message answers.
   */
  tool_call_id?: string | null;
  /**
   * An assistant message's tool calls.
   */
  tool_calls?: PromptChatApiToolCall[] | null;
  [k: string]: unknown;
}
/**
 * A message's text part, in the format of the OpenAI chat completion api.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiTextPart".
 */
export interface PromptChatApiTextPart {
  text: string;
  type: "text";
  [k: string]: unknown;
}
/**
 * A message's image part.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiImagePart".
 */
export interface PromptChatApiImagePart {
  image_url: PromptChatApiImageUrl;
  type: "image_url";
  [k: string]: unknown;
}
/**
 * The image of an image part: an http(s) or base64 data url.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiImageUrl".
 */
export interface PromptChatApiImageUrl {
  detail?: ("auto" | "low" | "high") | null;
  url: string;
  [k: string]: unknown;
}
/**
 * A message's file part.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFilePart".
 */
export interface PromptChatApiFilePart {
  file: PromptChatApiFileRef;
  type: "file";
  [k: string]: unknown;
}
/**
 * The file of a file part: its base64 data, or the id of an uploaded file.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFileRef".
 */
export interface PromptChatApiFileRef {
  file_data?: string | null;
  file_id?: string | null;
  filename?: string | null;
  [k: string]: unknown;
}
/**
 * An assistant message's refusal part.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiRefusalPart".
 */
export interface PromptChatApiRefusalPart {
  refusal: string;
  type: "refusal";
  [k: string]: unknown;
}
/**
 * A tool call of an assistant message, in the format of the OpenAI chat completion api.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiToolCall".
 */
export interface PromptChatApiToolCall {
  function: PromptChatApiFunctionCall;
  id: string;
  type?: "function";
  [k: string]: unknown;
}
/**
 * The function that an assistant message calls.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFunctionCall".
 */
export interface PromptChatApiFunctionCall {
  /**
   * The function's arguments, as a JSON string.
   */
  arguments: string;
  name: string;
  [k: string]: unknown;
}
/**
 * The LLM's chat completion, in the format of the OpenAI api, with only these fields.
 *
 * Smarter's own additions, ``smarter`` and ``metadata``, are not part of it: the messages, plugins and
 * tools are in :class:`PromptChatApiPromptResult`, and ``metadata``, which describes the tool calls
 * with their plugins' owners, is returned only to the cli.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiCompletion".
 */
export interface PromptChatApiCompletion {
  choices?: PromptChatApiChoice[];
  created?: number | null;
  id?: string | null;
  model?: string | null;
  object?: string | null;
  service_tier?: string | null;
  system_fingerprint?: string | null;
  usage?: PromptChatApiUsage | null;
  [k: string]: unknown;
}
/**
 * A chat completion's token usage.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiUsage".
 */
export interface PromptChatApiUsage {
  completion_tokens?: number | null;
  completion_tokens_details?: PromptChatApiTokenDetails | null;
  prompt_tokens?: number | null;
  prompt_tokens_details?: PromptChatApiTokenDetails | null;
  total_tokens?: number | null;
  [k: string]: unknown;
}
/**
 * The breakdown of a completion's tokens.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiTokenDetails".
 */
export interface PromptChatApiTokenDetails {
  audio_tokens?: number | null;
  cached_tokens?: number | null;
  reasoning_tokens?: number | null;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The parsed body of a successful prompt, version 1: a chat completion, with Smarter's additions.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiCompletionV1".
 */
export interface PromptChatApiCompletionV1 {
  smarter: PromptChatApiSmarterCompletionV1;
  [k: string]: unknown;
}
/**
 * @deprecated
 * Smarter's additions to a completion, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterCompletionV1".
 */
export interface PromptChatApiSmarterCompletionV1 {
  messages?: PromptChatApiMessage[];
  plugins?: string[];
  tools?: string[];
  [k: string]: unknown;
}
/**
 * The configuration, version 2.
 *
 * ``PromptConfigView.config()`` builds one, from which every response is derived:
 * :meth:`public` for a deployed LLMClient's own host, and :meth:`to_v1` for older clients.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiConfig".
 */
export interface PromptChatApiConfig {
  contract?: 2;
  /**
   * The ENABLE_REACTAPP_DEBUG_MODE waffle switch.
   */
  debug_mode: boolean;
  extensions?: PromptChatApiExtensionList | null;
  history: PromptChatApiHistory;
  llmclient: PromptChatApiLLMClient;
  meta_data: PromptChatApiMetaData;
  plugins: PromptChatApiPluginList;
  /**
   * True for a workbench url.
   */
  sandbox_mode: boolean;
  /**
   * The chat session's key.
   */
  session_key: string;
  [k: string]: unknown;
}
/**
 * The LLMClient's extensions.
 *
 * The list itself is returned only in the complete configuration, with ``?verbose=true``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiExtensionList".
 */
export interface PromptChatApiExtensionList {
  extensions?: PromptChatApiLLMClientExtension[];
  meta_data: PromptChatApiListMetaData;
  [k: string]: unknown;
}
/**
 * An extension of the LLMClient: a :class:`smarter.apps.frontoffice.llmclient.models.LLMClientExtensions`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientExtension".
 */
export interface PromptChatApiLLMClientExtension {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * Whether the Extension is enabled, so that its tools are offered.
   */
  enabled: boolean;
  /**
   * LLMClientExtensions.extension: the Extension's id.
   */
  extension: number;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * LLMClientExtensions.llmclient: the LLMClient's id.
   */
  llmclient: number;
  /**
   * The Extension's slug, e.g. weather.
   */
  name: string;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
  /**
   * The Extension's installed version, e.g. 1.0.0.
   */
  version?: string | null;
}
/**
 * The counts of a list of the LLMClient's plugins or extensions.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiListMetaData".
 */
export interface PromptChatApiListMetaData {
  extensions_returned?: number | null;
  plugins_returned?: number | null;
  total_extensions?: number | null;
  total_plugins?: number | null;
  [k: string]: unknown;
}
/**
 * The chat session's history, in version 2.
 *
 * Only ``chat_history`` is public. ``prompt_tool_call_history`` is in the complete configuration with
 * ``?verbose=true``, and the other histories are returned only to the cli.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiHistory".
 */
export interface PromptChatApiHistory {
  /**
   * The tool call that waits for one of the LLMClient's approvers, if one does. The chat accepts no new message until it is decided, and may cancel it, which denies it.
   */
  approval?: PromptChatApiToolConfirmation | null;
  /**
   * The session's messages, which restore the chat thread.
   */
  chat_history?: PromptChatApiMessage[];
  /**
   * The questions with options that the LLM asked in the session, and the steps of the LLMClient's Interview that it showed, with the person's answers.
   */
  content_choices?: PromptChatApiSmarterContentChoice[];
  /**
   * The person's likes and dislikes of the session's messages, if the LLMClient takes them.
   */
  feedback?: PromptChatApiSmarterFeedback[];
  /**
   * How far the person is through the LLMClient's Interview, if the session started it.
   */
  interview?: PromptChatApiInterviewProgress | null;
  llmclient_request_history?: PromptChatApiLLMClientRequest[] | null;
  plugin_selector_history?: PromptChatApiPluginSelection[] | null;
  prompt_plugin_usage_history?: PromptChatApiPromptPluginUsage[] | null;
  prompt_tool_call_history?: PromptChatApiPromptToolCall[] | null;
}
/**
 * A tool call that waits to be allowed or denied, before it runs.
 *
 * The resource that offers a tool says whether its calls wait, e.g. an MCPClient's ``requireConfirmation``,
 * ``confirmDestructive`` and ``requireApproval``, and an LLMClient's ``approval.tools`` adds tools of any kind.
 * A call that waits for the user is answered by the client with :class:`PromptChatApiToolDecision`, in the
 * session's next prompt. A call that waits for an approver is decided by one of the LLMClient's approvers, in the
 * web console; meanwhile the client accepts no new message, and its only answer is a deny, which cancels the
 * request.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiToolConfirmation".
 */
export interface PromptChatApiToolConfirmation {
  /**
   * The arguments that the LLM called it with.
   */
  arguments?: {
    [k: string]: unknown;
  };
  /**
   * Whether the user may allow the call for good, with the decision's always, e.g. a command that App Builder runs on their computer.
   */
  canAlwaysAllow?: boolean;
  /**
   * When a request for an approver expires, which denies it. Null while it waits for the user.
   */
  expiresAt?: string | null;
  /**
   * The name of the resource whose tool the LLM called, e.g. its MCPClient's or plugin's.
   */
  server: string;
  /**
   * The tool's name, as people know it, e.g. as the MCP server names it.
   */
  tool: string;
  /**
   * The id of the LLM's tool call.
   */
  toolCallId: string;
  /**
   * Who allows or denies the call: the person in the chat, or one of the LLMClient's approvers.
   */
  waitsFor?: "user" | "approver";
  [k: string]: unknown;
}
/**
 * One of the questions in the session's history, whose ``smarter_content_choice`` key says what it is.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterContentChoice".
 */
export interface PromptChatApiSmarterContentChoice {
  smarter_content_choice: PromptChatApiContentChoice;
  [k: string]: unknown;
}
/**
 * A question that the LLM or an Interview asks: the value of a ``smarter_content_choice`` key.
 *
 * A ``pair`` is two things to compare, of which the person picks one, both or neither. A ``multiple_choice`` question
 * has 2 to 10 options. An Interview's steps also ask for a ``rating``, whose pick is a number from 1 to ``scale``,
 * or a ``text``, whose answer is the person's own (``other``), or show ``content``, which is answered with no
 * picks once the person has read it. A checklist's ``check`` picks exactly one of its options (pass, fail and doesn't
 * apply), and its ``other`` is the person's note, which a failure requires. The client answers with :class:`PromptChatApiContentChoiceAnswer`, in the
 * session's next prompt.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiContentChoice".
 */
export interface PromptChatApiContentChoice {
  /**
   * Whether the person may answer a pair that they have no opinion either way, beside one, both or neither.
   */
  allow_no_opinion?: boolean;
  /**
   * Whether the person may write an answer of their own.
   */
  allow_other?: boolean;
  /**
   * The person's answer, if its status is answered.
   */
  answer?: PromptChatApiContentChoiceAnswer | null;
  kind: "pair" | "multiple_choice" | "rating" | "text" | "content" | "check";
  /**
   * The most options that the person may pick. An answer of their own counts as one.
   */
  max_picks: number;
  /**
   * The fewest options that the person may pick.
   */
  min_picks: number;
  /**
   * The options, numbered from 1.
   */
  options: PromptChatApiContentChoiceOption[];
  question: string;
  /**
   * The highest number of a rating. Null for anything else.
   */
  scale?: number | null;
  /**
   * Whether it is a pair of answers to the person's message, one of which an A/B test's variant wrote. The chat shows it in place of the message, and the person answers it with the feedback api.
   */
  side_by_side?: boolean;
  /**
   * The id of the LLM's message that asked it, which the message has under the same key.
   */
  smarter_message_id: string;
  status?: "waiting" | "answered" | "skipped";
  [k: string]: unknown;
}
/**
 * A person's answer to a question that the LLM asked: the value of a ``smarter_content_choice_answer`` key.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiContentChoiceAnswer".
 */
export interface PromptChatApiContentChoiceAnswer {
  /**
   * The person has no opinion either way about a pair whose allow_no_opinion is true. Its picks are then an empty list.
   */
  no_opinion?: boolean;
  /**
   * The answer that the person wrote themselves, if the question allows one. The prompt's message must contain it, because that is where the LLM reads it.
   */
  other?: string;
  /**
   * The numbers of the options that the person picked, from 1. For a pair, both are [1, 2], and neither is an empty list.
   *
   * @maxItems 10
   */
  picks: number[];
  /**
   * The id of the LLM's message that asked the question.
   */
  smarter_message_id: string;
  [k: string]: unknown;
}
/**
 * One of the options of a question that the LLM asks.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiContentChoiceOption".
 */
export interface PromptChatApiContentChoiceOption {
  /**
   * One of a pair, in full, in Markdown. Empty for a multiple choice question.
   */
  content?: string;
  /**
   * The ISO 4217 code of the price's currency, e.g. USD. Null without a price.
   */
  currency?: string | null;
  /**
   * How many of it the person may pick, by picking its number that many times: an order's item. Null for 1.
   */
  max_quantity?: number | null;
  /**
   * What one of it costs, in currency: an order's item. Null for anything else.
   */
  price?: number | null;
  /**
   * The option's short name.
   */
  title: string;
  [k: string]: unknown;
}
/**
 * A person's feedback, wherever the api sends or returns it.
 *
 * The ``smarter_feedback`` key says what the object is, as ``smarter_plugin`` does in a tool call's meta data, so
 * that a reader needn't work it out from the other keys.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterFeedback".
 */
export interface PromptChatApiSmarterFeedback {
  smarter_feedback: PromptChatApiFeedback;
  [k: string]: unknown;
}
/**
 * A person's like or dislike of one of the LLM's messages: the value of a ``smarter_feedback`` key.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFeedback".
 */
export interface PromptChatApiFeedback {
  /**
   * The message's id, which the message has under the same key.
   */
  smarter_message_id: string;
  /**
   * like or dislike, or null when the person withdraws their vote.
   */
  vote: ("like" | "dislike" | "neutral") | null;
  [k: string]: unknown;
}
/**
 * How far a person is through the LLMClient's Interview: the value of a ``smarter_interview`` key.
 *
 * The chat shows it as a progress bar, and a quiz's time limit and score. The number of steps that remain depends on
 * the answers, so ``steps`` is the most that the Interview has.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiInterviewProgress".
 */
export interface PromptChatApiInterviewProgress {
  /**
   * The steps that the person has answered.
   */
  answered: number;
  /**
   * An order's cart, once the person reaches its cart step, or null.
   */
  cart?: PromptChatApiCart | null;
  /**
   * When a quiz with a time limit must be finished, in ISO 8601, or null.
   */
  deadline?: string | null;
  /**
   * The points of the steps that a quiz asked.
   */
  max_score?: number | null;
  mode: "survey" | "quiz" | "order" | "booking" | "application" | "triage" | "attestation" | "poll" | "checklist";
  /**
   * The Interview's name.
   */
  name: string;
  /**
   * Whether a finished quiz was passed.
   */
  passed?: boolean | null;
  /**
   * The points that a finished quiz's answers earned.
   */
  score?: number | null;
  status: "in_progress" | "finished" | "timed_out";
  /**
   * The steps of the Interview.
   */
  steps: number;
  [k: string]: unknown;
}
/**
 * A request to the LLMClient's prompt api: a :class:`smarter.apps.frontoffice.llmclient.models.LLMClientRequests`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientRequest".
 */
export interface PromptChatApiLLMClientRequest {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * LLMClientRequests.is_aggregation.
   */
  is_aggregation?: boolean | null;
  /**
   * LLMClientRequests.llmclient: the LLMClient's id.
   */
  llmclient: number;
  /**
   * LLMClientRequests.request.
   */
  request?: PromptChatApiPromptRequest | null;
  /**
   * LLMClientRequests.session_key.
   */
  session_key?: string | null;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * The prompt api's request body: the chat thread, with only the roles that LLMs accept.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptRequest".
 */
export interface PromptChatApiPromptRequest {
  /**
   * The answer to the tool call that the session's last prompt paused for. A prompt with an answer continues that prompt, and its messages are ignored. A prompt without one declines every call that waits.
   */
  confirmation?: PromptChatApiToolDecision | null;
  messages: PromptChatApiMessage[];
  session_key?: string | null;
  /**
   * The tokens of the files that the last of the messages is sent with, once the attachment api says that they are ready.
   */
  smarter_attachments?: string[] | null;
  /**
   * The answer to the question that the session's last prompt ended with. The last of the messages says the same in the person's words, e.g. the title of the option that they picked. A prompt without an answer skips the question.
   */
  smarter_content_choice_answer?: PromptChatApiContentChoiceAnswer | null;
  [k: string]: unknown;
}
/**
 * The user's answer to the tool call that a prompt paused for, sent with the session's next prompt.
 *
 * The call is :attr:`PromptChatApiPromptResult.confirmation`'s. Whoever can send the session's
 * next prompt may answer it.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiToolDecision".
 */
export interface PromptChatApiToolDecision {
  /**
   * With allow, whether the user agrees to this call for good. Only for a confirmation whose canAlwaysAllow is true.
   */
  always?: boolean;
  /**
   * allow runs the call. deny tells the LLM that the user declined it.
   */
  decision: "allow" | "deny";
  /**
   * The id of the tool call that waits: the confirmation's toolCallId.
   */
  toolCallId: string;
  [k: string]: unknown;
}
/**
 * A plugin selector's activation: a :class:`smarter.apps.backoffice.llmtool.models.PluginSelectorHistory`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPluginSelection".
 */
export interface PromptChatApiPluginSelection {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * PluginSelectorHistory.messages.
   */
  messages?: PromptChatApiMessage[] | null;
  /**
   * PluginSelectorHistory.plugin_selector: the PluginSelector's id.
   */
  plugin_selector: number;
  /**
   * PluginSelectorHistory.search_term.
   */
  search_term?: string | null;
  /**
   * PluginSelectorHistory.session_key.
   */
  session_key?: string | null;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * A plugin that the chat session used: a :class:`smarter.apps.backoffice.prompt.models.PromptPluginUsage`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptPluginUsage".
 */
export interface PromptChatApiPromptPluginUsage {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * PromptPluginUsage.input_text.
   */
  input_text?: string | null;
  /**
   * PromptPluginUsage.plugin: the PluginMeta's id.
   */
  plugin: number;
  /**
   * PromptPluginUsage.prompt: the chat session's id.
   */
  prompt: number;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * A tool call of the chat session: a :class:`smarter.apps.backoffice.prompt.models.PromptToolCall`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptToolCall".
 */
export interface PromptChatApiPromptToolCall {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * PromptToolCall.function_args.
   */
  function_args?: string | null;
  /**
   * PromptToolCall.function_name.
   */
  function_name?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * PromptToolCall.message_id: the smarter_message_id of the LLM's message that made it.
   */
  message_id?: string;
  /**
   * PromptToolCall.output: what the tool returned.
   */
  output?: string;
  /**
   * PromptToolCall.plugin: the PluginMeta's id, for a plugin.
   */
  plugin?: number | null;
  /**
   * PromptToolCall.prompt: the chat session's id.
   */
  prompt: number;
  request?: unknown;
  /**
   * PromptToolCall.resource_locator: the record locator of the plugin, MCPClient, Extension or Vectorsearch that answered it.
   */
  resource_locator?: string;
  response?: unknown;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * The LLMClient, in version 2 of the configuration.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClient".
 */
export interface PromptChatApiLLMClient {
  app_assistant?: string | null;
  /**
   * Whether the person can attach files, which the attachment api prepares for the LLM: the LLMClient's spec.config.media.attachments.
   */
  app_attachments?: boolean | null;
  app_example_prompts?: string[] | null;
  app_file_attachment?: boolean | null;
  app_info_url?: string | null;
  /**
   * Whether the chat shows a microphone, whose recordings the transcription api turns into text: the LLMClient's spec.config.media.transcription.
   */
  app_microphone?: boolean | null;
  app_name?: string | null;
  app_placeholder?: string | null;
  app_welcome_message?: string | null;
  default_model?: string | null;
  /**
   * The system prompt of a new chat session.
   */
  default_system_role?: string | null;
  deployed?: boolean | null;
  /**
   * Whether, and how, the chat asks people if they like the LLM's messages.
   */
  feedback?: PromptChatApiFeedbackSettings | null;
  id: number;
  name: string;
  provider?: string | null;
  /**
   * The look of the chat: the manifest's spec.config.styles, with snake_case keys.
   */
  styles?: PromptChatApiStyles | null;
  /**
   * The number of the LLMClient's extensions, plugins and MCPClients.
   */
  total_tools?: number | null;
  /**
   * The url of the LLMClient's prompt api.
   */
  url_llmclient: string;
  version?: string | null;
  [k: string]: unknown;
}
/**
 * The LLMClient's state.
 *
 * The complete configuration, with ``?verbose=true``, adds the rest of ``LLMClientHelper.to_json()``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiMetaData".
 */
export interface PromptChatApiMetaData {
  /**
   * True if the LLMClient requires a Smarter api key, or a logged-in user.
   */
  is_authentication_required?: boolean | null;
  /**
   * True if the request's host is a custom domain.
   */
  is_custom_domain?: boolean | null;
  is_deployed?: boolean | null;
  is_valid?: boolean | null;
  ready?: boolean | null;
  [k: string]: unknown;
}
/**
 * The LLMClient's plugins.
 *
 * The list itself is returned only in the complete configuration, with ``?verbose=true``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPluginList".
 */
export interface PromptChatApiPluginList {
  meta_data: PromptChatApiListMetaData;
  plugins?: PromptChatApiLLMClientPlugin[];
  [k: string]: unknown;
}
/**
 * A plugin of the LLMClient: a :class:`smarter.apps.frontoffice.llmclient.models.LLMClientPlugin`.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientPlugin".
 */
export interface PromptChatApiLLMClientPlugin {
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * LLMClientPlugin.llmclient: the LLMClient's id.
   */
  llmclient: number;
  plugin_meta: PromptChatApiPluginMeta;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * LLMClientPlugin.plugin_meta.
 */
export interface PromptChatApiPluginMeta {
  /**
   * MetaDataModel.annotations: a map of keys to string values, as in Kubernetes.
   */
  annotations?: {
    [k: string]: string;
  } | null;
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * MetaDataModel.description.
   */
  description?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * MetaDataModel.name, in snake_case.
   */
  name: string;
  /**
   * PluginMeta.plugin_class.
   */
  plugin_class: "static" | "api" | "skill" | "sql" | "websearch" | "imagesearch" | "filelibrary";
  /**
   * MetaDataModel.tags, by name.
   */
  tags?: string[];
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
  /**
   * MetaDataModel.version, e.g. 1.0.0.
   */
  version?: string | null;
}
/**
 * The configuration api's request body.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiConfigRequest".
 */
export interface PromptChatApiConfigRequest {
  /**
   * Start a new session, rather than continue an authenticated user's latest one.
   */
  new_session?: boolean;
  /**
   * The chat session's key. Without one, an authenticated user's latest session continues, and anyone else starts a new one.
   */
  session_key?: string | null;
  [k: string]: unknown;
}
/**
 * The configuration api's response, version 2.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiConfigResponse".
 */
export interface PromptChatApiConfigResponse {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiConfig;
  metadata?: PromptChatApiJournalMetadata1;
  [k: string]: unknown;
}
/**
 * The journal's command and thing.
 */
export interface PromptChatApiJournalMetadata1 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The configuration api's response, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiConfigResponseV1".
 */
export interface PromptChatApiConfigResponseV1 {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiConfigV1;
  metadata?: PromptChatApiJournalMetadata2;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The configuration, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiConfigV1".
 */
export interface PromptChatApiConfigV1 {
  chatbot: PromptChatApiChatbotV1;
  /**
   * The ENABLE_REACTAPP_DEBUG_MODE waffle switch.
   */
  debug_mode: boolean;
  extensions?: PromptChatApiExtensionListV1 | null;
  history: PromptChatApiHistoryV1;
  meta_data: PromptChatApiMetaData;
  plugins: PromptChatApiPluginListV1;
  /**
   * True for a workbench url.
   */
  sandbox_mode: boolean;
  /**
   * The chat session's key.
   */
  session_key: string;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The LLMClient's extensions, in version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiExtensionListV1".
 */
export interface PromptChatApiExtensionListV1 {
  extensions?: PromptChatApiLLMClientExtensionV1[];
  meta_data: PromptChatApiListMetaData;
  [k: string]: unknown;
}
/**
 * @deprecated
 * An extension of the LLMClient, in version 1, whose ``llmclient`` is renamed ``chatbot``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientExtensionV1".
 */
export interface PromptChatApiLLMClientExtensionV1 {
  /**
   * LLMClientExtensions.llmclient: the LLMClient's id.
   */
  chatbot: number;
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  enabled: boolean;
  extension: number;
  /**
   * The row's primary key.
   */
  id: number;
  name: string;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
  version?: string | null;
}
/**
 * @deprecated
 * The chat session's history, in version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiHistoryV1".
 */
export interface PromptChatApiHistoryV1 {
  /**
   * The tool call that waits for one of the LLMClient's approvers, if one does. The chat accepts no new message until it is decided, and may cancel it, which denies it.
   */
  approval?: PromptChatApiToolConfirmation | null;
  /**
   * The session's messages, which restore the chat thread.
   */
  chat_history?: PromptChatApiMessage[];
  chatbot_request_history?: PromptChatApiLLMClientRequestV1[] | null;
  /**
   * The questions with options that the LLM asked in the session, and the steps of the LLMClient's Interview that it showed, with the person's answers.
   */
  content_choices?: PromptChatApiSmarterContentChoice[];
  /**
   * The person's likes and dislikes of the session's messages, if the LLMClient takes them.
   */
  feedback?: PromptChatApiSmarterFeedback[];
  /**
   * How far the person is through the LLMClient's Interview, if the session started it.
   */
  interview?: PromptChatApiInterviewProgress | null;
  plugin_selector_history?: PromptChatApiPluginSelection[] | null;
  prompt_plugin_usage_history?: PromptChatApiPromptPluginUsage[] | null;
  prompt_tool_call_history?: PromptChatApiPromptToolCall[] | null;
}
/**
 * @deprecated
 * A request to the LLMClient's prompt api, in version 1, whose ``llmclient`` is renamed ``chatbot``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientRequestV1".
 */
export interface PromptChatApiLLMClientRequestV1 {
  /**
   * LLMClientRequests.llmclient: the LLMClient's id.
   */
  chatbot: number;
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  is_aggregation?: boolean | null;
  request?: PromptChatApiPromptRequest | null;
  session_key?: string | null;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * @deprecated
 * The LLMClient's plugins, in version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPluginListV1".
 */
export interface PromptChatApiPluginListV1 {
  meta_data: PromptChatApiListMetaData;
  plugins?: PromptChatApiLLMClientPluginV1[];
  [k: string]: unknown;
}
/**
 * @deprecated
 * A plugin of the LLMClient, in version 1, whose ``llmclient`` is renamed ``chatbot``.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLLMClientPluginV1".
 */
export interface PromptChatApiLLMClientPluginV1 {
  /**
   * LLMClientPlugin.llmclient: the LLMClient's id.
   */
  chatbot: number;
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  plugin_meta: PromptChatApiPluginMeta1;
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
}
/**
 * A plugin's metadata: a :class:`smarter.apps.backoffice.llmtool.models.PluginMeta`.
 *
 * Its owner is left out: the configuration never includes a user's profile.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPluginMeta".
 */
export interface PromptChatApiPluginMeta1 {
  /**
   * MetaDataModel.annotations: a map of keys to string values, as in Kubernetes.
   */
  annotations?: {
    [k: string]: string;
  } | null;
  /**
   * TimestampedModel.created_at.
   */
  created_at?: string | null;
  /**
   * MetaDataModel.description.
   */
  description?: string | null;
  /**
   * The row's primary key.
   */
  id: number;
  /**
   * MetaDataModel.name, in snake_case.
   */
  name: string;
  /**
   * PluginMeta.plugin_class.
   */
  plugin_class: "static" | "api" | "skill" | "sql" | "websearch" | "imagesearch" | "filelibrary";
  /**
   * MetaDataModel.tags, by name.
   */
  tags?: string[];
  /**
   * TimestampedModel.updated_at.
   */
  updated_at?: string | null;
  /**
   * MetaDataModel.version, e.g. 1.0.0.
   */
  version?: string | null;
}
/**
 * The journal's command and thing.
 */
export interface PromptChatApiJournalMetadata2 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * The error of a failed request: the same shape for every error of the configuration and prompt apis.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiErrorBody".
 */
export interface PromptChatApiErrorBody {
  /**
   * A human-readable description, which Smarter Chat displays.
   */
  description: string;
  /**
   * The name of the error's class, e.g. NotFound or LLMProviderError.
   */
  errorClass: string;
  /**
   * The http status.
   */
  status: number;
  [k: string]: unknown;
}
/**
 * The body of an error response of the configuration or prompt apis, in both versions of the contract.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiErrorResponse".
 */
export interface PromptChatApiErrorResponse {
  api?: string | null;
  error: PromptChatApiErrorBody;
  metadata?: PromptChatApiJournalMetadata3 | null;
  [k: string]: unknown;
}
/**
 * The journal's record of a request, which every journaled response carries.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiJournalMetadata".
 */
export interface PromptChatApiJournalMetadata3 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * The variant of the LLMClient's A/B test that answered: the value of a ``smarter_experiment`` key.
 *
 * In a split test, it is the variant that answers the session. In a side-by-side test, it is the variant that wrote
 * the second answer of the pair that the response shows, if it shows one. The chat doesn't show it. It is in the
 * response so that the journal records which settings wrote each answer.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiExperimentVariant".
 */
export interface PromptChatApiExperimentVariant {
  /**
   * The name of the A/B test, the manifest's spec.config.experiment.name.
   */
  experiment: string;
  /**
   * The model that wrote the variant's answer.
   */
  model?: string | null;
  /**
   * The temperature of the variant's request.
   */
  temperature?: number | null;
  /**
   * 'a', the LLMClient's own settings, or the name of one of the variants.
   */
  variant: string;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The parsed body of a failed prompt, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFailureV1".
 */
export interface PromptChatApiFailureV1 {
  error: PromptChatApiProviderErrorV1;
  response: PromptChatApiCompletionV1;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The LLM provider's error, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiProviderErrorV1".
 */
export interface PromptChatApiProviderErrorV1 {
  message: string;
  status: number;
  [k: string]: unknown;
}
/**
 * The feedback api's request body: a person's vote on one of the LLM's messages, which replaces their last.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFeedbackRequest".
 */
export interface PromptChatApiFeedbackRequest {
  /**
   * The chat session's key, unless the session_key query parameter has it.
   */
  session_key?: string | null;
  smarter_feedback: PromptChatApiFeedback;
  [k: string]: unknown;
}
/**
 * The feedback api's response.
 *
 * It is the vote, as it was saved, the side-by-side pair, with the person's pick, or whether the visitor's profile
 * was deleted.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiFeedbackResponse".
 */
export interface PromptChatApiFeedbackResponse {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiSmarterFeedback | PromptChatApiSmarterContentChoice | PromptChatApiSmarterForgotten;
  metadata?: PromptChatApiJournalMetadata4;
  [k: string]: unknown;
}
/**
 * The answer to a request to forget the visitor.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterForgotten".
 */
export interface PromptChatApiSmarterForgotten {
  /**
   * True if the LLMClient had a profile of the visitor, which it deleted.
   */
  smarter_forgotten: boolean;
  [k: string]: unknown;
}
/**
 * The journal's record of a request, which every journaled response carries.
 */
export interface PromptChatApiJournalMetadata4 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * The feedback api's request body that asks the LLMClient to forget the visitor.
 *
 * It deletes the visitor's profile, and the facts that the LLMClient remembers about them.
 *
 * The visitor is the one whom the request's ``X-Smarter-Visitor`` header, or its user's token, names. Their chat
 * sessions and votes stay, and no longer name them.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiForgetRequest".
 */
export interface PromptChatApiForgetRequest {
  /**
   * The chat session's key, unless the session_key query parameter has it.
   */
  session_key?: string | null;
  /**
   * Always true.
   */
  smarter_forget_me: true;
  [k: string]: unknown;
}
/**
 * @deprecated
 * A prompt's result, version 1: an AWS Lambda style response, whose body is a JSON string.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiLambdaResponseV1".
 */
export interface PromptChatApiLambdaResponseV1 {
  /**
   * A PromptChatApiCompletionV1, or a PromptChatApiFailureV1, as a JSON string.
   */
  body: string;
  headers?: {
    [k: string]: string;
  };
  isBase64Encoded?: boolean;
  statusCode: number;
  [k: string]: unknown;
}
/**
 * The feedback api's request body for a side-by-side pair: the person's pick of one of its two answers, both, or.
 *
 * neither, which is final.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPickRequest".
 */
export interface PromptChatApiPickRequest {
  /**
   * The chat session's key, unless the session_key query parameter has it.
   */
  session_key?: string | null;
  smarter_content_choice_answer: PromptChatApiContentChoiceAnswer1;
  [k: string]: unknown;
}
/**
 * A person's answer to a question that the LLM asked: the value of a ``smarter_content_choice_answer`` key.
 */
export interface PromptChatApiContentChoiceAnswer1 {
  /**
   * The person has no opinion either way about a pair whose allow_no_opinion is true. Its picks are then an empty list.
   */
  no_opinion?: boolean;
  /**
   * The answer that the person wrote themselves, if the question allows one. The prompt's message must contain it, because that is where the LLM reads it.
   */
  other?: string;
  /**
   * The numbers of the options that the person picked, from 1. For a pair, both are [1, 2], and neither is an empty list.
   *
   * @maxItems 10
   */
  picks: number[];
  /**
   * The id of the LLM's message that asked the question.
   */
  smarter_message_id: string;
  [k: string]: unknown;
}
/**
 * The data of a ``progress`` event: a step of a running prompt.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiProgressEvent".
 */
export interface PromptChatApiProgressEvent {
  /**
   * A short sentence, which Smarter Chat displays as is.
   */
  message: string;
  type:
    | "llm_request"
    | "tool_requested"
    | "tool_responded"
    | "plugin_called"
    | "mcp_tool_called"
    | "mcp_tool_responded"
    | "mcp_tool_failed";
  [k: string]: unknown;
}
/**
 * The data of the final ``result`` event.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiProgressResult".
 */
export interface PromptChatApiProgressResult {
  /**
   * Exactly the JSON of a non-streaming response.
   */
  response: PromptChatApiPromptResponse | PromptChatApiPromptResponseV1 | PromptChatApiErrorResponse;
  /**
   * The prompt's http status.
   */
  status: number;
  [k: string]: unknown;
}
/**
 * The prompt api's response, version 2.
 *
 * A failed prompt has ``error`` too, and its http status is the LLM provider's. Its ``data.messages``
 * include a ``smarter_error`` message, which is also saved in the session's history.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptResponse".
 */
export interface PromptChatApiPromptResponse {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiPromptResult;
  error?: PromptChatApiErrorBody | null;
  metadata?: PromptChatApiJournalMetadata5;
  [k: string]: unknown;
}
/**
 * The result of a prompt, version 2.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptResult".
 */
export interface PromptChatApiPromptResult {
  /**
   * The LLM's chat completion, in the format of the OpenAI api: its choices and usage.
   */
  completion?: PromptChatApiCompletion | null;
  /**
   * The tool call that the prompt paused for, until the user allows or denies it. The prompt's completion is then the LLM's request for tools, and the session's next prompt answers it.
   */
  confirmation?: PromptChatApiToolConfirmation | null;
  contract?: 2;
  /**
   * The messages that the prompt added to the chat thread, in order.
   */
  messages?: PromptChatApiMessage[];
  /**
   * The plugins that Smarter selected.
   */
  plugins?: string[];
  /**
   * The question that the LLM asks instead of a reply, if the client lists content-choices in its X-Smarter-Capabilities header, and the LLMClient's manifest turns such questions on, or the step of the LLMClient's Interview that waits. The session's next prompt answers it.
   */
  smarter_content_choice?: PromptChatApiContentChoice | null;
  /**
   * The variant of the LLMClient's split A/B test that answered, if the session is part of one.
   */
  smarter_experiment?: PromptChatApiExperimentVariant | null;
  /**
   * How far the person is through the LLMClient's Interview, if it has one and the chat started it.
   */
  smarter_interview?: PromptChatApiInterviewProgress | null;
  /**
   * The conversation, after this prompt, as the request body that Smarter sends to the LLM provider, in the Provider's own api: OpenAI's Chat Completions, or Anthropic's Messages. In the web console's workbench only.
   */
  smarter_provider_request?: (PromptChatApiProviderRequest | PromptChatApiAnthropicRequest) | null;
  /**
   * The prompt's http status: 200, or the LLM provider's error status.
   */
  status: number;
  /**
   * The functions that the LLM could call.
   */
  tools?: string[];
  [k: string]: unknown;
}
/**
 * The chat session's conversation, as the request body that Smarter sends to the LLM provider.
 *
 * It is a request to an OpenAI-compatible ``v1/chat/completions`` api, without any of Smarter's own
 * content: no ``smarter`` or ``smarter_error`` messages, no ``smarter_*`` fields, no api url or key.
 * A Provider of Anthropic's api gets a :class:`PromptChatApiAnthropicRequest` instead.
 * It can be sent with curl, or pasted into the Prompt Passthrough page. Its messages are the whole
 * conversation, including the latest answer, so that a prompt engineer can add the next user
 * message. Its model, temperature, token limit and tools are the latest prompt's.
 *
 * A prompt's result includes it, as ``smarter_provider_request``, in the web console's workbench only, whose
 * Smarter Chat saves it as a JSON file. Fields without a value are left out.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiProviderRequest".
 */
export interface PromptChatApiProviderRequest {
  max_completion_tokens?: number | null;
  /**
   * The conversation's system, user, assistant and tool messages.
   */
  messages?: PromptChatApiMessage[];
  /**
   * The LLM's model, e.g. gpt-4o-mini.
   */
  model?: string | null;
  /**
   * none, for a model that requires it with tools.
   */
  reasoning_effort?: string | null;
  temperature?: number | null;
  /**
   * auto, when the request has tools.
   */
  tool_choice?: string | null;
  /**
   * The function definitions that the LLM may call, in the OpenAI format.
   */
  tools?:
    | {
        [k: string]: JsonValue;
      }[]
    | null;
  [k: string]: unknown;
}
/**
 * The journal's record of a request, which every journaled response carries.
 */
export interface PromptChatApiJournalMetadata5 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * @deprecated
 * The prompt api's response, version 1.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiPromptResponseV1".
 */
export interface PromptChatApiPromptResponseV1 {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiLambdaResponseV1;
  metadata?: PromptChatApiJournalMetadata6;
  [k: string]: unknown;
}
/**
 * The journal's record of a request, which every journaled response carries.
 */
export interface PromptChatApiJournalMetadata6 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
/**
 * A recording of what a person said into the chat's microphone.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiRecording".
 */
export interface PromptChatApiRecording {
  /**
   * The recording, base64-encoded: at most about three minutes.
   */
  data: string;
  /**
   * The recording's format, e.g. webm.
   */
  format: "webm" | "ogg" | "mp4" | "m4a" | "mp3" | "wav";
  [k: string]: unknown;
}
/**
 * The transcription api's data.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiSmarterTranscript".
 */
export interface PromptChatApiSmarterTranscript {
  smarter_transcription: PromptChatApiTranscript;
  [k: string]: unknown;
}
/**
 * What a recording says, which the chat puts in the message box for the person to read and change.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiTranscript".
 */
export interface PromptChatApiTranscript {
  /**
   * The text.
   */
  text: string;
  [k: string]: unknown;
}
/**
 * The transcription api's request body: a recording, to turn into text.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiTranscriptionRequest".
 */
export interface PromptChatApiTranscriptionRequest {
  /**
   * The chat session's key, unless the session_key query parameter has it.
   */
  session_key?: string | null;
  smarter_transcription: PromptChatApiRecording;
  [k: string]: unknown;
}
/**
 * The transcription api's response: the recording's text.
 *
 * This interface was referenced by `SmarterChatAPIContract`'s JSON-Schema
 * via the `definition` "PromptChatApiTranscriptionResponse".
 */
export interface PromptChatApiTranscriptionResponse {
  /**
   * The api version, e.g. "smarter.sh/v1".
   */
  api: string;
  data: PromptChatApiSmarterTranscript;
  metadata?: PromptChatApiJournalMetadata7;
  [k: string]: unknown;
}
/**
 * The journal's record of a request, which every journaled response carries.
 */
export interface PromptChatApiJournalMetadata7 {
  /**
   * The journal's command, e.g. prompt.
   */
  command?: string | null;
  /**
   * The journal's thing, e.g. LLMClient.
   */
  thing?: string | null;
  [k: string]: unknown;
}
