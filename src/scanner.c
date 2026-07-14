#include "tree_sitter/parser.h"
#include <stdbool.h>
#include <stdint.h>

enum TokenType {
  QUERY_LITERAL,
  LT,
  LTE,
  CLASS_LITERAL,
  JS_BODY,
  TRANSITION_OVER,
  TRANSITION_USING,
  FEATURE_ON,
  FEATURE_INIT,
  TEMPLATE_CHARS,
  POSSESSIVE_S,
  SINGLE_STRING,
  SHOW_WHEN,
  CONT_CALLED,
  CONT_FROM,
  CONT_GIVING,
  CONT_FOR,
  DONT,
};

void *tree_sitter_hyperscript_external_scanner_create(void) { return NULL; }
void tree_sitter_hyperscript_external_scanner_destroy(void *p) { (void)p; }

unsigned tree_sitter_hyperscript_external_scanner_serialize(void *p,
                                                            char *buffer) {
  (void)p;
  (void)buffer;
  return 0;
}

void tree_sitter_hyperscript_external_scanner_deserialize(void *p,
                                                          const char *buffer,
                                                          unsigned length) {
  (void)p;
  (void)buffer;
  (void)length;
}

static bool is_alpha_or_underscore(int32_t c) {
  return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || c == '_';
}

static bool is_alnum_or_underscore(int32_t c) {
  return is_alpha_or_underscore(c) || (c >= '0' && c <= '9');
}

static bool is_class_continue(int32_t c) {
  return is_alnum_or_underscore(c) || c == '-';
}

static void skip_whitespace(TSLexer *lexer) {
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
         lexer->lookahead == '\r' || lexer->lookahead == '\f') {
    lexer->advance(lexer, true);
  }
}

static bool scan_js_body(TSLexer *lexer) {
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
    lexer->advance(lexer, true);
  }
  if (lexer->lookahead == '(') {
    return false;
  }

  bool has_content = false;

  lexer->mark_end(lexer);

  for (;;) {
    int32_t c = lexer->lookahead;

    if (c == 0) {
      break;
    }

    if (c == '\'') {
      has_content = true;
      lexer->advance(lexer, false);
      while (lexer->lookahead != 0 && lexer->lookahead != '\'') {
        if (lexer->lookahead == '\\') {
          lexer->advance(lexer, false);
        }
        if (lexer->lookahead != 0)
          lexer->advance(lexer, false);
      }
      if (lexer->lookahead == '\'')
        lexer->advance(lexer, false);
      continue;
    }

    if (c == '"') {
      has_content = true;
      lexer->advance(lexer, false);
      while (lexer->lookahead != 0 && lexer->lookahead != '"') {
        if (lexer->lookahead == '\\') {
          lexer->advance(lexer, false);
        }
        if (lexer->lookahead != 0)
          lexer->advance(lexer, false);
      }
      if (lexer->lookahead == '"')
        lexer->advance(lexer, false);
      continue;
    }

    if (c == '`') {
      has_content = true;
      lexer->advance(lexer, false);
      while (lexer->lookahead != 0 && lexer->lookahead != '`') {
        if (lexer->lookahead == '\\') {
          lexer->advance(lexer, false);
        }
        if (lexer->lookahead != 0)
          lexer->advance(lexer, false);
      }
      if (lexer->lookahead == '`')
        lexer->advance(lexer, false);
      continue;
    }

    if (c == 'e') {
      lexer->mark_end(lexer);

      lexer->advance(lexer, false);
      if (lexer->lookahead == 'n') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 'd') {
          lexer->advance(lexer, false);
          if (!is_alnum_or_underscore(lexer->lookahead)) {
            lexer->result_symbol = JS_BODY;
            return true;
          }
        }
      }
      has_content = true;
      continue;
    }

    has_content = true;
    lexer->advance(lexer, false);
  }

  if (has_content) {
    lexer->mark_end(lexer);
    lexer->result_symbol = JS_BODY;
    return true;
  }

  return false;
}

