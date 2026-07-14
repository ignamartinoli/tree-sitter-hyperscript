(comment) @comment

(toggle_command "on" @keyword.operator)
(send_command "on" @keyword.operator)
(invocation_command "on" @keyword.operator)

(toggle_command "for" @keyword.operator)

(repeat_statement "in" @keyword.repeat)
(repeat_clause "in" @keyword.repeat)

"on" @keyword
"init" @keyword
"def" @keyword.function
"behavior" @keyword
"eventsource" @keyword
"socket" @keyword
"worker" @keyword
"when" @keyword
"end" @keyword

(def_feature
 name: (identifier) @function)
(def_feature
 name: (dotted_identifier) @function)
(behavior_feature
 name: (identifier) @type)
(eventsource_feature
 name: (identifier) @type)
(socket_feature
 name: (identifier) @type)
(worker_feature
 name: (identifier) @type)
(install_command
 behavior: (identifier) @type)
(install_command
 behavior: (dotted_identifier) @type)
(make_command
 type: (identifier) @type)
(make_command
 type: (dotted_identifier) @type)

(route_rule
 strategy: (strategy) @type)

"set" @keyword
"put" @keyword
"add" @keyword
"remove" @keyword
"toggle" @keyword
"call" @keyword
"get" @keyword
"send" @keyword
"trigger" @keyword
"fetch" @keyword
"log" @keyword
"install" @keyword
"hide" @keyword
"show" @keyword
"make" @keyword
"tell" @keyword
"transition" @keyword
"halt" @keyword
"wait" @keyword
"js" @keyword
"beep" @keyword
"async" @keyword
"live" @keyword
"bind" @keyword
"open" @keyword
"close" @keyword
"focus" @keyword
"blur" @keyword
"empty" @keyword
"clear" @keyword
"reset" @keyword
"select" @keyword
"swap" @keyword
"ask" @keyword
"answer" @keyword
"speak" @keyword
"scroll" @keyword
"morph" @keyword
"render" @keyword
"default" @keyword
"start" @keyword

(settle_command "settle" @keyword)
(break_command) @keyword
(continue_command) @keyword
(exit_command) @keyword
(breakpoint_command) @keyword

(generic_command
 name: (identifier) @keyword)

(invocation_command
 callee: (identifier) @function.call)

"if" @keyword.conditional
"else" @keyword.conditional
"otherwise" @keyword.conditional
"then" @keyword.conditional
"unless" @keyword.conditional
(when_feature "changes" @keyword.conditional)

"repeat" @keyword.repeat
"for" @keyword.repeat
"while" @keyword.repeat
"until" @keyword.repeat
"forever" @keyword.repeat
"times" @keyword.repeat
"index" @keyword.repeat
"indexed" @keyword.repeat

"return" @keyword.return
"throw" @keyword.exception
"catch" @keyword.exception
"finally" @keyword.exception

"and" @keyword.operator
"or" @keyword.operator
"not" @keyword.operator
"no" @keyword.operator
"is" @keyword.operator
"am" @keyword.operator
"match" @keyword.operator
"matches" @keyword.operator
"contain" @keyword.operator
"contains" @keyword.operator
"include" @keyword.operator
"includes" @keyword.operator
"equal" @keyword.operator
"equals" @keyword.operator
"really" @keyword.operator
"do" @keyword.operator
"does" @keyword.operator
"exist" @keyword.operator
"exists" @keyword.operator
"mod" @keyword.operator
"greater" @keyword.operator
"less" @keyword.operator
"than" @keyword.operator
"some" @keyword.operator
"starts" @keyword.operator
"ends" @keyword.operator
"precede" @keyword.operator
"precedes" @keyword.operator
"follow" @keyword.operator
"follows" @keyword.operator
"between" @keyword.operator
"where" @keyword.operator
"sorted" @keyword.operator
"mapped" @keyword.operator
"split" @keyword.operator
"joined" @keyword.operator
"descending" @keyword.operator
(ignoring_case) @keyword.operator
(exists_expression) @keyword.operator
(not_exists_expression) @keyword.operator

; Symbolic
"+" @operator
"-" @operator
"*" @operator
"/" @operator
"=" @operator
"==" @operator
"===" @operator
"!=" @operator
"<" @operator
"<=" @operator
">" @operator
">=" @operator
"!" @operator
"|" @operator

"to" @keyword.operator
"from" @keyword.operator
"into" @keyword.operator
(put_command "in" @keyword.operator)
"before" @keyword.operator
"after" @keyword.operator
"at" @keyword.operator
"in" @keyword.operator
"of" @keyword.operator
"with" @keyword.operator
"by" @keyword.operator
"over" @keyword.operator
"using" @keyword.operator
"as" @keyword.operator

"a" @keyword
"an" @keyword

"every" @keyword
"queue" @keyword
"debounced" @keyword
"throttled" @keyword
"having" @keyword

"immediately" @keyword
"smoothly" @keyword
"instantly" @keyword
"timeout" @keyword
"all" @keyword
"none" @keyword
"wrapping" @keyword
"within" @keyword
"case" @keyword

"fullscreen" @keyword
"credentials" @keyword
"up" @keyword
"down" @keyword
"left" @keyword
"right" @keyword
"top" @keyword
"bottom" @keyword
"middle" @keyword
"center" @keyword

"global" @keyword
"element" @keyword
"local" @keyword

"pitch" @keyword
"rate" @keyword
"volume" @keyword
"voice" @keyword
"lang" @keyword

(fetch_command
 as: (identifier) @type)

(as_expression
 type: (identifier) @type)
(event_handler
 encoding: (identifier) @type)

(special_identifier) @variable.builtin

(pronoun_possessive_primary
 pronoun: _ @variable.builtin)

"the" @keyword
"closest" @keyword
"parent" @keyword
"first" @keyword
"last" @keyword
"random" @keyword
"next" @keyword
"previous" @keyword

(number) @number
(duration) @number
(css_measurement) @number
(boolean) @boolean
(null) @constant.builtin
(empty_value) @constant.builtin
(string) @string
(backtick_string) @string
(interpolation_start) @punctuation.special
(interpolation_end) @punctuation.special
(naked_string) @string.special

(class_literal) @tag
(id_literal) @tag
(query_literal) @tag
(attribute_literal) @attribute
(style_property) @property
(templated_id_literal) @tag
(templated_class_literal) @tag
(attribute_query_literal
  name: (attribute_name) @attribute)

(js_body) @string.special

(named_argument
 name: (identifier) @property)
(object_pair
 key: (identifier) @property)
(object_pair
 key: (hyphenated_identifier) @property)
(member_access
 property: (identifier) @property)
(attr_access
 attribute: (attribute_name) @attribute)
(possessive_access
 property: (identifier) @property)
(possessive_access
 "attribute" @keyword)
(of_expression
 property: (the_expression
            value: (identifier) @property))
(of_expression
 property: (identifier) @property)

(event_binding
 name: (event_name) @string.special)
(event_handler
 event: (event_name) @string.special)

(param_list
 (identifier) @variable.parameter)

(expression
 (identifier) @function.call
 (argument_list))

"(" @punctuation.bracket
")" @punctuation.bracket
"[" @punctuation.bracket
"]" @punctuation.bracket
"{" @punctuation.bracket
"}" @punctuation.bracket

"," @punctuation.delimiter
"." @punctuation.delimiter
":" @punctuation.delimiter
"@" @punctuation.delimiter
"'s" @punctuation.delimiter
"\\" @punctuation.delimiter
"->" @punctuation.delimiter
