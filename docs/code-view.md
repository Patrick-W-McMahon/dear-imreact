# Code View syntax colors

Pass a language name with the source. Code View highlights JavaScript, TypeScript, JSX, TSX, Python, and JSON in View mode. Unknown languages and very large documents stay plain text. Edit mode uses the native plain-text editor; switching back to View highlights the current draft. Copy always copies the original text.

    <CodeView
      language="Python"
      label="Greeting example"
      value={'def greet(name):\n    return "Hello " + name\n'}
      syntaxColors={{ keyword: "#9d365d", string: "#1a6655" }}
      lineNumbers
      minimap
    />

The optional syntaxColors prop accepts comment, keyword, string, number, literal, and name entries. Omitted colors follow the current light or dark color scheme. Supply contrasting colors for each surface your app uses. The same colors can be set with CSS custom properties such as --di-code-syntax-comment and --di-code-syntax-keyword. Forced-colors mode uses system text colors.