static bool scan_template_chars(TSLexer *lexer) {
  bool has_content = false;
  bool found_interpolation = false;

  for (;;) {
    int32_t c = lexer->lookahead;

    if (c == 0 || c == '`') {
      break;
    }

    if (c == '$') {
      lexer->mark_end(lexer);
      lexer->advance(lexer, false);
      if (lexer->lookahead == '{') {
        found_interpolation = true;
        break;
      }
      has_content = true;
      continue;
    }

    if (c == '\\') {
      has_content = true;
      lexer->advance(lexer, false);
      if (lexer->lookahead != 0) {
        lexer->advance(lexer, false);
      }
      continue;
    }

    has_content = true;
    lexer->advance(lexer, false);
  }

  if (!found_interpolation) {
    lexer->mark_end(lexer);
  }

  if (has_content) {
    lexer->result_symbol = TEMPLATE_CHARS;
    return true;
  }
  return false;
}

static bool all_externals_valid(const bool *valid_symbols) {
  return valid_symbols[QUERY_LITERAL] && valid_symbols[LT] &&
         valid_symbols[LTE] && valid_symbols[CLASS_LITERAL] &&
         valid_symbols[JS_BODY] && valid_symbols[TEMPLATE_CHARS] &&
         valid_symbols[TRANSITION_OVER] && valid_symbols[TRANSITION_USING] &&
         valid_symbols[FEATURE_ON] && valid_symbols[FEATURE_INIT] &&
         valid_symbols[POSSESSIVE_S] && valid_symbols[SINGLE_STRING] &&
         valid_symbols[SHOW_WHEN] && valid_symbols[CONT_CALLED] &&
         valid_symbols[CONT_FROM] && valid_symbols[CONT_GIVING] &&
         valid_symbols[CONT_FOR] && valid_symbols[DONT];
}

