import XCTest
import SwiftTreeSitter
import TreeSitterHyperscript

final class TreeSitterHyperscriptTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_hyperscript())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Hyperscript grammar")
    }
}
