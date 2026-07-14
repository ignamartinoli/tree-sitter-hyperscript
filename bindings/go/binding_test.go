package tree_sitter_hyperscript_test

import (
	"testing"

	tree_sitter "github.com/tree-sitter/go-tree-sitter"
	tree_sitter_hyperscript "github.com/tree-sitter/tree-sitter-hyperscript/bindings/go"
)

func TestCanLoadGrammar(t *testing.T) {
	language := tree_sitter.NewLanguage(tree_sitter_hyperscript.Language())
	if language == nil {
		t.Errorf("Error loading Hyperscript grammar")
	}
}
