const PREC = {
  OR: 1,
  COMPARE: 2,
  MATH: 3,
  UNARY: 4,
  MEMBER: 5,
  POSTFIX: 6,
};

module.exports = grammar({
  name: "hyperscript",

  externals: ($) => [$.query_literal, $._lt, $._lte, $.class_literal, $.js_body, $._transition_over, $._transition_using, $._feature_on, $._feature_init, $._template_chars, $._possessive_s, $._single_string, $._show_when, $._cont_called, $._cont_from, $._cont_giving, $._cont_for, $._dont],

  extras: ($) => [/[ \t\r\f]+/, $.comment],

  word: ($) => $.identifier,

  supertypes: ($) => [$.feature, $.command, $.literal, $.dom_literal],

  conflicts: ($) => [
    [$.event_predicate, $.special_identifier],
    [$.command_sequence],
    [$.set_command, $.set_feature],
    [$._closest_to_expression],
  ],

  inline: ($) => [],

  rules: {

    source_file: ($) =>
      seq(
        repeat($._sep),
        optional(choice(prec(1, $.feature_script), $.command_script)),
      ),

    feature_script: ($) => $.feature_sequence,
    command_script: ($) => alias($.command_sequence, $.command_sequence_top),

    _sep: (_) => token(/(?:[;\n][ \t\r\f]*)+/),

    _cmd_sep: ($) => choice("then", $._sep),

    feature_sequence: ($) =>
      prec.right(
        seq(
          $.feature,
          repeat(
            choice(
              alias($._behavior_on_feature, $.on_feature),
              alias($._behavior_init_feature, $.init_feature),
              seq($._sep, $.feature),
            ),
          ),
          optional($._sep),
        ),
      ),

    feature: ($) =>
      choice(
        $.on_feature,
        $.init_feature,
        $.def_feature,
        $.behavior_feature,
        $.eventsource_feature,
        $.socket_feature,
        $.worker_feature,
        $.when_feature,
        $.set_feature,
        $.intercept_feature,
      ),

    set_feature: ($) =>
      prec.dynamic(
        -1,
        seq(
          "set",
          field("target", $._target_expression),
          "to",
          field("value", $.expression),
        ),
      ),

    intercept_feature: ($) =>
      seq(
        "intercept",
        field("scope", $.path_pattern),
        repeat1(seq(repeat1($._sep), choice(
          $.precache_clause,
          $.route_rule,
          $.offline_fallback,
        ))),
        repeat($._sep),
        "end",
      ),

    precache_clause: ($) =>
      seq(
        "precache",
        field("path", $.path_pattern),
        repeat(seq(",", field("path", $.path_pattern))),
        optional(seq("as", field("version", $.string))),
      ),

    route_rule: ($) =>
      seq(
        "on",
        field("pattern", $.path_pattern),
        repeat(seq(",", field("pattern", $.path_pattern))),
        "use",
        field("strategy", alias(choice($.hyphenated_identifier, $.identifier), $.strategy)),
      ),

    offline_fallback: ($) =>
      seq("offline", "fallback", field("path", $.path_pattern)),

    path_pattern: (_) => token(/[\/*][A-Za-z0-9_\-.\/*]*/),

    when_feature: ($) =>
      prec.right(
        seq(
          "when",
          field("watch", $._target_expression),
          repeat(seq("or", field("watch", $._target_expression))),
          "changes",
          field("body", $.feature_body),
          optional("end"),
        ),
      ),

    on_feature: ($) =>
      prec.right(
        seq(
          choice("on", alias($._feature_on, "on")),
          field("events", $.event_spec),
          field("body", $.feature_body),
          optional(field("catch", $.catch_block)),
          optional(field("finally", $.finally_block)),
          optional("end"),
        ),
      ),

    init_feature: ($) =>
      prec.right(
        seq(
          choice("init", alias($._feature_init, "init")),
          optional("immediately"),
          field("body", $.feature_body),
          optional("end"),
        ),
      ),

    feature_body: ($) => seq(repeat($._cmd_sep), $.command_sequence),

    def_feature: ($) =>
      prec.right(seq(
        "def",
        field("name", choice($.dotted_identifier, $.identifier)),
        optional(field("params", $.param_list)),
        field("body", $.feature_body),
        optional(field("catch", $.catch_block)),
        optional(field("finally", $.finally_block)),
        optional("end"),
      )),

    catch_block: ($) =>
      seq(
        "catch",
        field("error", $.identifier),
        field("body", $.feature_body),
      ),

    finally_block: ($) =>
      seq(
        "finally",
        field("body", $.feature_body),
      ),

    behavior_feature: ($) =>
      seq(
        "behavior",
        field("name", $.identifier),
        optional(field("params", $.param_list)),
        field("body", $.behavior_body),
        optional($._sep),
        "end",
      ),

    behavior_body: ($) =>
      repeat1(
        choice(
          alias($._behavior_on_feature, $.on_feature),
          alias($._behavior_init_feature, $.init_feature),
        ),
      ),

    _behavior_on_feature: ($) =>
      prec.right(
        seq(
          alias($._feature_on, "on"),
          field("events", $.event_spec),
          field("body", $.feature_body),
          optional(field("catch", $.catch_block)),
          optional(field("finally", $.finally_block)),
          optional("end"),
        ),
      ),

    _behavior_init_feature: ($) =>
      prec.right(
        seq(
          alias($._feature_init, "init"),
          optional("immediately"),
          field("body", $.feature_body),
          optional("end"),
        ),
      ),

    eventsource_feature: ($) =>
      seq(
        "eventsource",
        field("name", $.identifier),
        optional(
          seq("from", field("url", choice($.naked_string, $.string, $.identifier))),
        ),
        repeat(choice(
          seq("with", "credentials"),
          seq("with", "method", field("method", $.string)),
          seq("with", "headers", field("headers", $.object_literal)),
        )),
        repeat(field("handler", $.event_handler)),
        optional($._sep),
        "end",
      ),

    socket_feature: ($) =>
      seq(
        "socket",
        field("name", $.identifier),
        field("url", choice($.naked_string, $.string, $.identifier)),
        optional(
          seq("with", "timeout", field("timeout", $.time_literal)),
        ),
        repeat(field("handler", $.event_handler)),
        optional($._sep),
        "end",
      ),

    event_handler: ($) =>
      prec.right(
        seq(
          alias($._feature_on, "on"),
          field("event", $.event_name),
          optional(seq("as", field("encoding", $.identifier))),
          field("body", $.feature_body),
          optional("end"),
        ),
      ),

    worker_feature: ($) =>
      seq(
        "worker",
        field("name", $.identifier),
        optional(field("scripts", $.argument_list)),
        repeat(
          seq(repeat1($._sep), field("member", choice($.def_feature, $.js_command))),
        ),
        optional($._sep),
        "end",
      ),

    command_sequence: ($) =>
      prec.right(
        seq(
          $.command_statement,
          repeat(seq(repeat1($._cmd_sep), $.command_statement)),
          optional($._cmd_sep),
        ),
      ),

    command_statement: ($) =>
      prec.right(
        seq(
          choice($.async_command, $.if_statement, $.repeat_statement, $.command),
          optional(seq("unless", field("unless", $.expression))),
        ),
      ),

    async_command: ($) =>
      seq("async", choice($.if_statement, $.repeat_statement, $.command)),

    event_predicate: ($) =>
      seq(
        "event",
        field("event", $._postfix),
        optional(seq("from", field("source", $._target_expression))),
      ),

    event_spec: ($) =>
      seq(
        field("event", $.event_binding),
        repeat(seq("or", field("event", $.event_binding))),
        optional(
          seq("queue", field("queue", choice("all", "first", "last", "none"))),
        ),
      ),

    event_binding: ($) =>
      seq(
        optional("every"),
        field("name", $.event_name),
        repeat($._event_binding_clause),
      ),

    _event_binding_clause: ($) =>
      choice(
        field("params", $.param_list),
        field("filter", $.filter_clause),
        seq("of", field("of", $._dom_ref)),
        field("count", $.count_filter),
        seq("from", field("source", $._target_expression)),
        seq("in", field("in", $._target_expression)),
        field("rate_limit", $.rate_limit),
        field("having", $.having_clause),
      ),

    event_name: ($) =>
      choice($.dotted_identifier, $.colon_identifier, $.hyphenated_identifier, $.identifier, $.string),

    colon_identifier: ($) =>
      seq($.identifier, repeat1(seq(":", $.identifier))),

    dotted_identifier: ($) =>
      seq($.identifier, repeat1(seq(".", $.identifier))),

    param_list: ($) =>
      seq(
        "(",
        optional(seq($.identifier, repeat(seq(",", $.identifier)))),
        ")",
      ),

    filter_clause: ($) => seq("[", $.expression, "]"),

    count_filter: ($) =>
      choice(
        $.number,
        seq($.number, "to", $.number),
        seq($.number, "and", "on"),
      ),

    rate_limit: ($) =>
      seq(
        choice("debounced", "throttled"),
        "at",
        choice($.duration, alias($._verbose_duration, $.duration)),
      ),

    having_clause: ($) =>
      seq(
        "having",
        field("property", $.identifier),
        field("value", $._target_expression),
      ),

    if_statement: ($) =>
      prec.right(
        seq(
          "if",
          field("condition", $.expression),
          repeat($._cmd_sep),
          field("consequence", $.command_sequence),
          repeat(field("else_if", $.else_if_clause)),
          optional(field("alternative", $.else_clause)),
          optional("end"),
        ),
      ),

    else_if_clause: ($) =>
      prec(1,
        seq(
          "else",
          "if",
          field("condition", $.expression),
          repeat($._cmd_sep),
          field("consequence", $.command_sequence),
        ),
      ),

    else_clause: ($) =>
      seq(
        choice("else", "otherwise"),
        repeat($._cmd_sep),
        field("alternative", $.command_sequence),
      ),

    repeat_statement: ($) =>
      choice(
        seq(
          "repeat",
          optional(field("clause", $.repeat_clause)),
          repeat1($._cmd_sep),
          field("body", $.command_sequence),
          optional(field("clause", alias($._repeat_bottom_clause, $.repeat_clause))),
          optional(field("else", $.else_clause)),
          "end",
        ),
        seq(
          "for",
          field("variable", $.identifier),
          "in",
          field("iterable", $._target_expression),
          optional(field("index", $.repeat_index)),
          repeat1($._cmd_sep),
          field("body", $.command_sequence),
          optional(field("else", $.else_clause)),
          "end",
        ),
      ),

    repeat_clause: ($) =>
      choice(
        seq("forever", optional(field("index", $.repeat_index))),
        seq(
          "while",
          field("condition", choice($.event_predicate, $.expression)),
          optional(field("index", $.repeat_index)),
        ),
        seq(
          "until",
          field("condition", choice($.event_predicate, $.expression)),
          optional(field("index", $.repeat_index)),
        ),
        seq(
          "for",
          field("variable", $.identifier),
          "in",
          field("iterable", $._target_expression),
          optional(field("index", $.repeat_index)),
        ),
        seq(
          "in",
          field("iterable", $._target_expression),
          optional(field("index", $.repeat_index)),
        ),
        seq(
          field("times", $.number),
          "times",
          optional(field("index", $.repeat_index)),
        ),
      ),

    _repeat_bottom_clause: ($) =>
      choice(
        seq("while", field("condition", choice($.event_predicate, $.expression))),
        seq("until", field("condition", choice($.event_predicate, $.expression))),
      ),

    repeat_index: ($) => seq(choice("index", seq("indexed", "by")), field("name", $.identifier)),

    command: ($) =>
      choice(
        $.js_command,
        $.set_command,
        $.put_command,
        $.add_command,
        $.remove_command,
        $.toggle_command,
        $.tell_command,
        $.hide_command,
        $.show_command,
        $.make_command,
        $.call_command,
        $.settle_command,
        $.wait_command,
        $.send_command,
        $.return_command,
        $.throw_command,
        $.halt_command,
        $.break_command,
        $.continue_command,
        $.transition_command,
        $.fetch_command,
        $.log_command,
        $.beep_command,
        $.install_command,
        $.live_command,
        $.bind_command,
        $.open_command,
        $.close_command,
        $.focus_command,
        $.blur_command,
        $.empty_command,
        $.clear_command,
        $.reset_command,
        $.select_command,
        $.swap_command,
        $.ask_command,
        $.answer_command,
        $.speak_command,
        $.scroll_command,
        $.morph_command,
        $.render_command,
        $.exit_command,
        $.breakpoint_command,
        $.view_transition_command,
        $.default_command,
        $.invocation_command,
        $.generic_command,
      ),

    beep_command: ($) =>
      seq("beep", token.immediate("!"), optional(field("value", $.expression))),

    live_command: ($) =>
      prec.right(
        seq(
          "live",
          choice(
            seq(repeat1($._cmd_sep), field("body", $.command_sequence), "end"),
            seq(field("body", $.command_statement), "end"),
            field("body", $.command_statement),
          ),
        ),
      ),

    bind_command: ($) =>
      seq(
        "bind",
        field("from", $._target_expression),
        choice("to", "and", "with"),
        field("to", $._target_expression),
      ),

    open_command: ($) =>
      prec.right(
        seq(
          "open",
          optional("fullscreen"),
          optional(field("target", $._target_expression)),
        ),
      ),

    close_command: ($) =>
      prec.right(
        seq(
          "close",
          optional("fullscreen"),
          optional(field("target", $._target_expression)),
        ),
      ),

    focus_command: ($) =>
      prec.right(seq("focus", optional(field("target", $._target_expression)))),

    blur_command: ($) =>
      prec.right(seq("blur", optional(field("target", $._target_expression)))),

    empty_command: ($) =>
      prec.right(seq("empty", optional(field("target", $._target_expression)))),

    clear_command: ($) =>
      prec.right(seq("clear", optional(field("target", $._target_expression)))),

    reset_command: ($) =>
      prec.right(seq("reset", optional(field("target", $._target_expression)))),

    select_command: ($) =>
      prec.right(seq("select", optional(field("target", $._target_expression)))),

    swap_command: ($) =>
      seq(
        "swap",
        field("from", $._target_expression),
        "with",
        field("to", $._target_expression),
      ),

    ask_command: ($) => seq("ask", field("prompt", $.expression)),

    answer_command: ($) =>
      prec.right(
        seq(
          "answer",
          field("message", $.expression),
          optional(seq(
            "with",
            field("yes", $._target_expression),
            "or",
            field("no", $._target_expression),
          )),
        ),
      ),

    speak_command: ($) =>
      prec.right(
        seq(
          "speak",
          field("text", $.expression),
          repeat(field("option", $.speak_option)),
        ),
      ),

    speak_option: ($) =>
      seq(
        "with",
        field("name", choice("rate", "pitch", "volume", "voice", "lang")),
        field("value", $.expression),
      ),

    scroll_command: ($) =>
      prec.right(
        seq(
          "scroll",
          choice(
            seq(
              "to",
              choice(
                seq(
                  optional("the"),
                  choice("top", "bottom", "left", "right", "middle", "center"),
                  optional(seq("of", field("target", alias($._element_ref, $.expression)))),
                ),
                field("target", $._target_expression),
              ),
              optional(seq("in", field("container", alias($._element_ref, $.expression)))),
              optional(seq(choice("+", "-"), field("offset", $.css_measurement))),
              optional(choice("smoothly", "instantly")),
            ),
            seq(
              optional(field("target", $._target_expression)),
              optional(choice("up", "down", "left", "right")),
              "by",
              field("amount", choice($.css_measurement, $.number)),
              optional(choice("smoothly", "instantly")),
            ),
          ),
        ),
      ),

    morph_command: ($) =>
      seq(
        "morph",
        field("target", $._target_expression),
        "to",
        field("value", $.expression),
      ),

    render_command: ($) =>
      prec.right(
        seq(
          "render",
          field("template", $._target_expression),
          optional(seq(
            "with",
            field("args", alias($._named_argument_list_bare, $.named_argument_list)),
          )),
        ),
      ),

    _named_argument_list_bare: ($) =>
      seq($.named_argument, repeat(seq(",", $.named_argument))),

    exit_command: (_) => "exit",
    breakpoint_command: (_) => "breakpoint",

    view_transition_command: ($) =>
      seq(
        "start",
        optional("a"),
        "view",
        "transition",
        optional(seq("using", field("using", choice($.string, $.backtick_string, $.identifier)))),
        repeat1($._cmd_sep),
        field("body", $.command_sequence),
        "end",
      ),

    install_command: ($) =>
      seq(
        "install",
        field("behavior", choice($.dotted_identifier, $.identifier)),
        optional(field("args", $.named_argument_list)),
      ),

    named_argument_list: ($) =>
      seq(
        "(",
        optional(
          seq(
            $.named_argument,
            repeat(seq(",", $.named_argument)),
          ),
        ),
        ")",
      ),

    named_argument: ($) =>
      seq(
        field("name", $.identifier),
        ":",
        field("value", $._target_expression),
      ),

    js_command: ($) =>
      seq(
        "js",
        optional(field("params", $.param_list)),
        field("body", $.js_body),
        "end",
      ),

    set_command: ($) =>
      choice(
        seq(
          "set",
          optional($.scope_modifier),
          field("target", $._target_expression),
          "to",
          field("value", $.expression),
        ),
        seq(
          "set",
          field("value", $.object_literal),
          "on",
          field("target", $._target_expression),
        ),
      ),

    scope_modifier: (_) => choice("global", "element", "local"),

    default_command: ($) =>
      seq(
        "default",
        field("target", $._target_expression),
        "to",
        field("value", $.expression),
      ),

    put_command: ($) =>
      prec.right(
        PREC.POSTFIX + 1,
        seq(
          "put",
          field("value", $.expression),
          field("position", choice(
            "into",
            "in",
            "before",
            "after",
            seq("at", optional("the"), "start", "of"),
            seq("at", optional("the"), "end", "of"),
          )),
          field("target", $._target_expression),
        ),
      ),

    _dom_list_item: ($) =>
      choice(
        $.class_literal,
        $.id_literal,
        $.attribute_literal,
        $.query_literal,
        $.attribute_query_literal,
        $.style_property,
      ),

    add_command: ($) =>
      seq(
        "add",
        field("what", $._target_expression),
        repeat(field("what", $._dom_list_item)),
        optional(seq("to", field("target", $._target_expression))),
        optional(seq(alias($._show_when, "when"), field("when", $.expression))),
      ),

    remove_command: ($) =>
      seq(
        "remove",
        field("what", $._target_expression),
        repeat(field("what", $._dom_list_item)),
        optional(seq("from", field("target", $._target_expression))),
        optional(seq(alias($._show_when, "when"), field("when", $.expression))),
      ),

    toggle_command: ($) =>
      prec.right(seq(
        "toggle",
        choice(
          seq("between", field("from", $._toggle_value), "and", field("to", $._toggle_value)),
          seq(
            field("property", alias($._toggle_style_prop, $.style_property_name)),
            "of",
            field("what", $._target_expression),
            optional(seq(
              "between",
              field("value", $._toggle_value),
              repeat(seq(choice(",", "and"), field("value", $._toggle_value))),
            )),
          ),
          seq(
            field("what", $._target_expression),
            optional(seq(
              "between",
              field("value", $._toggle_value),
              repeat(seq(choice(",", "and"), field("value", $._toggle_value))),
            )),
          ),
        ),
        repeat(choice(
          seq(choice("on", "in"), field("target", $._target_expression)),
          seq("for", field("duration", $.time_literal)),
          seq("until", field("until_event", $.event_name),
            optional(seq("from", field("until_source", $._target_expression)))),
        )),
      )),

    _toggle_value: ($) =>
      choice($.literal, $._dom_ref, $.identifier, $.special_identifier),

    _toggle_style_prop: ($) => prec(1, $.style_property),

    hide_command: ($) => seq("hide", optional($._visibility_command_body)),
    show_command: ($) => seq("show", optional($._visibility_command_body)),

    _visibility_command_body: ($) =>
      choice(
        seq(field("target", $._target_expression), repeat($._visibility_clause)),
        repeat1($._visibility_clause),
      ),

    _visibility_clause: ($) =>
      choice(
        seq("in", field("in", $._target_expression)),
        seq(alias($._show_when, "when"), field("when", $.expression)),
        seq("with", field("strategy", $._target_expression)),
      ),

    make_command: ($) =>
      seq(
        "make",
        optional(choice("a", "an")),
        field("type", choice($.dotted_identifier, $.identifier, $.query_literal)),
        optional(
          seq(
            choice("from", "with"),
            field("args", $._expression_list),
          ),
        ),
        optional(seq(choice("called", alias($._cont_called, "called")), field("name", $.identifier))),
      ),

    call_command: ($) => seq(choice("call", "get"), field("fn", $.expression)),

    tell_command: ($) =>
      prec.right(
        seq(
          "tell",
          field("target", $._target_expression),
          repeat($._cmd_sep),
          field("body", $.command_sequence),
          optional("end"),
        ),
      ),

    settle_command: ($) =>
      prec.right(seq("settle", optional(field("target", $._target_expression)))),

    wait_command: ($) =>
      seq(
        "wait",
        choice(
          field("time", $.time_literal),
          seq(
            "for",
            field("event", $.wait_event),
            repeat(seq("or", field("event", $.wait_event))),
            optional(seq("or", field("timeout", $.time_literal))),
          ),
        ),
      ),

    wait_event: ($) =>
      seq(
        optional(choice("a", "an", "the")),
        optional("event"),
        field("name", $.event_name),
        optional(field("params", $.param_list)),
        optional(seq("from", field("source", $._target_expression))),
      ),

    send_command: ($) =>
      seq(
        choice("send", "trigger"),
        field("event", $.event_name),
        optional(field("args", $.named_argument_list)),
        optional(
          seq(choice("to", "on"), field("target", $._target_expression)),
        ),
      ),

    fetch_command: ($) =>
      seq(
        "fetch",
        field("url", choice($.naked_string, $.string, $.backtick_string)),
        optional(seq("as", optional(choice("a", "an")),
          field("as", $.identifier))),
        optional(choice(
          field("options", $.object_literal),
          seq("with", field("options", choice($.fetch_options, $.object_literal))),
        )),
        optional(choice(seq("do", "not", "throw"), seq(alias($._dont, "don't"), "throw"))),
      ),

    fetch_options: ($) =>
      seq(
        $.named_argument,
        repeat(seq(",", $.named_argument)),
      ),

    log_command: ($) =>
      seq(
        "log",
        optional(
          seq(
            field("value", $.expression),
            repeat(seq(",", field("value", $.expression))),
            optional(seq("with", field("logger", $._target_expression))),
          ),
        ),
      ),

    return_command: ($) => seq("return", optional($.expression)),
    throw_command: ($) => seq("throw", $.expression),

    halt_command: ($) =>
      seq("halt", optional($._target_expression)),

    break_command: (_) => "break",
    continue_command: (_) => "continue",

    invocation_command: ($) =>
      prec(
        1,
        seq(
          field("callee", $.identifier),
          field("args", $.argument_list),
          optional(
            seq(
              optional(
                field(
                  "prep",
                  choice("to", "on", "with", "into", "from", "at", "by"),
                ),
              ),
              field("receiver", $.expression),
            ),
          ),
        ),
      ),

    generic_command: ($) =>
      prec.right(
        -1,
        seq(
          field("name", $.identifier),
          repeat1(field("arg", $._generic_arg)),
        ),
      ),

    _generic_arg: ($) =>
      choice(
        $._primary_no_parens,
        seq("|", field("flag", $.identifier)),
        alias("end", $.identifier),
        $.in_expression,
        alias($._generic_the_closest, $.the_expression),
        alias($._cont_from, "from"),
        alias($._cont_for, "for"),
        alias($._cont_giving, $.identifier),
      ),

    _generic_the_closest: ($) =>
      prec(1, seq("the", alias($._closest_to_expression, $.closest_expression))),

    _primary_no_parens: ($) =>
      choice(
        $.literal,
        $.special_identifier,
        prec.left(seq($.identifier, repeat1($.possessive_access))),
        $.identifier,
        $._dom_ref,
        $._keyword_as_arg,
      ),

    _keyword_as_arg: (_) =>
      choice(
        "to", "from", "the", "a", "an", "of", "on", "at", "with",
        "into", "before", "after", "as", "for",
        "match",
      ),

    transition_command: ($) =>
      seq(
        "transition",
        optional(field("target", choice(
          "my", "its",
          alias($._transition_poss_target, $.expression),
          "the",
        ))),
        choice(
          repeat1($.transition_inline),
          seq($._sep, field("body", $.transition_block)),
        ),
      ),

    _transition_poss_target: ($) =>
      seq($.the_expression, alias($._possessive_s, "'s")),

    transition_inline: ($) =>
      seq(
        field("property", $.style_property_name),
        optional(seq("from", field("from", $._target_expression))),
        "to",
        field("to", $._target_expression),
        optional(
          choice(
            seq("over", field("duration", $._target_expression)),
            seq("using", field("using", $._target_expression)),
          ),
        ),
      ),

    transition_block: ($) =>
      seq(
        field("property", $.style_property_name),
        $._sep,
        optional(seq("from", field("from", $._target_expression), $._sep)),
        "to",
        field("to", $._target_expression),
        optional(
          choice(
            seq(alias($._transition_over, "over"), field("duration", $._target_expression)),
            seq(alias($._transition_using, "using"), field("using", $._target_expression)),
          ),
        ),
      ),

    style_property_name: ($) => choice($.style_property, $.identifier),
    style_property: (_) => token(seq("*", /[A-Za-z_-][A-Za-z0-9_-]*/)),

    expression: ($) => $._logical,

    _target_expression: ($) => alias($._of, $.expression),

    _element_ref: ($) =>
      choice($.identifier, $.special_identifier, $._dom_ref),

    _logical: ($) => choice($.logical_expression, $._coll),

    logical_expression: ($) =>
      prec.left(
        PREC.OR,
        seq($._logical, field("operator", choice("or", "and")), $._coll),
      ),

    _coll: ($) => choice($.collection_expression, $.block_literal, $._compare),

    _compare: ($) => choice($.comparison_expression, $.not_exists_expression, $._math),

    comparison_expression: ($) =>
      prec.left(
        PREC.COMPARE,
        choice(
          seq(
            $._math,
            field("operator", $.comparison_operator),
            $._math,
            optional($.ignoring_case),
          ),
          seq(
            $._math,
            field("operator", alias($._is_between, $.comparison_operator)),
            field("lower", $._math),
            "and",
            field("upper", $._math),
          ),
        ),
      ),

    _is_between: (_) => seq("is", optional("not"), "between"),

    ignoring_case: (_) => seq("ignoring", "case"),

    comparison_operator: ($) =>
      prec.right(
        choice(
          "==",
          "!=",
          "===",
          alias($._lt, "<"),
          alias($._lte, "<="),
          ">",
          ">=",
          prec(2, seq("is", "greater", "than", "or", "equal", "to")),
          prec(2, seq("is", "less", "than", "or", "equal", "to")),
          prec(1, seq("is", "greater", "than")),
          prec(1, seq("is", "less", "than")),
          prec(1, seq("is", "equal", "to")),
          prec(1, seq("is", "not", "equal", "to")),
          prec(1, seq("is", "really", "equal", "to")),
          prec(1, seq("is", "not", "really", "equal", "to")),
          prec(1, seq("is", choice("a", "an"))),
          prec(1, seq("is", "not", choice("a", "an"))),
          prec(1, seq("is", "in")),
          seq("is", optional("not")),
          seq("am", optional("not")),
          "equals",
          seq("really", "equals"),
          "matches",
          "match",
          "contains",
          "contain",
          "includes",
          seq(choice("do", "does"), "not", choice("match", "contain", "include")),
          seq("starts", "with"),
          seq("ends", "with"),
          "precedes",
          "follows",
          "precede",
          "follow",
          seq("does", "not", choice("precede", "follow")),
        ),
      ),

    not_exists_expression: ($) =>
      prec.left(
        PREC.COMPARE,
        seq($._math, choice("does", "do"), "not", "exist"),
      ),

    _math: ($) => choice($.math_expression, $._unary),

    math_expression: ($) =>
      prec.left(
        PREC.MATH,
        seq($._math, field("operator", choice("+", "-", "*", "/", "mod")), $._unary),
      ),

    _unary: ($) => choice($.unary_expression, $.some_expression, $._of),

    collection_expression: ($) =>
      prec.left(
        PREC.UNARY,
        seq(
          choice($._of, $.collection_expression),
          repeat1($._collection_clause),
        ),
      ),

    _collection_clause: ($) =>
      choice(
        $.where_clause,
        $.sorted_by_clause,
        $.mapped_to_clause,
        $.split_by_clause,
        $.joined_by_clause,
      ),

    where_clause: ($) =>
      seq("where", field("condition", alias($._compare, $.expression))),
    sorted_by_clause: ($) =>
      seq("sorted", "by", field("key", $._target_expression), optional("descending")),
    mapped_to_clause: ($) => seq("mapped", "to", field("value", $._target_expression)),
    split_by_clause: ($) => seq("split", "by", field("separator", $._target_expression)),
    joined_by_clause: ($) => seq("joined", "by", field("separator", $._target_expression)),

    unary_expression: ($) =>
      prec(PREC.UNARY, seq(field("operator", choice("not", "no", "!", "-", "+", "async")), $._unary)),

    beep_expression: ($) =>
      prec.right(PREC.UNARY, seq("beep", token.immediate("!"), $._postfix, optional($.in_expression))),

    some_expression: ($) =>
      prec(PREC.UNARY, seq("some", $._unary)),

    _of: ($) => choice($.of_expression, $._postfix),

    of_expression: ($) =>
      prec.left(
        PREC.POSTFIX,
        seq(field("property", $._postfix), "of", field("owner", $._postfix)),
      ),

    _postfix: ($) =>
      prec.left(
        PREC.POSTFIX,
        seq(
          $._primary,
          repeat(
            choice(
              $.member_access,
              $.attr_access,
              $.index_access,
              field("args", $.argument_list),
              $.as_expression,
              $.in_expression,
              $.exists_expression,
              $.possessive_access,
            ),
          ),
        ),
      ),

    member_access: ($) =>
      prec.left(PREC.MEMBER, seq(token.immediate("."), field("property", $.identifier))),

    attr_access: ($) =>
      prec.left(PREC.MEMBER, seq("@", field("attribute", $.attribute_name))),

    index_access: ($) =>
      prec.left(
        PREC.MEMBER,
        seq(token.immediate("["), field("index", $.expression), "]"),
      ),

    as_expression: ($) =>
      prec.left(PREC.MEMBER, seq(
        "as",
        optional(choice("a", "an")),
        field("type", $.identifier),
        repeat(seq("|", field("type", $.identifier))),
      )),

    in_expression: ($) =>
      prec.left(PREC.MEMBER, seq("in", field("context", $._primary))),

    exists_expression: (_) => prec.left(PREC.MEMBER, "exists"),

    possessive_access: ($) =>
      prec.left(
        PREC.MEMBER,
        seq(
          alias($._possessive_s, "'s"),
          choice(
            field("property", $.identifier),
            field("property", $.style_property),
            seq("@", field("attribute", $.attribute_name)),
            seq("attribute", field("attribute", alias($._attr_string, $.string_like))),
          ),
        ),
      ),

    _primary: ($) =>
      choice(
        $.literal,
        $.special_identifier,
        $.identifier,
        $.dom_literal,
        $.pronoun_possessive_primary,
        $.beep_expression,
        $.parenthesized_expression,
        $.the_expression,
        $.closest_expression,
        $.positional_expression,
        $.object_literal,
        $.array_literal,
      ),

    parenthesized_expression: ($) => seq("(", $.expression, ")"),

    the_expression: ($) =>
      seq(
        "the",
        choice(
          alias($._closest_to_expression, $.closest_expression),
          $.positional_expression,
          prec.right(seq(
            field("modifier", choice("next", "previous")),
            field("value", choice($.identifier, $.special_identifier, $._dom_ref)),
            repeat(choice(
              seq(choice("from", "within"),
                field("ref", alias($._element_ref, $.expression))),
              seq("with", "wrapping"),
            )),
          )),
          field("value", $.parenthesized_expression),
          field(
            "value",
            choice($.identifier, $.special_identifier, $._dom_ref),
          ),
        ),
      ),

    closest_expression: ($) =>
      seq(
        "closest",
        optional("parent"),
        field("value", $._dom_ref),
      ),

    _closest_to_expression: ($) =>
      seq(
        "closest",
        optional("parent"),
        field("value", $._dom_ref),
        optional(prec.dynamic(1, seq("to", field("to", $._of)))),
      ),

    positional_expression: ($) =>
      seq(
        choice("first", "last", "random"),
        choice(
          alias($._positional_in, $.in_expression),
          seq(
            optional(choice("of", "from")),
            choice($.identifier, $.special_identifier, $._dom_ref),
          ),
        ),
      ),

    _positional_in: ($) =>
      seq("in", choice($.identifier, $.special_identifier, $._dom_ref)),

    pronoun_possessive_primary: ($) =>
      seq(
        field("pronoun", choice("my", "its", "your")),
        optional(token.immediate(".")),
        field("property", choice($.identifier, $.style_property, $.attribute_literal)),
      ),

    block_literal: ($) =>
      seq(
        "\\",
        optional(
          seq(
            field("param", $.identifier),
            repeat(seq(",", field("param", $.identifier))),
          ),
        ),
        "->",
        field("body", $.expression),
      ),

    _expression_list: ($) =>
      seq($.expression, repeat(seq(",", $.expression)), optional(",")),

    argument_list: ($) =>
      seq("(", optional($._expression_list), ")"),

    object_literal: ($) =>
      seq(
        "{",
        optional(
          seq($.object_pair, repeat(seq(",", $.object_pair)), optional(",")),
        ),
        "}",
      ),

    object_pair: ($) =>
      seq(
        field("key", choice(
          $.identifier,
          $.hyphenated_identifier,
          alias(token(prec(2, /--[A-Za-z_][A-Za-z0-9_-]*/)), $.hyphenated_identifier),
          $.string,
          $.computed_key,
        )),
        optional(seq(":", field("value", $.expression))),
      ),

    hyphenated_identifier: (_) =>
      token(seq(/[A-Za-z_]/, repeat(/[A-Za-z0-9_]/), repeat1(seq("-", repeat1(/[A-Za-z0-9_]/))))),

    computed_key: ($) => seq("[", $.expression, "]"),

    array_literal: ($) =>
      seq(
        "[",
        optional($._expression_list),
        "]",
      ),

    dom_literal: ($) =>
      choice(
        $._dom_ref,
        $.attribute_query_literal,
        $.templated_id_literal,
        $.templated_class_literal,
      ),

    _dom_ref: ($) =>
      choice(
        $.class_literal,
        $.id_literal,
        $.query_literal,
        $.attribute_literal,
        $.style_property,
      ),

    id_literal: (_) => token(seq("#", /[A-Za-z_][A-Za-z0-9_-]*/)),

    templated_id_literal: ($) =>
      seq(token(prec(1, "#{")), field("value", $.expression), "}"),

    templated_class_literal: ($) =>
      seq(token(prec(1, ".{")), field("value", $.expression), "}"),

    attribute_name: (_) => /[A-Za-z_][A-Za-z0-9_-]*/,

    attribute_literal: (_) =>
      token(seq(
        "@",
        /[A-Za-z_][A-Za-z0-9_-]*/,
        optional(seq("=", choice(/'[^'\n]*'/, /"[^"\n]*"/))),
      )),

    attribute_query_literal: ($) =>
      choice(
        field(
          "name",
          alias(token(prec(2, seq("[@", /[A-Za-z_][A-Za-z0-9_-]*/, "]"))), $.attribute_name),
        ),
        seq(
          field(
            "name",
            alias(token(prec(1, seq("[@", /[A-Za-z_][A-Za-z0-9_-]*/))), $.attribute_name),
          ),
          choice("=", "==", "!=", seq("is", optional("not"))),
          field("value", alias($._attr_query_value, $.expression)),
          "]",
        ),
      ),

    _attr_query_value: ($) =>
      choice($.string, $.number, $.identifier, $.boolean),

    identifier: (_) => token(prec(-1, /[A-Za-z_:$^][A-Za-z0-9_$]*/)),

    special_identifier: (_) =>
      choice("it", "result", "me", "you", "yourself", "I", "event", "clipboard", "selection"),

    time_literal: ($) =>
      choice(
        $.duration,
        alias($._verbose_duration, $.duration),
        $.number,
        seq($.parenthesized_expression,
          choice("ms", "milliseconds", "s", "seconds", "m", "minutes")),
      ),

    literal: ($) =>
      choice(
        $.duration,
        $.css_measurement,
        $.number,
        $.string,
        $.backtick_string,
        $.boolean,
        $.null,
        $.empty_value,
        $.naked_string,
      ),

    duration: (_) => token(/\d+(?:\.\d+)?(?:ms|s)/),

    _verbose_duration: ($) =>
      seq($.number, choice("milliseconds", "seconds")),
    css_measurement: (_) => token(/\d+(?:\.\d+)?(?:px|em|rem|vh|vw|pt|cm|mm|ch|ex|%)/),
    number: (_) => token(choice(/\d+\.\d+/, /\d+/)),

    string: ($) =>
      choice(
        token(seq('"', repeat(choice(/[^"\\\n]/, /\\./)), '"')),
        $._single_string,
      ),

    backtick_string: ($) =>
      seq(
        "`",
        repeat(
          choice(
            $._template_chars,
            $.template_substitution,
          ),
        ),
        "`",
      ),

    template_substitution: ($) =>
      seq(alias("${", $.interpolation_start), $.expression, alias("}", $.interpolation_end)),

    naked_string: (_) =>
      token(choice(/\/[^\s)]+/, /(?:https?|wss?):\/\/[^\s)]+/)),

    _attr_string: ($) => choice($.string, $.identifier),

    boolean: (_) => choice("true", "false"),
    null: (_) => "null",
    empty_value: (_) => "empty",

    comment: (_) => token(seq("--", /[^\n]*/)),
  },
});