bool tree_sitter_hyperscript_external_scanner_scan(void *payload,
                                                   TSLexer *lexer,
                                                   const bool *valid_symbols) {
  (void)payload;

  if (!valid_symbols[QUERY_LITERAL] && !valid_symbols[LT] &&
      !valid_symbols[LTE] && !valid_symbols[CLASS_LITERAL] &&
      !valid_symbols[JS_BODY] && !valid_symbols[TEMPLATE_CHARS] &&
      !valid_symbols[TRANSITION_OVER] && !valid_symbols[TRANSITION_USING] &&
      !valid_symbols[FEATURE_ON] && !valid_symbols[FEATURE_INIT] &&
      !valid_symbols[POSSESSIVE_S] && !valid_symbols[SINGLE_STRING] &&
      !valid_symbols[SHOW_WHEN] && !valid_symbols[CONT_CALLED] &&
      !valid_symbols[CONT_FROM] && !valid_symbols[CONT_GIVING] &&
      !valid_symbols[CONT_FOR] && !valid_symbols[DONT])
    return false;

  if (valid_symbols[JS_BODY] && !all_externals_valid(valid_symbols)) {
    return scan_js_body(lexer);
  }

  if (valid_symbols[TEMPLATE_CHARS] && !all_externals_valid(valid_symbols)) {
    return scan_template_chars(lexer);
  }

  if (valid_symbols[SHOW_WHEN] && !all_externals_valid(valid_symbols)) {
    // Save position — we may need to fall through if no match.
    while (lexer->lookahead == '\n' || lexer->lookahead == ';' ||
           lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
           lexer->lookahead == '\r' || lexer->lookahead == '\f') {
      lexer->advance(lexer, true);
    }
    if (lexer->lookahead == 'w') {
      lexer->advance(lexer, false);
      if (lexer->lookahead == 'h') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 'e') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'n') {
            lexer->advance(lexer, false);
            if (!is_alnum_or_underscore(lexer->lookahead)) {
              lexer->mark_end(lexer);
              lexer->result_symbol = SHOW_WHEN;
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  if (valid_symbols[TRANSITION_OVER] || valid_symbols[TRANSITION_USING] ||
      valid_symbols[FEATURE_ON] || valid_symbols[FEATURE_INIT] ||
      valid_symbols[CONT_CALLED] || valid_symbols[CONT_FROM] ||
      valid_symbols[CONT_GIVING] || valid_symbols[CONT_FOR]) {
    bool saw_separator = false;
    while (lexer->lookahead == '\n' || lexer->lookahead == ';' ||
           lexer->lookahead == ' ' || lexer->lookahead == '\t' ||
           lexer->lookahead == '\r' || lexer->lookahead == '\f') {
      if (lexer->lookahead == '\n' || lexer->lookahead == ';')
        saw_separator = true;
      lexer->advance(lexer, true);
    }

    if (saw_separator) {
      if (lexer->lookahead == 'o' &&
          (valid_symbols[TRANSITION_OVER] || valid_symbols[FEATURE_ON])) {
        lexer->advance(lexer, false); // consume 'o'
        if (valid_symbols[FEATURE_ON] && lexer->lookahead == 'n') {
          lexer->advance(lexer, false);
          if (!is_alnum_or_underscore(lexer->lookahead)) {
            lexer->mark_end(lexer);
            lexer->result_symbol = FEATURE_ON;
            return true;
          }
        } else if (valid_symbols[TRANSITION_OVER] && lexer->lookahead == 'v') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'e') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 'r') {
              lexer->advance(lexer, false);
              if (!is_alnum_or_underscore(lexer->lookahead)) {
                lexer->mark_end(lexer);
                lexer->result_symbol = TRANSITION_OVER;
                return true;
              }
            }
          }
        }
      }

      if (valid_symbols[TRANSITION_USING] && lexer->lookahead == 'u') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 's') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'i') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 'n') {
              lexer->advance(lexer, false);
              if (lexer->lookahead == 'g') {
                lexer->advance(lexer, false);
                if (!is_alnum_or_underscore(lexer->lookahead)) {
                  lexer->mark_end(lexer);
                  lexer->result_symbol = TRANSITION_USING;
                  return true;
                }
              }
            }
          }
        }
      }

      if (valid_symbols[FEATURE_INIT] && lexer->lookahead == 'i') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 'n') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'i') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 't') {
              lexer->advance(lexer, false);
              if (!is_alnum_or_underscore(lexer->lookahead)) {
                lexer->mark_end(lexer);
                lexer->result_symbol = FEATURE_INIT;
                return true;
              }
            }
          }
        }
      }

      if (valid_symbols[CONT_CALLED] && lexer->lookahead == 'c') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 'a') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'l') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 'l') {
              lexer->advance(lexer, false);
              if (lexer->lookahead == 'e') {
                lexer->advance(lexer, false);
                if (lexer->lookahead == 'd') {
                  lexer->advance(lexer, false);
                  if (!is_alnum_or_underscore(lexer->lookahead)) {
                    lexer->mark_end(lexer);
                    lexer->result_symbol = CONT_CALLED;
                    return true;
                  }
                }
              }
            }
          }
        }
      }

      if ((valid_symbols[CONT_FROM] || valid_symbols[CONT_FOR]) &&
          lexer->lookahead == 'f') {
        lexer->advance(lexer, false); // consume 'f'
        if (valid_symbols[CONT_FROM] && lexer->lookahead == 'r') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'o') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 'm') {
              lexer->advance(lexer, false);
              if (!is_alnum_or_underscore(lexer->lookahead)) {
                lexer->mark_end(lexer);
                lexer->result_symbol = CONT_FROM;
                return true;
              }
            }
          }
        } else if (valid_symbols[CONT_FOR] && lexer->lookahead == 'o') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'r') {
            lexer->advance(lexer, false);
            if (!is_alnum_or_underscore(lexer->lookahead)) {
              lexer->mark_end(lexer);
              lexer->result_symbol = CONT_FOR;
              return true;
            }
          }
        }
      }

      if (valid_symbols[CONT_GIVING] && lexer->lookahead == 'g') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == 'i') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 'v') {
            lexer->advance(lexer, false);
            if (lexer->lookahead == 'i') {
              lexer->advance(lexer, false);
              if (lexer->lookahead == 'n') {
                lexer->advance(lexer, false);
                if (lexer->lookahead == 'g') {
                  lexer->advance(lexer, false);
                  if (!is_alnum_or_underscore(lexer->lookahead)) {
                    lexer->mark_end(lexer);
                    lexer->result_symbol = CONT_GIVING;
                    return true;
                  }
                }
              }
            }
          }
        }
      }
      return false;
    }
  }

  skip_whitespace(lexer);

  if (valid_symbols[DONT] && lexer->lookahead == 'd') {
    lexer->advance(lexer, false);
    if (lexer->lookahead == 'o') {
      lexer->advance(lexer, false);
      if (lexer->lookahead == 'n') {
        lexer->advance(lexer, false);
        if (lexer->lookahead == '\'') {
          lexer->advance(lexer, false);
          if (lexer->lookahead == 't') {
            lexer->advance(lexer, false);
            if (!is_alnum_or_underscore(lexer->lookahead)) {
              lexer->mark_end(lexer);
              lexer->result_symbol = DONT;
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  if (lexer->lookahead == '\'' &&
      (valid_symbols[POSSESSIVE_S] || valid_symbols[SINGLE_STRING])) {
    lexer->advance(lexer, false); // consume opening '

    if (valid_symbols[POSSESSIVE_S] && lexer->lookahead == 's') {
      lexer->advance(lexer, false); // consume s
      if (!is_alnum_or_underscore(lexer->lookahead)) {
        lexer->mark_end(lexer);
        lexer->result_symbol = POSSESSIVE_S;
        return true;
      }
    }

    if (valid_symbols[SINGLE_STRING]) {
      while (lexer->lookahead != 0 && lexer->lookahead != '\'' &&
             lexer->lookahead != '\n') {
        if (lexer->lookahead == '\\') {
          lexer->advance(lexer, false);
          if (lexer->lookahead != 0)
            lexer->advance(lexer, false);
        } else {
          lexer->advance(lexer, false);
        }
      }
      if (lexer->lookahead == '\'') {
        lexer->advance(lexer, false);
        lexer->mark_end(lexer);
        lexer->result_symbol = SINGLE_STRING;
        return true;
      }
    }

    return false;
  }

  if (lexer->lookahead == '.' && valid_symbols[CLASS_LITERAL]) {
    lexer->advance(lexer, false);

    if (is_alpha_or_underscore(lexer->lookahead)) {
      lexer->advance(lexer, false);

      for (;;) {
        if (is_class_continue(lexer->lookahead)) {
          lexer->advance(lexer, false);
        } else if (lexer->lookahead == '\\') {
          lexer->advance(lexer, false);
          if (lexer->lookahead != 0) {
            lexer->advance(lexer, false);
          }
        } else if (lexer->lookahead == '/') {
          lexer->advance(lexer, false);
        } else {
          break;
        }
      }

      lexer->mark_end(lexer);
      lexer->result_symbol = CLASS_LITERAL;
      return true;
    }

    return false;
  }

  if (lexer->lookahead != '<')
    return false;

  lexer->advance(lexer, false);
  lexer->mark_end(lexer);

  if (lexer->lookahead == '=' && valid_symbols[LTE]) {
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    lexer->result_symbol = LTE;
    return true;
  }

  if (valid_symbols[QUERY_LITERAL]) {
    bool saw_slash = false;

    for (;;) {
      int32_t c = lexer->lookahead;

      if (c == 0 || c == '\n')
        break;

      if (saw_slash && c == '>') {
        lexer->advance(lexer, false);
        lexer->mark_end(lexer);
        lexer->result_symbol = QUERY_LITERAL;
        return true;
      }

      saw_slash = (c == '/');
      lexer->advance(lexer, false);
    }
  }

  if (valid_symbols[LT]) {
    lexer->result_symbol = LT;
    return true;
  }

  return false;
}
